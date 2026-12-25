// KIORLY_CLOSURE_32 S02 existential risk register: one parametrised synthetic drill harness for the ten threshold-breach
// scenarios (S02-R014..R023). It also proves: every risk is tied to a measurable signal (R012), a missing measurement is
// never read as zero (R013), who receives the internal test alert (R024), what changes on a breach (R025), how it clears
// (R026) and that nothing can page a real destination (R027). Synthetic data only; nothing here appoints an owner or
// proves an instrumented signal: the signals are NOT wired in any product, so these are FIXTURE tests of the rules.
import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { RISKS, RISK_BY_ID, OWNER_ROLE, type RiskId } from "./s02-risk/catalogue.ts";
import * as ev from "./s02-risk/evaluators.ts";
import { EVALUATORS } from "./s02-risk/evaluators.ts";
import { RiskRegister, runDrill } from "./s02-risk/harness.ts";
import { RealPagingRefused, TestSink } from "./s02-risk/sink.ts";
import { DRILLS, NOW_XR08 } from "./s02-risk/fixtures.ts";

const HERE = import.meta.dirname;
const MODULE_DIR = join(HERE, "s02-risk");
const REGISTER_DOC = join(HERE, "..", "..", "_docs", "closure-32", "deliverables", "S02_EXISTENTIAL_RISK_REGISTER_2026-12-17.md");
const IDS = RISKS.map((r) => r.id);
const HOUR = 3_600_000;
const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);

// ---------------------------------------------------------------- R001-R011 and R012: the ten owned risks and signals
test("S02-R012 ten risks, each tied to one measurable signal, source, threshold and minimum sample", () => {
  assert.equal(RISKS.length, 10);
  assert.deepEqual(IDS, ["XR-01", "XR-02", "XR-03", "XR-04", "XR-05", "XR-06", "XR-07", "XR-08", "XR-09", "XR-10"]);
  assert.equal(new Set(RISKS.map((r) => r.signalId)).size, 10, "one distinct signal per risk");
  for (const r of RISKS) {
    for (const f of ["name", "signalId", "dataSource", "threshold", "ownedRow", "drillRow"] as const) assert.ok(r[f].length > 0, `${r.id}.${f}`);
    assert.ok(r.minSample >= 1, `${r.id} minSample`);
    assert.ok(r.effects.length >= 2, `${r.id} declares what changes on a breach`);
    assert.ok(r.alertRecipients.length >= 2 && r.alertRecipients[0] === OWNER_ROLE, `${r.id} alert goes to the owner role first`);
    assert.equal(typeof EVALUATORS[r.id], "function", `${r.id} has an evaluator`);
  }
});

test("S02-R001 register document carries all nine fields for each of the ten risks and never claims an appointed owner it does not have", () => {
  const doc = readFileSync(REGISTER_DOC, "utf8");
  const fields = ["Accountable owner", "Probability (estimate)", "Impact (estimate)", "Leading signal", "Trigger threshold (proposed)", "Prevention", "Detection", "Contingency", "Residual exposure after controls (estimate)", "Validation test"];
  for (const r of RISKS) {
    const start = doc.indexOf(`### ${r.id} `);
    assert.ok(start >= 0, `${r.id} section`);
    const next = doc.indexOf("\n### XR-", start + 1);
    const section = doc.slice(start, next < 0 ? doc.length : next);
    for (const f of fields) {
      const m = section.match(new RegExp(`\\| \\*\\*${f.replace(/[()]/g, "\\$&")}\\*\\* \\| ([^\\n]*)`));
      assert.ok(m && (m[1] as string).trim().length > 10, `${r.id} field ${f} is non-empty`);
    }
    assert.ok(section.includes(`\`${r.signalId}\``), `${r.id} document names the signal ${r.signalId}`);
    assert.ok(section.includes(r.ownedRow) && section.includes(r.drillRow), `${r.id} maps to ${r.ownedRow} and ${r.drillRow}`);
    const owner = (section.match(/\| \*\*Accountable owner\*\* \| ([^\n]*)/) as RegExpMatchArray)[1] as string;
    // honest ownership: the register may say TO BE APPOINTED; it must not carry a person without that being a recorded decision
    assert.ok(/TO BE APPOINTED/.test(owner), `${r.id} owner is shown as unappointed until a human accepts`);
    assert.equal(r.owner, "TO_BE_APPOINTED");
  }
});

