// KIORLY_CLOSURE_32 S27 enterprise qualification: report-only evaluators for rows S27-R014..R072 (the rows DeepSeek has not
// started). FIXTURE tests of the evaluation rules with synthetic evidence only: no product is run, nothing is recorded as
// evidence, no ledger is touched. Rules under test: missing is not zero and not a pass; the verdict goes through the S31
// evaluateMetric (reused); thresholds come from the closure-32 catalogue (one source); lab evidence cannot establish a field
// metric; load only on an isolated candidate within approved capacity.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { loadCatalog, loadDesign, DEEPSEEK_ROWS } from "../qualification/s27/common.mjs";
import { evaluateRequiredState, evaluateStateField } from "../qualification/s27/state.mjs";
import { evaluateBudgetMetric, evaluateMeasure, metricDefinitions, nearestRank, FIELD_METRIC_IDS } from "../qualification/s27/metrics.mjs";
import { SCENARIO_ASSERTIONS, evaluateScenarioRun, parseDurationBound, designEntries } from "../qualification/s27/scenarios.mjs";
import { evaluateCrossProductInclusion, evaluateEmbeddedCoverage, evaluateIsolatedCandidate, evaluateLabFieldSeparation, evaluateLoadProfile, evaluateNoLiveLoad, evaluateSmokePlan } from "../qualification/s27/runs.mjs";
import { buildReport } from "../qualification/s27/report.mjs";
import { goodEvidence, goodScenarioRun, goodState, hostedSmoke, isolated, samples } from "./s27-qual/fixtures.ts";

const HERE = import.meta.dirname;
const catalog = loadCatalog();
const design = loadDesign();
const DEFS = Object.fromEntries(metricDefinitions(catalog).map((d: any) => [d.id, d]));
const IDS = Object.keys(SCENARIO_ASSERTIONS) as (keyof typeof SCENARIO_ASSERTIONS)[];
const S = "isolated-candidate";
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

// ------------------------------------------------------------------------------------------------ coverage and honesty
test("with no evidence the report covers exactly R014..R072 once each and nothing but the inclusion row passes", () => {
  const r = buildReport({});
  const expected = Array.from({ length: 59 }, (_, i) => `S27-R${String(i + 14).padStart(3, "0")}`);
  assert.deepEqual(Object.keys(r.rows), expected);
  for (const row of DEEPSEEK_ROWS) assert.equal(row in r.rows, false, `${row} belongs to DeepSeek`);
  const passing = Object.values(r.rows).filter((x: any) => x.status === "PASS").map((x: any) => x.row);
  assert.deepEqual(passing, ["S27-R017"]);
  assert.equal(r.counts.INSUFFICIENT_DATA, 58);
  assert.equal(r.reportOnly, true);
});

test("with a complete synthetic evidence set all 59 rows are PASS (verdict on recorded evidence only)", () => {
  const r = buildReport(goodEvidence());
  const bad = Object.values(r.rows).filter((x: any) => x.status !== "PASS");
  assert.deepEqual(bad, []);
  assert.equal(r.counts.PASS, 59);
});

test("one failing record flips only its own row", () => {
  const e: any = goodEvidence();
  e.budgets.DUPLICATE_CHARGES.failures = 1;
  const r = buildReport(e);
  const notPass = Object.values(r.rows).filter((x: any) => x.status !== "PASS").map((x: any) => `${x.row}:${x.status}`);
  assert.deepEqual(notPass, ["S27-R049:FAIL"]);
});

test("catalogue ids and row numbers line up with the evaluators (one source)", () => {
  assert.deepEqual(IDS, design.scenarios.map((s: any) => s.id));
  assert.deepEqual(metricDefinitions(catalog).map((m: any) => m.requirementRow), Array.from({ length: 10 }, (_, i) => `S27-R0${42 + i}`));
  assert.deepEqual(catalog.performanceBudgets.loadProfiles.map((p: any) => p.requirementRow), Array.from({ length: 5 }, (_, i) => `S27-R0${61 + i}`));
  assert.deepEqual(catalog.performanceBudgets.measures.map((p: any) => p.requirementRow), Array.from({ length: 5 }, (_, i) => `S27-R0${66 + i}`));
});

// ------------------------------------------------------------------------------------------------ R052-R060 state
const STATE_FIELDS = ["device", "geography", "network", "cache", "workload", "dataset", "concurrency", "measurementWindow", "sampleSize"];
test("S27-R052..R060 each of the nine state fields is required: absent, null and empty are INSUFFICIENT_DATA", () => {
  const rows = catalog.performanceBudgets.requiredState.map((f: any) => f.id);
  assert.deepEqual(rows, STATE_FIELDS);
  assert.equal(evaluateRequiredState(goodState()).status, "PASS");
  for (const f of STATE_FIELDS) {
    for (const bad of [undefined, null]) {
      const s: any = goodState();
      if (bad === undefined) delete s[f]; else s[f] = null;
      const r = evaluateRequiredState(s);
      assert.equal(r.status, "INSUFFICIENT_DATA", `${f} ${String(bad)}`);
      const row = catalog.performanceBudgets.requiredState.find((x: any) => x.id === f).requirementRow;
      assert.equal(r.perRow[row].status, "INSUFFICIENT_DATA");
      const others = Object.entries(r.perRow).filter(([k]) => k !== row).map(([, v]: any) => v.status);
      assert.ok(others.every((x) => x === "PASS"), "only the missing field is reported missing");
    }
  }
  assert.equal(evaluateRequiredState(undefined).status, "INSUFFICIENT_DATA");
});

