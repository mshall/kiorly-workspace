// Reopening request model (design section 7): exceptional, structured, time-boxed, maker-checker, mandatory re-close. Pure decisions over supplied facts.
// SOLO_ATTESTED (a single operator who holds every role) is a documented OPEN ITEM and is deliberately NOT implemented: a request can never be approved by its own requester,
// whatever the policy says (UNVALIDATED whether any country accepts a weaker mode; the finance owner and the accountant decide, see design section 7.6 and 16).
import { decideMakerChecker } from "./maker-checker.ts";
import { hasCapability, isLockedState, isMinor, isNonEmpty, type LockedState, type PeriodKind, type PeriodRole, type PeriodState } from "./accounting-period-types.ts";

export type ReopenScope =
  | { kind: "ENTRY_REFS"; entryRefs: string[] }
  | { kind: "ADJUSTMENT_TYPES"; adjustmentTypes: string[] }
  | { kind: "ACCOUNTS"; accounts: string[] }
  | { kind: "WHOLE_PERIOD" }; // only where the policy permits it for the period kind
/** What a posting (or amend) names, so the scope can be checked. */
export interface PostingTarget { entryRef?: string; adjustmentType?: string; account?: string }
export function isEmptyScope(s: ReopenScope | undefined): boolean {
  if (!s) return true;
  switch (s.kind) {
    case "WHOLE_PERIOD": return false;
    case "ENTRY_REFS": return !Array.isArray(s.entryRefs) || s.entryRefs.length === 0 || s.entryRefs.some((x) => !isNonEmpty(x));
    case "ADJUSTMENT_TYPES": return !Array.isArray(s.adjustmentTypes) || s.adjustmentTypes.length === 0 || s.adjustmentTypes.some((x) => !isNonEmpty(x));
    case "ACCOUNTS": return !Array.isArray(s.accounts) || s.accounts.length === 0 || s.accounts.some((x) => !isNonEmpty(x));
    default: return true;
  }
}
/** A posting is inside the scope only if it names the thing the scope lists (an unnamed posting is never inside a narrow scope). */
export function isInScope(scope: ReopenScope, t: PostingTarget): boolean {
  switch (scope.kind) {
    case "WHOLE_PERIOD": return true;
    case "ENTRY_REFS": return isNonEmpty(t.entryRef) && scope.entryRefs.includes(t.entryRef);
    case "ADJUSTMENT_TYPES": return isNonEmpty(t.adjustmentType) && scope.adjustmentTypes.includes(t.adjustmentType);
    case "ACCOUNTS": return isNonEmpty(t.account) && scope.accounts.includes(t.account);
  }
}

export interface ReopenPolicy {
  maxWindowHours: number | null; // null = not configured: fail closed
  wholePeriodScopeKinds: readonly PeriodKind[]; // empty = whole-period scope never permitted
  requiredApproversByKind: Partial<Record<PeriodKind, 1 | 2>>; // default 1
  mfaMaxAgeMs: number | null; // null = not configured: fail closed
}
export const emptyReopenPolicy = (): ReopenPolicy => ({ maxWindowHours: null, wholePeriodScopeKinds: [], requiredApproversByKind: {}, mfaMaxAgeMs: null });
export const requiredApprovers = (p: ReopenPolicy, kind: PeriodKind): 1 | 2 => (p.requiredApproversByKind[kind] === 2 ? 2 : 1);

export interface ReopenRequestDraft {
  tenantId: string; ledgerId: string; periodId: string; periodKind: PeriodKind; periodState: PeriodState;
  requester: { id: string; role: PeriodRole };
  reasonCode: string; reasonText: string; scope: ReopenScope | undefined;
  windowStartMs: number; windowEndMs: number;
  expectedEffectMinorByCurrency?: Record<string, number>; evidenceRef?: string;
}
export type ReopenRequestCode =
  | "ACTOR_NOT_AUTHORISED" | "PERIOD_NOT_LOCKED" | "REASON_CODE_REQUIRED" | "REASON_TEXT_REQUIRED" | "SCOPE_REQUIRED" | "WHOLE_PERIOD_NOT_PERMITTED"
  | "POLICY_NOT_CONFIGURED" | "WINDOW_INVALID" | "WINDOW_IN_PAST" | "WINDOW_EXCEEDS_POLICY" | "EXPECTED_EFFECT_INVALID" | "TENANT_REQUIRED";
