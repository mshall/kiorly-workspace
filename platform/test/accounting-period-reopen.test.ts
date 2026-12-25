// U1: reopening request model with maker-checker and a time box. Acceptance A-3 (unauthorised reopening rejected), A-4 (maker-checker), A-18 (reopen window), A-8 (tenant and support, pure).
import test from "node:test";
import assert from "node:assert/strict";
import {
  decideReopenApproval, decideReopenRequest, emptyReopenPolicy, isEmptyScope, isInScope, reopenWindowState, requiredApprovers, type ReopenApprover, type ReopenPolicy, type ReopenRequestDraft, type ReopenRequestRecord,
} from "../engines/accounting-period-reopen.ts";
import { PERIOD_ROLES } from "../engines/accounting-period-types.ts";

const NOW = Date.parse("2026-07-10T09:00:00Z"); const H = 3_600_000;
const policy = (over: Partial<ReopenPolicy> = {}): ReopenPolicy => ({ maxWindowHours: 48, wholePeriodScopeKinds: [], requiredApproversByKind: { FISCAL_YEAR: 2 }, mfaMaxAgeMs: 300_000, ...over });
const draft = (over: Partial<ReopenRequestDraft> = {}): ReopenRequestDraft => ({
  tenantId: "t1", ledgerId: "l1", periodId: "p1", periodKind: "MONTH", periodState: "HARD_CLOSED", requester: { id: "req1", role: "ACCOUNTANT" }, reasonCode: "MISSED_INVOICE", reasonText: "Invoice 1042 was posted after close",
  scope: { kind: "ENTRY_REFS", entryRefs: ["e-1"] }, windowStartMs: NOW + H, windowEndMs: NOW + 5 * H, ...over,
});
const codeOf = (d: ReopenRequestDraft, p = policy(), now = NOW) => { const r = decideReopenRequest(d, p, now); return r.ok ? "OK" : r.code; };

test("A-3: a well-formed request from a preparer on a locked period is accepted and remembers the lock it returns to", () => {
  const r = decideReopenRequest(draft(), policy(), NOW); assert.ok(r.ok); assert.equal(r.priorLockedState, "HARD_CLOSED"); assert.equal(r.windowHours, 4); assert.equal(r.requiredApprovers, 1);
  const rc = decideReopenRequest(draft({ periodState: "RECLOSED", periodKind: "FISCAL_YEAR" }), policy(), NOW); assert.ok(rc.ok); assert.equal(rc.priorLockedState, "RECLOSED"); assert.equal(rc.requiredApprovers, 2);
});

test("A-3: unauthorised reopening is rejected: wrong role, wrong state, no reason, no scope, whole-period scope without policy, window beyond maximum, no tenant", () => {
  for (const role of PERIOD_ROLES) assert.equal(codeOf(draft({ requester: { id: "x", role } })), role === "ACCOUNTANT" || role === "FINANCE_MANAGER" ? "OK" : "ACTOR_NOT_AUTHORISED", role);
  for (const s of ["OPEN", "SOFT_CLOSED", "UNDER_REVIEW", "REOPEN_REQUESTED", "REOPENED"] as const) assert.equal(codeOf(draft({ periodState: s })), "PERIOD_NOT_LOCKED", s);
  assert.equal(codeOf(draft({ reasonCode: " " })), "REASON_CODE_REQUIRED"); assert.equal(codeOf(draft({ reasonText: "" })), "REASON_TEXT_REQUIRED");
  for (const scope of [undefined, { kind: "ENTRY_REFS" as const, entryRefs: [] }, { kind: "ENTRY_REFS" as const, entryRefs: [""] }, { kind: "ACCOUNTS" as const, accounts: [] }, { kind: "ADJUSTMENT_TYPES" as const, adjustmentTypes: [] }, { kind: "NOPE" } as never]) assert.equal(codeOf(draft({ scope })), "SCOPE_REQUIRED", JSON.stringify(scope));
  assert.equal(codeOf(draft({ scope: { kind: "WHOLE_PERIOD" } })), "WHOLE_PERIOD_NOT_PERMITTED"); assert.equal(codeOf(draft({ scope: { kind: "WHOLE_PERIOD" } }), policy({ wholePeriodScopeKinds: ["MONTH"] })), "OK");
  assert.equal(codeOf(draft({ scope: { kind: "WHOLE_PERIOD" }, periodKind: "FISCAL_YEAR" }), policy({ wholePeriodScopeKinds: ["MONTH"] })), "WHOLE_PERIOD_NOT_PERMITTED");
  assert.equal(codeOf(draft({ windowEndMs: NOW + H + 48 * H })), "OK"); assert.equal(codeOf(draft({ windowEndMs: NOW + H + 48 * H + 1 })), "WINDOW_EXCEEDS_POLICY");
  assert.equal(codeOf(draft({ tenantId: "" })), "TENANT_REQUIRED"); assert.equal(codeOf(draft({ periodId: " " })), "TENANT_REQUIRED");
});

