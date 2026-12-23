// Pure logic: percentiles, segmentation, per-workflow summaries. No network, no I/O.
import { summarizeCompute } from './compute.mjs';

/** Nearest-rank percentile on an unsorted array; null for empty input. */
export function percentile(values, p) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const idx = Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1));
  return s[idx];
}

const sec = (a, b) => (a && b ? Math.max(0, (Date.parse(b) - Date.parse(a)) / 1000) : null);
const round1 = (x) => (x === null ? null : Math.round(x * 10) / 10);

export function durationOf(run) {
  return sec(run.run_started_at ?? run.created_at, run.updated_at);
}

/** pr | main | other. `main` = push/dispatch/schedule/merge_group on the default branch. */
export function segmentOf(run, defaultBranch = 'main') {
  if (run.event === 'pull_request' || run.event === 'pull_request_target') return 'pr';
  if (run.head_branch === defaultBranch) return 'main';
  return 'other';
}

/** A cancelled run is superseded if a newer run of the same workflow exists on the same branch. */
export function supersededIds(runs) {
  const newest = new Map();
  for (const r of runs) {
    const k = `${r.workflow_id}|${r.head_branch}`;
    const t = Date.parse(r.created_at);
    if (!newest.has(k) || t > newest.get(k)) newest.set(k, t);
  }
  const out = new Set();
  for (const r of runs) {
    if (r.conclusion !== 'cancelled') continue;
    if (Date.parse(r.created_at) < newest.get(`${r.workflow_id}|${r.head_branch}`)) out.add(r.id);
  }
  return out;
}

function durationStats(durs) {
  return { p50: round1(percentile(durs, 50)), p75: round1(percentile(durs, 75)), p90: round1(percentile(durs, 90)), p95: round1(percentile(durs, 95)), max: round1(durs.length ? Math.max(...durs) : null) };
}

const isFail = (c) => c === 'failure' || c === 'timed_out' || c === 'startup_failure';

function segmentStats(runs) {
  const durs = runs.filter((r) => r.status === 'completed' && (r.conclusion === 'success' || isFail(r.conclusion))).map(durationOf).filter((d) => d !== null);
  return { n: runs.length, failure: runs.filter((r) => isFail(r.conclusion)).length, p50: round1(percentile(durs, 50)), p95: round1(percentile(durs, 95)) };
}

/**
 * runs: array of workflow runs; jobsByRun: Map(runId -> jobs[]) (may be partial).
 * Returns one summary per workflow. Durations (seconds) use completed success/failure runs only
 * (cancelled and skipped runs would distort them); counts cover all runs.
 */
export function summarize(runs, jobsByRun = new Map(), { defaultBranch = 'main' } = {}) {
  const superseded = supersededIds(runs);
  const byWf = new Map();
  for (const r of runs) {
    const k = r.workflow_id ?? r.name;
    if (!byWf.has(k)) byWf.set(k, []);
    byWf.get(k).push(r);
  }
  const out = [];
  for (const [, rs] of byWf) {
    const done = rs.filter((r) => r.status === 'completed');
    const durs = done.filter((r) => r.conclusion === 'success' || isFail(r.conclusion)).map(durationOf).filter((d) => d !== null);
    const cancelled = done.filter((r) => r.conclusion === 'cancelled');
    const sup = cancelled.filter((r) => superseded.has(r.id)).length;
    const jobs = rs.flatMap((r) => jobsByRun.get(r.id) ?? []);
    const queue = jobs.filter((j) => j.conclusion && j.conclusion !== 'skipped').map((j) => sec(j.created_at, j.started_at)).filter((d) => d !== null);
    const seg = { pr: [], main: [], other: [] };
    for (const r of rs) seg[segmentOf(r, defaultBranch)].push(r);
    out.push({
      workflow: rs[0].name,
      workflow_id: rs[0].workflow_id,
      sample: rs.length,
      completed: done.length,
      duration_s: durationStats(durs),
      queue_s: { jobs: queue.length, p50: round1(percentile(queue, 50)), p95: round1(percentile(queue, 95)), max: round1(queue.length ? Math.max(...queue) : null) },
      queue_by_job: queueByJob(jobs),
      flaky_suspect: rs.filter((r) => (r.run_attempt ?? 1) > 1 && r.conclusion === 'success').length,
      failure: done.filter((r) => isFail(r.conclusion)).length,
      cancelled: cancelled.length,
      skipped: done.filter((r) => r.conclusion === 'skipped').length,
      skipped_jobs: jobs.filter((j) => j.conclusion === 'skipped').length,
      retries: rs.filter((r) => (r.run_attempt ?? 1) > 1).length,
      superseded_cancel: sup,
      superseded_cancel_share: cancelled.length ? Math.round((sup / cancelled.length) * 1000) / 1000 : null,
      split: { pr: segmentStats(seg.pr), main: segmentStats(seg.main), other: segmentStats(seg.other) },
      compute: summarizeCompute(rs, jobsByRun),
      main_fail_streak: failStreak(seg.main),
    });
  }
  return out.sort((a, b) => b.sample - a.sample);
}

