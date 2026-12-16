// KIORLY_I18N_FR_ES, W1-WS-1: glossary lint. Two jobs:
//   1. `lintGlossary`: the glossary file itself is sound (founder rows exact, discharge and sign-out can never be confused, no ambiguous English source,
//      do-not-translate list complete, no retired brand word).
//   2. `lintCatalogue`: a French or Spanish catalogue obeys the glossary (a source string that IS a glossary term carries the term, forbidden crossovers
//      are absent, brand and code tokens survive, formal address, Spanish inverted punctuation).
// Pure functions, no I/O, no dependency. Wired into `npm test` by `test/i18n-glossary-lint.test.ts`.
import { flatten } from "./matrix.ts";

export type Severity = "error" | "warning";
export interface Finding { severity: Severity; rule: string; key?: string; term?: string; message: string }

export type Lang = "fr" | "es";
export interface GlossaryTerm {
  id: string; en: string; ar: string; fr: string; es: string;
  domain: string; origin: "FOUNDER_SEED" | "SEED_PROPOSED";
  enSource?: string[]; keyHints?: string[]; exceptKeys?: string[];
  neverUse?: Partial<Record<Lang, string[]>>; note?: string;
}
export interface Glossary {
  schema: string;
  terms: GlossaryTerm[];
  doNotTranslate: Record<string, unknown>;
  informalAddress?: { fr?: string[]; es?: string[] };
}

const DOMAINS = new Set(["ui", "error", "marketing", "seo", "messaging", "clinical", "consent", "financial", "legal"]);

/** The founder's rows (brief of 16 Dec 2026). The lint compares the glossary with these constants, so an edit of a founder row cannot pass. */
export const FOUNDER_ROWS: Readonly<Record<string, { en: string; fr: string; es: string }>> = Object.freeze({
  book_appointment: { en: "Book an appointment", fr: "Prendre rendez-vous", es: "Reservar una cita" },
  reschedule: { en: "Reschedule", fr: "Déplacer le rendez-vous", es: "Cambiar la cita" },
  health_record: { en: "Health record", fr: "Dossier médical", es: "Historia clínica" },
  amount_due: { en: "Amount due", fr: "Montant à payer", es: "Importe pendiente" },
  add_funds: { en: "Add funds", fr: "Créditer le solde", es: "Recargar saldo" },
});
/** Founder rule: the medical-discharge term must never mean logout. */
export const DISCHARGE_TERM = "discharge_clinical";
export const SIGN_OUT_TERM = "sign_out";

/** Terms the founder named for the actors of a transaction (acceptance L04 and L08). All must exist. */
export const REQUIRED_ACTOR_TERMS = ["patient", "practitioner", "establishment", "payer", "bill_recipient"] as const;

const RETIRED = ["kio", "rex"].join("");

export const norm = (s: string): string =>
  s.normalize("NFC").replace(/[\u00A0\u202F]/g, " ").replace(/[’‘]/g, "'").replace(/\.\.\.|…/g, "").replace(/[\s.:!?¿¡]+$/u, "").replace(/^[¿¡\s]+/u, "").replace(/\s+/g, " ").trim().toLowerCase();

const esc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
/** Whole-word (Unicode letters and digits) occurrence of a phrase, case-insensitive. */
export function containsPhrase(text: string, phrase: string): boolean {
  return new RegExp(`(?<![\\p{L}\\p{N}])${esc(phrase.normalize("NFC")).replace(/\s+/g, "\\s+")}(?![\\p{L}\\p{N}])`, "iu").test(text.normalize("NFC"));
}
/** Same, but case-sensitive: brand names and codes. */
export function containsToken(text: string, token: string): boolean {
  return new RegExp(`(?<![\\p{L}\\p{N}])${esc(token)}(?![\\p{L}\\p{N}])`, "u").test(text);
}

const variants = (expected: string): string[] => [expected, ...expected.split("/").map((x) => x.trim()).filter(Boolean)].map(norm);

export function literalDoNotTranslate(g: Glossary): string[] {
  const out: string[] = [];
  for (const k of ["brandAndProducts", "thirdPartyNames", "standardsAndCodes", "imagingModalities", "currencyAndUnits", "emergencyNumber"]) {
    const v = g.doNotTranslate[k];
    if (Array.isArray(v)) out.push(...(v as string[]));
  }
  // longest first so "Kiorly Clinic" is judged before "Kiorly"
  return [...new Set(out)].sort((a, b) => b.length - a.length);
}

const err = (rule: string, message: string, extra: Partial<Finding> = {}): Finding => ({ severity: "error", rule, message, ...extra });
const warn = (rule: string, message: string, extra: Partial<Finding> = {}): Finding => ({ severity: "warning", rule, message, ...extra });