test("A-3: fail closed without policy: no maximum window configured means no request", () => {
  assert.equal(codeOf(draft(), emptyReopenPolicy()), "POLICY_NOT_CONFIGURED"); assert.equal(codeOf(draft(), policy({ maxWindowHours: 0 })), "POLICY_NOT_CONFIGURED"); assert.equal(codeOf(draft(), policy({ maxWindowHours: -1 })), "POLICY_NOT_CONFIGURED");
});

test("A-18: window validity: end after start, not already over, effect values are integer minor units", () => {
  assert.equal(codeOf(draft({ windowEndMs: NOW + H })), "WINDOW_INVALID"); assert.equal(codeOf(draft({ windowStartMs: NaN })), "WINDOW_INVALID"); assert.equal(codeOf(draft({ windowStartMs: NOW - 5 * H, windowEndMs: NOW })), "WINDOW_IN_PAST");
  assert.equal(codeOf(draft({ windowStartMs: NOW - H, windowEndMs: NOW + H })), "OK"); // already open is fine
  assert.equal(codeOf(draft({ expectedEffectMinorByCurrency: { EGP: 12_345, USD: -7 } })), "OK"); assert.equal(codeOf(draft({ expectedEffectMinorByCurrency: { EGP: 12.5 } })), "EXPECTED_EFFECT_INVALID"); assert.equal(codeOf(draft({ expectedEffectMinorByCurrency: { egp: 1 } })), "EXPECTED_EFFECT_INVALID");
});

const record = (over: Partial<ReopenRequestRecord> = {}): ReopenRequestRecord => ({ tenantId: "t1", ledgerId: "l1", periodId: "p1", periodKind: "MONTH", requesterId: "req1", status: "PENDING", scope: { kind: "ENTRY_REFS", entryRefs: ["e-1"] }, windowStartMs: NOW + H, windowEndMs: NOW + 5 * H, approvals: [], ...over });
const approver = (over: Partial<ReopenApprover> = {}): ReopenApprover => ({ id: "appr1", role: "OWNER", tenantId: "t1", mfaVerifiedAtMs: NOW - 60_000, ...over });
const ap = (r = record(), who = approver(), p = policy(), now = NOW) => { const d = decideReopenApproval(r, who, p, now); return d.ok ? `OK:${d.outcome}` : d.code; };

test("A-4: a qualified different approver with fresh MFA approves a single-approver request", () => {
  const d = decideReopenApproval(record(), approver(), policy(), NOW); assert.ok(d.ok); assert.equal(d.outcome, "APPROVED"); assert.deepEqual(d.approvals, ["appr1"]); assert.equal(d.remaining, 0);
});

test("A-4: the requester can never approve their own request, whatever role they hold (SOLO_ATTESTED is not implemented)", () => {
  for (const role of ["OWNER", "FINANCE_MANAGER", "ACCOUNTANT_OF_RECORD"] as const) assert.equal(ap(record(), approver({ id: "req1", role })), "MAKER_CANNOT_CHECK", role);
});

test("A-3/A-4/A-8: approver refusals: unqualified role, support, system, other tenant, not pending, window over, duplicate approver", () => {
  for (const role of ["ACCOUNTANT", "BRANCH_MANAGER", "CASHIER"] as const) assert.equal(ap(record(), approver({ role })), "CHECKER_LACKS_ROLE", role);
  assert.equal(ap(record(), approver({ role: "SUPPORT" })), "ACTOR_NOT_AUTHORISED"); assert.equal(ap(record(), approver({ role: "SYSTEM" })), "ACTOR_NOT_AUTHORISED"); assert.equal(ap(record(), approver({ id: "" })), "ACTOR_NOT_AUTHORISED");
  assert.equal(ap(record(), approver({ tenantId: "t2" })), "CROSS_TENANT");
  for (const status of ["APPROVED", "REJECTED", "WITHDRAWN", "EXPIRED"] as const) assert.equal(ap(record({ status })), "NOT_PENDING", status);
  const late = approver({ mfaVerifiedAtMs: NOW + 5 * H - 60_000 });
  assert.equal(ap(record(), late, policy(), NOW + 5 * H - 1), "OK:APPROVED"); assert.equal(ap(record(), late, policy(), NOW + 5 * H), "WINDOW_ALREADY_ENDED");
  assert.equal(ap(record({ periodKind: "FISCAL_YEAR", approvals: ["appr1"] }), approver()), "DUPLICATE_APPROVER");
});