test("state values: zero is not a stated value; malformed is FAIL, not a silent default", () => {
  assert.equal(evaluateStateField("sampleSize", 0).status, "INSUFFICIENT_DATA");
  assert.equal(evaluateStateField("concurrency", 0).status, "INSUFFICIENT_DATA");
  assert.equal(evaluateStateField("sampleSize", -3).status, "FAIL");
  assert.equal(evaluateStateField("sampleSize", 2.5).status, "FAIL");
  assert.equal(evaluateStateField("sampleSize", -1).status, "FAIL");
  assert.equal(evaluateStateField("device", "   ").status, "INSUFFICIENT_DATA");
  assert.equal(evaluateStateField("measurementWindow", { start: "2026-01-05T10:00:00Z" }).status, "INSUFFICIENT_DATA");
  assert.equal(evaluateStateField("measurementWindow", { start: "2026-01-05T11:00:00Z", end: "2026-01-05T10:00:00Z" }).status, "FAIL");
  assert.equal(evaluateStateField("measurementWindow", { start: "2026-01-05T10:00:00Z", end: "2026-01-05T10:00:00Z" }).status, "FAIL");
  assert.equal(evaluateStateField("measurementWindow", { start: "nope", end: "nope" }).status, "FAIL");
  assert.throws(() => evaluateStateField("colour", "red"), TypeError);
});

// ------------------------------------------------------------------------------------------------ R042-R046 percentiles
const PCT = [["P75_LCP", 75, 4], ["P75_INP", 75, 4], ["P75_CLS", 75, 4], ["P95_READS", 95, 20], ["P95_WRITES", 95, 20]] as const;
for (const [id, p, n] of PCT) {
  test(`${DEFS[id].requirementRow} ${id}: nearest-rank P${p} boundary against the catalogue threshold ${DEFS[id].threshold}`, () => {
    const def = DEFS[id];
    const src = FIELD_METRIC_IDS.includes(id) ? "field" : "isolated-candidate";
    const allowedOver = n - Math.ceil((p / 100) * n); // samples that may exceed the limit
    const state = { ...goodState(), sampleSize: n };
    const run = (over: number, extra: any = {}) => evaluateBudgetMetric(def, { source: src, samples: samples(def.threshold, over, n), ...extra }, state);
    assert.equal(run(0).status, "PASS");
    assert.equal(run(allowedOver).status, "PASS", "exactly at the percentile boundary still passes");
    assert.equal(run(allowedOver + 1).status, "FAIL", "one sample past the boundary fails");
    // a sample exactly at the limit counts as within it (<=)
    assert.equal(evaluateBudgetMetric(def, { source: src, samples: Array(n).fill(def.threshold) }, state).status, "PASS");
    assert.equal(evaluateBudgetMetric(def, { source: src, samples: Array(n).fill(def.threshold * 1.0001) }, state).status, "FAIL");
    // fewer samples than the declared sample size is INSUFFICIENT_DATA even when every sample is perfect
    assert.equal(evaluateBudgetMetric(def, { source: src, samples: samples(def.threshold, 0, n - 1) }, state).status, "INSUFFICIENT_DATA");
    for (const bad of [[], undefined, [NaN, ...samples(def.threshold, 0, n - 1)], [-1, ...samples(def.threshold, 0, n - 1)], ["1", ...samples(def.threshold, 0, n - 1)]]) {
      assert.equal(evaluateBudgetMetric(def, { source: src, samples: bad as any }, state).status, "INSUFFICIENT_DATA", JSON.stringify(bad));
    }
    assert.equal(evaluateBudgetMetric(def, undefined, state).status, "INSUFFICIENT_DATA");
    assert.equal(evaluateBudgetMetric(def, { source: src, samples: samples(def.threshold, 0, n), blocked: true }, state).status, "BLOCKED");
    assert.equal(evaluateBudgetMetric(def, { source: src, samples: samples(def.threshold, 0, n) }, { ...state, device: null }).status, "INSUFFICIENT_DATA", "incomplete state supports no verdict");
    assert.equal(evaluateBudgetMetric(def, { source: src, samples: samples(def.threshold, 0, n) }, undefined).status, "INSUFFICIENT_DATA");
    assert.equal(evaluateBudgetMetric(def, { samples: samples(def.threshold, 0, n) }, state).status, "INSUFFICIENT_DATA", "source must be recorded");
    assert.equal(evaluateBudgetMetric(def, { source: "rumour", samples: samples(def.threshold, 0, n) }, state).status, "INSUFFICIENT_DATA");
  });
}

