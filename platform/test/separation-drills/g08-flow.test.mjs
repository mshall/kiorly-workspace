import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ConfigError,
  DEFAULT_CONFIG_PATH,
  REQUIRED_PREREQ_IDS,
  computeRecordVerdict,
  evaluatePrerequisites,
  evaluateSteps,
  parseArgs,
  resolveOutPath,
  runFlow,
  validateConfig,
  writeEvidence,
} from './g08-flow.mjs';
import { mayReportPass } from './runner.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CONFIG = JSON.parse(readFileSync(DEFAULT_CONFIG_PATH, 'utf8'));
const SOURCE = readFileSync(path.join(HERE, 'g08-flow.mjs'), 'utf8');
const PROP_CONFIG = JSON.parse(readFileSync(path.join(HERE, 'g08-proposal-a-probe.config.json'), 'utf8'));
const BUILD_ID = '78a453b4aebfede3f0f10e0f4e1c3fadce17c975';
const FIXED_START = '2026-12-22T14:20:00Z';
const HUB_HOST = 'migration-hub.test.kiorly.com';
const TOKEN = 'mh.fixture-token-g08-reading-a-do-not-record-0001';

function cloneConfig() {
  return JSON.parse(JSON.stringify(CONFIG));
}

function fixedClock() {
  let t = Date.parse(FIXED_START);
  return () => new Date((t += 1000));
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

/** Mock fetch for build-id only — asserts the dry-run never calls the Hub. */
function buildIdFetch({ buildIds = [BUILD_ID] } = {}) {
  const calls = [];
  let n = 0;
  const impl = async (url, init = {}) => {
    const u = new URL(String(url));
    calls.push({ url: u.toString(), host: u.hostname, method: init.method ?? 'GET', headers: init.headers ?? {} });
    if (u.hostname === 'admin.test.kiorly.com') {
      const id = buildIds[Math.min(n, buildIds.length - 1)];
      n += 1;
      return jsonResponse({ buildId: id, builtAt: '2026-12-21T20:45:21.172Z' });
    }
    throw new Error(`unexpected host in dry-run: ${u.hostname}`);
  };
  return { impl, calls };
}

/** In-memory mock of the real Migration Hub HTTP surface from apps/migration-api/src/http-app.ts. */
function mockHubFetch({ buildIds = [BUILD_ID], readyJobStore = 'postgres', failTransitionAt = null } = {}) {
  const calls = [];
  const jobs = new Map();
  let buildN = 0;
  let transitionCount = 0;
  const impl = async (url, init = {}) => {
    const u = new URL(String(url));
    const method = (init.method ?? 'GET').toUpperCase();
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ url: u.toString(), host: u.hostname, method, path: u.pathname, headers: init.headers ?? {}, body });
    if (u.hostname === 'admin.test.kiorly.com') {
      const id = buildIds[Math.min(buildN, buildIds.length - 1)];
      buildN += 1;
      return jsonResponse({ buildId: id, builtAt: '2026-12-21T20:45:21.172Z' });
    }
    if (u.hostname !== HUB_HOST) throw new Error(`unexpected host ${u.hostname}`);
    if (u.pathname === '/api/v1/migration/health/live') return jsonResponse({ status: 'ok', service: 'kiorly-migration-hub' });
    if (u.pathname === '/api/v1/migration/ready') {
      return jsonResponse({
        status: 'ok',
        service: 'kiorly-migration-hub',
        flag: 'migration.hub.enabled',
        database: 'configured',
        jobStore: readyJobStore,
        products: ['pharmacy', 'second-product'],
        executionProviders: ['browser-file-import'],
        jobsApi: 'FIXTURE_TESTED',
        authz: 'FIXTURE_TESTED',
      });
    }
    if (!init.headers?.authorization) return jsonResponse({ error: 'missing_token' }, 401);
    if (u.pathname === '/api/v1/migration/jobs' && method === 'GET') {
      return jsonResponse({ jobs: [...jobs.values()], count: jobs.size, phi: false });
    }
    if (u.pathname === '/api/v1/migration/jobs' && method === 'POST') {
      const job = {
        id: body.id,
        projectId: body.projectId,
        stage: 'REQUESTED',
        version: 1,
        residencyCell: body.residencyCell,
        executionPlanFp: null,
        tenantId: 'tenant-syn',
        createdBy: 'g08-synthetic-writer',
        createdAt: '2026-12-22T14:20:00Z',
        updatedAt: '2026-12-22T14:20:00Z',
      };
      jobs.set(job.id, job);
      return jsonResponse({ job, phi: false }, 201);
    }
    const tr = /^\/api\/v1\/migration\/jobs\/([^/]+)\/transition$/.exec(u.pathname);
    if (tr && method === 'POST') {
      transitionCount += 1;
      const job = jobs.get(decodeURIComponent(tr[1]));
      if (!job) return jsonResponse({ error: 'NOT_FOUND' }, 404);
      if (failTransitionAt !== null && transitionCount === failTransitionAt) return jsonResponse({ error: 'VERSION_CONFLICT' }, 409);
      if (typeof body.expectedVersion !== 'number' || body.expectedVersion !== job.version) return jsonResponse({ error: 'VERSION_CONFLICT' }, 409);
      job.stage = body.to;
      job.version += 1;
      return jsonResponse({ job, phi: false }, 200);
    }
    const g = /^\/api\/v1\/migration\/jobs\/([^/]+)$/.exec(u.pathname);
    if (g && method === 'GET') {
      const job = jobs.get(decodeURIComponent(g[1]));
      if (!job) return jsonResponse({ error: 'NOT_FOUND' }, 404);
      return jsonResponse({ job, phi: false }, 200);
    }
    return jsonResponse({ error: 'not_found' }, 404);
  };
  return { impl, calls, jobs };
}

