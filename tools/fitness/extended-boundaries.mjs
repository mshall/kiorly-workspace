#!/usr/bin/env node
// Extended architecture fitness checks F-14..F-18 (STEER addendum 20261226T2342Z): pure functions over {path: text} maps and params, no dependencies, no network.
// Shadow by default; --enforce exits 1 on violations; usage/IO/missing-input errors exit 2; empty scan fails closed inside every rule.
// No allowlist parameter exists on any rule (baseline counts stay; no allowlist inflation).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUDGET_SECONDS, loadFiles } from './boundary-checks.mjs';
import { makeZoneOf } from './boundary-r1-r6.mjs';

export const EXTENDED_IDS = ['F-14', 'F-15', 'F-16', 'F-17', 'F-18'];

const DEFAULT_HANDLE_TYPES = {
  MarketplaceOwnedReads: 'MARKETPLACE', MarketplaceOwnedAccess: 'MARKETPLACE', MarketplaceOwnedHandle: 'MARKETPLACE',
  ProviderOwnedReads: 'PROVIDER', ProviderOwnedAccess: 'PROVIDER', ProviderOwnedHandle: 'PROVIDER',
};
const DEFAULT_HANDLE_TOKENS = {
  MARKETPLACE_OWNED_READS: 'MARKETPLACE', MARKETPLACE_OWNED_ACCESS: 'MARKETPLACE', MARKETPLACE_OWNED_HANDLE: 'MARKETPLACE',
  PROVIDER_OWNED_READS: 'PROVIDER', PROVIDER_OWNED_ACCESS: 'PROVIDER', PROVIDER_OWNED_HANDLE: 'PROVIDER',
};
const WRITE_OPS_MODEL = new Set(['create', 'createMany', 'createManyAndReturn', 'update', 'updateMany', 'upsert', 'delete', 'deleteMany']);
const PRISMA_ROOTS = new Set(['prisma', 'tx', 'db', 'client', 'trx']);
const SKIP_FILE = /\.(?:spec|test)\.[cm]?[jt]sx?$|\.d\.[cm]?ts$/;

const isIdStart = (c) => /[A-Za-z_$]/.test(c);
const isIdChar = (c) => /[\w$]/.test(c);

/** Dependency-free tokenizer: skips comments and regex bodies; emits identifiers, strings (cooked simple value) and punctuation with positions. */
export function tokenize(text) {
  const s = String(text); const n = s.length; const out = [];
  let i = 0; let prev = null;
  const push = (type, value, start, end) => { const t = { type, value, start, end }; out.push(t); prev = t; };
  while (i < n) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && s[i + 1] === '/') { i += 2; while (i < n && s[i] !== '\n') i++; continue; }
    if (c === '/' && s[i + 1] === '*') { i += 2; while (i < n && !(s[i] === '*' && s[i + 1] === '/')) i++; i = Math.min(n, i + 2); continue; }
    if (c === '"' || c === "'") {
      const q = c; const st = i++; let v = '';
      while (i < n && s[i] !== q) {
        if (s[i] === '\\') { const nx = s[i + 1]; v += nx === 'n' ? '\n' : nx === 't' ? '\t' : nx === 'r' ? '\r' : (nx ?? ''); i += 2; } else { v += s[i++]; }
      }
      i = Math.min(n, i + 1); push('str', v, st, i); continue;
    }
    if (c === '`') {
      const st = i++; let v = '';
      while (i < n && s[i] !== '`') {
        if (s[i] === '\\') { v += s[i + 1] ?? ''; i += 2; continue; }
        if (s[i] === '$' && s[i + 1] === '{') {
          // tokenize simple interpolations after this template token so handle refs inside `${h}` are visible
          const sub = tokenizeTemplateExpr(s, i + 2); for (const t of sub.tokens) out.push({ ...t, start: t.start + i + 2, end: t.end + i + 2 });
          i = sub.end; continue;
        }
        v += s[i++];
      }
      i = Math.min(n, i + 1); out.push({ type: 'str', value: v, start: st, end: i, template: true }); prev = out[out.length - 1]; continue;
    }
    if (/[0-9]/.test(c)) { const st = i++; while (i < n && /[\w.]/.test(s[i])) i++; push('num', s.slice(st, i), st, i); continue; }
    if (isIdStart(c)) { const st = i++; while (i < n && isIdChar(s[i])) i++; push('id', s.slice(st, i), st, i); continue; }
    if (c === '/' && regexAllowedBefore(prev)) {
      const st = i++; i++; let cls = false;
      while (i < n && s[i] !== '\n') {
        if (s[i] === '\\') { i += 2; continue; }
        if (s[i] === '[') cls = true; else if (s[i] === ']') cls = false; else if (s[i] === '/' && !cls) break;
        i++;
      }
      i = Math.min(n, i + 1); while (i < n && /[a-z]/i.test(s[i])) i++; push('regex', s.slice(st, i), st, i); continue;
    }
    const three = s.slice(i, i + 3), two = s.slice(i, i + 2);
    if (three === '===' || three === '!==' || three === '...' || three === '>>=' || three === '<<=') { push('punc', three, i, i + 3); i += 3; }
    else if (['=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '**', '<<', '>>'].includes(two)) { push('punc', two, i, i + 2); i += 2; }
    else { push('punc', c, i, i + 1); i += 1; }
  }
  return out;
}

function tokenizeTemplateExpr(s, from) {
  let i = from, depth = 1; const n = s.length;
  while (i < n && depth > 0) {
    if (s[i] === '{') depth++; else if (s[i] === '}') depth--;
    if (depth === 0) break;
    i++;
  }
  return { tokens: tokenize(s.slice(from, i)), end: Math.min(n, i + 1) };
}

function regexAllowedBefore(prev) {
  if (!prev) return true;
  if (prev.type === 'punc') return ![')', ']', '}'].includes(prev.value);
  return prev.type === 'id' && ['return', 'typeof', 'case', 'in', 'of', 'void', 'delete', 'throw', 'yield', 'await'].includes(prev.value);
}

function matchPairs(tokens) {
  const openToClose = new Map(); const closeToOpen = new Map(); const st = [];
  const closeFor = { '(': ')', '[': ']', '{': '}' };
  for (let i = 0; i < tokens.length; i++) {
    const v = tokens[i].value;
    if (tokens[i].type === 'punc' && closeFor[v]) st.push([i, closeFor[v]]);
    else if (tokens[i].type === 'punc' && [')', ']', '}'].includes(v)) {
      for (let k = st.length - 1; k >= 0; k--) {
        if (st[k][1] === v) { const [oi] = st[k]; st.length = k; openToClose.set(oi, i); closeToOpen.set(i, oi); break; }
      }
    }
  }
  return { openToClose, closeToOpen };
}

