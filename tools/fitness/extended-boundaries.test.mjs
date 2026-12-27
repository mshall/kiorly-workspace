import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  EXTENDED_CHECKS, checkForeignHandleAccess, checkForeignHandleInjection, checkUndeclaredSchedulerOrModule,
  checkCrossOwnerOrDuplicateWriter, checkRuntimeImportCycles, tokenize,
} from './extended-boundaries.mjs';
import { EVALUATORS, validateRegistry } from './lib.mjs';
import { checkOwnerWrites } from './boundary-checks.mjs';
import { loadModels, makeZoneOf, scanSources, violations } from './boundary-r1-r6.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.join(here, 'extended-boundaries.mjs');
const reg = JSON.parse(fs.readFileSync(path.join(here, 'registry.json'), 'utf8'));
const P = (id) => reg.functions.find((f) => f.id === id).rule.params ?? {};
const fx = (id, n) => JSON.parse(fs.readFileSync(path.join(here, 'fixtures', id, n, 'case.json'), 'utf8'));

const K15Params = P('F-15');
const K16Params = P('F-16');

test('registry: F-14..F-18 are registered in shadow with null baselines, known kinds and <=60s budget; EVALUATORS and EXTENDED_CHECKS agree', () => {
  const byId = new Map(reg.functions.map((f) => [f.id, f]));
  assert.deepEqual(validateRegistry(path.join(here, 'registry.json')), []);
  const ids = ['F-14', 'F-15', 'F-16', 'F-17', 'F-18'];
  assert.deepEqual(Object.keys(EXTENDED_CHECKS), ids);
  for (const id of ids) {
    const e = byId.get(id);
    assert.equal(e.mode, 'shadow');
    assert.equal(e.baseline.value, null);
    assert.ok(typeof e.baseline.reason === 'string' && e.baseline.reason.length > 0);
    assert.ok(e.budgetSeconds <= 60);
    assert.equal(EVALUATORS[e.rule.kind](fx(id, 'bad'), e.rule.params ?? {}).length > 0, true, `${id} bad via EVALUATORS`);
    assert.equal(EVALUATORS[e.rule.kind](fx(id, 'good'), e.rule.params ?? {}).length, 0, `${id} good via EVALUATORS`);
    assert.equal(e.rule.kind, EXTENDED_CHECKS[id] && reg.functions.find((f) => f.id === id).rule.kind);
  }
});

test('all five evaluators fail closed on empty, null and missing-map inputs without throwing', () => {
  for (const [id, fn] of Object.entries(EXTENDED_CHECKS)) {
    assert.ok(fn({ files: {} }, P(id)).some((m) => m.includes('fails closed')), `${id} empty files`);
    assert.ok(fn(null, P(id)).length > 0, `${id} null data`);
    assert.ok(fn(undefined, P(id)).length > 0, `${id} undefined data`);
  }
  assert.ok(checkForeignHandleAccess({ files: { 'm/a.ts': 'const h: ProviderOwnedReads = x;' } }, {}).some((m) => m.includes('fails closed')));
  assert.ok(checkCrossOwnerOrDuplicateWriter({ zone: 'MARKETPLACE', files: { 'm/a.ts': 'prisma.invoice.create({});' } }, {}).some((m) => m.includes('ownership') && m.includes('fails closed')));
});

test('tokenizer skips strings, comments and regex literals and tokenizes template expressions', () => {
  const t = tokenize(`// setInterval(h.labOrder)\nconst s = "require('x')"; /* this.prisma.invoice.create */ const r = /labOrder\\.findMany/; const u = \`hello \${handle.labOrder.findMany()}\`;`);
  const ids = t.filter((x) => x.type === 'id').map((x) => x.value);
  assert.ok(!ids.includes('setInterval'));
  assert.ok(!ids.includes('require'));
  assert.ok(!ids.includes('create'));
  assert.ok(ids.includes('handle') && ids.includes('findMany'));
});

// ---------- F-14 handle access variants ----------

