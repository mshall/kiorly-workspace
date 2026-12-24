#!/usr/bin/env node
// Publish-and-verify for public library release assets (AH-D3). Dry-run by default: no network, nothing is created.
import { readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { planRelease, verifyPins, verifyAssetDir, executeRelease, writeOutputs } from "../src/publish.mjs";

const [cmd, ...args] = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const flag = (n) => args.includes(n);
const usage = () => {
  console.error(`usage:
  artifact-publish plan --tarball f.tgz --repo owner/name --name pkg --version x.y.z --sha <40hex> --out dir [--tag t] [--existing-tags file] [--expect sha256] [--execute]
  artifact-publish verify-assets <dir>
  artifact-publish verify-pins <libs.lock.json|pins.json> [--dir assets-dir]
default is dry-run (no network, nothing created); --execute needs gh authenticated and is refused outside CI unless KIORLY_PUBLISH_ALLOW_LOCAL=1`);
  process.exit(2);
};
const report = (errors, ok) => { for (const e of errors) console.error(`FAIL [${e.rule}] ${e.message}`); console.log(errors.length ? `artifact-publish: ${errors.length} problem(s)` : `artifact-publish: ${ok}`); process.exit(errors.length ? 1 : 0); };
if (!cmd) usage();
if (cmd === "plan") {
  for (const r of ["--tarball", "--repo", "--name", "--version", "--sha", "--out"]) if (!opt(r)) usage();
  const execute = flag("--execute");
  if (execute && process.env.GITHUB_ACTIONS !== "true" && process.env.KIORLY_PUBLISH_ALLOW_LOCAL !== "1") { console.error("FAIL [execute-local] --execute is refused outside GitHub Actions"); process.exit(1); }
  const tarball = readFileSync(opt("--tarball"));
  const existingTags = opt("--existing-tags") ? readFileSync(opt("--existing-tags"), "utf8").split("\n").map((l) => l.trim()).filter(Boolean) : [];
  const { plan, files, errors } = planRelease({ repo: opt("--repo"), name: opt("--name"), version: opt("--version"), tag: opt("--tag"), sha: opt("--sha"), tarballName: basename(opt("--tarball")), tarball, existingTags, expect: opt("--expect"), dryRun: !execute });
  if (errors.length) report(errors);
  writeOutputs(resolve(opt("--out")), files, basename(opt("--tarball")), tarball, plan);
  console.log(`${plan.mode}: ${plan.tag} sha256 ${plan.assets[0].sha256}`);
  console.log(`would run: ${plan.command.join(" ")}`.replace(/--notes .*$/, "--notes <...>"));
  if (execute) report(executeRelease(plan, (argv) => { const r = spawnSync(argv[0], argv.slice(1), { cwd: resolve(opt("--out")), encoding: "utf8" }); return { status: r.status ?? 1, stdout: r.stdout }; }), "released");
  report([], "dry-run OK, no release created");
} else if (cmd === "verify-assets") { if (!args[0]) usage(); report(verifyAssetDir(args[0]), "assets OK"); }
else if (cmd === "verify-pins") {
  if (!args[0]) usage();
  const j = JSON.parse(readFileSync(args[0], "utf8"));
  report(verifyPins(j.artifacts ?? j, { dir: opt("--dir") }), "pins OK");
} else usage();
