#!/usr/bin/env node
// SHADOW ONLY: prints JSON and ALWAYS exits 0. It never gates anything. Any error prints class "unknown".
import { runImpact } from "../src/impact.mjs";
import { unknownResult, CLASSIFIER_VERSION } from "../src/classify.mjs";

let out;
try {
  const a = process.argv.slice(2);
  const opt = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : undefined; };
  const repo = opt("--repo"), base = opt("--base"), head = opt("--head"), rulesPath = opt("--rules"), graphPath = opt("--graph");
  out = repo && base && head && rulesPath ? runImpact({ repo, base, head, rulesPath, graphPath })
    : { classifierVersion: CLASSIFIER_VERSION, mode: "shadow", ...unknownResult("USAGE", "usage: impact --repo <path> --base <ref> --head <ref> --rules <rules.json> [--graph <graph.json>]") };
} catch (e) {
  out = { classifierVersion: CLASSIFIER_VERSION, mode: "shadow", ...unknownResult("CLASSIFIER_ERROR", String(e?.message ?? e)) };
}
process.stdout.write(JSON.stringify(out, null, 2) + "\n");
process.exit(0);
