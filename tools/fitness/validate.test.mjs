import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateRegistry, EVALUATORS } from './lib.mjs';

// Extended F-14..F-18 unit and CLI suite also runs here so ci-library-selftest's explicit `node --test` list executes it without editing a workflow.
import './extended-boundaries.test.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const real = JSON.parse(fs.readFileSync(path.join(here, 'registry.json'), 'utf8'));

// Build a throwaway registry dir with a copy of fixtures so each test mutates only its own copy.
function sandbox(mutate) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fit-'));
  fs.cpSync(path.join(here, 'fixtures'), path.join(dir, 'fixtures'), { recursive: true });
  const reg = structuredClone(real);
  mutate?.(reg, dir);
  const file = path.join(dir, 'registry.json');
  fs.writeFileSync(file, JSON.stringify(reg));
  return { dir, file };
}
const errs = (mutate) => validateRegistry(sandbox(mutate).file);

test('committed registry is valid and holds F-01..F-18', () => {
  assert.deepEqual(validateRegistry(path.join(here, 'registry.json')), []);
  assert.deepEqual(real.functions.map((f) => f.id), ['F-01', 'F-02', 'F-03', 'F-04', 'F-05', 'F-06', 'F-07', 'F-08', 'F-09', 'F-10', 'F-11', 'F-12', 'F-13', 'F-14', 'F-15', 'F-16', 'F-17', 'F-18']);
});

test('every rule kind used has a bad fixture that fails and a good fixture that passes', () => {
  for (const f of real.functions) {
    const bad = JSON.parse(fs.readFileSync(path.join(here, f.negativeFixture, 'bad/case.json'), 'utf8'));
    const good = JSON.parse(fs.readFileSync(path.join(here, f.negativeFixture, 'good/case.json'), 'utf8'));
    assert.ok(EVALUATORS[f.rule.kind](bad, f.rule.params ?? {}).length > 0, `${f.id} bad`);
    assert.equal(EVALUATORS[f.rule.kind](good, f.rule.params ?? {}).length, 0, `${f.id} good`);
  }
});

for (const k of ['rule', 'dataSource', 'baseline', 'negativeFixture', 'runner', 'mode', 'owner', 'name']) {
  test(`missing ${k} is rejected`, () => {
    const e = errs((r) => { delete r.functions[0][k]; });
    assert.ok(e.some((m) => m.startsWith('F-01') && m.includes(k === 'name' ? 'name' : k)), e.join('\n'));
  });
}

test('invalid mode is rejected', () => assert.ok(errs((r) => { r.functions[0].mode = 'warn'; }).some((m) => m.includes('mode must be'))));
test('unknown rule kind is rejected', () => assert.ok(errs((r) => { r.functions[0].rule.kind = 'vibes'; }).some((m) => m.includes('known kind'))));
test('duplicate id is rejected', () => assert.ok(errs((r) => { r.functions[1].id = 'F-01'; }).some((m) => m.includes('duplicate id'))));
test('null baseline without reason is rejected', () => assert.ok(errs((r) => { r.functions[3].baseline = { value: null }; }).some((m) => m.includes('needs a reason'))));
test('baseline value without evidence label is rejected', () => assert.ok(errs((r) => { delete r.functions[0].baseline.label; }).some((m) => m.includes('evidence label'))));
test('enforce with null baseline is rejected', () => assert.ok(errs((r) => { r.functions[3].mode = 'enforce'; }).some((m) => m.includes('enforce needs'))));
test('bad dataSource status is rejected', () => assert.ok(errs((r) => { r.functions[0].dataSource[0].status = 'MAYBE'; }).some((m) => m.includes('dataSource'))));
test('missing runner job is rejected', () => assert.ok(errs((r) => { delete r.functions[0].runner.job; }).some((m) => m.includes('runner needs'))));

test('nonexistent negative fixture is rejected', () => {
  assert.ok(errs((r) => { r.functions[0].negativeFixture = 'fixtures/nope'; }).some((m) => m.includes('does not exist')));
});
test('negative fixture that does not fail the rule is rejected', () => {
  const { dir, file } = sandbox();
  fs.writeFileSync(path.join(dir, 'fixtures/F-01/bad/case.json'), JSON.stringify({ edges: [['a', 'b']] }));
  assert.ok(validateRegistry(file).some((m) => m.includes('does not make the rule fail')));
});
test('good fixture that fails the rule is rejected', () => {
  const { dir, file } = sandbox();
  fs.copyFileSync(path.join(dir, 'fixtures/F-01/bad/case.json'), path.join(dir, 'fixtures/F-01/good/case.json'));
  assert.ok(validateRegistry(file).some((m) => m.includes('good fixture must pass')));
});
test('fixture path escaping the registry dir is rejected', () => {
  assert.ok(errs((r) => { r.functions[0].negativeFixture = '../outside'; }).some((m) => m.includes('escapes')));
});
test('empty registry and unreadable file fail closed', () => {
  const { file } = sandbox((r) => { r.functions = []; });
  assert.ok(validateRegistry(file).length > 0);
  assert.ok(validateRegistry('/nonexistent/registry.json').length > 0);
});
test('empty scans fail closed in evaluators', () => {
  assert.ok(EVALUATORS['forbidden-pattern']({ files: {} }, { pattern: 'x' }).length > 0);
  assert.ok(EVALUATORS['set-equal']({}).length > 0);
  assert.ok(EVALUATORS['required-field']({ items: [] }, { fields: ['a'] }).length > 0);
});
test('cycle evaluator honours the allowed baseline and self loops', () => {
  assert.equal(EVALUATORS['no-cycle']({ edges: [['a', 'b'], ['b', 'a']], allowed: [['b', 'a']] }).length, 0);
  assert.equal(EVALUATORS['no-cycle']({ edges: [['a', 'a']] }).length, 1);
});
