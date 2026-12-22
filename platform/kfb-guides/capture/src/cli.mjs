#!/usr/bin/env node
// kfb-capture <seed|capture|compare|inspect|approve|publish|rollback|drift|privacy|inputs|storage-state> [options]
// Config (kfb.capture.json): { product, bundleDir, fixture, scenarios:[paths], baseUrl, build:{appVersion,gitSha}, sources, allowedHosts?, deviceScaleFactor?, evidenceLabel?, workDir?, hooks?, enabledDependencies?, selectors?, inputs?:{registry,contexts,routes} }
// Paths in the config are relative to the config file.
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, rmSync, readdirSync, renameSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { loadFixture, writeSeed, storageStateFor } from "./fixture.mjs";
import { runScenario } from "./harness.mjs";
import { readJson, writeJson, loadManifest, mergeRecords, bundleReader } from "./manifest.mjs";
import { computeSourceHashes, hashesFor, detectDrift, markInvalidated } from "./drift.mjs";
import { decode, diffRatio } from "./png.mjs";
import { scanPng } from "./privacy.mjs";
import { validateManifest } from "../../src/validate.mjs";
import { loadCaptureInputs, checkScenarioInputs } from "./inputs.mjs";

const sha = (b) => createHash("sha256").update(b).digest("hex");

export function loadConfig(path) {
  const root = dirname(resolve(path)); const c = readJson(path);
  const abs = (p) => resolve(root, p);
  const ins = c.inputs ?? {};
  return { ...c, root, fixturePath: abs(c.fixture), bundleAbs: abs(c.bundleDir), scenarioPaths: (c.scenarios ?? []).map(abs), workAbs: abs(c.workDir ?? ".kfb-work"), sourceRoot: abs(c.sourceRoot ?? "."),
    selectorsPath: c.selectors ? abs(c.selectors) : undefined,
    inputPaths: { registry: ins.registry ? abs(ins.registry) : undefined, contexts: ins.contexts ? abs(ins.contexts) : undefined, routes: ins.routes ? abs(ins.routes) : undefined } };
}
const manifestPath = (c) => join(c.bundleAbs, "screenshots", "manifest.json");
const candDir = (c) => join(c.workAbs, "candidates");

export async function cmdSeed({ fixture, out }) { const fx = loadFixture(fixture); return writeSeed(fx, out); }

/** Writes (or returns) the synthetic Playwright storageState of a fixture user; values passed validateFixture (local/.test domains, synthetic-* placeholders). */
export function cmdStorageState({ fixture, userKey, out }) {
  const fx = loadFixture(fixture);
  const state = storageStateFor(fx, userKey);
  if (!state) throw new Error(`fixture user ${userKey} has no synthetic session`);
  if (out) { mkdirSync(dirname(resolve(out)), { recursive: true }); writeFileSync(out, JSON.stringify(state, null, 2) + "\n"); }
  return state;
}

/** Validate the four inputs (registry, contexts, routes, capture config paths) and preflight scenario selectors/routes. */
export function cmdInputs(cfg, overrides = {}) {
  const ins = loadCaptureInputs(cfg, overrides);
  const scenarios = (cfg.scenarioPaths ?? []).filter((p) => existsSync(p));
  const scenarioChecks = scenarios.map((sp) => { const sc = readJson(sp); return { scenarioId: sc.scenarioId, issues: checkScenarioInputs(sc, { selectorRegistry: ins.selectorRegistry, routes: ins.routes }) }; });
  return {
    paths: ins.paths,
    registry: ins.registry ? { permissions: ins.registry.permissions.length, entitlements: ins.registry.entitlements.length, flags: ins.registry.flags.length, source: ins.registry.source ?? null, verifiedAgainstProductRepo: ins.registry.verifiedAgainstProductRepo ?? null } : null,
    contexts: ins.contexts ? { count: ins.contexts.contexts.length } : null,
    routes: ins.routes ? { count: ins.routes.length } : null,
    selectors: ins.selectorRegistry ? { entries: ins.selectorRegistry.selectors.length, status: ins.selectorRegistry.status } : null,
    scenarioChecks,
  };
}

