# KFB acceptance gap report r2 — clinic bundle (after G01 fix)

Run date: 2026-12-21 · Branch `swarm/r2-4-accept-refresh` · HEAD `b6896059` (base = `origin/main`, includes G01 fix `fbcedb71` / PR #470, guide-8 `4fc436f0` / PR #469)

```sh
node platform/kfb-guides/acceptance/run.mjs --bundle _docs/kfb-guides/bundles/clinic --out /tmp/kfb-r2-4-acc
```

**Result: FAIL (exit 1).** 48 failed gate cells, 48 UNVERIFIED, coverage gate FAIL
(denominator 604, covered 0, missing 604). Not run with `--strict`. Evidence timestamp `generatedAt: 2026-12-21`.

Previous report: `_docs/kfb-guides/plans/acceptance-gap-report.md` (run on `swarm/2-kfb-accept` @ `8967aceb`):
**173 PASS / 60 FAIL / 48 UNVERIFIED / 7 NA** (288 gate results).

## 0. New tally vs previous

| Status | Previous | Now | Delta |
|---|---:|---:|---:|
| PASS | 173 | **185** | **+12** |
| FAIL | 60 | **48** | **−12** |
| UNVERIFIED | 48 | **48** | 0 |
| NA | 7 | **7** | 0 |
| **Total** | **288** | **288** | 0 |

The whole delta is **G01**: FAIL 12 → PASS 12 (`151 task(s), derived from route-table` in all 12 cells).
No other gate status changed. The expected FAIL count of 48 is confirmed.

## 1. Tally per gate (12 cells = 4 locales × 3 surfaces)

| Gate | Check (short) | PASS | FAIL | UNVERIFIED | NA | Δ vs r1 | Failure message / reason |
|---|---|---:|---:|---:|---:|---|---|
| G01 | Inventory valid, derived from product | **12** | **0** | 0 | 0 | PASS +12, FAIL −12 | now passes: `151 task(s), derived from route-table` |
| G02 | 100% coverage of denominator | 0 | 12 | 0 | 0 | — | 4 web cells: `151 problem(s)`, all `missing not run`; 8 native cells: `denominator is 0 for this cell` |
| G03 | Matrix rows schema-valid, one per AVAILABLE unit | 12 | 0 | 0 | 0 | — | web: 151 rows; native: vacuously passes on 0 rows |
| G04 | Guide articles valid (nine parts, labels, steps) | 4 | 8 | 0 | 0 | — | 8 native cells: `no guides for this cell`; all 32 web guides (8/locale) valid |
| G05 | Predicates use real registry keys | 0 | 0 | 12 | 0 | — | `no --registry supplied: keys are well-formed and role-free but not checked against the product registry` |
| G06 | Renumbering, branches, device visibility | 12 | 0 | 0 | 0 | — | — |
| G07 | Image per visible step in manifest + checksum | 8 | 4 | 0 | 0 | — | 4 web cells: `17 problem(s)`, e.g. `g.clinic.check-in.index s01: no manifest image for web`; native passes with no guides |
| G08 | Frames passed capture checks, not blank | 0 | 12 | 0 | 0 | — | `no screenshots for this cell` (all 12 cells; manifest absent, 0 records) |
| G09 | Privacy scan of images + text | 12 | 0 | 0 | 0 | — | passes on 0 frames even on web (`0 frame(s)`); pixel OCR not performed |
| G10 | Native surfaces backed by native captures | 8 | 0 | 0 | 4 | — | `all native frames carry native captureKind` on 0 native records (vacuous); web NA |
| G11 | No silent fallback / translation | 9 | 0 | 0 | 3 | — | en NA; ar/fr/es web PASS; ar/fr/es native PASS vacuously on no guides |
| G12 | Review state honest | 12 | 0 | 0 | 0 | — | web: `review states: {"MACHINE_DRAFT":8}`; native passes on 0 guides |
| G13 | Passport untranslated, retired brand absent | 12 | 0 | 0 | 0 | — | — |
| G14 | Hidden features return nothing to zero-rights caller | 4 | 8 | 0 | 0 | — | 8 native cells: `no guides`; 8 web guides/locale checked with zero-rights, unauthenticated and outage callers |
| G15 | Context-dependent delivery states | 0 | 0 | 12 | 0 | — | `no --contexts file: the four context-dependent states were not exercised for this product` |
| G16 | Cache scope clears | 12 | 0 | 0 | 0 | — | reference-filter self-test only; product wiring UNVERIFIED until API implements DELIVERY.md |
| G17 | Recovery honest | 12 | 0 | 0 | 0 | — | — |
| G18 | Accessibility text | 12 | 0 | 0 | 0 | — | web content rules only; native passes on 0 frames/guides; viewer behaviour is manual |
| G19 | Required layouts per visible step | 8 | 4 | 0 | 0 | — | 4 web cells: `17 problem(s)` — `no desktop frame` (en/fr/es) or `no desktop-rtl frame` (ar); native passes `layouts phone` on no guides |
| G20 | Freshness / source drift | 0 | 0 | 12 | 0 | — | `no --capture-config: version and invalidation checked, source drift not evaluated` |
| G21 | Deep links identifier-free, real routes | 0 | 0 | 12 | 0 | — | `no --routes file: links are identifier-free but not checked against the product route table` |
| G22 | Search aliases | 12 | 0 | 0 | 0 | — | — |
| G23 | Public-repo hygiene | 12 | 0 | 0 | 0 | — | — |
| G24 | Evidence labels allowed | 12 | 0 | 0 | 0 | — | web: `row labels: {"UNVERIFIED":151}`; native `{}` |
| **Total** | | **185** | **48** | **48** | **7** | **PASS +12, FAIL −12** | 288 gate results |

FAIL = G02 12 + G04 8 + G07 4 + G08 12 + G14 8 + G19 4 = **48**.
UNVERIFIED = 4 gates × 12 cells (G05, G15, G20, G21) = 48 (unchanged).
NA = G10 web ×4 + G11 en ×3 = 7 (unchanged).

## 2. Remaining gate failures (the 48)

| Gate | FAIL cells | Cells | Evidence (from cell JSON) |
|---|---:|---|---|
| G02 | 12 | all | 4 web: `151 problem(s)` each — 604 matrix rows, all `NOT_RUN` → `missing not run`; 8 native: `denominator is 0 for this cell` |
| G04 | 8 | ios, android ×4 locales | `no guides for this cell` |
| G07 | 4 | web ×4 locales | `17 problem(s)` each — every visible step lacks a manifest image for `web` (check-in s01/s02, forgot-password s01–s03, …, 17 steps/locale) |
| G08 | 12 | all | `no screenshots for this cell` (no `screenshots/manifest.json`, 0 records) |
| G14 | 8 | ios, android ×4 locales | `no guides` |
| G19 | 4 | web ×4 locales | `17 problem(s)` each — `no desktop frame` (en/fr/es) / `no desktop-rtl frame` (ar) per visible step |
| **Total** | **48** | | |

UNVERIFIED (48, not FAIL today; would be 48 more under `--strict` → 96): G05 `--registry`, G15 `--contexts`, G20 `--capture-config`, G21 `--routes`, 12 cells each.

## 3. Tally per cell

| Locale | Surface | PASS | FAIL | UNVERIFIED | NA | Failing gates |
|---|---|---:|---:|---:|---:|---|
| ar | web | 15 | 4 | 4 | 1 | G02, G07, G08, G19 |
| ar | ios | 16 | 4 | 4 | 0 | G02, G04, G08, G14 |
| ar | android | 16 | 4 | 4 | 0 | G02, G04, G08, G14 |
| en | web | 14 | 4 | 4 | 2 | G02, G07, G08, G19 |
| en | ios | 15 | 4 | 4 | 1 | G02, G04, G08, G14 |
| en | android | 15 | 4 | 4 | 1 | G02, G04, G08, G14 |
| fr | web | 15 | 4 | 4 | 1 | G02, G07, G08, G19 |
| fr | ios | 16 | 4 | 4 | 0 | G02, G04, G08, G14 |
| fr | android | 16 | 4 | 4 | 0 | G02, G04, G08, G14 |
| es | web | 15 | 4 | 4 | 1 | G02, G07, G08, G19 |
| es | ios | 16 | 4 | 4 | 0 | G02, G04, G08, G14 |
| es | android | 16 | 4 | 4 | 0 | G02, G04, G08, G14 |

Every cell now fails 4 of 24 gates (was 5). 126 of the 185 PASSes are in the 8 empty native cells
(16 per cell except en/ios & en/android 15, which carry the G11 NA); the 4 web G09 passes are also on 0 frames.

## 4. What changed and what the bundle contains now

- **G01 fix (the delta).** `inventory.json` `derivedFrom` is now
  `[{kind:"route-table", path:"apps/web/src/app/router.tsx"}]` (was `Docs/guides/clinic/inventory/routes.json`).
  All 12 cells now report G01 PASS: `151 task(s), derived from route-table`.
  - *Caveat:* `apps/web/src/app/router.tsx` is a **Clinic product-repo path** (`mshall/kiorly-clinic`); it is not
    tracked in `kiorly-workspace` (`origin/main` has no `apps/` directory). G01's implementation only validates
    inventory schema and rejects `derivedFrom` paths matching `/matrix|guides?\//i`; it does not `stat` the file.
    The path is the real route-table location cited throughout Clinic discovery docs, but pinning it to a Clinic
    git SHA / verifying existence in that repo remains a follow-up (not a gate FAIL).
- **Bundle drift since the r1 run (guide-8 merge, PR #469 `4fc436f0`).** New 8th guide
  `g.clinic.check-in.index` for task `CLN.CHECK-IN:index`, in en/fr/es/ar, `MACHINE_DRAFT`, `devices:["web"]`, 2 steps.
  - Guides: 28 → **32** files (8 per locale); all schema-valid.
  - Visible steps: 15 → **17** per web locale (forgot-password 3, check-in 2, other six 2 each).
  - Matrix: 604 rows = 151 tasks × 4 locales, all web. Per locale now **8 `AVAILABLE` + 143 `PLANNED_PRIVATE`**
    (was 7 + 144); total 32 `AVAILABLE` / 572 `PLANNED_PRIVATE`.
  - This drift changed no gate status, but raised the web G07 and G19 problem count from 15 to **17 per cell**
    (68 per gate across 4 web cells); G04 web now reports `8 guide(s)`, G12 web `{"MACHINE_DRAFT":8}`.
- Inventory: 151 tasks, all `AVAILABLE`, all `devices:["web"]`, 77 featureIds, `appVersion: 1.0.0`.
- Matrix: all 604 rows `lastVerifiedResult: {result:"NOT_RUN", evidenceLabel:"UNVERIFIED"}`; 0 rows with screenshotIds.
- No `screenshots/manifest.json`, no `screenshots/` images, no `approvals/` records.
- Coverage: **denominator 604, covered 0, failed 0, blocked 0, justifiedNA 0, missing 604**;
  coverage gate FAIL (same as r1). Only 4 web coverage cells exist; native surfaces have no units.

## 5. Top remediation items (ranked, updated)

1. **Capture evidence is still entirely absent.** Add `screenshots/manifest.json` plus passing PNG frames.
   Direct cause of G08 FAIL 12/12, G07 FAIL on 4 web cells (17 missing images each = 68),
   and G19 FAIL on 4 web cells (17 missing `desktop`/`desktop-rtl` frames each = 68). It also removes
   vacuous G09/G18 (and native G10/G11) passes.
2. **Coverage is 0/604 web units.** All 604 rows are `NOT_RUN`/`UNVERIFIED`; 143 of 151 rows per locale are
   still `PLANNED_PRIVATE` while inventory marks all 151 `AVAILABLE` (8 vs 151 now). Reconcile inventory status
   with matrix rows, then record PASS verification for covered rows with guide, screenshots, checksums and
   valid evidence labels to clear G02 (151 problems per web cell) and coverage gate (604 missing).
3. **Native iOS/Android surfaces are unrepresented.** Inventory has only `devices:["web"]`; matrix has only
   web rows; guides declare web only. Result: 8 native cells fail G02 (`denominator is 0`), G04 (`no guides`),
   G14 (`no guides`), G08 (no screenshots) — 32 of the 48 FAILs. Either produce native inventory tasks, guides
   and native capture evidence, or explicitly descope native with a recorded decision. Until then the native
   PASSes are vacuous.
4. **G01: keep the provenance honest.** Gate now passes 12/12; consider having the gate (or build step) check
   that `derivedFrom` resolves to an existing source file in the Clinic repo at a recorded SHA, so the fix is
   not only heuristic-compliant.
5. **Supply the four optional inputs (48 UNVERIFIED).** `--registry` → G05, `--contexts` → G15,
   `--capture-config` → G20, `--routes` → G21. Each is UNVERIFIED in all 12 cells; under `--strict`
   these become 48 more failures (96 total).
6. **Human/release prerequisites (not gate FAILs today).** All 32 guides are `MACHINE_DRAFT`;
   G12 passes honesty only. Native-speaker review of ar/fr/es, human frame-vs-step checks and
   viewer accessibility tests remain manual per ACCEPTANCE.md. G16's PASS covers only the reference filter
   self-test.