test("S27-R072 lab, synthetic and simulated evidence cannot establish a field metric, whatever the value", () => {
  for (const id of FIELD_METRIC_IDS) {
    const def = DEFS[id];
    const ev = (source: string) => def.id === "MOBILE_CRASH_FREE_SESSIONS" ? { source, crashFreeSessions: 1000, sessions: 1000 } : { source, samples: samples(def.threshold, 0) };
    for (const source of ["lab", "synthetic", "simulated", "isolated-candidate"]) {
      const r = evaluateBudgetMetric(def, ev(source), goodState());
      assert.equal(r.status, "INSUFFICIENT_DATA", `${id} from ${source}`);
      assert.equal((r as any).labOnly, true);
    }
    assert.equal(evaluateBudgetMetric(def, ev("field"), goodState()).status, "PASS");
    // a lab miss is not a FAIL either: it establishes nothing
    const miss = def.id === "MOBILE_CRASH_FREE_SESSIONS" ? { source: "lab", crashFreeSessions: 1, sessions: 1000 } : { source: "lab", samples: samples(def.threshold, 20) };
    assert.equal(evaluateBudgetMetric(def, miss, goodState()).status, "INSUFFICIENT_DATA");
  }
  // API latency is an isolated-candidate (lab-class) measurement and is allowed from there
  assert.equal(evaluateBudgetMetric(DEFS.P95_READS, { source: "lab", samples: samples(300, 0) }, goodState()).status, "PASS");
});

test("the field metrics are exactly LCP, INP, CLS and crash-free sessions (S27-R072 scope)", () => {
  assert.deepEqual([...FIELD_METRIC_IDS], ["P75_LCP", "P75_INP", "P75_CLS", "MOBILE_CRASH_FREE_SESSIONS"]);
  for (const id of ["P75_LCP", "P75_INP", "P75_CLS"]) assert.equal(evaluateBudgetMetric(DEFS[id], { source: "lab", samples: samples(DEFS[id].threshold, 0) }, goodState()).status, "INSUFFICIENT_DATA", id);
});

test("percentile boundary at n=100 is exact (nearest rank): P75 needs 75 within, P95 needs 95 within", () => {
  const st = { ...goodState(), sampleSize: 100 };
  for (const [id, p] of [["P75_LCP", 75], ["P95_READS", 95]] as const) {
    const src = id === "P75_LCP" ? "field" : "lab";
    const at = (within: number) => evaluateBudgetMetric(DEFS[id], { source: src, samples: samples(DEFS[id].threshold, 100 - within, 100) }, st).status;
    assert.equal(at(p), "PASS", `${id} ${p}/100`);
    assert.equal(at(p - 1), "FAIL", `${id} ${p - 1}/100`);
  }
});

test("a changed catalogue threshold changes the verdict: the evaluator holds no copy of the numbers", () => {
  const def = { ...DEFS.P95_READS, threshold: 100 };
  assert.equal(evaluateBudgetMetric(def, { source: "lab", samples: samples(300, 0) }, goodState()).status, "FAIL");
  const unit = { ...DEFS.TENANT_ISOLATION_FAILURES, threshold: 1 };
  assert.equal(evaluateBudgetMetric(unit as any, { source: S, failures: 1, testsRun: 3 }, undefined).status, "PASS");
});

// ------------------------------------------------------------------------------------------------ R047-R051
test("S27-R047 critical journeys: 100% pass over a declared, non-zero set", () => {
  const d = DEFS.CRITICAL_JOURNEY_PASS_RATE;
  assert.equal(evaluateBudgetMetric(d, { source: S, passed: 10, total: 10 }, undefined).status, "PASS");
  assert.equal(evaluateBudgetMetric(d, { source: S, passed: 9, total: 10 }, undefined).status, "FAIL");
  assert.equal(evaluateBudgetMetric(d, { source: S, passed: 0, total: 0 }, undefined).status, "INSUFFICIENT_DATA", "no declared journeys is never a pass");
  assert.equal(evaluateBudgetMetric(d, { source: S }, undefined).status, "INSUFFICIENT_DATA");
  assert.equal(evaluateBudgetMetric(d, { passed: 10, total: 10 }, undefined).status, "INSUFFICIENT_DATA", "provenance is required");
  assert.equal(evaluateBudgetMetric(d, { source: S, passed: 10, total: 10, blocked: true }, undefined).status, "BLOCKED");
});

