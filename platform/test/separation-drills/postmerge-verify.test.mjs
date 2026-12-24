import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  validateConfig, evaluateTrigger, summarizeExpectations, validateObservations, evaluateObservations,
  evaluateCheckout, evaluateCrossRepo, evaluateRegistry, resolveOutPath, writeEvidence,
  runVerify, parseArgs, formatSummary, ConfigError, DEFAULT_CONFIG_PATH, DEFAULT_MANIFEST_PATH,
  REPO_ROOT, KIT, TRIGGER_ANNOUNCEMENT, ALLOWED_BUILD_ID_URL, usage,
} from './postmerge-verify.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const clone = (o) => JSON.parse(JSON.stringify(o));
const NOW = new Date('2026-12-22T23:30:00Z');
const MKT = 'a1'.repeat(20); // 40-hex announced merged marketplace sha (fixture)
const PROV = 'b2'.repeat(20); // 40-hex provider main sha (fixture)
const OTHER = 'c3'.repeat(20);
const rawConfig = JSON.parse(readFileSync(DEFAULT_CONFIG_PATH, 'utf8'));
const realManifest = JSON.parse(readFileSync(DEFAULT_MANIFEST_PATH, 'utf8'));

/* ------------------------------------------------------------------ fixtures */

/** Clean checkout fixture: manifest without the p5 `kiorly` residual, 59 marketplace src dirs, 35 provider dirs, 0 violations. */
function buildWorld() {
  const root = mkdtempSync(path.join(tmpdir(), 'postmerge-kit-'));
  const mkt = path.join(root, 'marketplace');
  const prov = path.join(root, 'provider');
  const manifest = clone(realManifest);
  // the real manifest registers `kiorly` as package-owned (V20.2 Finding A); the clean world filters any stale repository-owned listing too
  manifest.providerModules = manifest.providerModules.filter((d) => d !== 'kiorly');
  const manifestPath = path.join(root, 'extraction-manifest.clean.json');
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

  for (const d of manifest.providerModules) {
    const dir = path.join(prov, 'apps/api/src', d);
    mkdirSync(dir, { recursive: true });
    for (let i = 0; i < 10; i++) writeFileSync(path.join(dir, `f${i}.ts`), `export const p_${d.replace(/-/g, '_')}_${i} = ${i};\n`);
  }
  // package checkout + consumer pins for the registered package-owned module(s)
  const plat = path.join(root, 'platform');
  mkdirSync(plat, { recursive: true });
  writeFileSync(path.join(plat, 'package.json'), JSON.stringify({ name: '@kiorly/platform', version: '0.1.0' }));
  for (const m of manifest.packageOwnedModules) {
    mkdirSync(path.dirname(path.join(plat, m.entry)), { recursive: true });
    writeFileSync(path.join(plat, m.entry), `export { ${m.exports.join(', ')} } from './impl';\n`);
  }
  for (const r of [mkt, prov]) { mkdirSync(r, { recursive: true }); writeFileSync(path.join(r, 'libs.lock.json'), JSON.stringify({ platform: { version: '0.1.0' } })); }
  const extras = manifest.sharedModules.filter((d) => !manifest.marketplaceModules.includes(d) && !manifest.providerModules.includes(d)).slice(0, 20);
  assert.equal(extras.length, 20, 'fixture needs 20 non-provider shared dirs');
  const mktDirs = [...manifest.marketplaceModules, ...extras];
  assert.equal(mktDirs.length, 59, 'fixture needs 59 marketplace src dirs');
  for (const d of mktDirs) {
    const dir = path.join(mkt, 'apps/api/src', d);
    mkdirSync(dir, { recursive: true });
    for (let i = 0; i < 15; i++) writeFileSync(path.join(dir, `f${i}.ts`), `export const m_${d.replace(/-/g, '_')}_${i} = ${i};\n`);
  }
  // registry inputs (boundaries) in the fixture marketplace checkout
  const boundaries = path.join(mkt, 'apps/api/boundaries');
  mkdirSync(path.join(boundaries, 'generated'), { recursive: true });
  const modules = {};
  for (let i = 0; i < 41; i++) modules[`mkt-${i}`] = { zone: 'MARKETPLACE' };
  for (let i = 0; i < 46; i++) modules[`shr-${i}`] = { zone: 'SHARED' };
  const classification = {
    zones: { MARKETPLACE: 'marketplace', SHARED: 'shared', PROVIDER: 'provider' },
    modules,
    prefixRules: [{ prefix: 'provider-site-', zone: 'PROVIDER' }, { prefix: 'provider-', zone: 'PROVIDER' }, { prefix: 'patient-', zone: 'MARKETPLACE' }, { prefix: 'passport-v', zone: 'MARKETPLACE' }],
  };
  const entries = [];
  for (let i = 0; i < 41; i++) entries.push({ dir: `mkt-${i}`, zone: 'MARKETPLACE', extraction: { status: 'STAYS', target: 'kiorly-marketplace' } });
  for (let i = 0; i < 48; i++) entries.push({ dir: `shr-${i}`, zone: 'SHARED', extraction: { status: 'EXTRACTED', target: 'kiorly-backend-components' } });
  // the canonical registry entry of the package-owned module (V20.2 Finding A): replaces the last shared fixture entry so coverage counts stay equal
  const pom = manifest.packageOwnedModules[0];
  entries[entries.length - 1] = { dir: path.basename(pom.packageDir), zone: 'SHARED', repo: manifest.approvedPackages[pom.package].repo, presence: { marketplaceSrc: false, package: true }, package: { name: pom.package, versionRange: pom.versionRange, exports: [...pom.exports] }, extraction: { status: 'EXTRACTED', target: 'kiorly-backend-components' } };
  const ownership = {
    schema: 1,
    coverage: { dirsTotal: 89, dirsInMarketplaceSrc: 59, dirsInPackage: 48, dirsExplicitlyClassified: 89, sharedDirs: 48, sharedDirsWithClass: 48, moduleRoots: 102, moduleRootsOwned: 102, filesScanned: 1597, modelsMapped: 590, crossZoneBridges: 0 },
    bridges: [],
    entries,
    exclusions: [],
  };
  const moduleZones = {};
  for (let i = 0; i < 57; i++) moduleZones[`mkt-root-${i}`] = { dir: `mkt-${i}`, zone: 'MARKETPLACE' };
  for (let i = 0; i < 45; i++) moduleZones[`shr-root-${i}`] = { dir: `shr-${i}`, zone: 'SHARED' };
  writeFileSync(path.join(boundaries, 'classification.json'), JSON.stringify(classification, null, 2));
  writeFileSync(path.join(boundaries, 'ownership-registry.json'), JSON.stringify(ownership, null, 2));
  writeFileSync(path.join(boundaries, 'generated/module-zones.json'), JSON.stringify(moduleZones, null, 2));

  const gitModel = {
    [mkt]: { head: MKT, ancestors: [] },
    [prov]: { head: PROV, ancestors: [] },
  };
  const git = makeGit(gitModel);
  return { root, mkt, prov, plat, manifestPath, manifestClean: manifest, classification, ownership, moduleZones, gitModel, git };
}

