#!/usr/bin/env node
// Release manifest + protected-image checks (W277, D-AG image retention and rollback safety). Pure logic with a thin CLI; no cloud SDK.
//
// WHY: the shared build repositories expire images by count (`keep the newest 15`, see infra/tofu/docs/IMAGE_RETENTION_ROLLBACK.md). An image that is deployed, or that a
// rollback needs, can therefore vanish (kx-test release failed once on an expired Provider image). ECR lifecycle rules have no "keep" action and cannot exclude a tag,
// so protection is structural: every deployed and rollback image is also stored in a RELEASE repository whose lifecycle policy has no tag-based expiry, under the tags
//   deployed-<service>            the digest running now
//   rollback-<service>-<n>        the n-th previous digest (n = 1..depth)
//   candidate-<service>           the digest being released (kept until the next release replaces it)
// A manifest (kiorly.release-manifest/1) records, per service, the source reference, the digest, the protected reference and compatibility metadata.
//
// Commands (all offline unless an inventory source is given; no command mutates a registry):
//   build        --env test --release-id ID --registry R --release-env release.env --compose docker-compose.yml --digests digests.json [--compat compat.json] [--previous ID] [--previous-manifest m.json] [--bootstrap] [--release-services a,b] [--out f]
//   validate     <manifest.json>...                           schema and required compatibility keys
//   verify       --inventory inventory.json [--strict-tags] <manifest.json>... every referenced digest is in the release repository AND carries a protected tag (fails otherwise)
//   rollback-check --target target.json --current current.json compatibility of rolling back from current to target
//   plan-rotation --inventory inventory.json --service S --digest D [--depth N]   prints the ordered tag operations ("tag <tag> <digest>") that keep every old digest protected
//   inventory-oci --repo <registry-host/repository>            prints {repository, images:[{digest,tags}]} through the OCI distribution API (token in KX_REGISTRY_BASIC=user:password)
//   pinned-refs  --release-env release.env --compose docker-compose.yml [--registry R]   every image the release.env pins (Q-614 deploy preflight), one "service<TAB>sourceRef" per line
// Exit codes: 0 ok, 1 findings, 64 usage.
import { readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SCHEMA = 'kiorly.release-manifest/1';
export const DEFAULT_DEPTH = 3;
const DIGEST = /^sha256:[0-9a-f]{64}$/;
const BASE_COMPAT = ['appVersion', 'dbSchema', 'apiContract'];
// extra required keys per service id (the snapshot schema is closed: a renderer that does not know a newer snapshot refuses it, so the pair must be checkable)
export const REQUIRED_COMPAT = {
  // snapshotFeatures / snapshotFeaturesEmits (W307/W311, D-T): the optional snapshot features the renderer reads and the publisher emits ([] when none); the release-compat gate compares them
  'platform-sites': ['rendererVersion', 'snapshotSchemaMax', 'snapshotFeatures'],
  'platform-provider': ['snapshotSchemaEmits', 'snapshotFeaturesEmits'],
};

export const protectedTags = (service, depth = DEFAULT_DEPTH) => [`candidate-${service}`, `deployed-${service}`, ...Array.from({ length: depth }, (_, i) => `rollback-${service}-${i + 1}`)];
export const isProtectedTag = (t) => /^(deployed|candidate)-[a-z0-9][a-z0-9-]*$/.test(t) || /^rollback-[a-z0-9][a-z0-9-]*-\d+$/.test(t);

export function parseEnv(text) {
  const out = {};
  for (const line of text.split('\n')) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim()); if (m) out[m[1]] = m[2]; }
  return out;
}
// `image: ${KX_REGISTRY}/<repository>:${<NAME>_TAG...}` lines of the compose file are the single source of which tag variable belongs to which repository
// Q-1098: the line may carry a full-ref pin override: `image: ${X_IMAGE:-${KX_REGISTRY}/repo:${X_TAG:-unset}}` (the compose form the design uses);
// `imageEnvVar` names the override and `envVar`/`repository` stay the build-tag source buildManifest and the legacy preflight use.
export function parseComposeImages(text) {
  const out = [];
  const re = /image:\s*(?:\$\{([A-Z0-9_]+_IMAGE):-)?\$\{KX_REGISTRY\}\/([a-z0-9-]+):\$\{([A-Z0-9_]+_TAG)(?::-[^}]*)?\}(?:\})?/g;
  for (const m of text.matchAll(re)) {
    if (out.some((o) => o.envVar === m[3])) continue;
    out.push({ repository: m[2], envVar: m[3], ...(m[1] ? { imageEnvVar: m[1] } : {}) });
  }
  return out;
}
// Q-1098: a protected pin is a full digest reference `<registry>/<repository>@sha256:<64 hex>` (manifest.protectedRef).
export const FULL_PIN = /^[^\s@]+@sha256:[0-9a-f]{64}$/;
export const serviceId = (envVar) => envVar.replace(/_TAG$/, '').toLowerCase().replace(/_/g, '-');

