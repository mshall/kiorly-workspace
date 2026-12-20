import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBuildId, checkBuildId, isTestUrl, preflight, DS3_COMMIT, BUILD_ID_URL } from './test-preflight.mjs';

const good = { buildId: 'bdf86560' + 'a'.repeat(32), builtAt: '2026-12-20T10:00:00Z' };
const old = { buildId: 'a71799ff' + 'b'.repeat(32), builtAt: '2026-12-20T09:44:25Z' };

test('DS-4b: build-id parsing requires a 40-hex commit', () => {
  assert.equal(parseBuildId(good).ok, true);
  assert.equal(parseBuildId({ buildId: 'nope' }).ok, false);
  assert.equal(parseBuildId(null).ok, false);
});

test('DS-4b: DS-3 is required — bdf86560 or a descendant is READY, older build is BLOCKED', () => {
  assert.equal(checkBuildId(parseBuildId(good)).ready, true);
  assert.equal(checkBuildId(parseBuildId(old)).ready, false);
  assert.match(checkBuildId(parseBuildId(old)).reason, /older than/);
  assert.equal(DS3_COMMIT, 'bdf86560');
});

test('DS-4b: only the AWS TEST admin host is allowed (never production/pilot)', () => {
  assert.equal(isTestUrl(BUILD_ID_URL), true);
  assert.equal(isTestUrl('https://admin.kiorly.com/build-id.json'), false);
  assert.equal(isTestUrl('http://admin.test.kiorly.com/build-id.json'), false);
});

test('DS-4b: preflight is READY only for a matching TEST build, BLOCKED otherwise', async () => {
  const fake = (body) => async () => ({ ok: true, status: 200, json: async () => body });
  const ready = await preflight({ gate: 'G06', fetchImpl: fake(good) });
  assert.equal(ready.decision, 'READY');
  const blocked = await preflight({ gate: 'G06', fetchImpl: fake(old) });
  assert.equal(blocked.decision, 'BLOCKED');
  const badGate = await preflight({ gate: 'G99', fetchImpl: fake(good) });
  assert.equal(badGate.decision, 'BLOCKED');
  const prod = await preflight({ gate: 'G06', url: 'https://admin.kiorly.com/build-id.json', fetchImpl: fake(good) });
  assert.equal(prod.decision, 'BLOCKED');
});
