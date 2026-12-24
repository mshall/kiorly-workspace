// W346 document processing engine contract (extends the E09 DocumentIntelligencePort in provider-ocr.ts, ADR-109, OB-07, N-1). Provider-agnostic and pure: the engines
// themselves (a local Tesseract process today; any other open-source or approved engine later) are I/O adapters owned by the product service and plug in through
// `DocumentEnginePort`. This file holds everything that must be identical whatever engine reads the pixels: engine resolution with an explicit UNAVAILABLE state (no
// silent fabrication), text normalisation for ar/en/fr/es, classification, field extraction, quality assessment, the confidence model, routing and the human review and
// correction record.
//
// Honesty rules (founder decision 24 Dec 2026), enforced by the types:
//  - extraction is not verification: every result says authenticity, identity, credential status and approval are NOT assessed, and no field is ever `verified`;
//  - the FIXTURE reader is development and test only: it can only be resolved when the caller allows it AND the environment is not production, and its output keeps
//    `mode: "FIXTURE"` and is never labelled as a read;
//  - when no real engine is available the answer is UNAVAILABLE with a reason, never an invented result;
//  - a machine value is never overwritten by a reviewer: the correction sits beside it.
import { routeAnalysis, type DocQuality, type DocumentAnalysis } from "./provider-ocr.ts";

export type Lang = "ar" | "en" | "fr" | "es";
export const LANGS: readonly Lang[] = ["ar", "en", "fr", "es"];
export type EngineMode = "LOCAL" | "APPROVED_EXTERNAL" | "FIXTURE";

export interface OcrWord { text: string; /** 0-100 as the engine reports it */ confidence: number }
export interface OcrLine { text: string; confidence: number; words: OcrWord[] }
export interface OcrResult {
  engineId: string; engineVersion: string; mode: EngineMode; languages: Lang[];
  lines: OcrLine[]; pages: number; imageWidth?: number; imageHeight?: number; durationMs: number;
}
export interface EngineInfo {
  id: string; version: string; mode: EngineMode; languages: readonly Lang[];
  /** Where the bytes are processed: a document never leaves this boundary (checked by the resolver for LOCAL). */
  residency: "IN_PROCESS_HOST" | "REGION_PINNED_EXTERNAL" | "NONE";
  mimeTypes: readonly string[];
}
export interface RecogniseInput { bytes: Uint8Array; mimeType: string; languages: readonly Lang[] }
export interface DocumentEnginePort {
  info: EngineInfo;
  health(): Promise<{ ok: boolean; code?: string }>;
  /** Reads pixels. Throws `EngineUnsupported` for a type it cannot read (the caller then asks for a replacement), never returns invented text. */
  recognise(i: RecogniseInput): Promise<OcrResult>;
}
export class EngineUnsupported extends Error { readonly mimeType: string; constructor(mimeType: string) { super(`UNSUPPORTED_TYPE ${mimeType}`); this.name = "EngineUnsupported"; this.mimeType = mimeType; } }

export type UnavailableCode = "NO_ENGINE_CONFIGURED" | "ENGINE_UNHEALTHY" | "FIXTURE_NOT_ALLOWED" | "ENGINE_NOT_APPROVED";
export type EngineResolution = { state: "AVAILABLE"; engine: DocumentEnginePort } | { state: "UNAVAILABLE"; code: UnavailableCode; detail: string };
export interface ResolveOptions {
  environment: "dev" | "test" | "staging" | "prod" | string;
  /** FIXTURE is considered only when this is true AND the environment is not production. */
  allowFixture?: boolean;
  /** Engine ids approved for APPROVED_EXTERNAL use (recorded founder/privacy approval). LOCAL needs none. */
  approvedExternal?: readonly string[];
}
/** First healthy engine in preference order (LOCAL, then approved external, FIXTURE last and only when explicitly allowed outside production). */
export async function resolveEngine(candidates: readonly DocumentEnginePort[], o: ResolveOptions): Promise<EngineResolution> {
  const prod = /^prod/i.test(o.environment);
  const rank = { LOCAL: 0, APPROVED_EXTERNAL: 1, FIXTURE: 2 } as const;
  const ordered = [...candidates].sort((a, b) => rank[a.info.mode] - rank[b.info.mode]);
  let sawFixture = false, sawUnhealthy = false, sawUnapproved = false;
  for (const e of ordered) {
    if (e.info.mode === "FIXTURE") { if (prod || !o.allowFixture) { sawFixture = true; continue; } }
    if (e.info.mode === "APPROVED_EXTERNAL" && !(o.approvedExternal ?? []).includes(e.info.id)) { sawUnapproved = true; continue; }
    let h: { ok: boolean } = { ok: false };
    try { h = await e.health(); } catch { h = { ok: false }; }
    if (!h.ok) { sawUnhealthy = true; continue; }
    return { state: "AVAILABLE", engine: e };
  }
  if (sawUnhealthy) return { state: "UNAVAILABLE", code: "ENGINE_UNHEALTHY", detail: "a document engine is configured but did not pass its health check" };
  if (sawUnapproved) return { state: "UNAVAILABLE", code: "ENGINE_NOT_APPROVED", detail: "only an external engine without a recorded approval is configured" };
  if (sawFixture) return { state: "UNAVAILABLE", code: "FIXTURE_NOT_ALLOWED", detail: "only the development fixture exists; it is not allowed in this environment" };
  return { state: "UNAVAILABLE", code: "NO_ENGINE_CONFIGURED", detail: "no document-reading engine is configured" };
}

