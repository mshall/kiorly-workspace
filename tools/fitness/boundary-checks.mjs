#!/usr/bin/env node
// AH-E2 boundary fitness checks F-10, F-11, F-12. Pure scanners over a files map {path: text}; no network, no dependencies, read-only.
//   F-10 cross-repo import / direct DB access   (business or provider code must not import marketplace code or name its database)
//   F-11 owner-only write                       (a service writes only models it owns, or declared exceptions; stale exceptions fail)
//   F-12 dependency direction provider-sites vs marketplace (no runtime import or runtime dependency either way; `import type` is erased and allowed)
// CLI: node tools/fitness/boundary-checks.mjs F-10|F-11|F-12 <checkout> [--side NAME] [--service NAME] [--ownership model-databases.json]
//        [--exceptions DATA_OWNERSHIP.json] [--enforce] [--json]
// Shadow (default) always exits 0 except usage/IO errors (2). --enforce exits 1 on any violation or when the 60 s budget is exceeded. Empty scan fails closed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const BUDGET_SECONDS = 60;
const CODE = /\.(?:[cm]?[jt]sx?|prisma|ya?ml|json|env[\w.-]*)$/i;
const SKIP = new Set(['node_modules', 'dist', '.git', 'coverage', '.next', 'build', 'fixtures']);
const MAX_BYTES = 1_000_000;
// Import specifiers: from '..', bare import '..', import('..'), require('..'). `import type ... from` and `export type ... from` are skipped (erased at runtime).
const SPEC = /(?<![\w$.])(?:(import|export)\s+(type\s+)?(?:[\w$*{}\s,]*?\s*from\s*)?|import\s*\(\s*|require\s*\(\s*)(['"])([^'"\n]+)\3/g;

export function specifiers(text) {
  const out = [];
  for (const m of text.matchAll(SPEC)) { if (m[2]) continue; out.push(m[4]); }
  return out;
}
const rx = (list, label) => (list ?? []).map((s) => { try { return new RegExp(s, 'i'); } catch { throw new Error(`${label}: invalid pattern ${s}`); } });
const failClosed = (files, id) => (!files || Object.keys(files).length === 0 ? [`${id}: empty scan (fails closed)`] : []);

// F-10: params {forbiddenSpecifiers: [regex], forbiddenDbNames: [literal]}; data {files, allowed?: [path]}
export function checkImports(data, params) {
  const id = 'F-10'; const fc = failClosed(data.files, id); if (fc.length) return fc;
  if (!params?.forbiddenSpecifiers?.length && !params?.forbiddenDbNames?.length) return [`${id}: no forbidden patterns configured (fails closed)`];
  const spec = rx(params.forbiddenSpecifiers, id); const dbs = (params.forbiddenDbNames ?? []).map((s) => s.toLowerCase());
  const allowed = new Set(data.allowed ?? []); const v = [];
  for (const [p, text] of Object.entries(data.files)) {
    if (allowed.has(p)) continue;
    for (const s of specifiers(text)) if (spec.some((r) => r.test(s))) v.push(`${p}: imports ${s}`);
    const low = text.toLowerCase();
    for (const d of dbs) if (low.includes(d)) v.push(`${p}: names database ${d}`);
  }
  return v;
}

// F-11: data {service, ownership: {Model: OWNER}, exceptions: [{model}], files}; params {replicatedOwners: ['ALL'], writeVerbs?}
const WRITE = /(?<![\w$])(?:prisma|tx|db|client|this\.prisma|this\.db)\.(\w+)\.(?:create|createMany|createManyAndReturn|update|updateMany|upsert|delete|deleteMany)\s*\(/g;
export function checkOwnerWrites(data, params = {}) {
  const id = 'F-11'; const fc = failClosed(data.files, id); if (fc.length) return fc;
  if (!data.service || !data.ownership || Object.keys(data.ownership).length === 0) return [`${id}: service and ownership map required (fails closed)`];
  const repl = new Set(params.replicatedOwners ?? ['ALL']);
  const byDelegate = Object.fromEntries(Object.keys(data.ownership).map((k) => [k[0].toLowerCase() + k.slice(1), k]));
  const declared = new Map((data.exceptions ?? []).map((e) => [e.model, e]));
  const found = new Map(); const v = [];
  for (const [p, text] of Object.entries(data.files)) {
    if (/\.(?:spec|test)\.[cm]?[jt]sx?$/.test(p)) continue;
    for (const m of text.matchAll(WRITE)) {
      const model = byDelegate[m[1]]; if (!model) continue;
      const owner = data.ownership[model];
      if (owner === data.service || repl.has(owner)) continue;
      if (!found.has(model)) found.set(model, p);
    }
  }
  for (const [model, p] of found) if (!declared.has(model)) v.push(`${p}: undeclared write to ${data.ownership[model]}-owned ${model}`);
  for (const [model, e] of declared) {
    if (!found.has(model)) v.push(`stale exception ${model}: no write in code any more`);
    for (const k of ['owner', 'reason', 'removal']) if (!e[k]) v.push(`exception ${model}: missing ${k}`);
  }
  return v;
}

// F-12: data {side, files}; params {sides: {NAME: {forbiddenSpecifiers: [regex], forbiddenPackages: [regex]}}}
export function checkDirection(data, params) {
  const id = 'F-12'; const fc = failClosed(data.files, id); if (fc.length) return fc;
  const cfg = params?.sides?.[data.side];
  if (!cfg) return [`${id}: unknown side ${data.side} (fails closed)`];
  const spec = rx(cfg.forbiddenSpecifiers, id); const pk = rx(cfg.forbiddenPackages, id); const v = [];
  for (const [p, text] of Object.entries(data.files)) {
    if (/(?:^|\/)package\.json$/.test(p)) {
      let j; try { j = JSON.parse(text); } catch { v.push(`${p}: unparseable manifest (fails closed)`); continue; }
      for (const sec of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
        for (const [name, ver] of Object.entries(j[sec] ?? {})) if (pk.some((r) => r.test(name) || r.test(String(ver)))) v.push(`${p}: runtime dependency ${name} (${sec})`);
      }
      continue;
    }
    for (const s of specifiers(text)) if (spec.some((r) => r.test(s))) v.push(`${p}: runtime import of ${s}`);
  }
  return v;
}

export const CHECKS = { 'F-10': checkImports, 'F-11': checkOwnerWrites, 'F-12': checkDirection };

export function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP.has(e.name)) yield* walk(p); }
    else if (e.isFile() && (CODE.test(e.name) || e.name === 'package.json') && !e.name.endsWith('.d.ts') && fs.statSync(p).size <= MAX_BYTES) yield p;
  }
}
export function loadFiles(root) {
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) throw new Error(`not a directory: ${root}`);
  const files = {}; for (const f of walk(root)) files[path.relative(root, f).split(path.sep).join('/')] = fs.readFileSync(f, 'utf8');
  return files;
}

