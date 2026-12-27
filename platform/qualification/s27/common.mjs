// KIORLY_CLOSURE_32 S27 enterprise qualification: shared helpers for the report-only evaluators (rows S27-R014..R072).
//
// Report-only: nothing here runs a product, deploys, or writes a ledger. Every evaluator takes a recorded evidence object
// and returns { status, reason, ... } using the SAME five-status vocabulary and the same worst-status aggregation as the
// S31 scorecard (closure32/acceptance-scorecard.mjs, reused, not forked). The governing rule is "missing is not zero and
// not a pass": absent evidence is INSUFFICIENT_DATA, a declared forbidden condition is BLOCKED, a measured miss is FAIL.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { aggregateStatus, evaluateMetric, STATUSES } from "../closure32/acceptance-scorecard.mjs";

export { aggregateStatus, evaluateMetric, STATUSES };

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, "..", "..", "..");
export const CATALOG_PATH = path.join(REPO_ROOT, "platform", "qualification", "closure32", "scenario-catalog.json");
export const DESIGN_PATH = path.join(REPO_ROOT, "platform", "qualification", "closure32", "scenario-catalog-design.json");

/** Rows DeepSeek owns (catalogue and its 12 content fields). This module never evaluates them. */
export const DEEPSEEK_ROWS = Object.freeze(Array.from({ length: 13 }, (_, i) => `S27-R${String(i + 1).padStart(3, "0")}`));

export function loadCatalog(file = CATALOG_PATH) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
export function loadDesign(file = DESIGN_PATH) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
export const isNonEmptyString = (v) => typeof v === "string" && v.trim().length > 0;

/** Build a result. `row` is optional and only labels the output. */
export function result(status, reason, extra = {}) {
  if (!STATUSES.includes(status)) throw new TypeError(`invalid status ${JSON.stringify(status)}`);
  return { status, reason, ...extra };
}

/** Combine findings ({status, reason}) into one result; the worst status wins and the reasons of that status are kept. */
export function combine(findings, extra = {}) {
  const status = aggregateStatus(findings.map((f) => f.status));
  const reasons = findings.filter((f) => f.status === status).map((f) => f.reason);
  if (findings.length === 0) return result("INSUFFICIENT_DATA", "no evidence recorded", extra);
  return result(status, status === "PASS" ? "all checks hold" : reasons.join("; "), { ...extra, findings });
}

/**
 * Environment classes (R014, R015, R071). Only an isolated candidate may host load; hosted TEST may host non-destructive
 * smoke checks only; anything else (live, shared, unknown) is refused.
 */
export const ENVIRONMENT = Object.freeze({
  ISOLATED: "isolated-candidate",
  HOSTED_TEST: "aws-test",
});
const KNOWN_FORBIDDEN = new Set(["live", "production", "pilot", "shared-dev", "staging-shared"]);

export function classifyEnvironment(env) {
  if (!isObject(env) || !isNonEmptyString(env.class)) return { kind: "missing" };
  if (env.class === ENVIRONMENT.ISOLATED) return { kind: "isolated" };
  if (env.class === ENVIRONMENT.HOSTED_TEST) return { kind: "hosted-test", nonDestructive: env.nonDestructive === true };
  return { kind: KNOWN_FORBIDDEN.has(env.class) ? "forbidden" : "unknown", class: env.class };
}

/** Sort-free nearest-rank test: is the P<p> of `samples` <= limit? Equivalent to count(<= limit) / n >= p/100. */
export function countWithin(samples, limit) {
  return samples.filter((s) => s <= limit).length;
}

export const finiteNonNegative = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;
