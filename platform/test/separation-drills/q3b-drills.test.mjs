import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { preflight, DS3_COMMIT } from './test-preflight.mjs';
import { evaluateTrigger, evaluatePrerequisites, evaluateGatePrerequisites, Q3B_GATES, GATE_KINDS } from './drill-gating.mjs';
import {
  validateConfig, evaluateSteps, buildExpectedTable, runDrill, resolveOutPath, writeEvidence,
  evaluateHttpObservation, validateObservations, parseArgs, ConfigError, REPO_ROOT,
} from './drill-core.mjs';
import { loadSpecs, validateSpec } from './runner.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const clone = (o) => JSON.parse(JSON.stringify(o));
const FILES = {
  G07: { config: 'g07-outage-drill.config.json', script: 'g07-outage-drill.mjs', table: 'g07-expected-status.json', prefix: 'G07-P' },
  G12: { config: 'g12-control-center-drill.config.json', script: 'g12-control-center-drill.mjs', table: 'g12-expected-status.json', prefix: 'G12-P' },
  G13: { config: 'g13-deploy-rollback-drill.config.json', script: 'g13-deploy-rollback-drill.mjs', table: 'g13-expected-status.json', prefix: 'G13-P' },
};
const NOW = new Date('2026-12-22T18:00:00Z');
const good = { buildId: 'bdf86560' + 'a'.repeat(32), builtAt: '2026-12-22T10:00:00Z' };
const old = { buildId: 'a71799ff' + 'b'.repeat(32), builtAt: '2026-12-20T09:44:25Z' };
const fake = (body) => async () => ({ ok: true, status: 200, json: async () => body });
const seqFetch = (bodies) => { let i = 0; return async () => ({ ok: true, status: 200, json: async () => bodies[Math.min(i++, bodies.length - 1)] }); };

const rawConfigs = Object.fromEntries(Q3B_GATES.map((g) => [g, JSON.parse(readFileSync(path.join(HERE, FILES[g].config), 'utf8'))]));
const tables = Object.fromEntries(Q3B_GATES.map((g) => [g, JSON.parse(readFileSync(path.join(REPO_ROOT, '_docs/separation-drills/expected', FILES[g].table), 'utf8'))]));

/** Clone a committed config and mark it READY (trigger posted with ref, all prereqs met with evidence, scope lock + window). For offline fixtures only. */
function readyFixture(gate) {
  const c = clone(rawConfigs[gate]);
  c.trigger.posted = true;
  c.trigger.reference = `mailbox-fixture:SEPARATION-VERIFIED-${gate}`;
  for (const p of c.prerequisites) {
    p.met = true;
    p.state = 'MET';
    p.evidenceRef = `fixture-evidence:${p.id}`;
  }
  c.scopeLock.confirmed = true;
  c.scopeLock.mailboxRef = `mailbox-fixture:scope-lock-${gate}`;
  c.scopeLock.window = {
    startUtc: new Date(NOW.getTime() - 3600_000).toISOString().replace(/\.\d{3}Z$/, 'Z'),
    endUtc: new Date(NOW.getTime() + 3600_000).toISOString().replace(/\.\d{3}Z$/, 'Z'),
    approvedBy: 'coordinator-fixture',
  };
  const errs = validateConfig(c, { gate });
  assert.deepEqual(errs, [], `ready fixture for ${gate} must validate`);
  return c;
}

const attested = (extra = {}) => ({ ok: true, observed: 'fixture operator observation', evidenceRef: 'fixture:evidence-ref', ...extra });
const MISS = 'Miss from cloudfront';

function g07Observations() {
  const sha = { spec: 'a'.repeat(64), care: 'b'.repeat(64), profile: 'c'.repeat(64), avail: 'd'.repeat(64), health: 'e'.repeat(64), err: 'f'.repeat(64) };
  const http = (status, bodyBytes, bodySha256, answerer, extra = {}) => ({ status, bodyBytes, bodySha256, answerer, xCache: MISS, ...extra });
  const steps = {};
  // baseline: provider-only 200 from provider; browse + control 200 from marketplace
  steps['specialties--baseline'] = http(200, 2813, sha.spec, 'provider');
  steps['care-types--baseline'] = http(200, 479, sha.care, 'provider');
  steps['me-profile--baseline'] = http(200, 376, sha.profile, 'marketplace', { businessPayload: true });
  steps['availability-decision--baseline'] = http(200, 170, sha.avail, 'marketplace', { businessPayload: true });
  steps['health-ready--baseline'] = http(200, 18, sha.health, 'marketplace');
  steps['provider-stack-baseline'] = attested();
  steps['attribution-baseline'] = attested();
  // outage: provider-only honest 5xx with error body, answerer none; marketplace browse + control still 200
  steps['provider-stop'] = attested();
  steps['specialties--outage'] = http(503, 120, sha.err, 'none', { errorBody: true, businessPayload: false });
  steps['care-types--outage'] = http(502, 90, sha.err, 'none', { errorBody: true, businessPayload: false });
  steps['me-profile--outage'] = http(200, 376, sha.profile, 'marketplace', { businessPayload: true });
  steps['availability-decision--outage'] = http(200, 170, sha.avail, 'marketplace', { businessPayload: true });
  steps['health-ready--outage'] = http(200, 18, sha.health, 'marketplace');
  steps['attribution-outage'] = attested();
  // restore: provider-only back to 200 with baseline sha; marketplace still 200
  steps['provider-restore'] = attested();
  steps['specialties--restore'] = http(200, 2813, sha.spec, 'provider');
  steps['care-types--restore'] = http(200, 479, sha.care, 'provider');
  steps['me-profile--restore'] = http(200, 376, sha.profile, 'marketplace', { businessPayload: true });
  steps['availability-decision--restore'] = http(200, 170, sha.avail, 'marketplace', { businessPayload: true });
  steps['health-ready--restore'] = http(200, 18, sha.health, 'marketplace');
  steps['attribution-restore-and-cleanup'] = attested();
  return { kind: 'REAL_TEST', mockOnly: false, environment: 'AWS TEST', collectedAt: '2026-12-22T18:00:00Z', steps };
}

