// U1: the closed-period guard decision and the adjustment planner. Acceptance A-1 (closed-period modifications prevented, pure decision), A-2 (authorised adjustments, pure planner), A-21 (rollout safety: shadow, enforce, off).
import test from "node:test";
import assert from "node:assert/strict";
import { decidePost, defaultAdjustmentPolicy, planAdjustment, type AdjustmentOriginal, type AdjustmentRequest, type PeriodRef, type PostInput, type PostIntent } from "../engines/accounting-period-guard.ts";
import { PERIOD_ROLES, PERIOD_STATES, type PeriodRole, type PeriodState } from "../engines/accounting-period-types.ts";

const period = (state: PeriodState, over: Partial<PeriodRef> = {}): PeriodRef => ({ id: "p-2026-06", kind: "MONTH", state, localStart: "2026-06-01", localEnd: "2026-07-01", ...over });
const post = (state: PeriodState | null, over: Partial<PostInput> = {}): PostInput => ({ intent: "POST", entryDate: "2026-06-15", period: state ? period(state) : null, expectedKind: "MONTH", actor: { id: "u1", role: "ACCOUNTANT" }, nowMs: Date.parse("2026-07-10T09:00:00Z"), ...over });
const reopen = { requestId: "rr-1", scope: { kind: "ENTRY_REFS" as const, entryRefs: ["e-1"] }, windowStartMs: Date.parse("2026-07-10T08:00:00Z"), windowEndMs: Date.parse("2026-07-10T20:00:00Z") };
const codeOf = (i: PostInput) => { const d = decidePost(i); return d.allow ? `ALLOW:${d.mode}` : d.code; };

test("A-1: posting matrix: every state x intent (POST, AMEND, ADJUSTMENT, REVERSAL, DELETE) gives the documented outcome", () => {
  const expected: Record<PeriodState, Record<PostIntent, string>> = {
    OPEN: { POST: "ALLOW:DIRECT", AMEND: "ALLOW:DIRECT", ADJUSTMENT: "ALLOW:DIRECT", REVERSAL: "ALLOW:DIRECT", DELETE: "ENTRY_DELETE_NOT_ALLOWED" },
    SOFT_CLOSED: { POST: "ALLOW:POST_SOFT_CLOSE", AMEND: "SOFT_CLOSED_USE_ADJUSTMENT", ADJUSTMENT: "ALLOW:POST_SOFT_CLOSE", REVERSAL: "ALLOW:POST_SOFT_CLOSE", DELETE: "ENTRY_DELETE_NOT_ALLOWED" },
    UNDER_REVIEW: { POST: "PERIOD_UNDER_REVIEW", AMEND: "PERIOD_UNDER_REVIEW", ADJUSTMENT: "PERIOD_UNDER_REVIEW", REVERSAL: "PERIOD_UNDER_REVIEW", DELETE: "ENTRY_DELETE_NOT_ALLOWED" },
    HARD_CLOSED: { POST: "POSTING_PERIOD_CLOSED", AMEND: "POSTING_PERIOD_CLOSED", ADJUSTMENT: "POSTING_PERIOD_CLOSED", REVERSAL: "POSTING_PERIOD_CLOSED", DELETE: "ENTRY_DELETE_NOT_ALLOWED" },
    RECLOSED: { POST: "POSTING_PERIOD_CLOSED", AMEND: "POSTING_PERIOD_CLOSED", ADJUSTMENT: "POSTING_PERIOD_CLOSED", REVERSAL: "POSTING_PERIOD_CLOSED", DELETE: "ENTRY_DELETE_NOT_ALLOWED" },
    REOPEN_REQUESTED: { POST: "POSTING_PERIOD_CLOSED", AMEND: "POSTING_PERIOD_CLOSED", ADJUSTMENT: "POSTING_PERIOD_CLOSED", REVERSAL: "POSTING_PERIOD_CLOSED", DELETE: "ENTRY_DELETE_NOT_ALLOWED" },
    REOPENED: { POST: "OUTSIDE_REOPEN_SCOPE", AMEND: "OUTSIDE_REOPEN_SCOPE", ADJUSTMENT: "OUTSIDE_REOPEN_SCOPE", REVERSAL: "OUTSIDE_REOPEN_SCOPE", DELETE: "ENTRY_DELETE_NOT_ALLOWED" },
  };
  for (const s of PERIOD_STATES) for (const k of ["POST", "AMEND", "ADJUSTMENT", "REVERSAL", "DELETE"] as const) assert.equal(codeOf(post(s, { intent: k })), expected[s][k], `${s} ${k}`);
});

