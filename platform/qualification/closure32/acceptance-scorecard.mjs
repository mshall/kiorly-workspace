#!/usr/bin/env node
// KIORLY_CLOSURE_32 — S31 Enterprise Acceptance Scorecard generator (executable checks + human-readable scorecard).
//
// Node ESM, no dependencies (Node >= 24).
//
// Usage:
//   node platform/qualification/closure32/acceptance-scorecard.mjs [--json] [--write <path>]
//        [--manifest <path>] [--catalog <path>] [--generated-at <iso>] [--help]
//
// Inputs (defaults are relative to the repository root, not the current directory):
//   manifest  _docs/closure-32/CLOSURE32_MANIFEST.json
//   catalog   platform/qualification/closure32/scenario-catalog.json
// Explicit --manifest / --catalog / --write paths are resolved against the current working directory.
//
// Output: markdown on stdout by default, JSON with --json. --write <path> additionally writes the same
// output to that file (parent directories are created).
//
// Exit codes:
//   0  scorecard produced (pending states are a valid scorecard)
//   2  invalid usage or invalid/missing/unreadable input (manifest or scenario catalog)
//   1  unexpected internal error
//
// Section 31 rules enforced here:
//   - status vocabulary is exactly PASS, FAIL, BLOCKED, INSUFFICIENT_DATA, NOT_YET_MATURE;
//   - a zero eligible denominator is INSUFFICIENT_DATA and can never be PASS (evaluateMetric);
//   - every metric record carries the 13 required fields, each pending as NOT_YET_MEASURED;
//   - no value, numerator, denominator, definition, owner, target or confidence is invented: pending state only.
//
// This generator reports recorded manifest and catalog states. It executes no product verification and
// never claims acceptance, verification or commercial readiness on its own.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, "..", "..", "..");

export const DEFAULT_MANIFEST_PATH = "_docs/closure-32/CLOSURE32_MANIFEST.json";
export const DEFAULT_CATALOG_PATH = "platform/qualification/closure32/scenario-catalog.json";

export const SCORECARD_SCHEMA_ID = "KIORLY_CLOSURE_32_S31_ACCEPTANCE_SCORECARD";
export const SCORECARD_SCHEMA_VERSION = "1.0.0";

export const STATUSES = Object.freeze(["PASS", "FAIL", "BLOCKED", "INSUFFICIENT_DATA", "NOT_YET_MATURE"]);
export const PENDING_VALUE = "NOT_YET_MEASURED";
export const PENDING_STATUSES = Object.freeze(["BLOCKED", "INSUFFICIENT_DATA", "NOT_YET_MATURE"]);

// The 13 required metric-record fields, in the order of section 31 of the prompt.
export const METRIC_RECORD_FIELDS = Object.freeze([
  "definition",
  "numerator",
  "denominator",
  "exclusions",
  "source",
  "timeZone",
  "segmentation",
  "observationWindow",
  "minimumEvidence",
  "timestamp",
  "owner",
  "target",
  "confidence",
]);

// Proposed aggregation policy (not a measured value): small sensitive groups are suppressed.
export const SMALL_GROUP_SUPPRESSION_THRESHOLD = 5;

const TARGET_PROVENANCE = "section 31 prompt; proposed target, not an external benchmark, not frozen by a named owner";

export class ScorecardInputError extends Error {
  constructor(errors) {
    const list = Array.isArray(errors) ? errors : [String(errors)];
    super(`invalid scorecard input: ${list.join("; ")}`);
    this.name = "ScorecardInputError";
    this.errors = list;
  }
}

