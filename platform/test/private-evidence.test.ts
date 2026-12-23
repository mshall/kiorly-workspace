// Private evidence references: well-formed (sha256, location), never shadowing a public file, and public references stay strict.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
// @ts-ignore plain ES module
import { validatePrivateEvidence, unresolvedDocReferences } from "../registry/private-evidence.mjs";

const root = join(import.meta.dirname, "..", "..");
const manifest = JSON.parse(readFileSync(join(root, "platform", "registry", "private-evidence.json"), "utf8"));
const good = { id: "PE-01", path: "_docs/x/y.md", location: "private-findings", sha256: "a".repeat(64) };

test("private evidence manifest is valid and shadows no public file", () => {
  assert.deepEqual(validatePrivateEvidence(manifest, root), []);
  assert.ok(manifest.entries.length > 0);
});

test("a malformed private reference is rejected", () => {
  const bad = (patch: object) => validatePrivateEvidence({ schema: 1, entries: [{ ...good, ...patch }] }, root);
  assert.deepEqual(bad({}), []);
  assert.ok(bad({ sha256: "abc" }).length > 0, "short sha256");
  assert.ok(bad({ sha256: "A".repeat(64) }).length > 0, "uppercase sha256");
  assert.ok(bad({ sha256: undefined }).length > 0, "missing sha256");
  assert.ok(bad({ location: "repo" }).length > 0, "wrong location");
  assert.ok(bad({ id: "x" }).length > 0, "bad id");
  assert.ok(bad({ path: "../etc/passwd" }).length > 0, "path escape");
  assert.ok(validatePrivateEvidence({ schema: 1, entries: [good, good] }, root).length > 0, "duplicates");
  assert.ok(bad({ path: "_docs/LLM_HANDOFF.md" }).length > 0, "private entry must not shadow an existing public file");
});

test("a missing public document reference still fails; a private one passes", () => {
  assert.deepEqual(unresolvedDocReferences("see _docs/LLM_HANDOFF.md", manifest, root), []);
  assert.deepEqual(unresolvedDocReferences("see _docs/does/not/exist.md", manifest, root), ["_docs/does/not/exist.md"]);
  assert.deepEqual(unresolvedDocReferences(`see ${manifest.entries[0].path}`, manifest, root), []);
});

test("assessments reference only existing or private-evidence documents", () => {
  const text = readFileSync(join(root, "platform", "registry", "assessments.mjs"), "utf8");
  assert.deepEqual(unresolvedDocReferences(text, manifest, root), []);
});
