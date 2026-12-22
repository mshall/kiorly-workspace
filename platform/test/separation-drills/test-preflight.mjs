#!/usr/bin/env node
/**
 * DS-4b — TEST preflight for the separation drills G06–G13.
 *
 * HONESTY RULE: drills run only against AWS TEST with synthetic data. Before any drill runs the
 * script verifies https://admin.test.kiorly.com/build-id.json and refuses unless the TEST build
 * carries DS-3 (marketplace commit bdf86560, #439) or a descendant. Nothing here turns a missing
 * prerequisite into a PASS; a READY preflight only means "the deployment is new enough to try".
 *
 * G08 (Reading A, founder-locked 2026-12-22T20:00Z): a good TEST build-id is not enough. The G08
 * preflight is READY only when the Reading-A prerequisite gate (G08-P1, P2, P4, P5, P6, P7) is
 * marked met with evidenceRefs in g08-flow.config.json (P8 is this preflight itself) AND the TEST
 * build-id matches. Otherwise it reports BLOCKED with the exact unmet prerequisite id(s).
 *
 * Usage:
 *   node platform/test/separation-drills/test-preflight.mjs --gate G06 [--expect <sha-prefix>] [--json]
 *   node platform/test/separation-drills/test-preflight.mjs --gate G08 [--json]
 *   node platform/test/separation-drills/test-preflight.mjs --build-id-only
 * Exit codes: 0 READY, 2 BLOCKED (reason on stderr), 1 usage error.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { evaluatePrerequisites, DEFAULT_CONFIG_PATH as G08_CONFIG_PATH } from './g08-flow.mjs';
import { evaluateGatePrerequisites, Q3B_GATES } from './drill-gating.mjs';

export const BUILD_ID_URL = 'https://admin.test.kiorly.com/build-id.json';
export const TEST_HOST = 'admin.test.kiorly.com';
export const DS3_COMMIT = 'bdf86560'; // marketplace main after DS-3 (#439) merged — TEST must carry this or a descendant
export const GATES = ['G06', 'G07', 'G08', 'G09', 'G10', 'G11', 'G12', 'G13'];
/** Reading-A prerequisites the G08 preflight gates on. G08-P8 is the preflight outcome itself. */
export const G08_PREFLIGHT_PREREQ_IDS = ['G08-P1', 'G08-P2', 'G08-P4', 'G08-P5', 'G08-P6', 'G08-P7'];

/** Evaluate the Reading-A prerequisite gate from g08-flow.config.json. Never turns a missing id into READY. */
export function evaluateG08Prerequisites({ configPath = G08_CONFIG_PATH } = {}) {
  let config;
  try {
    config = JSON.parse(readFileSync(configPath, 'utf8'));
  } catch (e) {
    return { ready: false, reason: `G08 Reading-A prerequisite gate unreadable: ${e.message}`, unmet: [] };
  }
  if (config.gate !== 'G08' || config.flowKind !== 'reading-a-hub-pharmacy-switch') {
    return { ready: false, reason: 'G08 config is not the Reading-A flow config (g08-flow.config.json)', unmet: [] };
  }
  const idx = evaluatePrerequisites(config);
  const missingIds = G08_PREFLIGHT_PREREQ_IDS.filter((id) => !idx.byId.has(id));
  if (missingIds.length) return { ready: false, reason: `G08 Reading-A prerequisite registry incomplete: missing ${missingIds.join(', ')}`, unmet: [] };
  const blocking = G08_PREFLIGHT_PREREQ_IDS.map((id) => idx.byId.get(id)).filter((r) => r.applicable && !r.met);
  if (blocking.length) {
    return {
      ready: false,
      reason: `G08 Reading-A prerequisites unmet: ${blocking.map((r) => `${r.id} (${r.state})`).join(', ')}`,
      unmet: blocking.map((r) => ({ id: r.id, state: r.state, owner: r.owner })),
    };
  }
  return { ready: true, reason: 'G08 Reading-A prerequisites G08-P1,P2,P4,P5,P6,P7 are marked met with evidence in g08-flow.config.json', unmet: [] };
}

/** Parse the build-id.json body. Returns { ok, buildId, builtAt, reason }. */
export function parseBuildId(body) {
  if (!body || typeof body !== 'object') return { ok: false, reason: 'build-id body is not an object' };
  const buildId = typeof body.buildId === 'string' ? body.buildId.trim() : '';
  if (!/^[0-9a-f]{40}$/i.test(buildId)) return { ok: false, reason: `buildId is not a 40-hex commit: ${JSON.stringify(buildId)}` };
  const builtAt = typeof body.builtAt === 'string' ? body.builtAt : null;
  return { ok: true, buildId: buildId.toLowerCase(), builtAt, reason: 'ok' };
}

/** Does this TEST build carry DS-3? Accept the expected commit or any descendant whose id starts with it. */
export function checkBuildId(build, { expect = DS3_COMMIT } = {}) {
  if (!build?.ok) return { ready: false, reason: build?.reason ?? 'unreadable build id' };
  const exp = String(expect).toLowerCase();
  const match = build.buildId.startsWith(exp);
  return match
    ? { ready: true, reason: `TEST build ${build.buildId.slice(0, 8)} matches ${exp.slice(0, 8)} (DS-3 or newer)` }
    : { ready: false, reason: `TEST build ${build.buildId.slice(0, 8)} is older than ${exp.slice(0, 8)} (DS-3 not deployed yet)` };
}

