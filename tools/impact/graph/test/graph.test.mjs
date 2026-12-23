import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { tokenize, extractImports } from "../src/lex.mjs";
import { buildGraph, GraphError, parseJsonc } from "../src/graph.mjs";
import { compileGraph, compileRules, classifyEntries } from "../../src/classify.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const REPO = join(here, "..", "fixtures", "repo");
const BIN = join(here, "..", "bin", "impact-graph.mjs");
const ex = (src, jsx = false) => extractImports(tokenize(src, { jsx }));
const specs = (src, jsx) => ex(src, jsx).specs.map((s) => s.spec);

// lexer and extraction
test("static, side-effect, default, namespace, named imports", () => {
  assert.deepEqual(specs(`import a from 'a'; import * as b from "b"; import {c, d as e} from 'c'; import 'side'; import f, {g} from 'f';`), ["a", "b", "c", "side", "f"]);
});
test("type-only imports and exports are ignored", () => {
  assert.deepEqual(specs(`import type {A} from 'a'; import type B from 'b'; import {type C} from 'c'; import {type D, type E as F} from 'd'; export type {G} from 'g'; export type * from 'h';`), []);
  assert.deepEqual(specs(`import {type A, b} from 'mixed'; import type, {x} from 'tt'; import type from 'named-type';`), ["mixed", "tt", "named-type"]);
});
test("re-exports and barrels", () => assert.deepEqual(specs(`export * from 'a'; export {x, y as z} from 'b'; export * as ns from 'c'; export {local};`), ["a", "b", "c"]));
test("dynamic literal vs non-literal, require, template", () => {
  const r = ex("import('a'); import(`b`); import(`c${x}`); import(v); require('d'); require(w); x.require('no'); obj.import('no');");
  assert.deepEqual(r.specs.map((s) => s.spec), ["a", "b", "d"]);
  assert.deepEqual(r.opaque.map((o) => o.kind), ["dynamic-non-literal", "dynamic-non-literal", "require-non-literal"]);
});
test("comments, strings and regex do not produce imports", () => {
  assert.deepEqual(specs(`// import 'a'\n/* import 'b' */ const s = "import 'c'"; const t = \`import 'd'\`; const r = /import 'e'/; import 'real';`), ["real"]);
});
test("import.meta and import equals", () => assert.deepEqual(specs(`const u = import.meta.url; import fs = require('fs');`), ["fs"]));
test("template substitution containing a require is seen", () => assert.deepEqual(specs("const s = `a ${require('inner')} b`;"), ["inner"]));
test("unterminated string and comment throw (strict), JSX mode recovers from stray quotes", () => {
  assert.throws(() => tokenize(`const s = "oops;`), /unterminated string/);
  assert.throws(() => tokenize(`/* never`), /unterminated comment/);
  assert.deepEqual(specs(`import a from 'a';\nconst v = <p>Don't</p>;\nimport b from 'b';`, true), ["a", "b"]);
});

test("parseJsonc handles comments and trailing commas", () => assert.deepEqual(parseJsonc('{ /*c*/ "a": [1,2,], // x\n "u": "http://x", }'), { a: [1, 2], u: "http://x" }));

// generator on the fixture
const g = () => buildGraph(REPO);
test("fixture graph: aliases, barrels, packages, cycle, type-only", () => {
  const { imports, packages } = g();
  assert.deepEqual(imports["apps/web/src/main.tsx"], ["apps/web/src/cycle-a.ts", "apps/web/src/lazy.ts", "apps/web/src/required.js", "apps/web/src/typeonly.ts", "apps/web/src/util.ts", "packages/core/src/index.ts"]);
  assert.deepEqual(imports["packages/core/src/index.ts"], ["packages/core/src/barrel/index.ts"]);
  assert.deepEqual(imports["packages/core/src/barrel/index.ts"], ["packages/core/src/barrel/a.ts", "packages/core/src/barrel/b.ts", "packages/core/src/barrel/c.ts"]);
  assert.deepEqual(imports["apps/web/src/cycle-a.ts"], ["apps/web/src/cycle-b.ts"]);
  assert.deepEqual(imports["apps/web/src/cycle-b.ts"], ["apps/web/src/cycle-a.ts"]);
  assert.deepEqual(imports["apps/web/src/typeonly.ts"], []);
  assert.deepEqual(packages["@fx/web"].imports, ["@fx/core"]);
  assert.equal(packages["@fx/core"].dir, "packages/core");
});
test("fixture graph: unresolved are recorded, never dropped", () => {
  const u = g().unresolved;
  const has = (file, reason, specifier) => u.some((x) => x.file === file && x.reason === reason && (specifier === undefined || x.specifier === specifier));
  assert.ok(has("apps/web/src/dyn.ts", "dynamic-non-literal"));
  assert.equal(u.filter((x) => x.file === "apps/web/src/dyn.ts" && x.reason === "dynamic-non-literal").length, 2);
  assert.ok(has("apps/web/src/dyn.ts", "require-non-literal"));
  assert.ok(has("apps/web/src/broken.ts", "unparseable"));
  assert.ok(has("apps/web/src/missing.ts", "unresolved-relative", "./nope"));
  assert.ok(has("apps/web/src/missing.ts", "unresolved-alias", "@app/nope"));
  assert.ok(g().imports["apps/web/src/broken.ts"] !== undefined, "unparseable file stays a node");
});
test("fixture graph: lockfile and generated roots, node_modules ignored, external counted", () => {
  const r = g();
  assert.deepEqual(r.roots.lockfiles, ["package-lock.json"]);
  assert.deepEqual(r.roots.generated, ["apps/web/src/generated/client.ts"]);
  assert.ok(!Object.keys(r.imports).some((f) => f.includes("node_modules")));
  assert.equal(r.stats.externalSpecifiers, 2); // node:fs, left-pad
  assert.equal(r.complete, true);
});
test("output is deterministic and matches the committed golden file", () => {
  const a = JSON.stringify(g()); assert.equal(a, JSON.stringify(g()));
  assert.equal(JSON.stringify(g(), null, 2) + "\n", readFileSync(join(here, "..", "fixtures", "expected-graph.json"), "utf8"));
});

