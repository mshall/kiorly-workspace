// AH-G1 follow-up (W139): the prm-validate workflow must not exit 2 on the empty bootstrap registry,
// and must still fail a registry that is empty once the base branch has products.
// Runs the REAL `run:` block of the workflow in a throwaway git repo (no network).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const PRM = join(here, "..");
const WORKFLOW = join(here, "..", "..", "..", ".github", "workflows", "prm-validate.yml");
const FIXPRODUCTS = join(PRM, "fixtures", "registry", "products");

const wf = readFileSync(WORKFLOW, "utf8");
const marker = "run: |\n";
const idx = wf.lastIndexOf(marker);
assert.ok(idx > 0, "workflow run block found");
const script = wf.slice(idx + marker.length).split("\n").map((l) => l.replace(/^ {10}/, "")).join("\n");

const run = (cwd, cmd, args, env = {}) =>
  spawnSync(cmd, args, { cwd, encoding: "utf8", env: { ...process.env, GIT_CEILING_DIRECTORIES: tmpdir(), ...env } });
const git = (cwd, ...a) => {
  const r = run(cwd, "git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...a]);
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout;
};

// builds a repo whose origin/main has `baseProducts`; head branch adds docs only
function scenario({ baseProducts }) {
  const d = mkdtempSync(join(tmpdir(), "prm-wf-"));
  git(d, "init", "-q", "-b", "main");
  cpSync(join(PRM, "bin"), join(d, "tools", "prm", "bin"), { recursive: true });
  cpSync(join(PRM, "src"), join(d, "tools", "prm", "src"), { recursive: true });
  mkdirSync(join(d, "registry", "products"), { recursive: true });
  writeFileSync(join(d, "registry", "products", ".gitkeep"), "");
  if (baseProducts) cpSync(FIXPRODUCTS, join(d, "registry", "products"), { recursive: true });
  git(d, "add", "-A"); git(d, "commit", "-qm", "base");
  git(d, "update-ref", "refs/remotes/origin/main", "HEAD");
  git(d, "checkout", "-qb", "pr");
  writeFileSync(join(d, "registry", "README.md"), "docs\n");
  git(d, "add", "-A"); git(d, "commit", "-qm", "docs only");
  return d;
}
const exec = (d) => run(d, "bash", ["-c", script], { GITHUB_BASE_REF: "main", RUNNER_TEMP: d });

test("bootstrap: docs-only PR against a registry with no products passes (was exit 2)", () => {
  const d = scenario({ baseProducts: false });
  try { const r = exec(d); assert.equal(r.status, 0, r.stderr); } finally { rmSync(d, { recursive: true, force: true }); }
});

test("negative: base has products, head registry is empty -> must still fail", () => {
  const d = scenario({ baseProducts: true });
  try {
    rmSync(join(d, "registry", "products"), { recursive: true, force: true });
    mkdirSync(join(d, "registry", "products"));
    writeFileSync(join(d, "registry", "products", ".gitkeep"), "");
    git(d, "add", "-A"); git(d, "commit", "-qm", "wipe");
    const r = exec(d);
    assert.notEqual(r.status, 0, "wiping products must not pass");
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("base has products, docs-only PR passes without --allow-empty", () => {
  const d = scenario({ baseProducts: true });
  try { const r = exec(d); assert.equal(r.status, 0, r.stderr); } finally { rmSync(d, { recursive: true, force: true }); }
});

test("the plain CLI still exits 2 on an empty registry without --allow-empty", () => {
  const d = mkdtempSync(join(tmpdir(), "prm-cli-"));
  try {
    mkdirSync(join(d, "registry", "products"), { recursive: true });
    const bin = join(PRM, "bin", "prm-validate.mjs");
    assert.equal(run(d, "node", [bin, "--registry", "registry"]).status, 2);
    assert.equal(run(d, "node", [bin, "--registry", "registry", "--allow-empty"]).status, 0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
