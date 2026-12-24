import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";
import { loadRegistry, validateRegistry, validateManifest, checkAdditiveOnly, addedProductIds, checkNewProducts } from "../src/validate.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const FIX = join(here, "..", "fixtures", "registry");
const BIN = join(here, "..", "bin", "prm-validate.mjs");
const clone = () => structuredClone(loadRegistry(FIX)[0].prm);
const files = () => loadRegistry(FIX)[0].files;
const rules = (errs) => errs.map((e) => e.rule);

test("synthetic kiorly-synth fixture passes", () => {
  const reg = loadRegistry(FIX);
  assert.equal(reg.length, 1);
  assert.deepEqual(validateRegistry(reg), []);
});

const mutations = {
  "flag without slug prefix": [(m) => { m.contracts.flags[0].key = "other.enabled"; }, "prefix"],
  "legacy flag key `default` is rejected": [(m) => { m.contracts.flags[0].default = true; }, "flag-default"],
  "flag defaultEnabled missing": [(m) => { delete m.contracts.flags[0].defaultEnabled; }, "flag-default"],
  "flag class missing": [(m) => { delete m.contracts.flags[0].class; }, "flag-class"],
  "non-exempt flag defaults OFF": [(m) => { m.contracts.flags[0].defaultEnabled = false; }, "flag-default-off"],
  "launchLocked OFF flag without a gate": [(m) => { Object.assign(m.contracts.flags[0], { defaultEnabled: false, launchLocked: true }); }, "flag-default-off"],
  "flag key with hyphen (contracts charset)": [(m) => { m.contracts.flags[0].key = "synth.bad-key"; }, "flag-key"],
  "id not kiorly-<slug>": [(m) => { m.id = "kx-synth"; }, "id"],
  "app role not <abbr>_app": [(m) => { m.deploy.db.appRole = "synth"; }, "db"],
  "missing label language": [(m) => { delete m.contracts.flags[0].labels.fr; }, "labels"],
  "bad schema version": [(m) => { m.schema = "prm/2"; }, "schema"],
  "bad id": [(m) => { m.id = "Synth"; }, "id"],
  "db name mismatch": [(m) => { m.deploy.db.name = "other"; }, "db"],
  "serviceId mismatch": [(m) => { m.deploy.serviceId = "kiorly.other"; }, "serviceId"],
  "port out of range": [(m) => { m.deploy.port = 80; }, "port"],
  "event outside events/": [(m) => { m.contracts.events = ["x/kiorly-synth-ping.schema.json"]; }, "event-path"],
  "event file missing": [(m) => { m.contracts.events = ["events/kiorly-synth-gone.schema.json"]; }, "file-missing"],
  "comms key without prefix": [(m) => { m.comms.productKey = "synth"; }, "prefix"],
  "secret-named key with literal": [(m) => { m.auth.clientSecret = "hunter2hunter2"; }, "secret"],
  "secret-shaped value": [(m) => { m.owner = "AKIAABCDEFGHIJKLMNOP"; }, "secret"],
  "retired brand word": [(m) => { m.owner = ["kio", "rex"].join("") + "-team"; }, "naming"],
  "observability alerts file absent": [(m) => { m.observability.alerts = "ops/gone.yml"; }, "file-missing"],
  "observability slos outside ops/": [(m) => { m.observability.slos = "events/kiorly-synth-ping.schema.json"; }, "file-missing"],
  "consumers on SCAFFOLD": [(m) => { m.consumers = { clinic: { entitlement: "kiorly-synth.access" } }; }, "status-gating"],
};
for (const [name, [mut, rule]] of Object.entries(mutations)) {
  test(`negative: ${name} fails with rule ${rule}`, () => {
    const m = clone(); mut(m);
    assert.ok(rules(validateManifest(m, files())).includes(rule), `expected ${rule}, got ${JSON.stringify(validateManifest(m, files()))}`);
  });
}

test("exempt OFF flags are accepted: Safety class, and launchLocked with a gate", () => {
  const m = clone();
  Object.assign(m.contracts.flags[0], { defaultEnabled: false, class: "Safety" });
  assert.deepEqual(validateManifest(m, files()), []);
  Object.assign(m.contracts.flags[0], { defaultEnabled: false, class: "Launch-locked", launchLocked: true, gate: "founder MFA gate" });
  assert.deepEqual(validateManifest(m, files()), []);
});

test("secret refs and consumers at BETA are accepted", () => {
  const m = clone(); m.status = "BETA"; m.auth.clientSecret = "ref:secrets/kiorly-synth/client"; m.consumers = { clinic: { entitlement: "kiorly-synth.access" } };
  assert.deepEqual(validateManifest(m, files()), []);
});

