// W493 / CP-U1 tests. Every value below is a synthetic test value; nothing here is a legal, accounting or country value.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  windowEnd, TRANSITIONS, POLICY_STATES, effectiveStateAt, evaluate, eventHash, stateAt, transition, verifyEventChain, contentHash, recordValidAt,
  type ActivationWindow, type EventName, type PolicyEvent, type PolicySet, type PolicyState, type PolicyVersion, type Registry, type Role, type ValidationRecord, type VersionBundle,
} from "../engines/policy-governance.ts";
import { GENESIS } from "../engines/audit-chain.ts";

const reg: Registry = {
  countries: ["EG", "SA", "AE"],
  parameters: {
    "legal.a": { key: "legal.a", kind: "LEGAL", validate: (v) => typeof v === "number" && v >= 0 },
    "acct.b": { key: "acct.b", kind: "ACCOUNTING" },
    "comm.c": { key: "comm.c", kind: "COMMERCIAL" },
    "struct.s": { key: "struct.s", kind: "STRUCTURAL" },
  },
  operations: {
    GATED_LEGAL: { id: "GATED_LEGAL", class: "GATED", keys: ["legal.a"] },
    GATED_MIXED: { id: "GATED_MIXED", class: "GATED", keys: ["legal.a", "acct.b", "comm.c"], technicalEvidence: "test:1" },
    GATED_OTHER: { id: "GATED_OTHER", class: "GATED", keys: ["comm.c"] },
    GATED_ACT: { id: "GATED_ACT", class: "GATED", keys: ["legal.a"], requiresActivation: true },
    GATED_STAT: { id: "GATED_STAT", class: "GATED", keys: ["acct.b"], statutory: true },
    GATED_ENTITY: { id: "GATED_ENTITY", class: "GATED", keys: ["legal.a"], minScope: "LEGAL_ENTITY" },
    AVAIL: { id: "AVAIL", class: "ALWAYS_AVAILABLE", keys: ["legal.a"] },
    NOPE: { id: "NOPE", class: "NOT_OFFERED", keys: [] },
  },
};
const T0 = "2027-01-01T00:00:00.000Z", T1 = "2027-01-02T00:00:00.000Z", T2 = "2027-01-10T00:00:00.000Z", T3 = "2027-06-01T00:00:00.000Z", T4 = "2027-12-01T00:00:00.000Z";
const day = (n: number): string => new Date(Date.parse(T0) + n * 86_400_000).toISOString();

const ver = (id: string, over: Partial<PolicyVersion> = {}): PolicyVersion => ({
  id, setId: "set1", versionNo: 1, country: "EG", effectiveFrom: T2, effectiveTo: T4, reviewDueAt: T3, makerId: "maker",
  params: [{ key: "legal.a", value: 7 }, { key: "acct.b", value: "TEST_B" }, { key: "comm.c", value: 3 }, { key: "struct.s", value: null }], ...over,
});
const rec = (versionId: string, over: Partial<ValidationRecord> = {}): ValidationRecord => ({
  id: `r-${versionId}-${over.validatorKind ?? "COUNSEL"}`, versionId, validatorKind: "COUNSEL", validatorRef: "ref-1", country: "EG", keys: ["legal.a"], outcome: "VALIDATED",
  validFrom: T0, documentRefs: ["doc-1"], recordedBy: "recorder", recordedAt: T0, ...over,
});
const bothRecords = (id: string, country = "EG"): ValidationRecord[] => [rec(id, { country }), rec(id, { country, validatorKind: "ACCOUNTANT", keys: ["acct.b"], validatorRef: "ref-2" })];
const bundle = (v: PolicyVersion, records: readonly ValidationRecord[] = [], events: PolicyEvent[] = []): VersionBundle => ({ version: v, records, events });

/** Append a raw event with a correct hash chain (test helper, bypasses guards). */
function raw(b: VersionBundle, event: PolicyEvent["event"], to: PolicyState, at: string, extra: Partial<PolicyEvent> = {}): VersionBundle {
  const prev = b.events.length ? b.events[b.events.length - 1]!.hash : GENESIS;
  const base = { seq: b.events.length + 1, event, from: stateAt(b.events, at), to, at, actorId: "x", role: "SYSTEM" as Role, prevHash: prev, ...extra };
  return { ...b, events: [...b.events, { ...base, hash: eventHash(prev, base) }] };
}
const act = (b: VersionBundle, req: Parameters<typeof transition>[2]): VersionBundle => {
  const r = transition(reg, b, req); assert.ok(r.ok, `expected ok for ${req.event}, got ${JSON.stringify(r)}`);
  return { ...b, events: [...b.events, ...r.events] };
};
/** Drive a version through the real transitions to ACTIVE at T2. */
function activeBundle(id = "v1", over: Partial<PolicyVersion> = {}): VersionBundle {
  let b = bundle(ver(id, over), bothRecords(id, over.country ?? "EG"));
  b = act(b, { event: "SUBMIT", actorId: "maker", role: "AUTHOR", now: T0 });
  b = act(b, { event: "RECORD_VALIDATED", actorId: "recorder", role: "RECORDER", now: T1 });
  b = act(b, { event: "APPROVE", actorId: "approver", role: "APPROVER", now: T1, mfaFresh: true, ticketNo: "APR-1" });
  b = act(b, { event: "SCHEDULE", actorId: "approver", role: "APPROVER", now: T1, mfaFresh: true });
  b = act(b, { event: "ACTIVATE", actorId: "clock", role: "SYSTEM", now: b.version.effectiveFrom });
  return b;
}
const set = (bs: VersionBundle[], over: Partial<PolicySet> = {}): PolicySet => ({ setId: "set1", domain: "TEST", country: "EG", versions: bs, ...over });
const ev = (sets: PolicySet[], operation: string, asOf = T3, over: Record<string, unknown> = {}, acts: ActivationWindow[] = []) => evaluate(reg, sets, acts, { operation, country: "EG", asOf, ...over });

test("happy path: the real transitions reach ACTIVE and the evaluator allows with values, versions, label and readiness", () => {
  const b = activeBundle();
  assert.equal(stateAt(b.events, T3), "ACTIVE");
  assert.equal(verifyEventChain(b.events), null);
  const r = ev([set([b])], "GATED_MIXED");
  assert.equal(r.decision, "ALLOWED"); assert.equal(r.activation, "ACTIVE");
  assert.deepEqual(Object.keys(r.values).sort(), ["acct.b", "comm.c", "legal.a"]);
  assert.equal(r.values["legal.a"]!.value, 7); assert.equal(r.policyVersions[0]!.versionId, "v1");
  assert.equal(r.reportLabel, "INTERNAL_MANAGEMENT");
  assert.equal(r.readiness.technicallyImplemented, "YES"); assert.equal(r.readiness.professionallyValidated, "YES"); assert.equal(r.readiness.commerciallyActivated, "NOT_REQUIRED");
});

test("M-1 missing values: every GATED operation with an empty parameter is blocked PARAMETER_EMPTY, only that operation", () => {
  const b = activeBundle("v1", { params: [{ key: "legal.a", value: 7 }, { key: "acct.b", value: null }, { key: "comm.c", value: null }] });
  const mixed = ev([set([b])], "GATED_MIXED");
  assert.equal(mixed.decision, "BLOCKED"); assert.equal(mixed.failClosedReason, "PARAMETER_EMPTY"); assert.deepEqual(mixed.missing.sort(), ["acct.b", "comm.c"]);
  assert.equal(ev([set([b])], "GATED_LEGAL").decision, "ALLOWED", "F-1: an unrelated operation is not blocked");
});

test("M-2 unvalidated: a typed value with no record, the wrong validator kind, a revoked or another country's record is never operational", () => {
  const noRec = bundle(ver("v1"), []); const sched = (b: VersionBundle) => raw(raw(raw(b, "SUBMIT", "PENDING_VALIDATION", T0), "RECORD_VALIDATED", "VALIDATED", T0), "ACTIVATE", "ACTIVE", T2);
  assert.equal(ev([set([sched(noRec)])], "GATED_LEGAL").failClosedReason, "VALIDATION_RECORD_MISSING");
  const wrongKind = sched(bundle(ver("v1"), [rec("v1", { validatorKind: "ACCOUNTANT" })]));
  assert.equal(ev([set([wrongKind])], "GATED_LEGAL").decision, "BLOCKED");
  const otherCountry = sched(bundle(ver("v1"), [rec("v1", { country: "SA" })]));
  assert.equal(ev([set([otherCountry])], "GATED_LEGAL").decision, "BLOCKED");
  const noDocs = sched(bundle(ver("v1"), [rec("v1", { documentRefs: [] })]));
  assert.equal(ev([set([noDocs])], "GATED_LEGAL").decision, "BLOCKED");
  const rejected = sched(bundle(ver("v1"), [rec("v1", { outcome: "REJECTED" })]));
  assert.equal(ev([set([rejected])], "GATED_LEGAL").decision, "BLOCKED");
  const keyNotCovered = sched(bundle(ver("v1"), [rec("v1", { keys: ["acct.b"] })]));
  assert.equal(ev([set([keyNotCovered])], "GATED_LEGAL").decision, "BLOCKED");
});

test("M-3 a typed value is not operational: every state before ACTIVE blocks, with the right activation", () => {
  const states: [PolicyState, string][] = [["DRAFT", "INACTIVE_NOT_APPROVED"], ["PENDING_VALIDATION", "INACTIVE_UNVALIDATED"], ["VALIDATED", "INACTIVE_NOT_APPROVED"], ["APPROVED", "INACTIVE_NOT_APPROVED"]];
  for (const [st, want] of states) {
    const b = st === "DRAFT" ? bundle(ver("v1"), bothRecords("v1")) : raw(bundle(ver("v1"), bothRecords("v1")), "SUBMIT", st, T0);
    const r = ev([set([b])], "GATED_LEGAL"); assert.equal(r.decision, "BLOCKED", st); assert.equal(r.activation, want, st);
  }
  const sch = raw(bundle(ver("v1"), bothRecords("v1")), "SCHEDULE", "SCHEDULED", T1);
  assert.equal(ev([set([sch])], "GATED_LEGAL", T1).activation, "INACTIVE_NOT_YET_EFFECTIVE");
});

