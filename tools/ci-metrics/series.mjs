// Pure logic for the counts-only daily series (AH-V11b #1-#3, AH-V10a #5, AH-V1a #2) and the concurrency sample.
// No network (callers inject `api`), no I/O. Rows hold counts, durations and sizes only: no names of people,
// no file paths, no tokens, no log text.
import { percentile, queueStats, queueByJob } from './metrics.mjs';

const round1 = (x) => (x === null || x === undefined ? null : Math.round(x * 10) / 10);
const DAY = 86400000;

export const SERIES_VERSION = 1;
export const METHOD = {
  duration: 'run updated_at minus run_started_at, completed success and failure runs (cancelled and skipped excluded)',
  percentile: 'nearest-rank',
  queue: 'job started_at minus created_at, completed non-skipped jobs of the newest sampled runs; seconds',
  merge: 'PR created_at to merged_at, minutes, PRs merged in the window',
};

/** Count running and queued jobs in a jobs array (GitHub status values). */
export function activeJobCounts(jobs) {
  return { running: jobs.filter((j) => j.status === 'in_progress').length, queued: jobs.filter((j) => j.status === 'queued' || j.status === 'waiting').length };
}

/** One sample across repos. api(path) -> parsed JSON. Read-only: list queued/in-progress runs, then their jobs. */
export async function sampleActiveJobs(api, repos) {
  let running = 0, queued = 0, errors = 0;
  const perRepo = {};
  for (const repo of repos) {
    try {
      const runs = new Map();
      for (const st of ['in_progress', 'queued']) {
        const r = await api(`/repos/${repo}/actions/runs?status=${st}&per_page=100`);
        for (const x of r.workflow_runs ?? []) runs.set(x.id, x);
      }
      let rr = 0, qq = 0;
      for (const id of runs.keys()) {
        const c = activeJobCounts((await api(`/repos/${repo}/actions/runs/${id}/jobs?per_page=100`)).jobs ?? []);
        rr += c.running; qq += c.queued;
      }
      perRepo[repo] = { running: rr, queued: qq };
      running += rr; queued += qq;
    } catch { errors++; }
  }
  return { running, queued, errors, per_repo: perRepo };
}

/** Summarise samples [{running, queued}] against the GitHub Free limit (20 concurrent jobs). */
export function concurrencySummary(samples, { limit = 20, intervalS = null } = {}) {
  const run = samples.map((s) => s.running);
  const que = samples.map((s) => s.queued);
  return {
    kind: 'concurrency',
    samples: samples.length,
    interval_s: intervalS,
    limit,
    running_peak: run.length ? Math.max(...run) : null,
    running_p50: percentile(run, 50),
    running_p95: percentile(run, 95),
    queued_peak: que.length ? Math.max(...que) : null,
    queued_p95: percentile(que, 95),
    share_at_limit: samples.length ? round1((run.filter((x) => x >= limit).length / samples.length) * 100) : null,
    sample_errors: samples.reduce((a, s) => a + (s.errors ?? 0), 0),
  };
}

/** Merge flow from a pulls listing (both states). now/windowMs bound the "merged in window" set. */
export function mergeFlow(pulls, nowMs, windowMs = DAY, staleDays = 3) {
  const merged = pulls.filter((p) => p.merged_at && nowMs - Date.parse(p.merged_at) <= windowMs && Date.parse(p.merged_at) <= nowMs);
  const mins = merged.map((p) => (Date.parse(p.merged_at) - Date.parse(p.created_at)) / 60000).filter((x) => x >= 0);
  const open = pulls.filter((p) => p.state === 'open');
  return {
    merged: merged.length,
    created_to_merged_p50_min: round1(percentile(mins, 50)),
    created_to_merged_p95_min: round1(percentile(mins, 95)),
    open: open.length,
    stale_gt3d: open.filter((p) => nowMs - Date.parse(p.updated_at ?? p.created_at) > staleDays * DAY).length,
    closed_unmerged: pulls.filter((p) => p.state === 'closed' && !p.merged_at && nowMs - Date.parse(p.closed_at ?? p.updated_at) <= windowMs).length,
  };
}

