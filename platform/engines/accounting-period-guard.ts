// The closed-period guard decision (design sections 4.2, 5.3 and 6). One pure function per write: does this posting, amend, adjustment, reversal or delete pass for the period it is
// dated in? Closed periods refuse direct posting; the only way to change a locked period's story is an authorised adjustment or reversal ENTRY that lands in an OPEN period (or inside an
// approved REOPENED scope and window), never a backdated edit. Money is integer minor units. Shadow mode reports would-refuse without refusing (rollout, A-21).
import { reopenWindowState, isInScope, type PostingTarget, type ReopenScope } from "./accounting-period-reopen.ts";
import { isCurrency, isFinanceRole, isMinor, isNonEmpty, type PeriodKind, type PeriodRole, type PeriodState } from "./accounting-period-types.ts";
import { compareDates, isIsoDate } from "./day-math.ts";

export type PostIntent = "POST" | "AMEND" | "ADJUSTMENT" | "REVERSAL" | "DELETE";
export type PostRefusal =
  | "POSTING_PERIOD_CLOSED" | "PERIOD_UNDER_REVIEW" | "PERIOD_NOT_DEFINED" | "OUTSIDE_REOPEN_SCOPE" | "SOFT_CLOSED_USE_ADJUSTMENT" | "SOFT_CLOSED_FINANCE_ONLY"
  | "ENTRY_DELETE_NOT_ALLOWED" | "ACTOR_NOT_AUTHORISED" | "ACTOR_REQUIRED" | "INVALID_AMOUNT" | "ENTRY_OUTSIDE_PERIOD" | "INVALID_INPUT";
export type Enforcement = "ENFORCE" | "SHADOW" | "OFF";
export interface PeriodRef { id: string; kind: PeriodKind; state: PeriodState; localStart: string; localEnd: string }
export interface ReopenAuthorisation { requestId: string; scope: ReopenScope; windowStartMs: number; windowEndMs: number }
export interface PostInput {
  intent: PostIntent;
  entryDate: string; // LOCAL date the entry is dated (the ledger's calendar zone)
  period: PeriodRef | null; // the stored period of the expected kind containing entryDate, or null when none is defined
  expectedKind: PeriodKind; // used when period is null
  actor: { id: string; role: PeriodRole }; // system jobs use id "SYSTEM:<job>", never an empty actor
  nowMs: number; // server time (recordedAt)
  amountMinor?: number; // optional integer check when the caller supplies the amount
  target?: PostingTarget; // what is being posted or amended, for the reopen scope
  reopen?: ReopenAuthorisation | null; // the approved reopen request for a REOPENED period
  enforcement?: Enforcement; // default ENFORCE
}
export type PostMode = "DIRECT" | "POST_SOFT_CLOSE" | "REOPEN_SCOPE" | "CREATE_DAILY_PERIOD" | "UNENFORCED";
export type PostDecision =
  | { allow: true; mode: PostMode; reopenRequestId?: string; staleReadiness?: boolean; shadow?: { wouldRefuse: PostRefusal } }
  | { allow: false; code: PostRefusal; state?: PeriodState; useAdjustment?: boolean; reason?: "WINDOW_NOT_STARTED" | "WINDOW_ENDED" | "NO_REOPEN_AUTHORISATION" | "SCOPE_MISMATCH" };

