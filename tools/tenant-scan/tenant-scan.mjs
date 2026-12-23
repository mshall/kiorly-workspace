#!/usr/bin/env node
// N06 / AH-C6 F4: read-only static scan of Prisma queries on tenant-keyed models that carry no tenant/organisation scoping predicate.
//   node tools/tenant-scan/tenant-scan.mjs <checkout-dir> --consumer marketplace|provider [--baseline file] [--enforce] [--json] [--list]
//   node tools/tenant-scan/tenant-scan.mjs --git <repo-dir> [--ref main] --consumer ... (reads blobs with `git ls-tree` / `git show`; no checkout, nothing written)
//   --write-baseline <file>   merge this consumer's measured counts into a baseline file (the only write; opt-in)
// Shadow (default): prints, exits 0 (2 on usage/IO errors). --enforce: exit 1 when the total, or any module, exceeds the baseline (shrink-only ratchet). Not wired into CI.
//
// Tenant-keyed model = a model in schema.prisma with a field named organizationId|orgId|tenantId|clinicId|orgRef (override with --tenant-fields).
// A tenant field of ANY tenant-keyed model counts as scoping, so a nested relation filter (`where: { booking: { organizationId } }`) is scoped.
// Classification of `<x>.<model>.<op>(...)` calls on those models (spec/test/seed/prisma/script files are not counted):
//   scoped    where (reads, update, delete, upsert, count, aggregate, groupBy) or data (create*) mentions a tenant field, incl. nested relation filters;
//   unscoped  no `where`, or a `where` object literal with no tenant field (an id-only lookup is unscoped: it is the IDOR shape);
//   indirect  the predicate is a variable, a call or a spread that cannot be read statically (counted, reported separately);
//   raw       $queryRaw/$executeRaw(+Unsafe) whose SQL names a tenant-keyed table and mentions no tenant column.
// Limits: lexical, not type-aware. A tenant field named anywhere in `where` counts as scoped (it may be OR-ed); a helper that injects the tenant
// (`where: scope(ctx)`) is `indirect`. Results are a ratchet for regressions, not a proof of isolation (see AH-C6 F4).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_BASELINE = path.join(here, 'baselines', 'tenant-scope.json');
export const DEFAULT_TENANT_FIELDS = ['organizationId', 'orgId', 'tenantId', 'clinicId', 'orgRef'];
const SRC_EXT = /\.(?:[cm]?[jt]sx?)$/;
const SKIP_DIR = new Set(['node_modules', 'dist', '.git', 'coverage', 'build', '.next', 'vendor']);
const NOT_COUNTED = /(?:\.(?:spec|test|e2e-spec|int-spec)\.[cm]?[jt]sx?$|\/(?:test|tests|__tests__|fixtures|seed|seeds|scripts|prisma|migrations)\/|\.d\.ts$|seed[^/]*\.[cm]?[jt]s$)/;
const WHERE_OPS = new Set(['findMany', 'findFirst', 'findFirstOrThrow', 'findUnique', 'findUniqueOrThrow', 'update', 'updateMany', 'delete', 'deleteMany', 'count', 'aggregate', 'groupBy', 'upsert']);
const DATA_OPS = new Set(['create', 'createMany', 'createManyAndReturn']);
const RAW = /\$(?:queryRaw|executeRaw|queryRawUnsafe|executeRawUnsafe)\b/g;
const camel = (s) => s[0].toLowerCase() + s.slice(1);

