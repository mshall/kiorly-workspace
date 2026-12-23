# tools/impact: shadow-mode change impact classifier (Decision 12 Option E, Phase B)

Implements section 3 of the Option E design and the AH-V3 negative cases. **Shadow only**: it prints JSON and always exits 0; it gates nothing and no workflow consumes it yet. Zero dependencies (Node 20+), no network.

```
node tools/impact/bin/impact.mjs --repo <checkout> --base <ref> --head <ref> --rules tools/impact/rules/default-rules.json [--graph graph.json]
node --test tools/impact/test/*.test.mjs
```
Output: `{classifierVersion, mode:"shadow", class, fullIntegration, fallback, fileCount, filesDigest, reasons[]}`.
Classes: `no-impact`, `low`, `medium`, `high`, `unknown`. `fullIntegration` is true for `high` and `unknown`. PR class = highest file class.

## Rules
- Config: `rules/default-rules.json` (version 1): regex rules `{id, class, category, regex, flags?}`; per file the HIGHEST matching rule wins; a file with no rule is `unknown`. `maxFiles` (default 3000) and `graphScope` (source files that must appear in the graph) are configurable. The default file is a starting point, not any repo's final policy.
- Import graph (optional): `{version:1, imports:{"a.ts":["b.ts"]}}` (a imports b). A changed file takes the highest class of itself and of every transitive importer; a changed in-scope source file missing from the graph is `unknown`.
- Git: `git diff --raw/--numstat --no-renames <base>...<head>`, so a rename counts both the old and the new path.

## Fail-safe: all of these give `unknown` (= full integration)
empty or ambiguous input, empty diff, 3000+ files, unusable path (absolute, `..`, `./`, backslash, control char), file with no rule, git failure (bad or missing ref, no merge base, shallow clone without base, not a repo), unparseable git output, bad rules config, bad graph, unmapped source file, symlink or submodule pointer, mode change, type change or other status, binary file, any thrown error. Deletions are at least `medium`.

## Known limits (UNVERIFIED / not built)
Translation and styling cannot be proven safe without content checks (key set, placeholders, `@import url(`), so translation is `medium` here. Dynamic wiring (DI tokens, event topics, DB triggers) is not in a static graph. Generating the graph, wiring into the `changes` job and `ci-required`, and the 20+ PR shadow comparison are separate Phase B/C steps.

## Import-graph generator (`graph/`)
```
node tools/impact/graph/bin/impact-graph.mjs --repo <checkout> --out graph.json [--max-files 20000] [--ignore a,b] [--generated-regex RE]
```
Zero dependencies, read-only, deterministic (sorted keys, no timestamps or absolute paths; timing goes to stderr). Output feeds `impact.mjs --graph`:
`{version:1, complete:true, imports:{file:[files]}, packages:{name:{dir,imports:[names]}}, roots:{lockfiles:[], generated:[]}, unresolved:[{file,reason,specifier?}], stats}`.
- Reads `.ts .tsx .mts .cts .js .jsx .mjs .cjs`: static imports, side-effect imports, re-exports (`export * from`, `export {x} from`), dynamic `import('lit')` and `require('lit')`, template literals without substitutions. `import type`, `import {type X}` (all entries) and `export type` are ignored. Resolves relative paths (including TS-ESM `.js` to `.ts` and directory index), tsconfig `paths`/`baseUrl`/relative `extends` (JSONC), and workspace package names (root `workspaces` globs; entry via `source`/`main`/`module`/`exports`, `dist`/`build`/`lib` mapped to `src`, else `src/index`). Assets (css, json) are edge targets. Bare external packages and `node:` are counted, not edges.
- Never silently dropped: `unresolved` reasons are `unparseable`, `dynamic-non-literal`, `require-non-literal`, `import-unparsed`, `unresolved-relative`, `unresolved-alias`, `workspace-entry-unresolved`, `too-large` (over 2 MB), `read-error`, `symlink-not-followed`, `tsconfig-error`, `package-json-error`. The classifier answers `unknown` when a changed file, or any file that imports it (transitively), is listed as unresolved, and treats `roots.lockfiles`/`roots.generated` files as at least `high`. A graph with `complete:false` is rejected.
- `--max-files` exceeded: exit 3, nothing written. The tool is a lexer, not a TypeScript parser: JSX recovery is heuristic and a scan failure becomes `unparseable`, never a guess.
- Generated code that does not exist yet (for example a Prisma client created by `prisma generate`) shows up as `unresolved-relative`: run the generators before building the graph for a complete result.
- Known limit: a file with a non-literal dynamic import may import anything; it is flagged, but its unknown targets are not in the graph, so changes to those targets are only caught through the classifier's own path rules.

## Historical replay (`replay/`)
```
node tools/impact/replay/bin/impact-replay.mjs [--repos o/a,o/b] [--count 30] [--prs 1,2] [--no-history] [--graph g.json] [--out-json f] [--out-md f]
```
Report only, never gates. Needs `gh` auth, no checkout. For each of the last N merged PRs it reads the PR file list (renames expanded to both paths; a truncated or empty list, mode-only or odd status, or any API error is `unknown`, counted as full), classifies with `tools/impact`, then reads the check runs of the PR's final head (and, with history, up to 12 earlier heads) and applies `replay/policy/default-policy.json` (what a selective run would skip per class). **MISSED** = a job the policy would have skipped that failed on the final head (`final`) or on an earlier head of the same PR (`earlier`, a likely real catch needing review); MISSED must be zero. Without `--graph` there is no transitive lift (documented limit). Tests use a stubbed API.