// ---------------------------------------------------------------- per-risk threshold behaviour (boundaries, triggers)
test("XR-01 activation: below 80% breaches, exactly 80% is OK, under 20 accounts is insufficient, a non-wedge flag trips the gate", () => {
  const cohort = (n: number, act: number) => ({ accounts: range(n).map((i) => ({ id: `syn-${i}`, activatedWithin30d: i <= act })), nonWedgeFlagsOn: 0, wedgeGatePassed: false });
  assert.equal(ev.evalXr01(cohort(25, 9)).state, "BREACHED");
  assert.equal(ev.evalXr01(cohort(25, 19)).state, "BREACHED"); // 76%
  assert.deepEqual([ev.evalXr01(cohort(25, 20)).state, ev.evalXr01(cohort(25, 20)).value], ["OK", 0.8]);
  assert.equal(ev.evalXr01(cohort(19, 0)).state, "INSUFFICIENT_DATA");
  assert.equal(ev.evalXr01({ ...cohort(25, 25), nonWedgeFlagsOn: 1 }).state, "BREACHED");
  assert.equal(ev.evalXr01({ ...cohort(25, 25), nonWedgeFlagsOn: 1, wedgeGatePassed: true }).state, "OK");
});

test("XR-02 task abandonment: above 20% breaches, exactly 20% is OK, under 50 starts is insufficient", () => {
  const t = (starts: number, abandoned: number) => ({ tasks: [{ task: "x", starts, abandoned }] });
  assert.equal(ev.evalXr02(t(60, 18)).state, "BREACHED");
  assert.equal(ev.evalXr02(t(50, 10)).state, "OK"); // exactly 20%
  assert.equal(ev.evalXr02(t(50, 11)).state, "BREACHED");
  assert.equal(ev.evalXr02(t(49, 49)).state, "INSUFFICIENT_DATA");
  assert.equal(ev.evalXr02({ tasks: [{ task: "small", starts: 10, abandoned: 10 }, { task: "big", starts: 100, abandoned: 5 }] }).state, "OK");
});

test("XR-03 contribution margin: two negative months breach, one does not, zero margin is not negative, feed and tenant minimums hold the signal", () => {
  const m = (month: string, rev: number, cost: number, tenants = 12) => ({ month, payingTenants: tenants, revenueMinor: rev, variableCostMinor: cost });
  const base = { feedConnected: true };
  assert.equal(ev.evalXr03({ ...base, months: [m("a", 100, 150), m("b", 100, 150)] }).state, "BREACHED");
  assert.equal(ev.evalXr03({ ...base, months: [m("a", 200, 150), m("b", 100, 150)] }).state, "OK");
  assert.equal(ev.evalXr03({ ...base, months: [m("a", 100, 150), m("b", 150, 150)] }).state, "OK");
  assert.equal(ev.evalXr03({ ...base, months: [m("a", 100, 150), m("b", 100, 150, 4)] }).state, "INSUFFICIENT_DATA");
  assert.equal(ev.evalXr03({ feedConnected: false, months: [m("a", 100, 150), m("b", 100, 150)] }).state, "INSUFFICIENT_DATA");
  assert.equal(ev.evalXr03({ ...base, months: [m("b", 100, 150)] }).state, "INSUFFICIENT_DATA");
});

test("XR-04 support hours: both months above 2.0 h per tenant breach, exactly 2.0 is OK, unlogged time is no measurement", () => {
  const mo = (min: number | null, tenants = 6) => ({ month: "m", supportMinutes: min, activeTenants: tenants });
  assert.equal(ev.evalXr04({ months: [mo(18 * 60), mo(15 * 60)] }).state, "BREACHED");
  assert.equal(ev.evalXr04({ months: [mo(12 * 60), mo(12 * 60)] }).state, "OK"); // exactly 2.0
  assert.equal(ev.evalXr04({ months: [mo(18 * 60), mo(6 * 60)] }).state, "OK");
  assert.equal(ev.evalXr04({ months: [mo(null), mo(null)] }).state, "NO_MEASUREMENT");
  assert.equal(ev.evalXr04({ months: [mo(999 * 60, 4), mo(999 * 60, 4)] }).state, "INSUFFICIENT_DATA");
});

