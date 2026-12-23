import test from "node:test";
import assert from "node:assert/strict";
import { parseLock, toRow, render, main } from "../report.mjs";

const lock = JSON.stringify({
  libs: {
    contracts: { repo: "https://github.com/mshall/kiorly-contracts.git", ref: "c2a96638ba", version: "2.0.0", dir: "." },
    engines: { repo: "https://github.com/mshall/kiorly-workspace.git", ref: "f6afd865f2", version: "1.0.0", dir: "@engines", paths: ["platform/engines", "platform/testkit"] },
  },
  platform: { repo: "https://github.com/mshall/kiorly-backend-components.git", ref: "4de0287241", version: "0.1.0" },
});

test("parseLock reads libs and platform, normalises repo", () => {
  const e = parseLock(lock, "marketplace");
  assert.deepEqual(e.map((x) => x.name), ["contracts", "engines", "platform"]);
  assert.equal(e[0].repo, "mshall/kiorly-contracts");
  assert.deepEqual(e[1].paths, ["platform/engines", "platform/testkit"]);
  assert.deepEqual(e[0].paths, []);
});

test("toRow: current, behind, path-scoped no-relevant, error", () => {
  const [c, en, p] = parseLock(lock, "m");
  assert.equal(toRow(c, { ahead_by: 0, files: [], commits: [] }, null).status, "current");
  assert.equal(toRow(c, { ahead_by: 4, files: [{ filename: "a" }], commits: [{ sha: "f9563e8aaa" }] }, null).status, "behind");
  const scoped = toRow(en, { ahead_by: 135, files: [{ filename: "docs/x.md" }], commits: [] }, null);
  assert.equal(scoped.status, "behind, no relevant change");
  assert.equal(scoped.relevant, 0);
  assert.equal(toRow(en, { ahead_by: 2, files: [{ filename: "platform/engines/a.ts" }], commits: [] }, null).status, "behind");
  assert.match(toRow(p, null, "HTTP 404").status, /^ERROR HTTP 404/);
});

test("main never throws, reports API failures per row, render is a table", async () => {
  const api = {
    raw: async (p) => { if (p.includes("bad")) throw new Error("HTTP 404"); return lock; },
    json: async (p) => {
      if (p.endsWith("kiorly-contracts")) return { default_branch: "main" };
      if (p.includes("/compare/")) return { ahead_by: 1, files: [{ filename: "x" }], commits: [{ sha: "abcdef123" }] };
      throw new Error("HTTP 500");
    },
  };
  const out = await main({ api, consumers: ["mshall/good", "mshall/bad"], when: "T" });
  assert.match(out, /^## libs.lock.json skew report/);
  assert.match(out, /\| good \| contracts \| mshall\/kiorly-contracts \| `c2a9663` \| 2.0.0 \| 1 \| 1 \| `abcdef1` \| behind \|/);
  assert.match(out, /ERROR HTTP 500/);
  assert.match(out, /ERROR HTTP 404/);
  assert.match(out, /Summary: 4 pins, 1 behind with relevant changes, 3 errors\./);
});

test("render of no rows still returns a summary", () => {
  assert.match(render([], "T"), /Summary: 0 pins/);
});