test("A-4: fresh MFA step-up is required: missing, stale (at the limit plus one), in the future, or no policy value are all refused", () => {
  assert.equal(ap(record(), approver({ mfaVerifiedAtMs: null })), "MFA_STEP_UP_REQUIRED");
  assert.equal(ap(record(), approver({ mfaVerifiedAtMs: NOW - 300_000 })), "OK:APPROVED"); assert.equal(ap(record(), approver({ mfaVerifiedAtMs: NOW - 300_001 })), "MFA_STEP_UP_REQUIRED");
  assert.equal(ap(record(), approver({ mfaVerifiedAtMs: NOW + 1 })), "MFA_STEP_UP_REQUIRED"); assert.equal(ap(record(), approver({ mfaVerifiedAtMs: NaN })), "MFA_STEP_UP_REQUIRED");
  assert.equal(ap(record(), approver(), policy({ mfaMaxAgeMs: null })), "POLICY_NOT_CONFIGURED"); assert.equal(ap(record(), approver(), emptyReopenPolicy()), "POLICY_NOT_CONFIGURED");
});

test("A-4: a two-approver policy needs two DISTINCT approvers: the first is recorded, the second completes, the requester never counts", () => {
  const r0 = record({ periodKind: "FISCAL_YEAR" }); assert.equal(requiredApprovers(policy(), "FISCAL_YEAR"), 2); assert.equal(requiredApprovers(policy(), "MONTH"), 1);
  const first = decideReopenApproval(r0, approver({ id: "a1" }), policy(), NOW); assert.ok(first.ok); assert.equal(first.outcome, "APPROVAL_RECORDED"); assert.equal(first.remaining, 1); assert.equal(first.required, 2);
  const second = decideReopenApproval({ ...r0, approvals: first.approvals }, approver({ id: "a2", role: "FINANCE_MANAGER" }), policy(), NOW); assert.ok(second.ok); assert.equal(second.outcome, "APPROVED"); assert.deepEqual(second.approvals, ["a1", "a2"]);
  assert.equal(ap({ ...r0, approvals: ["a1"] }, approver({ id: "a1" })), "DUPLICATE_APPROVER"); assert.equal(ap({ ...r0, approvals: ["a1"] }, approver({ id: "req1" })), "MAKER_CANNOT_CHECK");
  assert.equal(requiredApprovers(policy({ requiredApproversByKind: { MONTH: 3 as 2 } }), "MONTH"), 1); // only 1 or 2 exist; anything else falls back to one
});

test("A-18: window states are half-open [start, end)", () => {
  const w = { windowStartMs: 1000, windowEndMs: 2000 };
  assert.equal(reopenWindowState(w, 999), "NOT_STARTED"); assert.equal(reopenWindowState(w, 1000), "OPEN"); assert.equal(reopenWindowState(w, 1999), "OPEN"); assert.equal(reopenWindowState(w, 2000), "ENDED"); assert.equal(reopenWindowState(w, 5000), "ENDED");
});

test("scope: narrow scopes list exactly what they name; unnamed postings are never inside them; whole-period matches everything", () => {
  assert.equal(isInScope({ kind: "ENTRY_REFS", entryRefs: ["a", "b"] }, { entryRef: "b" }), true); assert.equal(isInScope({ kind: "ENTRY_REFS", entryRefs: ["a"] }, { entryRef: "c" }), false);
  assert.equal(isInScope({ kind: "ENTRY_REFS", entryRefs: ["a"] }, {}), false); assert.equal(isInScope({ kind: "ENTRY_REFS", entryRefs: ["a"] }, { adjustmentType: "a" }), false);
  assert.equal(isInScope({ kind: "ADJUSTMENT_TYPES", adjustmentTypes: ["WRITE_OFF"] }, { adjustmentType: "WRITE_OFF" }), true); assert.equal(isInScope({ kind: "ACCOUNTS", accounts: ["4000"] }, { account: "4100" }), false);
  assert.equal(isInScope({ kind: "WHOLE_PERIOD" }, {}), true);
  assert.equal(isEmptyScope({ kind: "WHOLE_PERIOD" }), false); assert.equal(isEmptyScope(undefined), true); assert.equal(isEmptyScope({ kind: "ENTRY_REFS", entryRefs: ["a"] }), false);
});

test("purity: decisions do not mutate inputs and equal inputs give equal outputs", () => {
  const d = draft(); const r = record(); const snap = structuredClone({ d, r });
  assert.deepEqual(decideReopenRequest(d, policy(), NOW), decideReopenRequest(d, policy(), NOW)); assert.deepEqual(decideReopenApproval(r, approver(), policy(), NOW), decideReopenApproval(r, approver(), policy(), NOW)); assert.deepEqual({ d, r }, snap);
});
