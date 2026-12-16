/**
 * Kiorly V6 canonical acceptance manifest integrity.
 *
 * Source of truth: _docs/v6-acceptance/canonical-acceptance-v6.mjs (verbatim section 09 of the V6 master prompt)
 * Machine-readable: _docs/v6-acceptance/CANONICAL_ACCEPTANCE_MANIFEST_V6.json
 * Preserved text:   _docs/v6-acceptance/KIORLY_V6_SECTION_09.md
 *
 * Enforces: unique IDs, exact set equality (E01-E20, X01-X08), canonical text checksum, required per-case metadata,
 * and that the committed manifest equals a fresh build from the canonical source.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import {
  CANONICAL_CASES,
  MANIFEST_VERSION,
  buildManifest,
  canonicalChecksum,
  sha256,
  sourceMarkdown,
} from "../../_docs/v6-acceptance/canonical-acceptance-v6.mjs";

const DIR = join(import.meta.dirname, "..", "..", "_docs", "v6-acceptance");
const readJson = (f: string) => JSON.parse(readFileSync(join(DIR, f), "utf8"));
const read = (f: string) => readFileSync(join(DIR, f), "utf8");

const EXPECTED_IDS = [
  ...Array.from({ length: 20 }, (_, i) => `E${String(i + 1).padStart(2, "0")}`),
  ...Array.from({ length: 8 }, (_, i) => `X${String(i + 1).padStart(2, "0")}`),
];

// Pinned when the canonical acceptance text was extracted from section 09 of the V6 prompt (16 Dec 2026).
// Changing acceptance text requires an explicit, reviewed change to this constant and the manifest together.
const PINNED_CANONICAL_CHECKSUM = "1ad221f70fcfea91a741ec3bd549bc5153c6c56179e9a6e5bce75ad3298a9e4e";

const manifest = readJson("CANONICAL_ACCEPTANCE_MANIFEST_V6.json");

test("V6 acceptance manifest: version, counts and exact E/X set", () => {
  assert.equal(manifest.manifestVersion, MANIFEST_VERSION);
  assert.deepEqual(manifest.counts, { E: 20, X: 8, total: 28 });
  const ids = manifest.cases.map((c: { id: string }) => c.id);
  assert.equal(new Set(ids).size, ids.length, "duplicate acceptance id");
  assert.deepEqual([...ids].sort(), [...EXPECTED_IDS].sort(), "manifest ids must equal E01-E20 + X01-X08");
});

test("V6 acceptance manifest: canonical text checksum is pinned and per-case hashes hold", () => {
  const joined = manifest.cases.map((c: { canonicalText: string }) => c.canonicalText).join("\n");
  assert.equal(createHash("sha256").update(joined).digest("hex"), PINNED_CANONICAL_CHECKSUM);
  assert.equal(manifest.canonicalChecksum, PINNED_CANONICAL_CHECKSUM);
  for (const c of manifest.cases) {
    assert.equal(c.textChecksum, sha256(c.canonicalText), `${c.id}: textChecksum mismatch`);
    assert.equal(c.textChecksum, createHash("sha256").update(c.canonicalText).digest("hex"));
  }
  // The checksum changes when any canonical line changes.
  const mutated = manifest.cases.map((c: { canonicalText: string }) => c.canonicalText);
  mutated[0] += " ";
  assert.notEqual(createHash("sha256").update(mutated.join("\n")).digest("hex"), PINNED_CANONICAL_CHECKSUM);
});

test("V6 acceptance manifest: every case carries the required scope metadata", () => {
  const required = [
    "product",
    "actor",
    "setup",
    "entryUi",
    "producer",
    "consumer",
    "negativeCase",
    "driver",
    "proofLevel",
    "targetProofLevel",
    "cleanup",
    "owner",
    "blockingDependency",
  ];
  for (const c of manifest.cases) {
    for (const f of required) {
      assert.ok(typeof c[f] === "string" && c[f].trim().length > 0, `${c.id}: missing ${f}`);
    }
    assert.ok(Array.isArray(c.expectedDurableEffects) && c.expectedDurableEffects.length > 0, `${c.id}: expectedDurableEffects`);
    assert.ok(Array.isArray(c.expectedDurableEffects) && c.expectedDurableEffects.every((e: unknown) => typeof e === "string" && e.length > 0));
    assert.ok(manifest.statusVocabulary.includes(c.proofLevel), `${c.id}: proofLevel not in vocabulary`);
    assert.equal(c.targetProofLevel, "DEPLOYED_TEST");
  }
});

test("V6 acceptance manifest equals a fresh build from the canonical source", () => {
  assert.deepEqual(manifest, buildManifest(), "manifest drifted from canonical-acceptance-v6.mjs: run the generator");
  assert.deepEqual(
    manifest.cases.map((c: { canonicalText: string }) => c.canonicalText),
    CANONICAL_CASES.map((c) => c.canonicalText),
  );
  assert.equal(canonicalChecksum(), PINNED_CANONICAL_CHECKSUM);
});

test("V6 acceptance manifest: preserved section 09 text carries every case verbatim and run data stays separate", () => {
  const md = read("KIORLY_V6_SECTION_09.md");
  assert.equal(md, sourceMarkdown(), "preserved section 09 markdown drifted; run the generator");
  for (const c of CANONICAL_CASES) {
    assert.ok(md.split("\n").includes(c.canonicalText), `${c.id}: canonical line missing from preserved source`);
  }
  assert.equal(manifest.runDataSeparate, true);
  for (const c of manifest.cases) {
    for (const forbidden of ["runResult", "environment", "deployedSha", "observedPass"]) {
      assert.equal(Object.hasOwn(c, forbidden), false, `${c.id}: environment run data must stay in the separate run record`);
    }
  }
});

test("V6 acceptance manifest: no legacy brand word in the new acceptance files", () => {
  const legacyBrand = new RegExp(["ki", "orex"].join(""), "i");
  for (const f of ["canonical-acceptance-v6.mjs", "CANONICAL_ACCEPTANCE_MANIFEST_V6.json", "KIORLY_V6_SECTION_09.md"]) {
    assert.doesNotMatch(read(f), legacyBrand, `${f} must use the Kiorly name`);
  }
});
