#!/usr/bin/env node
// One-command regeneration of the traceability registries after a kiorly-contracts release (npm run regen:traceability).
//
// Why: workspace CI (rule R7) compares the committed registries with the LIVE kiorly-contracts main index, so every contracts
// release that adds events turns `fitness` red on every workspace PR until the registries are regenerated. This script is the exact,
// reproducible driver: every product repo stays at the commit already recorded in engine-registry.json `_audit.commits`
// (no unrelated product drift enters the ratchets), only kiorex-contracts moves to its origin/main, and the audit date stays pinned.
//
//   node platform/traceability/regen.mjs [--repos-root <dir>] [--contracts <ref>] [--bump id=ref ...] [--no-fetch] [--keep]
//
//   --repos-root  directory holding the nested product checkouts (default: TRACE_REPOS_ROOT, else the workspace root; from a git
//                 worktree pass the main workspace checkout, the product repos are nested checkouts a worktree does not contain)
//   --contracts   ref of kiorex-contracts to audit (default origin/main)
//   --bump        move another repo too (id=ref), only when a check demands it
// Afterwards: add the new events to curated/event-owners.mjs (owner engine), curated/readiness.mjs (EVENT_DISPOSITIONS) and
// fitness-baseline.json (R5, only while no emitter exists), rerun this script, then `node platform/traceability/check.mjs`
// and `cd platform && node --test test/traceability.test.ts`. Never hand-edit a generated registry.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, lstatSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const ws = resolve(here, "../..");
const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const reposRoot = resolve(opt("--repos-root") ?? process.env.TRACE_REPOS_ROOT ?? ws);
const contractsRef = opt("--contracts") ?? "origin/main";
const bumps = argv.flatMap((a, i) => (argv[i - 1] === "--bump" ? [a] : []));
const contractsDir = join(reposRoot, "kiorex-contracts");
if (!existsSync(contractsDir)) { console.error(`regen: ${contractsDir} not found (use --repos-root <dir of the nested product checkouts>)`); process.exit(2); }

const sh = (cmd, args, env = {}, cwd = ws) => execFileSync(cmd, args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "inherit", "inherit"] });
if (!argv.includes("--no-fetch")) sh("git", ["-C", contractsDir, "fetch", "--quiet", "origin"]);

const auditDate = JSON.parse(readFileSync(join(here, "engine-registry.json"), "utf8"))._audit.auditDate; // pinned: stays what the registries already say
const tmp = mkdtempSync(join(tmpdir(), "trace-regen-"));
const snap = join(tmp, "snap");
const base = { TRACE_REPOS_ROOT: reposRoot, TRACE_AUDIT_DATE: auditDate };
const tsApi = join(ws, "tools/ts-api/node_modules/typescript");
if (!process.env.TS_MODULE && existsSync(tsApi)) base.TS_MODULE = tsApi;
if (!process.env.TS_MODULE && !base.TS_MODULE) { console.error("regen: TypeScript 6 compiler API missing: run `npm ci --ignore-scripts` in tools/ts-api (or set TS_MODULE)"); process.exit(2); }
const link = join(ws, "kiorex-contracts"); // gitignored; lets check.mjs read the same contracts index the snapshot used (live R2/R7)
let madeLink = false;
try {
  const snapEnv = { ...base }; delete snapEnv.TRACE_SNAPSHOT;
  sh("node", [join(here, "snapshot.mjs"), snap, "--pinned", "--use", `kiorex-contracts=${contractsRef}`, ...bumps.flatMap((b) => ["--use", b])], { ...snapEnv, TRACE_SNAPSHOT: "" });
  for (const s of ["scan-events", "scan-routes", "scan-adoption", "scan-packages", "scan-tests", "scan-inbound", "build", "render-handbook"]) sh("node", [join(here, `${s}.mjs`)], { ...base, TRACE_SNAPSHOT: snap });
  if (!existsSync(link) && !(() => { try { return lstatSync(link); } catch { return false; } })()) { symlinkSync(join(snap, "kiorex-contracts"), link); madeLink = true; }
  if (existsSync(link)) sh("node", [join(here, "check.mjs")], { ...base, TRACE_SNAPSHOT: snap });
} finally {
  if (madeLink) unlinkSync(link);
  if (!argv.includes("--keep")) rmSync(tmp, { recursive: true, force: true });
}
