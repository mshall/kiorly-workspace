// The seven-state period machine as an explicit transition table with guards and reason codes (design section 4.1, rows T1 to T10). Pure: the adapter supplies the
// guard FACTS (computed from its own data), the engine decides. Every pair not in the table is refused TRANSITION_NOT_ALLOWED. Nothing leads from a locked state to OPEN
// and nothing reaches a locked state without passing UNDER_REVIEW. Concurrency: a decision is a pure function of its input, and the caller serialises per ledger under its
// own lock (expectedVersion is the optimistic check); a repeat with the same idempotency key is recognised by checkIdempotency, never re-applied.
import { decideMakerChecker } from "./maker-checker.ts";
import { createHash } from "node:crypto";
import { stableJson } from "./audit-chain.ts";
import { hasCapability, isLockedState, isNonEmpty, PERIOD_STATES, type Actor, type LockedState, type PeriodKind, type PeriodState } from "./accounting-period-types.ts";

export const PERIOD_EVENTS = ["SOFT_CLOSE", "REVERT_SOFT_CLOSE", "SUBMIT_FOR_REVIEW", "REQUEST_CHANGES", "APPROVE_CLOSE", "REQUEST_REOPEN", "REJECT_REOPEN", "WITHDRAW_REOPEN", "EXPIRE_REQUEST", "APPROVE_REOPEN", "EXPIRE_WINDOW"] as const;
export type PeriodEvent = (typeof PERIOD_EVENTS)[number];

export type TransitionCode =
  | "INVALID_INPUT" | "IDEMPOTENCY_KEY_REQUIRED" | "VERSION_CONFLICT" | "TRANSITION_NOT_ALLOWED" | "ACTOR_NOT_AUTHORISED" | "REASON_REQUIRED" | "SCHEDULER_NOT_ALLOWED"
  | "CHILD_PERIODS_NOT_CLOSED" | "DEPENDENT_PERIOD_LOCKED" | "READINESS_NOT_STORED" | "READINESS_NOT_FINALISABLE" | "READINESS_STALE" | "PRIOR_PERIOD_NOT_LOCKED"
  | "MAKER_CANNOT_CHECK" | "CHECKER_LACKS_ROLE" | "NOT_PENDING" | "AMENDMENTS_NOT_RECONCILED" | "WINDOW_EXCEEDS_POLICY" | "MFA_STEP_UP_REQUIRED" | "SECOND_APPROVER_REQUIRED"
  | "WINDOW_NOT_ENDED" | "REQUEST_NOT_EXPIRED" | "REQUEST_CONTEXT_MISSING";

/** Facts the adapter computed from its own data; the engine never reads storage. A missing fact is treated as NOT satisfied (fail closed). */
export interface TransitionFacts {
  hasFinanceScope?: boolean; // actor has finance scope for the ledger
  schedulerAllowedByPolicy?: boolean; // policy permits a system actor to soft-close
  childPeriodsClosedOrExcepted?: boolean; // MONTH and above: children soft-closed, or an approved exception covers it
  dependentSuccessorLocked?: boolean; // a HARD_CLOSED successor depends on this period
  readinessStored?: boolean; readinessCanFinalise?: boolean; readinessFresh?: boolean; // fresh = current fingerprint equals the stored run's
  priorPeriodLockedOrOrderingException?: boolean;
  amendmentsReconciled?: boolean; // post-amendment reconciliation run stored
  reopenWindowWithinPolicy?: boolean; reopenMfaFresh?: boolean; reopenApprovalComplete?: boolean; // approvalComplete = enough distinct approvers (see decideReopenApproval)
  windowEnded?: boolean; requestExpired?: boolean;
}
export interface TransitionInput {
  kind: PeriodKind; state: PeriodState; version: number; reopenCount: number;
  priorLockedState?: LockedState; // required while REOPEN_REQUESTED: the locked state to return to
  event: PeriodEvent; expectedVersion: number; idempotencyKey: string;
  actor: Actor; reason?: string;
  preparerId?: string; // who prepared the close under review (maker for APPROVE_CLOSE)
  requesterId?: string; // who filed the reopen request (maker for APPROVE_REOPEN; may withdraw)
  facts: TransitionFacts;
}
export type ActorRule = "PREPARER_CAP" | "APPROVER_CAP" | "FINANCE_MANAGER" | "SYSTEM" | "REQUESTER";
type Guard = (i: TransitionInput) => TransitionCode | null;
export interface TransitionRow { id: string; from: PeriodState; event: PeriodEvent; to: PeriodState | "BY_CONTEXT"; actors: readonly ActorRule[]; reasonRequired: boolean; guards: readonly string[] }

