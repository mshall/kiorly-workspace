// U1: the seven-state period machine. Acceptance A-12 (state machine, exhaustive), A-4 (maker-checker, pure), A-3 (unauthorised, pure), A-15 (idempotency, pure), A-18 (reopen cycle, pure).
import test from "node:test";
import assert from "node:assert/strict";
import {
  authoriseTransition, checkIdempotency, eventsFrom, PERIOD_EVENTS, requestFingerprint, TRANSITIONS, type PeriodEvent, type TransitionCode, type TransitionFacts, type TransitionInput, type TransitionRow,
} from "../engines/accounting-period-state.ts";
import { isLockedState, PERIOD_ROLES, PERIOD_STATES, type PeriodRole, type PeriodState } from "../engines/accounting-period-types.ts";

const ALL_TRUE: TransitionFacts = {
  hasFinanceScope: true, schedulerAllowedByPolicy: true, childPeriodsClosedOrExcepted: true, dependentSuccessorLocked: false, readinessStored: true, readinessCanFinalise: true, readinessFresh: true,
  priorPeriodLockedOrOrderingException: true, amendmentsReconciled: true, reopenWindowWithinPolicy: true, reopenMfaFresh: true, reopenApprovalComplete: true, windowEnded: true, requestExpired: true,
};
/** The actor that the row's first rule admits, plus ids so maker-checker passes. */
const actorFor = (row: TransitionRow): { id: string; role: PeriodRole } => {
  const r = row.actors[0]!;
  return r === "SYSTEM" ? { id: "SYSTEM:scheduler", role: "SYSTEM" } : r === "FINANCE_MANAGER" ? { id: "fm1", role: "FINANCE_MANAGER" } : r === "APPROVER_CAP" ? { id: "approver1", role: "FINANCE_MANAGER" } : r === "REQUESTER" ? { id: "requester1", role: "ACCOUNTANT" } : { id: "prep1", role: "ACCOUNTANT" };
};
const happy = (row: TransitionRow, over: Partial<TransitionInput> = {}): TransitionInput => ({
  kind: "MONTH", state: row.from, version: 7, reopenCount: row.from === "RECLOSED" ? 1 : 0, priorLockedState: row.from === "REOPEN_REQUESTED" ? "HARD_CLOSED" : undefined, event: row.event, expectedVersion: 7, idempotencyKey: "k1",
  actor: actorFor(row), reason: "documented reason", preparerId: "prep1", requesterId: "requester1", facts: { ...ALL_TRUE }, ...over,
});
const code = (i: TransitionInput): TransitionCode | "OK" => { const d = authoriseTransition(i); return d.ok ? "OK" : d.code; };

test("A-12: the table has exactly the ten design transitions (T1 to T10, T6 and T7 split by source or event) and no duplicate (from, event) pair", () => {
  assert.equal(TRANSITIONS.length, 13);
  assert.equal(new Set(TRANSITIONS.map((r) => `${r.from}|${r.event}`)).size, TRANSITIONS.length);
  assert.equal(new Set(TRANSITIONS.map((r) => r.id)).size, TRANSITIONS.length);
});

test("A-12 exhaustive: all 7 states x 11 events: only the table's pairs can succeed, every other pair is TRANSITION_NOT_ALLOWED", () => {
  let pairs = 0;
  for (const s of PERIOD_STATES) for (const e of PERIOD_EVENTS) {
    pairs++; const row = TRANSITIONS.find((r) => r.from === s && r.event === e);
    if (!row) {
      for (const role of PERIOD_ROLES) assert.equal(code({ ...happy(TRANSITIONS[0]!), state: s, event: e, actor: { id: "a1", role }, priorLockedState: "HARD_CLOSED" }), "TRANSITION_NOT_ALLOWED", `${s} ${e} ${role}`);
    } else assert.equal(code(happy(row)), "OK", `${row.id}`);
  }
  assert.equal(pairs, 77);
});