test("TRANSITION table: every (state, event) pair outside the table is refused; every inside pair needs its role", () => {
  const events: EventName[] = ["SUBMIT", "RECORD_VALIDATED", "RETURN", "APPROVE", "SCHEDULE", "ACTIVATE", "VALIDATION_LAPSED", "SUSPEND", "RESUME", "SUPERSEDE", "EXPIRE", "WITHDRAW"];
  const roles: Role[] = ["AUTHOR", "RECORDER", "APPROVER", "SUSPENDER", "SYSTEM"];
  for (const st of POLICY_STATES) {
    const b = raw(bundle(ver("v1"), bothRecords("v1")), "SUBMIT", st, T0);
    for (const e of events) {
      const row = TRANSITIONS.find((t) => t.event === e && t.from.includes(st));
      for (const role of roles) {
        const r = transition(reg, b, { event: e, actorId: "someone", role, now: T1, reasonCode: "R" });
        if (!row) assert.deepEqual(r, { ok: false, code: "TRANSITION_NOT_ALLOWED" }, `${st}+${e}`);
        else if (!row.roles.includes(role)) assert.deepEqual(r, { ok: false, code: "ROLE_NOT_ALLOWED" }, `${st}+${e}+${role}`);
      }
    }
  }
  assert.equal(TRANSITIONS.filter((t) => TERMINAL(t)).length, 0, "terminal states have no outgoing transition");
});
const TERMINAL = (t: { from: readonly PolicyState[] }): boolean => t.from.some((s) => s === "EXPIRED" || s === "SUPERSEDED");

test("U-1 unauthorized changes: same person, missing MFA, missing ticket, missing validation, bad values and dates are refused", () => {
  const draft = bundle(ver("v1"), bothRecords("v1"));
  assert.deepEqual(transition(reg, draft, { event: "SUBMIT", actorId: "other", role: "AUTHOR", now: T0 }), { ok: false, code: "ROLE_NOT_ALLOWED" });
  assert.deepEqual(transition(reg, bundle(ver("v1", { reviewDueAt: undefined }), []), { event: "SUBMIT", actorId: "maker", role: "AUTHOR", now: T0 }), { ok: false, code: "DATES_REQUIRED" });
  assert.deepEqual(transition(reg, bundle(ver("v1", { params: [{ key: "legal.a", value: -1 }] }), []), { event: "SUBMIT", actorId: "maker", role: "AUTHOR", now: T0 }), { ok: false, code: "VALUE_INVALID" });
  assert.deepEqual(transition(reg, bundle(ver("v1", { params: [{ key: "legal.a", value: null }] }), []), { event: "SUBMIT", actorId: "maker", role: "AUTHOR", now: T0 }), { ok: false, code: "NOTHING_TO_SUBMIT" });
  assert.deepEqual(transition(reg, bundle(ver("v1", { country: "ZZ" }), []), { event: "SUBMIT", actorId: "maker", role: "AUTHOR", now: T0 }), { ok: false, code: "UNKNOWN_COUNTRY" });
  assert.deepEqual(transition(reg, bundle(ver("v1", { effectiveTo: T1 }), []), { event: "SUBMIT", actorId: "maker", role: "AUTHOR", now: T0 }), { ok: false, code: "WINDOW_INVALID" });
  assert.deepEqual(transition(reg, bundle(ver("v1", { params: [{ key: "nope", value: 1 }] }), []), { event: "SUBMIT", actorId: "maker", role: "AUTHOR", now: T0 }), { ok: false, code: "PARAMETER_UNKNOWN" });
  const pend = act(draft, { event: "SUBMIT", actorId: "maker", role: "AUTHOR", now: T0 });
  assert.deepEqual(transition(reg, pend, { event: "RECORD_VALIDATED", actorId: "maker", role: "RECORDER", now: T1 }), { ok: false, code: "SAME_PERSON" });
  const selfRecorded = { ...pend, records: bothRecords("v1").map((r) => ({ ...r, recordedBy: "maker" })) };
  assert.deepEqual(transition(reg, selfRecorded, { event: "RECORD_VALIDATED", actorId: "recorder", role: "RECORDER", now: T1 }), { ok: false, code: "SAME_PERSON" }, "a record entered by the author does not count");
  assert.deepEqual(transition(reg, { ...pend, records: [] }, { event: "RECORD_VALIDATED", actorId: "recorder", role: "RECORDER", now: T1 }), { ok: false, code: "VALIDATION_MISSING" });
  const val = act(pend, { event: "RECORD_VALIDATED", actorId: "recorder", role: "RECORDER", now: T1 });
  assert.deepEqual(transition(reg, val, { event: "APPROVE", actorId: "maker", role: "APPROVER", now: T1, mfaFresh: true, ticketNo: "A" }), { ok: false, code: "SAME_PERSON" });
  assert.deepEqual(transition(reg, val, { event: "APPROVE", actorId: "recorder", role: "APPROVER", now: T1, mfaFresh: true, ticketNo: "A" }), { ok: false, code: "SAME_PERSON" });
  assert.deepEqual(transition(reg, val, { event: "APPROVE", actorId: "approver", role: "APPROVER", now: T1, mfaFresh: false, ticketNo: "A" }), { ok: false, code: "MFA_REQUIRED" });
  assert.deepEqual(transition(reg, val, { event: "APPROVE", actorId: "approver", role: "APPROVER", now: T1, mfaFresh: true }), { ok: false, code: "TICKET_REQUIRED" });
  assert.deepEqual(transition(reg, { ...val, records: [] }, { event: "APPROVE", actorId: "approver", role: "APPROVER", now: T1, mfaFresh: true, ticketNo: "A" }), { ok: false, code: "VALIDATION_MISSING" });
  const appr = act(val, { event: "APPROVE", actorId: "approver", role: "APPROVER", now: T1, mfaFresh: true, ticketNo: "A" });
  assert.deepEqual(transition(reg, appr, { event: "SCHEDULE", actorId: "approver", role: "APPROVER", now: T1, mfaFresh: false }), { ok: false, code: "MFA_REQUIRED" });
  assert.deepEqual(transition(reg, appr, { event: "SCHEDULE", actorId: "approver", role: "APPROVER", now: T4, mfaFresh: true }), { ok: false, code: "NOT_YET_EFFECTIVE" }, "cannot schedule in the past");
  assert.deepEqual(transition(reg, val, { event: "WITHDRAW", actorId: "approver", role: "APPROVER", now: T1 }), { ok: false, code: "REASON_REQUIRED" });
  assert.deepEqual(transition(reg, appr, { event: "SCHEDULE", actorId: "approver", role: "APPROVER", now: "2026-01-01T00:00:00Z", mfaFresh: true }), { ok: false, code: "CLOCK_BACKWARDS" });
});

test("ACTIVATE refuses before the window, at or after its end, with lapsed validation, and with a conflicting active version", () => {
  let b = bundle(ver("v1"), bothRecords("v1"));
  for (const [e, role, at, x] of [["SUBMIT", "AUTHOR", T0, {}], ["RECORD_VALIDATED", "RECORDER", T1, {}], ["APPROVE", "APPROVER", T1, { mfaFresh: true, ticketNo: "A" }], ["SCHEDULE", "APPROVER", T1, { mfaFresh: true }]] as const)
    b = act(b, { event: e, actorId: e === "SUBMIT" ? "maker" : e === "RECORD_VALIDATED" ? "recorder" : "approver", role, now: at, ...x });
  assert.deepEqual(transition(reg, b, { event: "ACTIVATE", actorId: "c", role: "SYSTEM", now: T1 }), { ok: false, code: "NOT_YET_EFFECTIVE" });
  assert.deepEqual(transition(reg, b, { event: "ACTIVATE", actorId: "c", role: "SYSTEM", now: T4 }), { ok: false, code: "WINDOW_INVALID" });
  const lapsed = { ...b, records: bothRecords("v1").map((r) => ({ ...r, revokedAt: T1 })) };
  assert.deepEqual(transition(reg, lapsed, { event: "ACTIVATE", actorId: "c", role: "SYSTEM", now: T2 }), { ok: false, code: "VALIDATION_MISSING" });
  assert.deepEqual(transition(reg, lapsed, { event: "VALIDATION_LAPSED", actorId: "c", role: "SYSTEM", now: T2 }).ok, true);
  assert.deepEqual(transition(reg, b, { event: "VALIDATION_LAPSED", actorId: "c", role: "SYSTEM", now: T2 }), { ok: false, code: "STILL_VALIDATED" });
  const other = activeBundle("v0", { versionNo: 0 });
  assert.deepEqual(transition(reg, b, { event: "ACTIVATE", actorId: "c", role: "SYSTEM", now: T2, others: [other] }), { ok: false, code: "VERSION_CONFLICT" });
  const pred = activeBundle("v0", { versionNo: 0, effectiveFrom: T1, effectiveTo: T2 });
  assert.equal(transition(reg, b, { event: "ACTIVATE", actorId: "c", role: "SYSTEM", now: T2, others: [pred] }).ok, true, "an immediate predecessor ending exactly at our start is not a conflict");
});

