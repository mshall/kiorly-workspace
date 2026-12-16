// KIORLY_I18N_FR_ES, W1-WS-1 and W1-GLOSS-1: the glossary lint and the critical-key list. Runs inside `npm test` of the workspace. Synthetic fixtures only.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DOCS, FILES } from "../i18n/cli.ts";
import { isCriticalKey, keyTokens, type CriticalList } from "../i18n/critical.ts";
import { errorsOf, FOUNDER_ROWS, lintCatalogue, lintGlossary, lintTrees, literalDoNotTranslate, norm, REQUIRED_ACTOR_TERMS, type Finding, type Glossary } from "../i18n/glossary-lint.ts";
import { buildMatrix, evaluateGate, flatten, type Locale } from "../i18n/matrix.ts";
import { loadMeasured } from "../i18n/live.ts";
import { SURFACES } from "../i18n/surfaces.ts";

const raw = readFileSync(FILES.glossary, "utf8");
const G = JSON.parse(raw) as Glossary;
const clone = (): Glossary => JSON.parse(raw) as Glossary;
const term = (g: Glossary, id: string) => g.terms.find((t) => t.id === id)!;
const rules = (f: Finding[]): string[] => errorsOf(f).map((x) => x.rule);
const RETIRED = ["kio", "rex"].join("");

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The glossary file
// ---------------------------------------------------------------------------------------------------------------------------------------------

test("glossary: the committed file lints clean and is a real expansion of the seed", () => {
  assert.deepEqual(errorsOf(lintGlossary(G, raw)), []);
  assert.ok(G.terms.length >= 100, `expected at least 100 terms, found ${G.terms.length}`);
  const seed = JSON.parse(readFileSync(join(DOCS, "glossary.seed.json"), "utf8")) as Glossary;
  const ids = new Set(G.terms.map((t) => t.id));
  for (const t of seed.terms) assert.ok(ids.has(t.id), `seed term ${t.id} must survive in the expanded glossary`);
  for (const t of seed.terms) { const n = term(G, t.id); for (const l of ["ar", "fr", "es"] as const) assert.equal(n[l], t[l], `${t.id}.${l} changed from the seed`); }
});

test("glossary: the five founder rows and the discharge rule are exact", () => {
  for (const [id, row] of Object.entries(FOUNDER_ROWS)) { const t = term(G, id); assert.equal(t.origin, "FOUNDER_SEED"); assert.equal(t.fr, row.fr); assert.equal(t.es, row.es); }
  assert.equal(term(G, "book_appointment").fr, "Prendre rendez-vous"); assert.equal(term(G, "book_appointment").es, "Reservar una cita");
  assert.equal(term(G, "reschedule").fr, "Déplacer le rendez-vous"); assert.equal(term(G, "reschedule").es, "Cambiar la cita");
  assert.equal(term(G, "health_record").fr, "Dossier médical"); assert.equal(term(G, "health_record").es, "Historia clínica");
  assert.equal(term(G, "amount_due").fr, "Montant à payer"); assert.equal(term(G, "amount_due").es, "Importe pendiente");
  assert.equal(term(G, "add_funds").fr, "Créditer le solde"); assert.equal(term(G, "add_funds").es, "Recargar saldo");
  const d = term(G, "discharge_clinical"), o = term(G, "sign_out");
  assert.equal(d.origin, "FOUNDER_SEED");
  assert.notEqual(norm(d.fr), norm(o.fr)); assert.notEqual(norm(d.es), norm(o.es));
  assert.equal(o.fr, "Se déconnecter"); assert.equal(o.es, "Cerrar sesión");
});

test("glossary: patient, practitioner, establishment, payer and bill recipient exist in all four languages", () => {
  for (const id of REQUIRED_ACTOR_TERMS) { const t = term(G, id); for (const l of ["en", "ar", "fr", "es"] as const) assert.ok(t[l].trim().length > 0, `${id}.${l}`); }
  assert.equal(term(G, "establishment").fr, "Établissement");
  assert.equal(term(G, "payer").es, "Pagador");
  assert.equal(term(G, "bill_recipient").fr, "Destinataire de la facture");
});

