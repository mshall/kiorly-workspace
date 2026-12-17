// Builds the alias map searchGuides() expects: normalised phrase -> canonical terms (the canonical words themselves also resolve to the full canonical list).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeQuery } from "../delivery/filter.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
export const loadAliases = () => JSON.parse(readFileSync(join(HERE, "search-aliases.json"), "utf8"));
export const loadGlossary = () => JSON.parse(readFileSync(join(HERE, "glossary.json"), "utf8"));

export function buildAliasMap(doc, locale) {
  const map = {};
  for (const a of doc.aliases.filter((x) => x.locale === locale)) {
    for (const v of [...a.variants, ...a.canonical]) map[normalizeQuery(v)] = [...new Set([...(map[normalizeQuery(v)] ?? []), ...a.canonical])];
  }
  return map;
}
