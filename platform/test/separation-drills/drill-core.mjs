/**
 * DS-Q3b — shared core for the config-driven G07 / G12 / G13 separation drill specs.
 *
 * HONESTY RULE (binding): a drill is PASS only from a real AWS TEST run with a recorded evidence
 * artifact (kind REAL_TEST, mockOnly !== true), all required checks ok, skipped empty, and the
 * coordinator records the gate row. A DRY_RUN never claims PASS and never probes TEST; it only
 * evaluates the trigger + prerequisite registry and records every unmet id as BLOCKED.
 *
 * The scripts never inject: no docker/SSM/ssh/process execution, no container stop/start, no flag
 * or config change. Operator-owned observations are supplied via --observations for --record; the
 * script validates them against the configured expectations.
 *
 * Exit codes: 0 = record PASS candidate; 3 = completed, not PASS; 2 = BLOCKED / refused / config
 * error; 1 = usage error.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { preflight, fetchBuildId, parseBuildId } from './test-preflight.mjs';
import {
  GATE_KINDS, Q3B_GATES, TRIGGER_ANNOUNCEMENT, evaluatePrerequisites, evaluateTrigger,
} from './drill-gating.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, '../../..');
export const DEFAULT_EVIDENCE_DIR = path.join(REPO_ROOT, '_docs/separation-drills/evidence');
export const ALLOWED_BUILD_ID_ORIGIN = 'https://admin.test.kiorly.com';
export const ALLOWED_BUILD_ID_URL = `${ALLOWED_BUILD_ID_ORIGIN}/build-id.json`;
export const MODES = ['dry-run', 'record'];
export const EXPECTED_TABLE_ROOT = path.join(REPO_ROOT, '_docs/separation-drills/expected');
export { GATE_KINDS, TRIGGER_ANNOUNCEMENT, evaluateTrigger };

const ALLOWED_STEP_KINDS = ['http', 'operator', 'observability', 'release', 'contract', 'identity'];
const ALLOWED_BODY_MATCH = ['any', 'non-empty', 'non-empty-error', 'shape', 'baseline-match'];
const ALLOWED_STATUS_CLASSES = ['2xx', '4xx', '5xx', 'unavailable'];
const REQUIRED_PHASES = {
  G07: ['baseline', 'outage', 'restore'],
  G12: ['baseline', 'outage', 'recovery'],
  G13: ['preflight', 'deploy-order-provider-first', 'deploy-order-marketplace-first', 'rollback-provider', 'rollback-marketplace', 'restore-known-good'],
};
const G13_IDENTITY_FIELDS = ['sha', 'buildId', 'imageDigest', 'tag', 'timestamp', 'healthReadiness', 'smoke', 'rollback'];

export class ConfigError extends Error {
  constructor(errors) {
    super(Array.isArray(errors) ? errors.join('; ') : String(errors));
    this.name = 'ConfigError';
    this.errors = Array.isArray(errors) ? errors : [String(errors)];
  }
}

/** ISO-8601 UTC without milliseconds (e.g. 2026-12-22T16:20:00Z). */
export function utc(date = new Date()) {
  return new Date(date).toISOString().replace(/\.\d{3}Z$/, 'Z');
}
/** Compact UTC stamp used in artifact names (e.g. 20261222T162000Z). */
export function compactUtc(date = new Date()) {
  return utc(date).replace(/[-:]/g, '');
}
export function isAllowedBuildIdUrl(url) {
  try {
    const u = new URL(url);
    return u.origin === ALLOWED_BUILD_ID_ORIGIN && u.pathname === '/build-id.json' && u.username === '' && u.password === '';
  } catch {
    return false;
  }
}
/** Repo-relative POSIX path when the file is inside the repo; absolute otherwise. */
export function artifactPathFor(abs, repoRoot = REPO_ROOT) {
  const rel = path.relative(repoRoot, abs);
  if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) return rel.split(path.sep).join('/');
  return abs;
}

/**
 * Resolve --out. Dry-run only writes files whose name contains "dryrun" inside the repo and never
 * targets GNN-<utc>.json. Record defaults to _docs/separation-drills/evidence/GNN-<utc>.json.
 */
export function resolveOutPath({ gate, mode, outArg = null, finishedAt = new Date(), cwd = process.cwd(), repoRoot = REPO_ROOT }) {
  if (!Q3B_GATES.includes(gate)) throw new ConfigError([`unknown Q3b gate ${JSON.stringify(gate)}`]);
  if (mode === 'dry-run') {
    if (!outArg) return null;
    const abs = path.isAbsolute(outArg) ? path.normalize(outArg) : path.resolve(cwd, outArg);
    if (!abs.startsWith(repoRoot + path.sep)) throw new ConfigError([`dry-run --out must resolve inside the repository (${repoRoot})`]);
    if (!/dry[-_]?run/i.test(path.basename(abs))) {
      throw new ConfigError([`dry-run --out filename must contain "dryrun" (e.g. ${gate}-dryrun-YYYY-MM-DD.json); dry-run never writes a ${gate}-<utc>.json evidence artifact`]);
    }
    return abs;
  }
  if (mode === 'record') {
    const abs = outArg
      ? (path.isAbsolute(outArg) ? path.normalize(outArg) : path.resolve(cwd, outArg))
      : path.join(repoRoot, '_docs/separation-drills/evidence', `${gate}-${compactUtc(finishedAt)}.json`);
    if (!abs.startsWith(repoRoot + path.sep)) throw new ConfigError([`record --out must resolve inside the repository (${repoRoot})`]);
    return abs;
  }
  throw new ConfigError([`unknown mode ${JSON.stringify(mode)}`]);
}

/** Write the artifact once; never overwrites an existing file (flag wx). Returns the repo-relative path. */
export function writeEvidence(absPath, evidence, repoRoot = REPO_ROOT) {
  mkdirSync(path.dirname(absPath), { recursive: true });
  try {
    writeFileSync(absPath, `${JSON.stringify(evidence, null, 2)}\n`, { flag: 'wx' });
  } catch (e) {
    if (e && e.code === 'EEXIST') throw new Error(`refusing to overwrite existing artifact: ${artifactPathFor(absPath, repoRoot)}`);
    throw e;
  }
  return artifactPathFor(absPath, repoRoot);
}

/* ------------------------------------------------------------------ config validation */

