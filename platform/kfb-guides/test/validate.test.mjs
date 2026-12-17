import { test } from "node:test";
import assert from "node:assert/strict";
import { validateMatrix, validateGuide, validateManifest, validateInventory, validateCoverage, validateBundle, satisfiable } from "../src/validate.mjs";
import { inventory, matrix, guide, manifest, TASK } from "./fixtures.mjs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

const codes = (issues) => issues.map((i) => i.code);
const clone = (o) => structuredClone(o);

test("the demo bundle on disk is valid", () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..", "examples", "demo-bundle");
  assert.deepEqual(validateBundle(root), []);
});

test("valid fixtures pass", () => {
  assert.deepEqual(validateMatrix(matrix()), []);
  assert.deepEqual(validateGuide(guide("en"), "g", { taskIds: new Set([TASK, "CLN.APPOINTMENT-BOOKING:cancel"]) }), []);
  assert.deepEqual(validateGuide(guide("ar")), []);
  assert.deepEqual(validateManifest(manifest()), []);
  assert.deepEqual(validateInventory(inventory()), []);
});

test("matrix: role names in the permission predicate are rejected", () => {
  for (const bad of ["perm:admin", "perm:role.doctor", "perm:doctor.write", "role:nurse"]) {
    const m = matrix(); m.rows[0].permissionPredicate = bad;
    assert.ok(codes(validateMatrix(m)).includes("x-kfb-predicate"), bad);
  }
});

test("matrix: deep links must not carry identifiers", () => {
  for (const bad of ["/patients/123456789", "/p/3f2504e0-4f89-11d3-9a0c-0305e82c3301", "/x?token=abc", "/x?email=a", "/x?id=99999"]) {
    const m = matrix(); m.rows[0].deepLink = bad;
    assert.ok(validateMatrix(m).length > 0, bad);
  }
});

test("matrix: PASS needs evidence, screenshots and a real label; BLOCKED needs a reason", () => {
  let m = matrix(); m.rows[0].screenshotIds = [];
  assert.ok(codes(validateMatrix(m)).includes("noScreenshots"));
  m = matrix(); m.rows[0].lastVerifiedResult.evidenceLabel = "UNVERIFIED";
  assert.ok(codes(validateMatrix(m)).includes("passLabel"));
  m = matrix(); delete m.rows[0].lastVerifiedResult.runId;
  assert.ok(codes(validateMatrix(m)).includes("passNeedsEvidence"));
  m = matrix(); m.rows[0].lastVerifiedResult = { result: "BLOCKED", evidenceLabel: "BLOCKED" };
  assert.ok(codes(validateMatrix(m)).includes("blockedReason"));
});

test("matrix: rowId, product device, duplicates, screenshot locale", () => {
  let m = matrix(); m.rows[0].rowId = "x|web|en"; assert.ok(codes(validateMatrix(m)).includes("rowId") || codes(validateMatrix(m)).includes("pattern"));
  m = matrix(); m.rows.push(clone(m.rows[0])); assert.ok(codes(validateMatrix(m)).includes("duplicate"));
  m = matrix(); m.rows[0].screenshotIds = ["ss.clinic.appointment-booking.reschedule.s01.ios.en.phone"]; assert.ok(codes(validateMatrix(m)).includes("screenshotMismatch"));
  m = matrix(); m.rows[2].device = "android"; m.rows[2].rowId = `${TASK}|android|ar`; assert.ok(!codes(validateMatrix(m)).includes("deviceNotShipped"));
});

test("guide: placeholders and missing parts are rejected", () => {
  let g = guide("en"); g.steps[0].action = "TODO write this step"; assert.ok(codes(validateGuide(g)).includes("x-kfb-no-placeholder"));
  g = guide("en"); delete g.errors; assert.ok(codes(validateGuide(g)).includes("required"));
  g = guide("en"); g.steps[0].number = 1; assert.ok(codes(validateGuide(g)).includes("additionalProperties"), "step numbers are never stored");
});

test("guide: every visible step has an image per device", () => {
  const g = guide("en"); g.steps[1].imageRefs = g.steps[1].imageRefs.filter((r) => r.device === "web");
  assert.ok(codes(validateGuide(g)).includes("noImage"));
});

test("guide: unsatisfiable step predicate and role-based predicate", () => {
  let g = guide("en"); g.steps[2].visibleWhen = "device:web && !device:web"; assert.ok(codes(validateGuide(g)).includes("unsatisfiable"));
  g = guide("en"); g.steps[2].visibleWhen = "perm:admin"; assert.ok(codes(validateGuide(g)).includes("x-kfb-predicate"));
  assert.equal(satisfiable("perm:a && perm:b"), true);
});