// Q-614 (D-AG): every image the release.env pins, resolved through the same compose-image single source buildManifest uses. Absent and "unset" tags are not pins.
export function pinnedRefs(releaseEnvText, composeText, registry) {
  const rel = parseEnv(releaseEnvText);
  const base = String(registry || rel.KX_REGISTRY || '').replace(/\/$/, '');
  if (!base) throw new Error('registry is required (pass --registry or set KX_REGISTRY)');
  const out = [];
  for (const { repository, envVar, imageEnvVar } of parseComposeImages(composeText)) {
    const service = serviceId(envVar);
    // Q-1098: a non-empty *_IMAGE override is the pin (protected digest in the release repository); the *_TAG is only the legacy fallback.
    // Q-1112/Q-1113: only <registry>/release@sha256:<digest> is a pin; "unset" is refused (compose would use the literal string), and the ECR repository name is <prefix>/release (KX_REGISTRY is <host>/<prefix>).
    const pin = imageEnvVar ? rel[imageEnvVar] : undefined;
    if (pin !== undefined && pin !== '') {
      if (pin === 'unset' || !FULL_PIN.test(pin) || !pin.startsWith(`${base}/release@`)) throw new Error(`${imageEnvVar} must be <registry>/release@sha256:<64 hex> (got ${JSON.stringify(pin)})`);
      const prefix = base.includes('/') ? base.slice(base.indexOf('/') + 1) : '';
      const repository = prefix ? `${prefix}/release` : 'release';
      out.push({ service, envVar: imageEnvVar, kind: 'digest', repository, digest: pin.slice(pin.indexOf('@') + 1), tag: null, sourceRef: pin });
      continue;
    }
    const tag = rel[envVar];
    if (!tag || tag === 'unset') continue;
    out.push({ service, envVar, kind: 'tag', repository, tag, sourceRef: `${base}/${repository}:${tag}` });
  }
  return out;
}
// Q-1098 (Q-1106 H2): deploy.sh is the single writer of image keys in release.env. A --tag for a product supersedes that product's carried protected pin
// (the old *_IMAGE would otherwise win over the new tag in compose); a --pin then writes the fresh protected digest reference. Pure + tested offline.
export const PRODUCT_IMAGE_KEYS = {
  platform: ['PLATFORM_TAG', 'PLATFORM_IMAGE'], 'platform-marketplace': ['PLATFORM_MARKETPLACE_TAG', 'PLATFORM_MARKETPLACE_IMAGE'],
  'platform-provider': ['PLATFORM_PROVIDER_TAG', 'PLATFORM_PROVIDER_IMAGE'], 'platform-sites': ['PLATFORM_SITES_TAG', 'PLATFORM_SITES_IMAGE'],
  passport: ['PASSPORT_TAG', 'PASSPORT_IMAGE'], 'pharmacy-api': ['PHARMACY_API_TAG', 'PHARMACY_API_IMAGE'], 'lab-api': ['LAB_API_TAG', 'LAB_API_IMAGE'],
  'radiology-api': ['RADIOLOGY_API_TAG', 'RADIOLOGY_API_IMAGE'], 'radiology-web': ['RADIOLOGY_WEB_TAG', 'RADIOLOGY_WEB_IMAGE'],
  'dental-api': ['DENTAL_API_TAG', 'DENTAL_API_IMAGE'], 'dental-web': ['DENTAL_WEB_TAG', 'DENTAL_WEB_IMAGE'], orthanc: ['ORTHANC_TAG', 'ORTHANC_IMAGE'],
};
const product = (p) => { const k = PRODUCT_IMAGE_KEYS[p]; if (!k) throw Object.assign(new Error(`unknown product ${p}`), { code: 64 }); return k; };
export function applyImageOverrides(envText, { tags = [], pins = [] } = {}) {
  let lines = envText.split('\n').filter((l) => l !== '');
  const set = (k, v) => { lines = lines.filter((l) => !l.startsWith(`${k}=`)); lines.push(`${k}=${v}`); };
  const unset = (k) => { lines = lines.filter((l) => !l.startsWith(`${k}=`)); };
  for (const t of tags) { const i = t.indexOf('='); if (i < 1) throw Object.assign(new Error(`bad --tag ${t}`), { code: 64 }); const [tk, ik] = product(t.slice(0, i)); set(tk, t.slice(i + 1)); unset(ik); }
  for (const pv of pins) {
    const i = pv.indexOf('='); if (i < 1) throw Object.assign(new Error(`bad --pin ${pv}`), { code: 64 });
    const [tk, ik] = product(pv.slice(0, i)); const v = pv.slice(i + 1);
    if (!FULL_PIN.test(v) || !/\/release@sha256:[0-9a-f]{64}$/.test(v)) throw Object.assign(new Error(`--pin ${pv.slice(0, i)} must be <registry>/release@sha256:<64 hex>`), { code: 64 });
    void tk; set(ik, v);
  }
  return lines.join('\n') + (lines.length ? '\n' : '');
}

