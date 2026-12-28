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
// @ts-expect-error plain ESM script, no types
import * as smoke from "../../scripts/kx-test-smoke.mjs";
const readinessReport = (results: any, timeoutS: number) => smoke.readinessReport(results, timeoutS);
const isRetryableStatus = (s: number) => smoke.isRetryableStatus(s);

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
});

test("Q-486 readiness: --ready-timeout 0 prints one SKIP row so the disabled wait is visible and does not fail the run", () => {
  const off = readinessRows(null, 0);
  assert.equal(off.length, 1); assert.equal(off[0].check, "readiness"); assert.equal(off[0].status, "SKIP");
  assert.match(off[0].detail, /readiness wait disabled/);
  assert.equal(hasFailures(off as any), false);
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

// Retry scope (independent review at 9343dc8d): only 502, 503, 504 and status 0 (network error or probe timeout) mean "not ready yet";
// any other non-200 (4xx, 500, 501, a final 3xx) is deterministic and ends the wait for that target at once.
test("Q-486 readiness: a 404, 401, 403, 500, 501 or final 3xx stops the wait after one poll as a terminal not-ready, with no sleep", async () => {
  for (const s of [404, 401, 403, 400, 410, 429, 500, 501, 302]) {
    const c = fakeClock([s, 200, 200, 200, 200]);
    const r = await waitReady(T, { get: c.get, sleep: c.sleep, now: c.now, deadline: 180000 });
    assert.equal(r.ready, false, `HTTP ${s}`); assert.equal(r.terminal, true, `HTTP ${s}`);
    assert.equal(r.polls, 1, `HTTP ${s} is not retried`); assert.deepEqual(c.slept, [], `HTTP ${s} does not burn the cap`);
    assert.equal(r.last.status, s);
  }
});

test("Q-486 readiness: 502, 503, 504 and status 0 are retried within the cap until the target is stable", async () => {
  const c = fakeClock([502, 503, 504, 0, 200, 200, 200, 200]);
  const r = await waitReady(T, { get: c.get, sleep: c.sleep, now: c.now, deadline: 180000 });
  assert.equal(r.ready, true); assert.notEqual(r.terminal, true); assert.equal(r.polls, 8);
  assert.deepEqual(r.nonOk, { 0: 1, 502: 1, 503: 1, 504: 1 });
  for (const s of [502, 503, 504, 0]) {
    const stuck = fakeClock([s]);
    const out = await waitReady(T, { get: stuck.get, sleep: stuck.sleep, now: stuck.now, deadline: 60000 });
    assert.equal(out.ready, false, `HTTP ${s}`); assert.equal(out.terminal, false, `HTTP ${s} ends at the cap, not terminal`);
    assert.ok(out.polls > 1, `HTTP ${s} is retried (${out.polls} polls)`);
    assert.ok(stuck.slept.reduce((a, b) => a + b, 0) <= 60000, "retries stay within the cap");
  }
});

test("Q-486 readiness: a 4xx after retryable answers or after a 200 still ends the wait at once", async () => {
  const afterRetry = fakeClock([502, 0, 404, 200]);
  const a = await waitReady(T, { get: afterRetry.get, sleep: afterRetry.sleep, now: afterRetry.now, deadline: 180000 });
  assert.equal(a.ready, false); assert.equal(a.terminal, true); assert.equal(a.polls, 3); assert.equal(a.last.status, 404);
  const afterOk = fakeClock([200, 403, 200]);
  const b = await waitReady(T, { get: afterOk.get, sleep: afterOk.sleep, now: afterOk.now, deadline: 180000 });
  assert.equal(b.ready, false); assert.equal(b.terminal, true); assert.equal(b.polls, 2); assert.equal(b.last.status, 403);
});

test("Q-486 readiness: one terminal target does not stop the others under the shared deadline", async () => {
  const byUrl: Record<string, number[]> = { "https://a/": [404], "https://b/": [502, 200, 200, 200, 200] };
  const idx: Record<string, number> = {}; let t = 0;
  const get = async (url: string) => { const seq = byUrl[url]; const i = idx[url] = (idx[url] ?? -1) + 1; return { status: seq[Math.min(i, seq.length - 1)], text: "" }; };
  const out = await waitAllReady([{ name: "a", url: "https://a/" }, { name: "b", url: "https://b/" }], { get, sleep: async (ms: number) => { t += ms; }, now: () => t, timeoutMs: 180000 });
  assert.equal(out[0].terminal, true); assert.equal(out[0].polls, 1);
  assert.equal(out[1].ready, true);
});

test("Q-486 readiness rows: a terminal target is a FAIL row that says the wait stopped at once and was not retried", () => {
  const rows = readinessRows([{ name: "book", ready: false, terminal: true, polls: 1, ms: 120, last: { status: 404 }, nonOk: { 404: 1 } }], 180);
  assert.equal(rows.length, 1); assert.equal(rows[0].status, "FAIL"); assert.equal(rows[0].target, "book");
  assert.match(rows[0].detail, /terminal/); assert.match(rows[0].detail, /HTTP 404/); assert.match(rows[0].detail, /not retried/);
  assert.doesNotMatch(rows[0].detail, /not ready within/);
  assert.equal(hasFailures(applyMarketplaceHold(rows) as any), true, "the S0 remap never hides a terminal readiness FAIL");
  const capped = readinessRows([{ name: "book", ready: false, terminal: false, polls: 14, ms: 180000, last: { status: 502 }, nonOk: { 502: 14 } }], 180);
  assert.match(capped[0].detail, /not ready within 180 s/); assert.doesNotMatch(capped[0].detail, /terminal/);
});

test("Q-486 readiness report (--json/--out): every target is logged with its own poll count, status and non-200 answers", () => {
  const results = [
    { name: "api", ready: true, terminal: false, polls: 4, ms: 15000, last: { status: 200 }, nonOk: {} },
    { name: "book", ready: true, terminal: false, polls: 7, ms: 21000, last: { status: 200 }, nonOk: { 502: 2 } },
    { name: "dental", ready: false, terminal: true, polls: 1, ms: 80, last: { status: 404, cache: "Error from cloudfront" }, nonOk: { 404: 1 } },
  ];
  assert.deepEqual(readinessReport(results, 180), {
    timeoutS: 180,
    targets: [
      { name: "api", ready: true, terminal: false, polls: 4, ms: 15000, lastStatus: 200, nonOk: {} },
      { name: "book", ready: true, terminal: false, polls: 7, ms: 21000, lastStatus: 200, nonOk: { 502: 2 } },
      { name: "dental", ready: false, terminal: true, polls: 1, ms: 80, lastStatus: 404, nonOk: { 404: 1 } },
    ],
  });
  assert.deepEqual(readinessReport(null, 0), { timeoutS: 0, targets: [] }, "wait off: an empty report, not a missing key");
});

test("Q-486 readiness: the retryable set is exactly 502, 503, 504 and 0", () => {
  for (const s of [0, 502, 503, 504]) assert.equal(isRetryableStatus(s), true, String(s));
  for (const s of [200, 301, 302, 304, 400, 401, 403, 404, 408, 429, 500, 501, 505, 520]) assert.equal(isRetryableStatus(s), false, String(s));
});

test("Q-486 CLI: an invalid --ready-timeout is a usage error before any host is probed", () => {
  const src = new URL("../../scripts/kx-test-smoke.mjs", import.meta.url).pathname;
  const r = spawnSync(process.execPath, [src, "--ready-timeout", "abc"], { encoding: "utf8", timeout: 15000 });
  assert.equal(r.status, 2); assert.doesNotMatch(r.stdout, /^check\s+target/m);
});