/** The table. `to: "BY_CONTEXT"` is resolved by `resolveTarget` (T5: HARD_CLOSED or RECLOSED by reopenCount; T7: back to the prior locked state). */
export const TRANSITIONS: readonly TransitionRow[] = [
  { id: "T1", from: "OPEN", event: "SOFT_CLOSE", to: "SOFT_CLOSED", actors: ["PREPARER_CAP", "SYSTEM"], reasonRequired: false, guards: ["FINANCE_SCOPE", "CHILDREN_CLOSED", "SCHEDULER_POLICY"] },
  { id: "T2", from: "SOFT_CLOSED", event: "REVERT_SOFT_CLOSE", to: "OPEN", actors: ["FINANCE_MANAGER"], reasonRequired: true, guards: ["NO_LOCKED_DEPENDENT"] },
  { id: "T3", from: "SOFT_CLOSED", event: "SUBMIT_FOR_REVIEW", to: "UNDER_REVIEW", actors: ["PREPARER_CAP"], reasonRequired: false, guards: ["READINESS_STORED"] },
  { id: "T4", from: "UNDER_REVIEW", event: "REQUEST_CHANGES", to: "SOFT_CLOSED", actors: ["APPROVER_CAP"], reasonRequired: true, guards: [] },
  { id: "T5", from: "UNDER_REVIEW", event: "APPROVE_CLOSE", to: "BY_CONTEXT", actors: ["APPROVER_CAP"], reasonRequired: false, guards: ["MAKER_CHECKER_PREPARER", "READINESS_FINALISABLE", "READINESS_FRESH", "PRIOR_LOCKED"] },
  { id: "T6a", from: "HARD_CLOSED", event: "REQUEST_REOPEN", to: "REOPEN_REQUESTED", actors: ["PREPARER_CAP"], reasonRequired: true, guards: [] },
  { id: "T6b", from: "RECLOSED", event: "REQUEST_REOPEN", to: "REOPEN_REQUESTED", actors: ["PREPARER_CAP"], reasonRequired: true, guards: [] },
  { id: "T7a", from: "REOPEN_REQUESTED", event: "REJECT_REOPEN", to: "BY_CONTEXT", actors: ["APPROVER_CAP"], reasonRequired: true, guards: ["PRIOR_LOCKED_STATE"] },
  { id: "T7b", from: "REOPEN_REQUESTED", event: "WITHDRAW_REOPEN", to: "BY_CONTEXT", actors: ["REQUESTER"], reasonRequired: false, guards: ["PRIOR_LOCKED_STATE"] },
  { id: "T7c", from: "REOPEN_REQUESTED", event: "EXPIRE_REQUEST", to: "BY_CONTEXT", actors: ["SYSTEM"], reasonRequired: false, guards: ["PRIOR_LOCKED_STATE", "REQUEST_EXPIRED"] },
  { id: "T8", from: "REOPEN_REQUESTED", event: "APPROVE_REOPEN", to: "REOPENED", actors: ["APPROVER_CAP"], reasonRequired: false, guards: ["MAKER_CHECKER_REQUESTER", "WINDOW_POLICY", "MFA", "APPROVAL_COMPLETE"] },
  { id: "T9", from: "REOPENED", event: "SUBMIT_FOR_REVIEW", to: "UNDER_REVIEW", actors: ["PREPARER_CAP"], reasonRequired: false, guards: ["AMENDMENTS_RECONCILED"] },
  { id: "T10", from: "REOPENED", event: "EXPIRE_WINDOW", to: "UNDER_REVIEW", actors: ["SYSTEM"], reasonRequired: false, guards: ["WINDOW_ENDED"] },
];

