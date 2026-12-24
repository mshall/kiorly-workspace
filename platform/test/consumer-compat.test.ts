// Consumer compatibility gate (Depth Master section 13, T14). Builds the release manifest from the product checkouts next to the workspace and
// fails on: a tarball that does not match its lockfile or its filename, a pinned @kiorly/contracts version with a breaking diff against the current
// source, a major-version split, or two tarballs of one version that differ in more than bundler chunk names. Lag inside the supported window is
// reported, not failed. Skips when the product checkouts are absent.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WORKSPACE } from "../registry/facts.ts";
// @ts-expect-error plain ESM script
import { findRepo } from "../compat/repo-names.mjs";
// @ts-expect-error plain ESM scripts
import { contractBreaks } from "../compat/contract-diff.mjs";
// @ts-expect-error plain ESM scripts
import { normaliseName } from "../compat/vendor-provenance.mjs";
// @ts-expect-error plain ESM scripts
import { buildManifest, POLICY } from "../compat/release-manifest.mjs";

const ROOT = process.env.KX_ROOT ?? WORKSPACE;
const write = (root: string, rel: string, v: unknown) => { const p = join(root, rel); mkdirSync(join(p, ".."), { recursive: true }); writeFileSync(p, JSON.stringify(v)); };

test("bundler chunk names are normalised, real names are not", () => {
  assert.equal(normaliseName("ports-BM5UuL05.d.ts"), "ports.d.ts");
  assert.equal(normaliseName("dist/index.js"), "dist/index.js");
  assert.equal(normaliseName("./ports-CEFlMLjQ.js"), "./ports.js");
});

test("contract diff: removed path, removed event, newly required property and enum removal are breaking; additions are not", () => {
  const a = mkdtempSync(join(tmpdir(), "cd-a-")); const b = mkdtempSync(join(tmpdir(), "cd-b-"));
  write(a, "openapi/x.json", { paths: { "/a": { get: { operationId: "getA" } }, "/b": { post: { operationId: "postB" } } }, components: { schemas: { S: { type: "object", required: ["id"], properties: { id: { type: "string" }, k: { enum: ["X", "Y"] } } } } } });
  write(b, "openapi/x.json", { paths: { "/a": { get: { operationId: "getA" } }, "/c": { get: {} } }, components: { schemas: { S: { type: "object", required: ["id", "n"], properties: { id: { type: "string" }, k: { enum: ["X"] }, n: { type: "string" } } } } } });
  write(a, "events/E.schema.json", { type: "object" });
  write(b, "events/Other.schema.json", { type: "object" });
  const out = contractBreaks(a, b) as string[];
  for (const want of ["/b: path removed", "S: property n newly required", "enum value \"Y\" removed", "E.schema.json: event removed"]) assert.ok(out.some((o) => o.includes(want)), `${want} in ${out.join(" | ")}`);
  assert.ok(!out.some((o) => o.includes("/c")), "an added path is not a break");
});

test("the policy names a window for every package that has consumers", () => {
  for (const p of ["@kiorly/contracts", "@kiorly/engines", "@kiorly/pay-contract", "@kiorly/erx-core", "@kiorly/patient-identity"]) assert.ok(POLICY.window[p], p);
});

// AH-D2: no skip. Missing checkouts, or a manifest that found no consumer of @kiorly/contracts (the symptom of a rename the gate did not follow), fail.
test("release manifest of the checked-out consumers", () => {
  assert.ok(findRepo(ROOT, "contracts"), "kiorly-contracts is not checked out: the consumer compatibility gate has nothing to compare against");
  const m = buildManifest(ROOT);
  assert.ok(m.summary.consumersChecked.length > 0, "no consumer repository is checked out");
  assert.ok(m.rows.some((r: any) => r.package === "@kiorly/contracts"), "no consumer pinning @kiorly/contracts was found: the gate would pass without checking anything");
  assert.ok(m.rows.some((r: any) => r.package === "@kiorly/contracts" && r.contractBreaksVsSource !== null), "pinned @kiorly/contracts tarballs were not diffed against the current source");
  assert.deepEqual(m.summary.lockfileProblems, [], "tarball does not match its lockfile integrity");
  assert.deepEqual(m.summary.packedIdentityMismatch, [], "tarball name or version differs from what the manifest pins");
  assert.deepEqual(m.summary.contractBreaks, {}, "a pinned @kiorly/contracts version has breaking changes against the current source");
  assert.deepEqual(m.summary.sameVersionNotSemanticallyEquivalent, [], "one version, two different contents");
  assert.ok(!m.summary.outsideWindow.some((x: string) => /OUT_MAJOR/.test(x)), `major split: ${m.summary.outsideWindow.join("; ")}`);
});

// A package.json under a fixtures directory is test data, not a consumer: it must not appear in the package matrix (W186; a Clinic negative guard fixture pinned a tarball that is never shipped).
test("the package matrix ignores package.json files under fixtures directories", () => {
  const root = mkdtempSync(join(tmpdir(), "pm-fx-")); const repo = join(root, "kiorly-clinic");
  const pin = (name: string) => ({ name, dependencies: { "@kiorly/contracts": "file:../../vendor/kiorly-contracts-9.9.9.tgz" } });
  write(repo, "apps/api/package.json", pin("real")); write(repo, "scripts/x/fixtures/negative/apps/api/package.json", pin("fixture"));
  const g = (...a: string[]) => execFileSync("git", ["-C", repo, ...a], { stdio: "ignore" });
  g("init", "-q"); g("add", "."); g("-c", "user.name=t", "-c", "user.email=t@example.test", "commit", "-q", "-m", "x");
  const out = join(root, "m.json");
  execFileSync("node", [join(WORKSPACE, "platform/compat/package-matrix.mjs"), root, out], { stdio: "ignore" });
  const manifests = JSON.parse(readFileSync(out, "utf8")).packages["@kiorly/contracts"].consumers.map((c: any) => c.manifest);
  assert.deepEqual(manifests, ["apps/api/package.json"]);
});
