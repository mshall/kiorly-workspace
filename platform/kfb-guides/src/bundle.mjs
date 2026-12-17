// Loads a bundle directory into memory and offers per-cell views (product x locale x surface).
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const rj = (p) => JSON.parse(readFileSync(p, "utf8"));
export function loadBundle(root) {
  const inv = existsSync(join(root, "inventory.json")) ? rj(join(root, "inventory.json")) : null;
  const matrix = existsSync(join(root, "matrix.json")) ? rj(join(root, "matrix.json")) : { rows: [] };
  const manifest = existsSync(join(root, "screenshots", "manifest.json")) ? rj(join(root, "screenshots", "manifest.json")) : { records: [] };
  const gdir = join(root, "guides");
  const guides = existsSync(gdir) ? readdirSync(gdir).filter((n) => n.endsWith(".json")).sort().map((n) => ({ file: `guides/${n}`, article: rj(join(gdir, n)) })) : [];
  const approvals = existsSync(join(root, "approvals")) ? readdirSync(join(root, "approvals")).filter((n) => n.endsWith(".json")).map((n) => rj(join(root, "approvals", n))) : [];
  return { root, inventory: inv, product: inv?.product ?? matrix.product, matrix, rows: matrix.rows ?? [], manifest, records: manifest.records ?? [], guides, approvals };
}

export const LOCALES = ["ar", "en", "fr", "es"];
export const inventoryUnits = (b) => {
  const out = [];
  for (const t of b.inventory?.tasks ?? []) for (const device of t.devices) for (const locale of t.locales ?? LOCALES) {
    const na = (t.notApplicable ?? []).find((n) => n.device === device && (!n.locale || n.locale === locale));
    out.push({ task: t, taskId: t.taskId, device, locale, status: t.status, na: na?.justification ?? null });
  }
  // a locale left out of `locales` is itself a gap unless justified: surface it as N/A only when a justification exists
  for (const t of b.inventory?.tasks ?? []) if (t.locales) for (const locale of LOCALES.filter((l) => !t.locales.includes(l))) for (const device of t.devices) {
    const na = (t.notApplicable ?? []).find((n) => n.device === device && (!n.locale || n.locale === locale));
    out.push({ task: t, taskId: t.taskId, device, locale, status: t.status, na: na?.justification ?? null, localeOmitted: true });
  }
  return out;
};
export function cellView(b, locale, surface) {
  return {
    units: inventoryUnits(b).filter((u) => u.locale === locale && u.device === surface),
    rows: b.rows.filter((r) => r.locale === locale && r.device === surface),
    guides: b.guides.filter((g) => g.article.locale === locale && g.article.devices.includes(surface)),
    records: b.records.filter((r) => r.locale === locale && r.platform?.device === surface),
  };
}