function decideEnforced(i: PostInput): PostDecision {
  if (!i.actor || !isNonEmpty(i.actor.id)) return { allow: false, code: "ACTOR_REQUIRED" };
  if (i.actor.role === "SUPPORT") return { allow: false, code: "ACTOR_NOT_AUTHORISED" };
  if (!isIsoDate(i.entryDate) || !Number.isFinite(i.nowMs)) return { allow: false, code: "INVALID_INPUT" };
  if (i.amountMinor !== undefined && !isMinor(i.amountMinor)) return { allow: false, code: "INVALID_AMOUNT" };
  if (i.intent === "DELETE") return { allow: false, code: "ENTRY_DELETE_NOT_ALLOWED", state: i.period?.state }; // posted entries are never deleted, in any state
  const p = i.period;
  if (!p) return i.expectedKind === "DAILY_OPERATIONAL" ? { allow: true, mode: "CREATE_DAILY_PERIOD" } : { allow: false, code: "PERIOD_NOT_DEFINED" };
  if (compareDates(i.entryDate, p.localStart) < 0 || compareDates(i.entryDate, p.localEnd) >= 0) return { allow: false, code: "ENTRY_OUTSIDE_PERIOD", state: p.state };
  const direct = i.intent === "POST" || i.intent === "ADJUSTMENT" || i.intent === "REVERSAL";
  switch (p.state) {
    case "OPEN": return { allow: true, mode: "DIRECT" };
    case "SOFT_CLOSED":
      if (i.intent === "AMEND") return { allow: false, code: "SOFT_CLOSED_USE_ADJUSTMENT", state: p.state, useAdjustment: true };
      if (!direct) return { allow: false, code: "INVALID_INPUT" };
      return isFinanceRole(i.actor.role) ? { allow: true, mode: "POST_SOFT_CLOSE", staleReadiness: true } : { allow: false, code: "SOFT_CLOSED_FINANCE_ONLY", state: p.state };
    case "UNDER_REVIEW": return { allow: false, code: "PERIOD_UNDER_REVIEW", state: p.state, useAdjustment: i.intent === "POST" || i.intent === "AMEND" };
    case "HARD_CLOSED":
    case "RECLOSED":
    case "REOPEN_REQUESTED": return { allow: false, code: "POSTING_PERIOD_CLOSED", state: p.state, useAdjustment: i.intent === "POST" || i.intent === "AMEND" };
    case "REOPENED": {
      const r = i.reopen;
      if (!r) return { allow: false, code: "OUTSIDE_REOPEN_SCOPE", state: p.state, reason: "NO_REOPEN_AUTHORISATION" };
      const w = reopenWindowState(r, i.nowMs);
      if (w !== "OPEN") return { allow: false, code: "OUTSIDE_REOPEN_SCOPE", state: p.state, reason: w === "NOT_STARTED" ? "WINDOW_NOT_STARTED" : "WINDOW_ENDED" };
      if (!isInScope(r.scope, i.target ?? {})) return { allow: false, code: "OUTSIDE_REOPEN_SCOPE", state: p.state, reason: "SCOPE_MISMATCH" };
      return { allow: true, mode: "REOPEN_SCOPE", reopenRequestId: r.requestId };
    }
  }
}
/** The guard. ENFORCE refuses; SHADOW allows and reports what it would have refused; OFF allows (the previous behaviour). */
export function decidePost(i: PostInput): PostDecision {
  const mode = i.enforcement ?? "ENFORCE";
  if (mode === "OFF") return { allow: true, mode: "UNENFORCED" };
  const d = decideEnforced(i);
  if (mode === "SHADOW" && !d.allow) return { allow: true, mode: "UNENFORCED", shadow: { wouldRefuse: d.code } };
  return d;
}

// ---------------------------------------------------------------------------------------------------- adjustments
export const ADJUSTMENT_KINDS = ["CORRECTION", "REVERSAL", "REFUND", "FEE_CHANGE", "WRITE_OFF", "OTHER"] as const;
export type AdjustmentKind = (typeof ADJUSTMENT_KINDS)[number];
export interface AdjustmentOriginal { ref: string; periodId: string; periodState: PeriodState; entryDate: string; amountMinor: number; currency: string; alreadyAdjustedMinor: number }
export interface AdjustmentRequest { kind: AdjustmentKind; amountMinor: number; currency: string; postingDate: string; reason: string; idempotencyKey: string; actor: { id: string; role: PeriodRole } }
export interface AdjustmentPolicy { approvalThresholdMinorByCurrency: Record<string, number>; kindsRequiringApproval: readonly AdjustmentKind[] }
export const defaultAdjustmentPolicy = (): AdjustmentPolicy => ({ approvalThresholdMinorByCurrency: {}, kindsRequiringApproval: ["WRITE_OFF", "FEE_CHANGE"] });
export type AdjustmentCode =
  | "INVALID_INPUT" | "ACTOR_NOT_AUTHORISED" | "REASON_REQUIRED" | "IDEMPOTENCY_KEY_REQUIRED" | "INVALID_AMOUNT" | "CURRENCY_MISMATCH" | "ADJUSTMENT_EXCEEDS_ORIGINAL"
  | "POSTING_DATE_IN_FUTURE" | "POSTING_BEFORE_ORIGINAL" | "NO_OPEN_PERIOD";
