#!/usr/bin/env node
/**
 * DS-1 separation failure-drill specs + synthetic runner for launch gates G06-G13.
 *
 * HONESTY RULE (binding, V20): a drill is PASS only from a real AWS TEST run with a recorded
 * evidence artifact (HTTP/event level, synthetic data only). Until the two-service stack and the
 * ports exist on TEST, every drill is BLOCKED with the exact blocker. The runner never turns a
 * missing prerequisite into a pass and never treats a mock-only observation as evidence.
 *
 * Usage:
 *   node runner.mjs --check    validate all specs (exit 0 only if every spec is valid)
 *   node runner.mjs --status   print the gate status table
 *   node runner.mjs --plan     print each drill's precondition/injected failure/expected/cleanup
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SPEC_DIR = path.join(HERE, 'specs');
export const GATES = ['G06', 'G07', 'G08', 'G09', 'G10', 'G11', 'G12', 'G13'];
export const REQUIRED_FIELDS = ['gate', 'title', 'status', 'precondition', 'injectedFailure', 'expectedBehaviour', 'evidenceArtifact', 'cleanup'];
export const ALLOWED_STATUS = ['BLOCKED', 'NOT_RUN', 'PASS', 'FAIL'];

/** Load every spec from the specs directory. */
export function loadSpecs(dir = SPEC_DIR) {
  return readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(path.join(dir, f), 'utf8')));
}

/** Structural validation of one drill spec. Returns an array of error strings (empty = valid). */
export function validateSpec(spec) {
  const errors = [];
  for (const k of REQUIRED_FIELDS) if (!(k in spec)) errors.push(`${spec.gate ?? '?'}: missing field ${k}`);
  if (spec.status && !ALLOWED_STATUS.includes(spec.status)) errors.push(`${spec.gate}: bad status ${spec.status}`);
  if (spec.status === 'BLOCKED' && !spec.blocker) errors.push(`${spec.gate}: BLOCKED without an exact blocker`);
  if (spec.status === 'PASS' && !spec.evidenceUri) errors.push(`${spec.gate}: PASS without an evidenceUri (honesty rule)`);
  if (!Array.isArray(spec.precondition) || spec.precondition.length === 0) errors.push(`${spec.gate}: precondition must be a non-empty list`);
  if (!Array.isArray(spec.expectedBehaviour) || spec.expectedBehaviour.length === 0) errors.push(`${spec.gate}: expectedBehaviour must be a non-empty list`);
  if (!Array.isArray(spec.cleanup) || spec.cleanup.length === 0) errors.push(`${spec.gate}: cleanup must be a non-empty list`);
  return errors;
}

/**
 * Honesty gate: may this spec be reported as PASS?
 * Only when its own evidence artifact exists and is a real TEST run (kind REAL_TEST, not mockOnly).
 */
export function mayReportPass(spec, evidence) {
  if (!evidence) return false;
  return evidence.kind === 'REAL_TEST' && evidence.mockOnly !== true && typeof evidence.artifact === 'string' && evidence.artifact.length > 0;
}

/** Summarise specs: counts per status + invalid list + which gates are covered. */
export function summarize(specs) {
  const counts = { BLOCKED: 0, NOT_RUN: 0, PASS: 0, FAIL: 0 };
  const invalid = [];
  for (const s of specs) {
    if (ALLOWED_STATUS.includes(s.status)) counts[s.status] += 1;
    invalid.push(...validateSpec(s));
  }
  const covered = specs.map((s) => s.gate).sort().join(',');
  return { total: specs.length, counts, invalid, covered, allGatesCovered: covered === GATES.join(',') };
}

function main(argv) {
  const specs = loadSpecs();
  const sum = summarize(specs);
  const mode = argv[2] ?? '--status';
  if (mode === '--check') {
    if (sum.invalid.length) { console.error(sum.invalid.join('\n')); process.exit(1); }
    console.log(`separation-drills: ${sum.total} specs valid; gates ${sum.covered}; status ${JSON.stringify(sum.counts)}`);
    process.exit(0);
  }
  if (mode === '--plan') {
    for (const s of specs) {
      console.log(`\n${s.gate} — ${s.title} [${s.status}]`);
      if (s.blocker) console.log(`  BLOCKER: ${s.blocker}`);
      console.log(`  pre: ${s.precondition.join(' | ')}`);
      console.log(`  inject: ${s.injectedFailure}`);
      console.log(`  expect: ${s.expectedBehaviour.join(' | ')}`);
      console.log(`  cleanup: ${s.cleanup.join(' | ')}`);
      console.log(`  artifact: ${s.evidenceArtifact}`);
    }
    process.exit(0);
  }
  for (const s of specs) console.log(`${s.gate}  ${s.status.padEnd(7)}  ${s.title}`);
  console.log(`\n${sum.total} drills: ${JSON.stringify(sum.counts)} — honesty: PASS only from a real AWS TEST evidence artifact`);
  process.exit(sum.invalid.length ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv);
