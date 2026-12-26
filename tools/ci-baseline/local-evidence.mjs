// LOCAL_CI_BY_DECISION: explicit, time-boxed local-evidence mode of the CI baseline checker. NOT a hosted-CI equivalent, never the default.
// Active only when BOTH hold: the repo is in LOCAL_CI_BY_DECISION (requirements.mjs) AND `--local-evidence <preflight evidence json>` is passed.
// It replaces ONLY the hosted-workflow checks in LOCAL_REPLACES with checks over a local evidence record for the exact commit.
// CB-08, CB-14, CB-20, CB-21 (NON_EXEMPTIBLE) are never mapped; CB-01 stays governed by PRIVATE_BY_DECISION. Fail closed on anything missing or odd.
// Two-phase protocol (see README): phase 1 = the preflight writes the record WITHOUT a checker step and never touches it again;
// phase 2 = this checker reads it, writes CHECKER_<sha>.json and a verdict file next to it. No self-reference, no mutation of phase 1.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { EXEMPT_APPROVERS, MAX_EXEMPTION_DAYS, NON_EXEMPTIBLE } from './requirements.mjs';

export const LOCAL_CI_BANNER = 'LOCAL_CI_BY_DECISION: not a hosted-CI equivalent';
export const INVALID_EVIDENCE = Symbol('invalid-local-evidence');
export const PASS_LOCAL = 'PASS-LOCAL';
export const CHECKER_STEP = 'ci-baseline-checker'; // the checker's own step: must NOT be in a phase-1 record
export const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;
export const MAX_EVIDENCE_AGE_MS = 7 * 86400000;
export const EVIDENCE_SCHEMA = 2;
export const ALLOWED_TOP_FIELDS = ['schema', 'sha', 'treeClean', 'screensChangedByRun', 'createdAt', 'result', 'steps', 'testCounts', 'skipReport', 'tools', 'hashes', 'evidenceSha256'];

export const sha256 = (data) => createHash('sha256').update(data).digest('hex');
/** Slug of a preflight step name (same rule the preflight uses for `checkId`). */
export const slugOf = (name) => String(name).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
/** Digest of a whole record: SHA-256 of its JSON without the digest field itself (same rule as the preflight writer). */
export const recordDigest = (record) => { const { evidenceSha256: _omit, ...rest } = record; return sha256(JSON.stringify(rest)); };

// Generic steps every local record must contain (all PASS) for the full-suite requirements CB-02/CB-03. Slugs come from the real preflight
// step names (fixtures/local-evidence/step-names.json + a drift test). Further steps in a record must also be PASS; a registry entry may add `requiredSteps`.
export const LOCAL_REQUIRED_STEPS = ['file-list', 'file-size-caps', 'forbidden-words', 'secret-patterns', 'dependency-licenses', 'no-package-imports-under-src',
  'unit-tests', 'git-hooks-installed', 'public-safety-scan', 'gitleaks-tree', 'gitleaks-history-with-baseline', 'dup-watch', 'dependency-audit'];

// Mapping table: requirement -> `full` (every step of the record plus LOCAL_REQUIRED_STEPS) and/or groups (each group needs exactly one valid step of its checkIds).
export const LOCAL_STEP_MAP = {
  'CB-02': { what: 'every required preflight step PASS for the exact commit and the record covers the full step list (replaces the changes job; structural intent is NOT verified)', full: true, groups: [] },
  'CB-03': { what: 'every required preflight step PASS for the exact commit and the record covers the full step list (replaces the PR workflow; concurrency intent is NOT verified)', full: true, groups: [] },
  'CB-09': { what: 'scheduled local scan record', groups: [['scheduled-local-scan']] },
  'CB-10': { what: 'dependency licences + licence inventory test + dependency audit', groups: [['dependency-licenses'], ['dependency-audit'], ['unit-tests']] },
  'CB-11': { what: 'forbidden-words step', groups: [['forbidden-words']] },
  'CB-12': { what: 'dup-watch + import boundary step + fitness/boundary tests', groups: [['dup-watch'], ['no-package-imports-under-src'], ['unit-tests']] },
};
export const LOCAL_REPLACES = Object.keys(LOCAL_STEP_MAP);
// Hard guard: the mapping table can never touch a non-exemptible requirement.
for (const id of NON_EXEMPTIBLE) if (id in LOCAL_STEP_MAP) throw new Error(`LOCAL_STEP_MAP must not map ${id}`);
// expectedResidue (founder decision, per repo) may name only the ids in RESIDUE_ALLOWED.
export const RESIDUE_ALLOWED = ['CB-08', 'CB-14', 'CB-20', 'CB-09']; // first registration: the non-exemptible hosted checks plus CB-09 until a scan producer exists. CB-21 can never be residue.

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
  if (e.expectedResidue !== undefined && !(Array.isArray(e.expectedResidue) && e.expectedResidue.every((id) => RESIDUE_ALLOWED.includes(id)))) return `expectedResidue must list requirement ids from: ${RESIDUE_ALLOWED.join(', ')}`;
  if (e.requiredSteps !== undefined && !(Array.isArray(e.requiredSteps) && e.requiredSteps.every((s) => typeof s === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)))) return 'requiredSteps must be a list of checkId slugs';
  return null;
}

