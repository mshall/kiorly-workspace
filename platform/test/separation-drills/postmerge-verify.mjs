#!/usr/bin/env node
/**
 * Post-merge verification kit — provider zone removed from the marketplace (read-only).
 *
 * Config-driven orchestrator (config: postmerge-verify.config.json; docs:
 * _docs/separation-drills/phase2-postmerge-verification-kit-2026-12-22.md).
 *
 * Runs read-only within minutes after the coordinator posts `PROVIDER ZONE REMOVED | <sha>`:
 *   (a) X1/X3/X5 recompute — in-process cross-repo check over the supplied marketplace/provider checkouts;
 *   (b) registry check — classification.json has 0 PROVIDER modules and ownership-registry.json
 *       matches the configured coverage numbers (0 PROVIDER entries, 0 bridges);
 *   (c) routing attribution proof — validates operator-collected eth0 rx/tx counter bursts and
 *       per-request status / x-cache: Miss from cloudfront against the configured route families;
 *   (d) TEST verification matrix — build-id before/after, per-product health, routed smoke.
 *
 * Honesty: --dry-run (default) makes no network call, no git call, no probe and NEVER claims PASS.
 * --record refuses (BLOCKED, no live read) until the trigger `PROVIDER ZONE REMOVED | <sha>` is
 * posted with a non-empty evidence reference and a hex marketplace sha. It claims PASS only when
 * every static check passes on checkouts matching the announced shas AND real TEST observations
 * (kind REAL_TEST, mockOnly false, environment "AWS TEST") satisfy the configured expectations.
 * The script never stops/starts containers, never calls SSM/docker, never flips flags or writes to
 * TEST, and never calls the network.
 *
 * Exit codes: 0 = record PASS candidate; 3 = completed, not PASS; 2 = BLOCKED / refused / config error; 1 = usage error.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { check as crossRepoCheck } from '../../../scripts/provider-extraction/cross-repo-check.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, '../../..');
export const KIT = 'postmerge-verify';
export const MODES = ['dry-run', 'record'];
export const DEFAULT_CONFIG_PATH = path.join(HERE, 'postmerge-verify.config.json');
export const DEFAULT_EVIDENCE_DIR = path.join(REPO_ROOT, '_docs/separation-drills/evidence');
export const DEFAULT_MANIFEST_PATH = path.join(REPO_ROOT, 'scripts/provider-extraction/new-repo/extraction-manifest.json');
export const TRIGGER_ANNOUNCEMENT = 'PROVIDER ZONE REMOVED';
export const ALLOWED_ENVIRONMENT = 'AWS TEST';
export const ALLOWED_BUILD_ID_URL = 'https://admin.test.kiorly.com/build-id.json';
export const ROUTING_METHOD = 'eth0-rx-tx-differential';
const HEX_SHA = /^[0-9a-f]{7,40}$/i;
const HEX40 = /^[0-9a-f]{40}$/i;

export class ConfigError extends Error {
  constructor(errors) {
    super(Array.isArray(errors) ? errors.join('; ') : String(errors));
    this.name = 'ConfigError';
    this.errors = Array.isArray(errors) ? errors : [String(errors)];
  }
}

/** ISO-8601 UTC without milliseconds (e.g. 2026-12-22T18:00:00Z). */
export function utc(date = new Date()) {
  return new Date(date).toISOString().replace(/\.\d{3}Z$/, 'Z');
}
/** Compact UTC stamp used in artifact names (e.g. 20261222T180000Z). */
export function compactUtc(date = new Date()) {
  return utc(date).replace(/[-:]/g, '');
}
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isInt = (v) => typeof v === 'number' && Number.isInteger(v);
const nonNegInt = (v) => isInt(v) && v >= 0;
const clone = (o) => JSON.parse(JSON.stringify(o));

/* ------------------------------------------------------------------ trigger */

/**
 * The trigger is present only when:
 *  - trigger.announcement contains `PROVIDER ZONE REMOVED`,
 *  - trigger.posted === true,
 *  - trigger.reference is a non-empty string (mailbox/evidence reference), and
 *  - trigger.marketplaceSha is a 7-40 hex sha (the merged marketplace commit under test).
 * trigger.providerSha is optional; when present it must be a 7-40 hex sha.
 */
export function evaluateTrigger(trigger) {
  if (!isObj(trigger)) return { met: false, reason: 'trigger object missing' };
  const announcement = typeof trigger.announcement === 'string' ? trigger.announcement : '';
  if (!announcement.includes(TRIGGER_ANNOUNCEMENT)) {
    return { met: false, reason: `trigger announcement is not "${TRIGGER_ANNOUNCEMENT}"` };
  }
  if (trigger.posted !== true) {
    return { met: false, reason: `trigger "${TRIGGER_ANNOUNCEMENT} | <sha>" not posted (trigger.posted !== true)` };
  }
  if (typeof trigger.reference !== 'string' || !trigger.reference.trim()) {
    return { met: false, reason: `trigger "${TRIGGER_ANNOUNCEMENT}" posted without an evidence reference (trigger.reference empty)` };
  }
  if (typeof trigger.marketplaceSha !== 'string' || !HEX_SHA.test(trigger.marketplaceSha)) {
    return { met: false, reason: 'trigger.marketplaceSha missing or not a 7-40 hex commit sha' };
  }
  if (trigger.providerSha !== null && trigger.providerSha !== undefined && trigger.providerSha !== '' && !HEX_SHA.test(trigger.providerSha)) {
    return { met: false, reason: 'trigger.providerSha is not a 7-40 hex commit sha' };
  }
  return {
    met: true,
    reason: `trigger "${TRIGGER_ANNOUNCEMENT}" posted (${trigger.reference.trim()}); marketplace ${trigger.marketplaceSha}${trigger.providerSha ? `; provider ${trigger.providerSha}` : ''}`,
  };
}

/* ------------------------------------------------------------------ config validation */

