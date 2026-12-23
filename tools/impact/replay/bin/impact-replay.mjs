#!/usr/bin/env node
// Report-only. Reads PR file lists and check runs through `gh api` (no checkout). Always exits 0 except usage (2).
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { replayRepo, renderMarkdown } from "../src/replay.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const a = process.argv.slice(2);
const opt = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : undefined; };
const repos = (opt("--repos") ?? "mshall/kiorly-marketplace,mshall/kiorly-provider-services").split(",");
if (a.includes("--help") || !/^[\w.-]+\/[\w.-]+$/.test(repos[0])) { console.error("usage: impact-replay [--repos owner/a,owner/b] [--count 30] [--prs 1,2,3 (single repo)] [--no-history] [--rules f] [--policy f] [--graph f] [--out-json f] [--out-md f]"); process.exit(2); }
const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const rulesCfg = json(opt("--rules") ?? join(here, "..", "..", "rules", "default-rules.json"));
const policyCfg = json(opt("--policy") ?? join(here, "..", "policy", "default-policy.json"));
const graphCfg = opt("--graph") ? json(opt("--graph")) : null;
const api = async (path) => JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
const all = []; let md = "";
for (const repo of repos) {
  const r = await replayRepo(api, repo, { numbers: opt("--prs") ? opt("--prs").split(",").map(Number) : undefined, count: Number(opt("--count") ?? 30), rulesCfg, policyCfg, graphCfg, history: !a.includes("--no-history") });
  all.push(r); md += renderMarkdown(repo, r.results, r.summary) + "\n";
}
const out = { tool: "impact-replay/1", mode: "report-only", graph: graphCfg ? "provided" : "none", repos: all };
if (opt("--out-json")) writeFileSync(opt("--out-json"), JSON.stringify(out, null, 2) + "\n");
if (opt("--out-md")) writeFileSync(opt("--out-md"), md); else process.stdout.write(md);
process.exit(0);
