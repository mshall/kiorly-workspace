import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRow, toMarkdown } from '../repo-health-table.mjs';

const run = (id, conclusion, start, end, extra = {}) => ({ id, status: 'completed', conclusion, run_started_at: `2026-12-20T10:${start}Z`, created_at: `2026-12-20T10:${start}Z`, updated_at: `2026-12-20T10:${end}Z`, ...extra });
const job = (c, s, e) => ({ conclusion: 'success', created_at: `2026-12-20T10:${c}Z`, started_at: `2026-12-20T10:${s}Z`, completed_at: `2026-12-20T10:${e}Z` });

test('buildRow: runs/day from total, wall percentiles, failure %, queue, minutes/day', () => {
  const runs = [run(1, 'success', '00:00', '10:00'), run(2, 'failure', '00:00', '20:00'), run(3, 'success', '00:00', '30:00'), run(4, 'cancelled', '00:00', '01:00')];
  const jobsByRun = new Map([[1, [job('00:00', '00:30', '10:00'), job('00:00', '02:00', '05:00')]]]);
  const r = buildRow({ repo: 'mshall/x', totalCount: 28, runs, jobsByRun, days: 7 });
  assert.equal(r.repo, 'x');
  assert.equal(r.runs_per_day, 4);
  assert.equal(r.wall_p50_min, 20);
  assert.equal(r.wall_p95_min, 30);
  assert.equal(r.failure_pct, 33.3);
  assert.equal(r.queue_p50_s, 30);
  assert.equal(r.queue_p95_s, 120);
  // mean 12.5 min per run (9.5 + 3), 28 total x 4/4 completed = 28 runs / 7 d
  assert.equal(r.minutes_per_day_est, 50);
  assert.equal(r.job_runs_sampled, 1);
});

test('buildRow: empty input gives nulls, no throw', () => {
  const r = buildRow({ repo: 'a/b', totalCount: 0, runs: [], days: 7 });
  assert.equal(r.runs_per_day, 0);
  assert.equal(r.wall_p50_min, null);
  assert.equal(r.failure_pct, null);
  assert.equal(r.minutes_per_day_est, null);
});

test('toMarkdown: one table, sorted by minutes/day, total row, n/a for missing', () => {
  const md = toMarkdown([
    { repo: 'small', runs_per_day: 1, wall_p50_min: 1, wall_p95_min: 2, failure_pct: 0, queue_p50_s: 1, queue_p95_s: 2, minutes_per_day_est: 5, runs_read: 7, runs_total: 7 },
    { repo: 'big', runs_per_day: 10, wall_p50_min: 5, wall_p95_min: 9, failure_pct: 20, queue_p50_s: 3, queue_p95_s: 90, minutes_per_day_est: 100, runs_read: 70, runs_total: 70 },
    { repo: 'none', runs_per_day: null, runs_read: 0, runs_total: 0 },
  ]);
  const lines = md.trim().split('\n');
  assert.equal(lines.length, 2 + 3 + 1);
  assert.match(lines[2], /^\| big \|/);
  assert.match(lines[4], /^\| none \| n\/a \|/);
  assert.match(lines[5], /\*\*total\*\* \| 11 .* 105 \|/);
});
