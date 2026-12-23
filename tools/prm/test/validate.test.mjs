import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";
import { loadRegistry, validateRegistry, validateManifest, checkAdditiveOnly } from "../src/validate.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const FIX = join(here, "..", "fixtures", "registry");
const BIN = join(here, "..", "bin", "prm-validate.mjs");
const clone = () => structuredClone(loadRegistry(FIX)[0].prm);
const files = () => loadRegistry(FIX)[0].files;
const rules = (errs) => errs.map((e) => e.rule);

test("synthetic kx-synth fixture passes", () => {
  const reg = loadRegistry(FIX);
  assert.equal(reg.length, 1);
  assert.deepEqual(validateRegistry(reg), []);
});

const mutations = {
  "flag without id prefix": [(m) => { m.contracts.flags[0].key = "other.enabled"; }, "prefix"],
  "flag default on": [(m) => { m.contracts.flags[0].default = true; }, "flag-default"],
  "missing label language": [(m) => { delete m.contracts.flags[0].labels.fr; }, "labels"],
  "bad schema version": [(m) => { m.schema = "prm/2"; }, "schema"],
  "bad id": [(m) => { m.id = "Synth"; }, "id"],
  "db name mismatch": [(m) => { m.deploy.db.name = "other"; }, "db"],
  "serviceId mismatch": [(m) => { m.deploy.serviceId = "kx.other"; }, "serviceId"],
  "port out of range": [(m) => { m.deploy.port = 80; }, "port"],
  "event outside events/": [(m) => { m.contracts.events = ["x/kx-synth-ping.schema.json"]; }, "event-path"],
  "event file missing": [(m) => { m.contracts.events = ["events/kx-synth-gone.schema.json"]; }, "file-missing"],
  "comms key without prefix": [(m) => { m.comms.productKey = "synth"; }, "prefix"],
  "secret-named key with literal": [(m) => { m.auth.clientSecret = "hunter2hunter2"; }, "secret"],
  "secret-shaped value": [(m) => { m.owner = "AKIAABCDEFGHIJKLMNOP"; }, "secret"],
  "retired brand word": [(m) => { m.owner = ["kio", "rex"].join("") + "-team"; }, "naming"],
  "consumers on SCAFFOLD": [(m) => { m.consumers = { clinic: { entitlement: "kx-synth.access" } }; }, "status-gating"],
};
for (const [name, [mut, rule]] of Object.entries(mutations)) {
  test(`negative: ${name} fails with rule ${rule}`, () => {
    const m = clone(); mut(m);
    assert.ok(rules(validateManifest(m, files())).includes(rule), `expected ${rule}, got ${JSON.stringify(validateManifest(m, files()))}`);
  });
}

test("secret refs and consumers at BETA are accepted", () => {
  const m = clone(); m.status = "BETA"; m.auth.clientSecret = "ref:secrets/kx-synth/client"; m.consumers = { clinic: { entitlement: "kx-synth.access" } };
  assert.deepEqual(validateManifest(m, files()), []);
});

function twoProducts(mutate) {
  const a = loadRegistry(FIX)[0];
  const b = { ...a, id: "kx-other", prm: structuredClone(a.prm) };
  b.prm.id = "kx-other"; b.prm.contracts.flags[0].key = "kx-other.enabled";
  b.prm.contracts.events = ["events/kx-other-ping.schema.json"]; b.files = new Set([...a.files, "events/kx-other-ping.schema.json"]);
  b.prm.comms.productKey = "kx-other"; b.prm.auth.audience = "kx-other";
  b.prm.deploy.serviceId = "kx.other"; b.prm.deploy.db = { name: "kx_other", appRole: "kx_other_app" };
  b.prm.deploy.route.host = "other.test.invalid"; b.prm.deploy.port = 4998;
  mutate?.(b.prm);
  return [a, b];
}
test("two distinct products pass uniqueness", () => assert.deepEqual(validateRegistry(twoProducts()), []));
for (const [name, mut] of Object.entries({
  port: (m) => { m.deploy.port = 4999; },
  "route.host": (m) => { m.deploy.route.host = "synth.test.invalid"; },
  audience: (m) => { m.auth.audience = "kx-synth"; },
})) {
  test(`negative: duplicate ${name} is rejected`, () => {
    const errs = validateRegistry(twoProducts(mut));
    assert.ok(errs.some((e) => e.rule === "unique" && e.product === "kx-other"), JSON.stringify(errs));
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
  assert.deepEqual(checkAdditiveOnly(["A\tregistry/products/kx-synth/prm.json", "A\tregistry/products/kx-synth/events/e.json"]), []);
});
for (const [name, lines] of Object.entries({
  "modified existing file": ["M\tregistry/products/kx-clinic/prm.json"],
  "deleted file": ["D\tregistry/products/kx-clinic/prm.json"],
  "added outside registry": ["A\tregistry/products/kx-synth/prm.json", "A\tapps/api/app.module.ts"],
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
    const f = join(d, "ns.txt"); writeFileSync(f, "M\tregistry/products/kx-synth/prm.json\n");
    const bad = spawnSync("node", [BIN, "--registry", FIX, "--changed", f], { encoding: "utf8" });
    assert.equal(bad.status, 1); assert.match(bad.stderr, /additive-only/);
    writeFileSync(f, "A\tregistry/products/kx-synth/prm.json\n");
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