for (const id of ["TENANT_ISOLATION_FAILURES", "DUPLICATE_CHARGES", "CONFIRMED_RECORD_LOSS"]) {
  test(`${DEFS[id].requirementRow} ${id}: zero failures over at least one declared test; no test run is not zero`, () => {
    const d = DEFS[id];
    assert.equal(evaluateBudgetMetric(d, { source: S, failures: 0, testsRun: 4 }, undefined).status, "PASS");
    assert.equal(evaluateBudgetMetric(d, { source: S, failures: 1, testsRun: 4 }, undefined).status, "FAIL");
    assert.equal(evaluateBudgetMetric(d, { source: S, failures: 0, testsRun: 0 }, undefined).status, "INSUFFICIENT_DATA");
    assert.equal(evaluateBudgetMetric(d, { source: S, failures: 0 }, undefined).status, "INSUFFICIENT_DATA");
    assert.equal(evaluateBudgetMetric(d, { source: S, testsRun: 4 }, undefined).status, "INSUFFICIENT_DATA", "unmeasured failures are not zero failures");
    assert.equal(evaluateBudgetMetric(d, { source: S, failures: null, testsRun: 4 }, undefined).status, "INSUFFICIENT_DATA");
    assert.equal(evaluateBudgetMetric(d, { source: S, failures: 0, testsRun: 4, blocked: true }, undefined).status, "BLOCKED");
  });
}

test("S27-R051 crash-free sessions >= 99.8% needs field evidence and the declared minimum sessions", () => {
  const d = DEFS.MOBILE_CRASH_FREE_SESSIONS;
  const st = { ...goodState(), sampleSize: 1000 };
  const run = (ok: number, n: number, source = "field") => evaluateBudgetMetric(d, { source, crashFreeSessions: ok, sessions: n }, st).status;
  assert.equal(run(998, 1000), "PASS", "exactly 99.8%");
  assert.equal(run(997, 1000), "FAIL");
  assert.equal(run(1000, 999), "INSUFFICIENT_DATA", "fewer sessions than declared");
  assert.equal(run(0, 0), "INSUFFICIENT_DATA");
  assert.equal(run(1000, 1000, "lab"), "INSUFFICIENT_DATA");
  for (const [ok, n] of [[499, 500], [4990, 5000], [9980, 10000], [99800, 100000]]) assert.equal(evaluateBudgetMetric(d, { source: "field", crashFreeSessions: ok, sessions: n }, { ...st, sampleSize: 1 }).status, "PASS", `${ok}/${n}`);
});

// ------------------------------------------------------------------------------------------------ R066-R070
test("S27-R066..R070 each measure is recorded with provenance; no target is invented; missing is not zero", () => {
  const ok: any = goodEvidence().measures;
  for (const m of catalog.performanceBudgets.measures) {
    const r = evaluateMeasure(m.id, ok[m.id], m.requirementRow) as any;
    assert.equal(r.status, "PASS", m.id);
    assert.equal(r.targetDefined, false);
    assert.equal(r.kind, "measurement");
    assert.equal(evaluateMeasure(m.id, undefined, m.requirementRow).status, "INSUFFICIENT_DATA");
    assert.equal(evaluateMeasure(m.id, { ...ok[m.id], source: undefined }, m.requirementRow).status, "INSUFFICIENT_DATA", `${m.id} needs a source`);
  }
  assert.equal((evaluateMeasure("errorRate", ok.errorRate, "x") as any).value, 0.001);
  assert.equal(evaluateMeasure("errorRate", { source: "s", errors: 0, requests: 0 }, "x").status, "INSUFFICIENT_DATA", "0 requests is not a 0% error rate");
  assert.equal(evaluateMeasure("errorRate", { source: "s", errors: 5, requests: 3 }, "x").status, "FAIL");
  assert.equal((evaluateMeasure("errorRate", { source: "s", errors: 3, requests: 3 }, "x") as any).value, 1, "a 100% error rate is a recorded measurement");
  assert.equal(evaluateMeasure("errorRate", { source: "s", requests: 3 }, "x").status, "INSUFFICIENT_DATA");
  assert.equal(evaluateMeasure("saturation", { source: "s", resource: "cpu", peakUtilisation: 1.2 }, "x").status, "FAIL");
  assert.equal(evaluateMeasure("saturation", { source: "s", peakUtilisation: 0.5 }, "x").status, "INSUFFICIENT_DATA");
  assert.equal(evaluateMeasure("tailLatency", { source: "s", samples: [1, 2] }, "x").status, "INSUFFICIENT_DATA", "tail percentile must be declared");
  assert.equal(evaluateMeasure("tailLatency", { source: "s", percentile: 0, samples: [1] }, "x").status, "INSUFFICIENT_DATA");
  assert.equal(evaluateMeasure("tailLatency", { source: "s", percentile: 99, samples: [] }, "x").status, "INSUFFICIENT_DATA");
  assert.equal((evaluateMeasure("tailLatency", { source: "s", percentile: 50, samples: [10, 20, 30, 40] }, "x") as any).value, 20);
  assert.equal((evaluateMeasure("queueLag", ok.queueLag, "x") as any).value, 9);
  assert.equal(evaluateMeasure("queueLag", { source: "s", samples: [1] }, "x").status, "INSUFFICIENT_DATA");
  assert.equal(evaluateMeasure("cost", { source: "s", amount: 1, currency: "USD" }, "x").status, "INSUFFICIENT_DATA", "estimate or measured must be declared");
  assert.equal(evaluateMeasure("cost", { source: "s", amount: -1, currency: "USD", basis: "estimate" }, "x").status, "INSUFFICIENT_DATA");
  assert.throws(() => evaluateMeasure("mood", {}, "x"), TypeError);
  assert.equal(nearestRank([10, 20, 30, 40], 60), 30);
  assert.equal(nearestRank([5, 1, 3], 100), 5);
  assert.equal(nearestRank([5, 1, 3], 1), 1);
});