class UsageError extends Error {}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function sha256Json(value) {
  return crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

// ---------------------------------------------------------------------------------------------
// Scorecard policy catalog: gates, material-defect blocks, field targets and tracked measures.
// Every entry is PENDING. No entry carries a measured value, numerator, denominator, owner,
// target definition or confidence; the 13 record fields stay NOT_YET_MEASURED.
// proposedTarget is the threshold stated in the section 31 prompt (proposed, not a benchmark).
// ---------------------------------------------------------------------------------------------

const METRIC_CATALOG = [
  // --- Release safety gates (S31-R021..S31-R027) -------------------------------------------
  {
    id: "S31-G01",
    kind: "release-safety-gate",
    title: "Zero unresolved critical defects",
    requirementRows: ["S31-R021"],
    criterion: "Unresolved critical defects on the release candidate == 0.",
    proposedTarget: { comparator: "==", threshold: 0, unit: "count", label: "0 unresolved critical defects" },
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason:
      "No unified defect register keyed to a release candidate exists; whether zero critical defects are open is UNKNOWN (S31 discovery baseline, R021).",
  },
  {
    id: "S31-G02",
    kind: "release-safety-gate",
    title: "Zero unexplained reconciliation differences",
    requirementRows: ["S31-R022"],
    criterion: "Unexplained reconciliation differences on the release candidate == 0.",
    proposedTarget: { comparator: "==", threshold: 0, unit: "count", label: "0 unexplained reconciliation differences" },
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason:
      "No candidate-wide reconciliation gate exists; DB-vs-DB reconciliation has never been run on data and lab settlement discrepancies are NOT_MEASURABLE_HERE (S31 discovery baseline, R022).",
  },
  {
    id: "S31-G03",
    kind: "release-safety-gate",
    title: "Zero cross-tenant disclosures",
    requirementRows: ["S31-R023"],
    criterion: "Cross-tenant disclosures on the release candidate == 0.",
    proposedTarget: { comparator: "==", threshold: 0, unit: "count", label: "0 cross-tenant disclosures" },
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason:
      "Negative tenant-isolation tests exist, but there is no candidate-wide gate result and no cross-tenant disclosure register (S31 discovery baseline, R023).",
  },
  {
    id: "S31-G04",
    kind: "release-safety-gate",
    title: "Critical workflows 100% verified on the candidate",
    requirementRows: ["S31-R024"],
    criterion: "Critical candidate workflows verified == 100%.",
    proposedTarget: { comparator: ">=", threshold: 100, unit: "percent", label: "100% of critical workflows verified on the candidate" },
    pendingStatus: "BLOCKED",
    statusReason:
      "No isolated release candidate exists and the S27 scenarios Q01–Q24 are not run (all NOT_DESIGNED); critical workflows cannot be verified on a candidate.",
  },
  {
    id: "S31-G05",
    kind: "release-safety-gate",
    title: "Active feature documentation 100%",
    requirementRows: ["S31-R025"],
    criterion:
      "100% of independently inventoried eligible actions covered, with tested instructions and applicable visual evidence.",
    proposedTarget: { comparator: ">=", threshold: 100, unit: "percent", label: "100% of independently inventoried eligible actions" },
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason:
      "No independently inventoried eligible-action denominator exists and no product guide bundle has been executed; documentation coverage is undefined (S31 discovery baseline, R025).",
  },
  {
    id: "S31-G06",
    kind: "release-safety-gate",
    title: "Scheduled representative restore drills 100% successful",
    requirementRows: ["S31-R026"],
    criterion: "Scheduled representative restore drills successful == 100%.",
    proposedTarget: { comparator: ">=", threshold: 100, unit: "percent", label: "100% of scheduled representative restore drills successful" },
    pendingStatus: "BLOCKED",
    statusReason:
      "Restore drills are one-off and local; no scheduled representative restore drill exists on a release candidate (S31 discovery baseline, R026).",
  },
  {
    id: "S31-G07",
    kind: "release-safety-gate",
    title: "Apply section 27 performance and integrity gates",
    requirementRows: ["S31-R027"],
    criterion: "Section 27 performance and integrity gates applied on the release candidate.",
    proposedTarget: null,
    pendingStatus: "BLOCKED",
    statusReason:
      "The S27 scenario catalog and performance budgets are all NOT_DESIGNED / NOT_RUN with zero observations; no isolated candidate exists to apply the S27 performance and integrity gates.",
  },

  // --- Material defect release blocks (S31-R028..S31-R030) ---------------------------------
  {
    id: "S31-B01",
    kind: "material-defect-block",
    title: "Material unresolved privacy defect blocks the affected release",
    requirementRows: ["S31-R028"],
    criterion: "Any material unresolved privacy defect blocks the affected release.",
    proposedTarget: null,
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason:
      "No candidate-bound privacy defect register is maintained; the material-defect release block cannot be evaluated for a candidate.",
  },
  {
    id: "S31-B02",
    kind: "material-defect-block",
    title: "Material unresolved clinical integrity defect blocks the affected release",
    requirementRows: ["S31-R029"],
    criterion: "Any material unresolved clinical integrity defect blocks the affected release.",
    proposedTarget: null,
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason:
      "No candidate-bound clinical integrity defect register is maintained; the material-defect release block cannot be evaluated for a candidate.",
  },
  {
    id: "S31-B03",
    kind: "material-defect-block",
    title: "Material unresolved financial defect blocks the affected release",
    requirementRows: ["S31-R030"],
    criterion: "Any material unresolved financial defect blocks the affected release.",
    proposedTarget: null,
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason:
      "No candidate-bound financial defect register is maintained; the material-defect release block cannot be evaluated for a candidate.",
  },

  // --- Field targets (S31-R031..S31-R038) — proposed thresholds from the prompt -------------
  {
    id: "S31-T01",
    kind: "field-target",
    title: "Unassisted completion",
    requirementRows: ["S31-R031"],
    criterion: "Unassisted completion >= 90% of eligible first attempts.",
    proposedTarget: { comparator: ">=", threshold: 90, unit: "percent", of: "eligible first attempts", label: ">= 90% of eligible first attempts" },
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason:
      "No unassisted-completion definition, instrument or eligible first-attempt count exists (no such measure located in docs, platform or scripts).",
  },
  {
    id: "S31-T02",
    kind: "field-target",
    title: "Reconciled supported migrations",
    requirementRows: ["S31-R032"],
    criterion: "Reconciled supported migrations >= 98% of initiated eligible migrations, including failures.",
    proposedTarget: { comparator: ">=", threshold: 98, unit: "percent", of: "initiated eligible migrations, including failures", label: ">= 98% of initiated eligible migrations (including failures)" },
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason:
      "No migration-completion metric exists; Migration Hub is not deployed and no initiated eligible migrations are recorded.",
  },
  {
    id: "S31-T03",
    kind: "field-target",
    title: "Activation",
    requirementRows: ["S31-R033"],
    criterion: "Activation >= 80% of the eligible signup cohort within a declared window.",
    proposedTarget: { comparator: ">=", threshold: 80, unit: "percent", of: "eligible signup cohort within a declared window", label: ">= 80% of the eligible signup cohort within a declared window" },
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason:
      "No declared activation window or eligible signup cohort exists; onboarding KPI instruments are BUILT/FIXTURE_TESTED only with no observed value.",
  },
  {
    id: "S31-T04",
    kind: "field-target",
    title: "Day-90 activated provider retention",
    requirementRows: ["S31-R034"],
    criterion: "Day-90 activated provider retention >= 85% of the mature activated cohort.",
    proposedTarget: { comparator: ">=", threshold: 85, unit: "percent", of: "mature activated cohort", label: ">= 85% of the mature activated cohort" },
    pendingStatus: "NOT_YET_MATURE",
    statusReason:
      "No activated provider cohort has reached 90 days (no pilot has started) and no provider retention metric exists; the cohort cannot be mature yet.",
  },
  {
    id: "S31-T05",
    kind: "field-target",
    title: "Trial-to-paid",
    requirementRows: ["S31-R035"],
    criterion: "Trial-to-paid >= 40% of matured eligible trials using actual paid evidence.",
    proposedTarget: { comparator: ">=", threshold: 40, unit: "percent", of: "matured eligible trials using actual paid evidence", label: ">= 40% of matured eligible trials using actual paid evidence" },
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason:
      "No matured-trial definition exists and there is no actual paid evidence; only draft, founder-gated price inputs exist.",
  },
  {
    id: "S31-T06",
    kind: "field-target",
    title: "Gross margin at declared scale with explicit COGS",
    requirementRows: ["S31-R036"],
    criterion: "Gross margin >= 75% at declared scale with explicit COGS.",
    proposedTarget: { comparator: ">=", threshold: 75, unit: "percent", of: "declared scale with explicit COGS", label: ">= 75% at declared scale with explicit COGS" },
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason:
      "Only draft FINANCIAL_METRIC_DEFINITIONS exist (BUILT_DRAFT / UNVERIFIED); no explicit COGS feed, declared scale or observed value exists.",
  },
  {
    id: "S31-T07",
    kind: "field-target",
    title: "Core availability",
    requirementRows: ["S31-R037"],
    criterion: "Core availability >= 99.9% over a declared observation window using user-visible service indicators.",
    proposedTarget: { comparator: ">=", threshold: 99.9, unit: "percent", of: "declared observation window using user-visible service indicators", label: ">= 99.9% over a declared observation window (user-visible indicators)" },
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason:
      "No declared availability window or user-visible service indicator exists; the lab api_availability metric is process-local and explicitly not a fleet or user-perceived figure.",
  },
  {
    id: "S31-T08",
    kind: "field-target",
    title: "Support tickets per active institution per month",
    requirementRows: ["S31-R038"],
    criterion: "Support tickets below 1 per active institution per month after stabilization.",
    proposedTarget: { comparator: "<", threshold: 1, unit: "ratio", of: "tickets per active institution per month after stabilization", label: "< 1 ticket per active institution per month after stabilization" },
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason:
      "No unified support stack, stabilization definition or per-institution monthly ticket measure exists.",
  },

  // --- Tracked measures (S31-R039..S31-R043) — no numeric target in section 31 -------------
  {
    id: "S31-K01",
    kind: "tracked-measure",
    title: "Crash-free sessions",
    requirementRows: ["S31-R039"],
    criterion: "Track crash-free sessions.",
    proposedTarget: null,
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason: "No mobile crash-free telemetry is located in the repository.",
  },
  {
    id: "S31-K02",
    kind: "tracked-measure",
    title: "Support accessibility",
    requirementRows: ["S31-R040"],
    criterion: "Track support accessibility.",
    proposedTarget: null,
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason: "No accessibility-of-support metric is located.",
  },
  {
    id: "S31-K03",
    kind: "tracked-measure",
    title: "Reopen rates",
    requirementRows: ["S31-R041"],
    criterion: "Track reopen rates.",
    proposedTarget: null,
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason: "No ticket reopen-rate metric is located.",
  },
  {
    id: "S31-K04",
    kind: "tracked-measure",
    title: "Attrition",
    requirementRows: ["S31-R042"],
    criterion: "Track attrition.",
    proposedTarget: null,
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason:
      "No provider attrition metric exists; the unit-economics churn input is flag-OFF and the revenue feed is not connected.",
  },
  {
    id: "S31-K05",
    kind: "tracked-measure",
    title: "Cohort bias",
    requirementRows: ["S31-R043"],
    criterion: "Track cohort bias.",
    proposedTarget: null,
    pendingStatus: "INSUFFICIENT_DATA",
    statusReason: "No cohort-bias instrumentation or measure is located.",
  },
];

// ---------------------------------------------------------------------------------------------
// S31 executable rules: status vocabulary, aggregation precedence, zero-denominator rule,
// small-group suppression.
// ---------------------------------------------------------------------------------------------

const AGGREGATE_PRECEDENCE = Object.freeze({ PASS: 0, NOT_YET_MATURE: 1, INSUFFICIENT_DATA: 2, BLOCKED: 3, FAIL: 4 });

/**
 * Aggregate several S31 statuses into one. Worst status wins:
 * FAIL > BLOCKED > INSUFFICIENT_DATA > NOT_YET_MATURE > PASS. An empty list is INSUFFICIENT_DATA
 * (no evidence), never PASS.
 */
export function aggregateStatus(statuses) {
  if (!Array.isArray(statuses)) throw new TypeError("aggregateStatus: statuses must be an array");
  let worst = null;
  for (const status of statuses) {
    if (!Object.prototype.hasOwnProperty.call(AGGREGATE_PRECEDENCE, status)) {
      throw new TypeError(`aggregateStatus: invalid status ${JSON.stringify(status)}`);
    }
    if (worst === null || AGGREGATE_PRECEDENCE[status] > AGGREGATE_PRECEDENCE[worst]) worst = status;
  }
  return worst ?? "INSUFFICIENT_DATA";
}

const COMPARATORS = {
  ">=": (value, threshold) => value >= threshold,
  ">": (value, threshold) => value > threshold,
  "<=": (value, threshold) => value <= threshold,
  "<": (value, threshold) => value < threshold,
  "==": (value, threshold) => value === threshold,
};

/**
 * Evaluate one metric measurement against a proposed target and return an S31 status.
 *
 * input: {
 *   numerator: number | null | undefined,   // null/undefined = not measured
 *   denominator: number | null | undefined, // eligible denominator; null/undefined = not measured
 *   target: { comparator: ">="|">"|"<="|"<"|"==", threshold: number, unit?: "percent"|"ratio"|"count" },
 *   blocked?: boolean,        // a material unresolved defect or other declared block
 *   mature?: boolean,         // false = eligible cohort has not matured yet
 *   minimumDenominator?: number, // minimum evidence: eligible denominator required, default 1
 * }
 *
 * Rule precedence:
 *   blocked                         -> BLOCKED
 *   numerator/denominator missing   -> INSUFFICIENT_DATA
 *   denominator <= 0                -> INSUFFICIENT_DATA   (zero eligible denominator NEVER passes)
 *   mature === false                -> NOT_YET_MATURE
 *   denominator < minimumDenominator -> INSUFFICIENT_DATA
 *   value vs target                 -> PASS | FAIL
 *
 * value = numerator / denominator * 100 for unit "percent"; numerator for "count";
 * numerator / denominator for "ratio" (the default unit).
 */
export function evaluateMetric(input) {
  if (!isObject(input)) throw new TypeError("evaluateMetric: input must be an object");
  const { numerator, denominator, target, blocked = false, mature, minimumDenominator = 1 } = input;

  if (!isObject(target)) throw new TypeError("evaluateMetric: target must be { comparator, threshold, unit? }");
  if (!Object.prototype.hasOwnProperty.call(COMPARATORS, target.comparator)) {
    throw new TypeError(`evaluateMetric: invalid target comparator ${JSON.stringify(target.comparator)}`);
  }
  if (typeof target.threshold !== "number" || !Number.isFinite(target.threshold)) {
    throw new TypeError("evaluateMetric: target.threshold must be a finite number");
  }
  const unit = target.unit ?? "ratio";
  if (!["percent", "ratio", "count"].includes(unit)) {
    throw new TypeError(`evaluateMetric: unsupported target unit ${JSON.stringify(target.unit)}`);
  }
  if (typeof blocked !== "boolean") throw new TypeError("evaluateMetric: blocked must be a boolean");
  if (mature !== undefined && typeof mature !== "boolean") throw new TypeError("evaluateMetric: mature must be a boolean");
  if (typeof minimumDenominator !== "number" || !Number.isFinite(minimumDenominator) || minimumDenominator < 0) {
    throw new TypeError("evaluateMetric: minimumDenominator must be a finite number >= 0");
  }

  const base = {
    numerator: typeof numerator === "number" ? numerator : null,
    denominator: typeof denominator === "number" ? denominator : null,
    value: null,
    target: { comparator: target.comparator, threshold: target.threshold, unit },
  };

  if (blocked) return { ...base, status: "BLOCKED", reason: "declared block: material unresolved defect or gate blocker" };

  if (numerator === null || numerator === undefined || denominator === null || denominator === undefined) {
    return { ...base, status: "INSUFFICIENT_DATA", reason: "numerator or denominator is not measured" };
  }
  if (typeof numerator !== "number" || typeof denominator !== "number" || !Number.isFinite(numerator) || !Number.isFinite(denominator)) {
    throw new TypeError("evaluateMetric: numerator and denominator must be finite numbers (or null/undefined when unmeasured)");
  }
  if (numerator < 0 || denominator < 0) {
    throw new RangeError("evaluateMetric: numerator and denominator must be non-negative");
  }
  if (denominator === 0) {
    return { ...base, status: "INSUFFICIENT_DATA", reason: "zero eligible denominator: never PASS" };
  }
  if (mature === false) {
    return { ...base, status: "NOT_YET_MATURE", reason: "eligible cohort has not matured yet" };
  }
  if (denominator < minimumDenominator) {
    return { ...base, status: "INSUFFICIENT_DATA", reason: `eligible denominator ${denominator} is below the minimum evidence ${minimumDenominator}` };
  }

  const value = unit === "percent" ? (numerator / denominator) * 100 : unit === "count" ? numerator : numerator / denominator;
  const met = COMPARATORS[target.comparator](value, target.threshold);
  return {
    ...base,
    value,
    status: met ? "PASS" : "FAIL",
    reason: met ? "value meets the proposed target" : "value misses the proposed target",
  };
}

/**
 * Apply the proposed small-group suppression policy to raw breakdown rows.
 * rows: [{ group, count, sensitive?: boolean, ... }]. By default every group is treated as
 * sensitive. A sensitive group whose count is below threshold is replaced by count: null and
 * suppressed: true (the raw count is not published). Returns new row objects.
 */
export function applySmallGroupSuppression(rows, options = {}) {
  if (!Array.isArray(rows)) throw new TypeError("applySmallGroupSuppression: rows must be an array");
  const threshold = options.threshold ?? SMALL_GROUP_SUPPRESSION_THRESHOLD;
  if (!Number.isInteger(threshold) || threshold < 1) throw new RangeError("applySmallGroupSuppression: threshold must be an integer >= 1");
  return rows.map((row, index) => {
    if (!isObject(row)) throw new TypeError(`applySmallGroupSuppression: rows[${index}] must be an object`);
    const count = row.count ?? null;
    if (count !== null && (typeof count !== "number" || !Number.isFinite(count) || count < 0)) {
      throw new TypeError(`applySmallGroupSuppression: rows[${index}].count must be a non-negative number or null`);
    }
    const sensitive = row.sensitive !== false;
    if (sensitive && count !== null && count < threshold) {
      return {
        ...row,
        count: null,
        suppressed: true,
        suppressionReason: `small sensitive group: count below ${threshold}`,
      };
    }
    return { ...row, suppressed: false };
  });
}

// ---------------------------------------------------------------------------------------------
// Input validation. Invalid input is rejected with actionable errors (CLI exit code 2).
// ---------------------------------------------------------------------------------------------

const ROW_ID = /^S(0[1-9]|[12]\d|3[0-2])-R\d{3}$/;
const S00_ROW_ID = /^S00-R\d{3}$/;

export function validateInputs(manifest, catalog) {
  const errors = [];
  const fail = (message) => errors.push(message);

  // ---- manifest ---------------------------------------------------------------------------
  if (!isObject(manifest)) {
    fail("manifest must be a JSON object");
    return errors;
  }
  if (manifest.id !== "KIORLY_CLOSURE_32") fail(`manifest.id must be KIORLY_CLOSURE_32 (got ${JSON.stringify(manifest.id)})`);
  if (!Number.isInteger(manifest.revision)) fail("manifest.revision must be an integer");
  if (!isNonEmptyString(manifest.createdAt)) fail("manifest.createdAt must be a non-empty string");

  const states = Array.isArray(manifest.states) ? manifest.states : [];
  if (states.length === 0) fail("manifest.states must be a non-empty array of result states");
  const stateSet = new Set(states);
  if (stateSet.size !== states.length) fail("manifest.states contains duplicate states");

  const sections = Array.isArray(manifest.sections) ? manifest.sections : null;
  if (!sections) fail("manifest.sections must be an array");
  else {
    if (sections.length !== 32) fail(`manifest.sections must contain 32 sections (got ${sections.length})`);
    for (let i = 0; i < 32; i++) {
      const expected = `S${String(i + 1).padStart(2, "0")}`;
      const sec = sections[i];
      if (!isObject(sec)) {
        fail(`manifest.sections[${i}] must be an object`);
        continue;
      }
      if (sec.id !== expected) fail(`manifest.sections[${i}].id must be ${expected} (got ${JSON.stringify(sec.id)})`);
      if (!isNonEmptyString(sec.title)) fail(`manifest.sections[${i}].title must be non-empty`);
      if (!Number.isInteger(sec.rowCount) || sec.rowCount < 0) fail(`manifest.sections[${i}].rowCount must be a non-negative integer`);
    }
  }

  const rows = Array.isArray(manifest.rows) ? manifest.rows : null;
  if (!rows) fail("manifest.rows must be an array");
  else if (rows.length === 0) fail("manifest.rows must not be empty");

  const sectionIds = new Set((sections ?? []).map((s) => (isObject(s) ? s.id : undefined)).filter((x) => typeof x === "string"));
  const seenIds = new Set();
  const actualBySection = new Map();
  if (rows) {
    rows.forEach((row, i) => {
      if (!isObject(row)) {
        fail(`manifest.rows[${i}] must be an object`);
        return;
      }
      const label = typeof row.id === "string" ? row.id : `rows[${i}]`;
      if (typeof row.id !== "string") fail(`manifest.rows[${i}].id must be a string`);
      else {
        if (!ROW_ID.test(row.id)) fail(`manifest.rows[${i}].id ${JSON.stringify(row.id)} is not a well-formed section row id`);
        if (seenIds.has(row.id)) fail(`duplicate manifest row id ${row.id}`);
        seenIds.add(row.id);
      }
      if (typeof row.section !== "string" || !sectionIds.has(row.section)) {
        fail(`manifest row ${label} references unknown section ${JSON.stringify(row.section)}`);
      }
      if (typeof row.id === "string" && typeof row.section === "string" && row.id.slice(0, 3) !== row.section) {
        fail(`manifest row ${row.id} has section ${row.section} but its id prefix is ${row.id.slice(0, 3)}`);
      }
      if (!stateSet.has(row.result)) fail(`manifest row ${label} has invalid result state ${JSON.stringify(row.result)}`);
      if (typeof row.section === "string") actualBySection.set(row.section, (actualBySection.get(row.section) ?? 0) + 1);
    });
  }
  if (sections) {
    let declaredTotal = 0;
    for (const sec of sections) {
      if (!isObject(sec) || typeof sec.id !== "string") continue;
      if (Number.isInteger(sec.rowCount)) declaredTotal += sec.rowCount;
      const actual = actualBySection.get(sec.id) ?? 0;
      if (Number.isInteger(sec.rowCount) && actual !== sec.rowCount) {
        fail(`section ${sec.id} declares rowCount ${sec.rowCount} but manifest.rows contains ${actual}`);
      }
    }
    if (rows && declaredTotal !== rows.length) fail(`manifest section rowCounts sum to ${declaredTotal} but manifest.rows has ${rows.length} rows`);
  }

  const crossCutting = manifest.crossCutting;
  if (!isObject(crossCutting)) fail("manifest.crossCutting must be an object");
  else {
    if (crossCutting.id !== "S00") fail("manifest.crossCutting.id must be S00");
    const ccRows = Array.isArray(crossCutting.rows) ? crossCutting.rows : null;
    if (!ccRows) fail("manifest.crossCutting.rows must be an array");
    else {
      ccRows.forEach((row, i) => {
        if (!isObject(row)) {
          fail(`manifest.crossCutting.rows[${i}] must be an object`);
          return;
        }
        if (typeof row.id !== "string" || !S00_ROW_ID.test(row.id)) {
          fail(`manifest.crossCutting.rows[${i}].id ${JSON.stringify(row.id)} is not a well-formed S00 row id`);
        } else {
          if (seenIds.has(row.id)) fail(`duplicate manifest row id ${row.id}`);
          seenIds.add(row.id);
        }
        if (row.section !== "S00") fail(`manifest cross-cutting row ${row.id ?? i} has section ${JSON.stringify(row.section)} (expected S00)`);
        if (!stateSet.has(row.result)) fail(`manifest cross-cutting row ${row.id ?? i} has invalid result state ${JSON.stringify(row.result)}`);
      });
      if (Number.isInteger(crossCutting.rowCount) && crossCutting.rowCount !== ccRows.length) {
        fail(`manifest.crossCutting.rowCount ${crossCutting.rowCount} differs from its rows length ${ccRows.length}`);
      }
    }
  }

  const denominator = manifest.denominator;
  if (!isObject(denominator)) fail("manifest.denominator must be an object");
  else {
    if (denominator.sections !== 32) fail(`manifest.denominator.sections must be 32 (got ${JSON.stringify(denominator.sections)})`);
    if (denominator.rowsFrozen !== true) fail("manifest.denominator.rowsFrozen must be true: the scorecard is built on the frozen manifest");
    if (rows && denominator.rows !== rows.length) {
      fail(`manifest.denominator.rows ${JSON.stringify(denominator.rows)} differs from manifest.rows length ${rows.length}`);
    }
    const ccLen = isObject(crossCutting) && Array.isArray(crossCutting.rows) ? crossCutting.rows.length : null;
    if (ccLen !== null && denominator.crossCuttingRows !== ccLen) {
      fail(`manifest.denominator.crossCuttingRows ${JSON.stringify(denominator.crossCuttingRows)} differs from cross-cutting rows length ${ccLen}`);
    }
    if (rows && ccLen !== null && denominator.totalRows !== rows.length + ccLen) {
      fail(`manifest.denominator.totalRows ${JSON.stringify(denominator.totalRows)} differs from rows + cross-cutting rows length ${rows.length + ccLen}`);
    }
  }

  // ---- S27 scenario catalog ---------------------------------------------------------------
  if (!isObject(catalog)) {
    fail("scenario catalog must be a JSON object");
    return errors;
  }
  const metadata = catalog.metadata;
  if (!isObject(metadata)) fail("catalog.metadata must be an object");
  else {
    if (metadata.id !== "KIORLY_CLOSURE_32") fail("catalog.metadata.id must be KIORLY_CLOSURE_32");
    if (metadata.section !== "S27") fail("catalog.metadata.section must be S27");
    if (!isNonEmptyString(metadata.version)) fail("catalog.metadata.version must be a non-empty string");
    if (!isNonEmptyString(metadata.createdAt)) fail("catalog.metadata.createdAt must be a non-empty string");
    if (typeof metadata.resultsClaimed !== "boolean") fail("catalog.metadata.resultsClaimed must be a boolean");
  }

  const allowedCatalogStatuses = Array.isArray(catalog.statusValues) ? catalog.statusValues : null;
  if (!allowedCatalogStatuses || allowedCatalogStatuses.length === 0) fail("catalog.statusValues must be a non-empty array");
  const allowedStatuses = new Set(allowedCatalogStatuses ?? []);

  const scenarios = Array.isArray(catalog.scenarios) ? catalog.scenarios : null;
  if (!scenarios) fail("catalog.scenarios must be an array");
  else {
    if (scenarios.length === 0) fail("catalog.scenarios must not be empty");
    const seenScenarios = new Set();
    scenarios.forEach((scenario, i) => {
      if (!isObject(scenario)) {
        fail(`catalog.scenarios[${i}] must be an object`);
        return;
      }
      const label = isNonEmptyString(scenario.id) ? scenario.id : `scenarios[${i}]`;
      if (!isNonEmptyString(scenario.id)) fail(`catalog.scenarios[${i}].id must be a non-empty string`);
      else {
        if (seenScenarios.has(scenario.id)) fail(`duplicate scenario id ${scenario.id}`);
        seenScenarios.add(scenario.id);
      }
      if (!allowedStatuses.has(scenario.status)) {
        fail(`scenario ${label} has status ${JSON.stringify(scenario.status)} not listed in catalog.statusValues`);
      }
      if (typeof scenario.runId !== "string") fail(`scenario ${label} runId must be a string`);
      if (!Array.isArray(scenario.evidence)) fail(`scenario ${label} evidence must be an array`);
      if (
        (scenario.status === "PASS" || scenario.status === "FAIL") &&
        ((typeof scenario.runId !== "string" || scenario.runId.trim() === "") ||
          !Array.isArray(scenario.evidence) || scenario.evidence.length === 0)
      ) {
        fail(`scenario ${label} claims ${scenario.status} without a runId and evidence`);
      }
    });
  }

  const budgets = catalog.performanceBudgets;
  if (!isObject(budgets)) fail("catalog.performanceBudgets must be an object");
  else {
    if (!isNonEmptyString(budgets.status)) fail("catalog.performanceBudgets.status must be a non-empty string");
    const metrics = Array.isArray(budgets.metrics) ? budgets.metrics : null;
    if (!metrics || metrics.length === 0) fail("catalog.performanceBudgets.metrics must be a non-empty array");
    else {
      metrics.forEach((metric, i) => {
        if (!isObject(metric)) {
          fail(`catalog.performanceBudgets.metrics[${i}] must be an object`);
          return;
        }
        const label = isNonEmptyString(metric.id) ? metric.id : `metrics[${i}]`;
        if (!isNonEmptyString(metric.id)) fail(`catalog.performanceBudgets.metrics[${i}].id must be a non-empty string`);
        if (!isNonEmptyString(metric.status)) fail(`performance budget ${label} must have a status`);
        if (!Object.prototype.hasOwnProperty.call(metric, "observed")) fail(`performance budget ${label} must carry observed (null when unmeasured)`);
        if (!Object.prototype.hasOwnProperty.call(metric, "evidenceUri")) fail(`performance budget ${label} must carry evidenceUri (null when no evidence)`);
        if ((metric.status === "PASS" || metric.status === "FAIL") && (metric.observed === null || metric.observed === undefined)) {
          fail(`performance budget ${label} claims ${metric.status} without an observed value`);
        }
      });
    }
    for (const key of ["loadProfiles", "measures"]) {
      if (key in budgets && !Array.isArray(budgets[key])) fail(`catalog.performanceBudgets.${key} must be an array when present`);
    }
  }

  return errors;
}

// ---------------------------------------------------------------------------------------------
// Input loading and scorecard construction.
// ---------------------------------------------------------------------------------------------

function toDisplayPath(absPath) {
  const rel = path.relative(REPO_ROOT, absPath);
  if (rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel)) return rel.split(path.sep).join("/");
  return absPath;
}

