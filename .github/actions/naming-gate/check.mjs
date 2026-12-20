// Naming gate. The retired word is assembled at runtime so this file never contains it.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const word = ["ki", "orex"].join("");
const re = new RegExp(word, "gi");
const exclude = new RegExp(process.env.EXCLUDE_REGEX || "^$");
const ceilingFile = process.env.CEILING_FILE || ".kiorly-naming-ceiling.json";
const ceiling = existsSync(ceilingFile) ? Number(JSON.parse(readFileSync(ceilingFile, "utf8")).ceiling ?? 0) : 0;

const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8", maxBuffer: 1 << 28 }).split("\0").filter(Boolean);
let count = 0;
const hits = [];
for (const f of files) {
  if (exclude.test(f)) continue;
  let text;
  try { text = readFileSync(f, "utf8"); } catch { continue; }
  if (text.includes("\0")) continue; // binary
  const n = (text.match(re) || []).length + (f.match(re) || []).length;
  if (n) { count += n; hits.push(`${f} (${n})`); }
}
if (count > ceiling) {
  console.error(`naming-gate: FAIL, ${count} occurrence(s) of the retired brand word, ceiling ${ceiling}`);
  for (const h of hits.slice(0, 30)) console.error(" - " + h);
  process.exit(1);
}
console.log(`naming-gate: ${count} occurrence(s), ceiling ${ceiling} (ok)`);