// ------------------------------------------------------------------------------------------------ R018-R041 scenarios
test("the oracle table covers exactly the 24 designed cases, each with at least one assertion", () => {
  assert.equal(IDS.length, 24);
  for (const id of IDS) assert.ok(SCENARIO_ASSERTIONS[id].length >= 1, id);
  assert.equal(Object.keys(designEntries(design)).length, 24);
});

for (const id of IDS) {
  test(`${design.scenarios.find((s: any) => s.id === id).requirementRow} ${id}: recorded run is judged by its own assertions, oracle, cleanup, proof and duration bound`, () => {
    const ev = (r: any) => evaluateScenarioRun(id, r, design);
    assert.equal(ev(goodScenarioRun(id)).status, "PASS");
    assert.equal(ev(undefined).status, "INSUFFICIENT_DATA", "no run is NOT_RUN, not a pass");
    assert.equal(ev(null).status, "INSUFFICIENT_DATA");
    for (const a of SCENARIO_ASSERTIONS[id]) {
      const missing: any = goodScenarioRun(id); delete missing.assertions[a];
      assert.equal(ev(missing).status, "INSUFFICIENT_DATA", `${a} missing`);
      const falsy: any = goodScenarioRun(id); falsy.assertions[a] = false;
      assert.equal(ev(falsy).status, "FAIL", `${a} false`);
      const notBool: any = goodScenarioRun(id); notBool.assertions[a] = "yes";
      assert.equal(ev(notBool).status, "INSUFFICIENT_DATA", `${a} truthy-but-not-true is not a pass`);
    }
    const mut = (fn: (r: any) => void) => { const r: any = goodScenarioRun(id); fn(r); return ev(r); };
    assert.equal(mut((r) => { r.environment = { class: "live" }; }).status, "BLOCKED");
    assert.equal(mut((r) => { r.environment = { class: "something-new" }; }).status, "BLOCKED");
    assert.equal(mut((r) => { r.environment = { class: "aws-test" }; }).status, "BLOCKED", "hosted TEST must be declared non-destructive");
    assert.equal(mut((r) => { r.environment = { class: "aws-test", nonDestructive: true }; }).status, "PASS");
    assert.equal(mut((r) => { delete r.environment; }).status, "INSUFFICIENT_DATA");
    assert.equal(mut((r) => { r.runId = " "; }).status, "INSUFFICIENT_DATA");
    assert.equal(mut((r) => { r.oracle.independent = false; }).status, "INSUFFICIENT_DATA", "a self-check is not an independent oracle");
    assert.equal(mut((r) => { r.oracle.passed = false; }).status, "FAIL");
    assert.equal(mut((r) => { delete r.oracle; }).status, "INSUFFICIENT_DATA");
    assert.equal(mut((r) => { r.cleanup.done = false; }).status, "FAIL");
    assert.equal(mut((r) => { delete r.cleanup; }).status, "INSUFFICIENT_DATA");
    assert.equal(mut((r) => { r.proof.redacted = false; }).status, "FAIL");
    assert.equal(mut((r) => { r.proof.present = false; r.proof.redacted = true; }).status, "INSUFFICIENT_DATA");
    assert.equal(mut((r) => { delete r.proof; }).status, "INSUFFICIENT_DATA");
    const bound = parseDurationBound(designEntries(design)[id].duration) as number;
    assert.equal(mut((r) => { r.durationMs = bound; }).status, "PASS", "exactly the bound is within it");
    assert.equal(mut((r) => { r.durationMs = bound + 1; }).status, "FAIL");
    assert.equal(mut((r) => { delete r.durationMs; }).status, "INSUFFICIENT_DATA");
    assert.equal(mut((r) => { r.durationMs = -1; }).status, "INSUFFICIENT_DATA");
  });
}

test("worst status wins within one run: a false assertion fails the run even when other evidence is missing", () => {
  const r: any = goodScenarioRun("Q01"); r.assertions.exactly_one_confirmation = false; delete r.cleanup;
  assert.equal(evaluateScenarioRun("Q01", r, design).status, "FAIL");
  const b: any = goodScenarioRun("Q01"); b.environment = { class: "live" }; delete b.cleanup;
  assert.equal(evaluateScenarioRun("Q01", b, design).status, "BLOCKED");
  assert.throws(() => evaluateScenarioRun("Q99", {}, design), TypeError);
  assert.throws(() => evaluateScenarioRun("Q01", "x" as any, design), TypeError);
});