test("guide: recovery promises need a supported task; undo wording needs a reverse action", () => {
  let g = guide("en"); delete g.recovery.actions[0].supportedTaskId; assert.ok(codes(validateGuide(g)).includes("unsupportedPromise"));
  g = guide("en"); assert.ok(codes(validateGuide(g, "g", { taskIds: new Set([TASK]) })).includes("unknownTask"));
  g = guide("en"); g.steps[0].whatChanges = "You can undo this at any time."; assert.ok(codes(validateGuide(g)).includes("undoPromise"));
  g = guide("en"); g.recovery = { actions: [{ kind: "none", text: "This cannot be reversed." }] }; assert.ok(codes(validateGuide(g)).includes("noUndoStatement"));
});

test("guide: ambiguous payment status never advises paying again (four languages)", () => {
  const base = () => { const g = guide("en"); g.errors.push({ errorId: "e-pay", whatYouSee: "Payment status unknown", likelyReason: "The bank has not answered.", safeNextStep: "Check the status first.", paymentStatusAmbiguous: true, retryAdvice: "check-status-first" }); return g; };
  assert.deepEqual(validateGuide(base()), []);
  let g = base(); g.errors[1].retryAdvice = "safe-retry"; assert.ok(codes(validateGuide(g)).includes("ambiguousPayment"));
  for (const phrase of ["Pay again now.", "Payez à nouveau.", "Vuelva a pagar: pagar de nuevo.", "ادفع مرة أخرى."]) {
    g = base(); g.errors[1].safeNextStep = phrase; assert.ok(codes(validateGuide(g)).includes("repeatPayment"), phrase);
  }
});

test("guide: review status cannot fake sign-off; Arabic must be Arabic; real contacts rejected", () => {
  let g = guide("en"); g.reviewStatus = "NATIVE_REVIEWED"; assert.ok(codes(validateGuide(g)).includes("approvalRequired"));
  g = guide("ar"); g.outcome.title = "Move the appointment"; assert.ok(codes(validateGuide(g)).includes("scriptMismatch"));
  g = guide("en"); g.steps[1].example = "sara@gmail.com"; assert.ok(codes(validateGuide(g)).includes("realContact"));
  g = guide("en"); g.steps[1].example = "sara@demo.invalid"; assert.ok(!codes(validateGuide(g)).includes("realContact"));
});

test("guide: web-only task needs a desktop handoff", () => {
  const g = guide("en"); g.devices = ["web"]; g.steps.forEach((s) => (s.imageRefs = s.imageRefs.filter((r) => r.device === "web"))); delete g.start.desktopOnlyHandoff;
  assert.ok(codes(validateGuide(g)).includes("handoff"));
});

test("manifest: native evidence, callout numbering, failed checks, rtl", () => {
  let m = manifest(); const r = m.records.find((x) => x.platform.device === "ios"); r.platform.captureKind = "web-browser";
  assert.ok(codes(validateManifest(m)).includes("notNative"));
  m = manifest(); m.records[0].annotations[0].n = 2; assert.ok(codes(validateManifest(m)).includes("calloutGap"));
  m = manifest(); m.records[0].lastVerification.checks.noBlankRegion = "fail"; assert.ok(codes(validateManifest(m)).includes("passWithFailedCheck"));
  m = manifest(); const ar = m.records.find((x) => x.locale === "ar"); ar.layout = "desktop"; assert.ok(codes(validateManifest(m)).includes("rtlLayout"));
  m = manifest(); m.records[0].file = "/Users/x/a.png"; assert.ok(validateManifest(m).length > 0);
  m = manifest(); m.records[0].altText = "TBD"; assert.ok(validateManifest(m).length > 0);
});

test("bundle: orphan rows, missing guides and screenshots are caught", () => {
  const { mkdtempSync, mkdirSync, writeFileSync } = require_fs();
  const dir = mkdtempSync(join(process.env.TMPDIR ?? "/tmp", "kfb-b-"));
  mkdirSync(join(dir, "screenshots"));
  const w = (p, o) => writeFileSync(join(dir, p), JSON.stringify(o));
  w("inventory.json", inventory()); w("matrix.json", matrix()); w("screenshots/manifest.json", { schemaVersion: 1, product: "clinic", records: [] });
  const c = codes(validateBundle(dir));
  assert.ok(c.includes("missingGuide") && c.includes("missingScreenshot"));
});

test("coverage arithmetic", () => {
  const doc = { schemaVersion: 1, generatedAt: "2026-12-17", gate: { passed: false, reasons: ["x"] }, cells: [{ product: "clinic", locale: "en", surface: "web", denominator: 3, covered: 1, failed: 0, blocked: 0, justifiedNA: 0, missing: 1 }], totals: { denominator: 3, covered: 1, failed: 0, blocked: 0, justifiedNA: 0, missing: 1 } };
  assert.ok(codes(validateCoverage(doc)).includes("arithmetic"));
});

import * as fs from "node:fs";
function require_fs() { return fs; }
