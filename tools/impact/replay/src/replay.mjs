// Historical replay of the impact classifier against real PR file lists and real CI outcomes. Report only, never gates.
import { classifyEntries, compileRules, compileGraph } from "../../src/classify.mjs";

export const CLASSES = ["no-impact", "low", "medium", "high", "unknown"];
const FAIL = new Set(["failure", "timed_out", "startup_failure"]);
const RAN = new Set(["success", "failure", "timed_out"]);

export function compilePolicy(p) {
  if (!p || p.version !== 1 || typeof p.integrationJobs !== "string" || !p.skippedByClass) throw new Error("bad policy");
  const skipped = {};
  for (const c of CLASSES) {
    const list = p.skippedByClass[c];
    if (!Array.isArray(list)) throw new Error(`policy.skippedByClass.${c} must be an array`);
    skipped[c] = list.map((r) => new RegExp(r));
  }
  return { integration: new RegExp(p.integrationJobs), skipped };
}

/** GitHub PR files endpoint rows -> classifier entries. A rename is a delete of the old path plus an add of the new path. */
export function entriesFromPrFiles(files, changedFiles) {
  if (!Array.isArray(files) || files.length === 0) return { error: "FILES_EMPTY" };
  if (Number.isInteger(changedFiles) && files.length !== changedFiles) return { error: "FILES_TRUNCATED" };
  const entries = [];
  for (const f of files) {
    const p = f.filename;
    switch (f.status) {
      case "added": case "copied": entries.push({ status: "A", path: p }); break;
      case "removed": entries.push({ status: "D", path: p }); break;
      case "renamed": entries.push({ status: "D", path: f.previous_filename }); entries.push({ status: "A", path: p }); break;
      case "modified":
        if ((f.changes ?? 0) === 0 && !f.patch) entries.push({ status: "T", path: p }); // mode-only or binary: not visible in the API
        else entries.push({ status: "M", path: p });
        break;
      default: entries.push({ status: "T", path: p }); // changed, unchanged, anything else: fail safe
    }
  }
  return { entries };
}

/** Latest check run per name (by id) -> {name: conclusion|"pending"} */
export function jobsFromCheckRuns(runs) {
  const latest = new Map();
  for (const r of runs ?? []) { const cur = latest.get(r.name); if (!cur || r.id > cur.id) latest.set(r.name, r); }
  return Object.fromEntries([...latest.values()].sort((a, b) => (a.name < b.name ? -1 : 1)).map((r) => [r.name, r.conclusion ?? "pending"]));
}

export function evaluatePr(pr, ci, policy, rules, graph = null) {
  const out = { number: pr.number, headSha: pr.headSha, mergedAt: pr.mergedAt ?? null };
  let cls;
  if (pr.error) cls = { class: "unknown", fullIntegration: true, fallback: pr.error, fileCount: 0 };
  else { try { cls = classifyEntries(pr.entries, rules, graph); } catch (e) { cls = { class: "unknown", fullIntegration: true, fallback: "CLASSIFIER_ERROR", fileCount: 0 }; } }
  out.class = cls.class; out.fullIntegration = cls.fullIntegration; out.fallback = cls.fallback ?? null; out.fileCount = cls.fileCount ?? 0;
  const skip = policy.skipped[cls.class];
  const wouldSkip = (n) => skip.some((re) => re.test(n));
  const finalJobs = ci?.final ?? null;
  out.ci = { state: !finalJobs || Object.keys(finalJobs).length === 0 ? "no-ci" : "ok", jobCount: finalJobs ? Object.keys(finalJobs).length : 0 };
  const intNames = finalJobs ? Object.keys(finalJobs).filter((n) => policy.integration.test(n)) : [];
  out.integration = { jobs: intNames.length, ran: intNames.filter((n) => RAN.has(finalJobs[n])).length, failed: intNames.filter((n) => FAIL.has(finalJobs[n])).length, skipped: intNames.filter((n) => finalJobs[n] === "skipped").length };
  out.selectiveSkips = finalJobs ? Object.keys(finalJobs).filter((n) => wouldSkip(n) && RAN.has(finalJobs[n])).length : 0;
  const missed = [];
  if (finalJobs) for (const [n, c] of Object.entries(finalJobs)) if (FAIL.has(c) && wouldSkip(n)) missed.push({ job: n, kind: "final-head-failure" });
  for (const h of ci?.earlier ?? []) for (const [n, c] of Object.entries(h.jobs)) if (FAIL.has(c) && wouldSkip(n)) missed.push({ job: n, kind: "earlier-head-failure", sha: h.sha.slice(0, 8) });
  out.missed = missed;
  out.earlierHeadsChecked = (ci?.earlier ?? []).length; out.earlierCapped = Boolean(ci?.earlierCapped);
  return out;
}

