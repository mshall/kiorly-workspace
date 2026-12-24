import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadModels, makeZoneOf, composeZoneOf, ownerZone, scanSources, violations, metrics, inputProblems, loadTree, RULES } from './boundary-r1-r6.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.join(here, 'boundary-r1-r6.mjs');
const SCHEMA = 'model Booking {\n id String @id\n}\nmodel Listing {\n id String @id\n}\nmodel Audit {\n id String @id\n}\n';
const MODELS = loadModels(SCHEMA);
const ZONES = makeZoneOf({ A: { dir: 'booking', zone: 'PROVIDER' }, B: { dir: 'listings', zone: 'MARKETPLACE' }, C: { dir: 'common', zone: 'SHARED' } });
const run = (files, ownership = {}, decisions = {}, zoneOf = ZONES) => { const scan = scanSources(files, MODELS); return { scan, list: violations(scan, zoneOf, ownership, decisions) }; };
const keys = (r) => r.list.map((x) => x.key).sort();

test('loadModels reads model names', () => assert.deepEqual(MODELS, ['Booking', 'Listing', 'Audit']));

test('makeZoneOf handles both classification shapes, prefix rules and unknown modules', () => {
  assert.equal(ZONES('booking'), 'PROVIDER');
  assert.equal(ZONES('nope'), 'UNCLASSIFIED');
  const z = makeZoneOf({ modules: { common: { zone: 'SHARED' } }, prefixRules: [{ prefix: 'provider-', zone: 'PROVIDER' }, { prefix: 'provider-site-', zone: 'PROVIDER' }] });
  assert.equal(z('common'), 'SHARED'); assert.equal(z('provider-site-x'), 'PROVIDER'); assert.equal(z('x'), 'UNCLASSIFIED');
  assert.equal(makeZoneOf({}).size, 0);
});

test('composeZoneOf: first map that knows a module wins', () => {
  const a = makeZoneOf({ A: { dir: 'm1', zone: 'PROVIDER' } }); const b = makeZoneOf({ A: { dir: 'm1', zone: 'MARKETPLACE' }, B: { dir: 'm2', zone: 'SHARED' } });
  const c = composeZoneOf([a, b]);
  assert.equal(c('m1'), 'PROVIDER'); assert.equal(c('m2'), 'SHARED'); assert.equal(c('m3'), 'UNCLASSIFIED'); assert.equal(c.size, 3);
});

test('ownerZone: only PROVIDER and MARKETPLACE are zone owned', () => {
  assert.deepEqual(['PROVIDER', 'MARKETPLACE', 'PLATFORM', 'ALL', 'SHARED', undefined].map(ownerZone), ['PROVIDER', 'MARKETPLACE', 'SHARED', 'SHARED', 'SHARED', 'SHARED']);
});

test('R1 cross-zone import, relative and @kiorly/platform specifiers; same-zone and shared imports are clean', () => {
  const r = run({
    'booking/a.ts': "import { x } from '../listings/y';\nimport { z } from '../common/k';\n",
    'listings/y.ts': "import { q } from '@kiorly/platform/booking/svc';\n",
    'booking/b.ts': "import { w } from './a';\n",
    'common/k.ts': 'export const k = 1;\n',
  });
  assert.deepEqual(keys(r), ['R1|booking/a.ts|listings', 'R1|listings/y.ts|booking']);
});

test('R2 cross-owner table access and R4 shared touching a zone-owned table', () => {
  const files = {
    'booking/a.ts': 'await this.prisma.listing.findMany({});\nawait prisma.booking.create({});\n',
    'common/k.ts': 'await prisma.booking.update({});\n',
    'listings/l.ts': 'await prisma.listing.count();\n',
  };
  const r = run(files, { Booking: 'PROVIDER', Listing: 'MARKETPLACE' });
  assert.deepEqual(keys(r), ['R2|booking/a.ts|Listing', 'R4|common/k.ts|Booking']);
});