test("SUSPEND, RESUME (two approvers, MFA, validation, window), EXPIRE and SUPERSEDE guards", () => {
  const a = activeBundle();
  assert.deepEqual(transition(reg, a, { event: "SUSPEND", actorId: "s", role: "SUSPENDER", now: T3 }), { ok: false, code: "REASON_REQUIRED" });
  const s = act(a, { event: "SUSPEND", actorId: "s", role: "SUSPENDER", now: T3, reasonCode: "PROTECTIVE" });
  assert.equal(ev([set([s])], "GATED_LEGAL", T3).activation, "INACTIVE_SUSPENDED");
  assert.equal(ev([set([s])], "GATED_LEGAL", T2).decision, "ALLOWED", "history: before the suspension it was in force");
  const base = { event: "RESUME" as const, actorId: "a1", role: "APPROVER" as const, now: T3, reasonCode: "OK" };
  assert.deepEqual(transition(reg, s, { ...base, mfaFresh: true, secondApproverId: "a2" }), { ok: false, code: "MFA_REQUIRED" });
  assert.deepEqual(transition(reg, s, { ...base, mfaFresh: true, secondMfaFresh: true }), { ok: false, code: "SECOND_APPROVER_REQUIRED" });
  assert.deepEqual(transition(reg, s, { ...base, mfaFresh: true, secondMfaFresh: true, secondApproverId: "a1" }), { ok: false, code: "SECOND_APPROVER_REQUIRED" });
  assert.deepEqual(transition(reg, { ...s, records: [] }, { ...base, mfaFresh: true, secondMfaFresh: true, secondApproverId: "a2" }), { ok: false, code: "VALIDATION_MISSING" });
  assert.deepEqual(transition(reg, s, { ...base, now: T4, mfaFresh: true, secondMfaFresh: true, secondApproverId: "a2" }), { ok: false, code: "WINDOW_INVALID" });
  assert.equal(ev([set([act(s, { ...base, mfaFresh: true, secondMfaFresh: true, secondApproverId: "a2" })])], "GATED_LEGAL", T3).decision, "ALLOWED");
  assert.deepEqual(transition(reg, a, { event: "EXPIRE", actorId: "c", role: "SYSTEM", now: T3 }), { ok: false, code: "NOT_EXPIRED" });
  assert.equal(transition(reg, a, { event: "EXPIRE", actorId: "c", role: "SYSTEM", now: T4 }).ok, true);
  assert.deepEqual(transition(reg, a, { event: "SUPERSEDE", actorId: "c", role: "SYSTEM", now: T3 }), { ok: false, code: "SUCCESSOR_REQUIRED" });
  const succ = activeBundle("v2", { versionNo: 2, effectiveFrom: T4, effectiveTo: undefined }); // not active before T4
  assert.deepEqual(transition(reg, a, { event: "SUPERSEDE", actorId: "c", role: "SYSTEM", now: T3, successor: succ }), { ok: false, code: "SUCCESSOR_REQUIRED" });
});

test("E-1 expiry is lazy: after effectiveTo the version is EXPIRED with no scheduler event, and ALWAYS_AVAILABLE is unaffected", () => {
  const b = activeBundle();
  const r = ev([set([b])], "GATED_LEGAL", T4); assert.equal(r.activation, "INACTIVE_EXPIRED"); assert.equal(r.failClosedReason, "VERSION_EXPIRED");
  assert.equal(ev([set([b])], "AVAIL", T4).decision, "ALWAYS_AVAILABLE");
  assert.equal(ev([set([b])], "GATED_LEGAL", day(364)).decision, "BLOCKED");
});

test("E-2 revoked or expired validation blocks from that instant; an earlier asOf still reproduces the original answer", () => {
  const b = activeBundle(); const revoked: VersionBundle = { ...b, records: b.records.map((r) => ({ ...r, revokedAt: T3, revokedBy: "recorder" })) };
  assert.equal(ev([set([revoked])], "GATED_LEGAL", T3).failClosedReason, "VALIDATION_RECORD_MISSING");
  const before = ev([set([b])], "GATED_LEGAL", T2), after = ev([set([revoked])], "GATED_LEGAL", T2);
  assert.equal(before.decision, "ALLOWED"); assert.equal(after.evaluationId, before.evaluationId, "H-1: revocation later does not rewrite the past");
  const windowed: VersionBundle = { ...b, records: b.records.map((r) => ({ ...r, validUntil: T3 })) };
  assert.equal(ev([set([windowed])], "GATED_LEGAL", T3).decision, "BLOCKED"); assert.equal(ev([set([windowed])], "GATED_LEGAL", T2).decision, "ALLOWED");
  assert.equal(recordValidAt(rec("v"), T0), true); assert.equal(recordValidAt(rec("v"), "2026-12-31T00:00:00Z"), false);
});

test("E-3 future-dated: before effectiveFrom it is not in force, at the instant it is", () => {
  const b = activeBundle();
  assert.equal(effectiveStateAt(reg, raw(bundle(b.version, b.records), "SCHEDULE", "SCHEDULED", T1), T2), "ACTIVE", "lazy activation at the instant");
  const sch = raw(bundle(b.version, b.records), "SCHEDULE", "SCHEDULED", T1);
  assert.equal(ev([set([sch])], "GATED_LEGAL", day(8)).activation, "INACTIVE_NOT_YET_EFFECTIVE");
  assert.equal(ev([set([sch])], "GATED_LEGAL", T2).decision, "ALLOWED");
  const lapsed = { ...sch, records: sch.records.map((r) => ({ ...r, revokedAt: T1 })) };
  assert.equal(ev([set([lapsed])], "GATED_LEGAL", T3).decision, "BLOCKED", "a scheduled version whose validation lapsed never activates");
});

test("E-4 conflicting versions: two operational versions of one set fail closed; equal-specificity sets that both define a key conflict", () => {
  const v1 = activeBundle("v1"), v2 = activeBundle("v2", { versionNo: 2 });
  assert.equal(ev([set([v1, v2])], "GATED_LEGAL").activation, "INACTIVE_CONFLICT");
  const sA = set([activeBundle("a")], { setId: "A" }), sB = set([activeBundle("b")], { setId: "B" });
  assert.equal(ev([sA, sB], "GATED_LEGAL").activation, "INACTIVE_CONFLICT");
});

test("H-4 supersession boundary: exactly one version is operational at the handover instant, no gap and no overlap", () => {
  const v1 = activeBundle("v1", { effectiveFrom: T2, effectiveTo: T3 }), v2 = activeBundle("v2", { versionNo: 2, effectiveFrom: T3, effectiveTo: T4, params: [{ key: "legal.a", value: 9 }] });
  const sets = [set([v1, v2])];
  for (const [t, want] of [[T2, 7], [day(100), 7], [T3, 9], [day(300), 9]] as const) assert.equal(ev(sets, "GATED_LEGAL", t).values["legal.a"]!.value, want, t);
  assert.equal(ev(sets, "GATED_LEGAL", T4).decision, "BLOCKED");
});

test("I-1 no fallback to another country: only the context country is ever read; empty or unknown country is refused (seeded property test)", () => {
  let seed = 7; const rnd = (): number => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < 200; i++) {
    const have = ["EG", "SA", "AE"].filter(() => rnd() > 0.5), sets = have.map((c, k) => set([activeBundle(`v${c}`, { country: c })], { setId: `s${c}${k}`, country: c }));
    for (const c of ["EG", "SA", "AE"]) {
      const r = evaluate(reg, sets, [], { operation: "GATED_LEGAL", country: c, asOf: T3 });
      assert.equal(r.decision === "ALLOWED", have.includes(c));
      if (r.decision === "ALLOWED") assert.ok(r.policyVersions.every((p) => p.versionId === `v${c}`));
    }
  }
  for (const country of ["", "ZZ", "eg"]) { const r = evaluate(reg, [set([activeBundle()])], [], { operation: "GATED_LEGAL", country, asOf: T3 }); assert.equal(r.activation, "INACTIVE_COUNTRY_UNKNOWN"); assert.equal(r.decision, "BLOCKED"); }
  assert.equal(evaluate(reg, [set([activeBundle()])], [], { operation: "GATED_LEGAL", country: "EG", asOf: "not-a-date" }).decision, "BLOCKED");
});

test("I-2 legal entity, product and provider class isolation; the most specific operational set wins; a specific set does not leak to others", () => {
  const country = set([activeBundle("c", { params: [{ key: "legal.a", value: 1 }] })], { setId: "country" });
  const entityA = set([activeBundle("ea", { params: [{ key: "legal.a", value: 2 }] })], { setId: "ea", legalEntityId: "A" });
  const sets = [country, entityA];
  assert.equal(ev(sets, "GATED_LEGAL", T3, { legalEntityId: "A" }).values["legal.a"]!.value, 2);
  assert.equal(ev(sets, "GATED_LEGAL", T3, { legalEntityId: "B" }).values["legal.a"]!.value, 1);
  assert.equal(ev([entityA], "GATED_LEGAL", T3, { legalEntityId: "B" }).decision, "BLOCKED");
  assert.equal(ev([entityA], "GATED_LEGAL", T3).decision, "BLOCKED");
  assert.equal(ev([country], "GATED_ENTITY", T3, { legalEntityId: "A" }).decision, "BLOCKED", "an operation that needs entity scope never inherits a country-level legal value");
  assert.equal(ev([entityA], "GATED_ENTITY", T3, { legalEntityId: "A" }).decision, "ALLOWED");
  const prod = set([activeBundle("p", { params: [{ key: "legal.a", value: 5 }] })], { setId: "p", productCode: "PAY", providerClass: "CLINIC" });
  assert.equal(ev([prod], "GATED_LEGAL", T3, { productCode: "PAY", providerClass: "CLINIC" }).decision, "ALLOWED");
  assert.equal(ev([prod], "GATED_LEGAL", T3, { productCode: "PAY", providerClass: "LAB" }).decision, "BLOCKED");
});

test("a more specific set that holds an operational value shadows the general set: a suspended specific parameter never falls back", () => {
  const country = set([activeBundle("c", { params: [{ key: "legal.a", value: 1 }] })], { setId: "country" });
  let ent = activeBundle("ea", { params: [{ key: "legal.a", value: 2 }] });
  ent = act(ent, { event: "SUSPEND_PARAMETER", actorId: "s", role: "SUSPENDER", now: T3, reasonCode: "P", parameterKey: "legal.a" });
  const r = ev([country, set([ent], { setId: "ea", legalEntityId: "A" })], "GATED_LEGAL", T3, { legalEntityId: "A" });
  assert.equal(r.activation, "INACTIVE_PARAMETER_SUSPENDED"); assert.equal(r.failClosedReason, "PARAMETER_SUSPENDED");
  assert.equal(ev([country, set([ent], { setId: "ea", legalEntityId: "A" })], "GATED_LEGAL", T2, { legalEntityId: "A" }).values["legal.a"]!.value, 2, "history");
});

