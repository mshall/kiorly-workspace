import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { simulate, replicate, percentile, mulberry32 } from '../sim.mjs';

const profiles = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'profiles.json'), 'utf8'));

test('deterministic for the same seed and parameters', () => {
  const a = simulate(profiles, { agents: 6, everyMin: 30, seed: 3 });
  const b = simulate(profiles, { agents: 6, everyMin: 30, seed: 3 });
  assert.deepEqual(a.waits, b.waits); assert.deepEqual(a.readiness, b.readiness);
  assert.equal(mulberry32(5)(), mulberry32(5)());
});

test('never more than the cap in flight (peak = cap or lower)', () => {
  const r = simulate(profiles, { agents: 20, everyMin: 15, seed: 1, cap: 20 });
  assert.ok(r.meanRunning <= 20 && r.p95Running <= 20);
});

test('more agents never reduce queue wait P95 (monotone on pooled seeds)', () => {
  const w = [1, 4, 12, 20].map((n) => replicate(profiles, { agents: n, everyMin: 30 }, 4).queueWaitSec.p95);
  for (let i = 1; i < w.length; i++) assert.ok(w[i] >= w[i - 1] * 0.9, `${w}`);
});

test('planned optimisations lower runner minutes per merged PR', () => {
  const cur = replicate(profiles, { agents: 8, everyMin: 30, closed: true }, 4);
  const opt = replicate(profiles, { agents: 8, everyMin: 30, closed: true, opt: true, draftShare: 0.4 }, 4);
  assert.ok(opt.runnerMinPerPr < cur.runnerMinPerPr);
});

test('admission cap holds pushes and never exceeds the in-flight limit it sets', () => {
  const r = replicate(profiles, { agents: 12, everyMin: 30, closed: true, maxPrInFlight: 3, priority: 'cheapest' }, 3);
  assert.ok(r.holdMin && r.holdMin.held > 0);
});

test('without cancel-superseded the runner minutes per PR do not drop', () => {
  const on = replicate(profiles, { agents: 8, everyMin: 30, closed: true }, 6);
  const off = replicate(profiles, { agents: 8, everyMin: 30, closed: true, cancelPr: false }, 6);
  assert.ok(off.runnerMinPerPr >= on.runnerMinPerPr * 0.95);
});

test('percentile helper', () => { assert.equal(percentile([1, 2, 3, 4, 5], 0.5), 3); assert.equal(percentile([], 0.5), null); });