function makeGit(model) {
  return (dir, args) => {
    const entry = model[path.resolve(dir)];
    if (!entry) throw new Error(`not a git checkout: ${dir}`);
    if (args[0] === 'rev-parse' && args[1] === 'HEAD') return entry.head;
    if (args[0] === 'merge-base' && args[1] === '--is-ancestor') {
      const want = String(args[2]).toLowerCase();
      if (entry.head.toLowerCase().startsWith(want) || entry.ancestors.includes(want)) return '';
      throw new Error('not an ancestor');
    }
    throw new Error(`unexpected git invocation: ${args.join(' ')}`);
  };
}

const world = buildWorld();
after(() => { rmSync(world.root, { recursive: true, force: true }); });

function readyConfig() {
  const c = clone(rawConfig);
  c.trigger.posted = true;
  c.trigger.reference = 'mailbox-fixture:20261222T2030Z-PROVIDER-ZONE-REMOVED';
  c.trigger.marketplaceSha = MKT;
  c.trigger.providerSha = PROV;
  return c;
}

const P = 'kx-test-platform-provider-1';
const A = 'kx-test-platform-api-1';

function baseCounters() {
  return { [P]: { rxBytes: 10_000_000, txBytes: 20_000_000 }, [A]: { rxBytes: 30_000_000, txBytes: 40_000_000 } };
}
function snapshotPlus(deltas) {
  const base = baseCounters();
  const out = {};
  for (const c of [P, A]) out[c] = { rxBytes: base[c].rxBytes + deltas[c].rx, txBytes: base[c].txBytes + deltas[c].tx };
  return { before: base, after: out };
}
function burst(config, familyId, bytes, deltas) {
  const cs = snapshotPlus(deltas);
  return {
    family: familyId,
    requests: Array.from({ length: config.expected.routing.requestsPerBurst }, (_, i) => ({ index: i + 1, status: 200, xCache: 'Miss from cloudfront', bytes })),
    window: { fromUtc: '2026-12-22T23:20:00Z', toUtc: '2026-12-22T23:20:01Z' },
    counters: cs,
  };
}
function quietBaseline() {
  const before = { [P]: { rxBytes: 9_990_000, txBytes: 19_990_000 }, [A]: { rxBytes: 29_990_000, txBytes: 39_990_000 } };
  const after = { [P]: { rxBytes: 9_990_066, txBytes: 19_990_203 }, [A]: { rxBytes: 29_991_886, txBytes: 39_992_618 } };
  return { window: { fromUtc: '2026-12-22T23:19:50Z', toUtc: '2026-12-22T23:19:56Z' }, before, after };
}
// Recorded 2026-12-21 reference magnitudes (eth0 rx/tx byte deltas over 10 requests).
const REF_DELTAS = {
  'provider-catalogue': { [P]: { rx: 6595, tx: 34230 }, [A]: { rx: 74, tx: 0 } },
  'provider-care-types': { [P]: { rx: 230079, tx: 26176 }, [A]: { rx: 0, tx: 0 } },
  'control-health-ready': { [P]: { rx: 66, tx: 132 }, [A]: { rx: 7851, tx: 7710 } },
};

function makeObservations(config = readyConfig()) {
  const buildId = config.trigger.marketplaceSha;
  const health = Object.fromEntries(config.expected.testMatrix.health.map((h) => [h.id, { status: h.expectedStatus, bytes: 31 }]));
  const smoke = Object.fromEntries(config.expected.testMatrix.smoke.map((s) => [s.id, { status: s.expectedStatus, bytes: 2813 }]));
  const bursts = [
    burst(config, 'provider-catalogue', 2813, REF_DELTAS['provider-catalogue']),
    burst(config, 'provider-care-types', 479, REF_DELTAS['provider-care-types']),
    burst(config, 'control-health-ready', 18, REF_DELTAS['control-health-ready']),
  ];
  return {
    kind: 'REAL_TEST',
    mockOnly: false,
    environment: 'AWS TEST',
    collectedAt: '2026-12-22T23:25:00Z',
    collector: 'fixture operator (SSM command id fixture)',
    buildIdBefore: buildId,
    buildIdAfter: buildId,
    builtAt: '2026-12-22T23:05:00Z',
    buildIdSource: ALLOWED_BUILD_ID_URL,
    health,
    smoke,
    routing: { method: config.expected.routing.method, interface: 'eth0', quietBaseline: quietBaseline(), bursts },
  };
}

function runRecord(overrides = {}) {
  const config = overrides.config ?? readyConfig();
  const obsConfig = overrides.triggerOverride ? { ...config, trigger: { ...config.trigger, ...overrides.triggerOverride } } : config;
  const observations = overrides.observations === undefined ? makeObservations(obsConfig) : overrides.observations;
  return runVerify({
    config,
    mode: 'record',
    configPath: 'postmerge-verify.config.json',
    marketplace: overrides.marketplace === undefined ? world.mkt : overrides.marketplace,
    provider: overrides.provider === undefined ? world.prov : overrides.provider,
    platform: overrides.platform === undefined ? world.plat : overrides.platform,
    manifestPath: overrides.manifestPath === undefined ? world.manifestPath : overrides.manifestPath,
    observations,
    expect: overrides.expect ?? null,
    triggerOverride: overrides.triggerOverride ?? null,
    cwd: overrides.cwd ?? world.root,
    repoRoot: overrides.repoRoot ?? world.root,
    now: () => NOW,
    gitImpl: overrides.gitImpl ?? world.git,
  });
}
const check = (evidence, id) => evidence.checks.find((c) => c.id === id);

/* ------------------------------------------------------------------ tests: config + trigger */

test('config: shipped postmerge-verify config is valid, read-only, AWS TEST, trigger not posted', () => {
  assert.deepEqual(validateConfig(rawConfig), []);
  assert.equal(rawConfig.kit, KIT);
  assert.equal(rawConfig.environment, 'AWS TEST');
  assert.equal(rawConfig.readOnly, true);
  assert.equal(rawConfig.trigger.announcement, TRIGGER_ANNOUNCEMENT);
  assert.equal(rawConfig.trigger.posted, false);
  const t = evaluateTrigger(rawConfig.trigger);
  assert.equal(t.met, false);
  assert.match(t.reason, /not posted/);
  // ready fixture must validate too
  assert.deepEqual(validateConfig(readyConfig()), []);
});

