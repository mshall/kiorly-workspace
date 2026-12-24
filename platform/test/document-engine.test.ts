// W346: document processing engine contract. Synthetic OCR text only (invented names and numbers; no real document).
import test from "node:test";
import assert from "node:assert/strict";
import { analyseOcr, applyReview, assessQuality, canonicalKind, classifyDocument, effectiveValue, extractFields, matchForm, NOT_ASSESSED, NOTICE_KEYS, openReview, parseDate, resolveEngine, type DocumentEnginePort, type EngineInfo, type OcrLine, type OcrResult } from "../engines/document-engine.ts";

const line = (text: string, confidence = 92): OcrLine => ({ text, confidence, words: text.split(/\s+/).filter(Boolean).map((t) => ({ text: t, confidence })) });
const ocr = (texts: string[], over: Partial<OcrResult> = {}, conf = 92): OcrResult => ({ engineId: "test-engine", engineVersion: "1", mode: "LOCAL", languages: ["en"], lines: texts.map((t) => line(t, conf)), pages: 1, imageWidth: 1200, durationMs: 5, ...over });
const ctx = (declaredKind: string) => ({ inputSha256: "a".repeat(64), declaredKind, now: new Date("2026-12-26T10:00:00Z") });

const DOCS: Record<string, { kind: string; lines: string[]; declared: string; expect: Record<string, string> }> = {
  en: { kind: "PROFESSIONAL_LICENCE", declared: "LICENCE", lines: ["MEDICAL PRACTICE LICENCE", "Full name: Daniel Hartwell", "Number: ML-551259", "Issue date: 2021-09-21", "Expiry date: 2027-09-21", "Issued by: Ministry of Health (synthetic sample)"], expect: { full_name: "Daniel Hartwell", document_number: "ML-551259", issue_date: "2021-09-21", expiry_date: "2027-09-21" } },
  fr: { kind: "COMMERCIAL_REGISTRATION", declared: "commercial registration", lines: ["CERTIFICAT D'IMMATRICULATION COMMERCIALE", "Raison sociale: Clinique du Parc Bleu", "Numéro: CR-234247", "Date de délivrance: 2023-11-22", "Date d'expiration: 2028-11-22"], expect: { business_name: "Clinique du Parc Bleu", document_number: "CR-234247", expiry_date: "2028-11-22" } },
  es: { kind: "NATIONAL_ID", declared: "national_id", lines: ["DOCUMENTO NACIONAL DE IDENTIDAD", "Nombre completo: Lucía Quintana", "Número: 44577082934653", "Fecha de emisión: 2019-06-03", "Fecha de vencimiento: 2024-06-03"], expect: { full_name: "Lucía Quintana", document_number: "44577082934653", issue_date: "2019-06-03" } },
  ar: { kind: "PROFESSIONAL_LICENCE", declared: "MEDICAL_LICENCE", lines: ["ترخيص مزاولة المهنة الطبية", "الاسم الكامل: كريم عبد الرحيم", "الرقم: ML-551259", "تاريخ الإصدار: 2021-09-21", "تاريخ الانتهاء: 2027-09-21", "جهة الإصدار: وزارة الصحة (عينة تجريبية)"], expect: { full_name: "كريم عبد الرحيم", document_number: "ML-551259", expiry_date: "2027-09-21" } },
};
for (const [lang, d] of Object.entries(DOCS)) {
  test(`reads and classifies a ${lang} document, and never verifies anything`, () => {
    const a = analyseOcr(ocr(d.lines, { languages: [lang as "en"] }), ctx(d.declared));
    assert.equal(a.classification.kind, d.kind); assert.equal(a.classification.matchesDeclared, true);
    for (const [k, v] of Object.entries(d.expect)) assert.equal(a.fields.find((f) => f.name === k)?.value, v, `${lang} ${k}`);
    assert.ok(a.fields.every((f) => f.verified === false));
    assert.equal(a.decisionRequired, true); assert.equal(a.verifiesNothing, true);
    assert.deepEqual(a.notAssessed, NOT_ASSESSED); assert.equal(a.tamperChecks, "NOT_PERFORMED"); assert.equal(a.tamperIndicators.length, 0);
    assert.equal(a.provenance.source, "LOCAL"); assert.equal(a.notice, NOTICE_KEYS.extractionOnly);
    assert.notEqual(a.route, "ASK_PROVIDER_REPLACE");
  });
}

