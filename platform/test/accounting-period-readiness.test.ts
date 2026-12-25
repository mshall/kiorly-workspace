// U1: readiness catalogue and evaluators. Acceptance A-13 (no silent close, pure), A-9 (drift reported by the right check, pure), A-4 (exception maker-checker).
import test from "node:test";
import assert from "node:assert/strict";
import {
  acceptException, checkDef, evaluateReadiness, READINESS_CATALOGUE, READINESS_CHECK_IDS, readinessFingerprint, type AcceptedException, type ReadinessCheckId, type ReadinessFact, type ReadinessInput,
} from "../engines/accounting-period-readiness.ts";
import { prepareClose, type CloseCheckId } from "../engines/financial-close.ts";

const NOW = Date.parse("2026-07-10T09:00:00Z");
const clean = (cur = "EGP"): ReadinessFact[] => READINESS_CATALOGUE.filter((d) => d.severity === "BLOCKER").map((d) => ({ check: d.id, currency: cur, count: 0, valueMinor: 0 }));
const input = (facts: ReadinessFact[], over: Partial<ReadinessInput> = {}): ReadinessInput => ({
  periodKind: "MONTH", periodLabel: "FY2026-P06", facts, policy: { materialityMinorByCurrency: { EGP: 10_000 }, exceptableChecks: [], blockingWarnChecks: [] }, preparerId: "prep1", nowMs: NOW, ...over,
});
const withFact = (check: ReadinessCheckId, count: number, valueMinor: number, cur = "EGP"): ReadinessFact[] => [...clean(cur).filter((f) => f.check !== check), { check, currency: cur, count, valueMinor }];
const ex = (check: ReadinessCheckId, over: Partial<AcceptedException> = {}): AcceptedException => ({ check, currency: "EGP", amountMinor: 50_000, justification: "timing difference, cleared next week", acceptedBy: { id: "appr1", role: "FINANCE_MANAGER" }, expiresAtMs: NOW + 86_400_000, ...over });

test("catalogue: every id has exactly one definition; ids that prepareClose knows are flagged; the two never-exceptable checks are fixed", () => {
  assert.equal(READINESS_CATALOGUE.length, READINESS_CHECK_IDS.length); assert.equal(new Set(READINESS_CATALOGUE.map((d) => d.id)).size, READINESS_CHECK_IDS.length);
  const pc = new Set(READINESS_CATALOGUE.filter((d) => d.fromPrepareClose).map((d) => d.id));
  assert.deepEqual([...pc].sort(), ["CASH_DIFFERENCE", "INVENTORY_MISMATCH", "MISSING_COST_RECORDS", "MISSING_INVOICES", "MIXED_CURRENCY", "OPEN_PAYABLES", "OPEN_RECEIVABLES", "PENDING_ADJUSTMENTS", "UNRECONCILED_PAYMENTS", "UNRESOLVED_REFUNDS"]);
  assert.deepEqual(READINESS_CATALOGUE.filter((d) => d.neverExceptable).map((d) => d.id).sort(), ["AMEND_WITHOUT_HISTORY", "MIXED_CURRENCY"]);
  assert.equal(checkDef("DOCUMENT_SEQUENCE_GAPS")?.severity, "WARN"); assert.equal(checkDef("OPEN_RECEIVABLES")?.severity, "INFO");
});

test("A-13: a clean period can be finalised; the report is deterministic and carries the input fingerprint", () => {
  const r = evaluateReadiness(input(clean())); assert.equal(r.canFinalise, true); assert.equal(r.reason, "NONE"); assert.equal(r.blockers.length, 0); assert.equal(r.notEvaluated.length, 0);
  assert.deepEqual(r, evaluateReadiness(input(clean()))); assert.match(r.inputFingerprint, /^[0-9a-f]{64}$/);
});

test("A-13/A-9: every ALWAYS-blocking check blocks on a single item even far below materiality; each is reported by its own check id", () => {
  for (const d of READINESS_CATALOGUE.filter((x) => x.blocking === "ALWAYS")) {
    const r = evaluateReadiness(input(withFact(d.id, 1, 1)));
    assert.equal(r.canFinalise, false, d.id); assert.equal(r.reason, "UNRESOLVED_BLOCKERS"); assert.deepEqual(r.blockers.map((b) => b.check), [d.id]);
  }
});

test("A-13: IF_MATERIAL checks block at or above materiality, pass below it, and an unvalued item (value 0, count above 0) is material", () => {
  for (const d of READINESS_CATALOGUE.filter((x) => x.blocking === "IF_MATERIAL")) {
    assert.equal(evaluateReadiness(input(withFact(d.id, 3, 9_999))).canFinalise, true, `${d.id} below`);
    assert.equal(evaluateReadiness(input(withFact(d.id, 3, 10_000))).canFinalise, false, `${d.id} at`);
    assert.equal(evaluateReadiness(input(withFact(d.id, 3, 10_001))).canFinalise, false, `${d.id} above`);
    assert.equal(evaluateReadiness(input(withFact(d.id, 1, 0))).canFinalise, false, `${d.id} unvalued`);
    assert.equal(evaluateReadiness(input(withFact(d.id, 1, -10_000))).canFinalise, false, `${d.id} negative uses absolute value`);
  }
});