/** Structural validation. Returns a list of error strings (empty = valid). */
export function validateConfig(config) {
  const errors = [];
  if (!isObj(config)) return ['config must be a JSON object'];
  if (config.schemaVersion !== 1) errors.push('schemaVersion must be 1');
  if (config.kit !== KIT) errors.push(`kit must be "${KIT}"`);
  if (typeof config.title !== 'string' || !config.title.trim()) errors.push('title must be a non-empty string');
  if (config.environment !== ALLOWED_ENVIRONMENT) errors.push(`environment must be "${ALLOWED_ENVIRONMENT}"`);
  if (config.readOnly !== true) errors.push('readOnly must be true (this kit never writes to TEST or changes flags)');

  const tr = config.trigger;
  if (!isObj(tr)) errors.push('trigger must be an object');
  else {
    if (typeof tr.announcement !== 'string' || !tr.announcement.includes(TRIGGER_ANNOUNCEMENT)) errors.push(`trigger.announcement must contain "${TRIGGER_ANNOUNCEMENT}"`);
    if (typeof tr.posted !== 'boolean') errors.push('trigger.posted must be a boolean');
    if (tr.reference !== null && tr.reference !== undefined && typeof tr.reference !== 'string') errors.push('trigger.reference must be a string or null');
    if (tr.marketplaceSha !== null && tr.marketplaceSha !== undefined && !HEX_SHA.test(String(tr.marketplaceSha))) errors.push('trigger.marketplaceSha must be a 7-40 hex sha or null');
    if (tr.providerSha !== null && tr.providerSha !== undefined && tr.providerSha !== '' && !HEX_SHA.test(String(tr.providerSha))) errors.push('trigger.providerSha must be a 7-40 hex sha or null');
    if (tr.posted === true) {
      if (typeof tr.reference !== 'string' || !tr.reference.trim()) errors.push('trigger.posted=true requires a non-empty trigger.reference');
      if (typeof tr.marketplaceSha !== 'string' || !HEX_SHA.test(tr.marketplaceSha)) errors.push('trigger.posted=true requires a hex trigger.marketplaceSha');
    }
  }

  const exp = config.expected;
  if (!isObj(exp)) { errors.push('expected must be an object'); return errors; }

  // --- crossRepo ---
  const cr = exp.crossRepo;
  if (!isObj(cr)) errors.push('expected.crossRepo must be an object');
  else {
    if (!nonNegInt(cr.violations)) errors.push('expected.crossRepo.violations must be a non-negative integer');
    const rules = ['X1', 'X2', 'X3', 'X4', 'X5'];
    if (!isObj(cr.byRule)) errors.push('expected.crossRepo.byRule must be an object');
    else for (const r of rules) if (!nonNegInt(cr.byRule[r])) errors.push(`expected.crossRepo.byRule.${r} must be a non-negative integer`);
    for (const r of Object.keys(cr.byRule ?? {})) if (!rules.includes(r)) errors.push(`expected.crossRepo.byRule.${r} is not a known rule (X1-X5)`);
    if (!isObj(cr.scannedFloors) || !nonNegInt(cr.scannedFloors.marketplaceFiles) || !nonNegInt(cr.scannedFloors.providerFiles)) {
      errors.push('expected.crossRepo.scannedFloors must have non-negative integers marketplaceFiles/providerFiles');
    }
    if (isObj(cr.oldRows)) {
      if (!nonNegInt(cr.oldRows.total) || !nonNegInt(cr.oldRows.expectedRemaining)) errors.push('expected.crossRepo.oldRows needs non-negative integers total/expectedRemaining');
    } else errors.push('expected.crossRepo.oldRows must be an object');
  }

  // --- registry ---
  const reg = exp.registry;
  if (!isObj(reg)) errors.push('expected.registry must be an object');
  else {
    const cls = reg.classification;
    if (!isObj(cls)) errors.push('expected.registry.classification must be an object');
    else {
      if (!nonNegInt(cls.totalModules)) errors.push('expected.registry.classification.totalModules must be a non-negative integer');
      if (!isObj(cls.zones)) errors.push('expected.registry.classification.zones must be an object');
      else for (const z of ['MARKETPLACE', 'SHARED', 'PROVIDER', 'UNCLASSIFIED']) if (!nonNegInt(cls.zones[z])) errors.push(`expected.registry.classification.zones.${z} must be a non-negative integer`);
      if (!nonNegInt(cls.marketplaceSrcDirs)) errors.push('expected.registry.classification.marketplaceSrcDirs must be a non-negative integer');
    }
    const own = reg.ownershipRegistry;
    if (!isObj(own)) errors.push('expected.registry.ownershipRegistry must be an object');
    else {
      const intKeys = ['dirsTotal', 'dirsInMarketplaceSrc', 'dirsInPackage', 'dirsExplicitlyClassified', 'sharedDirs', 'sharedDirsWithClass', 'moduleRoots', 'moduleRootsOwned', 'filesScannedMin', 'modelsMapped', 'crossZoneBridges', 'entriesTotal', 'providerTargetEntries', 'bridges', 'exclusions'];
      for (const k of intKeys) if (!nonNegInt(own[k])) errors.push(`expected.registry.ownershipRegistry.${k} must be a non-negative integer`);
      if (!isObj(own.entryZones)) errors.push('expected.registry.ownershipRegistry.entryZones must be an object');
      else for (const z of ['MARKETPLACE', 'SHARED', 'PROVIDER']) if (!nonNegInt(own.entryZones[z])) errors.push(`expected.registry.ownershipRegistry.entryZones.${z} must be a non-negative integer`);
    }
    if (reg.moduleZones !== undefined) {
      if (!isObj(reg.moduleZones) || !nonNegInt(reg.moduleZones.totalRoots) || !isObj(reg.moduleZones.zones)) errors.push('expected.registry.moduleZones must be { totalRoots, zones }');
      else for (const z of ['MARKETPLACE', 'SHARED', 'PROVIDER']) if (!nonNegInt(reg.moduleZones.zones[z])) errors.push(`expected.registry.moduleZones.zones.${z} must be a non-negative integer`);
    }
  }

  // --- routing ---
  const rt = exp.routing;
  if (!isObj(rt)) errors.push('expected.routing must be an object');
  else {
    if (typeof rt.method !== 'string' || !rt.method) errors.push('expected.routing.method must be a non-empty string');
    if (rt.interface !== 'eth0') errors.push('expected.routing.interface must be "eth0" (lo is excluded; healthchecks never touch eth0)');
    if (!isInt(rt.requestsPerBurst) || rt.requestsPerBurst < 1) errors.push('expected.routing.requestsPerBurst must be a positive integer');
    if (typeof rt.requiredCacheHeader !== 'string' || !/^Miss from cloudfront$/i.test(rt.requiredCacheHeader.trim())) errors.push('expected.routing.requiredCacheHeader must be "Miss from cloudfront"');
    if (!isObj(rt.containers) || typeof rt.containers.provider !== 'string' || !rt.containers.provider || typeof rt.containers.marketplace !== 'string' || !rt.containers.marketplace) errors.push('expected.routing.containers must name provider and marketplace containers');
    else if (rt.containers.provider === rt.containers.marketplace) errors.push('expected.routing.containers.provider and .marketplace must differ');
    else for (const [side, name] of Object.entries(rt.containers)) if (name !== '' && !/^kx-test-platform-(provider|api)-1$/.test(name)) errors.push(`expected.routing.containers.${side} must be a TEST platform container (kx-test-platform-provider-1 or kx-test-platform-api-1)`);
    const acc = rt.acceptance;
    if (!isObj(acc)) errors.push('expected.routing.acceptance must be an object');
    else {
      if (typeof acc.minTargetTxBytesPerRequest !== 'number' || !(acc.minTargetTxBytesPerRequest > 0)) errors.push('expected.routing.acceptance.minTargetTxBytesPerRequest must be a positive number');
      if (typeof acc.otherTxMaxBytesPerRequest !== 'number' || !(acc.otherTxMaxBytesPerRequest >= 0)) errors.push('expected.routing.acceptance.otherTxMaxBytesPerRequest must be a non-negative number');
      if (typeof acc.quietBaselineDriftMargin !== 'number' || !(acc.quietBaselineDriftMargin > 0)) errors.push('expected.routing.acceptance.quietBaselineDriftMargin must be a positive number');
      if (typeof acc.requireQuietBaseline !== 'boolean') errors.push('expected.routing.acceptance.requireQuietBaseline must be a boolean');
      if (typeof acc.requireCacheMissEveryRequest !== 'boolean') errors.push('expected.routing.acceptance.requireCacheMissEveryRequest must be a boolean');
    }
    if (!Array.isArray(rt.families) || rt.families.length === 0) errors.push('expected.routing.families must be a non-empty array');
    else {
      const ids = new Set();
      let requiredCount = 0;
      for (const f of rt.families) {
        if (!isObj(f) || typeof f.id !== 'string' || !f.id) { errors.push('expected.routing.families entries need a non-empty id'); continue; }
        if (ids.has(f.id)) errors.push(`duplicate routing family id ${f.id}`);
        ids.add(f.id);
        if (!['provider', 'marketplace'].includes(f.expectedAnswerer)) errors.push(`routing family ${f.id}: expectedAnswerer must be provider or marketplace`);
        if (isObj(rt.containers) && f.expectedContainer !== rt.containers[f.expectedAnswerer]) errors.push(`routing family ${f.id}: expectedContainer must equal containers.${f.expectedAnswerer}`);
        if (f.required === true) {
          requiredCount += 1;
          if (typeof f.route !== 'string' || !f.route.startsWith('/')) errors.push(`required routing family ${f.id} needs a route path`);
          const st = Array.isArray(f.expectedStatus) ? f.expectedStatus : [f.expectedStatus];
          if (!st.length || st.some((s) => !isInt(s) || s < 100 || s > 599)) errors.push(`required routing family ${f.id} needs a valid expectedStatus`);
        }
        if (f.route !== undefined && f.route !== null && (typeof f.route !== 'string' || !f.route.startsWith('/'))) errors.push(`routing family ${f.id}: route must be a path starting with /`);
      }
      if (requiredCount === 0) errors.push('expected.routing.families needs at least one required attribution family');
    }
  }

  // --- testMatrix ---
  const tm = exp.testMatrix;
  if (!isObj(tm)) errors.push('expected.testMatrix must be an object');
  else {
    const b = tm.buildId;
    if (!isObj(b)) errors.push('expected.testMatrix.buildId must be an object');
    else {
      if (b.url !== ALLOWED_BUILD_ID_URL) errors.push(`expected.testMatrix.buildId.url must be ${ALLOWED_BUILD_ID_URL} (AWS TEST only)`);
      if (b.mustBe40Hex !== true) errors.push('expected.testMatrix.buildId.mustBe40Hex must be true');
      if (b.mustBeUnchangedBeforeAfter !== true) errors.push('expected.testMatrix.buildId.mustBeUnchangedBeforeAfter must be true');
      if (b.expectedPrefix !== null && b.expectedPrefix !== undefined && !HEX_SHA.test(String(b.expectedPrefix))) errors.push('expected.testMatrix.buildId.expectedPrefix must be a 7-40 hex sha or null');
    }
    for (const section of ['health', 'smoke']) {
      const list = tm[section];
      if (!Array.isArray(list) || list.length === 0) { errors.push(`expected.testMatrix.${section} must be a non-empty array`); continue; }
      const ids = new Set();
      for (const p of list) {
        if (!isObj(p) || typeof p.id !== 'string' || !p.id) { errors.push(`expected.testMatrix.${section} entries need a non-empty id`); continue; }
        if (ids.has(p.id)) errors.push(`duplicate ${section} probe id ${p.id}`);
        ids.add(p.id);
        if (typeof p.url !== 'string' || !/^https:\/\/[a-z0-9.-]+\.test\.kiorly\.com\//i.test(p.url)) errors.push(`expected.testMatrix.${section}[${p.id}].url must be an https://*.test.kiorly.com URL`);
        if (!isInt(p.expectedStatus) || p.expectedStatus < 100 || p.expectedStatus > 599) errors.push(`expected.testMatrix.${section}[${p.id}].expectedStatus must be an HTTP status`);
      }
    }
  }
  return errors;
}

/* ------------------------------------------------------------------ expectations summary */

/** Compact view of the expected outputs, printed by dry-run and embedded in evidence. */
export function summarizeExpectations(config) {
  const e = config.expected;
  return {
    crossRepo: {
      expectedViolations: e.crossRepo.violations,
      expectedByRule: e.crossRepo.byRule,
      scannedFloors: e.crossRepo.scannedFloors,
      oldRowsExpectedRemaining: e.crossRepo.oldRows.expectedRemaining,
      oldRowsTotal: e.crossRepo.oldRows.total,
    },
    registry: {
      classificationTotalModules: e.registry.classification.totalModules,
      classificationZones: e.registry.classification.zones,
      providerModulesInClassification: e.registry.classification.zones.PROVIDER,
      marketplaceSrcDirs: e.registry.classification.marketplaceSrcDirs,
      ownershipCoverage: {
        dirsTotal: e.registry.ownershipRegistry.dirsTotal,
        dirsInMarketplaceSrc: e.registry.ownershipRegistry.dirsInMarketplaceSrc,
        dirsInPackage: e.registry.ownershipRegistry.dirsInPackage,
        sharedDirs: e.registry.ownershipRegistry.sharedDirs,
        moduleRoots: e.registry.ownershipRegistry.moduleRoots,
        moduleRootsOwned: e.registry.ownershipRegistry.moduleRootsOwned,
        filesScannedMin: e.registry.ownershipRegistry.filesScannedMin,
        modelsMapped: e.registry.ownershipRegistry.modelsMapped,
        crossZoneBridges: e.registry.ownershipRegistry.crossZoneBridges,
      },
    },
    routing: e.routing.families.map((f) => ({
      id: f.id,
      route: f.route ?? null,
      expectedAnswerer: f.expectedAnswerer,
      expectedContainer: f.expectedContainer,
      required: f.required === true,
      blockedByFlag: f.blockedByFlag ?? null,
      deferred: f.deferred ?? null,
      note: f.note ?? null,
    })),
    routingAcceptance: { requestsPerBurst: e.routing.requestsPerBurst, requiredCacheHeader: e.routing.requiredCacheHeader, ...e.routing.acceptance },
    testMatrix: {
      buildId: { url: e.testMatrix.buildId.url, expectedPrefix: e.testMatrix.buildId.expectedPrefix, mustBeUnchangedBeforeAfter: e.testMatrix.buildId.mustBeUnchangedBeforeAfter },
      health: e.testMatrix.health.map((h) => ({ id: h.id, product: h.product, url: h.url, expectedStatus: h.expectedStatus })),
      smoke: e.testMatrix.smoke.map((s) => ({ id: s.id, url: s.url, expectedStatus: s.expectedStatus, expectedAnswerer: s.expectedAnswerer ?? null })),
    },
  };
}

/* ------------------------------------------------------------------ observations (operator-collected TEST data) */

/** Structural validation of operator-supplied observations. Returns a list of error strings. */
export function validateObservations(obs) {
  const errors = [];
  if (!isObj(obs)) return ['observations must be a JSON object'];
  if (obs.kind !== 'REAL_TEST') errors.push(`observations kind must be "REAL_TEST" (got ${JSON.stringify(obs.kind)})`);
  if (obs.mockOnly !== false) errors.push('observations mockOnly must be false');
  if (obs.environment !== ALLOWED_ENVIRONMENT) errors.push(`observations environment must be "${ALLOWED_ENVIRONMENT}" (got ${JSON.stringify(obs.environment)})`);
  if (typeof obs.collectedAt !== 'string' || Number.isNaN(Date.parse(obs.collectedAt))) errors.push('observations collectedAt must be an ISO timestamp');
  if (typeof obs.buildIdBefore !== 'string' || !HEX40.test(obs.buildIdBefore)) errors.push('observations buildIdBefore must be a 40-hex commit');
  if (typeof obs.buildIdAfter !== 'string' || !HEX40.test(obs.buildIdAfter)) errors.push('observations buildIdAfter must be a 40-hex commit');
  if (obs.health !== undefined && !isObj(obs.health)) errors.push('observations health must be an object keyed by health probe id');
  if (obs.smoke !== undefined && !isObj(obs.smoke)) errors.push('observations smoke must be an object keyed by smoke probe id');
  if (obs.routing !== undefined && !isObj(obs.routing)) errors.push('observations routing must be an object');
  return errors;
}

function counterSnapshot(snap, containers) {
  if (!isObj(snap)) return { ok: false, reason: 'missing counter snapshot' };
  const values = {};
  for (const c of containers) {
    const v = snap[c];
    if (!isObj(v)) return { ok: false, reason: `missing counters for ${c}` };
    if (!nonNegInt(v.rxBytes) || !nonNegInt(v.txBytes)) return { ok: false, reason: `counters for ${c} must have non-negative integer rxBytes/txBytes` };
    values[c] = { rxBytes: v.rxBytes, txBytes: v.txBytes };
  }
  return { ok: true, values };
}

function evaluateQuietBaseline(qb, routing) {
  const names = [routing.containers.provider, routing.containers.marketplace];
  if (qb === undefined || qb === null) return { ok: false, missing: true, reasons: ['missing routing.quietBaseline'], drift: null, windowSec: null };
  if (!isObj(qb)) return { ok: false, missing: false, reasons: ['routing.quietBaseline must be an object'], drift: null, windowSec: null };
  const reasons = [];
  const before = counterSnapshot(qb.before, names);
  const after = counterSnapshot(qb.after, names);
  if (!before.ok) reasons.push(`before: ${before.reason}`);
  if (!after.ok) reasons.push(`after: ${after.reason}`);
  const from = Date.parse(qb.window?.fromUtc);
  const to = Date.parse(qb.window?.toUtc);
  const windowSec = Number.isFinite(from) && Number.isFinite(to) && to > from ? (to - from) / 1000 : null;
  if (windowSec === null) reasons.push('window.fromUtc/toUtc missing or not increasing');
  if (reasons.length) return { ok: false, missing: false, reasons, drift: null, windowSec };
  const drift = {};
  for (const c of names) {
    const rxDelta = after.values[c].rxBytes - before.values[c].rxBytes;
    const txDelta = after.values[c].txBytes - before.values[c].txBytes;
    if (rxDelta < 0 || txDelta < 0) reasons.push(`counters for ${c} went backwards during the quiet baseline`);
    drift[c] = { rxDelta, txDelta, rxPerSec: Math.max(0, rxDelta) / windowSec, txPerSec: Math.max(0, txDelta) / windowSec };
  }
  return { ok: reasons.length === 0, missing: false, reasons, drift, windowSec };
}

function evaluateBurst({ burst, family, config, quiet }) {
  const r = config.expected.routing;
  const a = r.acceptance;
  const names = [r.containers.provider, r.containers.marketplace];
  const target = family.expectedContainer;
  const other = target === r.containers.provider ? r.containers.marketplace : r.containers.provider;
  const failures = [];
  if (!isObj(burst)) return { family: family.id, expectedContainer: target, passed: false, failures: ['burst must be an object'], missing: false };

  // route (pathname compare only; query/cb is expected to differ)
  const pathnameOf = (p) => { try { return new URL(p, 'https://api.test.kiorly.com').pathname; } catch { return p; } };
  if (family.route && burst.route !== undefined && pathnameOf(String(burst.route)) !== pathnameOf(family.route)) failures.push(`burst.route ${burst.route} does not match configured route ${family.route}`);

  // per-request evidence: status + x-cache + bytes
  const reqs = Array.isArray(burst.requests) ? burst.requests : [];
  const expectedStatuses = Array.isArray(family.expectedStatus) ? family.expectedStatus : [family.expectedStatus];
  if (reqs.length !== r.requestsPerBurst) failures.push(`expected ${r.requestsPerBurst} requests, observed ${reqs.length}`);
  let statusOkCount = 0;
  let cacheMissCount = 0;
  let positiveBytes = 0;
  const cacheHeader = r.requiredCacheHeader.trim().toLowerCase();
  reqs.forEach((q, i) => {
    if (!isObj(q)) { failures.push(`requests[${i}] is not an object`); return; }
    if (expectedStatuses.includes(q.status)) statusOkCount += 1; else failures.push(`requests[${i}].status ${q.status} not in expected ${expectedStatuses.join('/')}`);
    if (typeof q.xCache === 'string' && q.xCache.trim().toLowerCase() === cacheHeader) cacheMissCount += 1; else failures.push(`requests[${i}].xCache ${JSON.stringify(q.xCache)} is not "${r.requiredCacheHeader}"`);
    if (isInt(q.bytes) && q.bytes > 0) positiveBytes += 1; else failures.push(`requests[${i}].bytes must be a positive integer`);
  });

  // eth0 counters before/after
  const before = counterSnapshot(burst.counters?.before, names);
  const after = counterSnapshot(burst.counters?.after, names);
  if (!before.ok) failures.push(`counters.before: ${before.reason}`);
  if (!after.ok) failures.push(`counters.after: ${after.reason}`);
  let deltas = null;
  if (before.ok && after.ok) {
    deltas = {};
    for (const c of names) {
      const rxDelta = after.values[c].rxBytes - before.values[c].rxBytes;
      const txDelta = after.values[c].txBytes - before.values[c].txBytes;
      if (rxDelta < 0 || txDelta < 0) failures.push(`counters for ${c} went backwards during the burst`);
      deltas[c] = { rxDelta, txDelta };
    }
  }
  const from = Date.parse(burst.window?.fromUtc);
  const to = Date.parse(burst.window?.toUtc);
  const windowSec = Number.isFinite(from) && Number.isFinite(to) && to > from ? (to - from) / 1000 : null;
  if (windowSec === null) failures.push('burst window.fromUtc/toUtc missing or not increasing');

  let targetTxDelta = null;
  let otherTxDelta = null;
  let targetRxDelta = null;
  let otherRxDelta = null;
  let minTargetTxBytes = null;
  let allowedOtherTxBytes = null;
  let targetDriftAllowance = null;
  if (deltas && windowSec !== null && before.ok && after.ok) {
    targetTxDelta = deltas[target].txDelta;
    otherTxDelta = deltas[other].txDelta;
    targetRxDelta = deltas[target].rxDelta;
    otherRxDelta = deltas[other].rxDelta;
    minTargetTxBytes = r.requestsPerBurst * a.minTargetTxBytesPerRequest;
    if (targetTxDelta < minTargetTxBytes) failures.push(`target ${target} tx delta ${targetTxDelta} B < required ${minTargetTxBytes} B (${r.requestsPerBurst} x ${a.minTargetTxBytesPerRequest} B/request)`);
    if (!(targetTxDelta > otherTxDelta)) failures.push(`target ${target} tx delta ${targetTxDelta} B is not greater than non-target ${other} tx delta ${otherTxDelta} B`);
    const driftOther = quiet.ok && quiet.drift ? quiet.drift[other].txPerSec * windowSec * a.quietBaselineDriftMargin : null;
    const driftTarget = quiet.ok && quiet.drift ? quiet.drift[target].txPerSec * windowSec * a.quietBaselineDriftMargin : null;
    if (a.requireQuietBaseline) {
      if (!quiet.ok) failures.push(`quiet baseline invalid: ${quiet.reasons.join('; ')}`);
      else {
        allowedOtherTxBytes = Math.max(a.otherTxMaxBytesPerRequest * r.requestsPerBurst, driftOther);
        targetDriftAllowance = driftTarget;
        if (otherTxDelta > allowedOtherTxBytes) failures.push(`non-target ${other} tx delta ${otherTxDelta} B exceeds allowance ${Math.round(allowedOtherTxBytes)} B (floor ${a.otherTxMaxBytesPerRequest * r.requestsPerBurst} B, drift ${Math.round(driftOther)} B)`);
        if (targetTxDelta < driftTarget) failures.push(`target ${target} tx delta ${targetTxDelta} B is not clearly above its quiet-baseline drift ${Math.round(driftTarget)} B`);
      }
    } else {
      allowedOtherTxBytes = a.otherTxMaxBytesPerRequest * r.requestsPerBurst;
      if (otherTxDelta > allowedOtherTxBytes) failures.push(`non-target ${other} tx delta ${otherTxDelta} B exceeds allowance ${allowedOtherTxBytes} B`);
    }
  }
  let observedAnswerer = 'unknown';
  if (targetTxDelta !== null && otherTxDelta !== null) {
    observedAnswerer = targetTxDelta > otherTxDelta ? target : (otherTxDelta > targetTxDelta ? other : 'ambiguous');
  }
  return {
    family: family.id,
    route: family.route ?? null,
    expectedAnswerer: family.expectedAnswerer,
    expectedContainer: target,
    observedAnswerer,
    passed: failures.length === 0,
    missing: false,
    failures,
    requestCount: reqs.length,
    statusOkCount,
    cacheMissCount,
    positiveBytesCount: positiveBytes,
    windowSec,
    counters: {
      target: { container: target, rxDelta: targetRxDelta, txDelta: targetTxDelta },
      other: { container: other, rxDelta: otherRxDelta, txDelta: otherTxDelta },
    },
    minTargetTxBytes,
    allowedOtherTxBytes: allowedOtherTxBytes === null ? null : Math.round(allowedOtherTxBytes),
    targetDriftAllowanceBytes: targetDriftAllowance === null ? null : Math.round(targetDriftAllowance),
  };
}

/**
 * Evaluate operator-collected TEST observations against the configured expectations.
 * Pure (no I/O). Never turns missing data into a pass.
 */
export function evaluateObservations(obs, config, { expectedBuildPrefix = null } = {}) {
  const routing = config.expected.routing;
  const tm = config.expected.testMatrix;
  const requiredFamilies = routing.families.filter((f) => f.required === true);
  const result = {
    structuralErrors: [],
    buildId: { ok: false, missing: false, before: null, after: null, builtAt: null, unchanged: null, expectedPrefix: null, matchesExpectedPrefix: null, failures: [] },
    health: { ok: false, passed: 0, total: tm.health.length, checks: [] },
    smoke: { ok: false, passed: 0, total: tm.smoke.length, checks: [] },
    routing: {
      ok: false, passed: 0, total: requiredFamilies.length, missingFamilies: [], metaFailures: [], quietBaseline: null, bursts: [],
      notExercised: routing.families.filter((f) => f.required !== true).map((f) => ({ family: f.id, expectedAnswerer: f.expectedAnswerer, expectedContainer: f.expectedContainer, status: f.blockedByFlag ? `BLOCKED_FLAG:${f.blockedByFlag}` : (f.deferred ? 'DEFERRED' : 'OPTIONAL') })),
    },
  };
  result.structuralErrors = validateObservations(obs);
  if (!isObj(obs)) return result;

  // --- build-id ---
  const b = result.buildId;
  b.before = typeof obs.buildIdBefore === 'string' ? obs.buildIdBefore.toLowerCase() : null;
  b.after = typeof obs.buildIdAfter === 'string' ? obs.buildIdAfter.toLowerCase() : null;
  b.builtAt = typeof obs.builtAt === 'string' ? obs.builtAt : null;
  if (!b.before || !HEX40.test(b.before)) b.failures.push('buildIdBefore missing or not a 40-hex commit');
  if (!b.after || !HEX40.test(b.after)) b.failures.push('buildIdAfter missing or not a 40-hex commit');
  b.unchanged = b.before && b.after ? b.before === b.after : null;
  if (b.unchanged === false) b.failures.push(`build-id changed during run (${b.before} -> ${b.after})`);
  b.expectedPrefix = expectedBuildPrefix ? String(expectedBuildPrefix).toLowerCase() : null;
  if (b.expectedPrefix) {
    b.matchesExpectedPrefix = b.before ? b.before.startsWith(b.expectedPrefix) : false;
    if (!b.matchesExpectedPrefix) b.failures.push(`TEST build ${b.before ?? '?'} does not start with expected ${b.expectedPrefix}`);
  }
  b.ok = b.failures.length === 0 && b.unchanged === true;

  // --- health + smoke ---
  const evalProbes = (list, obsMap, withProduct) => {
    const checks = [];
    for (const item of list) {
      const o = isObj(obsMap) ? obsMap[item.id] : undefined;
      const base = { id: item.id, url: item.url, expectedStatus: item.expectedStatus };
      if (withProduct) base.product = item.product;
      if (item.expectedAnswerer) base.expectedAnswerer = item.expectedAnswerer;
      if (item.attributionFamily) base.attributionFamily = item.attributionFamily;
      if (!isObj(o)) {
        checks.push({ ...base, status: null, ok: false, missing: true, failures: [`missing observation for ${item.id}`] });
        continue;
      }
      const failures = [];
      if (o.status !== item.expectedStatus) failures.push(`status ${o.status} != expected ${item.expectedStatus}`);
      if (isInt(o.bytes) && o.bytes <= 0) failures.push(`bytes ${o.bytes} must be positive`);
      checks.push({ ...base, status: o.status ?? null, ok: failures.length === 0, missing: false, failures });
    }
    return checks;
  };
  result.health.checks = evalProbes(tm.health, obs.health, true);
  result.health.passed = result.health.checks.filter((c) => c.ok).length;
  result.health.ok = result.health.passed === tm.health.length;
  result.smoke.checks = evalProbes(tm.smoke, obs.smoke, false);
  result.smoke.passed = result.smoke.checks.filter((c) => c.ok).length;
  result.smoke.ok = result.smoke.passed === tm.smoke.length;

  // --- routing attribution ---
  const r = result.routing;
  const robs = obs.routing;
  if (isObj(robs)) {
    if (robs.method !== routing.method) r.metaFailures.push(`routing.method ${JSON.stringify(robs.method)} != "${routing.method}"`);
    if (robs.interface !== routing.interface) r.metaFailures.push(`routing.interface ${JSON.stringify(robs.interface)} != "${routing.interface}"`);
  } else {
    r.metaFailures.push('routing observations missing');
  }
  const quiet = evaluateQuietBaseline(isObj(robs) ? robs.quietBaseline : undefined, routing);
  r.quietBaseline = { ok: quiet.ok, missing: quiet.missing, reasons: quiet.reasons, windowSec: quiet.windowSec, drift: quiet.drift };
  const bursts = isObj(robs) && Array.isArray(robs.bursts) ? robs.bursts : [];
  for (const fam of requiredFamilies) {
    const matches = bursts.filter((x) => isObj(x) && x.family === fam.id);
    if (matches.length === 0) {
      r.missingFamilies.push(fam.id);
      r.bursts.push({ family: fam.id, route: fam.route ?? null, expectedAnswerer: fam.expectedAnswerer, expectedContainer: fam.expectedContainer, passed: false, missing: true, failures: [`missing attribution burst for ${fam.id}`] });
      continue;
    }
    if (matches.length > 1) {
      r.bursts.push({ family: fam.id, route: fam.route ?? null, expectedAnswerer: fam.expectedAnswerer, expectedContainer: fam.expectedContainer, passed: false, missing: false, failures: [`expected exactly one burst for ${fam.id}, observed ${matches.length}`] });
      continue;
    }
    r.bursts.push(evaluateBurst({ burst: matches[0], family: fam, config, quiet }));
  }
  const familyPassed = r.bursts.filter((x) => x.passed === true).length;
  r.passed = familyPassed;
  const anyFamilyMissing = r.bursts.some((x) => x.missing === true);
  const anyFamilyFailed = r.bursts.some((x) => x.missing !== true && x.passed !== true);
  const quietBlocks = routing.acceptance.requireQuietBaseline && !quiet.ok;
  r.ok = r.metaFailures.length === 0 && !quietBlocks && !anyFamilyMissing && !anyFamilyFailed && familyPassed === r.total;
  return result;
}

/* ------------------------------------------------------------------ checkout + static checks */

function defaultGit(dir, args) {
  return execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

/** Verify a checkout exists, is a git repo, and (when announcedSha is given) HEAD == announced sha. */
export function evaluateCheckout({ dir, announcedSha = null, role, gitImpl = defaultGit }) {
  if (!dir || typeof dir !== 'string') return { status: 'BLOCKED', failures: [`--${role} checkout not provided`], observed: null };
  const abs = path.resolve(dir);
  if (!existsSync(abs)) return { status: 'BLOCKED', failures: [`${role} checkout not found: ${abs}`], observed: { dir: abs } };
  let head;
  try {
    head = String(gitImpl(abs, ['rev-parse', 'HEAD']) ?? '').trim().toLowerCase();
  } catch (e) {
    return { status: 'BLOCKED', failures: [`${role} is not a readable git checkout: ${e.message}`], observed: { dir: abs } };
  }
  if (!HEX40.test(head)) return { status: 'BLOCKED', failures: [`${role} rev-parse HEAD returned ${JSON.stringify(head)}`], observed: { dir: abs } };
  const observed = { dir: abs, role, head };
  const failures = [];
  if (announcedSha) {
    const want = String(announcedSha).toLowerCase();
    observed.announcedSha = want;
    observed.matchesAnnouncedSha = head.startsWith(want);
    let isAncestor = false;
    try { gitImpl(abs, ['merge-base', '--is-ancestor', want, 'HEAD']); isAncestor = true; } catch { isAncestor = false; }
    observed.isAncestor = isAncestor;
    if (!observed.matchesAnnouncedSha) {
      failures.push(`${role} HEAD ${head} is not the announced sha ${want}${isAncestor ? ' (HEAD is a descendant; re-run the verification on the announced commit)' : ''}`);
    }
  }
  return { status: failures.length ? 'FAIL' : 'PASS', failures, observed };
}

/** In-process cross-repo X1/X2/X3/X4/X5 check. Throws only on unexpected scanner errors. */
export function evaluateCrossRepo({ marketplaceDir, providerDir, platformDir = null, manifest, config }) {
  const expected = config.expected.crossRepo;
  let raw;
  try {
    raw = crossRepoCheck({ marketplace: path.resolve(marketplaceDir), provider: path.resolve(providerDir), manifest, platform: platformDir ? path.resolve(platformDir) : undefined });
  } catch (e) {
    return { status: 'BLOCKED', failures: [`cross-repo check could not run: ${e.message}`], observed: null };
  }
  const byRule = { X1: 0, X2: 0, X3: 0, X4: 0, X5: 0 };
  for (const e of raw.errs) {
    const k = String(e).split(' ')[0];
    byRule[k] = (byRule[k] ?? 0) + 1;
  }
  const failures = [];
  if (raw.errs.length !== expected.violations) failures.push(`violations ${raw.errs.length} != expected ${expected.violations}`);
  for (const rule of Object.keys(expected.byRule)) {
    if ((byRule[rule] ?? 0) !== expected.byRule[rule]) failures.push(`${rule} ${byRule[rule] ?? 0} != expected ${expected.byRule[rule]}`);
  }
  if (raw.scanned.marketplaceFiles < expected.scannedFloors.marketplaceFiles) failures.push(`scanned.marketplaceFiles ${raw.scanned.marketplaceFiles} < floor ${expected.scannedFloors.marketplaceFiles}`);
  if (raw.scanned.providerFiles < expected.scannedFloors.providerFiles) failures.push(`scanned.providerFiles ${raw.scanned.providerFiles} < floor ${expected.scannedFloors.providerFiles}`);
  return {
    status: failures.length ? 'FAIL' : 'PASS',
    failures,
    observed: {
      scanned: raw.scanned,
      violations: raw.errs.length,
      byRule,
      findings: raw.errs.slice(0, 50),
      findingsTruncated: raw.errs.length > 50,
      oldRowsRemaining: raw.errs.length === 0 ? 0 : null,
      manifest: {
        providerModules: (manifest.providerModules ?? []).length,
        marketplaceModules: (manifest.marketplaceModules ?? []).length,
        sharedModules: (manifest.sharedModules ?? []).length,
        providerTables: (manifest.providerTables ?? []).length,
        marketplaceTables: (manifest.marketplaceTables ?? []).length,
        bridgeDirs: (manifest.bridgeDirs ?? []).length,
        bridgeTables: (manifest.bridgeTables ?? []).length,
        floor: manifest.floor ?? null,
        packageOwnedModules: (manifest.packageOwnedModules ?? []).length,
        includesKiorlyInProviderModules: Array.isArray(manifest.providerModules) && manifest.providerModules.includes('kiorly'),
      },
    },
  };
}

function readJsonFile(file) {
  try { return { ok: true, value: JSON.parse(readFileSync(file, 'utf8')) }; } catch (e) { return { ok: false, error: e.message }; }
}

/** Registry check: classification.json has 0 PROVIDER modules; ownership-registry.json matches expected coverage. */
export function evaluateRegistry({ marketplaceDir, manifest, config }) {
  const exp = config.expected.registry;
  const boundaries = path.join(path.resolve(marketplaceDir), 'apps/api/boundaries');
  const srcDir = path.join(path.resolve(marketplaceDir), 'apps/api/src');

  // ---- classification ----
  const classification = { status: 'BLOCKED', failures: [], observed: null };
  const clsRead = readJsonFile(path.join(boundaries, 'classification.json'));
  if (!clsRead.ok) {
    classification.failures.push(`cannot read apps/api/boundaries/classification.json: ${clsRead.error}`);
  } else {
    const modules = isObj(clsRead.value.modules) ? clsRead.value.modules : {};
    const zones = { MARKETPLACE: 0, SHARED: 0, PROVIDER: 0, UNCLASSIFIED: 0 };
    for (const m of Object.values(modules)) {
      const z = isObj(m) ? m.zone : undefined;
      if (z === 'MARKETPLACE' || z === 'SHARED' || z === 'PROVIDER') zones[z] += 1; else zones.UNCLASSIFIED += 1;
    }
    let srcDirs = [];
    try {
      srcDirs = readdirSync(srcDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
    } catch (e) {
      classification.failures.push(`cannot read apps/api/src directories: ${e.message}`);
    }
    const providerModuleSet = new Set(Array.isArray(manifest.providerModules) ? manifest.providerModules : []);
    const providerDirsPresent = srcDirs.filter((d) => providerModuleSet.has(d));
    const totalModules = Object.keys(modules).length;
    const failures = classification.failures;
    if (totalModules !== exp.classification.totalModules) failures.push(`classification totalModules ${totalModules} != expected ${exp.classification.totalModules}`);
    for (const z of ['MARKETPLACE', 'SHARED', 'PROVIDER', 'UNCLASSIFIED']) {
      if (zones[z] !== exp.classification.zones[z]) failures.push(`classification zone ${z} ${zones[z]} != expected ${exp.classification.zones[z]}`);
    }
    if (zones.PROVIDER !== 0) failures.push(`classification still has ${zones.PROVIDER} PROVIDER module(s) (expected 0)`);
    if (srcDirs.length !== exp.classification.marketplaceSrcDirs) failures.push(`apps/api/src directories ${srcDirs.length} != expected ${exp.classification.marketplaceSrcDirs}`);
    if (providerDirsPresent.length) failures.push(`provider-zone dirs still present in marketplace apps/api/src: ${providerDirsPresent.join(', ')}`);
    classification.observed = {
      totalModules,
      zones,
      providerModules: zones.PROVIDER,
      marketplaceSrcDirs: srcDirs.length,
      providerModuleDirsPresentInSrc: providerDirsPresent,
    };
    classification.status = failures.length ? 'FAIL' : 'PASS';
  }

  // ---- ownership registry ----
  const ownership = { status: 'BLOCKED', failures: [], observed: null };
  const ownRead = readJsonFile(path.join(boundaries, 'ownership-registry.json'));
  if (!ownRead.ok) {
    ownership.failures.push(`cannot read apps/api/boundaries/ownership-registry.json: ${ownRead.error}`);
  } else {
    const value = ownRead.value;
    const coverage = isObj(value.coverage) ? value.coverage : {};
    const entries = Array.isArray(value.entries) ? value.entries : [];
    const bridges = Array.isArray(value.bridges) ? value.bridges : [];
    const exclusions = Array.isArray(value.exclusions) ? value.exclusions : [];
    const entryZones = { MARKETPLACE: 0, SHARED: 0, PROVIDER: 0, UNCLASSIFIED: 0 };
    for (const e of entries) {
      const z = isObj(e) ? e.zone : undefined;
      if (z === 'MARKETPLACE' || z === 'SHARED' || z === 'PROVIDER') entryZones[z] += 1; else entryZones.UNCLASSIFIED += 1;
    }
    const providerTargetEntries = entries.filter((e) => isObj(e) && isObj(e.extraction) && e.extraction.target === 'kiorly-provider-services').length;
    const eo = exp.ownershipRegistry;
    const failures = [];
    const exactCoverageKeys = ['dirsTotal', 'dirsInMarketplaceSrc', 'dirsInPackage', 'dirsExplicitlyClassified', 'sharedDirs', 'sharedDirsWithClass', 'moduleRoots', 'moduleRootsOwned', 'modelsMapped', 'crossZoneBridges'];
    for (const k of exactCoverageKeys) if (coverage[k] !== eo[k]) failures.push(`ownership coverage.${k} ${JSON.stringify(coverage[k])} != expected ${eo[k]}`);
    if (!(typeof coverage.filesScanned === 'number' && coverage.filesScanned >= eo.filesScannedMin)) failures.push(`ownership coverage.filesScanned ${JSON.stringify(coverage.filesScanned)} < minimum ${eo.filesScannedMin}`);
    for (const z of ['MARKETPLACE', 'SHARED', 'PROVIDER']) if (entryZones[z] !== eo.entryZones[z]) failures.push(`ownership entryZones.${z} ${entryZones[z]} != expected ${eo.entryZones[z]}`);
    if (entryZones.PROVIDER !== 0) failures.push(`ownership registry still has ${entryZones.PROVIDER} PROVIDER entr(ies) (expected 0)`);
    if (entries.length !== eo.entriesTotal) failures.push(`ownership entries ${entries.length} != expected ${eo.entriesTotal}`);
    if (providerTargetEntries !== eo.providerTargetEntries) failures.push(`ownership entries targeting kiorly-provider-services ${providerTargetEntries} != expected ${eo.providerTargetEntries}`);
    if (bridges.length !== eo.bridges) failures.push(`ownership bridges ${bridges.length} != expected ${eo.bridges}`);
    if (exclusions.length !== eo.exclusions) failures.push(`ownership exclusions ${exclusions.length} != expected ${eo.exclusions}`);

    // generated module-zones (optional expected block)
    let moduleZonesObserved = null;
    if (exp.moduleZones) {
      const mzRead = readJsonFile(path.join(boundaries, 'generated/module-zones.json'));
      if (!mzRead.ok) failures.push(`cannot read apps/api/boundaries/generated/module-zones.json: ${mzRead.error}`);
      else {
        const zones = { MARKETPLACE: 0, SHARED: 0, PROVIDER: 0, UNCLASSIFIED: 0 };
        const roots = isObj(mzRead.value) ? Object.values(mzRead.value) : [];
        for (const v of roots) {
          const z = isObj(v) ? v.zone : undefined;
          if (z === 'MARKETPLACE' || z === 'SHARED' || z === 'PROVIDER') zones[z] += 1; else zones.UNCLASSIFIED += 1;
        }
        moduleZonesObserved = { totalRoots: roots.length, zones };
        if (roots.length !== exp.moduleZones.totalRoots) failures.push(`module-zones roots ${roots.length} != expected ${exp.moduleZones.totalRoots}`);
        for (const z of ['MARKETPLACE', 'SHARED', 'PROVIDER']) if (zones[z] !== exp.moduleZones.zones[z]) failures.push(`module-zones ${z} ${zones[z]} != expected ${exp.moduleZones.zones[z]}`);
        if (zones.PROVIDER !== 0) failures.push(`module-zones still has ${zones.PROVIDER} PROVIDER root(s) (expected 0)`);
      }
    }
    ownership.observed = {
      coverage,
      entries: entries.length,
      entryZones,
      providerZoneEntries: entryZones.PROVIDER,
      providerTargetEntries,
      bridges: bridges.length,
      exclusions: exclusions.length,
      moduleZones: moduleZonesObserved,
    };
    ownership.failures = failures;
    ownership.status = failures.length ? 'FAIL' : 'PASS';
  }
  return { classification, ownership };
}

/* ------------------------------------------------------------------ observation section verdicts */

function classifyBuildId(buildId, structuralErrors, obsPresent) {
  if (!obsPresent) return { status: 'BLOCKED', failures: ['observations not provided (--observations <real TEST observation JSON>)'] };
  if (structuralErrors.length) return { status: 'FAIL', failures: structuralErrors };
  if (buildId.failures.length) return { status: 'FAIL', failures: buildId.failures };
  return { status: 'PASS', failures: [] };
}

function classifyProbeSection(section, structuralErrors, obsPresent, what) {
  if (!obsPresent) return { status: 'BLOCKED', failures: ['observations not provided (--observations <real TEST observation JSON>)'] };
  if (structuralErrors.length) return { status: 'FAIL', failures: structuralErrors };
  const failed = section.checks.filter((c) => !c.missing && !c.ok);
  const missing = section.checks.filter((c) => c.missing);
  if (failed.length) return { status: 'FAIL', failures: failed.map((c) => `${c.id}: ${c.failures.join('; ')}`) };
  if (missing.length) return { status: 'BLOCKED', failures: missing.map((c) => `${c.id}: missing observation`) };
  return { status: section.ok ? 'PASS' : 'FAIL', failures: section.ok ? [] : [`${what} not all ok`] };
}

function classifyRouting(routing, structuralErrors, obsPresent) {
  if (!obsPresent) return { status: 'BLOCKED', failures: ['observations not provided (--observations <real TEST observation JSON>)'] };
  if (structuralErrors.length) return { status: 'FAIL', failures: structuralErrors };
  if (routing.metaFailures.length) return { status: 'FAIL', failures: routing.metaFailures };
  const failed = routing.bursts.filter((b) => !b.missing && !b.passed);
  const missing = routing.bursts.filter((b) => b.missing);
  const quietBlocked = routing.quietBaseline && routing.quietBaseline.missing === true;
  if (failed.length) return { status: 'FAIL', failures: failed.map((b) => `${b.family}: ${b.failures.join('; ')}`) };
  if (quietBlocked) return { status: 'BLOCKED', failures: ['routing.quietBaseline missing (required by acceptance.requireQuietBaseline)'] };
  if (routing.quietBaseline && routing.quietBaseline.ok === false) return { status: 'FAIL', failures: (routing.quietBaseline.reasons ?? []).map((r) => `quietBaseline: ${r}`) };
  if (missing.length) return { status: 'BLOCKED', failures: missing.map((b) => `${b.family}: missing attribution burst`) };
  return { status: routing.ok ? 'PASS' : 'FAIL', failures: routing.ok ? [] : routing.bursts.flatMap((b) => b.failures ?? []) };
}

/* ------------------------------------------------------------------ output path guards */

export function artifactPathFor(abs, repoRoot = REPO_ROOT) {
  const rel = path.relative(repoRoot, abs);
  if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) return rel.split(path.sep).join('/');
  return abs;
}

/**
 * Resolve --out. Dry-run only writes files whose basename contains "dryrun" inside the repo and
 * never targets postmerge-<utc>.json. Record defaults to evidence/postmerge-<utc>.json.
 */
export function resolveOutPath({ mode, outArg = null, finishedAt = new Date(), cwd = process.cwd(), repoRoot = REPO_ROOT }) {
  if (!MODES.includes(mode)) throw new ConfigError([`unknown mode ${JSON.stringify(mode)}`]);
  if (mode === 'dry-run') {
    if (!outArg) return null;
    const abs = path.isAbsolute(outArg) ? path.normalize(outArg) : path.resolve(cwd, outArg);
    if (!abs.startsWith(repoRoot + path.sep)) throw new ConfigError([`dry-run --out must resolve inside the repository (${repoRoot})`]);
    if (!/dry[-_]?run/i.test(path.basename(abs))) throw new ConfigError(['dry-run --out filename must contain "dryrun" (e.g. postmerge-dryrun-YYYY-MM-DD.json); dry-run never writes a postmerge-<utc>.json evidence artifact']);
    return abs;
  }
  const abs = outArg
    ? (path.isAbsolute(outArg) ? path.normalize(outArg) : path.resolve(cwd, outArg))
    : path.join(repoRoot, '_docs/separation-drills/evidence', `postmerge-${compactUtc(finishedAt)}.json`);
  if (!abs.startsWith(repoRoot + path.sep)) throw new ConfigError([`record --out must resolve inside the repository (${repoRoot})`]);
  return abs;
}

/** Write the artifact once; never overwrites an existing file (flag wx). */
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

/* ------------------------------------------------------------------ orchestrator */

const CHECK_META = [
  ['trigger', 'trigger', 'Coordinator trigger `PROVIDER ZONE REMOVED | <sha>` posted with a non-empty evidence reference'],
  ['marketplace-checkout', 'static', 'Marketplace checkout HEAD equals the announced merged marketplace sha'],
  ['provider-checkout', 'static', 'Provider checkout HEAD recorded (matches trigger.providerSha when announced)'],
  ['cross-repo-scan', 'static', 'X1/X2/X3/X4/X5 recompute: 0 violations at the merge head, floors met, 55/55 old rows gone'],
  ['registry-classification', 'static', 'classification.json: 0 PROVIDER modules, 0 UNCLASSIFIED, expected zone totals'],
  ['registry-ownership', 'static', 'ownership-registry.json: expected coverage, 0 PROVIDER entries, 0 bridges'],
  ['test-build-id', 'observations', 'TEST build-id is a 40-hex commit, unchanged before/after, carries the announced merge sha'],
  ['health-matrix', 'observations', 'Per-product health probes match the expected status (build-id, health, smoke)'],
  ['smoke-matrix', 'observations', 'Routed read-only smoke probes match the expected status'],
  ['routing-attribution', 'observations', 'Eth0 counter differential + x-cache: Miss attributes every required route family to its expected container'],
];
const CHECK_IDS = CHECK_META.map(([id]) => id);

/**
 * Run the kit. Pure orchestrator: no network, no writes (the CLI writes the artifact at outPath).
 *
 * @param {object} opts
 * @param {object} opts.config               parsed postmerge-verify.config.json
 * @param {'dry-run'|'record'} [opts.mode]  default dry-run
 * @param {string|null} [opts.marketplace]  marketplace checkout dir (record only)
 * @param {string|null} [opts.provider]     provider checkout dir (record only)
 * @param {string|null} [opts.manifestPath] extraction manifest path (record only; default repo manifest)
 * @param {object|null} [opts.observations] operator-collected REAL_TEST observations (record only)
 * @param {string|null} [opts.expect]       expected TEST build prefix override (record only)
 * @param {object|null} [opts.triggerOverride] { posted, reference, marketplaceSha, providerSha } from CLI, record only
 * @returns {{evidence: object, outPath: string|null}}
 */
export function runVerify({
  config,
  mode = 'dry-run',
  configPath = null,
  outArg = null,
  marketplace = null,
  provider = null,
  platform = null,
  manifestPath = null,
  observations = null,
  expect = null,
  triggerOverride = null,
  cwd = process.cwd(),
  repoRoot = REPO_ROOT,
  now = () => new Date(),
  gitImpl = defaultGit,
} = {}) {
  if (!MODES.includes(mode)) throw new ConfigError([`mode must be one of ${MODES.join(', ')}`]);
  if (mode === 'dry-run' && triggerOverride) throw new ConfigError(['trigger overrides are record-only; dry-run validates the committed config as-is']);
  const cfgErrors = validateConfig(config);
  if (cfgErrors.length) throw new ConfigError(cfgErrors);

  const startedDate = now();
  const startedAt = utc(startedDate);
  // Record mode may supply the trigger reference/shas via CLI for this run without editing the
  // committed config; the announcement text itself is fixed and never overridable.
  const trigger = triggerOverride ? { ...config.trigger, ...triggerOverride, announcement: config.trigger.announcement } : config.trigger;
  const triggerState = evaluateTrigger(trigger);

  const checks = [];
  let crossRepo = null;
  let registry = null;
  let test = null;
  let verdict;
  let passClaimed = false;
  let reasons = [];
  const liveReadsPerformed = mode === 'record';

  if (mode === 'dry-run') {
    for (const [id, section, label] of CHECK_META) {
      let status; let failures = [];
      if (id === 'trigger') {
        status = triggerState.met ? 'PASS' : 'BLOCKED';
        if (!triggerState.met) failures = [triggerState.reason];
      } else {
        status = triggerState.met ? 'NOT_RUN' : 'BLOCKED';
        if (!triggerState.met) failures = ['dry-run: trigger not posted; no check executed'];
      }
      checks.push({ id, section, label, status, failures, observed: null });
    }
    verdict = triggerState.met ? 'NOT_RUN' : 'BLOCKED';
    passClaimed = false;
    reasons = triggerState.met
      ? ['DRY_RUN only — trigger is posted and the expected checks are listed, but dry-run makes no git/filesystem/network read and never claims PASS; run --record with checkouts and real TEST observations']
      : [`DRY_RUN only — ${triggerState.reason}; no checkout, registry, probe or network read was made; NOT PASS`];
  } else if (!triggerState.met) {
    // Record refusal: no live read at all until the trigger is posted.
    for (const [id, section, label] of CHECK_META) checks.push({ id, section, label, status: 'BLOCKED', failures: [`trigger not met: ${triggerState.reason}`], observed: null });
    verdict = 'BLOCKED';
    passClaimed = false;
    reasons = [`RECORD refused before any live read: ${triggerState.reason}`];
  } else {
    // ---- record: trigger met -> run every check we have inputs for ----
    const results = {};
    results.trigger = { status: 'PASS', failures: [], observed: { ...trigger, effectiveMet: true, triggerReason: triggerState.reason } };

    // checkouts
    const mktDir = marketplace ? path.resolve(cwd, marketplace) : null;
    const provDir = provider ? path.resolve(cwd, provider) : null;
    const platDir = platform ? path.resolve(cwd, platform) : null; // package checkout: needed for package-owned modules (X1 fails closed without it)
    results['marketplace-checkout'] = evaluateCheckout({ dir: mktDir, announcedSha: trigger.marketplaceSha, role: 'marketplace', gitImpl });
    results['provider-checkout'] = evaluateCheckout({ dir: provDir, announcedSha: trigger.providerSha || null, role: 'provider', gitImpl });

    // manifest + static checks
    const manifestAbs = manifestPath ? path.resolve(cwd, manifestPath) : DEFAULT_MANIFEST_PATH;
    let manifest = null;
    let manifestFailure = null;
    const manifestRead = readJsonFile(manifestAbs);
    if (!manifestRead.ok) manifestFailure = `cannot read manifest ${manifestAbs}: ${manifestRead.error}`;
    else manifest = manifestRead.value;

    if (!mktDir || !provDir) {
      results['cross-repo-scan'] = { status: 'BLOCKED', failures: ['both --marketplace and --provider checkouts are required for the X1/X3/X5 recompute'], observed: null };
    } else if (manifestFailure) {
      results['cross-repo-scan'] = { status: 'BLOCKED', failures: [manifestFailure], observed: null };
    } else {
      crossRepo = evaluateCrossRepo({ marketplaceDir: mktDir, providerDir: provDir, platformDir: platDir, manifest, config });
      results['cross-repo-scan'] = crossRepo;
    }

    if (!mktDir) {
      results['registry-classification'] = { status: 'BLOCKED', failures: ['--marketplace checkout is required for the registry check'], observed: null };
      results['registry-ownership'] = { status: 'BLOCKED', failures: ['--marketplace checkout is required for the registry check'], observed: null };
    } else if (manifestFailure) {
      results['registry-classification'] = { status: 'BLOCKED', failures: [manifestFailure], observed: null };
      results['registry-ownership'] = { status: 'BLOCKED', failures: [manifestFailure], observed: null };
    } else {
      registry = evaluateRegistry({ marketplaceDir: mktDir, manifest, config });
      results['registry-classification'] = registry.classification;
      results['registry-ownership'] = registry.ownership;
    }

    // observations
    const obsPresent = isObj(observations);
    const expectedPrefix = expect ?? config.expected.testMatrix.buildId.expectedPrefix ?? trigger.marketplaceSha;
    test = obsPresent ? evaluateObservations(observations, config, { expectedBuildPrefix: expectedPrefix }) : null;
    if (!obsPresent) {
      for (const id of ['test-build-id', 'health-matrix', 'smoke-matrix', 'routing-attribution']) {
        results[id] = { status: 'BLOCKED', failures: ['observations not provided (--observations <real TEST observation JSON>)'], observed: null };
      }
      test = {
        structuralErrors: [],
        buildId: null,
        health: null,
        smoke: null,
        routing: null,
        note: 'no observations supplied',
      };
    } else {
      const structural = test.structuralErrors;
      const b = classifyBuildId(test.buildId, structural, true);
      const h = classifyProbeSection(test.health, structural, true, 'health');
      const s = classifyProbeSection(test.smoke, structural, true, 'smoke');
      const r = classifyRouting(test.routing, structural, true);
      results['test-build-id'] = { status: b.status, failures: b.failures, observed: structural.length ? null : test.buildId };
      results['health-matrix'] = { status: h.status, failures: h.failures, observed: structural.length ? null : test.health };
      results['smoke-matrix'] = { status: s.status, failures: s.failures, observed: structural.length ? null : test.smoke };
      results['routing-attribution'] = { status: r.status, failures: r.failures, observed: structural.length ? null : test.routing };
    }

    for (const [id, section, label] of CHECK_META) {
      const res = results[id];
      checks.push({ id, section, label, status: res.status, failures: res.failures ?? [], observed: res.observed ?? null });
    }
    const failedChecks = checks.filter((c) => c.status === 'FAIL');
    const blockedChecks = checks.filter((c) => c.status === 'BLOCKED' || c.status === 'NOT_RUN');
    if (failedChecks.length) {
      verdict = 'FAIL';
      passClaimed = false;
      reasons = failedChecks.map((c) => `${c.id}: ${c.failures.join('; ')}`);
    } else if (blockedChecks.length) {
      verdict = 'BLOCKED';
      passClaimed = false;
      reasons = blockedChecks.map((c) => `${c.id}: ${c.failures.join('; ')}`);
    } else {
      verdict = 'PASS';
      passClaimed = true;
      reasons = [
        'trigger posted; checkouts match the announced shas; X1/X2/X3/X4/X5 recompute is 0 violations with floors met; registry shows 0 PROVIDER modules with the configured coverage; REAL_TEST observations satisfy build-id, health, smoke and eth0-attribution checks — PASS candidate for the coordinator (gate rows are recorded only by the coordinator)',
      ];
    }
  }

  const finishedDate = now();
  const finishedAt = utc(finishedDate);
  const outPath = resolveOutPath({ mode, outArg, finishedAt: finishedDate, cwd, repoRoot });
  const artifact = outPath ? artifactPathFor(outPath, repoRoot) : null;
  const counts = {
    total: checks.length,
    passed: checks.filter((c) => c.status === 'PASS').length,
    failed: checks.filter((c) => c.status === 'FAIL').length,
    blocked: checks.filter((c) => c.status === 'BLOCKED').length,
    notRun: checks.filter((c) => c.status === 'NOT_RUN').length,
  };
  const evidence = {
    schema: 1,
    kit: KIT,
    title: config.title,
    label: mode === 'dry-run' ? 'DRY_RUN' : 'RECORD',
    kind: mode === 'dry-run' ? 'DRY_RUN' : (passClaimed ? 'REAL_TEST' : 'REAL_TEST_NOT_PASS'),
    evidenceLabel: mode === 'dry-run' ? 'DRY_RUN' : (passClaimed ? 'REAL_TEST' : 'REAL_TEST_NOT_PASS'),
    mockOnly: false,
    passClaimed,
    verdict,
    verdictReasons: reasons,
    verdictNote: mode === 'dry-run'
      ? 'DRY_RUN — configuration-driven expectations only: trigger state is evaluated from the config; no git/filesystem/network read happens, no probe or TEST write; never PASS.'
      : 'Verdict computed from real static checks on the supplied checkouts plus operator-supplied REAL_TEST observations against the configured expectations. Scripts never inject, never touch TEST data, and never claim PASS without real observations. The coordinator alone records the result.',
    environment: config.environment,
    readOnly: true,
    liveReadsPerformed: liveReadsPerformed && triggerState.met ? true : false,
    configPath: configPath ? artifactPathFor(path.resolve(cwd, configPath), repoRoot) : null,
    trigger: { ...trigger, effectiveMet: triggerState.met, triggerReason: triggerState.reason },
    inputs: {
      marketplace: marketplace ? path.resolve(cwd, marketplace) : null,
      provider: provider ? path.resolve(cwd, provider) : null,
      manifest: manifestPath ? path.resolve(cwd, manifestPath) : null,
      observationsProvided: observations !== null && observations !== undefined,
      expectedBuildPrefix: expect ?? config.expected.testMatrix.buildId.expectedPrefix ?? (trigger.marketplaceSha || null),
    },
    expected: summarizeExpectations(config),
    checks,
    checksSummary: counts,
    crossRepo,
    registry,
    testObservations: test,
    notExercised: config.expected.routing.families.filter((f) => f.required !== true).map((f) => ({ family: f.id, expectedAnswerer: f.expectedAnswerer, expectedContainer: f.expectedContainer, status: f.blockedByFlag ? `BLOCKED_FLAG:${f.blockedByFlag}` : (f.deferred ? 'DEFERRED' : 'OPTIONAL'), note: f.note ?? null })),
    cleanup: ['read-only kit: no container, flag, config, database or TEST state changed; GET probes and counter reads only'],
    startedAt,
    finishedAt,
    artifact,
  };
  return { evidence, outPath };
}

/* ------------------------------------------------------------------ CLI */

export const USAGE = [
  'Post-merge verification kit — provider zone removed from the marketplace (AWS TEST only; read-only; config-driven).',
  'Runs read-only only after the coordinator posts `PROVIDER ZONE REMOVED | <sha>` with an evidence reference; never claims PASS without real observations.',
  '',
  'Usage:',
  '  node platform/test/separation-drills/postmerge-verify.mjs [--dry-run] [--out <file containing "dryrun">] [options]',
  '  node platform/test/separation-drills/postmerge-verify.mjs --record --marketplace <dir> --provider <dir> --observations <operator-observation.json> [options]',
  '',
  'Options:',
  '  --dry-run                default: evaluate trigger state + print expected checks; no git/filesystem/network read; never PASS',
  '  --record                 run the real checks (read-only): static cross-repo scan + registry from the checkouts, TEST observations validated from --observations',
  '  --config <path>          config JSON (default: postmerge-verify.config.json next to this script)',
  '  --out <path>             dry-run: inside repo and basename must contain "dryrun"; record: default _docs/separation-drills/evidence/postmerge-<utc>.json',
  '  --marketplace <dir>      record only: marketplace checkout at the announced merged sha',
  '  --provider <dir>         record only: provider checkout (main under test)',
  '  --platform <dir>         record only: @kiorly/platform checkout (kiorly-backend-components) that owns the registered package-owned modules; without it X1 fails closed',
  '  --manifest <path>        record only: extraction manifest (default scripts/provider-extraction/new-repo/extraction-manifest.json)',
  '  --observations <path>    record only: operator-collected REAL_TEST observations (build-id, health, smoke, eth0 routing bursts)',
  '  --expect <sha-prefix>    record only: expected TEST build prefix (default: config expectedPrefix or trigger.marketplaceSha)',
  '  --trigger-ref <ref>      record only: record the coordinator announcement reference for this run (sets trigger.posted=true for the run)',
  '  --marketplace-sha <sha>  record only: announced merged marketplace sha for this run (overrides config.trigger.marketplaceSha)',
  '  --provider-sha <sha>     record only: provider main sha under test for this run (overrides config.trigger.providerSha)',
  '  --json                   print the full evidence JSON to stdout instead of the summary',
  '  --help                   show this help',
  '',
  'Honesty: dry-run is labelled DRY_RUN and never claims PASS. A record run without the trigger, checkouts or real observations is BLOCKED/FAIL, never PASS.',
  'Exit codes: 0 = record PASS candidate; 3 = completed, not PASS; 2 = BLOCKED / refused / config error; 1 = usage error.',
].join('\n');

export function usage() { return USAGE; }

export function parseArgs(argv, { cwd = process.cwd(), defaultConfigPath = DEFAULT_CONFIG_PATH } = {}) {
  const args = { mode: null, configPath: null, out: null, json: false, help: false, marketplace: null, provider: null, platform: null, manifest: null, observations: null, expect: null, triggerRef: null, marketplaceSha: null, providerSha: null };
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
      case '--json': args.json = true; break;
      case '--help':
      case '-h': args.help = true; break;
      case '--marketplace': args.marketplace = take(); break;
      case '--provider': args.provider = take(); break;
      case '--platform': args.platform = take(); break;
      case '--manifest': args.manifest = take(); break;
      case '--observations': args.observations = take(); break;
      case '--expect': args.expect = take(); break;
      case '--trigger-ref': args.triggerRef = take(); break;
      case '--marketplace-sha': args.marketplaceSha = take(); break;
      case '--provider-sha': args.providerSha = take(); break;
      default: throw new Error(`unknown argument: ${flag}`);
    }
  }
  if (!args.help) {
    if (modes.length > 1) throw new Error('specify at most one of --dry-run or --record (default: --dry-run)');
    args.mode = modes.length ? modes[0] : 'dry-run';
    const recordOnly = ['marketplace', 'provider', 'manifest', 'observations', 'expect', 'triggerRef', 'marketplaceSha', 'providerSha'].filter((k) => args[k] !== null);
    if (args.mode === 'dry-run' && recordOnly.length) {
      const flags = recordOnly.map((k) => `--${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`).join(', ');
      throw new Error(`record-only option(s) cannot be used in dry-run: ${flags}`);
    }
    args.configPath = args.configPath
      ? (path.isAbsolute(args.configPath) ? args.configPath : path.resolve(cwd, args.configPath))
      : defaultConfigPath;
  }
  return args;
}

