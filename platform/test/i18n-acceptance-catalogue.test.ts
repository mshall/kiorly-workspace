// KIORLY_I18N_FR_ES: the executable acceptance catalogue L01 to L18 and the money fixtures. Runs inside `npm test` of the workspace. Synthetic fixtures only.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { acceptanceJsonText, FILES } from "../i18n/cli.ts";
import {
  casesOf, ENVIRONMENTS, GATES, LANGUAGES, MONEY_FIXTURES, PLURAL_PROBES, PRICE_COMBINATIONS, renderAcceptanceMarkdown, SECTORS, SHELLS, TERMS, totalsOf, TRANSITIONS, WIDTHS,
} from "../i18n/acceptance.ts";

const gate = (id: string) => GATES.find((g) => g.id === id)!;

test("catalogue: exactly 18 gates L01 to L18, unique stable child ids, positive integer case counts", () => {
  assert.deepEqual(GATES.map((g) => g.id), Array.from({ length: 18 }, (_, i) => `L${String(i + 1).padStart(2, "0")}`));
  const ids = GATES.flatMap((g) => g.children.map((k) => k.id));
  assert.equal(new Set(ids).size, ids.length, "child ids unique");
  for (const g of GATES) {
    assert.ok(g.children.length >= 6, `${g.id} has ${g.children.length} children`);
    assert.ok(g.founder.length > 20 && g.title.length > 3 && g.packages.length > 0 && g.automation.length > 0);
    assert.equal(g.status, "DEFINED_NOT_RUN");
    g.children.forEach((k, i) => { assert.equal(k.id, `${g.id}-${String(i + 1).padStart(2, "0")}`, `${g.id} child ${i + 1} id`); assert.ok(Number.isInteger(k.cases) && k.cases >= 1, k.id); assert.ok(k.text.length > 15, k.id); });
  }
  const t = totalsOf();
  assert.equal(t.gates, 18);
  assert.equal(t.children, ids.length);
  assert.equal(t.cases, GATES.reduce((a, g) => a + casesOf(g), 0));
});

test("founder numbers: 12 ordered transitions, 48 price combinations, 9 widths, the plural probes", () => {
  assert.equal(TRANSITIONS.length, 12);
  assert.equal(new Set(TRANSITIONS).size, 12);
  for (const t of TRANSITIONS) { const [a, b] = t.split(">"); assert.notEqual(a, b); assert.ok(LANGUAGES.includes(a as never) && LANGUAGES.includes(b as never)); }
  assert.equal(SECTORS.length * TERMS.length * LANGUAGES.length, 48);
  assert.equal(PRICE_COMBINATIONS.length, 48);
  assert.equal(new Set(PRICE_COMBINATIONS).size, 48);
  assert.deepEqual([...WIDTHS], [320, 360, 390, 412, 768, 1024, 1280, 1440, 1920]);
  assert.deepEqual([...PLURAL_PROBES].slice(0, 6), ["0", "1", "2", "3", "11", "100"]);
  assert.ok(PLURAL_PROBES.includes("1000000"));
  assert.ok(PLURAL_PROBES.filter((p) => p.includes(".")).length >= 2, "fractions");
  assert.deepEqual([...LANGUAGES], ["ar", "en", "fr", "es"]);
  assert.equal(ENVIRONMENTS.length, 5);
});

test("gates carry the numbers the founder fixed", () => {
  // L02: one child per ordered transition, each run in every app shell, plus the five named families
  const l2 = gate("L02");
  assert.equal(l2.children.filter((k) => /^switch [a-z]{2} to [a-z]{2}/.test(k.text)).length, 12);
  assert.ok(l2.children.every((k) => k.cases === SHELLS.length));
  for (const word of ["same-language no-op", "fresh session", "regional variant", "unsupported", "corrupted stored preference", "shared device"]) assert.ok(l2.children.some((k) => k.text.includes(word)), word);
  // L05: ten price checks on each of the 48 combinations
  const l5 = gate("L05");
  assert.equal(l5.children.filter((k) => k.cases === 48).length, 10);
  for (const word of ["market", "term", "branch count", "quote", "trial", "tax", "expiry", "checkout", "renewal", "unpublished offers preserved"]) assert.ok(l5.children.some((k) => k.text.includes(word)), word);
  assert.ok(l5.children.some((k) => /699, 6,990 and 29,990 EGP/.test(k.text)));
  // L15: nine widths
  assert.ok(gate("L15").children[0]!.text.includes(WIDTHS.join(", ")));
  assert.ok(gate("L15").children.some((k) => /RTL Lab/.test(k.text)) && gate("L15").children.some((k) => /long sign-in product names/.test(k.text)));
  // L17: plural probes in four languages and five environments
  assert.equal(gate("L17").children.find((k) => /plurals/.test(k.text))!.cases, ENVIRONMENTS.length * PLURAL_PROBES.length * LANGUAGES.length);
  // L01 names every defect class of the founder text
  for (const word of ["missing", "blank", "duplicate", "malformed", "stale", "plural keys", "interpolation names", "rich text", "Unicode", "CMS assets", "native assets", "async assets"]) assert.ok(gate("L01").children.some((k) => k.text.includes(word)), word);
  // L16 names every interruption
  for (const word of ["unsaved form", "OTP", "booking hold", "payment", "modal", "upload", "approval", "no repeated transaction"]) assert.ok(gate("L16").children.some((k) => k.text.includes(word)), word);
  // L18 names every delivery condition
  for (const word of ["fresh CDN", "warm CDN", "offline worker", "older app builds", "missing optional bundle", "stale tab", "staged flag", "rollback", "deployed digests"]) assert.ok(gate("L18").children.some((k) => k.text.includes(word)), word);
});

