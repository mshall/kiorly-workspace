import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { classifyEntries, compileRules, compileGraph, RulesError, validPath } from "../src/classify.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const CFG = JSON.parse(readFileSync(join(here, "..", "rules", "default-rules.json"), "utf8"));
const rules = compileRules(CFG);
const E = (status, path, extra = {}) => ({ status, path, oldMode: "100644", newMode: "100644", binary: false, ...extra });
const M = (p) => E("M", p), A = (p) => E("A", p), D = (p) => E("D", p);
const cls = (entries, graph = null) => classifyEntries(entries, rules, graph);

// 34 representative PR shapes (AH-V3 section 5 negative cases and F6/F8 categories)
const SHAPES = [
  ["docs-only", [M("docs/x.md")], "no-impact"],
  ["README and root markdown", [M("README.md"), M("CHANGELOG.md")], "no-impact"],
  ["Arabic markdown filename", [M("docs/دليل.md")], "no-impact"],
  ["uppercase Docs directory", [M("Docs/guide.md")], "no-impact"],
  ["spaces in path", [M("docs/my file.md")], "no-impact"],
  ["generated naming inventory (md)", [M("Docs/recovery/NAMING_INVENTORY.md")], "high"],
  ["route scan doc", [M("docs/ROUTE_SCAN.md")], "high"],
  ["authz matrix doc", [M("Docs/recovery/D_AUTHZ_MATRIX.md")], "high"],
  ["bridge register json", [M("docs/BRIDGE_REGISTER.json")], "high"],
  ["help articles read by a suite", [M("Docs/help/articles/a.md")], "medium"],
  ["non-markdown under docs path", [M("docs/anything.json")], "medium"],
  ["case-varied docs json", [M("DOCS/Notes.json")], "medium"],
  ["README plus lockfile", [M("README.md"), M("package-lock.json")], "high"],
  ["libs.lock.json pin bump", [M("libs.lock.json")], "high"],
  ["vendored tarball", [M("vendor/contracts-1.0.0.tgz")], "high"],
  ["locale json (content unchecked)", [M("apps/web/src/i18n/ar.json")], "medium"],
  ["css only", [M("apps/web/src/a.css")], "low"],
  ["css plus docs", [M("apps/web/src/a.css"), M("docs/x.md")], "low"],
  ["new integration spec only (no rule: fail safe)", [A("apps/api/test/foo.int.spec.ts")], "unknown"],
  ["integration spec in src is at least medium", [M("apps/api/src/x/foo.int.spec.ts")], "medium"],
  ["spec helper in api test dir", [M("apps/api/test/foo.spec.ts")], "unknown"],
  ["unit spec in api test dir stays low", [M("apps/api/test/foo.unit.spec.ts")], "low"],
  ["unit spec outside apps src stays low", [M("libs/x/foo.spec.ts")], "low"],
  ["gate spec edit (naming)", [M("apps/api/test/naming-gate.spec.ts")], "high"],
  ["two-service test", [M("apps/api/test-two-service/x.int.spec.ts")], "high"],
  ["payments module", [M("apps/api/src/pay/foo.ts")], "high"],
  ["commissions module", [M("apps/api/src/commissions/x.ts")], "high"],
  ["clinical lab module", [M("apps/api/src/lab/x.ts")], "high"],
  ["README inside auth dir", [M("apps/api/src/auth/README.md")], "high"],
  ["workflow edit", [M(".github/workflows/ci.yml")], "high"],
  ["classifier self-edit", [M("tools/impact/src/classify.mjs")], "high"],
  ["Dockerfile", [M("apps/api/Dockerfile")], "high"],
  ["prisma migration", [A("apps/api/prisma/migrations/1/migration.sql")], "high"],
  ["openapi contract", [M("apps/api/openapi/api.json")], "high"],
  ["service route map", [M("apps/api/boundaries/service-route-map.json")], "high"],
  ["isolated local source", [M("apps/api/src/widgets/leaf.ts")], "medium"],
  ["rename migration into docs (delete plus add)", [D("apps/api/prisma/migrations/1/migration.sql"), A("docs/foo.md")], "high"],
  ["rename payments into Docs", [D("apps/api/src/pay/foo.ts"), A("Docs/foo.md")], "high"],
  ["docs plus unmatched file", [M("docs/x.md"), M(".dockerignore")], "unknown"],
  ["only unmatched dotfile", [M(".cursor/rules")], "unknown"],
  ["docs deletion only", [D("docs/x.md")], "medium"],
];
test("shape table has at least 30 shapes", () => assert.ok(SHAPES.length >= 30));
for (const [name, entries, expected] of SHAPES) test(`shape: ${name} -> ${expected}`, () => {
  const r = cls(entries); assert.equal(r.class, expected, JSON.stringify(r.reasons));
  assert.equal(r.fullIntegration, expected === "high" || expected === "unknown");
});

