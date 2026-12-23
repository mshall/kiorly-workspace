import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, renameSync, rmSync, symlinkSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";
import { runImpact } from "../src/impact.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const RULES = join(here, "..", "rules", "default-rules.json");
const BIN = join(here, "..", "bin", "impact.mjs");

function repo() {
  const d = mkdtempSync(join(tmpdir(), "impact-"));
  const git = (...a) => execFileSync("git", ["-C", d, "-c", "user.email=t@t.invalid", "-c", "user.name=t", "-c", "commit.gpgsign=false", ...a], { encoding: "utf8" });
  git("init", "-q", "-b", "main");
  const w = (p, c = "x\n") => { mkdirSync(dirname(join(d, p)), { recursive: true }); writeFileSync(join(d, p), c); };
  w("README.md"); w("apps/api/prisma/migrations/1/migration.sql", "select 1;\n"); w("docs/a.md"); w("apps/api/src/pay/foo.ts", "export {};\n");
  git("add", "."); git("commit", "-qm", "base");
  git("checkout", "-qb", "feat");
  return { d, git, w, commit: (m = "c") => { git("add", "-A"); git("commit", "-qm", m); }, run: (extra = {}) => runImpact({ repo: d, base: "main", head: "feat", rulesPath: RULES, ...extra }), done: () => rmSync(d, { recursive: true, force: true }) };
}

test("docs edit -> no-impact; digest present; shadow mode", () => {
  const r = repo(); try { r.w("docs/a.md", "changed\n"); r.commit(); const o = r.run(); assert.equal(o.class, "no-impact"); assert.equal(o.mode, "shadow"); assert.match(o.filesDigest, /^[0-9a-f]{64}$/); } finally { r.done(); }
});
test("rename of a migration into docs counts BOTH paths -> high", () => {
  const r = repo(); try { renameSync(join(r.d, "apps/api/prisma/migrations/1/migration.sql"), join(r.d, "docs/note.md")); r.commit(); const o = r.run();
    assert.equal(o.class, "high"); const files = o.reasons.map((x) => x.file).sort(); assert.deepEqual(files, ["apps/api/prisma/migrations/1/migration.sql", "docs/note.md"]); } finally { r.done(); }
});
test("rename of a payments file into Docs -> high", () => {
  const r = repo(); try { mkdirSync(join(r.d, "Docs"), { recursive: true }); renameSync(join(r.d, "apps/api/src/pay/foo.ts"), join(r.d, "Docs/foo.md")); r.commit(); assert.equal(r.run().class, "high"); } finally { r.done(); }
});
test("deletion-only docs PR -> medium", () => {
  const r = repo(); try { rmSync(join(r.d, "docs/a.md")); r.commit(); assert.equal(r.run().class, "medium"); } finally { r.done(); }
});
test("mode-only change -> unknown", () => {
  const r = repo(); try { chmodSync(join(r.d, "docs/a.md"), 0o755); r.commit(); const o = r.run(); assert.equal(o.class, "unknown"); assert.equal(o.reasons[0].rule, "mode-change"); } finally { r.done(); }
});
test("symlink -> unknown", () => {
  const r = repo(); try { symlinkSync("a.md", join(r.d, "docs/link.md")); r.commit(); assert.equal(r.run().class, "unknown"); } finally { r.done(); }
});
test("binary file -> unknown", () => {
  const r = repo(); try { writeFileSync(join(r.d, "docs/pic.md"), Buffer.from([0, 1, 2, 0, 255, 0, 3])); r.commit(); const o = r.run(); assert.equal(o.class, "unknown"); assert.equal(o.reasons[0].rule, "binary"); } finally { r.done(); }
});
test("Arabic filename with -z output is classified by directory", () => {
  const r = repo(); try { r.w("docs/دليل المستخدم.md"); r.commit(); assert.equal(r.run().class, "no-impact"); } finally { r.done(); }
});
test("empty diff (head equals base) -> unknown", () => {
  const r = repo(); try { r.git("checkout", "-q", "main"); r.git("branch", "-f", "feat", "main"); assert.equal(r.run().fallback, "EMPTY_INPUT"); } finally { r.done(); }
});
test("failed git: missing base ref, missing head ref, not a repo -> unknown GIT_ERROR", () => {
  const r = repo(); try { r.w("docs/a.md", "z\n"); r.commit();
    assert.equal(r.run({ base: "nope" }).fallback, "GIT_ERROR"); assert.equal(r.run({ head: "nope" }).fallback, "GIT_ERROR");
    assert.equal(r.run({ base: "--output=x" }).fallback, "GIT_ERROR");
    const notRepo = mkdtempSync(join(tmpdir(), "impact-nr-")); try { assert.equal(runImpact({ repo: notRepo, base: "a", head: "b", rulesPath: RULES }).fallback, "GIT_ERROR"); } finally { rmSync(notRepo, { recursive: true, force: true }); }
  } finally { r.done(); }
});
test("shallow clone without the base -> unknown", () => {
  const r = repo(); try { r.w("docs/a.md", "z\n"); r.commit();
    const s = mkdtempSync(join(tmpdir(), "impact-sh-"));
    try { execFileSync("git", ["clone", "-q", "--depth", "1", "--no-local", "--branch", "feat", `file://${r.d}`, s], { stdio: "ignore" });
      assert.equal(runImpact({ repo: s, base: "origin/main", head: "HEAD", rulesPath: RULES }).fallback, "GIT_ERROR"); } finally { rmSync(s, { recursive: true, force: true }); }
  } finally { r.done(); }
});
test("bad rules file and bad graph file -> unknown", () => {
  const r = repo(); try { r.w("docs/a.md", "z\n"); r.commit();
    assert.equal(r.run({ rulesPath: join(r.d, "missing.json") }).fallback, "RULES_ERROR");
    r.w("bad.json", "{not json"); assert.equal(r.run({ rulesPath: join(r.d, "bad.json") }).fallback, "RULES_ERROR");
    assert.equal(r.run({ graphPath: join(r.d, "bad.json") }).fallback, "GRAPH_ERROR");
  } finally { r.done(); }
});

test("CLI always exits 0, even on usage error, bad ref and success", () => {
  const r = repo(); try { r.w("docs/a.md", "z\n"); r.commit();
    const ok = spawnSync("node", [BIN, "--repo", r.d, "--base", "main", "--head", "feat", "--rules", RULES], { encoding: "utf8" });
    assert.equal(ok.status, 0); assert.equal(JSON.parse(ok.stdout).class, "no-impact");
    const badRef = spawnSync("node", [BIN, "--repo", r.d, "--base", "nope", "--head", "feat", "--rules", RULES], { encoding: "utf8" });
    assert.equal(badRef.status, 0); assert.equal(JSON.parse(badRef.stdout).class, "unknown");
    const usage = spawnSync("node", [BIN], { encoding: "utf8" });
    assert.equal(usage.status, 0); assert.equal(JSON.parse(usage.stdout).fallback, "USAGE");
  } finally { r.done(); }
});