function resolveInputPath(value, defaultRelative) {
  if (value === null || value === undefined) return path.join(REPO_ROOT, defaultRelative);
  return path.resolve(process.cwd(), value);
}

/**
 * Read and validate the manifest and S27 scenario catalog from disk.
 * Defaults are anchored at the repository root; explicit paths resolve against the cwd.
 */
export function loadInputs(options = {}) {
  const manifestAbs = resolveInputPath(options.manifestPath, DEFAULT_MANIFEST_PATH);
  const catalogAbs = resolveInputPath(options.catalogPath, DEFAULT_CATALOG_PATH);
  const read = (absPath, label) => {
    let bytes;
    try {
      bytes = fs.readFileSync(absPath);
    } catch (err) {
      throw new ScorecardInputError([`cannot read ${label} ${toDisplayPath(absPath)}: ${err.code ?? err.message}`]);
    }
    let json;
    try {
      json = JSON.parse(bytes.toString("utf8"));
    } catch (err) {
      throw new ScorecardInputError([`${label} ${toDisplayPath(absPath)} is not valid JSON: ${err.message}`]);
    }
    return { json, sha256: crypto.createHash("sha256").update(bytes).digest("hex") };
  };
  const manifestRead = read(manifestAbs, "manifest");
  const catalogRead = read(catalogAbs, "scenario catalog");
  const errors = validateInputs(manifestRead.json, catalogRead.json);
  if (errors.length > 0) throw new ScorecardInputError(errors);
  return {
    manifest: manifestRead.json,
    catalog: catalogRead.json,
    manifestSha256: manifestRead.sha256,
    catalogSha256: catalogRead.sha256,
    manifestLabel: toDisplayPath(manifestAbs),
    catalogLabel: toDisplayPath(catalogAbs),
  };
}