/** Structural + gate-specific validation. Returns a list of error strings (empty = valid). */
export function validateConfig(config, { gate } = {}) {
  const errors = [];
  if (!config || typeof config !== 'object' || Array.isArray(config)) return ['config must be a JSON object'];
  const g = gate ?? config.gate;
  if (!Q3B_GATES.includes(g)) errors.push(`gate must be one of ${Q3B_GATES.join(', ')}`);
  if (config.gate !== g) errors.push(`gate must be "${g}"`);
  if (config.configVersion !== 1) errors.push('configVersion must be 1');
  if (config.drillKind !== GATE_KINDS[g]) errors.push(`drillKind must be "${GATE_KINDS[g]}"`);
  if (typeof config.title !== 'string' || !config.title.trim()) errors.push('title must be a non-empty string');
  if (config.environment !== 'AWS TEST') errors.push('environment must be "AWS TEST"');
  if (config.buildIdUrl !== undefined && !isAllowedBuildIdUrl(config.buildIdUrl)) {
    errors.push(`buildIdUrl must be ${ALLOWED_BUILD_ID_URL} (AWS TEST only), got ${JSON.stringify(config.buildIdUrl)}`);
  }
  if (config.timeoutMs !== undefined && (!Number.isInteger(config.timeoutMs) || config.timeoutMs < 1000 || config.timeoutMs > 120000)) {
    errors.push('timeoutMs must be an integer between 1000 and 120000');
  }
  if (config.baseUrl !== undefined) {
    try {
      const u = new URL(config.baseUrl);
      if (u.protocol !== 'https:' || !(u.hostname === 'api.test.kiorly.com' || u.hostname.endsWith('.test.kiorly.com'))) {
        errors.push(`baseUrl must be an https://*.test.kiorly.com TEST origin, got ${JSON.stringify(config.baseUrl)}`);
      }
    } catch { errors.push(`baseUrl is not a valid URL: ${JSON.stringify(config.baseUrl)}`); }
  }

  // --- trigger ---
  const tr = config.trigger;
  if (!tr || typeof tr !== 'object' || Array.isArray(tr)) errors.push('trigger must be an object');
  else {
    if (typeof tr.announcement !== 'string' || !tr.announcement.includes('SEPARATION VERIFIED')) errors.push('trigger.announcement must be the SEPARATION VERIFIED on TEST | evidence announcement');
    if (typeof tr.posted !== 'boolean') errors.push('trigger.posted must be a boolean');
    if (tr.reference !== null && tr.reference !== undefined && typeof tr.reference !== 'string') errors.push('trigger.reference must be a string or null');
  }
  const triggerEval = evaluateTrigger(tr);

  // --- scope lock / window ---
  const sl = config.scopeLock;
  if (!sl || typeof sl !== 'object' || Array.isArray(sl)) errors.push('scopeLock must be an object');
  else {
    if (typeof sl.confirmed !== 'boolean') errors.push('scopeLock.confirmed must be a boolean');
    if (sl.mailboxRef !== null && sl.mailboxRef !== undefined && typeof sl.mailboxRef !== 'string') errors.push('scopeLock.mailboxRef must be a string or null');
    if (!sl.window || typeof sl.window !== 'object') errors.push('scopeLock.window must be an object {startUtc,endUtc,approvedBy}');
    else for (const k of ['startUtc', 'endUtc', 'approvedBy']) if (!(k in sl.window)) errors.push(`scopeLock.window.${k} missing`);
  }

  // --- prerequisite registry ---
  const prereqIds = new Set();
  let triggerPrereqs = 0;
  if (!Array.isArray(config.prerequisites) || config.prerequisites.length === 0) {
    errors.push('prerequisites must be a non-empty list');
  } else {
    config.prerequisites.forEach((p, i) => {
      const at = `prerequisites[${i}]${p && p.id ? ` (${p.id})` : ''}`;
      if (!p || typeof p !== 'object') { errors.push(`${at}: must be an object`); return; }
      if (typeof p.id !== 'string' || !new RegExp(`^${g}-P\\d+$`).test(p.id)) errors.push(`${at}: id must look like ${g}-P<n>`);
      else if (prereqIds.has(p.id)) errors.push(`${at}: duplicate id "${p.id}"`);
      else prereqIds.add(p.id);
      if (typeof p.label !== 'string' || !p.label.trim()) errors.push(`${at}: label must be non-empty`);
      if (typeof p.state !== 'string' || !p.state.trim()) errors.push(`${at}: state must be non-empty`);
      if (typeof p.met !== 'boolean') errors.push(`${at}: met must be a boolean`);
      if (typeof p.owner !== 'string' || !p.owner.trim()) errors.push(`${at}: owner must be non-empty`);
      if (p.applicable !== undefined && typeof p.applicable !== 'boolean') errors.push(`${at}: applicable must be a boolean`);
      if (p.kind === 'trigger') triggerPrereqs += 1;
      if (p.met === true && p.applicable !== false && (typeof p.evidenceRef !== 'string' || !p.evidenceRef.trim())) {
        errors.push(`${at}: met:true requires a non-empty evidenceRef (a prerequisite is met only from recorded evidence)`);
      }
      if (p.kind === 'trigger' && p.met === true && !triggerEval.met) {
        errors.push(`${at}: trigger prerequisite cannot be met:true — ${triggerEval.reason}`);
      }
    });
    if (triggerPrereqs !== 1) errors.push(`prerequisites must include exactly one kind:"trigger" prerequisite (${g}-P1); found ${triggerPrereqs}`);
    if (!prereqIds.has(`${g}-P1`)) errors.push(`prerequisites must include ${g}-P1 (the trigger prerequisite)`);
    if (prereqIds.has(`${g}-P1`)) {
      const p1 = config.prerequisites.find((p) => p.id === `${g}-P1`);
      if (p1 && p1.kind !== 'trigger') errors.push(`${g}-P1 must be the kind:"trigger" prerequisite`);
    }
  }

  // --- phases ---
  if (!Array.isArray(config.phases) || config.phases.length === 0 || config.phases.some((p) => typeof p !== 'string' || !p.trim())) {
    errors.push('phases must be a non-empty list of strings');
  } else {
    for (const need of REQUIRED_PHASES[g] ?? []) if (!config.phases.includes(need)) errors.push(`phases must include "${need}"`);
  }

  // --- steps ---
  const stepIds = new Set();
  if (!Array.isArray(config.steps) || config.steps.length === 0) errors.push('steps must be a non-empty list');
  else {
    config.steps.forEach((s, i) => {
      const at = `steps[${i}]${s && s.id ? ` (${s.id})` : ''}`;
      if (!s || typeof s !== 'object') { errors.push(`${at}: must be an object`); return; }
      if (typeof s.id !== 'string' || !s.id.trim()) errors.push(`${at}: id must be a non-empty string`);
      else if (stepIds.has(s.id)) errors.push(`${at}: duplicate id "${s.id}"`);
      else stepIds.add(s.id);
      if (typeof s.name !== 'string' || !s.name.trim()) errors.push(`${at}: name must be non-empty`);
      if (typeof s.expected !== 'string' || !s.expected.trim()) errors.push(`${at}: expected must be non-empty`);
      if (Array.isArray(config.phases) && !config.phases.includes(s.phase)) errors.push(`${at}: phase "${s.phase}" is not in phases`);
      if (!['harness', 'operator'].includes(s.actor)) errors.push(`${at}: actor must be "harness" or "operator"`);
      if (!ALLOWED_STEP_KINDS.includes(s.kind)) errors.push(`${at}: kind must be one of ${ALLOWED_STEP_KINDS.join(', ')}`);
      if (!Array.isArray(s.requires) || s.requires.length === 0) errors.push(`${at}: requires must be a non-empty list of prerequisite ids`);
      else s.requires.forEach((r) => { if (!prereqIds.has(r)) errors.push(`${at}: requires unknown prerequisite ${r}`); });
      if (typeof s.primaryPrerequisite !== 'string' || !prereqIds.has(s.primaryPrerequisite)) errors.push(`${at}: primaryPrerequisite must be a known prerequisite id`);
      else if (Array.isArray(s.requires) && !s.requires.includes(s.primaryPrerequisite)) errors.push(`${at}: primaryPrerequisite ${s.primaryPrerequisite} must be in requires`);
      if (s.conditional !== undefined && typeof s.conditional !== 'boolean') errors.push(`${at}: conditional must be a boolean`);
      if (s.expectedFields !== undefined && (typeof s.expectedFields !== 'object' || s.expectedFields === null || Array.isArray(s.expectedFields))) errors.push(`${at}: expectedFields must be an object`);
      if (s.kind === 'http') {
        if (s.method !== 'GET') errors.push(`${at}: harness http method must be GET (read-only probes only)`);
        if (typeof s.path !== 'string' || !s.path.startsWith('/') || s.path.includes('://') || s.path.startsWith('//')) errors.push(`${at}: path must be a single-origin path starting with /`);
        if (!['none', 'bearer'].includes(s.auth)) errors.push(`${at}: auth must be "none" or "bearer"`);
        if (typeof s.cacheBust !== 'boolean') errors.push(`${at}: cacheBust must be a boolean`);
        if (!(Number.isInteger(s.expectedStatus) && s.expectedStatus >= 100 && s.expectedStatus <= 599) && !ALLOWED_STATUS_CLASSES.includes(s.expectedStatus)) {
          errors.push(`${at}: expectedStatus must be an HTTP status integer or one of ${ALLOWED_STATUS_CLASSES.join(', ')}`);
        }
        if (typeof s.expectedAnswerer !== 'string' || !s.expectedAnswerer.trim()) errors.push(`${at}: expectedAnswerer must be non-empty`);
        if (s.bodyMatch !== undefined && !ALLOWED_BODY_MATCH.includes(s.bodyMatch)) errors.push(`${at}: bodyMatch must be one of ${ALLOWED_BODY_MATCH.join(', ')}`);
        if (s.bodyMatch === 'baseline-match' && (typeof s.baselineStepId !== 'string' || !s.baselineStepId)) errors.push(`${at}: bodyMatch baseline-match requires baselineStepId`);
        if (s.requireCacheMiss !== undefined && typeof s.requireCacheMiss !== 'boolean') errors.push(`${at}: requireCacheMiss must be a boolean`);
      }
    });
    // baseline references must point at an existing baseline http step
    for (const s of config.steps) {
      if (s && s.kind === 'http' && s.bodyMatch === 'baseline-match' && s.baselineStepId) {
        const base = config.steps.find((x) => x && x.id === s.baselineStepId);
        if (!base || base.kind !== 'http' || base.phase !== 'baseline') errors.push(`steps (${s.id}): baselineStepId "${s.baselineStepId}" must reference an existing baseline http step`);
      }
    }
  }

  if (g === 'G07') validateG07(config, errors);
  if (g === 'G12') validateG12(config, errors);
  if (g === 'G13') validateG13(config, errors);
  return errors;
}