const GUARDS: Record<string, Guard> = {
  FINANCE_SCOPE: (i) => (i.actor.role === "SYSTEM" || i.facts.hasFinanceScope === true ? null : "ACTOR_NOT_AUTHORISED"),
  CHILDREN_CLOSED: (i) => (i.kind === "DAILY_OPERATIONAL" || i.facts.childPeriodsClosedOrExcepted === true ? null : "CHILD_PERIODS_NOT_CLOSED"),
  SCHEDULER_POLICY: (i) => (i.actor.role !== "SYSTEM" || i.facts.schedulerAllowedByPolicy === true ? null : "SCHEDULER_NOT_ALLOWED"),
  NO_LOCKED_DEPENDENT: (i) => (i.facts.dependentSuccessorLocked === false ? null : "DEPENDENT_PERIOD_LOCKED"),
  READINESS_STORED: (i) => (i.facts.readinessStored === true ? null : "READINESS_NOT_STORED"),
  AMENDMENTS_RECONCILED: (i) => (i.facts.amendmentsReconciled === true ? null : "AMENDMENTS_NOT_RECONCILED"),
  READINESS_FINALISABLE: (i) => (i.facts.readinessStored !== true ? "READINESS_NOT_STORED" : i.facts.readinessCanFinalise === true ? null : "READINESS_NOT_FINALISABLE"),
  READINESS_FRESH: (i) => (i.facts.readinessFresh === true ? null : "READINESS_STALE"),
  PRIOR_LOCKED: (i) => (i.facts.priorPeriodLockedOrOrderingException === true ? null : "PRIOR_PERIOD_NOT_LOCKED"),
  MAKER_CHECKER_PREPARER: (i) => makerChecker(i.preparerId, i),
  MAKER_CHECKER_REQUESTER: (i) => makerChecker(i.requesterId, i),
  PRIOR_LOCKED_STATE: (i) => (i.priorLockedState === "HARD_CLOSED" || i.priorLockedState === "RECLOSED" ? null : "REQUEST_CONTEXT_MISSING"),
  REQUEST_EXPIRED: (i) => (i.facts.requestExpired === true ? null : "REQUEST_NOT_EXPIRED"),
  WINDOW_POLICY: (i) => (i.facts.reopenWindowWithinPolicy === true ? null : "WINDOW_EXCEEDS_POLICY"),
  MFA: (i) => (i.facts.reopenMfaFresh === true ? null : "MFA_STEP_UP_REQUIRED"),
  APPROVAL_COMPLETE: (i) => (i.facts.reopenApprovalComplete === true ? null : "SECOND_APPROVER_REQUIRED"),
  WINDOW_ENDED: (i) => (i.facts.windowEnded === true ? null : "WINDOW_NOT_ENDED"),
};
/** Reuses the engines maker-checker decision: the maker (preparer or requester) can never be the checker, and the checker must hold the approver capability. */
function makerChecker(makerId: string | undefined, i: TransitionInput): TransitionCode | null {
  if (!isNonEmpty(makerId)) return "REQUEST_CONTEXT_MISSING";
  const v = decideMakerChecker({ state: "PENDING", makerId }, { id: i.actor.id, qualified: hasCapability(i.actor.role, "APPROVE") }, "PENDING");
  return v.ok ? null : v.code;
}
const actorOk = (rule: ActorRule, i: TransitionInput): boolean => {
  const { actor } = i;
  switch (rule) {
    case "SYSTEM": return actor.role === "SYSTEM";
    case "PREPARER_CAP": return hasCapability(actor.role, "PREPARE");
    case "APPROVER_CAP": return hasCapability(actor.role, "APPROVE");
    case "FINANCE_MANAGER": return actor.role === "FINANCE_MANAGER";
    case "REQUESTER": return isNonEmpty(i.requesterId) && actor.id === i.requesterId && hasCapability(actor.role, "PREPARE");
  }
};
const resolveTarget = (row: TransitionRow, i: TransitionInput): PeriodState =>
  row.to !== "BY_CONTEXT" ? row.to : row.id === "T5" ? (i.reopenCount > 0 ? "RECLOSED" : "HARD_CLOSED") : (i.priorLockedState as LockedState);