test("A-13: EMPTY materiality fails closed: every discrepancy is material, in every currency", () => {
  for (const mat of [{}, { EGP: 0 }, { USD: 5_000 }]) {
    const r = evaluateReadiness(input(withFact("INVENTORY_MISMATCH", 1, 1), { policy: { materialityMinorByCurrency: mat, exceptableChecks: [], blockingWarnChecks: [] } }));
    assert.equal(r.canFinalise, false, JSON.stringify(mat)); assert.equal(r.blockers[0]!.material, true);
  }
});

test("A-13: no silent close: a check the adapter did not report is NOT_EVALUATED and blocks; notApplicable removes it; WARN and INFO ids never block by absence", () => {
  const facts = clean().filter((f) => f.check !== "INVENTORY_MISMATCH");
  const r = evaluateReadiness(input(facts)); assert.equal(r.canFinalise, false); assert.equal(r.reason, "NOT_EVALUATED"); assert.deepEqual(r.notEvaluated, ["INVENTORY_MISMATCH"]);
  assert.equal(evaluateReadiness(input(facts, { notApplicable: ["INVENTORY_MISMATCH"] })).canFinalise, true);
  assert.equal(evaluateReadiness(input([])).notEvaluated.length, READINESS_CATALOGUE.filter((d) => d.severity === "BLOCKER").length);
  assert.equal(evaluateReadiness(input([])).canFinalise, false);
});

test("A-13: invalid facts (negative or fractional counts, float money, unknown ids, bad currency) are counted and block", () => {
  for (const bad of [{ count: -1, valueMinor: 0 }, { count: 1.5, valueMinor: 0 }, { count: 1, valueMinor: 10.25 }, { count: 1, valueMinor: NaN }, { count: 1, valueMinor: Infinity }]) {
    const r = evaluateReadiness(input([...clean(), { check: "CASH_DIFFERENCE", currency: "EGP", ...bad }])); assert.equal(r.canFinalise, false, JSON.stringify(bad)); assert.equal(r.reason, "INVALID_FACTS"); assert.equal(r.invalidFacts, 1);
  }
  assert.equal(evaluateReadiness(input([...clean(), { check: "NOPE" as ReadinessCheckId, currency: "EGP", count: 0, valueMinor: 0 }])).reason, "INVALID_FACTS");
  assert.equal(evaluateReadiness(input([...clean(), { check: "CASH_DIFFERENCE", currency: "egp", count: 0, valueMinor: 0 }])).reason, "INVALID_FACTS");
});

test("A-13: WARN checks (document sequence gaps) warn by default and block only when the tenant policy says so; INFO items never block", () => {
  const f = [...clean(), { check: "DOCUMENT_SEQUENCE_GAPS" as const, currency: "EGP", count: 2, valueMinor: 0 }, { check: "OPEN_RECEIVABLES" as const, currency: "EGP", count: 5, valueMinor: 900_000 }, { check: "OPEN_PAYABLES" as const, currency: "EGP", count: 1, valueMinor: 1 }];
  const r = evaluateReadiness(input(f)); assert.equal(r.canFinalise, true); assert.equal(r.warnings.length, 1); assert.equal(r.informational.length, 2);
  const strict = evaluateReadiness(input(f, { policy: { materialityMinorByCurrency: { EGP: 10_000 }, exceptableChecks: [], blockingWarnChecks: ["DOCUMENT_SEQUENCE_GAPS"] } })); assert.equal(strict.canFinalise, false); assert.equal(strict.warnings.length, 0);
});

test("A-13: money is per currency, never mixed: materiality is looked up per currency and totals stay separate", () => {
  const facts = [...withFact("INVENTORY_MISMATCH", 1, 20_000, "EGP"), ...withFact("INVENTORY_MISMATCH", 1, 20_000, "SAR").filter((f) => f.currency === "SAR")];
  const r = evaluateReadiness(input(facts, { policy: { materialityMinorByCurrency: { EGP: 10_000, SAR: 100_000 }, exceptableChecks: [], blockingWarnChecks: [] } }));
  assert.deepEqual(r.blockers.map((b) => `${b.check}:${b.currency}`), ["INVENTORY_MISMATCH:EGP"]); // 20 000 is material in EGP, not in SAR
  assert.deepEqual(r.totalsByCurrency.EGP, { count: 1, valueMinor: 20_000 }); assert.deepEqual(r.totalsByCurrency.SAR, { count: 1, valueMinor: 20_000 });
  assert.equal(r.notEvaluated.length, 0);
});

