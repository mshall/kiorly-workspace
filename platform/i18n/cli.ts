// KIORLY_I18N_FR_ES command line (Node >= 24, no dependency). Run from the workspace root:
//   node platform/i18n/cli.ts matrix     [--write | --check] [--live [--root DIR ...]] [--artifact FILE ...] [--gate [--locales fr,es]]
//   node platform/i18n/cli.ts glossary   [--live [--root DIR ...]]
//   node platform/i18n/cli.ts acceptance [--write | --check]
//   node platform/i18n/cli.ts all        --check
// `--check` fails (exit 1) when a committed file differs from what the module generates. `matrix --live` reads JSON catalogues from sibling checkouts
// and never writes the committed offline matrix. The checks run inside `npm test` (platform/test/i18n-*.test.ts); this CLI is for local use.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { catalogueJson, renderAcceptanceMarkdown } from "./acceptance.ts";
import { errorsOf, lintGlossary, lintTrees, literalDoNotTranslate, type Glossary } from "./glossary-lint.ts";
import { loadMeasured } from "./live.ts";
import { buildMatrix, evaluateGate, ingestContractRows, renderMatrixMarkdown, type ContractRow, type Locale } from "./matrix.ts";
import { SURFACES } from "./surfaces.ts";

export const ROOT = resolve(import.meta.dirname, "..", "..");
export const DOCS = join(ROOT, "_docs", "i18n-fr-es");
export const FILES = {
  matrixMd: join(DOCS, "COVERAGE_MATRIX.md"),
  matrixJson: join(DOCS, "COVERAGE_MATRIX.json"),
  acceptanceMd: join(DOCS, "ACCEPTANCE_L01_L18.md"),
  acceptanceJson: join(DOCS, "acceptance-catalogue.json"),
  glossary: join(DOCS, "glossary.json"),
};

export const offlineMatrix = () => buildMatrix();
export const matrixJsonText = (m = offlineMatrix()): string => JSON.stringify(m, null, 2) + "\n";
export const acceptanceJsonText = (): string => JSON.stringify(catalogueJson(), null, 2) + "\n";

const args = process.argv.slice(2);
const flag = (n: string): boolean => args.includes(n);
const values = (n: string): string[] => args.flatMap((a, i) => (a === n && args[i + 1] ? [args[i + 1]!] : []));

function writeOrCheck(file: string, text: string, check: boolean): number {
  if (check) {
    const cur = existsSync(file) ? readFileSync(file, "utf8") : null;
    if (cur !== text) { console.error(`DIFFERS: ${file} (run: node platform/i18n/cli.ts ${args[0]} --write)`); return 1; }
    console.log(`ok ${file}`);
    return 0;
  }
  writeFileSync(file, text);
  console.log(`wrote ${file}`);
  return 0;
}

function main(): number {
  const [cmd] = args;
  const check = flag("--check");
  let code = 0;
  if (cmd === "matrix" || cmd === "all") {
    if (flag("--live") || values("--artifact").length) {
      const roots = values("--root").length ? values("--root").map((r) => resolve(r)) : [resolve(ROOT, ".."), ROOT];
      const gloss = JSON.parse(readFileSync(FILES.glossary, "utf8")) as Glossary;
      let m = buildMatrix(flag("--live") ? loadMeasured(SURFACES, roots, literalDoNotTranslate(gloss)) : {});
      for (const a of values("--artifact")) m = ingestContractRows(m, JSON.parse(readFileSync(resolve(a), "utf8")) as ContractRow[]);
      process.stdout.write(renderMatrixMarkdown(m));
      if (flag("--gate")) {
        const locales = (values("--locales")[0] ?? "fr,es").split(",") as Locale[];
        const problems = evaluateGate(m, { locales });
        for (const p of problems) console.error(`L01 OPEN ${p}`);
        console.log(`L01 gate: ${problems.length} open cell(s)`);
        if (problems.length) code = 1;
      }
    } else {
      code ||= writeOrCheck(FILES.matrixMd, renderMatrixMarkdown(offlineMatrix()), check);
      code ||= writeOrCheck(FILES.matrixJson, matrixJsonText(), check);
    }
  }
  if (cmd === "acceptance" || cmd === "all") {
    code ||= writeOrCheck(FILES.acceptanceMd, renderAcceptanceMarkdown(), check);
    code ||= writeOrCheck(FILES.acceptanceJson, acceptanceJsonText(), check);
  }
  if (cmd === "glossary" || cmd === "all") {
    const raw = readFileSync(FILES.glossary, "utf8");
    const g = JSON.parse(raw) as Glossary;
    const f = lintGlossary(g, raw);
    for (const x of f) console.error(`${x.severity.toUpperCase()} ${x.rule}: ${x.message}`);
    console.log(`glossary: ${g.terms.length} terms, ${errorsOf(f).length} error(s), ${f.length - errorsOf(f).length} warning(s)`);
    if (errorsOf(f).length) code = 1;
    if (flag("--live")) {
      const roots = values("--root").length ? values("--root").map((r) => resolve(r)) : [resolve(ROOT, ".."), ROOT];
      const measured = loadMeasured(SURFACES, roots);
      let n = 0;
      for (const [id, m] of Object.entries(measured)) for (const lang of ["fr", "es"] as const) {
        const target = m.catalogues[lang];
        if (!m.catalogues.en || target === undefined) continue;
        const found = lintTrees(g, m.catalogues.en, target, lang, { surface: id });
        for (const x of found) console.error(`${x.severity.toUpperCase()} ${x.rule} ${x.key ?? ""}: ${x.message}`);
        n += errorsOf(found).length;
      }
      console.log(`glossary catalogue lint: ${n} error(s)`);
      if (n) code = 1;
    }
  }
  if (!["matrix", "acceptance", "glossary", "all"].includes(cmd ?? "")) { console.error("usage: cli.ts matrix|glossary|acceptance|all [--write|--check] [--live] [--gate]"); return 2; }
  return code;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) process.exit(main());
