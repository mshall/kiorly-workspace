import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { generateManifest, verifyManifest, sha256File } from "../src/manifest.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const FIX = join(here, "..", "fixtures");
const BIN = join(here, "..", "bin", "artifact-manifest.mjs");
const json = (f) => JSON.parse(readFileSync(join(FIX, f), "utf8"));
const desc = () => structuredClone(json("build-output.json"));
const gen = (d) => generateManifest(d, { baseDir: FIX });
const rules = (e) => e.map((x) => x.rule);
const D = (c) => `sha256:${c.repeat(64)}`;

test("generator builds the committed fixture manifest byte for byte", () => {
  assert.deepEqual(gen(desc()), json("artifact-manifest.json"));
});
test("lockfile hash is the sha256 of the lockfile content", () => {
  assert.equal(gen(desc()).source.lockfileHash, sha256File(join(FIX, "package-lock.json")));
});
test("digests default from the references", () => {
  assert.equal(gen(desc()).images[0].digest, D("d"));
});
test("generated fixture verifies clean, and so do matching deploy refs", () => {
  const m = json("artifact-manifest.json");
  assert.deepEqual(verifyManifest(m), []);
  assert.deepEqual(verifyManifest(m, { deployRefs: [m.images[0].reference] }), []);
});
test("build time defaults to now() in Z form when not given", () => {
  const d = desc(); delete d.builtAt;
  assert.equal(generateManifest(d, { baseDir: FIX, now: () => new Date("2026-01-02T03:04:05.678Z") }).build.time, "2026-01-02T03:04:05Z");
});

const bad = {
  "missing image digest": [(m) => { delete m.images[0].digest; }, "schema"],
  "missing sbom": [(m) => { delete m.images[0].sbom; }, "schema"],
  "missing provenance": [(m) => { delete m.images[0].provenance; }, "schema"],
  "missing lockfile hash": [(m) => { delete m.source.lockfileHash; }, "schema"],
  "missing workflow run id": [(m) => { delete m.build.workflow.runId; }, "schema"],
  "missing base image": [(m) => { m.baseImages = []; }, "schema"],
  "short git sha": [(m) => { m.source.sha = "abc1234"; }, "schema"],
  "uppercase hex digest": [(m) => { m.images[0].digest = "sha256:" + "D".repeat(64); }, "schema"],
  "unknown property": [(m) => { m.extra = 1; }, "schema"],
  "bad build time": [(m) => { m.build.time = "yesterday"; }, "schema"],
  "image reference is a mutable tag": [(m) => { m.images[0].reference = "registry.test.invalid/kx-test/platform:0123abcd"; }, "mutable-reference"],
  "image reference is :latest": [(m) => { m.images[0].reference = "registry.test.invalid/kx-test/platform:latest"; }, "mutable-reference"],
  "base image by tag": [(m) => { m.baseImages[0].reference = "registry.test.invalid/base/node:22"; }, "mutable-reference"],
  "reference and digest disagree": [(m) => { m.images[0].digest = D("9"); }, "digest-mismatch"],
  "sbom digest not sha256": [(m) => { m.images[0].sbom.digest = "md5:abc"; }, "schema"],
};
for (const [name, [mut, rule]] of Object.entries(bad)) {
  test(`negative: ${name} -> ${rule}`, () => {
    const m = json("artifact-manifest.json"); mut(m);
    assert.ok(rules(verifyManifest(m)).includes(rule), JSON.stringify(verifyManifest(m)));
  });
}

test("negative: generator output with a missing digest and mutable tag fails verification", () => {
  const d = desc(); d.images[0].reference = "registry.test.invalid/kx-test/platform:0123abcd"; delete d.images[0].digest;
  const errs = verifyManifest(gen(d));
  assert.ok(rules(errs).includes("mutable-reference") && rules(errs).includes("schema"), JSON.stringify(errs));
});
test("negative: non-object manifest does not crash", () => assert.ok(verifyManifest(null).length > 0));

const m0 = json("artifact-manifest.json");
for (const [name, ref, rule] of [
  ["deploy ref by tag", "registry.test.invalid/kx-test/platform:0123abcd-kx-synth", "mutable-reference"],
  ["deploy ref :latest", "registry.test.invalid/kx-test/platform:latest", "mutable-reference"],
  ["deploy ref digest not in manifest", `registry.test.invalid/kx-test/platform@${D("7")}`, "unknown-reference"],
]) test(`negative: ${name} -> ${rule}`, () => assert.ok(rules(verifyManifest(m0, { deployRefs: [ref] })).includes(rule)));

test("CLI generate then verify, exit codes, and mutable deploy ref rejected", () => {
  const d = mkdtempSync(join(tmpdir(), "am-"));
  try {
    const out = join(d, "m.json");
    assert.equal(spawnSync("node", [BIN, "generate", join(FIX, "build-output.json"), "--out", out], { encoding: "utf8" }).status, 0);
    assert.equal(spawnSync("node", [BIN, "verify", out], { encoding: "utf8" }).status, 0);
    const refs = join(d, "refs.txt"); writeFileSync(refs, "registry.test.invalid/kx-test/platform:latest\n");
    const r = spawnSync("node", [BIN, "verify", out, "--deploy-refs", refs], { encoding: "utf8" });
    assert.equal(r.status, 1); assert.match(r.stderr, /mutable-reference/);
    const badDesc = desc(); badDesc.images[0].reference = "registry.test.invalid/p:tag"; delete badDesc.images[0].digest;
    const bd = join(d, "bad.json"); writeFileSync(bd, JSON.stringify(badDesc)); 
    const g = spawnSync("node", [BIN, "generate", bd, "--base-dir", FIX], { encoding: "utf8" });
    assert.equal(g.status, 1); assert.doesNotMatch(g.stdout, /"schema"/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
