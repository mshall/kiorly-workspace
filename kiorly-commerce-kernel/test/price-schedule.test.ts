// ADR-212 rule 1 (D-G): effective-dated, scoped plan prices. Fixtures only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { PriceBookError, rangesOverlap, resolveScopedPrice, schedulePlanPrice, startOfLocalDay, validatePriceSchedule, type ScopedPlanPrice } from "../src/index.ts";

const D = (s: string) => new Date(s);
const base = { edition: "PRO", marketCode: "EG", interval: "MONTHLY" as const, currency: "EGP" };
const row = (o: Partial<ScopedPlanPrice> = {}): ScopedPlanPrice => ({ ...base, amountMinor: 99_900, validFrom: D("2026-01-01T00:00:00Z"), validTo: null, ...o });
const code = (f: () => unknown) => { try { f(); } catch (e) { return e instanceof PriceBookError ? e.code : `other:${e}`; } return "none"; };

test("validFrom is mandatory: missing, invalid or non-Date is refused (no default)", () => {
  for (const bad of [undefined, null, new Date("nope"), "2027-01-01"]) assert.equal(code(() => schedulePlanPrice([], { ...base, amountMinor: 1, validFrom: bad as never })), "PRICE_VALID_FROM_REQUIRED");
});
test("validTo must be after validFrom; negative, fractional and bad currency are refused", () => {
  assert.equal(code(() => schedulePlanPrice([], { ...base, amountMinor: 1, validFrom: D("2027-01-01Z"), validTo: D("2027-01-01Z") })), "PRICE_RANGE_INVALID");
  assert.equal(code(() => schedulePlanPrice([], { ...base, amountMinor: -1, validFrom: D("2027-01-01Z") })), "PRICE_NEGATIVE");
  assert.throws(() => schedulePlanPrice([], { ...base, amountMinor: 1.5, validFrom: D("2027-01-01Z") }));
  assert.equal(code(() => schedulePlanPrice([], { ...base, currency: "egp", amountMinor: 1, validFrom: D("2027-01-01Z") })), "PRICE_CURRENCY_MISMATCH");
});
test("a scheduled future version closes the open predecessor at its own start; history is not edited", () => {
  const r = schedulePlanPrice([row()], { ...base, amountMinor: 119_900, validFrom: D("2027-03-01T00:00:00Z"), actorId: "u", reason: "annual review" });
  assert.equal(r.kind, "created"); if (r.kind !== "created") return;
  assert.equal(r.close!.validTo!.toISOString(), "2027-03-01T00:00:00.000Z"); assert.equal(r.open.validTo, null); assert.equal(r.open.reason, "annual review");
  const all = [r.close!, r.open]; assert.deepEqual(validatePriceSchedule(all), []);
  assert.equal(resolveScopedPrice(all, { ...base, at: D("2027-02-28T23:59:59Z") })!.amountMinor, 99_900);
  assert.equal(resolveScopedPrice(all, { ...base, at: D("2027-03-01T00:00:00Z") })!.amountMinor, 119_900, "boundary instant belongs to the new version [from, to)");
});
test("replay: an identical write is a no-op (retry safe); the same start with another amount is an overlap", () => {
  const rows = [row()];
  const again = schedulePlanPrice(rows, { ...base, amountMinor: 99_900, validFrom: D("2026-01-01T00:00:00Z") }); assert.equal(again.kind, "replay");
  assert.equal(code(() => schedulePlanPrice(rows, { ...base, amountMinor: 100_000, validFrom: D("2026-01-01T00:00:00Z") })), "PRICE_OVERLAP");
});
test("negative: overlapping a bounded earlier row, or starting before an existing row without an end, is refused", () => {
  const rows = [row({ validTo: D("2026-06-01T00:00:00Z") }), row({ validFrom: D("2026-06-01T00:00:00Z"), amountMinor: 120_000 })];
  assert.equal(code(() => schedulePlanPrice(rows, { ...base, amountMinor: 1, validFrom: D("2026-03-01T00:00:00Z"), validTo: D("2026-09-01T00:00:00Z") })), "PRICE_OVERLAP");
  assert.equal(code(() => schedulePlanPrice(rows, { ...base, amountMinor: 1, validFrom: D("2025-12-01T00:00:00Z") })), "PRICE_OVERLAP", "open-ended insert would swallow the later rows");
});
test("a later scheduled row is never silently closed: a version between current and scheduled needs validTo and must fit the gap", () => {
  const rows = [row({ validTo: D("2026-06-01T00:00:00Z") }), row({ validFrom: D("2026-09-01T00:00:00Z"), amountMinor: 130_000 })]; // gap Jun..Sep
  const fit = schedulePlanPrice(rows, { ...base, amountMinor: 110_000, validFrom: D("2026-06-01T00:00:00Z"), validTo: D("2026-09-01T00:00:00Z") });
  assert.equal(fit.kind, "created"); assert.deepEqual(validatePriceSchedule([...rows, (fit as { open: ScopedPlanPrice }).open]), []);
  assert.equal(code(() => schedulePlanPrice(rows, { ...base, amountMinor: 110_000, validFrom: D("2026-06-01T00:00:00Z"), validTo: D("2026-10-01T00:00:00Z") })), "PRICE_OVERLAP");
  const open = [row(), row({ validFrom: D("2027-01-01T00:00:00Z"), amountMinor: 130_000, validTo: null })];
  assert.equal(code(() => schedulePlanPrice(open, { ...base, amountMinor: 5, validFrom: D("2026-06-01T00:00:00Z") })), "PRICE_OVERLAP");
});
test("a gap is allowed: resolution inside a gap is null, never zero", () => {
  const rows = [row({ validTo: D("2026-06-01T00:00:00Z") }), row({ validFrom: D("2026-09-01T00:00:00Z") })];
  assert.equal(resolveScopedPrice(rows, { ...base, at: D("2026-07-01T00:00:00Z") }), null);
  assert.equal(resolveScopedPrice([], { ...base, at: D("2026-07-01T00:00:00Z") }), null);
});
test("one currency per segment; other markets and tenants are separate segments", () => {
  assert.equal(code(() => schedulePlanPrice([row()], { ...base, currency: "USD", amountMinor: 1, validFrom: D("2027-01-01T00:00:00Z") })), "PRICE_CURRENCY_MISMATCH");
  const other = schedulePlanPrice([row()], { ...base, marketCode: "AE", currency: "AED", amountMinor: 1, validFrom: D("2026-01-01T00:00:00Z") }); assert.equal(other.kind, "created");
  const tenant = schedulePlanPrice([row()], { ...base, tenantId: "t1", amountMinor: 80_000, validFrom: D("2026-01-01T00:00:00Z") }); assert.equal(tenant.kind, "created"); assert.equal((tenant as { close: unknown }).close, null);
});
test("scope: tenant+cohort beats tenant beats cohort beats market-wide; foreign tenant and cohort rows never match", () => {
  const rows = [row({ amountMinor: 100 }), row({ cohort: "founding", amountMinor: 90 }), row({ tenantId: "t1", amountMinor: 80 }), row({ tenantId: "t1", cohort: "founding", amountMinor: 70 }), row({ tenantId: "t2", amountMinor: 1 })];
  const at = D("2026-07-01T00:00:00Z"); const p = (q: object) => resolveScopedPrice(rows, { ...base, at, ...q })!.amountMinor;
  assert.equal(p({}), 100); assert.equal(p({ cohort: "founding" }), 90); assert.equal(p({ tenantId: "t1" }), 80); assert.equal(p({ tenantId: "t1", cohort: "founding" }), 70);
  assert.equal(p({ tenantId: "t3", cohort: "other" }), 100, "another tenant never sees t1 or t2 prices");
});
test("determinism: resolution does not depend on row order; corrupt overlapping data throws PRICE_AMBIGUOUS instead of guessing", () => {
  const a = row({ amountMinor: 1, validTo: D("2026-06-01T00:00:00Z") }), b = row({ amountMinor: 2, validFrom: D("2026-06-01T00:00:00Z") });
  for (const rows of [[a, b], [b, a]]) assert.equal(resolveScopedPrice(rows, { ...base, at: D("2026-06-01T00:00:00Z") })!.amountMinor, 2);
  const x = row({ amountMinor: 1 }), y = row({ amountMinor: 2, validFrom: D("2026-03-01T00:00:00Z") });
  assert.equal(code(() => resolveScopedPrice([x, y], { ...base, at: D("2026-04-01T00:00:00Z") })), "PRICE_AMBIGUOUS");
  assert.ok(validatePriceSchedule([x, y]).some((v) => v.code === "PRICE_OVERLAP"));
});
test("validatePriceSchedule reports invalid ranges, overlaps and mixed currencies", () => {
  const v = validatePriceSchedule([row({ validTo: D("2025-01-01T00:00:00Z") }), row({ currency: "USD", validFrom: D("2026-02-01T00:00:00Z") }), row({ validFrom: D("2026-03-01T00:00:00Z") })]);
  assert.ok(v.some((x) => x.code === "PRICE_RANGE_INVALID")); assert.ok(v.some((x) => x.code === "PRICE_OVERLAP")); assert.ok(v.some((x) => x.code === "PRICE_CURRENCY_MISMATCH"));
  assert.equal(rangesOverlap({ validFrom: D("2026-01-01Z"), validTo: D("2026-02-01Z") }, { validFrom: D("2026-02-01Z"), validTo: null }), false, "touching ranges do not overlap");
});
test("concurrency/race model: two writers on the same snapshot both succeed alone, but the second is refused once the first is applied (DB lock + exclusion is the second line)", () => {
  const snap = [row()]; const w1 = schedulePlanPrice(snap, { ...base, amountMinor: 110_000, validFrom: D("2027-01-01T00:00:00Z") }); const w2 = schedulePlanPrice(snap, { ...base, amountMinor: 120_000, validFrom: D("2027-01-01T00:00:00Z") });
  assert.equal(w1.kind, "created"); assert.equal(w2.kind, "created");
  const after = [(w1 as { close: ScopedPlanPrice }).close, (w1 as { open: ScopedPlanPrice }).open];
  assert.equal(code(() => schedulePlanPrice(after, { ...base, amountMinor: 120_000, validFrom: D("2027-01-01T00:00:00Z") })), "PRICE_OVERLAP");
  assert.equal(schedulePlanPrice(after, { ...base, amountMinor: 110_000, validFrom: D("2027-01-01T00:00:00Z") }).kind, "replay");
  const both = [...after, (w2 as { open: ScopedPlanPrice }).open]; assert.ok(validatePriceSchedule(both).length > 0, "the invariant check catches a lost race in stored data");
});
test("timezone: a date-only boundary is the start of the day in the market zone, DST-safe", () => {
  assert.equal(startOfLocalDay("2027-01-01", "UTC").toISOString(), "2027-01-01T00:00:00.000Z");
  assert.equal(startOfLocalDay("2027-01-01", "Africa/Cairo").toISOString(), "2026-12-31T22:00:00.000Z", "Cairo winter UTC+2");
  assert.equal(startOfLocalDay("2027-07-01", "Africa/Cairo").toISOString(), "2027-06-30T21:00:00.000Z", "Cairo summer UTC+3 (DST)");
  assert.equal(startOfLocalDay("2027-03-14", "America/New_York").toISOString(), "2027-03-14T05:00:00.000Z", "DST starts at 02:00, midnight still EST");
  assert.equal(startOfLocalDay("2027-03-15", "America/New_York").toISOString(), "2027-03-15T04:00:00.000Z");
  assert.equal(startOfLocalDay("2027-01-01", "Asia/Dubai").toISOString(), "2026-12-31T20:00:00.000Z");
  assert.equal(code(() => startOfLocalDay("2027-02-30", "UTC")), "PRICE_VALID_FROM_REQUIRED"); assert.equal(code(() => startOfLocalDay("01/01/2027", "UTC")), "PRICE_VALID_FROM_REQUIRED");
  const r = schedulePlanPrice([row()], { ...base, amountMinor: 120_000, validFrom: startOfLocalDay("2027-01-01", "Africa/Cairo"), timezone: "Africa/Cairo" });
  assert.equal(resolveScopedPrice([(r as { close: ScopedPlanPrice }).close, (r as { open: ScopedPlanPrice }).open], { ...base, at: D("2026-12-31T21:59:59Z") })!.amountMinor, 99_900);
});
test("existing rows are never mutated by scheduling (history preserved)", () => {
  const rows = [row()]; const snap = JSON.stringify(rows); schedulePlanPrice(rows, { ...base, amountMinor: 1, validFrom: D("2027-01-01T00:00:00Z") }); assert.equal(JSON.stringify(rows), snap);
});
