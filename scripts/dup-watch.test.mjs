// Unit tests for scripts/dup-watch.mjs: pair exemptions and --exclude-type-only (additive, default off).
// Run: node --test scripts/dup-watch.test.mjs   (offline, no dependencies, fixtures live in a temp folder).
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "dup-watch.mjs");
const ZERO = { version: 1, caps: { redundantLines: { backend: 0, ui: 0, ci: 0, prisma: 0 }, families: { backend: 0, ui: 0, ci: 0, prisma: 0 }, exportNamesIdentical: 0, nearDuplicateFunctions: 0, prismaSameNameModels: 0 }, allowlist: [], allowlistMax: 0 };

// 40 multi-line exported functions: a clone family, 40 identical exports and one near-duplicate function group when copied.
const fnBody = (seed) => Array.from({ length: 40 }, (_, i) => `export function step${seed}${i}(input) {\n  const a = input + ${i};\n  const b = a * 3;\n  const c = b + a;\n  return c - a + input;\n}`).join("\n");
const mirror = (seed = "k") => fnBody(seed);
// a type-only shape: an exported interface with 6 fields (8 lines, above the 6-line function metric floor)
const shape = (name) => `export interface ${name} {\n  alpha: string;\n  beta: number;\n  gamma: boolean;\n  delta: string[];\n  epsilon: number;\n  zeta: string;\n}\n`;

function fixture(files) {
  const d = mkdtempSync(join(tmpdir(), "dupwatch-"));
  for (const [rel, text] of Object.entries(files)) { mkdirSync(dirname(join(d, rel)), { recursive: true }); writeFileSync(join(d, rel), text); }
  return d;
}
function run(d, baseline, extra = []) {
  const bp = join(d, "baseline.json");
  writeFileSync(bp, JSON.stringify(baseline));
  const out = join(d, "_out");
  const r = spawnSync(process.execPath, [SCRIPT, "check", "--root", `t=${d}`, "--baseline", bp, "--threshold", "0", "--count-threshold", "0", "--out", out, ...extra], { encoding: "utf8" });
  let json = null; try { json = JSON.parse(readFileSync(join(out, "dup-watch.json"), "utf8")); } catch { /* none */ }
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, text: r.stdout + r.stderr, json };
}
const withEx = (exemptions, more = {}) => ({ ...ZERO, exemptions, ...more });
const mirrorFiles = (extra = {}) => ({ "src/m.ts": mirror(), "web/m.mjs": mirror(), "test/parity.test.mjs": "import a from '../src/m.js';\nimport b from '../web/m.mjs';\nexport const used = [a, b];\n", ...extra });
const mirrorEx = (o = {}) => ({ a: "src/m.ts", b: "web/m.mjs", kind: "ts-js-mirror", reason: "intentional mirror", parityTest: "test/parity.test.mjs", ...o });

test("default: duplicate pair fails without exemptions (control)", () => {
  const d = fixture(mirrorFiles());
  try { const r = run(d, ZERO); assert.equal(r.code, 1); assert.match(r.text, /NEW duplicates/); } finally { rmSync(d, { recursive: true }); }
});

test("default: no new keys leak into the report, empty exemptions list changes nothing", () => {
  const d = fixture(mirrorFiles());
  try {
    const base = run(d, ZERO);
    assert.equal(base.json.exemptions, undefined);
    assert.equal(base.json.params.excludeTypeOnly, undefined);
    assert.ok(base.json.functions.every((f) => f.members.every((m) => !("typeOnly" in m))));
    const empty = run(d, withEx([]));
    assert.equal(empty.stdout, base.stdout);
    assert.deepEqual(empty.json, base.json);
  } finally { rmSync(d, { recursive: true }); }
});

test("valid ts-js-mirror exemption passes, is listed with kind and reason, and is not counted against allowlistMax", () => {
  const d = fixture(mirrorFiles());
  try {
    const r = run(d, withEx([mirrorEx()]));
    assert.equal(r.code, 0, r.text);
    assert.match(r.stdout, /exemption \[ts-js-mirror\] src\/m\.ts <-> web\/m\.mjs: reason: intentional mirror; parity test: test\/parity\.test\.mjs/);
    assert.equal(r.json.exemptions[0].status, "active");
    assert.equal(r.json.metrics.nearDuplicateFunctions, 0);
    assert.equal(r.json.metrics.exportNamesIdentical, 0);
    assert.equal(r.json.families.length, 0);
    assert.equal(ZERO.allowlistMax, 0);
  } finally { rmSync(d, { recursive: true }); }
});

test("markdown report lists exemptions", () => {
  const d = fixture(mirrorFiles());
  try { run(d, withEx([mirrorEx()])); const md = readFileSync(join(d, "_out", "dup-watch.md"), "utf8"); assert.match(md, /Pair exemptions/); assert.match(md, /ts-js-mirror/); assert.match(md, /intentional mirror/); } finally { rmSync(d, { recursive: true }); }
});