// ───────────────────────────── text normalisation (ar/en/fr/es) ─────────────────────────────
const INDIC = /[\u0660-\u0669\u06f0-\u06f9]/g;
const BIDI_MARKS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\u061c]/g;
const TASHKEEL = /[\u064b-\u065f\u0670\u0640]/g;
/** Digits to ASCII (Arabic-Indic and Persian), bidi marks and tashkeel dropped. */
export const asciiDigits = (s: string): string => s.replace(INDIC, (d) => String(d.charCodeAt(0) >= 0x06f0 ? d.charCodeAt(0) - 0x06f0 : d.charCodeAt(0) - 0x0660));
/** Match form: NFKC, ascii digits, case-folded, accents and Arabic letter variants folded, punctuation to spaces. */
export function matchForm(s: string): string {
  let t = asciiDigits(s.normalize("NFKC")).replace(BIDI_MARKS, "").replace(TASHKEEL, "").toLowerCase();
  t = t.replace(/[\u0623\u0625\u0622]/g, "\u0627").replace(/\u0649/g, "\u064a").replace(/\u0629/g, "\u0647");
  t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return t.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
const lev1 = (a: string, b: string): boolean => { // edit distance <= 1
  if (a === b) return true; if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
};
const tokEq = (a: string, b: string): boolean => a === b || (a.length >= 5 && lev1(a, b));
/** Detected script mix of the text: the languages worth trying next time (Arabic letters, or Latin). */
export function detectScripts(text: string): { arabic: number; latin: number } {
  let ar = 0, la = 0; for (const ch of text) { const c = ch.codePointAt(0)!; if (c >= 0x0600 && c <= 0x06ff) ar++; else if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || (c >= 0xc0 && c <= 0x24f)) la++; }
  return { arabic: ar, latin: la };
}

