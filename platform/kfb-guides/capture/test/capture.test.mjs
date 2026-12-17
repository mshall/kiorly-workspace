import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, existsSync, cpSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { loadFixture, validateFixture, authContextFromFixture, writeSeed } from "../src/fixture.mjs";
import { runScenario, assertAllowedHost } from "../src/harness.mjs";
import { startDemoServer } from "../demo/server.mjs";
import { validateManifest, validateBundle } from "../../src/validate.mjs";
import { deliverGuide, signatureFor } from "../../delivery/filter.ts";
import { bundleReader, mergeRecords } from "../src/manifest.mjs";
import { computeSourceHashes, hashesFor, detectDrift, markInvalidated } from "../src/drift.mjs";
import { cmdCapture, cmdCompare, cmdApprove, cmdPublish, cmdRollback, cmdInspect, cmdDrift, loadConfig } from "../src/cli.mjs";
import { decode, regionStats, diffRatio } from "../src/png.mjs";
import { scanText, scanPng } from "../src/privacy.mjs";
import { encodePng, solid, patterned } from "./pngutil.mjs";
import { detectTools, runNative, maestroFlow, ingestNativeShot } from "../native/runner.mjs";
import { matrix, guide } from "../../test/fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEMO = join(HERE, "..", "demo");
const tmp = () => mkdtempSync(join(tmpdir(), "kfb-cap-"));
const fx = loadFixture(join(DEMO, "fixtures", "training-org.json"));
const scenario0 = JSON.parse(readFileSync(join(DEMO, "scenarios", "reschedule.json"), "utf8"));
const BUILD = { appVersion: "1.0.0", gitSha: "0123456789abcdef0123456789abcdef01234567" };
let browser, server;
before(async () => { browser = await chromium.launch(); server = await startDemoServer(fx); });
after(async () => { await browser.close(); await server.close(); });

const sc = (over = {}, stepOver = {}) => { const s = structuredClone(scenario0); s.locales = ["en"]; s.layouts = ["desktop"]; Object.assign(s, over); s.steps = s.steps.slice(0, 1); Object.assign(s.steps[0].capture, stepOver); for (const k of Object.keys(s.steps[0].capture)) if (s.steps[0].capture[k] === undefined) delete s.steps[0].capture[k]; return s; };
const run = (s, extra = {}) => runScenario(s, { baseUrl: server.baseUrl, outDir: tmp(), fixture: fx, build: BUILD, deviceScaleFactor: 1, browser, ...extra });
const failedChecks = (r) => Object.entries(r.rejected[0].lastVerification.checks).filter(([, v]) => v === "fail").map(([k]) => k);

// ---- fixture -----------------------------------------------------------------------------------------------------------------------------------
test("fixture: the demo fixture is valid and seeds deterministically", () => {
  assert.deepEqual(validateFixture(fx), []);
  const a = writeSeed(fx, tmp()); const b = writeSeed(fx, tmp());
  assert.equal(a.fixtureHash, b.fixtureHash);
});
test("fixture: routable contacts, real-looking names, conflicts and unknown branches are rejected", () => {
  const bad = (mut) => { const f = structuredClone(fx); mut(f); return validateFixture(f).map((i) => i.code); };
  assert.ok(bad((f) => (f.users[0].email = "sara@gmail.com")).includes("routableEmail"));
  assert.ok(bad((f) => (f.users[0].phone = "+20 100 123 4567")).includes("routablePhone"));
  assert.ok(bad((f) => (f.users[0].displayName = "Sara Hassan")).includes("notSynthetic"));
  assert.ok(bad((f) => (f.organisation.name = "Cairo Clinic")).includes("notSynthetic"));
  assert.ok(bad((f) => (f.users[0].explicitDenials = ["appointments.write"])).includes("grantedAndDenied"));
  assert.ok(bad((f) => (f.users[0].branchIds = ["br-nope"])).includes("unknownBranch"));
  assert.ok(bad((f) => (f.fixedNow = "yesterday")).length > 0);
});