function summarizeS27(catalog) {
  const statusValues = Array.isArray(catalog.statusValues) ? catalog.statusValues : [];
  const scenarioCounts = Object.fromEntries(statusValues.map((status) => [status, 0]));
  let withRunId = 0;
  let withEvidence = 0;
  for (const scenario of catalog.scenarios) {
    scenarioCounts[scenario.status] = (scenarioCounts[scenario.status] ?? 0) + 1;
    if (scenario.runId.trim() !== "") withRunId += 1;
    if (scenario.evidence.length > 0) withEvidence += 1;
  }

  const budgets = catalog.performanceBudgets;
  const metricsByStatus = {};
  let observedCount = 0;
  let evidenceCount = 0;
  for (const metric of budgets.metrics) {
    metricsByStatus[metric.status] = (metricsByStatus[metric.status] ?? 0) + 1;
    if (metric.observed !== null && metric.observed !== undefined) observedCount += 1;
    if (metric.evidenceUri !== null && metric.evidenceUri !== undefined) evidenceCount += 1;
  }
  const tallyStatuses = (items) => {
    const counts = {};
    for (const item of items ?? []) {
      if (isObject(item) && typeof item.status === "string") counts[item.status] = (counts[item.status] ?? 0) + 1;
    }
    return counts;
  };
  const loadProfiles = Array.isArray(budgets.loadProfiles) ? budgets.loadProfiles : [];
  const measures = Array.isArray(budgets.measures) ? budgets.measures : [];
  const evidencePresent =
    catalog.metadata.resultsClaimed === true ||
    withRunId > 0 ||
    withEvidence > 0 ||
    observedCount > 0 ||
    evidenceCount > 0 ||
    (typeof budgets.status === "string" && budgets.status !== "NOT_RUN" && budgets.status !== "TO_BE_DESIGNED");

  return {
    catalog: {
      id: catalog.metadata.id,
      version: catalog.metadata.version,
      createdAt: catalog.metadata.createdAt,
      status: catalog.metadata.status ?? null,
      resultsClaimed: catalog.metadata.resultsClaimed,
    },
    scenarios: {
      total: catalog.scenarios.length,
      countsByStatus: scenarioCounts,
      withRunId,
      withEvidence,
    },
    performanceBudgets: {
      status: budgets.status,
      metrics: budgets.metrics.length,
      metricsByStatus,
      observedCount,
      evidenceCount,
      loadProfiles: loadProfiles.length,
      loadProfilesByStatus: tallyStatuses(loadProfiles),
      measures: measures.length,
      measuresByStatus: tallyStatuses(measures),
    },
    evidencePresent,
    note: "The S27 scenario catalog is reported as recorded: scenario run IDs, evidence and budget observations are zero unless the catalog itself records them. Its statuses are not re-verified here.",
  };
}

