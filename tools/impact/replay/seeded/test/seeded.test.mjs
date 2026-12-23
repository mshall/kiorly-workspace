import { test } from "node:test";
import assert from "node:assert/strict";
import { runSeeded, loadFixtures, loadRules } from "../src/seeded.mjs";

test("every seeded integration-breaking fixture is high or unknown under every rules file (MISSED must be 0)", () => {
  assert.deepEqual(runSeeded().missed, []);
});
test("covers all required change classes and every rules file", () => {
  const ids = loadFixtures().fixtures.map((f) => f.id).join(" ");
  for (const k of ["route", "port", "secret", "pay-ownership", "migration", "pin", "generated", "workflow", "harness", "lockfile", "int-spec-rename"]) assert.match(ids, new RegExp(k));
  assert.equal(new Set(runSeeded().rows.map((r) => r.rules)).size, 3);
});
test("self-test detects a miss: a fixture rated low fails", () => {
  const fx = { fixtures: [{ id: "bad", change: "x", entries: [["M", "apps/web/src/a.css"]] }], controls: [] };
  assert.equal(runSeeded(fx, { d: loadRules("default-rules.json") }).missed.length, 1);
});
test("controls are not high (check is not vacuous)", () => {
  const c = runSeeded().rows.filter((r) => r.control);
  assert.ok(c.length >= 2 && c.every((r) => !r.missed));
});