/** Marks line starts so import scanning can stop at new statement boundaries without semicolons. */
function annotateLines(text, toks) {
  let pos = 0; const lineStarts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') lineStarts.push(i + 1);
  let li = 0;
  for (const t of toks) { while (li + 1 < lineStarts.length && lineStarts[li + 1] <= t.start) li++; t.line = li + 1; }
  return toks;
}

/** Collects local import bindings (alias -> {name, spec, typeOnly}) and type-only import statement ranges. */
function importBindings(toks, pairs) {
  const named = new Map(); const ns = new Map(); const defaults = new Map(); const typeStmt = new Array(toks.length).fill(false);
  for (let i = 0; i < toks.length; i++) {
    if (toks[i].type !== 'id' || toks[i].value !== 'import') continue;
    if (toks[i + 1]?.value === '(' || toks[i + 1]?.type === 'str') continue;
    const stmtEnd = findStmtEnd(toks, i);
    const isTypeImport = toks[i + 1]?.value === 'type' && toks[i + 2]?.value !== 'from' || (toks[i + 1]?.value === 'type' && toks[i + 2]?.value === 'from' && toks[i + 3]?.type !== 'str');
    if (isTypeImport) { for (let k = i; k <= stmtEnd; k++) typeStmt[k] = true; }
    let specIdx = -1;
    for (let j = i + 1; j <= stmtEnd; j++) if (toks[j].type === 'str') { specIdx = j; break; }
    if (specIdx < 0) continue;
    const spec = toks[specIdx].value;
    if (!isTypeImport) {
      if (toks[i + 1]?.type === 'id' && toks[i + 1].value !== 'type' && toks[i + 2]?.value === ',') defaults.set(toks[i + 1].value, spec);
      else if (toks[i + 1]?.type === 'id' && toks[i + 1].value !== 'type' && toks[i + 2]?.value === 'from') defaults.set(toks[i + 1].value, spec);
      for (let j = i + 1; j < specIdx; j++) {
        if (toks[j].value === '*') { if (toks[j + 1]?.value === 'as' && toks[j + 2]?.type === 'id') ns.set(toks[j + 2].value, spec); }
      }
      const ob = toks.findIndex((t, k) => k > i && k < specIdx && t.value === '{');
      if (ob >= 0 && pairs.openToClose.has(ob)) {
        const cb = pairs.openToClose.get(ob);
        let p = ob + 1;
        while (p < cb) {
          if (toks[p].value === ',') { p++; continue; }
          let itemType = false;
          if (toks[p].value === 'type' && toks[p + 1] && toks[p + 1].value !== ',' && toks[p + 1].value !== '}') { itemType = true; p++; }
          const orig = toks[p].value;
          const local = toks[p + 1]?.value === 'as' && toks[p + 2]?.type === 'id' ? toks[p + 2].value : orig;
          if (itemType) typeStmt[ob] = true; // mark only for local binding lookup below via map flag
          if (!isTypeImport) named.set(local, { name: orig, spec, typeOnly: itemType });
          while (p < cb && toks[p].value !== ',') p++;
        }
      }
    }
  }
  return { named, ns, defaults, typeStmt };
}

function findStmtEnd(toks, start) {
  const l0 = toks[start].line;
  let p = start;
  while (p < toks.length - 1) {
    if (toks[p].value === ';') return p;
    if (toks[p + 1].line > l0 && ['import', 'export', 'const', 'let', 'var', 'function', 'class', 'async'].includes(toks[p + 1].value)) return p;
    p++;
  }
  return toks.length - 1;
}

const lineOf = (toks, idx) => toks[idx]?.line ?? 0;

function modelOfPath(p) {
  const norm = String(p).replace(/\\/g, '/');
  const idx = norm.lastIndexOf('/src/');
  const rel = idx >= 0 ? norm.slice(idx + 5) : norm.replace(/^\.\//, '');
  const segs = rel.split('/');
  if (segs.length < 2) return '';
  return segs[0] === 'src' ? (segs.length > 2 ? segs[1] : '') : segs[0];
}

function zoneResolver(data, params = {}) {
  if (typeof data?.zone === 'string' && data.zone) return () => data.zone;
  const cls = data?.classification ?? params.classification;
  if (!cls || typeof cls !== 'object' || Object.keys(cls).length === 0) return null;
  const z = makeZoneOf(cls);
  return (p) => z(modelOfPath(p));
}

const handleTables = (params = {}) => ({
  types: Object.assign(Object.create(null), DEFAULT_HANDLE_TYPES, (params.handleTypes && typeof params.handleTypes === 'object') ? params.handleTypes : {}),
  tokens: Object.assign(Object.create(null), DEFAULT_HANDLE_TOKENS, (params.handleTokens && typeof params.handleTokens === 'object') ? params.handleTokens : {}),
});

/** Resolves a local identifier naming a token/const alias back to its exported name (and import spec). */
function buildConstAliases(toks, imp) {
  const aliases = new Map();
  for (const [local, info] of imp.named) aliases.set(local, { name: info.name, kind: 'import' });
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < toks.length - 3; i++) {
      if (!['const', 'let', 'var'].includes(toks[i].value)) continue;
      const name = toks[i + 1]?.value;
      if (toks[i + 2]?.value !== '=' || toks[i + 3]?.type !== 'id') continue;
      const src = toks[i + 3].value;
      if (toks[i + 4] && (toks[i + 4].value === '.' || toks[i + 4].value === '(')) continue; // only plain identifier alias `const b = a`
      const resolved = aliases.get(src)?.name ?? src;
      if (!aliases.has(name) || aliases.get(name).name !== resolved) { if (!aliases.has(name)) { aliases.set(name, { name: resolved, kind: 'localConst' }); changed = true; } }
    }
  }
  return aliases;
}