function buildMetricRecords() {
  return METRIC_CATALOG.map((entry) => {
    if (!PENDING_STATUSES.includes(entry.pendingStatus)) {
      throw new Error(`internal scorecard catalog error: ${entry.id} pendingStatus ${JSON.stringify(entry.pendingStatus)} is not a pending status`);
    }
    const record = {
      id: entry.id,
      kind: entry.kind,
      title: entry.title,
      requirementRows: [...entry.requirementRows],
      criterion: entry.criterion,
      proposedTarget: entry.proposedTarget ?? null,
      targetProvenance: TARGET_PROVENANCE,
      status: entry.pendingStatus,
      statusReason: entry.statusReason,
      measured: false,
      measurement: { value: null, numerator: null, denominator: null, observedAt: null, evidenceUri: null },
    };
    for (const field of METRIC_RECORD_FIELDS) record[field] = PENDING_VALUE;
    return record;
  });
}

function countStatuses(records) {
  const counts = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const record of records) counts[record.status] += 1;
  return counts;
}

function buildSelfChecks(manifest, catalog, sections, totals, metrics) {
  const checks = [];
  const add = (id, ok, detail) => checks.push({ id, ok: Boolean(ok), detail });

  add(
    "manifest.sections",
    manifest.sections.length === 32 && manifest.sections.every((section, i) => section.id === `S${String(i + 1).padStart(2, "0")}`),
    `manifest.sections has ${manifest.sections.length} sections in S01..S32 order`,
  );
  add(
    "manifest.denominator.rows",
    manifest.rows.length === manifest.denominator.rows && manifest.denominator.rowsFrozen === true,
    `manifest.rows.length ${manifest.rows.length} = frozen denominator ${manifest.denominator.rows}`,
  );
  add(
    "manifest.sectionRowCounts",
    sections.every((section) => section.rowCount === section.declaredRowCount) &&
      sections.reduce((sum, section) => sum + section.rowCount, 0) === manifest.rows.length,
    `sum of section row counts = ${sections.reduce((sum, section) => sum + section.rowCount, 0)} = manifest.rows.length`,
  );
  add(
    "manifest.crossCuttingRows",
    manifest.crossCutting.rows.length === manifest.denominator.crossCuttingRows &&
      manifest.crossCutting.rowCount === manifest.crossCutting.rows.length,
    `${manifest.crossCutting.rows.length} cross-cutting S00 rows = denominator ${manifest.denominator.crossCuttingRows}`,
  );
  add(
    "manifest.resultStates",
    Object.keys(totals.counts).every((state) => manifest.states.includes(state)),
    `all row result states are listed in manifest.states (${manifest.states.length} valid states)`,
  );
  add(
    "catalog.claimsBackedByEvidence",
    catalog.scenarios.every(
      (scenario) => !["PASS", "FAIL"].includes(scenario.status) || (scenario.runId.trim() !== "" && scenario.evidence.length > 0),
    ),
    "no scenario claims PASS/FAIL without a runId and evidence",
  );
  const zeroDenominator = evaluateMetric({ numerator: 0, denominator: 0, target: { comparator: ">=", threshold: 90, unit: "percent" } });
  add(
    "s31.zeroDenominatorNeverPasses",
    zeroDenominator.status === "INSUFFICIENT_DATA",
    `evaluateMetric(0/0) -> ${zeroDenominator.status} (never PASS)`,
  );
  add(
    "s31.statusVocabulary",
    STATUSES.length === 5 && STATUSES.every((status) => ["PASS", "FAIL", "BLOCKED", "INSUFFICIENT_DATA", "NOT_YET_MATURE"].includes(status)),
    `status vocabulary = ${STATUSES.join(", ")}`,
  );
  add(
    "s31.metricRecordSchema",
    METRIC_RECORD_FIELDS.length === 13 && metrics.every((metric) => METRIC_RECORD_FIELDS.every((field) => metric[field] === PENDING_VALUE)),
    `all ${metrics.length} metric records carry the 13 fields as ${PENDING_VALUE}`,
  );

  return {
    allOk: checks.every((check) => check.ok),
    failed: checks.filter((check) => !check.ok).length,
    total: checks.length,
    checks,
  };
}

/**
 * Build the S31 acceptance scorecard from parsed manifest and scenario catalog objects.
 * Throws ScorecardInputError on invalid input. Never invents measured values.
 */