test("glossary: do-not-translate covers every product, third-party, standard and code named by the founder", () => {
  const dnt = literalDoNotTranslate(G);
  for (const t of ["Kiorly", "Kiorly for Business", "Kiorly Passport", "Kiorly Pay", "Kiorly Clinic", "Kiorly Nurse", "Kiorly Pharmacy", "Kiorly Lab", "Kiorly Radiology", "Kiorly Dental", "Kiorly Migration Hub", "Health Twin", "EGP", "FHIR", "HL7", "DICOM", "ICD-10", "mg", "ml", "CT", "MRI", "123"]) assert.ok(dnt.includes(t), t);
  assert.ok(dnt.indexOf("Kiorly Clinic") < dnt.indexOf("Kiorly"), "longer names are judged first");
});

test("glossary: no retired brand word anywhere in the glossary files", () => {
  for (const f of ["glossary.json", "glossary.seed.json", "critical-keys.json"]) assert.ok(!new RegExp(RETIRED, "i").test(readFileSync(join(DOCS, f), "utf8")), f);
});

test("glossary mutations: every way of breaking the file is caught", () => {
  const m = (edit: (g: Glossary) => void): string[] => { const g = clone(); edit(g); return rules(lintGlossary(g)); };
  assert.ok(m((g) => { term(g, "book_appointment").fr = "Réserver"; }).includes("founder-row"), "founder row edited");
  assert.ok(m((g) => { term(g, "amount_due").origin = "SEED_PROPOSED"; }).includes("founder-row"), "founder row demoted");
  assert.ok(m((g) => { g.terms = g.terms.filter((t) => t.id !== "add_funds"); }).includes("founder-row"), "founder row removed");
  assert.ok(m((g) => { g.terms = g.terms.filter((t) => t.id !== "bill_recipient"); }).includes("required-term"), "actor term removed");
  assert.ok(m((g) => { term(g, "sign_out").fr = term(g, "discharge_clinical").fr; }).includes("discharge-logout"), "logout made equal to discharge");
  assert.ok(m((g) => { term(g, "discharge_clinical").es = "Cerrar sesión médica"; }).includes("discharge-logout"), "discharge overlaps logout");
  assert.ok(m((g) => { delete term(g, "sign_out").neverUse; }).includes("discharge-logout"), "forbidden forms removed from sign_out");
  assert.ok(m((g) => { term(g, "discharge_clinical").neverUse = { fr: ["Décharge"], es: ["Descarga"] }; }).includes("discharge-logout"), "discharge no longer forbids the sign-out wording");
  assert.ok(m((g) => { term(g, "save").enSource = ["Cancel"]; }).includes("ambiguous-source"), "one English source, two terms");
  assert.ok(m((g) => { term(g, "save").fr = ""; }).includes("missing-language"), "empty language");
  assert.ok(m((g) => { term(g, "save").domain = "weird"; }).includes("domain"), "unknown domain");
  assert.ok(m((g) => { g.terms.push({ ...term(g, "save") }); }).includes("id"), "duplicate id");
  assert.ok(m((g) => { term(g, "save").keyHints = ["("]; }).includes("regex"), "bad regex");
  assert.ok(m((g) => { g.doNotTranslate.brandAndProducts = (g.doNotTranslate.brandAndProducts as string[]).filter((x) => x !== "Kiorly Pay"); }).includes("do-not-translate"), "brand removed");
  assert.ok(m((g) => { term(g, "save").note = `old ${RETIRED} name`; }).includes("retired-brand"), "retired brand word");
  assert.ok(m((g) => { term(g, "sign_in").neverUse = { fr: ["Se connecter"] }; }).includes("self-forbidden"), "term forbids itself");
});

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Catalogue lint
// ---------------------------------------------------------------------------------------------------------------------------------------------