/** Analyzes handle/delegate/method bindings in one file from tokens (fixpoint for simple const aliases and destructures). */
function analyzeHandles(toks, imp, aliases, tables) {
  const handles = new Map(); // local or 'this.x' -> zone
  const delegates = new Map(); // local -> {zone, del}
  const methods = new Map(); // local -> {zone, label}
  const pairs = matchPairs(toks);
  const typeOwner = (typeId) => {
    const canonical = imp.named.get(typeId)?.name ?? typeId;
    return Object.hasOwn(tables.types, canonical) ? tables.types[canonical] : undefined;
  };
  const tokenOwner = (exprIds) => {
    // exprIds: identifier chain e.g. ['MKT_TOKEN'] or member ['ns','MKT_TOKEN']
    if (exprIds.length === 1) {
      const key = aliases.get(exprIds[0])?.name ?? exprIds[0];
      return Object.hasOwn(tables.tokens, key) ? tables.tokens[key] : undefined;
    }
    return undefined;
  };
  const handleOfExpr = (start, end) => {
    // returns {kind:'handle', zone} | {kind:'delegate', zone, del} | null for simple expr slice
    const slice = toks.slice(start, end + 1).filter((t) => t.type === 'id' || t.type === 'str' || t.value === '.' || t.value === '?' );
    if (!slice.length) return null;
    if (slice[0].value === 'this' && slice[1]?.value === '.' && slice[2]?.type === 'id') {
      const k = 'this.' + slice[2].value;
      if (slice.length === 3 && handles.has(k)) return { kind: 'handle', zone: handles.get(k) };
      if (slice.length === 5 && slice[3].value === '.' && handles.has(k)) return { kind: 'delegate', zone: handles.get(k), del: slice[4].value };
    }
    const v0 = slice[0].value;
    if (handles.has(v0)) {
      if (slice.length === 1) return { kind: 'handle', zone: handles.get(v0) };
      if (slice[1].value === '.' && slice[2]?.type === 'id' && slice.length === 3) return { kind: 'delegate', zone: handles.get(v0), del: slice[2].value };
      if (slice[1].value === '.' && slice[2]?.type === 'id' && slice[3]?.value === '.' && slice[4]?.type === 'id' && slice.length === 5) return { kind: 'method', zone: handles.get(v0), label: `${slice[2].value}.${slice[4].value}` };
    }
    if (delegates.has(v0) && slice.length === 3 && slice[1].value === '.') {
      const d = delegates.get(v0); return { kind: 'method', zone: d.zone, label: `${d.del}.${slice[2].value}` };
    }
    return null;
  };

  // Pass A: declarations with type annotations, @Inject, this.x assignments, parameter properties, and @Inject token arguments
  for (let i = 0; i < toks.length; i++) {
    if (imp.typeStmt[i]) continue;
    // @Inject(TOKEN) followed by optional modifiers + name + optional : Type
    if (toks[i].value === '@' && toks[i + 1]?.value === 'Inject' && toks[i + 2]?.value === '(' && pairs.openToClose.has(i + 2)) {
      const cb = pairs.openToClose.get(i + 2);
      const argIds = []; for (let k = i + 3; k < cb; k++) if (toks[k].type === 'id' || toks[k].value === '.') { if (toks[k].type === 'id') argIds.push(toks[k].value); }
      const tzone = tokenOwner(argIds);
      let j = cb + 1;
      while (j < toks.length && ['public', 'private', 'protected', 'readonly'].includes(toks[j].value)) j++;
      if (toks[j]?.type === 'id' && !['string', 'number', 'boolean', 'any', 'unknown'].includes(toks[j].value)) {
        const vname = toks[j].value;
        if (tzone) handles.set(vname, tzone);
        if (tzone && toks[j - 1]?.value !== '.' || tzone) {
          // also register this.<name> for constructor parameter properties
          let back = j - 1; while (back > i && ['public', 'private', 'protected', 'readonly'].includes(toks[back].value)) back--;
        }
        if (tzone) handles.set('this.' + vname, tzone);
        if (toks[j + 1]?.value === ':' && toks[j + 2]?.type === 'id') {
          const ho = typeOwner(toks[j + 2].value); if (ho) handles.set(vname, ho);
        }
      }
    }
    // constructor(private readonly x: Type) or variable `const x: Type = ...` or `x: Type`
    if (toks[i].type === 'id' && !imp.typeStmt[i]) {
      let nameIdx = i; let name = toks[i].value;
      if (name === 'this' && toks[i + 1]?.value === '.' && toks[i + 2]?.type === 'id') { nameIdx = i + 2; name = 'this.' + toks[i + 2].value; }
      if (toks[nameIdx + 1]?.value === ':' && toks[nameIdx + 2]?.type === 'id') {
        const prevW = toks[i - 1]?.value;
        const ho = typeOwner(toks[nameIdx + 2].value);
        if (ho) {
          handles.set(name, ho);
          if (name.startsWith('this.')) handles.set(name, ho);
          else if (['private', 'public', 'protected', 'readonly'].includes(prevW)) handles.set('this.' + name, ho);
        }
      }
    }
  }

  // Fixpoint for simple aliases and destructuring from handles/delegates
  for (let pass = 0; pass < 6; pass++) {
    let grew = false;
    for (let i = 0; i < toks.length - 2; i++) {
      const isDecl = toks[i].value === 'const' || toks[i].value === 'let' || toks[i].value === 'var';
      // const b = <expr> ;
      if (isDecl && toks[i + 1]?.type === 'id' && toks[i + 2]?.value === '=') {
        const local = toks[i + 1].value;
        let end = i + 3;
        while (end < toks.length && toks[end].value !== ';' && toks[end].line === toks[i].line && toks[end].value !== ',') end++;
        const info = handleOfExpr(i + 3, end - 1);
        if (info && info.kind !== local) {
          if (info.kind === 'handle' && !handles.has(local)) { handles.set(local, info.zone); grew = true; }
          if (info.kind === 'delegate' && !delegates.has(local)) { delegates.set(local, { zone: info.zone, del: info.del }); grew = true; }
          if (info.kind === 'method' && !methods.has(local)) { methods.set(local, { zone: info.zone, label: info.label }); grew = true; }
        }
        // app.get(TOKEN) / moduleRef.get(TOKEN)
        if ((toks[i + 3]?.type === 'id' && toks[i + 4]?.value === '.' && toks[i + 5]?.value === 'get' && toks[i + 6]?.value === '(') || (toks[i + 3]?.value === 'get' && toks[i + 4]?.value === '(')) {
          const oi = toks[i + 3]?.value === 'get' ? i + 4 : i + 6;
          if (oi >= 0 && pairs.openToClose.has(oi)) {
            const cb = pairs.openToClose.get(oi);
            const ids = []; for (let k = oi + 1; k < cb; k++) if (toks[k].type === 'id') ids.push(toks[k].value);
            const tz = tokenOwner(ids);
            if (tz && !handles.has(local)) { handles.set(local, tz); grew = true; }
          }
        }
      }
      // const { labOrder, other: o } = h   OR   const { findMany } = h.labOrder
      if (isDecl && toks[i + 1]?.value === '{' && pairs.openToClose.has(i + 1)) {
        const cb = pairs.openToClose.get(i + 1);
        if (toks[cb + 1]?.value === '=') {
          let srcEnd = cb + 2; while (srcEnd < toks.length && toks[srcEnd].value !== ';' && toks[srcEnd].line === toks[i].line) srcEnd++;
          const hInfo = handleOfExpr(cb + 2, srcEnd - 1);
          if (hInfo && hInfo.kind === 'handle') {
            let p = i + 2;
            while (p < cb) {
              if (toks[p].value === ',') { p++; continue; }
              const prop = toks[p].value;
              const local = toks[p + 1]?.value === ':' && toks[p + 2]?.type === 'id' ? toks[p + 2].value : prop;
              if (prop && prop !== '...' && !delegates.has(local)) { delegates.set(local, { zone: hInfo.zone, del: prop }); grew = true; }
              while (p < cb && toks[p].value !== ',') p++;
            }
          } else if (hInfo && hInfo.kind === 'delegate') {
            let p = i + 2;
            while (p < cb) {
              if (toks[p].value === ',') { p++; continue; }
              const prop = toks[p].value;
              const local = toks[p + 1]?.value === ':' && toks[p + 2]?.type === 'id' ? toks[p + 2].value : prop;
              if (prop && !methods.has(local)) { methods.set(local, { zone: hInfo.zone, label: `${hInfo.del}.${prop}` }); grew = true; }
              while (p < cb && toks[p].value !== ',') p++;
            }
          }
        }
      }
    }
    if (!grew) break;
  }

  return { handles, delegates, methods, pairs };
}