// ---- png + privacy -------------------------------------------------------------------------------------------------------------------------------
test("png: decode, blank detection, diff", () => {
  const a = decode(encodePng(32, 32, patterned(32, 32))); const blank = decode(encodePng(32, 32, solid(32, 32, [255, 255, 255])));
  assert.ok(regionStats(blank).dominantShare === 1 && regionStats(blank).distinct === 1);
  assert.ok(regionStats(a).distinct > 4);
  assert.equal(diffRatio(a, a), 0); assert.ok(diffRatio(a, blank) > 0.3); assert.equal(diffRatio(a, decode(encodePng(16, 16, patterned(16, 16)))), 1);
});
test("privacy: text scan catches secrets, identifiers and private URLs and allows reserved fictional values", () => {
  const kinds = (t) => scanText(t).map((x) => x.kind);
  assert.ok(kinds("token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijk").includes("secret:jwt"));
  assert.ok(kinds("AKIAABCDEFGHIJKLMNOP").includes("secret:aws-key"));
  assert.ok(kinds("password: hunter2hunter2").includes("secret:assignment"));
  assert.ok(kinds("mail me at jo@gmail.com").includes("email"));
  assert.ok(kinds("call +20 100 123 4567").includes("phone-or-number"));
  assert.ok(kinds("card 4111 1111 1111 1111").includes("card-number"));
  assert.ok(kinds("id 29001011234567").includes("national-id"));
  assert.ok(kinds("see https://admin.corp.internal/x").includes("private-url"));
  assert.ok(kinds("see http://192.168.1.5/x").includes("private-url"));
  assert.ok(kinds("see https://example.org/x").includes("external-url"));
  assert.ok(kinds("/Users/someone/file").includes("local-path"));
  assert.deepEqual(scanText("sara@training.invalid +999 555 0101 on 2026-01-15 09:00 at 10:30 http://127.0.0.1:8080/x"), []);
  assert.deepEqual(scanText("see https://help.kiorly.test/x https://docs.allowed.example.org", { allowedHosts: ["docs.allowed.example.org"] }), []);
});
test("privacy: image scan rejects metadata chunks and embedded paths", () => {
  const clean = encodePng(16, 16, patterned(16, 16));
  assert.deepEqual(scanPng(clean), []);
  const text = encodePng(16, 16, patterned(16, 16), [{ type: "tEXt", data: "Author\0/Users/someone/shot" }]);
  const kinds = scanPng(text).map((f) => f.kind);
  assert.ok(kinds.includes("png-chunk:tEXt") && kinds.includes("png-meta:local-path"));
});