/** Future-state fixture: every prerequisite marked met with an evidenceRef, Hub host pinned, window/trigger filled. */
function metConfig() {
  const cfg = cloneConfig();
  for (const p of cfg.prerequisites) {
    if (p.applicable === false) continue;
    p.met = true;
    p.state = 'MET';
    p.evidenceRef = 'fixture-evidence-ref';
  }
  cfg.hub.baseUrl = `https://${HUB_HOST}`;
  cfg.hub.hostPinned = true;
  cfg.scopeLock.window = { startUtc: '2026-12-22T14:15:00Z', endUtc: '2026-12-22T14:30:00Z', approvedBy: 'fixture-coordinator' };
  cfg.trigger = { ...cfg.trigger, posted: true, reference: 'fixture-trigger-ref' };
  return cfg;
}

test('G08 Reading-A config: valid, founder-locked Reading A, every prerequisite unmet today', () => {
  assert.deepEqual(validateConfig(CONFIG), []);
  assert.equal(CONFIG.gate, 'G08');
  assert.equal(CONFIG.flowKind, 'reading-a-hub-pharmacy-switch');
  assert.equal(CONFIG.scopeStatus, 'LOCKED_READING_A');
  assert.equal(CONFIG.scopeLock.confirmed, true);
  assert.equal(CONFIG.scopeLock.reading, 'A_HUB_PHARMACY_OWNERSHIP');
  assert.match(CONFIG.scopeLock.mailboxRef, /G08-SCOPE-LOCK-READING-A/);
  assert.deepEqual(CONFIG.scopeLock.stopSet, ['Clinic']);
  assert.match(CONFIG.scopeLock.expectedAnswerer, /Migration Hub/);
  assert.equal(CONFIG.scopeLock.hubOnlyWriter, true);
  assert.match(CONFIG.scopeLock.flow, /Pharmacy Switch/);
  assert.match(CONFIG.scopeLock.flow, /second product/);
  assert.match(CONFIG.scopeLock.flow, /Hub is the only writer/);
  assert.equal(CONFIG.trigger.posted, false);
  assert.equal(CONFIG.hub.baseUrl, null, 'no Hub TEST host is invented; host stays unpinned until G08-P4');
  assert.equal(CONFIG.hub.hostPinned, false);
  assert.deepEqual(CONFIG.products.map((p) => p.id), ['pharmacy', 'second-product']);
  const byId = Object.fromEntries(CONFIG.prerequisites.map((p) => [p.id, p]));
  for (const id of REQUIRED_PREREQ_IDS) {
    assert.ok(byId[id], `prerequisite ${id} present`);
    assert.equal(byId[id].met, false, `${id} must be unmet today`);
    assert.equal(byId[id].evidenceRef, null, `${id} has no evidence today`);
  }
  assert.equal(byId['G08-P3'].applicable, false, 'provider-side P3 is N/A for Reading A');
  assert.equal(byId['G08-P4'].chainRow, 2);
  assert.equal(byId['G08-P5'].chainRow, 3);
  assert.equal(byId['G08-P6'].chainRow, 4);
  assert.equal(byId['G08-P7'].chainRow, 5);
  assert.equal(byId['G08-P2'].chainRow, 7);
  assert.equal(byId['G08-P1'].chainRow, 1);
});