export async function cmdDrift(cfg, { mark = false, at = "2026-01-01" } = {}) {
  const manifest = loadManifest(manifestPath(cfg), cfg.product);
  const cur = computeSourceHashes(cfg.sources ?? {}, cfg.sourceRoot);
  const d = detectDrift(manifest.records, cur);
  mkdirSync(cfg.workAbs, { recursive: true });
  writeJson(join(cfg.workAbs, "stale.json"), { staleIds: d.staleIds, staleScenarios: d.staleScenarios, drifted: d.drifted });
  if (mark && d.drifted.length) writeJson(manifestPath(cfg), markInvalidated(manifest, d, at));
  return d;
}

export async function cmdCapture(cfg, { scenario, stale = false, baseUrl, browser, inputs = null } = {}) {
  const ins = inputs ?? loadCaptureInputs(cfg);
  const fx = loadFixture(cfg.fixturePath);
  const all = computeSourceHashes(cfg.sources ?? {}, cfg.sourceRoot);
  let only = null;
  if (stale) { const d = await cmdDrift(cfg); only = new Set(d.staleIds); }
  const reader = existsSync(join(cfg.bundleAbs, "matrix.json")) ? bundleReader(cfg.bundleAbs) : null;
  const out = candDir(cfg); mkdirSync(out, { recursive: true });
  let records = [], rejected = [], results = [];
  for (const sp of cfg.scenarioPaths) {
    const sc = readJson(sp); if (scenario && sc.scenarioId !== scenario) continue;
    if (only && !only.size) continue;
    const r = await runScenario(sc, { baseUrl: baseUrl ?? cfg.baseUrl, outDir: out, fixture: fx, build: { ...cfg.build }, sourceHashesFor: (x) => hashesFor(all, x), bundle: reader, allowedHosts: cfg.allowedHosts, deviceScaleFactor: cfg.deviceScaleFactor, evidenceLabel: cfg.evidenceLabel, hooks: cfg.hooks, enabledDependencies: cfg.enabledDependencies, only, browser, registry: ins.registry, selectorRegistry: ins.selectorRegistry, routes: ins.routes });
    records.push(...r.records); rejected.push(...r.rejected); results.push(...r.results);
  }
  const prev = existsSync(join(out, "manifest.json")) ? readJson(join(out, "manifest.json")) : { schemaVersion: 1, product: cfg.product, records: [] };
  writeJson(join(out, "manifest.json"), mergeRecords({ ...prev, product: cfg.product }, records));
  writeJson(join(out, "rejected.json"), { rejected: rejected.map((r) => ({ screenshotId: r.screenshotId, checks: r.lastVerification.checks })), results });
  return { records, rejected, results };
}

export function cmdCompare(cfg, { tolerance = 0.002 } = {}) {
  const cand = readJson(join(candDir(cfg), "manifest.json")); const pub = loadManifest(manifestPath(cfg), cfg.product);
  const byId = new Map(pub.records.map((r) => [r.screenshotId, r]));
  const rows = cand.records.map((c) => {
    const p = byId.get(c.screenshotId);
    if (!p) return { screenshotId: c.screenshotId, status: "NEW" };
    const pf = join(cfg.bundleAbs, p.file);
    if (!existsSync(pf)) return { screenshotId: c.screenshotId, status: "PUBLISHED_FILE_MISSING" };
    const ratio = diffRatio(decode(readFileSync(pf)), decode(readFileSync(join(candDir(cfg), c.file))));
    return { screenshotId: c.screenshotId, status: ratio <= tolerance ? "UNCHANGED" : "CHANGED", diffRatio: Number(ratio.toFixed(5)), invalidated: !!p.invalidated };
  });
  writeJson(join(cfg.workAbs, "compare.json"), { tolerance, rows });
  return rows;
}

export function cmdInspect(cfg, id) {
  const cand = existsSync(join(candDir(cfg), "manifest.json")) ? readJson(join(candDir(cfg), "manifest.json")).records : [];
  const rec = cand.find((r) => r.screenshotId === id) ?? loadManifest(manifestPath(cfg), cfg.product).records.find((r) => r.screenshotId === id);
  if (!rec) throw new Error(`unknown ${id}`);
  const failed = Object.entries(rec.lastVerification.checks).filter(([, v]) => v === "fail").map(([k]) => k);
  return { record: rec, ok: rec.lastVerification.result === "PASS" && failed.length === 0, failedChecks: failed };
}

