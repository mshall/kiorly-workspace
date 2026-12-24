#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { loadRegistry, validateRegistry, checkAdditiveOnly, addedProductIds, checkNewProducts } from "../src/validate.mjs";

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const usage = "usage: prm-validate --registry <dir> [--changed <name-status file> | --base <git ref>] [--prefix registry/products/] [--allow-empty]";
const registry = opt("--registry");
if (!registry) { console.error(usage); process.exit(2); }
const prefix = opt("--prefix") ?? "registry/products/";
const products = loadRegistry(registry);
if (products.length === 0 && !args.includes("--allow-empty")) {
  console.error(`prm-validate: no products found under ${registry}/products (missing or empty registry); pass --allow-empty if that is intended`);
  process.exit(2);
}
let errs = validateRegistry(products);
let lines;
const base = opt("--base");
if (opt("--changed")) lines = readFileSync(opt("--changed"), "utf8").split("\n");
else if (base) {
  const git = (...a) => execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  try {
    git("rev-parse", "--verify", "--quiet", `${base}^{commit}`);
    lines = git("diff", "--name-status", "--no-renames", `${base}...HEAD`).split("\n");
  } catch (e) {
    console.error(`prm-validate: cannot read the git diff against "${base}" (run inside a git checkout that has that ref): ${String(e.stderr || e.message).trim().split("\n")[0]}`);
    process.exit(2);
  }
  const existsAtBase = (id) => { try { git("cat-file", "-e", `${base}:${prefix}${id}`); return true; } catch { return false; } };
  errs = errs.concat(checkNewProducts(addedProductIds(lines, prefix), existsAtBase));
}
if (lines) errs = errs.concat(checkAdditiveOnly(lines, prefix));
for (const e of errs) console.error(`FAIL [${e.rule}] ${e.product ? e.product + ": " : ""}${e.path}: ${e.message}`);
console.log(errs.length ? `prm-validate: ${errs.length} problem(s)` : "prm-validate: OK");
process.exit(errs.length ? 1 : 0);
