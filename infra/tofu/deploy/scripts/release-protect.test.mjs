// node --test infra/tofu/deploy/scripts/release-protect.test.mjs   (offline, synthetic digests)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { simulate } from './ecr-lifecycle-sim.mjs';
import { buildManifest, validateManifest, verifyProtected, rollbackCheck, planRotation, protectedTags, isProtectedTag, parseComposeImages, serviceId, inventoryOci, pinnedRefs } from './release-manifest.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const moduleDir = join(here, '../../modules/container_registry/aws');
const releasePolicy = JSON.parse(readFileSync(join(moduleDir, 'release-lifecycle-policy.json'), 'utf8'));
const compose = readFileSync(join(here, '../compose/docker-compose.yml'), 'utf8');
const NOW = Date.UTC(2026, 11, 26);
const DAY = 86_400_000;
const d = (n) => 'sha256:' + n.toString(16).padStart(64, '0');
const reg = '000000000000.dkr.ecr.eu-central-1.amazonaws.com/kx-test';

// ---- policy simulation: cleanup can never remove a protected image
test('release policy: a protected tag is never expired, however old', () => {
  const imgs = [
    { digest: d(1), tags: ['deployed-platform-sites'], pushedAt: NOW - 900 * DAY },
    { digest: d(2), tags: ['rollback-platform-sites-1', 'x-extra'], pushedAt: NOW - 900 * DAY },
    { digest: d(3), tags: ['candidate-passport'], pushedAt: NOW - 900 * DAY },
    { digest: d(4), tags: ['rollback-passport-3'], pushedAt: NOW - 3000 * DAY },
  ];
  assert.equal(simulate(releasePolicy, imgs, NOW).size, 0);
});
test('release policy: only an image that lost every tag expires, after 14 days', () => {
  const imgs = [{ digest: d(1), tags: [], pushedAt: NOW - 15 * DAY }, { digest: d(2), tags: [], pushedAt: NOW - 13 * DAY }, { digest: d(3), tags: ['deployed-a'], pushedAt: NOW - 400 * DAY }];
  assert.deepEqual([...simulate(releasePolicy, imgs, NOW).keys()], [d(1)]);
});
test('release policy file: no rule may select tagged or any images, and every rule only expires untagged ones', () => {
  for (const r of releasePolicy.rules) { assert.equal(r.selection.tagStatus, 'untagged', `rule ${r.rulePriority}`); assert.equal(r.action.type, 'expire'); }
});
test('NEGATIVE CONTROL (the incident): the build-repository rule `keep the newest 15` expires a deployed image once 15 newer ones exist, tag or not', () => {
  const tf = readFileSync(join(moduleDir, 'main.tf'), 'utf8');
  assert.match(tf, /keep the newest \$\{(?:var\.retention_count|lookup\(var\.retention_count_by_image, each\.key, var\.retention_count\))\}[\s\S]{0,200}tagStatus = "any"/, 'the build policy changed: update this control'); // wording after the per-image override (W210 #566)
  const build = { rules: [{ rulePriority: 1, selection: { tagStatus: 'untagged', countType: 'sinceImagePushed', countUnit: 'days', countNumber: 7 }, action: { type: 'expire' } },
    { rulePriority: 2, selection: { tagStatus: 'any', countType: 'imageCountMoreThan', countNumber: 15 }, action: { type: 'expire' } }] };
  const imgs = [{ digest: d(0), tags: ['9e5c3739-provider-svc', 'deployed-provider'], pushedAt: NOW - 30 * DAY }];
  for (let i = 1; i <= 15; i++) imgs.push({ digest: d(i), tags: [`t${i}`], pushedAt: NOW - (30 - i) * DAY });
  assert.ok(simulate(build, imgs, NOW).has(d(0)), 'a tag does not protect inside the build repository');
});
test('a tagPatternList cannot express "everything except protected" (entries are ANDed)', () => {
  const p = { rules: [{ rulePriority: 1, selection: { tagStatus: 'tagged', tagPatternList: ['*2', '*7'], countType: 'sinceImagePushed', countUnit: 'days', countNumber: 1 }, action: { type: 'expire' } }] };
  assert.equal(simulate(p, [{ digest: d(1), tags: ['a2'], pushedAt: 0 }], NOW).size, 0);
});

