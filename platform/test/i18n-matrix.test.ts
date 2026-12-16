// KIORLY_I18N_FR_ES, W1-WS-1: the L01 four-locale coverage matrix. Runs inside `npm test` of the workspace (not a workflow file). Synthetic fixtures only.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DOCS, FILES, matrixJsonText, offlineMatrix } from "../i18n/cli.ts";
import { loadMeasured } from "../i18n/live.ts";
import {
  buildMatrix, compareCatalogues, contentFingerprint, evaluateGate, findDuplicateJsonKeys, flatten, hasCatalogue, ingestContractRows, malformedReasons, MIN_REVIEW, PLURAL_CATEGORIES,
  placeholdersOf, renderMatrixMarkdown, richTokensOf, unicodeIssues, type Locale, type Measured,
} from "../i18n/matrix.ts";
import { SURFACES, appShells } from "../i18n/surfaces.ts";

const src = readFileSync(join(DOCS, "BASELINE_INVENTORY.md"), "utf8");

test("manifest: the 28 inventory rows, unique ids, 12 app shells", () => {
  assert.equal(SURFACES.length, 28);
  assert.deepEqual(SURFACES.map((s) => s.row), Array.from({ length: 28 }, (_, i) => i + 1));
  assert.equal(new Set(SURFACES.map((s) => s.id)).size, 28);
  for (const s of SURFACES) assert.match(s.id, /^[a-z][a-z0-9-]*$/);
  // every inventory table row of section 2 has a manifest row with the same number
  const rows = [...src.matchAll(/^\| (\d{1,2}) \| /gm)].map((m) => Number(m[1]));
  for (let n = 1; n <= 28; n++) assert.ok(rows.includes(n), `inventory row ${n}`);
  assert.equal(appShells().length, 12);
  assert.ok(SURFACES.every((s) => (s.declared.ar === null) === (s.declared.en === null)));
});

test("manifest: Clinic is the only surface that deploys to the live Pilot, and nothing deploys to production", () => {
  assert.deepEqual(SURFACES.filter((s) => s.deploy === "pilot-live").map((s) => s.id).sort(), ["clinic-api", "clinic-web"]);
});

test("manifest: the declared counts are the ones written in the inventory (section 5 closes the counting gaps)", () => {
  for (const [needle, why] of [["3,282", "business mobile total"], ["744", "Passport"], ["2,166", "Clinic inline modules"], ["1,199", "Radiology"], ["813", "Twin concepts"], ["9,055", "Clinic web total"]] as const) assert.ok(src.includes(needle), `inventory states ${needle} (${why})`);
  const by = (id: string) => SURFACES.find((s) => s.id === id)!;
  assert.equal(by("business-mobile").declared.en, 3282);
  assert.equal(by("passport").declared.en, 837);
  assert.equal(by("clinic-web").declared.ar, 9055);
  assert.equal(by("clinic-web").declared.en, 9010);
  assert.equal(by("radiology-web").declared.en, 1239);
});

test("registry facts: plural categories equal the platform's CLDR data, review floors equal the contract policy table", () => {
  for (const l of ["ar", "en", "fr", "es"] as Locale[]) assert.deepEqual([...PLURAL_CATEGORIES[l]].sort(), new Intl.PluralRules(l).resolvedOptions().pluralCategories.slice().sort(), l);
  assert.deepEqual(MIN_REVIEW, {
    ui: "MACHINE_DRAFT", error: "MACHINE_DRAFT", marketing: "MACHINE_DRAFT", seo: "HUMAN_REVIEWED", messaging: "HUMAN_REVIEWED",
    clinical: "NATIVE_CRITICAL_APPROVED", consent: "NATIVE_CRITICAL_APPROVED", financial: "NATIVE_CRITICAL_APPROVED", legal: "NATIVE_CRITICAL_APPROVED",
  });
});

