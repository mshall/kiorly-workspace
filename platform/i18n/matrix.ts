// KIORLY_I18N_FR_ES, W1-WS-1: the L01 four-locale coverage matrix aggregator (pure functions; file reading is in `live.ts`).
//
// Relation to the contract: `@kiorly/contracts/i18n` (1.90.0) ships `buildCoverageRows` for one repository's CI. This module is the workspace
// side: it owns the 28-surface manifest, adds the defect classes the founder gate L01 names that the per-repo helper does not cover (duplicate keys,
// malformed strings, rich text, Unicode hygiene, stale keys), and aggregates the per-repo results into one matrix. The two use the same row names
// where they overlap, so a per-repo artefact (`i18n-tools.mjs coverage --json`) can be ingested unchanged (`ingestContractRows`).
//
// No dependency, no I/O, no product import. Public repository: fixtures here are synthetic.
import { SURFACES, type Surface } from "./surfaces.ts";

export const LOCALES = ["ar", "en", "fr", "es"] as const;
export type Locale = (typeof LOCALES)[number];
export const SOURCE_LOCALES: readonly Locale[] = ["ar", "en"];
/** The language fr and es are translated from; Arabic travels alongside for meaning (PLAN.md section 5). */
export const TRANSLATION_SOURCE: Locale = "en";

export const DIRECTION: Readonly<Record<Locale, "rtl" | "ltr">> = { ar: "rtl", en: "ltr", fr: "ltr", es: "ltr" };
export const AUTONYM: Readonly<Record<Locale, string>> = { ar: "العربية", en: "English", fr: "Français", es: "Español" };

/** CLDR cardinal plural categories per language (the contract test compares these with Intl.PluralRules). */
export const PLURAL_CATEGORIES: Readonly<Record<Locale, readonly string[]>> = {
  ar: ["zero", "one", "two", "few", "many", "other"],
  en: ["one", "other"],
  fr: ["one", "many", "other"],
  es: ["one", "many", "other"],
};

export type ReviewStatus = "SOURCE_APPROVED" | "MACHINE_DRAFT" | "HUMAN_REVIEWED" | "NATIVE_CRITICAL_APPROVED";
export type ContentDomain = "ui" | "marketing" | "seo" | "error" | "messaging" | "clinical" | "consent" | "financial" | "legal";
export const REVIEW_RANK: Readonly<Record<ReviewStatus, number>> = { MACHINE_DRAFT: 1, HUMAN_REVIEWED: 2, NATIVE_CRITICAL_APPROVED: 3, SOURCE_APPROVED: 4 };
/** Lowest review status that may be shown, per content domain (mirrors the contract `DOMAIN_POLICY`; a test keeps the two equal when the contract is present). */
export const MIN_REVIEW: Readonly<Record<ContentDomain, ReviewStatus>> = {
  ui: "MACHINE_DRAFT", error: "MACHINE_DRAFT", marketing: "MACHINE_DRAFT", seo: "HUMAN_REVIEWED", messaging: "HUMAN_REVIEWED",
  clinical: "NATIVE_CRITICAL_APPROVED", consent: "NATIVE_CRITICAL_APPROVED", financial: "NATIVE_CRITICAL_APPROVED", legal: "NATIVE_CRITICAL_APPROVED",
};
export const isCriticalDomain = (d: ContentDomain): boolean => MIN_REVIEW[d] === "NATIVE_CRITICAL_APPROVED";

// ---------------------------------------------------------------------------------------------------------------------------------------------
// String-level checks
// ---------------------------------------------------------------------------------------------------------------------------------------------

/** Flattens a nested catalogue to dotted keys; arrays become `key.0`; numbers and booleans are stringified. */
export function flatten(tree: unknown, prefix = "", out: Record<string, string> = {}): Record<string, string> {
  if (typeof tree === "string") { out[prefix] = tree; return out; }
  if (typeof tree === "number" || typeof tree === "boolean") { out[prefix] = String(tree); return out; }
  if (Array.isArray(tree)) { tree.forEach((v, i) => flatten(v, prefix ? `${prefix}.${i}` : String(i), out)); return out; }
  if (tree && typeof tree === "object") for (const [k, v] of Object.entries(tree as Record<string, unknown>)) flatten(v, prefix ? `${prefix}.${k}` : k, out);
  return out;
}