test("A-1: a refusal names the state and points at the adjustment path; an allow carries no refusal fields", () => {
  const d = decidePost(post("HARD_CLOSED")); assert.ok(!d.allow); assert.equal(d.state, "HARD_CLOSED"); assert.equal(d.useAdjustment, true);
  assert.equal((decidePost(post("HARD_CLOSED", { intent: "ADJUSTMENT" })) as { useAdjustment?: boolean }).useAdjustment, false); // an adjustment dated into a lock is refused; it must be dated in an open period
  const ok = decidePost(post("OPEN")); assert.ok(ok.allow); assert.equal(ok.mode, "DIRECT");
});

test("A-1: a posting is refused when its date lies outside the period it claims (half-open bounds) and when nothing defines the period", () => {
  assert.equal(codeOf(post("OPEN", { entryDate: "2026-07-01" })), "ENTRY_OUTSIDE_PERIOD");
  assert.equal(codeOf(post("OPEN", { entryDate: "2026-06-01" })), "ALLOW:DIRECT");
  assert.equal(codeOf(post("OPEN", { entryDate: "2026-05-31" })), "ENTRY_OUTSIDE_PERIOD");
  assert.equal(codeOf(post("OPEN", { entryDate: "2026-06-30" })), "ALLOW:DIRECT");
  assert.equal(codeOf(post(null)), "PERIOD_NOT_DEFINED"); assert.equal(codeOf(post(null, { expectedKind: "FISCAL_YEAR" })), "PERIOD_NOT_DEFINED");
  assert.equal(codeOf(post(null, { expectedKind: "DAILY_OPERATIONAL" })), "ALLOW:CREATE_DAILY_PERIOD");
  assert.equal(codeOf(post("OPEN", { entryDate: "2026-02-30" })), "INVALID_INPUT"); assert.equal(codeOf(post("OPEN", { nowMs: NaN })), "INVALID_INPUT");
});

test("A-1: the SOFT_CLOSED posting is finance-only, labelled, and marks the stored readiness stale", () => {
  for (const role of PERIOD_ROLES) {
    const d = decidePost(post("SOFT_CLOSED", { actor: { id: "u", role } }));
    if (role === "SUPPORT") assert.ok(!d.allow && d.code === "ACTOR_NOT_AUTHORISED");
    else if (["ACCOUNTANT", "FINANCE_MANAGER", "OWNER", "ACCOUNTANT_OF_RECORD"].includes(role)) { assert.ok(d.allow); assert.equal(d.mode, "POST_SOFT_CLOSE"); assert.equal(d.staleReadiness, true); }
    else assert.ok(!d.allow && d.code === "SOFT_CLOSED_FINANCE_ONLY", role);
  }
});

test("A-1/A-3: the actor is mandatory (null never accepted; system jobs are named), and Kiorly support can never write in any state", () => {
  for (const bad of [{ id: "", role: "ACCOUNTANT" }, { id: "  ", role: "OWNER" }, undefined, null]) assert.equal(codeOf(post("OPEN", { actor: bad as unknown as PostInput["actor"] })), "ACTOR_REQUIRED");
  assert.equal(codeOf(post("OPEN", { actor: { id: "SYSTEM:fee-sync", role: "SYSTEM" } })), "ALLOW:DIRECT");
  for (const s of PERIOD_STATES) assert.equal(codeOf(post(s, { actor: { id: "kiorly-support-1", role: "SUPPORT" }, reopen })), "ACTOR_NOT_AUTHORISED", s);
});

