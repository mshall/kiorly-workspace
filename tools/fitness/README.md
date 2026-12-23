# tools/fitness: fitness-function registry and validator (AH-E2)

`registry.json` lists architecture fitness functions F-01..F-09 (design: Clinic `_docs/architecture-hardening/designs/ARCHITECTURE_FITNESS_FUNCTIONS_DESIGN_2026-12-23.md`).
`node tools/fitness/validate.mjs [registry.json]` exits 1 unless every entry has: `rule` (`text`, `kind`, optional `params`), `dataSource` (list of `{repo, path, status EXISTS|EXTEND|NEW}`), `baseline` (`{value, label}` or `{value: null, reason}`), `negativeFixture` (directory), `runner` (`{repo, job}`), `mode` (`shadow|enforce`), `owner`.
Each fixture directory holds `bad/case.json` (must make the rule fail) and `good/case.json` (must pass). Kinds: no-cycle, ratchet-max, size-growth, forbidden-pattern, required-field, set-equal, allowed-values, default-policy (`lib.mjs`). Empty input fails closed; `enforce` needs a measured baseline.
Tests: `node --test tools/fitness/`. This validates the registry only; the real checks live in the repos named in `runner`.

## F-03 checker
`node tools/fitness/f03-deep-imports.mjs <consumer-checkout> --consumer marketplace|provider [--enforce] [--json]` counts `@kiorly/platform/<subpath>` imports (entry points core, pay, comms, identity excluded), prints total, top 20 subpaths and the delta against `baselines/f03-deep-imports.json` (MEASURED 1968 marketplace and 808 provider on 23 Dec 2026; AH-B5 had 1925 and 799 with a narrower count). Shadow exits 0; `--enforce` exits 1 on growth; usage or IO errors exit 2.
