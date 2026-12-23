# tools/fitness: fitness-function registry and validator (AH-E2)

`registry.json` lists architecture fitness functions F-01..F-09 (design: Clinic `_docs/architecture-hardening/designs/ARCHITECTURE_FITNESS_FUNCTIONS_DESIGN_2026-12-23.md`).
`node tools/fitness/validate.mjs [registry.json]` exits 1 unless every entry has: `rule` (`text`, `kind`, optional `params`), `dataSource` (list of `{repo, path, status EXISTS|EXTEND|NEW}`), `baseline` (`{value, label}` or `{value: null, reason}`), `negativeFixture` (directory), `runner` (`{repo, job}`), `mode` (`shadow|enforce`), `owner`.
Each fixture directory holds `bad/case.json` (must make the rule fail) and `good/case.json` (must pass). Kinds: no-cycle, ratchet-max, size-growth, forbidden-pattern, required-field, set-equal, allowed-values, default-policy (`lib.mjs`). Empty input fails closed; `enforce` needs a measured baseline.
Tests: `node --test tools/fitness/`. This validates the registry only; the real checks live in the repos named in `runner`.

## F-03 checker
`node tools/fitness/f03-deep-imports.mjs <consumer-checkout> --consumer marketplace|provider [--enforce] [--json]` counts `@kiorly/platform/<subpath>` imports (entry points core, pay, comms, identity excluded), prints total, top 20 subpaths and the delta against `baselines/f03-deep-imports.json` (MEASURED 1968 marketplace and 808 provider on 23 Dec 2026; AH-B5 had 1925 and 799 with a narrower count). Shadow exits 0; `--enforce` exits 1 on growth; usage or IO errors exit 2.

## F-10, F-11, F-12 boundary checks (AH-E2, shadow)
`node tools/fitness/boundary-checks.mjs F-10|F-11|F-12 <checkout> [--side NAME] [--service NAME --ownership model-databases.json --exceptions DATA_OWNERSHIP.json] [--enforce] [--json]`. Rule params live in `registry.json`; scanners are pure functions over a `{path: text}` map, read-only, no network.
- **F-10** no import specifier to marketplace code and no marketplace database name in business/provider code.
- **F-11** a service writes only models it owns (or `ALL`); other writes need a declared exception (owner, reason, removal); a stale exception fails.
- **F-12** provider-sites and marketplace have no runtime import or runtime dependency on each other (`import type` and devDependencies allowed); `--side provider-sites|marketplace`.
Each has `fixtures/F-NN/bad|good/case.json`; kinds `boundary-imports`, `owner-only-write`, `dependency-direction`. Budget: `budgetSeconds` (max 60) in the registry, measured by the CLI. Empty scan fails closed. Shadow exits 0; `--enforce` exits 1. Baselines are null until measured in shadow per consumer.