// W415 (D-T): the first real protected release showed that every service in release.env needs compat values, so a release that carries only its own product's values failed after the deploy.
// A service whose image digest is UNCHANGED since the previous manifest keeps the values recorded there (provenance 'carried-forward'); with `bootstrap` (first adoption only), the
// remaining BASE keys are filled honestly: appVersion = the image tag, dbSchema and apiContract = 'unasserted' (provenance 'bootstrap-unasserted'). Keys that only the owning product can
// state (REQUIRED_COMPAT: snapshot schema and features) are never invented: they must come from the caller or the compat descriptor.
export const UNASSERTED = 'unasserted';
function fillCompat(id, tag, digest, given, previous, bootstrap, notInRelease) {
  const out = { ...given };
  const need = () => [...BASE_COMPAT, ...(REQUIRED_COMPAT[id] ?? [])].filter((k) => out[k] === undefined || out[k] === '');
  const prev = previous?.services?.[id];
  if (need().length && prev && prev.digest === digest) {
    for (const k of need()) if (prev.compat?.[k] !== undefined && prev.compat[k] !== '') out[k] = prev.compat[k];
    if (out.provenance === undefined && Object.keys(out).length > Object.keys(given).length) out.provenance = 'carried-forward';
  }
  // a service this release does not ship (another product deployed it since the previous manifest) is recorded as it runs: its owner has no manifest input yet, so the base keys are unasserted
  if ((bootstrap || notInRelease) && need().length) {
    let filled = false;
    for (const k of need()) {
      if (k === 'appVersion') { out[k] = tag; filled = true; } else if (k === 'dbSchema' || k === 'apiContract') { out[k] = UNASSERTED; filled = true; }
    }
    if (filled && out.provenance === undefined) out.provenance = bootstrap ? 'bootstrap-unasserted' : 'other-release-unasserted';
  }
  return out;
}

