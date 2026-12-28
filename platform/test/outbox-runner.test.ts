import { test } from "node:test";
import assert from "node:assert/strict";
import { MemoryOutboxStore, OutboxContractViolation, OutboxPermanentFailure, deliverDue, enqueueOnce, replayFailed, type EnqueueInput } from "../engines/outbox-runner.ts";

let n = 0; const newId = () => `ev${++n}`;
const ok = () => ({ valid: true });
const input = (o: Partial<EnqueueInput> = {}): EnqueueInput => ({ orgId: "o1", type: "OrderReady", aggregateType: "PharmacyOrder", aggregateId: "a1", target: "KIORLY", dedupeKey: "k1", data: { x: 1 }, ...o });
const clock = () => { let t = Date.parse("2026-12-03T10:00:00Z"); return { now: () => new Date(t), advance: (ms: number) => { t += ms; } }; };

test("enqueue is once per (orgId, dedupeKey); another org with the same key is a separate row", async () => {
  const s = new MemoryOutboxStore();
  const a = await enqueueOnce(s, input(), { validate: ok, newId });
  const b = await enqueueOnce(s, input(), { validate: ok, newId });
  const c = await enqueueOnce(s, input({ orgId: "o2" }), { validate: ok, newId });
  assert.deepEqual([a.created, b.created, c.created], [true, false, true]);
  assert.equal(a.id, b.id); assert.equal(s.rows.size, 2);
});
test("a contract violation writes nothing (fail closed)", async () => {
  const s = new MemoryOutboxStore();
  await assert.rejects(enqueueOnce(s, input(), { validate: () => ({ valid: false, errors: ["bad"] }), newId }), OutboxContractViolation);
  assert.equal(s.rows.size, 0);
});
test("a concurrent enqueue that loses the unique race returns the winner's row", async () => {
  const s = new MemoryOutboxStore(); const orig = s.findByDedupe.bind(s); let first = true;
  s.findByDedupe = async (o, k) => { if (first) { first = false; return null; } return orig(o, k); };
  await s.insert({ id: "winner", orgId: "o1", type: "OrderReady", aggregateType: "PharmacyOrder", aggregateId: "a1", target: "KIORLY", dedupeKey: "k1", payload: {} as never });
  const r = await enqueueOnce(s, input(), { validate: ok, newId });
  assert.deepEqual(r, { id: "winner", created: false });
});
test("delivery: success marks SENT; retryable failures back off, stay PENDING and are reported deferred after maxAttempts without onDead", async () => {
  const s = new MemoryOutboxStore(); const c = clock(); let dead = 0;
  const { id } = await enqueueOnce(s, input(), { validate: ok, newId, now: c.now });
  for (let i = 1; i <= 4; i++) {
    const r = await deliverDue(s, async () => { throw new Error("down"); }, { now: c.now, policy: { maxAttempts: 3 }, onDead: async () => { dead++; } });
    assert.equal(r.failed, 1); assert.equal(s.rows.get(id)!.attempts, i);
    assert.equal(r.dead, 0); assert.equal(r.deferred, i >= 3 ? 1 : 0);
    assert.equal(s.rows.get(id)!.status, "PENDING");
    assert.equal((await deliverDue(s, async () => {}, { now: c.now })).sent, 0, "not due before its backoff");
    c.advance(10 * 60_000);
  }
  assert.equal(dead, 0, "onDead is only for dead-lettered rows");
  assert.equal((await deliverDue(s, async () => {}, { now: c.now })).sent, 1, "the deferred row is still delivered by a later pass");
});
test("a permanent refusal dead-letters the row at once, calls onDead once, and it is never retried on its own", async () => {
  const s = new MemoryOutboxStore(); const c = clock(); let dead = 0;
  const { id } = await enqueueOnce(s, input(), { validate: ok, newId, now: c.now });
  const r = await deliverDue(s, async () => { throw new OutboxPermanentFailure("receiver refused: 400", 400); }, { now: c.now, onDead: async () => { dead++; } });
  assert.equal(r.failed, 1); assert.equal(r.dead, 1); assert.equal(r.deferred, 0); assert.equal(dead, 1);
  assert.equal(s.rows.get(id)!.status, "FAILED");
  c.advance(24 * 60 * 60_000);
  assert.equal((await deliverDue(s, async () => {}, { now: c.now })).sent, 0);
  assert.equal(dead, 1);
});
test("policy.isPermanent classifies a caller's own refusal error as dead-lettered at once", async () => {
  const s = new MemoryOutboxStore(); const c = clock(); let dead = 0;
  class Refused extends Error { readonly status = 422; }
  const { id } = await enqueueOnce(s, input(), { validate: ok, newId, now: c.now });
  const r = await deliverDue(s, async () => { throw new Refused("no"); }, { now: c.now, policy: { isPermanent: (e) => e instanceof Refused }, onDead: async () => { dead++; } });
  assert.equal(r.dead, 1); assert.equal(dead, 1); assert.equal(s.rows.get(id)!.status, "FAILED");
});
test("a retryable row past the deadAfterMs horizon is dead-lettered once; replay restarts the horizon", async () => {
  const s = new MemoryOutboxStore(); const c = clock(); let dead = 0;
  const { id } = await enqueueOnce(s, input(), { validate: ok, newId, now: c.now });
  const fail = async () => { throw new Error("down"); };
  const r1 = await deliverDue(s, fail, { now: c.now, policy: { maxAttempts: 2, deadAfterMs: 60_000 }, onDead: async () => { dead++; } });
  assert.equal(r1.dead, 0); assert.equal(r1.deferred, 0); assert.equal(s.rows.get(id)!.status, "PENDING");
  c.advance(61_000);
  const r2 = await deliverDue(s, fail, { now: c.now, policy: { maxAttempts: 2, deadAfterMs: 60_000 }, onDead: async () => { dead++; } });
  assert.equal(r2.dead, 1); assert.equal(r2.deferred, 0); assert.equal(dead, 1); assert.equal(s.rows.get(id)!.status, "FAILED");
  const rep = await replayFailed(s, "o1", [id], c.now);
  assert.deepEqual(rep, { reset: 1, requested: 1 });
  const r3 = await deliverDue(s, fail, { now: c.now, policy: { maxAttempts: 2, deadAfterMs: 60_000 }, onDead: async () => { dead++; } });
  assert.equal(r3.dead, 0, "the replay restarted the horizon even though occurredAt is already older than deadAfterMs");
  assert.equal(s.rows.get(id)!.status, "PENDING"); assert.equal(dead, 1);
  c.advance(61_000);
  const r4 = await deliverDue(s, fail, { now: c.now, policy: { maxAttempts: 2, deadAfterMs: 60_000 }, onDead: async () => { dead++; } });
  assert.equal(r4.dead, 1); assert.equal(s.rows.get(id)!.status, "FAILED"); assert.equal(dead, 2);
});
test("two parallel deliveries send each row once (claim lease)", async () => {
  const s = new MemoryOutboxStore(); const c = clock(); const sent: string[] = [];
  for (let i = 0; i < 5; i++) await enqueueOnce(s, input({ dedupeKey: `k${i}` }), { validate: ok, newId });
  const send = async (r: { id: string }) => { await new Promise((res) => setImmediate(res)); sent.push(r.id); };
  const [a, b] = await Promise.all([deliverDue(s, send, { now: c.now }), deliverDue(s, send, { now: c.now })]);
  assert.equal(a.sent + b.sent, 5); assert.equal(a.skipped + b.skipped, 5); assert.equal(new Set(sent).size, 5); assert.equal(sent.length, 5);
});
test("a crashed claim expires after the lease and the row is delivered", async () => {
  const s = new MemoryOutboxStore(); const c = clock();
  const { id } = await enqueueOnce(s, input(), { validate: ok, newId });
  assert.equal(await s.claim(id, c.now(), new Date(c.now().getTime() + 120_000)), true);
  assert.equal((await deliverDue(s, async () => {}, { now: c.now })).sent, 0);
  c.advance(121_000);
  assert.equal((await deliverDue(s, async () => {}, { now: c.now })).sent, 1);
});
test("replay resets only FAILED rows of the caller's organisation", async () => {
  const s = new MemoryOutboxStore(); const c = clock();
  const a = await enqueueOnce(s, input({ dedupeKey: "a" }), { validate: ok, newId });
  const b = await enqueueOnce(s, input({ orgId: "o2", dedupeKey: "b" }), { validate: ok, newId });
  const p = await enqueueOnce(s, input({ dedupeKey: "p" }), { validate: ok, newId });
  for (const id of [a.id, b.id]) s.rows.get(id)!.status = "FAILED";
  const r = await replayFailed(s, "o1", [a.id, b.id, p.id, a.id], c.now);
  assert.deepEqual(r, { reset: 1, requested: 4 });
  assert.equal(s.rows.get(a.id)!.status, "PENDING"); assert.equal(s.rows.get(b.id)!.status, "FAILED"); assert.equal(s.rows.get(a.id)!.attempts, 0);
  assert.equal((await deliverDue(s, async () => {}, { now: c.now })).sent, 2);
});