// ---- rotation property: after every release the deployed and the last N digests stay protected and survive a 400-day cleanup
function apply(inv, service, ops, source) {
  const tags = new Map(); for (const i of inv.images) for (const t of i.tags) tags.set(t, i.digest);
  for (const [kind, tag, dig] of ops) { if (kind === 'copy-candidate' && !source.has(dig)) throw new Error('source image missing'); tags.set(tag, dig); }
  const byD = new Map(); for (const [t, g] of tags) byD.set(g, [...(byD.get(g) ?? []), t]);
  for (const i of inv.images) if (!byD.has(i.digest)) byD.set(i.digest, []);
  for (const [g] of byD) if (!inv.images.some((i) => i.digest === g)) inv.images.push({ digest: g, tags: [], pushedAt: NOW - 500 * DAY });
  for (const i of inv.images) i.tags = byD.get(i.digest) ?? [];
}
test('rotation keeps deployed + rollback depth protected through 8 releases and a 400-day cleanup', () => {
  const inv = { images: [] }; const depth = 3; const source = new Set();
  for (let r = 1; r <= 8; r++) {
    source.add(d(r));
    const { ops } = planRotation(inv, 'platform-sites', d(r), depth);
    apply(inv, 'platform-sites', ops, source);
    const survivors = new Set(simulate(releasePolicy, inv.images.map((i) => ({ ...i })), NOW + 400 * DAY).keys());
    const wantProtected = Array.from({ length: Math.min(r, depth + 1) }, (_, k) => d(r - k));
    for (const g of wantProtected) { const img = inv.images.find((i) => i.digest === g); assert.ok(img && img.tags.some(isProtectedTag), `release ${r}: ${g} lost its tag`); assert.ok(!survivors.has(g), `release ${r}: ${g} would be expired`); }
    const tagOf = (t) => inv.images.find((i) => i.tags.includes(t))?.digest;
    assert.equal(tagOf('deployed-platform-sites'), d(r));
    if (r > 1) assert.equal(tagOf('rollback-platform-sites-1'), d(r - 1));
  }
  assert.ok(simulate(releasePolicy, inv.images, NOW + 400 * DAY).has(d(1)) || !inv.images.find((i) => i.digest === d(1))?.tags.length, 'a digest that rolled off the depth loses its protection');
});
test('planRotation is idempotent for the same digest and never reorders ahead of the copy', () => {
  const inv = { images: [{ digest: d(5), tags: ['deployed-a'] }] };
  assert.deepEqual(planRotation(inv, 'a', d(5)).ops, []);
  const { ops } = planRotation({ images: [{ digest: d(1), tags: ['deployed-a', 'rollback-a-1'] }, { digest: d(2), tags: ['rollback-a-2'] }] }, 'a', d(9), 3);
  assert.equal(ops[0][0], 'copy-candidate');
  assert.deepEqual(ops.slice(1).map((o) => o[1]), ['rollback-a-3', 'rollback-a-2', 'rollback-a-1', 'deployed-a']);
});

// ---- manifest
const releaseEnv = 'KX_REGISTRY=' + reg + '\nPLATFORM_TAG=aaaa1111\nPLATFORM_SITES_TAG=bbbb2222-sites\nPLATFORM_PROVIDER_TAG=cccc3333-provider-svc\nPASSPORT_TAG=dddd4444\nPHARMACY_API_TAG=eeee5555\nLAB_API_TAG=ffff6666\n';
const digests = { [`${reg}/platform:aaaa1111`]: d(1), [`${reg}/platform:bbbb2222-sites`]: d(2), [`${reg}/provider:cccc3333-provider-svc`]: d(3), [`${reg}/passport:dddd4444`]: d(4), [`${reg}/pharmacy-api:eeee5555`]: d(5), [`${reg}/lab-api:ffff6666`]: d(6) };
const base = { appVersion: 'abc', dbSchema: 'none', apiContract: 'v1' };
const compat = { platform: base, 'platform-sites': { ...base, rendererVersion: '1.4.0', snapshotSchemaMax: 2, snapshotFeatures: [] }, 'platform-provider': { ...base, snapshotSchemaEmits: 2, snapshotFeaturesEmits: [] }, passport: base, 'pharmacy-api': base, 'lab-api': base };
const mk = (over = {}) => buildManifest({ env: 'test', releaseId: '20261226T000000Z-abcd1234', registry: reg, releaseEnvText: releaseEnv, composeText: compose, digests, compat, now: '2026-12-26T00:00:00Z', ...over });