test("parity test may name a side by repo-relative path string", () => {
  const d = fixture(mirrorFiles({ "test/parity.test.mjs": "// src/m.ts web/m.mjs\nexport const x = ['src/m.ts', 'web/m.mjs'];\n" }));
  try { assert.equal(run(d, withEx([mirrorEx()])).code, 0); } finally { rmSync(d, { recursive: true }); }
});

test("fails: parityTest missing", () => {
  const d = fixture(mirrorFiles());
  try { const e = mirrorEx(); delete e.parityTest; const r = run(d, withEx([e])); assert.equal(r.code, 1); assert.match(r.text, /parityTest is required for ts-js-mirror/); assert.equal(r.json.metrics.nearDuplicateFunctions > 0, true, "an invalid exemption must not hide anything"); } finally { rmSync(d, { recursive: true }); }
});

test("fails: parityTest file does not exist", () => {
  const d = fixture(mirrorFiles());
  try { const r = run(d, withEx([mirrorEx({ parityTest: "test/nope.test.mjs" })])); assert.equal(r.code, 1); assert.match(r.text, /parityTest does not exist/); } finally { rmSync(d, { recursive: true }); }
});

test("fails: parityTest outside the repo", () => {
  const d = fixture(mirrorFiles());
  try { const r = run(d, withEx([mirrorEx({ parityTest: "../escape.test.mjs" })])); assert.equal(r.code, 1); assert.match(r.text, /parityTest must be a path inside the repo/); } finally { rmSync(d, { recursive: true }); }
});

test("fails: parityTest references only one side", () => {
  const d = fixture(mirrorFiles({ "test/parity.test.mjs": "import a from '../src/m.js';\nexport const used = [a];\n" }));
  try { const r = run(d, withEx([mirrorEx()])); assert.equal(r.code, 1); assert.match(r.text, /parityTest does not reference web\/m\.mjs/); assert.doesNotMatch(r.text, /does not reference src\/m\.ts/); } finally { rmSync(d, { recursive: true }); }
});

test("fails: empty reason, unknown kind, same file twice, duplicate pair", () => {
  const d = fixture(mirrorFiles());
  try {
    assert.match(run(d, withEx([mirrorEx({ reason: "  " })])).text, /reason is required/);
    assert.match(run(d, withEx([mirrorEx({ kind: "whole-file" })])).text, /kind must be one of/);
    assert.match(run(d, withEx([mirrorEx({ b: "src/m.ts" })])).text, /a and b must be different files/);
    const dup = run(d, withEx([mirrorEx(), mirrorEx({ a: "web/m.mjs", b: "src/m.ts" })]));
    assert.equal(dup.code, 1); assert.match(dup.text, /duplicate exemption for this pair/);
  } finally { rmSync(d, { recursive: true }); }
});

test("fails: exemptions must be an array; exemptionsMax is a shrink-only ceiling", () => {
  const d = fixture(mirrorFiles());
  try {
    assert.match(run(d, { ...ZERO, exemptions: {} }).text, /exemptions must be an array/);
    const r = run(d, withEx([mirrorEx()], { exemptionsMax: 0 }));
    assert.equal(r.code, 1); assert.match(r.text, /exemptions grew: 1 > exemptionsMax 0/);
    assert.equal(run(d, withEx([mirrorEx()], { exemptionsMax: 1 })).code, 0);
  } finally { rmSync(d, { recursive: true }); }
});

test("stale exemption fails (pair no longer duplicates), so the list can only shrink", () => {
  const d = fixture(mirrorFiles({ "web/m.mjs": mirror("z").replace(/\* 3/g, "* 7").replace(/input \+/g, "input -") + "\nexport const only = 1;\n" }));
  try { const r = run(d, withEx([mirrorEx()])); assert.equal(r.code, 1); assert.match(r.text, /stale: this pair no longer duplicates/); assert.equal(r.json.exemptions[0].status, "stale"); } finally { rmSync(d, { recursive: true }); }
});

test("pair-level: an exemption does not hide another pair that involves the same file", () => {
  const d = fixture(mirrorFiles({ "web/other.mjs": mirror(), "test/parity.test.mjs": "import a from '../src/m.js';\nimport b from '../web/m.mjs';\nimport c from '../web/other.mjs';\nexport const used = [a, b, c];\n" }));
  try {
    const r = run(d, withEx([mirrorEx()]));
    assert.equal(r.code, 1, "m.ts and other.mjs still duplicate");
    assert.ok(r.json.metrics.nearDuplicateFunctions > 0 && r.json.metrics.exportNamesIdentical > 0);
    const all = [mirrorEx(), mirrorEx({ b: "web/other.mjs" }), mirrorEx({ a: "web/m.mjs", b: "web/other.mjs" })];
    assert.equal(run(d, withEx(all)).code, 0);
    const two = run(d, withEx([mirrorEx(), mirrorEx({ b: "web/other.mjs" })]));
    assert.equal(two.code, 1, "web/m.mjs and web/other.mjs remain a live pair");
  } finally { rmSync(d, { recursive: true }); }
});

test("pair-level: the allowlist stays whole-file while exemptions do not", () => {
  const d = fixture(mirrorFiles());
  try { const r = run(d, { ...ZERO, allowlist: [{ path: "web/m.mjs", reason: "x" }], allowlistMax: 1 }); assert.equal(r.code, 0); } finally { rmSync(d, { recursive: true }); }
});