const keyOfIdentAt = (toks, i) => {
  // expression key for handle variable or this.<prop>
  if (toks[i].value === 'this' && toks[i + 1]?.value === '.' && toks[i + 2]?.type === 'id') return { key: 'this.' + toks[i + 2].value, end: i + 2, next: i + 3 };
  if (toks[i]?.type === 'id') return { key: toks[i].value, end: i, next: i + 1 };
  return null;
};

/** F-14: foreign-owner handle or delegate access through aliases, destructuring, bracket or computed access. */
export function checkForeignHandleAccess(data, params = {}) {
  const files = data?.files;
  if (!files || typeof files !== 'object' || Object.keys(files).length === 0) return ['F-14: empty scan (fails closed)'];
  const zoneOf = zoneResolver(data, params);
  if (!zoneOf) return ['F-14: zone or classification map required (fails closed)'];
  const tables = handleTables(params);
  const out = []; const seen = new Set();
  const push = (k, msg) => { if (!seen.has(k)) { seen.add(k); out.push(msg); } };
  for (const [p, text] of Object.entries(files)) {
    if (SKIP_FILE.test(p)) continue;
    const zf = zoneOf(p);
    if (zf === 'UNCLASSIFIED' || !zf) { push(`${p}|unclassified`, `F-14: ${p} in unclassified module (fails closed)`); continue; }
    const toks = annotateLines(String(text), tokenize(String(text)));
    const imp = importBindings(toks, matchPairs(toks));
    const aliases = buildConstAliases(toks, imp);
    const { handles, delegates, methods, pairs } = analyzeHandles(toks, imp, aliases, tables);
    const foreignHandle = (z) => z !== zf;
    for (let i = 0; i < toks.length; i++) {
      if (imp.typeStmt[i]) continue;
      // skip declaration name positions (`const h = ...`, param `h: ...`) and property-name positions (`.labOrder`, `{ labOrder: ... }`)
      const hExpr = keyOfIdentAt(toks, i);
      if (hExpr && handles.has(hExpr.key)) {
        const prev = toks[i - 1];
        if (prev && (prev.value === '.' || prev.value === '?.' || prev.value === 'const' || prev.value === 'let' || prev.value === 'var' || prev.value === '@')) continue;
        const after = toks[hExpr.next];
        if (after?.value === ':' || after?.value === '?') continue; // type annotation / optional marker, or property key in object literal
        const after2 = toks[hExpr.next + 1];
        const hz = handles.get(hExpr.key);
        if (!foreignHandle(hz)) continue;
        if (after?.value === '.' && after2?.type === 'id') {
          const del = after2.value;
          // dedupe chain by starting index so h.labOrder and h.labOrder.findMany report once per chain root
          const k = `${p}|chain|${i}|${del}`;
          push(k, `F-14: ${p} (${zf}) accesses foreign handle ${hExpr.key} (${hz}) delegate/member ${del}`);
          continue;
        }
        if (after?.value === '[') {
          const dyn = after2?.type !== 'str';
          push(`${p}|bracket|${i}`, `F-14: ${p} (${zf}) ${dyn ? 'dynamic/computed' : 'bracket'} access on foreign handle ${hExpr.key} (${hz})`);
          continue;
        }
        push(`${p}|escape|${i}`, `F-14: ${p} (${zf}) foreign handle ${hExpr.key} (${hz}) escapes as a value (pass/return/store)`);
        continue;
      }
      if (toks[i].type === 'id') {
        const name = toks[i].value;
        const prev = toks[i - 1];
        if (prev && (prev.value === '.' || prev.value === '?.' || prev.value === ':' || prev.value === 'const' || prev.value === 'let' || prev.value === 'var' || prev.value === 'function' || prev.value === 'class')) continue;
        if (toks[i + 1]?.value === ':') continue; // object key `l: ...` (not a use of l)
        if (delegates.has(name)) {
          const d = delegates.get(name);
          if (d.zone !== zf) {
            const after = toks[i + 1]?.value;
            push(`${p}|del|${i}|${after === '.' || after === '[' ? 'call' : 'esc'}`, `F-14: ${p} (${zf}) foreign handle delegate ${name} (${d.zone}.${d.del}) ${after === '.' || after === '[' ? 'used' : 'escapes'}`);
          }
        } else if (methods.has(name)) {
          const m = methods.get(name);
          if (m.zone !== zf) push(`${p}|m|${i}`, `F-14: ${p} (${zf}) foreign handle method alias ${name} (${m.zone}.${m.label}) used`);
        }
      }
    }
  }
  return out.sort();
}

