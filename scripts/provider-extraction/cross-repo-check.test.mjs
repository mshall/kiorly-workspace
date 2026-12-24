// Regression tests for package-owned modules in the cross-repo checker (V20.2 Finding A, rule X1).
// Run: node --test scripts/provider-extraction/cross-repo-check.test.mjs
// Each test names the safeguard it protects; removing that safeguard from cross-repo-check.mjs makes the test fail.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { check, satisfies, exportedNames } from './cross-repo-check.mjs';

const ENTRY = "export { KiorlyClient, KiorlyHttpError } from './c';\nexport { KiorlyModule } from './m';\nexport type { VisitAddressPayload } from './c';\n";
const REG = {
  module: 'kiorly', package: '@kiorly/platform', packageDir: 'src/kiorly-link', entry: 'src/kiorly-link/kiorly-public.ts',
  importSpecifier: '@kiorly/platform/kiorly-link/kiorly-public', exports: ['KiorlyClient', 'KiorlyHttpError', 'KiorlyModule', 'VisitAddressPayload'],
  versionRange: '>=0.1.0 <1.0.0', consumers: ['marketplace', 'provider'],
};
const baseManifest = () => ({
  providerModules: ['booking'], marketplaceModules: ['growth'], sharedModules: ['common'], bridgeDirs: [], bridgeTables: [], providerTables: [], marketplaceTables: [],
  floor: { marketplaceFiles: 1, providerFiles: 1 },
  approvedPackages: { '@kiorly/platform': { repo: 'mshall/kiorly-backend-components', versionRange: '>=0.1.0 <1.0.0' } },
  packageOwnedModules: [structuredClone(REG)],
});

function world(mutate = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pkgown-'));
  const put = (root, rel, text) => { const p = path.join(root, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); };
  const mkt = path.join(tmp, 'm'), prov = path.join(tmp, 'p'), plat = path.join(tmp, 'k');
  put(mkt, 'apps/api/src/growth/a.ts', "import { KiorlyModule } from '@kiorly/platform/kiorly-link/kiorly-public';\nexport const m = KiorlyModule;\n");
  put(prov, 'apps/api/src/booking/a.ts', "import { KiorlyClient, KiorlyHttpError } from '@kiorly/platform/kiorly-link/kiorly-public';\nexport const c = [KiorlyClient, KiorlyHttpError];\n");
  put(mkt, 'libs.lock.json', JSON.stringify({ platform: { version: mutate.marketplaceVersion ?? '0.1.0' } }));
  put(prov, 'libs.lock.json', JSON.stringify({ platform: { version: mutate.providerVersion ?? '0.1.0' } }));
  if (!mutate.noRegistry) put(mkt, 'apps/api/boundaries/ownership-registry.json', JSON.stringify({ entries: [{ dir: 'kiorly-link', zone: 'SHARED', repo: 'mshall/kiorly-backend-components', presence: { marketplaceSrc: false, package: true }, package: { name: '@kiorly/platform', versionRange: REG.versionRange, exports: [...REG.exports] } }] }));
  put(plat, 'package.json', JSON.stringify({ name: mutate.packageName ?? '@kiorly/platform', version: mutate.packageVersion ?? '0.1.0' }));
  if (!mutate.noEntry) put(plat, 'src/kiorly-link/kiorly-public.ts', mutate.entry ?? ENTRY);
  const manifest = baseManifest();
  mutate.manifest?.(manifest);
  mutate.registry?.(JSON.parse(fs.readFileSync(path.join(mkt, 'apps/api/boundaries/ownership-registry.json'), 'utf8')), (r) => put(mkt, 'apps/api/boundaries/ownership-registry.json', JSON.stringify(r)));
  mutate.files?.({ mkt, prov, put });
  return { marketplace: mkt, provider: prov, platform: mutate.noPlatform ? undefined : plat, manifest, cleanup: () => fs.rmSync(tmp, { recursive: true, force: true }) };
}
const run = (mutate) => { const w = world(mutate); try { return check(w).errs; } finally { w.cleanup(); } };
const has = (errs, needle) => errs.some((e) => e.startsWith('X1') && e.includes(needle));

test('good: a registered package-owned module with a valid package passes', () => {
  assert.deepEqual(run({}), []);
});

test('safeguard: a missing module is still detected (no registration, no source anywhere)', () => {
  const errs = run({ manifest: (m) => { m.providerModules.push('kiorly'); m.packageOwnedModules = []; } });
  assert.ok(has(errs, 'provider module kiorly exists in NEITHER repo'), errs.join('\n'));
});

test('safeguard: registration does not suppress a listed repository module that vanished', () => {
  // `kiorly` registered as package-owned AND still listed as provider-owned: ownership conflict plus the NEITHER finding
  const errs = run({ manifest: (m) => m.providerModules.push('kiorly') });
  assert.ok(has(errs, 'provider module kiorly exists in NEITHER repo'), errs.join('\n'));
  assert.ok(has(errs, 'also listed as a repository-owned module'), errs.join('\n'));
});

test('module moved to an approved package passes only with the checkout supplied (fail closed otherwise)', () => {
  assert.deepEqual(run({}), []);
  const errs = run({ noPlatform: true });
  assert.ok(has(errs, 'no package checkout supplied'), errs.join('\n'));
});

test('safeguard: unregistered package relocation (repository-owned module imported through the package)', () => {
  const errs = run({ files: ({ prov, put }) => put(prov, 'apps/api/src/booking/b.ts', "import { x } from '@kiorly/platform/booking/index';\nexport const y = x;\n") });
  assert.ok(has(errs, 'unregistered package relocation'), errs.join('\n'));
});

