// Post-cutover kx-test smoke suite (scripts/kx-test-smoke.mjs): pure helpers and the TEST-only host rules.
import test from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error plain ESM script, no types
import { legacyFlagKeys, summarize, hasFailures, HOSTS, SITE_ROUTES, FLAGS_URL, ONBOARDING_CANDIDATES } from "../../scripts/kx-test-smoke.mjs";

test("smoke: legacy flag keys are detected — kiorly.* passes, kiorex.* fails", () => {
  assert.deepEqual(legacyFlagKeys({ "kiorly.marketplace": {}, "kiorly.pay_deposits": {} }), []);
  assert.deepEqual(legacyFlagKeys({ "kiorly.marketplace": {}, "kiorex.listing": {}, "clinic.kiorex_listing": {} }), ["kiorex.listing", "clinic.kiorex_listing"]);
  assert.deepEqual(legacyFlagKeys(undefined), []);
});

test("smoke: only hard FAIL fails the run; UNVERIFIED is reported, not failed", () => {
  const rows = [{ status: "PASS" }, { status: "UNVERIFIED" }, { status: "SKIP" }];
  assert.equal(hasFailures(rows), false);
  assert.equal(hasFailures([...rows, { status: "FAIL" }]), true);
  assert.deepEqual(summarize([...rows, { status: "FAIL" }, { status: "PASS" }]), { PASS: 2, FAIL: 1, UNVERIFIED: 1, SKIP: 1 });
});

test("smoke: every target is an AWS TEST host — never production or pilot", () => {
  const urls = [...HOSTS.map((h: any) => h.base + h.health), ...HOSTS.filter((h: any) => h.buildId).map((h: any) => h.base + h.buildId), ...SITE_ROUTES, FLAGS_URL, ...ONBOARDING_CANDIDATES];
  for (const u of urls) { const host = new URL(u).hostname; assert.ok(host === "test.kiorly.com" || host.endsWith(".test.kiorly.com"), `${u} is not an AWS TEST host`); }
  assert.ok(HOSTS.length >= 10, "all TEST hosts are probed");
});
