#!/usr/bin/env node
/**
 * G08 Reading-A flow harness (founder-locked 2026-12-22T20:00Z).
 *
 * Flow (Reading A): stop Clinic; run a complete independent Pharmacy Switch AND a second product
 * migration through the Migration Hub; Hub is the only writer of jobs/stages/checkpoints; no Clinic
 * dependency; synthetic data, AWS TEST only.
 *
 * Honesty rule
 *   Every step of the Reading-A matrix reports BLOCKED with the exact unmet prerequisite id(s)
 *   (G08-P1..G08-P8, runbook phase2-p4-g08-g12-runbook §1.2) until those prerequisites are met.
 *   A DRY_RUN never claims PASS (passClaimed:false); it performs no Hub call, no injection, no write
 *   on TEST (only optional read-only GETs of the TEST admin build-id.json). The coordinator alone
 *   records the G08 gate row.
 *
 * Modes
 *   --dry-run   evaluate the Reading-A flow matrix against the prerequisite registry; every step is
 *               BLOCKED by the exact unmet prerequisite id(s) until met. Never claims PASS.
 *   --record    REAL_TEST execution path. Refuses (verdict BLOCKED, no Hub calls) while any step has
 *               an unmet prerequisite. When every prerequisite is met with an evidenceRef and the
 *               operator confirmations are supplied (window, trigger, stop of Clinic, attribution,
 *               unchanged build-id, permitted synthetic token), it executes the Hub flow and can
 *               return a PASS candidate for the coordinator. Untested live: the Hub is not deployed.
 *
 * Hard limits
 *   - No injection: no process-execution/docker/SSM/ssh path. The operator stops/restores Clinic.
 *   - Hub calls only to https://<name>.test.kiorly.com (must be pinned in hub.baseUrl/hostPinned by
 *     the coordinator after G08-P4); dry-run never calls the Hub.
 *   - Synthetic data only; tokens are never printed or written to evidence.
 *
 * Usage
 *   node platform/test/separation-drills/g08-flow.mjs --dry-run [--out _docs/separation-drills/evidence/G08-readingA-dryrun-YYYY-MM-DD.json]
 *   node platform/test/separation-drills/g08-flow.mjs --record [--out <file>] [--operator-stop-confirmed Clinic] [--attribution-confirmed]
 *        [--config <path>] [--token-file <path>] [--json]
 * Exit codes: 0 = record PASS candidate; 3 = completed, not PASS; 2 = BLOCKED / refused / config error; 1 = usage error.
 */
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, '../../..');
export const DEFAULT_CONFIG_PATH = path.join(HERE, 'g08-flow.config.json');
export const DEFAULT_EVIDENCE_DIR = path.join(REPO_ROOT, '_docs/separation-drills/evidence');
export const ALLOWED_BUILD_ID_ORIGIN = 'https://admin.test.kiorly.com';
export const ALLOWED_BUILD_ID_URL = `${ALLOWED_BUILD_ID_ORIGIN}/build-id.json`;
export const FLOW_KIND = 'reading-a-hub-pharmacy-switch';
export const READING = 'A_HUB_PHARMACY_OWNERSHIP';
export const HUB_API_PREFIX = '/api/v1/migration';
export const HUB_HOST_SUFFIX = '.test.kiorly.com';
export const REQUIRED_PREREQ_IDS = ['G08-P1', 'G08-P2', 'G08-P4', 'G08-P5', 'G08-P6', 'G08-P7', 'G08-P8'];
export const MODES = ['dry-run', 'record'];
export const DEFAULT_TOKEN_FILE = '/tmp/g08-hub-token.json';
const DEFAULT_TIMEOUT_MS = 20000;
const ALLOWED_STEP_METHODS = ['GET', 'POST'];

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

/** Hub origins must be https and under the non-production .test.kiorly.com suffix (AWS TEST only). */
export function isAllowedHubBaseUrl(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.username !== '' || u.password !== '') return false;
    if (!(u.hostname === 'test.kiorly.com' || u.hostname.endsWith(HUB_HOST_SUFFIX))) return false;
    return u.pathname === '/' || u.pathname === '';
  } catch {
    return false;
  }
}

/** Resolve --out / default artifact path. Dry-run never targets G08-<utc>.json and only writes files whose name contains "dryrun"/"dry-run". */
export function resolveOutPath({ mode, outArg = null, finishedAt, cwd = process.cwd(), repoRoot = REPO_ROOT }) {
  if (mode === 'dry-run') {
    if (!outArg) return null;
    const abs = path.isAbsolute(outArg) ? path.normalize(outArg) : path.resolve(cwd, outArg);
    if (!abs.startsWith(repoRoot + path.sep)) throw new ConfigError([`dry-run --out must resolve inside the repository (${repoRoot})`]);
    if (!/dry[-_]?run/i.test(path.basename(abs))) {
      throw new ConfigError(['dry-run --out filename must contain "dryrun" (e.g. G08-readingA-dryrun-YYYY-MM-DD.json); dry-run never writes a G08-<utc>.json evidence artifact']);
    }
    return abs;
  }
  if (mode === 'record') {
    const abs = outArg
      ? (path.isAbsolute(outArg) ? path.normalize(outArg) : path.resolve(cwd, outArg))
      : path.join(repoRoot, '_docs/separation-drills/evidence', `G08-${compactUtc(finishedAt)}.json`);
    if (!abs.startsWith(repoRoot + path.sep)) throw new ConfigError([`record --out must resolve inside the repository (${repoRoot})`]);
    return abs;
  }
  throw new ConfigError([`unknown mode ${JSON.stringify(mode)}`]);
}

/** Repo-relative POSIX path when the file is inside the repo; absolute otherwise. */
export function artifactPathFor(abs, repoRoot = REPO_ROOT) {
  const rel = path.relative(repoRoot, abs);
  if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) return rel.split(path.sep).join('/');
  return abs;
}

/** Write the evidence JSON once; never overwrites an existing artifact (flag wx). Returns the repo-relative path. */
export function writeEvidence(absPath, evidence, repoRoot = REPO_ROOT) {
  mkdirSync(path.dirname(absPath), { recursive: true });
  try {
    writeFileSync(absPath, `${JSON.stringify(evidence, null, 2)}\n`, { flag: 'wx' });
  } catch (e) {
    if (e && e.code === 'EEXIST') throw new Error(`refusing to overwrite existing evidence file: ${artifactPathFor(absPath, repoRoot)}`);
    throw e;
  }
  return artifactPathFor(absPath, repoRoot);
}

/** Load the permitted synthetic Hub token for --record only. Never logged, never returned in evidence. */
export function loadToken({ tokenFile = null, env = process.env } = {}) {
  for (const key of ['G08_HUB_TOKEN', 'G08_TOKEN']) {
    if (typeof env[key] === 'string' && env[key].trim()) return { token: env[key].trim(), source: `env:${key}` };
  }
  const file = tokenFile ?? DEFAULT_TOKEN_FILE;
  if (!existsSync(file)) return { token: null, source: null };
  try {
    const raw = readFileSync(file, 'utf8').trim();
    let tok = null;
    if (raw.startsWith('{')) {
      const j = JSON.parse(raw);
      tok = j.hubToken ?? j.access_token ?? j.accessToken ?? j.token ?? null;
    } else {
      tok = raw;
    }
    return { token: typeof tok === 'string' && tok.length > 0 ? tok : null, source: `token-file:${path.basename(file)}` };
  } catch {
    return { token: null, source: null };
  }
}

function sanitizeError(e, token = null) {
  const name = e && e.name ? String(e.name) : 'Error';
  let msg = e && e.message ? String(e.message) : String(e);
  if (token) msg = msg.split(token).join('[redacted]');
  msg = msg.replace(/Bearer\s+\S+/gi, 'Bearer [redacted]');
  return `${name}: ${msg.slice(0, 240)}`;
}

