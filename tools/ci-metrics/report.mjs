#!/usr/bin/env node
// Unified CI metrics report (V47 D-E): one row per repo from collect.mjs output (needs `compute` and `visibility`).
//   node collect.mjs --days 7 --job-sample spread --job-cap-per-workflow 15 > snap.jsonl
//   node report.mjs snap.jsonl [--md report.md] [--json report.json] [--allowance 2000]
// Labels: duration, queue, failure, superseded, critical path, efficiency = MEASURED over the runs/jobs read.
// runner minutes and billable minutes = ESTIMATE (sampled mean x completed runs) unless sample_share is 1.
// Cost: public repo = 0 billable minutes (hosted Linux minutes are free); private repo = estimated billable minutes
// against the monthly allowance (default 2000, the Free plan figure, UNVERIFIED for this account). Report-only.
import fs from 'node:fs';

const r1 = (x) => (x === null || x === undefined || Number.isNaN(x) ? null : Math.round(x * 10) / 10);
const min = (s) => (s === null || s === undefined ? null : r1(s / 60));

export const THRESHOLDS = { queueP95s: 120, failureRate: 0.25, supersededShare: 0.25, criticalShare: 0.8, efficiency: 0.3, flakyRate: 0.005 };

export function buildReport(rows, { allowance = 2000, windowDays = 7 } = {}) {
  const byRepo = new Map();
  for (const w of rows) if (w.repo && w.workflow) (byRepo.get(w.repo) ?? byRepo.set(w.repo, []).get(w.repo)).push(w);
  const repos = [];
  for (const [repo, ws] of byRepo) {
    const est = (w) => w.compute?.est_runner_min_total ?? 0;
    const primary = [...ws].sort((a, b) => est(b) - est(a) || b.sample - a.sample)[0];
    const sum = (f) => ws.reduce((a, w) => a + (f(w) || 0), 0);
    const completed = sum((w) => w.completed);
    const cancelled = sum((w) => w.cancelled);
    const skipped = sum((w) => w.skipped);
    const ran = Math.max(1, completed - cancelled - skipped);
    const runnerMin = sum(est);
    const billable = sum((w) => w.compute?.est_billable_min_total);
    const vis = ws[0].visibility ?? 'unknown';
    const c = primary.compute ?? {};
    const sampleShare = (() => { const n = sum((w) => w.compute?.sampled_runs); const d = sum((w) => w.compute?.completed_runs); return d ? Math.round((n / d) * 1000) / 1000 : 0; })();
    const row = {
      repo: repo.replace(/^.*\//, ''), visibility: vis, primary_workflow: primary.workflow,
      duration_p50_min: min(primary.duration_s?.p50), duration_p95_min: min(primary.duration_s?.p95),
      pr_p50_min: min(primary.split?.pr?.p50), pr_p95_min: min(primary.split?.pr?.p95),
      queue_p50_s: primary.queue_s?.p50 ?? null, queue_p95_s: primary.queue_s?.p95 ?? null,
      runs: sum((w) => w.sample), completed, jobs_sampled_runs: sum((w) => w.compute?.sampled_runs), runner_min_7d_est: Math.round(runnerMin), runner_min_per_day_est: Math.round(runnerMin / windowDays),
      runner_label: sampleShare >= 1 ? 'MEASURED' : 'ESTIMATE', job_sample_share: sampleShare,
      billable_min_30d_est: vis === 'private' ? Math.round((billable * 30) / windowDays) : 0,
      allowance_share: vis === 'private' ? r1((billable * 30) / windowDays / allowance) : 0,
      failure_rate: r1(sum((w) => w.failure) / ran * 1000) / 1000, flaky_suspect_rate: r1(sum((w) => w.flaky_suspect) / ran * 1000) / 1000,
      superseded_share: r1(sum((w) => w.superseded_cancel) / Math.max(1, completed) * 1000) / 1000,
      critical_job_min_p50: min(c.critical_job_s_p50), critical_share_p50: c.critical_share_p50 ?? null,
      parallel_efficiency_p50: c.efficiency_p50 ?? null, fan_out_p50: c.fan_out_p50 ?? null, peak_parallel_p50: c.peak_parallel?.p50 ?? null, peak_parallel_max: c.peak_parallel?.max ?? null,
      top_queue_job: primary.queue_by_job?.[0] ? { job: primary.queue_by_job[0].job, p95_s: primary.queue_by_job[0].p95 } : null,
    };
    row.bottlenecks = bottlenecks(row);
    repos.push(row);
  }
  repos.sort((a, b) => b.runner_min_7d_est - a.runner_min_7d_est);
  const total = repos.reduce((a, r) => a + r.runner_min_per_day_est, 0);
  return {
    window_days: windowDays, thresholds: THRESHOLDS,
    account: { runner_min_per_day_est: total, avg_concurrent_jobs_24h_est: r1(total / 1440), avg_concurrent_jobs_12h_est: r1(total / 720), cap: 20, label: 'ESTIMATE' },
    repos,
  };
}

export function bottlenecks(r) {
  const out = [];
  if (r.queue_p95_s !== null && r.queue_p95_s > THRESHOLDS.queueP95s) out.push(`queue P95 ${r.queue_p95_s}s over ${THRESHOLDS.queueP95s}s`);
  if (r.failure_rate > THRESHOLDS.failureRate) out.push(`failure ${Math.round(r.failure_rate * 100)}% of runs`);
  if (r.superseded_share > THRESHOLDS.supersededShare) out.push(`superseded ${Math.round(r.superseded_share * 100)}% of runs`);
  if (r.critical_share_p50 !== null && r.critical_share_p50 > THRESHOLDS.criticalShare && (r.critical_job_min_p50 ?? 0) >= 5 && (r.peak_parallel_max ?? 0) >= 2) out.push(`one job is ${Math.round(r.critical_share_p50 * 100)}% of the run (${r.critical_job_min_p50} min): shard or speed up`);
  if (r.parallel_efficiency_p50 !== null && r.parallel_efficiency_p50 < THRESHOLDS.efficiency && (r.peak_parallel_max ?? 0) >= 4) out.push(`parallel efficiency ${r.parallel_efficiency_p50} at peak width ${r.peak_parallel_max}: long tail or idle shards`);
  if (r.flaky_suspect_rate > THRESHOLDS.flakyRate && r.completed >= 20) out.push(`flaky proxy ${Math.round(r.flaky_suspect_rate * 1000) / 10}%`);
  if ((r.jobs_sampled_runs ?? 0) === 0) out.push('no job data (no compute figures)');
  return out;
}

export function toMarkdown(rep) {
  const f = (v, d = 'n/a') => (v === null || v === undefined ? d : typeof v === 'number' ? Math.round(v * 100) / 100 : v);
  const L = [];
  L.push(`# Unified CI metrics report, ${rep.window_days} day window`, '',
    `Account load: about ${rep.account.runner_min_per_day_est} runner-min/day (${rep.account.label}), about ${rep.account.avg_concurrent_jobs_24h_est} average concurrent jobs over 24 h and ${rep.account.avg_concurrent_jobs_12h_est} over a 12 h working day, against a cap of ${rep.account.cap}.`, '',
    '| repo | vis | primary workflow | P50 / P95 min | PR P50 / P95 | queue P50 / P95 s | runner-min/day (label, sample share) | billable 30d (share of allowance) | fail | flake proxy | superseded | critical job min (share of run) | parallel eff. (fan-out, peak) | bottlenecks |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of rep.repos) {
    L.push(`| ${r.repo} | ${r.visibility} | ${r.primary_workflow} | ${f(r.duration_p50_min)} / ${f(r.duration_p95_min)} | ${f(r.pr_p50_min)} / ${f(r.pr_p95_min)} | ${f(r.queue_p50_s)} / ${f(r.queue_p95_s)} | ${r.runner_min_per_day_est} (${r.runner_label}, ${r.job_sample_share}) | ${r.visibility === 'private' ? `${r.billable_min_30d_est} (${r.allowance_share})` : '0 (public)'} | ${Math.round(r.failure_rate * 100)}% | ${Math.round(r.flaky_suspect_rate * 1000) / 10}% | ${Math.round(r.superseded_share * 100)}% | ${f(r.critical_job_min_p50)} (${f(r.critical_share_p50)}) | ${f(r.parallel_efficiency_p50)} (${f(r.fan_out_p50)}, ${f(r.peak_parallel_max)}) | ${r.bottlenecks.join('; ') || 'none over threshold'} |`);
  }
  return L.join('\n') + '\n';
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = process.argv.slice(2);
  const opt = (n) => { const i = a.indexOf(`--${n}`); return i >= 0 ? a[i + 1] : undefined; };
  const rows = fs.readFileSync(a[0], 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((r) => !r.error);
  const rep = buildReport(rows, { allowance: Number(opt('allowance') ?? 2000), windowDays: rows[0]?.window_days ?? 7 });
  if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify(rep, null, 2) + '\n');
  const md = toMarkdown(rep);
  if (opt('md')) fs.writeFileSync(opt('md'), md); else process.stdout.write(md);
}