export function cmdApprove(cfg, ids, { approvalRef, all = false, at }) {
  if (!/^approval:[A-Za-z0-9._-]{3,80}$/.test(approvalRef ?? "")) throw new Error("approve needs --approval-ref approval:<id> naming a recorded approval; this tool never invents sign-off");
  const p = join(candDir(cfg), "manifest.json"); const m = readJson(p); let n = 0;
  for (const r of m.records) {
    if (!(all || ids.includes(r.screenshotId))) continue;
    if (r.lastVerification.result !== "PASS") throw new Error(`${r.screenshotId} did not pass its checks and cannot be approved`);
    r.approval = { approvedAt: at ?? new Date().toISOString().slice(0, 10), approvalRef }; n++;
  }
  writeJson(p, m); return n;
}

export function cmdPublish(cfg, { stamp = new Date().toISOString().replace(/[:.]/g, "-") } = {}) {
  const cm = readJson(join(candDir(cfg), "manifest.json"));
  const ready = cm.records.filter((r) => r.approval);
  if (!ready.length) throw new Error("nothing approved to publish");
  for (const r of ready) {
    if (r.lastVerification.result !== "PASS") throw new Error(`${r.screenshotId} not PASS`);
    const f = join(candDir(cfg), r.file); if (!existsSync(f)) throw new Error(`image missing for ${r.screenshotId}`);
    const buf = readFileSync(f);
    if (sha(buf) !== r.checksum) throw new Error(`checksum mismatch for ${r.screenshotId} (image changed after capture)`);
    const pf = scanPng(buf, { allowedHosts: cfg.allowedHosts }); if (pf.length) throw new Error(`privacy scan failed for ${r.screenshotId}: ${pf.map((x) => x.kind).join(", ")}`);
  }
  const mp = manifestPath(cfg); const old = loadManifest(mp, cfg.product);
  const hist = join(cfg.bundleAbs, "screenshots", ".history", stamp);
  mkdirSync(join(hist, "files"), { recursive: true });
  writeJson(join(hist, "manifest.json"), old);
  const added = [];
  for (const r of ready) {
    const dest = join(cfg.bundleAbs, r.file);
    if (existsSync(dest)) { const keep = join(hist, "files", r.file); mkdirSync(dirname(keep), { recursive: true }); copyFileSync(dest, keep); } else added.push(r.file);
    mkdirSync(dirname(dest), { recursive: true }); copyFileSync(join(candDir(cfg), r.file), dest);
  }
  writeJson(join(hist, "added.json"), added);
  const next = mergeRecords(old, ready.map(({ invalidated, ...r }) => r));
  const issues = validateManifest(next, "manifest.json");
  if (issues.length) { cmdRollbackStamp(cfg, stamp); throw new Error("published manifest failed validation, rolled back: " + issues.slice(0, 3).map((i) => `${i.path} ${i.code}`).join("; ")); }
  writeJson(mp, next);
  return { stamp, published: ready.length };
}

function cmdRollbackStamp(cfg, stamp) {
  const hist = join(cfg.bundleAbs, "screenshots", ".history", stamp);
  if (!existsSync(hist)) throw new Error(`no history ${stamp}`);
  const filesRoot = join(hist, "files");
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
  for (const f of existsSync(filesRoot) ? walk(filesRoot) : []) { const rel = f.slice(filesRoot.length + 1); mkdirSync(dirname(join(cfg.bundleAbs, rel)), { recursive: true }); copyFileSync(f, join(cfg.bundleAbs, rel)); }
  for (const rel of readJson(join(hist, "added.json"))) rmSync(join(cfg.bundleAbs, rel), { force: true });
  writeJson(manifestPath(cfg), readJson(join(hist, "manifest.json")));
  renameSync(hist, hist + ".rolled-back");
}
export function cmdRollback(cfg, { to } = {}) {
  const root = join(cfg.bundleAbs, "screenshots", ".history");
  const stamps = existsSync(root) ? readdirSync(root).filter((n) => !n.endsWith(".rolled-back")).sort() : [];
  const stamp = to ?? stamps.at(-1); if (!stamp) throw new Error("no publish to roll back");
  cmdRollbackStamp(cfg, stamp); return { rolledBack: stamp };
}

