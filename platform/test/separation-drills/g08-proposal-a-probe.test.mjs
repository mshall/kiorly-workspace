import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ConfigError,
  DEFAULT_CONFIG_PATH,
  PROBE_GATE,
  computeRecordVerdict,
  parseArgs,
  resolveOutPath,
  runFlow,
  validateConfig,
  writeEvidence,
} from './g08-proposal-a-probe.mjs';
import { mayReportPass } from './runner.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CONFIG = JSON.parse(readFileSync(DEFAULT_CONFIG_PATH, 'utf8'));
const SOURCE = readFileSync(path.join(HERE, 'g08-proposal-a-probe.mjs'), 'utf8');
const BUILD_ID = '78a453b4aebfede3f0f10e0f4e1c3fadce17c975';
const FIXED_START = '2026-12-22T14:20:00Z';

function cloneConfig() {
  return JSON.parse(JSON.stringify(CONFIG));
}

function fixedClock() {
  let t = Date.parse(FIXED_START);
  return () => new Date((t += 1000));
}

function mockFetch({ statusFor = {}, headersFor = {}, bodiesFor = {}, buildId = BUILD_ID } = {}) {
  const calls = [];
  const impl = async (url, init = {}) => {
    const u = new URL(String(url));
    calls.push({ url: u.toString(), method: init.method, headers: init.headers ?? {} });
    if (u.hostname === 'admin.test.kiorly.com') {
      return new Response(JSON.stringify({ buildId, builtAt: '2026-12-21T20:45:21.172Z' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.hostname !== 'api.test.kiorly.com') throw new Error(`unexpected host ${u.hostname}`);
    const status = statusFor[u.pathname] ?? 200;
    const body = bodiesFor[u.pathname] ?? JSON.stringify({ ok: true });
    const headers = { 'content-type': 'application/json', 'x-cache': 'Miss from cloudfront', ...(headersFor[u.pathname] ?? {}) };
    return new Response(body, { status, headers });
  };
  return { impl, calls };
}

function confirmedConfig() {
  const cfg = cloneConfig();
  cfg.scopeLock.confirmed = true;
  cfg.scopeLock.mailboxRef = 'test-ref-scope-lock';
  cfg.scopeLock.window = { startUtc: '2026-12-22T13:55:00Z', endUtc: '2026-12-22T15:05:00Z', approvedBy: 'test-coordinator' };
  cfg.trigger = { announcement: 'SEPARATION VERIFIED on TEST | evidence', posted: true, reference: 'test-ref-trigger' };
  return cfg;
}

test('NON-G08 probe config: valid non-G08 probe config carrying the three superseded proposal-A probes', () => {
  assert.deepEqual(validateConfig(CONFIG), []);
  assert.equal(CONFIG.gate, 'NON_G08_PROBE');
  assert.equal(CONFIG.gate, PROBE_GATE);
  assert.equal(CONFIG.nonG08Probe, true);
  assert.equal(CONFIG.g08Evidence, false);
  assert.match(CONFIG.title, /NON-G08/);
  assert.match(CONFIG.supersededBy, /G08-SCOPE-LOCK-READING-A/);
  assert.deepEqual(CONFIG.probes.map((p) => `${p.method} ${p.path}`), ['GET /api/v1/specialties', 'GET /api/v1/care-types', 'GET /api/v1/health/ready']);
  assert.equal(CONFIG.scopeLock.confirmed, false, 'candidate scope must stay unconfirmed until the coordinator replies');
  for (const p of CONFIG.probes) {
    assert.ok(p.expectedAnswerer.baseline && p.expectedAnswerer.outage && p.expectedAnswerer.restore, `${p.id} answerer per phase`);
    assert.ok(p.consumer.length > 10, `${p.id} consumer`);
  }
  const byId = Object.fromEntries(CONFIG.probes.map((p) => [p.id, p]));
  assert.equal(byId['health-ready'].expectedStatus.outage, 502, 'marketplace control path must expect 502 when api is stopped');
  assert.equal(byId.specialties.expectedStatus.outage, 200);
  assert.equal(byId['care-types'].expectedStatus.outage, 200);
});

test('G08 config: non-TEST hosts, non-GET methods and host-override paths are rejected', () => {
  const wrongGate = cloneConfig();
  wrongGate.gate = 'G08';
  assert.ok(validateConfig(wrongGate).some((e) => e.includes('gate must be')));

  const prod = cloneConfig();
  prod.baseUrl = 'https://api.kiorly.com';
  assert.ok(validateConfig(prod).some((e) => e.includes('baseUrl')));

  const plain = cloneConfig();
  plain.baseUrl = 'http://api.test.kiorly.com';
  assert.ok(validateConfig(plain).some((e) => e.includes('baseUrl')));

  const post = cloneConfig();
  post.probes[0].method = 'POST';
  assert.ok(validateConfig(post).some((e) => e.includes('method must be "GET"')));

  const proto = cloneConfig();
  proto.probes[0].path = '//evil.example/api/v1/specialties';
  assert.ok(validateConfig(proto).some((e) => e.includes('single-origin path')));

  const abs = cloneConfig();
  abs.probes[0].path = 'https://api.kiorly.com/api/v1/specialties';
  assert.ok(validateConfig(abs).some((e) => e.includes('single-origin path')));

  const noConsumer = cloneConfig();
  noConsumer.probes[0].consumer = '';
  assert.ok(validateConfig(noConsumer).some((e) => e.includes('consumer')));

  const badBuild = cloneConfig();
  badBuild.buildIdUrl = 'https://admin.kiorly.com/build-id.json';
  assert.ok(validateConfig(badBuild).some((e) => e.includes('buildIdUrl')));
});

test('NON-G08 probe modes: never targets G08-*.json; record defaults to evidence/probes/PROBE-proposalA-<utc>.json', () => {
  const repoRoot = path.resolve(HERE, '../../..');
  const at = new Date('2026-12-22T14:14:27Z');
  assert.equal(resolveOutPath({ mode: 'dry-run', finishedAt: at, repoRoot }), null);
  assert.throws(() => resolveOutPath({ mode: 'dry-run', outArg: '_docs/separation-drills/evidence/G08-20261222T141427Z.json', finishedAt: at, repoRoot }), ConfigError);
  assert.throws(() => resolveOutPath({ mode: 'dry-run', outArg: '_docs/separation-drills/evidence/G08-dryrun-2026-12-22.json', finishedAt: at, repoRoot }), ConfigError);
  const dry = resolveOutPath({ mode: 'dry-run', outArg: '_docs/separation-drills/evidence/probes/PROBE-proposalA-dryrun-2026-12-22.json', finishedAt: at, repoRoot });
  assert.equal(path.relative(repoRoot, dry), '_docs/separation-drills/evidence/probes/PROBE-proposalA-dryrun-2026-12-22.json');
  const rec = resolveOutPath({ mode: 'record', finishedAt: at, repoRoot });
  assert.equal(path.relative(repoRoot, rec), '_docs/separation-drills/evidence/probes/PROBE-proposalA-20261222T141427Z.json');
  assert.throws(() => resolveOutPath({ mode: 'record', outArg: '_docs/separation-drills/evidence/G08-20261222T141427Z.json', finishedAt: at, repoRoot }), ConfigError);
  assert.throws(() => resolveOutPath({ mode: 'record', outArg: '../outside.json', finishedAt: at, cwd: repoRoot, repoRoot }), ConfigError);
});

test('G08 parseArgs: exactly one mode, phase validation, record confirmations parsed', () => {
  assert.equal(parseArgs(['--dry-run']).mode, 'dry-run');
  assert.equal(parseArgs(['--record']).phase, 'baseline');
  assert.equal(parseArgs(['--record', '--phase', 'outage', '--operator-stop-confirmed', 'kx-test-platform-api-1', '--attribution-confirmed']).operatorStopConfirmed, 'kx-test-platform-api-1');
  assert.equal(parseArgs(['--record', '--attribution-confirmed']).attributionConfirmed, true);
  assert.throws(() => parseArgs([]), /exactly one of --dry-run or --record/);
  assert.throws(() => parseArgs(['--dry-run', '--record']), /exactly one of --dry-run or --record/);
  assert.throws(() => parseArgs(['--record', '--phase', 'whenever']), /--phase/);
  assert.throws(() => parseArgs(['--dry-run', '--bogus']), /unknown argument/);
});

test('G08 dry-run: records status/bytes/sha256/x-cache/timestamps and never claims PASS', async () => {
  const body = JSON.stringify([{ code: 'allergy_immunology' }]);
  const { impl, calls } = mockFetch({ bodiesFor: { '/api/v1/specialties': body } });
  const { evidence, outPath } = await runFlow({ config: CONFIG, mode: 'dry-run', fetchImpl: impl, now: fixedClock() });
  assert.equal(outPath, null, 'dry-run without --out writes nothing');
  assert.equal(evidence.label, 'DRY_RUN');
  assert.equal(evidence.kind, 'DRY_RUN');
  assert.equal(evidence.gate, 'NON_G08_PROBE');
  assert.equal(evidence.g08Evidence, false);
  assert.equal(evidence.verdict, 'DRY_RUN');
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.checkOutcome, 'ALL_EXPECTED');
  assert.equal(evidence.checks.length, 3);
  const sp = evidence.checks.find((c) => c.id === 'specialties');
  assert.equal(sp.observedStatus, 200);
  assert.equal(sp.bytes, Buffer.byteLength(body));
  assert.equal(sp.sha256, createHash('sha256').update(body).digest('hex'));
  assert.equal(sp.xCache, 'Miss from cloudfront');
  assert.match(sp.observedAtUtc, /^2026-12-22T14:20:\d{2}Z$/);
  assert.equal(sp.ok, true);
  assert.equal(evidence.buildId, BUILD_ID);
  assert.equal(evidence.buildUnchanged, true);
  assert.equal(mayReportPass({ gate: 'G08' }, evidence), false, 'a DRY_RUN observation never counts as PASS evidence');
  assert.ok(calls.every((c) => c.method === 'GET'), 'only GET probes are issued');
  assert.ok(calls.some((c) => c.url.includes('/api/v1/specialties?cb=')), 'cache-busted request recorded');
  assert.ok(evidence.checks.every((c) => !('authorization' in (c.headers ?? {}))), 'no auth header in evidence');
  assert.equal(JSON.stringify(evidence).includes('Bearer '), false, 'no bearer value in evidence');
});

test('G08 dry-run: an unexpected status is recorded as MISMATCH and still never PASS', async () => {
  const { impl } = mockFetch({ statusFor: { '/api/v1/health/ready': 503 } });
  const { evidence } = await runFlow({ config: CONFIG, mode: 'dry-run', fetchImpl: impl, now: fixedClock() });
  assert.equal(evidence.checkOutcome, 'MISMATCH');
  assert.equal(evidence.verdict, 'DRY_RUN');
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.checks.find((c) => c.id === 'health-ready').ok, false);
  assert.equal(evidence.checksSummary.mismatched, 1);
});

test('G08 record: baseline (both services up) is PARTIAL at best, never PASS', async () => {
  const repoRoot = mkdtempSync(path.join(tmpdir(), 'g08-flow-baseline-'));
  try {
    const { impl } = mockFetch();
    const { evidence } = await runFlow({ config: CONFIG, mode: 'record', phase: 'baseline', fetchImpl: impl, now: fixedClock(), repoRoot, cwd: repoRoot });
    assert.equal(evidence.kind, 'PROBE_RECORD');
    assert.equal(evidence.verdict, 'PARTIAL');
    assert.equal(evidence.passClaimed, false);
    assert.ok(evidence.verdictReasons.join(' ').includes('baseline/restore observation only'));
    assert.notEqual(evidence.verdict, 'PASS', 'a baseline observation is never PASS');
  } finally {
    rmSync(repoRoot, { recursive: true, force: true });
  }
});

test('G08 record: outage probes with an unconfirmed scope lock are BLOCKED, never PASS', async () => {
  const { impl } = mockFetch({ statusFor: { '/api/v1/health/ready': 502 } });
  const { evidence } = await runFlow({ config: CONFIG, mode: 'record', phase: 'outage', fetchImpl: impl, now: fixedClock() });
  assert.equal(evidence.verdict, 'BLOCKED');
  assert.equal(evidence.passClaimed, false);
  assert.ok(evidence.checks.every((c) => c.ok), 'statuses matched the candidate outage expectations');
  const joined = evidence.verdictReasons.join(' ');
  assert.match(joined, /scope lock not confirmed/);
  assert.match(joined, /trigger reference missing/);
  assert.match(joined, /approved window missing/);
  assert.match(joined, /operator stop confirmation missing/);
  assert.match(joined, /attribution not confirmed/);
  assert.ok(evidence.checks.find((c) => c.id === 'health-ready').observedStatus === 502);
});

test('NON-G08 probe record: confirmed outage matches as PROBE_MATCH only — never REAL_TEST / G08 PASS evidence', async () => {
  const repoRoot = mkdtempSync(path.join(tmpdir(), 'g08-flow-test-'));
  try {
    const { impl } = mockFetch({ statusFor: { '/api/v1/health/ready': 502 } });
    const { evidence, outPath } = await runFlow({
      config: confirmedConfig(),
      mode: 'record',
      phase: 'outage',
      fetchImpl: impl,
      now: fixedClock(),
      repoRoot,
      cwd: repoRoot,
      operatorStopConfirmed: 'kx-test-platform-api-1',
      attributionConfirmed: true,
    });
    assert.equal(evidence.verdict, 'PROBE_MATCH');
    assert.equal(evidence.passClaimed, false);
    assert.equal(evidence.kind, 'PROBE_RECORD');
    assert.equal(evidence.gate, 'NON_G08_PROBE');
    assert.equal(evidence.g08Evidence, false);
    assert.equal(evidence.mockOnly, false);
    assert.equal(evidence.buildUnchanged, true);
    assert.match(evidence.artifact, /^_docs\/separation-drills\/evidence\/probes\/PROBE-proposalA-20261222T\d{6}Z\.json$/);
    assert.equal(path.relative(repoRoot, outPath), evidence.artifact);
    assert.equal(mayReportPass({ gate: 'G08' }, evidence), false, 'the non-G08 probe output never counts as G08 PASS evidence');
    assert.equal(writeEvidence(outPath, evidence, repoRoot), evidence.artifact);
    const onDisk = JSON.parse(readFileSync(outPath, 'utf8'));
    assert.equal(onDisk.verdict, 'PROBE_MATCH');
    assert.equal(onDisk.label, 'PROBE_RECORD');
    assert.throws(() => writeEvidence(outPath, evidence, repoRoot), /refusing to overwrite existing evidence/);
  } finally {
    rmSync(repoRoot, { recursive: true, force: true });
  }
});

test('G08 record: a cache Hit (no origin proof) or missing attribution never becomes PASS', async () => {
  const cfg = confirmedConfig();
  const hit = mockFetch({ statusFor: { '/api/v1/health/ready': 502 }, headersFor: { '/api/v1/specialties': { 'x-cache': 'Hit from cloudfront' } } });
  const noAttribution = await runFlow({ config: cfg, mode: 'record', phase: 'outage', fetchImpl: hit.impl, now: fixedClock(), operatorStopConfirmed: 'kx-test-platform-api-1', attributionConfirmed: false });
  assert.equal(noAttribution.evidence.verdict, 'BLOCKED');
  assert.match(noAttribution.evidence.verdictReasons.join(' '), /attribution not confirmed/);
  const hitOnly = await runFlow({ config: cfg, mode: 'record', phase: 'outage', fetchImpl: hit.impl, now: fixedClock(), operatorStopConfirmed: 'kx-test-platform-api-1', attributionConfirmed: true });
  assert.equal(hitOnly.evidence.verdict, 'PARTIAL');
  assert.equal(hitOnly.evidence.passClaimed, false);
  assert.ok(hitOnly.evidence.checks.find((c) => c.id === 'specialties').warnings.length > 0);
});

test('G08 secrets: a synthetic bearer token authenticates the probe but never appears in evidence', async () => {
  const TOKEN = 'test-only-secret-token-do-not-record-0123456789';
  const cfg = cloneConfig();
  cfg.probes[0].auth = 'bearer';
  const { impl, calls } = mockFetch();
  const { evidence } = await runFlow({ config: cfg, mode: 'dry-run', fetchImpl: impl, now: fixedClock(), env: { G08_TOKEN: TOKEN } });
  assert.equal(evidence.syntheticSession.used, true);
  assert.equal(evidence.syntheticSession.tokenSource, 'env:G08_TOKEN');
  assert.equal(JSON.stringify(evidence).includes(TOKEN), false, 'token material must not be in evidence');
  assert.ok(!JSON.stringify(evidence).includes('Bearer '), 'no bearer header value in evidence');
  const apiCall = calls.find((c) => c.url.includes('/api/v1/specialties'));
  assert.equal(apiCall.headers.authorization, `Bearer ${TOKEN}`);
});

test('G08 read-only: the script has no child_process/docker/SSM injection path', () => {
  assert.equal(/node:child_process|child_process|execSync|spawnSync|\bspawn\s*\(|\bexec\s*\(/.test(SOURCE), false, 'no process execution primitives');
  assert.equal(/docker\s+(stop|start|restart|kill|rm)\b/.test(SOURCE), false, 'no container stop/start commands');
  assert.equal(/aws\s+ssm|send-command|RunShellScript/i.test(SOURCE), false, 'no SSM send-command path');
});

test('NON-G08 probe verdict unit: FAIL on mismatch, BLOCKED on missing context, PROBE_MATCH only with full confirmations', () => {
  const okChecks = [{ id: 'specialties', ok: true, warnings: [] }];
  const badChecks = [{ id: 'specialties', ok: false, expectedStatus: 200, expectedAnswerer: 'p', observedStatus: 500 }];
  const build = { before: { ok: true }, after: { ok: true }, unchanged: true };
  const scopeLock = { confirmed: true, mailboxRef: 'ref' };
  const window = { startUtc: '2026-12-22T13:55:00Z', endUtc: '2026-12-22T15:05:00Z', approvedBy: 'coord' };
  const now = new Date('2026-12-22T14:20:00Z');
  const base = { checks: okChecks, phase: 'outage', scopeLock, trigger: { reference: 't' }, stopSet: ['kx-test-platform-api-1'], window, operatorStopConfirmed: 'kx-test-platform-api-1', attributionConfirmed: true, build, now };
  assert.equal(computeRecordVerdict({ ...base, checks: badChecks }).verdict, 'FAIL');
  assert.equal(computeRecordVerdict({ ...base, phase: 'baseline' }).verdict, 'PARTIAL');
  assert.equal(computeRecordVerdict({ ...base, scopeLock: { confirmed: false } }).verdict, 'BLOCKED');
  assert.equal(computeRecordVerdict({ ...base, now: new Date('2026-12-22T16:00:00Z') }).verdict, 'BLOCKED');
  assert.equal(computeRecordVerdict({ ...base, operatorStopConfirmed: 'other-container' }).verdict, 'BLOCKED');
  assert.equal(computeRecordVerdict({ ...base, build: { ...build, unchanged: false } }).verdict, 'BLOCKED');
  assert.equal(computeRecordVerdict(base).verdict, 'PROBE_MATCH');
  assert.equal(computeRecordVerdict(base).passClaimed, false);
});