function g12Observations() {
  const sha = { spec: '1'.repeat(64), care: '2'.repeat(64), health: '3'.repeat(64) };
  const steps = {};
  steps['control-plane-fresh-snapshot'] = attested({ cacheState: 'FRESH' });
  steps['specialties--baseline'] = { status: 200, bodyBytes: 2813, bodySha256: sha.spec, answerer: 'provider', xCache: MISS };
  steps['care-types--baseline'] = { status: 200, bodyBytes: 479, bodySha256: sha.care, answerer: 'provider', xCache: MISS };
  steps['health-ready--baseline'] = { status: 200, bodyBytes: 18, bodySha256: sha.health, answerer: 'marketplace' };
  steps['attribution-baseline'] = attested();
  steps['control-plane-stop'] = attested();
  steps['specialties--outage'] = { status: 200, bodyBytes: 2813, bodySha256: sha.spec, answerer: 'provider', xCache: MISS };
  steps['care-types--outage'] = { status: 200, bodyBytes: 479, bodySha256: sha.care, answerer: 'provider', xCache: MISS };
  steps['health-ready--outage'] = { error: 'timeout', answerer: 'none' };
  steps['lkg-observability-stale'] = attested({ cacheState: 'STALE', refreshOk: false, consecutiveFailures: 3, servedStaleReads: 10, breakerOpen: true });
  steps['launch-locked-held-off'] = attested({ launchLockedHeldOff: 1 });
  steps['attribution-outage'] = attested();
  steps['expired-launch-locked-off'] = attested({ cacheState: 'EXPIRED' });
  steps['managed-cold-start'] = attested({ cacheState: 'COLD' });
  steps['tampered-cache-ignored'] = attested({ cacheState: 'COLD' });
  steps['control-plane-restore'] = attested();
  steps['specialties--recovery'] = { status: 200, bodyBytes: 2813, bodySha256: sha.spec, answerer: 'provider', xCache: MISS };
  steps['care-types--recovery'] = { status: 200, bodyBytes: 479, bodySha256: sha.care, answerer: 'provider', xCache: MISS };
  steps['health-ready--recovery'] = { status: 200, bodyBytes: 18, bodySha256: sha.health, answerer: 'marketplace' };
  steps['recovery-refresh-fresh'] = attested({ cacheState: 'FRESH', refreshOk: true, consecutiveFailures: 0 });
  steps['flags-unchanged'] = attested({ unchanged: true, founderGatedTouched: false });
  return { kind: 'REAL_TEST', mockOnly: false, environment: 'AWS TEST', collectedAt: '2026-12-22T18:00:00Z', steps };
}

function g13Observations() {
  const steps = {};
  for (const s of rawConfigs.G13.steps) steps[s.id] = attested({ observed: `release fixture: ${s.id}` });
  return { kind: 'REAL_TEST', mockOnly: false, environment: 'AWS TEST', collectedAt: '2026-12-22T18:00:00Z', steps };
}

/* ---------------------------------------------------------------- configs + expected tables */

test('Q3b: all three drill configs validate (gate, phases, prerequisite registry, stop sets, expected truths)', () => {
  for (const gate of Q3B_GATES) {
    const c = rawConfigs[gate];
    assert.equal(c.gate, gate);
    assert.equal(c.drillKind, GATE_KINDS[gate]);
    assert.equal(c.environment, 'AWS TEST');
    assert.equal(c.configVersion, 1);
    assert.equal(c.trigger.announcement, 'SEPARATION VERIFIED on TEST | evidence');
    assert.equal(c.trigger.posted, false, `${gate} trigger must be NOT posted in the prepared state`);
    assert.equal(c.trigger.reference, null);
    assert.deepEqual(validateConfig(c, { gate }), []);
    assert.ok(c.prerequisites.length >= 8);
    assert.equal(c.prerequisites[0].id, `${gate}-P1`);
    assert.equal(c.prerequisites[0].kind, 'trigger');
    assert.equal(c.prerequisites[0].met, false);
    assert.ok(c.prerequisites.every((p) => p.evidenceRef === null), `${gate} no prerequisite may be marked from evidence yet`);
  }
});

test('Q3b: expected-status JSON tables exist, are in sync with the configs and claim no PASS', () => {
  for (const gate of Q3B_GATES) {
    const t = tables[gate];
    assert.equal(t.gate, gate);
    assert.match(t.status, /PREPARED_EXPECTED_STATUS_TABLE/);
    assert.match(t.status, /not evidence, no PASS/i);
    assert.equal(t.trigger.posted, false);
    assert.deepEqual(t, buildExpectedTable(rawConfigs[gate]), `${gate} expected table must equal buildExpectedTable(config)`);
    assert.equal(t.rows.length, rawConfigs[gate].steps.length);
    assert.equal(JSON.stringify(t).includes('"verdict":"PASS"'), false);
  }
});

test('Q3b G07 expected table: provider-only honest 5xx during outage, marketplace-owned browse 200, eth0 attribution, restore, gated flows', () => {
  const t = tables.G07;
  const outage = Object.fromEntries(t.rows.filter((r) => r.phase === 'outage' && r.kind === 'http').map((r) => [r.id, r]));
  assert.deepEqual(Object.keys(outage).sort(), ['availability-decision--outage', 'care-types--outage', 'health-ready--outage', 'me-profile--outage', 'specialties--outage']);
  for (const id of ['specialties--outage', 'care-types--outage']) {
    assert.equal(outage[id].family, 'provider-only');
    assert.equal(outage[id].expectedStatus, '5xx');
    assert.equal(outage[id].expectedBody, 'non-empty-error');
    assert.equal(outage[id].expectedAnswerer, 'none');
  }
  for (const id of ['me-profile--outage', 'availability-decision--outage']) {
    assert.equal(outage[id].family, 'marketplace-owned-browse');
    assert.equal(outage[id].expectedStatus, 200);
    assert.equal(outage[id].expectedAnswerer, 'marketplace');
  }
  assert.equal(outage['health-ready--outage'].family, 'control');
  assert.equal(outage['health-ready--outage'].expectedStatus, 200);
  const restore = t.rows.filter((r) => r.phase === 'restore' && r.kind === 'http');
  assert.ok(restore.length >= 4);
  assert.ok(restore.every((r) => r.expectedStatus === 200));
  assert.equal(rawConfigs.G07.stopSet.join(','), 'kx-test-platform-provider-1');
  assert.equal(t.attribution.n, 10);
  assert.equal(t.attribution.requireCacheMiss, true);
  assert.match(t.attribution.method, /eth0/);
  assert.ok(t.gatedFlows.some((f) => f.gateId === 'PROVIDER_SITES_ENABLED' && f.status === 'BLOCKED'));
  assert.ok(t.misclassifiedRoutes.some((r) => r.request.includes('/api/v1/bookings') && r.marketplaceBrowse === false));
  assert.ok(t.notExercised.some((n) => /Read-model projections/.test(n.item) && n.status === 'BLOCKED'));
  const raw = rawConfigs.G07;
  assert.ok(raw.prerequisites.some((p) => p.id === 'G07-P2' && /PROVIDER ZONE REMOVED/.test(p.label)));
  assert.ok(raw.prerequisites.some((p) => p.id === 'G07-P3'));
});