test("XR-05 daily dependence: four weeks below either floor, or retention under 85%, breach; under 10 tenants is insufficient", () => {
  const wk = (days: number, ev10: number) => ({ medianActiveDays: days, repeatEventsPerTenant: ev10 });
  const src = (weeks: ReturnType<typeof wk>[], tenants = 10, d30: number | null = 0.9) => ({ activatedTenants: tenants, weeks, d30Retention: d30 });
  assert.equal(ev.evalXr05(src(range(4).map(() => wk(2, 3)))).state, "BREACHED");
  assert.equal(ev.evalXr05(src(range(4).map(() => wk(5, 9)))).state, "BREACHED"); // events floor only
  assert.equal(ev.evalXr05(src(range(4).map(() => wk(2, 20)))).state, "BREACHED"); // days floor only
  assert.equal(ev.evalXr05(src([wk(2, 3), wk(2, 3), wk(2, 3), wk(3, 10)])).state, "OK"); // 4th week exactly at both floors
  assert.equal(ev.evalXr05(src(range(4).map(() => wk(5, 12)), 10, 0.849)).state, "BREACHED");
  assert.equal(ev.evalXr05(src(range(4).map(() => wk(5, 12)), 10, 0.85)).state, "OK");
  assert.equal(ev.evalXr05(src(range(4).map(() => wk(2, 3)), 9)).state, "INSUFFICIENT_DATA");
  assert.equal(ev.evalXr05(src(range(3).map(() => wk(2, 3)))).state, "INSUFFICIENT_DATA");
});

test("XR-06 migration exceptions: above 2% breaches, exactly 2% is OK, a cutover discrepancy breaches at any size, under 100 records is insufficient", () => {
  const job = (rec: number, unres: number, disc = 0, phase: "dry-run" | "cutover" = "dry-run") => ({ jobs: [{ id: "syn-mig", sourceRecords: rec, unresolved: unres, unexplainedDiscrepancies: disc, phase }] });
  assert.equal(ev.evalXr06(job(1000, 45)).state, "BREACHED");
  assert.equal(ev.evalXr06(job(1000, 20)).state, "OK"); // exactly 2%
  assert.equal(ev.evalXr06(job(1000, 21)).state, "BREACHED");
  assert.equal(ev.evalXr06(job(50, 40)).state, "INSUFFICIENT_DATA");
  assert.equal(ev.evalXr06(job(50, 0, 1, "cutover")).state, "BREACHED");
  assert.equal(ev.evalXr06(job(1000, 0, 1, "dry-run")).state, "OK"); // a discrepancy only trips the gate at cutover
});

test("XR-07 quality: one product above 0.5% breaches, exactly 0.5% is OK, under 1,000 operations is insufficient", () => {
  const p = (ops: number, fail: number, name = "syn-p") => ({ products: [{ name, operations: ops, failures: fail }] });
  assert.equal(ev.evalXr07(p(2000, 24)).state, "BREACHED");
  assert.equal(ev.evalXr07(p(2000, 10)).state, "OK"); // exactly 0.5%
  assert.equal(ev.evalXr07(p(2000, 11)).state, "BREACHED");
  assert.equal(ev.evalXr07(p(999, 999)).state, "INSUFFICIENT_DATA");
  assert.equal(ev.evalXr07({ products: [{ name: "a", operations: 2000, failures: 1 }, { name: "b", operations: 10, failures: 10 }] }).state, "OK");
});