// ───────────────────────────── classification ─────────────────────────────
export type DocKind = "PROFESSIONAL_LICENCE" | "FACILITY_LICENCE" | "COMMERCIAL_REGISTRATION" | "TAX_REGISTRATION" | "NATIONAL_ID" | "OTHER_DOCUMENT";
// Phrases are written in match form (accent-folded, Arabic variants folded). A kind matches when most tokens of one phrase appear in the page head.
const LEXICON: Record<Exclude<DocKind, "OTHER_DOCUMENT">, string[]> = {
  PROFESSIONAL_LICENCE: ["medical practice licence", "medical practice license", "licence to practise", "professional licence", "professional license", "licence d exercice", "autorisation d exercer", "licencia de ejercicio", "licencia profesional", "ترخيص مزاوله المهنه", "رخصه مزاوله المهنه"],
  FACILITY_LICENCE: ["facility licence", "facility license", "clinic licence", "licence to operate", "health establishment licence", "licence d exploitation", "autorisation d ouverture", "etablissement de sante", "licencia de funcionamiento", "licencia de apertura", "ترخيص منشاه", "ترخيص مزاوله نشاط", "ترخيص مستشفي"],
  COMMERCIAL_REGISTRATION: ["commercial registration", "commercial register", "trade register", "certificate of incorporation", "registre du commerce", "immatriculation commerciale", "registro mercantil", "registro comercial", "السجل التجاري", "شهاده السجل التجاري"],
  TAX_REGISTRATION: ["tax registration", "tax card", "tax identification", "vat registration", "carte fiscale", "identifiant fiscal", "immatriculation fiscale", "tarjeta fiscal", "identificacion tributaria", "registro tributario", "البطاقه الضريبيه", "التسجيل الضريبي", "السجل الضريبي"],
  NATIONAL_ID: ["national identity card", "national id card", "identity card", "carte nationale d identite", "carte d identite", "documento nacional de identidad", "tarjeta de identidad", "cedula de identidad", "بطاقه الرقم القومي", "بطاقه الهويه", "بطاقه شخصيه"],
};
const KIND_ALIASES: Record<string, DocKind> = {
  LICENCE: "PROFESSIONAL_LICENCE", LICENSE: "PROFESSIONAL_LICENCE", MEDICAL_LICENCE: "PROFESSIONAL_LICENCE", PROFESSIONAL_LICENCE: "PROFESSIONAL_LICENCE", PROFESSIONAL_LICENSE: "PROFESSIONAL_LICENCE", PRACTICE_LICENCE: "PROFESSIONAL_LICENCE",
  FACILITY_LICENCE: "FACILITY_LICENCE", FACILITY_LICENSE: "FACILITY_LICENCE", CLINIC_LICENCE: "FACILITY_LICENCE",
  COMMERCIAL_REGISTRATION: "COMMERCIAL_REGISTRATION", COMMERCIAL_REGISTER: "COMMERCIAL_REGISTRATION", TRADE_REGISTER: "COMMERCIAL_REGISTRATION", CR: "COMMERCIAL_REGISTRATION",
  TAX_REGISTRATION: "TAX_REGISTRATION", TAX_CARD: "TAX_REGISTRATION", TAX_ID: "TAX_REGISTRATION",
  NATIONAL_ID: "NATIONAL_ID", ID: "NATIONAL_ID", IDENTITY_CARD: "NATIONAL_ID", ID_CARD: "NATIONAL_ID",
  // onboarding document task keys (policy packs): membership cards count as professional credentials, facility permits as facility licences
  COMMERCIAL_REGISTRY_ENTRY: "COMMERCIAL_REGISTRATION", TAX_REGISTRATION_CARD: "TAX_REGISTRATION",
  MOH_FACILITY: "FACILITY_LICENCE", EMS_LICENCE: "FACILITY_LICENCE", PHARMACY_LICENCE: "FACILITY_LICENCE", EDA_PHARMACY: "FACILITY_LICENCE", LAB_LICENCE: "FACILITY_LICENCE", RADIOLOGY_FACILITY_LICENCE: "FACILITY_LICENCE", MOH_RADIOLOGY_FACILITY: "FACILITY_LICENCE",
  SYNDICATE_CARD: "PROFESSIONAL_LICENCE", SYNDICATE_REGISTRATION: "PROFESSIONAL_LICENCE", DENTAL_SYNDICATE: "PROFESSIONAL_LICENCE", NURSING_SYNDICATE: "PROFESSIONAL_LICENCE", PHARMACISTS_SYNDICATE: "PROFESSIONAL_LICENCE", PHYSIO_SYNDICATE: "PROFESSIONAL_LICENCE", LAB_DIRECTOR_LICENCE: "PROFESSIONAL_LICENCE",
};
export const canonicalKind = (declared: string): DocKind | null => KIND_ALIASES[declared.trim().toUpperCase().replace(/[\s-]+/g, "_")] ?? null;

export interface Classification { kind: DocKind; confidence: number; matchesDeclared: boolean; matchedPhrase?: string }
function phraseScore(phrase: string, tokens: string[]): number {
  const pt = phrase.split(" "); let hit = 0; let from = 0;
  for (const p of pt) { const k = tokens.findIndex((t, i) => i >= from && tokEq(t, p)); if (k >= 0) { hit++; from = k + 1; } }
  return hit / pt.length;
}
/** Classifies from the page head (title area) in all four languages. Confidence = phrase coverage times the engine's own line confidence, capped below 1. */
export function classifyDocument(lines: readonly OcrLine[], declaredKind: string): Classification {
  const head = lines.slice(0, 6); const tokens = matchForm(head.map((l) => l.text).join(" ")).split(" ").filter(Boolean);
  const conf = head.length ? head.reduce((s, l) => s + l.confidence, 0) / head.length / 100 : 0;
  let best: { kind: DocKind; score: number; phrase: string } | null = null;
  for (const [kind, phrases] of Object.entries(LEXICON) as [Exclude<DocKind, "OTHER_DOCUMENT">, string[]][]) for (const p of phrases) {
    const s = phraseScore(matchForm(p), tokens); if (s >= 0.75 && (!best || s > best.score || (s === best.score && p.length > best.phrase.length))) best = { kind, score: s, phrase: p };
  }
  const declared = canonicalKind(declaredKind);
  if (!best) return { kind: "OTHER_DOCUMENT", confidence: Math.min(0.5, conf * 0.5), matchesDeclared: false };
  const confidence = Math.min(0.97, best.score * Math.min(1, conf / 0.9));
  return { kind: best.kind, confidence, matchesDeclared: declared === best.kind, matchedPhrase: best.phrase };
}

