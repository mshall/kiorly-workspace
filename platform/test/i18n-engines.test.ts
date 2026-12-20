// KIORLY_I18N_FR_ES, W1-ENG-1: multi-font PDF documents (Arabic font + Latin font), bidi isolates, thermal width, widened comms locale.
// Fonts: tiny subsets of Noto Sans and Noto Naskh Arabic (SIL Open Font License 1.1, texts next to the files) kept as fixtures so the glyph proofs are deterministic.
// The Arabic subset deliberately has NO Latin letters (like the Clinic's injected Arabic font), which is the case the fix exists for.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isolate, toVisual, visualOrder } from "../engines/arabic-text.ts";
import { DocumentError, layoutDocument, missingGlyphs, parseTrueType, renderPdf, resolveFonts, type DocumentSpec, type Layout } from "../engines/pdf-document.ts";
import { columnsOf, expansionBudget, fitsColumns, padStartColumns, thermalColumns, twoColumnLines, wrapColumns } from "../engines/thermal-width.ts";
import { COMMS_LOCALES, localProblem, toLegacyCommsLocale, type CommsRequest } from "../engines/comms-client.ts";

const FONTS = join(import.meta.dirname, "fixtures", "fonts");
const arabic = parseTrueType(readFileSync(join(FONTS, "NotoNaskhArabic-Regular.subset.ttf")), "NotoNaskhArabic");
const latin = parseTrueType(readFileSync(join(FONTS, "NotoSans-Latin-Regular.subset.ttf")), "NotoSans");
const stack = { arabic, latin };
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const FR_ES = "é è ê à ç œ ù ñ ¿ ¡ « » ’ \u202f ü î ô É È À Ç Œ Ñ";
const spec = (over: Partial<DocumentSpec> = {}): DocumentSpec => ({ direction: "ltr", title: "Facture", createdAt: "2026-12-04T10:00:00Z", blocks: [{ kind: "paragraph", text: "Hello" }], ...over });
/** The text of a layout, rebuilt from glyph ids through each font's ToUnicode map (what a PDF reader copies), in drawing order; all no-break spaces read back as a plain space. */
const textOf = (l: Layout, join = "\n") => l.pages.flatMap((p) => p.texts).map((t) => t.gids.map((g, i) => String.fromCodePoint(l.toUnicodeByFont[t.fonts?.[i] ?? 0]!.get(g) ?? 0xfffd)).join("").replace(/[\u00a0\u202f]/g, " ")).join(join);
const pdfFontCount = (pdf: Buffer) => (pdf.toString("latin1").match(/\/Subtype \/Type0 /g) ?? []).length;

test("fixtures: licence texts ship with the fonts; the Arabic subset has no Latin letters, the Latin subset covers every French and Spanish sample character", () => {
  for (const f of ["OFL-NotoSans.txt", "OFL-NotoNaskhArabic.txt"]) assert.match(readFileSync(join(FONTS, f), "utf8"), /SIL OPEN FONT LICENSE Version 1\.1/);
  assert.ok(existsSync(join(FONTS, "NotoSans-Latin-Regular.subset.ttf")));
  assert.deepEqual(missingGlyphs(FR_ES, latin), []);
  assert.deepEqual(missingGlyphs("ABCxyzé", arabic).length, 7, "like the Clinic font: not even A-Z");
  assert.deepEqual(missingGlyphs("فاتورة", arabic), []);
  assert.deepEqual(missingGlyphs(FR_ES + " فاتورة 0123", stack), []);
});

test("one Arabic-only font still refuses French (never tofu); a font stack draws it", () => {
  const s = spec({ lang: "fr", blocks: [{ kind: "paragraph", text: "Reçu : été, à côté de l’œuvre ñ ¿Qué? ¡Sí! « merci »" }] });
  assert.throws(() => renderPdf(s, arabic), (e: unknown) => e instanceof DocumentError && e.code === "FONT_MISSING_GLYPHS" && /U\+00E7/.test(e.message));
  const pdf = renderPdf(s, stack); assert.ok(pdf.length > 1000);
  const l = layoutDocument(s, stack); assert.ok(l.pages.flatMap((p) => p.texts).every((t) => t.gids.every((g) => g !== 0)), "no .notdef glyph is drawn");
  assert.equal(textOf(l).split("\n")[0], "Reçu : été, à côté de l’œuvre ñ ¿Qué? ¡Sí! « merci »");
});