/** Structural validation of the Reading-A flow config. Returns a list of error strings (empty = valid). */
export function validateConfig(config) {
  const errors = [];
  if (!config || typeof config !== 'object' || Array.isArray(config)) return ['config must be a JSON object'];
  if (config.gate !== 'G08') errors.push('gate must be "G08"');
  if (config.configVersion !== 2) errors.push('configVersion must be 2 (Reading-A flow matrix)');
  if (config.flowKind !== FLOW_KIND) errors.push(`flowKind must be "${FLOW_KIND}" (the G08 harness is the Reading-A flow; the proposal-A probe lives in g08-proposal-a-probe.*)`);
  if (typeof config.title !== 'string' || !config.title.trim()) errors.push('title must be a non-empty string');
  if (config.environment !== 'AWS TEST') errors.push('environment must be "AWS TEST"');
  if (config.buildIdUrl !== undefined && !isAllowedBuildIdUrl(config.buildIdUrl)) {
    errors.push(`buildIdUrl must be ${ALLOWED_BUILD_ID_URL} (AWS TEST only), got ${JSON.stringify(config.buildIdUrl)}`);
  }
  if (config.timeoutMs !== undefined && (!Number.isInteger(config.timeoutMs) || config.timeoutMs < 1000 || config.timeoutMs > 120000)) {
    errors.push('timeoutMs must be an integer between 1000 and 120000');
  }
  if (config.scopeStatus !== 'LOCKED_READING_A') errors.push('scopeStatus must be "LOCKED_READING_A"');

  // --- scope lock (founder Reading-A lock) ---
  const sl = config.scopeLock;
  if (!sl || typeof sl !== 'object' || Array.isArray(sl)) {
    errors.push('scopeLock must be an object');
  } else {
    if (sl.confirmed !== true) errors.push('scopeLock.confirmed must be true (Reading A is founder-locked 2026-12-22T20:00Z)');
    if (typeof sl.mailboxRef !== 'string' || !sl.mailboxRef.includes('G08-SCOPE-LOCK-READING-A')) errors.push('scopeLock.mailboxRef must reference the Reading-A scope-lock note');
    if (sl.reading !== READING) errors.push(`scopeLock.reading must be "${READING}"`);
    if (typeof sl.flow !== 'string' || !/Pharmacy Switch/i.test(sl.flow) || !/second product/i.test(sl.flow) || !/Hub is the only writer/i.test(sl.flow)) {
      errors.push('scopeLock.flow must state Pharmacy Switch + a second product migration + Hub is the only writer');
    }
    if (!Array.isArray(sl.stopSet) || sl.stopSet.length === 0 || sl.stopSet.some((s) => typeof s !== 'string' || !s.trim())) {
      errors.push('scopeLock.stopSet must be a non-empty list of strings');
    } else if (!sl.stopSet.some((s) => /clinic/i.test(s))) {
      errors.push('scopeLock.stopSet must be Clinic (Reading A stop set)');
    }
    if (typeof sl.expectedAnswerer !== 'string' || !/Migration Hub/i.test(sl.expectedAnswerer)) errors.push('scopeLock.expectedAnswerer must name the Migration Hub');
    if (sl.hubOnlyWriter !== true) errors.push('scopeLock.hubOnlyWriter must be true');
    if (!Array.isArray(sl.hosts)) errors.push('scopeLock.hosts must be a list (empty until the Hub TEST host is pinned)');
    if (!sl.window || typeof sl.window !== 'object') errors.push('scopeLock.window must be an object {startUtc,endUtc,approvedBy}');
    if (!Array.isArray(sl.pending)) errors.push('scopeLock.pending must be a list');
  }
  if (!config.trigger || typeof config.trigger !== 'object') errors.push('trigger must be an object');
  else if (typeof config.trigger.announcement !== 'string' || !config.trigger.announcement.includes('SEPARATION VERIFIED')) errors.push('trigger.announcement must be the SEPARATION VERIFIED announcement');

  // --- Hub source facts ---
  const hub = config.hub;
  if (!hub || typeof hub !== 'object' || Array.isArray(hub)) {
    errors.push('hub must be an object');
  } else {
    if (hub.apiPrefix !== HUB_API_PREFIX) errors.push(`hub.apiPrefix must be "${HUB_API_PREFIX}"`);
    if (typeof hub.sourceFile !== 'string' || !hub.sourceFile.endsWith('http-app.ts')) errors.push('hub.sourceFile must name apps/migration-api/src/http-app.ts');
    if (!Array.isArray(hub.endpoints) || hub.endpoints.length === 0) {
      errors.push('hub.endpoints must be a non-empty list of Hub endpoints read from http-app.ts');
    } else {
      hub.endpoints.forEach((e, i) => {
        const at = `hub.endpoints[${i}]`;
        if (!e || typeof e !== 'object') { errors.push(`${at}: must be an object`); return; }
        if (!ALLOWED_STEP_METHODS.includes(e.method)) errors.push(`${at}: method must be GET or POST`);
        if (typeof e.path !== 'string' || !e.path.startsWith(HUB_API_PREFIX) && !e.path.startsWith('/health/')) errors.push(`${at}: path must start with ${HUB_API_PREFIX}`);
        if (!['none', 'bearer'].includes(e.auth)) errors.push(`${at}: auth must be "none" or "bearer"`);
        if (e.auth === 'bearer' && (typeof e.scope !== 'string' || !e.scope.startsWith('mh.'))) errors.push(`${at}: bearer endpoint must carry its mh.* scope`);
      });
    }
    if (!Array.isArray(hub.transitionsHappyPath) || hub.transitionsHappyPath.length === 0) {
      errors.push('hub.transitionsHappyPath must be the Hub happy-path stage list');
    } else {
      if (hub.transitionsHappyPath[0] !== 'AUTHORIZATION_PENDING' || hub.transitionsHappyPath[hub.transitionsHappyPath.length - 1] !== 'COMPLETED') {
        errors.push('hub.transitionsHappyPath must run AUTHORIZATION_PENDING → COMPLETED');
      }
      if (new Set(hub.transitionsHappyPath).size !== hub.transitionsHappyPath.length) errors.push('hub.transitionsHappyPath must not repeat stages');
    }
    if (hub.baseUrl !== null && hub.baseUrl !== undefined) {
      if (!isAllowedHubBaseUrl(hub.baseUrl)) errors.push(`hub.baseUrl must be null or an https://<name>${HUB_HOST_SUFFIX} origin (AWS TEST only), got ${JSON.stringify(hub.baseUrl)}`);
      if (hub.hostPinned !== true) errors.push('hub.hostPinned must be true when hub.baseUrl is pinned');
    }
    if (hub.hostPinned === true && (hub.baseUrl === null || hub.baseUrl === undefined)) errors.push('hub.baseUrl is required when hub.hostPinned is true');
    if (hub.hostPinned !== true && hub.hostPinned !== false) errors.push('hub.hostPinned must be a boolean');
  }

  // --- products (Pharmacy Switch + second product migration) ---
  if (!Array.isArray(config.products) || config.products.length < 2) {
    errors.push('products must list the Pharmacy Switch and a second product migration');
  } else {
    const pids = new Set();
    config.products.forEach((p, i) => {
      if (!p || typeof p !== 'object') { errors.push(`products[${i}]: must be an object`); return; }
      if (typeof p.id !== 'string' || !p.id.trim()) errors.push(`products[${i}]: id required`);
      else if (pids.has(p.id)) errors.push(`products[${i}]: duplicate id "${p.id}"`);
      else pids.add(p.id);
      for (const k of ['label', 'projectId', 'residencyCell', 'jobIdPrefix']) {
        if (typeof p[k] !== 'string' || !p[k].trim()) errors.push(`products[${i}]: ${k} must be a non-empty string`);
      }
    });
    for (const need of ['pharmacy', 'second-product']) if (!pids.has(need)) errors.push(`products must include "${need}"`);
  }

  // --- prerequisite registry ---
  const prereqIds = new Set();
  if (!Array.isArray(config.prerequisites) || config.prerequisites.length === 0) {
    errors.push('prerequisites must be a non-empty list');
  } else {
    config.prerequisites.forEach((p, i) => {
      const at = `prerequisites[${i}]${p && p.id ? ` (${p.id})` : ''}`;
      if (!p || typeof p !== 'object') { errors.push(`${at}: must be an object`); return; }
      if (typeof p.id !== 'string' || !/^G08-P\d+$/.test(p.id)) errors.push(`${at}: id must look like G08-P<n>`);
      else if (prereqIds.has(p.id)) errors.push(`${at}: duplicate id "${p.id}"`);
      else prereqIds.add(p.id);
      if (typeof p.label !== 'string' || !p.label.trim()) errors.push(`${at}: label must be non-empty`);
      if (typeof p.state !== 'string' || !p.state.trim()) errors.push(`${at}: state must be non-empty`);
      if (typeof p.met !== 'boolean') errors.push(`${at}: met must be a boolean`);
      if (typeof p.owner !== 'string' || !p.owner.trim()) errors.push(`${at}: owner must be non-empty`);
      if (p.applicable !== undefined && typeof p.applicable !== 'boolean') errors.push(`${at}: applicable must be a boolean`);
      if (p.met === true && p.applicable !== false && (typeof p.evidenceRef !== 'string' || !p.evidenceRef.trim())) {
        errors.push(`${at}: met:true requires a non-empty evidenceRef (a prerequisite is met only from recorded evidence)`);
      }
    });
    for (const need of REQUIRED_PREREQ_IDS) if (!prereqIds.has(need)) errors.push(`prerequisites must include ${need}`);
  }

  // --- steps (Reading-A flow matrix) ---
  if (!Array.isArray(config.steps) || config.steps.length === 0) {
    errors.push('steps must be a non-empty list (Reading-A flow matrix)');
    return errors;
  }
  const stepIds = new Set();
  config.steps.forEach((s, i) => {
    const at = `steps[${i}]${s && s.id ? ` (${s.id})` : ''}`;
    if (!s || typeof s !== 'object') { errors.push(`${at}: must be an object`); return; }
    if (typeof s.id !== 'string' || !s.id.trim()) errors.push(`${at}: id must be a non-empty string`);
    else if (stepIds.has(s.id)) errors.push(`${at}: duplicate id "${s.id}"`);
    else stepIds.add(s.id);
    if (typeof s.name !== 'string' || !s.name.trim()) errors.push(`${at}: name must be non-empty`);
    if (s.phase !== 'outage') errors.push(`${at}: phase must be "outage" (all Reading-A steps run with Clinic stopped)`);
    if (!['harness', 'operator'].includes(s.actor)) errors.push(`${at}: actor must be "harness" or "operator"`);
    if (typeof s.expectedAnswerer !== 'string' || !/Migration Hub/i.test(s.expectedAnswerer)) errors.push(`${at}: expectedAnswerer must name the Migration Hub`);
    if (typeof s.writer !== 'string' || !s.writer.trim()) errors.push(`${at}: writer must be a non-empty string`);
    if (s.actor === 'harness' && s.method === 'POST' && !/\bHub\b/.test(s.writer)) errors.push(`${at}: write step writer must state Hub ownership (Hub is the only writer)`);
    if (typeof s.expected !== 'string' || !s.expected.trim()) errors.push(`${at}: expected must be non-empty`);
    if (!Array.isArray(s.requires) || s.requires.length === 0) errors.push(`${at}: requires must be a non-empty list of prerequisite ids`);
    else s.requires.forEach((r) => { if (!prereqIds.has(r)) errors.push(`${at}: requires unknown prerequisite ${r}`); });
    if (typeof s.primaryPrerequisite !== 'string' || !prereqIds.has(s.primaryPrerequisite)) errors.push(`${at}: primaryPrerequisite must be a known prerequisite id`);
    else if (Array.isArray(s.requires) && !s.requires.includes(s.primaryPrerequisite)) errors.push(`${at}: primaryPrerequisite ${s.primaryPrerequisite} must be in requires`);
    if (s.actor === 'harness') {
      if (!ALLOWED_STEP_METHODS.includes(s.method)) errors.push(`${at}: harness method must be GET or POST`);
      if (typeof s.path !== 'string' || !s.path.startsWith(`${HUB_API_PREFIX}/`) || s.path.includes('://') || s.path.startsWith('//')) {
        errors.push(`${at}: path must be a single-origin Hub API path starting with ${HUB_API_PREFIX}/`);
      }
      if (!['none', 'bearer'].includes(s.auth)) errors.push(`${at}: auth must be "none" or "bearer"`);
      if (s.auth === 'bearer' && (typeof s.scope !== 'string' || !s.scope.startsWith('mh.'))) errors.push(`${at}: bearer step must carry its mh.* scope`);
      if (!Number.isInteger(s.expectedStatus) || s.expectedStatus < 100 || s.expectedStatus > 599) errors.push(`${at}: expectedStatus must be an HTTP status integer`);
      if (s.expectedJobStage !== undefined && (typeof s.expectedJobStage !== 'string' || !s.expectedJobStage)) errors.push(`${at}: expectedJobStage must be a non-empty string`);
      if (s.expectedJobVersion !== undefined && (!Number.isInteger(s.expectedJobVersion) || s.expectedJobVersion < 1)) errors.push(`${at}: expectedJobVersion must be a positive integer`);
      if (s.transitions !== undefined) {
        if (s.transitions !== 'hub.transitionsHappyPath') errors.push(`${at}: transitions must reference "hub.transitionsHappyPath"`);
        if (!s.path.includes('{') || !s.path.includes('JobId}')) errors.push(`${at}: transition path must carry a {productJobId} placeholder`);
      }
      if (s.product !== undefined) {
        if (!Array.isArray(config.products) || !config.products.some((p) => p.id === s.product)) errors.push(`${at}: product must be a configured product id`);
      }
    }
  });
  return errors;
}

