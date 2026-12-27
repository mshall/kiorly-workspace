#!/usr/bin/env node
// Kiorly duplicate-code watcher (offline, deterministic, no network, no secrets, no dependencies).
//
// Founder rule (20 Dec 2026): anything used in more than one place is written once in kiorly-ui-components (UI) or
// kiorly-backend-components (backend); contracts stay in kiorly-contracts. This tool measures how far a tree is from that.
//
// Detectors (all measured on file content, nothing estimated by a model):
//   1 families   significant-line window clones (K consecutive code lines, comments/blank/imports ignored), grouped into
//                clone families by union-find; exact file copies and normalized-content copies are flagged inside families
//   2 exports    same exported name in more than one file (identical vs diverged body)
//   3 functions  near-duplicate top-level functions (identifier/literal-normalized body hash, type-2 clones)
//   4 prisma     models with the same name or near-identical field sets across schema files
//   5 css        custom-property (design token) pairs repeated across files
//   6 generated  duplicated generated files (reported separately, never ranked)
//   CI/workflow snippets and test helpers are families too, tagged by path (class "ci", tag "test").
//
// Usage
//   node scripts/dup-watch.mjs scan  --root name=path [--root ...] [--reference name=path] [--out dir]
//                                    [--baseline-full file] [--write-baseline-full file] [--threshold 40]
//   node scripts/dup-watch.mjs check [--root path] [--name repo] [--reference name=path ...]
//                                    [--baseline .dup-watch.baseline.json] [--threshold 40] [--count-threshold 2]
//                                    [--update-caps [--allow-raise]] [--out dir]
//   Flags: --min-window 10 (significant lines per window), --min-edge 6 (windows to link two files), --top 25, --json-only
// Exit code: 0 ok, 1 new duplicates above threshold (or allowlist grew/stale), 2 usage or internal error.
// "check" mode counts a window as duplicated when it occurs in another file of the same root or of a --reference root.
// "scan" mode counts cross-repo and intra-repo duplicates over every --root.
// The committed baseline holds caps (counts only, no paths, no hashes) and an allowlist that may only shrink.
// Optional, additive, off by default (a baseline without these keys behaves byte-identically to before):
//   baseline "exemptions": [{ a, b, kind: "ts-js-mirror" | "type-shape", reason, parityTest }]  pair-level, not file-level,
//        shrink-only (a pair that no longer duplicates is stale and fails), not counted against allowlistMax,
//        listed in the report. See .github/DUP_WATCH.md.
//   baseline "exemptionsMax": number (optional ceiling on exemptions.length, may only go down)
//   --exclude-type-only  or baseline "excludeTypeOnly": true  leaves type aliases and interfaces out of the near-duplicate-function metric.
// The full baseline (per-file detail, private paths) belongs in /Users/shall/Documents/Peraonal/Work/_private-findings/dup-watch/, never in a repo.

import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, relative, basename, extname, resolve, sep } from "node:path";
import { execFileSync } from "node:child_process";

// ---------- configuration ----------
const SCAN_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts", ".css", ".scss", ".prisma", ".yml", ".yaml", ".vue", ".svelte"]);
const EXCLUDE_DIR = /(^|\/)(node_modules|dist|build|out|\.next|\.turbo|vendor|vendor-[^/]*|originals|coverage|\.git|_legacy|migrations|__snapshots__|\.expo|ios|android|Pods|public|\.vercel|\.output|storybook-static|\.cache)(\/|$)/;
const GENERATED = /(^|\/)(generated|__generated__|gen)\/|\.generated\.|\.gen\.|\.d\.ts$|\.min\.|(^|\/)openapi[^/]*\.json$|prisma\/client\/|route-inventory|naming-inventory|flag-catalog|\.snap$/;
const LOCKFILE = /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$/;
const MAX_BYTES = 400_000;
const UI_PATH = /(^|\/)(web|components?|ui|pages|screens|mobile|app\/\(|styles?|theme|tokens?)(\/|$)|\.(tsx|jsx|css|scss|vue|svelte)$/;
const TEST_PATH = /(^|\/)(tests?|__tests__|e2e|fixtures?|helpers?|fakes?|mocks?|harness|testing|test-utils?)(\/|$)|\.(test|spec)\.[cm]?[jt]sx?$/;
const CONTRACT_HINT = /(\.schema\.json$|(^|\/)(contracts?|dto|schemas?)(\/|$)|zod|openapi)/i;
const PROVIDER_HINT = /(^|\/)(providers?|provider-[^/]+|provider)(\/|$)|provider/i;
const GENERIC_NAMES = new Set(["default", "config", "handler", "GET", "POST", "PUT", "DELETE", "PATCH", "metadata", "Props", "State", "Options", "Config", "Result", "Params", "Input", "Output", "Test", "Item", "Data", "Row", "Page", "Layout", "main", "run", "init", "setup", "teardown", "describe", "it", "test"]);
const KEYWORDS = new Set("break case catch class const continue debugger default delete do else enum export extends false finally for function if import in instanceof new null return super switch this throw true try typeof var void while with yield let static async await of from as type interface implements private protected public readonly abstract declare namespace module keyof undefined".split(" "));

// ---------- args ----------
function parseArgs(argv) {
  const a = { cmd: argv[0], roots: [], refs: [], flags: {} };
  for (let i = 1; i < argv.length; i++) {
    const t = argv[i];
    if (!t.startsWith("--")) continue;
    const k = t.slice(2);
    const takes = ["root", "reference", "name", "out", "baseline", "baseline-full", "write-baseline-full", "threshold", "count-threshold", "min-window", "min-edge", "top"];
    if (takes.includes(k)) {
      const v = argv[++i];
      if (k === "root") a.roots.push(v);
      else if (k === "reference") a.refs.push(v);
      else a.flags[k] = v;
    } else a.flags[k] = true;
  }
  return a;
}

// ---------- helpers ----------
const sha = (s) => createHash("sha1").update(s).digest("hex");
function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
function globToRe(g) { return new RegExp("^" + g.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*/g, "\u0000").replace(/\*/g, "[^/]*").replace(/\u0000/g, ".*") + "$"); }

function listFiles(root) {
  const out = [];
  if (existsSync(join(root, ".git"))) {
    try {
      const raw = execFileSync("git", ["-C", root, "ls-files", "-z"], { encoding: "utf8", maxBuffer: 1 << 28 });
      for (const f of raw.split("\0")) if (f) out.push(f);
      return out.sort();
    } catch { /* fall through to walk */ }
  }
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      const rel = relative(root, p).split(sep).join("/");
      if (e.isDirectory()) { if (!EXCLUDE_DIR.test(rel + "/")) walk(p); } else if (e.isFile()) out.push(rel);
    }
  };
  walk(root);
  return out.sort();
}