// ---- harness -------------------------------------------------------------------------------------------------------------------------------------
test("harness: happy path for four locales and two layouts, RTL for ar, valid manifest, checksums match files", async () => {
  const outDir = tmp();
  const r = await runScenario(scenario0, { baseUrl: server.baseUrl, outDir, fixture: fx, build: BUILD, deviceScaleFactor: 1, browser, hooks: { resetPath: "/__kfb/reset" } });
  assert.equal(r.rejected.length, 0, JSON.stringify(r.results.filter((x) => x.result !== "PASS")));
  assert.equal(r.records.length, 16);
  assert.deepEqual(validateManifest({ schemaVersion: 1, product: "clinic", records: r.records }), []);
  for (const rec of r.records) {
    assert.equal(createHash("sha256").update(readFileSync(join(outDir, rec.file))).digest("hex"), rec.checksum);
    if (rec.locale === "ar" && rec.layout !== "text-200") assert.ok(rec.layout.endsWith("-rtl"));
    assert.ok(rec.annotations[0].bbox[2] > 0 && rec.altText.length > 0);
  }
  assert.ok(r.records.some((x) => x.locale === "fr" && x.altText.includes("rendez-vous")));
});
test("harness: the frame is deterministic (same bytes twice) and uses the fixed clock", async () => {
  const a = await run(sc()); const b = await run(sc());
  assert.equal(a.records[0].checksum, b.records[0].checksum);
});
test("harness: seeded permissions drive what is visible (lead sees the bulk control, front desk does not)", async () => {
  const lead = await run(sc({ userKey: "u-lead" }, { forbiddenControls: [], allowedControls: undefined }));
  assert.equal(lead.rejected.length, 0);
  assert.notEqual(lead.records[0].checksum, (await run(sc())).records[0].checksum);
  const leadForbidden = await run(sc({ userKey: "u-lead" }));
  assert.ok(failedChecks(leadForbidden).includes("noUnexpectedControls"));
});
test("harness rejects: console error, failed request, external request, stale overlay, blank page, unexpected control, leak, QR, missing target, missing translation", async () => {
  const cases = [
    ["console", "/index.html?fault=console", "noConsoleErrors"], ["http", "/index.html?fault=http", "noRequestErrors"], ["ext", "/index.html?fault=ext", "noRequestErrors"],
    ["overlay", "/index.html?fault=overlay", "noStaleOverlay"], ["blank", "/index.html?fault=blank", "noBlankRegion"], ["extra", "/index.html?fault=extra", "noUnexpectedControls"],
    ["leak", "/index.html?fault=leak", "privacyScan"], ["qr", "/index.html?fault=qr", "privacyScan"],
  ];
  for (const [name, path, check] of cases) {
    const r = await run(sc({ startPath: path }, name === "extra" ? { allowedControls: ["nav.appointments", "appointment.card", "appointment.reschedule-button"] } : {}));
    assert.equal(r.records.length, 0, name); assert.equal(r.rejected.length, 1, name);
    assert.ok(failedChecks(r).includes(check), `${name}: ${failedChecks(r)}`);
  }
  const missing = await run(sc({}, { targetElementId: "appointment.does-not-exist", annotations: [{ n: 1, elementId: "appointment.does-not-exist", caption: { en: "x" } }] }));
  assert.ok(failedChecks(missing).includes("targetPresent"));
  const noTr = await run(sc({}, { altText: { ar: "نص" } }));
  assert.ok(failedChecks(noTr).includes("localizedText"));
  const missingCtl = await run(sc({}, { expectedControls: ["appointment.nope"] }));
  assert.ok(failedChecks(missingCtl).includes("expectedControlsPresent"));
});
test("harness: rejected frames are written to rejected/, never to the publishable tree", async () => {
  const outDir = tmp(); const r = await runScenario(sc({ startPath: "/index.html?fault=console" }), { baseUrl: server.baseUrl, outDir, fixture: fx, build: BUILD, deviceScaleFactor: 1, browser });
  assert.ok(existsSync(join(outDir, "rejected", r.rejected[0].file))); assert.ok(!existsSync(join(outDir, r.rejected[0].file)));
});
test("harness: refuses non-local hosts and scenarios for another fixture", async () => {
  assert.throws(() => assertAllowedHost("https://app.kiorly.com"), /refuses host/);
  assert.doesNotThrow(() => assertAllowedHost("http://localhost:3000")); assert.doesNotThrow(() => assertAllowedHost("http://127.0.0.1:1")); assert.doesNotThrow(() => assertAllowedHost("http://app.test"));
  assert.doesNotThrow(() => assertAllowedHost("https://training.example.org", ["training.example.org"]));
  await assert.rejects(run(sc({ fixtureId: "fx.other" })), /needs fixture/);
  await assert.rejects(run(sc({ userKey: "u-ghost" })), /unknown user/);
  await assert.rejects(run(sc({ scenarioId: "bad" })), /scenario invalid/);
});