/** The only trusted evidence location: <root>/<repo>/PREFLIGHT_<sha>.json. `root` is injectable in code and tests only, never by env or CLI. */
export const defaultEvidenceRoot = () => path.join(os.userInfo().homedir, '.kiorly-evidence'); // passwd entry, not $HOME
export function loadEvidenceFile(file, { repo, root = defaultEvidenceRoot(), prefix = 'PREFLIGHT' } = {}) {
  const bad = (reason) => ({ ok: false, reason });
  try {
    if (typeof file !== 'string' || !file) return bad('no evidence path');
    if (!/^[\w.-]+$/.test(repo ?? '') || repo === '.' || repo === '..') return bad('invalid repo name for the evidence directory');
    const dir = fs.realpathSync(path.join(root, repo));
    if (fs.lstatSync(file).isSymbolicLink()) return bad('evidence path is a symlink');
    const real = fs.realpathSync(file);
    const rel = path.relative(dir, real);
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel) || rel.includes(path.sep)) return bad(`evidence file must be directly inside ${path.join(root, repo)}`);
    const m = new RegExp(`^${prefix}_([0-9a-f]{40})\\.json$`).exec(path.basename(real));
    if (!m) return bad(`evidence file name must be ${prefix}_<40-hex sha>.json`);
    const stat = fs.statSync(real);
    if (!stat.isFile()) return bad('evidence path is not a regular file');
    if (stat.size > MAX_EVIDENCE_BYTES) return bad(`evidence file larger than ${MAX_EVIDENCE_BYTES} bytes`);
    const bytes = fs.readFileSync(real);
    let evidence; try { evidence = JSON.parse(bytes.toString('utf8')); } catch { return bad('evidence file is not valid JSON'); }
    if (evidence?.sha !== m[1]) return bad('file name sha does not equal the record sha');
    return { ok: true, evidence, file: real, dir, fileSha256: sha256(bytes), sha: m[1] };
  } catch (e) { return bad(`evidence file unreadable (${e.code ?? 'error'})`); }
}

function stepProblem(step, head) {
  if (!step || typeof step !== 'object') return 'step is not an object';
  if (step.status !== 'PASS') return `status ${step.status ?? 'missing'}`;
  if (step.exitCode !== 0) return `exitCode ${step.exitCode ?? 'missing'}`;
  if (step.sha !== head) return 'sha does not equal repo HEAD';
  if (step.treeClean !== true) return 'treeClean is not true';
  if (typeof step.checkId !== 'string' || !step.checkId) return 'checkId missing';
  if (typeof step.outputSha256 !== 'string' || !HEX64.test(step.outputSha256)) return 'outputSha256 missing or malformed';
  if (typeof step.command !== 'string' || !step.command.trim()) return 'command missing';
  if (!('toolVersion' in step) || !(step.toolVersion === null || typeof step.toolVersion === 'string')) return 'toolVersion missing';
  if (/^gitleaks/.test(step.checkId) && !step.toolVersion) return 'toolVersion required for gitleaks steps';
  if (typeof step.startedAt !== 'string' || Number.isNaN(Date.parse(step.startedAt))) return 'startedAt missing or invalid';
  return null;
}