test('Q3b G12 expected table: LKG ordinary flags 200 from provider, control path unavailable, launch-locked held OFF, conditional expiry/cold/tamper', () => {
  const t = tables.G12;
  const raw = rawConfigs.G12;
  const outage = Object.fromEntries(t.rows.filter((r) => r.phase === 'outage' && r.kind === 'http').map((r) => [r.id, r]));
  for (const id of ['specialties--outage', 'care-types--outage']) {
    assert.equal(outage[id].family, 'provider-routed');
    assert.equal(outage[id].expectedStatus, 200);
    assert.equal(outage[id].expectedAnswerer, 'provider');
    assert.equal(outage[id].expectedBody, 'baseline-match');
  }
  assert.equal(outage['health-ready--outage'].expectedStatus, 'unavailable');
  assert.equal(outage['health-ready--outage'].expectedAnswerer, 'none');
  assert.equal(raw.stopSet.join(','), 'kx-test-platform-api-1');
  assert.ok(t.rows.some((r) => r.id === 'launch-locked-held-off' && r.phase === 'outage'));
  assert.ok(t.rows.some((r) => r.id === 'lkg-observability-stale' && r.phase === 'outage'));
  assert.ok(t.rows.some((r) => r.id === 'recovery-refresh-fresh' && r.phase === 'recovery'));
  for (const id of ['expired-launch-locked-off', 'managed-cold-start', 'tampered-cache-ignored']) {
    const s = raw.steps.find((x) => x.id === id);
    assert.ok(s, id);
    assert.equal(s.conditional, true);
    assert.ok(s.requires.includes('G12-P5'));
  }
  assert.equal(t.flagsPolicy.maxStaleDefaultMs, 86400000);
  assert.equal(t.flagsPolicy.founderGatedTouched, false);
  assert.equal(t.flagsPolicy.unchangedRequired, true);
  assert.equal(t.flagsPolicy.launchLockedDefaultOffObservationInsufficient, true);
  assert.ok(t.notExercised.length >= 4);
  assert.ok(t.notExercised.every((n) => n.status === 'BLOCKED'));
  assert.ok(t.gatedFlows.length >= 1);
  assert.equal(t.attribution.n, 10);
  assert.match(t.attribution.method, /eth0/);
  assert.ok(raw.prerequisites.some((p) => p.id === 'G12-P2' && /ab6e41e2/.test(p.owner)));
  assert.ok(raw.prerequisites.some((p) => p.id === 'G12-P9' && /observability/i.test(p.label)));
});

test('Q3b G13 expected table: both deploy orders, both single-service rollbacks to N-1, opposite release unchanged, N/N-1 contracts', () => {
  const t = tables.G13;
  const raw = rawConfigs.G13;
  assert.deepEqual(t.releaseMatrix.deployOrders, ['provider->marketplace', 'marketplace->provider']);
  assert.equal(t.releaseMatrix.rollbacks.length, 2);
  assert.deepEqual(t.releaseMatrix.workflowInputs, ['provider_svc', 'provider_svc_sha']);
  for (const phase of ['deploy-order-provider-first', 'deploy-order-marketplace-first']) {
    assert.equal(t.rows.filter((r) => r.phase === phase && r.kind === 'release').length, 2);
  }
  assert.ok(t.rows.some((r) => r.phase === 'rollback-provider' && r.kind === 'release'));
  assert.ok(t.rows.some((r) => r.phase === 'rollback-marketplace' && r.kind === 'release'));
  for (const id of ['rollback-provider-to-n-minus-1', 'rollback-marketplace-to-n-minus-1']) {
    const r = t.rows.find((x) => x.id === id);
    assert.ok(r);
    assert.match(r.expected, /unchanged/);
    assert.match(r.expected, /N-1/);
    assert.match(r.expected, /compatible/);
    assert.match(r.expected, /synthetic data undamaged/);
  }
  for (const f of ['sha', 'buildId', 'imageDigest', 'tag', 'timestamp', 'healthReadiness', 'smoke', 'rollback']) {
    assert.ok(t.identityFields.includes(f), `identity field ${f}`);
  }
  assert.equal(t.contracts.compatibleBothDirections, true);
  assert.equal(t.contracts.versions.join(','), 'N,N-1');
  assert.equal(t.contracts.directions.length, 2);
  assert.ok(t.gatedFlows.some((f) => f.gateId === 'ROW_10_HELD_GATE' && f.status === 'BLOCKED'));
  assert.ok(raw.prerequisites.some((p) => p.id === 'G13-P3' && /N-1/.test(p.label)));
});

test('Q3b honesty: DS-1 specs g07/g12/g13 remain BLOCKED (no PASS, no evidenceUri); no REAL_TEST G12/G13 evidence exists', () => {
  const specs = Object.fromEntries(loadSpecs().map((s) => [s.gate, s]));
  for (const gate of Q3B_GATES) {
    assert.deepEqual(validateSpec(specs[gate]), []);
    assert.equal(specs[gate].status, 'BLOCKED', `${gate} spec must stay BLOCKED in prep`);
    assert.equal(specs[gate].evidenceUri, undefined, `${gate} must not carry an evidenceUri`);
  }
  const evidenceDir = path.join(REPO_ROOT, '_docs/separation-drills/evidence');
  const names = readdirSync(evidenceDir);
  assert.equal(names.some((n) => /^G12-\d{8}T.*\.json$/.test(n)), false, 'no G12 real artifact');
  assert.equal(names.some((n) => /^G13-\d{8}T.*\.json$/.test(n)), false, 'no G13 real artifact');
  const g07 = JSON.parse(readFileSync(path.join(evidenceDir, 'G07-20261220T1640Z.json'), 'utf8'));
  assert.equal(g07.verdict, 'PARTIAL');
  assert.notEqual(g07.verdict, 'PASS');
});

/* ---------------------------------------------------------------- validation negatives */

test('Q3b validation: trigger prerequisite can never be met without a posted trigger + reference', () => {
  for (const gate of Q3B_GATES) {
    const c = clone(rawConfigs[gate]);
    c.prerequisites[0].met = true;
    c.prerequisites[0].evidenceRef = 'forged';
    const errs = validateConfig(c, { gate });
    assert.ok(errs.some((e) => /trigger prerequisite cannot be met:true/.test(e)), `${gate}: ${errs.join(' | ')}`);
    // posted without reference is still not a valid trigger
    c.trigger.posted = true;
    c.trigger.reference = null;
    assert.ok(validateConfig(c, { gate }).some((e) => /trigger prerequisite cannot be met:true/.test(e)));
    assert.equal(evaluateTrigger(c.trigger).met, false);
  }
});