export function formatSummary(evidence, outPath = null) {
  const lines = [];
  lines.push(`${KIT.toUpperCase()} — label ${evidence.label} · kind ${evidence.kind} · verdict ${evidence.verdict}${evidence.passClaimed ? '' : ' (passClaimed=false)'}`);
  lines.push(`trigger: ${evidence.trigger?.effectiveMet ? 'POSTED' : 'NOT POSTED'}${evidence.trigger?.reference ? ` (${evidence.trigger.reference})` : ''} — ${evidence.trigger?.triggerReason ?? ''}`);
  lines.push(`checks (${evidence.checks.length}): ${JSON.stringify(evidence.checksSummary)}`);
  for (const c of evidence.checks) {
    lines.push(`  ${String(c.status).padEnd(8)} ${String(c.id).padEnd(24)}${c.failures?.length ? `  ${c.failures.join(' | ').slice(0, 300)}` : ''}`);
  }
  const e = evidence.expected;
  lines.push(`expected X1/X3/X5: violations ${e.crossRepo.expectedViolations} (X1 ${e.crossRepo.expectedByRule.X1} / X2 ${e.crossRepo.expectedByRule.X2} / X3 ${e.crossRepo.expectedByRule.X3} / X4 ${e.crossRepo.expectedByRule.X4} / X5 ${e.crossRepo.expectedByRule.X5}); floors marketplace ${e.crossRepo.scannedFloors.marketplaceFiles} / provider ${e.crossRepo.scannedFloors.providerFiles}; old rows remaining ${e.crossRepo.oldRowsExpectedRemaining}/${e.crossRepo.oldRowsTotal}`);
  lines.push(`expected registry: classification ${e.registry.classificationTotalModules} modules = MARKETPLACE ${e.registry.classificationZones.MARKETPLACE} + SHARED ${e.registry.classificationZones.SHARED} + PROVIDER ${e.registry.classificationZones.PROVIDER} + UNCLASSIFIED ${e.registry.classificationZones.UNCLASSIFIED}; src dirs ${e.registry.marketplaceSrcDirs}; ownership dirsTotal ${e.registry.ownershipCoverage.dirsTotal}, moduleRoots ${e.registry.ownershipCoverage.moduleRoots}/${e.registry.ownershipCoverage.moduleRootsOwned}, filesScanned >= ${e.registry.ownershipCoverage.filesScannedMin}, modelsMapped ${e.registry.ownershipCoverage.modelsMapped}, crossZoneBridges ${e.registry.ownershipCoverage.crossZoneBridges}`);
  lines.push(`expected routing (N=${e.routingAcceptance.requestsPerBurst} cache-busted GETs, x-cache "${e.routingAcceptance.requiredCacheHeader}", eth0 counters):`);
  for (const f of e.routing) lines.push(`  ${f.required ? 'REQUIRED' : 'optional'} ${String(f.id).padEnd(24)} ${String(f.route ?? '(see doc)').padEnd(70)} -> ${f.expectedContainer}${f.blockedByFlag ? `  BLOCKED flag ${f.blockedByFlag}` : ''}${f.deferred ? `  DEFERRED: ${f.deferred}` : ''}`);
  lines.push(`expected TEST matrix: buildId 40-hex unchanged before/after, prefix ${evidence.inputs?.expectedBuildPrefix ?? '(announced sha)'}; health ${e.testMatrix.health.length} probes; smoke ${e.testMatrix.smoke.length} probes`);
  for (const h of e.testMatrix.health) lines.push(`  health ${String(h.id).padEnd(34)} ${h.expectedStatus}  ${h.url}`);
  for (const s of e.testMatrix.smoke) lines.push(`  smoke  ${String(s.id).padEnd(34)} ${s.expectedStatus}  ${s.url}`);
  lines.push('verdict: ' + evidence.verdict + (evidence.passClaimed ? '' : '  (passClaimed=false)'));
  for (const r of evidence.verdictReasons ?? []) lines.push(`  - ${r}`);
  lines.push(`evidence: ${outPath ? artifactPathFor(outPath) : '(not written — dry-run without --out)'}`);
  return lines.join('\n');
}