const en = { "home.cta": "Book an appointment", "appt.move": "Reschedule", "rec.title": "Health record", "pay.due": "Amount due", "wallet.add": "Add funds", "menu.logout": "Sign out", "ward.discharge": "Discharge", "file.get": "Download", "brand.line": "Welcome to Kiorly Clinic", "unit": "Take 5 mg", "q": "Are you sure?" };
const frOk = { "home.cta": "Prendre rendez-vous", "appt.move": "Déplacer le rendez-vous", "rec.title": "Dossier médical", "pay.due": "Montant à payer", "wallet.add": "Créditer le solde", "menu.logout": "Se déconnecter", "ward.discharge": "Sortie (fin de prise en charge)", "file.get": "Télécharger", "brand.line": "Bienvenue sur Kiorly Clinic", "unit": "Prenez 5 mg", "q": "Êtes-vous sûr ?" };
const esOk = { "home.cta": "Reservar una cita", "appt.move": "Cambiar la cita", "rec.title": "Historia clínica", "pay.due": "Importe pendiente", "wallet.add": "Recargar saldo", "menu.logout": "Cerrar sesión", "ward.discharge": "Alta médica", "file.get": "Descargar", "brand.line": "Le damos la bienvenida a Kiorly Clinic", "unit": "Tome 5 mg", "q": "¿Está seguro?" };
const lint = (target: Record<string, string>, lang: "fr" | "es", g: Glossary = G) => lintCatalogue(g, en, target, lang);

test("catalogue lint: faithful French and Spanish catalogues pass", () => {
  assert.deepEqual(errorsOf(lint(frOk, "fr")), []);
  assert.deepEqual(errorsOf(lint(esOk, "es")), []);
  assert.deepEqual(lint(frOk, "fr"), [], "no warning either");
});

test("catalogue lint: the five founder terms must be used exactly", () => {
  for (const [key, bad] of [["home.cta", "Réserver"], ["appt.move", "Reporter"], ["rec.title", "Dossier de santé"], ["pay.due", "Somme due"], ["wallet.add", "Ajouter des fonds"]] as const) {
    const f = lint({ ...frOk, [key]: bad }, "fr");
    assert.deepEqual(rules(f), ["glossary-mismatch"], key);
    assert.equal(f[0]!.key, key);
  }
  for (const [key, bad] of [["home.cta", "Reservar cita"], ["appt.move", "Reprogramar"], ["rec.title", "Expediente"], ["pay.due", "Monto adeudado"], ["wallet.add", "Agregar fondos"]] as const) assert.deepEqual(rules(lint({ ...esOk, [key]: bad }, "es")), ["glossary-mismatch"], key);
  assert.deepEqual(rules(lint({ ...frOk, "home.cta": "prendre rendez-vous !" }, "fr")), [], "case and trailing punctuation are ignored");
});

test("catalogue lint: a medical-discharge string never carries a logout term, and a logout string never carries the discharge term", () => {
  assert.deepEqual(rules(lint({ ...frOk, "menu.logout": "Sortie" }, "fr")).sort(), ["discharge-logout-crossover", "glossary-mismatch"]);
  assert.ok(rules(lint({ ...frOk, "menu.logout": "Sortie" }, "fr")).includes("discharge-logout-crossover"));
  assert.ok(rules(lint({ ...esOk, "menu.logout": "Alta" }, "es")).includes("discharge-logout-crossover"));
  assert.ok(rules(lint({ ...frOk, "ward.discharge": "Se déconnecter" }, "fr")).includes("discharge-logout-crossover"));
  assert.ok(rules(lint({ ...esOk, "ward.discharge": "Cerrar sesión" }, "es")).includes("discharge-logout-crossover"));
  assert.ok(rules(lint({ ...frOk, "ward.discharge": "Déconnexion du patient" }, "fr")).includes("discharge-logout-crossover"));
  // a key hint alone is enough: the source text may differ from the glossary phrase
  const e2 = { ...en, "patient.discharge.title": "Leaving hospital" };
  const f = lintCatalogue(G, e2, { ...esOk, "patient.discharge.title": "Cerrar sesión del hospital" }, "es");
  assert.ok(rules(f).includes("discharge-logout-crossover"));
  // the same word is fine where it does not denote discharge: Descargar for a file download
  assert.deepEqual(rules(lint(esOk, "es")), []);
  assert.ok(rules(lintCatalogue(G, { ...en, "ward.discharge": "Discharge" }, { ...esOk, "ward.discharge": "Descarga" }, "es")).includes("discharge-logout-crossover"));
});