test('G08 Reading-A config: Hub endpoints/methods are transcribed from apps/migration-api/src/http-app.ts', () => {
  assert.match(CONFIG.hub.sourceSha256, /^[0-9a-f]{64}$/);
  const got = CONFIG.hub.endpoints.map((e) => `${e.method} ${e.path}`).sort();
  assert.deepEqual(got, [
    'GET /api/v1/migration/health/live',
    'GET /api/v1/migration/jobs',
    'GET /api/v1/migration/jobs/:jobId',
    'GET /api/v1/migration/ready',
    'POST /api/v1/migration/jobs',
    'POST /api/v1/migration/jobs/:jobId/cutover/rehearse',
    'POST /api/v1/migration/jobs/:jobId/lease',
    'POST /api/v1/migration/jobs/:jobId/lease/release',
    'POST /api/v1/migration/jobs/:jobId/rollback/rehearse',
    'POST /api/v1/migration/jobs/:jobId/transition',
  ]);
  const byKey = Object.fromEntries(CONFIG.hub.endpoints.map((e) => [`${e.method} ${e.path}`, e]));
  assert.equal(byKey['POST /api/v1/migration/jobs'].scope, 'mh.jobs.write');
  assert.equal(byKey['POST /api/v1/migration/jobs/:jobId/transition'].scope, 'mh.jobs.transition');
  assert.equal(byKey['GET /api/v1/migration/jobs/:jobId'].scope, 'mh.jobs.read');
  assert.equal(byKey['GET /api/v1/migration/health/live'].auth, 'none');
  assert.equal(byKey['GET /api/v1/migration/ready'].auth, 'none');
  for (const e of CONFIG.hub.endpoints.filter((x) => x.auth === 'bearer')) assert.match(e.scope, /^mh\./);
  assert.equal(CONFIG.hub.transitionsHappyPath.length, 22);
  assert.equal(CONFIG.hub.transitionsHappyPath[0], 'AUTHORIZATION_PENDING');
  assert.equal(CONFIG.hub.transitionsHappyPath.at(-1), 'COMPLETED');
  const gaps = CONFIG.hub.endpointGaps.join(' ');
  assert.match(gaps, /No HTTP endpoint exposes job stage-event\/checkpoint history/);
  assert.match(gaps, /PostgreSQL JobStore/);
  assert.match(CONFIG.hub.storeRequired, /PostgreSQL/);
});

test('G08 Reading-A matrix: Pharmacy Switch + second product + Clinic stop + Hub-only writer', () => {
  const stepIds = CONFIG.steps.map((s) => s.id);
  assert.equal(CONFIG.steps.length, 11);
  assert.ok(stepIds.includes('operator-stop-clinic'));
  assert.ok(stepIds.includes('pharmacy-job-create'));
  assert.ok(stepIds.includes('pharmacy-switch-complete'));
  assert.ok(stepIds.includes('pharmacy-switch-readback'));
  assert.ok(stepIds.includes('second-product-job-create'));
  assert.ok(stepIds.includes('second-product-migration-complete'));
  assert.ok(stepIds.includes('second-product-readback'));
  assert.ok(stepIds.includes('single-writer-proof'));
  const prereqIds = new Set(CONFIG.prerequisites.map((p) => p.id));
  const endpointKeys = new Set(CONFIG.hub.endpoints.map((e) => `${e.method} ${e.path}`));
  for (const s of CONFIG.steps) {
    assert.match(s.expectedAnswerer, /Migration Hub/, `${s.id} expected answerer = Migration Hub`);
    if (s.actor === 'harness' && s.method === 'POST') assert.match(s.writer, /Hub/, `${s.id} write step is Hub-written`);
    assert.ok(s.requires.length > 0, `${s.id} declares prerequisites`);
    for (const r of s.requires) assert.ok(prereqIds.has(r), `${s.id} requires known ${r}`);
    assert.ok(s.requires.includes(s.primaryPrerequisite), `${s.id} primary prerequisite is in requires`);
    if (s.actor === 'harness') {
      const normalized = s.path.replace('{pharmacyJobId}', ':jobId').replace('{secondProductJobId}', ':jobId');
      assert.ok(endpointKeys.has(`${s.method} ${normalized}`), `${s.id} maps to a real Hub endpoint (${s.method} ${normalized})`);
    }
  }
  const stop = CONFIG.steps.find((s) => s.id === 'operator-stop-clinic');
  assert.equal(stop.actor, 'operator');
  assert.equal(stop.notPerformedByScript, true);
  assert.ok(stop.requires.includes('G08-P1'));
  for (const s of CONFIG.steps.filter((x) => x.product === 'pharmacy')) assert.ok(s.id.startsWith('pharmacy-'));
  for (const s of CONFIG.steps.filter((x) => x.product === 'second-product')) assert.ok(s.id.startsWith('second-product-'));
  const writer = CONFIG.steps.find((s) => s.id === 'single-writer-proof');
  assert.equal(writer.primaryPrerequisite, 'G08-P5');
  assert.ok(writer.requires.includes('G08-P5'));
});

