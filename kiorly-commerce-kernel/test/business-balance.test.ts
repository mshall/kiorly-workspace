// V8 Business Balance pure rules: eligible lots -> usable balance, shortfall and top-up quote.
// Fixtures only; no provider, database or clinical data. All amounts are EGP minor units (2 decimals).
import { test } from "node:test";
import assert from "node:assert/strict";
import { businessBalanceAffordability, MoneyError, type BusinessBalanceLot } from "../src/index.ts";

const AT = new Date("2026-12-16T00:00:00Z");
const SCOPE = { currency: "EGP", sellerEntityId: "seller-eg", country: "EG", at: AT } as const;
const paid = (id: string, remainingMinor: number, extra: Partial<BusinessBalanceLot> = {}): BusinessBalanceLot => ({
  id, currency: "EGP", creditClass: "PAID", remainingMinor, sellerEntityId: "seller-eg", country: "EG", ...extra,
});
const promo = (id: string, remainingMinor: number, extra: Partial<BusinessBalanceLot> = {}): BusinessBalanceLot => ({
  id, currency: "EGP", creditClass: "PROMOTIONAL", remainingMinor, sellerEntityId: "seller-eg", country: "EG", ...extra,
});

test("T01: 2500 paid + 250 eligible promo gives exact Solo/Team/Business previews", () => {
  const lots = [paid("paid", 250000), promo("promo", 25000, { eligibleProducts: ["clinic-solo", "clinic-team", "clinic-business"] })];
  const solo = businessBalanceAffordability({ ...SCOPE, payableMinor: 69900, product: "clinic-solo", lots });
  assert.equal(solo.usableBalanceMinor, 275000);
  assert.equal(solo.shortfallMinor, 0);
  assert.equal(solo.remainingAfterPurchaseMinor, 205100);
  const team = businessBalanceAffordability({ ...SCOPE, payableMinor: 159900, product: "clinic-team", lots });
  assert.equal(team.remainingAfterPurchaseMinor, 115100);
  assert.equal(team.shortfallMinor, 0);
  const business = businessBalanceAffordability({ ...SCOPE, payableMinor: 299900, product: "clinic-business", lots });
  assert.equal(business.shortfallMinor, 24900); // 249 EGP gap
  assert.equal(business.funding?.requiredCreditMinor, 24900);
});

test("T01: ineligible promo for Business makes the gap 499 EGP", () => {
  const lots = [paid("paid", 250000), promo("promo", 25000, { eligibleProducts: ["clinic-solo", "clinic-team"] })];
  const r = businessBalanceAffordability({ ...SCOPE, payableMinor: 299900, product: "clinic-business", lots });
  assert.equal(r.usableBalanceMinor, 250000);
  assert.equal(r.shortfallMinor, 49900);
  const ineligible = r.lots.find((l) => l.lotId === "promo");
  assert.equal(ineligible?.reason, "PRODUCT_INELIGIBLE");
  assert.equal(ineligible?.usableMinor, 0);
});

test("T05: reservations are earmarks; other-purpose holds are excluded and own reservation is counted once", () => {
  const reserved = [paid("paid", 200000, { reservedForOtherMinor: 159900 })];
  const unrelated = businessBalanceAffordability({ ...SCOPE, payableMinor: 40200, product: "clinic-team", lots: reserved });
  assert.equal(unrelated.usableBalanceMinor, 40100); // 2000 - 1599 = 401 EGP
  assert.equal(unrelated.shortfallMinor, 100); // 402 needs one EGP more
  const own = [paid("paid", 200000, { reservedForThisInvoiceMinor: 159900 })];
  const purchase = businessBalanceAffordability({ ...SCOPE, payableMinor: 159900, product: "clinic-team", lots: own });
  assert.equal(purchase.usableBalanceMinor, 200000);
  assert.equal(purchase.applicableBalanceMinor, 159900);
  assert.equal(purchase.remainingAfterPurchaseMinor, 40100);
  assert.equal(purchase.shortfallMinor, 0);
  assert.equal(purchase.lots[0]?.reservedThisInvoiceMinor, 159900);
});