// PRM v1.1 optional `ports` (AH-G1 G-11): additive, absent manifests stay valid.
test("ports absent stays valid (backward compatible) and a valid ports block passes", () => {
  const m = clone();
  assert.equal(m.ports, undefined);
  assert.deepEqual(validateManifest(m, files()), []);
  m.ports = { pay: ["payOrder", "payReads"], messaging: ["templates/welcome.json"] };
  assert.deepEqual(validateManifest(m, files()), []);
  m.ports = { pay: ["payReads"] };
  assert.deepEqual(validateManifest(m, files()), []);
});
const portMutations = {
  "ports not an object": [(m) => { m.ports = ["payOrder"]; }, "ports"],
  "ports unknown key": [(m) => { m.ports = { sms: ["x"] }; }, "ports"],
  "ports.pay empty": [(m) => { m.ports = { pay: [] }; }, "ports"],
  "ports.pay unknown handle": [(m) => { m.ports = { pay: ["payRefundCredit"] }; }, "ports-pay"],
  "ports.pay duplicate": [(m) => { m.ports = { pay: ["payOrder", "payOrder"] }; }, "ports"],
  "ports.messaging template not in comms.templates": [(m) => { m.ports = { messaging: ["templates/other.json"] }; }, "ports-messaging"],
  "ports.messaging without comms block": [(m) => { delete m.comms; m.ports = { messaging: ["templates/welcome.json"] }; }, "ports-messaging"],
  "ports.messaging duplicate": [(m) => { m.ports = { messaging: ["templates/welcome.json", "templates/welcome.json"] }; }, "ports"],
};
for (const [name, [mut, rule]] of Object.entries(portMutations)) {
  test(`negative: ${name} fails with rule ${rule}`, () => {
    const m = clone(); mut(m);
    assert.ok(rules(validateManifest(m, files())).includes(rule), `expected ${rule}, got ${JSON.stringify(validateManifest(m, files()))}`);
  });
}

function twoProducts(mutate) {
  const a = loadRegistry(FIX)[0];
  const b = { ...a, id: "kiorly-other", prm: structuredClone(a.prm) };
  b.prm.id = "kiorly-other"; b.prm.contracts.flags[0].key = "other.enabled";
  b.prm.contracts.events = ["events/kiorly-other-ping.schema.json"]; b.files = new Set([...a.files, "events/kiorly-other-ping.schema.json"]);
  b.prm.comms.productKey = "kiorly-other"; b.prm.auth.audience = "kiorly-other";
  b.prm.deploy.serviceId = "kiorly.other"; b.prm.deploy.db = { name: "other", appRole: "other_app" };
  b.prm.deploy.route.host = "other.test.invalid"; b.prm.deploy.port = 4998;
  mutate?.(b.prm);
  return [a, b];
}
test("two distinct products pass uniqueness", () => assert.deepEqual(validateRegistry(twoProducts()), []));
for (const [name, mut] of Object.entries({
  port: (m) => { m.deploy.port = 4999; },
  "route.host": (m) => { m.deploy.route.host = "synth.test.invalid"; },
  audience: (m) => { m.auth.audience = "kiorly-synth"; },
})) {
  test(`negative: duplicate ${name} is rejected`, () => {
    const errs = validateRegistry(twoProducts(mut));
    assert.ok(errs.some((e) => e.rule === "unique" && e.product === "kiorly-other"), JSON.stringify(errs));
  });
}
test("folder name must equal manifest id", () => {
  const a = loadRegistry(FIX)[0];
  assert.ok(rules(validateRegistry([{ ...a, id: "kx-wrong" }])).includes("id"));
});
test("missing prm.json and invalid JSON are load errors", () => {
  assert.ok(rules(validateRegistry([{ id: "kx-a", loadError: "prm.json missing" }])).includes("load"));
});

test("additive-only: new product folder passes", () => {
  assert.deepEqual(checkAdditiveOnly(["A\tregistry/products/kiorly-synth/prm.json", "A\tregistry/products/kiorly-synth/events/e.json"]), []);
});
for (const [name, lines] of Object.entries({
  "modified existing file": ["M\tregistry/products/kx-clinic/prm.json"],
  "deleted file": ["D\tregistry/products/kx-clinic/prm.json"],
  "added outside registry": ["A\tregistry/products/kiorly-synth/prm.json", "A\tapps/api/app.module.ts"],
  "two new products": ["A\tregistry/products/kx-a/prm.json", "A\tregistry/products/kx-b/prm.json"],
  "file at products root": ["A\tregistry/products/README.md"],
  "rename (shown as delete plus add)": ["D\tregistry/products/kx-a/prm.json", "A\tregistry/products/kx-b/prm.json"],
})) {
  test(`negative additive-only: ${name}`, () => assert.ok(checkAdditiveOnly(lines).length > 0));
}