test("type-shape: type-only pair with a reason passes without a parity test and is listed", () => {
  const d = fixture({ "src/a.ts": shape("Alpha"), "src/b.ts": shape("Bravo") });
  try {
    assert.equal(run(d, ZERO).code, 1, "control: type-only pair is counted by default");
    const r = run(d, withEx([{ a: "src/a.ts", b: "src/b.ts", kind: "type-shape", reason: "unrelated types with the same field list" }]));
    assert.equal(r.code, 0, r.text);
    assert.match(r.stdout, /exemption \[type-shape\] src\/a\.ts <-> src\/b\.ts: reason: unrelated types/);
  } finally { rmSync(d, { recursive: true }); }
});

test("type-shape: fails without a reason", () => {
  const d = fixture({ "src/a.ts": shape("Alpha"), "src/b.ts": shape("Bravo") });
  try { assert.match(run(d, withEx([{ a: "src/a.ts", b: "src/b.ts", kind: "type-shape", reason: "" }])).text, /reason is required/); } finally { rmSync(d, { recursive: true }); }
});

test("type-shape cannot excuse a real function copy (not type-only)", () => {
  const d = fixture(mirrorFiles());
  try { const r = run(d, withEx([mirrorEx({ kind: "type-shape" })])); assert.equal(r.code, 1); assert.match(r.text, /is not type-only/); } finally { rmSync(d, { recursive: true }); }
});

test("--exclude-type-only: default counts type-only shapes, the flag and the baseline setting leave them out", () => {
  const d = fixture({ "src/a.ts": shape("Alpha"), "src/b.ts": shape("Bravo") });
  try {
    const def = run(d, ZERO); assert.equal(def.code, 1); assert.equal(def.json.metrics.nearDuplicateFunctions, 1);
    const flag = run(d, ZERO, ["--exclude-type-only"]); assert.equal(flag.code, 0, flag.text); assert.equal(flag.json.metrics.nearDuplicateFunctions, 0); assert.equal(flag.json.params.excludeTypeOnly, true);
    assert.equal(run(d, { ...ZERO, excludeTypeOnly: true }).code, 0);
    assert.equal(run(d, { ...ZERO, excludeTypeOnly: false }).code, 1);
  } finally { rmSync(d, { recursive: true }); }
});

test("--exclude-type-only keeps real function copies and the same-name exports metric", () => {
  const d = fixture(mirrorFiles());
  try { const r = run(d, ZERO, ["--exclude-type-only"]); assert.equal(r.code, 1); assert.ok(r.json.metrics.nearDuplicateFunctions > 0); } finally { rmSync(d, { recursive: true }); }
  const e = fixture({ "src/a.ts": shape("Same"), "src/b.ts": shape("Same") });
  try { assert.equal(run(e, ZERO, ["--exclude-type-only"]).json.metrics.exportNamesIdentical, 1); } finally { rmSync(e, { recursive: true }); }
});

test("a type-shape exemption goes stale once type-only declarations are excluded", () => {
  const d = fixture({ "src/a.ts": shape("Alpha"), "src/b.ts": shape("Bravo") });
  try { const r = run(d, withEx([{ a: "src/a.ts", b: "src/b.ts", kind: "type-shape", reason: "r" }]), ["--exclude-type-only"]); assert.equal(r.code, 1); assert.match(r.text, /stale/); } finally { rmSync(d, { recursive: true }); }
});

test("--update-caps: a baseline without the new keys is rewritten exactly as before; exemptions are preserved when present", () => {
  const d = fixture({ "src/only.ts": "export const only = 1;\n" });
  try {
    const bp = join(d, "baseline.json");
    writeFileSync(bp, JSON.stringify(ZERO));
    let r = spawnSync(process.execPath, [SCRIPT, "check", "--root", `t=${d}`, "--baseline", bp, "--update-caps"], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    const plain = JSON.parse(readFileSync(bp, "utf8"));
    assert.deepEqual(Object.keys(plain), ["version", "note", "caps", "allowlist", "allowlistMax"]);
    const ex = [mirrorEx()];
    writeFileSync(bp, JSON.stringify({ ...ZERO, exemptions: ex, exemptionsMax: 3 }));
    spawnSync(process.execPath, [SCRIPT, "check", "--root", `t=${d}`, "--baseline", bp, "--update-caps"], { encoding: "utf8" });
    const kept = JSON.parse(readFileSync(bp, "utf8"));
    assert.deepEqual(kept.exemptions, ex); assert.equal(kept.exemptionsMax, 3);
    writeFileSync(bp, JSON.stringify(ZERO));
    spawnSync(process.execPath, [SCRIPT, "check", "--root", `t=${d}`, "--baseline", bp, "--update-caps", "--exclude-type-only"], { encoding: "utf8" });
    assert.equal(JSON.parse(readFileSync(bp, "utf8")).excludeTypeOnly, true);
  } finally { rmSync(d, { recursive: true }); }
});