test("catalogue lint: brand names, products and codes must survive translation", () => {
  assert.ok(rules(lint({ ...frOk, "brand.line": "Bienvenue sur Clinique Kiorly" }, "fr")).includes("do-not-translate"), "Kiorly Clinic reordered");
  assert.ok(rules(lint({ ...esOk, "unit": "Tome 5 miligramos" }, "es")).includes("do-not-translate"), "unit mg spelled out");
  assert.deepEqual(rules(lint({ ...frOk, "brand.line": "Bienvenue sur Kiorly Clinic." }, "fr")), []);
});

test("catalogue lint: Spanish needs inverted punctuation", () => {
  assert.ok(rules(lint({ ...esOk, q: "Está seguro?" }, "es")).includes("es-inverted-punctuation"));
  assert.ok(rules(lintCatalogue(G, { x: "Done!" }, { x: "Listo!" }, "es")).includes("es-inverted-punctuation"));
  assert.deepEqual(rules(lintCatalogue(G, { x: "Done!" }, { x: "¡Listo!" }, "es")), []);
  assert.deepEqual(rules(lintCatalogue(G, { x: "See https://kiorly.com/a?b=1" }, { x: "Vea https://kiorly.com/a?b=1" }, "es")), [], "a question mark inside a URL is not punctuation");
});

test("catalogue lint: informal address and French typography are warnings, not failures", () => {
  const f = lintCatalogue(G, { x: "You can pay now" }, { x: "Tu peux payer maintenant" }, "fr");
  assert.deepEqual(errorsOf(f), []); assert.ok(f.some((x) => x.rule === "informal-address"));
  const g = lintCatalogue(G, { x: "You can pay now" }, { x: "Puedes pagar ahora" }, "es");
  assert.ok(g.some((x) => x.rule === "informal-address") && errorsOf(g).length === 0);
  assert.ok(lintCatalogue(G, { x: "Sure?" }, { x: "Sûr?" }, "fr").some((x) => x.rule === "fr-punctuation-space"));
  assert.ok(!lintCatalogue(G, { x: "Sure?" }, { x: "Sûr ?" }, "fr").some((x) => x.rule === "fr-punctuation-space"));
  assert.ok(!lintCatalogue(G, { x: "At 10:30" }, { x: "À 10:30" }, "fr").some((x) => x.rule === "fr-punctuation-space"), "times are not punctuation");
});

test("catalogue lint: an exception key keeps the anatomy meaning of Back", () => {
  const e = { "nav.back": "Back", "twin.backView": "Back" };
  assert.deepEqual(rules(lintCatalogue(G, e, { "nav.back": "Retour", "twin.backView": "Dos" }, "fr")), []);
  assert.deepEqual(rules(lintCatalogue(G, e, { "nav.back": "Dos", "twin.backView": "Dos" }, "fr")), ["glossary-mismatch"]);
});

test("catalogue lint: variants (Infirmier / infirmière) accept either form", () => {
  assert.deepEqual(rules(lintCatalogue(G, { r: "Nurse" }, { r: "Infirmière" }, "fr")), []);
  assert.deepEqual(rules(lintCatalogue(G, { r: "Nurse" }, { r: "Infirmier / infirmière" }, "fr")), []);
  assert.deepEqual(rules(lintCatalogue(G, { r: "Nurse" }, { r: "Aide-soignant" }, "fr")), ["glossary-mismatch"]);
});

test("catalogue lint: skipKeys exempt reference data; blank and missing target strings are left to the L01 matrix", () => {
  assert.deepEqual(rules(lintCatalogue(G, { "ref.x": "Back" }, { "ref.x": "Dos" }, "fr", { skipKeys: ["^ref\\."] })), []);
  assert.deepEqual(lintCatalogue(G, en, { "home.cta": "" }, "fr"), []);
  assert.deepEqual(lintCatalogue(G, en, {}, "fr"), []);
  assert.deepEqual(rules(lintTrees(G, { a: { b: "Pay" } }, { a: { b: "Régler" } }, "fr")), ["glossary-mismatch"]);
});

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Critical keys (W1-GLOSS-1)
// ---------------------------------------------------------------------------------------------------------------------------------------------

