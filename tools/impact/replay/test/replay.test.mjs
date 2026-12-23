import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { entriesFromPrFiles, jobsFromCheckRuns, replayRepo, summarize, renderMarkdown, compilePolicy } from "../src/replay.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const rulesCfg = JSON.parse(readFileSync(join(here, "..", "..", "rules", "default-rules.json"), "utf8"));
const policyCfg = JSON.parse(readFileSync(join(here, "..", "policy", "default-policy.json"), "utf8"));

// A fake GitHub: PRs keyed by number
function fakeApi(prs) {
  const calls = [];
  const api = async (path) => {
    calls.push(path);
    let m;
    if ((m = /pulls\?state=closed/.exec(path))) return Object.entries(prs).map(([n, p]) => ({ number: Number(n), merged_at: p.mergedAt ?? null }));
    if ((m = /pulls\/(\d+)\/files/.exec(path))) { const p = prs[m[1]]; if (p.apiFail) throw new Error("boom"); return p.files; }
    if ((m = /pulls\/(\d+)\/commits/.exec(path))) return (prs[m[1]].commits ?? []).map((sha) => ({ sha }));
    if ((m = /pulls\/(\d+)$/.exec(path))) { const p = prs[m[1]]; return { head: { sha: p.head }, merged_at: p.mergedAt ?? null, changed_files: p.changedFiles ?? p.files?.length }; }
    if ((m = /commits\/(\w+)\/check-runs/.exec(path))) { const runs = Object.values(prs).flatMap((p) => p.checks?.[m[1]] ?? []); return { check_runs: runs }; }
    throw new Error(`unexpected ${path}`);
  };
  return { api, calls };
}
const file = (filename, status = "modified", extra = {}) => ({ filename, status, changes: 3, patch: "@@", ...extra });
const run = (id, name, conclusion) => ({ id, name, conclusion });
const replay = (prs, opts = {}) => replayRepo(fakeApi(prs).api, "o/r", { rulesCfg, policyCfg, ...opts });

test("entriesFromPrFiles expands renames to both paths", () => {
  const { entries } = entriesFromPrFiles([file("docs/new.md", "renamed", { previous_filename: "apps/api/prisma/migrations/1/migration.sql" })], 1);
  assert.deepEqual(entries, [{ status: "D", path: "apps/api/prisma/migrations/1/migration.sql" }, { status: "A", path: "docs/new.md" }]);
});
test("truncated, empty, mode-only and odd statuses fail safe", () => {
  assert.equal(entriesFromPrFiles([file("a.md")], 5).error, "FILES_TRUNCATED");
  assert.equal(entriesFromPrFiles([], 0).error, "FILES_EMPTY");
  assert.equal(entriesFromPrFiles([{ filename: "a.md", status: "modified", changes: 0 }], 1).entries[0].status, "T");
  assert.equal(entriesFromPrFiles([file("a.md", "changed")], 1).entries[0].status, "T");
});
test("jobsFromCheckRuns keeps the latest run per name", () => {
  assert.deepEqual(jobsFromCheckRuns([run(1, "x", "failure"), run(2, "x", "success"), { id: 3, name: "y", conclusion: null }]), { x: "success", y: "pending" });
});
test("policy validation", () => { assert.throws(() => compilePolicy({})); assert.throws(() => compilePolicy({ ...policyCfg, skippedByClass: { ...policyCfg.skippedByClass, low: "x" } })); });

const green = (sha) => ({ [sha]: [run(1, "unit", "success"), run(2, "api-integration (1)", "success"), run(3, "two-service shard 1/10", "success")] });