export function buildScorecard(manifest, catalog, options = {}) {
  const errors = validateInputs(manifest, catalog);
  if (errors.length > 0) throw new ScorecardInputError(errors);

  const generatedAt = options.generatedAt ?? new Date().toISOString();
  if (typeof generatedAt !== "string" || Number.isNaN(Date.parse(generatedAt))) {
    throw new ScorecardInputError([`generatedAt must be an ISO timestamp (got ${JSON.stringify(generatedAt)})`]);
  }
  const manifestPath = options.manifestPath ?? DEFAULT_MANIFEST_PATH;
  const catalogPath = options.catalogPath ?? DEFAULT_CATALOG_PATH;
  const manifestSha256 = options.manifestSha256 ?? sha256Json(manifest);
  const catalogSha256 = options.catalogSha256 ?? sha256Json(catalog);

  const states = [...manifest.states];
  const emptyCounts = () => Object.fromEntries(states.map((state) => [state, 0]));
  const allRows = [...manifest.rows, ...manifest.crossCutting.rows];

  const rowsBySection = new Map();
  for (const row of manifest.rows) {
    if (!rowsBySection.has(row.section)) rowsBySection.set(row.section, []);
    rowsBySection.get(row.section).push(row);
  }

  const sections = manifest.sections.map((section) => {
    const counts = emptyCounts();
    for (const row of rowsBySection.get(section.id) ?? []) counts[row.result] += 1;
    return {
      id: section.id,
      number: section.number ?? section.id.slice(1),
      title: section.title,
      declaredRowCount: section.rowCount,
      rowCount: rowsBySection.get(section.id)?.length ?? 0,
      counts,
      total: rowsBySection.get(section.id)?.length ?? 0,
      manifestStatus: section.status ?? null,
    };
  });

  const sectionRowCounts = emptyCounts();
  for (const section of sections) for (const state of states) sectionRowCounts[state] += section.counts[state];
  const crossCuttingRowCounts = emptyCounts();
  for (const row of manifest.crossCutting.rows) crossCuttingRowCounts[row.result] += 1;
  const totalCounts = emptyCounts();
  for (const row of allRows) totalCounts[row.result] += 1;

  const s31Rows = manifest.rows.filter((row) => row.section === "S31");
  const s31Counts = emptyCounts();
  for (const row of s31Rows) s31Counts[row.result] += 1;

  const s27 = summarizeS27(catalog);
  const releaseCandidate = s27.evidencePresent ? "EVIDENCE_PRESENT_IN_INPUTS" : "NONE_IDENTIFIED";

  const metrics = buildMetricRecords();
  const statusCounts = countStatuses(metrics);
  const kindCounts = {};
  for (const kind of [...new Set(METRIC_CATALOG.map((entry) => entry.kind))]) {
    const records = metrics.filter((record) => record.kind === kind);
    kindCounts[kind] = { total: records.length, countsByStatus: countStatuses(records) };
  }

  const gates = metrics.filter((metric) => metric.kind === "release-safety-gate");
  const materialDefectBlocks = metrics.filter((metric) => metric.kind === "material-defect-block");
  const fieldTargets = metrics.filter((metric) => metric.kind === "field-target");
  const trackedMeasures = metrics.filter((metric) => metric.kind === "tracked-measure");

  const gateCounts = countStatuses(gates);
  const gateOverall = aggregateStatus(gates.map((gate) => gate.status));
  const fieldTargetsAllPass = fieldTargets.length > 0 && fieldTargets.every((metric) => metric.status === "PASS");
  const allRowsNotStarted = allRows.every((row) => row.result === "NOT_STARTED");

  const engineeringStatus = {
    overall: allRowsNotStarted ? "NOT_STARTED" : "NON_NOT_STARTED_ROWS_PRESENT",
    basis: "Recorded `result` states of manifest.rows and manifest.crossCutting.rows; not an independent verification.",
    sectionRows: manifest.rows.length,
    crossCuttingRows: manifest.crossCutting.rows.length,
    totalRows: allRows.length,
    counts: totalCounts,
    allRowsNotStarted,
    sectionsWithManifestStatusNotStarted: sections.filter((section) => section.manifestStatus === "NOT_STARTED").length,
    sectionsTotal: sections.length,
  };

  const notes = [
    "The manifest is the source of truth for row states: the scorecard counts recorded `result` values and changes no manifest row.",
    s31Counts.NOT_STARTED === s31Rows.length
      ? `All ${s31Rows.length} S31 rows remain NOT_STARTED; producing this scorecard does not mark any S31 requirement as met.`
      : `S31 row states as recorded: ${Object.entries(s31Counts).filter(([, n]) => n > 0).map(([state, n]) => `${state}: ${n}`).join(", ")}. The scorecard changes no manifest row.`,
    allRowsNotStarted
      ? "No release candidate exists in the inputs: no scenario run ID, scenario evidence or S27 budget observation is recorded. No release safety gate can pass and none is claimed."
      : `Release candidate evidence in inputs: ${releaseCandidate}. No verification is claimed by this scorecard itself.`,
    "Field targets are proposed targets from section 31 of the prompt, not external benchmarks and not frozen acceptance definitions.",
    `All 13 fields of every metric record are pending (${PENDING_VALUE}); no value, definition, owner, target, timestamp, confidence, numerator or denominator is invented.`,
    "Missing field evidence blocks any claim of proven commercial readiness; it does not block safe fixes or controlled TEST verification.",
    "Raw counts by product and cohort and small-group suppression are a pending structure and proposed policy only: no product or cohort measurement exists to report.",
  ];

  const scorecard = {
    schema: SCORECARD_SCHEMA_ID,
    schemaVersion: SCORECARD_SCHEMA_VERSION,
    generatedAt,
    claims: {
      verificationClaimed: false,
      acceptanceClaimed: false,
      provenCommercialReadiness: fieldTargetsAllPass,
      releaseCandidate,
      statement:
        "No verification, acceptance or commercial readiness is claimed. The scorecard reports recorded manifest states and pending-state metric records only; the generator executes no product verification.",
    },
    engineeringStatus,
    inputs: {
      manifest: {
        path: manifestPath,
        sha256: manifestSha256,
        id: manifest.id,
        revision: manifest.revision,
        createdAt: manifest.createdAt,
        sections: manifest.sections.length,
        rows: manifest.rows.length,
        crossCuttingRows: manifest.crossCutting.rows.length,
        totalRows: manifest.rows.length + manifest.crossCutting.rows.length,
      },
      scenarioCatalog: {
        path: catalogPath,
        sha256: catalogSha256,
        id: catalog.metadata.id,
        version: catalog.metadata.version,
        createdAt: catalog.metadata.createdAt,
        status: catalog.metadata.status ?? null,
        section: catalog.metadata.section,
        scenarios: catalog.scenarios.length,
        resultsClaimed: catalog.metadata.resultsClaimed,
      },
    },
    manifest: {
      id: manifest.id,
      revision: manifest.revision,
      schemaVersion: manifest.schemaVersion ?? null,
      createdAt: manifest.createdAt,
      prompt: manifest.prompt ?? null,
      denominator: manifest.denominator,
      states,
      sectionCount: manifest.sections.length,
      rowCount: manifest.rows.length,
      crossCuttingRowCount: manifest.crossCutting.rows.length,
      totalRowCount: allRows.length,
    },
    crossCutting: {
      id: manifest.crossCutting.id,
      title: manifest.crossCutting.title ?? null,
      note: manifest.crossCutting.note ?? null,
      rowCount: manifest.crossCutting.rows.length,
    },
    sections,
    totals: {
      sections: sections.length,
      sectionRows: manifest.rows.length,
      crossCuttingRows: manifest.crossCutting.rows.length,
      totalRows: allRows.length,
      counts: totalCounts,
      sectionRowCounts,
      crossCuttingRowCounts,
    },
    s31: {
      sectionId: "S31",
      title: manifest.sections.find((section) => section.id === "S31")?.title ?? null,
      manifestStatus: manifest.sections.find((section) => section.id === "S31")?.status ?? null,
      rowCount: s31Rows.length,
      counts: s31Counts,
      rows: s31Rows.map((row) => ({ id: row.id, kind: row.kind, title: row.title, result: row.result })),
    },
    s27,
    releaseSafetyGates: {
      statusVocabulary: [...STATUSES],
      overall: gateOverall,
      overallRule: "FAIL > BLOCKED > INSUFFICIENT_DATA > NOT_YET_MATURE > PASS",
      countsByStatus: gateCounts,
      releaseReady: gates.length > 0 && gates.every((gate) => gate.status === "PASS"),
      gates: gates.map((gate) => ({
        id: gate.id,
        title: gate.title,
        requirementRows: gate.requirementRows,
        criterion: gate.criterion,
        proposedTarget: gate.proposedTarget,
        status: gate.status,
        statusReason: gate.statusReason,
        measured: false,
      })),
      materialDefectBlocks: materialDefectBlocks.map((block) => ({
        id: block.id,
        title: block.title,
        requirementRows: block.requirementRows,
        rule: block.criterion,
        status: block.status,
        statusReason: block.statusReason,
        measured: false,
      })),
      pendingStateNote:
        "Gate statuses are pending-state only: no release candidate exists and no gate is claimed PASS. A gate passes only when a candidate-bound measurement satisfies it (evaluateMetric).",
    },
    scorecard: {
      statusVocabulary: [...STATUSES],
      aggregateStatusRule: "FAIL > BLOCKED > INSUFFICIENT_DATA > NOT_YET_MATURE > PASS",
      pendingValue: PENDING_VALUE,
      targetProvenance: TARGET_PROVENANCE,
      metricRecordSchema: {
        type: "object",
        required: [...METRIC_RECORD_FIELDS],
        pendingValue: PENDING_VALUE,
        properties: Object.fromEntries(METRIC_RECORD_FIELDS.map((field) => [field, { const: PENDING_VALUE }])),
        note: "A populated record must carry all 13 fields; until a record is frozen and measured, every field value is NOT_YET_MEASURED. No field value is invented.",
      },
      evaluationRules: [
        "blocked=true (material unresolved defect or declared blocker) -> BLOCKED",
        "numerator or denominator null/undefined -> INSUFFICIENT_DATA",
        "denominator <= 0 -> INSUFFICIENT_DATA (zero eligible denominator never passes)",
        "mature=false -> NOT_YET_MATURE",
        "denominator < minimumDenominator -> INSUFFICIENT_DATA",
        "otherwise compare value with target -> PASS | FAIL",
      ],
      statusCounts,
      kindCounts,
      metrics,
      fieldTargets: fieldTargets.map((metric) => metric.id),
      trackedMeasures: trackedMeasures.map((metric) => metric.id),
      rawCounts: {
        status: PENDING_VALUE,
        note: "Raw counts by product and cohort, beside aggregates, are not available: no measurement or eligible denominator exists yet. The structure is reserved and empty; no counts are invented.",
        aggregates: [],
        byProduct: [],
        byCohort: [],
        suppression: {
          status: "POLICY_PROPOSED_NOT_YET_EXERCISED",
          rule: "A sensitive group with fewer than threshold records is suppressed: count omitted (null) and marked suppressed.",
          threshold: SMALL_GROUP_SUPPRESSION_THRESHOLD,
          appliesTo: "sensitive product and cohort segments",
          suppressedLabel: "SUPPRESSED",
          exercised: false,
        },
        failingVerticalRule:
          "A failing vertical or cohort is never hidden by an average: per-product and per-cohort raw rows are reported beside aggregates and cannot be replaced by a weighted average.",
      },
      policies: {
        zeroEligibleDenominator: "INSUFFICIENT_DATA",
        zeroEligibleDenominatorNeverPasses: true,
        statusVocabulary: [...STATUSES],
        noHidingFailingVerticalBehindAverages: true,
        rawCountsByProductAndCohortBesideAggregates: true,
        smallGroupSuppressionThreshold: SMALL_GROUP_SUPPRESSION_THRESHOLD,
        proposedTargetsAreNotExternalBenchmarks: true,
        definitionsFrozenBeforeEvaluation: false,
        provenCommercialReadinessRequiresFieldEvidence: true,
        missingFieldEvidenceBlocksCommercialClaimOnly: true,
      },
    },
    notes,
  };

  const selfChecks = buildSelfChecks(manifest, catalog, sections, scorecard.totals, metrics);
  scorecard.selfChecks = selfChecks;
  if (!selfChecks.allOk) {
    const failed = selfChecks.checks.filter((check) => !check.ok).map((check) => check.id);
    throw new Error(`scorecard self-checks failed: ${failed.join(", ")}`);
  }

  return scorecard;
}