test('trigger: met only when posted, reference is non-empty, and marketplaceSha is hex', () => {
  assert.equal(evaluateTrigger(null).met, false);
  assert.equal(evaluateTrigger({ announcement: 'SEPARATION VERIFIED', posted: true, reference: 'x', marketplaceSha: MKT }).met, false);
  assert.equal(evaluateTrigger({ announcement: 'PROVIDER ZONE REMOVED | sha', posted: false, reference: 'x', marketplaceSha: MKT }).met, false);
  assert.equal(evaluateTrigger({ announcement: 'PROVIDER ZONE REMOVED | sha', posted: true, reference: '   ', marketplaceSha: MKT }).met, false);
  assert.equal(evaluateTrigger({ announcement: 'PROVIDER ZONE REMOVED | sha', posted: true, reference: 'mailbox:1', marketplaceSha: null }).met, false);
  assert.equal(evaluateTrigger({ announcement: 'PROVIDER ZONE REMOVED | sha', posted: true, reference: 'mailbox:1', marketplaceSha: 'zzzz' }).met, false);
  assert.equal(evaluateTrigger({ announcement: 'PROVIDER ZONE REMOVED | sha', posted: true, reference: 'mailbox:1', marketplaceSha: MKT, providerSha: 'not-hex' }).met, false);
  assert.equal(evaluateTrigger(readyConfig().trigger).met, true);
  const short = { announcement: 'PROVIDER ZONE REMOVED | abc1234', posted: true, reference: 'mailbox:1', marketplaceSha: 'abc1234', providerSha: null };
  assert.equal(evaluateTrigger(short).met, true);
});

test('config validation rejects bad kit/environment/readOnly/routing/registry shapes', () => {
  const c = readyConfig();
  c.kit = 'other';
  c.environment = 'production';
  c.readOnly = false;
  c.expected.routing.requiredCacheHeader = 'Hit';
  c.expected.routing.interface = 'lo';
  c.expected.registry.classification.zones.PROVIDER = -1;
  const errs = validateConfig(c);
  assert.ok(errs.some((e) => e.includes('kit')));
  assert.ok(errs.some((e) => e.includes('environment')));
  assert.ok(errs.some((e) => e.includes('readOnly')));
  assert.ok(errs.some((e) => e.includes('requiredCacheHeader')));
  assert.ok(errs.some((e) => e.includes('interface')));
  assert.ok(errs.some((e) => e.includes('PROVIDER')));
  const postedNoRef = readyConfig();
  postedNoRef.trigger.reference = '';
  assert.ok(validateConfig(postedNoRef).some((e) => e.includes('trigger.reference')));
});

test('expected tables: numbers pinned from the p5 refresh / PR #465 registry snapshot', () => {
  const e = summarizeExpectations(rawConfig);
  assert.equal(e.crossRepo.expectedViolations, 0);
  assert.deepEqual(e.crossRepo.expectedByRule, { X1: 0, X2: 0, X3: 0, X4: 0, X5: 0 });
  assert.deepEqual(e.crossRepo.scannedFloors, { marketplaceFiles: 857, providerFiles: 335 });
  assert.equal(e.crossRepo.oldRowsTotal, 55);
  assert.equal(e.crossRepo.oldRowsExpectedRemaining, 0);
  const pre = rawConfig.expected.crossRepo.preMergeReference;
  assert.equal(pre.marketplaceSha, 'b409e0c2ce3bba556fa80a5e17a062d8e1af5a99');
  assert.equal(pre.providerSha, 'addcd9cbf6ebf03da33d23e04b2dba11c6f2c9e7');
  assert.equal(pre.violations, 4);
  assert.deepEqual(pre.byRule, { X1: 1, X3: 0, X5: 3 });
  assert.equal(rawConfig.expected.crossRepo.oldRows.byRule.X3, 47);
  assert.equal(rawConfig.expected.crossRepo.oldRows.byRule.X5, 8);
  // registry: 0 PROVIDER modules, coverage numbers from b409e0c2 / 7f073ed2
  assert.deepEqual(e.registry.classificationZones, { MARKETPLACE: 41, SHARED: 46, PROVIDER: 0, UNCLASSIFIED: 0 });
  assert.equal(e.registry.providerModulesInClassification, 0);
  assert.equal(e.registry.classificationTotalModules, 87);
  assert.equal(e.registry.marketplaceSrcDirs, 59);
  assert.deepEqual(e.registry.ownershipCoverage, { dirsTotal: 89, dirsInMarketplaceSrc: 59, dirsInPackage: 48, sharedDirs: 48, moduleRoots: 102, moduleRootsOwned: 102, filesScannedMin: 1597, modelsMapped: 590, crossZoneBridges: 0 });
  assert.equal(rawConfig.expected.registry.ownershipRegistry.entriesTotal, 89);
  assert.deepEqual(rawConfig.expected.registry.ownershipRegistry.entryZones, { MARKETPLACE: 41, SHARED: 48, PROVIDER: 0 });
  assert.equal(rawConfig.expected.registry.ownershipRegistry.bridges, 0);
  // routing families -> expected answerers
  const fam = Object.fromEntries(e.routing.map((f) => [f.id, f]));
  assert.equal(fam['provider-catalogue'].expectedAnswerer, 'provider');
  assert.equal(fam['provider-catalogue'].expectedContainer, P);
  assert.equal(fam['provider-catalogue'].required, true);
  assert.equal(fam['provider-care-types'].expectedAnswerer, 'provider');
  assert.equal(fam['control-health-ready'].expectedAnswerer, 'marketplace');
  assert.equal(fam['control-health-ready'].expectedContainer, A);
  assert.equal(fam['control-health-ready'].required, true);
  assert.equal(fam['provider-sites-robots'].blockedByFlag, 'PROVIDER_SITES_ENABLED');
  assert.equal(fam['provider-sites-robots'].required, false);
  assert.equal(fam['bookings-clinic-link'].expectedAnswerer, 'marketplace');
  assert.equal(fam['provider-slots'].expectedAnswerer, 'provider');
  assert.equal(e.routingAcceptance.requestsPerBurst, 10);
  assert.equal(e.routingAcceptance.requiredCacheHeader, 'Miss from cloudfront');
  // TEST matrix
  assert.equal(e.testMatrix.buildId.url, ALLOWED_BUILD_ID_URL);
  assert.equal(e.testMatrix.health.length, 6);
  assert.equal(e.testMatrix.smoke.length, 3);
  assert.ok(e.testMatrix.health.some((h) => h.url === 'https://pharmacies.test.kiorly.com/api/v1/health/ready'));
  assert.ok(e.testMatrix.health.some((h) => h.url === 'https://passport.test.kiorly.com/.well-known/openid-configuration'));
});