test("an outage longer than 4 minutes defers retryable rows instead of dead-lettering them, and they are delivered when the marketplace recovers", async () => {
  const s = new MemoryOutboxStore(); const c = clock();
  const { id } = await enqueueOnce(s, input(), { validate: ok, newId, now: c.now });
  const start = c.now().getTime();
  let failures = 0; let deferredSeen = 0;
  while (c.now().getTime() - start < 5 * 60_000) {
    const r = await deliverDue(s, async () => { throw new Error("marketplace unavailable"); }, { now: c.now });
    failures += r.failed;
    deferredSeen += r.deferred;
    assert.equal(r.dead, 0, "a retryable failure must not dead-letter the row during the outage");
    assert.equal(s.rows.get(id)!.status, "PENDING", "the row stays PENDING during the outage");
    const next = s.rows.get(id)!.nextAttemptAt!;
    c.advance(Math.max(0, next.getTime() - c.now().getTime()));
  }
  assert.ok(c.now().getTime() - start > 4 * 60_000, "the outage window must be longer than 4 minutes");
  assert.ok(failures >= 8, `expected at least the 8-attempt budget to be spent, got ${failures}`);
  assert.ok(deferredSeen >= 1, "at least one retryable failure past maxAttempts must be reported as deferred");
  // The marketplace is back: the next due attempt delivers the event (the row outlived the outage).
  const r = await deliverDue(s, async () => {}, { now: c.now });
  assert.equal(r.sent, 1); assert.equal(r.dead, 0);
  assert.equal(s.rows.get(id)!.status, "SENT");
  assert.equal(s.rows.get(id)!.attempts, failures + 1);
});
