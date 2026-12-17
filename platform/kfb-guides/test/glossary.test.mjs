import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGlossary, loadAliases, buildAliasMap } from "../glossary/aliases.mjs";
import { normalizeQuery, searchGuides } from "../delivery/filter.ts";
import { guide, row, manifest } from "./fixtures.mjs";
// retired brand token, assembled so this file does not itself trip the naming gate
const RETIRED = new RegExp(["kio", "rex"].join(""), "i");

const HERE = dirname(fileURLToPath(import.meta.url));
const LOCALES = ["ar", "en", "fr", "es"];
const g = loadGlossary();

test("glossary: every term has all four languages, a rule, a meaning and a review state", () => {
  const ids = new Set();
  for (const t of g.terms) {
    assert.ok(!ids.has(t.id), `duplicate ${t.id}`); ids.add(t.id);
    for (const l of LOCALES) assert.ok(typeof t[l] === "string" && t[l].length > 0, `${t.id}.${l}`);
    assert.ok(t.meaning && t.rule && t.review, t.id);
    for (const other of t.notTheSameAs) assert.ok(g.terms.some((x) => x.id === other), `${t.id} references unknown ${other}`);
  }
  for (const must of ["account", "passport", "workspace", "patient", "invoice", "receipt", "claim", "settlement"]) assert.ok(ids.has(must), must);
});
test("glossary: the confusable pairs are kept apart (distinct words in every language)", () => {
  const by = Object.fromEntries(g.terms.map((t) => [t.id, t]));
  for (const l of LOCALES) for (const [a, b] of [["account", "workspace"], ["invoice", "receipt"], ["claim", "settlement"], ["invoice", "claim"], ["account", "patient"]]) assert.notEqual(by[a][l], by[b][l], `${a}/${b} ${l}`);
  assert.equal(by.passport.doNotTranslate, true);
  for (const l of LOCALES) assert.ok(by.passport[l].includes("Passport"));
});
test("glossary: UPSTREAM terms are identical to the shared i18n glossary (when the workspace checkout has it)", () => {
  const p = join(HERE, "..", "..", "..", "_docs", "i18n-fr-es", "glossary.json");
  if (!existsSync(p)) return;
  const up = new Map(JSON.parse(readFileSync(p, "utf8")).terms.map((t) => [t.id, t]));
  for (const t of g.terms.filter((x) => x.upstreamId)) {
    const u = up.get(t.upstreamId); assert.ok(u, `${t.upstreamId} missing upstream`);
    for (const l of LOCALES) assert.equal(t[l].toLowerCase(), u[l].toLowerCase(), `${t.id}.${l} differs from the shared glossary (case aside: UI strings are sentence case)`);
  }
});
test("glossary: no retired brand token and no formal-address slips in fr/es terms", () => {
  const text = JSON.stringify(g) + JSON.stringify(loadAliases());
  assert.ok(!RETIRED.test(text));
  for (const t of g.terms) { assert.ok(!/\b(tu|vos|vosotros)\b/i.test(t.es)); assert.ok(!/\btu\b|\bt'/i.test(t.fr)); }
});
test("aliases: Egyptian colloquial and spelling variants resolve to the same canonical words", () => {
  const doc = loadAliases(); const map = buildAliasMap(doc, "ar");
  const k = (s) => map[normalizeQuery(s)];
  assert.deepEqual(k("أغيّر معاد"), k("اغير معاد"));
  assert.ok(k("أغيّر معاد").includes("نقل"));
  assert.deepEqual(k("أطلع فاتورة"), k("اطلع فاتوره"));
  assert.ok(k("أطلع فاتورة").includes("فاتورة"));
  assert.ok(k("ايصال") && k("إيصال"));
  // French and Spanish accents fold
  const fr = buildAliasMap(doc, "fr"); assert.deepEqual(fr[normalizeQuery("décaler un RDV")], fr[normalizeQuery("decaler un rdv")]);
  const es = buildAliasMap(doc, "es"); assert.ok(es[normalizeQuery("Reagendar cita")]);
  for (const l of LOCALES) assert.ok(doc.aliases.some((a) => a.locale === l), l);
});
test("aliases: colloquial queries find the Arabic guide through the filtered search", () => {
  const ctx = { authenticated: true, subjectId: "s", orgId: "o", branchId: "b", orgBranchCount: 2, product: "clinic", device: "web", locale: "ar", market: "EG", plan: "pro", roleKeys: [], grantedPermissions: ["appointments.write"], entitlements: [], enabledFlags: ["appointments.reschedule"], enabledDependencies: ["appointments"], workflow: { states: ["appointment-scheduled"] }, authEpoch: 1 };
  const rec = { rows: [row("web", "ar")], article: guide("ar"), media: [] };
  const map = buildAliasMap(loadAliases(), "ar");
  for (const q of ["أغيّر معاد", "اغير معاد", "تغيير الميعاد"]) assert.equal(searchGuides([rec], ctx, q, { resolve: () => rec }, map).total, 1, q);
  assert.equal(searchGuides([rec], ctx, "اغير معاد", { resolve: () => rec }, {}).total, 0, "without the alias the colloquial phrase finds nothing: aliases are what bridge it");
  assert.equal(searchGuides([rec], { ...ctx, grantedPermissions: [] }, "اغير معاد", { resolve: () => rec }, map).total, 0, "aliases never bypass authorization");
});