/* ------------------------------------------------------------------ tests: dry-run + CLI + output paths */

test('dry-run is the default, makes no git/fs/network read, and never claims PASS', () => {
  assert.equal(parseArgs([]).mode, 'dry-run');
  let gitCalls = 0;
  const gitImpl = () => { gitCalls += 1; throw new Error('git must not be called in dry-run'); };
  const { evidence, outPath } = runVerify({ config: rawConfig, now: () => NOW, repoRoot: world.root, gitImpl });
  assert.equal(evidence.label, 'DRY_RUN');
  assert.equal(evidence.kind, 'DRY_RUN');
  assert.equal(evidence.verdict, 'BLOCKED');
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.mockOnly, false);
  assert.equal(evidence.liveReadsPerformed, false);
  assert.equal(evidence.trigger.effectiveMet, false);
  assert.equal(gitCalls, 0);
  assert.equal(outPath, null);
  assert.equal(evidence.checks.length, 10);
  assert.ok(evidence.checks.every((c) => c.status === 'BLOCKED'));
  assert.equal(evidence.checksSummary.passed, 0);
});

test('dry-run with trigger posted lists expected checks as NOT_RUN, never PASS', () => {
  let gitCalls = 0;
  const { evidence } = runVerify({ config: readyConfig(), now: () => NOW, repoRoot: world.root, gitImpl: () => { gitCalls += 1; throw new Error('no git'); } });
  assert.equal(evidence.verdict, 'NOT_RUN');
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.kind, 'DRY_RUN');
  assert.equal(evidence.trigger.effectiveMet, true);
  assert.equal(gitCalls, 0);
  assert.equal(check(evidence, 'trigger').status, 'PASS');
  assert.ok(evidence.checks.filter((c) => c.id !== 'trigger').every((c) => c.status === 'NOT_RUN'));
  assert.equal(evidence.checksSummary.passed, 1);
  assert.equal(evidence.checksSummary.notRun, 9);
});

test('dry-run --out must be inside the repo and named *dryrun*; never PASS when written', () => {
  assert.throws(() => resolveOutPath({ mode: 'dry-run', outArg: path.join(world.root, 'evil.json'), repoRoot: world.root, cwd: world.root }), ConfigError);
  assert.throws(() => resolveOutPath({ mode: 'dry-run', outArg: 'postmerge-2026-12-22.json', repoRoot: world.root, cwd: world.root }), ConfigError);
  assert.throws(() => resolveOutPath({ mode: 'dry-run', outArg: '../outside-dryrun.json', repoRoot: world.root, cwd: world.root }), ConfigError);
  const okPath = resolveOutPath({ mode: 'dry-run', outArg: '_docs/separation-drills/evidence/postmerge-dryrun-2026-12-22.json', repoRoot: world.root, cwd: world.root, finishedAt: NOW });
  assert.ok(okPath.startsWith(world.root + path.sep));
  const { evidence, outPath } = runVerify({ config: rawConfig, mode: 'dry-run', outArg: '_docs/separation-drills/evidence/postmerge-dryrun-2026-12-22.json', now: () => NOW, repoRoot: world.root, cwd: world.root });
  assert.ok(outPath);
  writeEvidence(outPath, evidence, world.root);
  const written = JSON.parse(readFileSync(outPath, 'utf8'));
  assert.equal(written.label, 'DRY_RUN');
  assert.equal(written.passClaimed, false);
  assert.equal(written.verdict, 'BLOCKED');
  assert.throws(() => writeEvidence(outPath, written, world.root), /refusing to overwrite/);
});

test('record out path defaults to evidence/postmerge-<utc>.json inside the repo and refuses escape', () => {
  const p = resolveOutPath({ mode: 'record', repoRoot: world.root, cwd: world.root, finishedAt: NOW });
  assert.equal(p, path.join(world.root, '_docs/separation-drills/evidence/postmerge-20261222T233000Z.json'));
  assert.throws(() => resolveOutPath({ mode: 'record', outArg: path.join(tmpdir(), 'x.json'), repoRoot: world.root, cwd: world.root }), ConfigError);
});

test('parseArgs: default dry-run, --record, conflicts, inline values, record-only flags', () => {
  assert.equal(parseArgs(['--dry-run']).mode, 'dry-run');
  const rec = parseArgs(['--record', '--marketplace', 'm', '--provider=p', '--observations', 'o.json', '--trigger-ref', 'mailbox:1', '--marketplace-sha', MKT, '--provider-sha', PROV, '--json']);
  assert.equal(rec.mode, 'record');
  assert.equal(rec.marketplace, 'm');
  assert.equal(rec.provider, 'p');
  assert.equal(rec.observations, 'o.json');
  assert.equal(rec.triggerRef, 'mailbox:1');
  assert.equal(rec.marketplaceSha, MKT);
  assert.equal(rec.json, true);
  assert.throws(() => parseArgs(['--dry-run', '--record']), /at most one/);
  assert.throws(() => parseArgs(['--bogus']), /unknown argument/);
  assert.throws(() => parseArgs(['--marketplace', 'm']), /record-only/);
  assert.throws(() => parseArgs(['--dry-run', '--observations', 'o.json']), /record-only/);
  assert.throws(() => parseArgs(['--record', '--out']), /requires a value/);
  assert.equal(parseArgs(['--help']).help, true);
});

test('CLI: bare invocation is dry-run BLOCKED (exit 2), --help exits 0, record-only flag in dry-run exits 1', () => {
  const script = path.join(HERE, 'postmerge-verify.mjs');
  const bare = spawnSync(process.execPath, [script], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(bare.status, 2);
  assert.match(bare.stdout, /DRY_RUN/);
  assert.match(bare.stdout, /NOT POSTED/);
  assert.match(bare.stdout, /PROVIDER ZONE REMOVED/);
  assert.match(bare.stdout, /passClaimed=false/);
  assert.match(bare.stdout, /not written/);
  const help = spawnSync(process.execPath, [script, '--help'], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Usage:/);
  const bad = spawnSync(process.execPath, [script, '--marketplace', 'x'], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /record-only/);
});

/* ------------------------------------------------------------------ tests: honest refusal before PASS */

test('record refuses before any live read when trigger is not posted', () => {
  let gitCalls = 0;
  const gitImpl = () => { gitCalls += 1; throw new Error('git must not be called when trigger is not posted'); };
  const { evidence } = runVerify({
    config: rawConfig, mode: 'record', repository: null,
    marketplace: world.mkt, provider: world.prov, manifestPath: world.manifestPath,
    observations: makeObservations(readyConfig()), now: () => NOW, repoRoot: world.root, cwd: world.root, gitImpl,
  });
  assert.equal(evidence.verdict, 'BLOCKED');
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.kind, 'REAL_TEST_NOT_PASS');
  assert.equal(evidence.liveReadsPerformed, false);
  assert.equal(gitCalls, 0);
  assert.ok(evidence.checks.every((c) => c.status === 'BLOCKED'));
  assert.match(evidence.verdictReasons[0], /RECORD refused before any live read/);
});

