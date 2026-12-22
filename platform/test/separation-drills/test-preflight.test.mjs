import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBuildId, checkBuildId, isTestUrl, preflight, evaluateG08Prerequisites, G08_PREFLIGHT_PREREQ_IDS, DS3_COMMIT, BUILD_ID_URL } from './test-preflight.mjs';

const good = { buildId: 'bdf86560' + 'a'.repeat(32), builtAt: '2026-12-20T10:00:00Z' };
const oldBody = { buildId: 'a71799ff' + 'b'.repeat(32), builtAt: '2026-12-20T09:44:25Z' };
const old = oldBody;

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

test('DS-4b G08 Reading A: a matching TEST build alone is NOT READY — exact unmet prerequisite ids are reported', async () => {
  const fake = (body) => async () => ({ ok: true, status: 200, json: async () => body });
  const res = await preflight({ gate: 'G08', fetchImpl: fake(good) });
  assert.equal(res.decision, 'BLOCKED');
  assert.match(res.reason, /G08 Reading-A prerequisites unmet/);
  for (const id of G08_PREFLIGHT_PREREQ_IDS) assert.ok(res.reason.includes(id), `preflight reason names ${id}`);
  assert.match(res.reason, /G08-P4 \(NOT_MET\)/);
  assert.match(res.reason, /G08-P5 \(NOT_MET\)/);
  assert.match(res.reason, /G08-P6 \(NOT_MET\)/);
  assert.match(res.reason, /G08-P7 \(UNPINNED\)/);
  assert.equal(res.buildId, good.buildId);
  assert.equal(res.unmetPrerequisites.length, 6);
  assert.deepEqual(res.unmetPrerequisites.map((u) => u.id), ['G08-P1', 'G08-P2', 'G08-P4', 'G08-P5', 'G08-P6', 'G08-P7']);
});

test('DS-4b G08 Reading A: READY only when the prerequisite gate is met with evidence AND the build matches', async () => {
  const fake = (body) => async () => ({ ok: true, status: 200, json: async () => body });
  const fs = await import('node:fs');
  const here = path.dirname(fileURLToPath(import.meta.url));
  const cfg = JSON.parse(readFileSync(path.join(here, 'g08-flow.config.json'), 'utf8'));
  const dir = mkdtempSync(path.join(tmpdir(), 'g08-preflight-'));
  try {
    const basePath = path.join(dir, 'config.json');
    writeFileSync(basePath, JSON.stringify(cfg));
    // committed config -> still blocked
    assert.equal((await preflight({ gate: 'G08', fetchImpl: fake(good), g08ConfigPath: basePath })).decision, 'BLOCKED');
    // mark P1,P2,P4,P5,P6,P7 met with evidence -> READY (P8 is the preflight outcome itself)
    for (const p of cfg.prerequisites) {
      if (G08_PREFLIGHT_PREREQ_IDS.includes(p.id)) { p.met = true; p.state = 'MET'; p.evidenceRef = 'fixture-evidence'; }
    }
    writeFileSync(basePath, JSON.stringify(cfg));
    const ready = await preflight({ gate: 'G08', fetchImpl: fake(good), g08ConfigPath: basePath });
    assert.equal(ready.decision, 'READY');
    assert.equal(ready.unmetPrerequisites.length, 0);
    // an old build is still BLOCKED even with the prerequisite gate met
    const old = await preflight({ gate: 'G08', fetchImpl: fake(oldBody), g08ConfigPath: basePath });
    assert.equal(old.decision, 'BLOCKED');
    assert.match(old.reason, /older than/);
    assert.equal((await evaluateG08Prerequisites({ configPath: basePath })).ready, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
