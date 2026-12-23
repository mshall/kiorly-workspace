// Pure classifier core (shadow mode). Input: file entries + compiled rules (+ optional import graph). Never touches git or the network.
// Any anomaly returns class "unknown" (= full integration). The caller must treat unknown like high.
export const CLASS_ORDER = ["no-impact", "low", "medium", "high", "unknown"]; // unknown outranks all
export const CLASSIFIER_VERSION = "impact/1";
const rank = (c) => CLASS_ORDER.indexOf(c);
const maxClass = (a, b) => (rank(b) > rank(a) ? b : a);

export class RulesError extends Error {}

/** Validate and compile a risk-rules config. Throws RulesError on any problem (caller turns it into unknown). */
export function compileRules(cfg) {
  if (cfg === null || typeof cfg !== "object" || Array.isArray(cfg)) throw new RulesError("rules config must be an object");
  if (cfg.version !== 1) throw new RulesError("rules config version must be 1");
  const maxFiles = cfg.maxFiles ?? 3000;
  if (!Number.isInteger(maxFiles) || maxFiles < 1) throw new RulesError("maxFiles must be a positive integer");
  if (!Array.isArray(cfg.rules) || cfg.rules.length === 0) throw new RulesError("rules must be a non-empty array");
  const seen = new Set();
  const rules = cfg.rules.map((r, i) => {
    if (!r || typeof r.id !== "string" || !r.id) throw new RulesError(`rules[${i}].id required`);
    if (seen.has(r.id)) throw new RulesError(`duplicate rule id ${r.id}`);
    seen.add(r.id);
    if (!["no-impact", "low", "medium", "high"].includes(r.class)) throw new RulesError(`rules[${i}].class must be no-impact, low, medium or high`);
    if (typeof r.category !== "string" || !r.category) throw new RulesError(`rules[${i}].category required`);
    try { return { id: r.id, class: r.class, category: r.category, re: new RegExp(r.regex, r.flags ?? "") }; }
    catch (e) { throw new RulesError(`rules[${i}] bad regex: ${e.message}`); }
  });
  let graphScope = null;
  if (cfg.graphScope !== undefined) {
    try { graphScope = new RegExp(cfg.graphScope); } catch (e) { throw new RulesError(`graphScope bad regex: ${e.message}`); }
  }
  return { rules, maxFiles, graphScope };
}

/** Validate an import graph: { version: 1, imports: { "a.ts": ["b.ts"] } } meaning a imports b. Throws RulesError. */
export function compileGraph(g) {
  if (!g || g.version !== 1 || typeof g.imports !== "object" || g.imports === null || Array.isArray(g.imports)) throw new RulesError("graph must be {version:1, imports:{file:[files]}}");
  if (g.complete === false) throw new RulesError("graph is marked incomplete");
  const unresolvedFiles = new Set();
  for (const u of g.unresolved ?? []) { if (!u || typeof u.file !== "string") throw new RulesError("graph.unresolved entries need a file"); unresolvedFiles.add(u.file); }
  const rootFiles = new Set([...(g.roots?.lockfiles ?? []), ...(g.roots?.generated ?? [])]);
  const importers = new Map();
  for (const [file, deps] of Object.entries(g.imports)) {
    if (!Array.isArray(deps) || deps.some((d) => typeof d !== "string")) throw new RulesError(`graph entry ${file} must be an array of strings`);
    for (const d of deps) { if (!importers.has(d)) importers.set(d, new Set()); importers.get(d).add(file); }
  }
  return { files: new Set(Object.keys(g.imports)), importers, unresolvedFiles, rootFiles };
}

const unknown = (fallback, detail, extra = {}) => ({ class: "unknown", fullIntegration: true, fallback, reasons: [{ rule: "fail-safe", class: "unknown", detail }], ...extra });

export function validPath(p) {
  if (typeof p !== "string" || !p || p.startsWith("/") || p.startsWith("./") || p.includes("\\") || /[\u0000-\u001f]/.test(p)) return false;
  return !p.split("/").some((s) => s === ".." || s === "." || s === "");
}