test('record without observations is BLOCKED (never PASS) even on clean checkouts', () => {
  const { evidence } = runRecord({ observations: null });
  assert.equal(evidence.verdict, 'BLOCKED');
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.kind, 'REAL_TEST_NOT_PASS');
  for (const id of ['trigger', 'marketplace-checkout', 'provider-checkout', 'cross-repo-scan', 'registry-classification', 'registry-ownership']) assert.equal(check(evidence, id).status, 'PASS', id);
  for (const id of ['test-build-id', 'health-matrix', 'smoke-matrix', 'routing-attribution']) assert.equal(check(evidence, id).status, 'BLOCKED', id);
  assert.ok(evidence.verdictReasons.some((r) => /observations not provided/.test(r)));
});

test('record without checkouts is BLOCKED (never PASS) even with valid observations', () => {
  const { evidence } = runRecord({ marketplace: null, provider: null });
  assert.equal(evidence.verdict, 'BLOCKED');
  assert.equal(evidence.passClaimed, false);
  assert.equal(check(evidence, 'marketplace-checkout').status, 'BLOCKED');
  assert.equal(check(evidence, 'cross-repo-scan').status, 'BLOCKED');
  assert.equal(check(evidence, 'registry-classification').status, 'BLOCKED');
  assert.equal(check(evidence, 'routing-attribution').status, 'PASS');
});

test('record refuses trigger overrides in dry-run and invalid config throws ConfigError', () => {
  assert.throws(() => runVerify({ config: readyConfig(), mode: 'dry-run', triggerOverride: { posted: true }, now: () => NOW, repoRoot: world.root }), ConfigError);
  const bad = readyConfig();
  bad.environment = 'production';
  assert.throws(() => runVerify({ config: bad, mode: 'record', now: () => NOW, repoRoot: world.root }), ConfigError);
});

test('record accepts CLI trigger override for the run without mutating config', () => {
  const cfg = clone(rawConfig);
  const { evidence } = runRecord({ config: cfg, triggerOverride: { posted: true, reference: 'mailbox:override-ref', marketplaceSha: MKT, providerSha: PROV } });
  assert.equal(evidence.verdict, 'PASS');
  assert.equal(evidence.passClaimed, true);
  assert.equal(evidence.trigger.posted, true);
  assert.equal(evidence.trigger.reference, 'mailbox:override-ref');
  assert.equal(cfg.trigger.posted, false, 'committed config object must stay unposted');
  // override with empty reference still refuses
  const empty = runRecord({ config: cfg, triggerOverride: { posted: true, reference: '  ', marketplaceSha: MKT, providerSha: PROV } });
  assert.equal(empty.evidence.passClaimed, false);
  assert.equal(empty.evidence.verdict, 'BLOCKED');
});

/* ------------------------------------------------------------------ tests: full PASS path + observation negatives */

test('PASS path: clean checkouts + clean registry + real observations -> PASS candidate with observed answerers', () => {
  const { evidence, outPath } = runRecord();
  assert.equal(evidence.verdict, 'PASS', JSON.stringify(evidence.verdictReasons));
  assert.equal(evidence.passClaimed, true);
  assert.equal(evidence.kind, 'REAL_TEST');
  assert.equal(evidence.label, 'RECORD');
  assert.equal(evidence.liveReadsPerformed, true);
  assert.equal(evidence.checksSummary.failed, 0);
  assert.equal(evidence.checksSummary.blocked, 0);
  assert.equal(evidence.checksSummary.passed, 10);
  assert.ok(outPath.endsWith(path.join('_docs', 'separation-drills', 'evidence', 'postmerge-20261222T233000Z.json')));
  // (a) cross-repo scan
  assert.equal(evidence.crossRepo.observed.violations, 0);
  assert.deepEqual(evidence.crossRepo.observed.byRule, { X1: 0, X2: 0, X3: 0, X4: 0, X5: 0 });
  assert.equal(evidence.crossRepo.observed.oldRowsRemaining, 0);
  assert.ok(evidence.crossRepo.observed.scanned.marketplaceFiles >= 857);
  assert.ok(evidence.crossRepo.observed.scanned.providerFiles >= 335);
  assert.equal(evidence.crossRepo.observed.manifest.includesKiorlyInProviderModules, false);
  // (b) registry
  assert.equal(evidence.registry.classification.observed.providerModules, 0);
  assert.equal(evidence.registry.classification.observed.zones.PROVIDER, 0);
  assert.equal(evidence.registry.classification.observed.zones.UNCLASSIFIED, 0);
  assert.equal(evidence.registry.classification.observed.marketplaceSrcDirs, 59);
  assert.deepEqual(evidence.registry.classification.observed.providerModuleDirsPresentInSrc, []);
  assert.equal(evidence.registry.ownership.observed.entryZones.PROVIDER, 0);
  assert.equal(evidence.registry.ownership.observed.coverage.dirsTotal, 89);
  assert.equal(evidence.registry.ownership.observed.coverage.filesScanned, 1597);
  assert.equal(evidence.registry.ownership.observed.moduleZones.zones.PROVIDER, 0);
  // (c) attribution: answerer derived from counters, never trusted from the operator
  const bursts = Object.fromEntries(evidence.testObservations.routing.bursts.map((b) => [b.family, b]));
  assert.equal(bursts['provider-catalogue'].observedAnswerer, P);
  assert.equal(bursts['provider-catalogue'].counters.target.txDelta, 34230);
  assert.equal(bursts['provider-catalogue'].counters.other.txDelta, 0);
  assert.equal(bursts['provider-care-types'].observedAnswerer, P);
  assert.equal(bursts['control-health-ready'].observedAnswerer, A);
  assert.equal(bursts['control-health-ready'].counters.target.txDelta, 7710);
  assert.equal(bursts['provider-care-types'].cacheMissCount, 10);
  // (d) TEST matrix
  assert.equal(evidence.testObservations.buildId.before, MKT);
  assert.equal(evidence.testObservations.buildId.unchanged, true);
  assert.equal(evidence.testObservations.buildId.matchesExpectedPrefix, true);
  assert.equal(evidence.testObservations.health.passed, 6);
  assert.equal(evidence.testObservations.smoke.passed, 3);
  // the summary mentions expected tables and never crashes
  const summary = formatSummary(evidence, outPath);
  assert.match(summary, /verdict PASS/);
  assert.match(summary, /expected X1\/X3\/X5/);
});

