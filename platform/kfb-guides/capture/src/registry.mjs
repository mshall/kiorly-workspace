// data-kfb-id selector registry: loader + validator + scenario preflight.
// The registry is additive: it lists element ids a product exposes (or is asked to expose) as [data-kfb-id="<id>"] for the guide capture steps.
// Proposals (status "proposed", presentInProduct false) live in the workspace until the product build ships the hooks.
import { readFileSync } from "node:fs";
import { validate } from "../../src/jsonschema.mjs";
import { schemaHooks } from "../../src/validate.mjs";
import { schemaPath } from "./fixture.mjs";

export const selectorFor = (elementId) => `[data-kfb-id="${elementId}"]`;

/** Validate a selector registry document. Returns issues [{path, code, message}]. */
export function validateSelectorRegistry(doc) {
  const issues = validate(doc, schemaPath("selector-registry.schema.json"), schemaHooks()).map((e) => ({ path: e.path, code: e.code, message: e.message }));
  const add = (path, code, message) => issues.push({ path, code, message });
  if (!doc || !Array.isArray(doc.selectors)) return issues;
  const seen = new Set();
  doc.selectors.forEach((s, i) => {
    const p = `$.selectors[${i}]`;
    if (!s || typeof s !== "object") return;
    if (s.selector !== selectorFor(s.elementId)) add(p + ".selector", "selectorMismatch", `selector must be ${selectorFor(s.elementId)}`);
    const key = `${s.taskId}|${s.stepId}|${s.elementId}`;
    if (seen.has(key)) add(p, "duplicate", `duplicate selector ${key}`);
    seen.add(key);
    if (typeof s.guideId === "string" && typeof s.taskId === "string") {
      const verb = s.taskId.split(":")[1] ?? "";
      if (!s.guideId.startsWith("g.") || !s.guideId.endsWith(`.${verb}`)) add(p + ".guideId", "guideTaskMismatch", `guideId ${s.guideId} does not end with the task verb for ${s.taskId}`);
    }
  });
  return issues;
}

/** Load a selector registry; returns the document plus lookup maps (byTask: taskId -> Map(stepId -> entries[])). */
export function loadSelectorRegistry(path) {
  const doc = JSON.parse(readFileSync(path, "utf8"));
  const issues = validateSelectorRegistry(doc);
  if (issues.length) throw Object.assign(new Error(`selector registry invalid: ${issues.map((i) => `${i.path} ${i.code} ${i.message}`).join("; ")}`), { issues });
  const byTask = new Map();
  for (const s of doc.selectors) {
    if (!byTask.has(s.taskId)) byTask.set(s.taskId, new Map());
    const steps = byTask.get(s.taskId);
    if (!steps.has(s.stepId)) steps.set(s.stepId, []);
    steps.get(s.stepId).push(s);
  }
  return { ...doc, byTask, elementIds: new Set(doc.selectors.map((s) => s.elementId)) };
}

/** All selector entries registered for a task (flattened across steps). */
export function selectorsForTask(registry, taskId) {
  if (!registry?.byTask) return [];
  const steps = registry.byTask.get(taskId);
  return steps ? [...steps.values()].flat() : [];
}

/** Selector entries registered for one task step. */
export function selectorsForStep(registry, taskId, stepId) {
  return registry?.byTask?.get(taskId)?.get(stepId) ?? [];
}

/** Every element id a scenario references: capture target, annotations, waitFor, expected/allowed/forbidden controls and action targets. */
export function scenarioElementIds(scenario) {
  const out = new Set();
  const add = (id) => { if (typeof id === "string" && id) out.add(id); };
  for (const step of scenario.steps ?? []) {
    for (const a of step.actions ?? []) add(a.target);
    const cap = step.capture ?? {};
    add(cap.targetElementId);
    for (const a of cap.annotations ?? []) add(a.elementId);
    for (const id of cap.waitFor ?? []) add(id);
    for (const id of cap.expectedControls ?? []) add(id);
    for (const id of cap.allowedControls ?? []) add(id);
    for (const id of cap.forbiddenControls ?? []) add(id);
  }
  return [...out];
}

/** Additive preflight: every element id the scenario references must be registered for its task; extra registered selectors are allowed. */
export function assertScenarioSelectors(scenario, registry) {
  const issues = [];
  if (!registry) return issues;
  const registered = new Set(selectorsForTask(registry, scenario.taskId).map((s) => s.elementId));
  for (const id of scenarioElementIds(scenario)) if (!registered.has(id)) issues.push(`${scenario.scenarioId ?? scenario.taskId}: data-kfb-id '${id}' is not registered for ${scenario.taskId}`);
  return issues;
}