/** F-15: foreign-owner handle injection by @Inject token, constructor parameter handle type, or provider registration. */
export function checkForeignHandleInjection(data, params = {}) {
  const files = data?.files;
  if (!files || typeof files !== 'object' || Object.keys(files).length === 0) return ['F-15: empty scan (fails closed)'];
  const zoneOf = zoneResolver(data, params);
  if (!zoneOf) return ['F-15: zone or classification map required (fails closed)'];
  const tables = handleTables(params);
  const out = []; const seen = new Set();
  const push = (k, m) => { if (!seen.has(k)) { seen.add(k); out.push(m); } };
  for (const [p, text] of Object.entries(files)) {
    if (SKIP_FILE.test(p)) continue;
    const zf = zoneOf(p);
    if (zf === 'UNCLASSIFIED' || !zf) { push(`${p}|unclass`, `F-15: ${p} in unclassified module (fails closed)`); continue; }
    const toks = annotateLines(String(text), tokenize(String(text)));
    const pairs = matchPairs(toks);
    const imp = importBindings(toks, pairs);
    const aliases = buildConstAliases(toks, imp);
    const tokenOwner = (ids) => {
      if (ids.length !== 1) return undefined;
      const key = aliases.get(ids[0])?.name ?? ids[0];
      return Object.hasOwn(tables.tokens, key) ? tables.tokens[key] : undefined;
    };
    const typeZone = (t) => { const k = imp.named.get(t)?.name ?? t; return Object.hasOwn(tables.types, k) ? tables.types[k] : undefined; };
    for (let i = 0; i < toks.length; i++) {
      if (imp.typeStmt[i]) continue;
      // @Inject(TOKEN)
      if (toks[i].value === '@' && toks[i + 1]?.value === 'Inject' && toks[i + 2]?.value === '(' && pairs.openToClose.has(i + 2)) {
        const cb = pairs.openToClose.get(i + 2);
        const ids = []; for (let k = i + 3; k < cb; k++) if (toks[k].type === 'id') ids.push(toks[k].value);
        const tz = tokenOwner(ids);
        if (tz && tz !== zf) push(`${p}|inject|${i}`, `F-15: ${p} (${zf}) injects foreign handle token via @Inject (${tz})`);
      }
      // provider binding `{ provide: TOKEN, ... }` or `{ provide: 'TOKEN' }`
      if (toks[i].value === 'provide' && toks[i - 1]?.value === '{' || (toks[i].value === 'provide' && toks[i - 1]?.value === ',')) {
        if (toks[i + 1]?.value !== ':') continue;
        const v = toks[i + 2];
        let tz;
        if (v?.type === 'id') { const ids = [v.value]; for (let k = i + 3; k < i + 8 && toks[k].value === '.' && toks[k + 1]?.type === 'id'; k += 2) ids.push(toks[k + 1].value); tz = ids.length === 1 ? tokenOwner(ids) : undefined; }
        if (v?.type === 'str' && Object.hasOwn(tables.tokens, v.value)) tz = tables.tokens[v.value];
        if (tz && tz !== zf) push(`${p}|provide|${i}`, `F-15: ${p} (${zf}) module provider registers foreign token (${tz})`);
      }
      // constructor parameters with foreign handle type annotation: constructor ( ... )
      if (toks[i].value === 'constructor' && toks[i + 1]?.value === '(' && pairs.openToClose.has(i + 1)) {
        const cb = pairs.openToClose.get(i + 1);
        let depth = 0;
        for (let k = i + 2; k < cb; k++) {
          const v = toks[k].value;
          if (v === '(' || v === '{' || v === '[') depth++;
          else if (v === ')' || v === '}' || v === ']') depth--;
          if (depth === 0 && v === ':' && toks[k + 1]?.type === 'id') {
            const tz = typeZone(toks[k + 1].value);
            if (tz && tz !== zf) push(`${p}|ctor-type|${k}`, `F-15: ${p} (${zf}) constructor parameter typed with foreign handle interface (${tz})`);
          }
        }
      }
    }
  }
  return out.sort();
}

/** F-16: undeclared schedulers (@Cron/@Interval/ScheduleModule/SchedulerRegistry/setInterval) and module bootstrap outside allowed files; setInterval without clearInterval anywhere in file. */
export function checkUndeclaredSchedulerOrModule(data, params = {}) {
  const files = data?.files;
  if (!files || typeof files !== 'object' || Object.keys(files).length === 0) return ['F-16: empty scan (fails closed)'];
  if (!Array.isArray(params.schedulerAllowedFiles) || !Array.isArray(params.bootstrapAllowedFiles)) return ['F-16: params.schedulerAllowedFiles and params.bootstrapAllowedFiles arrays required (fails closed)'];
  const schedAllowed = new Set(params.schedulerAllowedFiles);
  const bootAllowed = new Set(params.bootstrapAllowedFiles);
  const out = []; const seen = new Set();
  const push = (k, m) => { if (!seen.has(k)) { seen.add(k); out.push(m); } };
  for (const [p, text] of Object.entries(files)) {
    if (SKIP_FILE.test(p)) continue;
    const toks = annotateLines(String(text), tokenize(String(text)));
    const imp = importBindings(toks, matchPairs(toks));
    const schedIds = new Set(); // local decorator names mapped to Cron/Interval
    for (const [local, info] of imp.named) if (info.spec === '@nestjs/schedule' && (info.name === 'Cron' || info.name === 'Interval')) schedIds.add(local);
    const nfNames = new Set(['NestFactory']);
    for (const [local, info] of imp.named) if (info.spec === '@nestjs/core' && info.name === 'NestFactory') nfNames.add(local);
    const smNames = new Set(['ScheduleModule']);
    for (const [local, info] of imp.named) if (info.spec === '@nestjs/schedule' && info.name === 'ScheduleModule') smNames.add(local);
    let hasClearInterval = false;
    let hasSetInterval = false;
    for (let i = 0; i < toks.length; i++) {
      const v = toks[i].value;
      if (toks[i].type === 'id' && v === 'clearInterval') hasClearInterval = true;
      if (toks[i].type !== 'id') continue;
      if (v === 'setInterval' && toks[i + 1]?.value === '(' && toks[i - 1]?.value !== 'function') hasSetInterval = true;
      if (v === 'addCronJob' || v === 'addInterval') {
        const prev = toks[i - 1]?.value;
        if ((prev === '.' || prev === '?.') && toks[i + 1]?.value === '(' && !schedAllowed.has(p)) push(`${p}|sr|${i}`, `F-16: ${p} undeclared scheduler via SchedulerRegistry.${v}`);
      }
      if (nfNames.has(v) && toks[i + 1]?.value === '.' && (toks[i + 2]?.value === 'create' || toks[i + 2]?.value === 'createApplicationContext')) {
        if (!bootAllowed.has(p)) push(`${p}|boot|${i}`, `F-16: ${p} undeclared module bootstrap via ${v}.${toks[i + 2].value}`);
      }

    }
    if (hasSetInterval) {
      if (!schedAllowed.has(p)) push(`${p}|setInterval`, `F-16: ${p} undeclared setInterval outside schedulerAllowedFiles`);
      if (!hasClearInterval) push(`${p}|no-clear`, `F-16: ${p} setInterval without clearInterval in the file`);
    }
    for (let i = 0; i < toks.length; i++) {
      if (toks[i].value === '@' && toks[i + 1]?.type === 'id' && schedIds.has(toks[i + 1].value) && !schedAllowed.has(p)) {
        push(`${p}|decor|${i}`, `F-16: ${p} undeclared scheduler decorator @${toks[i + 1].value} outside schedulerAllowedFiles`);
      }
      if (toks[i].type === 'id' && smNames.has(toks[i].value) && toks[i + 1]?.value === '.' && toks[i + 2]?.value === 'forRoot' && !schedAllowed.has(p)) {
        push(`${p}|forRoot|${i}`, `F-16: ${p} undeclared ScheduleModule.forRoot outside schedulerAllowedFiles`);
      }
    }
    // namespace import * as sched from '@nestjs/schedule' -> sched.Cron / sched.ScheduleModule.forRoot
    for (const [nsLocal, spec] of imp.ns) {
      if (spec !== '@nestjs/schedule') continue;
      for (let i = 0; i < toks.length - 3; i++) {
        if (toks[i].value === nsLocal && toks[i + 1]?.value === '.' && schedAllowed.has(p) === false && ['Cron', 'Interval', 'ScheduleModule', 'SchedulerRegistry'].includes(toks[i + 2]?.value)) {
          if (['Cron', 'Interval'].includes(toks[i + 2].value) || (toks[i + 2].value === 'ScheduleModule' && toks[i + 4]?.value === 'forRoot')) push(`${p}|ns|${i}`, `F-16: ${p} undeclared scheduler namespace use ${nsLocal}.${toks[i + 2].value}`);
        }
      }
    }
  }
  return out.sort();
}