test('record refuses MOCK / mockOnly / non-AWS-TEST observations', () => {
  for (const mutate of [
    (o) => { o.kind = 'MOCK'; },
    (o) => { o.mockOnly = true; },
    (o) => { o.environment = 'production'; },
    (o) => { o.kind = 'DRY_RUN'; },
  ]) {
    const obs = makeObservations();
    mutate(obs);
    const { evidence } = runRecord({ observations: obs });
    assert.equal(evidence.passClaimed, false);
    assert.notEqual(evidence.verdict, 'PASS');
    assert.equal(evidence.verdict, 'FAIL');
    assert.equal(evidence.kind, 'REAL_TEST_NOT_PASS');
    assert.ok(validateObservations(obs).length > 0);
    for (const id of ['test-build-id', 'health-matrix', 'smoke-matrix', 'routing-attribution']) assert.equal(check(evidence, id).status, 'FAIL', id);
  }
});

test('attribution: swapping provider/api counters fails the burst (fallback is detected)', () => {
  const obs = makeObservations();
  const b = obs.routing.bursts[0]; // provider-catalogue
  const cs = snapshotPlus({ [P]: { rx: 74, tx: 0 }, [A]: { rx: 6595, tx: 34230 } });
  b.counters = cs;
  const { evidence } = runRecord({ observations: obs });
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.verdict, 'FAIL');
  const r = check(evidence, 'routing-attribution');
  assert.equal(r.status, 'FAIL');
  const fam = evidence.testObservations.routing.bursts.find((x) => x.family === 'provider-catalogue');
  assert.equal(fam.passed, false);
  assert.equal(fam.observedAnswerer, A);
  assert.ok(fam.failures.some((f) => f.includes('is not greater than non-target')));
  assert.ok(fam.failures.some((f) => f.includes('tx delta 0 B < required 3000 B')));
  assert.ok(fam.failures.some((f) => f.includes('exceeds allowance')));
});

test('attribution: both containers transmitting (ambiguous) fails; target must move more than non-target', () => {
  const obs = makeObservations();
  const b = obs.routing.bursts[0];
  b.counters = snapshotPlus({ [P]: { rx: 6600, tx: 34230 }, [A]: { rx: 6600, tx: 34230 } });
  const { evidence } = runRecord({ observations: obs });
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.verdict, 'FAIL');
  const fam = evidence.testObservations.routing.bursts.find((x) => x.family === 'provider-catalogue');
  assert.equal(fam.observedAnswerer, 'ambiguous');
  assert.equal(fam.passed, false);
});

test('attribution: a single x-cache Hit or fewer than N requests fails the family', () => {
  const hit = makeObservations();
  hit.routing.bursts[0].requests[3].xCache = 'Hit from cloudfront';
  const r1 = runRecord({ observations: hit });
  assert.equal(r1.evidence.passClaimed, false);
  assert.equal(r1.evidence.verdict, 'FAIL');
  const fam1 = r1.evidence.testObservations.routing.bursts.find((x) => x.family === 'provider-catalogue');
  assert.equal(fam1.cacheMissCount, 9);
  assert.equal(fam1.passed, false);

  const short = makeObservations();
  short.routing.bursts[1].requests.pop();
  const r2 = runRecord({ observations: short });
  assert.equal(r2.evidence.passClaimed, false);
  const fam2 = r2.evidence.testObservations.routing.bursts.find((x) => x.family === 'provider-care-types');
  assert.equal(fam2.requestCount, 9);
  assert.ok(fam2.failures.some((f) => f.includes('expected 10 requests, observed 9')));
});

test('attribution: missing quiet baseline or un-Miss control fails/never passes', () => {
  const noQuiet = makeObservations();
  delete noQuiet.routing.quietBaseline;
  const r1 = runRecord({ observations: noQuiet });
  assert.equal(r1.evidence.passClaimed, false);
  assert.notEqual(r1.evidence.verdict, 'PASS');
  const fam = r1.evidence.testObservations.routing.bursts[0];
  assert.ok(fam.failures.some((f) => f.includes('quiet baseline invalid')));
});

test('attribution: non-target drift above allowance fails even when target tx rises', () => {
  const obs = makeObservations();
  // quiet baseline api drift = 2618 B / 6 s = 436.3 B/s -> allowance over 1s * margin 2 = 872.7 B, floor 500
  // make api tx delta 900 B during the specialties burst -> above drift allowance, target still larger
  obs.routing.bursts[0].counters = snapshotPlus({ [P]: { rx: 6595, tx: 34230 }, [A]: { rx: 74, tx: 900 } });
  const { evidence } = runRecord({ observations: obs });
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.verdict, 'FAIL');
  const fam = evidence.testObservations.routing.bursts.find((x) => x.family === 'provider-catalogue');
  assert.ok(fam.failures.some((f) => f.includes('exceeds allowance')));
});

test('attribution: missing required family burst blocks PASS', () => {
  const obs = makeObservations();
  obs.routing.bursts = obs.routing.bursts.filter((b) => b.family !== 'provider-care-types');
  const { evidence } = runRecord({ observations: obs });
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.verdict, 'BLOCKED');
  assert.equal(check(evidence, 'routing-attribution').status, 'BLOCKED');
  assert.deepEqual(evidence.testObservations.routing.missingFamilies, ['provider-care-types']);
});

test('attribution: wrong method/interface fails (logs or headers are not the configured proof)', () => {
  const obs = makeObservations();
  obs.routing.method = 'docker-logs';
  obs.routing.interface = 'lo';
  const { evidence } = runRecord({ observations: obs });
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.verdict, 'FAIL');
  assert.ok(evidence.testObservations.routing.metaFailures.some((f) => f.includes('routing.method')));
  assert.ok(evidence.testObservations.routing.metaFailures.some((f) => f.includes('routing.interface')));
});