function validateAttribution(config, errors, { needProvider = true } = {}) {
  const a = config.attribution;
  if (!a || typeof a !== 'object' || Array.isArray(a)) { errors.push('attribution must be an object describing the eth0 counter method'); return; }
  if (typeof a.method !== 'string' || !/eth0/i.test(a.method)) errors.push('attribution.method must describe the per-container eth0 counter method');
  if (!Array.isArray(a.containers) || a.containers.length === 0) errors.push('attribution.containers must be a non-empty list');
  if (!Number.isInteger(a.n) || a.n < 1) errors.push('attribution.n must be a positive integer');
  if (a.requireCacheMiss !== true) errors.push('attribution.requireCacheMiss must be true (cache-busted bursts must reach origin)');
  if (needProvider && (typeof a.providerContainer !== 'string' || !a.providerContainer)) errors.push('attribution.providerContainer must be named');
  if (a.quietBaselineSeconds !== undefined && (!Number.isInteger(a.quietBaselineSeconds) || a.quietBaselineSeconds < 1)) errors.push('attribution.quietBaselineSeconds must be a positive integer');
}

function validateG07(config, errors) {
  if (!Array.isArray(config.stopSet) || config.stopSet.length !== 1 || config.stopSet[0] !== 'kx-test-platform-provider-1') {
    errors.push('stopSet must be exactly ["kx-test-platform-provider-1"] (stop only the provider; never marketplace/api/caddy/DB)');
  }
  const steps = Array.isArray(config.steps) ? config.steps : [];
  const providerOnly = steps.filter((s) => s.kind === 'http' && s.phase === 'outage' && s.family === 'provider-only');
  if (!providerOnly.length) errors.push('G07 requires at least one provider-only outage http step');
  for (const s of providerOnly) {
    if (s.expectedStatus !== '5xx') errors.push(`steps (${s.id}): provider-only outage must expect honest 5xx`);
    if (s.bodyMatch !== 'non-empty-error') errors.push(`steps (${s.id}): provider-only outage must expect a non-empty error body (bodyMatch non-empty-error)`);
    if (s.expectedAnswerer !== 'none') errors.push(`steps (${s.id}): provider-only outage must expect no answerer (gateway/edge 5xx because provider Exited; marketplace fallback is FAIL)`);
  }
  const browse = steps.filter((s) => s.kind === 'http' && s.phase === 'outage' && s.family === 'marketplace-owned-browse');
  if (!browse.length) errors.push('G07 requires at least one marketplace-owned browse outage http step');
  for (const s of browse) {
    if (s.expectedStatus !== 200) errors.push(`steps (${s.id}): marketplace-owned browse during outage must expect 200`);
    if (s.expectedAnswerer !== 'marketplace') errors.push(`steps (${s.id}): marketplace-owned browse must expect the marketplace-owned container`);
  }
  if (!steps.some((s) => s.kind === 'operator' && s.phase === 'outage')) errors.push('G07 requires an operator-owned stop step in the outage phase (scripts never inject)');
  if (!steps.some((s) => s.kind === 'operator' && s.phase === 'restore')) errors.push('G07 requires an operator-owned restore step in the restore phase');
  if (!steps.some((s) => s.kind === 'observability' && /attribution/i.test(s.id) && s.phase === 'outage')) errors.push('G07 requires an eth0 attribution observation step during outage');
  validateAttribution(config, errors);
  if (!Array.isArray(config.gatedFlows) || !config.gatedFlows.some((f) => f && typeof f.gateId === 'string' && f.gateId.includes('PROVIDER_SITES_ENABLED'))) {
    errors.push('gatedFlows must record the founder-gated provider-sites flow with gateId PROVIDER_SITES_ENABLED (BLOCKED, never bypassed)');
  }
  if (!Array.isArray(config.misclassifiedRoutes) || !config.misclassifiedRoutes.some((r) => r && typeof r.request === 'string' && r.request.includes('/api/v1/bookings') && r.marketplaceBrowse === false)) {
    errors.push('misclassifiedRoutes must record that GET /api/v1/bookings?limit=1 is provider-routed, not marketplace-owned browse');
  }
}