test("A-12: every row reaches its documented target; T5 and T7 are decided by context", () => {
  const want: Record<string, PeriodState> = { T1: "SOFT_CLOSED", T2: "OPEN", T3: "UNDER_REVIEW", T4: "SOFT_CLOSED", T6a: "REOPEN_REQUESTED", T6b: "REOPEN_REQUESTED", T8: "REOPENED", T9: "UNDER_REVIEW", T10: "UNDER_REVIEW" };
  for (const row of TRANSITIONS) {
    const d = authoriseTransition(happy(row)); assert.ok(d.ok, row.id); if (!d.ok) continue;
    assert.equal(d.transitionId, row.id); assert.equal(d.from, row.from); assert.equal(d.version, 8);
    if (want[row.id]) assert.equal(d.to, want[row.id], row.id);
  }
  assert.equal((authoriseTransition(happy(TRANSITIONS.find((r) => r.id === "T5")!)) as { to: string }).to, "HARD_CLOSED");
  assert.equal((authoriseTransition(happy(TRANSITIONS.find((r) => r.id === "T5")!, { reopenCount: 1 })) as { to: string }).to, "RECLOSED");
  for (const prior of ["HARD_CLOSED", "RECLOSED"] as const) for (const id of ["T7a", "T7b", "T7c"]) {
    const row = TRANSITIONS.find((r) => r.id === id)!; assert.equal((authoriseTransition(happy(row, { priorLockedState: prior })) as { to: string }).to, prior);
  }
});

test("A-12: structure invariants: nothing leads from a locked state to OPEN, nothing skips UNDER_REVIEW into a lock, OPEN is entered only by T2 from SOFT_CLOSED", () => {
  for (const row of TRANSITIONS) {
    if (isLockedState(row.from)) assert.ok(row.to === "REOPEN_REQUESTED", `${row.id} leaves a locked state only into REOPEN_REQUESTED`);
    if (row.to === "BY_CONTEXT" && row.id === "T5") assert.equal(row.from, "UNDER_REVIEW");
    if (row.to === "OPEN") assert.deepEqual([row.from, row.event], ["SOFT_CLOSED", "REVERT_SOFT_CLOSE"]);
  }
  const intoLocked = TRANSITIONS.filter((r) => r.to === "BY_CONTEXT").map((r) => [r.id, r.from]);
  assert.deepEqual(intoLocked.filter(([, f]) => f === "UNDER_REVIEW").map(([i]) => i), ["T5"]); // the only way into a lock from review; T7 returns from REOPEN_REQUESTED
  assert.deepEqual(eventsFrom("OPEN"), ["SOFT_CLOSE"]); assert.deepEqual(eventsFrom("HARD_CLOSED"), ["REQUEST_REOPEN"]); assert.deepEqual(eventsFrom("RECLOSED"), ["REQUEST_REOPEN"]);
});

test("A-12: each guard blocks with its own code when its fact is false or missing (fail closed)", () => {
  const cases: Array<[string, Partial<TransitionFacts>, TransitionCode]> = [
    ["T1", { childPeriodsClosedOrExcepted: false }, "CHILD_PERIODS_NOT_CLOSED"], ["T1", { hasFinanceScope: false }, "ACTOR_NOT_AUTHORISED"],
    ["T2", { dependentSuccessorLocked: true }, "DEPENDENT_PERIOD_LOCKED"], ["T2", { dependentSuccessorLocked: undefined }, "DEPENDENT_PERIOD_LOCKED"],
    ["T3", { readinessStored: false }, "READINESS_NOT_STORED"],
    ["T5", { readinessStored: false }, "READINESS_NOT_STORED"], ["T5", { readinessCanFinalise: false }, "READINESS_NOT_FINALISABLE"], ["T5", { readinessFresh: false }, "READINESS_STALE"], ["T5", { priorPeriodLockedOrOrderingException: false }, "PRIOR_PERIOD_NOT_LOCKED"],
    ["T7c", { requestExpired: false }, "REQUEST_NOT_EXPIRED"],
    ["T8", { reopenWindowWithinPolicy: false }, "WINDOW_EXCEEDS_POLICY"], ["T8", { reopenMfaFresh: false }, "MFA_STEP_UP_REQUIRED"], ["T8", { reopenApprovalComplete: false }, "SECOND_APPROVER_REQUIRED"],
    ["T9", { amendmentsReconciled: false }, "AMENDMENTS_NOT_RECONCILED"], ["T10", { windowEnded: false }, "WINDOW_NOT_ENDED"],
  ];
  for (const [id, over, want] of cases) { const row = TRANSITIONS.find((r) => r.id === id)!; assert.equal(code(happy(row, { facts: { ...ALL_TRUE, ...over } })), want, `${id} ${JSON.stringify(over)}`); }
  const contextOnly = new Set(["T4", "T6a", "T6b", "T7a", "T7b"]); // no fact-based guard: they depend on the actor, reason and remembered lock only
  for (const row of TRANSITIONS) { const c = code(happy(row, { facts: {} })); assert.equal(c === "OK", contextOnly.has(row.id), `${row.id} with no facts gave ${c}`); }
});

