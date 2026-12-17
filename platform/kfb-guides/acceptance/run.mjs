#!/usr/bin/env node
// Acceptance runner: gates G01-G24 per (product x locale x surface), evidence JSON per cell, coverage report, markdown summary, CI exit code.
//   node acceptance/run.mjs --bundle <dir> [--bundle <dir2>] --out <dir> [--strict] [--locales ar,en,fr,es] [--surfaces web,ios,android]
//        [--registry f.json] [--contexts f.json] [--routes f.json] [--capture-config f.json] [--allowed-host h]
// Exit: 1 on any FAIL, on a failed coverage gate, and (with --strict) on any UNVERIFIED. Evidence files are written even on failure.
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadBundle, cellView, LOCALES } from "../src/bundle.mjs";
import { coverageReport } from "../src/coverage.mjs";
import { validateCoverage, PRODUCTS } from "../src/validate.mjs";
import { GATES } from "./gates.mjs";

const rj = (p) => JSON.parse(readFileSync(p, "utf8"));

export async function runAcceptance({ bundles, outDir, strict = false, locales = LOCALES, surfaces, opts = {}, generatedAt }) {
  const loaded = bundles.map(loadBundle);
  const cov = coverageReport(loaded.filter((b) => b.inventory), { generatedAt });
  const cells = [];
  for (const b of loaded) {
    const shipped = PRODUCTS.find((p) => p.product === b.product)?.devices ?? [];
    for (const locale of locales) for (const surface of (surfaces ?? shipped)) {
      const c = { b, product: b.product, locale, surface, view: cellView(b, locale, surface), opts };
      const gates = GATES.map((g) => { try { return { id: g.id, title: g.title, ...g.run(c) }; } catch (e) { return { id: g.id, title: g.title, status: "FAIL", detail: `gate crashed: ${e.message}`, evidence: [] }; } });
      const n = (s) => gates.filter((x) => x.status === s).length;
      cells.push({ product: b.product, locale, surface, generatedAt: cov.generatedAt, summary: { pass: n("PASS"), fail: n("FAIL"), unverified: n("UNVERIFIED"), na: n("NA") }, gates });
    }
  }
  const fails = cells.flatMap((c) => c.gates.filter((g) => g.status === "FAIL").map((g) => `${c.product}/${c.locale}/${c.surface} ${g.id}`));
  const unver = cells.flatMap((c) => c.gates.filter((g) => g.status === "UNVERIFIED").map((g) => `${c.product}/${c.locale}/${c.surface} ${g.id}`));
  const covIssues = validateCoverage(cov);
  const passed = fails.length === 0 && cov.gate.passed && covIssues.length === 0 && (!strict || unver.length === 0);
  const report = { schemaVersion: 1, generatedAt: cov.generatedAt, strict, passed, failedGates: fails, unverifiedGates: unver, coverageGate: cov.gate, cells: cells.map((c) => ({ product: c.product, locale: c.locale, surface: c.surface, ...c.summary })) };
  if (outDir) {
    mkdirSync(outDir, { recursive: true });
    for (const c of cells) { const d = join(outDir, c.product, c.locale); mkdirSync(d, { recursive: true }); writeFileSync(join(d, `${c.surface}.json`), JSON.stringify(c, null, 2) + "\n"); }
    writeFileSync(join(outDir, "coverage.json"), JSON.stringify(cov, null, 2) + "\n");
    writeFileSync(join(outDir, "acceptance-report.json"), JSON.stringify(report, null, 2) + "\n");
    writeFileSync(join(outDir, "ACCEPTANCE_REPORT.md"), markdown(report, cov, cells));
  }
  return { report, coverage: cov, cells };
}

function markdown(report, cov, cells) {
  const L = [`# KFB acceptance report`, "", `Generated ${report.generatedAt}. Result: **${report.passed ? "PASS" : "FAIL"}**${report.strict ? " (strict)" : ""}.`, "", "## Coverage (denominator from product inventory)", "", "| product | locale | surface | denominator | covered | failed | blocked | justified N/A | missing |", "|---|---|---|---|---|---|---|---|---|"];
  for (const c of cov.cells) L.push(`| ${c.product} | ${c.locale} | ${c.surface} | ${c.denominator} | ${c.covered} | ${c.failed} | ${c.blocked} | ${c.justifiedNA} | ${c.missing} |`);
  L.push("", "## Gates per surface", "", "| product | locale | surface | pass | fail | unverified | n/a |", "|---|---|---|---|---|---|---|");
  for (const c of cells) L.push(`| ${c.product} | ${c.locale} | ${c.surface} | ${c.summary.pass} | ${c.summary.fail} | ${c.summary.unverified} | ${c.summary.na} |`);
  if (report.failedGates.length) L.push("", "## Failed gates", "", ...report.failedGates.slice(0, 200).map((x) => `- ${x}`));
  if (report.unverifiedGates.length) L.push("", "## Unverified gates (input not supplied)", "", ...[...new Set(report.unverifiedGates.map((x) => x.split(" ").pop()))].map((x) => `- ${x}`));
  return L.join("\n") + "\n";
}

async function main() {
  const a = process.argv.slice(2); const bundles = []; const o = {};
  for (let i = 0; i < a.length; i++) { const k = a[i]; if (k === "--bundle") bundles.push(resolve(a[++i])); else if (k === "--strict") o.strict = true; else if (k.startsWith("--")) o[k.slice(2)] = a[++i]; }
  if (!bundles.length || !o.out) { console.error("usage: run.mjs --bundle <dir>... --out <dir> [--strict] [--locales a,b] [--surfaces web,ios] [--registry f] [--contexts f] [--routes f] [--capture-config f] [--allowed-host h]"); process.exit(2); }
  const opts = {};
  if (o.registry) opts.registry = rj(o.registry); if (o.contexts) opts.contexts = rj(o.contexts); if (o.routes) opts.routes = rj(o.routes); if (o["allowed-host"]) opts.allowedHosts = [o["allowed-host"]];
  if (o["capture-config"]) {
    const { loadConfig } = await import("../capture/src/cli.mjs"); const { computeSourceHashes, detectDrift } = await import("../capture/src/drift.mjs");
    const cfg = loadConfig(o["capture-config"]); opts.drift = detectDrift(loadBundle(bundles[0]).records, computeSourceHashes(cfg.sources ?? {}, cfg.sourceRoot));
  }
  const r = await runAcceptance({ bundles, outDir: resolve(o.out), strict: !!o.strict, locales: o.locales?.split(","), surfaces: o.surfaces?.split(","), opts });
  console.log(`acceptance ${r.report.passed ? "PASS" : "FAIL"}: ${r.report.failedGates.length} failed gate(s), ${r.report.unverifiedGates.length} unverified, coverage gate ${r.coverage.gate.passed ? "PASS" : "FAIL"} (denominator ${r.coverage.totals.denominator}, covered ${r.coverage.totals.covered})`);
  for (const f of r.report.failedGates.slice(0, 40)) console.log(`  FAIL ${f}`);
  process.exit(r.report.passed ? 0 : 1);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