test("A-1: money must be an integer count of minor units (floats, NaN, strings are refused)", () => {
  for (const a of [10.5, NaN, Infinity, "100" as unknown as number, 2 ** 60]) assert.equal(codeOf(post("OPEN", { amountMinor: a })), "INVALID_AMOUNT", String(a));
  for (const a of [0, 1, -1, 123456, -999999999]) assert.equal(codeOf(post("OPEN", { amountMinor: a })), "ALLOW:DIRECT");
});

test("A-18: REOPENED: only inside the approved scope AND window; each allowed posting carries the reopen request id", () => {
  const t = { entryRef: "e-1" };
  const inScope = decidePost(post("REOPENED", { intent: "AMEND", target: t, reopen })); assert.ok(inScope.allow); assert.equal(inScope.mode, "REOPEN_SCOPE"); assert.equal(inScope.reopenRequestId, "rr-1");
  const miss = decidePost(post("REOPENED", { intent: "AMEND", target: { entryRef: "e-2" }, reopen })); assert.ok(!miss.allow && miss.code === "OUTSIDE_REOPEN_SCOPE" && miss.reason === "SCOPE_MISMATCH");
  const none = decidePost(post("REOPENED", { target: t, reopen: null })); assert.ok(!none.allow && none.reason === "NO_REOPEN_AUTHORISATION");
  const unnamed = decidePost(post("REOPENED", { reopen })); assert.ok(!unnamed.allow && unnamed.reason === "SCOPE_MISMATCH"); // a posting that names nothing is never inside a narrow scope
  const early = decidePost(post("REOPENED", { target: t, reopen, nowMs: reopen.windowStartMs - 1 })); assert.ok(!early.allow && early.reason === "WINDOW_NOT_STARTED");
  assert.ok(decidePost(post("REOPENED", { target: t, reopen, nowMs: reopen.windowStartMs })).allow); // start is inclusive
  assert.ok(decidePost(post("REOPENED", { target: t, reopen, nowMs: reopen.windowEndMs - 1 })).allow);
  const late = decidePost(post("REOPENED", { target: t, reopen, nowMs: reopen.windowEndMs })); assert.ok(!late.allow && late.reason === "WINDOW_ENDED"); // end is exclusive, even if nobody acted yet
  const adj = decidePost(post("REOPENED", { intent: "ADJUSTMENT", target: { adjustmentType: "CORRECTION" }, reopen: { ...reopen, scope: { kind: "ADJUSTMENT_TYPES", adjustmentTypes: ["CORRECTION"] } } })); assert.ok(adj.allow);
  const whole = decidePost(post("REOPENED", { reopen: { ...reopen, scope: { kind: "WHOLE_PERIOD" } } })); assert.ok(whole.allow);
  const acct = decidePost(post("REOPENED", { target: { account: "4000" }, reopen: { ...reopen, scope: { kind: "ACCOUNTS", accounts: ["4000"] } } })); assert.ok(acct.allow);
});

test("A-21: enforcement modes: ENFORCE refuses, SHADOW allows and reports would-refuse with the code, OFF restores the previous behaviour", () => {
  const closed = post("HARD_CLOSED");
  assert.equal(codeOf(closed), "POSTING_PERIOD_CLOSED"); assert.equal(codeOf({ ...closed, enforcement: "ENFORCE" }), "POSTING_PERIOD_CLOSED");
  const sh = decidePost({ ...closed, enforcement: "SHADOW" }); assert.ok(sh.allow && sh.mode === "UNENFORCED" && sh.shadow?.wouldRefuse === "POSTING_PERIOD_CLOSED");
  const shOk = decidePost({ ...post("OPEN"), enforcement: "SHADOW" }); assert.ok(shOk.allow && shOk.mode === "DIRECT" && !shOk.shadow);
  const off = decidePost({ ...closed, enforcement: "OFF" }); assert.ok(off.allow && off.mode === "UNENFORCED" && !off.shadow);
  for (const s of PERIOD_STATES) for (const k of ["POST", "AMEND", "ADJUSTMENT", "REVERSAL", "DELETE"] as const) { const d = decidePost({ ...post(s, { intent: k }), enforcement: "SHADOW" }); assert.ok(d.allow, `${s} ${k}`); }
});

