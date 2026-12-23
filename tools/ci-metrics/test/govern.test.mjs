import test from 'node:test';
import assert from 'node:assert/strict';
import { headroom, queueSaturation, stuckRuns, timeoutCoverage, supersededAndFlaky, repeatedFailures, budgetCheck, readLive, render, T } from '../govern.mjs';
import { failStreak } from '../metrics.mjs';

const NOW = Date.parse('2026-12-23T15:00:00Z');
const ago = (m) => new Date(NOW - m * 60000).toISOString();
const job = (status, createdMin, repo = 'o/a') => ({ repo, status, created_at: ago(createdMin), started_at: ago(createdMin) });

test('headroom: OK, WARN at 18 running, ALERT at 20 running with a queue', () => {
  const run = (n, q = 0) => ({ jobs: [...Array(n).fill(0).map(() => job('in_progress', 5)), ...Array(q).fill(0).map(() => job('queued', 1))], runs: [], errors: 0 });
  assert.equal(headroom(run(5)).level, 'OK');
  assert.equal(headroom(run(18)).level, 'WARN');
  assert.equal(headroom(run(20)).level, 'WARN');
  const h = headroom(run(20, 3));
  assert.equal(h.level, 'ALERT');
  assert.equal(h.headroom, 0);
});

test('queue saturation: only jobs queued longer than M minutes count, alert above N', () => {
  const live = { jobs: [...Array(6).fill(0).map(() => job('queued', 15)), job('queued', 2), job('in_progress', 30)], runs: [], errors: 0 };
  const q = queueSaturation(live, NOW);
  assert.equal(q.waiting_over_m, 6);
  assert.equal(q.level, 'ALERT');
  assert.equal(queueSaturation({ jobs: [job('queued', 15)], runs: [], errors: 0 }, NOW).level, 'WARN');
  assert.equal(queueSaturation({ jobs: [job('queued', 3)], runs: [], errors: 0 }, NOW).level, 'OK');
});

test('stuck runs: beyond 3x P95, fallback 60 min without a baseline, only in_progress', () => {
  const live = { jobs: [], errors: 0, runs: [
    { repo: 'o/a', run_id: 1, workflow: 'ci', status: 'in_progress', run_started_at: ago(50) },
    { repo: 'o/a', run_id: 2, workflow: 'ci', status: 'in_progress', run_started_at: ago(20) },
    { repo: 'o/b', run_id: 3, workflow: 'x', status: 'in_progress', run_started_at: ago(90) },
    { repo: 'o/b', run_id: 4, workflow: 'x', status: 'queued', run_started_at: ago(500) } ] };
  const rows = [{ repo: 'o/a', workflow: 'ci', duration_s: { p95: 600 } }]; // 3x = 30 min
  const s = stuckRuns(live, rows, NOW, new Set(['o/b|x']));
  assert.deepEqual(s.map((x) => x.run_id), [3, 1]);
  assert.equal(s[0].no_timeout, true);
  assert.equal(s[1].baseline, '3x P95');
});

test('timeout coverage counts jobs and unattended workflows without concurrency', () => {
  const t = timeoutCoverage([{ repo: 'a', file: 'x.yml', no_timeout: ['j1', 'j2'], risk: 'timeout-gap+no-concurrency' }, { repo: 'a', file: 'y.yml', no_timeout: [], risk: 'ok' }, { repo: 'b', error: 'x' }]);
  assert.deepEqual([t.workflows, t.jobs_without_timeout, t.workflows_with_gap, t.unattended_no_concurrency, t.errors], [2, 2, 1, 1, 1]);
});

test('superseded and flaky alerts use thresholds and a minimum run count', () => {
  const rows = [{ repo: 'o/a', workflow: 'ci', completed: 100, cancelled: 40, skipped: 0, superseded_cancel: 40, flaky_suspect: 3 }, { repo: 'o/b', workflow: 'ci', completed: 5, cancelled: 0, skipped: 0, superseded_cancel: 0, flaky_suspect: 2 }];
  const r = supersededAndFlaky(rows);
  assert.equal(r.find((x) => x.repo === 'o/a').superseded_alert, true);
  assert.equal(r.find((x) => x.repo === 'o/a').flaky_alert, true);
  assert.equal(r.find((x) => x.repo === 'o/b').flaky_alert, false);   // under 20 runs
});

test('failStreak and repeated failures', () => {
  const r = (id, c, t) => ({ id, status: 'completed', conclusion: c, created_at: `2026-12-23T1${t}:00:00Z` });
  assert.equal(failStreak([r(1, 'success', 1), r(2, 'failure', 2), r(3, 'cancelled', 3), r(4, 'failure', 4), r(5, 'failure', 5)]), 3);
  assert.equal(failStreak([r(1, 'failure', 1), r(2, 'success', 2)]), 0);
  assert.deepEqual(repeatedFailures([{ repo: 'o/a', workflow: 'ci', main_fail_streak: 3 }, { repo: 'o/b', workflow: 'ci', main_fail_streak: 2 }]), [{ repo: 'o/a', workflow: 'ci', streak: 3 }]);
});

test('budget check: regression needs P50 over 10 percent and 1 min, or P95 over 25 percent and 2 min, and 5 PR runs', () => {
  const budgets = { a: { workflow: 'ci', pr_p50_min: 10, pr_p95_min: 20 } };
  const row = (p50, p95, n = 8) => [{ repo: 'o/a', workflow: 'ci', split: { pr: { n, p50: p50 * 60, p95: p95 * 60 } } }];
  assert.equal(budgetCheck(row(12, 20), budgets)[0].status, 'REGRESSION');
  assert.equal(budgetCheck(row(10.5, 20), budgets)[0].status, 'ok');
  assert.equal(budgetCheck(row(10, 26), budgets)[0].status, 'REGRESSION');
  assert.equal(budgetCheck(row(10, 24), budgets)[0].status, 'ok');
  assert.equal(budgetCheck(row(30, 60, 3), budgets)[0].status, 'low-sample');
  assert.equal(budgetCheck([], budgets)[0].status, 'no-data');
});

test('readLive is read-only (GET paths) and tolerates a failing repo; render produces all sections', async () => {
  const paths = [];
  const api = async (p) => { paths.push(p); if (p.includes('/bad/')) throw new Error('403'); if (p.includes('/runs?status=in_progress')) return { workflow_runs: [{ id: 9, name: 'ci', workflow_id: 1, status: 'in_progress', created_at: ago(5), run_started_at: ago(5), head_branch: 'main', event: 'push' }] }; if (p.includes('/runs?status=queued')) return { workflow_runs: [] }; return { jobs: [{ name: 'j', status: 'in_progress', created_at: ago(5), started_at: ago(5) }] }; };
  const live = await readLive(api, ['o/a', 'o/bad/x']);
  assert.equal(live.errors, 1);
  assert.equal(live.jobs.length, 1);
  assert.ok(paths.every((p) => p.startsWith('/repos/')));
  const md = render({ now: '2026-12-23T15:00:00Z', live, snapshot: [], audit: [], budgets: {} });
  for (const h of ['## 1.', '## 2.', '## 3.', '## 4.', '## 5.', '## 6.', '## 7.', '## 8.']) assert.ok(md.includes(h), h);
  assert.ok(T.limit === 20);
});