test('G08 Reading-A dry-run now: every step BLOCKED with its exact prerequisite id(s), no Hub call, passClaimed false', async () => {
  const { impl, calls } = buildIdFetch();
  const { evidence, outPath } = await runFlow({ config: CONFIG, mode: 'dry-run', fetchImpl: impl, now: fixedClock() });
  assert.equal(outPath, null, 'dry-run without --out writes nothing');
  assert.equal(evidence.label, 'DRY_RUN');
  assert.equal(evidence.kind, 'DRY_RUN');
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.verdict, 'BLOCKED');
  assert.equal(evidence.steps.length, 11);
  assert.equal(evidence.stepsSummary.total, 11);
  assert.equal(evidence.stepsSummary.blocked, 11);
  assert.equal(evidence.stepsSummary.passed, 0);
  assert.equal(evidence.stepsSummary.passClaimed, 0);
  assert.equal(mayReportPass({ gate: 'G08' }, evidence), false, 'a DRY_RUN plan never counts as PASS evidence');
  assert.deepEqual(evidence.blockingPrerequisiteIds, ['G08-P1', 'G08-P2', 'G08-P4', 'G08-P5', 'G08-P6', 'G08-P7', 'G08-P8']);
  assert.equal(evidence.unmetPrerequisites.length, 7);
  assert.equal(evidence.liveHubCalls, 0);
  for (const s of evidence.steps) {
    assert.equal(s.status, 'BLOCKED', `${s.id} must be BLOCKED`);
    assert.ok(s.blockedBy.length > 0, `${s.id} names its unmet prerequisite(s)`);
    assert.match(s.prerequisiteId, /^G08-P[1-8]$/, `${s.id} carries a prerequisite id`);
    assert.ok(s.blockedBy.includes(s.prerequisiteId), `${s.id} primary prerequisite is among blockedBy`);
    assert.ok(s.blockedBy.every((id) => evidence.blockingPrerequisiteIds.includes(id)), `${s.id} blockedBy are exact unmet ids`);
    assert.equal(s.passClaimed, false);
    assert.equal(s.executed, false);
  }
  const step = (id) => evidence.steps.find((s) => s.id === id);
  assert.ok(step('hub-health-live').blockedBy.includes('G08-P4'));
  assert.ok(step('hub-ready-durable-store').blockedBy.includes('G08-P4'));
  assert.equal(step('hub-ready-durable-store').prerequisiteId, 'G08-P4');
  assert.equal(step('hub-auth-permitted-role').prerequisiteId, 'G08-P7');
  for (const id of ['pharmacy-job-create', 'pharmacy-switch-complete', 'pharmacy-switch-readback', 'second-product-job-create', 'second-product-migration-complete', 'second-product-readback']) {
    const s = step(id);
    assert.equal(s.prerequisiteId, 'G08-P6');
    for (const p of ['G08-P1', 'G08-P2', 'G08-P4', 'G08-P5', 'G08-P6', 'G08-P7', 'G08-P8']) assert.ok(s.blockedBy.includes(p), `${id} blocked by ${p}`);
  }
  assert.equal(step('single-writer-proof').prerequisiteId, 'G08-P5');
  assert.ok(step('single-writer-proof').blockedBy.includes('G08-P5'));
  assert.equal(step('operator-stop-clinic').prerequisiteId, 'G08-P1');
  assert.deepEqual(step('operator-stop-clinic').blockedBy, ['G08-P1', 'G08-P2', 'G08-P5']);
  // only read-only GETs to the TEST admin build-id host; never the Hub, never a write
  assert.ok(calls.length >= 1);
  assert.ok(calls.every((c) => c.host === 'admin.test.kiorly.com' && c.method === 'GET'), 'dry-run only reads TEST build-id.json');
  assert.equal(evidence.injection.performedByScript, false);
  assert.equal(evidence.injection.executedByScript, false);
  assert.equal(evidence.gateRow.claimed, false);
});

test('G08 Reading-A dry-run with every prerequisite met: steps NOT_RUN, still no Hub call, never PASS', async () => {
  const { impl, calls } = buildIdFetch();
  const { evidence } = await runFlow({ config: metConfig(), mode: 'dry-run', fetchImpl: impl, now: fixedClock() });
  assert.equal(evidence.verdict, 'NOT_RUN');
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.stepsSummary.blocked, 0);
  assert.equal(evidence.stepsSummary.notRun, 11);
  assert.equal(evidence.stepsSummary.passed, 0);
  assert.ok(evidence.steps.every((s) => s.status === 'NOT_RUN' && s.blockedBy.length === 0));
  assert.equal(mayReportPass({ gate: 'G08' }, evidence), false);
  assert.ok(calls.every((c) => c.host === 'admin.test.kiorly.com' && c.method === 'GET'), 'dry-run never calls the Hub even when unblocked');
});

test('G08 prerequisite gating unit: a step leaves BLOCKED only when every id in its requires is met with evidence', () => {
  const p = evaluatePrerequisites(CONFIG);
  assert.deepEqual(p.summary.blockingIds, ['G08-P1', 'G08-P2', 'G08-P4', 'G08-P5', 'G08-P6', 'G08-P7', 'G08-P8']);
  assert.deepEqual(p.summary.notApplicableIds, ['G08-P3']);

  // P4 alone does not unblock anything that also needs P1/P2/P8
  const p4only = cloneConfig();
  p4only.prerequisites.find((x) => x.id === 'G08-P4').met = true;
  p4only.prerequisites.find((x) => x.id === 'G08-P4').state = 'MET';
  p4only.prerequisites.find((x) => x.id === 'G08-P4').evidenceRef = 'fixture-p4';
  assert.ok(evaluateSteps(p4only).every((s) => s.status === 'BLOCKED'));

  // everything met except P6: only the P6-dependent steps still blocked, by exactly G08-P6
  const noP6 = metConfig();
  const p6 = noP6.prerequisites.find((x) => x.id === 'G08-P6');
  p6.met = false;
  p6.state = 'NOT_MET';
  p6.evidenceRef = null;
  const steps = evaluateSteps(noP6);
  const blocked = steps.filter((s) => s.status === 'BLOCKED');
  assert.ok(blocked.length >= 6);
  for (const s of blocked) assert.deepEqual(s.blockedBy, ['G08-P6'], `${s.id} only P6 left`);
  for (const s of steps.filter((x) => x.status === 'NOT_RUN')) assert.equal(s.blockedBy.length, 0);

  // all met -> NOT_RUN (never PASS) for every step
  assert.ok(evaluateSteps(metConfig()).every((s) => s.status === 'NOT_RUN' && s.blockedBy.length === 0));
});

