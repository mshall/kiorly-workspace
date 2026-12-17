// Governance guard: the workspace repo must not track symlinks. A tracked symlink can leak a
// maintainer's absolute machine path or a stale local artifact into every clone (for example a
// committed `node_modules` symlink). Generated install directories belong in .gitignore instead.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SYMLINK_MODE = "120000";

test("workspace repo tracks no symlinks (git mode 120000)", (t) => {
  let out: string;
  try {
    out = execFileSync("git", ["ls-files", "-s"], {
      cwd: ROOT,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch (err) {
    // No git (source tarball, exported tree) or not a checkout: the index invariant cannot be
    // checked here. Skip loudly rather than pass silently; CI checkouts always have git, so the
    // guard is enforced there.
    t.skip(`git unavailable, tracked-symlink guard not checked: ${(err as Error).message}`);
    return;
  }

  const symlinks = out
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split("\t"))
    .filter(([meta]) => meta.split(" ")[0] === SYMLINK_MODE)
    .map(([, path]) => path?.trim() ?? "<unparsed>");

  assert.deepEqual(
    symlinks,
    [],
    `tracked symlinks found (remove each with \`git rm <path>\`):\n${symlinks.map((p) => `  ${p}`).join("\n")}`,
  );
});