export function lintGlossary(g: Glossary, rawText?: string): Finding[] {
  const f: Finding[] = [];
  if (typeof g.schema !== "string" || !g.schema.startsWith("kiorly.i18n.glossary/")) f.push(err("schema", "schema must be kiorly.i18n.glossary/<n>"));
  if (!Array.isArray(g.terms) || g.terms.length === 0) { f.push(err("schema", "terms must be a non-empty array")); return f; }
  const byId = new Map<string, GlossaryTerm>();
  const sources = new Map<string, string>();
  for (const t of g.terms) {
    if (!/^[a-z][a-z0-9_]*$/.test(t.id ?? "")) { f.push(err("id", `bad id ${JSON.stringify(t.id)}`)); continue; }
    if (byId.has(t.id)) f.push(err("id", `duplicate id ${t.id}`, { term: t.id }));
    byId.set(t.id, t);
    for (const l of ["en", "ar", "fr", "es"] as const) if (typeof t[l] !== "string" || t[l].trim() === "") f.push(err("missing-language", `${t.id}: ${l} is empty`, { term: t.id }));
    if (!DOMAINS.has(t.domain)) f.push(err("domain", `${t.id}: unknown domain ${t.domain}`, { term: t.id }));
    if (t.origin !== "FOUNDER_SEED" && t.origin !== "SEED_PROPOSED") f.push(err("origin", `${t.id}: origin must be FOUNDER_SEED or SEED_PROPOSED`, { term: t.id }));
    for (const rx of [...(t.keyHints ?? []), ...(t.exceptKeys ?? [])]) { try { new RegExp(rx); } catch { f.push(err("regex", `${t.id}: invalid pattern ${rx}`, { term: t.id })); } }
    for (const s of t.enSource ?? []) {
      const n = norm(s), prev = sources.get(n);
      if (prev && prev !== t.id) f.push(err("ambiguous-source", `English source "${s}" maps to both ${prev} and ${t.id}`, { term: t.id }));
      sources.set(n, t.id);
    }
    for (const l of ["fr", "es"] as const) for (const bad of t.neverUse?.[l] ?? []) if (containsPhrase(t[l], bad)) f.push(err("self-forbidden", `${t.id}: ${l} wording "${t[l]}" contains its own forbidden form "${bad}"`, { term: t.id }));
    if (t.origin === "FOUNDER_SEED" && !(t.id in FOUNDER_ROWS) && t.id !== DISCHARGE_TERM) f.push(err("founder-row", `${t.id} claims FOUNDER_SEED but is not a founder row`, { term: t.id }));
  }
  for (const [id, row] of Object.entries(FOUNDER_ROWS)) {
    const t = byId.get(id);
    if (!t) { f.push(err("founder-row", `founder row ${id} is missing`, { term: id })); continue; }
    if (t.origin !== "FOUNDER_SEED") f.push(err("founder-row", `${id} must stay FOUNDER_SEED`, { term: id }));
    for (const l of ["en", "fr", "es"] as const) if (t[l] !== row[l]) f.push(err("founder-row", `${id}.${l} is "${t[l]}" but the founder row is "${row[l]}"`, { term: id }));
  }
  for (const id of REQUIRED_ACTOR_TERMS) if (!byId.has(id)) f.push(err("required-term", `the founder-named actor term ${id} is missing`, { term: id }));
  const dis = byId.get(DISCHARGE_TERM), out = byId.get(SIGN_OUT_TERM);
  if (!dis || !out) f.push(err("discharge-logout", "both discharge_clinical and sign_out must exist"));
  else {
    if (dis.origin !== "FOUNDER_SEED") f.push(err("discharge-logout", "discharge_clinical must stay FOUNDER_SEED", { term: DISCHARGE_TERM }));
    for (const l of ["fr", "es"] as const) {
      const d = norm(dis[l]), o = norm(out[l]);
      if (d === o || d.includes(o) || o.includes(d)) f.push(err("discharge-logout", `${l}: the discharge wording "${dis[l]}" and the sign-out wording "${out[l]}" overlap`));
      if (!(out.neverUse?.[l]?.length) || !(dis.neverUse?.[l]?.length)) f.push(err("discharge-logout", `${l}: both discharge_clinical and sign_out need neverUse forms`));
      // each term must forbid the other's wording inside its own strings: the discharge strings may never say "Se déconnecter", the sign-out strings never "Sortie"
      if (!(dis.neverUse?.[l] ?? []).some((w) => norm(w) === o)) f.push(err("discharge-logout", `${l}: discharge_clinical must list the sign-out wording "${out[l]}" in neverUse`));
      const head = norm(dis[l].split(/[ (]/)[0] ?? "");
      if (!(out.neverUse?.[l] ?? []).some((w) => norm(w) === head)) f.push(err("discharge-logout", `${l}: sign_out must list the discharge headword "${head}" in neverUse`));
    }
  }
  for (const l of ["fr", "es"] as const) {
    const seen = new Map<string, string>();
    for (const t of g.terms) { const n = norm(t[l]); const prev = seen.get(n); if (prev && prev !== t.id) f.push(warn("homograph", `${l}: "${t[l]}" is the wording of both ${prev} and ${t.id}`, { term: t.id })); seen.set(n, t.id); }
  }
  const dnt = literalDoNotTranslate(g);
  for (const must of ["Kiorly", "Kiorly for Business", "Kiorly Passport", "Kiorly Pay", "Kiorly Clinic", "Kiorly Nurse", "Kiorly Pharmacy", "Kiorly Lab", "Kiorly Radiology", "Kiorly Dental", "Kiorly Migration Hub", "Health Twin", "EGP", "FHIR", "DICOM", "WhatsApp"]) if (!dnt.includes(must)) f.push(err("do-not-translate", `do-not-translate list lacks ${must}`));
  const text = rawText ?? JSON.stringify(g);
  if (new RegExp(RETIRED, "i").test(text)) f.push(err("retired-brand", "the glossary contains the retired brand word"));
  return f;
}

export interface CatalogueLintOptions {
  /** Findings are reported with this surface id prefix in the message. */
  surface?: string;
  /** Key-path patterns (regex source) whose strings are exempt from glossary matching (for example reference data). */
  skipKeys?: string[];
}

const stripTokens = (s: string): string => s.replace(/https?:\/\/\S+/g, " ").replace(/\{\{[^}]*\}\}|\{[^}]*\}|%(\d+\$)?[sdfi]|<[^>]+>/g, " ");