test('compose image lines map tag variables to repositories and service ids', () => {
  const m = Object.fromEntries(parseComposeImages(compose).map((x) => [x.envVar, x.repository]));
  assert.equal(m.PLATFORM_SITES_TAG, 'platform'); assert.equal(m.PLATFORM_PROVIDER_TAG, 'provider'); assert.equal(m.PHARMACY_API_TAG, 'pharmacy-api'); assert.equal(serviceId('PLATFORM_PROVIDER_TAG'), 'platform-provider');
});
// Q-614 (D-AG): the deploy preflight resolves every pinned image through the same compose-image single source buildManifest uses; absent and "unset" tags are not pins.
test('Q-614 pinnedRefs: every pinned compose image is resolved, absent and unset tags are skipped', () => {
  const env = 'KX_REGISTRY=' + reg + '\nPLATFORM_TAG=aaaa1111\nPLATFORM_SITES_TAG=bbbb2222-sites\nPLATFORM_PROVIDER_TAG=unset\nPASSPORT_TAG=dddd4444\nPHARMACY_API_TAG=eeee5555\nLAB_API_TAG=ffff6666\n';
  const refs = pinnedRefs(env, compose, reg);
  assert.deepEqual(refs.map((r) => [r.service, r.envVar, r.repository, r.tag]), [
    ['platform', 'PLATFORM_TAG', 'platform', 'aaaa1111'],
    ['platform-sites', 'PLATFORM_SITES_TAG', 'platform', 'bbbb2222-sites'],
    ['passport', 'PASSPORT_TAG', 'passport', 'dddd4444'],
    ['pharmacy-api', 'PHARMACY_API_TAG', 'pharmacy-api', 'eeee5555'],
    ['lab-api', 'LAB_API_TAG', 'lab-api', 'ffff6666'],
  ]);
  assert.equal(refs[1].sourceRef, `${reg}/platform:bbbb2222-sites`);
  assert.ok(!refs.some((r) => r.service === 'platform-provider'), 'unset is not a pinned image');
  assert.ok(!refs.some((r) => r.service === 'radiology-api'), 'absent is not a pinned image');
  // a trailing slash on the registry must not double the separator in the source reference
  assert.equal(pinnedRefs(env, compose, reg + '/')[0].sourceRef, `${reg}/platform:aaaa1111`);
  assert.throws(() => pinnedRefs('PLATFORM_TAG=a\n', compose, ''), /registry is required/);
});
test('build produces a valid manifest with compatibility metadata for exactly the released services', () => {
  const m = mk(); assert.deepEqual(validateManifest(m), []);
  assert.deepEqual(Object.keys(m.services).sort(), ['lab-api', 'passport', 'pharmacy-api', 'platform', 'platform-provider', 'platform-sites']);
  assert.equal(m.services['platform-sites'].protectedRef, `${reg}/release@${d(2)}`);
});
// W415 (D-T): the first real protected release carried only the provider's own compat values and the manifest build failed for every other service.
test('W415 carry-forward: an unchanged service keeps the compat values of the previous manifest; a changed one does not inherit them', () => {
  const prev = mk();
  const own = { 'platform-provider': { ...base, appVersion: 'new', snapshotSchemaEmits: 2, snapshotFeaturesEmits: [] } };
  const changedDigests = { ...digests, [`${reg}/provider:cccc3333-provider-svc`]: d(33) };
  const m = buildManifest({ env: 'test', releaseId: 'r2', registry: reg, releaseEnvText: releaseEnv, composeText: compose, digests: changedDigests, compat: own, previous: prev, now: '2026-12-26T00:00:00Z' });
  assert.deepEqual(validateManifest(m), []);
  assert.equal(m.services.passport.compat.appVersion, 'abc'); assert.equal(m.services.passport.compat.provenance, 'carried-forward');
  assert.equal(m.services['platform-provider'].compat.appVersion, 'new'); assert.equal(m.services['platform-provider'].compat.provenance, undefined);
  // the changed digest must not silently inherit: without own values it stays invalid
  const m2 = buildManifest({ env: 'test', releaseId: 'r2', registry: reg, releaseEnvText: releaseEnv, composeText: compose, digests: changedDigests, compat: {}, previous: prev, now: '2026-12-26T00:00:00Z' });
  assert.ok(validateManifest(m2).some((e) => /platform-provider: compat\.snapshotSchemaEmits is required/.test(e)));
  assert.ok(!validateManifest(m2).some((e) => /passport/.test(e)), 'the unchanged services were carried forward');
});
test('W415 bootstrap: first adoption fills only appVersion, dbSchema and apiContract as unasserted; snapshot keys are never invented; without bootstrap it stays strict', () => {
  const strict = buildManifest({ env: 'test', releaseId: 'r1', registry: reg, releaseEnvText: releaseEnv, composeText: compose, digests, compat: {}, now: '2026-12-26T00:00:00Z' });
  assert.ok(validateManifest(strict).some((e) => /passport: compat\.appVersion is required/.test(e)));
  const m = buildManifest({ env: 'test', releaseId: 'r1', registry: reg, releaseEnvText: releaseEnv, composeText: compose, digests, compat: {}, bootstrap: true, now: '2026-12-26T00:00:00Z' });
  assert.deepEqual(m.services.passport.compat, { appVersion: 'dddd4444', dbSchema: 'unasserted', apiContract: 'unasserted', provenance: 'bootstrap-unasserted' });
  const errs = validateManifest(m);
  assert.ok(errs.every((e) => /snapshot|renderer/i.test(e)), 'only the product-owned snapshot keys remain: ' + errs.join(' | '));
  assert.ok(errs.some((e) => /platform-sites: compat\.rendererVersion/.test(e)) && errs.some((e) => /platform-provider: compat\.snapshotSchemaEmits/.test(e)));
});
test('W415 other products: a service this release does not ship, deployed by another product since the previous manifest, is recorded unasserted without bootstrap; a shipped service stays strict', () => {
  const prev = mk();
  const moved = { ...digests, [`${reg}/passport:dddd4444`]: d(44), [`${reg}/provider:cccc3333-provider-svc`]: d(33) };
  const m = buildManifest({ env: 'test', releaseId: 'r3', registry: reg, releaseEnvText: releaseEnv, composeText: compose, digests: moved, compat: {}, previous: prev, releaseServices: ['platform-provider'], now: '2026-12-26T00:00:00Z' });
  assert.deepEqual(m.services.passport.compat, { appVersion: 'dddd4444', dbSchema: 'unasserted', apiContract: 'unasserted', provenance: 'other-release-unasserted' });
  assert.ok(validateManifest(m).some((e) => /platform-provider: compat\.appVersion is required/.test(e)), 'the shipped service is never filled');
});
test('validate refuses a missing compatibility key, a bad digest and a foreign protected ref', () => {
  const m = mk(); delete m.services['platform-sites'].compat.snapshotSchemaMax; m.services.passport.digest = 'sha256:short'; m.services['lab-api'].protectedRef = 'x';
  const errs = validateManifest(m); assert.ok(errs.some((e) => /snapshotSchemaMax/.test(e))); assert.ok(errs.some((e) => /passport: digest/.test(e))); assert.ok(errs.some((e) => /lab-api: protectedRef/.test(e)));
});
test('build fails when an image digest cannot be resolved (never writes a partial manifest)', () => { assert.throws(() => mk({ digests: {} }), /no digest/); });
test('verify: a manifest that references a missing or unprotected image FAILS; a protected one passes', () => {
  const m = mk(); const full = { images: Object.values(m.services).map((s) => ({ digest: s.digest, tags: s.protectedTags })) };
  assert.deepEqual(verifyProtected(m, full), []);
  const missing = { images: full.images.slice(1) }; assert.ok(verifyProtected(m, missing).some((e) => /MISSING/.test(e)));
  const unprotected = { images: full.images.map((i, k) => (k === 0 ? { ...i, tags: ['9e5c3739-provider-svc'] } : i)) }; assert.ok(verifyProtected(m, unprotected).some((e) => /UNPROTECTED/.test(e)));
  const wrongTag = { images: full.images.map((i, k) => (k === 0 ? { ...i, tags: ['rollback-x-1'] } : i)) }; assert.ok(verifyProtected(m, wrongTag, { strictTags: true }).some((e) => /tag is not on/.test(e)));
});
test('verify: an older manifest only needs any protected tag; strictTags demands the recorded one', () => {
  const m = mk(); const moved = { images: Object.values(m.services).map((s) => ({ digest: s.digest, tags: ['rollback-x-1'] })) };
  assert.deepEqual(verifyProtected(m, moved), []); assert.ok(verifyProtected(m, moved, { strictTags: true }).length > 0);
});
test('rollback-check: the closed snapshot schema blocks rolling the renderer behind the running publisher', () => {
  const cur = mk(); const old = mk({ releaseId: 'old', compat: { ...compat, 'platform-sites': { ...base, rendererVersion: '1.3.0', snapshotSchemaMax: 1, snapshotFeatures: [] } } });
  assert.ok(rollbackCheck(old, cur).some((e) => /accepts snapshot schema <= 1 but the running publisher emits 2/.test(e)));
  assert.deepEqual(rollbackCheck(cur, cur), []);
  const unsafe = mk({ compat: { ...compat, passport: { ...base, rollbackSafe: false } } }); assert.ok(rollbackCheck(unsafe, cur).some((e) => /rollbackSafe=false/.test(e)));
});
test('protectedTags names are all recognised as protected', () => { for (const t of protectedTags('platform-sites')) assert.ok(isProtectedTag(t), t); assert.ok(!isProtectedTag('9e5c3739-provider-svc')); });

test('inventoryOci groups tags by digest through the OCI distribution API (stubbed)', async () => {
  const f = async (url, o = {}) => url.endsWith('/tags/list') ? { ok: true, json: async () => ({ tags: ['deployed-a', 'rollback-a-1', 'candidate-a'] }) }
    : { ok: true, headers: { get: () => (url.endsWith('rollback-a-1') ? d(1) : d(2)) } };
  const inv = await inventoryOci('r.example/kx-test/release', { fetchImpl: f, basic: 'u:p' });
  assert.deepEqual(inv.images.find((i) => i.digest === d(2)).tags.sort(), ['candidate-a', 'deployed-a']);
});