test('build-id: changed mid-run, wrong prefix, or non-40-hex fails', () => {
  const changed = makeObservations();
  changed.buildIdAfter = OTHER;
  const r1 = runRecord({ observations: changed });
  assert.equal(r1.evidence.passClaimed, false);
  assert.equal(r1.evidence.verdict, 'FAIL');
  assert.equal(check(r1.evidence, 'test-build-id').status, 'FAIL');
  assert.ok(r1.evidence.testObservations.buildId.failures.some((f) => f.includes('build-id changed')));

  const wrongPrefix = makeObservations();
  wrongPrefix.buildIdBefore = OTHER;
  wrongPrefix.buildIdAfter = OTHER;
  const r2 = runRecord({ observations: wrongPrefix });
  assert.equal(r2.evidence.passClaimed, false);
  assert.ok(r2.evidence.testObservations.buildId.failures.some((f) => f.includes('does not start with expected')));

  const badHex = makeObservations();
  badHex.buildIdBefore = 'deadbeef';
  badHex.buildIdAfter = 'deadbeef';
  const r3 = runRecord({ observations: badHex });
  assert.equal(r3.evidence.passClaimed, false);
  assert.equal(r3.evidence.verdict, 'FAIL');

  const r4 = runRecord({ expect: OTHER });
  assert.equal(r4.evidence.passClaimed, false);
  assert.equal(r4.evidence.verdict, 'FAIL');
});

test('health/smoke: a non-2xx probe fails; a missing probe blocks (never PASS)', () => {
  const badHealth = makeObservations();
  badHealth.health['pharmacies-health-ready'].status = 503;
  const r1 = runRecord({ observations: badHealth });
  assert.equal(r1.evidence.passClaimed, false);
  assert.equal(r1.evidence.verdict, 'FAIL');
  assert.equal(check(r1.evidence, 'health-matrix').status, 'FAIL');
  assert.ok(check(r1.evidence, 'health-matrix').failures.some((f) => f.includes('pharmacies-health-ready')));

  const badSmoke = makeObservations();
  badSmoke.smoke['smoke-care-types'].status = 500;
  const r2 = runRecord({ observations: badSmoke });
  assert.equal(r2.evidence.passClaimed, false);
  assert.equal(r2.evidence.verdict, 'FAIL');
  assert.equal(check(r2.evidence, 'smoke-matrix').status, 'FAIL');

  const missing = makeObservations();
  delete missing.health['labs-health-ready'];
  const r3 = runRecord({ observations: missing });
  assert.equal(r3.evidence.passClaimed, false);
  assert.equal(r3.evidence.verdict, 'BLOCKED');
  assert.equal(check(r3.evidence, 'health-matrix').status, 'BLOCKED');
});

/* ------------------------------------------------------------------ tests: static checks negatives */

test('cross-repo scan fails on a real X3 violation and on the kiorly X1 residual (real manifest)', () => {
  // X3: a marketplace file importing a removed provider module
  const badFile = path.join(world.mkt, 'apps/api/src/growth/bad.ts');
  writeFileSync(badFile, "import { x } from '../booking/b';\nexport const y = x;\n");
  try {
    const { evidence } = runRecord();
    assert.equal(evidence.passClaimed, false);
    assert.equal(evidence.verdict, 'FAIL');
    const r = check(evidence, 'cross-repo-scan');
    assert.equal(r.status, 'FAIL');
    assert.equal(evidence.crossRepo.observed.violations, 1);
    assert.equal(evidence.crossRepo.observed.byRule.X3, 1);
    assert.ok(evidence.crossRepo.observed.findings[0].startsWith('X3 '));
    assert.equal(evidence.crossRepo.observed.oldRowsRemaining, null);
  } finally {
    rmSync(badFile, { force: true });
  }
  // X1 residual: a manifest that still lists `kiorly` as provider-owned (the pre-V20.2 shape) + provider checkout without a kiorly dir
  const stale = clone(realManifest);
  stale.providerModules.push('kiorly');
  const stalePath = path.join(world.root, 'extraction-manifest.stale.json');
  writeFileSync(stalePath, JSON.stringify(stale, null, 2));
  const { evidence } = runRecord({ manifestPath: stalePath });
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.verdict, 'FAIL');
  assert.ok(evidence.crossRepo.observed.byRule.X1 >= 1);
  assert.equal(evidence.crossRepo.observed.manifest.includesKiorlyInProviderModules, true);
  assert.ok(evidence.crossRepo.observed.findings.some((f) => f.includes('kiorly exists in NEITHER repo')));
  // The scanner result matches the p5 reference shape for this residual (X1 1, X5 0 on fixture)
  assert.equal(evidence.crossRepo.observed.byRule.X5, 0);
});

test('checkout verification: announced-sha mismatch fails; descendant-only fails; missing/not-git blocks', () => {
  const wrongGit = makeGit({ [world.mkt]: { head: OTHER, ancestors: [] }, [world.prov]: { head: PROV, ancestors: [] } });
  const r1 = runRecord({ gitImpl: wrongGit });
  assert.equal(r1.evidence.passClaimed, false);
  assert.equal(r1.evidence.verdict, 'FAIL');
  assert.equal(check(r1.evidence, 'marketplace-checkout').status, 'FAIL');
  assert.ok(check(r1.evidence, 'marketplace-checkout').failures.some((f) => f.includes('is not the announced sha')));

  const descGit = makeGit({ [world.mkt]: { head: OTHER, ancestors: [MKT] }, [world.prov]: { head: PROV, ancestors: [] } });
  const r2 = runRecord({ gitImpl: descGit });
  assert.equal(r2.evidence.passClaimed, false);
  assert.equal(check(r2.evidence, 'marketplace-checkout').status, 'FAIL');
  assert.ok(check(r2.evidence, 'marketplace-checkout').failures.some((f) => f.includes('descendant')));

  const missing = evaluateCheckout({ dir: path.join(world.root, 'nope'), announcedSha: MKT, role: 'marketplace', gitImpl: world.git });
  assert.equal(missing.status, 'BLOCKED');
  const notGit = evaluateCheckout({ dir: world.root, announcedSha: MKT, role: 'marketplace', gitImpl: world.git });
  assert.equal(notGit.status, 'BLOCKED');
  const noDir = evaluateCheckout({ dir: null, announcedSha: MKT, role: 'marketplace', gitImpl: world.git });
  assert.equal(noDir.status, 'BLOCKED');
  const provMismatch = makeGit({ [world.mkt]: { head: MKT, ancestors: [] }, [world.prov]: { head: OTHER, ancestors: [] } });
  const r3 = runRecord({ gitImpl: provMismatch });
  assert.equal(r3.evidence.passClaimed, false);
  assert.equal(r3.evidence.verdict, 'FAIL');
  assert.equal(check(r3.evidence, 'provider-checkout').status, 'FAIL');
});

