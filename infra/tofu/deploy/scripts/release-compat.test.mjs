// node --test infra/tofu/deploy/scripts/release-compat.test.mjs   (offline, synthetic digests; the descriptor below mirrors kiorly-provider-sites packages/compat/compat.json)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { buildManifest, validateManifest } from './release-manifest.mjs';
import { descriptorErrors, manifestVsDescriptor, upgradeCheck, rollbackCheckWithDescriptor } from './release-compat.mjs';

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
const digests = { [`${reg}/platform:aaaa1111`]: d(1), [`${reg}/platform:bbbb2222-sites`]: d(2), [`${reg}/platform:cccc3333-provider-svc`]: d(3), [`${reg}/passport:dddd4444`]: d(4), [`${reg}/pharmacy-api:eeee5555`]: d(5), [`${reg}/lab-api:ffff6666`]: d(6) };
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