test("docs PR with green CI: class no-impact, selective run skips jobs, nothing missed", async () => {
  const r = await replay({ 1: { head: "h1", mergedAt: "2026-12-01T00:00:00Z", files: [file("docs/x.md")], checks: green("h1") } });
  assert.equal(r.results[0].class, "no-impact"); assert.equal(r.results[0].selectiveSkips, 2); assert.deepEqual(r.results[0].missed, []); assert.equal(r.summary.missedPrCount, 0);
});
test("MISSED: a low/no-impact PR whose two-service shard failed on the final head", async () => {
  const r = await replay({ 2: { head: "h2", mergedAt: "2026-12-01T00:00:00Z", files: [file("docs/x.md")], checks: { h2: [run(1, "two-service shard 3/10", "failure")] } } });
  assert.equal(r.summary.missedPrCount, 1); assert.deepEqual(r.summary.missedFinal, [2]); assert.equal(r.results[0].missed[0].kind, "final-head-failure");
});
test("MISSED (earlier head): failure on an earlier head of a skippable job is reported separately", async () => {
  const r = await replay({ 3: { head: "h3", mergedAt: "2026-12-01T00:00:00Z", files: [file("apps/web/src/a.css")], commits: ["e1", "h3"], checks: { h3: [run(1, "api-integration (1)", "success")], e1: [run(2, "api-integration (1)", "failure")] } } });
  assert.deepEqual(r.summary.missedEarlier, [3]); assert.deepEqual(r.summary.missedFinal, []);
});
test("high-risk PR with a failed integration job is NOT missed (nothing skipped)", async () => {
  const r = await replay({ 4: { head: "h4", mergedAt: "2026-12-01T00:00:00Z", files: [file("apps/api/src/pay/a.ts")], checks: { h4: [run(1, "two-service shard 1/10", "failure")] } } });
  assert.equal(r.results[0].class, "high"); assert.equal(r.summary.missedPrCount, 0); assert.deepEqual(r.summary.integrationFailedPrs, [4]);
});
test("medium class skips only the full two-service suite", async () => {
  const r = await replay({ 5: { head: "h5", mergedAt: "2026-12-01T00:00:00Z", files: [file("apps/api/src/widgets/leaf.ts")], checks: { h5: [run(1, "api-integration (1)", "failure"), run(2, "two-service shard 2/10", "failure")] } } });
  assert.equal(r.results[0].class, "medium"); assert.equal(r.results[0].missed.length, 1); assert.equal(r.results[0].missed[0].job, "two-service shard 2/10");
});
test("errors count as unknown/full: API failure, truncated list, empty list", async () => {
  const r = await replay({
    6: { head: "h6", mergedAt: "2026-12-01T00:00:00Z", files: [], apiFail: true },
    7: { head: "h7", mergedAt: "2026-12-02T00:00:00Z", files: [file("a.md")], changedFiles: 9, checks: green("h7") },
    8: { head: "h8", mergedAt: "2026-12-03T00:00:00Z", files: [], changedFiles: 0, checks: green("h8") },
  });
  for (const x of r.results) { assert.equal(x.class, "unknown"); assert.equal(x.fullIntegration, true); }
  assert.equal(r.summary.fullShare, 1); assert.equal(r.summary.errored, 3);
  assert.equal(r.results.find((x) => x.number === 7).fallback, "FILES_TRUNCATED");
});
test("no CI data is reported, never counted as missed", async () => {
  const r = await replay({ 9: { head: "h9", mergedAt: "2026-12-01T00:00:00Z", files: [file("docs/x.md")] } });
  assert.equal(r.summary.noCi, 1); assert.equal(r.summary.missedPrCount, 0);
});
test("default selection is the newest merged PRs, unmerged ignored, count honoured", async () => {
  const mk = (n, d, merged = true) => ({ head: `h${n}`, mergedAt: merged ? `2026-12-${d}T00:00:00Z` : null, files: [file("docs/x.md")], checks: green(`h${n}`) });
  const r = await replay({ 10: mk(10, "01"), 11: mk(11, "05"), 12: mk(12, "03", false), 13: mk(13, "04") }, { count: 2 });
  assert.deepEqual(r.results.map((x) => x.number), [11, 13]);
});
test("history can be disabled (no commits calls)", async () => {
  const f = fakeApi({ 14: { head: "h14", mergedAt: "2026-12-01T00:00:00Z", files: [file("docs/x.md")], checks: green("h14") } });
  await replayRepo(f.api, "o/r", { rulesCfg, policyCfg, history: false });
  assert.ok(!f.calls.some((c) => /\/commits\?/.test(c)));
});
test("summary shares and markdown are deterministic", async () => {
  const prs = { 1: { head: "h1", mergedAt: "2026-12-01T00:00:00Z", files: [file("docs/x.md")], checks: green("h1") }, 2: { head: "h2", mergedAt: "2026-12-02T00:00:00Z", files: [file("apps/api/src/pay/a.ts")], checks: green("h2") } };
  const a = await replay(prs); const b = await replay(prs);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  assert.equal(a.summary.fullShare, 0.5); assert.equal(a.summary.counts.high, 1);
  const md = renderMarkdown("o/r", a.results, a.summary);
  assert.match(md, /MISSED PRs 0/); assert.match(md, /\| #1 \| no-impact/);
});
test("CLI usage exits 2 and does not call the network", () => {
  assert.equal(spawnSync("node", [join(here, "..", "bin", "impact-replay.mjs"), "--help"], { encoding: "utf8" }).status, 2);
});