// guards and failure modes
test("--max-files guard throws MAX_FILES and CLI writes nothing", () => {
  assert.throws(() => buildGraph(REPO, { maxFiles: 3 }), (e) => e instanceof GraphError && e.code === "MAX_FILES");
  const d = mkdtempSync(join(tmpdir(), "ig-")); const out = join(d, "g.json");
  try {
    const r = spawnSync("node", [BIN, "--repo", REPO, "--out", out, "--max-files", "3"], { encoding: "utf8" });
    assert.equal(r.status, 3); assert.match(r.stderr, /MAX_FILES/); assert.ok(!existsSync(out));
    const ok = spawnSync("node", [BIN, "--repo", REPO, "--out", out], { encoding: "utf8" });
    assert.equal(ok.status, 0); assert.equal(JSON.parse(readFileSync(out, "utf8")).version, 1);
    assert.equal(spawnSync("node", [BIN, "--repo", join(d, "missing"), "--out", out], { encoding: "utf8" }).status, 3);
    assert.equal(spawnSync("node", [BIN], { encoding: "utf8" }).status, 2);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
test("symlinks are not followed and are recorded; oversized and bad tsconfig recorded", () => {
  const d = mkdtempSync(join(tmpdir(), "ig-"));
  try {
    mkdirSync(join(d, "src")); writeFileSync(join(d, "src/a.ts"), "export const a = 1;\n");
    symlinkSync(join(d, "src"), join(d, "linked"));
    writeFileSync(join(d, "tsconfig.json"), "{ not json");
    writeFileSync(join(d, "src/big.ts"), "//" + "x".repeat(2 * 1024 * 1024 + 10));
    const r = buildGraph(d);
    for (const [file, reason] of [["linked", "symlink-not-followed"], ["tsconfig.json", "tsconfig-error"], ["src/big.ts", "too-large"]]) assert.ok(r.unresolved.some((u) => u.file === file && u.reason === reason), reason);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
test("TS-ESM .js specifiers resolve to .ts and directory index files", () => {
  const d = mkdtempSync(join(tmpdir(), "ig-"));
  try {
    mkdirSync(join(d, "lib")); writeFileSync(join(d, "lib/index.ts"), "");
    writeFileSync(join(d, "a.ts"), "export const a = 1;"); writeFileSync(join(d, "b.ts"), "import './a.js'; import './lib';");
    assert.deepEqual(buildGraph(d).imports["b.ts"], ["a.ts", "lib/index.ts"]);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// classifier integration: the graph feeds tools/impact
const RULES = compileRules(JSON.parse(readFileSync(join(here, "..", "..", "rules", "default-rules.json"), "utf8")));
test("classifier consumes the generated graph; changed or importing unresolved file -> unknown", () => {
  const graph = compileGraph(g());
  const E = (p) => ({ status: "M", path: p, oldMode: "100644", newMode: "100644", binary: false });
  assert.equal(classifyEntries([E("apps/web/src/dyn.ts")], RULES, graph).class, "unknown");
  assert.equal(classifyEntries([E("apps/web/src/lazy.ts")], RULES, graph).class, "unknown"); // importer dyn.ts has unresolved imports
  assert.equal(classifyEntries([E("apps/web/src/util.ts")], RULES, graph).class, "medium"); // importers are fully resolved
});
test("classifier: lifts via importers, roots are high, incomplete graph rejected", () => {
  const graph = compileGraph({ ...g(), unresolved: [] });
  const E = (p) => ({ status: "M", path: p, oldMode: "100644", newMode: "100644", binary: false });
  assert.equal(classifyEntries([E("apps/web/src/generated/client.ts")], RULES, graph).class, "high");
  assert.equal(classifyEntries([E("apps/web/src/util.ts")], RULES, graph).class, "medium");
  assert.throws(() => compileGraph({ ...g(), complete: false }));
});

test("lexer: non-null assertion division and JSX closing tags are not regexes", () => {
  assert.deepEqual(specs("const m = sums[k]! / counts[k]!; import 'x';"), ["x"]);
  assert.deepEqual(specs("const v = <a href={`${b}/x`}>t</a>; const w = <b>q</b>; import('y');", true), ["y"]);
  assert.deepEqual(specs("if (/import 'no'/.test(s)) {}; import 'yes';"), ["yes"]);
});
