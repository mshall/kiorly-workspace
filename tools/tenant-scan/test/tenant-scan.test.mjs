import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { classifyArgs, compare, dirSource, gitSource, scan, scanSource, tenantModels, DEFAULT_TENANT_FIELDS } from '../tenant-scan.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const FIX = path.join(here, '..', 'fixtures');
const CLI = path.join(here, '..', 'tenant-scan.mjs');
const models = () => tenantModels(fs.readFileSync(path.join(FIX, 'prisma/schema.prisma'), 'utf8'));
const kinds = (code) => scanSource(code, models()).map((h) => h.kind);

test('tenant-keyed models are read from the schema (column maps and table names kept, plain models skipped)', () => {
  const m = models();
  assert.deepEqual([...m.keys()].sort(), ['booking', 'visit']);
  assert.equal(m.get('booking').table, 'bookings');
  assert.ok(m.get('booking').columns.includes('organization_id'));
});

test('positive: a scoped query is not reported (where, create data, nested relation filter)', () => {
  assert.deepEqual(kinds('prisma.booking.findMany({ where: { organizationId, status: 1 } })'), ['scoped']);
  assert.deepEqual(kinds('prisma.booking.create({ data: { organizationId: o, status: 1 } })'), ['scoped']);
  assert.deepEqual(kinds('prisma.visit.findMany({ where: { booking: { is: { organizationId: o } } } })'), ['scoped']);
  assert.deepEqual(kinds('tx.booking.updateMany({ where: { OR: [{ organizationId: a }, { organizationId: b }] }, data: {} })'), ['scoped']);
});

test('negative: unscoped queries are reported (no where, id only, select of the tenant field is not a predicate, create without tenant)', () => {
  assert.deepEqual(kinds('prisma.booking.findMany()'), ['unscoped']);
  assert.deepEqual(kinds('prisma.booking.findUnique({ where: { id } })'), ['unscoped']);
  assert.deepEqual(kinds('prisma.booking.findMany({ where: { id }, select: { organizationId: true } })'), ['unscoped']);
  assert.deepEqual(kinds('prisma.booking.create({ data: { status: 1 } })'), ['unscoped']);
  assert.deepEqual(kinds('prisma.visit.findMany({ where: { booking: { is: { status: 1 } } } })'), ['unscoped']);
});

test('indirect: a variable, a helper call or a spread cannot be read statically', () => {
  assert.deepEqual(kinds('prisma.booking.findMany({ where })'), ['indirect']);
  assert.deepEqual(kinds('prisma.booking.findMany({ where: scope(ctx) })'), ['indirect']);
  assert.deepEqual(kinds('prisma.booking.findMany({ where: { ...base, status: 1 } })'), ['indirect']);
  assert.deepEqual(kinds('prisma.booking.findMany(args)'), ['indirect']);
});

test('raw SQL on a tenant-keyed table without a tenant column is reported; with the mapped column or on another table it is not', () => {
  assert.deepEqual(kinds("prisma.$queryRaw`SELECT id FROM bookings WHERE status = 1`"), ['raw']);
  assert.deepEqual(kinds("prisma.$executeRawUnsafe('UPDATE visits SET x = 1')"), ['raw']);
  assert.deepEqual(kinds("prisma.$queryRaw`SELECT id FROM bookings WHERE organization_id = ${o}`"), []);
  assert.deepEqual(kinds("prisma.$queryRaw`SELECT 1 FROM countries`"), []);
});

test('lexer: strings, comments and template literals containing braces do not confuse the scan', () => {
  assert.deepEqual(kinds("prisma.booking.findMany({ where: { status: '}{', organizationId } /* ) */ })"), ['scoped']);
  assert.deepEqual(kinds('prisma.booking.findMany({ where: { note: `${a}}` } })'), ['unscoped']);
});

test('classifyArgs: empty argument is unscoped for reads', () => {
  assert.equal(classifyArgs('', 'findMany', DEFAULT_TENANT_FIELDS), 'unscoped');
});

test('fixture tree: counts per module, spec files excluded', () => {
  const r = scan(dirSource(FIX));
  assert.equal(r.tenantKeyedModels, 2);
  assert.equal(r.scoped, 4);
  assert.deepEqual({ unscoped: r.unscoped, indirect: r.indirect, raw: r.raw, total: r.total }, { unscoped: 6, indirect: 2, raw: 2, total: 10 });
  assert.deepEqual(r.byModule, { booking: { unscoped: 5, indirect: 2, raw: 0 }, pay: { unscoped: 1, indirect: 0, raw: 2 } });
});

test('compare is shrink-only: total or any module above the baseline is growth', () => {
  const r = scan(dirSource(FIX));
  const same = { total: 10, byModule: r.byModule };
  assert.equal(compare(r, same).status, 'same');
  assert.equal(compare(r, { total: 12, byModule: r.byModule }).status, 'shrunk');
  assert.equal(compare(r, { total: 9, byModule: r.byModule }).status, 'growth');
  const moved = compare(r, { total: 10, byModule: { booking: { unscoped: 5, indirect: 2, raw: 0 }, pay: { unscoped: 0, indirect: 0, raw: 2 } } });
  assert.equal(moved.status, 'growth'); assert.deepEqual(moved.grownModules, [{ module: 'pay', baseline: 2, now: 3 }]);
  assert.equal(compare(r, undefined).status, 'error');
});

test('git source reads blobs of a ref without a checkout and gives the same counts', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tenant-scan-'));
  try {
    fs.cpSync(FIX, tmp, { recursive: true });
    const g = (...a) => execFileSync('git', ['-C', tmp, '-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { encoding: 'utf8' });
    g('init', '-q'); g('add', '.'); g('commit', '-q', '-m', 'x');
    const src = gitSource(tmp, 'HEAD'); assert.match(src.ref, /^[0-9a-f]{40}$/);
    assert.equal(scan(src).total, scan(dirSource(FIX)).total);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('CLI: shadow exits 0 on growth, --enforce exits 1 on growth and 0 at or below the baseline, never writes', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tenant-scan-bl-'));
  try {
    const bl = path.join(tmp, 'b.json'); const r = scan(dirSource(FIX));
    const write = (total) => fs.writeFileSync(bl, JSON.stringify({ schema: 1, consumers: { t: { total, byModule: r.byModule } } }));
    const run = (...a) => spawnSync(process.execPath, [CLI, FIX, '--consumer', 't', '--baseline', bl, ...a], { encoding: 'utf8' });
    write(9); assert.equal(run().status, 0); assert.equal(run('--enforce').status, 1);
    write(10); assert.equal(run('--enforce').status, 0);
    write(11); assert.equal(run('--enforce').status, 0); assert.match(run().stdout, /shrunk/);
    assert.equal(spawnSync(process.execPath, [CLI], { encoding: 'utf8' }).status, 2);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