test("XR-08 harm: Sev-1 open over 24 h, a duplicate charge, a ledger imbalance, or three Sev-2 in 30 days breach; missing channel is never green", () => {
  const inc = (severity: 1 | 2, ageH: number, resolved = false) => ({ id: "syn", severity, detectedAtMs: NOW_XR08 - ageH * HOUR, resolvedAtMs: resolved ? NOW_XR08 : null });
  const s = (incidents: ReturnType<typeof inc>[], dup = 0, imb = 0) => ({ incidents, confirmedDuplicateCharges: dup, unexplainedLedgerImbalances: imb, nowMs: NOW_XR08 });
  assert.equal(ev.evalXr08(s([inc(1, 25)])).state, "BREACHED");
  assert.equal(ev.evalXr08(s([inc(1, 24)])).state, "OK"); // exactly 24 h is not more than 24 h
  assert.equal(ev.evalXr08(s([inc(1, 100, true)])).state, "OK");
  assert.equal(ev.evalXr08(s([], 1)).state, "BREACHED");
  assert.equal(ev.evalXr08(s([], 0, 1)).state, "BREACHED");
  assert.equal(ev.evalXr08(s([inc(2, 10), inc(2, 20), inc(2, 30 * 24)])).state, "BREACHED");
  assert.equal(ev.evalXr08(s([inc(2, 10), inc(2, 20), inc(2, 30 * 24 + 1)])).state, "OK");
  assert.equal(ev.evalXr08(null).state, "NO_MEASUREMENT");
});

test("XR-09 referral completion: two quarters below 30% breach, exactly 30% is OK, under 20 invitations is insufficient", () => {
  const q = (inv: number, done: number) => ({ quarter: "q", invitations: inv, completed: done });
  assert.equal(ev.evalXr09({ quarters: [q(40, 8), q(40, 8)] }).state, "BREACHED");
  assert.equal(ev.evalXr09({ quarters: [q(40, 8), q(40, 12)] }).state, "OK"); // exactly 30%
  assert.equal(ev.evalXr09({ quarters: [q(40, 20), q(40, 8)] }).state, "OK");
  assert.equal(ev.evalXr09({ quarters: [q(40, 8), q(19, 0)] }).state, "INSUFFICIENT_DATA");
});

test("XR-10 agent dependence: each of the three triggers breaches on its own; exactly 10% is OK; under 20 changes is insufficient", () => {
  const chg = (n: number, failed: number, o: { safety?: number; approver?: string | null } = {}) => range(n).map((i) => ({ id: `syn-chg-${i}`, failed: i <= failed, safetyPath: i === o.safety, humanApprover: o.approver === undefined ? "syn-reviewer-001" : o.approver }));
  assert.equal(ev.evalXr10({ changes: chg(40, 6), ownerCoverage: 1 }).state, "BREACHED");
  assert.equal(ev.evalXr10({ changes: chg(40, 4), ownerCoverage: 1 }).state, "OK"); // exactly 10%
  assert.equal(ev.evalXr10({ changes: chg(40, 0, { safety: 7, approver: null }), ownerCoverage: 1 }).state, "BREACHED");
  assert.equal(ev.evalXr10({ changes: chg(40, 0), ownerCoverage: 0.99 }).state, "BREACHED");
  assert.equal(ev.evalXr10({ changes: chg(19, 19), ownerCoverage: 1 }).state, "INSUFFICIENT_DATA");
  assert.equal(ev.evalXr10({ changes: chg(5, 0, { safety: 2, approver: null }), ownerCoverage: 1 }).state, "BREACHED"); // approver rule needs no minimum sample
});

