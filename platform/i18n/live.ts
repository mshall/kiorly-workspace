// KIORLY_I18N_FR_ES, W1-WS-1: the file-reading half of the aggregator. `matrix.ts` is pure; this module reads JSON catalogues from sibling product
// checkouts (the layout CI uses: repositories cloned next to or under the workspace) and turns them into `Measured` input. Surfaces whose strings live in
// TypeScript or JavaScript objects (business-mobile modules, Dental ROWS, Radiology T, Clinic inline modules) cannot be read by a static loader:
// their repository's own CI writes a coverage artefact (`i18n-tools.mjs coverage --json`) which `ingestContractRows` merges.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { findDuplicateJsonKeys, LOCALES, type Locale, type Measured, type ReviewStatus } from "./matrix.ts";
import type { JsonLoader, Surface } from "./surfaces.ts";

/** First existing local checkout of a surface's repository under any of the given roots, or null. */
export function findRepo(surface: Surface, roots: readonly string[]): string | null {
  for (const root of roots) for (const d of surface.repoDirs) { const p = d === "." ? root : join(root, d); if (existsSync(p)) return p; }
  return null;
}

interface Loaded { tree: unknown; duplicates: number; review?: ReviewStatus; manifest?: { sourceFingerprint?: string; fingerprint?: string; keyCount?: number } }

function readJson(file: string): { tree: unknown; dups: number } | null {
  if (!existsSync(file)) return null;
  const text = readFileSync(file, "utf8");
  return { tree: JSON.parse(text), dups: findDuplicateJsonKeys(text).length };
}

function readManifest(file: string): { review?: ReviewStatus; manifest?: Loaded["manifest"] } {
  const m = `${file}.manifest.json`;
  if (!existsSync(m)) return {};
  try {
    const j = JSON.parse(readFileSync(m, "utf8")) as { review?: ReviewStatus; sourceFingerprint?: string; fingerprint?: string; keyCount?: number };
    return { review: j.review, manifest: { sourceFingerprint: j.sourceFingerprint, fingerprint: j.fingerprint, keyCount: j.keyCount } };
  } catch { return {}; }
}

function loadLanguage(repo: string, loaders: readonly JsonLoader[], lang: Locale): Loaded | null {
  const tree: Record<string, unknown> = {};
  let found = false, duplicates = 0;
  let review: ReviewStatus | undefined;
  let manifest: Loaded["manifest"];
  for (const l of loaders) {
    const dir = join(repo, l.dir);
    if (!existsSync(dir)) continue;
    if (l.style === "lang-file") {
      const f = join(dir, `${lang}.json`);
      const r = readJson(f);
      if (!r) continue;
      found = true; duplicates += r.dups;
      Object.assign(tree, r.tree as Record<string, unknown>);
      const mf = readManifest(f); review = mf.review ?? review; manifest = mf.manifest ?? manifest;
    } else {
      for (const name of readdirSync(dir).sort()) {
        if (!name.endsWith(`.${lang}.json`)) continue;
        const ns = name.slice(0, -`.${lang}.json`.length);
        const f = join(dir, name);
        const r = readJson(f);
        if (!r) continue;
        found = true; duplicates += r.dups;
        tree[ns] = r.tree;
      }
    }
  }
  return found ? { tree, duplicates, review, manifest } : null;
}

/**
 * Reads the JSON catalogues of every surface that has loaders and a local checkout. A surface whose loaders find no source-language catalogue is
 * reported `unloadable` with the reason, never silently skipped. Surfaces without loaders are left out (their cells stay as the manifest says).
 */
export function loadMeasured(surfaces: readonly Surface[], roots: readonly string[], doNotTranslate: readonly string[] = []): Record<string, Measured> {
  const out: Record<string, Measured> = {};
  for (const s of surfaces) {
    if (!s.jsonLoaders?.length) continue;
    const repo = findRepo(s, roots);
    if (!repo) continue; // repository not checked out here: the cell stays as declared
    const catalogues: Partial<Record<Locale, unknown>> = {};
    const duplicates: Partial<Record<Locale, number>> = {};
    const review: Partial<Record<Locale, ReviewStatus>> = {};
    const manifests: NonNullable<Measured["manifests"]> = {};
    for (const lang of LOCALES) {
      const l = loadLanguage(repo, s.jsonLoaders, lang);
      if (!l) continue;
      catalogues[lang] = l.tree; duplicates[lang] = l.duplicates;
      if (l.review) review[lang] = l.review;
      if (l.manifest) manifests[lang] = l.manifest;
    }
    if (catalogues.en === undefined) { out[s.id] = { catalogues, unloadable: "English source catalogue not found by the loaders in this checkout" }; continue; }
    // only a catalogue that is the surface's WHOLE set of strings can be compared key by key; a partial JSON loader (inline modules hold the rest) is labelled so
    out[s.id] = { catalogues, duplicates, review, manifests, doNotTranslate };
  }
  return out;
}