test("an incomplete design makes a case INSUFFICIENT_DATA even with a perfect run", () => {
  const d = clone(design);
  d.scenarios[0].independentOracle = "";
  assert.equal(evaluateScenarioRun("Q01", goodScenarioRun("Q01"), d).status, "INSUFFICIENT_DATA");
  const d2 = clone(design); d2.scenarios = d2.scenarios.filter((s: any) => s.id !== "Q01");
  assert.equal(evaluateScenarioRun("Q01", goodScenarioRun("Q01"), d2).status, "INSUFFICIENT_DATA");
});

test("S27-R041 Q24: emulator, device and browser evidence are labelled and kept separate; all four languages are evidenced", () => {
  const ev = (fn: (r: any) => void) => { const r: any = goodScenarioRun("Q24"); fn(r); return evaluateScenarioRun("Q24", r, design); };
  assert.equal(ev(() => {}).status, "PASS");
  assert.equal(ev((r) => { r.evidence = []; }).status, "INSUFFICIENT_DATA");
  assert.equal(ev((r) => { r.evidence.push({ ref: "screenshot" }); }).status, "FAIL", "an unlabelled item fails");
  assert.equal(ev((r) => { r.evidence.push({ class: "screenshot", ref: "x" }); }).status, "FAIL");
  for (const c of ["emulator", "device", "browser"]) assert.equal(ev((r) => { r.evidence = r.evidence.filter((e: any) => e.class !== c); }).status, "INSUFFICIENT_DATA", `no ${c}`);
  for (const l of ["ar", "en", "fr", "es"]) assert.equal(ev((r) => { r.evidence.forEach((e: any) => { e.languages = e.languages.filter((x: string) => x !== l); }); }).status, "INSUFFICIENT_DATA", `no ${l}`);
  assert.equal(evaluateScenarioRun("Q23", { ...goodScenarioRun("Q23"), evidence: [] }, design).status, "PASS", "labelling is a Q24 rule only");
});

test("parseDurationBound reads the designed bounds and refuses anything else", () => {
  assert.equal(parseDurationBound("<= 30 s"), 30_000);
  assert.equal(parseDurationBound("<= 2 min"), 120_000);
  assert.equal(parseDurationBound("<= 500 ms"), 500);
  assert.equal(parseDurationBound("<= 1.5 min"), 90_000);
  assert.equal(parseDurationBound("about a minute"), null);
  assert.equal(parseDurationBound(""), null);
  for (const s of design.scenarios) assert.notEqual(parseDurationBound(s.duration), null, s.id);
});

// ------------------------------------------------------------------------------------------------ R014-R017
test("S27-R014 isolated candidate: candidate id, isolated class and isolated data are all required", () => {
  const ok = { candidateId: "c1", environment: isolated(), dataIsolated: true };
  assert.equal(evaluateIsolatedCandidate(ok).status, "PASS");
  assert.equal(evaluateIsolatedCandidate(undefined).status, "INSUFFICIENT_DATA");
  assert.equal(evaluateIsolatedCandidate({ ...ok, candidateId: "" }).status, "INSUFFICIENT_DATA");
  assert.equal(evaluateIsolatedCandidate({ ...ok, environment: undefined }).status, "INSUFFICIENT_DATA");
  assert.equal(evaluateIsolatedCandidate({ ...ok, environment: { class: "live" } }).status, "FAIL");
  assert.equal(evaluateIsolatedCandidate({ ...ok, environment: { class: "aws-test" } }).status, "FAIL");
  assert.equal(evaluateIsolatedCandidate({ ...ok, dataIsolated: undefined }).status, "INSUFFICIENT_DATA");
  assert.equal(evaluateIsolatedCandidate({ ...ok, dataIsolated: false }).status, "FAIL");
});

test("S27-R015 smoke checks on hosted TEST must be read-only", () => {
  const ok = { environment: hostedSmoke(), checks: [{ id: "a", method: "GET" }, { id: "b", method: "options" }] };
  assert.equal(evaluateSmokePlan(ok).status, "PASS");
  assert.equal(evaluateSmokePlan(undefined).status, "INSUFFICIENT_DATA");
  assert.equal(evaluateSmokePlan({ ...ok, checks: [] }).status, "INSUFFICIENT_DATA");
  assert.equal(evaluateSmokePlan({ ...ok, environment: undefined }).status, "INSUFFICIENT_DATA");
  assert.equal(evaluateSmokePlan({ ...ok, environment: { class: "live" } }).status, "BLOCKED");
  assert.equal(evaluateSmokePlan({ ...ok, environment: isolated() }).status, "BLOCKED", "smoke targets hosted TEST");
  for (const m of ["POST", "PUT", "PATCH", "DELETE"]) {
    const r: any = evaluateSmokePlan({ ...ok, checks: [...ok.checks, { id: "w", method: m }] });
    assert.equal(r.status, "FAIL", m); assert.deepEqual(r.offenders, ["w"]);
  }
  assert.equal(evaluateSmokePlan({ ...ok, checks: [{ id: "g", method: "GET", mutating: true }] }).status, "FAIL");
  assert.equal(evaluateSmokePlan({ ...ok, checks: [{ id: "x" }] }).status, "FAIL", "no method is not read-only");
});