/**
 * Lints one translated catalogue against the glossary. `source` is the flattened English catalogue, `target` the flattened fr or es catalogue.
 * Errors fail the gate; warnings go to the second-pass review list.
 */
export function lintCatalogue(g: Glossary, source: Record<string, string>, target: Record<string, string>, lang: Lang, opts: CatalogueLintOptions = {}): Finding[] {
  const f: Finding[] = [];
  const skip = (opts.skipKeys ?? []).map((r) => new RegExp(r));
  const bySource = new Map<string, GlossaryTerm>();
  for (const t of g.terms) for (const s of t.enSource ?? []) bySource.set(norm(s), t);
  const hinted = g.terms.filter((t) => t.keyHints?.length).map((t) => ({ t, rx: t.keyHints!.map((r) => new RegExp(r)) }));
  const dnt = literalDoNotTranslate(g);
  const informal = g.informalAddress?.[lang] ?? [];
  const at = (m: string): string => (opts.surface ? `${opts.surface}: ${m}` : m);
  for (const [key, tv] of Object.entries(target)) {
    if (skip.some((r) => r.test(key))) continue;
    const sv = source[key];
    if (sv === undefined || tv.trim() === "") continue;
    const lk = key.toLowerCase();
    const exempt = (t: GlossaryTerm): boolean => (t.exceptKeys ?? []).some((r) => new RegExp(r).test(lk));
    const exact = bySource.get(norm(sv));
    const denoted = new Set<GlossaryTerm>();
    if (exact && !exempt(exact)) {
      denoted.add(exact);
      if (!variants(exact[lang]).includes(norm(tv))) f.push(err("glossary-mismatch", at(`"${tv}" for source "${sv}" must be "${exact[lang]}" (term ${exact.id})`), { key, term: exact.id }));
    }
    for (const h of hinted) if (!exempt(h.t) && h.rx.some((r) => r.test(lk))) denoted.add(h.t);
    for (const t of denoted) for (const bad of t.neverUse?.[lang] ?? []) {
      if (containsPhrase(tv, bad)) {
        const cross = t.id === DISCHARGE_TERM || t.id === SIGN_OUT_TERM;
        f.push(err(cross ? "discharge-logout-crossover" : "forbidden-term", at(`"${tv}" uses "${bad}", forbidden for ${t.id}`), { key, term: t.id }));
      }
    }
    for (const tok of dnt) if (containsToken(sv, tok) && !containsToken(tv, tok)) f.push(err("do-not-translate", at(`"${tok}" is in the source but missing or altered in "${tv}"`), { key }));
    const plain = stripTokens(tv);
    for (const w of informal) if (containsPhrase(plain, w)) f.push(warn("informal-address", at(`"${w}" in "${tv}": formal register is vous / usted`), { key }));
    if (lang === "es") {
      const q = (plain.match(/\?/g) ?? []).length, iq = (plain.match(/¿/g) ?? []).length;
      const e = (plain.match(/!/g) ?? []).length, ie = (plain.match(/¡/g) ?? []).length;
      if (q > iq) f.push(err("es-inverted-punctuation", at(`"${tv}" has ? without ¿`), { key }));
      if (e > ie) f.push(err("es-inverted-punctuation", at(`"${tv}" has ! without ¡`), { key }));
    } else {
      if (/[\p{L}\p{N})\]»][?!;:]/u.test(plain.replace(/\d:\d/g, "00"))) f.push(warn("fr-punctuation-space", at(`"${tv}": French sets a no-break space before ? ! ; :`), { key }));
      if (/"[^"]+"/.test(plain)) f.push(warn("fr-quotes", at(`"${tv}": French uses « » quotation marks`), { key }));
    }
  }
  return f;
}

/** Convenience: nested catalogues in, findings out. */
export function lintTrees(g: Glossary, sourceTree: unknown, targetTree: unknown, lang: Lang, opts: CatalogueLintOptions = {}): Finding[] {
  return lintCatalogue(g, flatten(sourceTree), flatten(targetTree), lang, opts);
}

export const errorsOf = (f: readonly Finding[]): Finding[] => f.filter((x) => x.severity === "error");
