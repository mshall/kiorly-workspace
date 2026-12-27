// W513: the conformance vectors are real: the core meets every hand-written expectation, the committed JSON is exactly what the module generates, and the lifecycle differences hold.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { evaluate, transition, TRANSITIONS, type Role } from "../engines/policy-governance.ts";
import { SCENARIOS, LIFECYCLE_DIFFERENCES, conformance, bundleFor, T } from "./conformance/policy-governance-vectors.ts";

const json = JSON.parse(readFileSync(new URL("./conformance/policy-governance-vectors.json", import.meta.url), "utf8"));

test("the committed vectors file is exactly what the vector module generates (regenerate with --write)", () => {
  assert.deepEqual(json, JSON.parse(JSON.stringify(conformance())));
  assert.equal(json.scenarios.length, SCENARIOS.length); assert.ok(json.scenarios.length >= 20);
});

test("every scenario: the core gives the hand-written decision, activation, fail-closed reason, missing keys and values (replayed from the JSON)", () => {
  const reg = bundleFor.reg();
  for (const s of json.scenarios as typeof SCENARIOS) {
    const r = evaluate(reg, s.sets, s.activations, s.context);
    assert.equal(r.decision, s.expect.decision, `${s.id} decision`); assert.equal(r.activation, s.expect.activation, `${s.id} activation`);
    assert.equal(r.failClosedReason, s.expect.failClosedReason, `${s.id} reason`); assert.deepEqual([...r.missing].sort(), [...s.expect.missing].sort(), `${s.id} missing`);
    assert.deepEqual(Object.fromEntries(Object.entries(r.values).map(([k, v]) => [k, v.value])), s.expect.values, `${s.id} values`);
  }
});

test("lifecycle differences against the pay-contract machine hold in the core", () => {
  for (const d of LIFECYCLE_DIFFERENCES) {
    let b = bundleFor.bundle("l", { effectiveFrom: T.b }, [], [bundleFor.rec("l", { revokedAt: d.id === "L1" ? T.b : undefined })], []);
    const evs = { APPROVED: [["SUBMIT", "PENDING_VALIDATION", T.a], ["RECORD_VALIDATED", "VALIDATED", T.a], ["APPROVE", "APPROVED", T.a]], SCHEDULED: [["SUBMIT", "PENDING_VALIDATION", T.a], ["RECORD_VALIDATED", "VALIDATED", T.a], ["APPROVE", "APPROVED", T.a], ["SCHEDULE", "SCHEDULED", T.a]], ACTIVE: [["SUBMIT", "PENDING_VALIDATION", T.a], ["RECORD_VALIDATED", "VALIDATED", T.a], ["APPROVE", "APPROVED", T.a], ["SCHEDULE", "SCHEDULED", T.a], ["ACTIVATE", "ACTIVE", T.b]] }[d.from] as never;
    b = { ...b, events: bundleFor.chain(evs) };
    const open = d.id === "L5" ? { ...b, version: { ...b.version, effectiveTo: undefined } } : b;
    const r = transition(bundleFor.reg(), open, { event: d.event as never, actorId: "u", role: d.role as Role, now: T.c, reasonCode: "R", mfaFresh: true, ticketNo: "TK", closesAt: T.d });
    if (d.expect.ok) { assert.ok(r.ok, d.id); assert.equal((r as { events: { to: string }[] }).events[0]!.to, d.expect.to, d.id); }
    else assert.deepEqual(r, { ok: false, code: d.expect.code }, d.id);
  }
});

test("the lifecycle table in the vectors is the core's table, and no row goes from a terminal state or to APPROVED from ACTIVE", () => {
  assert.deepEqual(json.lifecycle.table.transitions, JSON.parse(JSON.stringify(TRANSITIONS)));
  for (const t of json.lifecycle.table.transitions) { assert.ok(!t.from.includes("EXPIRED") && !t.from.includes("SUPERSEDED")); assert.ok(!(t.from.includes("APPROVED") && t.to === "ACTIVE")); assert.ok(!(t.from.includes("SCHEDULED") && t.to === "SUSPENDED")); }
});