test("minimum samples are inclusive: a sample exactly at the minimum is measured, one below is insufficient (all ten risks)", () => {
  const acc = (n: number) => ({ accounts: range(n).map((i) => ({ id: `syn-${i}`, activatedWithin30d: false })), nonWedgeFlagsOn: 0, wedgeGatePassed: true });
  assert.equal(ev.evalXr01(acc(20)).state, "BREACHED");
  assert.equal(ev.evalXr01(acc(19)).state, "INSUFFICIENT_DATA");
  const job = (n: number) => ({ jobs: [{ id: "syn-mig", sourceRecords: n, unresolved: Math.ceil(n * 0.03), unexplainedDiscrepancies: 0, phase: "dry-run" as const }] });
  assert.equal(ev.evalXr06(job(100)).state, "BREACHED");
  assert.equal(ev.evalXr06(job(99)).state, "INSUFFICIENT_DATA");
  const prod = (n: number) => ({ products: [{ name: "syn-p", operations: n, failures: Math.ceil(n * 0.006) }] });
  assert.equal(ev.evalXr07(prod(1000)).state, "BREACHED");
  assert.equal(ev.evalXr07(prod(999)).state, "INSUFFICIENT_DATA");
  const mo = (t: number) => ({ month: "m", supportMinutes: 600 * t, activeTenants: t });
  assert.equal(ev.evalXr04({ months: [mo(5), mo(5)] }).state, "BREACHED");
  assert.equal(ev.evalXr04({ months: [mo(5), mo(4)] }).state, "INSUFFICIENT_DATA");
  const pay = (t: number) => ({ month: "m", payingTenants: t, revenueMinor: 1, variableCostMinor: 2 });
  assert.equal(ev.evalXr03({ feedConnected: true, months: [pay(5), pay(5)] }).state, "BREACHED");
  assert.equal(ev.evalXr03({ feedConnected: true, months: [pay(5), pay(4)] }).state, "INSUFFICIENT_DATA");
  const wk = range(4).map(() => ({ medianActiveDays: 1, repeatEventsPerTenant: 1 }));
  assert.equal(ev.evalXr05({ activatedTenants: 10, weeks: wk, d30Retention: null }).state, "BREACHED");
  assert.equal(ev.evalXr05({ activatedTenants: 9, weeks: wk, d30Retention: null }).state, "INSUFFICIENT_DATA");
  const q = (n: number) => ({ quarter: "q", invitations: n, completed: 0 });
  assert.equal(ev.evalXr09({ quarters: [q(20), q(20)] }).state, "BREACHED");
  assert.equal(ev.evalXr09({ quarters: [q(20), q(19)] }).state, "INSUFFICIENT_DATA");
  const chg = (n: number) => ({ changes: range(n).map((i) => ({ id: `syn-${i}`, failed: true, safetyPath: false, humanApprover: "syn-reviewer-001" })), ownerCoverage: 1 });
  assert.equal(ev.evalXr10(chg(20)).state, "BREACHED");
  assert.equal(ev.evalXr10(chg(19)).state, "INSUFFICIENT_DATA");
  const t = (n: number) => ({ tasks: [{ task: "t", starts: n, abandoned: n }] });
  assert.equal(ev.evalXr02(t(50)).state, "BREACHED");
  assert.equal(ev.evalXr02(t(49)).state, "INSUFFICIENT_DATA");
});

// ---------------------------------------------------------------- R013: missing measurement is not zero
const EMPTY_SOURCES: Record<RiskId, unknown[]> = {
  "XR-01": [null, undefined, { accounts: [], nonWedgeFlagsOn: 0, wedgeGatePassed: false }],
  "XR-02": [null, { tasks: [] }, { tasks: [{ task: "t", starts: 0, abandoned: 0 }] }],
  "XR-03": [null, { feedConnected: true, months: [] }, { feedConnected: false, months: [{ month: "m", payingTenants: 0, revenueMinor: 0, variableCostMinor: 0 }, { month: "n", payingTenants: 0, revenueMinor: 0, variableCostMinor: 0 }] }],
  "XR-04": [null, { months: [] }, { months: [{ month: "m", supportMinutes: null, activeTenants: 0 }, { month: "n", supportMinutes: null, activeTenants: 0 }] }],
  "XR-05": [null, { activatedTenants: 0, weeks: [], d30Retention: null }, { activatedTenants: 0, weeks: range(4).map(() => ({ medianActiveDays: 0, repeatEventsPerTenant: 0 })), d30Retention: null }],
  "XR-06": [null, { jobs: [] }, { jobs: [{ id: "j", sourceRecords: 0, unresolved: 0, unexplainedDiscrepancies: 0, phase: "dry-run" }] }],
  "XR-07": [null, { products: [] }, { products: [{ name: "p", operations: 0, failures: 0 }] }],
  "XR-08": [null, undefined],
  "XR-09": [null, { quarters: [] }, { quarters: [{ quarter: "a", invitations: 0, completed: 0 }, { quarter: "b", invitations: 0, completed: 0 }] }],
  "XR-10": [null, { changes: [], ownerCoverage: null }],
};

