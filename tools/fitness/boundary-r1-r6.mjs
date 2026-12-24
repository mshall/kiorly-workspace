#!/usr/bin/env node
// Raw service-separation rules R1-R6 as a side-neutral scanner (W205). The marketplace owns the original
// (apps/api/scripts/module-dependency-map.mjs `--metrics`, rules in its Docs/SERVICE_SEPARATION_DESIGN.md section 9); the provider repo had no equivalent,
// so a provider checkout could only be judged by the F-10/F-11 shadow checks. This scanner applies the SAME six rules to any checkout shaped like
// apps/api/src/<module>/**.ts plus a Prisma schema, with the zone data passed in (no baseline, no suppression, no allow-list).
//   R1 a file of one zone imports a module of the other zone (MARKETPLACE <-> PROVIDER)
//   R2 a file of one zone touches a Prisma model owned by the other zone
//   R3 a SHARED module imports a zone module
//   R4 a SHARED module touches a zone-owned model
//   R5 a model touched by both zones that has no declared owner
//   R6 a module directory that has no zone (UNCLASSIFIED)
// Ownership: with only --decisions (the marketplace table-ownership.json shape) the rules behave exactly as the marketplace original (declared owner, else the single
// zone that touches the model). Adding --ownership (model-databases.json, {Model: PROVIDER|MARKETPLACE|PLATFORM|ALL}) is STRICTER: it also treats a model as zone-owned
// when that map says so, which flags shared code that touches a zone-owned table even where the original infers SHARED.
// CLI: node tools/fitness/boundary-r1-r6.mjs <checkout> --classification module-zones.json [--classification more.json] [--ownership model-databases.json]
//        [--src apps/api/src] [--schema apps/api/prisma/schema.prisma] [--platform-src DIR] [--decisions table-ownership.json] [--enforce] [--json]
//   --classification may repeat (priority order, first map that knows a module wins).
//   --platform-src adds the shared package sources (apps/api/src/<module> paths, package-only folders entry/ and test-kit/ left out, own files win on a clash);
//   --decisions is a declared-owner file ({decisions: {Model: {owner}}}); a declared owner wins over the ownership map.
// Shadow (default) exits 0 except usage/IO errors and fail-closed inputs (2). --enforce exits 1 when any rule count is above 0. An empty scan, an empty
// classification or an empty ownership map fail closed. Pure functions over {path: text} maps; read-only; no network; no dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PLATFORM_PREFIX = '@kiorly/platform/';
export const RULES = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6'];
const ZONES = ['MARKETPLACE', 'PROVIDER'];
const DELEGATE_OPS = 'findMany|findFirst|findFirstOrThrow|findUnique|findUniqueOrThrow|create|createMany|createManyAndReturn|update|updateMany|upsert|delete|deleteMany|count|aggregate|groupBy';
const IMPORT = /(?:from|import)\s+['"]((?:\.|@kiorly\/platform\/)[^'"]*)['"]/g;
const SKIP_DIR = new Set(['node_modules', 'dist', '.git', 'coverage']);
/** Package-authored top-level folders of @kiorly/platform that are not API modules (the marketplace scanner skips the same two). */
export const PACKAGE_ONLY_DIRS = ['entry', 'test-kit'];
const skipFile = (f) => !f.endsWith('.ts') || f.endsWith('.spec.ts') || f.endsWith('.test.ts') || f.endsWith('.d.ts');