test("every accented sample character is drawn with a real glyph from the Latin font, in French and Spanish documents, in ltr and rtl documents", () => {
  for (const lang of ["fr", "es"] as const) for (const direction of ["ltr", "rtl"] as const) {
    const l = layoutDocument(spec({ lang, direction, blocks: [{ kind: "title", text: "é è ê à ç œ ù ñ" }, { kind: "paragraph", text: "¿ ¡ « » ’ ü î ô É È À Ç Œ Ñ" }] }), stack);
    const drawn = l.pages.flatMap((p) => p.texts).slice(0, -1); // all but the page-number footer (its numerals follow the document direction)
    for (const t of drawn) { assert.equal(t.fonts!.length, t.gids.length); assert.ok(t.gids.every((g) => g > 0)); assert.ok(t.fonts!.every((f) => f === 1), `${lang} ${direction}: Latin letters and neutral punctuation all come from the Latin font`); }
    const text = textOf(l, " "); for (const ch of "éèêàçœùñ¿¡«»’üîôÉÈÀÇŒÑ") assert.ok(text.includes(ch), `${lang} ${direction}: ${ch}`);
    if (direction === "ltr") assert.equal(l.usedByFont[0]!.size, 0, "the Arabic font draws nothing, so it is not embedded");
  }
});

test("the narrow no-break space (U+202F) draws as a glyph and survives as one word; decomposed accents (e + U+0301) also draw", () => {
  assert.deepEqual(missingGlyphs("6\u202f990,00 e\u0301", latin), []);
  const l = layoutDocument(spec({ lang: "fr", blocks: [{ kind: "paragraph", text: "Total : 6\u202f990,00 EGP — crème brûlée e\u0301" }] }), stack);
  assert.match(textOf(l), /Total : 6 990,00 EGP/);
  assert.equal(bidiCheck("6\u202f990,00", "rtl"), "6\u202f990,00", "U+202F between digits keeps one number in a right-to-left line");
});
function bidiCheck(s: string, dir: "ltr" | "rtl") { return toVisual(s, dir); }