test('Q3b validation: met:true requires evidenceRef; unknown prerequisite refs and non-TEST environments are rejected', () => {
  const c = clone(rawConfigs.G07);
  c.prerequisites[1].met = true;
  c.prerequisites[1].evidenceRef = null;
  assert.ok(validateConfig(c, { gate: 'G07' }).some((e) => /met:true requires a non-empty evidenceRef/.test(e)));
  const c2 = clone(rawConfigs.G07);
  c2.steps[0].requires = ['G07-P1', 'G07-P99'];
  assert.ok(validateConfig(c2, { gate: 'G07' }).some((e) => /requires unknown prerequisite G07-P99/.test(e)));
  const c3 = clone(rawConfigs.G07);
  c3.environment = 'AWS PRODUCTION';
  assert.ok(validateConfig(c3, { gate: 'G07' }).some((e) => /environment must be "AWS TEST"/.test(e)));
  const c4 = clone(rawConfigs.G07);
  c4.buildIdUrl = 'https://admin.kiorly.com/build-id.json';
  assert.ok(validateConfig(c4, { gate: 'G07' }).some((e) => /buildIdUrl must be/.test(e)));
  const c5 = clone(rawConfigs.G07);
  c5.baseUrl = 'https://api.kiorly.com';
  assert.ok(validateConfig(c5, { gate: 'G07' }).some((e) => /baseUrl must be an https:\/\/\*\.test\.kiorly\.com/.test(e)));
});

test('Q3b validation G07: provider-only outage must expect honest 5xx error body with no answerer; browse must expect 200 marketplace; stop set is provider only', () => {
  const c = clone(rawConfigs.G07);
  c.steps.find((s) => s.id === 'specialties--outage').expectedStatus = 200;
  assert.ok(validateConfig(c, { gate: 'G07' }).some((e) => /provider-only outage must expect honest 5xx/.test(e)));
  const c2 = clone(rawConfigs.G07);
  c2.steps.find((s) => s.id === 'care-types--outage').expectedAnswerer = 'marketplace';
  assert.ok(validateConfig(c2, { gate: 'G07' }).some((e) => /must expect no answerer/.test(e)));
  const c3 = clone(rawConfigs.G07);
  c3.steps.find((s) => s.id === 'care-types--outage').bodyMatch = 'non-empty';
  assert.ok(validateConfig(c3, { gate: 'G07' }).some((e) => /non-empty error body/.test(e)));
  const c4 = clone(rawConfigs.G07);
  c4.steps.find((s) => s.id === 'me-profile--outage').expectedStatus = 503;
  assert.ok(validateConfig(c4, { gate: 'G07' }).some((e) => /marketplace-owned browse during outage must expect 200/.test(e)));
  const c5 = clone(rawConfigs.G07);
  c5.stopSet = ['kx-test-platform-provider-1', 'kx-test-platform-api-1'];
  assert.ok(validateConfig(c5, { gate: 'G07' }).some((e) => /stopSet must be exactly/.test(e)));
});

test('Q3b validation G12: conditional expiry/cold/tamper must require G12-P5; provider-routed outage must match LKG baseline; no flag flips', () => {
  const c = clone(rawConfigs.G12);
  c.steps = c.steps.filter((s) => s.id !== 'tampered-cache-ignored');
  assert.ok(validateConfig(c, { gate: 'G12' }).some((e) => /tampered-cache-ignored/.test(e)));
  const c2 = clone(rawConfigs.G12);
  c2.steps.find((s) => s.id === 'expired-launch-locked-off').requires = ['G12-P1', 'G12-P2'];
  assert.ok(validateConfig(c2, { gate: 'G12' }).some((e) => /must be conditional and require G12-P5/.test(e)));
  const c3 = clone(rawConfigs.G12);
  c3.steps.find((s) => s.id === 'specialties--outage').expectedStatus = 203;
  assert.ok(validateConfig(c3, { gate: 'G12' }).some((e) => /provider-routed outage must expect 200/.test(e)));
  const c4 = clone(rawConfigs.G12);
  c4.flagsPolicy.founderGatedTouched = true;
  assert.ok(validateConfig(c4, { gate: 'G12' }).some((e) => /founderGatedTouched must be false/.test(e)));
  const c5 = clone(rawConfigs.G12);
  c5.steps.find((s) => s.id === 'health-ready--outage').expectedStatus = 200;
  assert.ok(validateConfig(c5, { gate: 'G12' }).some((e) => /control path must be expected unavailable/.test(e)));
});

test('Q3b validation G13: both deploy orders + both rollbacks + identity fields + contracts are required', () => {
  const c = clone(rawConfigs.G13);
  c.steps = c.steps.filter((s) => s.id !== 'marketplace-first-provider-deploy-n');
  assert.ok(validateConfig(c, { gate: 'G13' }).some((e) => /marketplace-first deploy steps/.test(e)));
  const c2 = clone(rawConfigs.G13);
  c2.steps = c2.steps.filter((s) => s.id !== 'rollback-marketplace-to-n-minus-1');
  assert.ok(validateConfig(c2, { gate: 'G13' }).some((e) => /marketplace rollback N->N-1/.test(e)));
  const c3 = clone(rawConfigs.G13);
  c3.identityFields = c3.identityFields.filter((f) => f !== 'imageDigest');
  assert.ok(validateConfig(c3, { gate: 'G13' }).some((e) => /identityFields must include "imageDigest"/.test(e)));
  const c4 = clone(rawConfigs.G13);
  c4.contracts.compatibleBothDirections = false;
  assert.ok(validateConfig(c4, { gate: 'G13' }).some((e) => /compatibleBothDirections must be true/.test(e)));
  const c5 = clone(rawConfigs.G13);
  c5.releaseMatrix.workflowInputs = ['provider_svc'];
  assert.ok(validateConfig(c5, { gate: 'G13' }).some((e) => /workflowInputs must include provider_svc and provider_svc_sha/.test(e)));
});

/* ---------------------------------------------------------------- trigger + gating + preflight */

test('Q3b trigger: only posted:true with a non-empty reference counts; nothing is inferred', () => {
  assert.equal(evaluateTrigger(null).met, false);
  assert.equal(evaluateTrigger({ announcement: 'SEPARATION VERIFIED on TEST | evidence', posted: false, reference: null }).met, false);
  assert.equal(evaluateTrigger({ announcement: 'SEPARATION VERIFIED on TEST | evidence', posted: true, reference: null }).met, false);
  assert.equal(evaluateTrigger({ announcement: 'SEPARATION VERIFIED on TEST | evidence', posted: true, reference: '   ' }).met, false);
  assert.equal(evaluateTrigger({ announcement: 'something else', posted: true, reference: 'ref' }).met, false);
  const ok = evaluateTrigger({ announcement: 'SEPARATION VERIFIED on TEST | evidence', posted: true, reference: 'mailbox:20261222T...-SEPARATION-VERIFIED' });
  assert.equal(ok.met, true);
  assert.match(ok.reason, /posted/);
});

test('Q3b prerequisites: trigger prereq met is derived only from the trigger; committed configs block every step', () => {
  for (const gate of Q3B_GATES) {
    const c = rawConfigs[gate];
    const idx = evaluatePrerequisites(c);
    assert.equal(idx.trigger.met, false);
    assert.equal(idx.blocking.length, c.prerequisites.length);
    assert.equal(idx.blocking[0].id, `${gate}-P1`);
    const steps = evaluateSteps(c, idx);
    assert.equal(steps.length, c.steps.length);
    assert.ok(steps.every((s) => s.status === 'BLOCKED' && s.blockedBy.includes(`${gate}-P1`) && s.passClaimed === false));
    // even if P1 were forged to met:true, evaluatePrerequisites ignores it while the trigger is not posted
    const forged = clone(c);
    forged.prerequisites[0].met = true;
    const idx2 = evaluatePrerequisites(forged);
    assert.equal(idx2.byId.get(`${gate}-P1`).met, false);
    assert.ok(evaluateSteps(forged, idx2).every((s) => s.blockedBy.includes(`${gate}-P1`)));
  }
});