/** Only the AWS TEST admin host is allowed — never production/pilot. */
export function isTestUrl(url) {
  try { const u = new URL(url); return u.protocol === 'https:' && u.hostname === TEST_HOST; } catch { return false; }
}

export async function fetchBuildId(url = BUILD_ID_URL, fetchImpl = fetch) {
  if (!isTestUrl(url)) throw new Error(`refusing non-TEST build-id url: ${url}`);
  const res = await fetchImpl(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`build-id fetch ${res.status}`);
  return res.json();
}

export async function preflight({ gate, expect = DS3_COMMIT, url = BUILD_ID_URL, fetchImpl = fetch, g08ConfigPath = G08_CONFIG_PATH, gateConfigPath = null, gateConfig = null } = {}) {
  const base = { gate, environment: 'AWS TEST', expect, url };
  if (gate && !GATES.includes(gate)) return { ...base, decision: 'BLOCKED', reason: `unknown gate ${gate}` };
  if (!isTestUrl(url)) return { ...base, decision: 'BLOCKED', reason: `refusing non-TEST url ${url}` };
  let body;
  try { body = await fetchBuildId(url, fetchImpl); } catch (e) { return { ...base, decision: 'BLOCKED', reason: `build-id fetch failed: ${e.message}` }; }
  const parsed = parseBuildId(body);
  if (!parsed.ok) return { ...base, decision: 'BLOCKED', reason: parsed.reason };
  const chk = checkBuildId(parsed, { expect });
  if (gate === 'G08') {
    const prereqs = evaluateG08Prerequisites({ configPath: g08ConfigPath });
    if (!prereqs.ready) {
      return {
        ...base,
        decision: 'BLOCKED',
        buildId: parsed.buildId,
        builtAt: parsed.builtAt,
        reason: `${prereqs.reason}${chk.ready ? ` (TEST build ${parsed.buildId.slice(0, 8)} matches DS-3 or newer, but the build alone is not enough)` : `; ${chk.reason}`}`,
        unmetPrerequisites: prereqs.unmet,
      };
    }
    if (!chk.ready) return { ...base, decision: 'BLOCKED', buildId: parsed.buildId, builtAt: parsed.builtAt, reason: chk.reason, unmetPrerequisites: [] };
    return { ...base, decision: 'READY', buildId: parsed.buildId, builtAt: parsed.builtAt, reason: `${chk.reason}; ${prereqs.reason}`, unmetPrerequisites: [] };
  }
  if (Q3B_GATES.includes(gate)) {
    // Q3b drill specs (G07/G12/G13): a matching TEST build is not enough — the coordinator trigger
    // `SEPARATION VERIFIED on TEST | evidence` (with reference) and every applicable prerequisite
    // must be present, otherwise the drill refuses to run (BLOCKED with the exact ids).
    const gateState = evaluateGatePrerequisites({ gate, configPath: gateConfigPath, config: gateConfig });
    const trigger = gateState.trigger ?? null;
    if (!gateState.ready) {
      return {
        ...base,
        decision: 'BLOCKED',
        buildId: parsed.buildId,
        builtAt: parsed.builtAt,
        reason: `${gateState.reason}${chk.ready ? ` (TEST build ${parsed.buildId.slice(0, 8)} matches DS-3 or newer, but the build alone is not enough)` : `; ${chk.reason}`}`,
        unmetPrerequisites: gateState.unmet ?? [],
        trigger,
      };
    }
    if (!chk.ready) {
      return { ...base, decision: 'BLOCKED', buildId: parsed.buildId, builtAt: parsed.builtAt, reason: chk.reason, unmetPrerequisites: [], trigger };
    }
    return {
      ...base,
      decision: 'READY',
      buildId: parsed.buildId,
      builtAt: parsed.builtAt,
      reason: `${chk.reason}; ${gateState.reason}`,
      unmetPrerequisites: [],
      trigger,
    };
  }
  return { ...base, decision: chk.ready ? 'READY' : 'BLOCKED', buildId: parsed.buildId, builtAt: parsed.builtAt, reason: chk.reason };
}

function main(argv) {
  const args = { json: false, gate: null, expect: DS3_COMMIT, url: BUILD_ID_URL, buildIdOnly: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') args.json = true;
    else if (a === '--build-id-only') args.buildIdOnly = true;
    else if (a === '--gate') args.gate = argv[++i];
    else if (a === '--expect') args.expect = argv[++i];
    else if (a === '--url') args.url = argv[++i];
  }
  if (!args.buildIdOnly && !args.gate) { console.error('usage: test-preflight.mjs --gate G06 [--expect sha] [--json] | --build-id-only'); process.exit(1); }
  preflight({ gate: args.gate, expect: args.expect, url: args.url }).then((r) => {
    if (args.json) console.log(JSON.stringify(r));
    else console.error(`${r.decision}: ${r.reason}${r.buildId ? ` (buildId ${r.buildId}, builtAt ${r.builtAt})` : ''}`);
    process.exit(r.decision === 'READY' ? 0 : 2);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv);