// ---- capture <-> delivery integration --------------------------------------------------------------------------------------------------------------
function makeBundle(dir) {
  mkdirSync(join(dir, "guides"), { recursive: true });
  writeFileSync(join(dir, "matrix.json"), JSON.stringify(matrix()));
  for (const l of ["en", "ar"]) writeFileSync(join(dir, "guides", `g.clinic.appointment-booking.reschedule.${l}.json`), JSON.stringify(guide(l)));
}
test("integration: frames captured by the harness are served by the delivery filter for the same caller, and not for a caller with different controls", async () => {
  const bundle = tmp(); makeBundle(bundle); const reader = bundleReader(bundle);
  const s = sc({ locales: ["en", "ar"] }); s.steps = structuredClone(scenario0.steps); // s01 + s02
  const r = await run(s, { bundle: reader });
  assert.equal(r.rejected.length, 0, JSON.stringify(r.results));
  const media = r.records.filter((x) => x.locale === "en");
  const rec = { ...reader.recordFor(scenario0.taskId, "en"), media };
  const user = fx.users.find((u) => u.userKey === "u-front-desk");
  const ctx = authContextFromFixture(fx, user, { locale: "en", product: "clinic", enabledDependencies: ["appointments"], workflow: { states: ["appointment-scheduled"] } });
  const d = deliverGuide(rec, ctx, { resolve: () => undefined });
  assert.equal(d.state, "ok");
  assert.ok(d.guide.steps.find((x) => x.stepId === "s01").image, "captured frame must be deliverable");
  assert.ok(d.guide.steps.find((x) => x.stepId === "s02").image.altText.length > 0);
  const lead = authContextFromFixture(fx, fx.users.find((u) => u.userKey === "u-lead"), { locale: "en", product: "clinic", enabledDependencies: ["appointments"], workflow: { states: ["appointment-scheduled"] } });
  assert.notEqual(signatureFor(rec, lead), signatureFor(rec, ctx));
  const d2 = deliverGuide(rec, lead, { resolve: () => undefined });
  assert.ok(d2.guide.steps.find((x) => x.stepId === "s01").image === null, "a frame from a caller with fewer controls is not served to one with more");
});
test("harness requires matrix rows and a guide when a bundle is used", async () => {
  const empty = tmp(); mkdirSync(empty, { recursive: true });
  await assert.rejects(run(sc(), { bundle: bundleReader(empty) }), /no matrix rows/);
});

// ---- drift ---------------------------------------------------------------------------------------------------------------------------------------
function sources() {
  const root = tmp();
  for (const [p, c] of [["ui/card.tsx", "a"], ["ui/shared.tsx", "s"], ["perm/perm.ts", "p"], ["wf/flow.ts", "w"], ["i18n/en.json", "{}"], ["i18n/ar.json", "{}"]]) { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), c); }
  const cfg = { ui: { "*": ["ui/shared.tsx"], AppointmentCard: ["ui/card.tsx"], "AppointmentCard.TimePanel": ["ui/card.tsx"] }, permission: ["perm"], workflow: ["wf"], translation: { en: ["i18n/en.json"], ar: ["i18n/ar.json"], fr: ["i18n/en.json"], es: ["i18n/en.json"] } };
  return { root, cfg };
}
test("drift: only the frames whose source changed are invalidated, with the reason", async () => {
  const { root, cfg } = sources();
  const h0 = computeSourceHashes(cfg, root);
  const r = await run(sc({ locales: ["en", "ar"] }), { sourceHashesFor: (x) => hashesFor(h0, x) });
  const recs = r.records; assert.equal(recs.length, 2);
  assert.equal(detectDrift(recs, computeSourceHashes(cfg, root)).drifted.length, 0);
  writeFileSync(join(root, "i18n/ar.json"), '{"changed":1}');
  let d = detectDrift(recs, computeSourceHashes(cfg, root));
  assert.deepEqual(d.drifted.map((x) => [x.screenshotId.split(".").at(-2), x.reasons]), [["ar", ["translation"]]]);
  writeFileSync(join(root, "ui/card.tsx"), "b"); d = detectDrift(recs, computeSourceHashes(cfg, root));
  assert.equal(d.drifted.length, 2); assert.ok(d.drifted.every((x) => x.reasons.includes("ui")));
  writeFileSync(join(root, "perm/perm.ts"), "q"); writeFileSync(join(root, "wf/flow.ts"), "z");
  assert.deepEqual([...new Set(detectDrift(recs, computeSourceHashes(cfg, root)).drifted.flatMap((x) => x.reasons))].sort(), ["permission", "translation", "ui", "workflow"]);
  assert.deepEqual(detectDrift(recs, computeSourceHashes(cfg, root)).staleScenarios, ["sc.demo.reschedule"]);
  const marked = markInvalidated({ records: recs }, detectDrift(recs, computeSourceHashes(cfg, root)), "2026-01-02");
  assert.ok(marked.records.every((x) => x.invalidated.at === "2026-01-02"));
  assert.throws(() => computeSourceHashes({ permission: ["nope"] }, root), /missing/);
});
test("harness: selective regeneration captures only the stale ids", async () => {
  const s = sc({ locales: ["en", "ar", "fr"] });
  const only = new Set(["ss.clinic.appointment-booking.reschedule.s01.web.ar.desktop-rtl"]);
  const r = await run(s, { only });
  assert.deepEqual(r.records.map((x) => x.screenshotId), [...only]);
});