export function buildManifest({ env, releaseId, previousReleaseId = null, registry, releaseRepository = 'release', releaseEnvText, composeText, digests, compat = {}, ci = {}, previous = null, bootstrap = false, releaseServices = null, now = new Date().toISOString() }) {
  const rel = parseEnv(releaseEnvText);
  const base = registry.replace(/\/$/, '');
  const services = {};
  for (const { repository, envVar, imageEnvVar } of parseComposeImages(composeText)) {
    const tag = rel[envVar];
    // Q-1117 L5: a service with a valid *_IMAGE pin is recorded even when its build tag is absent/"unset" (the pin is the running digest).
    const pin = imageEnvVar ? rel[imageEnvVar] : undefined;
    if (pin !== undefined && pin !== '') {
      if (pin === 'unset' || !FULL_PIN.test(pin) || !pin.startsWith(`${base}/release@`)) throw new Error(`${imageEnvVar} must be <registry>/release@sha256:<64 hex> (got ${JSON.stringify(pin)})`);
    }
    const hasPin = pin !== undefined && pin !== '';
    if ((!tag || tag === 'unset') && !hasPin) continue;
    const id = serviceId(envVar);
    const effTag = tag && tag !== 'unset' ? tag : 'unset';
    const sourceRef = `${base}/${repository}:${effTag}`;
    // Q-1113: a *_IMAGE protected pin records the RUNNING digest; the build tag may have expired or moved (the incident this row addresses).
    const digest = hasPin ? pin.slice(pin.indexOf('@') + 1) : digests[sourceRef];
    if (!digest) throw new Error(`no digest for ${sourceRef}`);
    services[id] = { sourceRef, digest, protectedRef: `${base}/${releaseRepository}@${digest}`, protectedTags: [`deployed-${id}`], compat: fillCompat(id, effTag, digest, compat[id] ?? {}, previous, bootstrap, releaseServices !== null && !releaseServices.includes(id)) };
  }
  return { schema: SCHEMA, env, releaseId, previousReleaseId, createdAt: now, ci, releaseRepository: `${base}/${releaseRepository}`, services };
}

export function validateManifest(m) {
  const errors = [];
  const e = (s) => errors.push(s);
  if (!m || m.schema !== SCHEMA) e(`schema must be ${SCHEMA}`);
  for (const k of ['env', 'releaseId', 'releaseRepository']) if (!m?.[k] || typeof m[k] !== 'string') e(`${k} is required`);
  const svcs = Object.entries(m?.services ?? {});
  if (!svcs.length) e('services must not be empty');
  for (const [id, s] of svcs) {
    if (!DIGEST.test(s?.digest ?? '')) e(`${id}: digest must be sha256:<64 hex>`);
    if (!/^[^\s@]+:[^\s@:/]+$/.test(s?.sourceRef ?? '')) e(`${id}: sourceRef must be <repository>:<tag>`);
    if (s?.protectedRef !== `${m.releaseRepository}@${s?.digest}`) e(`${id}: protectedRef must be <releaseRepository>@<digest>`);
    if (!Array.isArray(s?.protectedTags) || !s.protectedTags.length || !s.protectedTags.every(isProtectedTag)) e(`${id}: protectedTags must be non-empty protected tags`);
    for (const k of [...BASE_COMPAT, ...(REQUIRED_COMPAT[id] ?? [])]) if (s?.compat?.[k] === undefined || s.compat[k] === '') e(`${id}: compat.${k} is required`);
  }
  return errors;
}

// inventory: { repository, images: [{ digest, tags: [] }] } for the RELEASE repository
// strictTags: the manifest is the CURRENT release, so the tag it recorded (deployed-<service>) must still be on the digest. An older manifest only needs ANY protected tag
// (its digest has legitimately moved to rollback-<service>-n).
export function verifyProtected(m, inventory, { strictTags = false } = {}) {
  const errors = [];
  const byDigest = new Map((inventory?.images ?? []).map((i) => [i.digest, i.tags ?? []]));
  for (const [id, s] of Object.entries(m.services ?? {})) {
    if (!byDigest.has(s.digest)) { errors.push(`${id}: ${s.digest} is MISSING from the release repository`); continue; }
    const tags = byDigest.get(s.digest);
    if (!tags.some(isProtectedTag)) errors.push(`${id}: ${s.digest} is UNPROTECTED (tags: ${tags.join(',') || 'none'}); a lifecycle run may remove it`);
    if (strictTags) for (const t of s.protectedTags ?? []) if (!tags.includes(t)) errors.push(`${id}: the manifest says ${t} but the tag is not on ${s.digest}`);
  }
  return errors;
}