/** Consecutive failed runs at the head of the list (newest first); cancelled and skipped runs are ignored. */
export function failStreak(runs) {
  const done = runs.filter((r) => r.status === 'completed' && (r.conclusion === 'success' || isFail(r.conclusion)))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  let n = 0;
  for (const r of done) { if (isFail(r.conclusion)) n++; else break; }
  return n;
}

/** One row per repo for --append: totals across its workflows plus the per-workflow list. */
export function dailyRow(repo, date, windowDays, workflows) {
  const sum = (f) => workflows.reduce((a, w) => a + f(w), 0);
  return {
    date, repo, window_days: windowDays,
    runs: sum((w) => w.sample), failure: sum((w) => w.failure), cancelled: sum((w) => w.cancelled), skipped: sum((w) => w.skipped), retries: sum((w) => w.retries),
    worst_p95_s: workflows.reduce((m, w) => Math.max(m, w.duration_s.p95 ?? 0), 0),
    workflows: workflows.map((w) => ({ workflow: w.workflow, sample: w.sample, p50: w.duration_s.p50, p95: w.duration_s.p95, failure: w.failure })),
  };
}

/** Idempotent append: existing text + row -> new text; unchanged if (date, repo) is present. */
export function appendRow(existingText, row) {
  const lines = existingText.split('\n').filter(Boolean);
  for (const l of lines) {
    try { const o = JSON.parse(l); if (o.date === row.date && o.repo === row.repo) return { text: existingText, added: false }; } catch { /* keep going */ }
  }
  return { text: lines.concat(JSON.stringify(row)).join('\n') + '\n', added: true };
}

/** Job-level queue (created_at to started_at, seconds) for completed non-skipped jobs of the given jobs array. */
export function queueStats(jobs) {
  const q = jobs.filter((j) => j.conclusion && j.conclusion !== 'skipped').map((j) => sec(j.created_at, j.started_at)).filter((d) => d !== null);
  return { jobs: q.length, p50: round1(percentile(q, 50)), p95: round1(percentile(q, 95)), max: round1(q.length ? Math.max(...q) : null) };
}

/** Per job name queue, matrix suffix " (n)" folded; top `limit` by p95 then by job count. */
export function queueByJob(jobs, limit = 15) {
  const by = new Map();
  for (const j of jobs) {
    if (!j.conclusion || j.conclusion === 'skipped') continue;
    const d = sec(j.created_at, j.started_at);
    if (d === null) continue;
    const name = String(j.name ?? 'unknown').replace(/\s*\(\d+\)$/, '');
    if (!by.has(name)) by.set(name, []);
    by.get(name).push(d);
  }
  return [...by].map(([job, d]) => ({ job, jobs: d.length, p50: round1(percentile(d, 50)), p95: round1(percentile(d, 95)), max: round1(Math.max(...d)) }))
    .sort((a, b) => b.p95 - a.p95 || b.jobs - a.jobs).slice(0, limit);
}

/** Midpoint split of [fromMs, toMs]; null when the range is too small (< 1 minute) to split. */
export function splitRange(fromMs, toMs) {
  if (toMs - fromMs < 60000) return null;
  const mid = Math.floor((fromMs + toMs) / 2);
  return [[fromMs, mid], [mid + 1, toMs]];
}

/** Dedupe runs by id (range slices overlap by design at boundaries). */
export function dedupeById(runs) {
  const seen = new Set();
  return runs.filter((r) => (seen.has(r.id) ? false : seen.add(r.id)));
}