/** Deterministic prerequisite evaluation: only explicit met:true with an evidenceRef counts. */
export function evaluatePrerequisites(config) {
  const records = (config.prerequisites ?? []).map((p) => ({
    id: p.id,
    chainRow: p.chainRow ?? null,
    label: p.label,
    state: p.state,
    met: p.met === true,
    applicable: p.applicable !== false,
    owner: p.owner,
    evidenceRef: p.evidenceRef ?? null,
    note: p.note ?? null,
  }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const blocking = records.filter((r) => r.applicable && !r.met);
  const summary = {
    total: records.length,
    applicable: records.filter((r) => r.applicable).length,
    met: records.filter((r) => r.met).length,
    unmet: blocking.length,
    blockingIds: blocking.map((r) => r.id),
    notApplicableIds: records.filter((r) => !r.applicable).map((r) => r.id),
  };
  return { records, byId, blocking, summary };
}

/**
 * Pure step evaluation. A step is BLOCKED (with the exact unmet prerequisite ids in blockedBy and
 * prerequisiteId = the step's primary prerequisite) until every id in its `requires` is met.
 * A step whose prerequisites are all met is NOT_RUN (dry-run / not yet executed) — never PASS here.
 */
export function evaluateSteps(config, prereqs = null) {
  const idx = prereqs ?? evaluatePrerequisites(config);
  return (config.steps ?? []).map((s) => {
    const blockedBy = s.requires.filter((id) => idx.byId.get(id)?.met !== true);
    const blocked = blockedBy.length > 0;
    return {
      ...s,
      id: s.id,
      name: s.name,
      phase: s.phase,
      actor: s.actor,
      method: s.method ?? null,
      path: s.path ?? null,
      auth: s.auth ?? null,
      scope: s.scope ?? null,
      product: s.product ?? null,
      transitions: s.transitions ?? null,
      expected: s.expected,
      expectedAnswerer: s.expectedAnswerer,
      writer: s.writer,
      prerequisiteId: s.primaryPrerequisite,
      requires: [...s.requires],
      blockedBy,
      status: blocked ? 'BLOCKED' : 'NOT_RUN',
      passClaimed: false,
      executed: false,
      blockedReason: blocked ? blockedBy.map((id) => `${id} ${idx.byId.get(id).state}`).join(', ') : null,
      observed: null,
      checks: [],
    };
  });
}

/**
 * Record-mode verdict. PASS is possible only for a real outage run whose every step passed and where
 * the scope lock, trigger, approved window (now inside), operator stop confirmation, attribution
 * confirmation and unchanged build-id are all present. Any unmet prerequisite -> BLOCKED.
 */
export function computeRecordVerdict({ steps = [], prereqs = null, scopeLock = null, trigger = null, stopSet = [], window = null, operatorStopConfirmed = null, attributionConfirmed = false, build = null, now = new Date() } = {}) {
  const blocked = steps.filter((s) => s.status === 'BLOCKED');
  if (blocked.length) {
    return { verdict: 'BLOCKED', passClaimed: false, reasons: blocked.map((s) => `${s.id}: BLOCKED by ${s.blockedBy.length ? s.blockedBy.join(', ') : 'unmet prerequisite'}`) };
  }
  if (prereqs && prereqs.blocking.length) {
    return { verdict: 'BLOCKED', passClaimed: false, reasons: [`unmet prerequisites: ${prereqs.blocking.map((p) => `${p.id} (${p.state})`).join(', ')}`] };
  }
  const failed = steps.filter((s) => s.status === 'FAIL');
  if (failed.length) {
    return { verdict: 'FAIL', passClaimed: false, reasons: failed.map((s) => `${s.id}: ${s.observed ?? 'check failed'}`) };
  }
  const missing = [];
  if (!scopeLock || scopeLock.confirmed !== true) missing.push('coordinator Reading-A scope lock not confirmed');
  if (scopeLock && scopeLock.confirmed === true && !(typeof scopeLock.mailboxRef === 'string' && scopeLock.mailboxRef.trim())) missing.push('scopeLock.mailboxRef missing');
  if (!trigger || trigger.posted !== true || !trigger.reference) missing.push('trigger reference missing (SEPARATION VERIFIED on TEST | evidence must be posted)');
  if (!window || !window.startUtc || !window.endUtc || !window.approvedBy) {
    missing.push('approved window missing (startUtc/endUtc/approvedBy)');
  } else {
    const t = new Date(now).getTime();
    const s = Date.parse(window.startUtc);
    const e = Date.parse(window.endUtc);
    if (!Number.isFinite(s) || !Number.isFinite(e) || t < s || t > e) missing.push('now is outside the approved window');
  }
  if (!operatorStopConfirmed) missing.push('operator stop confirmation missing (--operator-stop-confirmed Clinic)');
  else if (!Array.isArray(stopSet) || !stopSet.includes(operatorStopConfirmed)) missing.push(`confirmed stopped target "${operatorStopConfirmed}" is not in the locked stopSet`);
  if (!attributionConfirmed) missing.push('single-writer proof / attribution not confirmed (--attribution-confirmed; operator must append the locked writer observable)');
  if (!build || !build.before || !build.after || build.before.ok !== true || build.after.ok !== true) missing.push('build-id unreadable before/after the run');
  else if (build.unchanged !== true) missing.push('build-id changed during the run');
  const notPassed = steps.filter((s) => s.status !== 'PASS');
  if (notPassed.length) missing.push(`steps not completed/PASS: ${notPassed.map((s) => `${s.id}=${s.status}`).join(', ')}`);
  if (missing.length) return { verdict: 'BLOCKED', passClaimed: false, reasons: missing };
  return {
    verdict: 'PASS',
    passClaimed: true,
    reasons: ['all Reading-A steps passed against the Migration Hub with every prerequisite met and the scope lock, trigger, approved window, operator Clinic-stop and attribution confirmations supplied — coordinator appends the operator writer proof and records the G08 gate row'],
  };
}

/** GET build-id.json (TEST admin host only). Returns { ok, buildId, builtAt, ... } and never throws. */
export async function fetchBuildId({ url = ALLOWED_BUILD_ID_URL, fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS, now = () => new Date() } = {}) {
  const fetchedAt = utc(now());
  if (!isAllowedBuildIdUrl(url)) return { ok: false, url, fetchedAt, reason: 'refusing non-TEST build-id url' };
  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      headers: { accept: 'application/json' },
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await res.text();
    if (res.status !== 200) return { ok: false, url, fetchedAt, httpStatus: res.status, reason: `build-id fetch HTTP ${res.status}` };
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      return { ok: false, url, fetchedAt, httpStatus: res.status, reason: 'build-id body is not JSON' };
    }
    const buildId = typeof body.buildId === 'string' ? body.buildId.trim().toLowerCase() : '';
    if (!/^[0-9a-f]{40}$/.test(buildId)) return { ok: false, url, fetchedAt, httpStatus: res.status, reason: 'buildId is not a 40-hex commit' };
    return { ok: true, url, fetchedAt, httpStatus: res.status, buildId, builtAt: typeof body.builtAt === 'string' ? body.builtAt : null };
  } catch (e) {
    return { ok: false, url, fetchedAt, reason: `build-id fetch failed: ${sanitizeError(e)}` };
  }
}

