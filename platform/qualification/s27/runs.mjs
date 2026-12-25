// S27-R014..R017 (run context), R061..R065 (load profiles) and R071..R072 (prohibitions).
// Report-only: judges recorded evidence. A hosted TEST run is smoke only; load runs only on an isolated candidate.
import { classifyEnvironment, combine, evaluateMetric, finiteNonNegative, isNonEmptyString, isObject, loadCatalog, loadDesign, result } from "./common.mjs";
import { SCENARIO_ASSERTIONS } from "./scenarios.mjs";
import { evaluateRequiredState } from "./state.mjs";

// ---------------------------------------------------------------------------------------------------------- R014
/** Run against an isolated candidate: a candidate id, class "isolated-candidate", and a recorded isolation statement. */
export function evaluateIsolatedCandidate(evidence) {
  if (!isObject(evidence) || !isNonEmptyString(evidence.candidateId)) return result("INSUFFICIENT_DATA", "no candidate recorded");
  const env = classifyEnvironment(evidence.environment);
  if (env.kind === "missing") return result("INSUFFICIENT_DATA", "candidate environment class is not recorded");
  if (env.kind !== "isolated") return result("FAIL", `candidate runs in ${JSON.stringify(evidence.environment.class)}, not an isolated candidate`);
  if (typeof evidence.dataIsolated !== "boolean") return result("INSUFFICIENT_DATA", "data isolation is not stated");
  return evidence.dataIsolated ? result("PASS", "isolated candidate with isolated data") : result("FAIL", "candidate shares data with another environment");
}

// ---------------------------------------------------------------------------------------------------------- R015
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
/** Non-destructive smoke checks on hosted TEST: every planned check is a safe method and not flagged mutating. */
export function evaluateSmokePlan(plan) {
  if (!isObject(plan) || !Array.isArray(plan.checks) || plan.checks.length === 0) return result("INSUFFICIENT_DATA", "no smoke checks planned");
  const env = classifyEnvironment(plan.environment);
  if (env.kind === "missing") return result("INSUFFICIENT_DATA", "smoke target environment is not recorded");
  if (env.kind !== "hosted-test") return result("BLOCKED", `smoke target ${JSON.stringify(plan.environment.class)} is not hosted TEST`);
  const offenders = plan.checks.filter((c) => !isObject(c) || !SAFE_METHODS.has(String(c.method).toUpperCase()) || c.mutating === true);
  return offenders.length
    ? result("FAIL", `${offenders.length} smoke check(s) are not read-only`, { offenders: offenders.map((c) => (isObject(c) ? c.id ?? null : null)) })
    : result("PASS", `${plan.checks.length} read-only smoke checks on hosted TEST`);
}

// ---------------------------------------------------------------------------------------------------------- R016
/**
 * "Include every test embedded in sections 01-26". inventory: { S01: [testId...], ..., S26: [...] } where a present key
 * with [] is an explicit "this section embeds no tests" and an ABSENT key is unknown (INSUFFICIENT_DATA, never zero).
 * executed: testIds that ran. Pass means every inventoried test ran.
 */
export function evaluateEmbeddedCoverage(inventory, executed) {
  if (!isObject(inventory)) return result("INSUFFICIENT_DATA", "no inventory of embedded tests recorded");
  const keys = Array.from({ length: 26 }, (_, i) => `S${String(i + 1).padStart(2, "0")}`);
  const missing = keys.filter((key) => !Array.isArray(inventory[key]));
  if (missing.length) return result("INSUFFICIENT_DATA", `inventory is silent for ${missing.length} section(s): ${missing.join(", ")}`, { missing });
  const all = new Set(keys.flatMap((key) => inventory[key]));
  if (!Array.isArray(executed)) return result("INSUFFICIENT_DATA", "executed test list is not recorded");
  const ran = new Set(executed);
  const verdict = evaluateMetric({ numerator: [...all].filter((t) => ran.has(t)).length, denominator: all.size, target: { comparator: ">=", threshold: 100, unit: "percent" } });
  return result(verdict.status, verdict.status === "INSUFFICIENT_DATA" && all.size === 0 ? "inventory declares no embedded test at all: nothing to include" : verdict.reason, { numerator: verdict.numerator, denominator: verdict.denominator });
}

// ---------------------------------------------------------------------------------------------------------- R017
/** The suite includes at least Q01..Q24: each has a prompt case and a designed entry, and an assertion set. Inclusion only. */
export function evaluateCrossProductInclusion(catalog = loadCatalog(), design = loadDesign(), assertions = SCENARIO_ASSERTIONS) {
  const ids = Array.from({ length: 24 }, (_, i) => `Q${String(i + 1).padStart(2, "0")}`);
  const inCatalog = new Set(catalog.scenarios.map((s) => s.id));
  const inDesign = new Set(design.scenarios.map((s) => s.id));
  const absent = ids.filter((id) => !inCatalog.has(id) || !inDesign.has(id) || !assertions[id]);
  return absent.length
    ? result("FAIL", `cross-product cases not all included: ${absent.join(", ")}`, { absent })
    : result("PASS", "Q01..Q24 are included in the catalogue, the design and the oracle table (inclusion only; execution is R018..R041)");
}

