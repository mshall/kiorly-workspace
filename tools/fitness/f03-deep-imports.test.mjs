import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { countDeepImports, compare, DEFAULT_BASELINE } from './f03-deep-imports.mjs';
import { validateRegistry } from './lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const OK = path.join(here, 'fixtures/f03-tree/ok');
const GROWN = path.join(here, 'fixtures/f03-tree/grown');
const CLI = path.join(here, 'f03-deep-imports.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'f03-'));
const baseline = path.join(tmp, 'b.json');
fs.writeFileSync(baseline, JSON.stringify({ entryPoints: ['core', 'pay', 'comms', 'identity'], consumers: { fx: { total: 5, verified: true } } }));
const run = (dir, ...extra) => spawnSync(process.execPath, [CLI, dir, '--consumer', 'fx', '--baseline', baseline, ...extra], { encoding: 'utf8' });

test('counts deep imports, ignores entry points, strings and non-import mentions', () => {
  const r = countDeepImports(OK);
  assert.equal(r.total, 5); assert.equal(r.distinctSubpaths, 4); assert.equal(r.top20[0].subpath, 'common/errors'); assert.equal(r.top20[0].count, 2);
});

test('skips node_modules and dist', () => {
  const d = fs.mkdtempSync(path.join(tmp, 'skip-'));
  for (const n of ['node_modules/x', 'dist']) { fs.mkdirSync(path.join(d, n), { recursive: true }); fs.writeFileSync(path.join(d, n, 'i.ts'), "import a from '@kiorly/platform/x';"); }
  fs.writeFileSync(path.join(d, 'real.ts'), "import a from '@kiorly/platform/x';");
  assert.equal(countDeepImports(d).total, 1);
});

test('top 20 is capped and sorted by count', () => {
  const d = fs.mkdtempSync(path.join(tmp, 'top-'));
  fs.writeFileSync(path.join(d, 'a.ts'), Array.from({ length: 30 }, (_, i) => `import a from '@kiorly/platform/m${i}';`).join('\n') + "\nimport b from '@kiorly/platform/m7';\n");
  const r = countDeepImports(d);
  assert.equal(r.top20.length, 20); assert.equal(r.top20[0].subpath, 'm7'); assert.equal(r.distinctSubpaths, 30);
});

test('compare reports same, shrunk, growth and error', () => {
  assert.equal(compare({ total: 5 }, { total: 5 }).status, 'same');
  assert.equal(compare({ total: 4 }, { total: 5 }).status, 'shrunk');
  assert.equal(compare({ total: 6 }, { total: 5 }).status, 'growth');
  assert.equal(compare({ total: 6 }, undefined).status, 'error');
});

test('NEGATIVE FIXTURE: growth is detected, shadow exits 0, enforce exits 1', () => {
  const shadow = run(GROWN);
  assert.equal(shadow.status, 0); assert.match(shadow.stdout, /growth \(\+2\)/); assert.match(shadow.stdout, /new\/deep\/file/);
  const enforce = run(GROWN, '--enforce');
  assert.equal(enforce.status, 1); assert.match(enforce.stdout, /growth/);
});

test('no growth: enforce exits 0', () => {
  const r = run(OK, '--enforce');
  assert.equal(r.status, 0); assert.match(r.stdout, /same/);
});

test('--json output is parseable', () => {
  const j = JSON.parse(run(GROWN, '--json').stdout);
  assert.equal(j.total, 7); assert.equal(j.status, 'growth'); assert.equal(j.mode, 'shadow');
});

test('bad usage, missing path and unknown consumer exit 2 (never a silent 0 in enforce)', () => {
  assert.equal(spawnSync(process.execPath, [CLI], { encoding: 'utf8' }).status, 2);
  assert.equal(run(path.join(tmp, 'nope'), '--enforce').status, 2);
  assert.equal(spawnSync(process.execPath, [CLI, OK, '--consumer', 'zzz', '--baseline', baseline, '--enforce'], { encoding: 'utf8' }).status, 2);
});

test('committed baseline holds the MEASURED numbers and verified flag', () => {
  const b = JSON.parse(fs.readFileSync(DEFAULT_BASELINE, 'utf8'));
  assert.equal(b.consumers.marketplace.total, 1968); assert.equal(b.consumers.provider.total, 808);
  for (const c of Object.values(b.consumers)) assert.equal(c.verified, true);
});

test('registry F-03 references the checker and the validator stays green', () => {
  const reg = JSON.parse(fs.readFileSync(path.join(here, 'registry.json'), 'utf8'));
  const f3 = reg.functions.find((f) => f.id === 'F-03');
  assert.ok(f3.dataSource.some((d) => d.path.includes('f03-deep-imports.mjs') && d.status === 'EXISTS'));
  assert.deepEqual(validateRegistry(path.join(here, 'registry.json')), []);
});