export function rollbackCheck(target, current) {
  const errors = [];
  for (const [id, s] of Object.entries(target.services ?? {})) if (s.compat?.rollbackSafe === false) errors.push(`${id}: the target release is marked rollbackSafe=false (a non-additive change shipped after it)`);
  // the closed snapshot schema: a renderer that does not know the schema the running publisher emits refuses every new snapshot
  const sitesMax = target.services?.['platform-sites']?.compat?.snapshotSchemaMax ?? current.services?.['platform-sites']?.compat?.snapshotSchemaMax;
  const emits = current.services?.['platform-provider']?.compat?.snapshotSchemaEmits;
  if (sitesMax !== undefined && emits !== undefined && Number(sitesMax) < Number(emits)) errors.push(`platform-sites: the target renderer accepts snapshot schema <= ${sitesMax} but the running publisher emits ${emits}`);
  if (target.env !== current.env) errors.push(`environment differs (${target.env} vs ${current.env})`);
  return errors;
}

// Ordered tag operations that never leave an old digest without a protected tag:
//   candidate := new, then shift rollback-n := rollback-(n-1) from the oldest, rollback-1 := deployed, deployed := new.
export function planRotation(inventory, service, newDigest, depth = DEFAULT_DEPTH) {
  const tagDigest = new Map();
  for (const i of inventory?.images ?? []) for (const t of i.tags ?? []) tagDigest.set(t, i.digest);
  const ops = [];
  const dep = tagDigest.get(`deployed-${service}`);
  if (dep === newDigest) return { ops: [], note: 'already deployed' };
  ops.push(['copy-candidate', `candidate-${service}`, newDigest]);
  for (let n = depth; n >= 2; n--) { const prev = tagDigest.get(`rollback-${service}-${n - 1}`); if (prev) ops.push(['tag', `rollback-${service}-${n}`, prev]); }
  if (dep) ops.push(['tag', `rollback-${service}-1`, dep]);
  ops.push(['tag', `deployed-${service}`, newDigest]);
  return { ops };
}

export async function inventoryOci(repo, { fetchImpl = fetch, basic = process.env.KX_REGISTRY_BASIC, scheme = process.env.KX_REGISTRY_SCHEME || 'https' } = {}) {
  const i = repo.indexOf('/');
  const host = repo.slice(0, i), name = repo.slice(i + 1);
  const headers = basic ? { authorization: `Basic ${Buffer.from(basic).toString('base64')}` } : {};
  const accept = 'application/vnd.oci.image.index.v1+json, application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json, application/vnd.docker.distribution.manifest.list.v2+json';
  const tl = await fetchImpl(`${scheme}://${host}/v2/${name}/tags/list`, { headers });
  if (!tl.ok) throw new Error(`tags/list ${tl.status}`);
  const tags = (await tl.json()).tags ?? [];
  const byDigest = new Map();
  for (const t of tags) {
    const r = await fetchImpl(`${scheme}://${host}/v2/${name}/manifests/${t}`, { method: 'HEAD', headers: { ...headers, accept } });
    if (!r.ok) throw new Error(`manifest ${t} ${r.status}`);
    const d = r.headers.get('docker-content-digest');
    byDigest.set(d, [...(byDigest.get(d) ?? []), t]);
  }
  return { repository: repo, images: [...byDigest].map(([digest, t]) => ({ digest, tags: t })) };
}

