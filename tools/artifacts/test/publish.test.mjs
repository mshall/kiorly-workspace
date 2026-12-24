import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import { planRelease, verifyPins, verifyAssetDir, executeRelease, sha256Buf } from "../src/publish.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const BIN = join(here, "..", "bin", "artifact-publish.mjs");
const SHA = "a".repeat(40);
const tar = gzipSync(Buffer.from("synthetic tarball content"));
const base = (o = {}) => ({ repo: "example-owner/example-lib", name: "example-lib", version: "1.2.3", sha: SHA, tarballName: "example-lib-1.2.3.tgz", tarball: tar, ...o });
const rules = (r) => r.errors.map((e) => e.rule);
const tmp = () => mkdtempSync(join(tmpdir(), "artpub-"));

test("plan: digest, sidecar, sums, pin url and gh command are derived, default mode is dry-run", () => {
  const r = planRelease(base());
  assert.deepEqual(r.errors, []);
  const d = sha256Buf(tar);
  assert.equal(r.plan.mode, "dry-run");
  assert.equal(r.plan.tag, "v1.2.3");
  assert.equal(r.files["SHA256SUMS.txt"], `${d}  example-lib-1.2.3.tgz\n`);
  assert.equal(r.plan.pin["example-lib"].url, "https://github.com/example-owner/example-lib/releases/download/v1.2.3/example-lib-1.2.3.tgz");
  assert.equal(r.plan.pin["example-lib"].sha256, d);
  assert.deepEqual(r.plan.command.slice(0, 4), ["gh", "release", "create", "v1.2.3"]);
});
test("plan: prefixed tag allowed, mismatching tag refused", () => {
  assert.deepEqual(planRelease(base({ tag: "example-lib-v1.2.3" })).errors, []);
  assert.ok(rules(planRelease(base({ tag: "v9.9.9" }))).includes("tag"));
  assert.ok(rules(planRelease(base({ tag: "latest" }))).includes("tag"));
});
test("plan negatives: existing tag, bad sha, not gzip, repro mismatch, bad version, bad file name", () => {
  assert.ok(rules(planRelease(base({ existingTags: ["v1.2.3"] }))).includes("tag-exists"));
  assert.ok(rules(planRelease(base({ sha: "abc" }))).includes("source"));
  assert.ok(rules(planRelease(base({ tarball: Buffer.from("plain text, not gzip at all") }))).includes("tarball"));
  assert.ok(rules(planRelease(base({ expect: "0".repeat(64) }))).includes("repro-mismatch"));
  assert.equal(planRelease(base({ expect: sha256Buf(tar) })).errors.length, 0);
  assert.ok(rules(planRelease(base({ version: "1.2" }))).includes("version"));
  assert.ok(rules(planRelease(base({ tarballName: "../x.tgz" }))).includes("file"));
});
test("plan: private package (erx-core) is refused", () => {
  assert.ok(rules(planRelease(base({ name: "erx-core", tarballName: "kiorly-erx-core-1.2.3.tgz" }))).includes("private-package"));
});
test("verify-pins: good pin passes; mutable url, missing digest, wrong tag, private name fail", () => {
  const good = planRelease(base()).plan.pin;
  assert.deepEqual(verifyPins(good), []);
  const mut = (patch) => ({ "example-lib": { ...good["example-lib"], ...patch } });
  const r = (p) => verifyPins(p).map((e) => e.rule);
  assert.ok(r(mut({ url: "https://github.com/example-owner/example-lib/releases/latest/download/example-lib-1.2.3.tgz" })).includes("url"));
  assert.ok(r(mut({ sha256: undefined })).includes("digest-missing"));
  assert.ok(r(mut({ url: "https://github.com/example-owner/example-lib/releases/download/v1.0.0/example-lib-1.2.3.tgz" })).includes("tag"));
  assert.ok(r(mut({ source: "main" })).includes("source"));
  assert.deepEqual(verifyPins({}).map((e) => e.rule), ["empty"]);
});
test("verify-pins with --dir: tamper (flipped byte) and missing file fail closed", () => {
  const d = tmp();
  try {
    const pin = planRelease(base()).plan.pin;
    writeFileSync(join(d, "example-lib-1.2.3.tgz"), tar);
    assert.deepEqual(verifyPins(pin, { dir: d }), []);
    const bad = Buffer.from(tar); bad[bad.length - 5] ^= 1;
    writeFileSync(join(d, "example-lib-1.2.3.tgz"), bad);
    assert.deepEqual(verifyPins(pin, { dir: d }).map((e) => e.rule), ["digest-mismatch"]);
    rmSync(join(d, "example-lib-1.2.3.tgz"));
    assert.deepEqual(verifyPins(pin, { dir: d }).map((e) => e.rule), ["file-missing"]);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
test("verify-assets: clean dir passes; tamper, extra asset, missing sums, sidecar disagreement fail", () => {
  const d = tmp();
  try {
    const r = planRelease(base());
    writeFileSync(join(d, "example-lib-1.2.3.tgz"), tar);
    for (const [n, c] of Object.entries(r.files)) writeFileSync(join(d, n), c);
    assert.deepEqual(verifyAssetDir(d), []);
    writeFileSync(join(d, "other-0.0.1.tgz"), tar);
    assert.deepEqual(verifyAssetDir(d).map((e) => e.rule), ["extra-asset"]);
    rmSync(join(d, "other-0.0.1.tgz"));
    writeFileSync(join(d, "example-lib-1.2.3.tgz.sha256"), `${"1".repeat(64)}  example-lib-1.2.3.tgz\n`);
    assert.deepEqual(verifyAssetDir(d).map((e) => e.rule), ["sidecar-mismatch"]);
    writeFileSync(join(d, "example-lib-1.2.3.tgz"), gzipSync(Buffer.from("tampered")));
    assert.ok(verifyAssetDir(d).some((e) => e.rule === "digest-mismatch"));
    rmSync(join(d, "SHA256SUMS.txt"));
    assert.deepEqual(verifyAssetDir(d).map((e) => e.rule), ["sums-missing"]);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
test("executeRelease: refuses an existing release or tag, creates once, reports gh failure, never retries", () => {
  const { plan } = planRelease(base({ dryRun: false }));
  const run = (calls, failing) => (a) => { calls.push(a); return { status: failing(a) ? 1 : 0 }; };
  const isView = (a) => a[1] === "release" && a[2] === "view";
  const isRef = (a) => a[1] === "api";
  let c = [];
  assert.deepEqual(executeRelease(plan, run(c, () => false)).map((e) => e.rule), ["tag-exists"]);
  assert.equal(c.length, 1);
  c = [];
  assert.deepEqual(executeRelease(plan, run(c, (a) => isView(a))).map((e) => e.rule), ["tag-exists"]);
  assert.equal(c.length, 2);
  c = [];
  assert.deepEqual(executeRelease(plan, run(c, (a) => isView(a) || isRef(a))), []);
  assert.deepEqual(c.map((a) => a[1]), ["release", "api", "release"]);
  assert.equal(c[2][2], "create");
  c = [];
  assert.deepEqual(executeRelease(plan, run(c, () => true)).map((e) => e.rule), ["gh-failed"]);
  assert.equal(c.length, 3);
});
test("CLI dry-run end to end: writes outputs, creates nothing, --execute refused locally", () => {
  const d = tmp();
  try {
    const tgz = join(d, "example-lib-1.2.3.tgz"); writeFileSync(tgz, tar);
    const out = join(d, "out");
    const args = ["plan", "--tarball", tgz, "--repo", "example-owner/example-lib", "--name", "example-lib", "--version", "1.2.3", "--sha", SHA, "--out", out];
    const env = { ...process.env, GITHUB_ACTIONS: "", KIORLY_PUBLISH_ALLOW_LOCAL: "", PATH: "/nonexistent" };
    const run = (extra = []) => spawnSync(process.execPath, [BIN, ...args, ...extra], { encoding: "utf8", env });
    const ok = run();
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /dry-run: v1\.2\.3/);
    assert.match(ok.stdout, /dry-run OK, no release created/);
    assert.deepEqual(readdirSync(out).sort(), ["SHA256SUMS.txt", "example-lib-1.2.3.tgz", "example-lib-1.2.3.tgz.sha256", "release-plan.json"]);
    assert.equal(JSON.parse(readFileSync(join(out, "release-plan.json"), "utf8")).mode, "dry-run");
    assert.equal(spawnSync(process.execPath, [BIN, "verify-assets", out], { encoding: "utf8", env }).status, 0);
    const pins = join(d, "pins.json");
    writeFileSync(pins, JSON.stringify({ artifacts: JSON.parse(readFileSync(join(out, "release-plan.json"), "utf8")).pin }));
    assert.equal(spawnSync(process.execPath, [BIN, "verify-pins", pins, "--dir", out], { encoding: "utf8", env }).status, 0);
    const ex = run(["--execute"]);
    assert.equal(ex.status, 1);
    assert.match(ex.stderr, /execute-local/);
    const tags = join(d, "tags.txt"); writeFileSync(tags, "v1.2.3\n");
    const dup = run(["--existing-tags", tags]);
    assert.equal(dup.status, 1);
    assert.match(dup.stderr, /tag-exists/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
test("workflow template invariants: dry-run default, publish gated, workspace tool pinned, no unsafe install flags", () => {
  const t = readFileSync(join(here, "..", "templates", "library-release.yml"), "utf8");
  assert.match(t, /dry_run:[\s\S]*?default: true/);
  assert.match(t, /if: \$\{\{ inputs\.dry_run == false && github\.ref == 'refs\/heads\/main' \}\}/);
  assert.match(t, /^permissions:\n  contents: read$/m);
  assert.match(t, /WORKSPACE_SHA/);
  assert.doesNotMatch(t, /no-package-lock|@main|secrets\./);
  assert.equal((t.match(/contents: write/g) ?? []).length, 1);
});
