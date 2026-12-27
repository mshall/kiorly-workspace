#!/usr/bin/env node
// KIORLY_CLOSURE_32 S27 qualification report (rows S27-R014..R072). REPORT-ONLY: reads an optional evidence JSON and the
// closure-32 catalogue, prints one status per row. With no evidence file every executable row is INSUFFICIENT_DATA (NOT_RUN):
// that is the honest state today. It writes nothing, edits no ledger, is not a required check, and PASS is a verdict on the
// recorded evidence only (never "VERIFIED"). Rows R001..R013 belong to DeepSeek and are listed, not evaluated.
//
//   node platform/qualification/s27/report.mjs [--evidence <file>] [--json]
// Exit 0 always for a readable input; 2 for unreadable input or usage. Statuses are data, not an exit code (report-only).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { DEEPSEEK_ROWS, STATUSES, isObject, loadCatalog, loadDesign } from "./common.mjs";
import { evaluateBudgetMetric, evaluateMeasure, FIELD_METRIC_IDS, metricDefinitions } from "./metrics.mjs";
import { evaluateCrossProductInclusion, evaluateEmbeddedCoverage, evaluateIsolatedCandidate, evaluateLabFieldSeparation, evaluateLoadProfile, evaluateNoLiveLoad, evaluateSmokePlan } from "./runs.mjs";
import { evaluateRequiredState } from "./state.mjs";
import { evaluateScenarioRun } from "./scenarios.mjs";

/** Build the row-by-row report. `evidence` may be {} (nothing recorded). */
export function buildReport(evidence = {}, catalog = loadCatalog(), design = loadDesign()) {
  const ev = isObject(evidence) ? evidence : {};
  const rows = {};
  const put = (row, kind, id, r) => { rows[row] = { row, kind, id, status: r.status, reason: r.reason }; };

  put("S27-R014", "run-context", "isolated-candidate", evaluateIsolatedCandidate(ev.candidate));
  put("S27-R015", "run-context", "hosted-test-smoke", evaluateSmokePlan(ev.smokePlan));
  put("S27-R016", "run-context", "embedded-tests-01-26", evaluateEmbeddedCoverage(ev.embedded?.inventory, ev.embedded?.executed));
  put("S27-R017", "run-context", "cross-product-inclusion", evaluateCrossProductInclusion(catalog, design));

  for (const s of design.scenarios) put(s.requirementRow, "scenario", s.id, evaluateScenarioRun(s.id, ev.scenarioRuns?.[s.id], design));

  const budgetResults = {};
  for (const def of metricDefinitions(catalog)) {
    const r = evaluateBudgetMetric(def, ev.budgets?.[def.id], ev.state, catalog);
    budgetResults[def.id] = r;
    put(def.requirementRow, "metric", def.id, r);
  }

  const st = evaluateRequiredState(ev.state, catalog);
  for (const [row, r] of Object.entries(st.perRow)) put(row, "required-state", r.field, r);

  for (const lp of catalog.performanceBudgets.loadProfiles) put(lp.requirementRow, "load-profile", lp.id, evaluateLoadProfile(lp, ev.loadProfiles?.[lp.id], catalog));
  for (const m of catalog.performanceBudgets.measures) put(m.requirementRow, "measure", m.id, evaluateMeasure(m.id, ev.measures?.[m.id], m.requirementRow));

  const records = [
    ...Object.values(ev.scenarioRuns ?? {}).filter(isObject),
    ...Object.values(ev.loadProfiles ?? {}).filter(isObject).map((p) => ({ ...p, kind: "load" })),
    ...(isObject(ev.smokePlan) ? [ev.smokePlan] : []),
  ];
  put("S27-R071", "prohibition", "no-live-load-testing", evaluateNoLiveLoad(records));
  const claims = FIELD_METRIC_IDS.filter((id) => ["PASS", "FAIL"].includes(budgetResults[id]?.status)).map((id) => ({ id, source: ev.budgets?.[id]?.source, establishedAsField: true }));
  put("S27-R072", "prohibition", "lab-cannot-establish-field-metrics", evaluateLabFieldSeparation(claims));

  const ordered = Object.fromEntries(Object.keys(rows).sort().map((k) => [k, rows[k]]));
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const r of Object.values(ordered)) counts[r.status] += 1;
  return { schema: "KIORLY_CLOSURE_32_S27_QUALIFICATION_REPORT", reportOnly: true, deepseekOwnedRows: DEEPSEEK_ROWS.length, rowsEvaluated: Object.keys(ordered).length, counts, rows: ordered };
}

export function renderMarkdown(report) {
  const lines = [`# S27 qualification report (report-only)`, "", `Rows evaluated: ${report.rowsEvaluated} (R014..R072); DeepSeek-owned, not evaluated: ${report.deepseekOwnedRows}.`, `Counts: ${Object.entries(report.counts).map(([k, v]) => `${k}=${v}`).join(", ")}`, "", "| Row | Kind | Id | Status | Reason |", "|---|---|---|---|---|"];
  for (const r of Object.values(report.rows)) lines.push(`| ${r.row} | ${r.kind} | ${r.id} | ${r.status} | ${String(r.reason).replace(/\|/g, "/")} |`);
  return lines.join("\n");
}

export function main(argv = process.argv.slice(2)) {
  let file = null;
  let json = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--json") json = true;
    else if (argv[i] === "--evidence") file = argv[++i];
    else { process.stderr.write(`unknown argument ${argv[i]}\n`); return 2; }
  }
  let evidence = {};
  if (file) {
    try { evidence = JSON.parse(fs.readFileSync(path.resolve(file), "utf8")); } catch (e) { process.stderr.write(`cannot read evidence: ${e.message}\n`); return 2; }
  }
  const report = buildReport(evidence);
  process.stdout.write(`${json ? JSON.stringify(report, null, 2) : renderMarkdown(report)}\n`);
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) process.exitCode = main();
