import test from 'node:test';
import assert from 'node:assert/strict';
import { runCompute, summarizeCompute, spreadSample } from '../compute.mjs';
import { summarize } from '../metrics.mjs';

const j = (s, e, conclusion = 'success') => ({ conclusion, started_at: `2026-12-20T10:${s}Z`, completed_at: `2026-12-20T10:${e}Z` });

test('runCompute: runner seconds, billable rounding, peak parallel, critical share', () => {
  // a: 00:00-00:10 (600 s), b: 00:00-00:05 (300 s), c: 00:05-00:07:30 (150 s, bills 3 min), skipped ignored
  const r = runCompute([j('00:00', '10:00'), j('00:00', '05:00'), j('05:00', '07:30'), j('00:00', '00:00', 'skipped')]);
  assert.equal(r.jobs, 3);
  assert.equal(r.runner_s, 1050);
  assert.equal(r.billable_min, 10 + 5 + 3);
  assert.equal(r.span_s, 600);
  assert.equal(r.peak_parallel, 2);
  assert.equal(r.critical_job_s, 600);
  assert.equal(r.critical_share, 1);
  assert.equal(Math.round(r.efficiency * 1000) / 1000, 0.875);
  assert.equal(runCompute([]), null);
  assert.equal(runCompute([j('00:00', '01:00', null)]), null);
});

test('a 30 second job bills one minute', () => {
  assert.equal(runCompute([j('00:00', '00:30')]).billable_min, 1);
});

test('summarizeCompute: labels MEASURED when every run has jobs, ESTIMATE otherwise, extrapolates the mean', () => {
  const runs = [1, 2, 3, 4].map((id) => ({ id, status: 'completed', conclusion: 'success' }));
  const jobs = new Map([[1, [j('00:00', '10:00')]], [2, [j('00:00', '20:00')]]]);
  const s = summarizeCompute(runs, jobs);
  assert.equal(s.sampled_runs, 2);
  assert.equal(s.sample_share, 0.5);
  assert.equal(s.est_runner_min_total, 60); // mean 15 x 4 runs
  assert.equal(s.label, 'ESTIMATE');
  const all = new Map(runs.map((r) => [r.id, [j('00:00', '10:00')]]));
  assert.equal(summarizeCompute(runs, all).label, 'MEASURED');
  assert.equal(summarizeCompute(runs, new Map()).label, 'NO-JOB-DATA');
});

test('summarize carries the compute block additively', () => {
  const runs = [{ id: 1, workflow_id: 1, name: 'ci', event: 'push', head_branch: 'main', status: 'completed', conclusion: 'success', created_at: '2026-12-20T10:00:00Z', run_started_at: '2026-12-20T10:00:00Z', updated_at: '2026-12-20T10:10:00Z' }];
  const [w] = summarize(runs, new Map([[1, [j('00:00', '10:00')]]]));
  assert.equal(w.compute.est_runner_min_total, 10);
});

test('spreadSample: all when small, evenly spaced with both ends otherwise', () => {
  assert.deepEqual(spreadSample([1, 2, 3], 5), [1, 2, 3]);
  const s = spreadSample(Array.from({ length: 101 }, (_, i) => i), 5);
  assert.deepEqual(s, [0, 25, 50, 75, 100]);
});