function validateG12(config, errors) {
  if (!Array.isArray(config.stopSet) || config.stopSet.length !== 1 || config.stopSet[0] !== 'kx-test-platform-api-1') {
    errors.push('stopSet must be exactly ["kx-test-platform-api-1"] (control plane / marketplace platform-api only; never provider/DB/unrelated services)');
  }
  const steps = Array.isArray(config.steps) ? config.steps : [];
  const routedOutage = steps.filter((s) => s.kind === 'http' && s.phase === 'outage' && s.family === 'provider-routed');
  if (routedOutage.length < 2) errors.push('G12 requires provider-routed outage http steps for specialties and care-types');
  for (const s of routedOutage) {
    if (s.expectedStatus !== 200) errors.push(`steps (${s.id}): provider-routed outage must expect 200 from provider (LKG ordinary flags)`);
    if (s.expectedAnswerer !== 'provider') errors.push(`steps (${s.id}): provider-routed outage must expect answerer provider`);
    if (s.bodyMatch !== 'baseline-match') errors.push(`steps (${s.id}): provider-routed outage body must match the in-window last-known-good baseline (bodyMatch baseline-match)`);
  }
  const controlOutage = steps.find((s) => s.kind === 'http' && s.phase === 'outage' && s.family === 'control');
  if (!controlOutage) errors.push('G12 requires the control path health/ready outage step');
  else if (controlOutage.expectedStatus !== 'unavailable') errors.push('steps (health-ready--outage): control path must be expected unavailable during the control-plane outage');
  for (const need of ['lkg-observability-stale', 'launch-locked-held-off', 'recovery-refresh-fresh']) {
    if (!steps.some((s) => s.id === need)) errors.push(`G12 requires observability step "${need}"`);
  }
  for (const need of ['expired-launch-locked-off', 'managed-cold-start', 'tampered-cache-ignored']) {
    const s = steps.find((x) => x.id === need);
    if (!s) errors.push(`G12 must record the conditional check "${need}" (approved override/procedure or BLOCKED/PARTIAL — never PASS by assumption)`);
    else if (s.conditional !== true || !s.requires.includes('G12-P5')) errors.push(`steps (${need}): must be conditional and require G12-P5 (approved override/document procedure)`);
  }
  validateAttribution(config, errors);
  const fp = config.flagsPolicy;
  if (!fp || typeof fp !== 'object') errors.push('flagsPolicy must be an object');
  else {
    if (fp.unchangedRequired !== true) errors.push('flagsPolicy.unchangedRequired must be true');
    if (fp.founderGatedTouched !== false) errors.push('flagsPolicy.founderGatedTouched must be false (no flag flips)');
    if (fp.maxStaleDefaultMs !== 86400000) errors.push('flagsPolicy.maxStaleDefaultMs must be 86400000 (24 h default)');
  }
  if (!Array.isArray(config.gatedFlows) || config.gatedFlows.length === 0) errors.push('gatedFlows must record founder-gated flows as BLOCKED (never bypassed)');
  if (!Array.isArray(config.notExercised) || config.notExercised.length === 0) errors.push('notExercised must record the conditional/out-of-window checks as BLOCKED');
}

function validateG13(config, errors) {
  if (!Array.isArray(config.phases) || !config.phases.includes('rollback-provider') || !config.phases.includes('rollback-marketplace')) {
    errors.push('G13 phases must cover both rollback directions (rollback-provider, rollback-marketplace)');
    return;
  }
  const steps = Array.isArray(config.steps) ? config.steps : [];
  const inPhase = (phase) => steps.filter((s) => s.phase === phase);
  if (inPhase('deploy-order-provider-first').filter((s) => s.kind === 'release').length < 2) errors.push('G13 requires both provider-first deploy steps (provider N while marketplace N-1, then marketplace N)');
  if (inPhase('deploy-order-marketplace-first').filter((s) => s.kind === 'release').length < 2) errors.push('G13 requires both marketplace-first deploy steps (marketplace N while provider N-1, then provider N)');
  if (!inPhase('rollback-provider').some((s) => s.kind === 'release')) errors.push('G13 requires the provider rollback N->N-1 step while marketplace stays N');
  if (!inPhase('rollback-marketplace').some((s) => s.kind === 'release')) errors.push('G13 requires the marketplace rollback N->N-1 step while provider stays N');
  for (const id of ['rollback-provider-to-n-minus-1', 'rollback-marketplace-to-n-minus-1']) {
    const s = steps.find((x) => x.id === id);
    if (!s) errors.push(`G13 requires rollback step "${id}"`);
    else {
      const exp = ['unchanged', 'N-1', 'compatible', 'expand-and-contract', 'undamaged'];
      for (const token of exp) if (!s.expected.includes(token)) errors.push(`steps (${id}): expected must mention "${token}" (opposite release unchanged, N-1 healthy, contracts compatible, expand-and-contract only, synthetic data undamaged)`);
    }
  }
  if (!Array.isArray(config.identityFields)) errors.push('identityFields must list the required release identity fields');
  else for (const f of G13_IDENTITY_FIELDS) if (!config.identityFields.includes(f)) errors.push(`identityFields must include "${f}"`);
  const rm = config.releaseMatrix;
  if (!rm || typeof rm !== 'object') errors.push('releaseMatrix must describe N/N-1 deploy orders and rollbacks');
  else {
    if (!Array.isArray(rm.services) || !rm.services.includes('marketplace') || !rm.services.includes('provider')) errors.push('releaseMatrix.services must include marketplace and provider');
    if (rm.current !== 'N' || rm.previous !== 'N-1') errors.push('releaseMatrix must be N with previous N-1');
    if (!Array.isArray(rm.deployOrders) || !rm.deployOrders.includes('provider->marketplace') || !rm.deployOrders.includes('marketplace->provider')) errors.push('releaseMatrix.deployOrders must include provider->marketplace and marketplace->provider');
    if (!Array.isArray(rm.rollbacks) || rm.rollbacks.length < 2) errors.push('releaseMatrix.rollbacks must cover both single-service rollback directions');
    if (!Array.isArray(rm.workflowInputs) || !rm.workflowInputs.includes('provider_svc') || !rm.workflowInputs.includes('provider_svc_sha')) errors.push('releaseMatrix.workflowInputs must include provider_svc and provider_svc_sha');
  }
  const c = config.contracts;
  if (!c || typeof c !== 'object') errors.push('contracts must describe N/N-1 contract compatibility');
  else {
    if (!Array.isArray(c.versions) || !c.versions.includes('N') || !c.versions.includes('N-1')) errors.push('contracts.versions must include N and N-1');
    if (!Array.isArray(c.directions) || c.directions.length < 2) errors.push('contracts.directions must cover both directions (marketplace N <-> provider N-1 and marketplace N-1 <-> provider N)');
    if (c.compatibleBothDirections !== true) errors.push('contracts.compatibleBothDirections must be true');
  }
  if (!steps.some((s) => s.kind === 'contract')) errors.push('G13 requires at least one contract compatibility check step');
  if (!Array.isArray(config.gatedFlows) || !config.gatedFlows.some((f) => f && f.gateId === 'ROW_10_HELD_GATE')) errors.push('gatedFlows must record destructive schema rollback (plan row 10) as BLOCKED/held');
}