/**
 * Read the default (or given) inputs from disk and build the scorecard.
 */
export function generateScorecard(options = {}) {
  const inputs = loadInputs({ manifestPath: options.manifestPath, catalogPath: options.catalogPath });
  return buildScorecard(inputs.manifest, inputs.catalog, {
    manifestPath: inputs.manifestLabel,
    catalogPath: inputs.catalogLabel,
    manifestSha256: inputs.manifestSha256,
    catalogSha256: inputs.catalogSha256,
    generatedAt: options.generatedAt,
  });
}

// ---------------------------------------------------------------------------------------------
// Markdown rendering.
// ---------------------------------------------------------------------------------------------

function formatNumber(value) {
  return Number(value).toLocaleString("en-US");
}

function formatStateCounts(counts) {
  const parts = Object.entries(counts)
    .filter(([, count]) => count > 0)
    .map(([state, count]) => `${state}: ${formatNumber(count)}`);
  return parts.length > 0 ? parts.join(" · ") : "—";
}

function formatStatusCounts(counts) {
  return STATUSES.map((status) => `${status}: ${formatNumber(counts[status] ?? 0)}`).join(" · ");
}

function formatTarget(target) {
  if (!target) return "—";
  return target.label ?? `${target.comparator} ${target.threshold}${target.unit === "percent" ? "%" : ""}`;
}

export function renderMarkdown(scorecard) {
  const sc = scorecard;
  const lines = [];
  const add = (...items) => lines.push(...items);
  const esc = (value) => String(value ?? "—").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
  const num = formatNumber;
  const allNotStarted = sc.engineeringStatus.allRowsNotStarted;

  add("# KIORLY_CLOSURE_32 — S31 Enterprise Acceptance Scorecard", "");
  add(
    "> Generated by `platform/qualification/closure32/acceptance-scorecard.mjs` from the frozen closure manifest and the S27 scenario catalog. This file is generated output; do not edit by hand.",
    "",
  );
  add(`- **Generated at:** \`${sc.generatedAt}\``);
  add(`- **Schema:** \`${sc.schema}\` v${sc.schemaVersion}`);
  add(`- **Manifest input:** \`${sc.inputs.manifest.path}\` — sha256 \`${sc.inputs.manifest.sha256}\``);
  add(`- **S27 scenario catalog input:** \`${sc.inputs.scenarioCatalog.path}\` — sha256 \`${sc.inputs.scenarioCatalog.sha256}\``);
  add(`- **Engineering status (recorded manifest state):** **${sc.engineeringStatus.overall}**`);
  add(`- **Release candidate:** **${sc.claims.releaseCandidate}**`);
  add("- **Verification claimed:** **no** — this scorecard reports recorded manifest states and pending-state metric records; it executes no product verification and is not acceptance evidence.");
  add("");

  if (allNotStarted) {
    add(
      `> **Status: NOT_STARTED / no release candidate.** All ${num(sc.engineeringStatus.totalRows)} recorded manifest rows are NOT_STARTED (${num(sc.engineeringStatus.sectionRows)} section rows across ${sc.manifest.sectionCount} sections + ${num(sc.engineeringStatus.crossCuttingRows)} cross-cutting S00 rows). No release safety gate is PASS, no field target has a measured value, and no verification is claimed by this scorecard.`,
      "",
    );
  } else {
    add(
      `> **Status: recorded manifest state is not uniformly NOT_STARTED (${esc(sc.engineeringStatus.overall)}).** Release candidate: ${esc(sc.claims.releaseCandidate)}. No verification is claimed by this scorecard.`,
      "",
    );
  }

  add("## 1. Recorded engineering status and manifest counts", "");
  add(`- Manifest: \`${sc.manifest.id}\` revision ${sc.manifest.revision}, createdAt ${sc.manifest.createdAt}, schemaVersion ${sc.manifest.schemaVersion ?? "—"}`);
  add(`- Recorded row states across all ${num(sc.engineeringStatus.totalRows)} rows: ${formatStateCounts(sc.engineeringStatus.counts)}`);
  add(`- Sections with manifest status \`NOT_STARTED\`: ${sc.engineeringStatus.sectionsWithManifestStatusNotStarted}/${sc.engineeringStatus.sectionsTotal}`);
  add(`- S31 (this section): ${sc.s31.rowCount} rows — ${formatStateCounts(sc.s31.counts)}`);
  add("");
  add("Per-section counts of the manifest row `result` state (raw, unweighted, no averaging):", "");
  add("| Section | Title | Rows | Counts by result state (non-zero) |");
  add("|---|---|---:|---|");
  for (const section of sc.sections) {
    add(`| ${section.id} | ${esc(section.title)} | ${num(section.rowCount)} | ${formatStateCounts(section.counts)} |`);
  }
  add(`| **All 32 sections** | | **${num(sc.totals.sectionRows)}** | ${formatStateCounts(sc.totals.sectionRowCounts)} |`);
  add(`| S00 (cross-cutting, not one of the 32 sections) | ${esc(sc.crossCutting.title)} | ${num(sc.totals.crossCuttingRows)} | ${formatStateCounts(sc.totals.crossCuttingRowCounts)} |`);
  add(`| **All manifest rows** | | **${num(sc.totals.totalRows)}** | ${formatStateCounts(sc.totals.counts)} |`);
  add("");
  add(
    `Totals check: sum of section counts = ${num(sc.totals.sectionRows)} = manifest.rows.length; cross-cutting = ${num(sc.totals.crossCuttingRows)} = manifest.crossCutting.rows.length; total = ${num(sc.totals.totalRows)}.`,
    "",
  );

  add("## 2. Release safety gates — status", "");
  add(
    `Overall gate status: **${sc.releaseSafetyGates.overall}** (aggregate precedence: ${sc.releaseSafetyGates.overallRule}). Counts: ${formatStatusCounts(sc.releaseSafetyGates.countsByStatus)}. Release ready (all gates PASS): **${sc.releaseSafetyGates.releaseReady ? "yes" : "no"}**.`,
    "",
  );
  add("| Gate | Requirement row(s) | Criterion | Proposed target | Status | Why not PASS |");
  add("|---|---|---|---|---|---|");
  for (const gate of sc.releaseSafetyGates.gates) {
    add(
      `| ${gate.id} — ${esc(gate.title)} | ${gate.requirementRows.join(", ")} | ${esc(gate.criterion)} | ${esc(formatTarget(gate.proposedTarget))} | **${gate.status}** | ${esc(gate.statusReason)} |`,
    );
  }
  add("");
  add("### Material defect release blocks (privacy / clinical integrity / financial)", "");
  add("| Rule | Requirement row | Status | Why not evaluated as PASS |");
  add("|---|---|---|---|");
  for (const block of sc.releaseSafetyGates.materialDefectBlocks) {
    add(`| ${block.id} — ${esc(block.title)} | ${block.requirementRows.join(", ")} | **${block.status}** | ${esc(block.statusReason)} |`);
  }
  add("");
  add(sc.releaseSafetyGates.pendingStateNote, "");

  const targetMetrics = sc.scorecard.metrics.filter((metric) => metric.kind === "field-target");
  add("## 3. Field targets — proposed targets, no measured value", "");
  add("No field target has a measured value. A missing value is never reported as zero and no target is PASS.", "");
  add("| Metric | Requirement row | Proposed target (not an external benchmark) | Status | Why not measured |");
  add("|---|---|---|---|---|");
  for (const metric of targetMetrics) {
    add(
      `| ${metric.id} — ${esc(metric.title)} | ${metric.requirementRows.join(", ")} | ${esc(formatTarget(metric.proposedTarget))} | **${metric.status}** | ${esc(metric.statusReason)} |`,
    );
  }
  add("");

  const trackedMetrics = sc.scorecard.metrics.filter((metric) => metric.kind === "tracked-measure");
  add("## 4. Tracked measures — instrumentation, no measured value", "");
  add("| Measure | Requirement row | Criterion | Status | Why not measured |");
  add("|---|---|---|---|---|");
  for (const metric of trackedMetrics) {
    add(`| ${metric.id} — ${esc(metric.title)} | ${metric.requirementRows.join(", ")} | ${esc(metric.criterion)} | **${metric.status}** | ${esc(metric.statusReason)} |`);
  }
  add("");

  add("## 5. Metric record schema — the 13 required fields, all pending", "");
  add(
    `Every one of the ${sc.scorecard.metrics.length} metric records in the JSON output carries these 13 fields. In this snapshot every field value is \`${sc.scorecard.pendingValue}\`: no definition, number, owner, target, timestamp or confidence has been frozen or invented.`,
    "",
  );
  add("| # | Field | Value in every record |");
  add("|---|---|---|");
  sc.scorecard.metricRecordSchema.required.forEach((field, index) => {
    add(`| ${index + 1} | \`${field}\` | \`${sc.scorecard.metricRecordSchema.properties[field].const}\` |`);
  });
  add("");
  add(`Metric records by status: ${formatStatusCounts(sc.scorecard.statusCounts)}. Total records: ${sc.scorecard.metrics.length}.`);
  add("");
  add("| Kind | Records | By status |");
  add("|---|---:|---|");
  for (const [kind, summary] of Object.entries(sc.scorecard.kindCounts)) {
    add(`| \`${kind}\` | ${summary.total} | ${formatStatusCounts(summary.countsByStatus)} |`);
  }
  add("");

  add("## 6. Aggregation, zero-denominator and suppression rules", "");
  add("- **Zero eligible denominator:** returns `INSUFFICIENT_DATA` and can never be `PASS` (`evaluateMetric`).");
  add("- **Status vocabulary (exactly five):** `PASS`, `FAIL`, `BLOCKED`, `INSUFFICIENT_DATA`, `NOT_YET_MATURE`.");
  add(`- **Evaluation precedence in \`evaluateMetric\`:** ${sc.scorecard.evaluationRules.join("; ")}.`);
  add(`- **Raw counts by product and cohort:** \`${sc.scorecard.rawCounts.status}\` — no eligible measurement exists, so there are no rows; nothing is invented. Aggregates cannot replace per-product / per-cohort raw counts.`);
  add(
    `- **Small sensitive group suppression:** proposed policy threshold = fewer than ${sc.scorecard.rawCounts.suppression.threshold} records → \`SUPPRESSED\` (count omitted). Implemented in \`applySmallGroupSuppression\`; not yet exercised because no measurement exists.`,
  );
  add("- **No failing vertical hidden behind an average:** per-vertical / per-cohort raw rows are reported beside aggregates and never averaged away; a failing vertical fails the affected release.");
  add("- **Proposed targets, not benchmarks:** every threshold above comes from section 31 of the prompt and is proposed, not an external benchmark or a frozen acceptance definition.");
  add("");

  add("## 7. S27 scenario catalog and performance budgets (input state)", "");
  add(`- Catalog \`${sc.s27.catalog.id}\` v${sc.s27.catalog.version}, status ${sc.s27.catalog.status}, resultsClaimed: ${sc.s27.catalog.resultsClaimed}, createdAt ${sc.s27.catalog.createdAt}.`);
  add(`- Scenarios: ${sc.s27.scenarios.total} total — ${formatStateCounts(sc.s27.scenarios.countsByStatus)}; with runId: ${sc.s27.scenarios.withRunId}; with evidence: ${sc.s27.scenarios.withEvidence}.`);
  add(`- Performance budgets: status ${sc.s27.performanceBudgets.status}; ${sc.s27.performanceBudgets.metrics} metrics — ${formatStateCounts(sc.s27.performanceBudgets.metricsByStatus)}; observed values: ${sc.s27.performanceBudgets.observedCount}; evidence: ${sc.s27.performanceBudgets.evidenceCount}.`);
  add(`- Load profiles: ${sc.s27.performanceBudgets.loadProfiles} — ${formatStateCounts(sc.s27.performanceBudgets.loadProfilesByStatus)}; measures: ${sc.s27.performanceBudgets.measures} — ${formatStateCounts(sc.s27.performanceBudgets.measuresByStatus)}.`);
  add(`- ${sc.s27.note}`);
  add("");

  add("## 8. Executable self-checks (generator integrity only — not acceptance evidence)", "");
  add("| Check | OK | Detail |");
  add("|---|---|---|");
  for (const check of sc.selfChecks.checks) {
    add(`| \`${check.id}\` | ${check.ok ? "OK" : "**FAILED**"} | ${esc(check.detail)} |`);
  }
  add("");
  add(`Self-checks passed: ${sc.selfChecks.total - sc.selfChecks.failed}/${sc.selfChecks.total}.`, "");

  add("## 9. What this snapshot does and does not mean", "");
  for (const note of sc.notes) add(`- ${note}`);
  add("");
  add("How to regenerate this snapshot:", "");
  add("```sh");
  add("node platform/qualification/closure32/acceptance-scorecard.mjs --write _docs/closure-32/acceptance/CLOSURE32_ACCEPTANCE_SCORECARD_2026-12-17.md");
  add("node platform/qualification/closure32/acceptance-scorecard.mjs --json");
  add("```");
  add("");

  return lines.join("\n");
}