const isPrismaRootAt = (toks, i, prismaVars) => {
  if (toks[i]?.type !== 'id') return null;
  if (toks[i].value === 'this' && toks[i + 1]?.value === '.' && prismaVars.has(toks[i + 2]?.value)) return { end: i + 2, next: i + 3 };
  if (prismaVars.has(toks[i].value)) return { end: i, next: i + 1 };
  return null;
};

/** F-17: cross-owner writes and duplicate multi-zone writers (through prisma aliases, bracket access, or data handles); no exception allowlist. */
export function checkCrossOwnerOrDuplicateWriter(data, params = {}) {
  const files = data?.files;
  if (!files || typeof files !== 'object' || Object.keys(files).length === 0) return ['F-17: empty scan (fails closed)'];
  const zoneOf = zoneResolver(data, params);
  if (!zoneOf) return ['F-17: zone or classification map required (fails closed)'];
  const ownershipRaw = data.ownership ?? (data.decisions ? Object.fromEntries(Object.entries(data.decisions).map(([k, v]) => [k, v?.owner])) : null);
  if (!ownershipRaw || typeof ownershipRaw !== 'object' || Object.keys(ownershipRaw).length === 0) return ['F-17: ownership map required (fails closed)'];
  const ownership = Object.fromEntries(Object.entries(ownershipRaw).map(([k, v]) => [k, typeof v === 'string' ? v : v?.owner]));
  const delegateToModel = new Map(Object.keys(ownership).map((m) => [m[0].toLowerCase() + m.slice(1), m]));
  const repl = new Set(Array.isArray(params.replicatedOwners) ? params.replicatedOwners : ['ALL']);
  const sharedOwners = new Set(Array.isArray(params.sharedOwners) ? params.sharedOwners : ['ALL', 'SHARED']);
  const tables = handleTables(params);
  const out = []; const seen = new Set();
  const push = (k, m) => { if (!seen.has(k)) { seen.add(k); out.push(m); } };
  const writersByModel = new Map(); // model -> Set of zones writing it
  const modelDelegateOf = (seg) => {
    if (!seg) return null;
    if (delegateToModel.has(seg)) return delegateToModel.get(seg);
    if (ownership[seg]) return seg;
    return undefined; // undefined = unknown property on client (not a model delegate -> skip)
  };
  for (const [p, text] of Object.entries(files)) {
    if (SKIP_FILE.test(p)) continue;
    const zf = zoneOf(p);
    const toks = annotateLines(String(text), tokenize(String(text)));
    const pairs = matchPairs(toks);
    const imp = importBindings(toks, pairs);
    const aliases = buildConstAliases(toks, imp);
    const { handles, delegates } = analyzeHandles(toks, imp, aliases, tables);
    const prismaVars = new Set(PRISMA_ROOTS);
    for (let i = 0; i < toks.length - 2; i++) {
      // `const p = this.prisma` or param typed PrismaService / PrismaClient -> add to prismaVars
      if (toks[i + 1]?.value === ':' && (toks[i + 2]?.value === 'PrismaService' || toks[i + 2]?.value === 'PrismaClient')) prismaVars.add(toks[i].value);
      if ((toks[i].value === 'const' || toks[i].value === 'let' || toks[i].value === 'var') && toks[i + 1]?.type === 'id' && toks[i + 2]?.value === '=') {
        const rhs = keyOfIdentAt(toks, i + 3);
        if (rhs) {
          if (rhs.key === 'this.prisma' || prismaVars.has(rhs.key)) prismaVars.add(toks[i + 1].value);
          else if (toks[i + 3]?.value === 'this' && toks[i + 4]?.value === '.' && prismaVars.has(toks[i + 5]?.value)) prismaVars.add(toks[i + 1].value);
        }
      }
    }

    const recordWrite = (model, fileRef, how) => {
      const owner = ownership[model];
      if (zf === 'UNCLASSIFIED' || !zf) push(`${p}|u|${model}|${how}`, `F-17: ${fileRef} writes ${model} from unclassified module (fails closed)`);
      else if (!repl.has(owner) && !sharedOwners.has(owner) && owner !== zf) push(`${p}|x|${model}|${how}`, `F-17: ${fileRef} (${zf}) cross-owner write to ${owner}-owned ${model} via ${how}`);
      if (!repl.has(owner)) {
        if (!writersByModel.has(model)) writersByModel.set(model, new Set());
        writersByModel.get(model).add(zf);
      }
    };

    for (let i = 0; i < toks.length; i++) {
      // prisma-root model write: R.<model>.<op>( or R[<str>].<op>(
      const pr = isPrismaRootAt(toks, i, prismaVars);
      if (pr) {
        let seg = null; let next = pr.next; let dynamic = false;
        if (toks[next]?.value === '.' || toks[next]?.value === '?.') { if (toks[next + 1]?.type === 'id') { seg = toks[next + 1].value; next = next + 2; } }
        else if (toks[next]?.value === '[') {
          const cl = pairs.openToClose.get(next);
          if (cl === next + 2 && toks[next + 1]?.type === 'str') { seg = toks[next + 1].value; next = cl + 1; }
          else { dynamic = true; next = (cl ?? next) + 1; }
        }
        if (seg) {
          // allow R.$transaction? only direct R.model.writeOp
          if (toks[next]?.value === '.' && WRITE_OPS_MODEL.has(toks[next + 1]?.value) && toks[next + 2]?.value === '(') {
            const model = modelDelegateOf(seg);
            if (model) recordWrite(model, `${p}:${lineOf(toks, i)}`, `client.${seg}.${toks[next + 1].value}`);
          }
        } else if (dynamic && toks[next]?.value === '.' && WRITE_OPS_MODEL.has(toks[next + 1]?.value) && toks[next + 2]?.value === '(') {
          push(`${p}|dyn|${i}`, `F-17: ${p}:${lineOf(toks, i)} dynamic-model write via computed key (model key not statically known, fails closed)`);
        }
        continue;
      }
    }
  }
  // Second clean pass for handle delegate calls and handle-delegate aliases, plus duplicate-writer aggregation from prisma roots above
  for (const [p, text] of Object.entries(files)) {
    if (SKIP_FILE.test(p)) continue;
    const zf = zoneOf(p);
    const toks = annotateLines(String(text), tokenize(String(text)));
    const pairs = matchPairs(toks);
    const imp = importBindings(toks, pairs);
    const aliases = buildConstAliases(toks, imp);
    const { handles, delegates } = analyzeHandles(toks, imp, aliases, tables);
    const seenOp = new Set();
    for (let i = 0; i < toks.length; i++) {
      const hExpr = keyOfIdentAt(toks, i);
      if (!hExpr || !handles.has(hExpr.key) || imp.typeStmt[i]) continue;
      const prev = toks[i - 1]; if (prev && (prev.value === 'const' || prev.value === 'let' || prev.value === 'var' || prev.value === '.')) continue;
      const hz = handles.get(hExpr.key);
      let next = hExpr.next, seg = null, dynamic = false;
      if (toks[next]?.value === '.') { seg = toks[next + 1]?.value; next += 2; }
      else if (toks[next]?.value === '[') { const cl = pairs.openToClose.get(next); if (cl === next + 2 && toks[next + 1]?.type === 'str') { seg = toks[next + 1].value; next = cl + 1; } else dynamic = true; }
      if (seg && toks[next]?.value === '.' && WRITE_OPS_MODEL.has(toks[next + 1]?.value) && toks[next + 2]?.value === '(') {
        const model = modelDelegateOf(seg);
        const key = `${p}|hd|${i}|${seg}`;
        if (seenOp.has(key)) continue; seenOp.add(key);
        if (model) {
          const owner = ownership[model];
          // A handle bound to zone hz writing a model owned by `owner`: writing through a handle owned by another zone from this file zone zf is cross-owner if zf !== owner.
          if (zf === 'UNCLASSIFIED' || !zf) push(`${key}|u`, `F-17: ${p}:${lineOf(toks, i)} handle write to ${model} in unclassified module (fails closed)`);
          else if (!repl.has(owner) && !sharedOwners.has(owner) && owner !== zf) push(`${key}|x`, `F-17: ${p}:${lineOf(toks, i)} (${zf}) cross-owner write to ${owner}-owned ${model} through handle ${hExpr.key} (handle zone ${hz})`);
          if (!repl.has(owner)) { if (!writersByModel.has(model)) writersByModel.set(model, new Set()); writersByModel.get(model).add(zf); }
        }
      } else if (dynamic) {
        push(`${p}|hdyn|${i}`, `F-17: ${p}:${lineOf(toks, i)} dynamic-model access on handle ${hExpr.key} (fails closed)`);
      }
    }
    for (let i = 0; i < toks.length - 2; i++) {
      if (delegates.has(toks[i].value)) {
        const name = toks[i].value;
        if (toks[i - 1]?.value === '.' || ['const', 'let', 'var'].includes(toks[i - 1]?.value)) continue;
        const d = delegates.get(name);
        if (toks[i + 1]?.value === '.' && WRITE_OPS_MODEL.has(toks[i + 2]?.value) && toks[i + 3]?.value === '(') {
          const model = modelDelegateOf(d.del);
          if (model) {
            const owner = ownership[model];
            if (zf === 'UNCLASSIFIED' || !zf) push(`${p}|du|${i}|${model}`, `F-17: ${p}:${lineOf(toks, i)} handle-delegate write to ${model} in unclassified module`);
            else if (!repl.has(owner) && !sharedOwners.has(owner) && owner !== zf) push(`${p}|dx|${i}|${model}`, `F-17: ${p}:${lineOf(toks, i)} (${zf}) cross-owner write to ${owner}-owned ${model} via delegate alias ${name}`);
            if (!repl.has(owner)) { if (!writersByModel.has(model)) writersByModel.set(model, new Set()); writersByModel.get(model).add(zf); }
          }
        }
      }
    }
  }
  for (const [model, zs] of writersByModel) {
    const distinct = [...zs].filter((z) => z !== 'UNCLASSIFIED').sort();
    if (distinct.length > 1) push(`dup|${model}|${distinct.join(',')}`, `F-17: duplicate writer on ${model}: written from multiple zones (${distinct.join(', ')})`);
  }
  return out.sort();
}