test("A-1/A-12: the scheduler may soft-close only when the policy allows it; a human needs finance scope", () => {
  const t1 = TRANSITIONS.find((r) => r.id === "T1")!; const sys = { id: "SYSTEM:close-job", role: "SYSTEM" as const };
  assert.equal(code(happy(t1, { actor: sys })), "OK");
  assert.equal(code(happy(t1, { actor: sys, facts: { ...ALL_TRUE, schedulerAllowedByPolicy: false } })), "SCHEDULER_NOT_ALLOWED");
  assert.equal(code(happy(t1, { actor: sys, facts: { ...ALL_TRUE, schedulerAllowedByPolicy: undefined } })), "SCHEDULER_NOT_ALLOWED");
  assert.equal(code(happy(t1, { kind: "DAILY_OPERATIONAL", facts: { ...ALL_TRUE, childPeriodsClosedOrExcepted: undefined } })), "OK"); // a day has no child periods
});

test("A-3/A-4: who may fire what: unauthorised roles are refused on every row, and system fires only system rows", () => {
  for (const row of TRANSITIONS) for (const role of PERIOD_ROLES) {
    const i = happy(row, { actor: { id: role === "SYSTEM" ? "SYSTEM:job" : "someone", role } });
    const c = code(i);
    if (c === "OK") assert.ok(row.actors.some((a) => (a === "SYSTEM" && role === "SYSTEM") || (a === "PREPARER_CAP" && (role === "ACCOUNTANT" || role === "FINANCE_MANAGER")) || (a === "APPROVER_CAP" && ["FINANCE_MANAGER", "OWNER", "ACCOUNTANT_OF_RECORD"].includes(role)) || (a === "FINANCE_MANAGER" && role === "FINANCE_MANAGER")), `${row.id} ${role} unexpectedly OK`);
  }
  for (const role of ["SUPPORT", "CASHIER", "BRANCH_MANAGER"] as const) for (const row of TRANSITIONS) assert.notEqual(code(happy(row, { actor: { id: "x", role } })), "OK", `${row.id} ${role}`);
  assert.equal(code(happy(TRANSITIONS.find((r) => r.id === "T10")!, { actor: { id: "u", role: "FINANCE_MANAGER" } })), "ACTOR_NOT_AUTHORISED"); // window expiry is the system's
  assert.equal(code(happy(TRANSITIONS.find((r) => r.id === "T2")!, { actor: { id: "u", role: "ACCOUNTANT" } })), "ACTOR_NOT_AUTHORISED"); // only a finance manager reverts a soft close
});

test("A-4: maker-checker: the preparer cannot approve the close, the requester cannot approve the reopen, the withdrawer must be the requester", () => {
  const t5 = TRANSITIONS.find((r) => r.id === "T5")!; const t8 = TRANSITIONS.find((r) => r.id === "T8")!; const t7b = TRANSITIONS.find((r) => r.id === "T7b")!;
  assert.equal(code(happy(t5, { actor: { id: "prep1", role: "FINANCE_MANAGER" } })), "MAKER_CANNOT_CHECK");
  assert.equal(code(happy(t5, { actor: { id: "other", role: "FINANCE_MANAGER" } })), "OK");
  assert.equal(code(happy(t5, { preparerId: undefined })), "REQUEST_CONTEXT_MISSING");
  assert.equal(code(happy(t8, { actor: { id: "requester1", role: "OWNER" } })), "MAKER_CANNOT_CHECK");
  assert.equal(code(happy(t8, { actor: { id: "ok1", role: "OWNER" } })), "OK");
  assert.equal(code(happy(t8, { actor: { id: "ok1", role: "ACCOUNTANT" } })), "ACTOR_NOT_AUTHORISED"); // an accountant is not a qualified checker
  assert.equal(code(happy(t7b, { actor: { id: "someone-else", role: "ACCOUNTANT" } })), "ACTOR_NOT_AUTHORISED");
  assert.equal(code(happy(t7b, { actor: { id: "requester1", role: "ACCOUNTANT" } })), "OK");
});