/** Repo health from a git tree listing: totals and the largest tracked blobs (size and extension only, no paths). */
export function repoHealth(tree, { top = 5, binaryBytes = 1048576 } = {}) {
  const blobs = (tree.tree ?? []).filter((e) => e.type === 'blob');
  const ext = (p) => { const m = /\.([A-Za-z0-9]{1,8})$/.exec(p ?? ''); return m ? m[1].toLowerCase() : ''; };
  const sorted = [...blobs].sort((a, b) => (b.size ?? 0) - (a.size ?? 0));
  return {
    files: blobs.length,
    bytes_total: blobs.reduce((a, b) => a + (b.size ?? 0), 0),
    blobs_over_1mb: blobs.filter((b) => (b.size ?? 0) >= binaryBytes).length,
    largest: sorted.slice(0, top).map((b) => ({ bytes: b.size ?? 0, ext: ext(b.path) })),
    truncated: Boolean(tree.truncated),
  };
}

/** Build one series row (one line per day per repo). wfs = summarize() output; jobs = flat jobs array of the sample. */
export function seriesRow({ repo, date, windowDays = 1, snapshotUtc, wfs, jobs = [], merge = null, health = null, limits = {} }) {
  const sum = (f) => wfs.reduce((a, w) => a + f(w), 0);
  const primary = wfs[0] ?? null;
  const row = {
    v: SERIES_VERSION,
    date,
    repo: repo.replace(/^[^/]+\//, ''),
    kind: 'daily',
    snapshot_utc: snapshotUtc ?? null,
    window_days: windowDays,
    method: METHOD,
    runs: sum((w) => w.sample),
    failure: sum((w) => w.failure),
    cancelled: sum((w) => w.cancelled),
    superseded_cancel: sum((w) => w.superseded_cancel),
    retries: sum((w) => w.retries),
    flaky_suspect: sum((w) => w.flaky_suspect ?? 0),
    primary: primary && {
      workflow: primary.workflow, n: primary.sample, p50_s: primary.duration_s.p50, p95_s: primary.duration_s.p95,
      sample_ok: primary.sample >= 10,
    },
    queue_s: queueStats(jobs),
    queue_by_job: queueByJob(jobs, 8),
    workflows: wfs.slice(0, 6).map((w) => ({ workflow: w.workflow, n: w.sample, p50_s: w.duration_s.p50, p95_s: w.duration_s.p95, queue_p95_s: w.queue_s.p95, failure: w.failure, cancelled: w.cancelled, flaky_suspect: w.flaky_suspect ?? 0 })),
    merge_flow: merge,
    health,
    labels: { source: 'MEASURED', truncated: Boolean(limits.truncated) },
  };
  return row;
}

/** Refuse rows that could carry personal data or secrets (defence in depth for a public repo). */
export function assertCountsOnly(row) {
  const text = JSON.stringify(row);
  if (/ghp_|github_pat_|AKIA[0-9A-Z]{12}|Bearer\s|@[A-Za-z0-9-]+\.[a-z]{2,}/.test(text)) throw new Error('series row contains secret-like or email-like text');
  return row;
}

/**
 * Idempotent append. Same (date, repo): replaced only when `date` is the current UTC day (the job re-runs during
 * the day), otherwise the earlier line is kept. Output stays sorted by date then repo.
 */
export function upsertSeries(existingText, row, todayUtc) {
  assertCountsOnly(row);
  const rows = existingText.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const i = rows.findIndex((r) => r.date === row.date && r.repo === row.repo && (r.kind ?? 'daily') === (row.kind ?? 'daily'));
  let action = 'added';
  if (i >= 0) {
    if (row.date !== todayUtc) return { text: existingText, action: 'kept' };
    rows[i] = row; action = 'replaced';
  } else rows.push(row);
  rows.sort((a, b) => (a.date === b.date ? String(a.repo).localeCompare(String(b.repo)) : a.date.localeCompare(b.date)));
  return { text: rows.map((r) => JSON.stringify(r)).join('\n') + '\n', action };
}