function resolveStepPath(step, ctx) {
  let p = step.path;
  p = p.replace('{pharmacyJobId}', ctx.jobIds.pharmacy ?? '{pharmacyJobId}');
  p = p.replace('{secondProductJobId}', ctx.jobIds['second-product'] ?? '{secondProductJobId}');
  return p;
}

function extractJobSummary(body) {
  if (!body || typeof body !== 'object') return null;
  const job = body.job && typeof body.job === 'object' ? body.job : null;
  const out = { phi: body.phi ?? null };
  if (job) {
    out.job = {
      id: typeof job.id === 'string' ? job.id : null,
      projectId: typeof job.projectId === 'string' ? job.projectId : null,
      stage: typeof job.stage === 'string' ? job.stage : null,
      version: Number.isInteger(job.version) ? job.version : null,
      residencyCell: typeof job.residencyCell === 'string' ? job.residencyCell : null,
      createdBy: typeof job.createdBy === 'string' ? job.createdBy : null,
      tenantId: typeof job.tenantId === 'string' ? job.tenantId : null,
      updatedAt: typeof job.updatedAt === 'string' ? job.updatedAt : null,
    };
  }
  if (Array.isArray(body.jobs)) out.count = typeof body.count === 'number' ? body.count : body.jobs.length;
  if (typeof body.status === 'string') out.status = body.status;
  if (typeof body.service === 'string') out.service = body.service;
  if (typeof body.database === 'string') out.database = body.database;
  if (typeof body.jobStore === 'string') out.jobStore = body.jobStore;
  if (typeof body.flag === 'string') out.flag = body.flag;
  if (typeof body.jobsApi === 'string') out.jobsApi = body.jobsApi;
  if (typeof body.authz === 'string') out.authz = body.authz;
  if (Array.isArray(body.products)) out.products = body.products.filter((x) => typeof x === 'string');
  if (Array.isArray(body.executionProviders)) out.executionProviders = body.executionProviders.filter((x) => typeof x === 'string');
  if (typeof body.error === 'string') out.error = body.error;
  return out;
}

/** One Hub HTTP call for a harness step. Records only safe metadata: status, bytes, sha256, job summary, timestamps. */
async function hubCall({ baseUrl, method, path: apiPath, token, body = null, timeoutMs, fetchImpl, now }) {
  const u = new URL(apiPath, `${baseUrl}/`);
  if (u.origin !== new URL(baseUrl).origin) throw new Error(`refusing path escaping the pinned Hub origin: ${apiPath}`);
  const headers = { accept: 'application/json', 'user-agent': 'kiorly-g08-flow/2.0 (Reading-A separation drill)' };
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== null) headers['content-type'] = 'application/json';
  const startedAt = utc(now());
  let status = null;
  let buf = Buffer.alloc(0);
  let error = null;
  try {
    const res = await fetchImpl(u, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });
    status = res.status;
    buf = Buffer.from(await res.arrayBuffer());
  } catch (e) {
    error = sanitizeError(e, token);
  }
  let parsed = null;
  if (!error) {
    try { parsed = JSON.parse(buf.toString('utf8')); } catch { parsed = null; }
  }
  return {
    request: `${method} ${u.origin}${u.pathname}`,
    method,
    path: u.pathname,
    observedStatus: status,
    bytes: error ? 0 : buf.length,
    sha256: error ? null : createHash('sha256').update(buf).digest('hex'),
    observedAtUtc: utc(now()),
    startedAtUtc: startedAt,
    error,
    summary: error ? null : extractJobSummary(parsed),
    parsed,
  };
}

