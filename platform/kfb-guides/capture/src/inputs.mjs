// The four acceptance/capture input documents and their loaders/schemas:
//   --registry        product permission/entitlement/flag key registry (G05)
//   --contexts        supplied caller contexts + expected delivery states (G15/G14)
//   --routes          product route table for deep links (G21)
//   --capture-config  capture config (G20 drift source root; defaults for the three files below)
// Relative paths inside a capture config resolve against the config file. All four are validated; nothing is invented or defaulted to a permissive value.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { validate } from "../../src/jsonschema.mjs";
import { schemaHooks } from "../../src/validate.mjs";
import { schemaPath } from "./fixture.mjs";
import { assertScenarioSelectors, loadSelectorRegistry } from "./registry.mjs";

const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const fail = (kind, issues) => Object.assign(new Error(`${kind} invalid: ${issues.map((e) => `${e.path} ${e.code} ${e.message}`).join("; ")}`), { issues });
const schemaIssues = (doc, schema) => validate(doc, schemaPath(schema), schemaHooks()).map((e) => ({ path: e.path, code: e.code, message: e.message }));

// ---- --registry (permission/entitlement/flag registry, G05) ---------------------------------------------------------------------------------------
export function validatePermissionRegistry(doc) {
  const issues = schemaIssues(doc, "permission-registry.schema.json");
  if (!doc || typeof doc !== "object") return issues;
  for (const k of ["permissions", "entitlements", "flags"]) {
    const seen = new Set();
    for (const [i, v] of (Array.isArray(doc[k]) ? doc[k] : []).entries()) {
      if (seen.has(v)) issues.push({ path: `$.${k}[${i}]`, code: "duplicate", message: `duplicate key ${v}` });
      seen.add(v);
    }
  }
  return issues;
}
export function loadPermissionRegistry(path) {
  const doc = readJson(path);
  const issues = validatePermissionRegistry(doc);
  if (issues.length) throw fail(`permission registry ${path}`, issues);
  return doc;
}

// ---- --contexts (G15/G14) ---------------------------------------------------------------------------------------------------------------------------
export const DELIVERY_STATES = ["ok", "unavailable", "temporaryFailure", "unmetPrerequisite", "readOnly", "pendingReview", "wrongContext", "denied"];
export function validateContexts(doc) {
  const issues = schemaIssues(doc, "contexts.schema.json");
  if (!doc || !Array.isArray(doc.contexts)) return issues;
  const names = new Set();
  doc.contexts.forEach((c, i) => {
    const p = `$.contexts[${i}]`;
    if (!c || typeof c !== "object") return;
    if (names.has(c.name)) issues.push({ path: p + ".name", code: "duplicate", message: `duplicate context name ${c.name}` });
    names.add(c.name);
    if (c.ctx && (c.ctx.locale !== undefined || c.ctx.device !== undefined)) {
      // Filtering fields must be valid values or the context would silently apply to no / every cell.
      if (c.ctx.locale !== undefined && !["ar", "en", "fr", "es"].includes(c.ctx.locale)) issues.push({ path: p + ".ctx.locale", code: "enum", message: "must be ar, en, fr or es" });
      if (c.ctx.device !== undefined && !["web", "ios", "android"].includes(c.ctx.device)) issues.push({ path: p + ".ctx.device", code: "enum", message: "must be web, ios or android" });
    }
    for (const [gid, want] of Object.entries(c.expect ?? {})) if (!DELIVERY_STATES.includes(want)) issues.push({ path: `${p}.expect.${gid}`, code: "enum", message: `unknown delivery state ${want}` });
  });
  return issues;
}
export function loadContexts(path) {
  const doc = readJson(path);
  const issues = validateContexts(doc);
  if (issues.length) throw fail(`contexts ${path}`, issues);
  return doc;
}

// ---- --routes (G21) ---------------------------------------------------------------------------------------------------------------------------------
const normRoute = (r) => String(r).replace(/:[A-Za-z]+/g, "{}").replace(/\{[A-Za-z]+\}/g, "{}");
export function validateRoutes(doc) {
  const issues = schemaIssues(doc, "routes.schema.json");
  const arr = Array.isArray(doc) ? doc : doc?.routes;
  if (Array.isArray(arr)) {
    const seen = new Set();
    for (const [i, r] of arr.entries()) { if (seen.has(r)) issues.push({ path: `$[${i}]`, code: "duplicate", message: `duplicate route ${r}` }); seen.add(r); }
  }
  return issues;
}
export function routeTable(doc) { return Array.isArray(doc) ? doc : doc.routes; }
export function loadRoutes(path) {
  const doc = readJson(path);
  const issues = validateRoutes(doc);
  if (issues.length) throw fail(`routes ${path}`, issues);
  return routeTable(doc); // always a raw string array for gates.mjs
}
export function scenarioRouteMatches(startPath, routes) {
  const path = normRoute(String(startPath).replace(/[?#].*$/, ""));
  return routes.some((r) => normRoute(String(r).replace(/[?#].*$/, "")) === path);
}

// ---- input bundle defaults from a loaded capture config (cli.mjs loadConfig adds inputPaths/selectorsPath) --------------------------------------------
export function loadCaptureInputs(cfg, { registry, contexts, routes, selectors } = {}) {
  const pick = (explicit, fallback) => (explicit ? resolve(explicit) : fallback);
  const paths = {
    registry: pick(registry, cfg.inputPaths?.registry),
    contexts: pick(contexts, cfg.inputPaths?.contexts),
    routes: pick(routes, cfg.inputPaths?.routes),
    selectors: pick(selectors, cfg.selectorsPath),
  };
  return {
    paths,
    registry: paths.registry ? loadPermissionRegistry(paths.registry) : undefined,
    contexts: paths.contexts ? loadContexts(paths.contexts) : undefined,
    routes: paths.routes ? loadRoutes(paths.routes) : undefined,
    selectorRegistry: paths.selectors ? loadSelectorRegistry(paths.selectors) : undefined,
  };
}

/** Preflight used by the harness when the CLI passes registry/selectors/routes through: each returns a list of concrete issues. */
export function checkScenarioInputs(scenario, { selectorRegistry, routes } = {}) {
  const issues = [];
  if (selectorRegistry) issues.push(...assertScenarioSelectors(scenario, selectorRegistry));
  if (routes && scenario.startPath !== undefined && !scenarioRouteMatches(scenario.startPath, routes)) issues.push(`${scenario.scenarioId ?? scenario.taskId}: startPath '${scenario.startPath}' is not in the product route table`);
  return issues;
}

export function checkFixtureAgainstRegistry(fx, registry) {
  const issues = [];
  if (!registry) return issues;
  const perms = new Set(registry.permissions ?? []); const flags = new Set(registry.flags ?? []); const ents = new Set(registry.entitlements ?? []);
  for (const u of fx.users ?? []) {
    for (const p of [...(u.permissions ?? []), ...((u.customOverrides?.grant) ?? [])]) if (!perms.has(p)) issues.push(`fixture user ${u.userKey}: permission '${p}' is not in the registry`);
    for (const f of u.flags ?? []) if (!flags.has(f)) issues.push(`fixture user ${u.userKey}: flag '${f}' is not in the registry`);
    for (const e of u.entitlements ?? []) if (!ents.has(e)) issues.push(`fixture user ${u.userKey}: entitlement '${e}' is not in the registry`);
  }
  return issues;
}