test("parameter-level suspension blocks only operations that list that parameter; resume needs two approvers", () => {
  let b = activeBundle(); b = act(b, { event: "SUSPEND_PARAMETER", actorId: "s", role: "SUSPENDER", now: T3, reasonCode: "P", parameterKey: "acct.b" });
  assert.equal(ev([set([b])], "GATED_STAT", T3).decision, "BLOCKED"); assert.equal(ev([set([b])], "GATED_LEGAL", T3).decision, "ALLOWED");
  assert.deepEqual(transition(reg, b, { event: "RESUME_PARAMETER", actorId: "a1", role: "APPROVER", now: T3, parameterKey: "acct.b", reasonCode: "R", mfaFresh: true, secondMfaFresh: true, secondApproverId: "a1" }), { ok: false, code: "SECOND_APPROVER_REQUIRED" });
  b = act(b, { event: "RESUME_PARAMETER", actorId: "a1", role: "APPROVER", now: T3, parameterKey: "acct.b", reasonCode: "R", mfaFresh: true, secondMfaFresh: true, secondApproverId: "a2" });
  assert.equal(ev([set([b])], "GATED_STAT", T3).decision, "ALLOWED");
  assert.deepEqual(transition(reg, b, { event: "SUSPEND_PARAMETER", actorId: "s", role: "SUSPENDER", now: T3, parameterKey: "nope", reasonCode: "P" }), { ok: false, code: "PARAMETER_UNKNOWN" });
  assert.deepEqual(transition(reg, b, { event: "SUSPEND_PARAMETER", actorId: "s", role: "AUTHOR", now: T3, parameterKey: "acct.b", reasonCode: "P" }), { ok: false, code: "ROLE_NOT_ALLOWED" });
});

test("R-2 and F-1: reconciliation, release and refund style ALWAYS_AVAILABLE operations never block, even with an empty registry of policies or a suspended policy", () => {
  assert.equal(ev([], "AVAIL").decision, "ALWAYS_AVAILABLE");
  const s = act(activeBundle(), { event: "SUSPEND", actorId: "s", role: "SUSPENDER", now: T3, reasonCode: "P" });
  assert.equal(ev([set([s])], "AVAIL", T3).decision, "ALWAYS_AVAILABLE");
  assert.equal(ev([set([s])], "GATED_OTHER", T3).decision, "BLOCKED", "comm.c lives in the suspended version, so it is blocked too");
  assert.equal(ev([], "GATED_LEGAL").failClosedReason, "POLICY_NOT_FOUND");
});

test("NOT_OFFERED has no allowed path; unknown operations fail closed", () => {
  assert.equal(ev([set([activeBundle()])], "NOPE").decision, "NOT_OFFERED");
  assert.equal(ev([set([activeBundle()])], "WHAT").decision, "BLOCKED");
});

test("commercial activation windows: gated operation needs an activation covering asOf for its country, entity and product", () => {
  const sets = [set([activeBundle()])]; const w: ActivationWindow = { operation: "GATED_ACT", country: "EG", from: T2, to: T4 };
  assert.equal(ev(sets, "GATED_ACT", T3).failClosedReason, "OPERATION_NOT_ACTIVATED");
  assert.equal(ev(sets, "GATED_ACT", T3, {}, [w]).decision, "ALLOWED"); assert.equal(ev(sets, "GATED_ACT", T3, {}, [w]).readiness.commerciallyActivated, "YES");
  assert.equal(ev(sets, "GATED_ACT", T4, {}, [w]).decision, "BLOCKED"); assert.equal(ev(sets, "GATED_ACT", T1, {}, [w]).decision, "BLOCKED");
  assert.equal(ev(sets, "GATED_ACT", T3, {}, [{ ...w, country: "SA" }]).decision, "BLOCKED");
  assert.equal(ev(sets, "GATED_ACT", T3, { legalEntityId: "B" }, [{ ...w, legalEntityId: "A" }]).decision, "BLOCKED");
});

test("snapshot state: GATED operations refuse when the snapshot is cold or beyond its bound; ALWAYS_AVAILABLE continue", () => {
  const sets = [set([activeBundle()])];
  assert.equal(ev(sets, "GATED_LEGAL", T3, { snapshot: "COLD" }).failClosedReason, "SNAPSHOT_COLD");
  assert.equal(ev(sets, "GATED_LEGAL", T3, { snapshot: "STALE_EXPIRED" }).failClosedReason, "SNAPSHOT_STALE");
  assert.equal(ev(sets, "GATED_LEGAL", T3, { snapshot: "STALE_WITHIN_BOUND" }).decision, "ALLOWED");
  assert.equal(ev(sets, "AVAIL", T3, { snapshot: "COLD" }).decision, "ALWAYS_AVAILABLE");
});

test("L-1 statutory label only when every parameter used is operational; otherwise internal management", () => {
  assert.equal(ev([set([activeBundle()])], "GATED_STAT").reportLabel, "STATUTORY");
  assert.equal(ev([], "GATED_STAT").reportLabel, "INTERNAL_MANAGEMENT");
  assert.equal(ev([set([activeBundle()])], "GATED_LEGAL").reportLabel, "INTERNAL_MANAGEMENT");
});

test("H-1 determinism and reproducibility: later suspension, a new version and set order never change an earlier answer", () => {
  const v1 = activeBundle("v1"); const base = ev([set([v1])], "GATED_MIXED", T3);
  const later = act(v1, { event: "SUSPEND", actorId: "s", role: "SUSPENDER", now: day(300), reasonCode: "P" });
  const v2 = activeBundle("v2", { versionNo: 2, effectiveFrom: T4, effectiveTo: undefined });
  assert.equal(ev([set([later, v2])], "GATED_MIXED", T3).evaluationId, base.evaluationId);
  assert.equal(ev([set([v1]), set([activeBundle("z", { country: "SA" })], { setId: "z", country: "SA" })], "GATED_MIXED", T3).evaluationId, base.evaluationId);
  assert.notEqual(ev([set([v1])], "GATED_MIXED", T3, { country: "SA" }).evaluationId, base.evaluationId);
});

test("review overdue is an alert only: it never blocks by itself", () => {
  const b = activeBundle("v1", { reviewDueAt: T2 }); const r = ev([set([b])], "GATED_LEGAL", T3);
  assert.equal(r.decision, "ALLOWED"); assert.deepEqual(r.reasonCodes, ["REVIEW_OVERDUE_ALERT"]);
});

test("AU audit chain: tamper, reorder, delete, gap and replay are all detected", () => {
  const b = activeBundle(); assert.equal(verifyEventChain(b.events), null);
  assert.equal(verifyEventChain(b.events.map((e, i) => (i === 1 ? { ...e, actorId: "evil" } : e))), 2);
  assert.notEqual(verifyEventChain([b.events[1]!, b.events[0]!, ...b.events.slice(2)]), null);
  assert.notEqual(verifyEventChain(b.events.filter((_, i) => i !== 2)), null);
  assert.notEqual(verifyEventChain([...b.events.slice(0, 3), b.events[2]!]), null);
  assert.notEqual(verifyEventChain(b.events.slice(1)), null);
  assert.equal(b.events.every((e) => e.prevHash.length === 64 && e.hash.length === 64), true);
  assert.equal(contentHash(b.version), contentHash({ ...b.version, params: [...b.version.params].reverse() }));
  assert.notEqual(contentHash(b.version), contentHash({ ...b.version, effectiveTo: T3 }));
});

test("rollback is a clone: a new version with copied values passes the same lifecycle and the old one is untouched", () => {
  const old = activeBundle("v1", { effectiveFrom: T2, effectiveTo: T3 });
  const clone = activeBundle("v3", { versionNo: 3, effectiveFrom: T3, effectiveTo: T4 });
  assert.equal(ev([set([old, clone])], "GATED_LEGAL", T2).policyVersions[0]!.versionId, "v1");
  assert.equal(ev([set([old, clone])], "GATED_LEGAL", T3).policyVersions[0]!.versionId, "v3");
  assert.equal(stateAt(old.events, T3), "ACTIVE", "the old version's log is unchanged");
});

test("no invented values: a registry with no sets can never allow any GATED operation in any country", () => {
  for (const country of reg.countries) for (const op of Object.values(reg.operations)) {
    const r = evaluate(reg, [], [], { operation: op.id, country, asOf: T3 });
    if (op.class === "GATED") assert.equal(r.decision, "BLOCKED", `${country}/${op.id}`);
  }
});

// ---------- second block: boundaries and each guard on its own (written after the first mutation run) ----------
const legalOnly = (id: string, over: Partial<PolicyVersion> = {}): PolicyVersion => ver(id, { params: [{ key: "legal.a", value: 7 }], ...over });
const toActive = (v: PolicyVersion, records: ValidationRecord[]): VersionBundle => raw(raw(raw(bundle(v, records), "SUBMIT", "PENDING_VALIDATION", T0), "RECORD_VALIDATED", "VALIDATED", T0), "ACTIVATE", "ACTIVE", v.effectiveFrom);

test("M-2 variants each on their own (a version that carries only legal.a): a good record allows, every defective record blocks", () => {
  const v = legalOnly("v1");
  assert.equal(ev([set([toActive(v, [rec("v1")])])], "GATED_LEGAL").decision, "ALLOWED", "positive control");
  const bad: [string, Partial<ValidationRecord>][] = [["wrong kind", { validatorKind: "ACCOUNTANT" }], ["other country", { country: "SA" }], ["no documents", { documentRefs: [] }], ["rejected", { outcome: "REJECTED" }],
    ["key not covered", { keys: ["acct.b"] }], ["not yet valid", { validFrom: T4 }], ["recorded later", { recordedAt: T4 }], ["window ended", { validUntil: T2 }], ["revoked", { revokedAt: T2 }], ["other version", { versionId: "other" }]];
  for (const [name, o] of bad) assert.equal(ev([set([toActive(v, [rec("v1", o)])])], "GATED_LEGAL").decision, "BLOCKED", name);
  assert.equal(ev([set([toActive(v, [rec("v1", { validUntil: T3 })])])], "GATED_LEGAL", T3).decision, "BLOCKED", "validUntil is exclusive");
  assert.equal(ev([set([toActive(v, [rec("v1", { validFrom: T3 })])])], "GATED_LEGAL", T3).decision, "ALLOWED", "validFrom is inclusive");
  assert.equal(ev([set([toActive(v, [rec("v1", { revokedAt: T3 })])])], "GATED_LEGAL", T3).decision, "BLOCKED", "revocation is effective at its instant");
  assert.equal(recordValidAt(rec("v"), T0), true);
  assert.equal(recordValidAt(rec("v", { outcome: "REJECTED" }), T0), false); assert.equal(recordValidAt(rec("v", { recordedAt: T1 }), T0), false); assert.equal(recordValidAt(rec("v", { validFrom: T1 }), T0), false);
  assert.equal(recordValidAt(rec("v", { documentRefs: [] }), T0), false);
});