export type TransitionDecision =
  | { ok: true; transitionId: string; from: PeriodState; to: PeriodState; event: PeriodEvent; version: number; reopenCount: number; actor: Actor; reason: string | null; idempotencyKey: string; locked: boolean }
  | { ok: false; code: TransitionCode; transitionId: string | null; from: PeriodState | null; event: PeriodEvent | null };

/** Decide one transition. Pure and deterministic. A refusal is returned (never thrown) so the adapter can write the refusal to the audit trail. */
export function authoriseTransition(i: TransitionInput): TransitionDecision {
  if (!i || typeof i !== "object") return { ok: false, code: "INVALID_INPUT", transitionId: null, from: null, event: null };
  const refuse = (code: TransitionCode, id: string | null = null): TransitionDecision => ({ ok: false, code, transitionId: id, from: i.state, event: i.event });
  if (!PERIOD_STATES.includes(i.state) || !PERIOD_EVENTS.includes(i.event) || !Number.isInteger(i.version) || !Number.isInteger(i.expectedVersion) || !Number.isInteger(i.reopenCount) || i.reopenCount < 0 || !isNonEmpty(i.actor?.id) || !i.facts) return refuse("INVALID_INPUT");
  if (!isNonEmpty(i.idempotencyKey)) return refuse("IDEMPOTENCY_KEY_REQUIRED");
  const row = TRANSITIONS.find((r) => r.from === i.state && r.event === i.event);
  if (!row) return refuse("TRANSITION_NOT_ALLOWED");
  if (i.expectedVersion !== i.version) return refuse("VERSION_CONFLICT", row.id);
  if (!row.actors.some((a) => actorOk(a, i))) return refuse("ACTOR_NOT_AUTHORISED", row.id);
  if (row.reasonRequired && !isNonEmpty(i.reason)) return refuse("REASON_REQUIRED", row.id);
  for (const g of row.guards) { const c = GUARDS[g]!(i); if (c) return refuse(c, row.id); }
  const to = resolveTarget(row, i);
  return { ok: true, transitionId: row.id, from: i.state, to, event: i.event, version: i.version + 1, reopenCount: row.id === "T8" ? i.reopenCount + 1 : i.reopenCount, actor: i.actor, reason: isNonEmpty(i.reason) ? i.reason.trim() : null, idempotencyKey: i.idempotencyKey, locked: isLockedState(to) };
}

/** Events that can ever fire from a state (for UIs and for the exhaustive tests). */
export const eventsFrom = (s: PeriodState): PeriodEvent[] => TRANSITIONS.filter((r) => r.from === s).map((r) => r.event);

// ---------------------------------------------------------------------------------------------------- idempotency
/** Stable fingerprint of what a request asks for (not who or when); the same key with a different effect is IDEMPOTENCY_KEY_REUSED. */
export const requestFingerprint = (i: Pick<TransitionInput, "event" | "state" | "expectedVersion" | "reason">): string =>
  createHash("sha256").update(stableJson([i.event, i.state, i.expectedVersion, i.reason?.trim() ?? null])).digest("hex");
export type IdempotencyVerdict = "NEW" | "REPLAY" | "IDEMPOTENCY_KEY_REUSED";
export function checkIdempotency(previous: { key: string; fingerprint: string } | null | undefined, key: string, fingerprint: string): IdempotencyVerdict {
  if (!previous || previous.key !== key) return "NEW";
  return previous.fingerprint === fingerprint ? "REPLAY" : "IDEMPOTENCY_KEY_REUSED";
}
