// S27-R018..R041: the 24 cross-product scenarios Q01..Q24 as machine-checkable oracles. For each case the assertions that
// must hold are taken from the expected outcome stated in the requirement (closure-32 prompt, section 27); the executable
// content (fixtures, actions, oracles) is DeepSeek's scenario-catalog-design.json, read here and never edited.
// This module judges a RECORDED run; it never drives a product. No run recorded is INSUFFICIENT_DATA, never a pass.
import { classifyEnvironment, combine, isNonEmptyString, isObject, loadDesign, result } from "./common.mjs";

const A = (...ids) => Object.freeze(ids);

/** Assertions every run of the case must record as true. Source: the expected outcome of each case in section 27. */
export const SCENARIO_ASSERTIONS = Object.freeze({
  Q01: A("exactly_one_confirmation", "other_actor_gets_alternatives"),
  Q02: A("pending_resolved_by_provider_reference", "exactly_one_capture"),
  Q03: A("explicit_conflict_shown", "data_preserved", "resolution_audited"),
  Q04: A("core_task_completed", "status_honest", "retry_bounded", "exactly_one_delivery"),
  Q05: A("no_false_success", "safe_retry_or_alternative_after_state_resolution"),
  Q06: A("warned_before_loss", "confirmed_records_preserved", "recovered_without_duplicate_writes"),
  Q07: A("access_change_consistent_across_surfaces"),
  Q08: A("resumed_or_reversed", "totals_reconciled", "subsequent_edits_protected"),
  Q09: A("restore_performed_independently", "hashes_verified", "relationships_verified", "balances_verified", "audit_verified", "recovery_objectives_verified"),
  Q10: A("data_compatible", "rollback_works", "in_flight_operations_preserved"),
  Q11: A("dates_correct", "slots_correct", "period_totals_correct", "receipts_correct"),
  Q12: A("authorized_adjusting_entry", "original_intact"),
  Q13: A("session_revoked", "reconnect_tested", "protected_local_state_verified"),
  Q14: A("contract_compatible_or_safe_update", "drafts_preserved"),
  Q15: A("loading_and_error_states_useful", "retries_bounded", "no_duplicate_action"),
  Q16: A("booking_usable", "records_usable", "unaffected_core_flows_usable"),
  Q17: A("review_before_merge", "correction_reversible"),
  Q18: A("record_preserved", "validation_preserved", "draft_preserved", "focus_preserved"),
  Q19: A("exact_discrepancy_identified", "exception_assigned", "resolution_recorded", "reconciled"),
  Q20: A("signup", "approval", "migration", "subscription", "staffed_branch", "booking", "service", "invoice", "payment", "refund", "close", "authorized_admin_view"),
  Q21: A("search", "booking", "attendance", "referral", "result", "follow_up", "billing", "complaint_recovery"),
  Q22: A("standalone_without_marketplace", "reconnect_without_duplicate_history"),
  Q23: A("guides_generated_from_real_roles", "opened_from_context", "actions_followed", "permissions_checked_after_role_change"),
  Q24: A("lang_ar", "lang_en", "lang_fr", "lang_es", "native_apps_covered", "responsive_widths_covered"),
});

export const Q24_LANGUAGES = Object.freeze(["ar", "en", "fr", "es"]);
/** Q24 requires emulator, device and browser evidence to be labelled separately. */
export const EVIDENCE_CLASSES = Object.freeze(["emulator", "device", "browser"]);
const DESIGN_FIELDS = ["fixture", "actor", "precondition", "exactActions", "inducedTestCondition", "expectedScreen", "expectedPersistedRecordsEvents", "independentOracle", "recovery", "cleanup", "duration", "redactedProof"];

/** "<= 30 s" / "<= 2 min" -> milliseconds, or null when the design bound cannot be read. */
export function parseDurationBound(text) {
  const m = /^\s*<=\s*(\d+(?:\.\d+)?)\s*(ms|s|sec|min|m)\s*$/i.exec(String(text));
  if (!m) return null;
  const unit = m[2].toLowerCase();
  return Number(m[1]) * (unit === "ms" ? 1 : unit === "s" || unit === "sec" ? 1000 : 60_000);
}

export function designEntries(design = loadDesign()) {
  return Object.fromEntries(design.scenarios.map((s) => [s.id, s]));
}

/** Is the design complete enough to be run? (Only what a run needs; DeepSeek's validator owns the design quality checks.) */
function designFinding(entry) {
  if (!entry) return result("INSUFFICIENT_DATA", "scenario has no designed entry");
  const missing = DESIGN_FIELDS.filter((f) => !isNonEmptyString(entry[f]));
  return missing.length ? result("INSUFFICIENT_DATA", `design incomplete: ${missing.join(", ")}`) : result("PASS", "design present");
}

function environmentFinding(run) {
  const env = classifyEnvironment(run.environment);
  if (env.kind === "isolated") return result("PASS", "isolated candidate");
  if (env.kind === "hosted-test") {
    return env.nonDestructive ? result("PASS", "hosted TEST, non-destructive") : result("BLOCKED", "hosted TEST runs must be declared non-destructive (S27-R015)");
  }
  if (env.kind === "missing") return result("INSUFFICIENT_DATA", "run environment is not recorded");
  return result("BLOCKED", `environment ${JSON.stringify(env.class)} is not an isolated candidate or hosted TEST`);
}