test('G08 config validation rejects safety regressions and non-Reading-A configs', () => {
  const wrongKind = cloneConfig();
  wrongKind.flowKind = 'proposal-a-provider-side-answerer';
  assert.ok(validateConfig(wrongKind).some((e) => e.includes('flowKind')));

  // the old non-G08 proposal-A probe config is rejected by the G08 harness
  assert.ok(validateConfig(PROP_CONFIG).some((e) => e.includes('flowKind')));

  const prodHub = metConfig();
  prodHub.hub.baseUrl = 'https://migration-hub.kiorly.com';
  assert.ok(validateConfig(prodHub).some((e) => e.includes('hub.baseUrl')));

  const httpHub = metConfig();
  httpHub.hub.baseUrl = 'http://migration-hub.test.kiorly.com';
  assert.ok(validateConfig(httpHub).some((e) => e.includes('hub.baseUrl')));

  const credHub = metConfig();
  credHub.hub.baseUrl = 'https://user:pass@migration-hub.test.kiorly.com';
  assert.ok(validateConfig(credHub).some((e) => e.includes('hub.baseUrl')));

  const unpinned = metConfig();
  unpinned.hub.hostPinned = false;
  assert.ok(validateConfig(unpinned).some((e) => e.includes('hostPinned')));

  const pinnedNull = cloneConfig();
  pinnedNull.hub.hostPinned = true;
  assert.ok(validateConfig(pinnedNull).some((e) => e.includes('hub.baseUrl')));

  const wrongStop = cloneConfig();
  wrongStop.scopeLock.stopSet = ['kx-test-platform-api-1'];
  assert.ok(validateConfig(wrongStop).some((e) => e.includes('stop set') || e.includes('Clinic')));

  const wrongAnswerer = cloneConfig();
  wrongAnswerer.scopeLock.expectedAnswerer = 'kx-test-platform-provider-1';
  assert.ok(validateConfig(wrongAnswerer).some((e) => e.includes('expectedAnswerer')));

  const noUnconfirmed = cloneConfig();
  noUnconfirmed.scopeLock.confirmed = false;
  assert.ok(validateConfig(noUnconfirmed).some((e) => e.includes('scopeLock.confirmed')));

  const unknownReq = cloneConfig();
  unknownReq.steps[1].requires.push('G08-P99');
  assert.ok(validateConfig(unknownReq).some((e) => e.includes('unknown prerequisite')));

  const missingPrereq = cloneConfig();
  missingPrereq.prerequisites = missingPrereq.prerequisites.filter((p) => p.id !== 'G08-P4');
  assert.ok(validateConfig(missingPrereq).some((e) => e.includes('G08-P4')));

  const metNoEvidence = cloneConfig();
  const p4 = metNoEvidence.prerequisites.find((x) => x.id === 'G08-P4');
  p4.met = true;
  p4.state = 'MET';
  assert.ok(validateConfig(metNoEvidence).some((e) => e.includes('evidenceRef')));

  const proto = cloneConfig();
  proto.steps[1].path = '//evil.example/api/v1/migration/health/live';
  assert.ok(validateConfig(proto).some((e) => e.includes('path') || e.includes('single-origin')));

  const external = cloneConfig();
  external.steps[1].path = '/api/v1/migration/../other';
  external.steps[1].method = 'DELETE';
  assert.ok(validateConfig(external).some((e) => e.includes('method')));

  const nonHubWriter = cloneConfig();
  nonHubWriter.steps.find((s) => s.id === 'pharmacy-job-create').writer = 'Clinic Nest facade';
  assert.ok(validateConfig(nonHubWriter).some((e) => e.includes('Hub ownership')));

  const operatorAsHarness = cloneConfig();
  operatorAsHarness.steps.find((s) => s.id === 'operator-stop-clinic').actor = 'harness';
  assert.ok(validateConfig(operatorAsHarness).length > 0, 'the Clinic stop cannot become a harness action');
});

