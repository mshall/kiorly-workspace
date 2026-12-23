#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { generateManifest, verifyManifest } from "../src/manifest.mjs";

const [cmd, file, ...rest] = process.argv.slice(2);
const opt = (n) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : undefined; };
const usage = () => { console.error("usage:\n  artifact-manifest generate <build-output.json> [--out manifest.json] [--base-dir dir]\n  artifact-manifest verify <manifest.json> [--deploy-refs refs.txt]"); process.exit(2); };
if (!cmd || !file) usage();
const json = (p) => JSON.parse(readFileSync(p, "utf8"));
if (cmd === "generate") {
  const manifest = generateManifest(json(file), { baseDir: opt("--base-dir") ?? dirname(resolve(file)) });
  const errs = verifyManifest(manifest);
  for (const e of errs) console.error(`FAIL [${e.rule}] ${e.path}: ${e.message}`);
  if (errs.length) { console.log(`artifact-manifest: not written, ${errs.length} problem(s)`); process.exit(1); }
  const text = JSON.stringify(manifest, null, 2) + "\n";
  if (opt("--out")) writeFileSync(opt("--out"), text); else process.stdout.write(text);
} else if (cmd === "verify") {
  const refs = opt("--deploy-refs") ? readFileSync(opt("--deploy-refs"), "utf8").split("\n").map((l) => l.trim()).filter(Boolean) : undefined;
  const errs = verifyManifest(json(file), { deployRefs: refs });
  for (const e of errs) console.error(`FAIL [${e.rule}] ${e.path}: ${e.message}`);
  console.log(errs.length ? `artifact-manifest: ${errs.length} problem(s)` : "artifact-manifest: OK");
  process.exit(errs.length ? 1 : 0);
} else usage();