test('F-14: same-zone handles (typed, injected token, alias, destructure) never report; foreign handle in each form does', () => {
  for (const src of [
    'const h: MarketplaceOwnedReads = x; h.labOrder.findMany({});',
    'const h: MarketplaceOwnedReads = x; const b = h; const { labOrder } = b; labOrder.findMany({});',
    'class A { constructor(@Inject(MARKETPLACE_OWNED_READS) private h: any) {} m() { return this.h.labOrder.count(); } }',
    'const h: MarketplaceOwnedReads = app.get(MARKETPLACE_OWNED_READS); return h.labOrder.findMany({});',
  ]) assert.equal(checkForeignHandleAccess({ zone: 'MARKETPLACE', files: { 'm/a.ts': src } }, {}).length, 0, src);

  const foreignForms = [
    ['local const type annotation', 'const h: ProviderOwnedReads = x; return h.labOrder.findMany({});'],
    ['imported alias interface type', "import { ProviderOwnedReads as POR } from 'x'; const h: POR = x; return h.labOrder.findMany({});"],
    ['const handle alias', 'const h: ProviderOwnedReads = x; const b = h; return b.labOrder.findMany({});'],
    ['destructured delegate with rename', 'const h: ProviderOwnedReads = x; const { labOrder: l } = h; return l.findMany({});'],
    ['destructured method from delegate path', 'const h: ProviderOwnedReads = x; const { findMany } = h.labOrder; return findMany({});'],
    ['method alias const', 'const h: ProviderOwnedReads = x; const f = h.labOrder.findMany; return f({});'],
    ['delegate alias bracket literal', 'const h: ProviderOwnedReads = x; const { labOrder } = h; return labOrder[\'findMany\']({});'],
    ['handle literal bracket', 'const h: ProviderOwnedReads = x; return h[\'labOrder\'].findMany({});'],
    ['handle dynamic computed bracket', 'const h: ProviderOwnedReads = x; const k = model; return h[k].findMany({});'],
    ['bare handle return', 'const h: ProviderOwnedReads = x; export const getH = () => h;'],
    ['bare handle passed as argument', 'const h: ProviderOwnedReads = x; export const run = () => doSomething(h);'],
    ['handle used inside template interpolation', 'const h: ProviderOwnedReads = x; export const s = `result: ${h.labOrder.findMany()}`;'],
    ['Inject token import alias', "import { PROVIDER_OWNED_ACCESS as PA } from 'tok'; class C { constructor(@Inject(PA) private h: any) {} m() { return this.h.labOrder.update({}); } }"],
    ['Inject direct token read via this', 'class C { constructor(@Inject(PROVIDER_OWNED_READS) private h: any) {} m() { return this.h.labOrder.findFirst({}); } }'],
    ['const .get(TOKEN) handle lookup', 'const h = app.get(PROVIDER_OWNED_READS); return h.labOrder.findMany({});'],
    ['local handle assigned to this property in constructor', 'class C { constructor(private readonly h: ProviderOwnedReads) {} m() { const b = this.h; return b.labOrder.findMany({}); } }'],
  ];
  for (const [label, src] of foreignForms) {
    const v = checkForeignHandleAccess({ zone: 'MARKETPLACE', files: { 'm/a.ts': src } }, {});
    assert.ok(v.length > 0, `${label} should be flagged`);
  }
});

test('F-14: classification-based file zone and path after src/, custom handle types/tokens params, spec and type-only skips, unclassified fail closed', () => {
  const data = { classification: { modules: { p: { zone: 'PROVIDER' }, m: { zone: 'MARKETPLACE' } } }, files: {
    'apps/api/src/p/a.ts': 'const h: MarketplaceOwnedReads = x; return h.labOrder.findMany({});',
    'apps/api/src/m/a.ts': 'const h: MarketplaceOwnedReads = x; return h.labOrder.findMany({});',
  } };
  const v = checkForeignHandleAccess(data, {});
  assert.equal(v.length, 1);
  assert.ok(v[0].includes('apps/api/src/p/a.ts'));
  assert.ok(checkForeignHandleAccess({ zone: 'MARKETPLACE', files: { 'm/a.spec.ts': 'const h: ProviderOwnedReads = x; h.labOrder.findMany();' } }, {}).length === 0);
  assert.ok(checkForeignHandleAccess({ zone: 'MARKETPLACE', files: { 'm/a.ts': "import type { ProviderOwnedReads } from 'x'; let f: ProviderOwnedReads; type T = ProviderOwnedReads;" } }, {}).length === 0);
  assert.ok(checkForeignHandleAccess({ zone: 'UNCLASSIFIED', files: { 'u/a.ts': 'const x = 1;' } }, {}).some((m) => m.includes('unclassified')));
  assert.ok(checkForeignHandleAccess({ zone: 'MARKETPLACE', files: { 'm/a.ts': 'const h: CustomForeignReads = x; h.labOrder.findMany();' } }, { handleTypes: { CustomForeignReads: 'PROVIDER' } }).length > 0);
});