test("A-12: reasons are mandatory where the table says so, blank counts as missing; the reason is trimmed into the decision", () => {
  for (const row of TRANSITIONS.filter((r) => r.reasonRequired)) for (const reason of [undefined, "", "   "]) assert.equal(code(happy(row, { reason })), "REASON_REQUIRED", `${row.id}`);
  for (const row of TRANSITIONS.filter((r) => !r.reasonRequired)) assert.equal(code(happy(row, { reason: undefined })), "OK", row.id);
  assert.equal((authoriseTransition(happy(TRANSITIONS[1]!, { reason: "  because  " })) as { reason: string }).reason, "because");
});

test("A-15: optimistic version and idempotency key are mandatory; stale expected version is VERSION_CONFLICT", () => {
  const t1 = TRANSITIONS[0]!;
  assert.equal(code(happy(t1, { expectedVersion: 6 })), "VERSION_CONFLICT"); assert.equal(code(happy(t1, { expectedVersion: 8 })), "VERSION_CONFLICT");
  assert.equal(code(happy(t1, { idempotencyKey: "" })), "IDEMPOTENCY_KEY_REQUIRED"); assert.equal(code(happy(t1, { idempotencyKey: "  " })), "IDEMPOTENCY_KEY_REQUIRED");
  assert.equal(code(happy(t1, { version: 1.5 })), "INVALID_INPUT"); assert.equal(code(happy(t1, { reopenCount: -1 })), "INVALID_INPUT");
  assert.equal(code({ ...happy(t1), state: "NOPE" as PeriodState }), "INVALID_INPUT"); assert.equal(code({ ...happy(t1), event: "NOPE" as PeriodEvent }), "INVALID_INPUT");
  assert.equal(code({ ...happy(t1), facts: undefined as unknown as TransitionFacts }), "INVALID_INPUT");
  assert.equal(code(happy(t1, { actor: { id: "", role: "ACCOUNTANT" } })), "INVALID_INPUT");
});

test("A-15: idempotency: same key and same request is a replay, same key with a different effect is reused, a new key is new", () => {
  const a = requestFingerprint({ event: "SOFT_CLOSE", state: "OPEN", expectedVersion: 3, reason: "x" });
  assert.equal(a, requestFingerprint({ event: "SOFT_CLOSE", state: "OPEN", expectedVersion: 3, reason: " x " }));
  assert.notEqual(a, requestFingerprint({ event: "SOFT_CLOSE", state: "OPEN", expectedVersion: 4, reason: "x" }));
  assert.notEqual(a, requestFingerprint({ event: "REVERT_SOFT_CLOSE", state: "OPEN", expectedVersion: 3, reason: "x" }));
  assert.equal(checkIdempotency(undefined, "k", a), "NEW"); assert.equal(checkIdempotency(null, "k", a), "NEW");
  assert.equal(checkIdempotency({ key: "k", fingerprint: a }, "k", a), "REPLAY");
  assert.equal(checkIdempotency({ key: "k", fingerprint: a }, "k", requestFingerprint({ event: "SOFT_CLOSE", state: "OPEN", expectedVersion: 9, reason: "x" })), "IDEMPOTENCY_KEY_REUSED");
  assert.equal(checkIdempotency({ key: "k", fingerprint: a }, "k2", a), "NEW");
});