/* ------------------------------------------------------------------ pure evaluation */

/** Pure step evaluation: a step is BLOCKED by every unmet prerequisite id in blockedBy; otherwise NOT_RUN (never PASS here). */
export function evaluateSteps(config, prereqs = null) {
  const idx = prereqs ?? evaluatePrerequisites(config);
  return (config.steps ?? []).map((s) => {
    const blockedBy = s.requires.filter((id) => idx.byId.get(id)?.met !== true);
    const blocked = blockedBy.length > 0;
    return {
      ...s,
      requires: [...s.requires],
      expectedAnswerer: s.expectedAnswerer ?? null,
      blockedBy,
      status: blocked ? 'BLOCKED' : 'NOT_RUN',
      passClaimed: false,
      executed: false,
      blockedReason: blocked ? blockedBy.map((id) => `${id} ${idx.byId.get(id)?.state ?? 'UNKNOWN'}`).join(', ') : null,
      observed: null,
      checks: [],
    };
  });
}

/** Expected-status table derived from the config (the config is the single source of truth). */
export function buildExpectedTable(config) {
  const table = {
    gate: config.gate,
    title: config.title,
    drillKind: config.drillKind,
    environment: config.environment,
    status: 'PREPARED_EXPECTED_STATUS_TABLE — not evidence, no PASS; drill is BLOCKED until the trigger is posted',
    trigger: config.trigger,
    phases: config.phases,
    honesty: 'Expected-status table only. A drill is PASS only from a real AWS TEST run with a recorded REAL_TEST evidence artifact; dry-run never PASS. PASS requires all required checks ok:true, skipped empty, and the coordinator records the gate row.',
    rows: (config.steps ?? []).map((s) => ({
      id: s.id,
      phase: s.phase,
      family: s.family ?? null,
      actor: s.actor,
      kind: s.kind,
      request: s.kind === 'http' ? `${s.method} ${s.path}` : null,
      expectedStatus: s.expectedStatus ?? null,
      expectedAnswerer: s.expectedAnswerer ?? null,
      expectedBody: s.bodyMatch ?? null,
      expected: s.expected,
      primaryPrerequisite: s.primaryPrerequisite,
      requires: [...s.requires],
    })),
    gatedFlows: config.gatedFlows ?? [],
  };
  if (config.attribution) table.attribution = config.attribution;
  if (config.misclassifiedRoutes) table.misclassifiedRoutes = config.misclassifiedRoutes;
  if (config.notExercised) table.notExercised = config.notExercised;
  if (config.flagsPolicy) table.flagsPolicy = config.flagsPolicy;
  if (config.releaseMatrix) table.releaseMatrix = config.releaseMatrix;
  if (config.contracts) table.contracts = config.contracts;
  if (config.identityFields) table.identityFields = config.identityFields;
  return table;
}

/* ------------------------------------------------------------------ record-mode observation checks */

export function validateObservations(observations) {
  if (!observations || typeof observations !== 'object' || Array.isArray(observations)) return ['observations missing or not an object'];
  const errs = [];
  if (observations.kind !== 'REAL_TEST') errs.push(`observations.kind must be "REAL_TEST" (got ${JSON.stringify(observations.kind ?? null)})`);
  if (observations.mockOnly !== false) errs.push('observations.mockOnly must be false (mock/fixture-only observations never count)');
  if (observations.environment !== 'AWS TEST') errs.push('observations.environment must be "AWS TEST"');
  if (!observations.steps || typeof observations.steps !== 'object' || Array.isArray(observations.steps)) errs.push('observations.steps must be an object keyed by step id');
  return errs;
}

function matchStatus(expected, obs) {
  if (expected === 'unavailable') {
    if (typeof obs.status === 'number') return obs.status >= 400 && obs.status <= 599;
    return typeof obs.error === 'string' && /timeout|unreachable|connection|refused|reset|dns/i.test(obs.error);
  }
  const st = obs.status;
  if (typeof st !== 'number') return false;
  if (typeof expected === 'number') return st === expected;
  if (expected === '2xx') return st >= 200 && st < 300;
  if (expected === '4xx') return st >= 400 && st < 500;
  if (expected === '5xx') return st >= 500 && st < 600;
  return false;
}

export function evaluateHttpObservation(step, obs, allObs, config) {
  if (!obs || typeof obs !== 'object') return { status: 'BLOCKED', reason: `missing observation for ${step.id}`, failures: [] };
  const failures = [];
  if (!matchStatus(step.expectedStatus, obs)) failures.push(`status ${JSON.stringify(obs.status ?? obs.error ?? null)} does not match expected ${step.expectedStatus}`);
  if (step.expectedAnswerer) {
    const a = typeof obs.answerer === 'string' ? obs.answerer.toLowerCase() : '';
    if (a !== step.expectedAnswerer.toLowerCase()) failures.push(`answerer ${JSON.stringify(obs.answerer ?? null)} != expected ${step.expectedAnswerer}`);
  }
  const bm = step.bodyMatch ?? 'any';
  const bytes = Number(obs.bodyBytes);
  if (bm === 'non-empty') {
    if (!(bytes > 0)) failures.push('body is empty');
  } else if (bm === 'non-empty-error') {
    if (!(bytes > 0)) failures.push('error body is empty');
    if (obs.errorBody !== true) failures.push('body is not marked as an error body');
    if (obs.businessPayload === true) failures.push('business payload returned on honest-unavailable route');
  } else if (bm === 'shape') {
    if (!(bytes > 0)) failures.push('body is empty');
    if (obs.errorBody === true) failures.push('error body on expected-200 route');
    if (obs.businessPayload === false) failures.push('missing expected response payload');
  } else if (bm === 'baseline-match') {
    const base = allObs[step.baselineStepId];
    if (!base || typeof base.bodySha256 !== 'string' || !base.bodySha256) failures.push(`baseline observation ${step.baselineStepId} missing bodySha256`);
    else if (obs.bodySha256 !== base.bodySha256) failures.push(`bodySha256 ${JSON.stringify(obs.bodySha256 ?? null)} != baseline ${base.bodySha256}`);
    if (base && Number.isFinite(base.bodyBytes) && Number.isFinite(bytes) && bytes !== base.bodyBytes) failures.push(`bodyBytes ${bytes} != baseline ${base.bodyBytes}`);
  }
  const needCacheMiss = step.requireCacheMiss ?? (step.cacheBust === true && config.attribution?.requireCacheMiss !== false);
  if (needCacheMiss) {
    const xc = typeof obs.xCache === 'string' ? obs.xCache : '';
    if (!/miss from cloudfront/i.test(xc)) failures.push(`x-cache ${JSON.stringify(obs.xCache ?? null)} is not "Miss from cloudfront"`);
  }
  if (failures.length) return { status: 'FAIL', reason: failures.join('; '), failures };
  return { status: 'PASS', reason: 'observed status/answerer/body/cache match expectation', failures: [] };
}