test("minor-unit amounts are identical in ar, en, fr and es documents: the digits read back from the PDF text equal the stored integer", () => {
  const cases: Array<[string, string]> = [["ar", "ar-EG-u-nu-latn"], ["en", "en-US"], ["fr", "fr-FR"], ["es", "es-ES"]];
  for (const minor of [69_900, 699_000, 2_999_000]) for (const [lang, intl] of cases) {
    const dec = `${Math.trunc(minor / 100)}.${String(minor % 100).padStart(2, "0")}`;
    const shown = new Intl.NumberFormat(intl, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(dec as unknown as number);
    const label = { ar: "الإجمالي", en: "Total", fr: "Total", es: "Total" }[lang]!; const cur = { ar: "ج.م", en: "EGP", fr: "EGP", es: "EGP" }[lang]!;
    const direction = lang === "ar" ? "rtl" : "ltr";
    const l = layoutDocument(spec({ lang, direction, blocks: [{ kind: "fields", rows: [[label, `${shown} ${cur}`]] }] }), stack);
    const text = textOf(l); assert.ok(text.includes(shown.replace(/\u202f/g, " ")), `${lang}: "${shown}" appears unchanged in ${JSON.stringify(text)}`);
    const digits = text.split("\n").find((x) => /\d/.test(x))!.replace(/\D/g, ""); assert.equal(Number(digits), minor, `${lang}: ${minor} minor units`);
    renderPdf(spec({ lang, direction, blocks: [{ kind: "fields", rows: [[label, `${shown} ${cur}`]] }] }), stack); // and the real writer accepts it
  }
});

test("a seal with a Latin verification URL works in an Arabic document with the stack (the Arabic-only font could not draw it)", () => {
  const seal = { verificationCode: "KX7Q-2M4P", verifyUrl: "https://verify.example.test/d/KX7Q2M4P" };
  const s = spec({ direction: "rtl", lang: "ar", blocks: [{ kind: "title", text: "فاتورة رقم 2026-0042" }] });
  assert.throws(() => renderPdf(s, arabic, { seal }), (e: unknown) => e instanceof DocumentError && e.code === "FONT_MISSING_GLYPHS");
  const pdf = renderPdf(s, stack, { seal }); assert.equal(pdfFontCount(pdf), 2); assert.ok(pdf.toString("latin1").includes("/F1 ") && pdf.toString("latin1").includes("/F2 "));
  assert.deepEqual(renderPdf(s, stack, { seal }), pdf, "deterministic");
  const l = layoutDocument(s, stack, { seal }); const last = l.pages.at(-1)!;
  for (const t of last.texts) assert.ok(t.x >= 47.9 && t.x + t.width <= l.width - 47.9, "inside the margins");
});

test("a French or Spanish document must pass its own seal labels (legal wording is never guessed); with labels it renders", () => {
  const seal = { verificationCode: "KX7Q-2M4P", verifyUrl: "https://verify.example.test/d/KX7Q2M4P" };
  for (const lang of ["fr", "es", "fr-CA"]) assert.throws(() => renderPdf(spec({ lang }), stack, { seal }), (e: unknown) => e instanceof DocumentError && e.code === "DOC_SEAL_LABELS_REQUIRED");
  const pdf = renderPdf(spec({ lang: "fr" }), stack, { seal: { ...seal, labels: { code: "Code de vérification", verify: "Vérifier ce document", seal: "Sceau" } } }); assert.match(pdf.toString("latin1"), /\/Lang \(fr\)/);
  assert.match(renderPdf(spec({ lang: "es-419" }), stack).toString("latin1"), /\/Lang \(es-419\)/);
  assert.throws(() => renderPdf(spec({ lang: "fr)/Evil" }), stack), (e: unknown) => e instanceof DocumentError && e.code === "DOC_BAD_LANG");
});

test("existing ar and en output is byte-identical for a single font (golden hashes taken before the font-stack change)", () => {
  const seal = { verificationCode: "KX7Q-2M4P", verifyUrl: "https://verify.example.test/d/KX7Q2M4P" };
  const arSpec: DocumentSpec = { direction: "rtl", title: "فاتورة", createdAt: "2026-12-04T10:00:00Z", blocks: [{ kind: "title", text: "فاتورة رقم 2026-0042" }, { kind: "fields", rows: [["المبلغ", "2,100.00 ج.م"]] }, { kind: "table", columns: ["البند", "السعر"], rows: [["كشف", "300.00"], ["استشارة", "1,800.00"]] }, { kind: "paragraph", text: "شكراً لزيارتكم" }] };
  const enSpec: DocumentSpec = { direction: "ltr", title: "Invoice", createdAt: "2026-12-04T10:00:00Z", blocks: [{ kind: "title", text: "Invoice 2026-0042" }, { kind: "fields", rows: [["Amount", "2,100.00 EGP"]] }, { kind: "table", columns: ["Item", "Price"], rows: [["Visit", "300.00"], ["Consult", "1,800.00"]] }, { kind: "paragraph", text: "Thank you for your visit" }] };
  const arPdf = renderPdf(arSpec, arabic);
  assert.equal(sha(arPdf), "8453dc88524092621f7eaac657eb6080222cecc91f5e11df2c3720a6b5b8aee5");
  assert.equal(sha(renderPdf(enSpec, latin)), "13810e5a9fbac8cea9a8456368a89f33c76a2c92965eb2a28c811f01a70ad274");
  assert.equal(sha(renderPdf(enSpec, latin, { seal })), "fef06bcd89c39ab3ffb9a6667ecfc093b1493bed7954b1b29fcd464b4d5c103a");
  // the same documents through a stack draw with one font only, and so produce the very same bytes
  assert.deepEqual(renderPdf(arSpec, stack), arPdf, "an Arabic-only document through a stack equals the single-font file");
  assert.equal(sha(renderPdf(enSpec, stack)), "13810e5a9fbac8cea9a8456368a89f33c76a2c92965eb2a28c811f01a70ad274");
});

test("per-run font choice: Arabic letters use the Arabic font, Latin identifiers the Latin font, numerals follow their run", () => {
  const l = layoutDocument(spec({ direction: "rtl", lang: "ar", blocks: [{ kind: "paragraph", text: `فاتورة ${isolate("INV-2026-0042")} رقم 42` }] }), stack);
  const t = l.pages[0]!.texts[0]!; const cps = t.gids.map((g, i) => l.toUnicodeByFont[t.fonts![i]!]!.get(g)!);
  cps.forEach((cp, i) => { if (/[A-Za-z]/.test(String.fromCodePoint(cp))) assert.equal(t.fonts![i], 1, "Latin letter in the Latin font"); if (cp >= 0xfb50) assert.equal(t.fonts![i], 0, "Arabic form in the Arabic font"); });
  assert.deepEqual(resolveFonts([latin, arabic]).fonts.length, 2); const r = resolveFonts([latin, arabic]); assert.equal(r.arabic, 1); assert.equal(r.latin, 0);
  assert.equal(pdfFontCount(renderPdf(spec({ direction: "rtl", lang: "ar", blocks: [{ kind: "paragraph", text: "فاتورة INV-1" }] }), [latin, arabic])), 2);
  assert.throws(() => resolveFonts([]), DocumentError);
});

test("mixed direction: an isolated Latin identifier in Arabic and an isolated Arabic name in French keep their own order and no control character reaches the font", () => {
  const ar = layoutDocument(spec({ direction: "rtl", lang: "ar", blocks: [{ kind: "paragraph", text: `فاتورة ${isolate("INV-2026-0042")} للمريض ${isolate("Amélie Dupont")}` }] }), stack);
  const arText = textOf(ar); assert.ok(arText.includes("INV-2026-0042") && arText.includes("Amélie Dupont"), arText);
  const fr = layoutDocument(spec({ direction: "ltr", lang: "fr", blocks: [{ kind: "paragraph", text: `Patient : ${isolate("محمد أحمد")} (dossier ${isolate("KX-12", "ltr")})` }] }), stack);
  const frText = textOf(fr); assert.ok(frText.startsWith("Patient : "), frText); assert.ok(frText.includes("KX-12"), frText);
  const shaped = toVisual("محمد أحمد", "rtl"); assert.ok(frText.includes(shaped), "the Arabic name is drawn as one contiguous, shaped, right-to-left run");
  assert.ok(![...arText, ...frText].some((c) => c >= "\u2066" && c <= "\u2069"));
});

test("isolates in arabic-text: placed as one neutral unit, nested, unmatched controls dropped, hostile text cannot break out", () => {
  const A = "اب"; // two Arabic letters
  const plain = visualOrder(`x ${isolate("1-2", "ltr")} y`, "ltr"); assert.equal(plain, "x 1-2 y");
  const inRtl = visualOrder(`${A} ${isolate("AB-12", "ltr")} ${A}`, "rtl"); assert.ok(inRtl.includes("AB-12"), "identifier stays LTR");
  assert.equal(inRtl.length, `${A} AB-12 ${A}`.length, "no controls left");
  const nested = visualOrder(`${A} ${isolate(`ab ${isolate(A, "rtl")} cd`, "ltr")}`, "rtl"); assert.ok(/ab .{2} cd/.test(nested) && !/[\u2066-\u2069]/.test(nested), nested);
  assert.equal(visualOrder("a \u2067b", "ltr"), "a b", "unmatched open control is dropped"); assert.equal(visualOrder("a\u2069 b", "ltr"), "a b", "stray close is dropped");
  assert.equal(isolate("a\u2069b\u2066"), "\u2068ab\u2069", "controls inside the text are stripped before wrapping");
  assert.equal(isolate("x", "ltr"), "\u2066x\u2069"); assert.equal(isolate("x", "rtl"), "\u2067x\u2069");
  assert.equal(visualOrder("", "rtl"), ""); assert.equal(visualOrder("\u2068\u2069", "rtl"), "");
  assert.equal(visualOrder(`${A} AB 1`, "rtl"), `AB 1 ${[...A].reverse().join("")}`, "without an isolate AB and 1 form one left-to-right run");
  assert.equal(visualOrder(`${isolate("AB")} 1`, "rtl"), "1 AB", "an isolated AB is one neutral unit: the 1 stays on its own, to its left, in an RTL line");
});

test("Latin Extended Additional and combining marks are letters/marks for the bidi pass (Vietnamese-style and decomposed accents stay in one left-to-right run)", () => {
  assert.equal(visualOrder("e\u0301té ا", "ltr"), "e\u0301té ا");
  assert.equal(visualOrder("ế", "rtl"), "ế");
});

test("thermal width: columns per paper, accent-safe measure, wrapping that never splits an accent or a no-break space", () => {
  assert.deepEqual([thermalColumns("80mm"), thermalColumns("58mm"), thermalColumns("80mm", "B"), thermalColumns("58mm", "B")], [48, 32, 64, 42]);
  assert.throws(() => thermalColumns("100mm" as never), RangeError);
  assert.equal(columnsOf("Crème brûlée"), 12); assert.equal(columnsOf("Cre\u0300me bru\u0302le\u0301e"), 12, "decomposed accents take no column"); assert.equal("Cre\u0300me bru\u0302le\u0301e".length, 15);
  assert.equal(columnsOf("6\u202f990,00"), 8); assert.equal(columnsOf("e\u200d"), 1); assert.equal(columnsOf("日本"), 4); assert.equal(columnsOf(""), 0);
  assert.ok(fitsColumns("x".repeat(32), 32) && !fitsColumns("x".repeat(33), 32));
  assert.deepEqual(wrapColumns("Consultation de contrôle du patient", 16), ["Consultation de", "contrôle du", "patient"]);
  assert.deepEqual(wrapColumns("Total à payer : 29\u202f990,00 EGP", 18), ["Total à payer :", "29\u202f990,00 EGP"], "U+202F and the amount stay in one piece");
  assert.deepEqual(wrapColumns("Anticonstitutionnellement", 10), ["Anticonsti", "tutionnell", "ement"]);
  const decomposed = wrapColumns("e\u0301e\u0301e\u0301e\u0301e\u0301e\u0301", 4); assert.deepEqual(decomposed.map(columnsOf), [4, 2]); assert.ok(decomposed.every((x) => !x.startsWith("\u0301")));
  assert.deepEqual(wrapColumns("a\n\nb", 5), ["a", "", "b"]); assert.throws(() => wrapColumns("x", 0), RangeError);
  assert.equal(padStartColumns("é", 3), "  é");
  assert.equal(expansionBudget(20, 48), 27); assert.equal(expansionBudget(40, 48), 48);
});

test("thermal receipt lines: label left, amount flush right on 80 mm and 58 mm, French labels 35% longer than English still fit, amounts are never altered", () => {
  for (const paper of ["80mm", "58mm"] as const) {
    const cols = thermalColumns(paper);
    for (const [label, amount] of [["Consultation", "300,00"], ["Consultation de suivi, contrôle et ordonnance renouvelée", "6\u202f990,00"], ["Ñandú ¿qué? — œuf à la coque", "29.990,00"], ["x", "1,800.00"]] as const) {
      const lines = twoColumnLines(label, amount, cols);
      assert.ok(lines.every((x) => columnsOf(x) <= cols), `${paper}: ${JSON.stringify(lines)}`);
      assert.ok(lines.at(-1)!.endsWith(amount), "the amount is on the last line, unchanged"); assert.equal(columnsOf(lines.at(-1)!), cols);
      assert.equal(lines.join("").replace(/\s/g, "").includes(label.replace(/\s/g, "")), true, "nothing truncated");
    }
  }
  assert.deepEqual(twoColumnLines("Total", "10,00", 20), ["Total" + " ".repeat(10) + "10,00"]);
  const long = twoColumnLines("Sous-total des médicaments", "1\u202f234\u202f567,00 EGP", 20); assert.deepEqual(long, ["Sous-total des", "médicaments", padStartColumns("1\u202f234\u202f567,00 EGP", 20)], "a value that leaves the label under 4 columns takes its own line");
  const rtl = twoColumnLines("المجموع", "10.00", 20, { direction: "rtl" }); assert.equal(rtl[0]!.startsWith("10.00"), true); assert.equal(columnsOf(rtl[0]!), 20);
});

test("comms-client: the locale widens to ar, en, fr, es; the old values stay valid; fr and es map to en for an older hub", () => {
  assert.deepEqual([...COMMS_LOCALES], ["ar", "en", "fr", "es"]);
  const contracts = join(import.meta.dirname, "..", "..", "kiorex-contracts", "src", "i18n", "registry.ts");
  if (existsSync(contracts)) assert.match(readFileSync(contracts, "utf8"), /LOCALE_IDS = \["ar", "en", "fr", "es"\]/, "pinned to @kiorly/contracts/i18n");
  const base: CommsRequest = { idempotencyKey: "appt_01:reminder:24h", orgId: "org_1", purpose: "APPOINTMENT_REMINDER", templateKey: "clinic.appointment_reminder", recipient: { ref: "pat_1", kind: "PATIENT", phone: "+201001234567" }, consent: { basis: "TRANSACTIONAL" } };
  for (const locale of ["ar", "en", "fr", "es"] as const) assert.equal(localProblem({ ...base, locale }), null);
  assert.equal(localProblem(base), null, "locale stays optional");
  assert.deepEqual(COMMS_LOCALES.map(toLegacyCommsLocale), ["ar", "en", "en", "en"]);
});
