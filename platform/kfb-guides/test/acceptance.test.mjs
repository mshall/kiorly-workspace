import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { loadFixture } from "../capture/src/fixture.mjs";
import { runScenario } from "../capture/src/harness.mjs";
import { bundleReader } from "../capture/src/manifest.mjs";
import { startDemoServer } from "../capture/demo/server.mjs";
import { runAcceptance } from "../acceptance/run.mjs";
import { coverageReport } from "../src/coverage.mjs";
import { loadBundle } from "../src/bundle.mjs";
import { validateCoverage } from "../src/validate.mjs";
import { GATES } from "../acceptance/gates.mjs";
import { matrix, guide, TASK } from "./fixtures.mjs";
import { encodePng, solid } from "../capture/test/pngutil.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEMO = join(HERE, "..", "capture", "demo");
const fx = loadFixture(join(DEMO, "fixtures", "training-org.json"));
const scenario = JSON.parse(readFileSync(join(DEMO, "scenarios", "reschedule.json"), "utf8"));
const BUILD = { appVersion: "1.0.0", gitSha: "0123456789abcdef0123456789abcdef01234567" };
let browser, server;
before(async () => { browser = await chromium.launch(); server = await startDemoServer(fx); });
after(async () => { await browser.close(); await server.close(); });
const tmp = () => mkdtempSync(join(tmpdir(), "kfb-acc-"));
const w = (root, p, o) => { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), JSON.stringify(o, null, 2)); };
const rd = (root, p) => JSON.parse(readFileSync(join(root, p), "utf8"));

const OPTS = {
  registry: { permissions: ["appointments.write"], entitlements: [], flags: ["appointments.reschedule"] },
  routes: ["/appointments/:appointmentId"],
  drift: { drifted: [], staleScenarios: [], staleIds: [] },
  contexts: { contexts: ["en", "ar"].flatMap((l) => {
    const gid = "g.clinic.appointment-booking.reschedule"; const good = { grantedPermissions: ["appointments.write"], enabledFlags: ["appointments.reschedule"], enabledDependencies: ["appointments"], locale: l };
    return [{ name: `ok-${l}`, ctx: { ...good, workflow: { states: ["appointment-scheduled"] } }, expect: { [gid]: "ok" } },
      { name: `unmet-${l}`, ctx: { ...good, workflow: {} }, expect: { [gid]: "unmetPrerequisite" } },
      { name: `readonly-${l}`, ctx: { ...good, workflow: { states: ["appointment-scheduled"], readOnly: true } }, expect: { [gid]: "readOnly" } },
      { name: `pending-${l}`, ctx: { ...good, workflow: { states: ["appointment-scheduled"], pendingApproval: true } }, expect: { [gid]: "pendingReview" } },
      { name: `wrong-${l}`, ctx: { ...good, branchId: null, workflow: { states: ["appointment-scheduled"] } }, expect: { [gid]: "wrongContext" } },
      { name: `hidden-${l}`, ctx: { locale: l }, expect: { [gid]: "unavailable" } }];
  }) },
};
const run = (root, extra = {}) => runAcceptance({ bundles: [root], outDir: extra.outDir, strict: extra.strict, locales: ["en", "ar"], surfaces: ["web"], opts: { ...OPTS, ...(extra.opts ?? {}) }, generatedAt: "2026-12-17" });
const gate = (res, locale, id) => res.cells.find((c) => c.locale === locale && c.surface === "web").gates.find((g) => g.id === id);