export function evaluateAttestedObservation(step, obs) {
  if (!obs || typeof obs !== 'object') return { status: 'BLOCKED', reason: `missing observation for ${step.id}`, failures: [] };
  const failures = [];
  if (obs.ok !== true) failures.push(`operator observation not ok: ${obs.observed ?? 'no detail'}`);
  if (typeof obs.observed !== 'string' || !obs.observed.trim()) failures.push('observed description missing');
  if (typeof obs.evidenceRef !== 'string' || !obs.evidenceRef.trim()) failures.push('evidenceRef missing');
  if (step.expectedFields && typeof step.expectedFields === 'object') {
    for (const [field, expected] of Object.entries(step.expectedFields)) {
      const allowed = Array.isArray(expected) ? expected : [expected];
      if (!allowed.includes(obs[field])) failures.push(`${field} ${JSON.stringify(obs[field] ?? null)} not in expected ${JSON.stringify(allowed)}`);
    }
  }
  if (failures.length) return { status: 'FAIL', reason: failures.join('; '), failures };
  return { status: 'PASS', reason: obs.observed, failures: [] };
}

/* ------------------------------------------------------------------ run */

function sanitize(e) {
  const msg = e && e.message ? String(e.message) : String(e);
  return msg.replace(/Bearer\s+\S+/gi, 'Bearer [redacted]').slice(0, 240);
}

async function observeBuild(buildIdUrl, fetchImpl, now) {
  const fetchedAt = utc(now());
  try {
    const body = await fetchBuildId(buildIdUrl, fetchImpl);
    const parsed = parseBuildId(body);
    return parsed.ok
      ? { ok: true, url: buildIdUrl, fetchedAt, buildId: parsed.buildId, builtAt: parsed.builtAt, reason: 'ok' }
      : { ok: false, url: buildIdUrl, fetchedAt, reason: parsed.reason };
  } catch (e) {
    return { ok: false, url: buildIdUrl, fetchedAt, reason: `build-id fetch failed: ${sanitize(e)}` };
  }
}

/**
 * Run the configured drill. Writes nothing; the caller decides whether to persist the artifact.
 * dry-run: evaluates trigger + prerequisites; never calls probes, never injects, never PASS.
 * record: refuses (BLOCKED, no live call) until trigger + every prerequisite + scope lock + window
 *   + REAL_TEST operator observations + TEST preflight READY are present; then validates each
 *   configured expectation against the observations and can return only a PASS candidate.
 */