// ---------- F-15 injection variants ----------

test('F-15: @Inject token aliases, provider useExisting/useValue/string token, aliased ctor interface; non-injection contexts clean', () => {
  const bad = [
    'class A { constructor(@Inject(PROVIDER_OWNED_READS) h: unknown) {} }',
    "import { PROVIDER_OWNED_ACCESS as X } from 't'; class A { constructor(@Inject(X) private readonly h: unknown) {} }",
    "const T = PROVIDER_OWNED_READS; class A { constructor(@Inject(T) h: any) {} }",
    "export const m = { providers: [{ provide: PROVIDER_OWNED_READS, useExisting: ForeignSvc }] };",
    "export const m = { providers: [{ provide: 'PROVIDER_OWNED_READS', useValue: v }] };",
    "import { ProviderOwnedAccess as POA } from 'h'; export class A { constructor(readonly h: POA) {} }",
    'class A { constructor(h: ProviderOwnedReads, other: string) {} }',
  ];
  for (const s of bad) assert.ok(checkForeignHandleInjection({ zone: 'MARKETPLACE', files: { 'm/a.ts': s } }, K15Params).length > 0, s);
  const good = [
    'class A { constructor(@Inject(MARKETPLACE_OWNED_READS) private readonly h: MarketplaceOwnedReads) {} }',
    'export function make(h: ProviderOwnedReads) { return h; }', // non-constructor param not flagged
    'export const t = { provide: MARKETPLACE_OWNED_READS, useValue: local };',
    "const s = '@Inject(PROVIDER_OWNED_READS) provide: PROVIDER_OWNED_READS';",
  ];
  for (const s of good) assert.deepEqual(checkForeignHandleInjection({ zone: 'MARKETPLACE', files: { 'm/a.ts': s } }, K15Params), [], s);
  assert.ok(checkForeignHandleInjection({ zone: 'MARKETPLACE', files: { 'm/a.ts': 'export const s = "constructor( h: ProviderOwnedReads )";' } }, K15Params).length === 0);
});

// ---------- F-16 scheduler and bootstrap ----------