const ICU_TYPES = new Set(["plural", "select", "selectordinal"]);

/**
 * Interpolation names of a string, sorted, with duplicates kept: `{{name}}`, `{{name, number}}` (i18next), `{name}` and `{n, plural, one {..} other {..}}` (ICU,
 * nested arguments included), `%s`, `%d`, `%1$s`, and `$t(key)` nesting. A name is what a translator must not change.
 */
export function placeholdersOf(s: string): string[] {
  const out: string[] = [];
  let rest = s.replace(/\$t\(\s*([^)\s]+)[^)]*\)/g, (_m, k: string) => { out.push(`$t(${k})`); return " "; });
  rest = rest.replace(/\{\{\s*([A-Za-z_][\w.]*)\s*(?:,[^}]*)?\}\}/g, (_m, n: string) => { out.push(`{{${n}}}`); return " "; });
  rest = rest.replace(/%(\d+\$)?[sdfi]/g, (m) => { out.push(m); return " "; });
  const icu = (text: string): void => {
    for (let i = 0; i < text.length; i++) {
      if (text[i] !== "{") continue;
      let depth = 0, j = i;
      for (; j < text.length; j++) { if (text[j] === "{") depth++; else if (text[j] === "}") { depth--; if (depth === 0) break; } }
      if (depth !== 0) return; // unbalanced: reported by `malformedReasons`
      const body = text.slice(i + 1, j);
      const head = /^\s*([A-Za-z_][\w.]*)\s*(?:,\s*([A-Za-z]+)\s*(?:,([\s\S]*))?)?$/.exec(body);
      if (head) {
        out.push(`{${head[1]}}`);
        if (head[2] && ICU_TYPES.has(head[2]) && head[3]) {
          for (const m of head[3].matchAll(/(?:=\d+|[A-Za-z]+)\s*\{/g)) {
            const open = head[3].indexOf("{", m.index);
            let d = 0, k = open;
            for (; k < head[3].length; k++) { if (head[3][k] === "{") d++; else if (head[3][k] === "}") { d--; if (d === 0) break; } }
            icu(head[3].slice(open + 1, k));
          }
        }
      }
      i = j;
    }
  };
  icu(rest);
  return out.sort();
}