export async function runDrill({
  gate,
  config,
  mode = 'dry-run',
  configPath = null,
  outArg = null,
  observations = null,
  expect = null,
  fetchImpl = fetch,
  now = () => new Date(),
  cwd = process.cwd(),
  repoRoot = REPO_ROOT,
  observeBuildId = true,
} = {}) {
  if (!Q3B_GATES.includes(gate)) throw new ConfigError([`unknown Q3b gate ${JSON.stringify(gate)}`]);
  if (!MODES.includes(mode)) throw new ConfigError([`mode must be one of ${MODES.join(', ')}`]);
  const errors = validateConfig(config, { gate });
  if (errors.length) throw new ConfigError(errors);

  const buildIdUrl = config.buildIdUrl ?? ALLOWED_BUILD_ID_URL;
  const startedDate = now();
  const startedAt = utc(startedDate);
  const prereqs = evaluatePrerequisites(config);
  let steps = evaluateSteps(config, prereqs);
  let verdict;
  let passClaimed = false;
  let reasons = [];
  let executedLive = false;
  let liveGateMissing = [];
  let preflightResult = null;
  let buildBefore = null;
  let buildAfter = null;
  let expectedTableLoaded = null;

  if (mode === 'dry-run') {
    const blocked = steps.filter((s) => s.status === 'BLOCKED');
    verdict = blocked.length ? 'BLOCKED' : 'NOT_RUN';
    passClaimed = false;
    const unmetText = prereqs.blocking.map((p) => `${p.id} ${p.state}`).join('; ');
    reasons = blocked.length
      ? [
          'DRY_RUN only — every drill step is evaluated against the trigger+prerequisite registry; unmet ids make dependent steps BLOCKED; no probe call, no injection, no TEST write other than this dry-run file, NOT PASS',
          prereqs.trigger.met ? `unmet prerequisites: ${unmetText}` : `trigger not posted: ${prereqs.trigger.reason}; unmet prerequisites: ${unmetText}`,
        ]
      : ['DRY_RUN only — the trigger is posted and every prerequisite is marked met, so the steps are NOT_RUN (dry-run never probes TEST and never claims PASS); a real --record run with operator observations and gate confirmations is required'];
  } else {
    // ---- record mode: gate checks BEFORE any live call or observation evaluation ----
    const gateMissing = [];
    if (!prereqs.trigger.met) gateMissing.push(`trigger missing: ${prereqs.trigger.reason}`);
    if (prereqs.blocking.length) gateMissing.push(`unmet prerequisites: ${prereqs.blocking.map((p) => `${p.id} (${p.state})`).join(', ')}`);
    if (!config.scopeLock || config.scopeLock.confirmed !== true) gateMissing.push('coordinator scope lock not confirmed');
    else if (typeof config.scopeLock.mailboxRef !== 'string' || !config.scopeLock.mailboxRef.trim()) gateMissing.push('scopeLock.mailboxRef missing');
    const win = config.scopeLock?.window;
    if (!win || !win.startUtc || !win.endUtc || !win.approvedBy) {
      gateMissing.push('approved window missing (startUtc/endUtc/approvedBy)');
    } else {
      const s = Date.parse(win.startUtc);
      const e = Date.parse(win.endUtc);
      const t = startedDate.getTime();
      if (!Number.isFinite(s) || !Number.isFinite(e) || t < s || t > e) gateMissing.push('now is outside the approved window');
    }
    const obsErrors = validateObservations(observations);
    if (obsErrors.length) gateMissing.push(`operator observations missing/invalid: ${obsErrors.join('; ')} (supply --observations <real TEST observation JSON>; scripts do not inject)`);
    liveGateMissing = gateMissing;
    if (gateMissing.length) {
      verdict = 'BLOCKED';
      passClaimed = false;
      reasons = ['RECORD refused before any live call: gate confirmations missing', ...gateMissing];
    } else {
      const pfArgs = { gate, url: buildIdUrl, fetchImpl, gateConfigPath: configPath, gateConfig: config };
      if (expect ?? config.expectedBuildPrefix) pfArgs.expect = expect ?? config.expectedBuildPrefix;
      preflightResult = await preflight(pfArgs);
      if (preflightResult.decision !== 'READY') {
        verdict = 'BLOCKED';
        passClaimed = false;
        reasons = [`RECORD refused: test-preflight ${preflightResult.decision} — ${preflightResult.reason}`];
      } else {
        buildBefore = { ok: true, url: buildIdUrl, fetchedAt: utc(now()), buildId: preflightResult.buildId, builtAt: preflightResult.builtAt ?? null, reason: 'ok' };
        const allObs = observations.steps;
        steps = steps.map((s) => {
          const obs = allObs[s.id];
          const res = obs === undefined
            ? { status: 'BLOCKED', reason: `missing observation for ${s.id}`, failures: [] }
            : (s.kind === 'http' ? evaluateHttpObservation(s, obs, allObs, config) : evaluateAttestedObservation(s, obs));
          const observed = obs === undefined
            ? null
            : (typeof obs.observed === 'string' ? obs.observed : (s.kind === 'http' ? `status ${obs.status ?? obs.error ?? '?'}` : null));
          return { ...s, status: res.status, observed, reason: res.reason ?? null, checks: res.failures ?? [], executed: obs !== undefined, passClaimed: false, observation: obs ?? null };
        });
        executedLive = steps.some((s) => s.executed);
        buildAfter = await observeBuild(buildIdUrl, fetchImpl, now);
        const buildUnchanged = buildBefore?.ok && buildAfter?.ok ? buildBefore.buildId === buildAfter.buildId : null;
        const failed = steps.filter((s) => s.status === 'FAIL');
        const blocked = steps.filter((s) => s.status === 'BLOCKED');
        if (failed.length) {
          verdict = 'FAIL';
          passClaimed = false;
          reasons = [`step checks failed: ${failed.map((s) => `${s.id}: ${s.reason}`).join(' | ')}`];
        } else if (blocked.length) {
          verdict = 'BLOCKED';
          passClaimed = false;
          reasons = [`missing/incomplete observations: ${blocked.map((s) => s.id).join(', ')}`];
        } else if (!buildAfter?.ok) {
          verdict = 'BLOCKED';
          passClaimed = false;
          reasons = [`build-id after unreadable: ${buildAfter?.reason ?? 'unknown'}`];
        } else if (buildUnchanged !== true) {
          verdict = 'BLOCKED';
          passClaimed = false;
          reasons = [`build-id changed during the run (${buildBefore.buildId.slice(0, 8)} -> ${String(buildAfter.buildId).slice(0, 8)})`];
        } else {
          // PASS candidate only from a real TEST observation set that declares itself REAL_TEST.
          verdict = 'PASS';
          passClaimed = true;
          reasons = ['all required steps observed ok against the configured expectations, trigger posted, prerequisites met, preflight READY, build-id unchanged — PASS candidate for the coordinator (gate rows are recorded only by the coordinator)'];
        }
      }
    }
  }

  // Read-only build-id observation applies to dry-run only. In record mode a refusal (missing
  // trigger/prerequisite/scope-lock/window/observations) makes NO live call at all; the build-id
  // is read only after every gate passed and the preflight ran.
  if (mode === 'dry-run' && observeBuildId) {
    if (!buildBefore) buildBefore = await observeBuild(buildIdUrl, fetchImpl, now);
    if (!buildAfter) buildAfter = await observeBuild(buildIdUrl, fetchImpl, now);
  }
  const build = {
    before: buildBefore,
    after: buildAfter,
    unchanged: buildBefore?.ok && buildAfter?.ok ? buildBefore.buildId === buildAfter.buildId : null,
  };

  const finishedDate = now();
  const finishedAt = utc(finishedDate);
  const outPath = resolveOutPath({ gate, mode, outArg, finishedAt: finishedDate, cwd, repoRoot });
  const artifact = outPath ? artifactPathFor(outPath, repoRoot) : null;

  const stepsSummary = {
    total: steps.length,
    blocked: steps.filter((s) => s.status === 'BLOCKED').length,
    notRun: steps.filter((s) => s.status === 'NOT_RUN').length,
    passed: steps.filter((s) => s.status === 'PASS').length,
    failed: steps.filter((s) => s.status === 'FAIL').length,
    passClaimed: steps.filter((s) => s.passClaimed === true).length,
  };
  const primaryBlockedCounts = {};
  for (const s of steps.filter((x) => x.status === 'BLOCKED')) primaryBlockedCounts[s.primaryPrerequisite] = (primaryBlockedCounts[s.primaryPrerequisite] ?? 0) + 1;

  if (config.expectedTable) {
    try {
      expectedTableLoaded = JSON.parse(readFileSync(path.join(repoRoot, config.expectedTable), 'utf8'));
    } catch { expectedTableLoaded = null; }
  }

  const evidence = {
    gate,
    title: config.title,
    label: mode === 'dry-run' ? 'DRY_RUN' : 'RECORD',
    kind: mode === 'dry-run' ? 'DRY_RUN' : (passClaimed ? 'REAL_TEST' : 'REAL_TEST_NOT_PASS'),
    evidenceLabel: mode === 'dry-run' ? 'DRY_RUN' : (passClaimed ? 'REAL_TEST' : 'REAL_TEST_NOT_PASS'),
    mockOnly: false,
    passClaimed,
    verdict,
    verdictReasons: reasons,
    verdictNote: mode === 'dry-run'
      ? 'DRY_RUN — configuration-driven drill matrix only: trigger and prerequisites are evaluated from the config registry and every unmet id makes the dependent steps BLOCKED with its exact id. No probe call, no injection, no write on TEST other than this dry-run file; never PASS.'
      : 'Verdict computed from the configured expectations against operator-supplied REAL_TEST observations plus the trigger/prerequisite/scope-lock/window/preflight/build-id gates. Scripts never inject. The coordinator alone records the gate row.',
    gateRow: { claimed: false, owner: 'coordinator', recorded: false, note: 'gate rows are recorded only by the coordinator' },
    environment: 'AWS TEST',
    drill: {
      name: config.flowName ?? config.drillKind,
      kind: config.drillKind,
      configVersion: config.configVersion,
      scopeStatus: config.scopeStatus ?? null,
      phases: config.phases,
      configPath: configPath ? artifactPathFor(path.resolve(cwd, configPath), repoRoot) : null,
      stopSet: config.stopSet ?? [],
      expectedTable: config.expectedTable ?? null,
      expectedTableInSync: expectedTableLoaded ? JSON.stringify(expectedTableLoaded) === JSON.stringify(buildExpectedTable(config)) : null,
    },
    scopeLock: config.scopeLock,
    trigger: { ...config.trigger, effectiveMet: prereqs.trigger.met, triggerReason: prereqs.trigger.reason },
    injection: {
      performedByScript: false,
      executedByScript: false,
      stopSet: config.stopSet ?? [],
      operatorObservationsOnly: true,
      note: config.injectionNote ?? 'Scripts never stop/start containers, never call SSM/docker/processes, never alter flags or data. Operator-owned actions are attested via --observations.',
    },
    attribution: config.attribution ?? null,
    identityFields: config.identityFields ?? null,
    releaseMatrix: config.releaseMatrix ?? null,
    contracts: config.contracts ?? null,
    flagsPolicy: config.flagsPolicy ?? null,
    prerequisites: prereqs.records,
    prerequisiteSummary: prereqs.summary,
    blockingPrerequisiteIds: prereqs.summary.blockingIds,
    unmetPrerequisites: prereqs.blocking.map((p) => ({ id: p.id, kind: p.kind, state: p.state, label: p.label, owner: p.owner })),
    steps,
    stepsSummary,
    stepsBlockedByPrimaryPrerequisite: primaryBlockedCounts,
    blockedStepIds: steps.filter((s) => s.status === 'BLOCKED').map((s) => s.id),
    gatedFlows: (config.gatedFlows ?? []).map((f) => ({ ...f, status: f.status ?? 'BLOCKED' })),
    misclassifiedRoutes: config.misclassifiedRoutes ?? null,
    notExercised: config.notExercised ?? null,
    liveGateMissing: mode === 'record' ? liveGateMissing : null,
    observationsProvided: mode === 'record' ? observations !== null : false,
    executedLive,
    preflight: preflightResult,
    buildId: buildBefore?.ok ? buildBefore.buildId : null,
    builtAt: buildBefore?.ok ? buildBefore.builtAt : null,
    buildIdBefore: buildBefore?.ok ? buildBefore.buildId : null,
    buildIdAfter: buildAfter?.ok ? buildAfter.buildId : null,
    buildUnchanged: build.unchanged,
    build,
    expectedTableRef: config.expectedTable ?? null,
    cleanup: config.cleanup ?? [],
    notes: config.notes ?? null,
    startedAt,
    finishedAt,
    artifact,
  };
  return { evidence, outPath };
}

