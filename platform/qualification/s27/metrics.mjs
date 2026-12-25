// S27-R042..R051 (performance and safety budgets) and S27-R066..R070 (measures). Thresholds, comparators and units are NOT
// repeated here: they are read from performanceBudgets in closure32/scenario-catalog.json (one source). The final verdict
// goes through evaluateMetric from the S31 scorecard (reused). S27-R072: a lab or simulated source can never establish a
// field metric (LCP, INP, CLS, crash-free sessions): it is INSUFFICIENT_DATA, whatever its value.
import { combine, countWithin, evaluateMetric, finiteNonNegative, isNonEmptyString, isObject, loadCatalog, result } from "./common.mjs";
import { evaluateRequiredState } from "./state.mjs";

export const FIELD_METRIC_IDS = Object.freeze(["P75_LCP", "P75_INP", "P75_CLS", "MOBILE_CRASH_FREE_SESSIONS"]);
const FIELD_SOURCE = "field";
const KNOWN_SOURCES = new Set(["field", "lab", "synthetic", "simulated", "isolated-candidate"]);

export function metricDefinitions(catalog = loadCatalog()) {
  return catalog.performanceBudgets.metrics;
}

function validSamples(samples) {
  return Array.isArray(samples) && samples.length > 0 && samples.every(finiteNonNegative);
}

/** Source gate shared by all sample metrics. Returns a non-PASS result, or null when the source is acceptable. */
function sourceFinding(def, evidence) {
  if (!isNonEmptyString(evidence.source) || !KNOWN_SOURCES.has(evidence.source)) {
    return result("INSUFFICIENT_DATA", "evidence source is not recorded");
  }
  if (FIELD_METRIC_IDS.includes(def.id) && evidence.source !== FIELD_SOURCE) {
    return result("INSUFFICIENT_DATA", `${def.id} is a field metric: ${evidence.source} evidence cannot establish it (S27-R072)`, { labOnly: true });
  }
  return null;
}

/**
 * Evaluate one budget metric. `def` is a catalog entry; `evidence` depends on the metric:
 *   percentile (P75/P95):   { source, samples: number[] }            pass when P<n> of samples meets the threshold
 *   journey pass rate:      { source, passed, total }
 *   failure counts:         { source, failures, testsRun }           pass when failures == 0 over at least one declared test
 *   crash-free sessions:    { source, crashFreeSessions, sessions }
 * `state` is the nine-field statement (S27-R052..R060); sample metrics need it complete, and the declared sampleSize is the
 * minimum evidence (fewer samples than declared is INSUFFICIENT_DATA, never a pass).
 */
export function evaluateBudgetMetric(def, evidence, state, catalog = loadCatalog()) {
  const meta = { id: def.id, row: def.requirementRow };
  if (!isObject(evidence)) return result("INSUFFICIENT_DATA", "no evidence recorded", meta);
  if (evidence.blocked === true) return result("BLOCKED", "declared block: unresolved defect or gate blocker", meta);

  const pct = /^P(\d+)$/.exec(def.statistic);
  const isSampleMetric = pct !== null || def.id === "MOBILE_CRASH_FREE_SESSIONS";
  const findings = [];

  if (isSampleMetric) {
    const st = evaluateRequiredState(state, catalog);
    if (st.status !== "PASS") return result("INSUFFICIENT_DATA", `required state is not fully stated: ${st.reason}`, meta);
  }
  const bad = sourceFinding(def, evidence);
  if (bad) return { ...bad, ...meta };
  const minimumDenominator = isSampleMetric ? state.sampleSize : 1;

  let verdict;
  if (pct) {
    if (!validSamples(evidence.samples)) return result("INSUFFICIENT_DATA", "samples missing, empty or contain invalid values (never counted as zero)", meta);
    if (def.comparator !== "<=") throw new TypeError(`${def.id}: percentile budgets are upper bounds`);
    // P<p> <= limit  <=>  at least p% of samples are <= limit (nearest rank).
    verdict = evaluateMetric({
      numerator: countWithin(evidence.samples, def.threshold),
      denominator: evidence.samples.length,
      target: { comparator: ">=", threshold: Number(pct[1]) / 100, unit: "ratio" },
      minimumDenominator,
    });
  } else if (def.id === "CRITICAL_JOURNEY_PASS_RATE") {
    verdict = evaluateMetric({ numerator: evidence.passed, denominator: evidence.total, target: { comparator: def.comparator, threshold: def.threshold, unit: "percent" } });
  } else if (def.id === "MOBILE_CRASH_FREE_SESSIONS") {
    verdict = evaluateMetric({ numerator: evidence.crashFreeSessions, denominator: evidence.sessions, target: { comparator: def.comparator, threshold: def.threshold, unit: "percent" }, minimumDenominator });
  } else if (def.unit === "count") {
    // Zero tenant isolation failures / duplicate charges / loss of confirmed records "within declared recovery tests":
    // the denominator is the number of declared tests that ran; zero tests ran is INSUFFICIENT_DATA, never a pass.
    verdict = evaluateMetric({ numerator: evidence.failures, denominator: evidence.testsRun, target: { comparator: def.comparator, threshold: def.threshold, unit: "count" } });
  } else {
    throw new TypeError(`no evaluator for metric ${def.id}`);
  }
  findings.push(result(verdict.status, verdict.reason));
  return { ...combine(findings), ...meta, value: verdict.value, numerator: verdict.numerator, denominator: verdict.denominator, target: verdict.target };
}