// Strip comments while keeping line numbering (array of strings, same length as input lines).
function cleanLines(text, ext) {
  const yaml = ext === ".yml" || ext === ".yaml";
  let t = text;
  if (!yaml) t = t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ""));
  const lines = t.split("\n");
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i];
    if (yaml) l = l.replace(/^\s*#.*$/, "").replace(/\s#\s.*$/, "");
    else l = l.replace(/^\s*\/\/.*$/, "").replace(/(^|[^:"'`\\])\s\/\/\s.*$/, "$1");
    lines[i] = l;
  }
  return lines;
}

const PUNCT_ONLY = /^[\])}>;,]*$/;
function sigLines(clean) {
  const sig = [];
  let inImport = false;
  for (let i = 0; i < clean.length; i++) {
    let s = clean[i].trim().replace(/\s+/g, " ");
    if (!s || PUNCT_ONLY.test(s) || s === "'use strict';" || s === '"use strict";' || s === "'use client';" || s === '"use client";') continue;
    if (inImport) { if (/\bfrom\s+['"]|^['"][^'"]*['"];?$/.test(s) || /require\(/.test(s)) inImport = false; continue; }
    if (/^import\b/.test(s)) { if (!/\bfrom\s+['"]|^import\s+['"]/.test(s) && !/;$/.test(s)) inImport = true; continue; }
    if (/^\} from ['"]/.test(s)) continue;
    sig.push({ n: i + 1, s, h: fnv(s) });
  }
  return sig;
}

function classify(repo, path, ext) {
  if (path.startsWith(".github/") || /(^|\/)\.github\//.test(path)) return "ci";
  if (ext === ".prisma") return "prisma";
  if (/ui-components|premium-components|business-mobile/.test(repo) || UI_PATH.test(path)) return "ui";
  return "backend";
}

// ---------- load ----------
function loadRoots(specs, refSpecs) {
  const files = [];
  const repos = [];
  const add = (spec, isRef) => {
    const eq = spec.indexOf("=");
    const name = eq > 0 ? spec.slice(0, eq) : basename(resolve(spec));
    const dir = resolve(eq > 0 ? spec.slice(eq + 1) : spec);
    repos.push({ name, ref: isRef, files: 0, scanned: 0 });
    const meta = repos[repos.length - 1];
    for (const rel of listFiles(dir)) {
      if (EXCLUDE_DIR.test(rel) || LOCKFILE.test(rel)) continue;
      const ext = extname(rel).toLowerCase();
      const gen = GENERATED.test(rel);
      const isSchemaJson = /\.schema\.json$/.test(rel);
      if (!SCAN_EXT.has(ext) && !(gen && ext === ".json") && !isSchemaJson) continue;
      let st; try { st = statSync(join(dir, rel)); } catch { continue; }
      if ((st.size > MAX_BYTES && ext !== ".prisma") || st.size > 6_000_000 || st.size === 0) continue;
      let text; try { text = readFileSync(join(dir, rel), "utf8"); } catch { continue; }
      if (text.includes("\0")) continue;
      meta.files++;
      files.push({ repo: name, ref: isRef, path: rel, ext, text, gen, test: TEST_PATH.test(rel), cls: classify(name, rel, ext), id: files.length });
    }
  };
  specs.forEach((s) => add(s, false));
  refSpecs.forEach((s) => add(s, true));
  return { files, repos };
}

// ---------- detector 1: clone families ----------
function detectFamilies(files, K, minEdge, allowlistRe) {
  const MAXOCC = 40;
  const MIN_CHARS = 200;
  const scan = files.filter((f) => !f.gen && (SCAN_EXT.has(f.ext)));
  for (const f of scan) { f.clean = cleanLines(f.text, f.ext); f.sig = sigLines(f.clean); f.sigLen = f.sig.length; f.raw = sha(f.text); }
  const keyOf = (f, i) => {
    let a = 0x9747b28c, b = 0x1b873593, chars = 0;
    for (let j = 0; j < K; j++) { const x = f.sig[i + j]; chars += x.s.length; a = Math.imul(a ^ x.h, 0x85ebca6b) + j | 0; b = Math.imul(b + x.h, 0xc2b2ae35) ^ (b >>> 13); }
    return chars < MIN_CHARS ? -1 : (a >>> 0) * 2097152 + ((b >>> 0) & 0x1fffff);
  };
  // pass 1: windows seen in more than one file
  const first = new Map();
  for (const f of scan) {
    if (f.sigLen < K) continue;
    f.keys = new Array(f.sigLen - K + 1);
    for (let i = 0; i + K <= f.sigLen; i++) {
      const k = keyOf(f, i); f.keys[i] = k;
      if (k < 0) continue;
      const v = first.get(k);
      if (v === undefined) first.set(k, f.id); else if (v !== f.id && v !== -1) first.set(k, -1);
    }
  }
  // pass 2: gather occurrences of duplicated windows
  const groups = new Map();
  for (const f of scan) {
    if (!f.keys) continue;
    for (let i = 0; i < f.keys.length; i++) {
      const k = f.keys[i];
      if (k < 0 || first.get(k) !== -1) continue;
      let g = groups.get(k); if (!g) { g = []; groups.set(k, g); }
      g.push(f.id, i);
    }
  }
  first.clear();
  const edge = new Map();
  const usable = [];
  let boilerplateSkipped = 0;
  for (const g of groups.values()) {
    const ids = new Set(); for (let j = 0; j < g.length; j += 2) ids.add(g[j]);
    if (ids.size < 2) continue;
    if (ids.size > MAXOCC) { boilerplateSkipped++; continue; }
    const rep = Math.min(...ids);
    for (const id of ids) if (id !== rep) { const e = rep * 1e6 + id; edge.set(e, (edge.get(e) || 0) + 1); }
    usable.push({ g, rep, ids });
  }
  groups.clear();
  const parent = new Map();
  const find = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  const strong = new Set();
  const union = (a, b) => { if (!parent.has(a)) parent.set(a, a); if (!parent.has(b)) parent.set(b, b); const ra = find(a), rb = find(b); if (ra !== rb) parent.set(ra < rb ? rb : ra, ra < rb ? ra : rb); };
  for (const [e, w] of edge) if (w >= minEdge) { const rep = Math.floor(e / 1e6), id = e % 1e6; union(rep, id); strong.add(rep); strong.add(id); }
  // coverage only from qualifying edges
  const cov = new Map(); // fileId -> Uint8Array of sig lines
  const covCross = new Map();
  const byId = files;
  for (const { g, rep, ids } of usable) {
    const repos = new Set(); for (const id of ids) repos.add(byId[id].repo);
    for (let j = 0; j < g.length; j += 2) {
      const id = g[j], i = g[j + 1];
      if (id !== rep && (edge.get(rep * 1e6 + id) || 0) < minEdge) continue;
      if (id === rep && ![...ids].some((o) => o !== rep && (edge.get(rep * 1e6 + o) || 0) >= minEdge)) continue;
      let a = cov.get(id); if (!a) { a = new Uint8Array(byId[id].sigLen); cov.set(id, a); }
      for (let q = 0; q < K; q++) a[i + q] = 1;
      if (repos.size > 1) { let c = covCross.get(id); if (!c) { c = new Uint8Array(byId[id].sigLen); covCross.set(id, c); } for (let q = 0; q < K; q++) c[i + q] = 1; }
    }
  }
  const sum = (a) => { let n = 0; if (a) for (let i = 0; i < a.length; i++) n += a[i]; return n; };
  const comps = new Map();
  for (const id of strong) { const r = find(id); let c = comps.get(r); if (!c) { c = []; comps.set(r, c); } c.push(id); }
  const families = [];
  for (const ids of comps.values()) {
    const members = ids.map((id) => ({ f: byId[id], dup: sum(cov.get(id)), cross: sum(covCross.get(id)) })).filter((m) => m.dup > 0);
    if (members.length < 2) continue;
    members.sort((a, b) => (a.f.repo + a.f.path < b.f.repo + b.f.path ? -1 : 1));
    // an allowlisted member is ignored for scoring
    const scored = members.filter((m) => !(allowlistRe && allowlistRe.some((r) => r.test(m.f.repo + ":" + m.f.path) || r.test(m.f.path))));
    if (scored.length < 2) continue;
    const repos = [...new Set(scored.map((m) => m.f.repo))];
    const total = scored.reduce((s, m) => s + m.dup, 0);
    const maxOne = Math.max(...scored.map((m) => m.dup));
    const redundant = total - maxOne;
    const cls = {}; for (const m of scored) cls[m.f.cls] = (cls[m.f.cls] || 0) + m.dup;
    const fam = Object.entries(cls).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
    const rawGroups = new Map(); for (const m of scored) rawGroups.set(m.f.raw, (rawGroups.get(m.f.raw) || 0) + 1);
    const exactCopies = [...rawGroups.values()].filter((n) => n > 1).reduce((s, n) => s + n, 0);
    families.push({
      cls: fam, repos, files: scored.length, redundantLines: redundant, totalLines: total, largestCopyLines: maxOne,
      score: redundant * repos.length, exactCopyFiles: exactCopies,
      tags: [scored.every((m) => m.f.test) ? "test-helper" : null, scored.some((m) => m.f.cls === "ci") ? "ci-snippet" : null, scored.some((m) => CONTRACT_HINT.test(m.f.path)) ? "contract-like" : null, scored.some((m) => PROVIDER_HINT.test(m.f.path)) ? "provider" : null, repos.length === 1 ? "intra-repo" : null].filter(Boolean),
      members: scored.map((m) => ({ repo: m.f.repo, path: m.f.path, dupLines: m.dup, crossRepoLines: m.cross, cls: m.f.cls })),
    });
  }
  // exact small files not covered by windows
  const inFam = new Set(); for (const fm of families) for (const m of fm.members) inFam.add(m.repo + ":" + m.path);
  const exactMap = new Map();
  for (const f of scan) { if (f.sigLen >= 5 && f.sigLen < K && !inFam.has(f.repo + ":" + f.path)) { const k = f.raw; if (!exactMap.has(k)) exactMap.set(k, []); exactMap.get(k).push(f); } }
  for (const arr of exactMap.values()) {
    if (arr.length < 2) continue;
    const repos = [...new Set(arr.map((f) => f.repo))];
    const lines = arr[0].sigLen;
    families.push({ cls: arr[0].cls, repos, files: arr.length, redundantLines: lines * (arr.length - 1), totalLines: lines * arr.length, largestCopyLines: lines, score: lines * (arr.length - 1) * repos.length, exactCopyFiles: arr.length, tags: ["exact-small", ...(repos.length === 1 ? ["intra-repo"] : [])], members: arr.map((f) => ({ repo: f.repo, path: f.path, dupLines: lines, crossRepoLines: repos.length > 1 ? lines : 0, cls: f.cls })) });
  }
  families.sort((a, b) => b.score - a.score || (a.members[0].repo + a.members[0].path < b.members[0].repo + b.members[0].path ? -1 : 1));
  families.forEach((f, i) => { f.rank = i + 1; });
  return { families, boilerplateSkipped, scanned: scan.length };
}

// ---------- detectors 2 and 3: declarations ----------
function extractDecls(f) {
  const out = [];
  const L = f.clean;
  const rx = [
    /^(export\s+)?(default\s+)?(async\s+)?function\*?\s+([A-Za-z_$][\w$]*)/,
    /^(export\s+)?(const|let)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=/,
    /^(export\s+)?(default\s+)?(abstract\s+)?class\s+([A-Za-z_$][\w$]*)/,
    /^export\s+(interface|type|enum)\s+([A-Za-z_$][\w$]*)/,
  ];
  for (let i = 0; i < L.length; i++) {
    const line = L[i];
    if (!line || /^\s/.test(line)) continue;
    let name = null, exported = /^export\b/.test(line), typeOnly = false;
    let m;
    if ((m = line.match(rx[0]))) name = m[4];
    else if ((m = line.match(rx[1]))) name = m[3];
    else if ((m = line.match(rx[2]))) name = m[4];
    else if ((m = line.match(rx[3]))) { name = m[2]; typeOnly = m[1] === "interface" || m[1] === "type"; }
    if (!name) continue;
    let depth = 0, seen = false, end = i;
    for (let j = i; j < L.length && j < i + 400; j++) {
      const s = L[j].replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '""');
      for (const ch of s) { if (ch === "{" || ch === "(" || ch === "[") { depth++; seen = true; } else if (ch === "}" || ch === ")" || ch === "]") depth--; }
      end = j;
      if (seen && depth <= 0) break;
      if (!seen && /;\s*$/.test(s)) break;
    }
    const body = L.slice(i, end + 1).map((x) => x.trim().replace(/\s+/g, " ")).filter(Boolean);
    if (body.length < 4) continue;
    const bodyText = body.join("\n");
    const t2 = bodyText.replace(/(["'`])(?:\\.|(?!\1).)*\1/g, "S").replace(/\b\d[\d_.]*\b/g, "N").replace(/[A-Za-z_$][\w$]*/g, (w) => (KEYWORDS.has(w) ? w : "I"));
    out.push({ name, exported, typeOnly, lines: body.length, h: sha(bodyText), t2: sha(t2), start: i + 1 });
  }
  return out;
}

function detectDecls(files, minFn, allowlistRe, scope, opts = {}) {
  const byName = new Map(); const byT2 = new Map();
  for (const f of files) {
    if (f.gen || !/\.(m|c)?[jt]sx?$/.test(f.ext) || !f.clean) continue;
    for (const d of extractDecls(f)) {
      const rec = { repo: f.repo, path: f.path, name: d.name, lines: d.lines, h: d.h, cls: f.cls, typeOnly: d.typeOnly };
      if (allowlistRe && allowlistRe.some((r) => r.test(f.path))) continue;
      if (d.exported && !GENERIC_NAMES.has(d.name) && d.name.length > 3) { const k = d.name; if (!byName.has(k)) byName.set(k, []); byName.get(k).push(rec); }
      if (d.lines >= minFn && !(opts.excludeTypeOnly && d.typeOnly)) { if (!byT2.has(d.t2)) byT2.set(d.t2, []); byT2.get(d.t2).push(rec); }
    }
  }
  const crossOk = (arr) => (scope === "cross" ? new Set(arr.map((r) => r.repo)).size > 1 : new Set(arr.map((r) => r.repo + ":" + r.path)).size > 1);
  const exportsOut = [];
  for (const [name, arr] of byName) {
    if (!crossOk(arr)) continue;
    const dedup = [...new Map(arr.map((r) => [r.repo + ":" + r.path, r])).values()];
    if (dedup.length < 2) continue;
    const hashes = new Set(dedup.map((r) => r.h));
    const max = Math.max(...dedup.map((r) => r.lines));
    const repos = [...new Set(dedup.map((r) => r.repo))];
    exportsOut.push({ name, identical: hashes.size === 1, variants: hashes.size, repos, files: dedup.length, redundantLines: dedup.reduce((s, r) => s + r.lines, 0) - max, cls: dedup[0].cls, score: (dedup.reduce((s, r) => s + r.lines, 0) - max) * repos.length, members: dedup.map((r) => ({ repo: r.repo, path: r.path, lines: r.lines })) });
  }
  exportsOut.sort((a, b) => b.score - a.score || (a.name < b.name ? -1 : 1));
  const fnOut = [];
  for (const arr of byT2.values()) {
    const dedup = [...new Map(arr.map((r) => [r.repo + ":" + r.path + ":" + r.name, r])).values()];
    if (dedup.length < 2 || !crossOk(dedup)) continue;
    const repos = [...new Set(dedup.map((r) => r.repo))];
    const max = Math.max(...dedup.map((r) => r.lines));
    const red = dedup.reduce((s, r) => s + r.lines, 0) - max;
    fnOut.push({ names: [...new Set(dedup.map((r) => r.name))].sort(), exactBody: new Set(dedup.map((r) => r.h)).size === 1, repos, copies: dedup.length, redundantLines: red, score: red * repos.length, members: dedup.map((r) => (opts.trackKinds ? { repo: r.repo, path: r.path, name: r.name, lines: r.lines, typeOnly: r.typeOnly } : { repo: r.repo, path: r.path, name: r.name, lines: r.lines })) });
  }
  fnOut.sort((a, b) => b.score - a.score || (a.names[0] < b.names[0] ? -1 : 1));
  return { exports: exportsOut, functions: fnOut };
}

// ---------- detector 4: prisma ----------
function detectPrisma(files, scope) {
  const models = [];
  for (const f of files) {
    if (f.ext !== ".prisma") continue;
    const re = /^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm; let m;
    while ((m = re.exec(f.text))) {
      const fields = m[2].split("\n").map((l) => l.replace(/\/\/.*$/, "").trim().replace(/\s+/g, " ")).filter((l) => l && !l.startsWith("@@"));
      const sig = fields.map((l) => l.split(" ").slice(0, 2).join(":")).sort();
      models.push({ db: f.repo + ":" + f.path, repo: f.repo, name: m[1], fields: fields.length, sig, h: sha([...fields].sort().join("\n")) });
    }
  }
  const byName = new Map(); for (const m of models) { if (!byName.has(m.name)) byName.set(m.name, []); byName.get(m.name).push(m); }
  const same = [];
  for (const [name, arr] of byName) {
    const dbs = new Set(arr.map((x) => x.db)); if (dbs.size < 2) continue;
    if (scope === "cross" && new Set(arr.map((x) => x.repo)).size < 2) continue;
    const a = new Set(arr[0].sig); let jac = 1;
    for (const o of arr.slice(1)) { const b = new Set(o.sig); const inter = [...a].filter((x) => b.has(x)).length; jac = Math.min(jac, inter / (a.size + b.size - inter || 1)); }
    same.push({ name, dbs: arr.map((x) => x.db), fields: Math.max(...arr.map((x) => x.fields)), identical: new Set(arr.map((x) => x.h)).size === 1, minJaccard: Math.round(jac * 100) / 100 });
  }
  same.sort((a, b) => b.fields * b.dbs.length - a.fields * a.dbs.length || (a.name < b.name ? -1 : 1));
  const similar = [];
  for (let i = 0; i < models.length; i++) for (let j = i + 1; j < models.length; j++) {
    const x = models[i], y = models[j];
    if (x.db === y.db || x.name === y.name || x.fields < 6 || y.fields < 6) continue;
    const a = new Set(x.sig), b = new Set(y.sig); const inter = [...a].filter((q) => b.has(q)).length; const jac = inter / (a.size + b.size - inter);
    if (jac >= 0.9) similar.push({ a: x.db + "#" + x.name, b: y.db + "#" + y.name, fields: Math.max(x.fields, y.fields), jaccard: Math.round(jac * 100) / 100 });
  }
  return { models: models.length, schemas: new Set(models.map((m) => m.db)).size, sameName: same, nearlyIdentical: similar.sort((p, q) => q.fields - p.fields) };
}

// ---------- detector 5: css tokens ----------
function detectCss(files) {
  const pair = new Map(); const nameVals = new Map();
  for (const f of files) {
    if (f.gen || !/^\.(css|scss)$/.test(f.ext)) continue;
    const re = /--([\w-]+)\s*:\s*([^;}\n]+)/g; let m;
    while ((m = re.exec(f.text))) {
      const k = m[1] + ":" + m[2].trim().replace(/\s+/g, " ");
      if (!pair.has(k)) pair.set(k, new Set()); pair.get(k).add(f.repo + ":" + f.path);
      if (!nameVals.has(m[1])) nameVals.set(m[1], new Map()); const vm = nameVals.get(m[1]); vm.set(k, (vm.get(k) || 0) + 1);
    }
  }
  let shared = 0; const perFile = new Map();
  for (const set of pair.values()) if (set.size > 1) { shared += set.size - 1; for (const p of set) perFile.set(p, (perFile.get(p) || 0) + 1); }
  let drift = 0, names = 0;
  for (const [, vm] of nameVals) { names++; if (vm.size > 1) drift++; }
  const topFiles = [...perFile.entries()].filter(([, n]) => n >= 10).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 15).map(([p, n]) => ({ file: p, sharedTokenPairs: n }));
  return { distinctTokenNames: names, redundantTokenPairs: shared, namesWithDivergentValues: drift, topFiles };
}

// ---------- detector 6: generated ----------
function detectGenerated(files) {
  const m = new Map();
  for (const f of files) { if (!f.gen) continue; const k = sha(f.text.replace(/\s+/g, " ")); if (!m.has(k)) m.set(k, []); m.get(k).push(f); }
  const groups = [];
  for (const arr of m.values()) {
    if (arr.length < 2) continue;
    const lines = arr[0].text.split("\n").length;
    groups.push({ files: arr.map((f) => f.repo + ":" + f.path), lines, repos: new Set(arr.map((f) => f.repo)).size, score: lines * (arr.length - 1) });
  }
  groups.sort((a, b) => b.score - a.score || (a.files[0] < b.files[0] ? -1 : 1));
  return { generatedFiles: files.filter((f) => f.gen).length, identicalGroups: groups.length, redundantLines: groups.reduce((s, g) => s + g.score, 0), top: groups.slice(0, 10) };
}

// ---------- recommendation ----------
function recommend(f, sharedRepoNames) {
  const inShared = f.members.find((m) => /ui-components|backend-components|contracts|provider-services/.test(m.repo));
  if (f.tags.includes("provider")) return "transition-in-progress (provider extraction, agent ab6e41e2fb0bc6cc2: list only)";
  if (f.tags.includes("intra-repo")) return f.cls === "ci" ? "keep in repo or call workspace CI library (single repo)" : "keep (single repo): refactor locally, not a platform move";
  if (inShared) return `consume from ${inShared.repo}, delete the other copies`;
  if (f.cls === "ci" || f.tags.includes("ci-snippet")) return "move to kiorly-workspace CI library (composite action)";
  if (f.tags.includes("contract-like")) return "move to kiorly-contracts";
  if (f.cls === "ui") return "move to kiorly-ui-components";
  if (f.cls === "prisma") return "keep per-database; extract shared models via kiorly-contracts (review)";
  if (f.tags.includes("test-helper")) return "move to kiorly-backend-components (testing)";
  return "move to kiorly-backend-components";
}

// ---------- pair exemptions (additive, off unless the baseline has "exemptions") ----------
const EXEMPTION_KINDS = ["ts-js-mirror", "type-shape"];
const stripExt = (p) => p.replace(/\.d\.ts$/, "").replace(/\.[cm]?[jt]sx?$/, "");
const sidePath = (x) => (x.includes(":") ? x.slice(x.indexOf(":") + 1) : x);
const sideMatches = (m, x) => m.path === x || m.repo + ":" + m.path === x;
const normPosix = (p) => { const out = []; for (const seg of p.split("/")) { if (!seg || seg === ".") continue; if (seg === "..") { if (out.length && out[out.length - 1] !== "..") out.pop(); else out.push(".."); } else out.push(seg); } return out.join("/"); };
const rootDirOf = (spec) => resolve(spec.indexOf("=") > 0 ? spec.slice(spec.indexOf("=") + 1) : spec);

// true when the test text names the target file: by import specifier (resolved against the test folder), or by its repo-relative path.
function testReferences(text, testRel, target) {
  const t = stripExt(normPosix(target));
  if (text.includes(target)) return true;
  const dir = testRel.includes("/") ? testRel.slice(0, testRel.lastIndexOf("/")) : "";
  const re = /(["'`])([^"'`\n]+)\1/g; let m;
  while ((m = re.exec(text))) {
    const lit = m[2];
    if (!/[./]/.test(lit)) continue;
    const cand = stripExt(normPosix(lit.startsWith(".") ? dir + "/" + lit : lit));
    if (cand === t || cand === t + "/index") return true;
  }
  return false;
}

// Validates entries (shape, kind, reason, parity test) and returns state objects the group scan updates.
function prepareExemptions(list, roots) {
  const dirs = roots.map(rootDirOf);
  const states = []; const seenKeys = new Set();
  list.forEach((ex, idx) => {
    const st = { ex, errors: [], seen: false, covered: 0, id: `exemptions[${idx}]` };
    states.push(st);
    if (!ex || typeof ex !== "object" || Array.isArray(ex)) { st.errors.push("entry must be an object"); return; }
    const isStr = (v) => typeof v === "string" && v.trim() !== "";
    if (!isStr(ex.a) || !isStr(ex.b)) st.errors.push("a and b must be non-empty path strings");
    else { if (sidePath(ex.a) === sidePath(ex.b) && ex.a === ex.b) st.errors.push("a and b must be different files"); st.key = [ex.a, ex.b].sort().join("\u0000"); if (seenKeys.has(st.key)) st.errors.push("duplicate exemption for this pair"); seenKeys.add(st.key); }
    if (!EXEMPTION_KINDS.includes(ex.kind)) st.errors.push(`kind must be one of ${EXEMPTION_KINDS.join(", ")}`);
    if (!isStr(ex.reason)) st.errors.push("reason is required (non-empty)");
    const needTest = ex.kind === "ts-js-mirror";
    if (ex.parityTest === undefined || ex.parityTest === null || ex.parityTest === "") { if (needTest) st.errors.push("parityTest is required for ts-js-mirror"); }
    else if (!isStr(ex.parityTest) || ex.parityTest.startsWith("/") || normPosix(ex.parityTest).startsWith("..")) st.errors.push("parityTest must be a path inside the repo");
    else {
      const rel = normPosix(ex.parityTest);
      const dir = dirs.find((d) => { try { return statSync(join(d, rel)).isFile(); } catch { return false; } });
      if (!dir) st.errors.push(`parityTest does not exist: ${ex.parityTest}`);
      else if (needTest && isStr(ex.a) && isStr(ex.b)) {
        const text = readFileSync(join(dir, rel), "utf8");
        for (const side of [ex.a, ex.b]) if (!testReferences(text, rel, normPosix(sidePath(side)))) st.errors.push(`parityTest does not reference ${side}`);
      }
    }
  });
  return states;
}

// Drops groups whose every pair of distinct files is excused by a valid exemption of an applicable kind.
// kinds: which exemption kinds may excuse this group type. A group that still holds a non-excused pair stays whole (pair-level, never file-level).
function excuseGroups(groups, membersOf, kinds, states, typeCheck) {
  const active = states.filter((st) => !st.errors.length && kinds.includes(st.ex.kind));
  if (!active.length) return groups;
  return groups.filter((g) => {
    const members = membersOf(g);
    const byFile = new Map(); for (const m of members) { const k = m.repo + ":" + m.path; if (!byFile.has(k)) byFile.set(k, []); byFile.get(k).push(m); }
    const files = [...byFile.values()];
    let allCovered = files.length > 1; const used = [];
    for (let i = 0; i < files.length; i++) for (let j = i + 1; j < files.length; j++) {
      const ma = files[i][0], mb = files[j][0];
      let covered = false;
      for (const st of active) {
        const { a, b } = st.ex;
        if (!((sideMatches(ma, a) && sideMatches(mb, b)) || (sideMatches(ma, b) && sideMatches(mb, a)))) continue;
        st.seen = true;
        if (typeCheck && st.ex.kind === "type-shape") {
          const bad = [...files[i], ...files[j]].find((m) => m.typeOnly !== true);
          if (bad) { const msg = `declaration ${bad.name} in ${bad.path} is not type-only`; if (!st.errors.includes(msg)) st.errors.push(msg); continue; }
        }
        covered = true; used.push(st);
      }
      if (!covered) allCovered = false;
    }
    if (allCovered) { for (const st of new Set(used)) st.covered++; return false; }
    return true;
  });
}

// ---------- analyze ----------
export function analyze({ roots, refs = [], K = 10, minEdge = 6, scope = "cross", allowlist = [], exemptions = [], excludeTypeOnly = false }) {
  const { files, repos } = loadRoots(roots, refs);
  const allowRe = allowlist.map((g) => globToRe(typeof g === "string" ? g : g.path));
  const fam = detectFamilies(files, K, minEdge, allowRe);
  // in check mode (scope intra) reference-only files are not scored: drop families whose scored members are all references
  const prim = (m) => !files.find((f) => f.repo === m.repo && f.path === m.path)?.ref;
  fam.families = fam.families.map((f) => ({ ...f, members: f.members })).filter((f) => f.members.some(prim));
  for (const f of fam.families) f.recommendation = recommend(f);
  const scopeMode = scope;
  const exStates = exemptions.length ? prepareExemptions(exemptions, roots) : [];
  const decl = detectDecls(files.filter((f) => !f.ref || scopeMode === "intra"), 6, allowRe, scopeMode, { excludeTypeOnly, trackKinds: exStates.length > 0 });
  if (exStates.length) {
    const before = fam.families.length;
    fam.families = excuseGroups(fam.families, (g) => g.members, ["ts-js-mirror"], exStates, false);
    if (fam.families.length !== before) fam.families.forEach((f, i) => { f.rank = i + 1; });
    decl.exports = excuseGroups(decl.exports, (g) => g.members, ["ts-js-mirror"], exStates, false);
    decl.functions = excuseGroups(decl.functions, (g) => g.members, ["ts-js-mirror", "type-shape"], exStates, true);
  }
  const prisma = detectPrisma(files, scopeMode);
  const css = detectCss(files);
  const gen = detectGenerated(files);
  const totals = { backend: { redundantLines: 0, families: 0, repos: 0 }, ui: { redundantLines: 0, families: 0, repos: 0 }, ci: { redundantLines: 0, families: 0, repos: 0 }, prisma: { redundantLines: 0, families: 0, repos: 0 } };
  const repoSets = { backend: new Set(), ui: new Set(), ci: new Set(), prisma: new Set() };
  for (const f of fam.families) { const t = totals[f.cls] || totals.backend; t.redundantLines += f.redundantLines; t.families++; f.repos.forEach((r) => repoSets[f.cls in repoSets ? f.cls : "backend"].add(r)); }
  for (const k of Object.keys(totals)) totals[k].repos = repoSets[k].size;
  const repoStats = {};
  for (const f of files) if (!f.ref) repoStats[f.repo] = repoStats[f.repo] || { filesScanned: 0, duplicatedLines: 0, crossRepoDuplicatedLines: 0 };
  for (const f of files) if (!f.ref && !f.gen) repoStats[f.repo].filesScanned++;
  for (const fm of fam.families) for (const m of fm.members) if (repoStats[m.repo]) { repoStats[m.repo].duplicatedLines += m.dupLines; repoStats[m.repo].crossRepoDuplicatedLines += m.crossRepoLines; }
  const crossFamilies = fam.families.filter((f) => f.repos.length > 1).length;
  const metrics = {
    redundantLines: { backend: totals.backend.redundantLines, ui: totals.ui.redundantLines, ci: totals.ci.redundantLines, prisma: totals.prisma.redundantLines },
    families: { backend: totals.backend.families, ui: totals.ui.families, ci: totals.ci.families, prisma: totals.prisma.families },
    exportNamesDuplicated: decl.exports.length, exportNamesIdentical: decl.exports.filter((e) => e.identical).length,
    nearDuplicateFunctions: decl.functions.length, prismaSameNameModels: prisma.sameName.length, cssRedundantTokenPairs: css.redundantTokenPairs, generatedRedundantLines: gen.redundantLines,
  };
  const exReport = exStates.map((st) => ({ a: st.ex?.a, b: st.ex?.b, kind: st.ex?.kind, reason: st.ex?.reason, parityTest: st.ex?.parityTest ?? null, status: st.errors.length ? "invalid" : st.seen ? "active" : "stale", excusedGroups: st.covered, errors: st.errors.length ? st.errors : (st.seen ? [] : ["stale: this pair no longer duplicates (remove the entry)"]) }));
  return { version: 1, params: excludeTypeOnly ? { windowSignificantLines: K, minEdgeWindows: minEdge, scope, excludeTypeOnly: true } : { windowSignificantLines: K, minEdgeWindows: minEdge, scope }, repos: repos.map((r) => ({ name: r.name, reference: r.ref, filesScanned: r.files })), totals, crossRepoFamilies: crossFamilies, repoStats, boilerplateWindowsSkipped: fam.boilerplateSkipped, metrics, families: fam.families, exports: decl.exports, functions: decl.functions, prisma, css, generated: gen, ...(exStates.length ? { exemptions: exReport } : {}) };
}

// ---------- reporting ----------
export function toMarkdown(r, top = 25, publicSafe = false) {
  const L = [];
  L.push("# dup-watch report", "", `Measured by \`scripts/dup-watch.mjs\` (window ${r.params.windowSignificantLines} significant lines, link >= ${r.params.minEdgeWindows} windows, scope ${r.params.scope}).`, "");
  L.push("| Class | Families | Redundant lines | Repos involved |", "|---|---|---|---|");
  for (const k of Object.keys(r.totals)) L.push(`| ${k} | ${r.totals[k].families} | ${r.totals[k].redundantLines} | ${r.totals[k].repos} |`);
  L.push("", `Cross-repo families: ${r.crossRepoFamilies}. Same-name duplicated exports: ${r.metrics.exportNamesDuplicated} (${r.metrics.exportNamesIdentical} identical). Near-duplicate functions: ${r.metrics.nearDuplicateFunctions}. Prisma same-name models: ${r.metrics.prismaSameNameModels}. Redundant CSS token pairs: ${r.metrics.cssRedundantTokenPairs}. Generated redundant lines (not ranked): ${r.metrics.generatedRedundantLines}.`, "");
  if (publicSafe) return L.join("\n") + "\n";
  if (r.exemptions?.length) { L.push("## Pair exemptions (shrink-only, not counted against allowlistMax)", "", "| Kind | Pair | Status | Reason | Parity test |", "|---|---|---|---|---|"); for (const e of r.exemptions) L.push(`| ${e.kind} | \`${e.a}\` and \`${e.b}\` | ${e.status} | ${e.reason ?? ""} | ${e.parityTest ? "`" + e.parityTest + "`" : ""} |`); L.push(""); }
  L.push(`## Top ${top} families (score = redundant lines x repos)`, "", "| # | Class | Repos | Files | Redundant | Score | Tags | Proposed owner | Example |", "|---|---|---|---|---|---|---|---|---|");
  for (const f of r.families.slice(0, top)) L.push(`| ${f.rank} | ${f.cls} | ${f.repos.length} | ${f.files} | ${f.redundantLines} | ${f.score} | ${f.tags.join(", ")} | ${f.recommendation} | \`${f.members[0].repo}:${f.members[0].path}\` |`);
  L.push("", "## Same-name exports (top)", "", "| Name | Identical | Repos | Files | Redundant |", "|---|---|---|---|---|");
  for (const e of r.exports.slice(0, top)) L.push(`| \`${e.name}\` | ${e.identical ? "yes" : "no (" + e.variants + " variants)"} | ${e.repos.length} | ${e.files} | ${e.redundantLines} |`);
  L.push("", "## Prisma models with the same name in more than one schema", "", "| Model | Schemas | Fields | Identical | Min Jaccard |", "|---|---|---|---|---|");
  for (const p of r.prisma.sameName.slice(0, top)) L.push(`| ${p.name} | ${p.dbs.length} | ${p.fields} | ${p.identical ? "yes" : "no"} | ${p.minJaccard} |`);
  return L.join("\n") + "\n";
}

function publicCaps(r, prev, allowlist, excludeTypeOnly = false) {
  return {
    version: 1,
    note: "Counts only (no paths, no hashes). Caps may only go down; allowlistMax may only go down.",
    caps: { redundantLines: r.metrics.redundantLines, families: r.metrics.families, exportNamesIdentical: r.metrics.exportNamesIdentical, nearDuplicateFunctions: r.metrics.nearDuplicateFunctions, prismaSameNameModels: r.metrics.prismaSameNameModels },
    allowlist: allowlist.map((a) => (typeof a === "string" ? { path: a, reason: "" } : a)),
    allowlistMax: allowlist.length,
    ...(prev && Array.isArray(prev.exemptions) ? { exemptions: prev.exemptions } : {}),
    ...(prev && typeof prev.exemptionsMax === "number" ? { exemptionsMax: prev.exemptionsMax } : {}),
    ...(excludeTypeOnly ? { excludeTypeOnly: true } : {}),
  };
}

function flatNumbers(caps) { const o = {}; for (const [k, v] of Object.entries(caps)) { if (typeof v === "object") for (const [k2, v2] of Object.entries(v)) o[k + "." + k2] = v2; else o[k] = v; } return o; }

// ---------- main ----------
function main() {
  const a = parseArgs(process.argv.slice(2));
  if (!["scan", "check"].includes(a.cmd)) { console.error("usage: dup-watch.mjs scan|check [options] (see header)"); process.exit(2); }
  const K = Number(a.flags["min-window"] || 10), minEdge = Number(a.flags["min-edge"] || 6), top = Number(a.flags.top || 25);
  const threshold = Number(a.flags.threshold ?? 40), countThreshold = Number(a.flags["count-threshold"] ?? 2);
  const check = a.cmd === "check";
  let roots = a.roots; if (!roots.length) roots = [(a.flags.name ? a.flags.name + "=" : "") + "."];
  let baseline = null; const baselinePath = a.flags.baseline || (check ? ".dup-watch.baseline.json" : null);
  if (baselinePath && existsSync(baselinePath)) baseline = JSON.parse(readFileSync(baselinePath, "utf8"));
  const allowlist = baseline?.allowlist || [];
  const excludeTypeOnly = !!a.flags["exclude-type-only"] || baseline?.excludeTypeOnly === true;
  const exemptionsRaw = baseline?.exemptions;
  const exemptionsShapeOk = exemptionsRaw === undefined || Array.isArray(exemptionsRaw);
  const r = analyze({ roots, refs: a.refs, K, minEdge, scope: check ? "intra" : "cross", allowlist, exemptions: exemptionsShapeOk ? exemptionsRaw || [] : [], excludeTypeOnly });
  const out = a.flags.out ? resolve(a.flags.out) : null;
  if (out) {
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, "dup-watch.json"), JSON.stringify(r, null, 1) + "\n");
    writeFileSync(join(out, "dup-watch.md"), toMarkdown(r, top, !!a.flags["public-safe"]));
  }
  let fail = false; const msgs = [];
  // allowlist must shrink and not be stale
  if (baseline) {
    const live = new Set(); for (const root of roots) { const dir = resolve(root.includes("=") ? root.slice(root.indexOf("=") + 1) : root); for (const f of listFiles(dir)) live.add(f); }
    for (const al of allowlist) { const re = globToRe(typeof al === "string" ? al : al.path); if (![...live].some((p) => re.test(p))) { fail = true; msgs.push(`allowlist entry matches no file (remove it): ${typeof al === "string" ? al : al.path}`); } }
    if (typeof baseline.allowlistMax === "number" && allowlist.length > baseline.allowlistMax) { fail = true; msgs.push(`allowlist grew: ${allowlist.length} > allowlistMax ${baseline.allowlistMax} (allowlist may only shrink)`); }
  }
  if (baseline && !exemptionsShapeOk) { fail = true; msgs.push("exemptions must be an array"); }
  if (baseline && exemptionsShapeOk && Array.isArray(exemptionsRaw)) {
    if (typeof baseline.exemptionsMax === "number" && exemptionsRaw.length > baseline.exemptionsMax) { fail = true; msgs.push(`exemptions grew: ${exemptionsRaw.length} > exemptionsMax ${baseline.exemptionsMax} (exemptions may only shrink)`); }
    for (const e of r.exemptions || []) {
      const label = `exemption [${e.kind}] ${e.a} <-> ${e.b}`;
      if (e.status === "active") msgs.push(`${label}: reason: ${e.reason}${e.parityTest ? "; parity test: " + e.parityTest : ""}`);
      else { fail = true; for (const er of e.errors) msgs.push(`${label}: ${er}`); }
    }
  }
  if (check && baseline) {
    const cur = flatNumbers({ redundantLines: r.metrics.redundantLines, families: r.metrics.families, exportNamesIdentical: r.metrics.exportNamesIdentical, nearDuplicateFunctions: r.metrics.nearDuplicateFunctions, prismaSameNameModels: r.metrics.prismaSameNameModels });
    const cap = flatNumbers(baseline.caps || {});
    for (const k of Object.keys(cur)) {
      const lim = (cap[k] ?? 0) + (k.startsWith("redundantLines") ? threshold : countThreshold);
      if (cur[k] > lim) { fail = true; msgs.push(`NEW duplicates: ${k} = ${cur[k]} > cap ${cap[k] ?? 0} + threshold`); }
      else if (cur[k] < (cap[k] ?? 0)) msgs.push(`improved: ${k} = ${cur[k]} < cap ${cap[k]}; run --update-caps to lock the lower cap`);
    }
  } else if (check && !baseline) msgs.push("no baseline file: running in report-only mode (create one with --update-caps)");
  if (!check && (a.flags["baseline-full"] && existsSync(a.flags["baseline-full"]))) {
    const prev = JSON.parse(readFileSync(a.flags["baseline-full"], "utf8"));
    const mk = (x) => { const m = new Map(); for (const f of x.families) for (const mm of f.members) m.set(mm.repo + ":" + mm.path, mm.dupLines); return m; };
    const p = mk(prev), c = mk(r);
    let added = 0, grew = 0, removed = 0, shrank = 0; const newFiles = [], growFiles = [];
    for (const [k, v] of c) { if (!p.has(k)) { added += v; newFiles.push(k); } else if (v > p.get(k)) { grew += v - p.get(k); growFiles.push(k); } else if (v < p.get(k)) shrank += p.get(k) - v; }
    for (const [k, v] of p) if (!c.has(k)) removed += v;
    const diff = { newDuplicateFiles: newFiles.length, newDuplicateLines: added, grownFiles: growFiles.length, grownLines: grew, removedLines: removed, shrunkLines: shrank, newFiles: newFiles.slice(0, 50), grownFilesList: growFiles.slice(0, 50), previousTotals: prev.totals, currentTotals: r.totals };
    if (out) writeFileSync(join(out, "dup-watch.diff.json"), JSON.stringify(diff, null, 1) + "\n");
    msgs.push(`diff vs full baseline: +${added} lines in ${newFiles.length} new files, +${grew} lines grown in ${growFiles.length} files, -${removed + shrank} lines removed`);
    if (added + grew > threshold) fail = true;
  }
  if (a.flags["write-baseline-full"]) { mkdirSync(resolve(a.flags["write-baseline-full"], ".."), { recursive: true }); writeFileSync(a.flags["write-baseline-full"], JSON.stringify(r, null, 1) + "\n"); msgs.push("full baseline written (keep private)"); }
  if (a.flags["update-caps"] && baselinePath) {
    const next = publicCaps(r, baseline, allowlist, excludeTypeOnly);
    if (baseline && !a.flags["allow-raise"]) { const old = flatNumbers(baseline.caps || {}), nw = flatNumbers(next.caps); for (const k of Object.keys(nw)) if (k in old && nw[k] > old[k]) { console.error(`refusing to raise cap ${k}: ${old[k]} -> ${nw[k]} (use --allow-raise only with a reviewed reason)`); process.exit(1); } }
    writeFileSync(baselinePath, JSON.stringify(next, null, 2) + "\n"); msgs.push(`caps written to ${baselinePath}`);
  }
  console.log(`dup-watch ${a.cmd}: ${r.repos.map((x) => x.name + "(" + x.filesScanned + ")").join(", ")}`);
  console.log(`redundant lines backend=${r.metrics.redundantLines.backend} ui=${r.metrics.redundantLines.ui} ci=${r.metrics.redundantLines.ci} prisma=${r.metrics.redundantLines.prisma}; families ${r.families.length} (cross-repo ${r.crossRepoFamilies})`);
  for (const m of msgs) console.log("- " + m);
  if (fail) { console.error("dup-watch: FAIL"); process.exit(1); }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("dup-watch.mjs")) {
  try { main(); } catch (e) { console.error(e?.stack || e); process.exit(2); }
}