// ----------------------------------------------------------------------------------------------- R061..R065, R071
const CAPACITY_KEYS = ["id", "approvedBy"];
/**
 * One load profile run (normal, peak, burst, soak, recovery). Load is allowed only on an isolated candidate and only up to
 * an approved capacity (S27-R071). profile: { environment, parameters: { virtualUsers, durationSec }, capacity: { id, approvedBy,
 * maxVirtualUsers }, state, outcome: { completed: boolean, recovered?: boolean } }.
 */
export function evaluateLoadProfile(def, profile, catalog = loadCatalog()) {
  const meta = { id: def.id, row: def.requirementRow };
  if (!isObject(profile)) return result("INSUFFICIENT_DATA", "NOT_RUN: no profile run recorded", meta);
  const env = classifyEnvironment(profile.environment);
  if (env.kind === "missing") return result("INSUFFICIENT_DATA", "environment is not recorded", meta);
  if (env.kind !== "isolated") return result("BLOCKED", `load is refused on ${JSON.stringify(profile.environment.class)}: isolated candidate only (S27-R071)`, meta);

  const findings = [result("PASS", "isolated candidate")];
  const p = isObject(profile.parameters) ? profile.parameters : {};
  if (!(Number.isInteger(p.virtualUsers) && p.virtualUsers > 0) || !(finiteNonNegative(p.durationSec) && p.durationSec > 0)) findings.push(result("INSUFFICIENT_DATA", "parameters (virtualUsers, durationSec) are not stated"));
  const cap = profile.capacity;
  if (!isObject(cap) || CAPACITY_KEYS.some((k) => !isNonEmptyString(cap[k])) || !(Number.isInteger(cap.maxVirtualUsers) && cap.maxVirtualUsers > 0)) {
    findings.push(result("BLOCKED", "no approved isolated capacity recorded: load is not allowed without it"));
  } else if (Number.isInteger(p.virtualUsers) && p.virtualUsers > cap.maxVirtualUsers) {
    findings.push(result("BLOCKED", `requested ${p.virtualUsers} virtual users exceed the approved capacity ${cap.maxVirtualUsers}`));
  }
  const st = evaluateRequiredState(profile.state, catalog);
  if (st.status !== "PASS") findings.push(result("INSUFFICIENT_DATA", `required state is not fully stated: ${st.reason}`));
  if (!isObject(profile.outcome) || typeof profile.outcome.completed !== "boolean") findings.push(result("INSUFFICIENT_DATA", "run outcome is not recorded"));
  else {
    if (!profile.outcome.completed) findings.push(result("FAIL", "run did not complete"));
    if (def.id === "recovery") {
      if (typeof profile.outcome.recovered !== "boolean") findings.push(result("INSUFFICIENT_DATA", "recovery outcome is not recorded"));
      else if (!profile.outcome.recovered) findings.push(result("FAIL", "system did not recover"));
    }
  }
  return { ...combine(findings), ...meta };
}

// ---------------------------------------------------------------------------------------------------------- R071
/** Guard: no run record in the set may sit outside an isolated candidate or hosted TEST (live is never a load target). */
export function evaluateNoLiveLoad(records) {
  if (!Array.isArray(records) || records.length === 0) return result("INSUFFICIENT_DATA", "no run records to check");
  const bad = records.filter((r) => !isObject(r) || !["isolated", "hosted-test"].includes(classifyEnvironment(r.environment).kind));
  const loadOnTest = records.filter((r) => isObject(r) && r.kind === "load" && classifyEnvironment(r.environment).kind === "hosted-test");
  if (bad.length) return result("BLOCKED", `${bad.length} run record(s) outside an isolated candidate or hosted TEST`);
  if (loadOnTest.length) return result("BLOCKED", `${loadOnTest.length} load run(s) on hosted TEST: smoke only`);
  return result("PASS", "no record targets live, shared or unknown environments");
}

// ---------------------------------------------------------------------------------------------------------- R072
/** Guard: any metric claimed as established by a lab or simulated source for a field metric is refused. */
export function evaluateLabFieldSeparation(claims) {
  if (!Array.isArray(claims) || claims.length === 0) return result("INSUFFICIENT_DATA", "no metric claims to check");
  const offenders = claims.filter((c) => isObject(c) && c.establishedAsField === true && c.source !== "field");
  return offenders.length
    ? result("FAIL", `${offenders.length} field metric claim(s) rest on lab or simulated evidence`, { offenders: offenders.map((c) => c.id ?? null) })
    : result("PASS", "no field metric claim rests on lab or simulated evidence");
}

