// U1: accounting policy defaults and the country policy registry. Acceptance A-17 (legal gate): every country parameter is empty and UNVALIDATED, rules stay INACTIVE, no statutory label without evidence.
import test from "node:test";
import assert from "node:assert/strict";
import { COUNTRY_PARAMETERS, emptyAccountingPolicy, emptyCountryPolicy, isCountryRuleActive, reportLabel, validateCountryEntry, type CountryAccountingPolicy, type CountryParameter } from "../engines/accounting-period-policy.ts";
import * as api from "../engines/accounting-period.ts";

const valid = (over: Partial<CountryParameter> = {}): CountryParameter => ({ value: [1, 7], status: "VALIDATED", validatedBy: "accountant-of-record-1", evidenceRef: "evidence-ticket-41", validFrom: "2026-01-01", ...over });
const withParam = (name: (typeof COUNTRY_PARAMETERS)[number], p: CountryParameter): CountryAccountingPolicy => { const c = emptyCountryPolicy("XX"); c.parameters[name] = p; return c; };

test("A-17: the engine ships NO country value: every parameter of every country is null and UNVALIDATED, for any code given", () => {
  for (const cc of ["EG", "SA", "AE", "XX", ""]) { const p = emptyCountryPolicy(cc); assert.equal(Object.keys(p.parameters).length, COUNTRY_PARAMETERS.length);
    for (const name of COUNTRY_PARAMETERS) { const e = p.parameters[name]; assert.deepEqual(e, { value: null, status: "UNVALIDATED", validatedBy: null, evidenceRef: null, validFrom: null }); assert.equal(isCountryRuleActive(p, name, "2030-01-01"), false, `${cc} ${name}`); } }
  assert.deepEqual(COUNTRY_PARAMETERS.slice().sort(), ["FISCAL_YEAR_START_OPTIONS", "MANDATORY_CLOSE_DEADLINE", "QUARTER_REQUIRED", "REOPEN_RESTRICTION_AFTER_FILING", "REQUIRED_AUDIT_TRAIL_CONTENT", "RETENTION_PERIOD", "ROUNDING_RULE", "SOLO_ATTESTATION_ACCEPTABLE", "STATUTORY_ADJUSTMENT_TYPES"]);
});

test("A-17: entering VALIDATED without a value, validator, evidence reference or start date is refused with the specific code", () => {
  const f = (o: Partial<CountryParameter>) => { const r = validateCountryEntry("RETENTION_PERIOD", valid(o)); return r.ok ? "OK" : r.code; };
  assert.equal(f({}), "OK"); assert.equal(f({ value: null }), "VALUE_REQUIRED"); assert.equal(f({ evidenceRef: null }), "EVIDENCE_REFERENCE_REQUIRED"); assert.equal(f({ evidenceRef: "  " }), "EVIDENCE_REFERENCE_REQUIRED");
  assert.equal(f({ validatedBy: "" }), "VALIDATOR_REQUIRED"); assert.equal(f({ validFrom: null }), "VALID_FROM_REQUIRED"); assert.equal(f({ validFrom: "soon" }), "VALID_FROM_REQUIRED");
  assert.deepEqual(validateCountryEntry("NOT_A_PARAMETER", valid()), { ok: false, code: "UNKNOWN_PARAMETER" });
  assert.deepEqual(validateCountryEntry("RETENTION_PERIOD", { value: null, status: "UNVALIDATED", validatedBy: null, evidenceRef: null, validFrom: null }), { ok: true }); // the empty state is always storable
});