test('Q3b gate readiness: committed configs NOT ready (trigger reason named); ready only with posted trigger + all prereqs met', () => {
  for (const gate of Q3B_GATES) {
    const r = evaluateGatePrerequisites({ gate });
    assert.equal(r.ready, false);
    assert.match(r.reason, /SEPARATION VERIFIED on TEST \| evidence/);
    const ready = evaluateGatePrerequisites({ gate, config: readyFixture(gate) });
    assert.equal(ready.ready, true);
    assert.equal(ready.unmet.length, 0);
    // posted trigger but one unmet applicable prereq -> still not ready, exact id named
    const partial = readyFixture(gate);
    partial.prerequisites[1].met = false;
    partial.prerequisites[1].state = 'NOT_MET';
    partial.prerequisites[1].evidenceRef = null;
    const r2 = evaluateGatePrerequisites({ gate, config: partial });
    assert.equal(r2.ready, false);
    assert.ok(r2.reason.includes(`${gate}-P2 (NOT_MET)`), r2.reason);
  }
});

test('Q3b preflight is gate-aware: a matching TEST build alone is NOT READY for G07/G12/G13 while the trigger is absent', async () => {
  for (const gate of Q3B_GATES) {
    const r = await preflight({ gate, fetchImpl: fake(good) });
    assert.equal(r.decision, 'BLOCKED');
    assert.equal(r.buildId, good.buildId);
    assert.match(r.reason, /SEPARATION VERIFIED on TEST \| evidence/);
    assert.match(r.reason, /build alone is not enough/);
    assert.ok(r.unmetPrerequisites.some((u) => u.id === `${gate}-P1`));
  }
  // G06 (no Q3b config) is unchanged: matching build -> READY
  assert.equal((await preflight({ gate: 'G06', fetchImpl: fake(good) })).decision, 'READY');
  // gate-aware READY only when trigger+prereqs met (fixture via gateConfig) AND the build matches
  for (const gate of Q3B_GATES) {
    const ready = await preflight({ gate, fetchImpl: fake(good), gateConfig: readyFixture(gate) });
    assert.equal(ready.decision, 'READY', ready.reason);
    assert.equal(ready.unmetPrerequisites.length, 0);
    assert.equal(ready.trigger.met, true);
    const older = await preflight({ gate, fetchImpl: fake(old), gateConfig: readyFixture(gate) });
    assert.equal(older.decision, 'BLOCKED');
    assert.match(older.reason, /older than/);
    const prod = await preflight({ gate, url: 'https://admin.kiorly.com/build-id.json', fetchImpl: fake(good), gateConfig: readyFixture(gate) });
    assert.equal(prod.decision, 'BLOCKED');
  }
});

/* ---------------------------------------------------------------- dry-run */

test('Q3b dry-run: each committed config reports every step BLOCKED with the exact unmet ids, verdict BLOCKED, never PASS', async () => {
  for (const gate of Q3B_GATES) {
    const { evidence, outPath } = await runDrill({ gate, config: rawConfigs[gate], mode: 'dry-run', observeBuildId: false, now: () => NOW });
    assert.equal(outPath, null);
    assert.equal(evidence.label, 'DRY_RUN');
    assert.equal(evidence.kind, 'DRY_RUN');
    assert.equal(evidence.passClaimed, false);
    assert.equal(evidence.verdict, 'BLOCKED');
    assert.equal(evidence.mockOnly, false);
    assert.equal(evidence.executedLive, false);
    assert.equal(evidence.steps.length, rawConfigs[gate].steps.length);
    assert.ok(evidence.steps.every((s) => s.status === 'BLOCKED' && s.passClaimed === false && s.executed === false));
    assert.ok(evidence.steps.every((s) => s.blockedBy.includes(`${gate}-P1`)));
    assert.equal(evidence.stepsSummary.passed, 0);
    assert.equal(evidence.stepsSummary.blocked, rawConfigs[gate].steps.length);
    assert.equal(evidence.trigger.effectiveMet, false);
    assert.equal(evidence.trigger.posted, false);
    assert.ok(evidence.verdictReasons.some((r) => /trigger not posted/.test(r)));
    assert.ok(evidence.verdictReasons.some((r) => /DRY_RUN only/.test(r)));
    assert.equal(evidence.gateRow.claimed, false);
    assert.equal(evidence.gateRow.recorded, false);
    assert.ok(evidence.gatedFlows.every((f) => f.status === 'BLOCKED'));
    assert.equal(evidence.drill.expectedTableInSync, true);
    assert.equal(evidence.expectedTableRef, rawConfigs[gate].expectedTable);
  }
});

test('Q3b dry-run: read-only build-id observation is recorded, but the verdict stays BLOCKED and never PASS', async () => {
  const { evidence } = await runDrill({ gate: 'G07', config: rawConfigs.G07, mode: 'dry-run', fetchImpl: fake(good), now: () => NOW });
  assert.equal(evidence.buildId, good.buildId);
  assert.equal(evidence.buildIdAfter, good.buildId);
  assert.equal(evidence.buildUnchanged, true);
  assert.equal(evidence.verdict, 'BLOCKED');
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.stepsSummary.passed, 0);
});

test('Q3b dry-run: even a fully-ready fixture is NOT_RUN (never PASS) in dry-run; a posted trigger only unblocks the trigger-bound steps', async () => {
  for (const gate of Q3B_GATES) {
    const { evidence } = await runDrill({ gate, config: readyFixture(gate), mode: 'dry-run', observeBuildId: false, now: () => NOW });
    assert.equal(evidence.verdict, 'NOT_RUN');
    assert.equal(evidence.passClaimed, false);
    assert.equal(evidence.kind, 'DRY_RUN');
    assert.ok(evidence.steps.every((s) => s.status === 'NOT_RUN' && s.passClaimed === false && s.executed === false));
    assert.equal(evidence.stepsSummary.passed, 0);
    assert.equal(evidence.trigger.effectiveMet, true);
    assert.match(evidence.verdictReasons[0], /never claims PASS/);
  }
  // all prereqs met except the trigger (posted:false) -> still all BLOCKED by P1
  const c = readyFixture('G07');
  c.trigger.posted = false;
  c.trigger.reference = null;
  c.prerequisites[0].met = false;
  c.prerequisites[0].evidenceRef = null;
  const { evidence } = await runDrill({ gate: 'G07', config: c, mode: 'dry-run', observeBuildId: false, now: () => NOW });
  assert.equal(evidence.verdict, 'BLOCKED');
  assert.ok(evidence.steps.every((s) => s.status === 'BLOCKED' && s.blockedBy.includes('G07-P1')));
  assert.ok(evidence.verdictReasons.some((r) => /trigger not posted/.test(r)));
});