// ----------------------------------------------------------------------------------------------- measures R066-R070

/** Nearest-rank percentile of a non-empty sample list. */
export function nearestRank(samples, p) {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)];
}

const MEASURE_IDS = Object.freeze(["errorRate", "saturation", "tailLatency", "queueLag", "cost"]);

/**
 * The requirement says "measure" and states no target, so there is no acceptance verdict. PASS here means only: a complete,
 * well-formed measurement is recorded (with provenance). Nothing is invented as a threshold; `targetDefined` is false.
 *   errorRate    { errors, requests }
 *   saturation   { resource, peakUtilisation (0..1) }
 *   tailLatency  { percentile (1..100), samples (ms) }
 *   queueLag     { queue, samples (ms) }
 *   cost         { amount >= 0, currency, basis: "estimate" | "measured" }
 */
export function evaluateMeasure(id, evidence, row) {
  const meta = { id, row, kind: "measurement", targetDefined: false };
  if (!MEASURE_IDS.includes(id)) throw new TypeError(`unknown measure ${JSON.stringify(id)}`);
  if (!isObject(evidence)) return result("INSUFFICIENT_DATA", "no measurement recorded", meta);
  if (!isNonEmptyString(evidence.source)) return result("INSUFFICIENT_DATA", "measurement source is not recorded", meta);
  switch (id) {
    case "errorRate": {
      if (!finiteNonNegative(evidence.errors) || !finiteNonNegative(evidence.requests)) return result("INSUFFICIENT_DATA", "errors and requests must both be measured", meta);
      if (evidence.requests === 0) return result("INSUFFICIENT_DATA", "zero requests: an error rate is undefined, never 0%", meta);
      if (evidence.errors > evidence.requests) return result("FAIL", "errors exceed requests", meta);
      return result("PASS", "error rate recorded", { ...meta, value: evidence.errors / evidence.requests });
    }
    case "saturation": {
      if (!isNonEmptyString(evidence.resource) || !finiteNonNegative(evidence.peakUtilisation)) return result("INSUFFICIENT_DATA", "resource and peak utilisation are required", meta);
      if (evidence.peakUtilisation > 1) return result("FAIL", "utilisation is a fraction in 0..1", meta);
      return result("PASS", "saturation recorded", { ...meta, value: evidence.peakUtilisation });
    }
    case "tailLatency": {
      if (!(Number.isFinite(evidence.percentile) && evidence.percentile > 0 && evidence.percentile <= 100)) return result("INSUFFICIENT_DATA", "tail percentile is not declared", meta);
      if (!validSamples(evidence.samples)) return result("INSUFFICIENT_DATA", "latency samples missing or invalid", meta);
      return result("PASS", "tail latency recorded", { ...meta, value: nearestRank(evidence.samples, evidence.percentile) });
    }
    case "queueLag": {
      if (!isNonEmptyString(evidence.queue) || !validSamples(evidence.samples)) return result("INSUFFICIENT_DATA", "queue name and lag samples are required", meta);
      return result("PASS", "queue lag recorded", { ...meta, value: Math.max(...evidence.samples) });
    }
    case "cost": {
      if (!finiteNonNegative(evidence.amount) || !isNonEmptyString(evidence.currency)) return result("INSUFFICIENT_DATA", "cost amount and currency are required", meta);
      if (evidence.basis !== "estimate" && evidence.basis !== "measured") return result("INSUFFICIENT_DATA", "cost basis (estimate or measured) is not declared", meta);
      return result("PASS", `cost recorded as ${evidence.basis}`, { ...meta, value: evidence.amount, basis: evidence.basis });
    }
    default:
      throw new TypeError(`unknown measure ${JSON.stringify(id)}`);
  }
}