test("offline matrix: deterministic, 112 cells, fr and es NOT_STARTED, committed files are current", () => {
  const m = offlineMatrix();
  assert.equal(m.totals.cells, 112);
  assert.equal(m.surfaces, 28);
  const cat = SURFACES.filter(hasCatalogue).length;
  assert.equal(m.totals.catalogueSurfaces, cat);
  assert.equal(m.totals.byState.NOT_STARTED, cat * 2);
  assert.equal(m.totals.byState.SOURCE, cat * 2);
  assert.equal(m.totals.byState.NO_CATALOGUE, (28 - cat) * 4);
  assert.equal(m.totals.byState.MEASURED, 0);
  assert.deepEqual(evaluateGate(m), [], "nothing is enabled, so the gate passes");
  assert.deepEqual(JSON.parse(matrixJsonText(m)), JSON.parse(readFileSync(FILES.matrixJson, "utf8")), "COVERAGE_MATRIX.json is out of date: node platform/i18n/cli.ts matrix --write");
  assert.equal(renderMatrixMarkdown(m), readFileSync(FILES.matrixMd, "utf8"), "COVERAGE_MATRIX.md is out of date: node platform/i18n/cli.ts matrix --write");
});

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The defect classes of L01
// ---------------------------------------------------------------------------------------------------------------------------------------------

const en = { hello: "Hello {{name}}", cta: "Book <b>now</b>", n_one: "{{count}} item", n_other: "{{count}} items", save: "Save", note: "Kiorly" };
const frGood = { hello: "Bonjour {{name}}", cta: "Réservez <b>maintenant</b>", n_one: "{{count}} élément", n_many: "{{count}} d'éléments", n_other: "{{count}} éléments", save: "Enregistrer", note: "Kiorly" };
const cmp = (target: unknown, extra: Record<string, unknown> = {}) => compareCatalogues(en, target, { locale: "fr", doNotTranslate: ["Kiorly"], ...extra });

test("L01 clean: a faithful French catalogue is complete", () => {
  const m = cmp(frGood);
  assert.equal(m.complete, true, JSON.stringify(m));
  assert.equal(m.sourceKeys, 6);
  assert.equal(m.translatedPct, 100);
});

test("L01 missing: a source key absent from the language", () => {
  const { save: _s, ...t } = frGood;
  const m = cmp(t);
  assert.equal(m.missing, 1); assert.equal(m.complete, false);
});

test("L01 blank: empty, whitespace and zero-width-only strings", () => {
  assert.equal(cmp({ ...frGood, save: "" }).empty, 1);
  assert.equal(cmp({ ...frGood, save: "   " }).empty, 1);
  assert.equal(cmp({ ...frGood, save: "​‏" }).empty, 1);
});

test("L01 duplicate: a key defined twice in one file is found in the raw text", () => {
  assert.deepEqual(findDuplicateJsonKeys('{"a":1,"b":{"c":1,"c":2},"a":3}').sort(), ["a", "b.c"]);
  assert.deepEqual(findDuplicateJsonKeys('{"a":[{"x":1},{"x":2}],"b":{"c":1}}'), [], "the same key in sibling array objects is not a duplicate");
  assert.equal(cmp(frGood, { duplicate: 2 }).complete, false);
  assert.equal(cmp(frGood, { duplicate: 2 }).duplicate, 2);
});

test("L01 malformed: unbalanced braces, tags and interpolation", () => {
  assert.deepEqual(malformedReasons("Hello {{name"), ["unbalanced-braces", "unterminated-interpolation"]);
  assert.ok(malformedReasons("Click <b>here").includes("unbalanced-tags"));
  assert.ok(malformedReasons("</i>Click").includes("unbalanced-tags"));
  assert.deepEqual(malformedReasons("Fine <b>bold</b> and <br/> and {{x}}"), []);
  assert.equal(cmp({ ...frGood, cta: "Réservez <b>maintenant" }).malformed, 1);
});

test("L01 stale: a key that no longer exists in the source", () => {
  const m = cmp({ ...frGood, removedUpstream: "Ancien" });
  assert.equal(m.stale, 1); assert.equal(m.complete, false);
  // plural forms the language legitimately needs are not stale
  assert.equal(cmp(frGood).stale, 0);
});

test("L01 stale bundle: a manifest made from an older source or a changed file", () => {
  const flatEn = flatten(en), flatFr = flatten(frGood);
  const ok = { sourceFingerprint: contentFingerprint(flatEn), fingerprint: contentFingerprint(flatFr), keyCount: Object.keys(flatFr).length };
  assert.equal(cmp(frGood, { manifest: ok }).staleBundle, 0);
  assert.equal(cmp(frGood, { manifest: { ...ok, sourceFingerprint: "0123456789abcdef" } }).staleBundle, 1);
  assert.equal(cmp(frGood, { manifest: { ...ok, fingerprint: "0123456789abcdef" } }).complete, false);
  assert.equal(cmp(frGood, { manifest: { ...ok, keyCount: 1 } }).staleBundle, 1);
});