test("A-1 property: the guard is pure and deterministic over random inputs; only OPEN, soft-close finance and reopen-in-scope ever allow a DIRECT write into an existing period", () => {
  let seed = 5; const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
  const roles = PERIOD_ROLES; const intents: PostIntent[] = ["POST", "AMEND", "ADJUSTMENT", "REVERSAL", "DELETE"];
  for (let n = 0; n < 3000; n++) {
    const state = PERIOD_STATES[Math.floor(rnd() * PERIOD_STATES.length)]!; const role = roles[Math.floor(rnd() * roles.length)] as PeriodRole; const intent = intents[Math.floor(rnd() * intents.length)]!;
    const i = post(state, { intent, actor: { id: "u", role }, reopen: rnd() < 0.5 ? reopen : null, target: rnd() < 0.5 ? { entryRef: "e-1" } : {}, nowMs: reopen.windowStartMs + Math.floor(rnd() * 30_000_000) - 5_000_000 });
    const a = decidePost(i); assert.deepEqual(a, decidePost(i));
    if (a.allow) { assert.notEqual(intent, "DELETE"); assert.notEqual(role, "SUPPORT"); assert.ok(["OPEN", "SOFT_CLOSED", "REOPENED"].includes(state), state); if (state === "REOPENED") assert.equal(a.mode, "REOPEN_SCOPE"); if (state === "SOFT_CLOSED") assert.notEqual(intent, "AMEND"); }
  }
});

// ---------------------------------------------------------------------------------------------------- adjustments
const orig = (over: Partial<AdjustmentOriginal> = {}): AdjustmentOriginal => ({ ref: "rev-9", periodId: "p-2026-06", periodState: "HARD_CLOSED", entryDate: "2026-06-15", amountMinor: 10_000, currency: "EGP", alreadyAdjustedMinor: 0, ...over });
const req = (over: Partial<AdjustmentRequest> = {}): AdjustmentRequest => ({ kind: "CORRECTION", amountMinor: -2_500, currency: "EGP", postingDate: "2026-07-10", reason: "wrong fee", idempotencyKey: "adj-1", actor: { id: "acc1", role: "ACCOUNTANT" }, ...over });
const open = [period("HARD_CLOSED"), period("OPEN", { id: "p-2026-07", localStart: "2026-07-01", localEnd: "2026-08-01" }), period("OPEN", { id: "p-2026-08", localStart: "2026-08-01", localEnd: "2026-09-01" })];
const plan = (o = orig(), r = req(), ps: PeriodRef[] = open, today = "2026-07-12") => planAdjustment(o, r, ps, today, defaultAdjustmentPolicy());

test("A-2: a correction of a locked entry plans ONE referencing entry into the earliest open period, never the closed one", () => {
  const p = plan(); assert.ok(p.ok); assert.equal(p.targetPeriodId, "p-2026-07"); assert.equal(p.postsInOriginalPeriod, false); assert.equal(p.referencesOriginal, "rev-9"); assert.equal(p.cumulativeAfterMinor, -2_500); assert.equal(p.needsApproval, false);
  const later = plan(orig(), req({ postingDate: "2026-08-05" }), open, "2026-08-06"); assert.ok(later.ok); assert.equal(later.targetPeriodId, "p-2026-08");
  const sameOpen = plan(orig({ periodId: "p-2026-07", periodState: "OPEN", entryDate: "2026-07-03" }), req({ postingDate: "2026-07-10" })); assert.ok(sameOpen.ok); assert.equal(sameOpen.postsInOriginalPeriod, true);
  assert.deepEqual(plan(orig(), req(), [period("HARD_CLOSED"), period("UNDER_REVIEW", { id: "p-x", localStart: "2026-07-01", localEnd: "2026-08-01" })]), { ok: false, code: "NO_OPEN_PERIOD" });
});