test("scope: currency, legal entity, country, product and expiry exclude a lot with a named reason", () => {
  const cases: Array<[string, BusinessBalanceLot, string]> = [
    ["currency", paid("c", 100000, { currency: "USD" }), "CURRENCY_MISMATCH"],
    ["entity", paid("e", 100000, { sellerEntityId: "seller-other" }), "ENTITY_MISMATCH"],
    ["country", paid("co", 100000, { country: "AE" }), "COUNTRY_MISMATCH"],
    ["product", paid("p", 100000, { eligibleProducts: ["other-product"] }), "PRODUCT_INELIGIBLE"],
    ["expired", paid("x", 100000, { expiresAt: new Date("2026-12-15T23:59:59Z") }), "EXPIRED"],
    ["service", paid("s", 100000, { expiresAt: new Date("2027-01-01T00:00:00Z") }), "EXPIRES_BEFORE_SERVICE"],
  ];
  for (const [, lot, reason] of cases) {
    const r = businessBalanceAffordability({ ...SCOPE, payableMinor: 69900, product: "clinic-solo", lots: [lot], serviceEndsAt: new Date("2027-01-15T00:00:00Z") });
    assert.equal(r.usableBalanceMinor, 0, reason);
    assert.equal(r.shortfallMinor, 69900, reason);
    assert.equal(r.lots[0]?.reason, reason);
  }
  // expiry exactly at the clock instant is expired (fail closed)
  const atExpiry = businessBalanceAffordability({ ...SCOPE, payableMinor: 100, product: "clinic-solo", lots: [paid("eq", 100000, { expiresAt: AT })] });
  assert.equal(atExpiry.lots[0]?.reason, "EXPIRED");
});

test("funding quote discloses minimum, fee, net credit and excess", () => {
  const exact = businessBalanceAffordability({ ...SCOPE, payableMinor: 24900, product: "clinic-business", lots: [] });
  assert.deepEqual(exact.funding, { requiredCreditMinor: 24900, topUpCreditMinor: 24900, feeMinor: 0, totalDebitMinor: 24900, netCreditMinor: 24900, excessCreditMinor: 0, minimumApplied: false });
  const withMinimum = businessBalanceAffordability({ ...SCOPE, payableMinor: 24900, product: "clinic-business", lots: [], minimumTopUpMinor: 50000, topUpFeeMinor: 1000 });
  assert.deepEqual(withMinimum.funding, { requiredCreditMinor: 24900, topUpCreditMinor: 50000, feeMinor: 1000, totalDebitMinor: 51000, netCreditMinor: 50000, excessCreditMinor: 25100, minimumApplied: true });
});

test("multiple eligible lots sum per class; no funding quote when covered", () => {
  const r = businessBalanceAffordability({
    ...SCOPE, payableMinor: 100000, product: "clinic-solo",
    lots: [paid("a", 60000), paid("b", 30000), promo("c", 20000)],
  });
  assert.equal(r.usableBalanceMinor, 110000);
  assert.equal(r.applicableBalanceMinor, 100000);
  assert.equal(r.remainingAfterPurchaseMinor, 10000);
  assert.equal(r.shortfallMinor, 0);
  assert.equal(r.funding, undefined);
  assert.equal(r.usableByClass.PAID, 90000);
  assert.equal(r.usableByClass.PROMOTIONAL, 20000);
});

test("invalid inputs are refused, never rounded or silently ignored", () => {
  const lots = [paid("paid", 100000)];
  assert.throws(() => businessBalanceAffordability({ ...SCOPE, payableMinor: 100.4, product: "clinic-solo", lots }), (e) => e instanceof MoneyError && e.code === "NOT_MINOR_UNITS");
  assert.throws(() => businessBalanceAffordability({ ...SCOPE, payableMinor: -1, product: "clinic-solo", lots }), (e) => e instanceof MoneyError && e.code === "NEGATIVE");
  assert.throws(() => businessBalanceAffordability({ ...SCOPE, currency: "ZZZ", payableMinor: 100, product: "clinic-solo", lots }), (e) => e instanceof MoneyError && e.code === "UNSUPPORTED_CURRENCY");
  assert.throws(() => businessBalanceAffordability({ ...SCOPE, payableMinor: 100, product: "clinic-solo", lots: [paid("dup", 100), paid("dup", 100)] }), (e) => e instanceof MoneyError && e.code === "DUPLICATE_LOT");
  assert.throws(() => businessBalanceAffordability({ ...SCOPE, payableMinor: 100, product: "clinic-solo", lots: [paid("bad", 100, { reservedForOtherMinor: 101 })] }), (e) => e instanceof MoneyError && e.code === "BAD_RESERVATION");
  assert.throws(() => businessBalanceAffordability({ ...SCOPE, payableMinor: 100, product: "clinic-solo", lots: [paid("neg", -1)] }), (e) => e instanceof MoneyError && e.code === "NEGATIVE");
});