export function summarize(results) {
  const counts = Object.fromEntries(CLASSES.map((c) => [c, 0]));
  for (const r of results) counts[r.class]++;
  const n = results.length;
  const full = results.filter((r) => r.fullIntegration).length;
  const missedPrs = results.filter((r) => r.missed.length > 0);
  return {
    prs: n, counts, fullCount: full, fullShare: n ? Number((full / n).toFixed(3)) : null,
    noCi: results.filter((r) => r.ci.state === "no-ci").length,
    errored: results.filter((r) => /^FILES_|ERROR/.test(r.fallback ?? "")).length,
    selectiveSkipPrs: results.filter((r) => r.selectiveSkips > 0).length,
    integrationFailedPrs: results.filter((r) => r.integration.failed > 0).map((r) => r.number),
    missedPrCount: missedPrs.length,
    missedFinal: missedPrs.filter((r) => r.missed.some((m) => m.kind === "final-head-failure")).map((r) => r.number),
    missedEarlier: missedPrs.filter((r) => r.missed.some((m) => m.kind === "earlier-head-failure")).map((r) => r.number),
  };
}

export function renderMarkdown(repo, results, s) {
  const lines = [`### ${repo}`, "", `PRs ${s.prs}; full share ${s.fullShare}; MISSED PRs ${s.missedPrCount} (final head ${s.missedFinal.length}, earlier head ${s.missedEarlier.length}); no CI data ${s.noCi}; classification errors ${s.errored}.`, "",
    "| class | PRs |", "|---|---|", ...CLASSES.map((c) => `| ${c} | ${s.counts[c]} |`), "",
    "| PR | class | files | fallback | int jobs ran/failed | selective skips | MISSED |", "|---|---|---|---|---|---|---|"];
  for (const r of results) lines.push(`| #${r.number} | ${r.class} | ${r.fileCount} | ${r.fallback ?? ""} | ${r.integration.ran}/${r.integration.failed} | ${r.selectiveSkips} | ${r.missed.length ? r.missed.map((m) => `${m.kind === "final-head-failure" ? "final" : "earlier"}:${m.job}`).join("; ") : "0"} |`);
  return lines.join("\n") + "\n";
}

/**
 * api(path) -> parsed JSON (injected; real runs use gh api, tests use stubs).
 * Returns {repo, results, summary}. Never throws for a single PR: an error becomes unknown/full.
 */
export async function replayRepo(api, repo, { numbers, count = 30, rulesCfg, policyCfg, history = true, maxEarlier = 12, graphCfg = null }) {
  const rules = compileRules(rulesCfg); const policy = compilePolicy(policyCfg); const graph = graphCfg ? compileGraph(graphCfg) : null;
  let prs;
  if (numbers?.length) prs = numbers.map((n) => ({ number: n }));
  else {
    const list = await api(`repos/${repo}/pulls?state=closed&sort=updated&direction=desc&per_page=100`);
    prs = list.filter((p) => p.merged_at).sort((a, b) => (a.merged_at < b.merged_at ? 1 : -1)).slice(0, count).map((p) => ({ number: p.number }));
  }
  const results = [];
  for (const { number } of prs) {
    let pr = { number }; let ci = null;
    try {
      const meta = await api(`repos/${repo}/pulls/${number}`);
      pr.headSha = meta.head.sha; pr.mergedAt = meta.merged_at;
      let files = []; for (let page = 1; ; page++) { const f = await api(`repos/${repo}/pulls/${number}/files?per_page=100&page=${page}`); files = files.concat(f); if (f.length < 100) break; }
      Object.assign(pr, entriesFromPrFiles(files, meta.changed_files));
      const checks = async (sha) => { let runs = []; for (let page = 1; ; page++) { const r = await api(`repos/${repo}/commits/${sha}/check-runs?per_page=100&page=${page}`); runs = runs.concat(r.check_runs); if (r.check_runs.length < 100) break; } return jobsFromCheckRuns(runs); };
      ci = { final: await checks(pr.headSha), earlier: [], earlierCapped: false };
      if (history) {
        const commits = await api(`repos/${repo}/pulls/${number}/commits?per_page=100`);
        const shas = commits.map((c) => c.sha).filter((s) => s !== pr.headSha).reverse(); // newest first
        ci.earlierCapped = shas.length > maxEarlier;
        for (const sha of shas.slice(0, maxEarlier)) { const jobs = await checks(sha); if (Object.keys(jobs).length) ci.earlier.push({ sha, jobs }); }
      }
    } catch (e) { pr.error = pr.error ?? "API_ERROR"; pr.apiError = String(e.message).slice(0, 120); ci = null; }
    results.push(evaluatePr(pr, ci, policy, rules, graph));
  }
  return { repo, results, summary: summarize(results) };
}