/** Tags and entities of a rich-text string: `<b>`, `</b>`, `<0>`, `<br/>`, `&amp;`, `&#160;`. Sorted multiset. */
export function richTokensOf(s: string): string[] {
  const out: string[] = [];
  for (const m of s.matchAll(/<(\/?)([A-Za-z][A-Za-z0-9-]*|\d+)\s*(\/?)>/g)) out.push(`<${m[1]}${m[2]!.toLowerCase()}${m[3]}>`);
  for (const m of s.matchAll(/&(#\d+|#x[0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);/g)) out.push(`&${m[1]};`);
  return out.sort();
}

/** Reasons a string is syntactically broken regardless of language: unbalanced braces or tags, stray `{{`/`}}`, a `<` that opens no tag. */
export function malformedReasons(s: string): string[] {
  const why: string[] = [];
  let depth = 0;
  for (const c of s) { if (c === "{") depth++; else if (c === "}") { depth--; if (depth < 0) break; } }
  if (depth !== 0) why.push("unbalanced-braces");
  const stack: string[] = [];
  let tagBad = false;
  for (const m of s.matchAll(/<(\/?)([A-Za-z][A-Za-z0-9-]*|\d+)\s*(\/?)>/g)) {
    if (m[3]) continue; // self-closing
    const name = m[2]!.toLowerCase();
    if (!m[1]) { if (!/^(br|hr|img|wbr)$/.test(name)) stack.push(name); }
    else if (stack.pop() !== name) tagBad = true;
  }
  if (tagBad || stack.length > 0) why.push("unbalanced-tags");
  if (/<\/?[A-Za-z][^<>]*(?=<|$)/.test(s)) why.push("unterminated-tag");
  if (/\{\{[^}]*$/.test(s) || /^[^{]*\}\}/.test(s)) why.push("unterminated-interpolation");
  return why;
}

/** Unicode hygiene: not NFC, replacement character, lone surrogate, control characters, bidi embeddings and overrides, zero-width space and BOM, mojibake. */
export function unicodeIssues(s: string): string[] {
  const why: string[] = [];
  if (s.normalize("NFC") !== s) why.push("not-nfc");
  if (s.includes("�")) why.push("replacement-character");
  if (/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(s)) why.push("lone-surrogate");
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(s)) why.push("control-character");
  if (/[‪-‮]/.test(s)) why.push("bidi-embedding-or-override");
  if (/[​﻿⁠]/.test(s)) why.push("zero-width-or-bom");
  if (/Ã[\u0080-¿]|Â[ -¿]|Ø[§¨©ª«¬]|â€[™œ\u009D\u0093\u0094]/.test(s)) why.push("mojibake");
  return why;
}

/** Duplicate keys inside one JSON document (JSON.parse silently keeps the last). Returns the dotted paths that were defined more than once. */
export function findDuplicateJsonKeys(text: string): string[] {
  const dups: string[] = [];
  const path: string[] = [];
  const seen: Set<string>[] = [];
  let i = 0;
  const ws = (): void => { while (i < text.length && /\s/.test(text[i]!)) i++; };
  const str = (): string => {
    const start = ++i;
    while (i < text.length && text[i] !== '"') { if (text[i] === "\\") i++; i++; }
    const raw = text.slice(start, i); i++;
    try { return JSON.parse(`"${raw}"`) as string; } catch { return raw; }
  };
  const value = (): void => {
    ws();
    const c = text[i];
    if (c === "{") {
      i++; seen.push(new Set()); ws();
      if (text[i] === "}") { i++; seen.pop(); return; }
      for (;;) {
        ws(); const k = str(); ws(); i++; // ':'
        const set = seen[seen.length - 1]!;
        if (set.has(k)) dups.push([...path, k].join(".")); else set.add(k);
        path.push(k); value(); path.pop(); ws();
        if (text[i] === ",") { i++; continue; }
        i++; break; // '}'
      }
      seen.pop();
    } else if (c === "[") {
      i++; ws();
      if (text[i] === "]") { i++; return; }
      let n = 0;
      for (;;) { path.push(String(n++)); value(); path.pop(); ws(); if (text[i] === ",") { i++; continue; } i++; break; }
    } else if (c === '"') str();
    else { while (i < text.length && !/[,\]}\s]/.test(text[i]!)) i++; }
  };
  try { value(); } catch { /* malformed JSON is reported by the loader */ }
  return dups;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Catalogue comparison
// ---------------------------------------------------------------------------------------------------------------------------------------------

const PLURAL_SUFFIX = /^(.*)_(zero|one|two|few|many|other)$/;

/** Same algorithm as `contentFingerprint` in `@kiorly/contracts/i18n` (non-cryptographic, order-independent): a test pins a known value so a drift is caught. */
export function contentFingerprint(flat: Readonly<Record<string, string>>): string {
  let h1 = 0x811c9dc5, h2 = 0xcbf29ce4;
  const feed = (s: string): void => { for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0; h2 = Math.imul(h2 ^ (c + 0x9e), 0x01000193) >>> 0; } h1 = Math.imul(h1 ^ 0xff, 0x01000193) >>> 0; h2 = Math.imul(h2 ^ 0xfe, 0x01000193) >>> 0; };
  for (const k of Object.keys(flat).sort()) { feed(k); feed(flat[k]!); }
  return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
}

export interface Metrics {
  sourceKeys: number;
  present: number;
  /** In the source, absent in the target. */
  missing: number;
  /** In the target, absent in the source (a key that was removed or renamed upstream); plural forms the language needs are not stale. */
  stale: number;
  /** Present but blank (whitespace and zero-width only). */
  empty: number;
  /** Identical to the source and not on the do-not-translate list: probably untranslated. Reported; gates only when `gateSame` is set. */
  sameAsSource: number;
  placeholderMismatch: number;
  richTextMismatch: number;
  malformed: number;
  unicode: number;
  /** Duplicate keys inside one file, passed in by the loader (it has the raw text). */
  duplicate: number;
  /** 1 when the sidecar manifest says the translation was made from an older source (source fingerprint differs), or its own fingerprint or key count no longer matches the file. */
  staleBundle: number;
  pluralIncomplete: number;
  /** One source string translated two different ways inside the same surface. Reported, not gating (the glossary lint gates terms). */
  inconsistent: number;
  translatedPct: number;
  complete: boolean;
}