test("A-2: cumulative adjustments never exceed the original; the cap is on the running total in minor units, both signs", () => {
  assert.equal(plan(orig(), req({ amountMinor: -10_000 })).ok, true);
  assert.deepEqual(plan(orig(), req({ amountMinor: -10_001 })), { ok: false, code: "ADJUSTMENT_EXCEEDS_ORIGINAL" });
  assert.deepEqual(plan(orig({ alreadyAdjustedMinor: -9_000 }), req({ amountMinor: -1_001 })), { ok: false, code: "ADJUSTMENT_EXCEEDS_ORIGINAL" });
  assert.equal(plan(orig({ alreadyAdjustedMinor: -9_000 }), req({ amountMinor: -1_000 })).ok, true);
  assert.equal(plan(orig({ alreadyAdjustedMinor: -9_000 }), req({ amountMinor: 4_000 })).ok, true); // a partial reversal of an earlier cut stays inside the cap
  assert.deepEqual(plan(orig({ amountMinor: -10_000 }), req({ amountMinor: 10_001 })), { ok: false, code: "ADJUSTMENT_EXCEEDS_ORIGINAL" });
});

test("A-2: refusals: currency mismatch, future or earlier-than-original posting date, no reason, no idempotency key, floats and zero, non-finance actors", () => {
  assert.deepEqual(plan(orig(), req({ currency: "USD" })), { ok: false, code: "CURRENCY_MISMATCH" });
  assert.deepEqual(plan(orig(), req({ postingDate: "2026-07-13" })), { ok: false, code: "POSTING_DATE_IN_FUTURE" });
  assert.deepEqual(plan(orig(), req({ postingDate: "2026-06-14" })), { ok: false, code: "POSTING_BEFORE_ORIGINAL" });
  assert.deepEqual(plan(orig(), req({ reason: " " })), { ok: false, code: "REASON_REQUIRED" });
  assert.deepEqual(plan(orig(), req({ idempotencyKey: "" })), { ok: false, code: "IDEMPOTENCY_KEY_REQUIRED" });
  for (const a of [0, 12.5, NaN, Infinity]) assert.deepEqual(plan(orig(), req({ amountMinor: a })), { ok: false, code: "INVALID_AMOUNT" }, String(a));
  for (const role of ["CASHIER", "BRANCH_MANAGER", "SUPPORT", "SYSTEM"] as const) assert.deepEqual(plan(orig(), req({ actor: { id: "x", role } })), { ok: false, code: "ACTOR_NOT_AUTHORISED" }, role);
  assert.deepEqual(plan(orig(), req({ postingDate: "2026-02-30" })), { ok: false, code: "INVALID_INPUT" });
  assert.deepEqual(plan(orig({ currency: "egp" }), req()), { ok: false, code: "INVALID_INPUT" });
  assert.deepEqual(plan(orig(), req({ kind: "NOPE" as "CORRECTION" })), { ok: false, code: "INVALID_INPUT" });
});

test("A-2: approval routing: WRITE_OFF and FEE_CHANGE need a second person by default; a per-currency threshold routes large amounts; no threshold means none", () => {
  const p = (r: Partial<AdjustmentRequest>, pol = defaultAdjustmentPolicy()) => planAdjustment(orig(), req(r), open, "2026-07-12", pol);
  for (const kind of ["WRITE_OFF", "FEE_CHANGE"] as const) { const x = p({ kind }); assert.ok(x.ok && x.needsApproval && x.approvalReason === "KIND", kind); }
  for (const kind of ["CORRECTION", "REVERSAL", "REFUND", "OTHER"] as const) { const x = p({ kind }); assert.ok(x.ok && !x.needsApproval, kind); }
  const pol = { ...defaultAdjustmentPolicy(), approvalThresholdMinorByCurrency: { EGP: 2_000 } };
  const big = p({ amountMinor: -2_000 }, pol); assert.ok(big.ok && big.needsApproval && big.approvalReason === "THRESHOLD");
  const small = p({ amountMinor: -1_999 }, pol); assert.ok(small.ok && !small.needsApproval);
  const other = planAdjustment(orig({ currency: "USD" }), req({ currency: "USD", amountMinor: -9_000 }), open, "2026-07-12", pol); assert.ok(other.ok && !other.needsApproval);
});

test("A-2: planning is idempotent input to output (the adapter's idempotency key replays the first result) and does not mutate its inputs", () => {
  const o = orig(); const r = req(); const ps = structuredClone(open); const snap = structuredClone({ o, r, ps });
  assert.deepEqual(plan(o, r, ps), plan(o, r, ps)); assert.deepEqual({ o, r, ps }, snap);
});
