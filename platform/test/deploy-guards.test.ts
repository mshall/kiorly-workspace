// deploy.sh release guards (infra/tofu/deploy/scripts/test-deploy-guards.sh): offline, no cloud. It existed but no CI job ran it, so two cases went stale unnoticed (registry now lists radiology and dental for test).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { it } from "node:test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

it("test-deploy-guards.sh: every deploy.sh guard case behaves (no FAIL line)", () => {
  const r = spawnSync("bash", [path.join(ROOT, "infra/tofu/deploy/scripts/test-deploy-guards.sh")], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /^FAIL/m);
  assert.match(r.stdout, /radiology on pilot is still refused/);
});