function stepResult(step, { ok, observed, checks = [] }) {
  return {
    ...step,
    status: ok ? 'PASS' : 'FAIL',
    executed: true,
    passClaimed: false,
    observed: observed || (ok ? 'ok' : 'check failed'),
    checks: checks.map((c) => ({ ...c, ok: Boolean(c.ok) })),
  };
}

/**
 * Execute the Reading-A outage flow against the pinned Hub TEST origin (record mode only).
 * Never called for dry-run. All steps must have every prerequisite met before any Hub call is made.
 */
async function executeReadingAFlow({ config, steps, token, operatorStopConfirmed, attributionConfirmed, fetchImpl, timeoutMs, now, startedDate }) {
  const baseUrl = config.hub.baseUrl;
  const stamp = `${compactUtc(startedDate)}-${randomBytes(2).toString('hex')}`;
  const ctx = { jobIds: {}, versions: {}, productForStep: new Map(), runStamp: stamp };
  for (const p of config.products) ctx.productForStep.set(p.id, p);
  const results = [];
  const transitions = config.hub.transitionsHappyPath;
  const stopSet = config.scopeLock.stopSet ?? [];

  const push = (r) => results.push(r);
  const precheckIds = new Set(['hub-health-live', 'hub-ready-durable-store', 'hub-auth-permitted-role']);
  let precheckFailed = null;

  for (const step of steps) {
    if (step.status === 'BLOCKED') { push({ ...step, passClaimed: false }); continue; }
    if (precheckFailed && !precheckIds.has(step.id)) {
      push({ ...step, status: 'NOT_RUN', executed: false, passClaimed: false, observed: `skipped — precheck ${precheckFailed} failed; no job write attempted` });
      continue;
    }
    if (step.id === 'operator-stop-clinic') {
      const confirmed = Boolean(operatorStopConfirmed) && stopSet.includes(operatorStopConfirmed);
      push({
        ...step,
        status: confirmed ? 'PASS' : 'NOT_RUN',
        executed: true,
        passClaimed: false,
        observed: confirmed ? `operator attested stop of "${operatorStopConfirmed}" via the approved TEST path — script performed no injection` : 'operator stop not confirmed',
        checks: [{ name: 'operator-stop-confirmation', ok: confirmed, expected: `operatorStopConfirmed in [${stopSet.join(', ')}]`, observed: operatorStopConfirmed ?? null }],
      });
      continue;
    }
    if (step.id === 'single-writer-proof') {
      push({
        ...step,
        status: attributionConfirmed ? 'PASS' : 'NOT_RUN',
        executed: true,
        passClaimed: false,
        operatorAttested: true,
        observed: attributionConfirmed
          ? 'operator attestation flag set — the locked writer-ownership observable (durable-store read / Hub writer signal) must be appended by the operator; zero Clinic writes expected while Clinic is stopped'
          : 'single-writer proof not confirmed',
        checks: [{ name: 'operator-writer-proof-attestation', ok: Boolean(attributionConfirmed), expected: '--attribution-confirmed with locked writer observable appended', observed: Boolean(attributionConfirmed) }],
      });
      continue;
    }

    // ---- harness HTTP steps ----
    if (step.id === 'hub-health-live' || step.id === 'hub-ready-durable-store' || step.id === 'hub-auth-permitted-role') {
      const r = await hubCall({ baseUrl, method: step.method, path: step.path, token: step.auth === 'bearer' ? token : null, timeoutMs, fetchImpl, now });
      const s = r.summary ?? {};
      const checks = [];
      checks.push({ name: `${step.id}:status`, ok: r.error === null && r.observedStatus === step.expectedStatus, expected: step.expectedStatus, observed: r.observedStatus ?? r.error });
      for (const [k, v] of Object.entries(step.expectedFields ?? {})) {
        checks.push({ name: `${step.id}:${k}`, ok: s[k] === v, expected: v, observed: s[k] ?? null });
      }
      if (step.expectedJobStorePattern) {
        const re = new RegExp(step.expectedJobStorePattern, 'i');
        checks.push({ name: `${step.id}:jobStore`, ok: typeof s.jobStore === 'string' && re.test(s.jobStore), expected: `/${step.expectedJobStorePattern}/i`, observed: s.jobStore ?? null });
      }
      const ok = checks.every((c) => c.ok);
      if (!ok && precheckIds.has(step.id) && !precheckFailed) precheckFailed = step.id;
      push({
        ...stepResult(step, { ok, observed: r.error ? `ERROR: ${r.error}` : `HTTP ${r.observedStatus} · ${r.bytes} B · sha256 ${r.sha256}`, checks }),
        request: r.request,
        observedStatus: r.observedStatus,
        bytes: r.bytes,
        responseSha256: r.sha256,
        responseSummary: r.summary,
        observedAtUtc: r.observedAtUtc,
      });
      continue;
    }

    // job create / readback / transitions keyed by product
    const product = step.product ? ctx.productForStep.get(step.product) : null;
    const jobId = product ? ctx.jobIds[product.id] : null;

    if (step.method === 'POST' && step.path === '/api/v1/migration/jobs' && step.expectedJobStage === 'REQUESTED') {
      const id = `${product.jobIdPrefix}-${stamp}`;
      const body = { ...(step.requestBody ?? {}), id };
      const r = await hubCall({ baseUrl, method: 'POST', path: step.path, token, body, timeoutMs, fetchImpl, now });
      const s = r.summary ?? {};
      const job = s.job ?? {};
      const checks = [
        { name: 'create:status', ok: r.error === null && r.observedStatus === step.expectedStatus, expected: step.expectedStatus, observed: r.observedStatus ?? r.error },
        { name: 'create:phi', ok: s.phi === false, expected: false, observed: s.phi ?? null },
        { name: 'create:jobId', ok: job.id === id, expected: id, observed: job.id ?? null },
        { name: 'create:stage', ok: job.stage === step.expectedJobStage, expected: step.expectedJobStage, observed: job.stage ?? null },
        { name: 'create:version', ok: job.version === step.expectedJobVersion, expected: step.expectedJobVersion, observed: job.version ?? null },
        { name: 'create:createdBy', ok: typeof job.createdBy === 'string' && job.createdBy.length > 0, expected: 'permitted synthetic role (non-empty createdBy)', observed: job.createdBy ?? null },
      ];
      const ok = checks.every((c) => c.ok);
      if (ok) { ctx.jobIds[product.id] = job.id; ctx.versions[product.id] = job.version; }
      push({
        ...stepResult(step, { ok, observed: r.error ? `ERROR: ${r.error}` : `HTTP ${r.observedStatus} · job ${job.id} · stage ${job.stage} · v${job.version} · sha256 ${r.sha256}`, checks }),
        request: r.request,
        observedStatus: r.observedStatus,
        bytes: r.bytes,
        responseSha256: r.sha256,
        responseSummary: r.summary,
        observedAtUtc: r.observedAtUtc,
      });
      continue;
    }

    if (step.method === 'POST' && typeof step.path === 'string' && step.path.endsWith('/transition')) {
      if (!jobId) {
        push({ ...step, status: 'FAIL', executed: true, passClaimed: false, observed: `job ${step.product} was not created (create step failed)` });
        continue;
      }
      const checks = [];
      let prevStage = 'REQUESTED';
      let prevVersion = ctx.versions[product.id];
      let last = null;
      let failure = null;
      for (const to of transitions) {
        const body = { to, expectedVersion: prevVersion, idempotencyKey: `${jobId}:${to}`, evidence: { synthetic: true, drill: 'G08-Reading-A' } };
        const r = await hubCall({ baseUrl, method: 'POST', path: resolveStepPath(step, ctx), token, body, timeoutMs, fetchImpl, now });
        last = r;
        const job = r.summary?.job ?? {};
        const ok = r.error === null && r.observedStatus === step.expectedStatus && job.stage === to && job.version === prevVersion + 1 && r.summary?.phi === false;
        checks.push({ name: `transition:${prevStage}->${to}`, ok, expected: `HTTP ${step.expectedStatus} stage=${to} version=${prevVersion + 1}`, observed: r.error ? `ERROR: ${r.error}` : `HTTP ${r.observedStatus} stage=${job.stage ?? '?'} version=${job.version ?? '?'}` });
        if (!ok) { failure = `transition to ${to} failed: ${r.error ?? `HTTP ${r.observedStatus} stage=${job.stage ?? '?'} version=${job.version ?? '?'}`}`; break; }
        prevStage = to;
        prevVersion = job.version;
        ctx.versions[product.id] = job.version;
      }
      const ok = !failure && checks.length === transitions.length && checks.every((c) => c.ok);
      push({
        ...stepResult(step, { ok, observed: failure ?? (ok ? `${transitions.length} transitions to COMPLETED · version ${prevVersion}` : 'transition sequence incomplete'), checks }),
        request: last?.request ?? null,
        observedStatus: last?.observedStatus ?? null,
        bytes: last?.bytes ?? 0,
        responseSha256: last?.sha256 ?? null,
        observedAtUtc: last?.observedAtUtc ?? null,
      });
      continue;
    }

    if (step.method === 'GET' && typeof step.path === 'string' && step.path.includes('JobId}')) {
      if (!jobId) {
        push({ ...step, status: 'FAIL', executed: true, passClaimed: false, observed: `job ${step.product} was not created (create step failed)` });
        continue;
      }
      const r = await hubCall({ baseUrl, method: 'GET', path: resolveStepPath(step, ctx), token, timeoutMs, fetchImpl, now });
      const job = r.summary?.job ?? {};
      const checks = [
        { name: 'readback:status', ok: r.error === null && r.observedStatus === step.expectedStatus, expected: step.expectedStatus, observed: r.observedStatus ?? r.error },
        { name: 'readback:phi', ok: r.summary?.phi === false, expected: false, observed: r.summary?.phi ?? null },
        { name: 'readback:jobId', ok: job.id === jobId, expected: jobId, observed: job.id ?? null },
        { name: 'readback:stage', ok: job.stage === step.expectedJobStage, expected: step.expectedJobStage, observed: job.stage ?? null },
        { name: 'readback:version', ok: job.version === ctx.versions[product.id], expected: ctx.versions[product.id], observed: job.version ?? null },
      ];
      const ok = checks.every((c) => c.ok);
      push({
        ...stepResult(step, { ok, observed: r.error ? `ERROR: ${r.error}` : `HTTP ${r.observedStatus} · job ${job.id} · stage ${job.stage} · v${job.version} · sha256 ${r.sha256}`, checks }),
        request: r.request,
        observedStatus: r.observedStatus,
        bytes: r.bytes,
        responseSha256: r.sha256,
        responseSummary: r.summary,
        observedAtUtc: r.observedAtUtc,
      });
      continue;
    }

    push({ ...step, status: 'NOT_RUN', passClaimed: false, observed: `no executor for step ${step.id}` });
  }
  // keep config step order
  return steps.map((s) => results.find((r) => r.id === s.id) ?? { ...s, status: 'NOT_RUN', passClaimed: false });
}

