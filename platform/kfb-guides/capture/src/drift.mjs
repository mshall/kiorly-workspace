// Source hashing and drift detection. A published frame is invalidated when a source that drives it changes: its view's UI, permissions, workflow or its locale's translations.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

function listFiles(p) {
  if (!existsSync(p)) throw new Error(`source path missing: ${p}`);
  const st = statSync(p);
  if (st.isFile()) return [p];
  return readdirSync(p).sort().flatMap((n) => (n === "node_modules" || n.startsWith(".") ? [] : listFiles(join(p, n))));
}
function hashPaths(root, paths) {
  const h = createHash("sha256");
  for (const rel of [...paths].sort()) for (const f of listFiles(join(root, rel))) { h.update(f.slice(root.length)); h.update("\0"); h.update(readFileSync(f)); h.update("\0"); }
  return h.digest("hex");
}

/** config.sources = { ui: { "*": [paths], "<sourceView>": [paths] }, permission: [paths], workflow: [paths], translation: { "<locale>": [paths] } } */
export function computeSourceHashes(sources, root) {
  const out = {};
  for (const [view, paths] of Object.entries(sources.ui ?? {})) out[`ui:${view}`] = hashPaths(root, paths);
  if (sources.permission) out.permission = hashPaths(root, sources.permission);
  if (sources.workflow) out.workflow = hashPaths(root, sources.workflow);
  for (const [loc, paths] of Object.entries(sources.translation ?? {})) out[`translation:${loc}`] = hashPaths(root, paths);
  return out;
}

/** The subset of hashes that can change a given frame. */
export function hashesFor(all, { locale, sourceView }) {
  const out = {};
  for (const k of ["ui:*", `ui:${sourceView}`, "permission", "workflow", `translation:${locale}`]) if (all[k]) out[k] = all[k];
  return out;
}

export const reasonOf = (key) => key.split(":")[0];

/** Compare stored hashes with current ones. A frame with no stored hash for a key that now exists counts as drifted (it was captured before that source was tracked). */
export function detectDrift(records, currentAll) {
  const drifted = [];
  for (const r of records) {
    const now = hashesFor(currentAll, { locale: r.locale, sourceView: r.sourceView });
    const was = r.build?.sourceHashes ?? {};
    const keys = Object.keys(now).filter((k) => was[k] !== now[k]);
    const reasons = [...new Set(keys.map(reasonOf))];
    if (keys.length) drifted.push({ screenshotId: r.screenshotId, scenario: r.scenario, reasons, keys });
  }
  return { drifted, staleScenarios: [...new Set(drifted.map((d) => d.scenario))].sort(), staleIds: drifted.map((d) => d.screenshotId) };
}

export function markInvalidated(manifest, drift, at) {
  const ids = new Map(drift.drifted.map((d) => [d.screenshotId, d.reasons[0]]));
  return { ...manifest, records: manifest.records.map((r) => (ids.has(r.screenshotId) ? { ...r, invalidated: { reason: ids.get(r.screenshotId), at } } : r)) };
}
