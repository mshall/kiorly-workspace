// Pure Node tests for the capture-harness prerequisites (no Playwright / browser needed):
// synthetic storageState path, data-kfb-id selector registry, and the four CLI inputs (--registry, --contexts, --capture-config, --routes).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadFixture, validateFixture, storageStateFor, schemaPath } from "../src/fixture.mjs";
import { loadSelectorRegistry, validateSelectorRegistry, assertScenarioSelectors, selectorsForStep, selectorsForTask, scenarioElementIds } from "../src/registry.mjs";
import { loadPermissionRegistry, loadContexts, loadRoutes, validateRoutes, loadCaptureInputs, checkScenarioInputs, checkFixtureAgainstRegistry } from "../src/inputs.mjs";
import { loadConfig, cmdInputs, cmdStorageState } from "../src/cli.mjs";
import { runScenario } from "../src/harness.mjs";
import { runAcceptance } from "../../acceptance/run.mjs";
import { validate } from "../../src/jsonschema.mjs";
import { schemaHooks } from "../../src/validate.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const KFB = join(HERE, "..", "..");
const CAPTURE = join(HERE, "..");
const CLINIC = join(CAPTURE, "clinic");
const DEMO = join(CAPTURE, "demo");
const tmp = () => mkdtempSync(join(tmpdir(), "kfb-pre-"));
const clinicFx = loadFixture(join(CLINIC, "fixtures", "training-clinic.json"));
const demoFx = loadFixture(join(DEMO, "fixtures", "training-org.json"));
const clinicScenario = JSON.parse(readFileSync(join(CLINIC, "scenarios", "invite.json"), "utf8"));
const registry = loadSelectorRegistry(join(CLINIC, "registry", "selectors.clinic.json"));
const cfgPath = join(CLINIC, "kfb.capture.json");
const cfg = loadConfig(cfgPath);