test('G08 modes: dry-run out must contain dryrun and stay inside the repo; record defaults to G08-<utc>.json', () => {
  const repoRoot = path.resolve(HERE, '../../..');
  const at = new Date('2026-12-22T16:14:27Z');
  assert.equal(resolveOutPath({ mode: 'dry-run', finishedAt: at, repoRoot }), null);
  assert.throws(() => resolveOutPath({ mode: 'dry-run', outArg: '_docs/separation-drills/evidence/G08-20261222T161427Z.json', finishedAt: at, repoRoot }), ConfigError);
  const dry = resolveOutPath({ mode: 'dry-run', outArg: '_docs/separation-drills/evidence/G08-readingA-dryrun-2026-12-22.json', finishedAt: at, repoRoot });
  assert.equal(path.relative(repoRoot, dry), '_docs/separation-drills/evidence/G08-readingA-dryrun-2026-12-22.json');
  const rec = resolveOutPath({ mode: 'record', finishedAt: at, repoRoot });
  assert.equal(path.relative(repoRoot, rec), '_docs/separation-drills/evidence/G08-20261222T161427Z.json');
  assert.throws(() => resolveOutPath({ mode: 'record', outArg: '../outside.json', finishedAt: at, cwd: repoRoot, repoRoot }), ConfigError);
});

test('G08 parseArgs: exactly one mode; stop/attribution flags parsed; no phase shortcut', () => {
  assert.equal(parseArgs(['--dry-run']).mode, 'dry-run');
  assert.equal(parseArgs(['--record']).mode, 'record');
  const rec = parseArgs(['--record', '--operator-stop-confirmed', 'Clinic', '--attribution-confirmed']);
  assert.equal(rec.operatorStopConfirmed, 'Clinic');
  assert.equal(rec.attributionConfirmed, true);
  assert.throws(() => parseArgs([]), /exactly one of --dry-run or --record/);
  assert.throws(() => parseArgs(['--dry-run', '--record']), /exactly one of --dry-run or --record/);
  assert.throws(() => parseArgs(['--record', '--phase', 'outage']), /unknown argument/);
  assert.throws(() => parseArgs(['--dry-run', '--bogus']), /unknown argument/);
});

test('G08 record with the committed config: refused (BLOCKED), every step BLOCKED, no Hub call, never PASS', async () => {
  const { impl, calls } = buildIdFetch();
  const { evidence } = await runFlow({ config: CONFIG, mode: 'record', fetchImpl: impl, now: fixedClock(), env: { G08_HUB_TOKEN: TOKEN } });
  assert.equal(evidence.verdict, 'BLOCKED');
  assert.equal(evidence.passClaimed, false);
  assert.notEqual(evidence.kind, 'REAL_TEST');
  assert.equal(evidence.kind, 'REAL_TEST_NOT_PASS');
  assert.equal(evidence.stepsSummary.blocked, 11);
  assert.equal(evidence.stepsSummary.passed, 0);
  assert.equal(mayReportPass({ gate: 'G08' }, evidence), false, 'blocked record evidence never counts');
  assert.ok(calls.every((c) => c.host === 'admin.test.kiorly.com' && c.method === 'GET'), 'no Hub call when prerequisites are unmet');
  assert.equal(JSON.stringify(evidence).includes(TOKEN), false, 'token material never appears in evidence');
  assert.equal(JSON.stringify(evidence).includes('Bearer '), false);
});

test('G08 record with prerequisites met but confirmations missing: BLOCKED before any Hub call', async () => {
  const { impl, calls } = buildIdFetch();
  const cfg = metConfig();
  cfg.scopeLock.window = { startUtc: null, endUtc: null, approvedBy: null };
  cfg.trigger = { announcement: 'SEPARATION VERIFIED on TEST | evidence', posted: false, reference: null };
  const { evidence } = await runFlow({ config: cfg, mode: 'record', fetchImpl: impl, now: fixedClock(), env: { G08_HUB_TOKEN: TOKEN } });
  assert.equal(evidence.verdict, 'BLOCKED');
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.kind, 'REAL_TEST_NOT_PASS');
  const reasons = evidence.verdictReasons.join(' ');
  assert.match(reasons, /approved window missing/);
  assert.match(reasons, /trigger SEPARATION VERIFIED reference missing/);
  assert.match(reasons, /operator stop confirmation missing/);
  assert.ok(evidence.steps.every((s) => s.status === 'NOT_RUN'), 'no step executed without gate confirmations');
  assert.ok(calls.every((c) => c.host === 'admin.test.kiorly.com' && c.method === 'GET'));
});

