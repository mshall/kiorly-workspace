import test from 'node:test';
import assert from 'node:assert/strict';
import { latestHealth, checkBudgets } from '../budget.mjs';

const row = (repo, date, health) => JSON.stringify({ v: 1, repo, date, health });
const budgets = { a: { files: 100, bytes_total: 1000, blobs_over_1mb: 2 }, b: { files: 5 }, c: { files: 5 } };

test('latestHealth keeps the newest row per repo and ignores concurrency and health-less rows', () => {
  const m = latestHealth([row('a', '2026-12-22', { files: 1 }), row('a', '2026-12-23', { files: 2 }), row('a', '2026-12-21', { files: 9 }), JSON.stringify({ kind: 'concurrency', repo: 'a', date: '2026-12-24' }), JSON.stringify({ repo: 'z', date: '2026-12-23' }), 'not json', '']);
  assert.deepEqual([...m.keys()], ['a']);
  assert.equal(m.get('a').health.files, 2);
});

test('checkBudgets: ok, over with the exceeding metrics, no-data, no-budget', () => {
  const m = latestHealth([row('a', '2026-12-23', { files: 101, bytes_total: 10, blobs_over_1mb: 2 }), row('b', '2026-12-23', { files: 5 }), row('d', '2026-12-23', { files: 1 })]);
  const r = Object.fromEntries(checkBudgets(m, budgets).map((x) => [x.repo, x]));
  assert.equal(r.a.status, 'over');
  assert.deepEqual(r.a.over, [{ metric: 'files', value: 101, max: 100 }]);
  assert.equal(r.b.status, 'ok');
  assert.equal(r.c.status, 'no-data');
  assert.equal(r.d.status, 'no-budget');
});