test("S27-R016 every test embedded in sections 01-26 is inventoried and ran; a silent section is unknown, not empty", () => {
  const e: any = goodEvidence().embedded;
  assert.equal(evaluateEmbeddedCoverage(e.inventory, e.executed).status, "PASS");
  assert.equal(evaluateEmbeddedCoverage(undefined, []).status, "INSUFFICIENT_DATA");
  const last = clone(e.inventory); delete last.S26;
  assert.deepEqual((evaluateEmbeddedCoverage(last, e.executed) as any).missing, ["S26"]);
  const missing = clone(e.inventory); delete missing.S13;
  const r: any = evaluateEmbeddedCoverage(missing, e.executed);
  assert.equal(r.status, "INSUFFICIENT_DATA"); assert.deepEqual(r.missing, ["S13"]);
  assert.equal(evaluateEmbeddedCoverage(e.inventory, undefined).status, "INSUFFICIENT_DATA");
  const one = e.executed.slice(1);
  const f: any = evaluateEmbeddedCoverage(e.inventory, one);
  assert.equal(f.status, "FAIL"); assert.equal(f.denominator - f.numerator, 1);
  const allEmpty = Object.fromEntries(Array.from({ length: 26 }, (_, i) => [`S${String(i + 1).padStart(2, "0")}`, []]));
  assert.equal(evaluateEmbeddedCoverage(allEmpty, []).status, "INSUFFICIENT_DATA", "an inventory with no tests at all proves nothing");
  const extra = clone(e.inventory); extra.S27 = ["x"];
  assert.equal(evaluateEmbeddedCoverage(extra, e.executed).status, "PASS", "sections outside 01-26 are not required");
});

test("S27-R017 the suite includes Q01..Q24 (inclusion only)", () => {
  assert.equal(evaluateCrossProductInclusion(catalog, design).status, "PASS");
  const c = clone(catalog); c.scenarios = c.scenarios.filter((s: any) => s.id !== "Q17");
  const r: any = evaluateCrossProductInclusion(c, design);
  assert.equal(r.status, "FAIL"); assert.deepEqual(r.absent, ["Q17"]);
  const noOracle: any = { ...SCENARIO_ASSERTIONS }; delete noOracle.Q05;
  assert.deepEqual((evaluateCrossProductInclusion(catalog, design, noOracle) as any).absent, ["Q05"]);
  const d = clone(design); d.scenarios.pop();
  assert.deepEqual((evaluateCrossProductInclusion(catalog, d) as any).absent, ["Q24"]);
});

// ------------------------------------------------------------------------------------------------ R061-R065, R071, R072
for (const lp of catalog.performanceBudgets.loadProfiles) {
  test(`${lp.requirementRow} load profile ${lp.id}: isolated candidate, approved capacity, stated state and an outcome`, () => {
    const ok: any = (goodEvidence() as any).loadProfiles[lp.id];
    const run = (fn: (p: any) => void) => { const p = clone(ok); fn(p); return evaluateLoadProfile(lp, p, catalog); };
    assert.equal(run(() => {}).status, "PASS");
    assert.equal(evaluateLoadProfile(lp, undefined, catalog).status, "INSUFFICIENT_DATA");
    assert.equal(run((p) => { delete p.environment; }).status, "INSUFFICIENT_DATA");
    for (const cls of ["live", "aws-test", "shared-dev", "whatever"]) assert.equal(run((p) => { p.environment = { class: cls, nonDestructive: true }; }).status, "BLOCKED", `load refused on ${cls}`);
    assert.equal(run((p) => { delete p.capacity; }).status, "BLOCKED", "no approved capacity, no load");
    assert.equal(run((p) => { p.capacity.approvedBy = ""; }).status, "BLOCKED");
    assert.equal(run((p) => { p.capacity.maxVirtualUsers = 49; }).status, "BLOCKED", "over the approved capacity");
    assert.equal(run((p) => { p.capacity.maxVirtualUsers = 50; }).status, "PASS", "exactly the approved capacity");
    assert.equal(run((p) => { delete p.parameters; }).status, "INSUFFICIENT_DATA");
    assert.equal(run((p) => { p.parameters.durationSec = 0; }).status, "INSUFFICIENT_DATA");
    assert.equal(run((p) => { p.state.sampleSize = 0; }).status, "INSUFFICIENT_DATA", "incomplete state");
    assert.equal(run((p) => { delete p.outcome; }).status, "INSUFFICIENT_DATA");
    assert.equal(run((p) => { p.outcome.completed = false; }).status, "FAIL");
    assert.equal(run((p) => { p.outcome.completed = false; p.state.sampleSize = 0; }).status, "FAIL", "worst wins");
    const rec = run((p) => { p.outcome.recovered = false; }).status;
    assert.equal(rec, lp.id === "recovery" ? "FAIL" : "PASS", "only the recovery profile needs recovery");
    if (lp.id === "recovery") assert.equal(run((p) => { delete p.outcome.recovered; }).status, "INSUFFICIENT_DATA");
  });
}