/* ------------------------------------------------------------------ CLI */

export function parseArgs(argv, { cwd = process.cwd(), defaultConfigPath } = {}) {
  const args = { mode: null, configPath: null, out: null, observations: null, expect: null, json: false, help: false, observeBuildId: true };
  const modes = [];
  for (let i = 0; i < argv.length; i++) {
    let flag = argv[i];
    let inline = null;
    if (flag.startsWith('--') && flag.includes('=')) {
      const idx = flag.indexOf('=');
      inline = flag.slice(idx + 1);
      flag = flag.slice(0, idx);
    }
    const take = () => {
      if (inline !== null) return inline;
      i += 1;
      if (i >= argv.length) throw new Error(`${flag} requires a value`);
      return argv[i];
    };
    switch (flag) {
      case '--dry-run': modes.push('dry-run'); break;
      case '--record': modes.push('record'); break;
      case '--config': args.configPath = take(); break;
      case '--out': args.out = take(); break;
      case '--observations': args.observations = take(); break;
      case '--expect': args.expect = take(); break;
      case '--no-network': args.observeBuildId = false; break;
      case '--json': args.json = true; break;
      case '--help':
      case '-h': args.help = true; break;
      default: throw new Error(`unknown argument: ${flag}`);
    }
  }
  if (!args.help) {
    if (modes.length !== 1) throw new Error('specify exactly one of --dry-run or --record');
    args.mode = modes[0];
    args.configPath = args.configPath
      ? (path.isAbsolute(args.configPath) ? args.configPath : path.resolve(cwd, args.configPath))
      : defaultConfigPath;
  }
  return args;
}

export function formatSummary(evidence, outPath = null) {
  const lines = [];
  lines.push(`${evidence.gate} — label ${evidence.label} · kind ${evidence.kind} · drill ${evidence.drill?.name ?? '?'}`);
  lines.push(`buildId ${evidence.buildId ?? 'unavailable'}${evidence.builtAt ? ` (builtAt ${evidence.builtAt})` : ''}${evidence.buildUnchanged === false ? ' — CHANGED during run' : ''}`);
  lines.push(`trigger: ${evidence.trigger?.effectiveMet ? 'POSTED' : 'NOT POSTED'}${evidence.trigger?.reference ? ` (${evidence.trigger.reference})` : ''} — ${evidence.trigger?.triggerReason ?? ''}`);
  lines.push(`prerequisites: ${(evidence.prerequisites ?? []).map((p) => `${p.id} ${p.state}${p.applicable === false ? ' (n/a)' : ''}`).join(' · ')}`);
  lines.push(`steps (${evidence.steps.length}):`);
  for (const s of evidence.steps) {
    lines.push(`  ${String(s.status).padEnd(8)} ${String(s.id).padEnd(36)} primary ${String(s.primaryPrerequisite).padEnd(8)}${s.blockedBy?.length ? `  blockedBy ${s.blockedBy.join(', ')}` : ''}${s.observed ? `  ${s.observed}` : ''}`);
  }
  lines.push(`stepsSummary: ${JSON.stringify(evidence.stepsSummary)}`);
  lines.push(`verdict: ${evidence.verdict}${evidence.passClaimed ? '' : '  (passClaimed=false)'}`);
  for (const r of evidence.verdictReasons ?? []) lines.push(`  - ${r}`);
  lines.push(`evidence: ${outPath ? artifactPathFor(outPath) : '(not written — dry-run without --out)'}`);
  return lines.join('\n');
}

/** Shared CLI entry for the three thin gate scripts. */
export async function runGateCli({ gate, argv, defaultConfigPath, usageText, fetchImpl = fetch }) {
  let args;
  try {
    args = parseArgs(argv, { defaultConfigPath });
  } catch (e) {
    console.error(`usage error: ${e.message}`);
    console.error('run with --help for usage');
    return 1;
  }
  if (args.help) {
    console.log(usageText);
    return 0;
  }
  let config;
  try {
    config = JSON.parse(readFileSync(args.configPath, 'utf8'));
  } catch (e) {
    console.error(`BLOCKED: cannot read config ${artifactPathFor(args.configPath)}: ${e.message}`);
    return 2;
  }
  let observations = null;
  if (args.observations) {
    try {
      observations = JSON.parse(readFileSync(args.observations, 'utf8'));
    } catch (e) {
      console.error(`BLOCKED: cannot read observations ${args.observations}: ${e.message}`);
      return 2;
    }
  }
  try {
    const { evidence, outPath } = await runDrill({
      gate,
      config,
      mode: args.mode,
      configPath: args.configPath,
      outArg: args.out,
      observations,
      expect: args.expect,
      fetchImpl,
      observeBuildId: args.observeBuildId,
    });
    if (outPath) {
      writeEvidence(outPath, evidence);
      evidence.artifact = artifactPathFor(outPath);
    }
    if (args.json) console.log(JSON.stringify(evidence, null, 2));
    else console.log(formatSummary(evidence, outPath));
    if (args.mode === 'dry-run') return evidence.verdict === 'BLOCKED' ? 2 : 3;
    return evidence.verdict === 'PASS' ? 0 : 3;
  } catch (e) {
    if (e instanceof ConfigError) {
      console.error(`BLOCKED: ${e.errors.join('\n  - ')}`);
      return 2;
    }
    console.error(`drill: ${e && e.message ? e.message : e}`);
    return 1;
  }
}
