import test from 'node:test';
import assert from 'node:assert/strict';
import { assertLocalDatabaseUrl, NonLocalDatabaseError } from '../guard.mjs';
import { generateProviders, generateSlots, SPECIALTIES } from '../generate.mjs';
import { percentile, summarize } from '../stats.mjs';
import { runSizes } from '../harness.mjs';

test('generator is deterministic and has the requested size', () => {
  for (const n of [100, 1000, 10000]) {
    const a = generateProviders(n);
    const b = generateProviders(n);
    assert.equal(a.id.length, n);
    assert.deepEqual(a, b);
    assert.ok(a.specialty.every((s) => SPECIALTIES.includes(s)));
    assert.equal(new Set(a.id).size, n);
  }
  assert.notDeepEqual(generateProviders(100, 1).city, generateProviders(100, 2).city);
});

test('generator output is synthetic only', () => {
  const p = generateProviders(50);
  assert.ok(p.name.every((n) => /^Provider \d{6}$/.test(n)));
});

test('slots: days x perDay per provider, booked ratio near target', () => {
  const s = generateSlots(100, { days: 14, perDay: 4, booked: 0.6 });
  assert.equal(s.provider_id.length, 100 * 14 * 4);
  const ratio = s.is_booked.filter(Boolean).length / s.is_booked.length;
  assert.ok(Math.abs(ratio - 0.6) < 0.03);
});

test('generator rejects bad counts', () => {
  assert.throws(() => generateProviders(0), RangeError);
});

test('guard accepts localhost variants', () => {
  for (const h of ['localhost', '127.0.0.1', '[::1]']) {
    const c = assertLocalDatabaseUrl(`postgres://u:p@${h}:5555/capacity_harness`);
    assert.equal(c.port, 5555);
    assert.equal(c.database, 'capacity_harness');
  }
});

test('guard refuses non-local hosts and bypass attempts', () => {
  const bad = [
    'postgres://u:p@db.example.com:5432/capacity_x',
    'postgres://u:p@10.0.0.5:5432/capacity_x',
    'postgres://u:p@kx-test.cluster-ro-abc.eu-west-1.rds.amazonaws.com/capacity_x',
    'postgres://u:p@localhost.evil.com/capacity_x',
    'postgres://u:p@localhost:5432/capacity_x?host=db.example.com',
    'postgres://u:p@localhost:5432/capacity_x?hostaddr=10.0.0.5',
    'postgres://u:p@localhost,db.example.com:5432/capacity_x',
    'postgres://u:p@localhost@db.example.com/capacity_x',
    'postgres:///capacity_x',
    'postgres://u:p@localhost:5432/production',
    'mysql://u:p@localhost/capacity_x',
    '',
    undefined,
    'not a url',
  ];
  for (const url of bad) assert.throws(() => assertLocalDatabaseUrl(url), NonLocalDatabaseError, String(url));
});

test('runSizes checks the guard before connecting', async () => {
  let connected = false;
  await assert.rejects(runSizes(async () => { connected = true; }, 'postgres://u:p@db.example.com/capacity_x', [100]), NonLocalDatabaseError);
  assert.equal(connected, false);
});

test('stats percentiles', () => {
  const xs = Array.from({ length: 100 }, (_, i) => i + 1);
  assert.equal(percentile(xs, 50), 50);
  assert.equal(percentile(xs, 95), 95);
  assert.equal(summarize([3, 1, 2]).p50, 2);
});
