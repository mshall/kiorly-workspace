import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { summarize, queueByJob, queueStats } from '../metrics.mjs';
import { activeJobCounts, sampleActiveJobs, concurrencySummary, mergeFlow, repoHealth, seriesRow, upsertSeries, assertCountsOnly } from '../series.mjs';
import { parseSeries, render, sparkline } from '../dashboard.mjs';

const fx = (n) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${n}`, import.meta.url), 'utf8'));
const job = (name, created, started, conclusion = 'success') => ({ name, created_at: created, started_at: started, conclusion, status: 'completed' });

test('queueByJob: folds matrix suffix, skips skipped and unfinished, sorts by p95', () => {
  const jobs = [
    job('shard (1)', '2026-12-23T10:00:00Z', '2026-12-23T10:00:10Z'),
    job('shard (2)', '2026-12-23T10:00:00Z', '2026-12-23T10:02:00Z'),
    job('lint', '2026-12-23T10:00:00Z', '2026-12-23T10:00:02Z'),
    job('lint', '2026-12-23T10:00:00Z', '2026-12-23T10:00:00Z', 'skipped'),
    { name: 'pending', created_at: '2026-12-23T10:00:00Z', started_at: '2026-12-23T10:00:00Z', conclusion: null, status: 'queued' },
  ];
  const q = queueByJob(jobs);
  assert.deepEqual(q.map((x) => [x.job, x.jobs, x.p50, x.p95, x.max]), [['shard', 2, 10, 120, 120], ['lint', 1, 2, 2, 2]]);
  assert.deepEqual(queueStats(jobs), { jobs: 3, p50: 10, p95: 120, max: 120 });
});

test('summarize exposes queue_by_job and flaky_suspect, recorded fixture still parses', () => {
  const run = (id, o) => ({ id, workflow_id: 1, name: 'ci', event: 'push', head_branch: 'main', run_attempt: 1, status: 'completed', conclusion: 'success', created_at: '2026-12-23T10:00:00Z', run_started_at: '2026-12-23T10:00:00Z', updated_at: '2026-12-23T10:05:00Z', ...o });
  const runs = [run(1, {}), run(2, { run_attempt: 2 }), run(3, { run_attempt: 2, conclusion: 'failure' })];
  const jobs = new Map([[1, [job('build', '2026-12-23T10:00:00Z', '2026-12-23T10:00:30Z')]]]);
  const [w] = summarize(runs, jobs);
  assert.equal(w.flaky_suspect, 1);
  assert.deepEqual(w.queue_by_job, [{ job: 'build', jobs: 1, p50: 30, p95: 30, max: 30 }]);
  const rec = fx('jobs-recorded.json');
  assert.equal(queueStats(rec.jobs).jobs, 0); // queued, unfinished jobs never count as queue time
});

test('activeJobCounts and concurrencySummary', () => {
  assert.deepEqual(activeJobCounts([{ status: 'in_progress' }, { status: 'queued' }, { status: 'waiting' }, { status: 'completed' }]), { running: 1, queued: 2 });
  const s = concurrencySummary([{ running: 5, queued: 0 }, { running: 20, queued: 4 }, { running: 18, queued: 1, errors: 1 }, { running: 20, queued: 0 }], { limit: 20, intervalS: 120 });
  assert.equal(s.running_peak, 20); assert.equal(s.queued_peak, 4); assert.equal(s.share_at_limit, 50); assert.equal(s.sample_errors, 1); assert.equal(s.samples, 4);
  assert.equal(concurrencySummary([]).running_peak, null);
});

test('sampleActiveJobs is read-only (GET paths only) and tolerates a failing repo', async () => {
  const calls = [];
  const api = async (p) => {
    calls.push(p);
    if (p.startsWith('/repos/o/bad/')) throw new Error('500');
    if (p.includes('status=in_progress')) return { workflow_runs: [{ id: 7 }] };
    if (p.includes('status=queued')) return { workflow_runs: [{ id: 8 }, { id: 7 }] };
    return { jobs: [{ status: 'in_progress' }, { status: 'queued' }] };
  };
  const r = await sampleActiveJobs(api, ['o/good', 'o/bad']);
  assert.deepEqual([r.running, r.queued, r.errors], [2, 2, 1]);
  assert.ok(calls.every((c) => c.startsWith('/repos/')));
  assert.equal(calls.filter((c) => c.includes('/runs/7/jobs')).length, 1);
});

test('mergeFlow: merged in window, created-to-merged percentiles, open and stale, unmerged closes', () => {
  const now = Date.parse('2026-12-23T12:00:00Z');
  const m = mergeFlow(fx('pulls-recorded.json'), now, 86400000);
  assert.deepEqual(m, { merged: 2, created_to_merged_p50_min: 60, created_to_merged_p95_min: 210, open: 2, stale_gt3d: 1, closed_unmerged: 1 });
});

test('repoHealth: counts, largest sizes and extensions only, no paths', () => {
  const h = repoHealth(fx('tree-recorded.json'), { top: 2 });
  assert.deepEqual(h, { files: 4, bytes_total: 3000000 + 1048576 + 1200 + 300, blobs_over_1mb: 2, largest: [{ bytes: 3000000, ext: 'png' }, { bytes: 1048576, ext: 'tgz' }], truncated: false });
  assert.ok(!JSON.stringify(h).includes('hero'));
});

const sampleRow = (date, repo = 'clinic', p95 = 600) => seriesRow({
  repo: `mshall/${repo}`, date, snapshotUtc: `${date}T04:00:00Z`,
  wfs: [{ workflow: 'ci', sample: 12, failure: 2, cancelled: 1, superseded_cancel: 1, retries: 1, flaky_suspect: 1, duration_s: { p50: 300, p95 }, queue_s: { p95: 20 } }],
  jobs: [job('build', '2026-12-23T10:00:00Z', '2026-12-23T10:00:20Z')], merge: { merged: 1, created_to_merged_p50_min: 30, open: 2 }, health: { blobs_over_1mb: 1 },
});

test('seriesRow: counts-only shape and sample_ok flag', () => {
  const r = sampleRow('2026-12-23');
  assert.equal(r.repo, 'clinic'); assert.equal(r.v, 1); assert.equal(r.primary.sample_ok, true); assert.equal(r.queue_s.p95, 20); assert.equal(r.flaky_suspect, 1);
  assert.equal(seriesRow({ repo: 'o/r', date: 'd', wfs: [{ workflow: 'x', sample: 3, failure: 0, cancelled: 0, superseded_cancel: 0, retries: 0, duration_s: {}, queue_s: {} }] }).primary.sample_ok, false);
  assertCountsOnly(r);
  assert.throws(() => assertCountsOnly({ x: 'ghp_abc' }));
  assert.throws(() => assertCountsOnly({ x: 'someone@example.com' }));
});

test('upsertSeries: add, replace only today, keep earlier days, sorted, idempotent', () => {
  let t = '';
  t = upsertSeries(t, sampleRow('2026-12-22'), '2026-12-23').text;
  t = upsertSeries(t, sampleRow('2026-12-23', 'account'), '2026-12-23').text;
  const r1 = upsertSeries(t, sampleRow('2026-12-23', 'clinic'), '2026-12-23'); t = r1.text;
  assert.equal(r1.action, 'added');
  const r2 = upsertSeries(t, sampleRow('2026-12-23', 'clinic', 900), '2026-12-23');
  assert.equal(r2.action, 'replaced');
  assert.equal(parseSeries(r2.text).find((r) => r.repo === 'clinic' && r.date === '2026-12-23').primary.p95_s, 900);
  const r3 = upsertSeries(r2.text, sampleRow('2026-12-22', 'clinic', 1), '2026-12-23');
  assert.equal(r3.action, 'kept'); assert.equal(r3.text, r2.text);
  const lines = parseSeries(r2.text);
  assert.deepEqual(lines.map((r) => `${r.date}/${r.repo}`), ['2026-12-22/clinic', '2026-12-23/account', '2026-12-23/clinic']);
  const c = upsertSeries(r2.text, { date: '2026-12-23', repo: '_all', kind: 'concurrency', samples: 3, running_peak: 20 }, '2026-12-23');
  assert.equal(c.action, 'added'); assert.equal(parseSeries(c.text).length, 4);
});

test('dashboard: self-contained, escapes, no scripts or network, handles short series and concurrency rows', () => {
  let t = '';
  for (const [d, p] of [['2026-12-21', 500], ['2026-12-22', 700], ['2026-12-23', 600]]) t = upsertSeries(t, sampleRow(d, 'clinic', p), '2026-12-23').text;
  t = upsertSeries(t, { date: '2026-12-23', repo: '_all', kind: 'concurrency', samples: 30, running_peak: 20, running_p95: 19, queued_peak: 5, share_at_limit: 10 }, '2026-12-23').text;
  const html = render(parseSeries(t));
  assert.ok(html.includes('<polyline'));
  assert.ok(html.includes('Concurrency samples'));
  assert.ok(!/<script|https?:\/\/|<link|<img|src=/i.test(html));
  assert.ok(sparkline([1]).includes('n&lt;2'));
  const evil = render([{ date: '2026-12-23', repo: '<b>x</b>', runs: 1 }]);
  assert.ok(!evil.includes('<b>x</b>') && evil.includes('&lt;b&gt;'));
  assert.ok(render([]).includes('no data'));
});