/** Returns { applies, errors[], results{ id: {status, detail, source:'local'} } }. Pure. */
export function evaluateLocalMode({ repo, registry, evidence, evidenceError = null, headSha, treeDirty, now }) {
  const out = { applies: false, errors: [], results: {}, entry: null };
  const entry = Object.hasOwn(registry, repo) ? registry[repo] : undefined;
  if (!entry) { out.errors.push(`${repo} is not in LOCAL_CI_BY_DECISION: --local-evidence is refused (hosted checks stay in force)`); return out; }
  const bad = validateDecision(entry, now);
  if (bad) { out.errors.push(`LOCAL_CI_BY_DECISION entry for ${repo}: ${bad}`); return out; }
  out.applies = true; out.entry = entry;
  const fail = (m) => { for (const id of LOCAL_REPLACES) out.results[id] = { status: 'FAIL', source: 'local', detail: `LOCAL_CI_BY_DECISION (not hosted CI): ${m}` }; return out; };
  if (evidence === INVALID_EVIDENCE || !evidence || typeof evidence !== 'object' || Array.isArray(evidence)) return fail(`local evidence is missing, unreadable or not accepted${evidenceError ? ` (${evidenceError})` : ''}`);
  if (!HEX40.test(headSha ?? '')) return fail('cannot determine the repository HEAD commit');
  if (treeDirty !== false) return fail(treeDirty ? 'working tree is dirty (uncommitted or untracked changes)' : 'working tree state unknown');
  const unknown = Object.keys(evidence).filter((k) => !ALLOWED_TOP_FIELDS.includes(k));
  if (unknown.length) return fail(`evidence record has unknown top-level field(s): ${unknown.slice(0, 3).join(', ')}`);
  if (evidence.schema !== EVIDENCE_SCHEMA) return fail(`evidence schema must be ${EVIDENCE_SCHEMA}`);
  if (typeof evidence.evidenceSha256 !== 'string' || !HEX64.test(evidence.evidenceSha256)) return fail('evidence record has no evidenceSha256');
  if (recordDigest(evidence) !== evidence.evidenceSha256) return fail('evidenceSha256 does not match the record content (record altered after writing)');
  if (evidence.sha !== headSha) return fail(`evidence record is for ${String(evidence.sha).slice(0, 12)}, repository HEAD is ${headSha.slice(0, 12)}`);
  if (evidence.treeClean !== true) return fail('evidence record treeClean is not true');
  const created = Date.parse(evidence.createdAt);
  if (Number.isNaN(created)) return fail('evidence createdAt missing or invalid');
  if (created > now + 5 * 60000) return fail('evidence createdAt is in the future');
  if (now - created > MAX_EVIDENCE_AGE_MS) return fail(`evidence record older than ${MAX_EVIDENCE_AGE_MS / 86400000} days`);
  if (!Array.isArray(evidence.steps)) return fail('evidence record has no steps array');
  if (evidence.steps.some((s) => s?.checkId === CHECKER_STEP)) return fail(`phase-1 record must not contain a ${CHECKER_STEP} step (no self-reference; the checker runs as phase 2)`);
  const steps = evidence.steps;
  const required = [...new Set([...LOCAL_REQUIRED_STEPS, ...(entry.requiredSteps ?? [])])];
  const fullProblems = [];
  for (const s of steps) { const p = stepProblem(s, headSha); if (p) fullProblems.push(`${s?.checkId ?? '?'}: ${p}`); }
  const ids = steps.map((s) => s?.checkId);
  for (const r of required) if (!ids.includes(r)) fullProblems.push(`required step ${r} missing`);
  for (const r of new Set(ids)) if (ids.filter((x) => x === r).length > 1) fullProblems.push(`duplicate step ${r}`);
  for (const id of LOCAL_REPLACES) {
    const m = LOCAL_STEP_MAP[id]; const problems = m.full ? [...fullProblems] : [];
    for (const group of m.groups) {
      const found = steps.filter((s) => group.includes(s?.checkId));
      if (found.length === 0) { problems.push(`no step ${group.join(' | ')}`); continue; }
      if (found.length > 1) { problems.push(`duplicate step ${group.join(' | ')}`); continue; }
      const p = stepProblem(found[0], headSha); if (p) problems.push(`${found[0].checkId}: ${p}`);
    }
    out.results[id] = problems.length
      ? { status: 'FAIL', source: 'local', detail: `LOCAL_CI_BY_DECISION (not hosted CI): ${m.what}: ${problems.slice(0, 6).join('; ')}` }
      : { status: PASS_LOCAL, source: 'local', detail: `LOCAL_CI_BY_DECISION (not hosted CI): ${m.what}: PASS at ${headSha.slice(0, 12)} (decision by ${entry.approvedBy}, expires ${entry.expires})` };
  }
  return out;
}

