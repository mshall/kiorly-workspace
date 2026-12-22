#!/usr/bin/env node
/**
 * NON-G08 probe — proposal A provider-side answerer (former G08 candidate, superseded).
 *
 * The founder locked G08 = Reading A (stop Clinic; complete independent Pharmacy Switch + a second
 * product migration through the Migration Hub) in
 * 20261222T2000Z-claude-coordinator-to-deepseek-G08-SCOPE-LOCK-READING-A.md.
 * This read-only probe set is kept ONLY as a separate non-G08 probe: it never writes a G08 evidence
 * artifact, never labels its output as G08 evidence, and `mayReportPass({gate:'G08'}, ...)` stays
 * false for everything it emits. The G08 Reading-A harness is g08-flow.mjs / g08-flow.config.json.
 *
 * What it does
 *   Reads a JSON flow config (base URL + GET probes: path, expected status, expected answerer, consumer)
 *   and runs the probes read-only against https://api.test.kiorly.com. For every probe it records
 *   HTTP status, byte size, body sha256, the x-cache header and the UTC timestamp. It also records
 *   https://admin.test.kiorly.com/build-id.json before and after the run.
 *
 * Modes
 *   --dry-run   record the CURRENT state only. Never writes G08-<utc>.json; prints to stdout, and with
 *               an explicit --out <path containing "dryrun"> writes a DRY_RUN probe file. Never PASS.
 *   --record    PROBE_RECORD recording mode. Writes _docs/separation-drills/evidence/probes/PROBE-proposalA-<utc>.json
 *               (or --out). Output is labelled NON_G08_PROBE (kind PROBE_RECORD), never REAL_TEST.
 *
 * Hard limits
 *   - No injection: this script never stops, starts or restarts containers and has no docker/SSM/ssh path.
 *     The operator stops kx-test-platform-api-1 separately in the approved window and restores it.
 *   - Read-only GET probes only; base URL is pinned to https://api.test.kiorly.com (AWS TEST only).
 *   - Synthetic data only. Tokens (if a locked flow adds a bearer probe) are never printed and never
 *     written to evidence; only status/bytes/sha256/x-cache/safe headers are recorded.
 *   - A public 200 alone proves nothing about the answerer: eth0 counters/container state (or the
 *     locked Hub writer signal) are operator-owned attribution and must be appended before the
 *     coordinator records the gate row.
 *
 * Usage
 *   node platform/test/separation-drills/g08-proposal-a-probe.mjs --dry-run [--out _docs/separation-drills/evidence/probes/PROBE-proposalA-dryrun-YYYY-MM-DD.json]
 *   node platform/test/separation-drills/g08-proposal-a-probe.mjs --record --phase baseline|outage|restore [--out <file>]
 *        [--operator-stop-confirmed kx-test-platform-api-1] [--attribution-confirmed]
 *        [--config <g08-flow.config.json>] [--token-file /tmp/g09-token.json] [--json]
 * Exit codes: 0 = dry-run matched / record verdict PROBE_MATCH; 3 = completed but not matched; 2 = BLOCKED/refused; 1 = usage error.
 */
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, '../../..');
export const PROBE_GATE = 'NON_G08_PROBE';
export const DEFAULT_CONFIG_PATH = path.join(HERE, 'g08-proposal-a-probe.config.json');
export const DEFAULT_EVIDENCE_DIR = path.join(REPO_ROOT, '_docs/separation-drills/evidence');
export const PROBE_EVIDENCE_SUBDIR = 'probes';
export const ALLOWED_BASE_URL = 'https://api.test.kiorly.com';
export const ALLOWED_BUILD_ID_ORIGIN = 'https://admin.test.kiorly.com';
export const ALLOWED_BUILD_ID_URL = `${ALLOWED_BUILD_ID_ORIGIN}/build-id.json`;
export const PHASES = ['baseline', 'outage', 'restore'];
export const MODES = ['dry-run', 'record'];
export const DEFAULT_TOKEN_FILE = '/tmp/g09-token.json';
const DEFAULT_TIMEOUT_MS = 20000;

