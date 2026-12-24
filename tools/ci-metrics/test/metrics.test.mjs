import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { percentile, segmentOf, supersededIds, summarize, durationOf, dailyRow, appendRow } from '../metrics.mjs';

const fx = (n) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${n}`, import.meta.url), 'utf8'));

test('percentile: nearest rank, unsorted, empty', () => {
  const xs = Array.from({ length: 100 }, (_, i) => 100 - i);
  assert.equal(percentile(xs, 50), 50);
  assert.equal(percentile(xs, 95), 95);
  assert.equal(percentile(xs, 100), 100);
  assert.equal(percentile([7], 95), 7);
  assert.equal(percentile([], 50), null);
});

test('segmentOf', () => {
  assert.equal(segmentOf({ event: 'pull_request', head_branch: 'x' }), 'pr');
  assert.equal(segmentOf({ event: 'push', head_branch: 'main' }), 'main');
  assert.equal(segmentOf({ event: 'schedule', head_branch: 'main' }), 'main');
  assert.equal(segmentOf({ event: 'push', head_branch: 'feat' }), 'other');
});

const mk = (id, over) => ({ id, workflow_id: 1, name: 'ci', event: 'pull_request', head_branch: 'b', run_attempt: 1, status: 'completed', conclusion: 'success', created_at: '2026-12-20T10:00:00Z', run_started_at: '2026-12-20T10:00:00Z', updated_at: '2026-12-20T10:10:00Z', ...over });

test('superseded: only cancelled runs with a newer sibling', () => {
  const runs = [
    mk(1, { conclusion: 'cancelled' }),
    mk(2, { created_at: '2026-12-20T10:05:00Z' }),
    mk(3, { conclusion: 'cancelled', head_branch: 'solo' }),
  ];
  assert.deepEqual([...supersededIds(runs)], [1]);
});

test('summarize: counts, durations exclude cancelled, split, retries, queue', () => {
  const runs = [
    mk(1, {}),
    mk(2, { updated_at: '2026-12-20T10:20:00Z', conclusion: 'failure' }),
    mk(3, { conclusion: 'cancelled', created_at: '2026-12-20T09:30:00Z', run_started_at: '2026-12-20T09:30:00Z', updated_at: '2026-12-20T09:31:00Z' }),
    mk(4, { created_at: '2026-12-20T11:00:00Z', run_started_at: '2026-12-20T11:00:00Z', updated_at: '2026-12-20T11:30:00Z', event: 'push', head_branch: 'main', run_attempt: 2 }),
    mk(5, { conclusion: 'skipped', created_at: '2026-12-20T09:00:00Z', head_branch: 'z' }),
  ];
  const jobs = new Map([[1, [
    { conclusion: 'success', created_at: '2026-12-20T10:00:00Z', started_at: '2026-12-20T10:00:30Z' },
    { conclusion: 'skipped', created_at: '2026-12-20T10:00:00Z', started_at: '2026-12-20T10:00:00Z' },
  ]]]);
  const [w] = summarize(runs, jobs);
  assert.equal(w.sample, 5);
  assert.equal(w.failure, 1);
  assert.equal(w.cancelled, 1);
  assert.equal(w.skipped, 1);
  assert.equal(w.skipped_jobs, 1);
  assert.equal(w.retries, 1);
  assert.equal(w.superseded_cancel, 1);
  assert.equal(w.superseded_cancel_share, 1);
  assert.equal(w.duration_s.max, 1800);
  assert.equal(w.duration_s.p50, 1200);
  assert.equal(w.queue_s.p50, 30);
  assert.equal(w.queue_s.jobs, 1);
  assert.equal(w.split.main.n, 1);
  assert.equal(w.split.pr.n, 4);
  assert.equal(w.split.other.n, 0);
  assert.equal(w.split.pr.failure, 1);
});

test('recorded fixtures from the API shape summarize without error', () => {
  const runs = fx('runs-recorded.json');
  const jobs = new Map([[runs[0].id, fx('jobs-recorded.json').jobs]]);
  const out = summarize(runs, jobs);
  assert.equal(out.reduce((a, w) => a + w.sample, 0), runs.length);
  for (const w of out) {
    assert.ok(w.split.pr.n + w.split.main.n + w.split.other.n === w.sample);
    assert.ok(w.failure + w.cancelled + w.skipped <= w.completed);
  }
  assert.ok(durationOf(runs.find((r) => r.status === 'completed')) >= 0);
});

test('appendRow is idempotent per (date, repo)', () => {
  const row = dailyRow('o/r', '2026-12-23', 7, summarize([mk(1, {})]));
  const a = appendRow('', row);
  assert.equal(a.added, true);
  const b = appendRow(a.text, row);
  assert.equal(b.added, false);
  assert.equal(b.text, a.text);
  const c = appendRow(a.text, { ...row, date: '2026-12-24' });
  assert.equal(c.text.trim().split('\n').length, 2);
  assert.equal(appendRow(a.text, { ...row, repo: 'o/other' }).added, true);
});

import { splitRange, dedupeById } from '../metrics.mjs';
test('splitRange halves a range, refuses tiny ranges; dedupeById keeps first', () => {
  const [a, b] = splitRange(0, 1000000);
  assert.equal(a[0], 0);
  assert.equal(b[1], 1000000);
  assert.equal(b[0], a[1] + 1);
  assert.equal(splitRange(0, 59999), null);
  assert.deepEqual(dedupeById([{ id: 1 }, { id: 2 }, { id: 1, x: 1 }]), [{ id: 1 }, { id: 2 }]);
});
