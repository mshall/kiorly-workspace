// Import-graph generator for tools/impact. Deterministic, zero dependencies, read-only, no network.
import { readdirSync, readFileSync, lstatSync, existsSync } from "node:fs";
import { join, posix } from "node:path";
import { tokenize, extractImports, ScanError } from "./lex.mjs";

export const GENERATOR = "impact-graph/1";
const CODE_EXT = [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs"];
const RESOLVE_EXT = [".ts", ".tsx", ".mts", ".cts", ".d.ts", ".js", ".jsx", ".mjs", ".cjs"];
const JS_TO_TS = { ".js": [".ts", ".tsx"], ".jsx": [".tsx"], ".mjs": [".mts"], ".cjs": [".cts"] };
const DEFAULT_IGNORE = ["node_modules", ".git", "dist", "build", "coverage", ".next", ".turbo", "vendor", ".expo"];
const LOCKFILES = new Set(["package-lock.json", "libs.lock.json", "yarn.lock", "pnpm-lock.yaml"]);
const MAX_FILE_BYTES = 2 * 1024 * 1024;
export const DEFAULT_GENERATED = "(^|/)(generated|__generated__)/|\\.generated\\.";

export class GraphError extends Error { constructor(code, message) { super(message); this.code = code; } }
const sortedObj = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
const uniqSorted = (a) => [...new Set(a)].sort();

/** JSONC to object (comments and trailing commas), strings respected. Throws on failure. */
export function parseJsonc(text) {
  let out = ""; let i = 0; const n = text.length;
  while (i < n) {
    const c = text[i];
    if (c === '"') { let j = i + 1; while (j < n && text[j] !== '"') j += text[j] === "\\" ? 2 : 1; out += text.slice(i, j + 1); i = j + 1; }
    else if (c === "/" && text[i + 1] === "/") { while (i < n && text[i] !== "\n") i++; }
    else if (c === "/" && text[i + 1] === "*") { const e = text.indexOf("*/", i + 2); if (e < 0) throw new Error("unterminated comment"); i = e + 2; }
    else { out += c; i++; }
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, "$1"));
}

function walk(root, ignore) {
  const files = []; const symlinks = [];
  const rec = (dir) => {
    for (const name of readdirSync(join(root, dir)).sort()) {
      const rel = dir ? `${dir}/${name}` : name;
      if (ignore.has(name) || ignore.has(rel)) continue;
      const st = lstatSync(join(root, rel));
      if (st.isSymbolicLink()) symlinks.push(rel);
      else if (st.isDirectory()) rec(rel);
      else if (st.isFile()) files.push(rel);
    }
  };
  rec("");
  return { files, symlinks };
}

const globToRe = (g) => new RegExp("^" + g.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*/g, "\u0000").replace(/\*/g, "[^/]*").replace(/\u0000/g, ".*") + "$");