test('safeguard: unregistered package relocation of a vanished module (registration removed)', () => {
  const errs = run({ manifest: (m) => { m.providerModules.push('kiorly'); m.packageOwnedModules = []; }, files: ({ prov, put }) => put(prov, 'apps/api/src/booking/c.ts', "import { x } from '@kiorly/platform/kiorly/index';\n") });
  assert.ok(has(errs, 'exists in NEITHER repo'), errs.join('\n'));
  assert.ok(has(errs, 'unregistered package relocation'), errs.join('\n'));
});

test('safeguard: a deleted package export fails', () => {
  const errs = run({ entry: "export { KiorlyClient } from './c';\nexport { KiorlyModule } from './m';\n" });
  assert.ok(has(errs, 'export KiorlyHttpError was deleted'), errs.join('\n'));
  assert.ok(has(errs, 'export VisitAddressPayload was deleted'), errs.join('\n'));
});

test('safeguard: a deleted package entry file fails', () => {
  assert.ok(has(run({ noEntry: true }), 'package entry src/kiorly-link/kiorly-public.ts is missing'));
});

test('safeguard: incorrect package ownership (wrong package, unapproved package, double owner, duplicate directory)', () => {
  assert.ok(has(run({ packageName: '@kiorly/other' }), 'incorrect package ownership: the supplied checkout is @kiorly/other'));
  assert.ok(has(run({ manifest: (m) => { m.packageOwnedModules[0].package = '@evil/pkg'; } }), 'unapproved package @evil/pkg'));
  assert.ok(has(run({ manifest: (m) => m.sharedModules.push('kiorly') }), 'also listed as a repository-owned module'));
  assert.ok(has(run({ files: ({ prov, put }) => put(prov, 'apps/api/src/kiorly/a.ts', 'export const a = 1;\n') }), 'also exists as a directory'));
});

test('safeguard: package version outside the approved or registered range fails', () => {
  assert.ok(has(run({ packageVersion: '1.0.0' }), 'package version 1.0.0 is outside the approved range'));
  assert.ok(has(run({ manifest: (m) => { m.packageOwnedModules[0].versionRange = '>=0.2.0 <1.0.0'; } }), 'package version 0.1.0 is outside the registered range'));
});

test('safeguard: an existing consumer on an incompatible package version fails (and a consumer without a pin fails closed)', () => {
  const errs = run({ providerVersion: '2.3.0' });
  assert.ok(has(errs, 'consumer provider pins @kiorly/platform 2.3.0') && errs.some((e) => e.includes('incompatible')), errs.join('\n'));
  assert.ok(has(run({ marketplaceVersion: '0.0.9' }), 'consumer marketplace pins'));
  assert.ok(has(run({ files: ({ prov }) => fs.rmSync(path.join(prov, 'libs.lock.json')) }), 'consumer provider has no libs.lock.json platform.version'));
});

test('safeguard: a consumer importing a symbol the registry does not declare fails', () => {
  const errs = run({ files: ({ mkt, put }) => put(mkt, 'apps/api/src/growth/b.ts', "import { KiorlyClient, Secret as S } from '@kiorly/platform/kiorly-link/kiorly-public';\n") });
  assert.ok(has(errs, 'imports undeclared symbol Secret'), errs.join('\n'));
});

test('safeguard: incomplete registrations fail', () => {
  assert.ok(has(run({ manifest: (m) => { m.packageOwnedModules[0].exports = []; } }), 'lists no exported symbols'));
  assert.ok(has(run({ manifest: (m) => { delete m.packageOwnedModules[0].versionRange; } }), 'lacks versionRange'));
  assert.ok(has(run({ manifest: (m) => m.packageOwnedModules.push(structuredClone(REG)) }), 'is registered twice'));
});

test('helpers: satisfies and exportedNames', () => {
  assert.equal(satisfies('0.1.0', '>=0.1.0 <1.0.0'), true);
  assert.equal(satisfies('1.0.0', '>=0.1.0 <1.0.0'), false);
  assert.equal(satisfies('0.1.0', 'banana'), false);
  assert.equal(satisfies(undefined, '>=0.1.0'), false);
  assert.deepEqual([...exportedNames(ENTRY)].sort(), ['KiorlyClient', 'KiorlyHttpError', 'KiorlyModule', 'VisitAddressPayload']);
});

test('safeguard: the canonical ownership registry must agree with the manifest registration (fail closed when missing)', () => {
  assert.ok(has(run({ noRegistry: true }), 'canonical ownership registry'), 'missing registry');
  const mut = (f) => run({ registry: (r, save) => { f(r.entries[0]); save(r); } });
  assert.ok(has(mut((e) => { e.zone = 'MARKETPLACE'; }), 'classifies kiorly-link as MARKETPLACE'));
  assert.ok(has(mut((e) => { e.repo = 'mshall/other'; }), 'names repo mshall/other'));
  assert.ok(has(mut((e) => { e.presence.marketplaceSrc = true; }), 'presence is not package-only'));
  assert.ok(has(mut((e) => { delete e.package; }), 'carries no package registration'));
  assert.ok(has(mut((e) => { e.package.name = '@x/y'; }), 'canonical registry package @x/y differs'));
  assert.ok(has(mut((e) => { e.package.versionRange = '>=0.1.0'; }), 'canonical registry versionRange'));
  assert.ok(has(mut((e) => { e.package.exports.pop(); }), 'canonical registry exports differ'));
  assert.ok(has(mut((e) => { e.dir = 'other-dir'; }), 'not in the canonical ownership registry'));
});