/** Pure verdict derivation from per-requirement statuses; used both when writing and when verifying (so a verdict cannot say more than its CHECKER file supports). */
export function deriveVerdict({ results, residue, errors }) {
  const failing = results.filter((r) => r.status === 'FAIL').map((r) => r.id);
  const unverified = results.filter((r) => r.status === 'UNVERIFIED').map((r) => r.id);
  const unexpected = failing.filter((id) => !residue.includes(id));
  const verdict = errors === 0 && failing.length === 0 ? 'LOCAL_ONLY_PASS' : errors === 0 && unexpected.length === 0 ? 'LOCAL_ONLY_ACCEPTED_RESIDUE' : 'FAIL';
  return { verdict, failingIds: failing, unexpectedFailures: unexpected, unverifiedIds: unverified };
}
const seal = (body) => ({ ...body, verdictSha256: sha256(JSON.stringify(body)) });
export const checkerSummary = (result, entry) => ({ results: result.results.map((r) => ({ id: r.id, status: r.status })), expectedResidue: entry?.expectedResidue ?? [], errors: result.exemptionErrors.length + (result.localCi?.errors.length ?? 0) });

/** Phase 2 verdict. phase1 and checker file hashes are inside the hashed body. */
export function buildVerdict({ repo, headSha, result, entry, loaded, checkerFileSha256, checkerFileName, now }) {
  const sum = checkerSummary(result, entry);
  const d = deriveVerdict({ results: sum.results, residue: sum.expectedResidue, errors: sum.errors });
  return seal({ schema: 1, kind: 'ci-baseline-local-verdict', notice: LOCAL_CI_BANNER, repo, sha: headSha, verdict: d.verdict, failingIds: d.failingIds, unverifiedIds: d.unverifiedIds, expectedResidue: sum.expectedResidue, unexpectedFailures: d.unexpectedFailures, errors: sum.errors,
    phase1: { file: path.basename(loaded.file), fileSha256: loaded.fileSha256, evidenceSha256: loaded.evidence.evidenceSha256 }, checker: { file: checkerFileName, fileSha256: checkerFileSha256 }, createdAt: new Date(now).toISOString() });
}
/** FAIL verdict written when the mode applies but the evidence could not be loaded, so an older verdict for the same commit cannot survive. */
export function buildFailVerdict({ repo, headSha, reason, now }) {
  return seal({ schema: 1, kind: 'ci-baseline-local-verdict', notice: LOCAL_CI_BANNER, repo, sha: headSha, verdict: 'FAIL', failingIds: [], unverifiedIds: [], expectedResidue: [], unexpectedFailures: [], errors: 1, reason: String(reason).slice(0, 200), phase1: null, checker: null, createdAt: new Date(now).toISOString() });
}

/**
 * Re-verifies a phase-2 verdict. Returns { ok, verdict, problems[] }. Uses only files, the checkout state and the in-code registry.
 * An unkeyed hash is forgeable by anyone who can write the evidence directory and recompute every hash by hand: this protects against accidents,
 * stale or partly edited artefacts and a verdict that claims more than its CHECKER file supports, NOT against a malicious local writer.
 */