test('F-16: all scheduler forms and aliases/namespace flagged outside list, allowed only with clearInterval, params fail closed, strings clean', () => {
  const badFiles = [
    "import { Cron } from '@nestjs/schedule'; class J { @Cron('0 * * * *') m() {} }",
    "import { Cron as C2 } from '@nestjs/schedule'; class J { @C2('0 * * * *') m() {} }",
    "import * as ns from '@nestjs/schedule'; class J { @ns.Cron('0 * * * *') m() {} }",
    "import { Interval as Iv } from '@nestjs/schedule'; class J { @Iv(1000) m() {} }",
    "import { ScheduleModule as SM } from '@nestjs/schedule'; export const i = [SM.forRoot()];",
    "export class J { constructor(private r: any) {} m() { this.r.addCronJob('a', j); } }",
    "export const h = setInterval(f, 100);",
  ];
  for (const src of badFiles) assert.ok(checkUndeclaredSchedulerOrModule({ files: { 'm/a.ts': src } }, K16Params).length > 0, src);
  // allowed scheduler file still fails without clearInterval and passes with it
  assert.ok(checkUndeclaredSchedulerOrModule({ files: { 'jobs/approved.ts': 'export const t = setInterval(f, 100);' } }, K16Params).some((m) => m.includes('without clearInterval')));
  assert.deepEqual(checkUndeclaredSchedulerOrModule({ files: { 'jobs/approved.ts': 'export const t = setInterval(f, 100); export const s = () => clearInterval(t);' } }, K16Params), []);
  // allowed bootstrap file passes, outside fails, namespace NestFactory import fails
  assert.deepEqual(checkUndeclaredSchedulerOrModule({ files: { 'boot/main.ts': "import { NestFactory } from '@nestjs/core'; NestFactory.create(AppModule);" } }, K16Params), []);
  assert.ok(checkUndeclaredSchedulerOrModule({ files: { 'm/b.ts': "import * as core from '@nestjs/core'; core.NestFactory.createApplicationContext(App);" } }, K16Params).length > 0);
  assert.deepEqual(checkUndeclaredSchedulerOrModule({ files: { 'm/s.ts': "const a = 'setInterval(x) @Cron(1)'; const b = `NestFactory.create`; // setInterval(" } }, K16Params), []);
  assert.ok(checkUndeclaredSchedulerOrModule({ files: { 'm/a.ts': 'export const x = 1;' } }, { schedulerAllowedFiles: [] }).some((m) => m.includes('arrays required')));
  assert.ok(checkUndeclaredSchedulerOrModule({ files: { 'm/a.ts': 'export const x = 1;' } }, {}).some((m) => m.includes('arrays required')));
});

// ---------- F-17 cross-owner and duplicate writers ----------

test('F-17: prisma root aliases/brackets/dynamic, typed PrismaService, handle delegate aliases all flag cross-owner; local/replicated clean; multi-zone duplicate flagged without exceptions', () => {
  const ownership = { LabOrder: 'MARKETPLACE', Invoice: 'PROVIDER', AuditTrail: 'ALL', SharedState: 'SHARED' };
  const base = { zone: 'MARKETPLACE', ownership };
  for (const src of [
    'this.prisma.invoice.create({ data: {} });',
    'prisma.invoice.updateMany({});',
    "const p = this.prisma; p['invoice'].delete({});",
    "const p = prisma; const q = p; q.invoice.upsert({});",
    "prisma[modelVar].deleteMany({});", // dynamic model write fails closed
    'class S { constructor(private db: PrismaService) {} m() { this.db.invoice.update({}); } }',
    "class S { constructor(private h: ProviderOwnedAccess) {} m() { return this.h.invoice.create({}); } }",
    'const h: ProviderOwnedAccess = x; const { invoice } = h; export const w = () => invoice.update({});',
  ]) {
    const v = checkCrossOwnerOrDuplicateWriter({ ...base, files: { 'm/a.ts': src } }, P('F-17'));
    assert.ok(v.length > 0, src);
  }
  for (const src of [
    'this.prisma.labOrder.create({ data: {} });',
    'prisma.labOrder.update({});',
    'prisma.auditTrail.create({});', // ALL in replicatedOwners
    'prisma.invoice.findMany({});', // read, not a write
    "const s = 'prisma.invoice.create({})';",
  ]) assert.deepEqual(checkCrossOwnerOrDuplicateWriter({ ...base, files: { 'm/a.ts': src } }, P('F-17')), [], src);

  // two zones writing a non-owner SHARED model -> one duplicate-writer violation and no cross-owner noise
  const dup = checkCrossOwnerOrDuplicateWriter({
    classification: { modules: { m: { zone: 'MARKETPLACE' }, p: { zone: 'PROVIDER' } } },
    ownership: { SharedState: 'SHARED' },
    files: { 'm/a.ts': 'prisma.sharedState.update({});', 'p/b.ts': 'tx.sharedState.upsert({});' },
  }, P('F-17'));
  assert.ok(dup.some((m) => m.includes('duplicate writer on SharedState')));
  assert.ok(!dup.some((m) => m.includes('cross-owner write')));
  // data.exceptions cannot allowlist a cross-owner write away
  const ex = checkCrossOwnerOrDuplicateWriter({ zone: 'MARKETPLACE', ownership, exceptions: [{ model: 'Invoice', owner: 'PROVIDER', reason: 'x', removal: 'y' }], files: { 'm/a.ts': 'prisma.invoice.create({});' } }, { ...P('F-17'), exceptions: [{ model: 'Invoice' }] });
  assert.ok(ex.length > 0);
});

