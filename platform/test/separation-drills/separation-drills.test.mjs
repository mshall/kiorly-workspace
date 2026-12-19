import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSpecs, validateSpec, summarize, mayReportPass, GATES } from './runner.mjs';

const specs = loadSpecs();

test('DS-1: every gate G06-G13 has exactly one drill spec', () => {
  const gates = specs.map((s) => s.gate).sort();
  assert.deepEqual(gates, GATES);
});

test('DS-1: every spec is structurally valid (required fields, lists, blocker for BLOCKED)', () => {
  const invalid = specs.flatMap((s) => validateSpec(s));
  assert.deepEqual(invalid, []);
});

test('DS-1 honesty: no drill is currently PASS; every blocked drill names an exact blocker', () => {
  for (const s of specs) {
    assert.notEqual(s.status, 'PASS', `${s.gate} must not be PASS without TEST evidence`);
    assert.ok(s.status === 'BLOCKED' || s.status === 'NOT_RUN', `${s.gate} status ${s.status}`);
    assert.ok(typeof s.blocker === 'string' && s.blocker.length > 20, `${s.gate} needs an exact blocker`);
    assert.equal(s.evidenceUri, undefined, `${s.gate} must not carry an evidenceUri until a real run exists`);
  }
});

test('DS-1: summary reflects 8 drills, 0 PASS, all gates covered', () => {
  const sum = summarize(specs);
  assert.equal(sum.total, 8);
  assert.equal(sum.counts.PASS, 0);
  assert.equal(sum.counts.BLOCKED, 8);
  assert.equal(sum.allGatesCovered, true);
});

test('DS-1 honesty gate: a mock-only observation never counts as PASS evidence', () => {
  assert.equal(mayReportPass(specs[0], null), false);
  assert.equal(mayReportPass(specs[0], { kind: 'MOCK', artifact: 'x' }), false);
  assert.equal(mayReportPass(specs[0], { kind: 'REAL_TEST', mockOnly: true, artifact: 'x' }), false);
  assert.equal(mayReportPass(specs[0], { kind: 'REAL_TEST', mockOnly: false, artifact: 'x' }), true);
});

test('DS-1: every drill states precondition, injected failure, expected behaviour, evidence artifact and cleanup', () => {
  for (const s of specs) {
    assert.ok(s.precondition.length >= 3, `${s.gate} precondition`);
    assert.ok(s.injectedFailure.length > 20, `${s.gate} injectedFailure`);
    assert.ok(s.expectedBehaviour.length >= 2, `${s.gate} expectedBehaviour`);
    assert.ok(s.evidenceArtifact.includes(s.gate), `${s.gate} evidenceArtifact`);
    assert.ok(s.cleanup.length >= 1, `${s.gate} cleanup`);
  }
});
