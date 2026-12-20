// Kiorly naming migration gate (Depth Master section 13). Counts legacy-name tokens per repository and class and fails when a count rises above
// platform/naming/ceilings.json. Ceilings only shrink (a migration PR lowers them in the same commit). An audited expiring exception in
// platform/naming/exceptions.json may raise one ceiling for a stated reason; an expired or incomplete exception fails the gate.
// Prose (doc), repository folder names (repo-ref), lockfiles and historical records are reported by the inventory, never gated.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { WORKSPACE } from "../registry/facts.ts";
// @ts-expect-error plain ESM script, no types
import { classify, evaluate, scanRepo, REPOS } from "../naming/legacy-name-scan.mjs";

const ROOT = process.env.KX_ROOT ?? WORKSPACE;

test("classifier: package, env, header, domain, bundle id, db, flag, brand text and history are told apart", () => {
  const k = "kiorex";
  const cases: [string, string, string][] = [
    ["apps/api/src/x.ts", `@${k}/contracts`, "package"], ["apps/api/src/x.ts", `${k.toUpperCase()}_API_URL`, "env"], ["apps/api/src/x.ts", `x-${k}-market`, "header"],
    ["apps/web/x.ts", `${k}.com`, "domain"], ["app.json", `com.${k}.app`, "bundle-id"], ["apps/api/prisma/migrations/1/migration.sql", `${k}_pay`, "db"],
    ["apps/api/src/flags.ts", `${k}.family_accounts`, "flag-or-contract-id"], ["apps/web/src/a.tsx", `${k[0]!.toUpperCase()}${k.slice(1)}Logo`, "code-identifier"],
    ["apps/web/src/a.tsx", `${k[0]!.toUpperCase()}${k.slice(1)}`, "brand-text"], ["CHANGELOG.md", `@${k}/engines`, "historical"], ["package-lock.json", `@${k}/engines`, "lockfile"],
    ["README.md", `@${k}/engines`, "doc"], ["_docs/x.md", `${k}.com`, "doc"],
  ];
  for (const [path, token, want] of cases) assert.equal(classify(path, token), want, `${path} ${token}`);
});

test("gate: a ceiling is enforced, and an expired or incomplete exception is itself a failure", () => {
  const over = { "kiorex-platform": { state: undefined, classes: { package: 10 ** 9 }, files: {}, topTokens: {} } };
  assert.ok(evaluate(over, "2026-12-12").some((p: string) => p.includes("kiorex-platform: class package")), "a count above the ceiling must fail");
  const under = { "kiorex-platform": { classes: { package: 0 }, files: {}, topTokens: {} } };
  assert.deepEqual(evaluate(under, "2026-12-12"), [], "a count at or below the ceiling passes");
});

for (const r of REPOS as string[]) {
  const name = r === "." ? "workspace" : r;
  const dir = r === "." ? WORKSPACE : join(ROOT, r);
  test(`${name}: no legacy-name regression above the recorded ceilings`, { skip: !existsSync(join(dir, ".git")) && "repo not checked out" }, () => {
    const only = { [name]: scanRepo(dir, r) };
    assert.deepEqual((evaluate(only) as string[]).filter((p) => p.startsWith(`${name}:`)), []);
  });
}

test("exceptions file is well formed and nothing is expired", () => {
  const problems = (evaluate({}) as string[]);
  assert.deepEqual(problems, []);
});

// D-2: migration history under apps/<app>/migrations is exempt ONLY as direct, additive .sql/.ts children (narrowest glob).
// @ts-expect-error plain ESM script, no types
import { isMigrationHistory } from "../naming/legacy-name-scan.mjs";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

test("D-2 glob: only apps/<app>/migrations/<file>.sql|ts that does not drop anything is history", () => {
  assert.equal(isMigrationHistory("apps/dental-api/migrations/001_init.sql"), true);
  assert.equal(isMigrationHistory("apps/api/migrations/020_x.ts"), true);
  assert.equal(isMigrationHistory("apps/api/migrations/020_x.sql", true), false, "a migration that drops anything counts");
  for (const p of ["apps/api/src/migrations/001.sql", "apps/api/migrations/sub/001.sql", "apps/api/migrations/001.txt", "apps/api/migrations/001.md", "docs/migrations/001.sql", "migrations/001.sql", "apps/api/db/migrations/001.sql", "apps/api/src/app.ts", "apps/api/migrations.sql"]) {
    assert.equal(isMigrationHistory(p), false, p);
  }
});

test("D-2 scan: migration history is exempt, every other file (same app, look-alike paths, dropping migrations, prisma excluded as before) still counts", () => {
  const dir = mkdtempSync(join(tmpdir(), "kx-naming-"));
  const old = ["kio", "rex"].join(""); // built at runtime so this test file itself holds no legacy token
  const put = (p: string, body: string) => { mkdirSync(join(dir, p, ".."), { recursive: true }); writeFileSync(join(dir, p), body); };
  put("apps/api/migrations/001_init.sql", `create table t (${old} text);\n`);            // exempt (history)
  put("apps/api/migrations/002_up.ts", `export const q = "alter table t add ${old}_ref text";\n`); // exempt (history)
  put("apps/api/migrations/003_drop.sql", `alter table t drop column ${old}_ref; -- ${old}\n`);    // counts (drops)
  put("apps/api/src/service.ts", `const x = "${old}_ref";\n`);                            // counts (non-migration, same app)
  put("apps/api/src/migrations/004.sql", `-- ${old}\n`);                                  // counts (outside the glob)
  put("apps/api/migrations/sub/005.sql", `-- ${old}\n`);                                  // counts (nested)
  put("apps/api/migrations/006.txt", `${old}\n`);                                         // counts (extension)
  put("apps/api/prisma/migrations/1/migration.sql", `-- ${old}\n`);                       // still excluded (D-1)
  const g = (...a: string[]) => execFileSync("git", ["-C", dir, ...a], { stdio: "ignore" });
  g("init", "-q"); g("add", "-A"); g("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "x");
  const r = scanRepo(dir, "t");
  const total = Object.values(r.classes as Record<string, number>).reduce((a, b) => a + b, 0);
  // 003_drop (2 tokens on one line: the column and the comment), service.ts (1), src/migrations (1), sub (1), .txt (1)
  assert.equal(total, 6, JSON.stringify(r.classes));
});