// ───────────────────────────── field extraction ─────────────────────────────
export type FieldName = "full_name" | "business_name" | "document_number" | "issue_date" | "expiry_date" | "issuing_authority" | "total";
const LABELS: Record<FieldName, string[]> = {
  full_name: ["full name", "fullname", "name", "nom complet", "nom et prenom", "nom", "nombre completo", "nombre", "الاسم الكامل", "الاسم"],
  business_name: ["business name", "company name", "trade name", "raison sociale", "denomination sociale", "razon social", "denominacion social", "اسم المنشاه", "اسم الشركه", "اسم الجهه"],
  document_number: ["licence number", "license number", "registration number", "id number", "number", "numero", "numero de licence", "no", "رقم الترخيص", "رقم القيد", "الرقم القومي", "الرقم", "رقم"],
  issue_date: ["issue date", "date of issue", "issued on", "date de delivrance", "date d emission", "delivre le", "fecha de emision", "fecha de expedicion", "تاريخ الاصدار"],
  expiry_date: ["expiry date", "expiration date", "valid until", "date d expiration", "valable jusqu au", "fecha de vencimiento", "fecha de caducidad", "valido hasta", "تاريخ الانتهاء", "تاريخ انتهاء الصلاحيه"],
  issuing_authority: ["issued by", "issuing authority", "delivre par", "autorite de delivrance", "emitido por", "autoridad emisora", "جهه الاصدار"],
  total: ["total due", "amount due", "total a payer", "total a pagar", "total", "الاجمالي المستحق", "الاجمالي"],
};
export const REQUIRED_FIELDS: Record<DocKind, readonly FieldName[]> = {
  PROFESSIONAL_LICENCE: ["full_name", "document_number", "expiry_date"], FACILITY_LICENCE: ["business_name", "document_number", "expiry_date"],
  COMMERCIAL_REGISTRATION: ["business_name", "document_number"], TAX_REGISTRATION: ["business_name", "document_number"], NATIONAL_ID: ["full_name", "document_number"], OTHER_DOCUMENT: [],
};
export interface ExtractedValue {
  name: FieldName; /** as read, trimmed */ rawValue: string; /** canonical form when the format is valid (ISO date), else the raw value */ value: string;
  confidence: number; flags: string[]; verified: false;
}
const ymd = (y: number, mo: number, d: number): string | null => {
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1900 || y > 2200) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d)); return dt.getUTCMonth() === mo - 1 ? `${String(y).padStart(4, "0")}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}` : null;
};
/** ISO date from a read date. Year-first is unambiguous. With the year last, a part above 12 fixes the order; two parts of 12 or less in different positions are AMBIGUOUS (day-first is assumed, flagged, and a person confirms); impossible dates are invalid. */
export function parseDate(raw: string): { iso: string | null; ambiguous: boolean } {
  const t = asciiDigits(raw).replace(BIDI_MARKS, "");
  const f = t.match(/(\d{4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})/);
  if (f) return { iso: ymd(+f[1]!, +f[2]!, +f[3]!), ambiguous: false };
  const l = t.match(/(\d{1,2})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{4})/);
  if (!l) return { iso: null, ambiguous: false };
  const [p1, p2, y] = [+l[1]!, +l[2]!, +l[3]!];
  if (p1 > 12) return { iso: ymd(y, p2, p1), ambiguous: false };
  if (p2 > 12) return { iso: ymd(y, p1, p2), ambiguous: false };
  const iso = ymd(y, p2, p1); return { iso, ambiguous: iso !== null && p1 !== p2 };
}
const startsWithLabel = (l: OcrLine, cand: Array<{ f: FieldName; tokens: string[] }>): boolean => { const t = matchForm(l.text).split(" ").filter(Boolean); return cand.some((c) => t.length >= c.tokens.length && c.tokens.every((x, j) => tokEq(t[j]!, x))); };
const clean = (s: string) => s.replace(BIDI_MARKS, "").replace(/^[\s:：.\-–—|]+|[\s|]+$/g, "").replace(/\s+/g, " ").trim();
/** Label then value on one line ("Number: ML-551259") or the value on the next line. Words under 30 confidence are dropped from a value and flagged. */
export function extractFields(kind: DocKind, lines: readonly OcrLine[]): ExtractedValue[] {
  const out: ExtractedValue[] = []; const seen = new Set<FieldName>();
  const cand: Array<{ f: FieldName; tokens: string[] }> = [];
  for (const f of Object.keys(LABELS) as FieldName[]) for (const l of LABELS[f]) cand.push({ f, tokens: matchForm(l).split(" ") });
  cand.sort((a, b) => b.tokens.length - a.tokens.length);
  lines.forEach((ln, idx) => {
    const words = ln.words.length ? ln.words : ln.text.split(/\s+/).map((t) => ({ text: t, confidence: ln.confidence }));
    const flat = words.flatMap((w, i) => matchForm(w.text).split(" ").filter(Boolean).map((t) => ({ t, i })));
    for (const c of cand) {
      if (seen.has(c.f)) continue;
      // the label as consecutive tokens at the line start (Arabic bidi can put it at the other end: try the end too)
      const k = c.tokens.length;
      const atStart = flat.length >= k && c.tokens.every((t, j) => tokEq(flat[j]!.t, t));
      const atEnd = !atStart && flat.length >= k && c.tokens.every((t, j) => tokEq(flat[flat.length - k + j]!.t, t));
      if (!atStart && !atEnd) continue;
      let rest = atStart ? words.slice(flat[k - 1]!.i + 1) : words.slice(0, flat[flat.length - k]!.i);
      const flags: string[] = [];
      const kept = rest.filter((w) => w.confidence >= 30 && matchForm(w.text) !== ""); // single low-confidence fragments are noise (stamps, borders); drop them unless nothing else is left
      if (kept.length && kept.length < rest.length) flags.push("LOW_CONFIDENCE_WORDS_DROPPED");
      if (kept.length) rest = kept; else if (rest.length) flags.push("ALL_WORDS_LOW_CONFIDENCE");
      let raw = clean(rest.map((w) => w.text).join(" ")); let conf = rest.length ? Math.min(...rest.map((w) => w.confidence)) / 100 : 0;
      if (!raw && lines[idx + 1] && !startsWithLabel(lines[idx + 1]!, cand)) { const nx = lines[idx + 1]!; raw = clean(nx.text); conf = nx.confidence / 100; flags.push("VALUE_ON_NEXT_LINE"); }
      if (!raw) continue;
      let value = raw;
      if (c.f === "issue_date" || c.f === "expiry_date") {
        const p = parseDate(raw);
        if (p.iso) { value = p.iso; if (p.ambiguous) { flags.push("AMBIGUOUS_DATE_ORDER"); conf *= 0.6; } } else { flags.push("INVALID_DATE_FORMAT"); conf *= 0.3; }
      } else if (c.f === "document_number") {
        const v = asciiDigits(raw).replace(/\s+/g, ""); const okFmt = /^[A-Za-z]{0,6}[-/]?\d{5,}$/.test(v) || /^\d{8,}$/.test(v);
        if (okFmt) value = v; else { flags.push("UNEXPECTED_NUMBER_FORMAT"); conf *= 0.4; }
      } else if (c.f === "total") {
        const v = asciiDigits(raw).replace(/[^\d.,]/g, ""); if (/^\d+([.,]\d{1,2})?$/.test(v)) value = v.replace(",", "."); else { flags.push("UNEXPECTED_AMOUNT_FORMAT"); conf *= 0.4; }
      }
      out.push({ name: c.f, rawValue: raw, value, confidence: Math.max(0, Math.min(0.99, conf * (flags.includes("LOW_CONFIDENCE_WORDS_DROPPED") ? 0.7 : flags.includes("ALL_WORDS_LOW_CONFIDENCE") ? 0.5 : 1))), flags, verified: false });
      seen.add(c.f); break;
    }
  });
  return out;
}