test("effectiveStateAt branches directly: lapse, expiry of every live state, scheduled windows", () => {
  const v = legalOnly("v1"), ok = [rec("v1")], revoked = [rec("v1", { revokedAt: T1 })];
  const act1 = toActive(v, ok), sus = raw(act1, "SUSPEND", "SUSPENDED", T3);
  assert.equal(effectiveStateAt(reg, act1, T3), "ACTIVE");
  assert.equal(effectiveStateAt(reg, toActive(v, revoked), T3), "SUSPENDED", "logged ACTIVE but validation lapsed");
  assert.equal(effectiveStateAt(reg, act1, T4), "EXPIRED"); assert.equal(effectiveStateAt(reg, sus, T4), "EXPIRED", "a suspended version also expires");
  assert.equal(effectiveStateAt(reg, sus, T3), "SUSPENDED");
  assert.equal(effectiveStateAt(reg, raw(sus, "RESUME", "ACTIVE", day(200)), day(201)), "ACTIVE");
  const sch = raw(bundle(v, ok), "SCHEDULE", "SCHEDULED", T1);
  assert.equal(effectiveStateAt(reg, sch, T1), "SCHEDULED"); assert.equal(effectiveStateAt(reg, sch, T2), "ACTIVE"); assert.equal(effectiveStateAt(reg, sch, T4), "EXPIRED");
  assert.equal(effectiveStateAt(reg, bundle(v, ok), T3), "DRAFT");
  for (const st of ["DRAFT", "PENDING_VALIDATION", "VALIDATED", "APPROVED", "SUPERSEDED"] as PolicyState[]) assert.equal(effectiveStateAt(reg, raw(bundle(v, ok), "SUBMIT", st, T0), T3), st);
  assert.equal(effectiveStateAt(reg, raw(bundle(legalOnly("v1", { effectiveTo: undefined }), ok), "SCHEDULE", "SCHEDULED", T1), T4), "ACTIVE", "no end date means no expiry");
});

test("empty and blank reasons, tickets and approvers are refused", () => {
  const a = activeBundle();
  for (const r of ["", "   "]) assert.deepEqual(transition(reg, a, { event: "SUSPEND", actorId: "s", role: "SUSPENDER", now: T3, reasonCode: r }), { ok: false, code: "REASON_REQUIRED" });
  const val = raw(bundle(ver("v1"), bothRecords("v1")), "RECORD_VALIDATED", "VALIDATED", T1);
  assert.deepEqual(transition(reg, val, { event: "APPROVE", actorId: "approver", role: "APPROVER", now: T1, mfaFresh: true, ticketNo: "  " }), { ok: false, code: "TICKET_REQUIRED" });
  const s = raw(a, "SUSPEND", "SUSPENDED", T3);
  assert.deepEqual(transition(reg, s, { event: "RESUME", actorId: "a1", role: "APPROVER", now: T3, reasonCode: "R", mfaFresh: true, secondMfaFresh: true, secondApproverId: " " }), { ok: false, code: "SECOND_APPROVER_REQUIRED" });
  assert.deepEqual(transition(reg, s, { event: "RESUME", actorId: "a1", role: "APPROVER", now: T3, reasonCode: "", mfaFresh: true, secondMfaFresh: true, secondApproverId: "a2" }), { ok: false, code: "REASON_REQUIRED" });
});

test("invalid instants are refused everywhere (not a string, no time part, impossible date)", () => {
  const s = [set([activeBundle()])];
  for (const asOf of ["2027-06-01", "2027-13-45T00:00:00Z", "", "soon", 123 as unknown as string]) assert.equal(evaluate(reg, s, [], { operation: "GATED_LEGAL", country: "EG", asOf }).decision, "BLOCKED", String(asOf));
  const draft = bundle(ver("v1"), bothRecords("v1"));
  for (const now of ["2027-06-01", "2027-13-45T00:00:00Z", 5 as unknown as string]) assert.deepEqual(transition(reg, draft, { event: "SUBMIT", actorId: "maker", role: "AUTHOR", now }), { ok: false, code: "CLOCK_BACKWARDS" });
  assert.deepEqual(transition(reg, bundle(ver("v1", { effectiveFrom: "2027-06-01" }), []), { event: "SUBMIT", actorId: "maker", role: "AUTHOR", now: T0 }), { ok: false, code: "DATES_REQUIRED" });
  assert.deepEqual(transition(reg, bundle(ver("v1", { reviewDueAt: "bad" }), []), { event: "SUBMIT", actorId: "maker", role: "AUTHOR", now: T0 }), { ok: false, code: "DATES_REQUIRED" });
  assert.deepEqual(transition(reg, bundle(ver("v1", { effectiveTo: "bad" }), []), { event: "SUBMIT", actorId: "maker", role: "AUTHOR", now: T0 }), { ok: false, code: "WINDOW_INVALID" });
  assert.deepEqual(transition(reg, bundle(ver("v1", { effectiveTo: T2 }), []), { event: "SUBMIT", actorId: "maker", role: "AUTHOR", now: T0 }), { ok: false, code: "WINDOW_INVALID" }, "end equal to start");
});

test("validation must hold both now and at the effective date, for RECORD_VALIDATED and APPROVE", () => {
  const pend = raw(bundle(ver("v1", { params: [{ key: "legal.a", value: 7 }] }), []), "SUBMIT", "PENDING_VALIDATION", T0);
  const endsBefore = { ...pend, records: [rec("v1", { validUntil: day(5) })] }; // valid at T1, not at effectiveFrom T2
  const startsAt = { ...pend, records: [rec("v1", { validFrom: T2 })] };          // not valid at T1, valid at effectiveFrom
  for (const b of [endsBefore, startsAt]) assert.deepEqual(transition(reg, b, { event: "RECORD_VALIDATED", actorId: "recorder", role: "RECORDER", now: T1 }), { ok: false, code: "VALIDATION_MISSING" });
  const val = raw(pend, "RECORD_VALIDATED", "VALIDATED", T1);
  for (const r of [endsBefore.records, startsAt.records]) assert.deepEqual(transition(reg, { ...val, records: r }, { event: "APPROVE", actorId: "approver", role: "APPROVER", now: T1, mfaFresh: true, ticketNo: "A" }), { ok: false, code: "VALIDATION_MISSING" });
  assert.equal(transition(reg, { ...pend, records: [rec("v1")] }, { event: "RECORD_VALIDATED", actorId: "recorder", role: "RECORDER", now: T1 }).ok, true);
});

test("RETURN: the author only for their own version, the recorder always; reason mandatory", () => {
  const pend = raw(bundle(ver("v1"), bothRecords("v1")), "SUBMIT", "PENDING_VALIDATION", T0);
  assert.deepEqual(transition(reg, pend, { event: "RETURN", actorId: "someone", role: "AUTHOR", now: T1, reasonCode: "R" }), { ok: false, code: "ROLE_NOT_ALLOWED" });
  assert.equal(transition(reg, pend, { event: "RETURN", actorId: "maker", role: "AUTHOR", now: T1, reasonCode: "R" }).ok, true);
  assert.equal(transition(reg, pend, { event: "RETURN", actorId: "recorder", role: "RECORDER", now: T1, reasonCode: "R" }).ok, true);
  assert.deepEqual(transition(reg, pend, { event: "RETURN", actorId: "recorder", role: "RECORDER", now: T1 }), { ok: false, code: "REASON_REQUIRED" });
});

test("parameter suspension guards: live versions only, roles, reason, both MFAs, and a second approver", () => {
  const a = activeBundle(), p = { actorId: "s", now: T3, parameterKey: "acct.b", reasonCode: "P" };
  for (const st of ["DRAFT", "PENDING_VALIDATION", "VALIDATED", "APPROVED", "EXPIRED", "SUPERSEDED"] as PolicyState[]) assert.deepEqual(transition(reg, raw(bundle(ver("v1"), []), "SUBMIT", st, T0), { ...p, event: "SUSPEND_PARAMETER", role: "SUSPENDER" }), { ok: false, code: "TRANSITION_NOT_ALLOWED" }, st);
  assert.deepEqual(transition(reg, a, { ...p, event: "SUSPEND_PARAMETER", role: "SUSPENDER", reasonCode: "" }), { ok: false, code: "REASON_REQUIRED" });
  const s = act(a, { ...p, event: "SUSPEND_PARAMETER", role: "SUSPENDER" });
  const r = { event: "RESUME_PARAMETER" as const, actorId: "a1", role: "APPROVER" as const, now: T3, parameterKey: "acct.b", reasonCode: "R", mfaFresh: true, secondMfaFresh: true, secondApproverId: "a2" };
  assert.deepEqual(transition(reg, s, { ...r, role: "SUSPENDER" }), { ok: false, code: "ROLE_NOT_ALLOWED" });
  assert.deepEqual(transition(reg, s, { ...r, mfaFresh: false }), { ok: false, code: "MFA_REQUIRED" });
  assert.deepEqual(transition(reg, s, { ...r, secondMfaFresh: false }), { ok: false, code: "MFA_REQUIRED" });
  assert.deepEqual(transition(reg, s, { ...r, reasonCode: "" }), { ok: false, code: "REASON_REQUIRED" });
  assert.deepEqual(transition(reg, s, { ...r, secondApproverId: undefined }), { ok: false, code: "SECOND_APPROVER_REQUIRED" });
  assert.equal(transition(reg, s, r).ok, true);
  const sv = raw(a, "SUSPEND", "SUSPENDED", T3), base = { event: "RESUME" as const, actorId: "a1", role: "APPROVER" as const, now: T3, reasonCode: "R", secondApproverId: "a2" };
  assert.deepEqual(transition(reg, sv, { ...base, mfaFresh: true, secondMfaFresh: false }), { ok: false, code: "MFA_REQUIRED" });
  assert.deepEqual(transition(reg, sv, { ...base, mfaFresh: false, secondMfaFresh: true }), { ok: false, code: "MFA_REQUIRED" });
  const early = raw(toActive(legalOnly("e"), [rec("e")]), "SUSPEND", "SUSPENDED", T0); // suspended before its window opened (test fixture)
  assert.deepEqual(transition(reg, early, { ...base, now: T1, mfaFresh: true, secondMfaFresh: true }), { ok: false, code: "WINDOW_INVALID" }, "before the window");
  assert.equal(transition(reg, raw(a, "SUSPEND", "SUSPENDED", T2), { ...base, now: T2, mfaFresh: true, secondMfaFresh: true }).ok, true, "resume exactly at effectiveFrom is inside the window");
  assert.deepEqual(transition(reg, sv, { ...base, now: T4, mfaFresh: true, secondMfaFresh: true }), { ok: false, code: "WINDOW_INVALID" }, "exactly at effectiveTo is outside");
});

