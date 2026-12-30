import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBuildId, checkBuildId, isTestUrl, preflight, evaluateG08Prerequisites, checkDeployOverlap, G08_PREFLIGHT_PREREQ_IDS, DS3_COMMIT, BUILD_ID_URL } from './test-preflight.mjs';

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

test('Q-211 IR 20261230T0232Z: deploy-overlap guard blocks on a held deploy lock, an active deploy run, or unreadable state (fail closed)', async () => {
  const notFound = () => { const e = new Error('Command failed'); e.stderr = 'An error occurred (404) when calling the HeadObject operation: Not Found'; throw e; };
  const headOk = async () => ({ stdout: '2026-12-30T02:20:00.000Z\n', stderr: '' });
  const runsExec = (byWorkflow) => async (cmd, args) => {
    if (cmd === 'aws') return notFound();
    const wf = args[args.indexOf('--workflow') + 1];
    return { stdout: JSON.stringify(byWorkflow[wf] ?? []), stderr: '' };
  };
  const free = await checkDeployOverlap({ exec: async (cmd) => { if (cmd === 'aws') return notFound(); return { stdout: '[]', stderr: '' }; } });
  assert.equal(free.ok, true);
  const held = await checkDeployOverlap({ exec: async (cmd, args) => {
    if (cmd === 'aws' && args[0] === 's3api') return headOk();
    if (cmd === 'aws') return { stdout: 'run=52664609886 repo=mshall/kiorly-marketplace at=2026-12-30T02:39:40Z\n', stderr: '' };
    return { stdout: '[]', stderr: '' };
  } });
  assert.equal(held.ok, false);
  assert.match(held.reason, /deploy lock is held/);
  assert.match(held.reason, /run=52664609886/);
  const active = await checkDeployOverlap({ exec: runsExec({ 'deploy-kx-test.yml': [{ databaseId: 52664609886, status: 'in_progress', conclusion: null, headSha: 'f8580f0a79aaaa', createdAt: '2026-12-30T02:39:39Z', updatedAt: '2026-12-30T02:40:00Z' }] }) });
  assert.equal(active.ok, false);
  assert.match(active.reason, /active deploy run 52664609886/);
  const queued = await checkDeployOverlap({ exec: runsExec({ 'deploy-kx-test-services.yml': [{ databaseId: 42, status: 'queued', headSha: 'abc', createdAt: 'x' }] }) });
  assert.equal(queued.ok, false);
  assert.match(queued.reason, /active deploy run 42/);
  const done = await checkDeployOverlap({ exec: runsExec({ 'deploy-kx-test.yml': [{ databaseId: 1, status: 'completed', conclusion: 'success', headSha: 'f8580f0a79', createdAt: 'x' }] }) });
  assert.equal(done.ok, true);
  const badLock = await checkDeployOverlap({ exec: async (cmd) => { if (cmd === 'aws') { const e = new Error('Command failed'); e.stderr = 'An error occurred (403) when calling the HeadObject operation: Forbidden'; throw e; } return { stdout: '[]', stderr: '' }; } });
  assert.equal(badLock.ok, false);
  assert.match(badLock.reason, /deploy lock state unreadable/);
  const badGh = await checkDeployOverlap({ exec: async (cmd) => { if (cmd === 'aws') return notFound(); throw new Error('gh not logged in'); } });
  assert.equal(badGh.ok, false);
  assert.match(badGh.reason, /deploy run state unreadable/);
});

test('Q-211 IR 20261230T0232Z: preflight refuses READY while the deploy-overlap guard blocks, and a throwing guard never passes', async () => {
  const fake = (body) => async () => ({ ok: true, status: 200, json: async () => body });
  const blocked = await preflight({ gate: 'G06', fetchImpl: fake(good), deployGuard: async () => ({ ok: false, reason: 'active deploy run 52664609886' }) });
  assert.equal(blocked.decision, 'BLOCKED');
  assert.match(blocked.reason, /deploy overlap guard: active deploy run 52664609886/);
  const threw = await preflight({ gate: 'G06', fetchImpl: fake(good), deployGuard: async () => { throw new Error('boom'); } });
  assert.equal(threw.decision, 'BLOCKED');
  assert.match(threw.reason, /deploy overlap guard failed/);
  const ready = await preflight({ gate: 'G06', fetchImpl: fake(good), deployGuard: async () => ({ ok: true, reason: 'deploy lock is not held and no deploy run is queued or in progress' }) });
  assert.equal(ready.decision, 'READY');
  assert.equal(ready.deployOverlap.ok, true);
});