/** Prisma model names of a schema text. */
export function loadModels(schemaText) {
  return [...String(schemaText).matchAll(/^model\s+(\w+)\s*\{/gm)].map((m) => m[1]);
}

/**
 * Module dir -> zone from either classification shape: the generated module-zones.json ({Class: {dir, zone}}) or the marketplace
 * classification.json ({modules: {dir: {zone}}, prefixRules: [{prefix, zone}]}). Returns dir -> zone | 'UNCLASSIFIED'; `.size` is the entry count.
 */
export function makeZoneOf(classification) {
  const byDir = new Map(); let rules = [];
  if (classification && typeof classification === 'object') {
    if (classification.modules || classification.prefixRules) {
      for (const [d, v] of Object.entries(classification.modules ?? {})) if (v?.zone) byDir.set(d, v.zone);
      rules = [...(classification.prefixRules ?? [])].sort((a, b) => b.prefix.length - a.prefix.length);
    } else {
      for (const v of Object.values(classification)) if (v && typeof v === 'object' && v.dir && v.zone) byDir.set(v.dir, v.zone);
    }
  }
  const zoneOf = (m) => byDir.get(m) ?? rules.find((r) => m.startsWith(r.prefix))?.zone ?? 'UNCLASSIFIED';
  zoneOf.size = byDir.size + rules.length;
  return zoneOf;
}

/** Several classifications in priority order: the first that knows a module wins (e.g. the checkout's own map, then the marketplace classification for shared package modules). */
export function composeZoneOf(zoneOfs) {
  const f = (m) => { for (const z of zoneOfs) { const r = z(m); if (r !== 'UNCLASSIFIED') return r; } return 'UNCLASSIFIED'; };
  f.size = zoneOfs.reduce((a, z) => a + (z.size ?? 0), 0);
  return f;
}

/** Model owner zone: PROVIDER and MARKETPLACE are zone-owned; PLATFORM, ALL and SHARED are not. */
export const ownerZone = (v) => (v === 'MARKETPLACE' || v === 'PROVIDER' ? v : 'SHARED');

/**
 * Scan source files. `files` = {path relative to src (posix): text}. Module = first path segment; files directly under src are rootFiles.
 * Edges: relative imports and @kiorly/platform/<module>/... specifiers resolved to a target module. Access: prisma|tx|db|client|trx.<delegate>.<op>.
 */
export function scanSources(files, models) {
  const delegateToModel = new Map(models.map((m) => [m[0].toLowerCase() + m.slice(1), m]));
  const modules = {}; const edges = []; const access = []; const rootFiles = [];
  const re = new RegExp(`\\b(?:prisma|tx|db|client|trx)\\.(\\w+)\\.(?:${DELEGATE_OPS})\\b`, 'g');
  for (const [rel, text] of Object.entries(files)) {
    if (skipFile(rel)) continue;
    const parts = rel.split('/');
    if (parts.length === 1) { rootFiles.push(rel); continue; }
    const mod = parts[0];
    modules[mod] ??= { files: 0, loc: 0 };
    modules[mod].files++; modules[mod].loc += text.split('\n').length;
    for (const m of text.matchAll(IMPORT)) {
      const spec = m[1];
      const target = spec.startsWith(PLATFORM_PREFIX) ? spec.slice(PLATFORM_PREFIX.length) : path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec));
      if (target.startsWith('..')) continue;
      const tmod = target.split('/')[0];
      if (!tmod || tmod === mod) continue;
      edges.push({ from: mod, to: tmod, file: rel, spec });
    }
    const seen = new Set();
    for (const m of text.matchAll(re)) {
      const model = delegateToModel.get(m[1]);
      if (model && !seen.has(model)) { seen.add(model); access.push({ module: mod, file: rel, model }); }
    }
  }
  return { modules, edges, access, rootFiles, models };
}

/** Rule violations. `ownership` {Model: owner}; `decisions` {Model: {owner}} is an optional declared owner for a contested model. */
export function violations(scan, zoneOf, ownership, decisions = {}) {
  const zonesByModel = {};
  for (const a of scan.access) (zonesByModel[a.model] ??= new Set()).add(zoneOf(a.module));
  const ownerOf = (model) => {
    if (decisions[model]?.owner) return ownerZone(decisions[model].owner);
    if (ownership[model] !== undefined) return ownerZone(ownership[model]);
    const z = zonesByModel[model] ?? new Set();
    const non = ZONES.filter((k) => z.has(k));
    return non.length === 1 ? non[0] : 'SHARED';
  };
  const out = new Map();
  const add = (rule, key, msg) => { const k = `${rule}|${key}`; if (!out.has(k)) out.set(k, { rule, key: k, msg }); };
  const isZone = (z) => ZONES.includes(z);
  for (const e of scan.edges) {
    const zf = zoneOf(e.from); const zt = zoneOf(e.to);
    if (isZone(zf) && isZone(zt) && zf !== zt) add('R1', `${e.file}|${e.to}`, `${e.file} (${zf}) imports ${e.to} (${zt})`);
    if (zf === 'SHARED' && isZone(zt)) add('R3', `${e.file}|${e.to}`, `${e.file} (SHARED) imports ${e.to} (${zt})`);
  }
  for (const a of scan.access) {
    const zf = zoneOf(a.module); const owner = ownerOf(a.model);
    if (isZone(zf) && isZone(owner) && zf !== owner) add('R2', `${a.file}|${a.model}`, `${a.file} (${zf}) touches ${a.model} owned by ${owner}`);
    if (zf === 'SHARED' && isZone(owner)) add('R4', `${a.file}|${a.model}`, `${a.file} (SHARED) touches ${a.model} owned by ${owner}`);
  }
  for (const [model, z] of Object.entries(zonesByModel)) {
    const declared = decisions[model]?.owner !== undefined || ownership[model] !== undefined;
    if (ZONES.every((k) => z.has(k)) && !declared) add('R5', model, `${model} is touched by both zones and has no declared owner`);
  }
  for (const m of Object.keys(scan.modules)) if (zoneOf(m) === 'UNCLASSIFIED') add('R6', m, `module ${m} has no zone`);
  return [...out.values()];
}