// ---------------------------------------------------------------------------------------------
// CLI.
// ---------------------------------------------------------------------------------------------

const USAGE = `KIORLY_CLOSURE_32 — S31 Enterprise Acceptance Scorecard generator

Usage:
  node platform/qualification/closure32/acceptance-scorecard.mjs [options]

Options:
  --json                  Emit the scorecard as JSON instead of markdown.
  --write <path>          Additionally write the rendered output to <path> (parent directories created).
  --manifest <path>       Manifest file (default: ${DEFAULT_MANIFEST_PATH}, relative to the repo root).
  --catalog <path>        S27 scenario catalog (default: ${DEFAULT_CATALOG_PATH}, relative to the repo root).
  --generated-at <iso>    Override the generatedAt timestamp (for reproducible snapshots).
  -h, --help              Show this help.

Markdown goes to stdout by default. Explicit relative paths resolve against the current working directory.
Exit codes: 0 scorecard produced; 2 invalid usage or invalid/missing input; 1 unexpected internal error.
`;

export function parseArgs(argv) {
  const options = { json: false, help: false, write: null, manifest: null, catalog: null, generatedAt: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const eq = arg.indexOf("=");
    const name = eq === -1 ? arg : arg.slice(0, eq);
    const takeValue = (option) => {
      if (eq !== -1) {
        const inline = arg.slice(eq + 1);
        if (inline === "") throw new UsageError(`missing value for ${option}`);
        return inline;
      }
      const next = argv[++i];
      if (next === undefined || next === "") throw new UsageError(`missing value for ${option}`);
      return next;
    };
    switch (name) {
      case "--json":
        if (eq !== -1) throw new UsageError("--json takes no value");
        options.json = true;
        break;
      case "--help":
      case "-h":
        options.help = true;
        break;
      case "--write":
        options.write = takeValue("--write");
        break;
      case "--manifest":
        options.manifest = takeValue("--manifest");
        break;
      case "--catalog":
        options.catalog = takeValue("--catalog");
        break;
      case "--generated-at":
        options.generatedAt = takeValue("--generated-at");
        break;
      default:
        throw new UsageError(`unknown argument: ${arg}`);
    }
  }
  return options;
}

export function main(argv = process.argv.slice(2)) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (err) {
    console.error(`acceptance-scorecard: ${err.message}`);
    console.error("Run with --help for usage.");
    return 2;
  }
  if (options.help) {
    process.stdout.write(USAGE);
    return 0;
  }
  try {
    const scorecard = generateScorecard({
      manifestPath: options.manifest ?? undefined,
      catalogPath: options.catalog ?? undefined,
      generatedAt: options.generatedAt ?? undefined,
    });
    const output = options.json ? `${JSON.stringify(scorecard, null, 2)}\n` : renderMarkdown(scorecard);
    if (options.write !== null) {
      const outPath = path.resolve(process.cwd(), options.write);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, output);
    }
    process.stdout.write(output);
    return 0;
  } catch (err) {
    if (err instanceof ScorecardInputError) {
      console.error("acceptance-scorecard: invalid input:");
      for (const message of err.errors) console.error(`  - ${message}`);
      return 2;
    }
    console.error(`acceptance-scorecard: ${err && err.message ? err.message : err}`);
    return 1;
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  process.exitCode = main(process.argv.slice(2));
}
