// Pure logic: compute consumption, critical path and parallel efficiency from job timings (V47 D-E). No network.
// Labels: the per-run numbers are MEASURED from the jobs fetched; totals extrapolate the sampled mean over all
// completed runs and are an ESTIMATE (the `sample_share` field says how much of the runs was actually read).
import { percentile } from './metrics.mjs';

const t = (s) => (s ? Date.parse(s) : NaN);
const r1 = (x) => (x === null || x === undefined || Number.isNaN(x) ? null : Math.round(x * 10) / 10);
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** One run: only completed jobs that really ran (started and completed, not skipped). */
export function runCompute(jobs) {
  const js = (jobs ?? []).filter((j) => j.conclusion && j.conclusion !== 'skipped' && t(j.started_at) <= t(j.completed_at))
    .map((j) => ({ s: t(j.started_at), e: t(j.completed_at) })).filter((j) => Number.isFinite(j.s) && Number.isFinite(j.e));
  if (!js.length) return null;
  const secs = js.map((j) => (j.e - j.s) / 1000);
  const runner_s = secs.reduce((a, b) => a + b, 0);
  // GitHub bills each job rounded UP to a whole minute (minimum 1). Only relevant for private repos.
  const billable_min = secs.reduce((a, d) => a + Math.max(1, Math.ceil(d / 60)), 0);
  const span_s = (Math.max(...js.map((j) => j.e)) - Math.min(...js.map((j) => j.s))) / 1000;
  const ev = js.flatMap((j) => [[j.s, 1], [j.e, -1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let cur = 0, peak = 0;
  for (const [, d] of ev) { cur += d; if (cur > peak) peak = cur; }
  const critical_job_s = Math.max(...secs);
  return {
    jobs: js.length, runner_s, billable_min, span_s, peak_parallel: peak, critical_job_s,
    fan_out: span_s > 0 ? runner_s / span_s : null,                       // average jobs running during the run
    efficiency: span_s > 0 && peak > 0 ? runner_s / (span_s * peak) : null, // 1 = peak width used the whole time
    critical_share: span_s > 0 ? Math.min(1, critical_job_s / span_s) : null, // longest job / execution span (1 = one job is the run)
  };
}

/** Per workflow: stats over the sampled runs and an extrapolated total. `runs` = all runs of the workflow. */
export function summarizeCompute(runs, jobsByRun) {
  const done = runs.filter((r) => r.status === 'completed');
  const per = done.map((r) => runCompute(jobsByRun.get(r.id))).filter(Boolean);
  if (!per.length) return { sampled_runs: 0, completed_runs: done.length, sample_share: 0, label: 'NO-JOB-DATA' };
  const col = (k) => per.map((p) => p[k]).filter((x) => x !== null);
  const meanMin = mean(per.map((p) => p.runner_s / 60));
  const meanBill = mean(per.map((p) => p.billable_min));
  return {
    sampled_runs: per.length,
    completed_runs: done.length,
    sample_share: r1(per.length / Math.max(1, done.length)),
    runner_min_per_run: { p50: r1(percentile(per.map((p) => p.runner_s / 60), 50)), p95: r1(percentile(per.map((p) => p.runner_s / 60), 95)), mean: r1(meanMin) },
    billable_min_per_run_mean: r1(meanBill),
    est_runner_min_total: Math.round(meanMin * done.length),          // ESTIMATE (mean of sample x completed runs)
    est_billable_min_total: Math.round(meanBill * done.length),       // ESTIMATE, matters only for private repos
    critical_job_s_p50: r1(percentile(col('critical_job_s'), 50)),
    critical_share_p50: r1(percentile(col('critical_share'), 50) * 100) / 100,
    span_s_p50: r1(percentile(col('span_s'), 50)),
    peak_parallel: { p50: percentile(col('peak_parallel'), 50), max: Math.max(...col('peak_parallel')) },
    fan_out_p50: r1(percentile(col('fan_out'), 50)),
    efficiency_p50: r1(percentile(col('efficiency'), 50) * 100) / 100,
    label: per.length === done.length ? 'MEASURED' : 'ESTIMATE',
  };
}

/** Evenly spread pick of at most `cap` items (stable, oldest and newest included) to avoid newest-only bias. */
export function spreadSample(items, cap) {
  if (items.length <= cap) return items;
  const out = [];
  for (let i = 0; i < cap; i++) out.push(items[Math.round((i * (items.length - 1)) / (cap - 1 || 1))]);
  return [...new Set(out)];
}