test('without an ownership map the owner is inferred from the single touching zone (original marketplace semantics)', () => {
  const r = run({ 'booking/a.ts': 'prisma.listing.findMany({});\n', 'listings/l.ts': 'prisma.listing.count();\n' });
  assert.ok(keys(r).includes('R5|Listing'), 'both zones touch Listing and no owner is declared');
});

test('R5 contested model is cleared by a declared owner (ownership map or decision)', () => {
  const files = { 'booking/a.ts': 'prisma.audit.create({});\n', 'listings/l.ts': 'prisma.audit.create({});\n' };
  assert.deepEqual(keys(run(files)).filter((k) => k.startsWith('R5')), ['R5|Audit']);
  assert.deepEqual(keys(run(files, { Audit: 'PLATFORM' })).filter((k) => k.startsWith('R5')), []);
  assert.deepEqual(keys(run(files, {}, { Audit: { owner: 'SHARED' } })).filter((k) => k.startsWith('R5')), []);
});

test('R3 shared module importing a zone module', () => {
  const r = run({ 'common/k.ts': "import { a } from '../booking/a';\n", 'booking/a.ts': 'export const a = 1;\n' });
  assert.deepEqual(keys(r), ['R3|common/k.ts|booking']);
});

test('R6 unclassified module; edges and accesses of an unclassified module are not judged by R1-R5 (coverage gap is reported by R6)', () => {
  const r = run({ 'mystery/a.ts': "import { x } from '../listings/y';\nprisma.listing.findMany({});\n", 'listings/y.ts': 'export const y = 1;\n' }, { Listing: 'MARKETPLACE' });
  assert.deepEqual(keys(r), ['R6|mystery']);
});

test('spec, test, d.ts files and root files are not module sources; denominators count what was scanned', () => {
  const files = { 'booking/a.ts': 'export {};\n', 'booking/a.spec.ts': "import '../listings/y';\n", 'booking/a.test.ts': 'x', 'booking/t.d.ts': 'x', 'app.module.ts': 'x', 'listings/y.ts': 'export {};\n\n' };
  const { scan, list } = run(files);
  const m = metrics(scan, ZONES, list);
  assert.equal(m.denominators.files, 3); assert.equal(m.denominators.rootFiles, 1); assert.equal(m.denominators.modules, 2);
  assert.deepEqual(RULES.map((x) => m[x]), [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(m.denominators.modulesByZone, { MARKETPLACE: 1, PROVIDER: 1, SHARED: 0, UNCLASSIFIED: 0 });
});

test('inputProblems fail closed: empty scan, empty classification, no ownership data, no models', () => {
  const ok = scanSources({ 'booking/a.ts': 'export {};\n' }, MODELS);
  assert.deepEqual(inputProblems(ok, ZONES, { Booking: 'PROVIDER' }, {}), []);
  assert.deepEqual(inputProblems(ok, ZONES, {}, { Booking: { owner: 'PROVIDER' } }), []);
  assert.equal(inputProblems(scanSources({}, MODELS), ZONES, { Booking: 'PROVIDER' }).length, 1);
  assert.ok(inputProblems(ok, makeZoneOf({}), { Booking: 'PROVIDER' }).some((x) => x.includes('classification')));
  assert.ok(inputProblems(ok, ZONES, {}, {}).some((x) => x.includes('ownership')));
  assert.ok(inputProblems(scanSources({ 'booking/a.ts': 'x' }, []), ZONES, { A: 'B' }).some((x) => x.includes('models')));
});

function checkout(files, extra = {}) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'r1r6-'));
  const put = (rel, text) => { const p = path.join(d, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); };
  put('apps/api/prisma/schema.prisma', SCHEMA);
  for (const [rel, text] of Object.entries(files)) put(`apps/api/src/${rel}`, text);
  put('zones.json', JSON.stringify({ A: { dir: 'booking', zone: 'PROVIDER' }, B: { dir: 'listings', zone: 'MARKETPLACE' }, C: { dir: 'common', zone: 'SHARED' }, ...extra }));
  put('own.json', JSON.stringify({ Booking: 'PROVIDER', Listing: 'MARKETPLACE', Audit: 'PLATFORM' }));
  return d;
}
const cli = (d, ...a) => spawnSync(process.execPath, [CLI, d, '--classification', path.join(d, 'zones.json'), '--ownership', path.join(d, 'own.json'), ...a], { encoding: 'utf8' });