/** F-18: runtime static import cycles (import/export from, require); ignores type-only imports/exports and dynamic import(); NO allowlist parameter. */
export function checkRuntimeImportCycles(data, params = {}) {
  const files = data?.files;
  if (!files || typeof files !== 'object' || Object.keys(files).length === 0) return ['F-18: empty scan (fails closed)'];
  const aliases = (params.aliases && typeof params.aliases === 'object') ? params.aliases : {};
  const normKey = (k) => k.replace(/\\/g, '/').replace(/^\.\//, '');
  const keys = Object.keys(files).map(normKey);
  const keySet = new Set(keys);
  const byBase = new Map();
  for (const k of keys) { const b = k.replace(/\.(?:[cm]?[jt]sx?)$/i, ''); if (!byBase.has(b)) byBase.set(b, k); }
  const EXT_CAND = ['', '.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs', '/index.ts', '/index.tsx', '/index.js', '/index.mjs', '/index.mts', '/index.cjs', '/index.jsx'];
  const resolveSpec = (fromFile, spec) => {
    let base = null;
    if (spec.startsWith('./') || spec.startsWith('../')) base = path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), spec));
    else {
      for (const [pre, targetPre] of Object.entries(aliases)) {
        if (spec.startsWith(pre)) { base = path.posix.normalize(path.posix.join(targetPre, spec.slice(pre.length))); break; }
      }
    }
    if (base === null) return null;
    base = base.replace(/^\.\//, '');
    for (const ext of EXT_CAND) { const c = base + ext; if (keySet.has(c)) return c; }
    return byBase.get(base) ?? null;
  };
  const pairs = (toks) => matchPairs(toks);
  const adj = new Map(keys.map((k) => [k, new Set()]));
  for (const [rawP, text] of Object.entries(files)) {
    const p = normKey(rawP);
    const toks = annotateLines(String(text), tokenize(String(text)));
    const prs = pairs(toks);
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.type === 'id' && t.value === 'require' && toks[i + 1]?.value === '(' && toks[i + 2]?.type === 'str' && toks[i + 3]?.value === ')') {
        const target = resolveSpec(p, toks[i + 2].value); if (target) adj.get(p)?.add(target);
        continue;
      }
      if (t.type !== 'id' || (t.value !== 'import' && t.value !== 'export')) continue;
      if (t.value === 'import') {
        if (toks[i + 1]?.value === '(') continue; // dynamic import() is a lazy runtime boundary: excluded by design
        if (toks[i + 1]?.type === 'str') { const target = resolveSpec(p, toks[i + 1].value); if (target) adj.get(p)?.add(target); continue; }
        if (toks[i + 1]?.value === 'type' && !(toks[i + 2]?.value === 'from' && toks[i + 3]?.type === 'str')) continue; // import type ...
      } else if (toks[i + 1]?.value === 'type' && !(toks[i + 2]?.value === 'from' && toks[i + 3]?.type === 'str')) continue; // export type ...
      // find `from` string literal within this statement
      let fromIdx = -1;
      for (let j = i + 1; j < toks.length && j < i + 80; j++) {
        if (toks[j].value === ';') break;
        if (toks[j].value === 'from' && toks[j + 1]?.type === 'str') { fromIdx = j; break; }
        if (j > i + 1 && toks[j].line > toks[j - 1].line && ['import', 'export', 'const', 'let', 'var', 'function', 'class'].includes(toks[j].value)) break;
      }
      if (fromIdx < 0) continue;
      const specStr = toks[fromIdx + 1].value;
      // Determine if statement has ANY runtime binding: look between i+1 and fromIdx skipping the braces block contents separately
      let runtime = false;
      if (toks[i + 1]?.value === '{') {
        // pure named list `{ ... }`
        const cb = prs.openToClose.get(i + 1) ?? fromIdx;
        if (cb < fromIdx) {
          let p2 = i + 2, items = 0, allType = true;
          while (p2 < cb) {
            if (toks[p2].value === ',') { p2++; continue; }
            items++;
            if (toks[p2].value === 'type' && toks[p2 + 1] && toks[p2 + 1].value !== ',' && toks[p2 + 1].value !== '}') { p2 += 2; } else { allType = false; }
            while (p2 < cb && toks[p2].value !== ',') p2++;
          }
          runtime = items > 0 && !allType;
        }
      } else {
        // default import `Foo`, namespace `* as ns`, `export * from`, or `Foo, { ... }` (default part runtime)
        runtime = true;
      }
      if (!runtime) continue;
      const target = resolveSpec(p, specStr);
      if (target) adj.get(p)?.add(target);
    }
  }

  // Iterative Tarjan SCC
  let idx = 0; const indexMap = new Map(); const low = new Map(); const onStack = new Set(); const stack = []; const cycles = [];
  for (const root of keys) {
    if (indexMap.has(root)) continue;
    const work = [[root, 0]];
    indexMap.set(root, idx); low.set(root, idx); idx++; stack.push(root); onStack.add(root);
    while (work.length) {
      const top = work[work.length - 1]; const v = top[0];
      const neigh = [...(adj.get(v) ?? [])];
      if (top[1] < neigh.length) {
        const w = neigh[top[1]]; top[1]++;
        if (!indexMap.has(w)) { indexMap.set(w, idx); low.set(w, idx); idx++; stack.push(w); onStack.add(w); work.push([w, 0]); }
        else if (onStack.has(w)) low.set(v, Math.min(low.get(v), indexMap.get(w)));
      } else {
        work.pop();
        if (work.length) { const pv = work[work.length - 1][0]; low.set(pv, Math.min(low.get(pv), low.get(v))); }
        if (low.get(v) === indexMap.get(v)) {
          const comp = []; let w;
          do { w = stack.pop(); onStack.delete(w); comp.push(w); } while (w !== v);
          if (comp.length > 1) { const sorted = comp.sort(); cycles.push(`F-18: runtime import cycle: ${sorted.join(' -> ')}`); }
          else if ((adj.get(comp[0]) ?? new Set()).has(comp[0])) cycles.push(`F-18: runtime self-import cycle: ${comp[0]}`);
        }
      }
    }
  }
  return cycles.sort();
}