const arg = (a, k) => { const i = a.indexOf(k); return i < 0 ? undefined : a[i + 1]; };
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const files = (a) => a.filter((x, i) => !x.startsWith('--') && !(i > 0 && a[i - 1].startsWith('--')));
async function main(argv) {
  const [cmd, ...a] = argv;
  const fail = (errs) => { for (const x of errs) console.error(`FAIL ${x}`); return 1; };
  if (cmd === 'build') {
    const m = buildManifest({ env: arg(a, '--env'), releaseId: arg(a, '--release-id'), previousReleaseId: arg(a, '--previous') ?? null, registry: arg(a, '--registry'), releaseRepository: arg(a, '--release-repo') ?? 'release',
      releaseEnvText: readFileSync(arg(a, '--release-env'), 'utf8'), composeText: readFileSync(arg(a, '--compose'), 'utf8'), digests: read(arg(a, '--digests')), compat: arg(a, '--compat') ? read(arg(a, '--compat')) : {},
      ci: { repository: process.env.GITHUB_REPOSITORY, runId: process.env.GITHUB_RUN_ID, sha: process.env.GITHUB_SHA },
      previous: arg(a, '--previous-manifest') ? read(arg(a, '--previous-manifest')) : null, bootstrap: a.includes('--bootstrap'), releaseServices: arg(a, '--release-services') ? arg(a, '--release-services').split(',').filter(Boolean) : null });
    const errs = validateManifest(m); if (errs.length) return fail(errs);
    const out = JSON.stringify(m, null, 2) + '\n'; if (arg(a, '--out')) writeFileSync(arg(a, '--out'), out); else process.stdout.write(out); return 0;
  }
  if (cmd === 'validate') { let rc = 0; for (const f of files(a)) { const errs = validateManifest(read(f)); if (errs.length) { rc = fail(errs.map((x) => `${f}: ${x}`)); } else console.log(`ok ${f}`); } return rc; }
  if (cmd === 'verify') { const inv = read(arg(a, '--inventory')); let rc = 0; for (const f of files(a.filter((x) => x !== '--inventory' && x !== arg(a, '--inventory') && x !== '--strict-tags'))) { const errs = [...validateManifest(read(f)), ...verifyProtected(read(f), inv, { strictTags: a.includes('--strict-tags') })]; if (errs.length) rc = fail(errs.map((x) => `${f}: ${x}`)); else console.log(`ok ${f}`); } return rc; }
  if (cmd === 'rollback-check') { const errs = rollbackCheck(read(arg(a, '--target')), read(arg(a, '--current'))); if (errs.length) return fail(errs); console.log('ok rollback is compatible'); return 0; }
  if (cmd === 'plan-rotation') { const { ops } = planRotation(read(arg(a, '--inventory')), arg(a, '--service'), arg(a, '--digest'), Number(arg(a, '--depth') ?? DEFAULT_DEPTH)); for (const o of ops) console.log(o.join(' ')); return 0; }
  if (cmd === 'inventory-oci') { process.stdout.write(JSON.stringify(await inventoryOci(arg(a, '--repo'))) + '\n'); return 0; }
  if (cmd === 'pinned-refs') {
    const text = readFileSync(arg(a, '--release-env'), 'utf8');
    for (const r of pinnedRefs(text, readFileSync(arg(a, '--compose'), 'utf8'), arg(a, '--registry'))) console.log(`${r.service}\t${r.sourceRef}`);
    return 0;
  }
  if (cmd === 'apply-overrides') {
    const vals = (k) => a.flatMap((x, i) => (x === k && i + 1 < a.length ? [a[i + 1]] : []));
    try {
      const out = applyImageOverrides(readFileSync(arg(a, '--release-env'), 'utf8'), { tags: vals('--tag'), pins: vals('--pin') });
      if (arg(a, '--out')) writeFileSync(arg(a, '--out'), out); else process.stdout.write(out); return 0;
    } catch (e) { console.error(e.message); return e.code ?? 1; }
  }
  console.error('usage: release-manifest.mjs build|validate|verify|rollback-check|plan-rotation|inventory-oci|pinned-refs|apply-overrides ...'); return 64;
}
// Q-1118 M1: compare real paths, not the lexical argv path: invoked through a symlinked checkout the old test was false and the CLI silently did nothing (exit 0).
const isMain = (() => { try { return fileURLToPath(import.meta.url) === realpathSync(process.argv[1]); } catch { return false; } })();
if (isMain) main(process.argv.slice(2)).then((rc) => process.exit(rc), (e) => { console.error(`FAIL ${e.message}`); process.exit(1); });