test("CLI: fixture passes, exit 0; additive violation exits 1", () => {
  const ok = spawnSync("node", [BIN, "--registry", FIX], { encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr);
  const d = mkdtempSync(join(tmpdir(), "prm-"));
  try {
    const f = join(d, "ns.txt"); writeFileSync(f, "M\tregistry/products/kiorly-synth/prm.json\n");
    const bad = spawnSync("node", [BIN, "--registry", FIX, "--changed", f], { encoding: "utf8" });
    assert.equal(bad.status, 1); assert.match(bad.stderr, /additive-only/);
    writeFileSync(f, "A\tregistry/products/kiorly-synth/prm.json\n");
    assert.equal(spawnSync("node", [BIN, "--registry", FIX, "--changed", f], { encoding: "utf8" }).status, 0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("CLI --base reads a real git diff (add passes, modify fails)", () => {
  const d = mkdtempSync(join(tmpdir(), "prm-git-"));
  const git = (...a) => execFileSync("git", ["-C", d, "-c", "user.email=t@t.invalid", "-c", "user.name=t", ...a], { encoding: "utf8" });
  try {
    git("init", "-q", "-b", "main"); writeFileSync(join(d, "README.md"), "x"); git("add", "."); git("commit", "-qm", "base");
    git("checkout", "-qb", "feat"); mkdirSync(join(d, "registry"), { recursive: true });
    cpSync(FIX, join(d, "registry"), { recursive: true }); git("add", "."); git("commit", "-qm", "add");
    const run = () => spawnSync("node", [BIN, "--registry", join(d, "registry"), "--base", "main"], { encoding: "utf8", cwd: d });
    assert.equal(run().status, 0, run().stderr);
    writeFileSync(join(d, "README.md"), "changed"); git("commit", "-qam", "edit existing");
    const bad = run(); assert.equal(bad.status, 1); assert.match(bad.stderr, /outside registry|only added|additive-only/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("G-10: duplicate message names both products and who must change", () => {
  const e = validateRegistry(twoProducts((m) => { m.deploy.port = 4999; })).find((x) => x.rule === "unique");
  assert.match(e.message, /claimed by both kiorly-other and kiorly-synth|claimed by both kiorly-synth and kiorly-other/);
  assert.match(e.message, /added in this change/);
});

test("G-09: files added into an existing product folder fail the new-product gate", () => {
  const lines = ["A\tregistry/products/kiorly-synth/extra.json"];
  assert.deepEqual(addedProductIds(lines), ["kiorly-synth"]);
  assert.equal(checkNewProducts(addedProductIds(lines), () => true).length, 1);
  assert.deepEqual(checkNewProducts(addedProductIds(lines), () => false), []);
});

test("G-09 CLI: empty or missing registry exits 2 unless --allow-empty", () => {
  const d = mkdtempSync(join(tmpdir(), "prm-empty-"));
  try {
    const miss = spawnSync("node", [BIN, "--registry", join(d, "nope")], { encoding: "utf8" });
    assert.equal(miss.status, 2); assert.match(miss.stderr, /no products found/);
    assert.equal(spawnSync("node", [BIN, "--registry", join(d, "nope"), "--allow-empty"], { encoding: "utf8" }).status, 0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("G-09 CLI: --base outside git or with an unknown ref gives a clean message, exit 2", () => {
  const d = mkdtempSync(join(tmpdir(), "prm-nogit-"));
  try {
    const r = spawnSync("node", [BIN, "--registry", FIX, "--base", "origin/main"], { encoding: "utf8", cwd: d, env: { ...process.env, GIT_CEILING_DIRECTORIES: d } });
    assert.equal(r.status, 2); assert.match(r.stderr, /cannot read the git diff/); assert.doesNotMatch(r.stderr, /at .*node:internal/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("G-09 CLI --base: adding a file into an existing product folder fails", () => {
  const d = mkdtempSync(join(tmpdir(), "prm-git2-"));
  const git = (...a) => execFileSync("git", ["-C", d, "-c", "user.email=t@t.invalid", "-c", "user.name=t", ...a], { encoding: "utf8" });
  try {
    git("init", "-q", "-b", "main"); mkdirSync(join(d, "registry"), { recursive: true });
    cpSync(FIX, join(d, "registry"), { recursive: true }); git("add", "."); git("commit", "-qm", "base with product");
    git("checkout", "-qb", "feat"); mkdirSync(join(d, "registry/products/kiorly-synth/templates"), { recursive: true });
    writeFileSync(join(d, "registry/products/kiorly-synth/templates/extra.json"), "{}"); git("add", "."); git("commit", "-qm", "extra");
    const r = spawnSync("node", [BIN, "--registry", join(d, "registry"), "--base", "main"], { encoding: "utf8", cwd: d });
    assert.equal(r.status, 1); assert.match(r.stderr, /already exists at the base/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