/**
 * Execute the configured Reading-A flow and build the evidence object. Writes nothing; the caller
 * (main / tests) decides whether to persist via writeEvidence(outPath, evidence).
 */
export async function runFlow({
  config,
  mode,
  configPath = null,
  outArg = null,
  tokenFile = null,
  env = process.env,
  operatorStopConfirmed = null,
  attributionConfirmed = false,
  timeoutMs = null,
  fetchImpl = fetch,
  now = () => new Date(),
  cwd = process.cwd(),
  repoRoot = REPO_ROOT,
  observeBuildId = true,
} = {}) {
  if (!MODES.includes(mode)) throw new ConfigError([`mode must be one of ${MODES.join(', ')}`]);
  const errors = validateConfig(config);
  if (errors.length) throw new ConfigError(errors);

  const timeout = timeoutMs ?? config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const buildIdUrl = config.buildIdUrl ?? ALLOWED_BUILD_ID_URL;
  const stopSet = config.scopeLock.stopSet ?? [];
  const startedDate = now();
  const startedAt = utc(startedDate);

  const prereqs = evaluatePrerequisites(config);
  let steps = evaluateSteps(config, prereqs);
  const needToken = config.steps.some((s) => s.actor === 'harness' && s.auth === 'bearer');
  let tokenInfo = { token: null, source: null };
  let buildBefore = null;
  let buildAfter = null;
  let verdict;
  let passClaimed = false;
  let reasons = [];
  let executedLive = false;
  let liveGateMissing = [];
  let writerProof = { hubJobIds: [], writerSignal: null, clinicWritesObserved: null, secondWriterObserved: null, operatorAttributionConfirmed: Boolean(attributionConfirmed) };

  const blockedSteps = steps.filter((s) => s.status === 'BLOCKED');

  if (mode === 'dry-run') {
    verdict = blockedSteps.length ? 'BLOCKED' : 'NOT_RUN';
    passClaimed = false;
    reasons = blockedSteps.length
      ? [
          'DRY_RUN only — Reading-A flow matrix evaluated against the prerequisite registry; every BLOCKED step names its exact unmet prerequisite id(s); no Hub call, no injection, NOT PASS',
          `unmet prerequisites: ${prereqs.blocking.map((p) => `${p.id} ${p.state}`).join('; ')}`,
        ]
      : ['DRY_RUN only — every prerequisite is marked met in this config, so the steps are NOT_RUN (dry-run never calls the Hub and never claims PASS); a real --record run with operator confirmations is required'];
  } else {
    // ---- record mode ----
    if (blockedSteps.length) {
      verdict = 'BLOCKED';
      passClaimed = false;
      reasons = [
        'Reading-A drill cannot start: unmet prerequisites block one or more steps — no Hub call, no injection',
        ...blockedSteps.map((s) => `${s.id}: BLOCKED by ${s.blockedBy.join(', ')}`),
      ];
    } else {
      // Every prerequisite is met with evidence. Check operator gate confirmations before any Hub call.
      const scopeLock = config.scopeLock;
      const trigger = config.trigger;
      const window = scopeLock.window;
      const gateMissing = [];
      const nowMs = startedDate.getTime();
      if (!window || !window.startUtc || !window.endUtc || !window.approvedBy) gateMissing.push('approved window missing (startUtc/endUtc/approvedBy)');
      else {
        const s = Date.parse(window.startUtc);
        const e = Date.parse(window.endUtc);
        if (!Number.isFinite(s) || !Number.isFinite(e) || nowMs < s || nowMs > e) gateMissing.push('now is outside the approved window');
      }
      if (!trigger || trigger.posted !== true || !trigger.reference) gateMissing.push('trigger SEPARATION VERIFIED reference missing');
      if (!operatorStopConfirmed) gateMissing.push('operator stop confirmation missing (--operator-stop-confirmed Clinic)');
      else if (!stopSet.includes(operatorStopConfirmed)) gateMissing.push(`confirmed stopped target "${operatorStopConfirmed}" is not in the locked stopSet [${stopSet.join(', ')}]`);
      if (needToken) {
        tokenInfo = loadToken({ tokenFile, env });
        if (!tokenInfo.token) gateMissing.push('missing permitted synthetic Hub token (env G08_HUB_TOKEN or --token-file); G08-P7 role/auth must be pinned');
      }
      if (!config.hub.baseUrl || config.hub.hostPinned !== true) gateMissing.push('Hub TEST host not pinned (hub.baseUrl null / hub.hostPinned false — G08-P4)');
      liveGateMissing = gateMissing;
      if (gateMissing.length) {
        verdict = 'BLOCKED';
        passClaimed = false;
        reasons = ['Reading-A --record refused before any Hub call (gate confirmations missing)', ...gateMissing];
      } else {
        buildBefore = await fetchBuildId({ url: buildIdUrl, fetchImpl, timeoutMs: timeout, now });
        steps = await executeReadingAFlow({ config, steps, token: tokenInfo.token, operatorStopConfirmed, attributionConfirmed, fetchImpl, timeoutMs: timeout, now, startedDate });
        executedLive = steps.some((s) => s.executed && s.actor === 'harness');
        writerProof = {
          hubJobIds: steps.flatMap((s) => (s.responseSummary?.job?.id ? [s.responseSummary.job.id] : [])).filter((v, i, a) => a.indexOf(v) === i),
          writerSignal: null,
          clinicWritesObserved: null,
          secondWriterObserved: null,
          operatorAttributionConfirmed: Boolean(attributionConfirmed),
          note: 'No HTTP endpoint exposes stage events/checkpoints; the operator/coordinator appends the locked writer observable before the gate row is recorded.',
        };
      }
    }
  }

  if (observeBuildId && !buildBefore) buildBefore = await fetchBuildId({ url: buildIdUrl, fetchImpl, timeoutMs: timeout, now });
  if (observeBuildId) buildAfter = await fetchBuildId({ url: buildIdUrl, fetchImpl, timeoutMs: timeout, now });
  const build = {
    before: buildBefore,
    after: buildAfter,
    unchanged: buildBefore?.ok && buildAfter?.ok ? buildBefore.buildId === buildAfter.buildId : null,
  };

  const finishedDate = now();
  const finishedAt = utc(finishedDate);

  if (mode === 'record') {
    if (!blockedSteps.length && !liveGateMissing.length) {
      const v = computeRecordVerdict({
        steps,
        prereqs,
        scopeLock: config.scopeLock,
        trigger: config.trigger,
        stopSet,
        window: config.scopeLock.window,
        operatorStopConfirmed,
        attributionConfirmed,
        build,
        now: finishedDate,
      });
      verdict = v.verdict;
      passClaimed = v.passClaimed;
      reasons = v.reasons;
    }
  }

  const outPath = resolveOutPath({ mode, outArg, finishedAt: finishedDate, cwd, repoRoot });
  const artifact = outPath ? artifactPathFor(outPath, repoRoot) : null;

  const unmetRecords = prereqs.blocking.map((p) => ({ id: p.id, chainRow: p.chainRow, state: p.state, label: p.label, owner: p.owner }));
  const stepsSummary = {
    total: steps.length,
    blocked: steps.filter((s) => s.status === 'BLOCKED').length,
    notRun: steps.filter((s) => s.status === 'NOT_RUN').length,
    passed: steps.filter((s) => s.status === 'PASS').length,
    failed: steps.filter((s) => s.status === 'FAIL').length,
    passClaimed: steps.filter((s) => s.passClaimed === true).length,
  };
  const primaryBlockedCounts = {};
  for (const s of steps.filter((x) => x.status === 'BLOCKED')) {
    primaryBlockedCounts[s.prerequisiteId] = (primaryBlockedCounts[s.prerequisiteId] ?? 0) + 1;
  }

  const evidence = {
    gate: 'G08',
    title: config.title,
    label: mode === 'dry-run' ? 'DRY_RUN' : 'RECORD',
    kind: mode === 'dry-run' ? 'DRY_RUN' : (passClaimed ? 'REAL_TEST' : 'REAL_TEST_NOT_PASS'),
    evidenceLabel: mode === 'dry-run' ? 'DRY_RUN' : (passClaimed ? 'REAL_TEST' : 'REAL_TEST_NOT_PASS'),
    mockOnly: false,
    passClaimed,
    verdict,
    verdictReasons: reasons,
    verdictNote: mode === 'dry-run'
      ? 'DRY_RUN — Reading-A flow matrix only: prerequisites are evaluated from the config registry and every unmet one makes the dependent steps BLOCKED with its exact id. No Hub call, no injection, no write on TEST other than this evidence file; never PASS.'
      : 'Verdict computed from the executed Hub flow plus the supplied confirmations. The operator appends the single-writer/attribution proof; the coordinator alone records the G08 gate row.',
    gateRow: { claimed: false, owner: 'coordinator', recorded: false, note: 'gate rows are recorded only by the coordinator' },
    environment: 'AWS TEST',
    flow: {
      name: config.flowName,
      kind: config.flowKind,
      scopeStatus: config.scopeStatus,
      reading: config.scopeLock.reading,
      scopeLockConfirmed: config.scopeLock.confirmed === true,
      mailboxRef: config.scopeLock.mailboxRef,
      flow: config.scopeLock.flow,
      stopSet,
      expectedAnswerer: config.scopeLock.expectedAnswerer,
      hubOnlyWriter: config.scopeLock.hubOnlyWriter === true,
      configPath: configPath ? artifactPathFor(path.resolve(cwd, configPath), repoRoot) : null,
      note: 'Reading A is founder-locked; the proposal-A provider-side probe is a separate NON-G08 probe (g08-proposal-a-probe.*) and is not G08 evidence.',
    },
    scopeLock: config.scopeLock,
    hub: {
      repo: config.hub.repo,
      sourceFile: config.hub.sourceFile,
      sourceRef: config.hub.sourceRef,
      sourceSha256: config.hub.sourceSha256 ?? null,
      apiPrefix: config.hub.apiPrefix,
      baseUrl: config.hub.baseUrl,
      hostPinned: config.hub.hostPinned === true,
      storeRequired: config.hub.storeRequired ?? null,
      endpoints: config.hub.endpoints,
      endpointGaps: config.hub.endpointGaps ?? [],
      transitionsHappyPath: config.hub.transitionsHappyPath,
    },
    trigger: config.trigger,
    injection: {
      performedByScript: false,
      executedByScript: false,
      stopSet,
      operatorStopConfirmed: operatorStopConfirmed ?? null,
      operatorStopStep: 'operator-stop-clinic',
      note: 'The script never stops/starts/restarts a container. The operator stops Clinic through the approved TEST path and passes --operator-stop-confirmed Clinic when running --record.',
    },
    attribution: {
      performedByScript: false,
      confirmedByFlag: Boolean(attributionConfirmed),
      method: 'operator-owned: locked Hub writer-ownership observable (durable-store read / writer signal) for jobs, stages and checkpoints; no Clinic writes while Clinic is stopped',
      note: 'http-app.ts has no endpoint exposing stage events/checkpoints; the operator/coordinator supplies the locked observable.',
    },
    syntheticSession: {
      used: Boolean(tokenInfo.token),
      authMode: mode === 'dry-run' ? 'none — dry-run makes no Hub call; token-authenticated steps are NOT_RUN/BLOCKED' : 'hub-token — permitted synthetic Hub role (token never printed, never written to evidence)',
      tokenSource: tokenInfo.source,
    },
    products: config.products,
    prerequisites: prereqs.records.map((p) => ({
      id: p.id,
      chainRow: p.chainRow,
      label: p.label,
      state: p.state,
      met: p.met,
      applicable: p.applicable,
      owner: p.owner,
      evidenceRef: p.evidenceRef,
      note: p.note,
    })),
    prerequisiteSummary: prereqs.summary,
    blockingPrerequisiteIds: prereqs.summary.blockingIds,
    unmetPrerequisites: unmetRecords,
    steps,
    stepsSummary,
    stepsBlockedByPrimaryPrerequisite: primaryBlockedCounts,
    blockedStepIds: steps.filter((s) => s.status === 'BLOCKED').map((s) => s.id),
    writerProof,
    buildId: buildBefore?.ok ? buildBefore.buildId : null,
    builtAt: buildBefore?.ok ? buildBefore.builtAt : null,
    buildIdBefore: buildBefore?.ok ? buildBefore.buildId : null,
    buildIdAfter: buildAfter?.ok ? buildAfter.buildId : null,
    buildUnchanged: build.unchanged,
    buildIdSource: { url: buildIdUrl, before: buildBefore, after: buildAfter },
    startedAt,
    finishedAt,
    artifact,
    liveHubCalls: executedLive ? steps.filter((s) => s.executed && s.actor === 'harness').length : 0,
    skipped: [],
    gatedSteps: steps.filter((s) => s.status === 'BLOCKED').map((s) => ({ step: s.id, prerequisiteId: s.prerequisiteId, blockedBy: s.blockedBy, status: 'BLOCKED' })),
    cleanup: config.cleanup ?? [],
    notes: [
      'Reading A (founder 2026-12-22T20:00Z): stop Clinic; complete independent Pharmacy Switch AND a second product migration through the Migration Hub; Hub is the only writer of jobs/stages/checkpoints; no Clinic dependency; synthetic data, AWS TEST only.',
      'DRY_RUN is not G08 evidence and never claims PASS. Every BLOCKED step carries its exact unmet prerequisite id(s) in blockedBy and its primary prerequisiteId.',
      'Hub endpoints are transcribed read-only from kfb-migration-hub apps/migration-api/src/http-app.ts @ origin/main 06432ebfdff2cf87adb78736cb74ac3790b3ed43 (sha256 32aaaaf54b2cf77d6ab97d0fb0cc86ad9a7aeb4d98ee3723ae311539d767ee2a).',
      'No tokens, cookies, authorization headers or response bodies are recorded; only status, byte size, sha256 and extracted job/health fields.',
    ],
  };

  if (tokenInfo.token && JSON.stringify(evidence).includes(tokenInfo.token)) {
    throw new Error('refusing to build evidence: synthetic token material would appear in the artifact');
  }
  return { evidence, outPath };
}

