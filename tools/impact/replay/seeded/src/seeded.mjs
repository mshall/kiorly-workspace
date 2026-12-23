// Seeded-failure check (Decision 12 Phase C). Pure: fixtures in, verdicts out. A fixture classified below high is MISSED.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { classifyEntries, compileRules, compileGraph } from "../../../src/classify.mjs";

const here = dirname(fileURLToPath(import.meta.url));
export const RULE_FILES = ["default-rules.json", "marketplace.json", "provider.json"];
const json = (p) => JSON.parse(readFileSync(p, "utf8"));
export const loadFixtures = () => json(join(here, "..", "fixtures.json"));
export const loadRules = (f) => compileRules(json(join(here, "..", "..", "..", "rules", f)));
const toEntries = (list) => list.map(([status, path]) => ({ status, path, oldMode: "100644", newMode: "100644", binary: false }));

export function runSeeded(fx = loadFixtures(), rulesByName = Object.fromEntries(RULE_FILES.map((f) => [f, loadRules(f)]))) {
  const rows = [];
  for (const [name, rules] of Object.entries(rulesByName)) {
    for (const f of fx.fixtures) {
      const g = f.graph ? compileGraph(f.graph) : null;
      const cls = classifyEntries(toEntries(f.entries), rules, g).class;
      rows.push({ rules: name, id: f.id, change: f.change, class: cls, missed: !(cls === "high" || cls === "unknown") });
    }
    for (const c of fx.controls) {
      const cls = classifyEntries(toEntries(c.entries), rules, null).class;
      rows.push({ rules: name, id: c.id, change: "control", class: cls, control: true, missed: c.expectNot.includes(cls) });
    }
  }
  return { rows, missed: rows.filter((r) => r.missed) };
}