test("a declared kind that differs from what the page says is flagged, not trusted", () => {
  const a = analyseOcr(ocr(DOCS.en!.lines), ctx("NATIONAL_ID"));
  assert.equal(a.classification.kind, "PROFESSIONAL_LICENCE"); assert.equal(a.classification.matchesDeclared, false);
  assert.ok(a.reasons.includes("KIND_MISMATCH")); assert.equal(a.route, "MANUAL_REVIEW");
});
test("an unrecognised page is OTHER_DOCUMENT with low confidence and goes to manual review", () => {
  const a = analyseOcr(ocr(["INVOICE", "Business name: Northgate Care Clinic", "Number: INV-127971", "Total due: 6528.00"]), ctx("LICENCE"));
  assert.equal(a.classification.kind, "OTHER_DOCUMENT"); assert.ok(a.classification.confidence <= 0.5); assert.equal(a.route, "MANUAL_REVIEW");
  assert.equal(a.fields.find((f) => f.name === "total")?.value, "6528.00");
});
test("unreadable pages (blur) are returned for replacement with no extracted fields", () => {
  const a = analyseOcr(ocr(["x1 ;", "~ ,"], {}, 5), ctx("LICENCE"));
  assert.equal(a.quality.verdict, "BLUR"); assert.equal(a.route, "ASK_PROVIDER_REPLACE"); assert.deepEqual(a.fields, []); assert.ok(a.confidence <= 0.3);
});
test("a clean read is still HUMAN_CONFIRM, never accepted automatically; missing required fields force review", () => {
  const ok = analyseOcr(ocr(DOCS.en!.lines), ctx("LICENCE")); assert.equal(ok.route, "HUMAN_CONFIRM"); assert.equal(ok.decisionRequired, true);
  const missing = analyseOcr(ocr(DOCS.en!.lines.filter((l) => !l.startsWith("Expiry"))), ctx("LICENCE"));
  assert.deepEqual(missing.missingRequired, ["expiry_date"]); assert.equal(missing.route, "MANUAL_REVIEW"); assert.ok(missing.reasons.includes("MISSING_FIELD_EXPIRY_DATE"));
});
test("quality: low resolution and calibrated thresholds", () => {
  assert.equal(assessQuality(ocr(DOCS.en!.lines, { imageWidth: 400 })).verdict, "LOW_RESOLUTION");
  assert.equal(assessQuality(ocr(DOCS.en!.lines, {}, 44)).verdict, "BLUR");
  assert.equal(assessQuality(ocr(DOCS.en!.lines, {}, 85)).verdict, "OK");
});
test("dates: year-first is ISO, day-first with a day above 12 is exact, ambiguous orders are flagged, impossible dates are invalid, Arabic-Indic digits work", () => {
  assert.deepEqual(parseDate("2026-05-01"), { iso: "2026-05-01", ambiguous: false });
  assert.deepEqual(parseDate("27/07/2022"), { iso: "2022-07-27", ambiguous: false });
  assert.deepEqual(parseDate("03/04/2022"), { iso: "2022-04-03", ambiguous: true });
  assert.equal(parseDate("2022-13-40").iso, null); assert.equal(parseDate("2022-02-30").iso, null); assert.equal(parseDate("nothing").iso, null);
  assert.equal(parseDate("٢٠٢٢-٠٧-٢٧").iso, "2022-07-27");
});
test("noisy values keep a low confidence and a flag instead of a confident wrong answer", () => {
  const f = extractFields("PROFESSIONAL_LICENCE", [line("Number: ML-YYA¥)1"), line("Expiry date: 0 778 77-07-70")]);
  const n = f.find((x) => x.name === "document_number")!; const e = f.find((x) => x.name === "expiry_date")!;
  assert.ok(n.flags.includes("UNEXPECTED_NUMBER_FORMAT") && n.confidence < 0.5); assert.ok(e.flags.includes("INVALID_DATE_FORMAT") && e.confidence < 0.4 && e.value === e.rawValue);
});
test("a label with no value does not borrow the next line when that line is another label", () => {
  const f = extractFields("PROFESSIONAL_LICENCE", [line("Number:"), line("Issue date: 2021-09-21")]);
  assert.equal(f.find((x) => x.name === "document_number"), undefined); assert.equal(f.find((x) => x.name === "issue_date")?.value, "2021-09-21");
});
test("matchForm folds Arabic digits, variants, accents and bidi marks", () => {
  assert.equal(matchForm("Délivré \u200fpar: ٢٠٢٢"), "delivre par 2022"); assert.equal(matchForm("إصدار المنشأة"), matchForm("اصدار المنشاه"));
  assert.equal(canonicalKind(" medical-licence "), "PROFESSIONAL_LICENCE"); assert.equal(canonicalKind("passport"), null);
  assert.equal(classifyDocument([line("???")], "LICENCE").kind, "OTHER_DOCUMENT");
});