const CK = JSON.parse(readFileSync(join(DOCS, "critical-keys.json"), "utf8")) as CriticalList & { schema: string };

test("critical keys: every surface named exists in the manifest and the plan's T3 namespaces are all listed", () => {
  const ids = new Set(SURFACES.map((s) => s.id));
  for (const id of [...Object.keys(CK.wholeSurfaceT3), ...Object.keys(CK.namespacesBySurface)]) assert.ok(ids.has(id), id);
  const ns = CK.namespacesBySurface;
  for (const n of ["dx", "rxc", "rxw", "care", "careHub", "continuity", "mt", "idn", "ra", "passport"]) assert.ok(ns["marketplace-web"]!.includes(n), `marketplace-web ${n}`);
  for (const n of ["pay", "commissions", "revenueAssurance", "kiorlyPrices", "internalRoles", "identityGovernance"]) assert.ok(ns["ops-console"]!.includes(n), `ops ${n}`);
  for (const n of ["lab-orders", "radiology-referrals", "identity", "plan-billing", "pay", "credits"]) assert.ok(ns["clinic-web"]!.includes(n), `clinic ${n}`);
  for (const n of ["clinic-erx", "clinic-credit", "clinic-settlement", "desk-pay"]) assert.ok(ns["business-mobile"]!.includes(n), `business mobile ${n}`);
  assert.deepEqual([...CK.passportNeedsHumanKeys].sort(), ["draft.consent", "draft.deletion", "draft.export", "draft.guardian", "draft.majority", "draft.merge"]);
});

test("critical keys: verdicts", () => {
  const v = (s: string, k: string) => isCriticalKey(CK, s, k);
  assert.equal(v("safety-lexicons", "anything").critical, true);
  assert.equal(v("passport", "draft.consent").via, "needs-human-key");
  assert.equal(v("marketplace-web", "careHub.title").via, "namespace");
  assert.equal(v("marketplace-web", "careHub.title").critical, true);
  assert.equal(v("clinic-web", "plan-billing.heading").domain, "financial");
  assert.equal(v("clinic-web", "creditsTitle").critical, true, "credit token");
  assert.equal(v("pharmacy-web", "rx.dispensing.confirm").critical, true);
  assert.equal(v("lab-web", "orders.criticalValue").critical, true);
  assert.equal(v("account-business-site", "nav.pricing").domain, "financial");
  assert.equal(v("marketplace-web", "footer.privacyPolicy").domain, "consent");
  assert.equal(v("lab-web", "menu.logout").critical, false);
  assert.equal(v("dental-web", "btn.save").critical, false);
  assert.equal(v("lab-web", "nav.payload").critical, false, "tokens match whole words only");
  assert.deepEqual(keyTokens("careHub.invoice_total-v2"), ["care", "hub", "invoice", "total", "v2"]);
});

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Wiring: the enforced catalogues are linted against the glossary
// ---------------------------------------------------------------------------------------------------------------------------------------------

test("enforced surfaces: every fr and es catalogue listed in platform/i18n/enabled.json passes L01 and the glossary lint", () => {
  const cfg = JSON.parse(readFileSync(join(import.meta.dirname, "..", "i18n", "enabled.json"), "utf8")) as { enabled: Record<string, Locale[]> };
  if (!Object.keys(cfg.enabled).length) { assert.deepEqual(cfg.enabled, {}); return; }
  const roots = [join(import.meta.dirname, "..", ".."), join(import.meta.dirname, "..", "..", "..")].filter((r) => existsSync(r));
  const measured = loadMeasured(SURFACES, roots, literalDoNotTranslate(G));
  assert.deepEqual(evaluateGate(buildMatrix(measured), { enabled: cfg.enabled }), []);
  for (const [id, langs] of Object.entries(cfg.enabled)) for (const l of langs) {
    const m = measured[id]; assert.ok(m, `${id}: no checkout found`);
    assert.deepEqual(errorsOf(lintCatalogue(G, flatten(m.catalogues.en), flatten(m.catalogues[l]), l as "fr" | "es", { surface: id })), [], `${id}/${l}`);
  }
});
