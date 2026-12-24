#!/usr/bin/env node
// Reproducibility check (D-F, W48): builds the kernel twice from a clean dist/ and packs it twice; the two tarballs must be byte-identical.
//   node scripts/repro-check.mjs                    build + pack twice, compare, print the sha256
//   node scripts/repro-check.mjs --expect <sha256>  additionally require that digest (use it to prove a published tarball is rebuildable)
// Exit 0 = identical (and equal to --expect when given); 1 = the build is not reproducible or does not match; nothing is published or written outside a temp dir.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const expect = args[0] === "--expect" ? (args[1] ?? "").toLowerCase() : undefined;
if (args[0] === "--expect" && !/^[0-9a-f]{64}$/.test(expect)) { console.error("--expect needs a 64 character lowercase hex sha256"); process.exit(2); }

const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
const tmp = mkdtempSync(join(tmpdir(), "ck-repro-"));
try {
  const digests = [];
  for (const round of ["a", "b"]) {
    execFileSync(process.execPath, ["build.mjs"], { cwd: root, stdio: ["ignore", "inherit", "inherit"] });
    const out = join(tmp, round); mkdirSync(out);
    const name = execFileSync("npm", ["pack", "--silent", "--ignore-scripts", "--pack-destination", out], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim().split("\n").at(-1);
    digests.push({ name, sha: sha256(join(out, name)) });
  }
  const [a, b] = digests;
  console.log(`${a.name} build 1 sha256 ${a.sha}`);
  console.log(`${b.name} build 2 sha256 ${b.sha}`);
  if (a.sha !== b.sha) { console.error("NOT REPRODUCIBLE: two builds of the same source differ"); process.exit(1); }
  if (expect && expect !== a.sha) { console.error(`MISMATCH: rebuilt ${a.sha} but expected ${expect}`); process.exit(1); }
  console.log(expect ? "reproducible and equal to the expected digest" : "reproducible");
} finally { rmSync(tmp, { recursive: true, force: true }); }