/** Counts per rule plus the denominators every scan must publish. */
export function metrics(scan, zoneOf, list) {
  const n = (r) => list.filter((x) => x.rule === r).length;
  const mods = Object.keys(scan.modules);
  const modulesByZone = Object.fromEntries(['MARKETPLACE', 'PROVIDER', 'SHARED', 'UNCLASSIFIED'].map((z) => [z, mods.filter((m) => zoneOf(m) === z).length]));
  return {
    R1: n('R1'), R2: n('R2'), R3: n('R3'), R4: n('R4'), R5: n('R5'), R6: n('R6'),
    denominators: {
      files: Object.values(scan.modules).reduce((a, x) => a + x.files, 0) + scan.rootFiles.length,
      rootFiles: scan.rootFiles.length, modules: mods.length, modulesByZone,
      importEdges: scan.edges.length, modelAccesses: scan.access.length, models: scan.models.length,
    },
  };
}

/** Fail-closed input checks: an empty scan or empty zone/ownership data must never read as a pass. */
export function inputProblems(scan, zoneOf, ownership, decisions = {}) {
  const p = [];
  if (!Object.keys(scan.modules).length) p.push('empty scan: no module sources found (fails closed)');
  if (!zoneOf.size) p.push('empty classification (fails closed)');
  if (!Object.keys(ownership ?? {}).length && !Object.keys(decisions).length) p.push('no ownership data: pass --decisions (declared owners, the marketplace table-ownership.json semantics) and/or --ownership (model-databases.json) (fails closed)');
  if (!scan.models.length) p.push('no Prisma models found (fails closed)');
  return p;
}

export function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP_DIR.has(e.name) && !(e.name === 'generated' && path.basename(dir) === 'prisma')) yield* walk(p); }
    else if (e.isFile() && !skipFile(e.name)) yield p;
  }
}
export function loadTree(root) {
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) throw new Error(`not a directory: ${root}`);
  const files = {};
  for (const f of walk(root)) files[path.relative(root, f).split(path.sep).join('/')] = fs.readFileSync(f, 'utf8');
  return files;
}

function main(argv) {
  const [root, ...rest] = argv.slice(2); const opt = { enforce: false, json: false };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--enforce') opt.enforce = true; else if (a === '--json') opt.json = true;
    else if (a === '--classification') (opt.classification ??= []).push(rest[++i]);
    else if (['--ownership', '--src', '--schema', '--platform-src', '--decisions'].includes(a)) opt[a.slice(2)] = rest[++i];
    else { console.error(`unknown argument ${a}`); return 2; }
  }
  if (!root || !opt.classification || !(opt.ownership || opt.decisions)) { console.error('usage: boundary-r1-r6.mjs <checkout> --classification f (--ownership f | --decisions f) [--src d] [--schema f] [--platform-src d] [--decisions f] [--enforce] [--json]  (--classification may repeat)'); return 2; }
  try {
    const files = loadTree(path.join(root, opt.src ?? 'apps/api/src'));
    let platformFiles = 0;
    if (opt['platform-src']) { // shared package sources join under their former relative paths; the checkout's own file wins on a clash
      for (const [rel, text] of Object.entries(loadTree(opt['platform-src']))) if (!(rel in files) && !PACKAGE_ONLY_DIRS.includes(rel.split('/')[0])) { files[rel] = text; platformFiles++; }
    }
    const models = loadModels(fs.readFileSync(path.join(root, opt.schema ?? 'apps/api/prisma/schema.prisma'), 'utf8'));
    const zoneOf = composeZoneOf(opt.classification.map((f) => makeZoneOf(JSON.parse(fs.readFileSync(f, 'utf8')))));
    const ownership = opt.ownership ? JSON.parse(fs.readFileSync(opt.ownership, 'utf8')) : {};
    const decisions = opt.decisions ? (JSON.parse(fs.readFileSync(opt.decisions, 'utf8')).decisions ?? {}) : {};
    const scan = scanSources(files, models);
    const problems = inputProblems(scan, zoneOf, ownership, decisions);
    if (problems.length) { for (const x of problems) console.error(`R1-R6: ${x}`); return 2; }
    const list = violations(scan, zoneOf, ownership, decisions);
    const m = metrics(scan, zoneOf, list); m.denominators.platformSourceFiles = platformFiles;
    const total = RULES.reduce((a, r) => a + m[r], 0);
    if (opt.json) console.log(JSON.stringify({ status: total ? 'fail' : 'pass', ...m, offenders: list.map((x) => x.key) }, null, 2));
    else {
      for (const x of list.slice(0, 50)) console.log(`${x.rule}: ${x.msg}`);
      console.log(`R1-R6: ${total ? 'fail' : 'pass'} ${RULES.map((r) => `${r}=${m[r]}`).join(' ')} | ${JSON.stringify(m.denominators)} | ${opt.enforce ? 'enforce' : 'shadow'}`);
    }
    return opt.enforce && total ? 1 : 0;
  } catch (e) { console.error(`R1-R6: error ${e.message}`); return 2; }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv));
