import { readFileSync } from "node:fs";
import { classifyEntries, compileRules, compileGraph, unknownResult, CLASSIFIER_VERSION } from "./classify.mjs";
import { collectEntries } from "./git.mjs";
import { createHash } from "node:crypto";

/** Never throws. Any error, git failure, bad config or bad graph returns class "unknown". */
export function runImpact({ repo, base, head, rulesPath, graphPath }) {
  const stamp = (r, extra = {}) => ({ classifierVersion: CLASSIFIER_VERSION, mode: "shadow", base, head, ...extra, ...r });
  let compiled;
  try { compiled = compileRules(JSON.parse(readFileSync(rulesPath, "utf8"))); }
  catch (e) { return stamp(unknownResult("RULES_ERROR", `rules config: ${e.message}`)); }
  let graph = null;
  if (graphPath) {
    try { graph = compileGraph(JSON.parse(readFileSync(graphPath, "utf8"))); }
    catch (e) { return stamp(unknownResult("GRAPH_ERROR", `import graph: ${e.message}`)); }
  }
  let entries;
  try { entries = collectEntries(repo, base, head); }
  catch (e) { return stamp(unknownResult("GIT_ERROR", `git failed: ${String(e.stderr ?? e.message).trim().slice(0, 300)}`)); }
  const digest = createHash("sha256").update(entries.map((e) => `${e.status}:${e.path}`).sort().join("\n")).digest("hex");
  return stamp(classifyEntries(entries, compiled, graph), { filesDigest: digest });
}