/* ---------------------------------------------------------------- record refusal + observation checks */

test('Q3b record refuses before any live call while the trigger is absent (no fetch, verdict BLOCKED, passClaimed false)', async () => {
  for (const gate of Q3B_GATES) {
    let calls = 0;
    const spy = async () => { calls += 1; throw new Error('network must not be called while gated'); };
    const { evidence } = await runDrill({ gate, config: rawConfigs[gate], mode: 'record', observations: { kind: 'REAL_TEST', mockOnly: false, environment: 'AWS TEST', steps: {} }, fetchImpl: spy, now: () => NOW });
    assert.equal(calls, 0, `${gate}: record must not call fetch while trigger/prereqs missing`);
    assert.equal(evidence.verdict, 'BLOCKED');
    assert.equal(evidence.passClaimed, false);
    assert.equal(evidence.kind, 'REAL_TEST_NOT_PASS');
    assert.equal(evidence.executedLive, false);
    assert.ok(evidence.verdictReasons.some((r) => /trigger missing/.test(r)));
    assert.ok(evidence.verdictReasons.some((r) => /RECORD refused before any live call/.test(r)));
    assert.ok(evidence.steps.every((s) => s.status === 'BLOCKED'));
  }
});

test('Q3b record refuses with all prereqs met but trigger not posted; and with trigger posted but observations missing/window missing', async () => {
  let calls = 0;
  const spy = async () => { calls += 1; throw new Error('network must not be called'); };
  const noTrigger = readyFixture('G12');
  noTrigger.trigger.posted = false;
  noTrigger.trigger.reference = null;
  noTrigger.prerequisites[0].met = false;
  noTrigger.prerequisites[0].evidenceRef = null;
  const r1 = await runDrill({ gate: 'G12', config: noTrigger, mode: 'record', observations: g12Observations(), fetchImpl: spy, now: () => NOW });
  assert.equal(calls, 0);
  assert.equal(r1.evidence.verdict, 'BLOCKED');
  assert.ok(r1.evidence.verdictReasons.some((r) => /trigger missing/.test(r)));

  // gates + trigger met, observations missing -> refusal still before network
  const r2 = await runDrill({ gate: 'G07', config: readyFixture('G07'), mode: 'record', observations: null, fetchImpl: spy, now: () => NOW });
  assert.equal(calls, 0);
  assert.equal(r2.evidence.verdict, 'BLOCKED');
  assert.ok(r2.evidence.verdictReasons.some((r) => /operator observations missing\/invalid/.test(r)));

  // gates + trigger + observations met, window expired -> refusal, no network
  const expiredWindow = readyFixture('G13');
  expiredWindow.scopeLock.window = { startUtc: '2026-12-21T00:00:00Z', endUtc: '2026-12-21T02:00:00Z', approvedBy: 'coordinator-fixture' };
  const r3 = await runDrill({ gate: 'G13', config: expiredWindow, mode: 'record', observations: g13Observations(), fetchImpl: spy, now: () => NOW });
  assert.equal(calls, 0);
  assert.equal(r3.evidence.verdict, 'BLOCKED');
  assert.ok(r3.evidence.verdictReasons.some((r) => /outside the approved window/.test(r)));

  // mock observations never count
  const mockObs = g07Observations();
  mockObs.mockOnly = true;
  const r4 = await runDrill({ gate: 'G07', config: readyFixture('G07'), mode: 'record', observations: mockObs, fetchImpl: spy, now: () => NOW });
  assert.equal(calls, 0);
  assert.equal(r4.evidence.verdict, 'BLOCKED');
  assert.equal(r4.evidence.passClaimed, false);
  assert.ok(r4.evidence.verdictReasons.some((r) => /mockOnly must be false/.test(r)));
});

test('Q3b record: preflight must be READY (old TEST build -> BLOCKED); PASS candidate only with all observations ok and unchanged build', async () => {
  // old build -> BLOCKED after preflight, never PASS
  const oldRes = await runDrill({ gate: 'G07', config: readyFixture('G07'), mode: 'record', observations: g07Observations(), fetchImpl: fake(old), now: () => NOW });
  assert.equal(oldRes.evidence.verdict, 'BLOCKED');
  assert.equal(oldRes.evidence.passClaimed, false);
  assert.match(oldRes.evidence.verdictReasons[0], /test-preflight BLOCKED/);
  assert.match(oldRes.evidence.verdictReasons[0], /older than/);
  assert.ok(oldRes.evidence.steps.every((s) => s.status === 'NOT_RUN'));

  // complete real-test observations + ready build -> PASS candidate for the coordinator (never claimed by the script as gate row)
  for (const [gate, obs] of [['G07', g07Observations()], ['G12', g12Observations()], ['G13', g13Observations()]]) {
    const res = await runDrill({ gate, config: readyFixture(gate), mode: 'record', observations: obs, fetchImpl: fake(good), now: () => NOW });
    assert.equal(res.evidence.verdict, 'PASS', res.evidence.verdictReasons.join(' | '));
    assert.equal(res.evidence.passClaimed, true);
    assert.equal(res.evidence.kind, 'REAL_TEST');
    assert.equal(res.evidence.executedLive, true);
    assert.equal(res.evidence.buildUnchanged, true);
    assert.equal(res.evidence.stepsSummary.failed, 0);
    assert.equal(res.evidence.stepsSummary.blocked, 0);
    assert.equal(res.evidence.stepsSummary.passed, res.evidence.steps.length);
    assert.equal(res.evidence.gateRow.claimed, false, 'coordinator alone records the gate row');
    for (const s of res.evidence.steps) assert.equal(s.passClaimed, false, 'step passClaimed stays false; verdict is script-level candidate only');
  }

  // build-id changed between before and after -> not PASS
  const changed = await runDrill({ gate: 'G07', config: readyFixture('G07'), mode: 'record', observations: g07Observations(), fetchImpl: seqFetch([good, { buildId: 'c'.repeat(40), builtAt: '2026-12-22T11:00:00Z' }]), now: () => NOW });
  assert.equal(changed.evidence.verdict, 'BLOCKED');
  assert.equal(changed.evidence.passClaimed, false);
  assert.ok(changed.evidence.verdictReasons.some((r) => /build-id changed during the run/.test(r)));
});