export function parseArgs(argv, { cwd = process.cwd() } = {}) {
  const args = {
    mode: null,
    configPath: null,
    out: null,
    tokenFile: null,
    operatorStopConfirmed: null,
    attributionConfirmed: false,
    json: false,
    help: false,
    timeoutMs: null,
  };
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
      case '--dry-run':
        modes.push('dry-run');
        break;
      case '--record':
        modes.push('record');
        break;
      case '--config':
        args.configPath = take();
        break;
      case '--out':
        args.out = take();
        break;
      case '--token-file':
        args.tokenFile = take();
        break;
      case '--operator-stop-confirmed':
        args.operatorStopConfirmed = take();
        break;
      case '--attribution-confirmed':
        args.attributionConfirmed = true;
        break;
      case '--timeout-ms': {
        const n = Number(take());
        if (!Number.isInteger(n) || n < 1000 || n > 120000) throw new Error('--timeout-ms must be an integer between 1000 and 120000');
        args.timeoutMs = n;
        break;
      }
      case '--json':
        args.json = true;
        break;
      case '--help':
      case '-h':
        args.help = true;
        break;
      default:
        throw new Error(`unknown argument: ${flag}`);
    }
  }
  if (!args.help) {
    if (modes.length !== 1) throw new Error('specify exactly one of --dry-run or --record');
    args.mode = modes[0];
    if (args.configPath) args.configPath = path.isAbsolute(args.configPath) ? args.configPath : path.resolve(cwd, args.configPath);
    else args.configPath = DEFAULT_CONFIG_PATH;
  }
  return args;
}