export function runCli(argv, { cwd = process.cwd(), repoRoot = REPO_ROOT } = {}) {
  let args;
  try {
    args = parseArgs(argv, { cwd, defaultConfigPath: DEFAULT_CONFIG_PATH });
  } catch (e) {
    console.error(`usage error: ${e.message}`);
    console.error('run with --help for usage');
    return Promise.resolve(1);
  }
  if (args.help) {
    console.log(USAGE);
    return Promise.resolve(0);
  }
  const configPath = args.configPath; // already absolute from parseArgs
  let config;
  try {
    config = JSON.parse(readFileSync(configPath, 'utf8'));
  } catch (e) {
    console.error(`BLOCKED: cannot read config ${artifactPathFor(configPath, repoRoot)}: ${e.message}`);
    return Promise.resolve(2);
  }
  let observations = null;
  if (args.observations) {
    try {
      observations = JSON.parse(readFileSync(path.resolve(cwd, args.observations), 'utf8'));
    } catch (e) {
      console.error(`BLOCKED: cannot read observations ${args.observations}: ${e.message}`);
      return Promise.resolve(2);
    }
  }
  let triggerOverride = null;
  if (args.triggerRef !== null || args.marketplaceSha !== null || args.providerSha !== null) {
    triggerOverride = {};
    if (args.triggerRef !== null) { triggerOverride.posted = true; triggerOverride.reference = args.triggerRef; }
    if (args.marketplaceSha !== null) triggerOverride.marketplaceSha = args.marketplaceSha;
    if (args.providerSha !== null) triggerOverride.providerSha = args.providerSha;
  }
  let result;
  try {
    result = runVerify({
      config,
      mode: args.mode,
      configPath,
      outArg: args.out,
      marketplace: args.marketplace,
      provider: args.provider,
      platform: args.platform,
      manifestPath: args.manifest,
      observations,
      expect: args.expect,
      triggerOverride,
      cwd,
      repoRoot: REPO_ROOT,
    });
  } catch (e) {
    if (e instanceof ConfigError) {
      console.error(`BLOCKED: config invalid: ${e.message}`);
      return Promise.resolve(2);
    }
    console.error(`BLOCKED: ${e.message}`);
    return Promise.resolve(2);
  }
  const { evidence, outPath } = result;
  if (outPath) {
    try {
      writeEvidence(outPath, evidence, REPO_ROOT);
      evidence.artifact = artifactPathFor(outPath, REPO_ROOT);
    } catch (e) {
      console.error(`BLOCKED: ${e.message}`);
      return Promise.resolve(2);
    }
  }
  if (args.json) console.log(JSON.stringify(evidence, null, 2));
  else console.log(formatSummary(evidence, outPath));
  if (args.mode === 'record' && evidence.passClaimed) return Promise.resolve(0);
  if (evidence.verdict === 'BLOCKED') return Promise.resolve(2);
  return Promise.resolve(3);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli(process.argv.slice(2)).then((code) => { process.exitCode = code; });
}