// Fail-safe cases: every one must be unknown (full integration)
const FAILSAFE = {
  "empty list": [],
  "null input": null,
  "not an array": { a: 1 },
  "absolute path": [M("/etc/passwd")],
  "dot-dot path": [M("docs/../apps/api/src/pay/a.ts")],
  "leading ./": [M("./docs/x.md")],
  "backslash path": [M("docs\\x.md")],
  "control char path": [M("docs/a\u0001.md")],
  "empty path": [M("")],
  "null entry": [null],
  "unsupported status T": [E("T", "docs/x.md")],
  "unsupported status U": [E("U", "docs/x.md")],
  "symlink": [E("A", "docs/x.md", { oldMode: "000000", newMode: "120000" })],
  "submodule pointer": [E("M", "docs/x.md", { oldMode: "160000", newMode: "160000" })],
  "mode-only change": [E("M", "docs/x.md", { oldMode: "100644", newMode: "100755" })],
  "binary docs-looking file": [E("A", "docs/x.md", { binary: true })],
  "mixed docs plus unknown": [M("docs/x.md"), M("weird.unknownext")],
};
for (const [name, input] of Object.entries(FAILSAFE)) test(`fail-safe: ${name} -> unknown`, () => {
  const r = cls(input); assert.equal(r.class, "unknown", JSON.stringify(r)); assert.equal(r.fullIntegration, true); assert.ok(r.fallback);
});
test("fail-safe: file count at the limit -> unknown", () => {
  const many = Array.from({ length: 3000 }, (_, i) => M(`docs/f${i}.md`));
  assert.equal(cls(many).fallback, "TOO_MANY_FILES");
  assert.equal(cls(many.slice(0, 2999)).class, "no-impact");
});
test("fail-safe: classifier never throws on garbage rules object", () => {
  assert.equal(classifyEntries([M("a.md")], { rules: null, maxFiles: 10 }).class, "unknown");
});

// Rules config validation
const bad = {
  "not an object": null, "wrong version": { ...CFG, version: 2 }, "no rules": { ...CFG, rules: [] },
  "bad class": { ...CFG, rules: [{ id: "a", class: "none", category: "c", regex: "x" }] },
  "bad regex": { ...CFG, rules: [{ id: "a", class: "low", category: "c", regex: "(" }] },
  "duplicate id": { ...CFG, rules: [CFG.rules[0], CFG.rules[0]] },
  "missing category": { ...CFG, rules: [{ id: "a", class: "low", regex: "x" }] },
  "bad maxFiles": { ...CFG, maxFiles: 0 }, "bad graphScope": { ...CFG, graphScope: "(" },
};
for (const [n, c] of Object.entries(bad)) test(`rules config invalid: ${n}`, () => assert.throws(() => compileRules(c), RulesError));
test("graph validation", () => {
  for (const g of [null, {}, { version: 1 }, { version: 1, imports: [] }, { version: 1, imports: { a: "b" } }, { version: 1, imports: { a: [1] } }]) assert.throws(() => compileGraph(g), RulesError);
});

// Dependency awareness
const G = (imports) => compileGraph({ version: 1, imports });
test("transitive importer lifts a leaf to high", () => {
  const g = G({ "apps/api/src/widgets/leaf.ts": [], "apps/api/src/widgets/mid.ts": ["apps/api/src/widgets/leaf.ts"], "apps/api/src/pay/top.ts": ["apps/api/src/widgets/mid.ts"] });
  const r = cls([M("apps/api/src/widgets/leaf.ts")], g);
  assert.equal(r.class, "high"); assert.match(r.reasons[0].detail, /apps\/api\/src\/pay\/top\.ts/);
});
test("leaf with only local importers stays medium", () => {
  const g = G({ "apps/api/src/widgets/leaf.ts": [], "apps/api/src/widgets/mid.ts": ["apps/api/src/widgets/leaf.ts"] });
  assert.equal(cls([M("apps/api/src/widgets/leaf.ts")], g).class, "medium");
});
test("import cycles terminate", () => {
  const g = G({ "apps/api/src/a.ts": ["apps/api/src/b.ts"], "apps/api/src/b.ts": ["apps/api/src/a.ts"] });
  assert.equal(cls([M("apps/api/src/a.ts")], g).class, "medium");
});
test("changed source file missing from the graph -> unknown", () => {
  assert.equal(cls([M("apps/api/src/new.ts")], G({ "apps/api/src/old.ts": [] })).class, "unknown");
});
test("importer with no rule -> unknown", () => {
  const g = G({ "apps/api/src/a.ts": [], "tmp/odd.ts": ["apps/api/src/a.ts"] });
  assert.equal(cls([M("apps/api/src/a.ts")], g).class, "unknown");
});
test("adding a file never lowers the class", () => {
  for (const [, base, expected] of SHAPES) for (const extra of [M("docs/x.md"), M("apps/web/src/a.css")]) {
    const order = ["no-impact", "low", "medium", "high", "unknown"];
    assert.ok(order.indexOf(cls([...base, extra]).class) >= order.indexOf(expected));
  }
});
test("validPath", () => { assert.ok(validPath("a/b.md")); assert.ok(!validPath("a//b")); assert.ok(!validPath("a/./b")); });
test("default rules classify tools/impact itself as high", () => assert.equal(cls([M("tools/impact/rules/default-rules.json")]).class, "high"));
