// Flag default-enabled fitness check. Reads CATALOGUE (JSON). Accepted shapes: {"defaultState":"ON","flags":[...]} or [...].
// A flag is OFF-by-default when defaultEnabled === false, default === false (PRM legacy key), enabled === false or defaultState is "OFF"/false.
// Allowed OFF only when launchLocked === true or its class is in EXEMPT_CLASSES (security / readiness controls).
// Every flag needs a unique key and an owner (owner, product or team).
import { existsSync, readFileSync } from "node:fs";

const file = process.env.CATALOGUE || "flags/catalogue.json";
const exempt = new Set((process.env.EXEMPT_CLASSES || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean));
if (!existsSync(file)) {
  console.log(`flags-default-enabled: ${file} not found, nothing registered yet (pass)`);
  process.exit(0);
}
const doc = JSON.parse(readFileSync(file, "utf8"));
const flags = Array.isArray(doc) ? doc : doc.flags;
if (!Array.isArray(flags)) {
  console.error(`flags-default-enabled: ${file} has no "flags" array`);
  process.exit(1);
}
const problems = [];
const seen = new Set();
const catalogueOff = !Array.isArray(doc) && /^(off|false)$/i.test(String(doc.defaultState ?? "on"));
if (catalogueOff) problems.push(`catalogue defaultState is ${doc.defaultState}: new flags must default ON`);
for (const f of flags) {
  const key = f.key ?? f.id ?? f.name;
  if (!key) { problems.push("a flag has no key"); continue; }
  if (seen.has(key)) problems.push(`${key}: duplicate key`);
  seen.add(key);
  if (!(f.owner || f.product || f.team)) problems.push(`${key}: no owner (owner, product or team)`);
  const off = f.defaultEnabled === false || f.default === false || f.enabled === false || /^(off|false)$/i.test(String(f.defaultState ?? ""));
  const isExempt = f.launchLocked === true || exempt.has(String(f.class ?? "").toLowerCase());
  if (off && !isExempt) problems.push(`${key}: disabled by default but not launchLocked and class "${f.class ?? ""}" is not a security/readiness class`);
}
if (problems.length) {
  console.error("flags-default-enabled: FAIL");
  for (const p of problems) console.error(" - " + p);
  process.exit(1);
}
console.log(`flags-default-enabled: ${flags.length} flag(s) ok`);