test("S02-R013 empty, null and zero-denominator sources are NO_MEASUREMENT or INSUFFICIENT_DATA with a null value, never OK, never numeric zero", () => {
  for (const id of IDS) {
    for (const source of EMPTY_SOURCES[id]) {
      const out = (EVALUATORS[id] as (s: unknown) => ev.Evaluation)(source);
      assert.ok(out.state === "NO_MEASUREMENT" || out.state === "INSUFFICIENT_DATA", `${id}: ${JSON.stringify(source)} gave ${out.state}`);
      assert.equal(out.value, null, `${id} must not report a value for a missing measurement`);
      assert.notEqual(out.value, 0);
    }
  }
});

test("S02-R013 a fresh register shows every risk as NO_MEASUREMENT and a missing observation never turns a status green or clears a breach", () => {
  const reg = new RiskRegister(new TestSink());
  for (const id of IDS) assert.equal(reg.status.get(id), "NO_MEASUREMENT");
  for (const id of IDS) {
    reg.observe(id, null, { runId: "r", at: "t" });
    assert.equal(reg.status.get(id), "NO_MEASUREMENT", `${id} stays unmeasured`);
  }
  // a breached risk stays breached when the data disappears
  const sink = new TestSink();
  const r2 = new RiskRegister(sink);
  r2.observe("XR-02", DRILLS["XR-02"].breach, { runId: "r", at: "t0" });
  r2.observe("XR-02", null, { runId: "r", at: "t1" });
  r2.observe("XR-02", { tasks: [] }, { runId: "r", at: "t2" });
  assert.equal(r2.status.get("XR-02"), "BREACHED");
});

test("S02-R013 the expansion gate is HELD, never OPEN, while its signal is missing or insufficient", () => {
  const reg = new RiskRegister(new TestSink());
  reg.observe("XR-01", null, { runId: "r", at: "t" });
  assert.equal(reg.synthetic["syn.expansion_gate"], "HELD");
  const reg2 = new RiskRegister(new TestSink());
  reg2.observe("XR-01", { accounts: range(5).map((i) => ({ id: `${i}`, activatedWithin30d: true })), nonWedgeFlagsOn: 0, wedgeGatePassed: false }, { runId: "r", at: "t" });
  assert.equal(reg2.status.get("XR-01"), "INSUFFICIENT_DATA");
  assert.equal(reg2.synthetic["syn.expansion_gate"], "HELD");
});

// ---------------------------------------------------------------- R014-R023: one parametrised drill per risk
for (const def of RISKS) {
  test(`${def.drillRow} drill ${def.id} ${def.name}: breach, alert to the internal sink, state change, then a guarded clear`, () => {
    const d = DRILLS[def.id];
    const sink = new TestSink();
    const reg = new RiskRegister(sink);
    const before = { ...reg.synthetic };
    // breach
    const e1 = reg.observe(def.id, d.breach, { runId: `run-${def.id}`, at: "T0" });
    assert.equal(e1.state, "BREACHED", e1.reason);
    assert.equal(reg.status.get(def.id), "BREACHED");
    // R024: exactly one alert, to the declared roles, synthetic, on the internal sink
    assert.equal(sink.alerts().length, 1);
    const alert = sink.alerts()[0] as ReturnType<TestSink["alerts"]>[number];
    assert.deepEqual(alert.recipients, def.alertRecipients);
    assert.equal(alert.recipients[0], OWNER_ROLE);
    assert.ok(alert.recipients.every((r) => /^role:[a-z0-9-]+@test\.invalid$/.test(r)));
    assert.equal(alert.synthetic, true);
    // R025: every declared effect changed from normal to breached, only inside syn.*
    for (const e of def.effects) {
      assert.equal(before[e.key], e.normal, `${e.key} starts normal`);
      assert.equal(reg.synthetic[e.key], e.breached, `${e.key} changed`);
    }
    assert.ok(Object.keys(reg.synthetic).every((k) => k.startsWith("syn.")));
    const breachRec = reg.evidence.find((r) => r.kind === "breach");
    assert.ok(breachRec && breachRec.runId === `run-${def.id}` && breachRec.threshold === def.threshold && breachRec.reason.length > 0);
    // a repeated breaching observation does not page again
    reg.observe(def.id, d.breach, { runId: `run-${def.id}`, at: "T0b" });
    assert.equal(sink.alerts().length, 1);
    // R026: a recovered signal alone does not clear; acknowledging before recovery is refused
    assert.throws(() => reg.acknowledge(def.id, OWNER_ROLE, { runId: "x", at: "Tx" }), /has not recovered/);
    const e2 = reg.observe(def.id, d.recovery, { runId: `run-${def.id}`, at: "T1" });
    assert.equal(e2.state, "OK", e2.reason);
    assert.equal(reg.status.get(def.id), "BREACHED", "recovery alone does not clear");
    for (const e of def.effects) assert.equal(reg.synthetic[e.key], e.breached, `${e.key} still in effect before acknowledgement`);
    reg.acknowledge(def.id, OWNER_ROLE, { runId: `run-${def.id}`, at: "T2" });
    assert.equal(reg.status.get(def.id), "RESOLVED");
    for (const e of def.effects) assert.equal(reg.synthetic[e.key], e.normal, `${e.key} restored`);
    const clear = reg.evidence.find((r) => r.kind === "clear");
    assert.ok(clear && clear.acknowledgedBy === OWNER_ROLE && clear.reason.includes("recovered"));
    assert.equal(sink.alerts().length, 1, "clearing sends no further alert");
  });
}