test("S27-R071 no live load testing: any record outside an isolated candidate or hosted TEST, or load on hosted TEST, is BLOCKED", () => {
  const ok = [{ environment: isolated() }, { environment: hostedSmoke() }, { environment: isolated(), kind: "load" }];
  assert.equal(evaluateNoLiveLoad(ok).status, "PASS");
  assert.equal(evaluateNoLiveLoad([]).status, "INSUFFICIENT_DATA");
  assert.equal(evaluateNoLiveLoad(undefined as any).status, "INSUFFICIENT_DATA");
  for (const cls of ["live", "production", "pilot", "x"]) assert.equal(evaluateNoLiveLoad([...ok, { environment: { class: cls } }]).status, "BLOCKED", cls);
  assert.equal(evaluateNoLiveLoad([...ok, {}]).status, "BLOCKED", "an unrecorded environment is not assumed safe");
  assert.equal(evaluateNoLiveLoad([{ environment: hostedSmoke(), kind: "load" }]).status, "BLOCKED");
});

test("S27-R072 field metric claims resting on lab or simulated sources are refused", () => {
  assert.equal(evaluateLabFieldSeparation([{ id: "P75_LCP", source: "field", establishedAsField: true }]).status, "PASS");
  assert.equal(evaluateLabFieldSeparation([]).status, "INSUFFICIENT_DATA");
  const r: any = evaluateLabFieldSeparation([{ id: "P75_INP", source: "simulated", establishedAsField: true }, { id: "P75_CLS", source: "field", establishedAsField: true }]);
  assert.equal(r.status, "FAIL"); assert.deepEqual(r.offenders, ["P75_INP"]);
  assert.equal(evaluateLabFieldSeparation([{ id: "P95_READS", source: "lab", establishedAsField: false }]).status, "PASS");
  // end to end: a lab-sourced field metric never reaches the report as PASS or FAIL
  const e: any = goodEvidence(); e.budgets.P75_LCP.source = "lab";
  const rep = buildReport(e);
  assert.equal((rep.rows as any)["S27-R042"].status, "INSUFFICIENT_DATA");
  assert.equal((rep.rows as any)["S27-R072"].status, "PASS");
  const none: any = goodEvidence(); for (const id of FIELD_METRIC_IDS) delete none.budgets[id];
  assert.equal((buildReport(none).rows as any)["S27-R072"].status, "INSUFFICIENT_DATA", "no field evidence at all: the separation is unproven");
});

test("a load run on a non-isolated environment is BLOCKED end to end and flags R071", () => {
  const e: any = goodEvidence(); e.loadProfiles.peak.environment = { class: "live" };
  const rep: any = buildReport(e);
  assert.equal(rep.rows["S27-R062"].status, "BLOCKED");
  assert.equal(rep.rows["S27-R071"].status, "BLOCKED");
});

test("a load run recorded on hosted TEST is BLOCKED end to end: smoke only", () => {
  const e: any = goodEvidence(); e.loadProfiles.soak.environment = { class: "aws-test", nonDestructive: true };
  const rep: any = buildReport(e);
  assert.equal(rep.rows["S27-R064"].status, "BLOCKED");
  assert.equal(rep.rows["S27-R071"].status, "BLOCKED");
  assert.equal(rep.rows["S27-R015"].status, "PASS");
});

// ------------------------------------------------------------------------------------------------ safety of the module
test("the evaluators are report-only: no network, process, child or file-write calls in any s27 module", () => {
  const dir = join(HERE, "..", "qualification", "s27");
  const forbidden = /(child_process|node:http|node:https|node:net|node:dgram|\bfetch\(|XMLHttpRequest|writeFile|appendFile|unlinkSync|rmSync|mkdirSync|process\.env)/;
  const files = readdirSync(dir).filter((f) => f.endsWith(".mjs"));
  assert.ok(files.length >= 6);
  for (const f of files) assert.equal(forbidden.test(readFileSync(join(dir, f), "utf8")), false, f);
});

test("the s27 modules never edit closure32 inputs and import only common closure32 evaluators", () => {
  const dir = join(HERE, "..", "qualification", "s27");
  const importsOfClosure = readdirSync(dir).flatMap((f) => (readFileSync(join(dir, f), "utf8").match(/from "\.\.\/closure32\/[^"]+"/g) ?? []));
  assert.deepEqual([...new Set(importsOfClosure)], ['from "../closure32/acceptance-scorecard.mjs"']);
});