function ownClass(path, compiled) {
  let best = null; let hit = null;
  for (const r of compiled.rules) if (r.re.test(path)) { if (best === null || rank(r.class) > rank(best)) { best = r.class; hit = r; } }
  return hit ? { class: best, rule: hit.id, category: hit.category } : null;
}

/**
 * entries: [{status:"A|M|D|T|...", path, oldMode?, newMode?, binary?}] from `git diff --no-renames`, so a rename is a D plus an A.
 * Per file class = highest of own rules and of every transitive importer (if a graph is given). PR class = highest file class.
 */
export function classifyEntries(entries, compiled, graph = null) {
  try {
    if (!Array.isArray(entries) || entries.length === 0) return unknown("EMPTY_INPUT", "no changed files (empty or ambiguous input)", { fileCount: 0 });
    if (entries.length >= compiled.maxFiles) return unknown("TOO_MANY_FILES", `${entries.length} files, limit ${compiled.maxFiles}`, { fileCount: entries.length });
    const reasons = [];
    let pr = "no-impact";
    for (const e of entries) {
      if (!e || !validPath(e.path)) return unknown("BAD_PATH", `unusable path ${JSON.stringify(e?.path)}`, { fileCount: entries.length });
      let cls; let rule; let category; let detail;
      const own = ownClass(e.path, compiled);
      if (!own) { cls = "unknown"; rule = "no-rule"; category = "unmatched"; detail = "no rule matches this path"; }
      else { cls = own.class; rule = own.rule; category = own.category; }
      if (!["A", "M", "D"].includes(e.status)) { cls = "unknown"; rule = "status"; category = "git-status"; detail = `unsupported status ${e.status}`; }
      if (e.oldMode === "120000" || e.newMode === "120000" || e.oldMode === "160000" || e.newMode === "160000") { cls = "unknown"; rule = "symlink-or-submodule"; category = "git-mode"; detail = "symlink or submodule pointer"; }
      else if (e.status === "M" && e.oldMode && e.newMode && e.oldMode !== e.newMode) { cls = "unknown"; rule = "mode-change"; category = "git-mode"; detail = `mode ${e.oldMode} to ${e.newMode}`; }
      if (e.binary) { cls = "unknown"; rule = "binary"; category = "git-binary"; detail = "binary file"; }
      if (e.status === "D" && rank(cls) < rank("medium")) { cls = "medium"; detail = detail ?? "deletion raises the class to at least medium"; }
      if (graph) {
        if (compiled.graphScope && compiled.graphScope.test(e.path) && !graph.files.has(e.path) && e.status !== "D") { cls = "unknown"; rule = "graph-unmapped"; category = "graph"; detail = "source file missing from import graph"; }
        if (graph.unresolvedFiles?.has(e.path)) { cls = "unknown"; rule = "graph-unresolved"; category = "graph"; detail = "file has imports the graph generator could not resolve"; }
        if (graph.rootFiles?.has(e.path) && rank(cls) < rank("high")) { cls = "high"; rule = "graph-root"; category = "lockfile-or-generated"; detail = "lockfile or generated-code root"; }
        const seen = new Set([e.path]); const stack = [e.path];
        while (stack.length) {
          for (const imp of graph.importers.get(stack.pop()) ?? []) {
            if (seen.has(imp)) continue;
            seen.add(imp); stack.push(imp);
            if (graph.unresolvedFiles?.has(imp)) { cls = "unknown"; rule = "graph-unresolved"; category = "graph"; detail = `importer ${imp} has unresolved imports`; }
            const o = ownClass(imp, compiled);
            const ic = o ? o.class : "unknown";
            if (rank(ic) > rank(cls)) { cls = ic; rule = o ? o.rule : "no-rule"; category = o ? o.category : "unmatched"; detail = `imported (transitively) by ${imp}`; }
          }
        }
      }
      reasons.push({ file: e.path, status: e.status, rule, category, class: cls, ...(detail ? { detail } : {}) });
      pr = maxClass(pr, cls);
    }
    return { class: pr, fullIntegration: pr === "high" || pr === "unknown", fallback: pr === "unknown" ? "UNKNOWN_FILE_OR_STATE" : null, fileCount: entries.length, reasons };
  } catch (err) {
    return unknown("CLASSIFIER_ERROR", String(err?.message ?? err));
  }
}

export { unknown as unknownResult };