/** Source reader over a directory or over git blobs (no checkout). */
export function dirSource(root) {
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) throw new Error(`not a directory: ${root}`);
  const files = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (!SKIP_DIR.has(e.name)) walk(path.join(d, e.name)); } else if (e.isFile()) files.push(path.relative(root, path.join(d, e.name)).split(path.sep).join('/')); } })(root);
  return { list: () => files, read: (f) => fs.readFileSync(path.join(root, f), 'utf8') };
}
export function gitSource(repo, ref = 'HEAD') {
  const git = (...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const files = git('ls-tree', '-r', '--name-only', ref).split('\n').filter(Boolean).filter((f) => !f.split('/').some((p) => SKIP_DIR.has(p)));
  return { list: () => files, read: (f) => git('show', `${ref}:${f}`), ref: git('rev-parse', ref).trim() };
}

/** Parse schema.prisma: tenant-keyed models -> { camel name, table, tenant fields, tenant column names }. */
export function tenantModels(schemaText, tenantFields = DEFAULT_TENANT_FIELDS) {
  const out = new Map();
  for (const m of schemaText.matchAll(/^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm)) {
    const [, name, body] = m; const fields = []; const columns = new Set();
    for (const line of body.split('\n')) {
      const f = line.trim().match(/^(\w+)\s+\S+/);
      if (!f || !tenantFields.includes(f[1])) continue;
      fields.push(f[1]); columns.add(f[1]);
      const map = line.match(/@map\("([^"]+)"\)/); if (map) columns.add(map[1]);
    }
    if (!fields.length) continue;
    const table = body.match(/@@map\("([^"]+)"\)/)?.[1] ?? name;
    out.set(camel(name), { model: name, table, fields, columns: [...columns] });
  }
  return out;
}

// ---- lexical helpers --------------------------------------------------------------------------------------------------
/** Index of the matching close for the opener at `i` (handles strings, template literals, comments). Returns -1 when unbalanced. */
export function matchClose(s, i) {
  const open = s[i]; const close = { '(': ')', '{': '}', '[': ']' }[open]; let depth = 0;
  for (let p = i; p < s.length; p++) {
    const c = s[p];
    if (c === '/' && s[p + 1] === '/') { p = s.indexOf('\n', p); if (p < 0) return -1; continue; }
    if (c === '/' && s[p + 1] === '*') { p = s.indexOf('*/', p + 2); if (p < 0) return -1; p++; continue; }
    if (c === '"' || c === "'" || c === '`') {
      for (p++; p < s.length && s[p] !== c; p++) { if (s[p] === '\\') p++; else if (c === '`' && s[p] === '$' && s[p + 1] === '{') { const e = matchClose(s, p + 1); if (e < 0) return -1; p = e; } }
      continue;
    }
    if (c === '(' || c === '{' || c === '[') depth++;
    else if (c === ')' || c === '}' || c === ']') { depth--; if (depth === 0) return c === close ? p : -1; }
  }
  return -1;
}
/** Value text of a top-level property of an object literal `{ ... }`; `{ found:false }` when absent. */
export function topLevelProp(obj, key) {
  const t = obj.trim(); if (t[0] !== '{') return { found: false, notLiteral: true };
  let p = 1; const end = t.length - 1;
  while (p < end) {
    while (p < end && /[\s,]/.test(t[p])) p++;
    if (t.startsWith('...', p)) { let q = p + 3; for (; q < end; q++) { if ('({['.includes(t[q])) { const e = matchClose(t, q); if (e < 0) { q = end; break; } q = e; } else if (t[q] === ',') break; } p = q; continue; }
    const k = t.slice(p).match(/^(?:(\w+)|'([^']+)'|"([^"]+)")/); if (!k) break;
    const name = k[1] ?? k[2] ?? k[3]; p += k[0].length;
    while (p < end && /\s/.test(t[p])) p++;
    let value = null;
    if (t[p] === ':') { p++; const s0 = p; for (; p < end; p++) { if ('({['.includes(t[p]) || t[p] === '`' || t[p] === '"' || t[p] === "'") { const o = t[p]; if (o === '`' || o === '"' || o === "'") { for (p++; p < end && t[p] !== o; p++) if (t[p] === '\\') p++; } else { const e = matchClose(t, p); if (e < 0) { p = end; break; } p = e; } } else if (t[p] === ',') break; } value = t.slice(s0, p).trim(); }
    else value = name; // shorthand
    if (name === key) return { found: true, value };
  }
  return { found: false };
}
const hasSpread = (obj) => /(^|[{,]\s*)\.\.\./.test(obj);
const mentions = (text, names) => names.some((n) => new RegExp(`\\b${n}\\b`).test(text));

/** Classify one call's argument text. */
export function classifyArgs(argText, op, tenantFields) {
  const arg = argText.trim();
  const key = DATA_OPS.has(op) ? 'data' : 'where';
  if (!arg) return key === 'where' ? 'unscoped' : 'indirect';
  if (arg[0] !== '{') return 'indirect'; // the whole argument is a variable or call
  const p = topLevelProp(arg, key);
  if (!p.found) return hasSpread(arg) ? 'indirect' : key === 'where' ? 'unscoped' : 'indirect';
  if (mentions(p.value, tenantFields)) return 'scoped';
  if (p.value[0] !== '{' && p.value[0] !== '[') return 'indirect'; // identifier / call
  if (hasSpread(p.value) || /\b\w+\s*\(/.test(p.value.replace(/\b(?:in|some|every|none|is|isNot|contains|startsWith|endsWith|equals|not|gte|lte|gt|lt|mode|OR|AND|NOT)\s*:/g, ''))) return 'indirect';
  return 'unscoped';
}

export function scanSource(text, models, tenantFields = DEFAULT_TENANT_FIELDS) {
  const hits = []; const names = [...models.keys()]; if (!names.length) return hits;
  const re = new RegExp(`\\.(${names.join('|')})\\s*\\.\\s*(${[...WHERE_OPS, ...DATA_OPS].join('|')})\\s*(?:<[^>(]*>)?\\(`, 'g');
  for (const m of text.matchAll(re)) {
    const open = m.index + m[0].length - 1; const close = matchClose(text, open); if (close < 0) continue;
    const tm = models.get(m[1]); const kind = classifyArgs(text.slice(open + 1, close), m[2], tenantFields);
    hits.push({ kind, model: tm.model, op: m[2], line: text.slice(0, m.index).split('\n').length });
  }
  for (const m of text.matchAll(RAW)) {
    let p = m.index + m[0].length; while (/\s/.test(text[p] ?? '')) p++;
    let sql = '';
    if (text[p] === '`') { const end = text.indexOf('`', p + 1); sql = text.slice(p, end < 0 ? p + 600 : end); }
    else if (text[p] === '(') { const e = matchClose(text, p); sql = text.slice(p, e < 0 ? p + 600 : e); }
    else continue;
    for (const tm of models.values()) {
      const tbl = new RegExp(`\\b(?:from|join|update|into|delete\\s+from)\\s+"?${tm.table}"?\\b`, 'i');
      if (tbl.test(sql) && !tm.columns.some((c) => new RegExp(`\\b${c}\\b`, 'i').test(sql))) hits.push({ kind: 'raw', model: tm.model, op: m[0], line: text.slice(0, m.index).split('\n').length });
    }
  }
  return hits;
}

const moduleOf = (f) => { const m = f.match(/(?:^|\/)src\/([^/]+)\//); return m ? m[1] : '(root)'; };

export function scan(source, { schemaPath = 'apps/api/prisma/schema.prisma', tenantFields = DEFAULT_TENANT_FIELDS } = {}) {
  const files = source.list();
  const schema = files.find((f) => f === schemaPath) ?? files.find((f) => /(^|\/)prisma\/schema\.prisma$/.test(f));
  if (!schema) throw new Error('schema.prisma not found');
  const models = tenantModels(source.read(schema), tenantFields);
  const byModule = {}; const totals = { scoped: 0, unscoped: 0, indirect: 0, raw: 0 }; const items = []; let scanned = 0;
  for (const f of files) {
    if (!SRC_EXT.test(f) || NOT_COUNTED.test(`/${f}`)) continue;
    scanned++;
    const hits = scanSource(source.read(f), models, tenantFields);
    for (const h of hits) {
      totals[h.kind]++;
      if (h.kind !== 'scoped') { const mod = (byModule[moduleOf(f)] ??= { unscoped: 0, indirect: 0, raw: 0 }); mod[h.kind]++; items.push({ file: f, ...h }); }
    }
  }
  const total = totals.unscoped + totals.indirect + totals.raw;
  return { tenantKeyedModels: models.size, filesScanned: scanned, ...totals, total, byModule: Object.fromEntries(Object.entries(byModule).sort(([a], [b]) => a.localeCompare(b))), items };
}

const modTotal = (m) => (m ? m.unscoped + m.indirect + m.raw : 0);
export function compare(result, entry) {
  if (!entry || typeof entry.total !== 'number') return { status: 'error', message: 'no numeric baseline for consumer' };
  const grown = []; for (const [mod, c] of Object.entries(result.byModule)) { const b = modTotal(entry.byModule?.[mod]); if (modTotal(c) > b) grown.push({ module: mod, baseline: b, now: modTotal(c) }); }
  const delta = result.total - entry.total;
  return { status: delta > 0 || grown.length ? 'growth' : delta < 0 ? 'shrunk' : 'same', baseline: entry.total, delta, grownModules: grown };
}

function main(argv) {
  const a = argv.slice(2); const o = { enforce: false, json: false, list: false }; const pos = [];
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    if (x === '--enforce') o.enforce = true; else if (x === '--json') o.json = true; else if (x === '--list') o.list = true;
    else if (['--consumer', '--baseline', '--git', '--ref', '--schema', '--write-baseline', '--tenant-fields', '--source-ref'].includes(x)) o[x.slice(2)] = a[++i]; else pos.push(x);
  }
  if (!o.consumer || (o.git ? pos.length : pos.length !== 1)) { console.error('usage: tenant-scan.mjs <checkout-dir> | --git <repo> [--ref r]  --consumer <name> [--baseline f] [--enforce] [--json] [--list] [--write-baseline f] [--source-ref sha]'); return 2; }
  let res; let ref = null;
  try {
    const src = o.git ? gitSource(o.git, o.ref ?? 'HEAD') : dirSource(pos[0]); ref = src.ref ?? o['source-ref'] ?? null;
    res = scan(src, { schemaPath: o.schema, tenantFields: o['tenant-fields']?.split(',') });
  } catch (e) { console.error(e.message); return 2; }
  if (o['write-baseline']) {
    let b = { schema: 1, consumers: {} }; try { b = JSON.parse(fs.readFileSync(o['write-baseline'], 'utf8')); } catch { /* new file */ }
    b.consumers[o.consumer] = { total: res.total, unscoped: res.unscoped, indirect: res.indirect, raw: res.raw, tenantKeyedModels: res.tenantKeyedModels, sourceRef: ref, byModule: res.byModule };
    fs.writeFileSync(o['write-baseline'], `${JSON.stringify(b, null, 2)}\n`); console.error(`baseline written: ${o['write-baseline']}`);
  }
  let base; try { base = JSON.parse(fs.readFileSync(o.baseline ?? DEFAULT_BASELINE, 'utf8')); } catch (e) { console.error(`baseline unreadable: ${e.message}`); return o['write-baseline'] ? 0 : 2; }
  const cmp = compare(res, base.consumers?.[o.consumer]);
  if (cmp.status === 'error' && !o['write-baseline']) { console.error(`tenant-scan ${o.consumer}: ${cmp.message}`); return 2; }
  const { items, ...summary } = res;
  if (o.json) console.log(JSON.stringify({ consumer: o.consumer, mode: o.enforce ? 'enforce' : 'shadow', ...summary, ...cmp, ...(o.list ? { items } : {}) }, null, 2));
  else {
    console.log(`tenant-scan (${o.consumer}, ${o.enforce ? 'enforce' : 'shadow'}): ${res.total} without a scoping predicate (unscoped ${res.unscoped}, indirect ${res.indirect}, raw ${res.raw}); scoped ${res.scoped}; tenant-keyed models ${res.tenantKeyedModels}; files ${res.filesScanned}`);
    console.log(`baseline ${cmp.baseline}: ${cmp.status} (${cmp.delta >= 0 ? '+' : ''}${cmp.delta})${cmp.grownModules?.length ? `; modules above baseline: ${cmp.grownModules.map((g) => `${g.module} ${g.baseline}->${g.now}`).join(', ')}` : ''}`);
    for (const [m, c] of Object.entries(res.byModule)) console.log(`  ${String(modTotal(c)).padStart(5)}  ${m} (unscoped ${c.unscoped}, indirect ${c.indirect}, raw ${c.raw})`);
    if (o.list) for (const it of items) console.log(`  ${it.kind.padEnd(8)} ${it.file}:${it.line} ${it.model}.${it.op}`);
    if (res.filesScanned === 0) console.log('WARNING: no source files scanned; check the path');
  }
  return o.enforce && cmp.status === 'growth' ? 1 : 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv); // exitCode, not exit(): a large piped --json must flush
