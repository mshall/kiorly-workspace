// Native capture runner SKELETON. Native evidence comes only from a simulator, emulator or device driven by approved automation (Maestro, XCUITest, Espresso, Detox, adb).
// A web page resized to phone width is NEVER native evidence: records are built with captureKind native-* and the validator rejects web-browser for ios/android.
// This file does not claim captures exist: without the tool it reports BLOCKED. Nothing here runs against a store build or a real account.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { validate } from "../../src/jsonschema.mjs";
import { schemaHooks } from "../../src/validate.mjs";
import { schemaPath } from "../src/fixture.mjs";
import { decode, regionStats } from "../src/png.mjs";
import { scanPng, scanText } from "../src/privacy.mjs";
import { shotId, layoutName } from "../src/harness.mjs";

export const TOOLS = { maestro: ["maestro", "--version"], xcrun: ["xcrun", "--version"], adb: ["adb", "version"] };

/** Which automation is installed. `which` is injectable for tests. */
export function detectTools(which = (cmd) => spawnSync(cmd[0], cmd.slice(1), { encoding: "utf8" }).status === 0) {
  return Object.fromEntries(Object.entries(TOOLS).map(([k, cmd]) => [k, !!which(cmd)]));
}

/** Maestro flow for one scenario step list. Screenshots are taken with takeScreenshot into outDir (Maestro adds .png). */
export function maestroFlow(scenario, locale) {
  const lines = [`appId: ${scenario.appId}`, "---", `- launchApp:\n    clearState: true\n    arguments:\n      kfbUser: ${scenario.userKey}\n      kfbLocale: ${locale}`];
  for (const step of scenario.steps) {
    for (const a of step.flow ?? []) {
      if (a.type === "tapOn") lines.push(`- tapOn:\n    id: "${a.target}"`);
      else if (a.type === "inputText") lines.push(`- inputText: "${(a.value ?? "").replace(/"/g, '\\"')}"`);
      else if (a.type === "scrollUntilVisible") lines.push(`- scrollUntilVisible:\n    element:\n      id: "${a.target}"`);
      else if (a.type === "assertVisible") lines.push(`- assertVisible:\n    id: "${a.target}"`);
      else if (a.type === "pressKey") lines.push(`- pressKey: ${a.value ?? "Enter"}`);
      else if (a.type === "openLink") lines.push(`- openLink: "${a.value}"`);
    }
    lines.push(`- assertVisible:\n    id: "${step.capture.targetElementId}"`);
    lines.push(`- takeScreenshot: ${step.stepId}`);
  }
  return lines.join("\n") + "\n";
}

const KIND = { ios: "native-simulator", android: "native-emulator" };
/** Turn one native screenshot (+ accessibility hierarchy text) into a manifest record with the same checks as web. captureKind is never web-browser. */
export function ingestNativeShot({ scenario, step, locale, layout = "phone", platform, png, hierarchyText = "", build, visibilitySignature, os, deviceModel, size, outDir, captureKind, boxes = {}, label = "LOCAL_VERIFIED", date }) {
  const kind = captureKind ?? KIND[platform];
  if (!kind || !kind.startsWith("native-")) throw new Error("native evidence needs captureKind native-simulator | native-emulator | native-device");
  const checks = {};
  const img = decode(png); const stat = regionStats(img);
  checks.noBlankRegion = stat.distinct >= 4 && stat.dominantShare < 0.995 ? "pass" : "fail";
  checks.dimensions = img.width === size.width * size.scale && img.height === size.height * size.scale ? "pass" : "fail";
  const hit = [...scanText(hierarchyText), ...scanPng(png)];
  checks.privacyScan = hit.length ? "fail" : "pass";
  const ln = layoutName(layout, locale);
  checks.targetPresent = hierarchyText.includes(step.capture.targetElementId) ? "pass" : "fail";
  const rel = `screenshots/${locale}/${scenario.taskId.split(":")[1]}/${step.stepId}.${platform}.${ln}.png`;
  const pass = Object.values(checks).every((v) => v === "pass");
  const rec = {
    screenshotId: shotId(scenario.product, scenario.taskId, step.stepId, platform, locale, ln), product: scenario.product, taskId: scenario.taskId, stepId: step.stepId, locale,
    platform: { device: platform, captureKind: kind, ...(os ? { os } : {}), ...(deviceModel ? { deviceModel } : {}) }, layout: ln, visibilitySignature, build, scenario: scenario.scenarioId, sourceView: step.sourceView,
    targetLocator: { elementId: step.capture.targetElementId }, dimensions: { width: size.width, height: size.height, deviceScaleFactor: size.scale }, altText: step.capture.altText[locale] ?? "",
    annotations: step.capture.annotations.map((a) => ({ n: a.n, elementId: a.elementId, caption: a.caption[locale] ?? "", bbox: boxes[a.elementId] ?? [0, 0, 0, 0] })),
    file: rel, checksum: createHash("sha256").update(png).digest("hex"), lastVerification: { result: pass ? "PASS" : "FAIL", evidenceLabel: label, verifiedAt: date, checks },
  };
  if (outDir) { const d = join(outDir, pass ? "" : "rejected", rel); mkdirSync(dirname(d), { recursive: true }); writeFileSync(d, png); }
  return rec;
}

/** Run a native scenario with Maestro. Returns { status: "BLOCKED", reason } when the tool or a booted device is missing (never a fake PASS). */
export function runNative({ scenario, locale, platform, outDir, tools = detectTools(), exec = (cmd, args) => spawnSync(cmd, args, { encoding: "utf8" }) }) {
  const sErr = validate(scenario, schemaPath("native-scenario.schema.json"), schemaHooks());
  if (sErr.length) throw new Error("native scenario invalid: " + sErr.map((e) => `${e.path} ${e.message}`).join("; "));
  if (scenario.device !== platform) return { status: "BLOCKED", reason: `scenario device ${scenario.device} != ${platform}` };
  if (!tools.maestro) return { status: "BLOCKED", reason: "maestro is not installed (see native/README.md); XCUITest / Espresso / Detox runners plug in here" };
  if (platform === "ios" && !tools.xcrun) return { status: "BLOCKED", reason: "xcrun (Xcode command line tools) missing" };
  if (platform === "android" && !tools.adb) return { status: "BLOCKED", reason: "adb missing" };
  mkdirSync(outDir, { recursive: true });
  const flow = join(outDir, `${scenario.scenarioId}.${platform}.${locale}.yaml`);
  writeFileSync(flow, maestroFlow(scenario, locale));
  const r = exec("maestro", ["test", "--format", "junit", "--output", join(outDir, "maestro-report.xml"), flow]);
  if (r.status !== 0) return { status: "FAIL", reason: String(r.stderr ?? "maestro failed").slice(0, 300), flow };
  return { status: "RAN", flow, note: "ingest the screenshots with ingestNativeShot (hierarchy dump per step is required for the privacy scan)" };
}
