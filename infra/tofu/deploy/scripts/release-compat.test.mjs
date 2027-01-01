// node --test infra/tofu/deploy/scripts/release-compat.test.mjs   (offline, synthetic digests; the descriptor below mirrors kiorly-provider-sites packages/compat/compat.json)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync as mkdirSync2, symlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { buildManifest, validateManifest } from './release-manifest.mjs';
import { descriptorErrors, manifestVsDescriptor, upgradeCheck, rollbackCheckWithDescriptor, deriveCompat, gateErrors } from './release-compat.mjs';
import { chmodSync, mkdirSync, existsSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const compose = readFileSync(join(here, '../compose/docker-compose.yml'), 'utf8');
const reg = '000000000000.dkr.ecr.eu-central-1.amazonaws.com/kx-test';
const d = (n) => 'sha256:' + n.toString(16).padStart(64, '0');
const note = 'a real upgrade or rollback note of more than twenty characters';
const D = {
  contract: 'kiorly.provider-sites.compat/1',
  renderer: { snapshotSchemaMax: 1, snapshotSchemasRead: [1], snapshotFeatures: ['business', 'theme'] },
  publisher: { snapshotSchemaEmits: 1, snapshotFeaturesEmits: ['business', 'theme'] },
  snapshotSchemas: [{ version: 1, upgrade: note, rollback: note }],
  features: [{ name: 'business', upgrade: note, rollback: note }, { name: 'theme', upgrade: note, rollback: note }],
  upgradePath: { rule: 'renderer first, publisher second' }, rollbackPath: { rule: 'never roll the renderer behind the running publisher' },
};
const releaseEnv = `KX_REGISTRY=${reg}\nPLATFORM_TAG=aaaa1111\nPLATFORM_SITES_TAG=bbbb2222-sites\nPLATFORM_PROVIDER_TAG=cccc3333-provider-svc\nPASSPORT_TAG=dddd4444\nPHARMACY_API_TAG=eeee5555\nLAB_API_TAG=ffff6666\n`;
const digests = { [`${reg}/platform:aaaa1111`]: d(1), [`${reg}/platform:bbbb2222-sites`]: d(2), [`${reg}/provider:cccc3333-provider-svc`]: d(3), [`${reg}/passport:dddd4444`]: d(4), [`${reg}/pharmacy-api:eeee5555`]: d(5), [`${reg}/lab-api:ffff6666`]: d(6) };
const base = { appVersion: 'abc', dbSchema: 'none', apiContract: 'v1' };
const compat = (max, features, emits, emitted) => ({ platform: base, passport: base, 'pharmacy-api': base, 'lab-api': base,
  'platform-sites': { ...base, rendererVersion: '1.0.0', snapshotSchemaMax: max, ...(features ? { snapshotFeatures: features } : {}) },
  'platform-provider': { ...base, snapshotSchemaEmits: emits, ...(emitted ? { snapshotFeaturesEmits: emitted } : {}) } });
const mk = (c, over = {}) => buildManifest({ env: 'test', releaseId: '20261226T000000Z-abcd1234', registry: reg, releaseEnvText: releaseEnv, composeText: compose, digests, compat: c, now: '2026-12-26T00:00:00Z', ...over });
const full = mk(compat(1, ['business', 'theme'], 1, ['business', 'theme']));
const plain = mk(compat(1, [], 1, []), { releaseId: 'old' });

test('the descriptor itself must be sane: contract, ranges, a note for every schema and feature', () => {
  assert.deepEqual(descriptorErrors(D), []);
  assert.ok(descriptorErrors({ ...D, publisher: { ...D.publisher, snapshotSchemaEmits: 2 } }).some((e) => /publisher emits 2/.test(e)));
  assert.ok(descriptorErrors({ ...D, renderer: { ...D.renderer, snapshotFeatures: ['theme'] } }).some((e) => /does not list/.test(e)));
  assert.ok(descriptorErrors({ ...D, snapshotSchemas: [] }).some((e) => /schema 1 needs/.test(e)));
  assert.ok(descriptorErrors({ ...D, features: [D.features[0]] }).some((e) => /feature theme needs/.test(e)));
  assert.ok(descriptorErrors({ ...D, contract: 'x' }).length);
});
test('validate: the release manifest carries exactly the descriptor values', () => {
  assert.deepEqual(validateManifest(full), []);
  assert.deepEqual(manifestVsDescriptor(full, D), []);
});
test('validate REFUSES a manifest that disagrees with the descriptor or leaves a key out (fail closed)', () => {
  assert.ok(manifestVsDescriptor(mk(compat(2, ['business', 'theme'], 1, ['business', 'theme'])), D).some((e) => /snapshotSchemaMax is 2 but the descriptor says 1/.test(e)));
  assert.ok(manifestVsDescriptor(mk(compat(1, ['business', 'theme'], 1, ['theme'])), D).some((e) => /snapshotFeaturesEmits is \[theme\]/.test(e)));
  assert.ok(manifestVsDescriptor(mk(compat(1, undefined, 1, undefined)), D).some((e) => /snapshotFeatures is required/.test(e)));
});
test('upgrade-check: renderer first. The same-release publisher bump is refused, the two-step is accepted', () => {
  const next = (max, rf, emits, ef) => mk(compat(max, rf, emits, ef), { releaseId: 'next' });
  assert.deepEqual(upgradeCheck(full, full, D), []);
  assert.ok(upgradeCheck(full, next(2, ['business', 'theme'], 2, ['business', 'theme']), D).some((e) => /would outrun the DEPLOYED renderer/.test(e)));
  assert.deepEqual(upgradeCheck(full, next(2, ['business', 'theme'], 1, ['business', 'theme']), D), []);
  assert.ok(upgradeCheck(full, next(1, ['business', 'theme', 'faq'], 1, ['business', 'theme', 'faq']), { ...D, features: [...D.features, { name: 'faq', upgrade: note, rollback: note }] }).some((e) => /'faq'/.test(e)));
  assert.ok(upgradeCheck(plain, full, D).some((e) => /upgrade path/.test(e)), 'a publisher that emits features against a renderer that lists none is refused');
});
test('rollback-check: the renderer may not roll behind the schema OR the features the running publisher emits', () => {
  assert.deepEqual(rollbackCheckWithDescriptor(full, full, D), []);
  const errs = rollbackCheckWithDescriptor(plain, full, D);
  assert.ok(errs.some((e) => /rollback path[\s\S]*'business'/.test(e)) && errs.some((e) => /'theme'/.test(e)));
  const old = mk(compat(1, ['theme'], 1, []), { releaseId: 'old2' });
  assert.ok(rollbackCheckWithDescriptor(old, full, D).some((e) => /'business' that the renderer does not list/.test(e)));
  assert.ok(rollbackCheckWithDescriptor(mk(compat(1, ['business', 'theme'], 1, ['business', 'theme']), { releaseId: 'x' }), mk(compat(2, ['business', 'theme'], 2, ['business', 'theme'])), { ...D, renderer: { ...D.renderer, snapshotSchemaMax: 2 }, publisher: { ...D.publisher, snapshotSchemaEmits: 2 }, snapshotSchemas: [...D.snapshotSchemas, { version: 2, upgrade: note, rollback: note }] }).some((e) => /emits 2/.test(e)));
});
test('rollback-check fails closed when the target manifest does not record the renderer features', () => {
  const unrecorded = mk(compat(1, undefined, 1, undefined), { releaseId: 'legacy' });
  assert.ok(rollbackCheckWithDescriptor(unrecorded, full, D).some((e) => /not recorded \(fail closed\)/.test(e)));
});
test('rollback-check keeps the existing rules (rollbackSafe=false, environment)', () => {
  const unsafe = mk({ ...compat(1, ['business', 'theme'], 1, ['business', 'theme']), passport: { ...base, rollbackSafe: false } });
  assert.ok(rollbackCheckWithDescriptor(unsafe, full, D).some((e) => /rollbackSafe=false/.test(e)));
});
test('an unknown feature name (not in the descriptor) is refused', () => {
  assert.ok(rollbackCheckWithDescriptor(mk(compat(1, ['business', 'theme', 'ghost'], 1, []), { releaseId: 'g' }), full, D).some((e) => /'ghost' is not in the descriptor/.test(e)));
});
test('CLI: refusal exits 1 with a FAIL line, success exits 0, a missing --descriptor is a usage error (never a silent skip)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'w307-'));
  const w = (n, o) => { const p = join(dir, n); writeFileSync(p, JSON.stringify(o)); return p; };
  const dp = w('d.json', D), cur = w('cur.json', full), old = w('old.json', plain);
  const run = (...a) => spawnSync('node', [join(here, 'release-compat.mjs'), ...a], { encoding: 'utf8' });
  const refused = run('rollback-check', '--descriptor', dp, '--target', old, '--current', cur);
  assert.equal(refused.status, 1); assert.match(refused.stderr, /FAIL .*'business'/);
  assert.equal(run('rollback-check', '--descriptor', dp, '--target', cur, '--current', cur).status, 0);
  assert.equal(run('validate', '--descriptor', dp, cur).status, 0);
  assert.equal(run('validate', '--descriptor', dp, old).status, 1);
  assert.equal(run('upgrade-check', '--descriptor', dp, '--current', cur, '--candidate', cur).status, 0);
  assert.equal(run('rollback-check', '--target', old, '--current', cur).status, 64);
});