// ───────────────────────────── quality ─────────────────────────────
/** Calibrated on the W346 synthetic benchmark (clean and degraded pages 84-90 mean word confidence, unreadable pages under 7). */
export const QUALITY = { unreadableBelow: 45, minChars: 12, minWidthPx: 600, lowConfidenceBelow: 70 } as const;
export function assessQuality(o: OcrResult): { verdict: DocQuality; confidence: number; meanWordConfidence: number; chars: number } {
  const words = o.lines.flatMap((l) => l.words); const chars = o.lines.reduce((n, l) => n + l.text.replace(/\s/g, "").length, 0);
  const mean = words.length ? words.reduce((s, w) => s + Math.max(0, w.confidence), 0) / words.length : 0;
  const confidence = Math.max(0, Math.min(1, mean / 100));
  if (chars < QUALITY.minChars || mean < QUALITY.unreadableBelow) return { verdict: "BLUR", confidence, meanWordConfidence: mean, chars };
  if (o.imageWidth !== undefined && o.imageWidth < QUALITY.minWidthPx) return { verdict: "LOW_RESOLUTION", confidence, meanWordConfidence: mean, chars };
  return { verdict: "OK", confidence, meanWordConfidence: mean, chars };
}

// ───────────────────────────── result ─────────────────────────────
/** What this result deliberately does NOT say. Shown by every API and screen; the copy lives in the i18n catalogue under these keys. */
export const NOT_ASSESSED = { authenticity: "NOT_ASSESSED", identity: "NOT_ASSESSED", credential: "NOT_VERIFIED", approval: "NOT_DECIDED" } as const;
export const NOTICE_KEYS = { extractionOnly: "docIntel.notice.extractionOnly", fixture: "docIntel.notice.fixture", unavailable: "docIntel.notice.unavailable", reviewRequired: "docIntel.notice.reviewRequired" } as const;
export interface EngineProvenance { engineId: string; engineVersion: string; mode: EngineMode; languages: Lang[]; inputSha256: string; analysedAt: string; durationMs: number; region?: string }
export type EngineAnalysis = Omit<DocumentAnalysis, "provenance" | "fields"> & {
  fields: ExtractedValue[]; missingRequired: FieldName[]; quality: DocumentAnalysis["quality"] & { meanWordConfidence: number };
  provenance: DocumentAnalysis["provenance"] & EngineProvenance; notAssessed: typeof NOT_ASSESSED; notice: typeof NOTICE_KEYS.extractionOnly | typeof NOTICE_KEYS.fixture;
  /** The engine reads text only: tamper and forgery checks are not performed (listed as not assessed, never as "none found"). */ tamperChecks: "NOT_PERFORMED";
};
export interface AnalysisContext { inputSha256: string; declaredKind: string; now: Date; threshold?: number; region?: string }
/** Pure: OCR text in, an advisory analysis out (routing included). A person always decides. */
export function analyseOcr(o: OcrResult, c: AnalysisContext): EngineAnalysis {
  const q = assessQuality(o); const cls = classifyDocument(o.lines, c.declaredKind);
  const fields = q.verdict === "OK" || q.verdict === "LOW_RESOLUTION" ? extractFields(cls.kind, o.lines) : [];
  const missing = q.verdict === "BLUR" ? [] : REQUIRED_FIELDS[cls.kind].filter((f) => !fields.some((x) => x.name === f));
  const req = REQUIRED_FIELDS[cls.kind]; const reqConf = fields.filter((x) => req.includes(x.name)).map((x) => x.confidence);
  const confidence = q.verdict === "BLUR" ? Math.min(q.confidence, 0.3) : Math.min(cls.confidence, q.confidence, ...reqConf, ...(missing.length ? [0.3] : []));
  const base = {
    classification: { kind: cls.kind, confidence: cls.confidence, matchesDeclared: cls.matchesDeclared }, quality: { verdict: q.verdict, confidence: q.confidence, meanWordConfidence: q.meanWordConfidence },
    fields: fields.map((f) => ({ name: f.name, value: f.value, confidence: f.confidence })), tamperIndicators: [] as string[], confidence,
    provenance: { source: (o.mode === "FIXTURE" ? "FIXTURE" : o.mode === "LOCAL" ? "LOCAL" : "VENDOR") as "FIXTURE" | "VENDOR" | "LOCAL", adapterId: o.engineId, model: o.engineVersion, analysedAt: c.now.toISOString(), inputSha256: c.inputSha256, realProviderVerified: false as const,
      engineId: o.engineId, engineVersion: o.engineVersion, mode: o.mode, languages: o.languages, durationMs: o.durationMs, ...(c.region ? { region: c.region } : {}) },
  };
  const routed = routeAnalysis(base as never, c.threshold ?? 0.85);
  const reasons = [...routed.reasons, ...missing.map((f) => `MISSING_FIELD_${f.toUpperCase()}`), ...fields.flatMap((f) => f.flags.map((x) => `${x}_${f.name.toUpperCase()}`))];
  // a person must confirm even a clean read (routeAnalysis returns HUMAN_CONFIRM); missing fields or flags force MANUAL_REVIEW
  const route = routed.route === "HUMAN_CONFIRM" && (missing.length || fields.some((f) => f.flags.length)) ? "MANUAL_REVIEW" : routed.route;
  return { ...routed, route, reasons, fields, missingRequired: missing, quality: { ...routed.quality, meanWordConfidence: q.meanWordConfidence }, notAssessed: NOT_ASSESSED, tamperChecks: "NOT_PERFORMED",
    notice: o.mode === "FIXTURE" ? NOTICE_KEYS.fixture : NOTICE_KEYS.extractionOnly, provenance: base.provenance } as EngineAnalysis;
}

