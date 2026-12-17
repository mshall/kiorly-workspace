// KIORLY_CLOSURE_32 traceability manifest integrity. CI must detect missing sections, dropped rows,
// duplicated IDs, invalid evidence and denominator changes. Scaffold stage allows zero rows while
// `denominator.rowsFrozen` is false; frozen manifests must match the declared denominator exactly.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const HERE = import.meta.dirname;
const DIR = join(HERE, "..", "..", "_docs", "closure-32");
const manifest = JSON.parse(readFileSync(join(DIR, "CLOSURE32_MANIFEST.json"), "utf8"));
const promptBytes = readFileSync(join(DIR, "KIORLY_CLOSURE_32_PROMPT.txt"));

const ROW_ID = /^S(0[0-9]|[12][0-9]|3[0-2])-R\d{3}$/;
const STATES = new Set(["NOT_STARTED", "PLANNED", "RUNNING", "BUILT", "FIXTURE_TESTED", "MERGED", "DEPLOYED_TEST", "VERIFIED_TEST", "HUMAN_REVIEW_PENDING", "PILOT_PENDING", "ACCEPTED", "BLOCKED", "DEFERRED_BY_SCOPE"]);
const KINDS = new Set(["requirement", "prohibition", "metric", "scenario", "contract", "procedure"]);
const REQUIRED = ["id", "section", "kind", "title", "requirement", "predecessorIds", "currentBehavior", "persona", "capability", "channel", "tenantMarket", "risk", "dependency", "owner", "repoPath", "reproduction", "acceptanceAssertion", "testIds", "evidenceUri", "pr", "sha", "deployedBuild", "rollback", "result", "nextAction"];

test("closure32: manifest identity and prompt hash", () => {
  assert.equal(manifest.id, "KIORLY_CLOSURE_32");
  assert.equal(manifest.revision, 1);
  assert.equal(manifest.prompt.sha256, createHash("sha256").update(promptBytes).digest("hex"));
  assert.equal(manifest.prompt.bytes, promptBytes.length);
});
test("closure32: exactly the 32 numbered sections, in order, non-empty titles", () => {
  assert.equal(manifest.sections.length, 32);
  assert.deepEqual(manifest.sections.map((s: { id: string }) => s.id), Array.from({ length: 32 }, (_, i) => `S${String(i + 1).padStart(2, "0")}`));
  for (const s of manifest.sections) assert.ok(String(s.title ?? "").trim().length > 3);
});
test("closure32: row ids unique/well-formed, section matches, required fields present, states valid", () => {
  const seen = new Set<string>();
  const allRows = [...manifest.rows, ...manifest.crossCutting.rows];
  for (const r of allRows) {
    assert.match(r.id, ROW_ID, r.id);
    assert.ok(!seen.has(r.id), `duplicate ${r.id}`); seen.add(r.id);
    assert.equal(r.id.slice(0, 3), r.section, `${r.id} section ${r.section}`);
    for (const k of REQUIRED) assert.ok(k in r, `${r.id} missing ${k}`);
    assert.ok(KINDS.has(r.kind), `${r.id} kind ${r.kind}`);
    assert.ok(STATES.has(r.result), `${r.id} result ${r.result}`);
    assert.ok(String(r.requirement ?? "").trim().length > 0, `${r.id} empty requirement`);
    // Evidence may only be claimed when the result is past NOT_STARTED; bare claims are invalid.
    if (r.evidenceUri || r.testIds?.length || r.pr) assert.notEqual(r.result, "NOT_STARTED", `${r.id} evidence with NOT_STARTED`);
  }
});
test("closure32: denominator unchanged unless frozen and rows match each section", () => {
  const d = manifest.denominator;
  assert.equal(d.sections, 32);
  if (d.rowsFrozen) {
    assert.equal(manifest.rows.length, d.rows, "row count differs from frozen denominator");
    for (const s of manifest.sections) {
      const n = manifest.rows.filter((r: { section: string }) => r.section === s.id).length;
      assert.ok(n > 0, `${s.id} has no rows`);
      assert.equal(n, s.rowCount, `${s.id} rowCount mismatch`);
    }
    assert.equal(d.rows, manifest.sections.reduce((a: number, s: { rowCount: number }) => a + s.rowCount, 0));
    assert.equal(manifest.crossCutting.rows.length, d.crossCuttingRows, "cross-cutting S00 row count differs from denominator");
    assert.equal(manifest.crossCutting.rowCount, d.crossCuttingRows);
    assert.equal(d.totalRows, d.rows + d.crossCuttingRows);
    assert.equal(d.totalRows, manifest.rows.length + manifest.crossCutting.rows.length);
    for (const r of manifest.crossCutting.rows) assert.equal(r.section, "S00", r.id);
  } else {
    assert.equal(manifest.rows.length, 0, "scaffold must have no rows until frozen");
  }
});