/** A complete, truthful bundle: inventory, matrix, guides, and frames captured from the demo page by the real harness. */
async function passingBundle() {
  const root = tmp();
  const inv = { schemaVersion: 1, product: "clinic", appVersion: "1.0.0", derivedFrom: [{ kind: "route-table", path: "apps/web/src/routes.tsx" }, { kind: "permission-registry", path: "apps/api/src/permissions.ts" }],
    tasks: [{ taskId: TASK, featureId: "CLN.APPOINTMENT-BOOKING", module: "Appointments", status: "AVAILABLE", devices: ["web"], locales: ["en", "ar"], notApplicable: ["fr", "es"].map((locale) => ({ device: "web", locale, justification: "French and Spanish guides are a later wave in this fixture and are not delivered yet." })) },
      { taskId: "CLN.APPOINTMENT-BOOKING:bulk-move", featureId: "CLN.APPOINTMENT-BOOKING", module: "Appointments", status: "PLANNED_PRIVATE", devices: ["web"] }] };
  w(root, "inventory.json", inv);
  const m = matrix(); m.rows = m.rows.filter((r) => r.device === "web"); m.rows.forEach((r) => { r.guideId = "g.clinic.appointment-booking.reschedule"; });
  w(root, "matrix.json", m);
  for (const l of ["en", "ar"]) {
    const g = guide(l); g.devices = ["web"]; g.steps = g.steps.filter((s) => s.stepId !== "s03"); g.steps.forEach((s) => (s.imageRefs = s.imageRefs.filter((i) => i.device === "web")));
    g.recovery = { actions: [{ kind: "escalate", text: g.recovery.actions[1].text, escalateTo: g.recovery.actions[1].escalateTo }] };
    g.start.desktopOnlyHandoff = g.start.mobileAlternative; delete g.start.mobileAlternative;
    w(root, `guides/g.clinic.appointment-booking.reschedule.${l}.json`, g);
  }
  const sc = structuredClone(scenario); sc.locales = ["en", "ar"]; sc.layouts = ["desktop"];
  const r = await runScenario(sc, { baseUrl: server.baseUrl, outDir: root, fixture: fx, build: BUILD, deviceScaleFactor: 1, browser, bundle: bundleReader(root), enabledDependencies: ["appointments"] });
  assert.equal(r.rejected.length, 0, JSON.stringify(r.results));
  w(root, "screenshots/manifest.json", { schemaVersion: 1, product: "clinic", records: r.records });
  return root;
}

test("a complete bundle passes every gate in strict mode, with evidence files per surface", async () => {
  const root = await passingBundle(); const out = tmp();
  const res = await run(root, { outDir: out, strict: true });
  const bad = res.cells.flatMap((c) => c.gates.filter((g) => g.status === "FAIL" || g.status === "UNVERIFIED").map((g) => `${c.locale} ${g.id} ${g.status}: ${g.detail} ${JSON.stringify(g.evidence).slice(0, 300)}`));
  assert.deepEqual(bad, []);
  assert.equal(res.report.passed, true);
  assert.equal(res.coverage.totals.denominator, 4); // en and ar covered; fr and es justified N/A (web only)
  assert.deepEqual(res.coverage.cells.map((c) => [c.locale, c.denominator, c.covered, c.justifiedNA]).sort(), [["ar", 1, 1, 0], ["en", 1, 1, 0], ["es", 1, 0, 1], ["fr", 1, 0, 1]].sort());
  assert.ok(res.coverage.excluded.some((x) => x.includes("bulk-move")), "PLANNED_PRIVATE is outside the denominator");
  assert.deepEqual(validateCoverage(res.coverage), []);
  const ev = rd(out, "clinic/ar/web.json"); assert.equal(ev.gates.length, 24); assert.deepEqual(ev.gates.map((g) => g.id), GATES.map((g) => g.id));
  assert.equal(gate(res, "en", "G10").status, "NA");
  assert.match(readFileSync(join(out, "ACCEPTANCE_REPORT.md"), "utf8"), /Result: \*\*PASS\*\*/);
});

test("missing inputs are UNVERIFIED, not PASS, and strict mode fails on them", async () => {
  const root = await passingBundle();
  const res = await runAcceptance({ bundles: [root], strict: true, locales: ["en"], surfaces: ["web"], opts: {}, generatedAt: "2026-12-17" });
  const un = res.cells[0].gates.filter((g) => g.status === "UNVERIFIED").map((g) => g.id).sort();
  assert.deepEqual(un, ["G05", "G15", "G20", "G21"]);
  assert.equal(res.report.passed, false);
  const lax = await runAcceptance({ bundles: [root], strict: false, locales: ["en"], surfaces: ["web"], opts: {}, generatedAt: "2026-12-17" });
  assert.equal(lax.report.passed, true);
});

test("coverage: denominator comes from the inventory, never the catalogue; extra guides do not raise it; empty inventory cannot pass", async () => {
  const root = await passingBundle();
  const inv = rd(root, "inventory.json"); inv.tasks[0].locales = ["en", "ar"]; // unchanged
  // add an unrelated guide/row: an orphan must be reported and must not change the denominator
  const m = rd(root, "matrix.json"); const extra = structuredClone(m.rows[0]); extra.taskId = "CLN.INVENTORY-STOCK:count"; extra.featureId = "CLN.INVENTORY-STOCK"; extra.rowId = "CLN.INVENTORY-STOCK:count|web|en"; m.rows.push(extra); w(root, "matrix.json", m);
  const cov = coverageReport([loadBundle(root)], { generatedAt: "2026-12-17" });
  assert.equal(cov.totals.denominator, 4); assert.ok(cov.orphans.some((o) => o.includes("INVENTORY-STOCK")));
  assert.equal(cov.gate.passed, true);
  // empty inventory
  const empty = tmp(); w(empty, "inventory.json", { ...inv, tasks: [] }); const e = coverageReport([loadBundle(empty)], { generatedAt: "2026-12-17" });
  assert.equal(e.gate.passed, false); assert.ok(e.gate.reasons.some((r) => /denominator is 0/.test(r)));
  // inventory that gains a task makes coverage fail until a row + guide + frames exist
  inv.tasks.push({ taskId: "CLN.PATIENT-REGISTER:create", featureId: "CLN.PATIENT-REGISTER", module: "Patients", status: "AVAILABLE", devices: ["web"], locales: ["en", "ar"], notApplicable: ["fr", "es"].map((locale) => ({ device: "web", locale, justification: "French and Spanish guides are a later wave in this fixture." })) });
  w(root, "inventory.json", inv);
  const c2 = coverageReport([loadBundle(root)], { generatedAt: "2026-12-17" });
  assert.equal(c2.gate.passed, false); assert.equal(c2.totals.missing, 2);
});