test("S02-R014..R023 the ten drills run through the single runDrill entry point with the expected status path", () => {
  for (const id of IDS) {
    const { result } = runDrill(id, DRILLS[id].breach, DRILLS[id].recovery, new TestSink());
    assert.deepEqual([result.statusAfterBreach, result.statusAfterRecoveryObserved, result.statusAfterAck], ["BREACHED", "BREACHED", "RESOLVED"], id);
  }
});

test("S02-R026 a breach that never recovers cannot be acknowledged away, and a risk that was never breached cannot be cleared", () => {
  const reg = new RiskRegister(new TestSink());
  assert.throws(() => reg.acknowledge("XR-03", OWNER_ROLE, { runId: "r", at: "t" }), /not in breach/);
  reg.observe("XR-03", DRILLS["XR-03"].breach, { runId: "r", at: "t0" });
  assert.throws(() => reg.acknowledge("XR-03", OWNER_ROLE, { runId: "r", at: "t1" }), /has not recovered/);
  // a recovery that is only INSUFFICIENT_DATA is not a recovery
  reg.observe("XR-03", { feedConnected: false, months: [] }, { runId: "r", at: "t2" });
  assert.throws(() => reg.acknowledge("XR-03", OWNER_ROLE, { runId: "r", at: "t3" }), /has not recovered/);
});

test("XR-10 and XR-08 drills trip on the independent triggers, not only the headline one", () => {
  const sink = new TestSink();
  const reg = new RiskRegister(sink);
  // XR-10: 2 failures in 40 (5%) is inside the threshold, but the safety-path change without an approver still breaches
  const changes = range(40).map((i) => ({ id: `syn-chg-${i}`, failed: i <= 2, safetyPath: i === 40, humanApprover: i === 40 ? null : "syn-reviewer-001" }));
  assert.equal(reg.observe("XR-10", { changes, ownerCoverage: 1 }, { runId: "r", at: "t" }).state, "BREACHED");
  assert.equal(reg.synthetic["syn.agent_deploy_freeze"], true);
  // XR-08: a confirmed duplicate charge on the fake PSP breaches immediately (no 24 h wait)
  assert.equal(reg.observe("XR-08", { incidents: [], confirmedDuplicateCharges: 1, unexplainedLedgerImbalances: 0, nowMs: NOW_XR08 }, { runId: "r", at: "t" }).state, "BREACHED");
  assert.equal(reg.synthetic["syn.incident_state"], "ESCALATED");
  assert.equal(reg.synthetic["syn.affected_feature_flag"], "OFF");
});