// ── engine resolution: no silent fabrication ────────────────────────────────────────────────
const eng = (mode: EngineInfo["mode"], ok = true, id = `e-${mode}`): DocumentEnginePort => ({ info: { id, version: "1", mode, languages: ["en"], residency: mode === "APPROVED_EXTERNAL" ? "REGION_PINNED_EXTERNAL" : "IN_PROCESS_HOST", mimeTypes: ["image/png"] }, health: async () => ({ ok }), recognise: async () => ocr(["x"]) });
test("no engine configured: UNAVAILABLE, not an invented result", async () => {
  assert.deepEqual(await resolveEngine([], { environment: "test" }), { state: "UNAVAILABLE", code: "NO_ENGINE_CONFIGURED", detail: "no document-reading engine is configured" });
});
test("the fixture is never resolved in production, nor outside production unless explicitly allowed", async () => {
  assert.equal((await resolveEngine([eng("FIXTURE")], { environment: "prod", allowFixture: true }) as { code: string }).code, "FIXTURE_NOT_ALLOWED");
  assert.equal((await resolveEngine([eng("FIXTURE")], { environment: "test" }) as { code: string }).code, "FIXTURE_NOT_ALLOWED");
  const r = await resolveEngine([eng("FIXTURE")], { environment: "test", allowFixture: true }); assert.equal(r.state, "AVAILABLE");
});
test("a real local engine wins over the fixture; an unhealthy one is reported, and an unapproved external one is never used", async () => {
  const r = await resolveEngine([eng("FIXTURE"), eng("LOCAL")], { environment: "test", allowFixture: true }); assert.equal(r.state === "AVAILABLE" && r.engine.info.mode, "LOCAL");
  assert.equal((await resolveEngine([eng("LOCAL", false)], { environment: "prod" }) as { code: string }).code, "ENGINE_UNHEALTHY");
  assert.equal((await resolveEngine([eng("APPROVED_EXTERNAL")], { environment: "prod" }) as { code: string }).code, "ENGINE_NOT_APPROVED");
  assert.equal((await resolveEngine([eng("APPROVED_EXTERNAL")], { environment: "prod", approvedExternal: ["e-APPROVED_EXTERNAL"] })).state, "AVAILABLE");
  const thrower: DocumentEnginePort = { ...eng("LOCAL"), health: async () => { throw new Error("down"); } };
  assert.equal((await resolveEngine([thrower], { environment: "test" }) as { code: string }).code, "ENGINE_UNHEALTHY");
});
test("fixture output is labelled FIXTURE and carries the fixture notice, never the read notice", () => {
  const a = analyseOcr(ocr(DOCS.en!.lines, { mode: "FIXTURE" }), ctx("LICENCE"));
  assert.equal(a.provenance.source, "FIXTURE"); assert.equal(a.notice, NOTICE_KEYS.fixture); assert.equal(a.route, "MANUAL_REVIEW"); assert.ok(a.reasons.includes("FIXTURE_SOURCE"));
});

// ── review and correction ───────────────────────────────────────────────────────────────────
test("review keeps the machine value beside the correction, requires a reason, and records who and when", () => {
  const a = analyseOcr(ocr(DOCS.en!.lines), ctx("LICENCE")); const r0 = openReview(a); assert.equal(r0.state, "PENDING_REVIEW"); assert.equal(r0.humanReviewed, false);
  assert.throws(() => applyReview(r0, "ops-1", [{ action: "CORRECT", field: "document_number", value: "ML-1" }], new Date()), /CORRECTION_NEEDS_VALUE_AND_REASON/);
  assert.throws(() => applyReview(r0, " ", [], new Date()), /REVIEWER_REQUIRED/);
  const all = r0.fields.map((f) => ({ action: "CONFIRM" as const, field: f.name }));
  const confirmed = applyReview(r0, "ops-1", all, new Date("2026-12-26T11:00:00Z")); assert.equal(confirmed.state, "CONFIRMED"); assert.equal(confirmed.humanReviewed, true);
  const fixed = applyReview(r0, "ops-1", [...all.filter((d) => d.field !== "document_number"), { action: "CORRECT", field: "document_number", value: "ML-551258", reason: "digit misread against the page" }], new Date("2026-12-26T11:00:00Z"));
  const f = fixed.fields.find((x) => x.name === "document_number")!;
  assert.equal(fixed.state, "CORRECTED"); assert.equal(f.machineValue, "ML-551259"); assert.equal(effectiveValue(f), "ML-551258"); assert.equal(fixed.history.at(-1)?.from, "ML-551259");
  assert.equal(r0.fields.find((x) => x.name === "document_number")!.reviewedValue, undefined, "input not mutated");
  assert.equal(applyReview(r0, "ops-1", [{ action: "REJECT_UNREADABLE", reason: "page cut off" }], new Date()).state, "REJECTED_UNREADABLE");
  assert.equal(applyReview(r0, "ops-1", [{ action: "CONFIRM", field: "full_name" }], new Date()).state, "PENDING_REVIEW", "partial review stays pending");
});