test('Q3b record G07 honest-unavailable: provider-only 200 (fake 200) or marketplace answerer or 4xx/empty error body -> FAIL, never PASS', async () => {
  const bad200 = g07Observations();
  bad200.steps['specialties--outage'] = { status: 200, bodyBytes: 2813, bodySha256: '9'.repeat(64), answerer: 'marketplace', xCache: MISS, businessPayload: true };
  const r1 = await runDrill({ gate: 'G07', config: readyFixture('G07'), mode: 'record', observations: bad200, fetchImpl: fake(good), now: () => NOW });
  assert.equal(r1.evidence.verdict, 'FAIL');
  assert.equal(r1.evidence.passClaimed, false);
  const failedStep = r1.evidence.steps.find((s) => s.id === 'specialties--outage');
  assert.equal(failedStep.status, 'FAIL');
  assert.ok(failedStep.checks.some((c) => /does not match expected 5xx/.test(c)));
  assert.ok(failedStep.checks.some((c) => /answerer "marketplace" != expected none/.test(c)));

  const bad4xx = g07Observations();
  bad4xx.steps['care-types--outage'] = { status: 404, bodyBytes: 50, answerer: 'none', xCache: MISS, errorBody: true };
  const r2 = await runDrill({ gate: 'G07', config: readyFixture('G07'), mode: 'record', observations: bad4xx, fetchImpl: fake(good), now: () => NOW });
  assert.equal(r2.evidence.verdict, 'FAIL');
  assert.ok(r2.evidence.steps.find((s) => s.id === 'care-types--outage').checks.some((c) => /expected 5xx/.test(c)));

  const emptyErr = g07Observations();
  emptyErr.steps['care-types--outage'] = { status: 503, bodyBytes: 0, answerer: 'none', xCache: MISS, errorBody: true };
  assert.equal((await runDrill({ gate: 'G07', config: readyFixture('G07'), mode: 'record', observations: emptyErr, fetchImpl: fake(good), now: () => NOW })).evidence.verdict, 'FAIL');

  const noErrorMark = g07Observations();
  noErrorMark.steps['care-types--outage'].errorBody = false;
  assert.equal((await runDrill({ gate: 'G07', config: readyFixture('G07'), mode: 'record', observations: noErrorMark, fetchImpl: fake(good), now: () => NOW })).evidence.verdict, 'FAIL');

  // marketplace browse down during outage -> FAIL
  const browseDown = g07Observations();
  browseDown.steps['availability-decision--outage'] = { status: 503, bodyBytes: 50, answerer: 'marketplace', xCache: MISS };
  const r3 = await runDrill({ gate: 'G07', config: readyFixture('G07'), mode: 'record', observations: browseDown, fetchImpl: fake(good), now: () => NOW });
  assert.equal(r3.evidence.verdict, 'FAIL');

  // cached (not Miss) 200 is not attributable -> FAIL
  const cached = g07Observations();
  cached.steps['availability-decision--outage'].xCache = 'Hit from cloudfront';
  const r4 = await runDrill({ gate: 'G07', config: readyFixture('G07'), mode: 'record', observations: cached, fetchImpl: fake(good), now: () => NOW });
  assert.equal(r4.evidence.verdict, 'FAIL');
  assert.ok(r4.evidence.steps.find((s) => s.id === 'availability-decision--outage').checks.some((c) => /not "Miss from cloudfront"/.test(c)));

  // restore body mismatch vs baseline -> FAIL
  const restoreMismatch = g07Observations();
  restoreMismatch.steps['specialties--restore'].bodySha256 = '7'.repeat(64);
  const r5 = await runDrill({ gate: 'G07', config: readyFixture('G07'), mode: 'record', observations: restoreMismatch, fetchImpl: fake(good), now: () => NOW });
  assert.equal(r5.evidence.verdict, 'FAIL');
  assert.ok(r5.evidence.steps.find((s) => s.id === 'specialties--restore').checks.some((c) => /!= baseline/.test(c)));
});

test('Q3b record G12 LKG: body must match baseline, launch-locked/observability must be observed, missing observation -> BLOCKED', async () => {
  const changedBody = g12Observations();
  changedBody.steps['specialties--outage'].bodySha256 = '9'.repeat(64);
  const r1 = await runDrill({ gate: 'G12', config: readyFixture('G12'), mode: 'record', observations: changedBody, fetchImpl: fake(good), now: () => NOW });
  assert.equal(r1.evidence.verdict, 'FAIL');
  assert.ok(r1.evidence.steps.find((s) => s.id === 'specialties--outage').checks.some((c) => /!= baseline/.test(c)));

  // control plane still 200 during outage -> FAIL (outage not real)
  const controlUp = g12Observations();
  controlUp.steps['health-ready--outage'] = { status: 200, bodyBytes: 18, answerer: 'marketplace' };
  assert.equal((await runDrill({ gate: 'G12', config: readyFixture('G12'), mode: 'record', observations: controlUp, fetchImpl: fake(good), now: () => NOW })).evidence.verdict, 'FAIL');

  // observability expected field wrong -> FAIL
  const wrongState = g12Observations();
  wrongState.steps['lkg-observability-stale'].cacheState = 'FRESH';
  const r2 = await runDrill({ gate: 'G12', config: readyFixture('G12'), mode: 'record', observations: wrongState, fetchImpl: fake(good), now: () => NOW });
  assert.equal(r2.evidence.verdict, 'FAIL');
  assert.ok(r2.evidence.steps.find((s) => s.id === 'lkg-observability-stale').checks.some((c) => /cacheState "FRESH" not in expected \["STALE"\]/.test(c)));

  // launch-locked observation ok:false -> FAIL; missing -> BLOCKED (not PASS)
  const notHeld = g12Observations();
  notHeld.steps['launch-locked-held-off'] = { ok: false, observed: 'launch-locked flag evaluated ON', evidenceRef: 'fixture:meta' };
  assert.equal((await runDrill({ gate: 'G12', config: readyFixture('G12'), mode: 'record', observations: notHeld, fetchImpl: fake(good), now: () => NOW })).evidence.verdict, 'FAIL');
  const missing = g12Observations();
  delete missing.steps['launch-locked-held-off'];
  const r3 = await runDrill({ gate: 'G12', config: readyFixture('G12'), mode: 'record', observations: missing, fetchImpl: fake(good), now: () => NOW });
  assert.equal(r3.evidence.verdict, 'BLOCKED');
  assert.equal(r3.evidence.passClaimed, false);
  assert.ok(r3.evidence.verdictReasons.some((r) => /launch-locked-held-off/.test(r)));

  // expired/cold/tamper missing observation -> BLOCKED (conditional checks cannot be skipped silently)
  const skipExpiry = g12Observations();
  delete skipExpiry.steps['expired-launch-locked-off'];
  assert.equal((await runDrill({ gate: 'G12', config: readyFixture('G12'), mode: 'record', observations: skipExpiry, fetchImpl: fake(good), now: () => NOW })).evidence.verdict, 'BLOCKED');
});