test('loadTree skips node_modules, dist and prisma/generated', () => {
  const d = checkout({ 'booking/a.ts': 'export {};\n', 'booking/node_modules/x.ts': 'x', 'booking/dist/y.ts': 'x', 'prisma/generated/z.ts': 'x', 'booking/generated/keep.ts': 'x' });
  assert.deepEqual(Object.keys(loadTree(path.join(d, 'apps/api/src'))).sort(), ['booking/a.ts', 'booking/generated/keep.ts']);
});

test('CLI: clean checkout passes (0), JSON carries counts and denominators', () => {
  const d = checkout({ 'booking/a.ts': 'prisma.booking.create({});\n', 'listings/l.ts': 'prisma.listing.count();\n' });
  const r = cli(d, '--enforce', '--json'); assert.equal(r.status, 0, r.stderr);
  const j = JSON.parse(r.stdout);
  assert.equal(j.status, 'pass'); assert.deepEqual(RULES.map((x) => j[x]), [0, 0, 0, 0, 0, 0]);
  assert.equal(j.denominators.files, 2); assert.equal(j.denominators.models, 3);
});

test('CLI: a violation is shadow-only by default and exits 1 with --enforce', () => {
  const d = checkout({ 'booking/a.ts': "import { y } from '../listings/y';\nprisma.listing.findMany({});\n", 'listings/y.ts': 'export const y = 1;\n' });
  assert.equal(cli(d).status, 0);
  const r = cli(d, '--enforce', '--json'); assert.equal(r.status, 1);
  const j = JSON.parse(r.stdout); assert.equal(j.R1, 1); assert.equal(j.R2, 1); assert.equal(j.status, 'fail');
});

test('CLI: unclassified module counts as R6 and an empty scan or missing arguments exit 2 (fail closed)', () => {
  const d = checkout({ 'booking/a.ts': 'export {};\n', 'mystery/m.ts': 'export {};\n' });
  assert.equal(JSON.parse(cli(d, '--json').stdout).R6, 1);
  const empty = checkout({});
  assert.equal(cli(empty).status, 2);
  assert.equal(spawnSync(process.execPath, [CLI], { encoding: 'utf8' }).status, 2);
  assert.equal(cli(d, '--nope').status, 2);
});

test('CLI: --platform-src joins shared package sources, leaves entry/ and test-kit/ out, own file wins', () => {
  const d = checkout({ 'booking/a.ts': 'export {};\n' });
  const pkg = path.join(d, 'pkg'); fs.mkdirSync(path.join(pkg, 'common'), { recursive: true }); fs.mkdirSync(path.join(pkg, 'entry'), { recursive: true });
  fs.mkdirSync(path.join(pkg, 'test-kit'), { recursive: true }); fs.mkdirSync(path.join(pkg, 'booking'), { recursive: true });
  fs.writeFileSync(path.join(pkg, 'common/k.ts'), "import { a } from '../booking/a';\n");
  fs.writeFileSync(path.join(pkg, 'entry/e.ts'), 'x'); fs.writeFileSync(path.join(pkg, 'test-kit/t.ts'), 'x'); fs.writeFileSync(path.join(pkg, 'booking/a.ts'), 'x');
  const j = JSON.parse(cli(d, '--platform-src', pkg, '--json').stdout);
  assert.equal(j.denominators.platformSourceFiles, 1); assert.equal(j.R3, 1); assert.equal(j.R6, 0);
});