test("fingerprint is the contract algorithm (pinned value, order independent)", () => {
  const a = contentFingerprint({ a: "x", b: "y" }), b = contentFingerprint({ b: "y", a: "x" });
  assert.equal(a, b);
  assert.match(a, /^[0-9a-f]{16}$/);
  assert.notEqual(a, contentFingerprint({ a: "x", b: "z" }));
  assert.equal(contentFingerprint({}), "811c9dc5cbf29ce4");
});

test("L01 plural keys: ar needs six forms, en two, fr and es three", () => {
  const frTwo = { ...frGood } as Record<string, string>; delete frTwo.n_many;
  assert.equal(cmp(frTwo).pluralIncomplete, 1);
  const ar = compareCatalogues(en, { ...frGood, n_zero: "", n_two: "x" }, { locale: "ar" });
  assert.equal(ar.pluralIncomplete, 1);
  const arAll = { hello: "مرحبا {{name}}", cta: "احجز <b>الآن</b>", n_zero: "لا {{count}}", n_one: "{{count}} عنصر", n_two: "{{count}} عنصران", n_few: "{{count}} عناصر", n_many: "{{count}} عنصرًا", n_other: "{{count}} عنصر", save: "حفظ", note: "Kiorly" };
  assert.equal(compareCatalogues(en, arAll, { locale: "ar", doNotTranslate: ["Kiorly"] }).complete, true);
  const enOnly = compareCatalogues(en, en, { locale: "en", doNotTranslate: ["Kiorly", "Save", "Hello {{name}}", "Book <b>now</b>", "{{count}} item", "{{count}} items"] });
  assert.equal(enOnly.pluralIncomplete, 0);
});

test("L01 interpolation names: renamed, dropped or added variables", () => {
  assert.equal(cmp({ ...frGood, hello: "Bonjour {{nom}}" }).placeholderMismatch, 1);
  assert.equal(cmp({ ...frGood, hello: "Bonjour" }).placeholderMismatch, 1);
  assert.equal(cmp({ ...frGood, hello: "Bonjour {{name}} {{extra}}" }).placeholderMismatch, 1);
  // a plural form may drop the count but must not add a variable
  assert.equal(cmp({ ...frGood, n_one: "un élément" }).placeholderMismatch, 0);
  assert.equal(cmp({ ...frGood, n_one: "{{count}} {{other}}" }).placeholderMismatch, 1);
  assert.deepEqual(placeholdersOf("{{a}} {b} %s %1$d $t(common.ok)"), ["$t(common.ok)", "%1$d", "%s", "{b}", "{{a}}"]);
  assert.deepEqual(placeholdersOf("{count, plural, one {# item for {name}} other {# items for {name}}}"), ["{count}", "{name}", "{name}"]);
  assert.deepEqual(placeholdersOf("Total {{amount, number}} on {{date}}"), ["{{amount}}", "{{date}}"]);
});

test("L01 rich text: tags and entities must survive", () => {
  assert.equal(cmp({ ...frGood, cta: "Réservez maintenant" }).richTextMismatch, 1);
  assert.equal(cmp({ ...frGood, cta: "Réservez <i>maintenant</i>" }).richTextMismatch, 1);
  assert.deepEqual(richTokensOf("A &amp; B <br/> <0>x</0>"), ["&amp;", "</0>", "<0>", "<br/>"].sort());
  assert.equal(cmp({ ...frGood, cta: "Réservez <B>maintenant</B>" }).richTextMismatch, 0, "tag names compare case-insensitively");
});

test("L01 Unicode: NFD, replacement character, control, bidi override, zero-width, mojibake, lone surrogate", () => {
  assert.deepEqual(unicodeIssues("café"), []);
  assert.ok(unicodeIssues("café").includes("not-nfc"));
  assert.ok(unicodeIssues("a�b").includes("replacement-character"));
  assert.ok(unicodeIssues("a\u0007b").includes("control-character"));
  assert.ok(unicodeIssues("a‮b").includes("bidi-embedding-or-override"));
  assert.ok(unicodeIssues("a​b").includes("zero-width-or-bom"));
  assert.ok(unicodeIssues("Ã©té").includes("mojibake"));
  assert.ok(unicodeIssues("a\uD800b").includes("lone-surrogate"));
  assert.deepEqual(unicodeIssues("مرحبا ‏ بك ¿Qué? «oui»"), [], "bidi marks and isolates, inverted punctuation and guillemets are fine");
  assert.equal(cmp({ ...frGood, save: "Enregistrer‮" }).unicode, 1);
});