export type AdjustmentPlan =
  | { ok: true; targetPeriodId: string; postsInOriginalPeriod: boolean; needsApproval: boolean; approvalReason: "KIND" | "THRESHOLD" | null; referencesOriginal: string; amountMinor: number; currency: string; cumulativeAfterMinor: number }
  | { ok: false; code: AdjustmentCode };
/**
 * Plan a correction of an existing entry (generalised planPeriodAdjustment). The compensating entry references the original and lands in the EARLIEST open period on or after the
 * original's date and on or after the requested posting date; it never lands in a locked period. `openPeriods` are the stored OPEN (or SOFT_CLOSED, finance roles) periods of the
 * same ledger and kind, supplied by the adapter. Cumulative adjustments never exceed the original; currency never mixes. Amounts are signed minor units (a reduction is negative).
 */
export function planAdjustment(original: AdjustmentOriginal, req: AdjustmentRequest, openPeriods: ReadonlyArray<PeriodRef>, todayLocal: string, policy: AdjustmentPolicy): AdjustmentPlan {
  if (!isNonEmpty(req.actor?.id)) return { ok: false, code: "INVALID_INPUT" };
  if (!isFinanceRole(req.actor.role)) return { ok: false, code: "ACTOR_NOT_AUTHORISED" };
  if (!isNonEmpty(req.reason)) return { ok: false, code: "REASON_REQUIRED" };
  if (!isNonEmpty(req.idempotencyKey)) return { ok: false, code: "IDEMPOTENCY_KEY_REQUIRED" };
  if (!ADJUSTMENT_KINDS.includes(req.kind) || !isCurrency(req.currency) || !isCurrency(original.currency)) return { ok: false, code: "INVALID_INPUT" };
  if (!isMinor(req.amountMinor) || req.amountMinor === 0 || !isMinor(original.amountMinor) || !isMinor(original.alreadyAdjustedMinor)) return { ok: false, code: "INVALID_AMOUNT" };
  if (req.currency !== original.currency) return { ok: false, code: "CURRENCY_MISMATCH" };
  if (!isIsoDate(req.postingDate) || !isIsoDate(todayLocal) || !isIsoDate(original.entryDate)) return { ok: false, code: "INVALID_INPUT" };
  if (compareDates(req.postingDate, todayLocal) > 0) return { ok: false, code: "POSTING_DATE_IN_FUTURE" };
  if (compareDates(req.postingDate, original.entryDate) < 0) return { ok: false, code: "POSTING_BEFORE_ORIGINAL" };
  const after = original.alreadyAdjustedMinor + req.amountMinor;
  if (Math.abs(after) > Math.abs(original.amountMinor)) return { ok: false, code: "ADJUSTMENT_EXCEEDS_ORIGINAL" };
  const floor = req.postingDate; // already known to be on or after the original's date
  const target = [...openPeriods].filter((p) => (p.state === "OPEN" || p.state === "SOFT_CLOSED") && compareDates(p.localEnd, floor) > 0).sort((a, b) => compareDates(a.localStart, b.localStart))[0];
  if (!target) return { ok: false, code: "NO_OPEN_PERIOD" };
  const byKind = policy.kindsRequiringApproval.includes(req.kind);
  const limit = policy.approvalThresholdMinorByCurrency[req.currency];
  const byThreshold = limit !== undefined && Math.abs(req.amountMinor) >= limit;
  return { ok: true, targetPeriodId: target.id, postsInOriginalPeriod: target.id === original.periodId, needsApproval: byKind || byThreshold, approvalReason: byKind ? "KIND" : byThreshold ? "THRESHOLD" : null, referencesOriginal: original.ref, amountMinor: req.amountMinor, currency: req.currency, cumulativeAfterMinor: after };
}
