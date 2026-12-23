#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { loadRegistry, validateRegistry, checkAdditiveOnly } from "../src/validate.mjs";

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const registry = opt("--registry");
if (!registry) { console.error("usage: prm-validate --registry <dir> [--changed <name-status file> | --base <git ref>] [--prefix registry/products/]"); process.exit(2); }
const prefix = opt("--prefix") ?? "registry/products/";
let errs = validateRegistry(loadRegistry(registry));
let lines;
if (opt("--changed")) lines = readFileSync(opt("--changed"), "utf8").split("\n");
else if (opt("--base")) lines = execFileSync("git", ["diff", "--name-status", "--no-renames", `${opt("--base")}...HEAD`], { encoding: "utf8" }).split("\n");
if (lines) errs = errs.concat(checkAdditiveOnly(lines, prefix));
for (const e of errs) console.error(`FAIL [${e.rule}] ${e.product ? e.product + ": " : ""}${e.path}: ${e.message}`);
console.log(errs.length ? `prm-validate: ${errs.length} problem(s)` : "prm-validate: OK");
process.exit(errs.length ? 1 : 0);