// ---- W311: the gate wiring (D-T). REQUIRED_COMPAT, derive, gate, and the real kx-release-protect.sh pre phase against fixture manifests with a stubbed cloud CLI.
const SITES = 'platform-sites', PROV = 'platform-provider';
test('REQUIRED_COMPAT: a manifest that does not record the two feature keys is refused', () => {
  assert.deepEqual(validateManifest(full), []);
  for (const [svc, key] of [[SITES, 'snapshotFeatures'], [PROV, 'snapshotFeaturesEmits']]) {
    const m = structuredClone(full); delete m.services[svc].compat[key];
    assert.ok(validateManifest(m).some((e) => e.includes(`${svc}: compat.${key} is required`)), key);
  }
});
test('derive: the descriptor fills the four snapshot keys; a disagreeing compat_json value is refused', () => {
  const r = deriveCompat(D, { [SITES]: { appVersion: 'a' }, [PROV]: {} });
  assert.deepEqual(r.errors, []); assert.deepEqual(r.compat[SITES], { appVersion: 'a', snapshotSchemaMax: 1, snapshotFeatures: ['business', 'theme'] }); assert.deepEqual(r.compat[PROV], { snapshotSchemaEmits: 1, snapshotFeaturesEmits: ['business', 'theme'] });
  assert.ok(deriveCompat(D, { [SITES]: { snapshotSchemaMax: 2 } }).errors.some((e) => /snapshotSchemaMax is 2 in compat_json but the descriptor says 1/.test(e)));
  assert.deepEqual(deriveCompat(D, { [SITES]: { snapshotFeatures: ['theme', 'business'] } }).errors, [], 'order does not matter');
  assert.ok(deriveCompat({ ...D, contract: 'x' }).errors.length);
});
const D2 = { ...D, renderer: { ...D.renderer, snapshotSchemaMax: 2 }, publisher: { ...D.publisher, snapshotSchemaEmits: 2 }, snapshotSchemas: [...D.snapshotSchemas, { version: 2, upgrade: note, rollback: note }] };
test('gate: mixed versions and rollback behind emitted features are refused; the safe orders pass', () => {
  const dep = (...x) => new Set(x);
  assert.deepEqual(gateErrors(full, D, dep(SITES, PROV)).errors, []);
  assert.deepEqual(gateErrors(full, D, dep('pharmacy-api')).errors, [], 'a release without the snapshot services has nothing to check');
  // publisher bump alone (schema 2) against the DEPLOYED renderer (max 1)
  assert.ok(gateErrors(full, D2, dep(PROV)).errors.some((e) => /would outrun the DEPLOYED renderer/.test(e)));
  // both bumped in one release: the publisher would emit what the renderer that is running NOW cannot read
  assert.ok(gateErrors(full, D2, dep(SITES, PROV)).errors.some((e) => /would outrun the DEPLOYED renderer/.test(e)), 'renderer first: the same-release bump of both is refused');
  // renderer first, then publisher: step one (renderer 2 only) passes, step two (publisher 2, renderer now 2) passes
  const renderer2 = mk(compat(2, ['business', 'theme'], 1, ['business', 'theme']), { releaseId: 'r2' });
  assert.deepEqual(gateErrors(full, { ...D2, publisher: D.publisher }, dep(SITES)).errors, []);
  assert.deepEqual(gateErrors(renderer2, D2, dep(PROV)).errors, []);
  // rollback of the renderer alone behind the running publisher (schema 2 emitted, descriptor of the older renderer says 1)
  const pub2 = mk(compat(2, ['business', 'theme'], 2, ['business', 'theme']), { releaseId: 'p2' });
  assert.ok(gateErrors(pub2, { ...D, publisher: D.publisher }, dep(SITES)).errors.some((e) => /behind what the running publisher already emitted[\s\S]*emits 2/.test(e)));
  // rollback behind emitted FEATURES: the older renderer lists only theme while the running publisher emits business
  const oldRenderer = { ...D, renderer: { ...D.renderer, snapshotFeatures: ['theme'] }, publisher: { ...D.publisher, snapshotFeaturesEmits: ['theme'] } };
  assert.ok(gateErrors(full, oldRenderer, dep(SITES)).errors.some((e) => /behind what the running publisher already emitted[\s\S]*'business'/.test(e)));
});
test('gate fails closed on an unrecorded running manifest; bootstrap turns only that finding into an UNVERIFIED warning', () => {
  const legacy = mk(compat(1, undefined, 1, undefined), { releaseId: 'legacy' });
  assert.ok(gateErrors(legacy, D, new Set([SITES])).errors.some((e) => /does not record the snapshot compatibility keys/.test(e)));
  assert.ok(gateErrors(undefined, D, new Set([SITES])).errors.length > 0);
  const b = gateErrors(legacy, D, new Set([SITES, PROV]), { bootstrap: true }); assert.deepEqual(b.errors, []); assert.ok(b.warnings.some((w) => /UNVERIFIED/.test(w)));
  assert.ok(gateErrors(legacy, { ...D, features: [D.features[0]] }, new Set([SITES]), { bootstrap: true }).errors.length > 0, 'a broken descriptor is never excused by bootstrap');
});