// ---- command flow: capture, compare, inspect, approve, publish, rollback, drift --------------------------------------------------------------------------
test("commands: capture -> compare -> approve -> publish -> recapture unchanged -> rollback; guards on every step", async () => {
  const work = tmp(); const bundle = join(work, "bundle"); makeBundle(bundle);
  cpSync(join(DEMO, "fixtures"), join(work, "fixtures"), { recursive: true }); cpSync(join(DEMO, "scenarios"), join(work, "scenarios"), { recursive: true });
  const src = sources();
  const scn = structuredClone(scenario0); scn.locales = ["en", "ar"]; scn.layouts = ["desktop"]; writeFileSync(join(work, "scenarios", "reschedule.json"), JSON.stringify(scn));
  writeFileSync(join(work, "kfb.capture.json"), JSON.stringify({ product: "clinic", bundleDir: "bundle", fixture: "fixtures/training-org.json", scenarios: ["scenarios/reschedule.json"], baseUrl: server.baseUrl, build: BUILD, sources: cfgRel(src), sourceRoot: src.root, deviceScaleFactor: 1, workDir: ".w" }));
  const cfg = loadConfig(join(work, "kfb.capture.json"));
  const cap = await cmdCapture(cfg, { browser });
  assert.equal(cap.records.length, 4); assert.equal(cap.rejected.length, 0);
  const id = cap.records[0].screenshotId;
  assert.equal(cmdInspect(cfg, id).ok, true);
  assert.ok(cmdCompare(cfg).every((r) => r.status === "NEW"));
  assert.throws(() => cmdPublish(cfg), /nothing approved/);
  assert.throws(() => cmdApprove(cfg, [], { approvalRef: undefined, all: true }), /never invents/);
  assert.throws(() => cmdApprove(cfg, [], { approvalRef: "alice", all: true }), /never invents/);
  assert.equal(cmdApprove(cfg, [], { approvalRef: "approval:demo-review-001", all: true, at: "2026-01-15" }), 4);
  const pub = cmdPublish(cfg, { stamp: "t1" });
  assert.equal(pub.published, 4);
  const pubManifest = JSON.parse(readFileSync(join(bundle, "screenshots", "manifest.json"), "utf8"));
  assert.equal(pubManifest.records.length, 4); assert.deepEqual(validateManifest(pubManifest), []);
  assert.ok(existsSync(join(bundle, pubManifest.records[0].file)));
  // tamper after approval: the checksum guard stops publish
  const again = await cmdCapture(cfg, { browser }); assert.equal(again.records.length, 4);
  assert.ok(cmdCompare(cfg).every((r) => r.status === "UNCHANGED"));
  cmdApprove(cfg, [], { approvalRef: "approval:demo-review-002", all: true });
  writeFileSync(join(work, ".w", "candidates", again.records[0].file), encodePng(64, 64, patterned(64, 64)));
  assert.throws(() => cmdPublish(cfg, { stamp: "t2" }), /checksum mismatch/);
  assert.equal(cmdRollback(cfg).rolledBack, "t1");
  assert.equal(JSON.parse(readFileSync(join(bundle, "screenshots", "manifest.json"), "utf8")).records.length, 0);
  assert.ok(!existsSync(join(bundle, pubManifest.records[0].file)));
  // drift on the (now empty) published set is empty; republish then drift
  await cmdCapture(cfg, { browser }); cmdApprove(cfg, [], { approvalRef: "approval:demo-review-003", all: true });
  cmdPublish(cfg, { stamp: "t3" });
  writeFileSync(join(src.root, "perm/perm.ts"), "changed");
  const d = await cmdDrift(cfg, { mark: true, at: "2026-02-01" });
  assert.equal(d.drifted.length, 4);
  assert.ok(JSON.parse(readFileSync(join(bundle, "screenshots", "manifest.json"), "utf8")).records.every((r) => r.invalidated.reason === "permission"));
  const stale = await cmdCapture(cfg, { stale: true, browser });
  assert.equal(stale.records.length, 4);
});
function cfgRel(s) { return s.cfg; }

