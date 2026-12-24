import { test } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRegistry, validateManifest, validateRegistry } from "../src/validate.mjs";

// PRM v1.2 optional `deploy.stateless`: additive, absent manifests behave exactly as before.
const FIX = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures", "registry");
const clone = () => structuredClone(loadRegistry(FIX)[0].prm);
const files = () => loadRegistry(FIX)[0].files;
const rules = (errs) => errs.map((e) => e.rule);

test("stateful product (stateless absent) without deploy.db still fails", () => {
  const m = clone(); delete m.deploy.db;
  assert.ok(rules(validateManifest(m, files())).includes("db"));
});
test("stateless:false without deploy.db still fails", () => {
  const m = clone(); delete m.deploy.db; m.deploy.stateless = false;
  assert.ok(rules(validateManifest(m, files())).includes("db"));
});
test("stateless:true without deploy.db passes", () => {
  const m = clone(); delete m.deploy.db; m.deploy.stateless = true;
  assert.deepEqual(validateManifest(m, files()), []);
});
test("stateless:true with a valid deploy.db also passes (db stays optional, not forbidden)", () => {
  const m = clone(); m.deploy.stateless = true;
  assert.deepEqual(validateManifest(m, files()), []);
});
test("stateless:true does not relax a malformed deploy.db that is present", () => {
  const m = clone(); m.deploy.stateless = true; m.deploy.db.appRole = "synth";
  assert.ok(rules(validateManifest(m, files())).includes("db"));
});
test("stateless must be a boolean", () => {
  for (const bad of ["true", 1, null, {}]) {
    const m = clone(); delete m.deploy.db; m.deploy.stateless = bad;
    assert.ok(rules(validateManifest(m, files())).includes("stateless"), String(bad));
  }
});
test("stateless does not relax port, serviceId or the other deploy rules", () => {
  const m = clone(); delete m.deploy.db; m.deploy.stateless = true;
  delete m.deploy.port; m.deploy.serviceId = "kiorly.other"; delete m.deploy.memLimit;
  const r = rules(validateManifest(m, files()));
  for (const x of ["port", "serviceId", "memLimit"]) assert.ok(r.includes(x), x);
});
test("registry uniqueness works when a stateless product has no db", () => {
  const a = loadRegistry(FIX)[0];
  const b = { ...a, id: "kiorly-other", prm: structuredClone(a.prm) };
  b.prm.id = "kiorly-other"; b.prm.contracts.flags[0].key = "other.enabled";
  b.prm.contracts.events = ["events/kiorly-other-ping.schema.json"]; b.files = new Set([...a.files, "events/kiorly-other-ping.schema.json"]);
  b.prm.comms.productKey = "kiorly-other"; b.prm.auth.audience = "kiorly-other";
  b.prm.deploy.serviceId = "kiorly.other"; delete b.prm.deploy.db; b.prm.deploy.stateless = true;
  b.prm.deploy.route.host = "other.test.invalid"; b.prm.deploy.port = 4998;
  assert.deepEqual(validateRegistry([a, b]), []);
  b.prm.deploy.port = 4999;
  assert.ok(validateRegistry([a, b]).some((e) => e.rule === "unique" && e.path === "port"));
});