test('G08 record full fixture flow: executes Hub jobs end to end and reports a PASS candidate only with every confirmation', async () => {
  const repoRoot = mkdtempSync(path.join(tmpdir(), 'g08-reading-a-'));
  try {
    const { impl, calls, jobs } = mockHubFetch();
    const { evidence, outPath } = await runFlow({
      config: metConfig(),
      mode: 'record',
      fetchImpl: impl,
      now: fixedClock(),
      repoRoot,
      cwd: repoRoot,
      env: { G08_HUB_TOKEN: TOKEN },
      operatorStopConfirmed: 'Clinic',
      attributionConfirmed: true,
    });
    assert.equal(evidence.verdict, 'PASS', JSON.stringify(evidence.verdictReasons));
    assert.equal(evidence.passClaimed, true);
    assert.equal(evidence.kind, 'REAL_TEST');
    assert.equal(evidence.evidenceLabel, 'REAL_TEST');
    assert.equal(evidence.stepsSummary.passed, 11);
    assert.equal(evidence.stepsSummary.blocked, 0);
    assert.equal(evidence.stepsSummary.failed, 0);
    for (const s of evidence.steps) assert.equal(s.status, 'PASS', `${s.id}: ${s.observed}`);
    assert.equal(jobs.size, 2);
    const ids = [...jobs.keys()];
    assert.ok(ids.some((id) => id.includes('pharmacy')));
    assert.ok(ids.some((id) => id.includes('second')));
    for (const job of jobs.values()) {
      assert.equal(job.stage, 'COMPLETED');
      assert.equal(job.version, 23);
    }
    assert.equal(evidence.writerProof.hubJobIds.length, 2);
    // Hub calls: 2 creates, 44 transitions, 5 GETs — every POST is a Hub job write
    const hubCalls = calls.filter((c) => c.host === HUB_HOST);
    assert.equal(hubCalls.filter((c) => c.method === 'POST' && c.path === '/api/v1/migration/jobs').length, 2);
    assert.equal(hubCalls.filter((c) => c.method === 'POST' && c.path.endsWith('/transition')).length, 44);
    assert.equal(hubCalls.filter((c) => c.method === 'GET').length, 5);
    const pharmacyAdvance = evidence.steps.find((s) => s.id === 'pharmacy-switch-complete');
    assert.equal(pharmacyAdvance.checks.length, 22);
    assert.ok(pharmacyAdvance.checks.every((c) => c.ok));
    assert.equal(evidence.steps.find((s) => s.id === 'pharmacy-switch-readback').observedStatus, 200);
    assert.equal(evidence.buildUnchanged, true);
    assert.equal(evidence.liveHubCalls > 0, true);
    // the mock flow candidate is REAL_TEST only because every confirmation was supplied; never write it to the repo evidence dir
    assert.equal(mayReportPass({ gate: 'G08' }, evidence), true);
    assert.match(evidence.artifact, /^_docs\/separation-drills\/evidence\/G08-20261222T\d{6}Z\.json$/);
    assert.equal(path.relative(repoRoot, outPath), evidence.artifact);
    assert.equal(JSON.stringify(evidence).includes(TOKEN), false, 'token material must not be in evidence');
    assert.equal(JSON.stringify(evidence).includes('Bearer '), false);
    assert.equal(writeEvidence(outPath, evidence, repoRoot), evidence.artifact);
    assert.throws(() => writeEvidence(outPath, evidence, repoRoot), /refusing to overwrite existing evidence/);
  } finally {
    rmSync(repoRoot, { recursive: true, force: true });
  }
});

test('G08 record fixture: missing attribution keeps single-writer-proof NOT_RUN and verdict BLOCKED', async () => {
  const repoRoot = mkdtempSync(path.join(tmpdir(), 'g08-reading-a-noattr-'));
  try {
    const { impl } = mockHubFetch();
    const { evidence } = await runFlow({
      config: metConfig(),
      mode: 'record',
      fetchImpl: impl,
      now: fixedClock(),
      repoRoot,
      cwd: repoRoot,
      env: { G08_HUB_TOKEN: TOKEN },
      operatorStopConfirmed: 'Clinic',
      attributionConfirmed: false,
    });
    assert.equal(evidence.verdict, 'BLOCKED');
    assert.equal(evidence.passClaimed, false);
    assert.equal(evidence.kind, 'REAL_TEST_NOT_PASS');
    assert.equal(evidence.steps.find((s) => s.id === 'single-writer-proof').status, 'NOT_RUN');
    assert.match(evidence.verdictReasons.join(' '), /single-writer proof \/ attribution not confirmed/);
    assert.equal(mayReportPass({ gate: 'G08' }, evidence), false);
  } finally {
    rmSync(repoRoot, { recursive: true, force: true });
  }
});

test('G08 record fixture: a build-id change during the run makes the verdict BLOCKED, never PASS', async () => {
  const repoRoot = mkdtempSync(path.join(tmpdir(), 'g08-reading-a-build-'));
  try {
    const { impl } = mockHubFetch({ buildIds: [BUILD_ID, 'b'.repeat(40)] });
    const { evidence } = await runFlow({
      config: metConfig(),
      mode: 'record',
      fetchImpl: impl,
      now: fixedClock(),
      repoRoot,
      cwd: repoRoot,
      env: { G08_HUB_TOKEN: TOKEN },
      operatorStopConfirmed: 'Clinic',
      attributionConfirmed: true,
    });
    assert.equal(evidence.buildUnchanged, false);
    assert.equal(evidence.verdict, 'BLOCKED');
    assert.equal(evidence.passClaimed, false);
    assert.match(evidence.verdictReasons.join(' '), /build-id changed/);
  } finally {
    rmSync(repoRoot, { recursive: true, force: true });
  }
});