export const EXTENDED_CHECKS = {
  'F-14': checkForeignHandleAccess,
  'F-15': checkForeignHandleInjection,
  'F-16': checkUndeclaredSchedulerOrModule,
  'F-17': checkCrossOwnerOrDuplicateWriter,
  'F-18': checkRuntimeImportCycles,
};

function loadJsonArg(p, label) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { throw new Error(`cannot read ${label} JSON ${p}: ${e.message}`); }
}

export function main(argv = process.argv) {
  const [id, root, ...rest] = argv.slice(2);
  const opt = { enforce: false, json: false };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--enforce') opt.enforce = true;
    else if (a === '--json') opt.json = true;
    else if (['--zone', '--classification', '--ownership', '--params'].includes(a)) {
      if (rest[i + 1] === undefined) { console.error(`missing value for ${a}`); return 2; }
      opt[a.slice(2)] = rest[++i];
    } else { console.error(`unknown argument ${a}`); return 2; }
  }
  const check = EXTENDED_CHECKS[id];
  if (!check || !root) { console.error('usage: extended-boundaries.mjs F-14|F-15|F-16|F-17|F-18 <checkout> [--zone ZONE] [--classification f.json] [--ownership f.json] [--params f.json] [--enforce] [--json]'); return 2; }
  const t0 = Date.now();
  try {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const reg = JSON.parse(fs.readFileSync(path.join(here, 'registry.json'), 'utf8'));
    const regParams = reg.functions.find((f) => f.id === id)?.rule?.params ?? {};
    const params = { ...regParams, ...(opt.params ? loadJsonArg(opt.params, 'params') : {}) };
    const data = { files: loadFiles(root) };
    if (opt.zone) data.zone = opt.zone;
    if (opt.classification) data.classification = loadJsonArg(opt.classification, 'classification');
    if (opt.ownership) data.ownership = loadJsonArg(opt.ownership, 'ownership');
    if (id === 'F-16' && opt.zone) { /* zone irrelevant for F-16 */ }
    const violations = check(data, params);
    const seconds = (Date.now() - t0) / 1000;
    const overBudget = seconds > BUDGET_SECONDS;
    const failClosedMsg = violations.length === 1 && /fails closed/.test(violations[0]) && violations[0].startsWith(`${id}:`) && /empty scan|map required|arrays required/.test(violations[0]);
    const status = violations.length || overBudget ? 'fail' : 'pass';
    if (opt.json) console.log(JSON.stringify({ id, status, value: violations.length, seconds, overBudget, offenders: violations }, null, 2));
    else { for (const x of violations.slice(0, 50)) console.log(x); console.log(`${id}: ${status} (${violations.length} offender(s), ${seconds.toFixed(2)} s, budget ${BUDGET_SECONDS} s${opt.enforce ? ', enforce' : ', shadow'})`); }
    if (failClosedMsg) return 2;
    return opt.enforce && status === 'fail' ? 1 : 0;
  } catch (e) { console.error(`${id}: error ${e.message}`); return 2; }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv));
