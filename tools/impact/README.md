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