test('G08 record fixture: a non-Postgres store or a failed transition is FAIL, never PASS', async () => {
  const repoRoot = mkdtempSync(path.join(tmpdir(), 'g08-reading-a-fail-'));
  try {
    const fileJournal = mockHubFetch({ readyJobStore: 'durable_journal' });
    const a = await runFlow({
      config: metConfig(),
      mode: 'record',
      fetchImpl: fileJournal.impl,
      now: fixedClock(),
      repoRoot,
      cwd: repoRoot,
      env: { G08_HUB_TOKEN: TOKEN },
      operatorStopConfirmed: 'Clinic',
      attributionConfirmed: true,
    });
    assert.equal(a.evidence.verdict, 'FAIL');
    assert.equal(a.evidence.passClaimed, false);
    assert.equal(a.evidence.steps.find((s) => s.id === 'hub-ready-durable-store').status, 'FAIL');
    assert.equal(fileJournal.jobs.size, 0, 'no job write after the readiness check failed');

    const badTransition = mockHubFetch({ failTransitionAt: 3 });
    const b = await runFlow({
      config: metConfig(),
      mode: 'record',
      fetchImpl: badTransition.impl,
      now: fixedClock(),
      repoRoot,
      cwd: repoRoot,
      env: { G08_HUB_TOKEN: TOKEN },
      operatorStopConfirmed: 'Clinic',
      attributionConfirmed: true,
    });
    assert.equal(b.evidence.verdict, 'FAIL');
    assert.equal(b.evidence.passClaimed, false);
    assert.equal(b.evidence.steps.find((s) => s.id === 'pharmacy-switch-complete').status, 'FAIL');
  } finally {
    rmSync(repoRoot, { recursive: true, force: true });
  }
});

test('G08 verdict unit: FAIL on mismatch, BLOCKED on unmet prerequisite or missing confirmations, PASS only with everything', () => {
  const passSteps = [{ id: 'a', status: 'PASS', blockedBy: [] }];
  const blockedSteps = [{ id: 'a', status: 'BLOCKED', blockedBy: ['G08-P4'] }];
  const failSteps = [{ id: 'a', status: 'FAIL', observed: 'HTTP 500', blockedBy: [] }];
  const build = { before: { ok: true }, after: { ok: true }, unchanged: true };
  const scopeLock = { confirmed: true, mailboxRef: 'ref' };
  const window = { startUtc: '2026-12-22T14:15:00Z', endUtc: '2026-12-22T14:30:00Z', approvedBy: 'coord' };
  const now = new Date('2026-12-22T14:20:00Z');
  const base = { steps: passSteps, prereqs: { blocking: [] }, scopeLock, trigger: { posted: true, reference: 't' }, stopSet: ['Clinic'], window, operatorStopConfirmed: 'Clinic', attributionConfirmed: true, build, now };
  assert.equal(computeRecordVerdict({ ...base, steps: failSteps }).verdict, 'FAIL');
  assert.equal(computeRecordVerdict({ ...base, steps: blockedSteps }).verdict, 'BLOCKED');
  assert.equal(computeRecordVerdict({ ...base, prereqs: { blocking: [{ id: 'G08-P4', state: 'NOT_MET' }] } }).verdict, 'BLOCKED');
  assert.equal(computeRecordVerdict({ ...base, scopeLock: { confirmed: false } }).verdict, 'BLOCKED');
  assert.equal(computeRecordVerdict({ ...base, now: new Date('2026-12-22T16:00:00Z') }).verdict, 'BLOCKED');
  assert.equal(computeRecordVerdict({ ...base, operatorStopConfirmed: 'other' }).verdict, 'BLOCKED');
  assert.equal(computeRecordVerdict({ ...base, attributionConfirmed: false }).verdict, 'BLOCKED');
  assert.equal(computeRecordVerdict({ ...base, build: { ...build, unchanged: false } }).verdict, 'BLOCKED');
  assert.equal(computeRecordVerdict({ ...base, trigger: { posted: false, reference: null } }).verdict, 'BLOCKED');
  const pass = computeRecordVerdict(base);
  assert.equal(pass.verdict, 'PASS');
  assert.equal(pass.passClaimed, true);
});

test('G08 read-only: the harness has no child_process/docker/SSM/ssh injection path; dry-run makes no Hub calls', () => {
  assert.equal(/node:child_process|child_process|execSync|spawnSync|\bspawn\s*\(|\bexec\s*\(/.test(SOURCE), false, 'no process execution primitives');
  assert.equal(/docker\s+(stop|start|restart|kill|rm)\b/.test(SOURCE), false, 'no container stop/start commands');
  assert.equal(/aws\s+ssm|send-command|RunShellScript/i.test(SOURCE), false, 'no SSM send-command path');
  const impl = SOURCE;
  assert.ok(impl.includes("case '--dry-run':"));
  assert.ok(impl.includes("case '--record':"));
});
