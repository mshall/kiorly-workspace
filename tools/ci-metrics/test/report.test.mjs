import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReport, bottlenecks, toMarkdown } from '../report.mjs';

const wf = (repo, vis, over = {}) => ({ repo: `o/${repo}`, visibility: vis, workflow: 'ci', sample: 10, completed: 10, cancelled: 0, skipped: 0, failure: 1, flaky_suspect: 0, superseded_cancel: 0, duration_s: { p50: 600, p95: 1200 }, split: { pr: { p50: 540, p95: 1100 } }, queue_s: { p50: 10, p95: 60 }, queue_by_job: [{ job: 'x', p95: 60 }],
  compute: { sampled_runs: 10, completed_runs: 10, est_runner_min_total: 700, est_billable_min_total: 900, critical_job_s_p50: 300, critical_share_p50: 0.5, efficiency_p50: 0.6, fan_out_p50: 2, peak_parallel: { p50: 3, max: 4 } }, ...over });

test('public repo costs 0 billable minutes, private repo is scaled to 30 days against the allowance', () => {
  const rep = buildReport([wf('a', 'public'), wf('b', 'private')], { allowance: 2000, windowDays: 7 });
  const a = rep.repos.find((r) => r.repo === 'a'), b = rep.repos.find((r) => r.repo === 'b');
  assert.equal(a.billable_min_30d_est, 0);
  assert.equal(a.allowance_share, 0);
  assert.equal(b.billable_min_30d_est, Math.round((900 * 30) / 7));
  assert.equal(b.allowance_share, Math.round(((900 * 30) / 7 / 2000) * 10) / 10);
  assert.equal(a.runner_label, 'MEASURED');
  assert.equal(rep.account.runner_min_per_day_est, 200);
});

test('label is ESTIMATE when only part of the runs had job data', () => {
  const rep = buildReport([wf('a', 'public', { compute: { sampled_runs: 5, completed_runs: 10, est_runner_min_total: 100, est_billable_min_total: 100 } })]);
  assert.equal(rep.repos[0].runner_label, 'ESTIMATE');
  assert.equal(rep.repos[0].job_sample_share, 0.5);
});

test('bottleneck rules fire on queue, failure, superseded, dominant job, flat parallelism, missing data', () => {
  const r = { queue_p95_s: 500, failure_rate: 0.5, superseded_share: 0.4, critical_share_p50: 0.9, critical_job_min_p50: 12, parallel_efficiency_p50: 0.1, peak_parallel_max: 10, flaky_suspect_rate: 0.1, completed: 50, job_sample_share: 0, jobs_sampled_runs: 0, peak_parallel_max: 10 };
  assert.equal(bottlenecks(r).length, 7);
  assert.deepEqual(bottlenecks({ queue_p95_s: 10, failure_rate: 0, superseded_share: 0, critical_share_p50: 0.4, critical_job_min_p50: 2, parallel_efficiency_p50: 0.8, peak_parallel_max: 2, flaky_suspect_rate: 0, completed: 5, job_sample_share: 1, jobs_sampled_runs: 5 }), []);
});

test('markdown has one row per repo and the account line', () => {
  const md = toMarkdown(buildReport([wf('a', 'public'), wf('b', 'private')]));
  assert.equal(md.split('\n').filter((l) => l.startsWith('| a ') || l.startsWith('| b ')).length, 2);
  assert.match(md, /Account load: about 200 runner-min\/day/);
});