export interface CompareOptions {
  locale: Locale;
  doNotTranslate?: readonly string[];
  duplicate?: number;
  /** The sidecar manifest of the translated file (`kiorly.i18n.bundle/1`): its fingerprints are compared with the files. */
  manifest?: { sourceFingerprint?: string; fingerprint?: string; keyCount?: number };
  gateSame?: boolean;
  /** Keys that exist on purpose only in this language (for example Arabic dual forms are covered by plural logic, not here). */
  allowExtra?: readonly string[];
}

const blank = (v: string): boolean => v.replace(/[\s​-‏⁠﻿]/g, "") === "";

export function compareCatalogues(sourceTree: unknown, targetTree: unknown, opts: CompareOptions): Metrics {
  const source = flatten(sourceTree);
  const flat = flatten(targetTree);
  const dnt = new Set(opts.doNotTranslate ?? []);
  const allow = new Set(opts.allowExtra ?? []);
  // placeholders a plural group may use: the union over the source forms of the group (a `one` form may drop the count but never add a variable)
  const groupPh = new Map<string, Set<string>>();
  for (const [k, v] of Object.entries(source)) { const m = PLURAL_SUFFIX.exec(k); if (m) { const set = groupPh.get(m[1]!) ?? new Set<string>(); placeholdersOf(v).forEach((p) => set.add(p)); groupPh.set(m[1]!, set); } }
  let missing = 0, empty = 0, same = 0, ph = 0, rich = 0, bad = 0, uni = 0, present = 0;
  const bySource = new Map<string, Set<string>>();
  for (const [k, src] of Object.entries(source)) {
    const v = flat[k];
    if (v === undefined) { missing++; continue; }
    present++;
    if (blank(v)) { empty++; continue; }
    if (v === src && !dnt.has(src) && /\p{L}{3,}/u.test(src)) same++;
    if (malformedReasons(v).length) bad++;
    if (unicodeIssues(v).length) uni++;
    const pm = PLURAL_SUFFIX.exec(k);
    if (pm && groupPh.has(pm[1]!)) { if (placeholdersOf(v).some((p) => !groupPh.get(pm[1]!)!.has(p))) ph++; }
    else if (placeholdersOf(src).join("\u0000") !== placeholdersOf(v).join("\u0000")) ph++;
    if (richTokensOf(src).join("\u0000") !== richTokensOf(v).join("\u0000")) rich++;
    if (!dnt.has(src)) { const set = bySource.get(src) ?? new Set<string>(); set.add(v); bySource.set(src, set); }
  }
  let stale = 0;
  for (const k of Object.keys(flat)) { if (k in source || allow.has(k)) continue; const pm = PLURAL_SUFFIX.exec(k); if (!(pm && groupPh.has(pm[1]!))) stale++; }
  const groups = new Map<string, Set<string>>();
  for (const k of Object.keys(flat)) { const m = PLURAL_SUFFIX.exec(k); if (m) { const g = groups.get(m[1]!) ?? new Set<string>(); g.add(m[2]!); groups.set(m[1]!, g); } }
  let pluralIncomplete = 0;
  for (const forms of groups.values()) if (PLURAL_CATEGORIES[opts.locale].some((c) => !forms.has(c))) pluralIncomplete++;
  const inconsistent = [...bySource.values()].filter((s) => s.size > 1).length;
  const total = Object.keys(source).length;
  const duplicate = opts.duplicate ?? 0;
  const mf = opts.manifest;
  const staleBundle = mf && ((mf.sourceFingerprint !== undefined && mf.sourceFingerprint !== contentFingerprint(source)) || (mf.fingerprint !== undefined && mf.fingerprint !== contentFingerprint(flat)) || (mf.keyCount !== undefined && mf.keyCount !== Object.keys(flat).length)) ? 1 : 0;
  const translated = Math.max(0, present - empty - same);
  return {
    sourceKeys: total, present, missing, stale, empty, sameAsSource: same, placeholderMismatch: ph, richTextMismatch: rich, malformed: bad, unicode: uni, duplicate, staleBundle, pluralIncomplete, inconsistent,
    translatedPct: total === 0 ? 100 : Math.round((translated / total) * 1000) / 10,
    complete: missing + stale + empty + ph + rich + bad + uni + duplicate + staleBundle + pluralIncomplete + (opts.gateSame ? same : 0) === 0,
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Matrix
// ---------------------------------------------------------------------------------------------------------------------------------------------

export type CellState =
  | "SOURCE" // ar or en: authored by Kiorly (T0), counted
  | "NOT_STARTED" // fr or es: no catalogue yet (Wave 3)
  | "NO_CATALOGUE" // the surface has no key catalogue (routes, templates, columns, settings): tracked by its work package, not by keys
  | "MEASURED" // a catalogue was loaded and compared
  | "UNLOADABLE"; // a catalogue exists but no loader could read it from this checkout (counted by the repo's own CI artefact instead)

export interface Cell {
  surface: string;
  locale: Locale;
  state: CellState;
  review: ReviewStatus | null;
  /** Keys in this language (declared for SOURCE cells, measured for MEASURED cells). */
  keys: number | null;
  /** `own`: the language's text may be shown for this domain at this review status. `source-fallback`: users see the approved source instead (critical copy not yet native-approved). */
  servedAs: "own" | "source-fallback" | null;
  metrics?: Metrics;
  detail?: string;
}

export interface Matrix {
  schema: "kiorly.i18n.coverage-matrix/1";
  programme: "KIORLY_I18N_FR_ES";
  surfaces: number;
  locales: readonly Locale[];
  cells: Cell[];
  totals: { cells: number; byState: Record<CellState, number>; declaredKeys: Record<"ar" | "en", number>; catalogueSurfaces: number };
}

const CATALOGUE_KINDS = new Set(["json-catalogue", "inline-catalogue", "content-pairs"]);
export const hasCatalogue = (s: Surface): boolean => CATALOGUE_KINDS.has(s.kind);

export interface Measured {
  /** Catalogues by language as loaded from files (nested JSON trees). Must contain the translation source. */
  catalogues: Partial<Record<Locale, unknown>>;
  review?: Partial<Record<Locale, ReviewStatus>>;
  duplicates?: Partial<Record<Locale, number>>;
  manifests?: Partial<Record<Locale, { sourceFingerprint?: string; fingerprint?: string; keyCount?: number }>>;
  doNotTranslate?: readonly string[];
  /** Surfaces whose loader could not read the files in this checkout. */
  unloadable?: string;
}

const servedAs = (s: Surface, review: ReviewStatus): "own" | "source-fallback" => (REVIEW_RANK[review] >= REVIEW_RANK[MIN_REVIEW[s.domain]] ? "own" : "source-fallback");

/** Builds the matrix. With no `measured` input it is fully deterministic (the committed offline matrix); a measured surface replaces its fr and es cells. */
export function buildMatrix(measured: Readonly<Record<string, Measured>> = {}, surfaces: readonly Surface[] = SURFACES): Matrix {
  const cells: Cell[] = [];
  for (const s of surfaces) {
    const m = measured[s.id];
    for (const locale of LOCALES) {
      const isSource = SOURCE_LOCALES.includes(locale);
      if (!hasCatalogue(s)) { cells.push({ surface: s.id, locale, state: "NO_CATALOGUE", review: isSource ? "SOURCE_APPROVED" : null, keys: null, servedAs: null, detail: s.kind }); continue; }
      if (m?.unloadable) { cells.push({ surface: s.id, locale, state: "UNLOADABLE", review: null, keys: null, servedAs: null, detail: m.unloadable }); continue; }
      if (isSource && !m) { cells.push({ surface: s.id, locale, state: "SOURCE", review: "SOURCE_APPROVED", keys: s.declared[locale as "ar" | "en"], servedAs: "own" }); continue; }
      if (!m || m.catalogues[locale] === undefined) {
        if (m && isSource) { cells.push({ surface: s.id, locale, state: "UNLOADABLE", review: null, keys: null, servedAs: null, detail: "source catalogue not found in this checkout" }); continue; }
        cells.push({ surface: s.id, locale, state: isSource ? "SOURCE" : "NOT_STARTED", review: isSource ? "SOURCE_APPROVED" : null, keys: isSource ? s.declared[locale as "ar" | "en"] : null, servedAs: isSource ? "own" : null }); continue;
      }
      const review = m.review?.[locale] ?? (isSource ? "SOURCE_APPROVED" : "MACHINE_DRAFT");
      const base = locale === TRANSLATION_SOURCE ? m.catalogues.en : m.catalogues[TRANSLATION_SOURCE];
      const metrics = compareCatalogues(base, m.catalogues[locale], { locale, doNotTranslate: m.doNotTranslate, duplicate: m.duplicates?.[locale], manifest: m.manifests?.[locale] });
      cells.push({ surface: s.id, locale, state: "MEASURED", review, keys: Object.keys(flatten(m.catalogues[locale])).length, servedAs: servedAs(s, review), metrics });
    }
  }
  const byState: Record<CellState, number> = { SOURCE: 0, NOT_STARTED: 0, NO_CATALOGUE: 0, MEASURED: 0, UNLOADABLE: 0 };
  for (const c of cells) byState[c.state]++;
  const sum = (loc: "ar" | "en") => surfaces.reduce((a, s) => a + (hasCatalogue(s) ? (s.declared[loc] ?? 0) : 0), 0);
  return { schema: "kiorly.i18n.coverage-matrix/1", programme: "KIORLY_I18N_FR_ES", surfaces: surfaces.length, locales: LOCALES, cells, totals: { cells: cells.length, byState, declaredKeys: { ar: sum("ar"), en: sum("en") }, catalogueSurfaces: surfaces.filter(hasCatalogue).length } };
}

export interface GateOptions {
  /** Languages the gate applies to (default fr and es). */
  locales?: readonly Locale[];
  /** Surfaces whose language is switched on in the environment under test, by language. A listed surface with no measured catalogue fails. */
  enabled?: Readonly<Record<string, readonly Locale[]>>;
}

/** Problems that fail L01 (empty list = pass). A cell that is NOT_STARTED passes unless the language is enabled for that surface. */
export function evaluateGate(matrix: Matrix, opts: GateOptions = {}): string[] {
  const locales = opts.locales ?? ["fr", "es"];
  const problems: string[] = [];
  for (const c of matrix.cells) {
    if (!locales.includes(c.locale)) continue;
    const enabled = opts.enabled?.[c.surface]?.includes(c.locale) ?? false;
    if (c.state === "MEASURED" && c.metrics && !c.metrics.complete) {
      const m = c.metrics;
      const parts = (["missing", "stale", "empty", "placeholderMismatch", "richTextMismatch", "malformed", "unicode", "duplicate", "staleBundle", "pluralIncomplete"] as const).filter((k) => m[k] > 0).map((k) => `${k}=${m[k]}`);
      problems.push(`${c.surface}/${c.locale}: ${parts.join(", ")}`);
    } else if (enabled && c.state !== "MEASURED") problems.push(`${c.surface}/${c.locale}: enabled but state is ${c.state}`);
  }
  return problems;
}

/** Ingests rows written by the contract tool (`i18n-tools.mjs coverage --json`) as MEASURED cells; missing rows leave the cell as it was. */
export interface ContractRow { surface: string; repo?: string; locale: string; review: ReviewStatus; sourceKeys: number; present: number; missing: number; extra: number; empty: number; sameAsSource: number; placeholderMismatch: number; pluralIncomplete: number; translatedPct: number; complete: boolean }
export function ingestContractRows(matrix: Matrix, rows: readonly ContractRow[], surfaces: readonly Surface[] = SURFACES): Matrix {
  const byId = new Map(surfaces.map((s) => [s.id, s]));
  const cells = matrix.cells.map((c) => {
    const r = rows.find((x) => x.surface === c.surface && x.locale === c.locale);
    const s = byId.get(c.surface);
    if (!r || !s) return c;
    const metrics: Metrics = { sourceKeys: r.sourceKeys, present: r.present, missing: r.missing, stale: r.extra, empty: r.empty, sameAsSource: r.sameAsSource, placeholderMismatch: r.placeholderMismatch, richTextMismatch: 0, malformed: 0, unicode: 0, duplicate: 0, staleBundle: 0, pluralIncomplete: r.pluralIncomplete, inconsistent: 0, translatedPct: r.translatedPct, complete: r.complete };
    return { ...c, state: "MEASURED" as const, review: r.review, keys: r.present, servedAs: servedAs(s, r.review), metrics, detail: "contract artefact (no rich text, Unicode or duplicate-key checks)" };
  });
  const byState: Record<CellState, number> = { SOURCE: 0, NOT_STARTED: 0, NO_CATALOGUE: 0, MEASURED: 0, UNLOADABLE: 0 };
  for (const c of cells) byState[c.state]++;
  return { ...matrix, cells, totals: { ...matrix.totals, byState } };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------------------------------------------------------------------------

const n = (v: number | null): string => (v === null ? "-" : v.toLocaleString("en-US"));

export function renderMatrixMarkdown(matrix: Matrix, surfaces: readonly Surface[] = SURFACES): string {
  const cell = (id: string, l: Locale) => matrix.cells.find((c) => c.surface === id && c.locale === l)!;
  const stateText = (c: Cell): string => (c.state === "MEASURED" ? `${c.metrics!.complete ? "PASS" : "OPEN"} ${c.metrics!.translatedPct}%` : c.state === "SOURCE" ? "source" : c.state === "NOT_STARTED" ? "not started" : c.state === "NO_CATALOGUE" ? "work item" : "unloadable");
  const lines: string[] = [];
  lines.push("# KIORLY_I18N_FR_ES: L01 coverage matrix", "");
  lines.push("Generated by `platform/i18n/cli.ts matrix --write` from the surface manifest `platform/i18n/surfaces.ts`. Do not edit by hand: the workspace test `platform/test/i18n-matrix.test.ts` fails when this file differs from the manifest. Counts are the 16 Dec 2026 baseline (LOCAL_VERIFIED, `BASELINE_INVENTORY.md`); fr and es are NOT_STARTED until a Wave 3 package writes a catalogue and a live run (`cli.ts matrix --live`) or a per-repo artefact replaces the cell with measured numbers.", "");
  lines.push(`Surfaces: ${matrix.surfaces}. Languages: ${matrix.locales.join(", ")}. Cells: ${matrix.totals.cells} (surface x language). Surfaces with a key catalogue: ${matrix.totals.catalogueSurfaces}; the rest are route tables, templates, columns or settings tracked by their work package.`, "");
  lines.push(`Declared keys per source language across catalogue surfaces (a floor where a count is not scripted): ar ${n(matrix.totals.declaredKeys.ar)}, en ${n(matrix.totals.declaredKeys.en)}. Cells by state: ${(Object.entries(matrix.totals.byState) as [string, number][]).map(([k, v]) => `${k} ${v}`).join(", ")}.`, "");
  lines.push("| # | Surface | Repo | Kind | Tier | ar keys | en keys | fr | es | Deploy on merge |", "|---:|---|---|---|---|---:|---:|---|---|---|");
  for (const s of surfaces) lines.push(`| ${s.row} | ${s.name} | ${s.repo} | ${s.kind} | ${s.tier} | ${n(hasCatalogue(s) ? s.declared.ar : null)} | ${n(hasCatalogue(s) ? s.declared.en : null)} | ${stateText(cell(s.id, "fr"))} | ${stateText(cell(s.id, "es"))} | ${s.deploy} |`);
  const measured = matrix.cells.filter((c) => c.state === "MEASURED");
  if (measured.length) {
    lines.push("", "## Measured cells", "", "| Surface | Lang | Review | Served as | Source keys | Missing | Stale | Empty | Same as source | Placeholder | Rich text | Malformed | Unicode | Duplicate | Stale bundle | Plural | L01 |", "|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|");
    for (const c of measured) { const m = c.metrics!; lines.push(`| ${c.surface} | ${c.locale} | ${c.review} | ${c.servedAs} | ${m.sourceKeys} | ${m.missing} | ${m.stale} | ${m.empty} | ${m.sameAsSource} | ${m.placeholderMismatch} | ${m.richTextMismatch} | ${m.malformed} | ${m.unicode} | ${m.duplicate} | ${m.staleBundle} | ${m.pluralIncomplete} | ${m.complete ? "PASS" : "OPEN"} |`); }
  }
  lines.push("", "## What a cell can fail on", "", "A measured cell fails L01 on any of: missing key, stale key (in the target, not in the source), blank string, duplicate key in one file, malformed string (unbalanced braces or tags), interpolation-name drift (`{{x}}`, `{x}`, ICU arguments, `%s`, `$t()`), rich-text drift (tags and entities), incomplete plural group (ar six forms, en two, fr and es three), or a Unicode defect (not NFC, replacement character, lone surrogate, control character, bidi override, zero-width space or BOM, mojibake). Strings identical to the source are reported (`Same as source`) and are a second-pass review list, not a failure, unless the run asks for it. CMS, native and async assets are tracked as their own L01 children in `ACCEPTANCE_L01_L18.md`.", "");
  return lines.join("\n") + "\n";
}
