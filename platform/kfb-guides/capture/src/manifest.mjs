// Manifest writer/merger and the bundle reader the harness uses to compute the same visibilitySignature as the delivery filter.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";

export const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
export function writeJson(p, o) { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, JSON.stringify(o, null, 2) + "\n"); }

export function emptyManifest(product) { return { schemaVersion: 1, product, records: [] }; }
export function loadManifest(path, product) { return existsSync(path) ? readJson(path) : emptyManifest(product); }

/** Replace by screenshotId, keep stable ordering by id. */
export function mergeRecords(manifest, records) {
  const map = new Map(manifest.records.map((r) => [r.screenshotId, r]));
  for (const r of records) map.set(r.screenshotId, r);
  return { ...manifest, records: [...map.values()].sort((a, b) => a.screenshotId.localeCompare(b.screenshotId)) };
}

/** Reads matrix.json + guides/*.json of a bundle. recordFor() yields the catalogue record shape the delivery filter expects (media omitted). */
export function bundleReader(bundleDir) {
  const matrix = existsSync(join(bundleDir, "matrix.json")) ? readJson(join(bundleDir, "matrix.json")) : { rows: [] };
  const gdir = join(bundleDir, "guides");
  const guides = existsSync(gdir) ? readdirSync(gdir).filter((n) => n.endsWith(".json")).map((n) => readJson(join(gdir, n))) : [];
  return {
    recordFor(taskId, locale) {
      const rows = matrix.rows.filter((r) => r.taskId === taskId && r.locale === locale);
      const article = guides.find((g) => g.taskId === taskId && g.locale === locale);
      if (!rows.length || !article) throw new Error(`bundle has no matrix rows + guide for ${taskId} (${locale}); write them before capturing so the frame signature matches delivery`);
      return { rows, article, media: [] };
    },
  };
}