// the REAL kx-release-protect.sh pre phase; `aws` is a stub that serves the fixture manifest as releases/manifests/test/latest.json and logs every call. `docker`/`node` stay real/unused.
function runPre({ descriptor, manifest, deploy, bootstrap = false }) {
  const dir = mkdtempSync(join(tmpdir(), 'w311-')); mkdirSync(join(dir, 'bin'));
  const log = join(dir, 'aws.log');
  writeFileSync(join(dir, 'bin', 'aws'), `#!/usr/bin/env bash\necho "$*" >> "${log}"\ncase "$1 $2" in\n"s3 cp") case "$3" in *manifests/test/latest.json) ${manifest ? `cp "${join(dir, 'latest.json')}" "$4"; exit 0` : 'exit 1'};; esac; exit 1;;\nesac\nexit 42\n`);
  chmodSync(join(dir, 'bin', 'aws'), 0o755);
  if (manifest) writeFileSync(join(dir, 'latest.json'), JSON.stringify(manifest));
  if (descriptor) writeFileSync(join(dir, 'd.json'), JSON.stringify(descriptor));
  const r = spawnSync('bash', [join(here, 'kx-release-protect.sh'), 'pre'], { encoding: 'utf8', env: { ...process.env, PATH: `${join(dir, 'bin')}:${process.env.PATH}`, DEPLOY_BUCKET: 'b', AWS_REGION: 'r', KX_REGISTRY: 'reg.example/kx-test',
    ...(descriptor ? { KX_COMPAT_DESCRIPTOR_FILE: join(dir, 'd.json') } : {}), KX_DEPLOY_SERVICES: deploy, KX_PROTECT_BOOTSTRAP: bootstrap ? '1' : '0' } });
  const calls = existsSync(log) ? readFileSync(log, 'utf8') : '';
  return { ...r, calls, reachedRegistry: /^ecr /m.test(calls) };
}
test('wiring: kx-release-protect.sh pre REFUSES an unsafe release before any registry or deploy call, and passes a safe one on to the registry step', () => {
  const unsafe = runPre({ descriptor: D2, manifest: full, deploy: PROV });
  assert.equal(unsafe.status, 1); assert.match(unsafe.stderr, /FAIL .*would outrun the DEPLOYED renderer/); assert.match(unsafe.stderr, /refused this release before any deploy step/); assert.equal(unsafe.reachedRegistry, false);
  const rollback = runPre({ descriptor: { ...D, renderer: { ...D.renderer, snapshotFeatures: ['theme'] }, publisher: { ...D.publisher, snapshotFeaturesEmits: ['theme'] } }, manifest: full, deploy: SITES });
  assert.equal(rollback.status, 1); assert.match(rollback.stderr, /behind what the running publisher already emitted/); assert.equal(rollback.reachedRegistry, false);
  const noManifest = runPre({ descriptor: D, manifest: null, deploy: `${SITES},${PROV}` });
  assert.equal(noManifest.status, 1); assert.match(noManifest.stderr, /fail closed/); assert.equal(noManifest.reachedRegistry, false);
  const safe = runPre({ descriptor: D, manifest: full, deploy: `${SITES},${PROV}` });
  assert.match(safe.stdout, /ok the release is compatible/); assert.equal(safe.reachedRegistry, true, 'the gate passed, so the script went on to the registry login (the stub stops it there)');
  const boot = runPre({ descriptor: D, manifest: null, deploy: `${SITES},${PROV}`, bootstrap: true });
  assert.match(boot.stderr, /WARN UNVERIFIED/); assert.equal(boot.reachedRegistry, true);
});
test('wiring: with no descriptor the script behaves as before (gate off, goes straight to the registry step)', () => {
  const off = runPre({ descriptor: null, manifest: full, deploy: SITES });
  assert.equal(off.reachedRegistry, true); assert.ok(!/latest\.json/.test(off.calls), 'the running manifest is not even fetched');
});
test('wiring: order in the release script and the workflow (gate before the deploy, descriptor only with protect, default empty)', () => {
  const sh = readFileSync(join(here, 'gha-kx-test-release.sh'), 'utf8');
  assert.ok(sh.indexOf('kx-release-protect.sh" pre') < sh.indexOf('deploy.sh" test'), 'the pre phase (with the gate) precedes deploy.sh');
  assert.match(sh, /KX_DEPLOY_SERVICES=.*kx-release-protect\.sh" pre/);
  const yml = readFileSync(join(here, '../../../../.github/workflows/kx-test-release.yml'), 'utf8');
  assert.match(yml, /compat_descriptor:[\s\S]*?default: ""/); assert.match(yml, /KX_RELEASE_PROTECT" = on \][\s\S]*KX_COMPAT_DESCRIPTOR_FILE/); assert.match(yml, /derive --descriptor/);
  const prot = readFileSync(join(here, 'kx-release-protect.sh'), 'utf8');
  assert.ok(prot.indexOf('release-compat.mjs" "${gate_args[@]}"') < prot.indexOf('docker login'), 'the gate runs before the registry login');
});

test('Q-1124: release-compat.mjs invoked through a symlinked path still runs (usage exit 64, not a silent exit 0)', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'q1124-compat-'));
  try {
    const linkDir = join(tmp, 'link'); mkdirSync2(linkDir);
    symlinkSync(join(here, 'release-compat.mjs'), join(linkDir, 'release-compat.mjs'));
    const r = spawnSync(process.execPath, [join(linkDir, 'release-compat.mjs')], { encoding: 'utf8' });
    assert.equal(r.status, 64, `expected usage exit 64 through the symlink, got ${r.status}: ${r.stdout}${r.stderr}`);
    assert.match(r.stderr, /usage: release-compat\.mjs/);
    // and via a symlinked directory path (node resolves the real file, argv[1] stays the symlinked path)
    const dirLink = join(tmp, 'dirlink'); symlinkSync(here, dirLink);
    const r2 = spawnSync(process.execPath, [join(dirLink, 'release-compat.mjs')], { encoding: 'utf8' });
    assert.equal(r2.status, 64, `expected usage exit 64 through a symlinked directory, got ${r2.status}`);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});