function main(argv) {
  const [id, root, ...rest] = argv.slice(2); const opt = { enforce: false, json: false };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--enforce') opt.enforce = true; else if (a === '--json') opt.json = true;
    else if (['--side', '--service', '--ownership', '--exceptions', '--registry'].includes(a)) opt[a.slice(2)] = rest[++i];
    else { console.error(`unknown argument ${a}`); return 2; }
  }
  if (!CHECKS[id] || !root) { console.error('usage: boundary-checks.mjs F-10|F-11|F-12 <checkout> [--side N] [--service N] [--ownership f] [--exceptions f] [--enforce] [--json]'); return 2; }
  const t0 = Date.now();
  try {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const reg = JSON.parse(fs.readFileSync(opt.registry ?? path.join(here, 'registry.json'), 'utf8'));
    const params = reg.functions.find((f) => f.id === id)?.rule?.params ?? {};
    const data = { files: loadFiles(root), side: opt.side, service: opt.service };
    if (id === 'F-11') {
      if (!opt.ownership || !opt.exceptions) { console.error('F-11 needs --service, --ownership and --exceptions'); return 2; }
      data.ownership = JSON.parse(fs.readFileSync(opt.ownership, 'utf8'));
      data.exceptions = JSON.parse(fs.readFileSync(opt.exceptions, 'utf8')).exceptions ?? [];
    }
    const v = CHECKS[id](data, params); const seconds = (Date.now() - t0) / 1000;
    const overBudget = seconds > BUDGET_SECONDS;
    const status = v.length || overBudget ? 'fail' : 'pass';
    if (opt.json) console.log(JSON.stringify({ id, status, value: v.length, seconds, offenders: v }, null, 2));
    else { for (const x of v.slice(0, 50)) console.log(x); console.log(`${id}: ${status} (${v.length} offender(s), ${seconds.toFixed(2)} s, budget ${BUDGET_SECONDS} s${opt.enforce ? ', enforce' : ', shadow'})`); }
    return opt.enforce && status === 'fail' ? 1 : 0;
  } catch (e) { console.error(`${id}: error ${e.message}`); return 2; }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv));