test("L01 same as source: reported, not failing; do-not-translate values are exempt", () => {
  const m = cmp({ ...frGood, save: "Save" });
  assert.equal(m.sameAsSource, 1); assert.equal(m.complete, true);
  assert.equal(cmp({ ...frGood, save: "Save" }, { gateSame: true }).complete, false);
  assert.equal(cmp(frGood).sameAsSource, 0, "Kiorly is on the do-not-translate list");
});

test("L01 inconsistent: one source string translated two ways is reported", () => {
  const m = compareCatalogues({ a: "Cancel", b: "Cancel" }, { a: "Annuler", b: "Supprimer" }, { locale: "fr" });
  assert.equal(m.inconsistent, 1); assert.equal(m.complete, true);
});

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Aggregation, gate, review policy
// ---------------------------------------------------------------------------------------------------------------------------------------------

const measuredFor = (id: string, fr: unknown, review?: "MACHINE_DRAFT" | "NATIVE_CRITICAL_APPROVED"): Record<string, Measured> => ({ [id]: { catalogues: { ar: en, en, fr }, review: review ? { fr: review } : undefined, doNotTranslate: ["Kiorly"] } });

test("matrix: a measured surface replaces its fr cell; es stays NOT_STARTED; the gate lists the open cell", () => {
  const m = buildMatrix(measuredFor("pharmacy-web", { ...frGood, save: "" }));
  const fr = m.cells.find((c) => c.surface === "pharmacy-web" && c.locale === "fr")!;
  const es = m.cells.find((c) => c.surface === "pharmacy-web" && c.locale === "es")!;
  assert.equal(fr.state, "MEASURED"); assert.equal(es.state, "NOT_STARTED");
  assert.deepEqual(evaluateGate(m, { locales: ["fr", "es"] }), ["pharmacy-web/fr: empty=1"]);
  assert.deepEqual(evaluateGate(buildMatrix(measuredFor("pharmacy-web", frGood))), []);
  assert.match(renderMatrixMarkdown(m), /## Measured cells/);
});

test("gate: an enabled language with no catalogue fails; a language that is not enabled does not", () => {
  const m = buildMatrix();
  assert.deepEqual(evaluateGate(m, { enabled: { "lab-web": ["es"] } }), ["lab-web/es: enabled but state is NOT_STARTED"]);
  assert.deepEqual(evaluateGate(m, { enabled: { "lab-web": ["es"] }, locales: ["fr"] }), []);
});

test("review policy: critical copy that is only a machine draft is served from the source", () => {
  const crit = buildMatrix(measuredFor("lab-web", frGood, "MACHINE_DRAFT")).cells.find((c) => c.surface === "lab-web" && c.locale === "fr")!;
  assert.equal(crit.servedAs, "own", "lab-web is ui by default; its critical namespaces are judged per key");
  const clinical = buildMatrix(measuredFor("safety-lexicons", frGood, "MACHINE_DRAFT")).cells.find((c) => c.surface === "safety-lexicons" && c.locale === "fr")!;
  assert.equal(clinical.servedAs, "source-fallback");
  const approved = buildMatrix(measuredFor("safety-lexicons", frGood, "NATIVE_CRITICAL_APPROVED")).cells.find((c) => c.surface === "safety-lexicons" && c.locale === "fr")!;
  assert.equal(approved.servedAs, "own");
});

test("an unreadable source catalogue is UNLOADABLE, never silently passing", () => {
  const m = buildMatrix({ "lab-web": { catalogues: {}, unloadable: "English source catalogue not found" } });
  assert.equal(m.cells.find((c) => c.surface === "lab-web" && c.locale === "fr")!.state, "UNLOADABLE");
  assert.deepEqual(evaluateGate(m, { enabled: { "lab-web": ["fr"] } }), ["lab-web/fr: enabled but state is UNLOADABLE"]);
});

test("per-repo artefact (contract tool rows) is ingested as measured cells", () => {
  const rows = [{ surface: "dental-web", locale: "es", review: "MACHINE_DRAFT" as const, sourceKeys: 10, present: 9, missing: 1, extra: 0, empty: 0, sameAsSource: 0, placeholderMismatch: 0, pluralIncomplete: 0, translatedPct: 90, complete: false }];
  const m = ingestContractRows(buildMatrix(), rows);
  assert.equal(m.cells.find((c) => c.surface === "dental-web" && c.locale === "es")!.state, "MEASURED");
  assert.deepEqual(evaluateGate(m), ["dental-web/es: missing=1"]);
  assert.equal(m.totals.byState.MEASURED, 1);
});

test("live loader: reads ar, en, fr JSON from a checkout, finds duplicate keys, reads the sidecar manifest, reports an unreadable source", () => {
  const root = mkdtempSync(join(tmpdir(), "i18n-live-"));
  try {
    const dir = join(root, "kiorly-pharmacy", "apps", "web", "src", "locales");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "en.json"), JSON.stringify(en));
    writeFileSync(join(dir, "ar.json"), JSON.stringify(en));
    writeFileSync(join(dir, "fr.json"), '{"hello":"Bonjour {{name}}","hello":"Salut {{name}}","cta":"Réservez <b>maintenant</b>","n_one":"{{count}} élément","n_many":"{{count}} d\'éléments","n_other":"{{count}} éléments","save":"Enregistrer","note":"Kiorly"}');
    writeFileSync(join(dir, "fr.json.manifest.json"), JSON.stringify({ review: "HUMAN_REVIEWED" }));
    const pharmacy = SURFACES.filter((s) => s.id === "pharmacy-web");
    const measured = loadMeasured(pharmacy, [root], ["Kiorly"]);
    const m = buildMatrix(measured, pharmacy);
    const fr = m.cells.find((c) => c.locale === "fr")!;
    assert.equal(fr.state, "MEASURED"); assert.equal(fr.review, "HUMAN_REVIEWED");
    assert.equal(fr.metrics!.duplicate, 1); assert.equal(fr.metrics!.complete, false);
    // a checkout with no English catalogue is reported, not skipped
    rmSync(join(dir, "en.json"));
    const bad = loadMeasured(pharmacy, [root]);
    assert.match(bad["pharmacy-web"]!.unloadable ?? "", /English source/);
    // no checkout at all: the cell stays as declared
    assert.deepEqual(loadMeasured(pharmacy, [join(root, "nowhere")]), {});
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("live loader: namespaced JSON (<ns>.<lang>.json) becomes key prefixes", () => {
  const root = mkdtempSync(join(tmpdir(), "i18n-live-"));
  try {
    const dir = join(root, "kiorly-marketplace", "apps", "web", "src", "i18n");
    mkdirSync(join(dir, "locales"), { recursive: true });
    writeFileSync(join(dir, "locales", "en.json"), JSON.stringify({ main: "Main" }));
    writeFileSync(join(dir, "booking.en.json"), JSON.stringify({ title: "Book" }));
    writeFileSync(join(dir, "booking.fr.json"), JSON.stringify({ title: "Réserver" }));
    const web = SURFACES.filter((s) => s.id === "marketplace-web");
    const measured = loadMeasured(web, [root]);
    assert.deepEqual(flatten(measured["marketplace-web"]!.catalogues.en), { main: "Main", "booking.title": "Book" });
    assert.deepEqual(flatten(measured["marketplace-web"]!.catalogues.fr), { "booking.title": "Réserver" });
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("enforced surfaces (platform/i18n/enabled.json): each listed fr or es catalogue found in a checkout passes L01", () => {
  const cfg = JSON.parse(readFileSync(join(import.meta.dirname, "..", "i18n", "enabled.json"), "utf8")) as { enabled: Record<string, Locale[]> };
  const ids = new Set(SURFACES.map((s) => s.id));
  for (const [id, langs] of Object.entries(cfg.enabled)) { assert.ok(ids.has(id), `unknown surface ${id}`); for (const l of langs) assert.ok(l === "fr" || l === "es", `${id}: only fr and es are enforced here`); }
  if (!Object.keys(cfg.enabled).length) return; // nothing enabled on 16 Dec 2026
  const roots = [join(import.meta.dirname, "..", ".."), join(import.meta.dirname, "..", "..", "..")].filter((r) => existsSync(r));
  const m = buildMatrix(loadMeasured(SURFACES, roots));
  assert.deepEqual(evaluateGate(m, { enabled: cfg.enabled, locales: ["fr", "es"] }), []);
});
