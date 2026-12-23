import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { classifyEntries, compileRules } from "../../src/classify.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const load = (f) => JSON.parse(readFileSync(join(here, "..", f), "utf8"));
const DEFAULT = load("default-rules.json");
const ORDER = ["no-impact", "low", "medium", "high"];
const E = (path, status = "M") => ({ status, path, oldMode: "100644", newMode: "100644", binary: false });
const cls = (cfg, ...paths) => classifyEntries(paths.map((p) => E(p)), compileRules(cfg), null).class;

for (const repo of ["marketplace", "provider"]) {
  const cfg = load(`${repo}.json`);
  test(`${repo}: keeps every default rule unchanged (no weakening)`, () => {
    for (const d of DEFAULT.rules) assert.deepEqual(cfg.rules.find((r) => r.id === d.id), d);
    assert.equal(cfg.maxFiles, DEFAULT.maxFiles);
    assert.equal(cfg.graphScope, DEFAULT.graphScope);
  });
  test(`${repo}: rule ids unique and compile`, () => {
    const ids = cfg.rules.map((r) => r.id);
    assert.equal(new Set(ids).size, ids.length);
    compileRules(cfg);
  });
  test(`${repo}: never lower than default for any path`, () => {
    const paths = ["apps/api/src/pay/x.ts", "apps/api/prisma/schema.prisma", "libs.lock.json", ".github/workflows/ci.yml", "apps/api/test/fake-provider.ts", "apps/api/test/x.int.spec.ts", "docs/a.md", "apps/web/src/a.css"];
    for (const p of paths) assert.ok(ORDER.indexOf(cls(cfg, p)) >= ORDER.indexOf(cls(DEFAULT, p) === "unknown" ? "no-impact" : cls(DEFAULT, p)), p);
  });
  const HIGH = ["apps/api/test/fake-provider.ts", "apps/api/test/pay-fixtures.ts", "apps/api/test/x.int.spec.ts", "apps/api/.env.example", "apps/mobile/config/env/prod.env", "apps/api/env/kx-test.env.template", "apps/api/jest.config.js", "apps/api/prisma.config.ts", "apps/api/tsconfig.seed.json", ".gitleaksignore", ".dockerignore", "scripts/naming-allowlist.json", "apps/api/src/control-plane/flag-rename.baseline.json", "apps/mobile/vendor/kiorly-contracts-2.0.0.tgz", "apps/api/scripts/two-service-shards.mjs", "apps/api/scripts/ownership-registry.mjs", "scripts/naming-gate.mjs", "scripts/validate-env-template.mjs", "ci-template/scripts/aggregate.sh", "tests/oracle/projection.ts", "tools/flag-inventory/generate.mjs"];
  for (const p of HIGH) test(`${repo}: high ${p}`, () => assert.equal(cls(cfg, p), "high"));
  test(`${repo}: docs and unit specs and css stay eligible`, () => {
    assert.equal(cls(cfg, "docs/x.md"), "no-impact");
    assert.equal(cls(cfg, "apps/web/src/a.css"), "low");
    assert.equal(cls(cfg, "apps/api/test/a.unit.spec.ts"), "low");
    assert.equal(cls(cfg, ".cursor/rules/x.mdc"), "low");
  });
  test(`${repo}: browser-test and other scripts are medium, never below`, () => {
    for (const p of ["apps/web/e2e/helpers.ts", "apps/ops/playwright.w9a3.config.ts", "apps/web/vite.config.ts", "tools/help/capture-screenshots.mjs", "apps/api/src/x/__snapshots__/a.spec.ts.snap"]) assert.equal(cls(cfg, p), "medium", p);
  });
  test(`${repo}: truly unmatched path stays unknown`, () => assert.equal(cls(cfg, "weird/unmatched.xyz"), "unknown"));
}