export function usage() {
  return [
    'G08 Reading-A flow harness — stop Clinic; Pharmacy Switch + second product migration through the Migration Hub (AWS TEST only; synthetic data). No injection.',
    '',
    'Usage:',
    '  node platform/test/separation-drills/g08-flow.mjs --dry-run [--out <file containing "dryrun">] [options]',
    '  node platform/test/separation-drills/g08-flow.mjs --record [--operator-stop-confirmed Clinic] [--attribution-confirmed] [options]',
    '',
    'Options:',
    '  --config <path>                         Reading-A flow config JSON (default: g08-flow.config.json next to this script)',
    '  --out <path>                            dry-run: inside repo and named *dryrun*; record: default _docs/separation-drills/evidence/G08-<utc>.json',
    '  --operator-stop-confirmed <target>      record only: operator attests the locked stop-set target (Clinic) is stopped (never done by this script)',
    '  --attribution-confirmed                 record only: operator attests the locked single-writer observable was collected',
    '  --token-file <path>                     permitted synthetic Hub token (JSON or raw) for bearer steps; env G08_HUB_TOKEN wins; never printed or recorded',
    '  --timeout-ms <n>                        per-request timeout, 1000..120000 (default config timeoutMs or 20000)',
    '  --json                                  print the full evidence JSON to stdout instead of the summary',
    '  --help                                  show this help',
    '',
    'Honesty: every Reading-A step reports BLOCKED with the exact unmet prerequisite id(s) (G08-P1..G08-P8) until they are met in the config with evidenceRefs.',
    '--dry-run is labelled DRY_RUN, makes no Hub call and never claims PASS. --record refuses (verdict BLOCKED, no Hub call) while any step is blocked; it can report a PASS',
    'candidate only when every prerequisite is met and the scope lock, trigger, approved window, operator stop, attribution and unchanged build-id are supplied.',
    'Exit codes: 0 = record PASS candidate; 3 = completed, not PASS; 2 = BLOCKED / refused / config error; 1 = usage error.',
  ].join('\n');
}

export function formatSummary(evidence, outPath = null) {
  const lines = [];
  lines.push(`G08 Reading-A — label ${evidence.label} · kind ${evidence.kind} · flow ${evidence.flow?.name ?? '?'}`);
  lines.push(`buildId ${evidence.buildId ?? 'unavailable'}${evidence.builtAt ? ` (builtAt ${evidence.builtAt})` : ''}${evidence.buildUnchanged === false ? ' — CHANGED during run' : ''}`);
  lines.push(`scopeLock confirmed: ${evidence.scopeLock?.confirmed === true ? `yes (${evidence.scopeLock.mailboxRef})` : 'NO'}`);
  lines.push(`prerequisites: ${evidence.prerequisites.map((p) => `${p.id} ${p.state}${p.applicable === false ? ' (n/a)' : ''}`).join(' · ')}`);
  lines.push(`steps (${evidence.steps.length}):`);
  for (const s of evidence.steps) {
    lines.push(`  ${String(s.status).padEnd(8)} ${String(s.id).padEnd(28)} primary ${String(s.prerequisiteId).padEnd(8)}${s.blockedBy.length ? `  blockedBy ${s.blockedBy.join(', ')}` : ''}${s.observed ? `  ${s.observed}` : ''}`);
  }
  lines.push(`stepsSummary: ${JSON.stringify(evidence.stepsSummary)}`);
  lines.push(`verdict: ${evidence.verdict}${evidence.passClaimed ? '' : '  (passClaimed=false)'}`);
  for (const r of evidence.verdictReasons ?? []) lines.push(`  - ${r}`);
  lines.push(`evidence: ${outPath ? artifactPathFor(outPath) : '(not written — dry-run without --out)'}`);
  return lines.join('\n');
}

async function main(argv) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (e) {
    console.error(`usage error: ${e.message}`);
    console.error('run with --help for usage');
    return 1;
  }
  if (args.help) {
    console.log(usage());
    return 0;
  }
  let config;
  try {
    config = JSON.parse(readFileSync(args.configPath, 'utf8'));
  } catch (e) {
    console.error(`BLOCKED: cannot read config ${artifactPathFor(args.configPath)}: ${e.message}`);
    return 2;
  }
  try {
    const { evidence, outPath } = await runFlow({
      config,
      mode: args.mode,
      configPath: args.configPath,
      outArg: args.out,
      tokenFile: args.tokenFile,
      operatorStopConfirmed: args.operatorStopConfirmed,
      attributionConfirmed: args.attributionConfirmed,
      timeoutMs: args.timeoutMs,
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
    console.error(`g08-flow: ${e && e.message ? e.message : e}`);
    return 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
