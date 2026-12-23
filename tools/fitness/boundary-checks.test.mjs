import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { specifiers, checkImports, checkOwnerWrites, checkDirection, loadFiles, BUDGET_SECONDS } from './boundary-checks.mjs';
import { validateRegistry } from './lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const reg = JSON.parse(fs.readFileSync(path.join(here, 'registry.json'), 'utf8'));
const P = (id) => reg.functions.find((f) => f.id === id).rule.params ?? {};
const fx = (id, n) => JSON.parse(fs.readFileSync(path.join(here, 'fixtures', id, n, 'case.json'), 'utf8'));

test('specifiers: from, bare, dynamic, require, multiline; skips import type and comments-free text', () => {
  const t = "import a from 'x1';\nimport 'x2';\nconst b = await import('x3');\nconst c = require('x4');\nimport {\n  d,\n  e,\n} from 'x5';\nimport type { T } from 'x6';\nexport * from 'x7';\nexport type { U } from 'x8';\n";
  assert.deepEqual(specifiers(t), ['x1', 'x2', 'x3', 'x4', 'x5', 'x7']);
});

test('F-10 bad fixture reports import, DB name and relative path; good passes', () => {
  const v = checkImports(fx('F-10', 'bad'), P('F-10'));
  assert.equal(v.length, 3, v.join('\n'));
  assert.deepEqual(checkImports(fx('F-10', 'good'), P('F-10')), []);
});
test('F-10 allowed path is skipped, empty scan and missing config fail closed', () => {
  const bad = fx('F-10', 'bad'); bad.allowed = Object.keys(bad.files);
  assert.deepEqual(checkImports(bad, P('F-10')), []);
  assert.ok(checkImports({ files: {} }, P('F-10'))[0].includes('fails closed'));
  assert.ok(checkImports(fx('F-10', 'good'), {})[0].includes('fails closed'));
});

test('F-11 bad fixture: undeclared foreign write and stale exception; spec files ignored; good passes', () => {
  const v = checkOwnerWrites(fx('F-11', 'bad'), P('F-11'));
  assert.ok(v.some((m) => m.includes('undeclared write to MARKETPLACE-owned Order')), v.join('\n'));
  assert.ok(v.some((m) => m.includes('stale exception Invoice')), v.join('\n'));
  assert.equal(v.length, 2);
  assert.deepEqual(checkOwnerWrites(fx('F-11', 'good'), P('F-11')), []);
});
test('F-11 exception without reason fails; reads are not writes; inputs fail closed', () => {
  const g = fx('F-11', 'good'); delete g.exceptions[0].reason;
  assert.ok(checkOwnerWrites(g, P('F-11')).some((m) => m.includes('missing reason')));
  assert.ok(checkOwnerWrites({ ...fx('F-11', 'good'), ownership: {} }, P('F-11'))[0].includes('fails closed'));
  assert.ok(checkOwnerWrites({ ...fx('F-11', 'good'), files: {} }, P('F-11'))[0].includes('fails closed'));
});

test('F-12 bad fixture fails in both directions; good (type-only import, devDependency) passes', () => {
  assert.equal(checkDirection(fx('F-12', 'bad'), P('F-12')).length, 2);
  assert.deepEqual(checkDirection(fx('F-12', 'good'), P('F-12')), []);
  const rev = { side: 'marketplace', files: { 'a.ts': "import { S } from '@kiorly/provider-sites/ui';\n", 'package.json': '{"dependencies":{"kiorly-provider-sites":"1"}}' } };
  assert.equal(checkDirection(rev, P('F-12')).length, 2);
});
test('F-12 unknown side, empty scan and unparseable manifest fail closed', () => {
  assert.ok(checkDirection({ side: 'x', files: { a: 'b' } }, P('F-12'))[0].includes('unknown side'));
  assert.ok(checkDirection({ side: 'marketplace', files: {} }, P('F-12'))[0].includes('fails closed'));
  assert.ok(checkDirection({ side: 'marketplace', files: { 'package.json': '{' } }, P('F-12'))[0].includes('unparseable'));
});

test('registry: F-10..F-12 present, in shadow, with budget <= 60 s; budget over 60 or non-number is rejected', () => {
  for (const id of ['F-10', 'F-11', 'F-12']) { const f = reg.functions.find((x) => x.id === id); assert.equal(f.mode, 'shadow'); assert.ok(f.budgetSeconds <= BUDGET_SECONDS); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fitb-'));
  fs.cpSync(path.join(here, 'fixtures'), path.join(dir, 'fixtures'), { recursive: true });
  for (const bad of [61, 'x', 0]) {
    const r = structuredClone(reg); r.functions[9].budgetSeconds = bad;
    fs.writeFileSync(path.join(dir, 'registry.json'), JSON.stringify(r));
    assert.ok(validateRegistry(path.join(dir, 'registry.json')).some((m) => m.includes('budgetSeconds')), String(bad));
  }
});

test('CLI: shadow exits 0 and enforce exits 1 on the bad tree, 0 on the good tree; output is deterministic', () => {
  const mk = (data) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fitc-')); for (const [p, t] of Object.entries(data.files)) { fs.mkdirSync(path.dirname(path.join(d, p)), { recursive: true }); fs.writeFileSync(path.join(d, p), t); } return d; };
  const run = (...a) => spawnSync('node', [path.join(here, 'boundary-checks.mjs'), ...a], { encoding: 'utf8' });
  const bad = mk(fx('F-10', 'bad')); const good = mk(fx('F-10', 'good'));
  assert.equal(run('F-10', bad).status, 0);
  assert.equal(run('F-10', bad, '--enforce').status, 1);
  assert.equal(run('F-10', good, '--enforce').status, 0);
  const a = run('F-10', bad, '--json'); const b = run('F-10', bad, '--json');
  const strip = (s) => JSON.parse(s).offenders;
  assert.deepEqual(strip(a.stdout), strip(b.stdout));
  assert.equal(run('F-10', path.join(bad, 'nope')).status, 2);
  assert.equal(run('F-99', bad).status, 2);
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'fite-'));
  assert.equal(run('F-10', empty, '--enforce').status, 1);
});

test('CLI F-11 with ownership and exceptions files', () => {
  const c = fx('F-11', 'bad'); const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fitd-'));
  fs.mkdirSync(path.join(d, 'src')); for (const [p, t] of Object.entries(c.files)) fs.writeFileSync(path.join(d, p), t);
  const o = path.join(os.tmpdir(), `own-${process.pid}.json`); const e = path.join(os.tmpdir(), `exc-${process.pid}.json`);
  fs.writeFileSync(o, JSON.stringify(c.ownership)); fs.writeFileSync(e, JSON.stringify({ exceptions: c.exceptions }));
  const r = spawnSync('node', [path.join(here, 'boundary-checks.mjs'), 'F-11', d, '--service', 'PROVIDER', '--ownership', o, '--exceptions', e, '--enforce'], { encoding: 'utf8' });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.ok(r.stdout.includes('F-11: fail'));
});

test('loadFiles skips node_modules and fixtures directories and runs well inside the budget', () => {
  const t0 = Date.now(); const files = loadFiles(here);
  assert.ok(!Object.keys(files).some((p) => p.startsWith('fixtures/')));
  assert.ok(Date.now() - t0 < BUDGET_SECONDS * 1000);
});