test('registry: a PROVIDER module in classification fails; a missing/extra module fails', () => {
  const clsFile = path.join(world.mkt, 'apps/api/boundaries/classification.json');
  const original = readFileSync(clsFile, 'utf8');
  try {
    const c = clone(world.classification);
    c.modules['ghost-provider'] = { zone: 'PROVIDER' };
    writeFileSync(clsFile, JSON.stringify(c, null, 2));
    const { evidence } = runRecord();
    assert.equal(evidence.passClaimed, false);
    assert.equal(evidence.verdict, 'FAIL');
    const r = check(evidence, 'registry-classification');
    assert.equal(r.status, 'FAIL');
    assert.equal(evidence.registry.classification.observed.zones.PROVIDER, 1);
    assert.ok(r.failures.some((f) => f.includes('still has 1 PROVIDER module')));
    assert.ok(r.failures.some((f) => f.includes('totalModules 88')));
  } finally {
    writeFileSync(clsFile, original);
  }
  assert.equal(evaluateRegistry({ marketplaceDir: world.mkt, manifest: world.manifestClean, config: readyConfig() }).classification.status, 'PASS');
});

test('registry: coverage mismatch or PROVIDER entry in the ownership registry fails', () => {
  const regFile = path.join(world.mkt, 'apps/api/boundaries/ownership-registry.json');
  const original = readFileSync(regFile, 'utf8');
  try {
    const r = clone(world.ownership);
    r.coverage.moduleRoots = 101;
    writeFileSync(regFile, JSON.stringify(r, null, 2));
    const e1 = runRecord().evidence;
    assert.equal(e1.passClaimed, false);
    assert.equal(e1.verdict, 'FAIL');
    assert.equal(check(e1, 'registry-ownership').status, 'FAIL');
    assert.ok(check(e1, 'registry-ownership').failures.some((f) => f.includes('moduleRoots 101 != expected 102')));

    const r2 = clone(world.ownership);
    r2.entries[50].zone = 'PROVIDER';
    r2.entries[50].extraction = { status: 'EXTRACTED', target: 'kiorly-provider-services' };
    writeFileSync(regFile, JSON.stringify(r2, null, 2));
    const e2 = runRecord().evidence;
    assert.equal(e2.passClaimed, false);
    assert.equal(e2.verdict, 'FAIL');
    assert.equal(e2.registry.ownership.observed.providerZoneEntries, 1);
    assert.equal(e2.registry.ownership.observed.providerTargetEntries, 1);
    assert.ok(check(e2, 'registry-ownership').failures.some((f) => f.includes('PROVIDER')));
  } finally {
    writeFileSync(regFile, original);
  }
});

test('registry: a provider-site dir reappearing in marketplace src fails the classification check', () => {
  const dir = path.join(world.mkt, 'apps/api/src/provider-sites');
  mkdirSync(dir, { recursive: true });
  try {
    const { evidence } = runRecord();
    assert.equal(evidence.passClaimed, false);
    assert.equal(check(evidence, 'registry-classification').status, 'FAIL');
    assert.deepEqual(evidence.registry.classification.observed.providerModuleDirsPresentInSrc, ['provider-sites']);
    assert.ok(check(evidence, 'registry-classification').failures.some((f) => f.includes('apps/api/src directories 60')));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('evaluateObservations is pure and evaluateCrossRepo/evaluateRegistry return structured results', () => {
  const cfg = readyConfig();
  const obs = makeObservations(cfg);
  const frozen = JSON.stringify(obs);
  const ev = evaluateObservations(obs, cfg, { expectedBuildPrefix: MKT });
  assert.equal(JSON.stringify(obs), frozen, 'observations must not be mutated');
  assert.equal(ev.buildId.ok, true);
  assert.equal(ev.health.ok, true);
  assert.equal(ev.smoke.ok, true);
  assert.equal(ev.routing.ok, true);
  assert.equal(ev.routing.bursts.length, 3);
  assert.deepEqual(ev.structuralErrors, []);
  const cr = evaluateCrossRepo({ marketplaceDir: world.mkt, providerDir: world.prov, platformDir: world.plat, manifest: world.manifestClean, config: cfg });
  assert.equal(cr.status, 'PASS');
  assert.equal(cr.observed.violations, 0);
  const reg = evaluateRegistry({ marketplaceDir: world.mkt, manifest: world.manifestClean, config: cfg });
  assert.equal(reg.classification.status, 'PASS');
  assert.equal(reg.ownership.status, 'PASS');
  assert.equal(reg.classification.observed.providerModules, 0);
});

test('data evidence: no PASS without the trigger, no secret-like payload required, usage text documents honesty', () => {
  assert.match(usage(), /dry-run/);
  assert.match(usage(), /PROVIDER ZONE REMOVED/);
  assert.match(usage(), /never claims PASS/);
  assert.equal(existsSync(path.join(world.root, 'should-not-exist.json')), false);
});

test('observation template is valid JSON, covers the matrix ids, and is rejected as non-real', () => {
  const templatePath = path.join(REPO_ROOT, '_docs/separation-drills/expected/postmerge-observations.template.json');
  const template = JSON.parse(readFileSync(templatePath, 'utf8'));
  assert.equal(template.kind, 'OBSERVATION_TEMPLATE');
  assert.equal(template.mockOnly, true);
  assert.deepEqual(Object.keys(template.health).sort(), rawConfig.expected.testMatrix.health.map((h) => h.id).sort());
  assert.deepEqual(Object.keys(template.smoke).sort(), rawConfig.expected.testMatrix.smoke.map((s) => s.id).sort());
  assert.deepEqual(template.routing.bursts.map((b) => b.family).sort(), ['control-health-ready', 'provider-care-types', 'provider-catalogue']);
  for (const b of template.routing.bursts) assert.equal(b.requests.length, 10);
  const errors = validateObservations(template);
  assert.ok(errors.some((e) => e.includes('kind')));
  assert.ok(errors.some((e) => e.includes('mockOnly')));
  const { evidence } = runRecord({ observations: template });
  assert.equal(evidence.passClaimed, false);
  assert.equal(evidence.verdict, 'FAIL');
  assert.equal(evidence.kind, 'REAL_TEST_NOT_PASS');
});

test('package-owned module (V20.2 Finding A): real manifest passes X1 with the package checkout, fails closed without it', () => {
  const ok = runRecord({ manifestPath: DEFAULT_MANIFEST_PATH });
  assert.equal(ok.evidence.crossRepo.observed.byRule.X1, 0);
  assert.equal(ok.evidence.crossRepo.observed.manifest.packageOwnedModules, 1);
  assert.equal(ok.evidence.crossRepo.observed.manifest.includesKiorlyInProviderModules, false);
  const noPlat = runRecord({ manifestPath: DEFAULT_MANIFEST_PATH, platform: null });
  assert.equal(noPlat.evidence.passClaimed, false);
  assert.equal(noPlat.evidence.crossRepo.observed.byRule.X1, 1);
  assert.ok(noPlat.evidence.crossRepo.observed.findings.some((f) => f.includes('no package checkout supplied')));
});
