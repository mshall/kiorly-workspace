#!/usr/bin/env node
// Release compatibility checks driven by the Provider Sites compat descriptor (W307, D-T). ADDITIVE and OFF by default: nothing calls this unless a release step passes
// `--descriptor`. The descriptor (`packages/compat/compat.json` in kiorly-provider-sites, asserted against that repo's code by its CI) is the single source of the
// VERIFIED values; this file only compares release manifests (kiorly.release-manifest/1) with it. No cloud SDK, no registry access.
//
//   validate       --descriptor d.json <manifest.json>...        the manifest of THIS release carries exactly the descriptor values (fails closed when a key is missing)
//   upgrade-check  --descriptor d.json --current m.json --candidate m.json    renderer first: the candidate publisher may not outrun the DEPLOYED renderer
//   rollback-check --descriptor d.json --target m.json --current m.json       existing rollback-check plus feature and schema rules (stored snapshots stay readable)
//   derive         --descriptor d.json [--base compat.json] [--out f]   the manifest compat values for the two services, from the descriptor (a disagreeing --base value is refused)
//   gate           --descriptor d.json [--current latest.json] --deploy a,b [--bootstrap]    BEFORE the deploy: refuse an unsafe upgrade or rollback of the services in --deploy
// Exit codes: 0 ok, 1 findings, 64 usage (a missing --descriptor is a usage error: the check is never silently skipped).
import { readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { rollbackCheck as baseRollbackCheck, validateManifest } from './release-manifest.mjs';

export const DESCRIPTOR_CONTRACT = 'kiorly.provider-sites.compat/1';
const SITES = 'platform-sites';
const PROVIDER = 'platform-provider';
const isInt = (n) => Number.isSafeInteger(n) && n >= 1;
const names = (a) => Array.isArray(a) && a.every((x) => typeof x === 'string' && /^[a-z][a-z0-9-]*$/.test(x)) && new Set(a).size === a.length;
const text = (s) => typeof s === 'string' && s.trim().length >= 20;
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

export function descriptorErrors(d) {
  const e = [];
  if (!d || d.contract !== DESCRIPTOR_CONTRACT) return [`descriptor contract must be ${DESCRIPTOR_CONTRACT}`];
  if (!isInt(d.renderer?.snapshotSchemaMax)) e.push('descriptor renderer.snapshotSchemaMax: integer >= 1 required');
  if (!names(d.renderer?.snapshotFeatures)) e.push('descriptor renderer.snapshotFeatures: unique names required');
  if (!isInt(d.publisher?.snapshotSchemaEmits)) e.push('descriptor publisher.snapshotSchemaEmits: integer >= 1 required');
  if (!names(d.publisher?.snapshotFeaturesEmits)) e.push('descriptor publisher.snapshotFeaturesEmits: unique names required');
  if (e.length) return e;
  if (d.renderer.snapshotSchemaMax < d.publisher.snapshotSchemaEmits) e.push(`descriptor: renderer reads <= ${d.renderer.snapshotSchemaMax} but the publisher emits ${d.publisher.snapshotSchemaEmits}`);
  for (const f of d.publisher.snapshotFeaturesEmits) if (!d.renderer.snapshotFeatures.includes(f)) e.push(`descriptor: the publisher emits '${f}' that the renderer does not list`);
  const top = Math.max(d.renderer.snapshotSchemaMax, d.publisher.snapshotSchemaEmits);
  for (let v = 1; v <= top; v++) {
    const n = (d.snapshotSchemas ?? []).find((x) => x?.version === v);
    if (!n || !text(n.upgrade) || !text(n.rollback)) e.push(`descriptor: schema ${v} needs an upgrade note and a rollback note`);
  }
  for (const f of new Set([...d.renderer.snapshotFeatures, ...d.publisher.snapshotFeaturesEmits])) {
    const n = (d.features ?? []).find((x) => x?.name === f);
    if (!n || !text(n.upgrade) || !text(n.rollback)) e.push(`descriptor: feature ${f} needs an upgrade note and a rollback note`);
  }
  return e;
}

// What a manifest records for the two services. `undefined` means "not recorded": the descriptor checks treat that as a finding, never as "nothing".
export const sides = (m) => {
  const s = m?.services?.[SITES]?.compat ?? {}, p = m?.services?.[PROVIDER]?.compat ?? {};
  return { max: s.snapshotSchemaMax, features: s.snapshotFeatures, emits: p.snapshotSchemaEmits, emitted: p.snapshotFeaturesEmits };
};

function pair(label, rendererMax, rendererFeatures, emits, emitted) {
  const e = [];
  if (rendererMax !== undefined && emits !== undefined && Number(rendererMax) < Number(emits)) e.push(`${label}: renderer reads snapshot schema <= ${rendererMax} but the publisher emits ${emits}`);
  if (Array.isArray(emitted) && emitted.length) {
    if (!Array.isArray(rendererFeatures)) e.push(`${label}: the publisher emits optional features [${emitted.join(',')}] but the renderer's snapshotFeatures are not recorded (fail closed)`);
    else for (const f of emitted) if (!rendererFeatures.includes(f)) e.push(`${label}: the publisher emits optional feature '${f}' that the renderer does not list`);
  }
  return e;
}

const knownNames = (label, list, d) => (Array.isArray(list) ? list.filter((f) => !d.features?.some((x) => x.name === f)).map((f) => `${label}: feature '${f}' is not in the descriptor`) : []);

/** The manifest of the release being built equals the descriptor values (the values are VERIFIED once, in the provider-sites repo). */
export function manifestVsDescriptor(m, d) {
  const e = [...descriptorErrors(d)];
  if (e.length) return e;
  const s = sides(m);
  const want = [['platform-sites compat.snapshotSchemaMax', s.max, d.renderer.snapshotSchemaMax], ['platform-provider compat.snapshotSchemaEmits', s.emits, d.publisher.snapshotSchemaEmits]];
  for (const [k, got, w] of want) if (got === undefined) e.push(`${k} is required by the descriptor`); else if (Number(got) !== w) e.push(`${k} is ${got} but the descriptor says ${w}`);
  for (const [k, got, w] of [['platform-sites compat.snapshotFeatures', s.features, d.renderer.snapshotFeatures], ['platform-provider compat.snapshotFeaturesEmits', s.emitted, d.publisher.snapshotFeaturesEmits]]) {
    if (!Array.isArray(got)) e.push(`${k} is required by the descriptor`); else if (!same(got, w)) e.push(`${k} is [${got.join(',')}] but the descriptor says [${w.join(',')}]`);
  }
  return e;
}

/** Renderer first: the candidate publisher must be readable by the renderer that is DEPLOYED now, and by the candidate renderer. */
export function upgradeCheck(current, candidate, d) {
  const e = [...descriptorErrors(d)];
  if (e.length) return e;
  const c = sides(current), n = sides(candidate);
  e.push(...knownNames('candidate renderer', n.features, d), ...knownNames('candidate publisher', n.emitted, d));
  e.push(...pair('candidate release', n.max, n.features, n.emits, n.emitted));
  e.push(...pair('upgrade path (the candidate publisher would outrun the DEPLOYED renderer: ship the renderer first, the publisher in the next release)', c.max, c.features, n.emits, n.emitted));
  if (current.env !== candidate.env) e.push(`environment differs (${current.env} vs ${candidate.env})`);
  return e;
}

/** The existing rollback-check plus: the target renderer must read every schema and feature the running publisher already emitted (stored snapshots keep them). */
export function rollbackCheckWithDescriptor(target, current, d) {
  const e = [...descriptorErrors(d), ...baseRollbackCheck(target, current)];
  if (descriptorErrors(d).length) return e;
  const t = sides(target), c = sides(current);
  e.push(...knownNames('target renderer', t.features, d), ...knownNames('running publisher', c.emitted, d));
  const rule = d.rollbackPath?.rule ? ` (${d.rollbackPath.rule})` : '';
  e.push(...pair(`rollback path${rule}`, t.max, t.features, c.emits, c.emitted));
  e.push(...pair('rollback target release', t.max, t.features, t.emits, t.emitted));
  return [...new Set(e)];
}

const norm = (v) => JSON.stringify(Array.isArray(v) ? [...v].sort() : v);

/** The compat values the release manifest must carry for the two services, taken from the descriptor (the caller's compat_json adds appVersion, dbSchema and so on). */
export function deriveCompat(d, base = {}) {
  const errors = [...descriptorErrors(d)];
  if (errors.length) return { errors, compat: base };
  const out = structuredClone(base);
  const set = (svc, k, v) => {
    out[svc] ??= {};
    if (out[svc][k] !== undefined && norm(out[svc][k]) !== norm(v)) errors.push(`${svc}.${k} is ${JSON.stringify(out[svc][k])} in compat_json but the descriptor says ${JSON.stringify(v)}`);
    else out[svc][k] = v;
  };
  set(SITES, 'snapshotSchemaMax', d.renderer.snapshotSchemaMax); set(SITES, 'snapshotFeatures', d.renderer.snapshotFeatures);
  set(PROVIDER, 'snapshotSchemaEmits', d.publisher.snapshotSchemaEmits); set(PROVIDER, 'snapshotFeaturesEmits', d.publisher.snapshotFeaturesEmits);
  return { errors, compat: out };
}

/** The state after the release: the deployed service(s) take the descriptor values, a service that is not in this release keeps what the running manifest recorded. */
export function candidateOf(current, d, deploy) {
  const c = sides(current);
  const s = deploy.has(SITES) ? { snapshotSchemaMax: d.renderer.snapshotSchemaMax, snapshotFeatures: d.renderer.snapshotFeatures } : { snapshotSchemaMax: c.max, snapshotFeatures: c.features };
  const p = deploy.has(PROVIDER) ? { snapshotSchemaEmits: d.publisher.snapshotSchemaEmits, snapshotFeaturesEmits: d.publisher.snapshotFeaturesEmits } : { snapshotSchemaEmits: c.emits, snapshotFeaturesEmits: c.emitted };
  return { env: current?.env, services: { [SITES]: { compat: s }, [PROVIDER]: { compat: p } } };
}

/**
 * The pre-deploy gate. `deploy` is the set of service ids this release changes (the --tag products). A release that touches neither snapshot service has nothing to check.
 * Fails closed when the running manifest does not record the snapshot keys; `bootstrap` (first adoption) turns that one finding into an UNVERIFIED warning and checks the candidate alone.
 */
export function gateErrors(current, d, deploy, { bootstrap = false } = {}) {
  const errors = [...descriptorErrors(d)], warnings = [];
  if (errors.length) return { errors, warnings };
  const dep = new Set(deploy);
  if (!dep.has(SITES) && !dep.has(PROVIDER)) return { errors, warnings };
  const c = sides(current);
  const recorded = c.max !== undefined && Array.isArray(c.features) && c.emits !== undefined && Array.isArray(c.emitted);
  const cand = candidateOf(current, d, dep), n = sides(cand);
  errors.push(...knownNames('candidate renderer', n.features, d), ...knownNames('candidate publisher', n.emitted, d));
  if (!recorded) {
    const msg = 'the running release manifest does not record the snapshot compatibility keys (snapshotSchemaMax, snapshotFeatures, snapshotSchemaEmits, snapshotFeaturesEmits), so the upgrade or rollback cannot be proven safe';
    if (bootstrap) warnings.push(`UNVERIFIED: ${msg}; only the candidate is checked (bootstrap)`); else errors.push(`${msg} (fail closed; first adoption needs KX_PROTECT_BOOTSTRAP=1)`);
    errors.push(...pair('candidate release', n.max, n.features, n.emits, n.emitted));
    return { errors: [...new Set(errors)], warnings };
  }
  errors.push(...upgradeCheck(current, cand, d).filter((x) => !errors.includes(x)));
  // the rollback direction: a release that moves the renderer BEHIND what the running publisher already emitted leaves stored snapshots unreadable
  errors.push(...pair('this release would put the renderer behind what the running publisher already emitted (stored snapshots would be unreadable)', n.max, n.features, c.emits, c.emitted));
  return { errors: [...new Set(errors)], warnings };
}

const arg = (a, k) => { const i = a.indexOf(k); return i < 0 ? undefined : a[i + 1]; };
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const files = (a) => a.filter((x, i) => !x.startsWith('--') && !(i > 0 && a[i - 1].startsWith('--')));
function main(argv) {
  const [cmd, ...a] = argv;
  const fail = (errs) => { for (const x of errs) console.error(`FAIL ${x}`); return 1; };
  const dp = arg(a, '--descriptor');
  if (!['validate', 'upgrade-check', 'rollback-check', 'derive', 'gate'].includes(cmd) || !dp) { console.error('usage: release-compat.mjs validate|upgrade-check|rollback-check|derive|gate --descriptor compat.json ...'); return 64; }
  const d = read(dp);
  if (cmd === 'derive') { const r = deriveCompat(d, arg(a, '--base') ? read(arg(a, '--base')) : {}); if (r.errors.length) return fail(r.errors); const o = JSON.stringify(r.compat); if (arg(a, '--out')) writeFileSync(arg(a, '--out'), o); else console.log(o); return 0; }
  if (cmd === 'gate') {
    const cp = arg(a, '--current'), boot = a.includes('--bootstrap');
    if (!cp && !boot) return fail(['no running release manifest to compare with (fail closed; first adoption needs KX_PROTECT_BOOTSTRAP=1)']);
    const r = gateErrors(cp ? read(cp) : undefined, d, new Set((arg(a, '--deploy') ?? '').split(',').filter(Boolean)), { bootstrap: boot });
    for (const x of r.warnings) console.error(`WARN ${x}`);
    if (r.errors.length) return fail(r.errors); console.log('ok the release is compatible with what is running'); return 0;
  }
  if (cmd === 'validate') {
    let rc = 0;
    for (const f of files(a.filter((x) => x !== dp && x !== '--descriptor'))) { const m = read(f); const errs = [...validateManifest(m), ...manifestVsDescriptor(m, d)]; if (errs.length) rc = fail(errs.map((x) => `${f}: ${x}`)); else console.log(`ok ${f}`); }
    return rc;
  }
  if (cmd === 'upgrade-check') { const errs = upgradeCheck(read(arg(a, '--current')), read(arg(a, '--candidate')), d); if (errs.length) return fail(errs); console.log('ok upgrade is compatible'); return 0; }
  const errs = rollbackCheckWithDescriptor(read(arg(a, '--target')), read(arg(a, '--current')), d);
  if (errs.length) return fail(errs); console.log('ok rollback is compatible'); return 0;
}
// Q-1124 (Q-1122 L3): compare REAL paths on both sides. A symlinked checkout path used to make the lexical compare false and the CLI exit 0 doing nothing,
// while kx-release-protect.sh:22/:64 uses this command as a gate (a silent pass). Resolving both sides also covers --preserve-symlinks-main.
const isMain = (() => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]); } catch { return false; } })();
if (isMain) process.exit(main(process.argv.slice(2)));