// ---- 1. synthetic login / storageState path (fixture-level) -------------------------------------------------------------------------------------------
test("storageState: fixture-level synthetic session becomes a Playwright storageState; users without a session get none", () => {
  assert.deepEqual(validateFixture(demoFx), []);
  assert.deepEqual(validateFixture(clinicFx), []);
  const demo = storageStateFor(demoFx, "u-front-desk");
  assert.equal(demo.cookies.length, 1);
  assert.equal(demo.cookies[0].name, "kfb_training_session");
  assert.match(demo.cookies[0].value, /^synthetic-/);
  assert.equal(demo.cookies[0].domain, "127.0.0.1");
  assert.equal(demo.cookies[0].path, "/");
  assert.equal(demo.origins[0].origin, "http://localhost:3000");
  assert.equal(storageStateFor(demoFx, "u-lead"), undefined);
  assert.throws(() => storageStateFor(demoFx, "u-ghost"), /unknown user/);
  const clinic = storageStateFor(clinicFx, "u-front-desk");
  assert.equal(clinic.cookies[0].domain, "localhost");
  assert.match(clinic.cookies[0].value, /^synthetic-/);
});
test("storageState: real domains, real-looking values and external origins are rejected by fixture validation", () => {
  const codes = (mut) => { const f = structuredClone(clinicFx); mut(f); return validateFixture(f).map((i) => i.code); };
  assert.ok(codes((f) => (f.users[0].session.cookies[0].domain = "clinics.kiorly.com")).includes("nonSyntheticDomain"));
  assert.ok(codes((f) => (f.users[0].session.cookies[0].value = "real-session-value")).includes("nonSyntheticSession"));
  assert.ok(codes((f) => (f.users[0].session.cookies[0].value = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijk")).includes("nonSyntheticSession"));
  assert.ok(codes((f) => (f.users[0].session.origins[0].origin = "https://app.kiorly.com")).includes("nonSyntheticOrigin"));
  assert.ok(codes((f) => (f.users[0].session.origins[0].localStorage[0].value = "real-token")).includes("nonSyntheticSession"));
  assert.ok(codes((f) => (f.users[0].session.cookies[0].value = "password=hunter2hunter2")).includes("privacy"));
});
test("storage-state CLI writes the synthetic storageState file and refuses users without a session", () => {
  const out = join(tmp(), "state", "user.json");
  const state = cmdStorageState({ fixture: join(CLINIC, "fixtures", "training-clinic.json"), userKey: "u-front-desk", out });
  assert.ok(existsSync(out));
  assert.deepEqual(JSON.parse(readFileSync(out, "utf8")), state);
  assert.equal(state.cookies[0].domain, "localhost");
  assert.throws(() => cmdStorageState({ fixture: join(DEMO, "fixtures", "training-org.json"), userKey: "u-lead" }), /no synthetic session/);
});

// ---- 2. data-kfb-id selector registry --------------------------------------------------------------------------------------------------------------
test("selector registry: loads the clinic file and covers the pilot guide's visible steps additively", () => {
  assert.equal(registry.schemaVersion, 1);
  assert.equal(registry.product, "clinic");
  assert.equal(registry.status, "proposed");
  assert.equal(registry.selectors.length, 31);
  assert.ok(registry.selectors.every((s) => s.presentInProduct === false));
  assert.ok(registry.selectors.every((s) => s.selector === `[data-kfb-id="${s.elementId}"]`));
  // every Clinic guide step from the bundle has at least a target selector
  const bundleRoot = join(KFB, "..", "..", "_docs", "kfb-guides", "bundles", "clinic");
  const gdir = join(bundleRoot, "guides");
  const guideDocs = readdirSync(gdir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(gdir, f), "utf8")));
  const tasks = [...new Set(guideDocs.map((g) => g.taskId))];
  assert.ok(tasks.length >= 9);
  for (const taskId of tasks) assert.ok(selectorsForTask(registry, taskId).length > 0, `no selectors for ${taskId}`);
  for (const f of ["g.clinic.invite.index.en.json", "g.clinic.login.index.en.json"]) {
    const g = JSON.parse(readFileSync(join(gdir, f), "utf8"));
    for (const step of g.steps) {
      const ids = selectorsForStep(registry, g.taskId, step.stepId).map((s) => s.elementId);
      assert.ok(ids.length > 0, `${g.taskId} ${step.stepId} has no registry selectors`);
      assert.ok(selectorsForStep(registry, g.taskId, step.stepId).some((e) => e.role === "target"), `${g.taskId} ${step.stepId} has no target selector`);
    }
  }
  assert.deepEqual(selectorsForStep(registry, "CLN.INVITE:index", "s01").map((s) => s.elementId), ["invite.form"]);
  assert.deepEqual(selectorsForStep(registry, "CLN.INVITE:index", "s02").map((s) => s.elementId), ["invite.contact", "invite.role", "invite.send", "invite.pending-row"]);
  assert.deepEqual(selectorsForStep(registry, "CLN.LOGIN:index", "s01").map((s) => s.elementId), ["auth.sign-in-button"]);
});
test("selector registry: invalid selector, duplicate entry and guide/task mismatch are rejected", () => {
  const doc = JSON.parse(readFileSync(join(CLINIC, "registry", "selectors.clinic.json"), "utf8"));
  const badSelector = structuredClone(doc); badSelector.selectors[0].selector = '[data-kfb-id="other"]';
  assert.ok(validateSelectorRegistry(badSelector).some((i) => i.code === "selectorMismatch"));
  const dup = structuredClone(doc); dup.selectors.push(structuredClone(dup.selectors[0]));
  assert.ok(validateSelectorRegistry(dup).some((i) => i.code === "duplicate"));
  const wrongGuide = structuredClone(doc); wrongGuide.selectors[0].guideId = "g.clinic.login.other";
  assert.ok(validateSelectorRegistry(wrongGuide).some((i) => i.code === "guideTaskMismatch"));
  const bad = structuredClone(doc); bad.selectors[0].selector = "data-kfb-id=x";
  assert.ok(validateSelectorRegistry(bad).some((i) => i.code === "pattern" || i.code === "selectorMismatch"));
  const tmpFile = join(tmp(), "bad.json"); writeFileSync(tmpFile, JSON.stringify(badSelector));
  assert.throws(() => loadSelectorRegistry(tmpFile), /selector registry invalid/);
});
test("selector registry: scenario preflight finds unregistered data-kfb-id references and allows extra additive entries", () => {
  assert.deepEqual(validate(clinicScenario, schemaPath("scenario.schema.json"), schemaHooks()), []);
  assert.deepEqual(assertScenarioSelectors(clinicScenario, registry), []);
  assert.deepEqual(scenarioElementIds(clinicScenario).sort(), ["invite.contact", "invite.form", "invite.pending-row", "invite.role", "invite.send"]);
  const missing = structuredClone(clinicScenario);
  missing.steps[1].capture.targetElementId = "invite.does-not-exist";
  missing.steps[0].actions = [{ type: "click", target: "invite.ghost-button" }];
  const issues = assertScenarioSelectors(missing, registry);
  assert.equal(issues.length, 2);
  assert.ok(issues.some((x) => x.includes("invite.does-not-exist")) && issues.some((x) => x.includes("invite.ghost-button")));
  // extra registry entries beyond what the scenario uses are fine (additive)
  const rawDoc = JSON.parse(readFileSync(join(CLINIC, "registry", "selectors.clinic.json"), "utf8"));
  rawDoc.selectors.push({ ...rawDoc.selectors[0], elementId: "invite.extra", selector: '[data-kfb-id="invite.extra"]' });
  assert.deepEqual(assertScenarioSelectors(clinicScenario, loadSelectorRegistry(writeJsonFile(tmp(), "extra.json", rawDoc))), []);
});
function writeJsonFile(dir, name, obj) { const p = join(dir, name); writeFileSync(p, JSON.stringify(obj, null, 2)); return p; }

// ---- 3. four CLI inputs: --registry, --contexts, --capture-config, --routes ------------------------------------------------------------
test("inputs: clinic registry/contexts/routes load, validate and normalize", () => {
  const reg = loadPermissionRegistry(join(CLINIC, "inputs", "registry.json"));
  assert.deepEqual(reg.permissions, ["authenticated"]);
  assert.deepEqual(reg.entitlements, []);
  assert.deepEqual(reg.flags, ["clinic.prearrival_checkin"]);
  assert.equal(reg.verifiedAgainstProductRepo, false);
  assert.deepEqual(checkFixtureAgainstRegistry(clinicFx, reg), []);
  assert.ok(checkFixtureAgainstRegistry(demoFx, reg).some((x) => x.includes("appointments.write")));
  const ctxDoc = loadContexts(join(CLINIC, "inputs", "contexts.json"));
  assert.equal(ctxDoc.contexts.length, 20);
  const states = new Set(ctxDoc.contexts.flatMap((c) => Object.values(c.expect)));
  for (const s of ["ok", "readOnly", "pendingReview", "wrongContext", "unavailable"]) assert.ok(states.has(s), s);
  assert.ok(ctxDoc.knownGaps.unmetPrerequisite.length > 0);
  assert.ok(ctxDoc.contexts.every((c) => c.ctx.device === "web" && ["ar", "en", "fr", "es"].includes(c.ctx.locale)));
  const routes = loadRoutes(join(CLINIC, "inputs", "routes.json"));
  assert.ok(Array.isArray(routes) && routes.length === 10);
  for (const r of ["/", "/login", "/invite", "/sign-in", "/reset", "/check-in"]) assert.ok(routes.includes(r), r);
});
test("inputs: malformed registry, contexts and routes are rejected with issues (no permissive defaults)", () => {
  assert.throws(() => loadPermissionRegistry(writeJsonFile(tmp(), "reg.json", { permissions: ["authenticated"] })), /permission registry .* invalid/);
  assert.throws(() => loadContexts(writeJsonFile(tmp(), "ctx.json", { contexts: [{ name: "x", ctx: { locale: "de" }, expect: { g: "ok" } }] })), /invalid/);
  assert.throws(() => loadContexts(writeJsonFile(tmp(), "ctx2.json", { contexts: [{ name: "x", expect: { "g.clinic.invite.index": "madeUp" } }] })), /invalid/);
  assert.throws(() => loadContexts(writeJsonFile(tmp(), "ctx3.json", { contexts: [{ name: "a", expect: { "g.clinic.invite.index": "ok" } }, { name: "a", expect: { "g.clinic.invite.index": "ok" } }] })), /duplicate/);
  assert.equal(validateRoutes({ routes: ["/invite", "/login/:id"] }).length, 0);
  assert.deepEqual(loadRoutes(writeJsonFile(tmp(), "routes-obj.json", { schemaVersion: 1, routes: ["/invite", "/login/:id"] })), ["/invite", "/login/:id"]);
  assert.ok(validateRoutes(["/invite", "/invite"]).some((i) => i.code === "duplicate"));
  assert.ok(validateRoutes(["invite"]).length > 0);
  assert.throws(() => loadRoutes(writeJsonFile(tmp(), "bad-routes.json", ["not-a-route"])), /routes .* invalid/);
});
test("capture config: resolves the four default input paths against the config file and loads them", () => {
  assert.equal(cfg.product, "clinic");
  assert.ok(existsSync(cfg.fixturePath));
  assert.ok(existsSync(cfg.selectorsPath));
  for (const k of ["registry", "contexts", "routes"]) assert.ok(existsSync(cfg.inputPaths[k]), k);
  const ins = loadCaptureInputs(cfg);
  assert.deepEqual(ins.registry.permissions, ["authenticated"]);
  assert.equal(ins.contexts.contexts.length, 20);
  assert.equal(ins.routes.length, 10);
  assert.equal(ins.selectorRegistry.selectors.length, 31);
  assert.deepEqual(checkScenarioInputs(clinicScenario, { selectorRegistry: ins.selectorRegistry, routes: ins.routes }), []);
  const summary = cmdInputs(cfg);
  assert.deepEqual(summary.scenarioChecks, [{ scenarioId: "sc.clinic.invite", issues: [] }]);
  assert.equal(summary.selectors.entries, 31);
  // explicit overrides win over the config defaults
  const alt = loadCaptureInputs(cfg, { routes: join(CLINIC, "inputs", "routes.json") });
  assert.equal(alt.routes.length, 10);
});
test("harness preflight: CLI-wired selector registry, routes and permission registry reject mismatches before any browser launch", async () => {
  const base = { baseUrl: "http://127.0.0.1:1", outDir: tmp(), fixture: clinicFx, build: {} };
  const ins = loadCaptureInputs(cfg);
  // wrong route for the pilot scenario -> preflight throws before loadPlaywright
  await assert.rejects(runScenario(clinicScenario, { ...base, registry: ins.registry, selectorRegistry: ins.selectorRegistry, routes: ["/login"] }), /preflight failed:.*not in the product route table/);
  // unregistered element id -> preflight throws
  const badSc = structuredClone(clinicScenario); badSc.steps[0].capture.targetElementId = "invite.not-registered";
  await assert.rejects(runScenario(badSc, { ...base, selectorRegistry: ins.selectorRegistry, routes: ins.routes }), /preflight failed:.*invite\.not-registered/);
  // fixture user key not in the permission registry -> preflight throws
  const badReg = { permissions: [], entitlements: [], flags: [] };
  await assert.rejects(runScenario(clinicScenario, { ...base, registry: badReg, selectorRegistry: ins.selectorRegistry, routes: ins.routes }), /preflight failed:.*not in the registry/);
});

// ---- 4. acceptance wiring: the four inputs reach the G05/G15/G20/G21 gates ------------------------------------------------
test("acceptance: supplied clinic inputs clear G05/G21, keep G20 UNVERIFIED without tracked sources, and G15 exposes the missing unmetPrerequisite state", async () => {
  const ins = loadCaptureInputs(cfg);
  const res = await runAcceptance({ bundles: [join(KFB, "..", "..", "_docs", "kfb-guides", "bundles", "clinic")], locales: ["en"], surfaces: ["web"], opts: { registry: ins.registry, contexts: ins.contexts, routes: ins.routes }, generatedAt: "2026-12-22" });
  const gate = (id) => res.cells[0].gates.find((g) => g.id === id);
  assert.equal(gate("G05").status, "PASS");
  assert.match(gate("G05").detail, /2 atom\(s\) checked/);
  assert.equal(gate("G21").status, "PASS");
  assert.equal(gate("G14").status, "PASS");
  assert.equal(gate("G20").status, "UNVERIFIED");
  assert.equal(gate("G15").status, "FAIL");
  assert.match(gate("G15").detail, /unmetPrerequisite/);
  // with a tracked drift object G20 evaluates; with empty drift it would pass, so run.mjs must not fabricate one
  const g15web = res.cells[0].gates.find((g) => g.id === "G15");
  assert.ok(g15web);
});
test("acceptance CLI: --capture-config supplies the default registry/contexts/routes and does not fake source drift", () => {
  const out = tmp();
  const r1 = spawnSync(process.execPath, [join(KFB, "acceptance", "run.mjs"), "--bundle", join(KFB, "..", "..", "_docs", "kfb-guides", "bundles", "clinic"), "--out", out, "--capture-config", cfgPath], { cwd: join(KFB, "..", ".."), encoding: "utf8" });
  assert.equal(r1.status, 1, r1.stderr);
  const report = JSON.parse(readFileSync(join(out, "acceptance-report.json"), "utf8"));
  assert.equal(report.passed, false);
  assert.equal(report.unverifiedGates.length, 12);
  assert.ok(report.unverifiedGates.every((g) => /G20$/.test(g)), JSON.stringify(report.unverifiedGates));
  assert.ok(report.failedGates.some((g) => /G15$/.test(g)));
  assert.ok(!report.failedGates.some((g) => /(G05|G20|G21)$/.test(g)), JSON.stringify(report.failedGates));
  const web = JSON.parse(readFileSync(join(out, "clinic", "en", "web.json"), "utf8"));
  const status = (id) => web.gates.find((g) => g.id === id).status;
  assert.equal(status("G05"), "PASS");
  assert.equal(status("G21"), "PASS");
  assert.equal(status("G15"), "FAIL");
  assert.equal(status("G20"), "UNVERIFIED");
  assert.equal(status("G14"), "PASS");
  // explicit flags still override the capture-config defaults
  const out2 = tmp();
  const r2 = spawnSync(process.execPath, [join(KFB, "acceptance", "run.mjs"), "--bundle", join(KFB, "..", "..", "_docs", "kfb-guides", "bundles", "clinic"), "--out", out2, "--capture-config", cfgPath, "--registry", join(CLINIC, "inputs", "registry.json")], { cwd: join(KFB, "..", ".."), encoding: "utf8" });
  assert.equal(r2.status, 1, r2.stderr);
  const web2 = JSON.parse(readFileSync(join(out2, "clinic", "en", "web.json"), "utf8"));
  assert.equal(web2.gates.find((g) => g.id === "G05").status, "PASS");
  rmSync(out, { recursive: true, force: true }); rmSync(out2, { recursive: true, force: true });
});