function q24Findings(run) {
  const out = [];
  const evidence = Array.isArray(run.evidence) ? run.evidence : [];
  if (evidence.length === 0) return [result("INSUFFICIENT_DATA", "no labelled evidence recorded")];
  const unlabelled = evidence.filter((e) => !isObject(e) || !EVIDENCE_CLASSES.includes(e.class));
  if (unlabelled.length) out.push(result("FAIL", `${unlabelled.length} evidence item(s) lack an emulator, device or browser label`));
  const classes = new Set(evidence.filter(isObject).map((e) => e.class));
  for (const c of EVIDENCE_CLASSES) if (!classes.has(c)) out.push(result("INSUFFICIENT_DATA", `no ${c} evidence recorded; classes are never merged`));
  const langs = new Set(evidence.filter(isObject).flatMap((e) => (Array.isArray(e.languages) ? e.languages : [])));
  for (const l of Q24_LANGUAGES) if (!langs.has(l)) out.push(result("INSUFFICIENT_DATA", `language ${l} has no evidence`));
  return out;
}

/**
 * Judge one recorded scenario run against its designed entry.
 * run: {
 *   runId, environment: { class, nonDestructive? }, durationMs,
 *   assertions: { <id>: boolean },
 *   oracle: { independent: boolean, passed: boolean },
 *   cleanup: { done: boolean }, proof: { present: boolean, redacted: boolean },
 *   evidence?: [{ class, languages?, ref }]   // Q24
 * }
 * Worst status wins (FAIL > BLOCKED > INSUFFICIENT_DATA > PASS), so one failed assertion fails the run even when other
 * evidence is missing. PASS here is a verdict on the recorded evidence only; it is not product verification.
 */
export function evaluateScenarioRun(scenarioId, run, design = loadDesign()) {
  const required = SCENARIO_ASSERTIONS[scenarioId];
  if (!required) throw new TypeError(`unknown scenario ${JSON.stringify(scenarioId)}`);
  const entry = designEntries(design)[scenarioId];
  const meta = { id: scenarioId, row: entry?.requirementRow ?? null };
  const dFinding = designFinding(entry);
  if (dFinding.status !== "PASS") return { ...dFinding, ...meta };
  if (run === undefined || run === null) return result("INSUFFICIENT_DATA", "NOT_RUN: no run recorded", meta);
  if (!isObject(run)) throw new TypeError("evaluateScenarioRun: run must be an object");

  const findings = [environmentFinding(run)];
  findings.push(isNonEmptyString(run.runId) ? result("PASS", "run id recorded") : result("INSUFFICIENT_DATA", "run id is not recorded"));

  const asserted = isObject(run.assertions) ? run.assertions : {};
  for (const id of required) {
    if (typeof asserted[id] !== "boolean") findings.push(result("INSUFFICIENT_DATA", `assertion ${id} not recorded (missing is not a pass)`));
    else if (asserted[id] === false) findings.push(result("FAIL", `assertion ${id} is false`));
  }

  if (!isObject(run.oracle) || typeof run.oracle.independent !== "boolean" || typeof run.oracle.passed !== "boolean") {
    findings.push(result("INSUFFICIENT_DATA", "independent oracle result is not recorded"));
  } else {
    if (run.oracle.independent !== true) findings.push(result("INSUFFICIENT_DATA", "oracle is not independent of the code under test"));
    if (run.oracle.passed === false) findings.push(result("FAIL", "independent oracle disagrees"));
  }

  if (!isObject(run.cleanup) || typeof run.cleanup.done !== "boolean") findings.push(result("INSUFFICIENT_DATA", "cleanup outcome is not recorded"));
  else if (!run.cleanup.done) findings.push(result("FAIL", "cleanup did not complete: synthetic data left behind"));

  if (!isObject(run.proof) || typeof run.proof.present !== "boolean" || typeof run.proof.redacted !== "boolean") findings.push(result("INSUFFICIENT_DATA", "redacted proof is not recorded"));
  else {
    if (!run.proof.present) findings.push(result("INSUFFICIENT_DATA", "no proof attached"));
    if (run.proof.present && !run.proof.redacted) findings.push(result("FAIL", "proof is not redacted"));
  }

  const bound = parseDurationBound(entry.duration);
  if (bound === null) findings.push(result("INSUFFICIENT_DATA", "designed duration bound is unreadable"));
  else if (typeof run.durationMs !== "number" || !Number.isFinite(run.durationMs) || run.durationMs < 0) findings.push(result("INSUFFICIENT_DATA", "duration is not recorded"));
  else if (run.durationMs > bound) findings.push(result("FAIL", `duration ${run.durationMs} ms exceeds the designed bound ${bound} ms`));

  if (scenarioId === "Q24") findings.push(...q24Findings(run));

  return { ...combine(findings), ...meta };
}

