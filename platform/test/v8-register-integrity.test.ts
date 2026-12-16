/**
 * Kiorly for Business V8 addendum registers: P01-P10 and T01-T20 must be complete and unique,
 * the committed JSON must match the canonical source, and the V6/V7 registers must stay unchanged.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  P_REGISTER,
  STATUS_VOCABULARY,
  T_REGISTER,
  buildP,
  buildT,
} from "../../_docs/v8-acceptance/v8-registers.mjs";

const DIR = join(import.meta.dirname, "..", "..", "_docs", "v8-acceptance");
const V6 = join(import.meta.dirname, "..", "..", "_docs", "v6-acceptance");
const V7 = join(import.meta.dirname, "..", "..", "_docs", "v7-acceptance");
const readJson = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const read = (p: string) => readFileSync(p, "utf8");

const P_IDS = Array.from({ length: 10 }, (_, i) => `P${String(i + 1).padStart(2, "0")}`);
const T_IDS = Array.from({ length: 20 }, (_, i) => `T${String(i + 1).padStart(2, "0")}`);

test("V8 registers: P01-P10 and T01-T20 are complete and unique", () => {
  assert.deepEqual([...P_REGISTER.map((p: { id: string }) => p.id)].sort(), [...P_IDS].sort());
  assert.deepEqual([...T_REGISTER.map((t: { id: string }) => t.id)].sort(), [...T_IDS].sort());
  assert.equal(new Set(P_REGISTER.map((p: { id: string }) => p.id)).size, 10);
  assert.equal(new Set(T_REGISTER.map((t: { id: string }) => t.id)).size, 20);
});

test("V8 registers: committed JSON equals the canonical build", () => {
  assert.deepEqual(readJson(join(DIR, "V8_P_REGISTER.json")), buildP());
  assert.deepEqual(readJson(join(DIR, "V8_T_REGISTER.json")), buildT());
  assert.equal(buildP().counts.P, 10);
  assert.equal(buildT().counts.T, 20);
});

test("V8 registers: every capability and test carries its required fields and a known status", () => {
  for (const p of P_REGISTER) {
    for (const f of ["title", "requirement", "owner", "existing", "delta", "dependency", "status", "next", "contract"]) {
      assert.ok(typeof p[f] === "string" && p[f].trim().length > 0, `${p.id}: missing ${f}`);
    }
    assert.ok(Array.isArray(p.repos) && p.repos.length > 0, `${p.id}: repos`);
    assert.ok(STATUS_VOCABULARY.includes(p.status), `${p.id}: unknown status ${p.status}`);
  }
  for (const t of T_REGISTER) {
    for (const f of ["title", "requirement", "owner", "status", "next"]) {
      assert.ok(typeof t[f] === "string" && t[f].trim().length > 0, `${t.id}: missing ${f}`);
    }
    assert.ok(STATUS_VOCABULARY.includes(t.status), `${t.id}: unknown status ${t.status}`);
  }
});

test("V8: V6 and V7 registers are preserved unchanged", () => {
  const v6 = readJson(join(V6, "CANONICAL_ACCEPTANCE_MANIFEST_V6.json"));
  assert.equal(v6.canonicalChecksum, "1ad221f70fcfea91a741ec3bd549bc5153c6c56179e9a6e5bce75ad3298a9e4e");
  assert.deepEqual(v6.counts, { E: 20, X: 8, total: 28 });
  const c = readJson(join(V7, "V7_C_REGISTER.json"));
  const b = readJson(join(V7, "V7_B_REGISTER.json"));
  assert.equal(c.family, "V7-C");
  assert.equal(b.family, "V7-B");
  assert.equal(c.capabilities.length, 18);
  assert.equal(b.tests.length, 24);
});

test("V8: the closure register carries the appended P/T scope", () => {
  const md = read(join(V6, "CLOSURE_REGISTER_V6.md"));
  assert.match(md, /## 10\. V8 addendum/);
  for (const id of [...P_IDS, ...T_IDS]) assert.ok(md.includes(`| ${id} |`), `register missing ${id}`);
});

test("V8 registers: no legacy brand word in the new V8 files", () => {
  const legacy = new RegExp(["ki", "orex"].join(""), "i");
  for (const f of ["v8-registers.mjs", "V8_P_REGISTER.json", "V8_T_REGISTER.json", "V8_CLOSURE_APPEND.md"]) {
    assert.doesNotMatch(read(join(DIR, f)), legacy, `${f} must use the Kiorly name`);
  }
});