test("money fixtures: 699, 6,990 and 29,990 EGP, decimals, negatives, partial refunds, zero, discounts and annual savings are integers that add up", () => {
  const f = Object.fromEntries(MONEY_FIXTURES.map((m) => [m.id, m.minor]));
  assert.equal(new Set(MONEY_FIXTURES.map((m) => m.id)).size, MONEY_FIXTURES.length);
  for (const m of MONEY_FIXTURES) assert.ok(Number.isInteger(m.minor), m.id);
  assert.equal(f.price_699, 69_900); assert.equal(f.price_6990, 699_000); assert.equal(f.price_29990, 2_999_000);
  assert.ok(f.price_699_50 === 69_950 && f.price_6990_75 === 699_075 && f.price_29990_25 === 2_999_025, "decimals");
  assert.ok(f.negative_credit! < 0 && f.negative_smallest! < 0 && f.zero === 0 && f.smallest_unit === 1);
  assert.equal(f.price_699! - f.partial_refund!, f.partial_refund_remainder, "partial refund adds up");
  assert.equal(f.price_699! / 10, f.discount_10_percent); assert.equal(f.price_699! - f.discount_10_percent!, f.discounted_net);
  assert.equal(12 * f.price_699!, f.annual_twelve_months);
  assert.equal(f.annual_twelve_months! - f.price_6990!, f.annual_savings, "annual savings");
  assert.equal(Math.round(f.price_699! * 14 / 100), f.tax_line_example);
});

/** Display text of an integer minor-unit amount in one language, then parsed back with that language's own separators (the contract test does the same for ar, en, fr, es). */
function show(locale: string, minor: number): string {
  const neg = minor < 0, abs = Math.abs(minor);
  const dec = `${neg ? "-" : ""}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
  return new Intl.NumberFormat(locale, { style: "currency", currency: "EGP", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(dec as unknown as number);
}
function parseBack(locale: string, text: string): number {
  const parts = new Intl.NumberFormat(locale, { style: "currency", currency: "EGP" }).formatToParts(1.5);
  const decimal = parts.find((p) => p.type === "decimal")!.value;
  const digitsMap = new Map<string, string>();
  const arab = new Intl.NumberFormat("ar-EG-u-nu-arab", { useGrouping: false }).format(1234567890);
  [...arab].forEach((ch, i) => digitsMap.set(ch, "1234567890"[i]!));
  const latin = [...text].map((ch) => digitsMap.get(ch) ?? ch).join("");
  const negative = /[-−]/.test(latin);
  const run = /[0-9][0-9.,٫٬    ]*[0-9]/.exec(latin)![0];
  const kept = run.replace(new RegExp(`[^0-9${decimal.replace(/[.\\]/g, "\\$&")}]`, "g"), "");
  const [whole, frac = ""] = kept.split(decimal);
  return (negative ? -1 : 1) * Number(`${whole}${frac.padEnd(2, "0")}`);
}

test("money fixtures round-trip to the same minor units in ar, en, fr and es, with Western and Arabic-Indic digits, before and after any language switch", () => {
  const locales = ["ar-EG-u-nu-latn", "ar-EG-u-nu-arab", "en", "fr", "es"];
  for (const m of MONEY_FIXTURES) {
    const texts = locales.map((l) => show(l, m.minor));
    locales.forEach((l, i) => assert.equal(parseBack(l, texts[i]!), m.minor, `${m.id} in ${l}: "${texts[i]}"`));
    // a language switch changes only the text: parsing the Arabic display and re-showing it in French keeps the integer
    for (const a of locales) for (const b of locales) assert.equal(parseBack(b, show(b, parseBack(a, show(a, m.minor)))), m.minor, `${m.id} ${a} to ${b}`);
  }
});

test("committed catalogue files equal what the module generates", () => {
  assert.equal(readFileSync(FILES.acceptanceMd, "utf8"), renderAcceptanceMarkdown(), "ACCEPTANCE_L01_L18.md is out of date: node platform/i18n/cli.ts acceptance --write");
  assert.equal(readFileSync(FILES.acceptanceJson, "utf8"), acceptanceJsonText(), "acceptance-catalogue.json is out of date: node platform/i18n/cli.ts acceptance --write");
  const doc = readFileSync(FILES.acceptanceMd, "utf8");
  for (const g of GATES) assert.ok(doc.includes(`## ${g.id}: ${g.title}`), g.id);
  assert.match(doc, new RegExp(`\\*\\*Totals: 18 gates, ${totalsOf().children} children, `));
});

test("the programme documents point at the new files and carry no retired brand word", () => {
  const readme = readFileSync(FILES.glossary.replace("glossary.json", "README.md"), "utf8");
  for (const f of ["COVERAGE_MATRIX.md", "ACCEPTANCE_L01_L18.md", "glossary.json", "critical-keys.json", "style-fr.md", "style-es.md", "TRANSLATOR_NOTES_TEMPLATE.md", "DESIGN_RULES.md"]) assert.ok(readme.includes(f), `README lists ${f}`);
  const retired = new RegExp(["kio", "rex"].join(""), "i");
  for (const f of ["COVERAGE_MATRIX.md", "COVERAGE_MATRIX.json", "ACCEPTANCE_L01_L18.md", "acceptance-catalogue.json", "glossary.json", "critical-keys.json", "style-fr.md", "style-es.md", "TRANSLATOR_NOTES_TEMPLATE.md", "DESIGN_RULES.md"]) assert.ok(!retired.test(readFileSync(FILES.glossary.replace("glossary.json", f), "utf8")), f);
});
