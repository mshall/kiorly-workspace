// S27-R052..R060: every performance run must state device, geography, network, cache, workload, dataset, concurrency,
// measurement window and sample size. A run with an incomplete statement cannot support any metric verdict.
import { combine, isNonEmptyString, isObject, loadCatalog, result } from "./common.mjs";

const STRING_FIELDS = ["device", "geography", "network", "cache", "workload", "dataset"];

/** One state field -> { status, reason }. Missing / null / empty / zero is INSUFFICIENT_DATA; a stated but malformed value is FAIL. */
export function evaluateStateField(id, value) {
  if (value === undefined || value === null) return result("INSUFFICIENT_DATA", `${id} is not stated`);
  if (STRING_FIELDS.includes(id)) {
    return isNonEmptyString(value) ? result("PASS", `${id} stated`) : result("INSUFFICIENT_DATA", `${id} is empty`);
  }
  if (id === "concurrency" || id === "sampleSize") {
    if (typeof value !== "number" || !Number.isFinite(value) || !Number.isInteger(value) || value < 0) {
      return result("FAIL", `${id} must be a non-negative integer`);
    }
    return value === 0 ? result("INSUFFICIENT_DATA", `${id} is zero: a zero is not a stated value`) : result("PASS", `${id} stated`);
  }
  if (id === "measurementWindow") {
    if (!isObject(value) || !isNonEmptyString(value.start) || !isNonEmptyString(value.end)) {
      return result("INSUFFICIENT_DATA", "measurementWindow needs start and end");
    }
    const s = Date.parse(value.start);
    const e = Date.parse(value.end);
    if (Number.isNaN(s) || Number.isNaN(e)) return result("FAIL", "measurementWindow start or end is not a valid timestamp");
    return e > s ? result("PASS", "measurementWindow stated") : result("FAIL", "measurementWindow end is not after start");
  }
  throw new TypeError(`unknown state field ${JSON.stringify(id)}`);
}

/** The nine required fields, read from the catalog so the id list and row numbers have one source. */
export function requiredStateFields(catalog = loadCatalog()) {
  return catalog.performanceBudgets.requiredState.map((f) => ({ id: f.id, row: f.requirementRow }));
}

/** Whole statement -> one result, plus a per-row map. */
export function evaluateRequiredState(state, catalog = loadCatalog()) {
  const fields = requiredStateFields(catalog);
  const perRow = {};
  const findings = fields.map(({ id, row }) => {
    const r = evaluateStateField(id, isObject(state) ? state[id] : undefined);
    perRow[row] = { field: id, ...r };
    return { ...r, field: id };
  });
  return { ...combine(findings), perRow };
}