test('F-17 measured blind spot vs workspace F-11 checkOwnerWrites: on F-17 bad cross-owner blind-spot files F-11 reports 0 and F-17 reports >= 4', () => {
  const b = fx('F-17', 'bad');
  const subset = Object.fromEntries(['m/alias-bracket.ts', 'm/handle-write.ts', 'm/delegate-alias-write.ts', 'm/dynamic-model.ts'].map((k) => [k, b.files[k]]));
  assert.deepEqual(checkOwnerWrites({ service: 'MARKETPLACE', ownership: b.ownership, exceptions: [], files: subset }, { replicatedOwners: ['ALL'] }), []);
  assert.ok(checkCrossOwnerOrDuplicateWriter({ ...b, files: subset }, P('F-17')).length >= 4);
});

// ---------- F-18 runtime import cycles ----------

test('F-18: cycles detected across syntaxes and path forms, type-only and dynamic excluded, allowlist ignored, comment decoys ignored', () => {
  const files = {
    'src/a/index.ts': "import { b } from '../b/index.ts'; export const a = 1;",
    'src/b/index.ts': "import { a } from '../a/index.ts'; export const b = a;",
  };
  assert.ok(checkRuntimeImportCycles({ files }, {}).length === 1);
  assert.ok(checkRuntimeImportCycles({ files, allowed: [Object.keys(files)] }, { allowed: [Object.keys(files)] }).length === 1);
  // namespace alias path map
  const aliased = { 'src/a.ts': "import { b } from '@app/b';", 'src/b.ts': "import { a } from '@app/a'; export const b = 1;" };
  assert.equal(checkRuntimeImportCycles({ files: aliased }, { aliases: { '@app/': 'src/' } }).length, 1);
  assert.equal(checkRuntimeImportCycles({ files: aliased }, {}).length, 0); // bare package not aliased -> outside graph
  // require cycle and self require
  assert.equal(checkRuntimeImportCycles({ files: { 'a.ts': "const b = require('./b');", 'b.ts': "const a = require('./a');" } }, {}).length, 1);
  assert.equal(checkRuntimeImportCycles({ files: { 'a.ts': "require('./a');" } }, {}).length, 1);
  // pure type-only back edge closes NO cycle; export type * excluded; comment decoy import ignored
  const clean = {
    'm/a.ts': "import { b } from '../p/b'; import type { C } from '../p/b'; export { type X } from '../p/b'; export type * from '../p/b';",
    'p/b.ts': "import type { A } from '../m/a'; import { type C } from '../m/c'; export { type D } from '../m/a'; export const b = 1;",
    'm/c.ts': 'export type C = number;', 'p/d.ts': 'export type D = number;',
    'm/decoy.ts': "const s = \"import './fake'\"; // import './m/a'\n/* export * from './m/a' */",
  };
  assert.deepEqual(checkRuntimeImportCycles({ files: clean }, {}), []);
  // three-node cycle reports sorted canonical string once
  const three = { 'c.ts': "import './a';", 'a.ts': "import './b';", 'b.ts': "import './c';" };
  assert.deepEqual(checkRuntimeImportCycles({ files: three }, {}), ['F-18: runtime import cycle: a.ts -> b.ts -> c.ts']);
  // default and mixed default+type-only braces runtime import
  assert.equal(checkRuntimeImportCycles({ files: { 'a.ts': "import B, { type C } from './b'; export const a = B;", 'b.ts': "import { a } from './a'; export default 1;" } }, {}).length, 1);
});

// ---------- Measured blind spot vs workspace R1-R6 on handle reads ----------