export function verifyVerdict({ file, repo, headSha, treeDirty, now, root = defaultEvidenceRoot(), registry }) {
  const problems = []; const P = (m) => problems.push(m);
  const v = loadEvidenceFile(file, { repo, root, prefix: 'VERDICT' });
  if (!v.ok) return { ok: false, verdict: null, problems: [v.reason] };
  const vd = v.evidence;
  if (vd.kind !== 'ci-baseline-local-verdict' || vd.schema !== 1) P('not a schema 1 verdict file');
  const { verdictSha256, ...body } = vd;
  if (sha256(JSON.stringify(body)) !== verdictSha256) P('verdictSha256 does not match the verdict content');
  if (vd.repo !== repo) P('verdict is for another repo');
  if (!HEX40.test(headSha ?? '')) P('cannot determine the repository HEAD commit'); else if (vd.sha !== headSha) P(`verdict is for ${String(vd.sha).slice(0, 12)}, repository HEAD is ${headSha.slice(0, 12)}`);
  if (treeDirty !== false) P('working tree is dirty or unknown');
  const t = Date.parse(vd.createdAt);
  if (Number.isNaN(t) || t > now + 5 * 60000) P('verdict createdAt invalid or in the future'); else if (now - t > MAX_EVIDENCE_AGE_MS) P(`verdict older than ${MAX_EVIDENCE_AGE_MS / 86400000} days`);
  if (!['LOCAL_ONLY_PASS', 'LOCAL_ONLY_ACCEPTED_RESIDUE', 'FAIL'].includes(vd.verdict)) P('unknown verdict value');
  if (vd.verdict === 'FAIL' && vd.phase1 === null) return { ok: problems.length === 0, verdict: vd.verdict, problems }; // stub FAIL verdict: nothing further to prove
  if (vd.phase1 === null || vd.checker === null) { P('verdict lacks phase1/checker references'); return { ok: false, verdict: vd.verdict, problems }; }
  const entry = registry && Object.hasOwn(registry, repo) ? registry[repo] : undefined;
  if (!entry) P(`${repo} is not in LOCAL_CI_BY_DECISION`); else { const bad = validateDecision(entry, now); if (bad) P(`decision no longer valid: ${bad}`); }
  const read = (name, prefix) => loadEvidenceFile(path.join(v.dir, name), { repo, root, prefix });
  const c = read(`CHECKER_${vd.sha}.json`, 'CHECKER');
  const ph = read(`PREFLIGHT_${vd.sha}.json`, 'PREFLIGHT');
  if (!c.ok) P(`CHECKER file: ${c.reason}`); else {
    if (c.fileSha256 !== vd.checker?.fileSha256) P('CHECKER file hash does not match the verdict');
    const ck = c.evidence;
    if (ck.kind !== 'ci-baseline-local-checker-run' || ck.repo !== repo) P('CHECKER file is not a checker run for this repo');
    if (ck.evidenceFileSha256 !== vd.phase1?.fileSha256 || ck.evidenceSha256 !== vd.phase1?.evidenceSha256) P('CHECKER file does not reference the same phase-1 record as the verdict');
    if (!Array.isArray(ck.results) || !Array.isArray(ck.expectedResidue) || typeof ck.errors !== 'number') P('CHECKER file lacks results/expectedResidue/errors');
    else {
      const d = deriveVerdict({ results: ck.results, residue: ck.expectedResidue, errors: ck.errors });
      for (const k of ['verdict', 'failingIds', 'unexpectedFailures', 'unverifiedIds']) if (JSON.stringify(d[k]) !== JSON.stringify(vd[k])) P(`verdict ${k} is not what the CHECKER file supports`);
      if (JSON.stringify(ck.expectedResidue) !== JSON.stringify(vd.expectedResidue) || ck.errors !== vd.errors) P('verdict residue/errors differ from the CHECKER file');
      if (entry && JSON.stringify(ck.expectedResidue) !== JSON.stringify(entry.expectedResidue ?? [])) P('expectedResidue differs from the current registry entry');
    }
  }
  if (!ph.ok) P(`phase-1 file: ${ph.reason}`); else {
    if (ph.fileSha256 !== vd.phase1?.fileSha256) P('phase-1 file hash no longer matches the verdict (record changed after phase 2)');
    if (recordDigest(ph.evidence) !== ph.evidence.evidenceSha256 || ph.evidence.evidenceSha256 !== vd.phase1?.evidenceSha256) P('phase-1 evidenceSha256 mismatch');
    const created = Date.parse(ph.evidence.createdAt);
    if (Number.isNaN(created) || now - created > MAX_EVIDENCE_AGE_MS) P('phase-1 record too old or undated');
  }
  return { ok: problems.length === 0, verdict: vd.verdict, problems };
}