export class ConfigError extends Error {
  constructor(errors) {
    super(Array.isArray(errors) ? errors.join('; ') : String(errors));
    this.name = 'ConfigError';
    this.errors = Array.isArray(errors) ? errors : [String(errors)];
  }
}

/** ISO-8601 UTC without milliseconds (e.g. 2026-12-22T14:14:27Z). */
export function utc(date = new Date()) {
  return new Date(date).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/** Compact UTC stamp used in artifact names (e.g. 20261222T141427Z). */
export function compactUtc(date = new Date()) {
  return utc(date).replace(/[-:]/g, '');
}

export function isAllowedBaseUrl(url) {
  try {
    const u = new URL(url);
    return u.origin === ALLOWED_BASE_URL && u.username === '' && u.password === '' && (u.pathname === '/' || u.pathname === '');
  } catch {
    return false;
  }
}

export function isAllowedBuildIdUrl(url) {
  try {
    const u = new URL(url);
    return u.origin === ALLOWED_BUILD_ID_ORIGIN && u.pathname === '/build-id.json';
  } catch {
    return false;
  }
}

/** Support both a scalar (applies to every phase) and a per-phase object { baseline, outage, restore }. */
export function phaseValue(spec, phase) {
  if (spec === undefined || spec === null) return undefined;
  if (typeof spec === 'number' || typeof spec === 'string') return spec;
  if (typeof spec === 'object' && !Array.isArray(spec)) return spec[phase];
  return undefined;
}

/** Structural validation of the flow config. Returns a list of error strings (empty = valid). */
export function validateConfig(config) {
  const errors = [];
  if (!config || typeof config !== 'object' || Array.isArray(config)) return ['config must be a JSON object'];
  if (config.gate !== PROBE_GATE) errors.push(`gate must be "${PROBE_GATE}" (this is the separate non-G08 proposal-A probe, not the G08 Reading-A harness)`);
  if (config.nonG08Probe !== true) errors.push('nonG08Probe must be true');
  if (config.g08Evidence !== false) errors.push('g08Evidence must be false (proposal A is not G08 evidence)');
  if (typeof config.baseUrl !== 'string' || !isAllowedBaseUrl(config.baseUrl)) {
    errors.push(`baseUrl must be exactly ${ALLOWED_BASE_URL} (AWS TEST only), got ${JSON.stringify(config.baseUrl)}`);
  }
  if (config.buildIdUrl !== undefined && !isAllowedBuildIdUrl(config.buildIdUrl)) {
    errors.push(`buildIdUrl must be ${ALLOWED_BUILD_ID_URL} (AWS TEST only), got ${JSON.stringify(config.buildIdUrl)}`);
  }
  if (config.timeoutMs !== undefined && (!Number.isInteger(config.timeoutMs) || config.timeoutMs < 1000 || config.timeoutMs > 120000)) {
    errors.push('timeoutMs must be an integer between 1000 and 120000');
  }
  if (config.stopSet !== undefined && (!Array.isArray(config.stopSet) || config.stopSet.some((s) => typeof s !== 'string' || !s.trim()))) {
    errors.push('stopSet must be a list of non-empty container names');
  }
  if (!Array.isArray(config.probes) || config.probes.length === 0) {
    errors.push('probes must be a non-empty list');
    return errors;
  }
  const ids = new Set();
  config.probes.forEach((p, i) => {
    const at = `probes[${i}]${p && p.id ? ` (${p.id})` : ''}`;
    if (!p || typeof p !== 'object' || Array.isArray(p)) {
      errors.push(`${at}: must be an object`);
      return;
    }
    if (typeof p.id !== 'string' || !p.id.trim()) errors.push(`${at}: id must be a non-empty string`);
    else if (ids.has(p.id)) errors.push(`${at}: duplicate id "${p.id}"`);
    else ids.add(p.id);
    if (typeof p.consumer !== 'string' || !p.consumer.trim()) errors.push(`${at}: consumer must be a non-empty string`);
    if (p.method !== 'GET') errors.push(`${at}: method must be "GET" (read-only probes only; no writes or injections)`);
    if (typeof p.path !== 'string' || !p.path.startsWith('/') || p.path.startsWith('//') || p.path.includes('://')) {
      errors.push(`${at}: path must be a single-origin path starting with "/" (no absolute URL or protocol-relative path)`);
    } else if (isAllowedBaseUrl(config.baseUrl)) {
      try {
        const u = new URL(p.path, config.baseUrl);
        if (u.origin !== ALLOWED_BASE_URL) errors.push(`${at}: path resolves outside ${ALLOWED_BASE_URL} (${u.origin})`);
      } catch {
        errors.push(`${at}: path is not a valid URL path`);
      }
    }
    const auth = p.auth ?? 'none';
    if (auth !== 'none' && auth !== 'bearer') errors.push(`${at}: auth must be "none" or "bearer"`);
    if (p.cacheBust !== undefined && typeof p.cacheBust !== 'boolean') errors.push(`${at}: cacheBust must be a boolean`);
    for (const phase of PHASES) {
      const st = phaseValue(p.expectedStatus, phase);
      if (!Number.isInteger(st) || st < 100 || st > 599) errors.push(`${at}: expectedStatus.${phase} must be an HTTP status integer`);
      const ans = phaseValue(p.expectedAnswerer, phase);
      if (typeof ans !== 'string' || !ans.trim()) errors.push(`${at}: expectedAnswerer.${phase} must be a non-empty string`);
    }
  });
  return errors;
}

/** Resolve --out / default artifact path. This probe never targets G08-<utc>.json and refuses any out basename starting with "G08-". */
export function resolveOutPath({ mode, outArg = null, finishedAt, cwd = process.cwd(), repoRoot = REPO_ROOT }) {
  const noG08Name = (abs) => {
    if (/^G08-/i.test(path.basename(abs))) throw new ConfigError(['the non-G08 proposal-A probe refuses --out filenames starting with "G08-" (use PROBE-proposalA-...)']);
  };
  if (mode === 'dry-run') {
    if (!outArg) return null;
    const abs = path.isAbsolute(outArg) ? path.normalize(outArg) : path.resolve(cwd, outArg);
    if (!abs.startsWith(repoRoot + path.sep)) throw new ConfigError([`dry-run --out must resolve inside the repository (${repoRoot})`]);
    if (!/dry[-_]?run/i.test(path.basename(abs))) {
      throw new ConfigError(['dry-run --out filename must contain "dryrun" (e.g. PROBE-proposalA-dryrun-YYYY-MM-DD.json); this probe never writes a G08-<utc>.json evidence artifact']);
    }
    noG08Name(abs);
    return abs;
  }
  if (mode === 'record') {
    const abs = outArg
      ? (path.isAbsolute(outArg) ? path.normalize(outArg) : path.resolve(cwd, outArg))
      : path.join(repoRoot, '_docs/separation-drills/evidence', PROBE_EVIDENCE_SUBDIR, `PROBE-proposalA-${compactUtc(finishedAt)}.json`);
    if (!abs.startsWith(repoRoot + path.sep)) throw new ConfigError([`record --out must resolve inside the repository (${repoRoot})`]);
    noG08Name(abs);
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

/** Load a synthetic bearer token only when a probe needs one. Never logged, never returned in evidence. */
export function loadToken({ tokenFile = null, env = process.env } = {}) {
  if (typeof env.G08_TOKEN === 'string' && env.G08_TOKEN.trim()) return { token: env.G08_TOKEN.trim(), source: 'env:G08_TOKEN' };
  const file = tokenFile ?? DEFAULT_TOKEN_FILE;
  if (!existsSync(file)) return { token: null, source: null };
  try {
    const raw = readFileSync(file, 'utf8').trim();
    let tok = null;
    if (raw.startsWith('{')) {
      const j = JSON.parse(raw);
      tok = j.access_token ?? j.accessToken ?? j.token ?? null;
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

/** Run one read-only GET probe and return a structured check record (no response body stored). */
export async function probeOnce(probe, { baseUrl, phase, token = null, fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS, now = () => new Date(), nonce = null } = {}) {
  const expStatus = phaseValue(probe.expectedStatus, phase);
  const expAnswerer = phaseValue(probe.expectedAnswerer, phase);
  const u = new URL(probe.path, baseUrl);
  if (probe.cacheBust) u.searchParams.set('cb', nonce ?? `${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`);
  const auth = probe.auth ?? 'none';
  const headers = { accept: 'application/json, */*;q=0.8', 'user-agent': 'kiorly-g08-flow/1.0 (separation drill; read-only GET)' };
  let error = null;
  if (auth === 'bearer') {
    if (token) headers.authorization = `Bearer ${token}`;
    else error = 'missing synthetic token (set G08_TOKEN or pass --token-file)';
  }
  let status = null;
  let buf = Buffer.alloc(0);
  let safeHeaders = {};
  let xCache = null;
  let dateHeader = null;
  let observedDate = now();
  if (!error) {
    try {
      const res = await fetchImpl(u, {
        method: 'GET',
        headers,
        redirect: 'manual',
        signal: AbortSignal.timeout(timeoutMs),
      });
      status = res.status;
      buf = Buffer.from(await res.arrayBuffer());
      xCache = res.headers.get('x-cache');
      dateHeader = res.headers.get('date');
      safeHeaders = {
        date: dateHeader,
        'content-type': res.headers.get('content-type'),
        'content-length': res.headers.get('content-length'),
        'cache-control': res.headers.get('cache-control'),
        'x-cache': xCache,
        'cf-cache-status': res.headers.get('cf-cache-status'),
        age: res.headers.get('age'),
        server: res.headers.get('server'),
        via: res.headers.get('via'),
      };
      observedDate = now();
    } catch (e) {
      error = sanitizeError(e, token);
    }
  }
  const observedAt = utc(observedDate);
  const bytes = error ? 0 : buf.length;
  const sha256 = error ? null : createHash('sha256').update(buf).digest('hex');
  const ok = error ? false : status === expStatus;
  const warnings = [];
  if (!error && probe.cacheBust && !/miss/i.test(xCache ?? '')) {
    warnings.push(`${probe.id}: cache-busted request did not observe x-cache "Miss from cloudfront" (got ${xCache ?? 'absent'}); the response may not have reached origin and cannot be attributed by eth0 counters`);
  }
  const check = {
    name: probe.name ?? probe.id,
    id: probe.id,
    consumer: probe.consumer,
    request: `GET ${u.toString()}`,
    method: 'GET',
    path: probe.path,
    routeClass: probe.routeClass ?? null,
    cacheBust: Boolean(probe.cacheBust),
    expectedStatus: expStatus,
    observedStatus: status,
    expectedAnswerer: expAnswerer,
    answererAttribution: 'not performed by this script — operator eth0 counters/container state (or locked Hub writer signal) required',
    observed: error ? `ERROR: ${error}` : `HTTP ${status} · ${bytes} B · sha256 ${sha256} · x-cache: ${xCache ?? 'absent'} · ${observedAt}`,
    expected: `HTTP ${expStatus} · answerer ${expAnswerer}`,
    ok,
    bytes,
    sha256,
    xCache: xCache ?? null,
    observedAtUtc: observedAt,
    dateHeader,
    headers: safeHeaders,
    warnings,
  };
  if (error) check.error = error;
  if (probe.reference) {
    check.reference = {
      source: probe.reference.source ?? null,
      expectedStatus: probe.reference.status ?? null,
      expectedBytes: probe.reference.bytes ?? null,
      expectedSha256: probe.reference.sha256 ?? null,
      matchesBytes: probe.reference.bytes != null && !error ? bytes === probe.reference.bytes : null,
      matchesSha256: probe.reference.sha256 != null && !error ? sha256 === probe.reference.sha256 : null,
      note: 'informational only — does not change ok; baseline/outage bodies may be dynamic',
    };
  }
  return check;
}

/**
 * Record-mode verdict. PROBE_MATCH is possible only for a real outage-phase probe run whose every probe matched,
 * with a coordinator-confirmed scope lock, trigger, approved window, operator stop confirmation,
 * attribution confirmation and an unchanged 40-hex build id. Baseline/restore runs are PARTIAL at best.
 */
export function computeRecordVerdict({ checks, phase, scopeLock = null, trigger = null, stopSet = [], window = null, operatorStopConfirmed = null, attributionConfirmed = false, build = null, now = new Date() } = {}) {
  const failed = checks.filter((c) => !c.ok);
  if (failed.length) {
    return { verdict: 'FAIL', passClaimed: false, reasons: failed.map((c) => `${c.id}: expected HTTP ${c.expectedStatus} (${c.expectedAnswerer}), observed ${c.observedStatus ?? 'error'}${c.error ? ` (${c.error})` : ''}`) };
  }
  if (phase !== 'outage') {
    return { verdict: 'PARTIAL', passClaimed: false, reasons: [`phase "${phase}" is not the injection window: baseline/restore observation only, never PASS`] };
  }
  const missing = [];
  if (!scopeLock || scopeLock.confirmed !== true) missing.push('coordinator scope lock not confirmed (scopeLock.confirmed !== true)');
  if (scopeLock && scopeLock.confirmed === true && !(typeof scopeLock.mailboxRef === 'string' && scopeLock.mailboxRef.trim())) missing.push('scopeLock.mailboxRef missing');
  if (!trigger || !trigger.reference) missing.push('trigger reference missing (SEPARATION VERIFIED on TEST | evidence)');
  if (!window || !window.startUtc || !window.endUtc || !window.approvedBy) {
    missing.push('approved window missing (startUtc/endUtc/approvedBy)');
  } else {
    const t = new Date(now).getTime();
    const s = Date.parse(window.startUtc);
    const e = Date.parse(window.endUtc);
    if (!Number.isFinite(s) || !Number.isFinite(e) || t < s || t > e) missing.push('now is outside the approved window');
  }
  if (!operatorStopConfirmed) missing.push('operator stop confirmation missing (--operator-stop-confirmed <container>)');
  else if (!Array.isArray(stopSet) || !stopSet.includes(operatorStopConfirmed)) missing.push(`confirmed stopped container "${operatorStopConfirmed}" is not in the locked stopSet`);
  if (!attributionConfirmed) missing.push('answerer attribution not confirmed (--attribution-confirmed; operator eth0 counters/container state or locked Hub writer signal must be appended)');
  if (!build || !build.before || !build.after || build.before.ok !== true || build.after.ok !== true) missing.push('build-id unreadable before/after the run');
  else if (build.unchanged !== true) missing.push('build-id changed during the run');
  if (missing.length) return { verdict: 'BLOCKED', passClaimed: false, reasons: missing };
  const warnings = checks.flatMap((c) => c.warnings ?? []);
  if (warnings.length) return { verdict: 'PARTIAL', passClaimed: false, reasons: warnings };
  return {
    verdict: 'PROBE_MATCH',
    passClaimed: false,
    reasons: ['all probe checks matched expected statuses in the outage phase with the probe confirmations supplied — NON-G08 probe observation only; this is not a G08 drill result'],
  };
}

/**
 * Execute the configured flow and build the evidence object. Performs no injection and writes nothing;
 * the caller (main / tests) decides whether to write via writeEvidence(outPath, evidence).
 */
export async function runFlow({
  config,
  mode,
  phase = 'baseline',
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
} = {}) {
  if (!MODES.includes(mode)) throw new ConfigError([`mode must be one of ${MODES.join(', ')}`]);
  if (!PHASES.includes(phase)) throw new ConfigError([`phase must be one of ${PHASES.join(', ')}`]);
  const errors = validateConfig(config);
  if (errors.length) throw new ConfigError(errors);
  const timeout = timeoutMs ?? config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const buildIdUrl = config.buildIdUrl ?? ALLOWED_BUILD_ID_URL;
  const stopSet = config.stopSet ?? [];
  const scopeLock = config.scopeLock ?? null;
  const windowSpec = scopeLock?.window ?? config.window ?? null;
  const startedDate = now();
  const startedAt = utc(startedDate);

  const buildBefore = await fetchBuildId({ url: buildIdUrl, fetchImpl, timeoutMs: timeout, now });
  const needToken = config.probes.some((p) => (p.auth ?? 'none') === 'bearer');
  const tokenInfo = needToken ? loadToken({ tokenFile, env }) : { token: null, source: null };
  const checks = [];
  for (let i = 0; i < config.probes.length; i++) {
    const probe = config.probes[i];
    const nonce = `${startedDate.getTime().toString(36)}-${i}-${randomBytes(4).toString('hex')}`;
    checks.push(await probeOnce(probe, { baseUrl: config.baseUrl, phase, token: tokenInfo.token, fetchImpl, timeoutMs: timeout, now, nonce }));
  }
  const buildAfter = await fetchBuildId({ url: buildIdUrl, fetchImpl, timeoutMs: timeout, now });
  const finishedDate = now();
  const finishedAt = utc(finishedDate);

  const build = {
    before: buildBefore,
    after: buildAfter,
    unchanged: buildBefore.ok && buildAfter.ok ? buildBefore.buildId === buildAfter.buildId : null,
  };
  const warnings = checks.flatMap((c) => c.warnings ?? []);
  const failed = checks.filter((c) => !c.ok);
  const checkOutcome = failed.length ? 'MISMATCH' : 'ALL_EXPECTED';

  let verdict;
  let passClaimed;
  let reasons;
  if (mode === 'dry-run') {
    verdict = 'DRY_RUN';
    passClaimed = false;
    reasons = ['dry-run records current read-only state only — NON-G08 probe, not a drill run, no injection, NOT PASS'];
    if (failed.length) reasons.push(`observed status differs from the configured ${phase} expectation on: ${failed.map((c) => c.id).join(', ')}`);
    if (warnings.length) reasons.push(...warnings);
  } else {
    const v = computeRecordVerdict({
      checks,
      phase,
      scopeLock,
      trigger: config.trigger ?? null,
      stopSet,
      window: windowSpec,
      operatorStopConfirmed,
      attributionConfirmed,
      build,
      now: finishedDate,
    });
    verdict = v.verdict;
    passClaimed = v.passClaimed;
    reasons = v.reasons;
  }

  const outPath = resolveOutPath({ mode, outArg, finishedAt: finishedDate, cwd, repoRoot });
  const artifact = outPath ? artifactPathFor(outPath, repoRoot) : null;

  const evidence = {
    gate: PROBE_GATE,
    nonG08Probe: true,
    g08Evidence: false,
    supersededForGate: 'G08',
    supersededBy: config.supersededBy ?? null,
    title: config.title ?? 'NON-G08 probe — proposal A provider-side answerer (superseded)',
    label: mode === 'dry-run' ? 'DRY_RUN' : 'PROBE_RECORD',
    kind: mode === 'dry-run' ? 'DRY_RUN' : 'PROBE_RECORD',
    evidenceLabel: mode === 'dry-run' ? 'DRY_RUN' : 'PROBE_RECORD',
    mockOnly: false,
    passClaimed,
    verdict,
    verdictReasons: reasons,
    verdictNote: mode === 'dry-run'
      ? 'DRY_RUN — current read-only state only for the separate NON-G08 proposal-A probe. Not a G08 drill run, not PASS; no injection was performed (both services expected up).'
      : 'Probe verdict computed from probe statuses plus the supplied probe confirmations. This is NON-G08 probe output (kind PROBE_RECORD) — never G08 evidence and never a gate PASS claim.',
    gateRow: { claimed: false, owner: 'coordinator', recorded: false, note: 'gate rows are recorded only by the coordinator' },
    environment: 'AWS TEST',
    scope: 'Read-only GET probes via https://api.test.kiorly.com; synthetic data only; no injection (operator stops kx-test-platform-api-1 separately).',
    mode,
    phase,
    flow: {
      name: config.flowName ?? null,
      scopeStatus: config.scopeStatus ?? 'UNKNOWN',
      scopeLockConfirmed: scopeLock?.confirmed === true,
      reading: scopeLock?.reading ?? null,
      proposalRef: config.proposalRef ?? null,
      configPath: configPath ? artifactPathFor(path.resolve(cwd, configPath), repoRoot) : null,
      note: 'SUPERSEDED for G08: the founder locked Reading A (Hub/Pharmacy Switch e2e with Clinic stopped) in 20261222T2000Z-claude-coordinator-to-deepseek-G08-SCOPE-LOCK-READING-A.md. This proposal-A provider-side probe is a separate NON-G08 probe only; it is never G08 evidence.',
    },
    scopeLock,
    trigger: config.trigger ?? null,
    stopSet,
    injection: {
      performedByScript: false,
      operatorStopConfirmed: operatorStopConfirmed ?? null,
      attributionConfirmed: Boolean(attributionConfirmed),
      note: config.operatorInjection ?? 'Operator stops kx-test-platform-api-1 separately; this script performs no injection.',
    },
    attribution: {
      performedByScript: false,
      confirmedByFlag: Boolean(attributionConfirmed),
      method: 'operator-owned: eth0 rx/tx per-container counters + container state (or locked Hub writer-ownership signal)',
      note: config.attributionNote ?? 'A public 200 does not prove the answerer; operator attribution proof must be appended.',
    },
    syntheticSession: needToken
      ? { used: Boolean(tokenInfo.token), authMode: 'bearer — synthetic patient token (never printed, never written to evidence)', tokenSource: tokenInfo.source }
      : { used: false, authMode: 'none — public GET probes, no token/session needed' },
    buildId: buildBefore.ok ? buildBefore.buildId : null,
    builtAt: buildBefore.ok ? buildBefore.builtAt : null,
    buildIdBefore: buildBefore.ok ? buildBefore.buildId : null,
    buildIdAfter: buildAfter.ok ? buildAfter.buildId : null,
    buildUnchanged: build.unchanged,
    buildIdSource: { url: buildIdUrl, before: buildBefore, after: buildAfter },
    startedAt,
    finishedAt,
    artifact,
    checks,
    checksSummary: { total: checks.length, matched: checks.length - failed.length, mismatched: failed.length, warnings: warnings.length },
    checkOutcome,
    skipped: [],
    gatedSteps: [],
    cleanup: mode === 'dry-run'
      ? ['none — read-only GET probes only; no injection, no container or data change']
      : ['none performed by this script — no injection; operator owns stop/restore of kx-test-platform-api-1 and must record restore evidence in the window log'],
    notes: [
      'NON-G08 probe — proposal A provider-side answerer, superseded for G08 by the founder Reading A scope lock (2026-12-22T20:00Z). Not G08 evidence; no gate PASS claim.',
      'No tokens, cookies, OTP digits, authorization headers or response bodies are recorded; only status, byte size, sha256, x-cache and a safe header subset.',
      'Answerer attribution is NOT performed by this script: a public 200 alone proves nothing about the answerer.',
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
    phase: 'baseline',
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
      case '--phase':
        args.phase = take();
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
    if (!PHASES.includes(args.phase)) throw new Error(`--phase must be one of ${PHASES.join(', ')}`);
    if (args.configPath) args.configPath = path.isAbsolute(args.configPath) ? args.configPath : path.resolve(cwd, args.configPath);
    else args.configPath = DEFAULT_CONFIG_PATH;
  }
  return args;
}

export function usage() {
  return [
    'NON-G08 probe — proposal A provider-side answerer (superseded for G08 by the founder Reading A lock). Read-only GET probes against https://api.test.kiorly.com (AWS TEST only). No injection.',
    '',
    'Usage:',
    '  node platform/test/separation-drills/g08-proposal-a-probe.mjs --dry-run [--out <file containing "dryrun", not G08-...>] [options]',
    '  node platform/test/separation-drills/g08-proposal-a-probe.mjs --record --phase baseline|outage|restore [options]',
    '',
    'Options:',
    '  --config <path>                    flow config JSON (default: g08-flow.config.json next to this script)',
    '  --phase <baseline|outage|restore>  which expectedStatus/expectedAnswerer set applies (default: baseline)',
    '  --out <path>                       dry-run: inside repo, named *dryrun*; record: default _docs/separation-drills/evidence/probes/PROBE-proposalA-<utc>.json; G08-* names refused',
    '  --operator-stop-confirmed <name>   record/outage only: operator attests the named stopSet container is stopped (never done by this script)',
    '  --attribution-confirmed            record/outage only: operator attests eth0 counters/container state (or Hub writer signal) were collected',
    '  --token-file <path>                synthetic token JSON (access_token) for bearer probes; env G08_TOKEN wins; never printed or recorded',
    '  --timeout-ms <n>                   per-request timeout, 1000..120000 (default config timeoutMs or 20000)',
    '  --json                             print the full evidence JSON to stdout instead of the summary table',
    '  --help                             show this help',
    '',
    'Honesty: this is the separate NON-G08 proposal-A probe (kind PROBE_RECORD at most) — it never emits G08 evidence. --dry-run is',
    'labelled DRY_RUN and is never PASS. --record can report PROBE_MATCH only in the outage phase when every probe matches, scopeLock.confirmed',
    'is true, the trigger/window are supplied and within range, and both --operator-stop-confirmed and --attribution-confirmed are given.',
    'Exit codes: 0 = dry-run matched / record verdict PROBE_MATCH; 3 = completed but not matched; 2 = BLOCKED/refused; 1 = usage/config error.',
  ].join('\n');
}

export function formatSummary(evidence, outPath = null) {
  const lines = [];
  lines.push(`NON-G08 proposal-A probe — label ${evidence.label} · kind ${evidence.kind} · phase ${evidence.phase}`);
  lines.push(`buildId ${evidence.buildId ?? 'unavailable'}${evidence.builtAt ? ` (builtAt ${evidence.builtAt})` : ''}${evidence.buildUnchanged === false ? ' — CHANGED during run' : ''}`);
  lines.push(`scopeLock confirmed: ${evidence.scopeLock?.confirmed === true ? 'yes' : 'NO (candidate only — coordinator lock pending)'}`);
  for (const c of evidence.checks) {
    lines.push(`  ${c.ok ? 'OK  ' : 'MISS'} ${String(c.id).padEnd(13)} ${String(c.observedStatus ?? 'ERR').padEnd(4)} (expect ${c.expectedStatus}) ${String(c.bytes).padStart(5)} B  sha256 ${c.sha256 ?? '-'}  x-cache ${c.xCache ?? 'absent'}  at ${c.observedAtUtc}${c.error ? `  error: ${c.error}` : ''}`);
  }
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
      phase: args.phase,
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
    if (args.mode === 'dry-run') return evidence.checkOutcome === 'ALL_EXPECTED' ? 0 : 3;
    return evidence.verdict === 'PROBE_MATCH' ? 0 : 3;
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
