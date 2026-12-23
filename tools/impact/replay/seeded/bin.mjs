#!/usr/bin/env node
// Prints the fixture table; exit 1 if any fixture is MISSED (or a control is vacuous).
import { runSeeded } from "./src/seeded.mjs";
const { rows, missed } = runSeeded();
console.log("| rules | fixture | change | class | result |\n|---|---|---|---|---|");
for (const r of rows) console.log(`| ${r.rules} | ${r.id} | ${r.change} | ${r.class} | ${r.missed ? "MISSED" : "ok"} |`);
console.log(`\nMISSED: ${missed.length}`);
process.exit(missed.length ? 1 : 0);
