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

## Raw R1-R6 scanner for any checkout (W205, shadow)
`node tools/fitness/boundary-r1-r6.mjs <checkout> --classification module-zones.json [--classification more.json] [--decisions table-ownership.json] [--ownership model-databases.json] [--platform-src DIR] [--enforce] [--json]`. The marketplace has its own R1-R6 scoreboard (`npm run boundaries:metrics -w apps/api`); this is the same six rules for a checkout that has none (the provider repo). R1 cross-zone import, R2 cross-owner table access, R3 shared imports a zone module, R4 shared touches a zone-owned table, R5 contested table without a declared owner, R6 module without a zone. No baseline, no suppression, no allow-list.
- Input: `apps/api/src/<module>/**.ts` and the Prisma schema of the checkout (`--src`, `--schema` override), zone data passed in. `--platform-src` adds the shared package sources (package-only folders `entry/` and `test-kit/` left out, as the marketplace does). `--classification` may repeat (first map that knows a module wins). With only `--decisions` the rules match the marketplace original (verified: 1640 files, 2469 import edges, 1275 model accesses and all six counts 0 on marketplace `a30f23a8`); adding `--ownership` is stricter (a model the map says is zone-owned counts even where the original infers shared).
- Output: the six counts plus denominators (files, modules by zone, import edges, model accesses, models, platform source files). Edges and accesses of a module with no zone are not judged by R1-R5, so R6 above 0 is a coverage gap, not a pass.
- Exit: shadow 0; `--enforce` 1 when any count is above 0; 2 on usage, IO or fail-closed input (empty scan, empty classification, no ownership data, no models). Tests: `node --test tools/fitness/boundary-r1-r6.test.mjs`.
