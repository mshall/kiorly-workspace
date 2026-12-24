// D-F (W48): the build must use an exactly pinned compiler, otherwise the same source packs to a different tarball depending on the day it was built.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const build = readFileSync(new URL("../build.mjs", import.meta.url), "utf8");

test("build.mjs pins typescript to an exact version", () => {
  const m = build.match(/const TSC_VERSION = "(\d+\.\d+\.\d+)";/);
  assert.ok(m, "TSC_VERSION must be an exact MAJOR.MINOR.PATCH constant");
  assert.ok(build.includes("`typescript@${TSC_VERSION}`"), "npx must install typescript@${TSC_VERSION}");
});

test("build.mjs has no floating typescript specifier", () => {
  const code = build.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
  assert.doesNotMatch(code, /typescript@(?:\d+|\d+\.\d+|latest|next|\^|~)(?![.\d$])/, "no floating typescript@5 / @latest / ^ / ~");
});