test("coverage buckets: failed, blocked, not run and justified N/A are separate and none counts as covered", async () => {
  const root = await passingBundle(); const m = rd(root, "matrix.json");
  const en = m.rows.find((r) => r.locale === "en"); const ar = m.rows.find((r) => r.locale === "ar");
  en.lastVerifiedResult = { result: "FAIL", evidenceLabel: "LOCAL_VERIFIED", verifiedAt: "2026-12-17", runId: "run-1" };
  ar.lastVerifiedResult = { result: "BLOCKED", evidenceLabel: "BLOCKED", blockedReason: "device farm unavailable" };
  w(root, "matrix.json", m);
  const cov = coverageReport([loadBundle(root)], { generatedAt: "2026-12-17" });
  const cell = (l) => cov.cells.find((c) => c.locale === l);
  assert.equal(cell("en").failed, 1); assert.equal(cell("ar").blocked, 1); assert.equal(cov.totals.covered, 0); assert.equal(cov.gate.passed, false);
  m.rows.splice(0, m.rows.length); w(root, "matrix.json", m);
  assert.equal(coverageReport([loadBundle(root)], { generatedAt: "2026-12-17" }).totals.missing, 2);
});

test("gates fail for the right reasons", async () => {
  const mutate = async (fn) => { const root = await passingBundle(); fn(root); return run(root); };
  let res = await mutate((root) => rmSync(join(root, rd(root, "screenshots/manifest.json").records.find((r) => r.locale === "en" && r.stepId === "s01").file)));
  assert.equal(gate(res, "en", "G07").status, "FAIL"); assert.equal(gate(res, "en", "G08").status, "FAIL"); assert.equal(gate(res, "en", "G02").status, "FAIL"); assert.equal(gate(res, "ar", "G02").status, "PASS");

  res = await mutate((root) => { const man = rd(root, "screenshots/manifest.json"); const rec = man.records.find((r) => r.locale === "en" && r.stepId === "s01"); const blank = encodePng(1280, 800, solid(1280, 800, [255, 255, 255])); writeFileSync(join(root, rec.file), blank); });
  assert.equal(gate(res, "en", "G07").status, "FAIL", "checksum mismatch"); assert.equal(gate(res, "en", "G08").status, "FAIL", "blank frame");

  res = await mutate((root) => { const man = rd(root, "screenshots/manifest.json"); man.records[0].altText = "Screen"; w(root, "screenshots/manifest.json", man); });
  assert.ok([gate(res, "en", "G18").status, gate(res, "ar", "G18").status].includes("FAIL"));

  res = await mutate((root) => { const g = rd(root, "guides/g.clinic.appointment-booking.reschedule.ar.json"); const e = rd(root, "guides/g.clinic.appointment-booking.reschedule.en.json"); g.steps[0].action = e.steps[0].action; w(root, "guides/g.clinic.appointment-booking.reschedule.ar.json", g); });
  assert.equal(gate(res, "ar", "G11").status, "FAIL");

  res = await mutate((root) => { const g = rd(root, "guides/g.clinic.appointment-booking.reschedule.ar.json"); g.steps[0].whatChanges = "لا يتغير شيء في جواز سفر Kiorly"; w(root, "guides/g.clinic.appointment-booking.reschedule.ar.json", g); });
  assert.equal(gate(res, "ar", "G13").status, "FAIL");

  res = await mutate((root) => { const g = rd(root, "guides/g.clinic.appointment-booking.reschedule.en.json"); g.steps[1].example = "ask sara@gmail.com"; w(root, "guides/g.clinic.appointment-booking.reschedule.en.json", g); });
  assert.equal(gate(res, "en", "G23").status, "FAIL"); assert.equal(gate(res, "en", "G04").status, "FAIL");

  res = await mutate((root) => { const g = rd(root, "guides/g.clinic.appointment-booking.reschedule.en.json"); g.reviewStatus = "NATIVE_REVIEWED"; g.approvalRef = "approval:made-up-001"; w(root, "guides/g.clinic.appointment-booking.reschedule.en.json", g); });
  assert.equal(gate(res, "en", "G12").status, "FAIL", "no approval record: sign-off is never taken on trust");

  res = await mutate((root) => { const g = rd(root, "guides/g.clinic.appointment-booking.reschedule.en.json"); g.closing.lastVerifiedVersion = "0.9.0"; w(root, "guides/g.clinic.appointment-booking.reschedule.en.json", g); });
  assert.equal(gate(res, "en", "G20").status, "FAIL");

  res = await mutate((root) => { const man = rd(root, "screenshots/manifest.json"); man.records.forEach((r) => (r.layout = r.locale === "ar" ? "desktop" : "phone")); w(root, "screenshots/manifest.json", man); });
  assert.equal(gate(res, "ar", "G18").status, "FAIL"); assert.equal(gate(res, "en", "G19").status, "FAIL");

  res = await mutate((root) => { const m = rd(root, "matrix.json"); m.rows[0].permissionPredicate = "perm:doctor.write"; w(root, "matrix.json", m); });
  assert.equal(gate(res, "en", "G05").status, "FAIL"); assert.equal(gate(res, "en", "G03").status, "FAIL");

  res = await mutate((root) => { const m = rd(root, "matrix.json"); m.rows[0].deepLink = "/appointments/123456789"; w(root, "matrix.json", m); });
  assert.equal(gate(res, "en", "G21").status, "FAIL");

  res = await mutate((root) => { const m = rd(root, "matrix.json"); m.rows[0].lastVerifiedResult.evidenceLabel = "UNVERIFIED"; w(root, "matrix.json", m); });
  assert.equal(gate(res, "en", "G24").status, "FAIL");

  res = await mutate((root) => { const g = rd(root, "guides/g.clinic.appointment-booking.reschedule.en.json"); g.errors.push({ errorId: "e-pay", whatYouSee: "Payment unknown", likelyReason: "Bank pending.", safeNextStep: "Pay again.", paymentStatusAmbiguous: true, retryAdvice: "safe-retry" }); w(root, "guides/g.clinic.appointment-booking.reschedule.en.json", g); });
  assert.equal(gate(res, "en", "G17").status, "FAIL");

  res = await mutate((root) => { const g = rd(root, "guides/g.clinic.appointment-booking.reschedule.en.json"); g.branches[0].stepIds = ["s02"]; g.steps[1].visibleWhen = "perm:appointments.write"; w(root, "guides/g.clinic.appointment-booking.reschedule.en.json", g); });
  assert.equal(gate(res, "en", "G06").status, "FAIL", "branch lists a step hidden in its own context");

  res = await mutate((root) => { const man = rd(root, "screenshots/manifest.json"); man.records[0].invalidated = { reason: "ui", at: "2026-12-17" }; w(root, "screenshots/manifest.json", man); });
  assert.ok(["en", "ar"].some((l) => gate(res, l, "G20").status === "FAIL"));
  res = await run(await passingBundle(), { opts: { drift: { drifted: [{ screenshotId: "ss.clinic.appointment-booking.reschedule.s01.web.en.desktop", reasons: ["permission"] }] } } });
  assert.equal(gate(res, "en", "G20").status, "FAIL");
});

test("delivery gates: a context that gets the wrong state is reported", async () => {
  const root = await passingBundle();
  const res = await run(root, { opts: { contexts: { contexts: [{ name: "claims-visible", ctx: {}, expect: { "g.clinic.appointment-booking.reschedule": "ok" } }] } } });
  assert.equal(gate(res, "en", "G14").status, "FAIL");
  assert.equal(gate(res, "en", "G15").status, "FAIL");
});

test("native surfaces: a resized web frame is rejected as native evidence (G10)", async () => {
  const root = tmp(); cpSync(join(HERE, "..", "examples", "demo-bundle"), root, { recursive: true });
  const man = rd(root, "screenshots/manifest.json"); man.records.find((r) => r.platform.device === "ios" && r.locale === "en").platform.captureKind = "web-browser"; w(root, "screenshots/manifest.json", man);
  const res = await runAcceptance({ bundles: [root], locales: ["en"], surfaces: ["ios"], opts: {}, generatedAt: "2026-12-17" });
  assert.equal(res.cells[0].gates.find((g) => g.id === "G10").status, "FAIL");
  assert.equal(res.report.passed, false);
});