export type ReopenRequestDecision = { ok: true; priorLockedState: LockedState; windowHours: number; requiredApprovers: 1 | 2 } | { ok: false; code: ReopenRequestCode };
/** Validate a reopen request (T6). Support staff, cashiers, branch managers and system never request; the maker is recorded so the same person can never approve. */
export function decideReopenRequest(d: ReopenRequestDraft, policy: ReopenPolicy, nowMs: number): ReopenRequestDecision {
  if (!isNonEmpty(d.tenantId) || !isNonEmpty(d.ledgerId) || !isNonEmpty(d.periodId)) return { ok: false, code: "TENANT_REQUIRED" };
  if (!hasCapability(d.requester.role, "PREPARE") || !isNonEmpty(d.requester.id)) return { ok: false, code: "ACTOR_NOT_AUTHORISED" };
  if (!isLockedState(d.periodState)) return { ok: false, code: "PERIOD_NOT_LOCKED" };
  if (!isNonEmpty(d.reasonCode)) return { ok: false, code: "REASON_CODE_REQUIRED" };
  if (!isNonEmpty(d.reasonText)) return { ok: false, code: "REASON_TEXT_REQUIRED" };
  if (isEmptyScope(d.scope)) return { ok: false, code: "SCOPE_REQUIRED" };
  if (d.scope!.kind === "WHOLE_PERIOD" && !policy.wholePeriodScopeKinds.includes(d.periodKind)) return { ok: false, code: "WHOLE_PERIOD_NOT_PERMITTED" };
  if (policy.maxWindowHours === null || !(policy.maxWindowHours > 0)) return { ok: false, code: "POLICY_NOT_CONFIGURED" };
  if (!Number.isFinite(d.windowStartMs) || !Number.isFinite(d.windowEndMs) || d.windowEndMs <= d.windowStartMs) return { ok: false, code: "WINDOW_INVALID" };
  if (d.windowEndMs <= nowMs) return { ok: false, code: "WINDOW_IN_PAST" };
  const hours = (d.windowEndMs - d.windowStartMs) / 3_600_000;
  if (hours > policy.maxWindowHours) return { ok: false, code: "WINDOW_EXCEEDS_POLICY" };
  if (d.expectedEffectMinorByCurrency && Object.entries(d.expectedEffectMinorByCurrency).some(([c, v]) => !/^[A-Z]{3}$/.test(c) || !isMinor(v))) return { ok: false, code: "EXPECTED_EFFECT_INVALID" };
  return { ok: true, priorLockedState: d.periodState, windowHours: hours, requiredApprovers: requiredApprovers(policy, d.periodKind) };
}

export interface ReopenRequestRecord {
  tenantId: string; ledgerId: string; periodId: string; periodKind: PeriodKind; requesterId: string; status: "PENDING" | "APPROVED" | "REJECTED" | "WITHDRAWN" | "EXPIRED";
  scope: ReopenScope; windowStartMs: number; windowEndMs: number; approvals: readonly string[]; // distinct approver ids so far
}
export interface ReopenApprover { id: string; role: PeriodRole; tenantId: string; mfaVerifiedAtMs: number | null }
export type ReopenApprovalCode = "ACTOR_NOT_AUTHORISED" | "CROSS_TENANT" | "NOT_PENDING" | "CHECKER_LACKS_ROLE" | "MAKER_CANNOT_CHECK" | "MFA_STEP_UP_REQUIRED" | "POLICY_NOT_CONFIGURED" | "WINDOW_ALREADY_ENDED" | "DUPLICATE_APPROVER";
export type ReopenApprovalDecision =
  | { ok: true; outcome: "APPROVED" | "APPROVAL_RECORDED"; approvals: string[]; required: 1 | 2; remaining: number }
  | { ok: false; code: ReopenApprovalCode };
/**
 * One approver's decision (T8). Maker-checker via decideMakerChecker (requester can never approve, approver must hold the approver capability), fresh MFA step-up required
 * (no policy value means refused), support staff never, other tenants never. With a two-approver policy the first approval is only recorded: the transition fires when OUTCOME is APPROVED.
 */
export function decideReopenApproval(r: ReopenRequestRecord, who: ReopenApprover, policy: ReopenPolicy, nowMs: number): ReopenApprovalDecision {
  if (who.role === "SUPPORT" || who.role === "SYSTEM" || !isNonEmpty(who.id)) return { ok: false, code: "ACTOR_NOT_AUTHORISED" };
  if (who.tenantId !== r.tenantId) return { ok: false, code: "CROSS_TENANT" };
  const mc = decideMakerChecker({ state: r.status, makerId: r.requesterId }, { id: who.id, qualified: hasCapability(who.role, "APPROVE") }, "PENDING");
  if (!mc.ok) return { ok: false, code: mc.code };
  if (nowMs >= r.windowEndMs) return { ok: false, code: "WINDOW_ALREADY_ENDED" };
  if (policy.mfaMaxAgeMs === null || !(policy.mfaMaxAgeMs > 0)) return { ok: false, code: "POLICY_NOT_CONFIGURED" };
  if (who.mfaVerifiedAtMs === null || !Number.isFinite(who.mfaVerifiedAtMs) || who.mfaVerifiedAtMs > nowMs || nowMs - who.mfaVerifiedAtMs > policy.mfaMaxAgeMs) return { ok: false, code: "MFA_STEP_UP_REQUIRED" };
  if (r.approvals.includes(who.id)) return { ok: false, code: "DUPLICATE_APPROVER" };
  const approvals = [...r.approvals, who.id]; const required = requiredApprovers(policy, r.periodKind);
  return { ok: true, outcome: approvals.length >= required ? "APPROVED" : "APPROVAL_RECORDED", approvals, required, remaining: Math.max(0, required - approvals.length) };
}

export type WindowState = "NOT_STARTED" | "OPEN" | "ENDED";
/** Half-open [windowStartMs, windowEndMs). The window ends at its limit even if nobody acts (T10 then moves the period to UNDER_REVIEW). */
export const reopenWindowState = (r: Pick<ReopenRequestRecord, "windowStartMs" | "windowEndMs">, nowMs: number): WindowState => (nowMs < r.windowStartMs ? "NOT_STARTED" : nowMs < r.windowEndMs ? "OPEN" : "ENDED");