test('Q3b record G13: all deploy/rollback observations ok -> PASS candidate; a failed rollback is FAIL (never PASS)', async () => {
  const failRollback = g13Observations();
  failRollback.steps['rollback-provider-to-n-minus-1'] = { ok: false, observed: 'provider unhealthy after rollback to N-1; marketplace untouched', evidenceRef: 'fixture:release-log' };
  const r = await runDrill({ gate: 'G13', config: readyFixture('G13'), mode: 'record', observations: failRollback, fetchImpl: fake(good), now: () => NOW });
  assert.equal(r.evidence.verdict, 'FAIL');
  assert.equal(r.evidence.passClaimed, false);
  assert.ok(r.evidence.steps.find((s) => s.id === 'rollback-provider-to-n-minus-1').checks.some((c) => /not ok/.test(c)));

  const missingRef = g13Observations();
  delete missingRef.steps['rollback-marketplace-to-n-minus-1'].evidenceRef;
  assert.equal((await runDrill({ gate: 'G13', config: readyFixture('G13'), mode: 'record', observations: missingRef, fetchImpl: fake(good), now: () => NOW })).evidence.verdict, 'FAIL');

  const missingStep = g13Observations();
  delete missingStep.steps['marketplace-first-provider-deploy-n'];
  const r2 = await runDrill({ gate: 'G13', config: readyFixture('G13'), mode: 'record', observations: missingStep, fetchImpl: fake(good), now: () => NOW });
  assert.equal(r2.evidence.verdict, 'BLOCKED');
  assert.equal(r2.evidence.passClaimed, false);
});

/* ---------------------------------------------------------------- paths / CLI */

test('Q3b paths: dry-run --out must be inside the repo and named *dryrun*; never GNN-<utc>.json; record defaults to the evidence dir', () => {
  for (const gate of Q3B_GATES) {
    const dry = resolveOutPath({ gate, mode: 'dry-run', outArg: `_docs/separation-drills/evidence/${gate}-dryrun-2026-12-22.json`, finishedAt: NOW, cwd: REPO_ROOT });
    assert.ok(dry.startsWith(REPO_ROOT + path.sep));
    assert.throws(() => resolveOutPath({ gate, mode: 'dry-run', outArg: `_docs/separation-drills/evidence/${gate}-20261222T180000Z.json`, finishedAt: NOW, cwd: REPO_ROOT }), ConfigError);
    assert.throws(() => resolveOutPath({ gate, mode: 'dry-run', outArg: '/tmp/G07-dryrun.json', finishedAt: NOW, cwd: REPO_ROOT }), ConfigError);
    assert.equal(resolveOutPath({ gate, mode: 'dry-run', outArg: null, finishedAt: NOW, cwd: REPO_ROOT }), null);
    const rec = resolveOutPath({ gate, mode: 'record', outArg: null, finishedAt: NOW, cwd: REPO_ROOT });
    assert.equal(rec, path.join(REPO_ROOT, '_docs/separation-drills/evidence', `${gate}-20261222T180000Z.json`));
  }
  // writeEvidence never overwrites
  const dir = mkdtempSync(path.join(tmpdir(), 'q3b-write-'));
  try {
    const p = path.join(dir, 'x-dryrun.json');
    writeEvidence(p, { a: 1 }, REPO_ROOT);
    assert.throws(() => writeEvidence(p, { a: 2 }, REPO_ROOT), /refusing to overwrite/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Q3b CLI: each script --dry-run --no-network --json exits 2 with DRY_RUN/BLOCKED/passClaimed false; --help exits 0', () => {
  for (const gate of Q3B_GATES) {
    const script = path.join(HERE, FILES[gate].script);
    const r = spawnSync(process.execPath, [script, '--dry-run', '--no-network', '--json'], { encoding: 'utf8', cwd: REPO_ROOT });
    assert.equal(r.status, 2, `${gate} dry-run exit (stderr: ${r.stderr})`);
    const ev = JSON.parse(r.stdout);
    assert.equal(ev.gate, gate);
    assert.equal(ev.label, 'DRY_RUN');
    assert.equal(ev.kind, 'DRY_RUN');
    assert.equal(ev.verdict, 'BLOCKED');
    assert.equal(ev.passClaimed, false);
    assert.ok(ev.steps.every((s) => s.status === 'BLOCKED'));
    assert.equal(ev.trigger.effectiveMet, false);
    const h = spawnSync(process.execPath, [script, '--help'], { encoding: 'utf8', cwd: REPO_ROOT });
    assert.equal(h.status, 0);
    assert.match(h.stdout, /--dry-run/);
    assert.match(h.stdout, /--record/);
  }
});

test('Q3b CLI: parseArgs requires exactly one mode and supports flags; unknown flags rejected', () => {
  const a = parseArgs(['--dry-run', '--json', '--no-network'], { defaultConfigPath: '/x/config.json' });
  assert.equal(a.mode, 'dry-run');
  assert.equal(a.json, true);
  assert.equal(a.observeBuildId, false);
  assert.equal(a.configPath, '/x/config.json');
  const b = parseArgs(['--record', '--observations', 'obs.json', '--expect', 'abc123'], { defaultConfigPath: '/x/config.json' });
  assert.equal(b.mode, 'record');
  assert.equal(b.observations, 'obs.json');
  assert.equal(b.expect, 'abc123');
  assert.throws(() => parseArgs([], { defaultConfigPath: '/x' }), /exactly one of --dry-run or --record/);
  assert.throws(() => parseArgs(['--dry-run', '--record'], { defaultConfigPath: '/x' }), /exactly one/);
  assert.throws(() => parseArgs(['--dry-run', '--bogus'], { defaultConfigPath: '/x' }), /unknown argument/);
});

test('Q3b observation helpers: validateObservations rejects mock/prod/non-REAL_TEST inputs', () => {
  assert.ok(validateObservations(null).length > 0);
  assert.ok(validateObservations({ kind: 'MOCK', mockOnly: false, environment: 'AWS TEST', steps: {} }).some((e) => /REAL_TEST/.test(e)));
  assert.ok(validateObservations({ kind: 'REAL_TEST', mockOnly: true, environment: 'AWS TEST', steps: {} }).some((e) => /mockOnly/.test(e)));
  assert.ok(validateObservations({ kind: 'REAL_TEST', mockOnly: false, environment: 'production', steps: {} }).some((e) => /AWS TEST/.test(e)));
  assert.deepEqual(validateObservations({ kind: 'REAL_TEST', mockOnly: false, environment: 'AWS TEST', steps: {} }), []);
  // http evaluator direct: unavailable accepts timeout error only when expected unavailable
  const step = { id: 'x', kind: 'http', expectedStatus: 'unavailable', expectedAnswerer: 'none', bodyMatch: 'any', cacheBust: false };
  assert.equal(evaluateHttpObservation(step, { error: 'timeout', answerer: 'none' }, {}, { attribution: { requireCacheMiss: true } }).status, 'PASS');
  assert.equal(evaluateHttpObservation(step, { status: 200, bodyBytes: 10, answerer: 'none' }, {}, { attribution: { requireCacheMiss: true } }).status, 'FAIL');
});
