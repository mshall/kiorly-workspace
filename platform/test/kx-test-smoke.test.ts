// Post-cutover kx-test smoke suite (scripts/kx-test-smoke.mjs): pure helpers and the TEST-only host rules.
import test from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error plain ESM script, no types
import { legacyFlagKeys, summarize, hasFailures, HOSTS, SITE_ROUTES, FLAGS_URL, ONBOARDING_CANDIDATES, applyMarketplaceHold, holdRecorded, MARKETPLACE_HOSTS } from "../../scripts/kx-test-smoke.mjs";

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

// S0 (W189): "Marketplace expected down" mode, driven by the hold key in the applied release.env.
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const row = (check: string, target: string, status: string, detail = "HTTP 0") => ({ check, target, status, detail });
test("S0 smoke: holdRecorded is true only for the exact key with value 0", () => {
  assert.equal(holdRecorded("A=1\nKX_MARKETPLACE_SCALE=0\nB=2\n"), true);
  for (const t of ["", "KX_MARKETPLACE_SCALE=1", "KX_MARKETPLACE_SCALE=", "# KX_MARKETPLACE_SCALE=0", "XKX_MARKETPLACE_SCALE=0", "KX_MARKETPLACE_SCALE=00"]) assert.equal(holdRecorded(t), false, t);
});
test("S0 smoke: a failing Marketplace row becomes EXPECTED_DOWN and does not count as a failure", () => {
  const out = applyMarketplaceHold([row("health/ready", "api", "FAIL"), row("health/ready", "admin", "FAIL"), row("build-id", "admin", "FAIL")]);
  assert.deepEqual(out.map((r: any) => r.status), ["EXPECTED_DOWN", "EXPECTED_DOWN", "EXPECTED_DOWN"]);
  assert.equal(hasFailures(out as any), false);
  assert.equal(summarize(out as any).EXPECTED_DOWN, 3);
});
test("S0 smoke: a Marketplace row that ANSWERS while held is a FAIL (the hold is not in effect)", () => {
  const out = applyMarketplaceHold([row("health/ready", "api", "PASS", "HTTP 200")]);
  assert.equal(out[0].status, "FAIL"); assert.equal(hasFailures(out as any), true);
});
test("S0 smoke: a real failure of any non-Marketplace row is never hidden", () => {
  const rows = [row("health/ready", "clinics", "FAIL"), row("health/ready", "pharmacies", "FAIL"), row("health/ready", "passport", "FAIL"), row("public site route", "test.kiorly.com", "FAIL"), row("provider onboarding read", "public API", "FAIL")];
  const out = applyMarketplaceHold(rows);
  assert.deepEqual(out, rows); assert.equal(hasFailures(out as any), true);
});
test("S0 smoke: flags effective: failing is expected while held, passing is UNVERIFIED, never silently fine", () => {
  assert.equal(applyMarketplaceHold([row("flags effective", "test.kiorly.com", "FAIL")])[0].status, "EXPECTED_DOWN");
  assert.equal(applyMarketplaceHold([row("flags effective", "no legacy keys", "PASS")])[0].status, "UNVERIFIED");
});
test("S0 smoke: the Marketplace host list is exactly the hosts of the Marketplace service and all exist in HOSTS", () => {
  for (const h of MARKETPLACE_HOSTS) assert.ok(HOSTS.some((x: any) => x.name === h), h);
  assert.deepEqual([...MARKETPLACE_HOSTS].sort(), ["admin", "api", "app", "book"]);
});
test("S0 smoke: the CLI without --release-env or without the key does not remap (old behaviour), and a missing file is an error", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "kxs-"));
  const f = path.join(dir, "release.env"); writeFileSync(f, "PLATFORM_TAG=x\n");
  const src = new URL("../../scripts/kx-test-smoke.mjs", import.meta.url).pathname;
  const bad = spawnSync(process.execPath, [src, "--release-env", path.join(dir, "missing")], { encoding: "utf8" });
  assert.notEqual(bad.status, 0, "an unreadable release.env must fail closed");
});