test("composition over prepareClose: for the ids it knows, the blocker and material verdicts equal prepareClose's, per currency (property)", () => {
  let seed = 3; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const ids = READINESS_CATALOGUE.filter((d) => d.fromPrepareClose).map((d) => d.id as CloseCheckId);
  for (let n = 0; n < 400; n++) {
    const counts: Partial<Record<CloseCheckId, number>> = {}; const valueMinor: Partial<Record<CloseCheckId, number>> = {}; const facts: ReadinessFact[] = clean();
    for (const id of ids) if (rnd() < 0.4) { const c = 1 + Math.floor(rnd() * 3); const v = Math.floor(rnd() * 30_000); counts[id] = c; valueMinor[id] = v; const k = facts.findIndex((f) => f.check === id); if (k >= 0) facts[k] = { check: id, currency: "EGP", count: c, valueMinor: v }; else facts.push({ check: id, currency: "EGP", count: c, valueMinor: v }); }
    const want = prepareClose({ period: "p", currency: "EGP", counts, valueMinor, materialityMinor: 10_000, openedBy: "prep1" });
    const got = evaluateReadiness(input(facts));
    const mine = got.blockers.filter((b) => ids.includes(b.check as CloseCheckId) && b.material).map((b) => b.check).sort();
    assert.deepEqual(mine, want.blockers.filter((b) => b.material).map((b) => b.check).sort(), JSON.stringify(counts));
  }
});

test("A-13: a valid exception by a DIFFERENT approver lets a material, exceptable blocker through and it is listed as excepted", () => {
  const facts = withFact("PAYMENT_SETTLEMENT_DRIFT", 2, 30_000); const pol = { materialityMinorByCurrency: { EGP: 10_000 }, exceptableChecks: ["PAYMENT_SETTLEMENT_DRIFT"] as ReadinessCheckId[], blockingWarnChecks: [] };
  assert.equal(evaluateReadiness(input(facts, { policy: pol })).canFinalise, false);
  const r = evaluateReadiness(input(facts, { policy: pol, exceptions: [ex("PAYMENT_SETTLEMENT_DRIFT")] })); assert.equal(r.canFinalise, true); assert.equal(r.exceptedBlockers.length, 1); assert.equal(r.blockers.length, 0);
});

test("A-13: an exception is void when: not in policy, never-exceptable check, own preparer, unqualified role, expired (at the instant), too small, blank justification, other check or currency", () => {
  const facts = withFact("PAYMENT_SETTLEMENT_DRIFT", 2, 30_000); const pol = { materialityMinorByCurrency: { EGP: 10_000 }, exceptableChecks: ["PAYMENT_SETTLEMENT_DRIFT", "MIXED_CURRENCY", "AMEND_WITHOUT_HISTORY"] as ReadinessCheckId[], blockingWarnChecks: [] };
  const blocked = (e: AcceptedException, f = facts, p = pol) => !evaluateReadiness(input(f, { policy: p, exceptions: [e] })).canFinalise;
  assert.equal(blocked(ex("PAYMENT_SETTLEMENT_DRIFT")), false);
  assert.ok(blocked(ex("PAYMENT_SETTLEMENT_DRIFT"), facts, { ...pol, exceptableChecks: [] }));
  assert.ok(blocked(ex("PAYMENT_SETTLEMENT_DRIFT", { acceptedBy: { id: "prep1", role: "FINANCE_MANAGER" } })));
  assert.ok(blocked(ex("PAYMENT_SETTLEMENT_DRIFT", { acceptedBy: { id: "acc2", role: "ACCOUNTANT" } })));
  assert.ok(blocked(ex("PAYMENT_SETTLEMENT_DRIFT", { expiresAtMs: NOW }))); assert.equal(blocked(ex("PAYMENT_SETTLEMENT_DRIFT", { expiresAtMs: NOW + 1 })), false);
  assert.ok(blocked(ex("PAYMENT_SETTLEMENT_DRIFT", { amountMinor: 29_999 }))); assert.equal(blocked(ex("PAYMENT_SETTLEMENT_DRIFT", { amountMinor: 30_000 })), false);
  assert.ok(blocked(ex("PAYMENT_SETTLEMENT_DRIFT", { justification: "  " }))); assert.ok(blocked(ex("PAYMENT_SETTLEMENT_DRIFT", { check: "CASH_DIFFERENCE" })));
  assert.ok(blocked(ex("PAYMENT_SETTLEMENT_DRIFT", { currency: "USD" }))); assert.ok(blocked(ex("PAYMENT_SETTLEMENT_DRIFT", { amountMinor: 30_000.5 })));
  assert.ok(blocked(ex("MIXED_CURRENCY"), withFact("MIXED_CURRENCY", 1, 1))); assert.ok(blocked(ex("AMEND_WITHOUT_HISTORY"), withFact("AMEND_WITHOUT_HISTORY", 1, 1)));
});

