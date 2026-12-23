#!/usr/bin/env node
// Writes the import-graph JSON consumed by tools/impact (--graph). Exit 0 ok, 3 guard tripped/failed (no file written).
import { writeFileSync } from "node:fs";
import { buildGraph, GraphError, DEFAULT_GENERATED } from "../src/graph.mjs";

const a = process.argv.slice(2);
const opt = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : undefined; };
const repo = opt("--repo"); const outPath = opt("--out");
if (!repo || !outPath) { console.error("usage: impact-graph --repo <path> --out <graph.json> [--max-files N] [--ignore a,b] [--generated-regex RE]"); process.exit(2); }
try {
  const t0 = process.hrtime.bigint();
  const g = buildGraph(repo, { maxFiles: opt("--max-files") ? Number(opt("--max-files")) : undefined, ignore: opt("--ignore") ? opt("--ignore").split(",") : [], generatedRegex: opt("--generated-regex") ?? DEFAULT_GENERATED });
  const secs = Number(process.hrtime.bigint() - t0) / 1e9;
  writeFileSync(outPath, JSON.stringify(g, null, 2) + "\n");
  console.error(`impact-graph: ${g.stats.files} files, ${g.stats.edges} edges, ${g.stats.unresolved} unresolved, ${secs.toFixed(2)}s, ${(g.stats.files / secs).toFixed(0)} files/s`);
} catch (e) {
  console.error(`impact-graph: FAILED [${e instanceof GraphError ? e.code : "ERROR"}] ${e.message}`);
  process.exit(3);
}