test("ACTIVATE conflicts and SUPERSEDE guards, each on its own", () => {
  const sch = (id: string, over: Partial<PolicyVersion> = {}): VersionBundle => raw(bundle(legalOnly(id, over), [rec(id)]), "SCHEDULE", "SCHEDULED", T1);
  const mine = sch("mine", { versionNo: 2 });
  const req = { event: "ACTIVATE" as const, actorId: "c", role: "SYSTEM" as const, now: T2 };
  assert.equal(transition(reg, mine, { ...req, others: [toActive(legalOnly("o"), [rec("o")])] }).ok === false, true, "an active version that does not end where we start conflicts");
  assert.equal(transition(reg, mine, { ...req, others: [raw(toActive(legalOnly("o"), [rec("o")]), "SUSPEND", "SUSPENDED", T2)] }).ok, false, "a suspended one still occupies the slot");
  assert.equal(transition(reg, mine, { ...req, others: [bundle(legalOnly("o"), [rec("o")]), raw(bundle(legalOnly("o2"), []), "SUBMIT", "PENDING_VALIDATION", T0), toActive(legalOnly("o3", { effectiveTo: T2 }), [rec("o3")])] }).ok, true, "drafts, pending and already-ended versions do not conflict");
  assert.equal(transition(reg, mine, { ...req, others: [mine] }).ok, true, "itself is ignored");
  const pred = toActive(legalOnly("p", { versionNo: 1, effectiveFrom: T1, effectiveTo: T2 }), [rec("p")]), succ = toActive(legalOnly("s", { versionNo: 2, effectiveFrom: T2, effectiveTo: T4 }), [rec("s")]);
  const sup = { event: "SUPERSEDE" as const, actorId: "c", role: "SYSTEM" as const, now: T2, successor: succ };
  assert.equal(transition(reg, pred, sup).ok, true);
  assert.equal(transition(reg, raw(pred, "SUSPEND", "SUSPENDED", T1), sup).ok, true, "a suspended predecessor is superseded too");
  assert.deepEqual(transition(reg, pred, { ...sup, successor: { ...succ, version: { ...succ.version, setId: "other" } } }), { ok: false, code: "SUCCESSOR_REQUIRED" });
  assert.deepEqual(transition(reg, pred, { ...sup, successor: { ...pred, version: { ...pred.version } } }), { ok: false, code: "SUCCESSOR_REQUIRED" }, "itself");
  assert.deepEqual(transition(reg, pred, { ...sup, successor: raw(bundle(succ.version, succ.records), "SCHEDULE", "SCHEDULED", T1), now: T1 }), { ok: false, code: "SUCCESSOR_REQUIRED" }, "successor not active yet");
  assert.deepEqual(transition(reg, pred, { ...sup, successor: toActive(legalOnly("s2", { versionNo: 2, effectiveFrom: T2 + "", effectiveTo: T4 }), []) }), { ok: false, code: "SUCCESSOR_REQUIRED" }, "successor not validated");
  assert.deepEqual(transition(reg, toActive(legalOnly("p2", { effectiveFrom: T1, effectiveTo: T3 }), [rec("p2")]), sup), { ok: false, code: "SUCCESSOR_REQUIRED" }, "window does not meet the successor's start");
});

test("scope axes each on their own: entity-only, product-only and class-only sets apply only to matching contexts", () => {
  const mk = (over: Partial<PolicySet>) => set([activeBundle(`x${JSON.stringify(over).length}`)], { setId: `s${JSON.stringify(over)}`, ...over });
  for (const [axis, good, bad] of [["legalEntityId", { legalEntityId: "A" }, { legalEntityId: "B" }], ["productCode", { productCode: "P" }, { productCode: "Q" }], ["providerClass", { providerClass: "K" }, { providerClass: "L" }]] as const) {
    const s = mk({ [axis]: Object.values(good)[0] } as Partial<PolicySet>);
    assert.equal(ev([s], "GATED_LEGAL", T3, good).decision, "ALLOWED", `${axis} match`);
    assert.equal(ev([s], "GATED_LEGAL", T3, bad).decision, "BLOCKED", `${axis} mismatch`);
    assert.equal(ev([s], "GATED_LEGAL", T3, {}).decision, "BLOCKED", `${axis} absent from context`);
  }
});

test("commercial activation: each scope field and both window ends on their own", () => {
  const sets = [set([activeBundle()])], w: ActivationWindow = { operation: "GATED_ACT", country: "EG", from: T2, to: day(100) };
  assert.equal(ev(sets, "GATED_ACT", T2, {}, [w]).decision, "ALLOWED", "from is inclusive");
  assert.equal(ev(sets, "GATED_ACT", day(100), {}, [w]).decision, "BLOCKED", "to is exclusive");
  assert.equal(ev(sets, "GATED_ACT", day(99), {}, [w]).decision, "ALLOWED");
  assert.equal(ev(sets, "GATED_ACT", T2, {}, [{ ...w, operation: "OTHER" }]).decision, "BLOCKED");
  assert.equal(ev(sets, "GATED_ACT", T2, { legalEntityId: "A" }, [{ ...w, legalEntityId: "A" }]).decision, "ALLOWED");
  assert.equal(ev(sets, "GATED_ACT", T2, {}, [{ ...w, legalEntityId: "A" }]).decision, "BLOCKED");
  assert.equal(ev(sets, "GATED_ACT", T2, { legalEntityId: "A" }, [w]).decision, "ALLOWED", "an activation without an entity covers every entity");
  assert.equal(ev(sets, "GATED_ACT", T2, { productCode: "P" }, [{ ...w, productCode: "P" }]).decision, "ALLOWED");
  assert.equal(ev(sets, "GATED_ACT", T2, { productCode: "Q" }, [{ ...w, productCode: "P" }]).decision, "BLOCKED");
  assert.equal(ev(sets, "GATED_ACT", T2, {}, [{ ...w, productCode: "P" }]).decision, "BLOCKED");
  assert.equal(ev(sets, "GATED_ACT", T2, {}, [{ ...w, to: undefined }]).decision, "ALLOWED", "open-ended activation");
});

test("review alert boundary and missing date; readiness for base-only and validated operations; reason ranking", () => {
  assert.deepEqual(ev([set([activeBundle("v1", { reviewDueAt: T3 })])], "GATED_LEGAL", T3).reasonCodes, ["REVIEW_OVERDUE_ALERT"], "due at the instant counts");
  assert.deepEqual(ev([set([activeBundle("v1", { reviewDueAt: day(200) })])], "GATED_LEGAL", T3).reasonCodes, []);
  assert.deepEqual(ev([set([toActive(legalOnly("n", { reviewDueAt: undefined }), [rec("n")])])], "GATED_LEGAL", T3).reasonCodes, []);
  const baseOnly = evaluate({ ...reg, operations: { B: { id: "B", class: "GATED", keys: ["comm.c", "struct.s"] } } }, [set([activeBundle("v1", { params: [{ key: "comm.c", value: 1 }, { key: "struct.s", value: 2 }] })])], [], { operation: "B", country: "EG", asOf: T3 });
  assert.equal(baseOnly.readiness.professionallyValidated, "NOT_REQUIRED"); assert.equal(baseOnly.decision, "ALLOWED");
  assert.equal(ev([set([activeBundle()])], "GATED_LEGAL").readiness.professionallyValidated, "YES");
  const d1 = raw(bundle(ver("d1", { versionNo: 1 }), []), "SUBMIT", "DRAFT", T0), d2 = raw(bundle(ver("d2", { versionNo: 2 }), []), "SUBMIT", "DRAFT", T0);
  assert.equal(ev([set([d1, d2])], "GATED_LEGAL").policyVersions[0]!.versionId, "d2", "equal rank: the newest version is reported");
  const sus = raw(toActive(legalOnly("a", { versionNo: 1 }), [rec("a")]), "SUSPEND", "SUSPENDED", T2);
  assert.equal(ev([set([d2, sus])], "GATED_LEGAL", T3).failClosedReason, "VERSION_SUSPENDED", "a suspended version outranks a draft in the explanation");
  assert.equal(ev([set([activeBundle()])], "GATED_LEGAL", T3, { deployed: "YES" }).readiness.deployed, "YES");
});

test("audit chain: a wrong seq alone, a wrong prevHash alone, and an empty log", () => {
  const e0 = raw(bundle(ver("v"), []), "SUBMIT", "PENDING_VALIDATION", T0).events[0]!;
  const { hash: _h, ...base } = e0;
  const wrongSeq = { ...base, seq: 2 }; assert.equal(verifyEventChain([{ ...wrongSeq, hash: eventHash(GENESIS, wrongSeq) }]), 2);
  const wrongPrev = { ...base, prevHash: "f".repeat(64) }; assert.equal(verifyEventChain([{ ...wrongPrev, hash: eventHash("f".repeat(64), wrongPrev) }]), 1);
  assert.equal(verifyEventChain([]), null); assert.equal(verifyEventChain([e0]), null);
});

