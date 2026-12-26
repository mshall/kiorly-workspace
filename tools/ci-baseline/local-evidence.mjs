// LOCAL_CI_BY_DECISION: explicit, time-boxed local-evidence mode of the CI baseline checker. NOT a hosted-CI equivalent, never the default.
// Active only when BOTH hold: the repo is in LOCAL_CI_BY_DECISION (requirements.mjs) AND `--local-evidence <preflight evidence json>` is passed.
// It replaces ONLY the hosted-workflow checks in LOCAL_REPLACES with checks over a local evidence record for the exact commit.
// CB-08, CB-14, CB-20, CB-21 (NON_EXEMPTIBLE) are never mapped; CB-01 stays governed by PRIVATE_BY_DECISION. Fail closed on anything missing or odd.
import { EXEMPT_APPROVERS, MAX_EXEMPTION_DAYS, NON_EXEMPTIBLE } from './requirements.mjs';

export const LOCAL_CI_BANNER = 'LOCAL_CI_BY_DECISION: not a hosted-CI equivalent';
export const INVALID_EVIDENCE = Symbol('invalid-local-evidence');

// Mapping table: requirement -> list of groups; every group needs at least one of its checkIds present and valid (all present ones must pass).
// checkIds are the `checkId` field of the local preflight step records (lower-case slug of the step name).
export const LOCAL_STEP_MAP = {
  'CB-02': { what: 'full local suite on the exact commit (replaces the changes job)', groups: [['unit-tests']] },
  'CB-03': { what: 'full local suite on the exact commit (replaces the PR workflow)', groups: [['unit-tests']] },
  'CB-09': { what: 'scheduled local scan record', groups: [['scheduled-local-scan']] },
  'CB-10': { what: 'dependency licences + licence inventory test + dependency audit', groups: [['dependency-licenses'], ['dependency-audit'], ['unit-tests']] },
  'CB-11': { what: 'forbidden-words step', groups: [['forbidden-words']] },
  'CB-12': { what: 'dup-watch + fitness/boundary tests', groups: [['dup-watch'], ['unit-tests']] },
};
export const LOCAL_REPLACES = Object.keys(LOCAL_STEP_MAP);
// Hard guard: the mapping table can never touch a non-exemptible requirement.
for (const id of NON_EXEMPTIBLE) if (id in LOCAL_STEP_MAP) throw new Error(`LOCAL_STEP_MAP must not map ${id}`);

const HEX40 = /^[0-9a-f]{40}$/; const HEX64 = /^[0-9a-f]{64}$/;

export function validateDecision(e, now) {
  if (!e || typeof e !== 'object') return 'no registry entry';
  if (typeof e.reason !== 'string' || e.reason.trim().length < 20) return 'reason needs at least 20 characters';
  if (!e.owner) return 'owner missing';
  if (!EXEMPT_APPROVERS.includes(e.approvedBy)) return `approvedBy must be ${EXEMPT_APPROVERS.join(' or ')}`;
  const exp = Date.parse(e.expires);
  if (Number.isNaN(exp)) return 'expires must be an ISO date';
  if (exp < now) return 'expired';
  if (exp - now > MAX_EXEMPTION_DAYS * 86400000) return `expires more than ${MAX_EXEMPTION_DAYS} days ahead`;
  return null;
}

function stepProblem(step, head) {
  if (!step || typeof step !== 'object') return 'step is not an object';
  if (step.status !== 'PASS') return `status ${step.status ?? 'missing'}`;
  if (step.exitCode !== 0) return `exitCode ${step.exitCode ?? 'missing'}`;
  if (step.sha !== head) return 'sha does not equal repo HEAD';
  if (step.treeClean !== true) return 'treeClean is not true';
  if (typeof step.outputSha256 !== 'string' || !HEX64.test(step.outputSha256)) return 'outputSha256 missing or malformed';
  if (typeof step.command !== 'string' || !step.command.trim()) return 'command missing';
  if (!('toolVersion' in step) || !(step.toolVersion === null || typeof step.toolVersion === 'string')) return 'toolVersion missing';
  if (/^gitleaks/.test(step.checkId) && !step.toolVersion) return 'toolVersion required for gitleaks steps';
  if (typeof step.startedAt !== 'string' || Number.isNaN(Date.parse(step.startedAt))) return 'startedAt missing or invalid';
  return null;
}

/** Returns { applies, errors[], results{ id: {status, detail} } }. Pure. */
export function evaluateLocalMode({ repo, registry, evidence, headSha, treeDirty, now }) {
  const out = { applies: false, errors: [], results: {} };
  const entry = Object.hasOwn(registry, repo) ? registry[repo] : undefined;
  if (!entry) { out.errors.push(`${repo} is not in LOCAL_CI_BY_DECISION: --local-evidence is refused (hosted checks stay in force)`); return out; }
  const bad = validateDecision(entry, now);
  if (bad) { out.errors.push(`LOCAL_CI_BY_DECISION entry for ${repo}: ${bad}`); return out; }
  out.applies = true;
  const fail = (m) => { for (const id of LOCAL_REPLACES) out.results[id] = { status: 'FAIL', detail: `LOCAL_CI_BY_DECISION (not hosted CI): ${m}` }; return out; };
  if (evidence === INVALID_EVIDENCE || !evidence || typeof evidence !== 'object' || Array.isArray(evidence)) return fail('local evidence file is missing, unreadable or not a JSON object');
  if (!HEX40.test(headSha ?? '')) return fail('cannot determine the repository HEAD commit');
  if (treeDirty !== false) return fail(treeDirty ? 'working tree is dirty (uncommitted or untracked changes)' : 'working tree state unknown');
  if (evidence.sha !== headSha) return fail(`evidence record is for ${String(evidence.sha).slice(0, 12)}, repository HEAD is ${headSha.slice(0, 12)}`);
  if (evidence.treeClean !== true) return fail('evidence record treeClean is not true');
  if (!Array.isArray(evidence.steps)) return fail('evidence record has no steps array');
  for (const id of LOCAL_REPLACES) {
    const m = LOCAL_STEP_MAP[id]; const problems = [];
    for (const group of m.groups) {
      const found = evidence.steps.filter((s) => group.includes(s?.checkId));
      if (found.length === 0) { problems.push(`no step ${group.join(' | ')}`); continue; }
      if (found.length > 1) { problems.push(`duplicate step ${group.join(' | ')}`); continue; }
      const p = stepProblem(found[0], headSha); if (p) problems.push(`${found[0].checkId}: ${p}`);
    }
    out.results[id] = problems.length
      ? { status: 'FAIL', detail: `LOCAL_CI_BY_DECISION (not hosted CI): ${m.what}: ${problems.join('; ')}` }
      : { status: 'PASS', detail: `LOCAL_CI_BY_DECISION (not hosted CI): ${m.what}: ${m.groups.flat().join(', ')} PASS at ${headSha.slice(0, 12)} (decision by ${entry.approvedBy}, expires ${entry.expires})` };
  }
  return out;
}