// ---- native skeleton ---------------------------------------------------------------------------------------------------------------------------
const nativeScenario = () => ({ schemaVersion: 1, scenarioId: "sc.demo.reschedule-native", product: "clinic", taskId: "CLN.APPOINTMENT-BOOKING:reschedule", fixtureId: "fx.demo-clinic.v1", userKey: "u-front-desk", device: "ios", locales: ["en"], layouts: ["phone"], appId: "com.example.demo",
  steps: [{ stepId: "s01", sourceView: "AppointmentDetail", flow: [{ type: "tapOn", target: "appointment.card" }], capture: { targetElementId: "appointment.reschedule-button", annotations: [{ n: 1, elementId: "appointment.reschedule-button", caption: { en: "Reschedule" } }], altText: { en: "Appointment detail." } } }] });
test("native: blocked without tooling, never a fake pass; web captures are not native evidence", () => {
  const r = runNative({ scenario: nativeScenario(), locale: "en", platform: "ios", outDir: tmp(), tools: { maestro: false, xcrun: true, adb: false } });
  assert.equal(r.status, "BLOCKED"); assert.match(r.reason, /maestro/);
  assert.equal(runNative({ scenario: nativeScenario(), locale: "en", platform: "android", outDir: tmp(), tools: { maestro: true, xcrun: true, adb: true } }).status, "BLOCKED");
  assert.equal(typeof detectTools().maestro, "boolean");
  const ran = runNative({ scenario: nativeScenario(), locale: "en", platform: "ios", outDir: tmp(), tools: { maestro: true, xcrun: true, adb: false }, exec: () => ({ status: 0 }) });
  assert.equal(ran.status, "RAN"); const yaml = readFileSync(ran.flow, "utf8");
  assert.match(yaml, /appId: com.example.demo/); assert.match(yaml, /takeScreenshot: s01/); assert.match(yaml, /id: "appointment.card"/);
  assert.equal(runNative({ scenario: nativeScenario(), locale: "en", platform: "ios", outDir: tmp(), tools: { maestro: true, xcrun: true, adb: false }, exec: () => ({ status: 1, stderr: "boom" }) }).status, "FAIL");
  assert.throws(() => runNative({ scenario: { ...nativeScenario(), device: "web" }, locale: "en", platform: "ios", outDir: tmp() }), /invalid/);
  assert.ok(maestroFlow(nativeScenario(), "en").includes("kfbLocale: en"));
});
test("native: ingest builds a valid native record and applies blank, size, target and privacy checks", () => {
  const png = encodePng(390, 844, patterned(390, 844)); const base = { scenario: nativeScenario(), step: nativeScenario().steps[0], locale: "en", platform: "ios", png, hierarchyText: "appointment.reschedule-button Reschedule", build: BUILD, visibilitySignature: "vs:0123456789abcdef", size: { width: 390, height: 844, scale: 1 }, date: "2026-01-15", os: "iOS 19" };
  const ok = ingestNativeShot(base);
  assert.equal(ok.lastVerification.result, "PASS"); assert.equal(ok.platform.captureKind, "native-simulator");
  assert.deepEqual(validateManifest({ schemaVersion: 1, product: "clinic", records: [ok] }), []);
  assert.throws(() => ingestNativeShot({ ...base, captureKind: "web-browser" }), /native evidence/);
  assert.equal(ingestNativeShot({ ...base, png: encodePng(390, 844, solid(390, 844, [255, 255, 255])) }).lastVerification.checks.noBlankRegion, "fail");
  assert.equal(ingestNativeShot({ ...base, hierarchyText: "nothing here" }).lastVerification.checks.targetPresent, "fail");
  assert.equal(ingestNativeShot({ ...base, hierarchyText: "appointment.reschedule-button jo@gmail.com" }).lastVerification.checks.privacyScan, "fail");
  assert.equal(ingestNativeShot({ ...base, size: { width: 400, height: 844, scale: 1 } }).lastVerification.checks.dimensions, "fail");
});
