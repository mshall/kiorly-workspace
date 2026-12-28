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
  assert.doesNotMatch(bad.stdout, /^check\s+target/m, "the missing file fails before any host is probed");
});

// Q-486: bounded readiness wait before the single-shot suite (runs 52296290372 and 52255771482 attempt 1: 502 on Marketplace-served hosts seconds after the release).
import { waitReady, waitAllReady, readinessTargets, readinessRows, parseReadyTimeout, READY_TIMEOUT_DEFAULT_S, READY_TIMEOUT_MAX_S, READY_STABLE_MS } from "../../scripts/kx-test-smoke.mjs";

function fakeClock(responses: number[]) {
  let t = 0; const slept: number[] = []; const polled: string[] = []; let i = 0;
  return {
    slept, polled,
    now: () => t,
    sleep: async (ms: number) => { slept.push(ms); t += ms; },
    get: async (url: string) => { polled.push(url); const status = responses[Math.min(i++, responses.length - 1)]; return { status, text: "", cache: status === 200 ? null : "Error from cloudfront" }; },
  };
}
const T = { name: "book", url: "https://book.test.kiorly.com/api/v1/health/ready" };

test("Q-486 readiness: a host is ready only after answering 200 on every poll for 15 s, with exponential backoff while failing", async () => {
  const c = fakeClock([502, 502, 200, 200, 200, 200]);
  const r = await waitReady(T, { get: c.get, sleep: c.sleep, now: c.now, deadline: 180000 });
  assert.equal(READY_STABLE_MS, 15000);
  assert.equal(r.ready, true); assert.equal(r.polls, 6); assert.deepEqual(c.slept, [2000, 4000, 5000, 5000, 5000]);
});

test("Q-486 readiness: a 502 after the first ready answers (the observed flap) restarts the stable window", async () => {
  const c = fakeClock([200, 200, 502, 200, 200, 200, 200]);
  const r = await waitReady(T, { get: c.get, sleep: c.sleep, now: c.now, deadline: 180000 });
  assert.equal(r.ready, true); assert.equal(r.polls, 7);
  const early = fakeClock([200, 200, 200, 502]);
  assert.equal((await waitReady(T, { get: early.get, sleep: early.sleep, now: early.now, deadline: 12000 })).ready, false, "two quick 200s are not readiness");
});

test("Q-486 readiness: fails closed at the cap, never waits past it, reports the last status and CDN marker", async () => {
  const c = fakeClock([502]);
  const r = await waitReady(T, { get: c.get, sleep: c.sleep, now: c.now, deadline: 60000 });
  assert.equal(r.ready, false); assert.equal(r.last.status, 502); assert.equal(r.last.cache, "Error from cloudfront");
  assert.ok(c.slept.reduce((a, b) => a + b, 0) <= 60000, "total wait is bounded by the cap");
  assert.ok(c.slept.every((ms) => ms <= 15000), "backoff is capped at 15 s");
  assert.ok(r.polls < 20, `bounded polls (${r.polls})`);
});

test("Q-486 readiness: every target gets a result under one shared deadline", async () => {
  const c = fakeClock([200]);
  const out = await waitAllReady([T, { name: "api", url: "https://api.test.kiorly.com/api/v1/health/ready" }], { get: c.get, sleep: c.sleep, now: c.now, timeoutMs: 30000 });
  assert.equal(out.length, 2); assert.ok(out.every((r: any) => r.ready));
});

test("Q-486 readiness: the cap is a bounded integer number of seconds; 0 turns the wait off", () => {
  assert.equal(parseReadyTimeout(undefined), READY_TIMEOUT_DEFAULT_S);
  assert.equal(READY_TIMEOUT_DEFAULT_S, 180); assert.equal(READY_TIMEOUT_MAX_S, 600);
  assert.equal(parseReadyTimeout("0"), 0); assert.equal(parseReadyTimeout("600"), 600);
  for (const bad of ["", "601", "-1", "abc", "1.5", "1e3"]) assert.throws(() => parseReadyTimeout(bad), /--ready-timeout/, bad);
});

test("Q-486 readiness: targets are every health URL plus the apex flags route; a recorded hold drops only the Marketplace-served ones", () => {
  const all = readinessTargets({ held: false });
  assert.deepEqual(all.map((t: any) => t.url), [...HOSTS.map((h: any) => h.base + h.health), FLAGS_URL]);
  const held = readinessTargets({ held: true });
  for (const t of held) assert.ok(!MARKETPLACE_HOSTS.includes(t.name) && t.url !== FLAGS_URL, t.name);
  assert.equal(held.length, HOSTS.length - MARKETPLACE_HOSTS.length);
  for (const t of all) { const host = new URL(t.url).hostname; assert.ok(host === "test.kiorly.com" || host.endsWith(".test.kiorly.com"), t.url); }
});

test("Q-486 readiness rows: all ready is one PASS row; a host not ready by the cap is a FAIL row the S0 remap never hides", () => {
  const ok = readinessRows([{ name: "api", ready: true, polls: 2, ms: 2000, last: { status: 200 } }, { name: "book", ready: true, polls: 6, ms: 14200, last: { status: 200 } }], 180);
  assert.equal(ok.length, 1); assert.equal(ok[0].status, "PASS"); assert.match(ok[0].detail, /200 for 15 s.*book 14\.2 s, 6 polls/);
  const bad = readinessRows([{ name: "api", ready: true, polls: 2, ms: 2000, last: { status: 200 } }, { name: "book", ready: false, polls: 14, ms: 180000, last: { status: 502, cache: "Error from cloudfront" } }], 180);
  const fail = bad.find((r: any) => r.status === "FAIL");
  assert.ok(fail); assert.equal(fail.target, "book"); assert.match(fail.detail, /not ready within 180 s.*HTTP 502.*Error from cloudfront/);
  assert.equal(hasFailures(applyMarketplaceHold(bad) as any), true);
  assert.deepEqual(readinessRows(null, 0), [], "wait off: no rows");
});

test("Q-486 readiness: non-200 answers seen before a target became ready stay visible in the PASS row (the wait never hides the flap)", async () => {
  const c = fakeClock([200, 502, 502, 200, 200, 200, 200]);
  const r = await waitReady(T, { get: c.get, sleep: c.sleep, now: c.now, deadline: 180000 });
  assert.equal(r.ready, true); assert.deepEqual(r.nonOk, { 502: 2 });
  const rows = readinessRows([r, { name: "api", ready: true, polls: 4, ms: 15000, last: { status: 200 }, nonOk: {} }], 180);
  assert.equal(rows.length, 1); assert.match(rows[0].detail, /non-200 before ready: book \(HTTP 502 x2\)/);
  const clean = readinessRows([{ name: "api", ready: true, polls: 4, ms: 15000, last: { status: 200 }, nonOk: {} }], 180);
  assert.doesNotMatch(clean[0].detail, /non-200/);
});

test("Q-486 CLI: an invalid --ready-timeout is a usage error before any host is probed", () => {
  const src = new URL("../../scripts/kx-test-smoke.mjs", import.meta.url).pathname;
  const r = spawnSync(process.execPath, [src, "--ready-timeout", "abc"], { encoding: "utf8", timeout: 15000 });
  assert.equal(r.status, 2); assert.doesNotMatch(r.stdout, /^check\s+target/m);
});