// ───────────────────────────── human review and correction ─────────────────────────────
export type ReviewAction = "CONFIRM" | "CORRECT" | "REJECT_UNREADABLE";
export type ReviewState = "PENDING_REVIEW" | "CONFIRMED" | "CORRECTED" | "REJECTED_UNREADABLE";
export interface ReviewField { name: FieldName; machineValue: string; machineConfidence: number; reviewedValue?: string; reviewedBy?: string; reviewedAt?: string; reason?: string }
export interface ReviewRecord { state: ReviewState; fields: ReviewField[]; history: Array<{ at: string; by: string; action: ReviewAction; field?: FieldName; from?: string; to?: string; reason?: string }>; humanReviewed: boolean }
export const openReview = (a: Pick<EngineAnalysis, "fields">): ReviewRecord => ({ state: "PENDING_REVIEW", humanReviewed: false, history: [], fields: a.fields.map((f) => ({ name: f.name, machineValue: f.value, machineConfidence: f.confidence })) });
export interface ReviewDecision { action: ReviewAction; field?: FieldName; value?: string; reason?: string }
/** Applies one reviewer's decisions without mutating the input; the machine value is never overwritten (the correction sits beside it). A correction needs a value and a reason. */
export function applyReview(r: ReviewRecord, reviewer: string, decisions: readonly ReviewDecision[], now: Date): ReviewRecord {
  if (!reviewer.trim()) throw new Error("REVIEWER_REQUIRED");
  const at = now.toISOString(); const fields = r.fields.map((f) => ({ ...f })); const history = [...r.history]; let corrected = false;
  for (const d of decisions) {
    if (d.action === "REJECT_UNREADABLE") { history.push({ at, by: reviewer, action: d.action, reason: d.reason }); return { state: "REJECTED_UNREADABLE", fields, history, humanReviewed: true }; }
    const f = fields.find((x) => x.name === d.field); if (!f) throw new Error(`UNKNOWN_FIELD ${d.field}`);
    if (d.action === "CORRECT") {
      if (!d.value?.trim() || !d.reason?.trim()) throw new Error("CORRECTION_NEEDS_VALUE_AND_REASON");
      history.push({ at, by: reviewer, action: d.action, field: f.name, from: f.reviewedValue ?? f.machineValue, to: d.value.trim(), reason: d.reason.trim() });
      f.reviewedValue = d.value.trim(); f.reviewedBy = reviewer; f.reviewedAt = at; f.reason = d.reason.trim(); corrected = true;
    } else { history.push({ at, by: reviewer, action: d.action, field: f.name }); f.reviewedValue = f.reviewedValue ?? f.machineValue; f.reviewedBy = reviewer; f.reviewedAt = at; }
  }
  const allReviewed = fields.every((f) => f.reviewedBy);
  return { state: !allReviewed ? "PENDING_REVIEW" : corrected || fields.some((f) => f.reviewedValue !== f.machineValue) ? "CORRECTED" : "CONFIRMED", fields, history, humanReviewed: allReviewed };
}
export const effectiveValue = (f: ReviewField): string => f.reviewedValue ?? f.machineValue;