test("scope: a parameter held only by a general set is not used when the operation needs entity scope, and structural keys may inherit", () => {
  const sGeneral = set([activeBundle("g", { params: [{ key: "struct.s", value: 4 }, { key: "legal.a", value: 1 }] })], { setId: "g" });
  const regS: Registry = { ...reg, operations: { OS: { id: "OS", class: "GATED", keys: ["struct.s"], minScope: "LEGAL_ENTITY" }, OL: { id: "OL", class: "GATED", keys: ["legal.a"], minScope: "LEGAL_ENTITY" } } };
  const run = (op: string) => evaluate(regS, [sGeneral], [], { operation: op, country: "EG", legalEntityId: "A", asOf: T3 });
  assert.equal(run("OS").decision, "ALLOWED"); assert.equal(run("OL").decision, "BLOCKED");
});

// ---------- W513: window close (retire) and entity-shadow semantics in the core ----------
const closeReq = (now: string, closesAt: string | undefined, over: Partial<Parameters<typeof transition>[2]> = {}): Parameters<typeof transition>[2] =>
  ({ event: "CLOSE_WINDOW", actorId: "approver", role: "APPROVER", now, mfaFresh: true, ticketNo: "CLS-1", reasonCode: "ROLLBACK", ...(closesAt !== undefined ? { closesAt } : {}), ...over });
const open = (id: string, over: Partial<PolicyVersion> = {}): VersionBundle => activeBundle(id, { effectiveTo: undefined, ...over });
const sched = (id: string, over: Partial<PolicyVersion> = {}): VersionBundle => {
  let b = bundle(ver(id, over), bothRecords(id));
  b = act(b, { event: "SUBMIT", actorId: "maker", role: "AUTHOR", now: T0 });
  b = act(b, { event: "RECORD_VALIDATED", actorId: "recorder", role: "RECORDER", now: T1 });
  b = act(b, { event: "APPROVE", actorId: "approver", role: "APPROVER", now: T1, mfaFresh: true, ticketNo: "APR-2" });
  return act(b, { event: "SCHEDULE", actorId: "approver", role: "APPROVER", now: T1, mfaFresh: true });
};

test("W513 gap 1: an open-ended ACTIVE version is ended by CLOSE_WINDOW, so a successor can activate and supersede it", () => {
  const v1 = open("v1"), v2 = sched("v2", { versionNo: 2, effectiveFrom: T3, effectiveTo: T4, params: [{ key: "legal.a", value: 9 }] });
  assert.deepEqual(transition(reg, v2, { event: "ACTIVATE", actorId: "c", role: "SYSTEM", now: T3, others: [v1] }), { ok: false, code: "VERSION_CONFLICT" }, "control: without a close the old version blocks the successor");
  const closed = act(v1, closeReq(day(50), T3));
  assert.equal(stateAt(closed.events, day(50)), "ACTIVE", "closing a window is not a state change");
  assert.equal(verifyEventChain(closed.events), null);
  assert.equal(closed.events[closed.events.length - 1]!.closesAt, T3);
  const v2a = act(v2, { event: "ACTIVATE", actorId: "c", role: "SYSTEM", now: T3, others: [closed] });
  const sets = [set([closed, v2a])];
  assert.equal(ev(sets, "GATED_LEGAL", day(100)).values["legal.a"]!.value, 7, "before the end the old value");
  assert.equal(ev(sets, "GATED_LEGAL", T3).values["legal.a"]!.value, 9, "no gap and no overlap at the handover");
  assert.equal(effectiveStateAt(reg, closed, T3), "EXPIRED");
  const sup = transition(reg, closed, { event: "SUPERSEDE", actorId: "c", role: "SYSTEM", now: T3, successor: v2a });
  assert.ok(sup.ok, "predecessor end (from the close) equals successor start");
  assert.equal(ev([set([open("v1"), v2a])], "GATED_LEGAL", T3).activation, "INACTIVE_CONFLICT", "control: the same data without the close conflicts");
});

test("W513 CLOSE_WINDOW guards: role, MFA, ticket, reason, state, and a date that is not before now or does not shorten the window", () => {
  const a = open("v1"), now = day(50);
  assert.deepEqual(transition(reg, a, closeReq(now, T3, { role: "SUSPENDER" })), { ok: false, code: "ROLE_NOT_ALLOWED" });
  assert.deepEqual(transition(reg, a, closeReq(now, T3, { role: "SYSTEM" })), { ok: false, code: "ROLE_NOT_ALLOWED" });
  assert.deepEqual(transition(reg, a, closeReq(now, T3, { mfaFresh: false })), { ok: false, code: "MFA_REQUIRED" });
  assert.deepEqual(transition(reg, a, closeReq(now, T3, { ticketNo: " " })), { ok: false, code: "TICKET_REQUIRED" });
  assert.deepEqual(transition(reg, a, closeReq(now, T3, { reasonCode: "" })), { ok: false, code: "REASON_REQUIRED" });
  assert.deepEqual(transition(reg, a, closeReq(now, undefined)), { ok: false, code: "DATES_REQUIRED" });
  assert.deepEqual(transition(reg, a, closeReq(now, "not-a-date")), { ok: false, code: "WINDOW_INVALID" });
  assert.deepEqual(transition(reg, a, closeReq(now, day(49))), { ok: false, code: "WINDOW_INVALID" }, "history is never rewritten: not before now");
  assert.equal(transition(reg, a, closeReq(now, now)).ok, true, "closing exactly now is allowed");
  const bounded = activeBundle("b1", { effectiveTo: T3 });
  assert.deepEqual(transition(reg, bounded, closeReq(now, T3)), { ok: false, code: "WINDOW_INVALID" }, "equal to the existing end does not shorten");
  assert.deepEqual(transition(reg, bounded, closeReq(now, T4)), { ok: false, code: "WINDOW_INVALID" }, "cannot extend");
  assert.equal(transition(reg, bounded, closeReq(now, day(60))).ok, true, "can shorten");
  const once = act(a, closeReq(now, T3));
  assert.deepEqual(transition(reg, once, closeReq(day(51), T3)), { ok: false, code: "WINDOW_INVALID" }, "a second close must shorten again");
  assert.deepEqual(transition(reg, once, closeReq(day(51), T4)), { ok: false, code: "WINDOW_INVALID" }, "a close can never be undone by a later one");
  assert.equal(transition(reg, once, closeReq(day(51), day(60))).ok, true);
  for (const st of ["DRAFT", "PENDING_VALIDATION", "VALIDATED", "APPROVED", "SCHEDULED", "EXPIRED", "SUPERSEDED"] as PolicyState[])
    assert.deepEqual(transition(reg, raw(bundle(ver("x", { effectiveTo: undefined }), bothRecords("x")), "SUBMIT", st, T0), closeReq(T1, T3)), { ok: false, code: "TRANSITION_NOT_ALLOWED" }, st);
  assert.deepEqual(transition(reg, activeBundle("lazy", { effectiveTo: day(60) }), closeReq(day(70), day(80))), { ok: false, code: "TRANSITION_NOT_ALLOWED" }, "already past its end (lazy expiry)");
  assert.deepEqual(transition(reg, a, closeReq("2026-01-01T00:00:00Z", T3)), { ok: false, code: "CLOCK_BACKWARDS" });
});

test("W513 CLOSE_WINDOW works on a SUSPENDED version and the hash chain covers closesAt", () => {
  let a = open("v1"); a = act(a, { event: "SUSPEND", actorId: "s", role: "SUSPENDER", now: day(20), reasonCode: "P" });
  const c = act(a, closeReq(day(50), T3));
  assert.equal(stateAt(c.events, day(60)), "SUSPENDED"); assert.equal(ev([set([c])], "GATED_LEGAL", T3).activation, "INACTIVE_EXPIRED");
  const tampered = c.events.map((e, i) => (i === c.events.length - 1 ? { ...e, closesAt: T4 } : e));
  assert.equal(verifyEventChain(tampered), c.events.length, "changing closesAt breaks the chain");
});

test("W513 property: a close never extends the window, the answer flips exactly at the end, and an earlier asOf is unchanged (seeded)", () => {
  let seed = 12345; const rnd = (n: number): number => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  for (let i = 0; i < 60; i++) {
    const original = rnd(2) === 0 ? undefined : day(120 + rnd(200));
    let b = original ? activeBundle("p", { effectiveTo: original }) : open("p");
    let end = original ? Date.parse(original) : Infinity, now = 20 + rnd(30);
    for (let k = 0; k < 3; k++) {
      const closesDay = now + rnd(100), r = transition(reg, b, closeReq(day(now), day(closesDay)));
      const shortens = Date.parse(day(closesDay)) < end;
      assert.equal(r.ok, shortens, `case ${i}.${k}`);
      if (r.ok) { b = { ...b, events: [...b.events, ...r.events] }; end = Date.parse(day(closesDay)); }
      now += 1;
    }
    for (const d of [30, 60, 100, 150, 250]) {
      const t = day(d), want = Date.parse(t) < end ? "ALLOWED" : "BLOCKED";
      assert.equal(ev([set([b])], "GATED_LEGAL", t).decision, want, `case ${i} day ${d}`);
    }
  }
});

const shadowFixture = (suspend: "none" | "SUSPEND" | "lapse" = "SUSPEND", over: Partial<PolicyVersion> = {}) => {
  const country = set([activeBundle("c", { params: [{ key: "legal.a", value: 1 }, { key: "acct.b", value: "C" }] })], { setId: "country" });
  let ent = activeBundle("ea", { params: [{ key: "legal.a", value: 2 }], ...over });
  if (suspend === "SUSPEND") ent = act(ent, { event: "SUSPEND", actorId: "s", role: "SUSPENDER", now: T3, reasonCode: "P" });
  if (suspend === "lapse") ent = { ...ent, records: ent.records.map((r) => ({ ...r, revokedAt: T3 })) };
  return { country, entSet: (b: VersionBundle, o: Partial<PolicySet> = {}) => set([b], { setId: "ea", legalEntityId: "A", ...o }), ent };
};