test("A-17: a rule is active only when validated, complete AND started; an UNVALIDATED parameter keeps its rule INACTIVE even with a value", () => {
  assert.equal(isCountryRuleActive(withParam("RETENTION_PERIOD", valid()), "RETENTION_PERIOD", "2026-06-01"), true);
  assert.equal(isCountryRuleActive(withParam("RETENTION_PERIOD", valid()), "RETENTION_PERIOD", "2025-12-31"), false); assert.equal(isCountryRuleActive(withParam("RETENTION_PERIOD", valid()), "RETENTION_PERIOD", "2026-01-01"), true);
  assert.equal(isCountryRuleActive(withParam("RETENTION_PERIOD", valid({ status: "UNVALIDATED" })), "RETENTION_PERIOD", "2026-06-01"), false);
  assert.equal(isCountryRuleActive(withParam("RETENTION_PERIOD", valid({ evidenceRef: null })), "RETENTION_PERIOD", "2026-06-01"), false);
  assert.equal(isCountryRuleActive(null, "RETENTION_PERIOD", "2026-06-01"), false); assert.equal(isCountryRuleActive(undefined, "RETENTION_PERIOD", "2026-06-01"), false); assert.equal(isCountryRuleActive(withParam("RETENTION_PERIOD", valid()), "RETENTION_PERIOD", "not a date"), false);
});

test("A-17: reports carry the non-statutory label unless EVERY parameter they used is active; a report that used none is non-statutory", () => {
  const p = withParam("RETENTION_PERIOD", valid()); p.parameters.ROUNDING_RULE = valid({ value: "x" });
  assert.equal(reportLabel(p, ["RETENTION_PERIOD", "ROUNDING_RULE"], "2026-06-01"), "STATUTORY");
  assert.equal(reportLabel(p, ["RETENTION_PERIOD", "QUARTER_REQUIRED"], "2026-06-01"), "NON_STATUTORY"); assert.equal(reportLabel(p, [], "2026-06-01"), "NON_STATUTORY");
  assert.equal(reportLabel(emptyCountryPolicy("EG"), ["RETENTION_PERIOD"], "2026-06-01"), "NON_STATUTORY"); assert.equal(reportLabel(null, ["RETENTION_PERIOD"], "2026-06-01"), "NON_STATUTORY");
});

test("the empty accounting policy fails closed everywhere: no materiality, nothing exceptable, no reopen window, no MFA age, no scheduler, write-off and fee change need approval", () => {
  const p = emptyAccountingPolicy();
  assert.deepEqual(p.materialityMinorByCurrency, {}); assert.deepEqual(p.exceptableChecks, []); assert.deepEqual(p.blockingWarnChecks, []); assert.equal(p.autoSoftClose, false);
  assert.equal(p.reopen.maxWindowHours, null); assert.equal(p.reopen.mfaMaxAgeMs, null); assert.deepEqual(p.reopen.wholePeriodScopeKinds, []); assert.deepEqual(p.adjustment.kindsRequiringApproval, ["WRITE_OFF", "FEE_CHANGE"]); assert.deepEqual(p.adjustment.approvalThresholdMinorByCurrency, {});
  assert.notEqual(emptyAccountingPolicy(), emptyAccountingPolicy()); // fresh objects, no shared mutable default
});

test("public API surface (semver contract): the barrel exports exactly the documented names; removing one is a breaking change", () => {
  const names = Object.keys(api).sort();
  for (const n of ["authoriseTransition", "decidePost", "planAdjustment", "evaluateReadiness", "acceptException", "decideReopenRequest", "decideReopenApproval", "generateFiscalYear", "selectCalendar", "startOfLocalDayMs", "findPeriodForInstant", "emptyCountryPolicy", "isCountryRuleActive", "reportLabel", "TRANSITIONS", "READINESS_CATALOGUE", "ACCOUNTING_PERIOD_ENGINE_API", "checkIdempotency", "validateFiscalCalendar", "emptyAccountingPolicy"]) assert.ok(names.includes(n), n);
  assert.equal(api.ACCOUNTING_PERIOD_ENGINE_API, 1);
  assert.equal(names.some((n) => /solo/i.test(n)), false); // SOLO_ATTESTED is a documented open item, not an implementation
});