// ---------------------------------------------------------------- R027: no real paging
test("S02-R027 the sink refuses every destination that is not an internal test role and records nothing for it", () => {
  const bad = ["oncall@example.com", "+201000000000", "arn:aws:sns:eu-west-1:000000000000:topic", "https://hooks.example.com/x", "role:s02-risk-owner@example.com", "role:S02@test.invalid", "role:@test.invalid", "x role:s02-risk-owner@test.invalid", "role:a@test.invalid\nrole:b@example.com", ""];
  for (const r of bad) {
    const sink = new TestSink();
    assert.throws(() => sink.emit({ runId: "r", risk: "XR-01", recipients: [OWNER_ROLE, r], subject: "s", synthetic: true }), RealPagingRefused, JSON.stringify(r));
    assert.equal(sink.lines().length, 0, `nothing recorded for ${JSON.stringify(r)}`);
  }
  assert.throws(() => new TestSink().emit({ runId: "r", risk: "XR-01", recipients: [], subject: "s", synthetic: true }), RealPagingRefused);
  const good = new TestSink();
  good.emit({ runId: "r", risk: "XR-01", recipients: [OWNER_ROLE], subject: "s", synthetic: true });
  assert.equal(good.lines().length, 1);
  assert.equal(good.name, "s02-test-sink.log");
});

test("S02-R027 the register refuses to write outside the synthetic namespace", () => {
  const sink = new TestSink();
  const reg = new RiskRegister(sink);
  const def = RISK_BY_ID.get("XR-02");
  assert.ok(def);
  const original = def.effects[0] as { key: string };
  const saved = original.key;
  try {
    (original as { key: string }).key = "production.flag"; // an attacker-edited catalogue entry must be refused
    assert.throws(() => reg.observe("XR-02", DRILLS["XR-02"].breach, { runId: "r", at: "t" }), /outside the synthetic namespace/);
  } finally {
    original.key = saved;
  }
});

test("S02-R027 running all ten full drills makes zero network, DNS, process or fetch calls", async () => {
  const calls: string[] = [];
  const fail = (name: string) => () => { calls.push(name); throw new Error(`unexpected ${name}`); };
  const m = [
    mock.method(http, "request", fail("http.request")),
    mock.method(https, "request", fail("https.request")),
    mock.method(net, "connect", fail("net.connect")),
    mock.method(net.Socket.prototype, "connect", fail("socket.connect")),
    mock.method(globalThis, "fetch", fail("fetch")),
  ];
  try {
    const sink = new TestSink();
    for (const id of IDS) runDrill(id, DRILLS[id].breach, DRILLS[id].recovery, sink);
    assert.equal(sink.alerts().length, 10);
    assert.deepEqual(calls, []);
    for (const a of sink.alerts()) assert.ok(a.recipients.every((r) => r.endsWith("@test.invalid")));
  } finally {
    for (const x of m) x.mock.restore();
  }
});

test("S02-R027 the harness modules import nothing that can reach a network, a process, a cloud SDK or a messaging provider", () => {
  const forbidden = /(?:from|import)\s*\(?\s*["'](?:node:)?(?:http|https|http2|net|tls|dgram|dns|child_process|worker_threads|cluster|fs|fs\/promises|os)["']|@aws-sdk|nodemailer|twilio|firebase|@sentry|axios|node-fetch|undici|\bfetch\s*\(|XMLHttpRequest|WebSocket|process\.env|\beval\s*\(|new Function/;
  const files = readdirSync(MODULE_DIR).filter((f) => f.endsWith(".ts"));
  assert.deepEqual(files.sort(), ["catalogue.ts", "evaluators.ts", "fixtures.ts", "harness.ts", "sink.ts"]);
  for (const f of files) {
    const src = readFileSync(join(MODULE_DIR, f), "utf8").replace(/\/\/.*$/gm, "");
    assert.ok(!forbidden.test(src), `${f} must stay free of network/process/cloud access`);
  }
});

test("S02 fixtures are synthetic: every identifier is syn-* or INC-SYN-*, no contact details", () => {
  const text = JSON.stringify(DRILLS);
  assert.ok(!/@[a-z0-9-]+\.[a-z]{2,}/i.test(text), "no email-like value");
  assert.ok(!/\+\d{8,}/.test(text), "no phone-like value");
  const ids = [...text.matchAll(/"(?:id|name)":"([^"]+)"/g)].map((m) => m[1] as string);
  assert.ok(ids.length > 50);
  for (const v of ids) assert.ok(/^(syn-|INC-SYN-)/.test(v), `identifier ${v} is synthetic`);
});
