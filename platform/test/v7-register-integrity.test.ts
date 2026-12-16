/**
 * Kiorly for Business V7 addendum registers: C01-C18 and B01-B24 must stay complete and unique,
 * the committed JSON must match the canonical source, and the V6 acceptance manifest (E/X) must
 * remain untouched by V7.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  B_REGISTER,
  C_REGISTER,
  STATUS_VOCABULARY,
  buildB,
  buildC,
} from "../../_docs/v7-acceptance/v7-registers.mjs";

const DIR = join(import.meta.dirname, "..", "..", "_docs", "v7-acceptance");
const V6 = join(import.meta.dirname, "..", "..", "_docs", "v6-acceptance");
const readJson = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const read = (p: string) => readFileSync(p, "utf8");

const C_IDS = Array.from({ length: 18 }, (_, i) => `C${String(i + 1).padStart(2, "0")}`);
const B_IDS = Array.from({ length: 24 }, (_, i) => `B${String(i + 1).padStart(2, "0")}`);

test("V7 registers: C01-C18 and B01-B24 are complete and unique", () => {
  assert.deepEqual([...C_REGISTER.map((c: { id: string }) => c.id)].sort(), [...C_IDS].sort());
  assert.deepEqual([...B_REGISTER.map((b: { id: string }) => b.id)].sort(), [...B_IDS].sort());
  assert.equal(new Set(C_REGISTER.map((c: { id: string }) => c.id)).size, 18);
  assert.equal(new Set(B_REGISTER.map((b: { id: string }) => b.id)).size, 24);
});

test("V7 registers: committed JSON equals the canonical build", () => {
  assert.deepEqual(readJson(join(DIR, "V7_C_REGISTER.json")), buildC());
  assert.deepEqual(readJson(join(DIR, "V7_B_REGISTER.json")), buildB());
  assert.equal(buildC().counts.C, 18);
  assert.equal(buildB().counts.B, 24);
});

test("V7 registers: every capability and test carries its required fields and a known status", () => {
  for (const c of C_REGISTER) {
    for (const f of ["title", "requirement", "owner", "existing", "delta", "dependency", "status", "next"]) {
      assert.ok(typeof c[f] === "string" && c[f].trim().length > 0, `${c.id}: missing ${f}`);
    }
    assert.ok(STATUS_VOCABULARY.includes(c.status), `${c.id}: unknown status ${c.status}`);
  }
  for (const b of B_REGISTER) {
    for (const f of ["title", "requirement", "owner", "status", "next"]) {
      assert.ok(typeof b[f] === "string" && b[f].trim().length > 0, `${b.id}: missing ${f}`);
    }
    assert.ok(STATUS_VOCABULARY.includes(b.status), `${b.id}: unknown status ${b.status}`);
  }
});

test("V7: the V6 acceptance manifest and its checksum are unchanged", () => {
  const v6 = readJson(join(V6, "CANONICAL_ACCEPTANCE_MANIFEST_V6.json"));
  assert.equal(v6.canonicalChecksum, "1ad221f70fcfea91a741ec3bd549bc5153c6c56179e9a6e5bce75ad3298a9e4e");
  assert.deepEqual(v6.counts, { E: 20, X: 8, total: 28 });
  assert.equal(v6.cases.length, 28);
});

test("V7: the closure register carries the appended C/B scope", () => {
  const md = read(join(V6, "CLOSURE_REGISTER_V6.md"));
  assert.match(md, /## 9\. V7 addendum/);
  for (const id of [...C_IDS, ...B_IDS]) assert.ok(md.includes(`| ${id} |`), `register missing ${id}`);
});

test("V7 registers: no legacy brand word in the new V7 files", () => {
  const legacy = new RegExp(["ki", "orex"].join(""), "i");
  for (const f of ["v7-registers.mjs", "V7_C_REGISTER.json", "V7_B_REGISTER.json", "V7_CLOSURE_APPEND.md"]) {
    assert.doesNotMatch(read(join(DIR, f)), legacy, `${f} must use the Kiorly name`);
  }
});