test('F-14 measured blind spot vs workspace R1-R6 scanner: handle-only foreign read is invisible to R1-R6 access/violations and caught by F-14', () => {
  const f14file = fx('F-14', 'bad').files['m/typed-foreign.ts'];
  const zoneOf = makeZoneOf({ modules: { m: { zone: 'MARKETPLACE' } } });
  const scan = scanSources({ 'm/typed-foreign.ts': f14file }, loadModels('model LabOrder {\n id String @id\n}\n'));
  assert.equal(scan.access.length, 0); // R1-R6 only sees prisma|tx|db|client|trx.<delegate>.<op>
  assert.equal(violations(scan, zoneOf, { LabOrder: 'PROVIDER' }).length, 0);
  assert.ok(checkForeignHandleAccess({ zone: 'MARKETPLACE', files: { 'm/typed-foreign.ts': f14file } }, {}).length > 0);
});

// ---------- CLI behaviour ----------

test('CLI: shadow exits 0, --enforce exits 1 on bad and 0 on good, --json deterministic, usage/IO/empty scan exit 2', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fit-ext-'));
  try {
    const mkTree = (files) => {
      const d = fs.mkdtempSync(path.join(tmp, 'tree-'));
      for (const [p, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(d, p)), { recursive: true }); fs.writeFileSync(path.join(d, p), t); }
      return d;
    };
    const writeJ = (name, obj) => { const p = path.join(tmp, name); fs.writeFileSync(p, JSON.stringify(obj)); return p; };
    const run = (...a) => spawnSync('node', [CLI, ...a], { encoding: 'utf8' });

    // F-14 with --zone
    const f14bad = mkTree(fx('F-14', 'bad').files); const f14good = mkTree(fx('F-14', 'good').files);
    assert.equal(run('F-14', f14bad, '--zone', 'MARKETPLACE').status, 0);
    assert.equal(run('F-14', f14bad, '--zone', 'MARKETPLACE', '--enforce').status, 1);
    assert.equal(run('F-14', f14good, '--zone', 'MARKETPLACE', '--enforce').status, 0);
    const j1 = JSON.parse(run('F-14', f14bad, '--zone', 'MARKETPLACE', '--json').stdout);
    const j2 = JSON.parse(run('F-14', f14bad, '--zone', 'MARKETPLACE', '--json').stdout);
    assert.equal(j1.id, 'F-14'); assert.equal(j1.status, 'fail'); assert.ok(j1.value > 0);
    assert.deepEqual(j1.offenders, j2.offenders);

    // F-16 via registry params (no --params override needed)
    const f16bad = mkTree(fx('F-16', 'bad').files); const f16good = mkTree(fx('F-16', 'good').files);
    assert.equal(run('F-16', f16bad, '--enforce').status, 1);
    assert.equal(run('F-16', f16good, '--enforce').status, 0);

    // F-17 with --classification and --ownership
    const f17 = fx('F-17', 'bad');
    const f17tree = mkTree(f17.files);
    const clsFile = writeJ('cls.json', f17.classification);
    const ownFile = writeJ('own.json', f17.ownership);
    assert.equal(run('F-17', f17tree, '--classification', clsFile, '--ownership', ownFile).status, 0);
    assert.equal(run('F-17', f17tree, '--classification', clsFile, '--ownership', ownFile, '--enforce').status, 1);

    // F-18 simple files
    const f18bad = mkTree(fx('F-18', 'bad').files); const f18good = mkTree(fx('F-18', 'good').files);
    assert.equal(run('F-18', f18bad, '--enforce').status, 1);
    assert.equal(run('F-18', f18good, '--enforce').status, 0);

    // exit 2 cases
    assert.equal(run('F-99', f18good).status, 2); // unknown id
    assert.equal(run('F-18', path.join(tmp, 'does-not-exist')).status, 2); // missing dir IO
    assert.equal(run('F-18', mkTree({})).status, 2); // empty scan fails closed
    assert.equal(run('F-17', mkTree({ 'm/a.ts': 'prisma.invoice.create({});' }), '--zone', 'MARKETPLACE', '--enforce').status, 2); // missing ownership map
    assert.equal(run('F-18', f18good, '--bogus-flag').status, 2); // unknown arg
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