export function cmdPrivacy(files, opts) { return files.map((f) => ({ file: f, findings: scanPng(readFileSync(f), opts) })); }

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const flag = (n) => { const i = rest.indexOf(`--${n}`); return i >= 0 ? rest[i + 1] : undefined; };
  const has = (n) => rest.includes(`--${n}`);
  const BOOL = new Set(["all", "mark", "stale"]);
  const positional = []; for (let k = 0; k < rest.length; k++) { if (rest[k].startsWith("--")) { if (!BOOL.has(rest[k].slice(2))) k++; } else positional.push(rest[k]); }
  try {
    if (cmd === "seed") { const s = await cmdSeed({ fixture: flag("fixture"), out: flag("out") }); console.log(`seeded ${s.fixtureId} hash ${s.fixtureHash.slice(0, 12)}`); return; }
    if (cmd === "storage-state") { const user = flag("user"); const state = cmdStorageState({ fixture: flag("fixture"), userKey: user, out: flag("out") }); if (flag("out")) console.log(`wrote synthetic storageState for ${user} to ${flag("out")}`); else console.log(JSON.stringify(state, null, 2)); return; }
    if (cmd === "privacy") { const r = cmdPrivacy(positional); r.forEach((x) => console.log(`${x.file}: ${x.findings.length ? x.findings.map((f) => f.kind).join(",") : "OK"}`)); process.exit(r.some((x) => x.findings.length) ? 1 : 0); }
    const cfg = loadConfig(flag("capture-config") ?? flag("config") ?? "kfb.capture.json");
    const overrides = () => ({ registry: flag("registry"), contexts: flag("contexts"), routes: flag("routes"), selectors: flag("selectors") });
    if (cmd === "inputs" || cmd === "check-inputs") { const r = cmdInputs(cfg, overrides()); console.log(JSON.stringify(r, null, 2)); process.exit(r.scenarioChecks.some((x) => x.issues.length) ? 1 : 0); }
    if (cmd === "capture") { const r = await cmdCapture(cfg, { scenario: flag("scenario"), stale: has("stale"), baseUrl: flag("base-url"), inputs: loadCaptureInputs(cfg, overrides()) }); console.log(`captured ${r.records.length}, rejected ${r.rejected.length}`); r.results.filter((x) => x.result !== "PASS").forEach((x) => console.log(`REJECTED ${x.screenshotId} ${JSON.stringify(x.detail)}`)); process.exit(r.rejected.length ? 1 : 0); }
    if (cmd === "compare") { const rows = cmdCompare(cfg); rows.forEach((r) => console.log(`${r.status}\t${r.screenshotId}\t${r.diffRatio ?? ""}`)); return; }
    if (cmd === "inspect") { const r = cmdInspect(cfg, positional[0]); console.log(JSON.stringify(r.record, null, 2)); process.exit(r.ok ? 0 : 1); }
    if (cmd === "approve") { console.log(`approved ${cmdApprove(cfg, positional, { approvalRef: flag("approval-ref"), all: has("all") })}`); return; }
    if (cmd === "publish") { const r = cmdPublish(cfg, flag("stamp") ? { stamp: flag("stamp") } : {}); console.log(`published ${r.published} (history ${r.stamp})`); return; }
    if (cmd === "rollback") { console.log(JSON.stringify(cmdRollback(cfg, { to: flag("to") }))); return; }
    if (cmd === "drift") { const d = await cmdDrift(cfg, { mark: has("mark") }); console.log(`drifted ${d.drifted.length}; stale scenarios: ${d.staleScenarios.join(", ") || "none"}`); process.exit(d.drifted.length ? 1 : 0); }
    console.error("usage: kfb-capture <seed|capture|compare|inspect|approve|publish|rollback|drift|privacy|inputs|storage-state> [--capture-config kfb.capture.json] [--registry f] [--contexts f] [--routes f] [--selectors f] ..."); process.exit(2);
  } catch (e) { console.error(`error: ${e.message}`); process.exit(1); }
}
if (import.meta.url === `file://${process.argv[1]}`) main();