test("A-13/A-4: acceptException: a different qualified approver, justification, expiry, amount; never-exceptable and out-of-policy checks refused", () => {
  const pol = { exceptableChecks: ["PAYMENT_SETTLEMENT_DRIFT", "CASH_DIFFERENCE"] as ReadinessCheckId[] }; const p = { check: "PAYMENT_SETTLEMENT_DRIFT" as const, currency: "EGP", amountMinor: 30_000, justification: " ok ", expiresAtMs: NOW + 1000 };
  const fm = { id: "appr1", role: "FINANCE_MANAGER" as const };
  const good = acceptException(p, fm, "prep1", pol, NOW); assert.ok(good.ok); assert.equal(good.exception.justification, "ok");
  const code = (over: Partial<typeof p>, by = fm, prep = "prep1", pl = pol) => { const r = acceptException({ ...p, ...over }, by, prep, pl, NOW); return r.ok ? "OK" : r.code; };
  assert.equal(code({ check: "MIXED_CURRENCY" }, fm, "prep1", { exceptableChecks: ["MIXED_CURRENCY"] }), "CHECK_NEVER_EXCEPTABLE"); assert.equal(code({ check: "AMEND_WITHOUT_HISTORY" }, fm, "prep1", { exceptableChecks: ["AMEND_WITHOUT_HISTORY"] }), "CHECK_NEVER_EXCEPTABLE");
  assert.equal(code({ check: "UNRESOLVED_REFUNDS" }), "CHECK_NOT_EXCEPTABLE_BY_POLICY"); assert.equal(code({ check: "OPEN_RECEIVABLES" }), "NOT_A_BLOCKER"); assert.equal(code({ check: "NOPE" as ReadinessCheckId }), "NOT_A_BLOCKER");
  assert.equal(code({ justification: "" }), "JUSTIFICATION_REQUIRED"); assert.equal(code({ expiresAtMs: NOW }), "EXPIRY_NOT_IN_FUTURE"); assert.equal(code({ expiresAtMs: NaN }), "EXPIRY_NOT_IN_FUTURE");
  assert.equal(code({ amountMinor: -1 }), "INVALID_AMOUNT"); assert.equal(code({ amountMinor: 1.5 }), "INVALID_AMOUNT"); assert.equal(code({ currency: "eg" }), "INVALID_AMOUNT");
  assert.equal(code({}, { id: "prep1", role: "FINANCE_MANAGER" }), "MAKER_CANNOT_CHECK"); assert.equal(code({}, { id: "acc", role: "ACCOUNTANT" }), "CHECKER_LACKS_ROLE"); assert.equal(code({}, { id: "sup", role: "SUPPORT" }), "CHECKER_LACKS_ROLE");
});

test("A-9: drift signals are reported by their own check and block: late entry, bypass update, missing history, fingerprint mismatch, backdated, child not closed", () => {
  for (const id of ["REVENUE_RECONCILIATION", "AMEND_WITHOUT_HISTORY", "BACKDATED_POSTING", "CHILD_PERIODS_NOT_CLOSED", "PRIOR_PERIOD_NOT_LOCKED", "PAYMENT_SETTLEMENT_DRIFT"] as const) {
    const r = evaluateReadiness(input(withFact(id, 1, 50_000))); assert.equal(r.canFinalise, false, id); assert.deepEqual(r.blockers.map((b) => b.check), [id]);
  }
});

test("A-13: the input fingerprint is stable under fact order and changes when any fact, applicability, materiality, kind or label changes", () => {
  const f = withFact("CASH_DIFFERENCE", 1, 500); const base = readinessFingerprint(input(f));
  assert.equal(base, readinessFingerprint(input([...f].reverse()))); assert.equal(base, readinessFingerprint(input(f, { exceptions: [ex("CASH_DIFFERENCE")], nowMs: 1 }))); // exceptions and clock are not inputs
  assert.notEqual(base, readinessFingerprint(input(withFact("CASH_DIFFERENCE", 1, 501)))); assert.notEqual(base, readinessFingerprint(input(withFact("CASH_DIFFERENCE", 2, 500))));
  assert.notEqual(base, readinessFingerprint(input(f, { notApplicable: ["INVENTORY_MISMATCH"] }))); assert.notEqual(base, readinessFingerprint(input(f, { periodKind: "QUARTER" }))); assert.notEqual(base, readinessFingerprint(input(f, { periodLabel: "x" })));
  assert.notEqual(base, readinessFingerprint(input(f, { policy: { materialityMinorByCurrency: { EGP: 10_001 }, exceptableChecks: [], blockingWarnChecks: [] } })));
});
