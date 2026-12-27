#!/usr/bin/env node
// Export read-only snapshots of every audited repo at its remote tip (origin/<branch>) with `git archive`, so the audit
// reads the latest pushed code without touching anyone's working tree. Usage: node snapshot.mjs <outDir>
// Then run the scanners with TRACE_SNAPSHOT=<outDir>. Writes <outDir>/snapshot-manifest.json (repo, ref, sha).
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { REPOS, WORKSPACE, REPOS_ROOT } from "./lib/repos.mjs";

// Pinned mode (regeneration after a contracts release without pulling unrelated product drift into the ratchets):
//   node snapshot.mjs <outDir> --pinned [--use id=ref ...]
// Every repo is exported at the SHA already recorded in engine-registry.json `_audit.commits`; `--use kiorex-contracts=origin/main` moves
// only the named repos (the committed `ref` label, normally origin/main, is kept so the registries do not churn). Run via `npm run regen:traceability`.
const args = process.argv.slice(2);
const out = args.find((a) => !a.startsWith("--") && !a.includes("="));
const pinned = args.includes("--pinned");
const uses = Object.fromEntries(args.flatMap((a, i) => (args[i - 1] === "--use" && a.includes("=") ? [a.split("=")] : [])));
if (!out) { console.error("usage: snapshot.mjs <outDir> [--pinned] [--use id=ref ...]"); process.exit(2); }
const committed = pinned ? JSON.parse(readFileSync(new URL("./engine-registry.json", import.meta.url), "utf8"))._audit.commits : {};
const git = (cwd, ...a) => execFileSync("git", ["-C", cwd, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
const manifest = [];
const seen = new Set();
const extra = [{ id: "kiorex-contracts", path: join(REPOS_ROOT, "kiorex-contracts") }, { id: "workspace-root", path: WORKSPACE, only: ["platform/engines", "platform/registry", "platform/testkit", "platform/test", "e2e/test", "_docs/phase0/engine-inventory.json"] }];
for (const r of [...REPOS.filter((x) => x.id !== "workspace-engines"), ...extra]) {
  if (seen.has(r.id)) continue; seen.add(r.id);
  const dest = join(out, r.id);
  rmSync(dest, { recursive: true, force: true }); mkdirSync(dest, { recursive: true });
  let ref = "HEAD", upstream = null, label = null;
  if (pinned) {
    const c = committed[r.id];
    if (uses[r.id]) { ref = uses[r.id]; label = ref; } else if (c) { ref = c.sha; label = c.ref; } else { console.error(`pinned: no committed commit for ${r.id}`); process.exit(2); }
  } else {
    try { upstream = git(r.path, "rev-parse", "--abbrev-ref", "@{u}"); ref = upstream; } catch {}
  }
  const sha = git(r.path, "rev-parse", ref);
  const tar = execFileSync("git", ["-C", r.path, "archive", "--format=tar", ref, ...(r.only ?? [])], { maxBuffer: 1 << 30 });
  execFileSync("tar", ["-x", "-C", dest], { input: tar });
  manifest.push({ id: r.id, ref: label ?? ref, sha, short: sha.slice(0, 8), localHead: pinned ? sha.slice(0, 8) : git(r.path, "rev-parse", "--short=8", "HEAD"), subject: git(r.path, "log", "-1", "--format=%s", ref).slice(0, 140) });
}
writeFileSync(join(out, "snapshot-manifest.json"), JSON.stringify(manifest, null, 1) + "\n");
console.log(manifest.map((m) => `${m.id} ${m.ref} ${m.short} (local ${m.localHead})`).join("\n"));