export function buildGraph(repo, { maxFiles = 20000, ignore = [], generatedRegex = DEFAULT_GENERATED } = {}) {
  if (!existsSync(repo)) throw new GraphError("REPO_MISSING", `repo path not found: ${repo}`);
  const ign = new Set([...DEFAULT_IGNORE, ...ignore]);
  const { files: all, symlinks } = walk(repo, ign);
  const codeFiles = all.filter((f) => CODE_EXT.some((e) => f.endsWith(e)));
  if (codeFiles.length > maxFiles) throw new GraphError("MAX_FILES", `${codeFiles.length} code files exceed --max-files ${maxFiles}`);
  const fileSet = new Set(codeFiles);
  const genRe = new RegExp(generatedRegex);
  const unresolved = [];
  const unres = (file, reason, specifier) => unresolved.push({ file, reason, ...(specifier !== undefined ? { specifier } : {}) });
  for (const s of symlinks) unres(s, "symlink-not-followed");

  // packages (nearest package.json); workspaces filter when the root declares them
  const readJson = (rel) => { try { return parseJsonc(readFileSync(join(repo, rel), "utf8")); } catch { return undefined; } };
  const pkgFiles = all.filter((f) => f === "package.json" || f.endsWith("/package.json"));
  const rootPkg = pkgFiles.includes("package.json") ? readJson("package.json") : undefined;
  let wsPatterns = rootPkg?.workspaces; if (wsPatterns && !Array.isArray(wsPatterns)) wsPatterns = wsPatterns.packages;
  const wsRes = Array.isArray(wsPatterns) ? wsPatterns.map(globToRe) : null;
  const packages = new Map(); // name -> {dir, json}
  const pkgDirs = []; // for membership
  for (const f of pkgFiles) {
    const dir = f === "package.json" ? "" : f.slice(0, -"/package.json".length);
    const json = readJson(f);
    if (json === undefined) { unres(f, "package-json-error"); continue; }
    if (dir !== "" && wsRes && !wsRes.some((re) => re.test(dir))) continue;
    if (typeof json.name === "string") packages.set(json.name, { dir, json });
    pkgDirs.push({ dir, name: typeof json.name === "string" ? json.name : `<${dir || "root"}>` });
  }
  pkgDirs.sort((a, b) => b.dir.length - a.dir.length);
  const pkgOf = (file) => (pkgDirs.find((p) => p.dir === "" || file === p.dir || file.startsWith(`${p.dir}/`)) ?? { name: "<root>" }).name;
  const pkgNames = [...packages.keys()].sort((a, b) => b.length - a.length);

  // tsconfig lookup with simple relative `extends`
  const tsCache = new Map();
  const tsconfigAt = (dir) => {
    if (tsCache.has(dir)) return tsCache.get(dir);
    const rel = dir ? `${dir}/tsconfig.json` : "tsconfig.json";
    let res = null;
    if (existsSync(join(repo, rel))) {
      res = { dir, paths: {}, baseUrl: null, error: false };
      const load = (path, depth) => {
        if (depth > 5) return;
        let cfg; try { cfg = parseJsonc(readFileSync(join(repo, path), "utf8")); } catch { res.error = true; unres(path, "tsconfig-error"); return; }
        const d = posix.dirname(path) === "." ? "" : posix.dirname(path);
        if (typeof cfg.extends === "string" && cfg.extends.startsWith(".")) {
          const ext = posix.normalize(posix.join(d, cfg.extends.endsWith(".json") ? cfg.extends : `${cfg.extends}.json`));
          if (existsSync(join(repo, ext))) load(ext, depth + 1);
        }
        const co = cfg.compilerOptions ?? {};
        if (typeof co.baseUrl === "string") res.baseUrl = posix.normalize(posix.join(d, co.baseUrl));
        if (co.paths && typeof co.paths === "object") { const base = res.baseUrl ?? d; for (const [k, v] of Object.entries(co.paths)) if (Array.isArray(v)) res.paths[k] = v.map((x) => posix.normalize(posix.join(base, x))); }
      };
      load(rel, 0);
    }
    tsCache.set(dir, res);
    return res;
  };
  const nearestTs = (file) => { let d = posix.dirname(file); d = d === "." ? "" : d; for (;;) { const c = tsconfigAt(d); if (c) return c; if (d === "") return null; d = posix.dirname(d); d = d === "." ? "" : d; } };

  for (const f of all) if (f === "tsconfig.json" || f.endsWith("/tsconfig.json")) tsconfigAt(posix.dirname(f) === "." ? "" : posix.dirname(f)); // load eagerly so a broken config is always recorded

  function resolveFile(p) {
    p = posix.normalize(p);
    if (p.startsWith("../") || p === ".." || p.startsWith("/")) return null;
    if (fileSet.has(p)) return p;
    try { if (lstatSync(join(repo, p)).isFile()) return p; } catch { /* not an exact file */ } // assets and json (css, svg, json) are edge targets, not nodes
    const ext = CODE_EXT.find((e) => p.endsWith(e));
    if (ext && JS_TO_TS[ext]) for (const t of JS_TO_TS[ext]) { const c = p.slice(0, -ext.length) + t; if (fileSet.has(c)) return c; }
    for (const e of RESOLVE_EXT) if (fileSet.has(p + e)) return p + e;
    for (const e of RESOLVE_EXT) if (fileSet.has(`${p}/index${e}`)) return `${p}/index${e}`;
    return null;
  }
  const matchAlias = (paths, spec) => {
    for (const [k, targets] of Object.entries(paths)) {
      if (k.endsWith("*")) { const pre = k.slice(0, -1); if (spec.startsWith(pre)) return { targets, rest: spec.slice(pre.length) }; }
      else if (k === spec) return { targets, rest: "" };
    }
    return null;
  };
  function resolvePackage(name, spec) {
    const pkg = packages.get(name); const sub = spec.slice(name.length).replace(/^\//, "");
    const tries = [];
    if (sub) tries.push(`${pkg.dir}/${sub}`, `${pkg.dir}/src/${sub}`);
    else {
      const j = pkg.json;
      for (const m of [j.source, j.main, j.module, typeof j.exports === "string" ? j.exports : j.exports?.["."]]) if (typeof m === "string") { tries.push(`${pkg.dir}/${m}`); tries.push(`${pkg.dir}/${m}`.replace(/\/(dist|build|lib)\//, "/src/")); }
      tries.push(`${pkg.dir}/src/index`, `${pkg.dir}/index`);
    }
    for (const t of tries) { const r = resolveFile(t.replace(/^\//, "")); if (r) return r; }
    return null;
  }

  const imports = {}; const pkgEdges = new Map(); let external = 0; let edges = 0;
  for (const f of uniqSorted(codeFiles)) {
    imports[f] = [];
    let raw;
    try { const st = lstatSync(join(repo, f)); if (st.size > MAX_FILE_BYTES) { unres(f, "too-large"); continue; } raw = readFileSync(join(repo, f), "utf8"); }
    catch { unres(f, "read-error"); continue; }
    let ex;
    try { ex = extractImports(tokenize(raw, { jsx: /\.(tsx|jsx|js|mjs|cjs)$/.test(f) })); }
    catch (e) { if (e instanceof ScanError) { unres(f, "unparseable", e.message); continue; } throw e; }
    for (const o of ex.opaque) unres(f, o.kind);
    const fromPkg = pkgOf(f); const dir = posix.dirname(f) === "." ? "" : posix.dirname(f);
    const targets = new Set();
    for (const { spec } of ex.specs) {
      if (spec.startsWith("node:")) { external++; continue; }
      if (spec.startsWith("./") || spec.startsWith("../") || spec === "." || spec === "..") {
        const r = resolveFile(posix.join(dir, spec)); if (r) targets.add(r); else unres(f, "unresolved-relative", spec); continue;
      }
      if (spec.startsWith("/")) { unres(f, "unresolved-relative", spec); continue; }
      const ts = nearestTs(f);
      const al = ts ? matchAlias(ts.paths, spec) : null;
      if (al) {
        let hit = null;
        for (const t of al.targets) { hit = resolveFile(t.includes("*") ? t.replace("*", al.rest) : t); if (hit) break; }
        if (hit) targets.add(hit); else unres(f, "unresolved-alias", spec); continue;
      }
      if (ts?.baseUrl !== null && ts?.baseUrl !== undefined) { const r = resolveFile(posix.join(ts.baseUrl, spec)); if (r) { targets.add(r); continue; } }
      const pn = pkgNames.find((p) => spec === p || spec.startsWith(`${p}/`));
      if (pn) {
        if (pn !== fromPkg) { if (!pkgEdges.has(fromPkg)) pkgEdges.set(fromPkg, new Set()); pkgEdges.get(fromPkg).add(pn); }
        const r = resolvePackage(pn, spec); if (r) targets.add(r); else unres(f, "workspace-entry-unresolved", spec); continue;
      }
      external++;
    }
    imports[f] = uniqSorted([...targets]); edges += imports[f].length;
  }

  const pkgOut = {};
  for (const [name, p] of packages) pkgOut[name] = { dir: p.dir === "" ? "." : p.dir, imports: uniqSorted([...(pkgEdges.get(name) ?? [])]) };
  const out = {
    version: 1, complete: true, generator: GENERATOR,
    imports: sortedObj(imports),
    packages: sortedObj(pkgOut),
    roots: {
      lockfiles: uniqSorted(all.filter((f) => LOCKFILES.has(posix.basename(f)))),
      generated: uniqSorted(all.filter((f) => genRe.test(f))),
    },
    unresolved: unresolved.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.reason < b.reason ? -1 : a.reason > b.reason ? 1 : (a.specifier ?? "") < (b.specifier ?? "") ? -1 : (a.specifier ?? "") > (b.specifier ?? "") ? 1 : 0)),
    stats: { files: codeFiles.length, edges, packages: packages.size, unresolved: unresolved.length, externalSpecifiers: external },
  };
  return out;
}
