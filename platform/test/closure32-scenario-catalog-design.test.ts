// KIORLY_CLOSURE_32 S27 scenario catalogue DESIGN validator (design only: no run, no evidence).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const HERE = import.meta.dirname;
const ROOT = join(HERE, "..", "..");
const PATH = join(ROOT, "platform", "qualification", "closure32", "scenario-catalog-design.json");
const FIELDS = ["fixture","actor","precondition","exactActions","inducedTestCondition","expectedScreen","expectedPersistedRecordsEvents","independentOracle","recovery","cleanup","duration","redactedProof"];
const IDS = Array.from({ length: 24 }, (_, i) => `Q${String(i + 1).padStart(2, "0")}`);

test("design catalogue covers Q01-Q24 with all 12 content fields designed", () => {
  const d = JSON.parse(readFileSync(PATH, "utf8"));
  assert.equal(d.metadata.designStatus, "DESIGNED");
  assert.deepEqual(d.fieldNames, FIELDS);
  assert.deepEqual(d.scenarios.map((s: any) => s.id), IDS);
  for (const s of d.scenarios) {
    assert.equal(s.designStatus, "DESIGNED");
    for (const f of FIELDS) {
      assert.equal(typeof s[f], "string", `${s.id}.${f} must be a string`);
      assert.ok(s[f].trim().length > (f === "duration" ? 0 : 20), `${s.id}.${f} too short`);
    }
  }
});

test("design claims no run and no evidence", () => {
  const d = JSON.parse(readFileSync(PATH, "utf8"));
  assert.equal(JSON.stringify(d).includes('"runId"'), false);
  assert.equal(d.scenarios.every((s: any) => !("evidence" in s)), true);
});