test("A-18: the reopen cycle end to end: lock, request, approve (reopenCount 1), review, re-close to RECLOSED, reopen again to a second cycle; rejection returns to the prior lock", () => {
  const step = (s: PeriodState, e: PeriodEvent, who: { id: string; role: PeriodRole }, v: number, rc: number, prior?: "HARD_CLOSED" | "RECLOSED", extra: Partial<TransitionInput> = {}) =>
    authoriseTransition({ kind: "FISCAL_YEAR", state: s, version: v, reopenCount: rc, priorLockedState: prior, event: e, expectedVersion: v, idempotencyKey: `${e}-${v}`, actor: who, reason: "r", preparerId: "prep", requesterId: "req", facts: ALL_TRUE, ...extra });
  const prep = { id: "prep", role: "ACCOUNTANT" as const }; const req = { id: "req", role: "FINANCE_MANAGER" as const }; const appr = { id: "appr", role: "OWNER" as const }; const sys = { id: "SYSTEM:job", role: "SYSTEM" as const };
  let d = step("OPEN", "SOFT_CLOSE", prep, 1, 0); assert.ok(d.ok && d.to === "SOFT_CLOSED");
  d = step("SOFT_CLOSED", "SUBMIT_FOR_REVIEW", prep, 2, 0); assert.ok(d.ok && d.to === "UNDER_REVIEW");
  d = step("UNDER_REVIEW", "APPROVE_CLOSE", appr, 3, 0); assert.ok(d.ok && d.to === "HARD_CLOSED" && d.locked);
  d = step("HARD_CLOSED", "REQUEST_REOPEN", req, 4, 0); assert.ok(d.ok && d.to === "REOPEN_REQUESTED");
  d = step("REOPEN_REQUESTED", "REJECT_REOPEN", appr, 5, 0, "HARD_CLOSED"); assert.ok(d.ok && d.to === "HARD_CLOSED"); assert.equal(d.reopenCount, 0);
  d = step("REOPEN_REQUESTED", "APPROVE_REOPEN", appr, 5, 0, "HARD_CLOSED"); assert.ok(d.ok && d.to === "REOPENED" && d.reopenCount === 1 && !d.locked);
  d = step("REOPENED", "EXPIRE_WINDOW", sys, 6, 1); assert.ok(d.ok && d.to === "UNDER_REVIEW");
  d = step("UNDER_REVIEW", "APPROVE_CLOSE", appr, 7, 1); assert.ok(d.ok && d.to === "RECLOSED" && d.locked && d.reopenCount === 1);
  d = step("RECLOSED", "REQUEST_REOPEN", req, 8, 1); assert.ok(d.ok);
  d = step("REOPEN_REQUESTED", "EXPIRE_REQUEST", sys, 9, 1, "RECLOSED"); assert.ok(d.ok && d.to === "RECLOSED");
  d = step("REOPEN_REQUESTED", "APPROVE_REOPEN", appr, 9, 1, "RECLOSED"); assert.ok(d.ok && d.reopenCount === 2);
  assert.equal(step("REOPEN_REQUESTED", "REJECT_REOPEN", appr, 9, 1, undefined).ok, false); // a request must remember the lock it returns to
  assert.equal(step("UNDER_REVIEW", "REQUEST_CHANGES", appr, 3, 1).ok, true);
});

test("A-12 property: random walks never break the invariants (version +1, reopenCount monotone, a lock only through T5 or a return, never straight from OPEN)", () => {
  let seed = 99; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let walk = 0; walk < 300; walk++) {
    let state: PeriodState = "OPEN"; let version = 1; let rc = 0; let prior: "HARD_CLOSED" | "RECLOSED" | undefined; let prev: PeriodState = "OPEN";
    for (let n = 0; n < 40; n++) {
      const rows = TRANSITIONS.filter((r) => r.from === state); const row = rows[Math.floor(rnd() * rows.length)]!;
      const flip = rnd() < 0.3; const facts = flip ? { ...ALL_TRUE, readinessFresh: false } : ALL_TRUE;
      const d = authoriseTransition(happy(row, { state, version, expectedVersion: version, reopenCount: rc, priorLockedState: state === "REOPEN_REQUESTED" ? prior : undefined, facts }));
      if (!d.ok) { assert.ok(row.id === "T5" && flip); continue; }
      assert.equal(d.version, version + 1); assert.ok(d.reopenCount >= rc && d.reopenCount <= rc + 1);
      if (isLockedState(d.to)) { assert.ok(row.id === "T5" || row.id.startsWith("T7")); assert.notEqual(state, "OPEN"); assert.notEqual(state, "SOFT_CLOSED"); }
      if (row.event === "REQUEST_REOPEN") prior = state as "HARD_CLOSED" | "RECLOSED";
      prev = state; state = d.to; version = d.version; rc = d.reopenCount;
    }
    assert.ok(prev !== undefined);
  }
});

test("purity: decisions never mutate their input, equal inputs give equal outputs, a refusal is a value (never a throw)", () => {
  const i = happy(TRANSITIONS[0]!); const frozen = structuredClone(i);
  const a = authoriseTransition(i); const b = authoriseTransition(i);
  assert.deepEqual(i, frozen); assert.deepEqual(a, b);
  assert.doesNotThrow(() => authoriseTransition({} as unknown as TransitionInput));
  assert.equal(authoriseTransition(null as unknown as TransitionInput).ok, false);
});