test("W513 gap 2: a SUSPENDED entity value shadows the country-wide value (fail closed for that entity only, never a fallback)", () => {
  const { country, entSet, ent } = shadowFixture();
  const sets = [country, entSet(ent)];
  const r = ev(sets, "GATED_LEGAL", T3, { legalEntityId: "A" });
  assert.equal(r.decision, "BLOCKED"); assert.equal(r.activation, "INACTIVE_SUSPENDED"); assert.equal(r.failClosedReason, "VERSION_SUSPENDED");
  assert.deepEqual(r.values, {}, "the country-wide value is never applied to the entity"); assert.deepEqual(r.missing, ["legal.a"]);
  assert.equal(ev(sets, "GATED_LEGAL", T3, { legalEntityId: "B" }).values["legal.a"]!.value, 1, "another entity still gets the country-wide value");
  assert.equal(ev(sets, "GATED_LEGAL", T3).values["legal.a"]!.value, 1, "no entity in the context: country-wide");
  assert.equal(ev(sets, "GATED_LEGAL", T2, { legalEntityId: "A" }).values["legal.a"]!.value, 2, "history: before the suspension the entity value counted");
  assert.equal(ev(sets, "AVAIL", T3, { legalEntityId: "A" }).decision, "ALWAYS_AVAILABLE");
  assert.equal(ev(sets, "AVAIL", T3, { legalEntityId: "A" }).activation, "INACTIVE_SUSPENDED");
  const resumed = act(ent, { event: "RESUME", actorId: "a1", role: "APPROVER", now: T3, reasonCode: "OK", mfaFresh: true, secondMfaFresh: true, secondApproverId: "a2" });
  assert.equal(ev([country, entSet(resumed)], "GATED_LEGAL", T3, { legalEntityId: "A" }).values["legal.a"]!.value, 2, "resume restores the entity value");
});

test("W513 gap 2: shadowing is per key (a suspended entity version only shadows keys it holds), lapse is reported as unvalidated, and a lapsed record shadows too", () => {
  const { country, entSet, ent } = shadowFixture();
  const sets = [country, entSet(ent)];
  const m = evaluate({ ...reg, operations: { ...reg.operations, BOTH: { id: "BOTH", class: "GATED", keys: ["legal.a", "acct.b"] } } }, sets, [], { operation: "BOTH", country: "EG", legalEntityId: "A", asOf: T3 });
  assert.equal(m.decision, "BLOCKED"); assert.deepEqual(m.missing, ["legal.a"]); assert.equal(m.values["acct.b"]!.value, "C", "a key the suspended version does not hold still comes from the country-wide set");
  const lapse = shadowFixture("lapse");
  const r = ev([lapse.country, lapse.entSet(lapse.ent)], "GATED_LEGAL", T3, { legalEntityId: "A" });
  assert.equal(r.decision, "BLOCKED"); assert.equal(r.activation, "INACTIVE_UNVALIDATED"); assert.equal(r.failClosedReason, "VALIDATION_RECORD_MISSING"); assert.deepEqual(r.values, {});
  assert.equal(ev([lapse.country, lapse.entSet(lapse.ent)], "GATED_LEGAL", T2, { legalEntityId: "A" }).values["legal.a"]!.value, 2);
});

test("W513 gap 2: product and class sets shadow too; equal specificity from another dimension also fails closed; a general or the same set never shadows", () => {
  const country = set([activeBundle("c", { params: [{ key: "legal.a", value: 1 }] })], { setId: "country" });
  const susp = (id: string) => act(activeBundle(id, { params: [{ key: "legal.a", value: 2 }] }), { event: "SUSPEND", actorId: "s", role: "SUSPENDER", now: T3, reasonCode: "P" });
  const prod = set([susp("p")], { setId: "p", productCode: "PAY" }), cls = set([susp("k")], { setId: "k", providerClass: "CLINIC" });
  assert.equal(ev([country, prod], "GATED_LEGAL", T3, { productCode: "PAY" }).decision, "BLOCKED");
  assert.equal(ev([country, prod], "GATED_LEGAL", T3, { productCode: "OTHER" }).decision, "ALLOWED");
  assert.equal(ev([country, cls], "GATED_LEGAL", T3, { providerClass: "CLINIC" }).decision, "BLOCKED");
  const entActive = set([activeBundle("e", { params: [{ key: "legal.a", value: 3 }] })], { setId: "e", legalEntityId: "A" });
  assert.equal(ev([country, entActive, prod], "GATED_LEGAL", T3, { legalEntityId: "A", productCode: "PAY" }).decision, "BLOCKED", "equal specificity: the suspended one is not outranked");
  const entOnlyActive = set([activeBundle("e2", { params: [{ key: "legal.a", value: 3 }] })], { setId: "e2", legalEntityId: "A" }), prodMore = set([susp("pm")], { setId: "pm", productCode: "PAY" });
  assert.equal(ev([entOnlyActive, prodMore], "GATED_LEGAL", T3, { legalEntityId: "A", productCode: "PAY" }).decision, "BLOCKED");
  const generalSuspended = set([susp("g")], { setId: "country" }), entA = set([activeBundle("ea", { params: [{ key: "legal.a", value: 2 }] })], { setId: "ea", legalEntityId: "A" });
  assert.equal(ev([generalSuspended, entA], "GATED_LEGAL", T3, { legalEntityId: "A" }).values["legal.a"]!.value, 2, "a suspended general version never shadows a more specific active one");
  const mixed = set([susp("old"), activeBundle("new", { versionNo: 2, effectiveFrom: T3, params: [{ key: "legal.a", value: 8 }] })], { setId: "country2" });
  assert.equal(ev([mixed], "GATED_LEGAL", T3).values["legal.a"]?.value, 8, "within one set an active version is not shadowed by its own suspended predecessor");
});

test("W513 property: when an entity version is suspended the entity never receives a value from a broader set; other entities are unchanged (seeded)", () => {
  let seed = 777; const rnd = (n: number): number => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  for (let i = 0; i < 60; i++) {
    const country = set([activeBundle("c", { params: [{ key: "legal.a", value: 1 }] })], { setId: "country" });
    const entities = ["A", "B", "C"], suspendedFor = entities.filter(() => rnd(2) === 0), sets = [country];
    for (const e of entities) {
      if (rnd(3) === 0) continue; // this entity has no override
      let b = activeBundle(`e${e}${i}`, { params: [{ key: "legal.a", value: 10 + entities.indexOf(e) }] });
      if (suspendedFor.includes(e)) b = act(b, { event: "SUSPEND", actorId: "s", role: "SUSPENDER", now: T3, reasonCode: "P" });
      sets.push(set([b], { setId: `s${e}`, legalEntityId: e }));
    }
    for (const e of entities) {
      const has = sets.some((s) => s.legalEntityId === e), r = ev(sets, "GATED_LEGAL", T3, { legalEntityId: e });
      if (has && suspendedFor.includes(e)) { assert.equal(r.decision, "BLOCKED", `${i}${e}`); assert.deepEqual(r.values, {}); }
      else if (has) assert.equal(r.values["legal.a"]!.value, 10 + entities.indexOf(e), `${i}${e}`);
      else assert.equal(r.values["legal.a"]!.value, 1, `${i}${e}`);
    }
  }
});

test("W513 windowEnd takes the earliest end of the log, EXPIRE and RESUME honour a close, and a held-but-empty key is reported as suspended", () => {
  const base = open("v1");
  const late = raw(raw(base, "CLOSE_WINDOW", "ACTIVE", day(40), { closesAt: T4 }), "CLOSE_WINDOW", "ACTIVE", day(41), { closesAt: T3 }), early = raw(raw(base, "CLOSE_WINDOW", "ACTIVE", day(40), { closesAt: T3 }), "CLOSE_WINDOW", "ACTIVE", day(41), { closesAt: T4 });
  assert.equal(windowEnd(late), T3); assert.equal(windowEnd(early), T3, "order of events does not matter: the earliest end holds");
  assert.equal(windowEnd(base), undefined); assert.equal(windowEnd(activeBundle("b", { effectiveTo: T3 })), T3);
  const closed = act(base, closeReq(day(50), T3));
  assert.deepEqual(transition(reg, closed, { event: "EXPIRE", actorId: "c", role: "SYSTEM", now: day(100) }), { ok: false, code: "NOT_EXPIRED" });
  assert.equal(transition(reg, closed, { event: "EXPIRE", actorId: "c", role: "SYSTEM", now: T3 }).ok, true, "the close makes the open-ended version expirable at its end");
  const sus = act(closed, { event: "SUSPEND", actorId: "s", role: "SUSPENDER", now: day(60), reasonCode: "P" });
  const res = { event: "RESUME" as const, actorId: "a1", role: "APPROVER" as const, reasonCode: "OK", mfaFresh: true, secondMfaFresh: true, secondApproverId: "a2" };
  assert.equal(transition(reg, sus, { ...res, now: day(100) }).ok, true, "resume inside the closed window");
  assert.deepEqual(transition(reg, sus, { ...res, now: T3 }), { ok: false, code: "WINDOW_INVALID" }, "resume at or after the close is refused");
  // a suspended entity version that holds the key shadows even when the only live set does not hold it (reason is the suspension, not an empty parameter)
  const country = set([activeBundle("c", { params: [{ key: "acct.b", value: "C" }, { key: "legal.a", value: null }] })], { setId: "country" });
  const ent = act(activeBundle("ea", { params: [{ key: "legal.a", value: 2 }] }), { event: "SUSPEND", actorId: "s", role: "SUSPENDER", now: T3, reasonCode: "P" });
  const r = ev([country, set([ent], { setId: "ea", legalEntityId: "A" })], "GATED_LEGAL", T3, { legalEntityId: "A" });
  assert.equal(r.failClosedReason, "VERSION_SUSPENDED"); assert.equal(r.activation, "INACTIVE_SUSPENDED");
  const lapse = shadowFixture("lapse"); assert.equal(ev([lapse.country, lapse.entSet(lapse.ent)], "GATED_LEGAL", T3, { legalEntityId: "A" }).readiness.professionallyValidated, "NO");
});
