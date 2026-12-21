# KFB acceptance gap report — clinic bundle

Run date: 2026-12-21 · Branch `swarm/2-kfb-accept` · HEAD `8967aceb`

```sh
node platform/kfb-guides/acceptance/run.mjs --bundle _docs/kfb-guides/bundles/clinic --out /tmp/kfb-swarm2-acc
```

**Result: FAIL (exit 1).** 60 failed gate cells, 48 UNVERIFIED, coverage gate FAIL
(denominator 604, covered 0, missing 604). Not run with `--strict`.

## 1. Tally per gate (12 cells = 4 locales × 3 surfaces)

| Gate | Check (short) | PASS | FAIL | UNVERIFIED | NA | Failure message / reason |
|---|---|---:|---:|---:|---:|---|
| G01 | Inventory valid, derived from product | 0 | 12 | 0 | 0 | `1 problem(s)` — `derivedFrom points at the guide catalogue` (same evidence in all 12 cells) |
| G02 | 100% coverage of denominator | 0 | 12 | 0 | 0 | 4 web cells: `151 problem(s)`, all `missing not run`; 8 native cells: `denominator is 0 for this cell` |
| G03 | Matrix rows schema-valid, one per AVAILABLE unit | 12 | 0 | 0 | 0 | web: 151 rows; native: vacuously passes on 0 rows |
| G04 | Guide articles valid (nine parts, labels, steps) | 4 | 8 | 0 | 0 | 8 native cells: `no guides for this cell`; all 28 web guides (7/locale) valid |
| G05 | Predicates use real registry keys | 0 | 0 | 12 | 0 | `no --registry supplied: keys are well-formed and role-free but not checked against the product registry` |
| G06 | Renumbering, branches, device visibility | 12 | 0 | 0 | 0 | — |
| G07 | Image per visible step in manifest + checksum | 8 | 4 | 0 | 0 | 4 web cells: `15 problem(s)`, e.g. `g.clinic.forgot-password.index s01: no manifest image for web`; native passes with no guides |
| G08 | Frames passed capture checks, not blank | 0 | 12 | 0 | 0 | `no screenshots for this cell` (all 12 cells; manifest absent, 0 records) |
| G09 | Privacy scan of images + text | 12 | 0 | 0 | 0 | passes on 0 frames even on web (`0 frame(s)`); pixel OCR not performed |
| G10 | Native surfaces backed by native captures | 8 | 0 | 0 | 4 | `all native frames carry native captureKind` on 0 native records (vacuous); web NA |
| G11 | No silent fallback / translation | 9 | 0 | 0 | 3 | en NA; ar/fr/es web PASS; ar/fr/es native PASS vacuously on no guides |
| G12 | Review state honest | 12 | 0 | 0 | 0 | web: `review states: {"MACHINE_DRAFT":7}`; native passes on 0 guides |
| G13 | Passport untranslated, retired brand absent | 12 | 0 | 0 | 0 | — |
| G14 | Hidden features return nothing to zero-rights caller | 4 | 8 | 0 | 0 | 8 native cells: `no guides`; 7 web guides/locale checked with zero-rights, unauthenticated and outage callers |
| G15 | Context-dependent delivery states | 0 | 0 | 12 | 0 | `no --contexts file: the four context-dependent states were not exercised for this product` |
| G16 | Cache scope clears | 12 | 0 | 0 | 0 | reference-filter self-test only; product wiring UNVERIFIED until API implements DELIVERY.md |
| G17 | Recovery honest | 12 | 0 | 0 | 0 | — |
| G18 | Accessibility text | 12 | 0 | 0 | 0 | web content rules only; native passes on 0 frames/guides; viewer behaviour is manual |
| G19 | Required layouts per visible step | 8 | 4 | 0 | 0 | 4 web cells: `15 problem(s)` — `no desktop frame` (en/fr/es) or `no desktop-rtl frame` (ar); native passes `layouts phone` on no guides |
| G20 | Freshness / source drift | 0 | 0 | 12 | 0 | `no --capture-config: version and invalidation checked, source drift not evaluated` |
| G21 | Deep links identifier-free, real routes | 0 | 0 | 12 | 0 | `no --routes file: links are identifier-free but not checked against the product route table` |
| G22 | Search aliases | 12 | 0 | 0 | 0 | — |
| G23 | Public-repo hygiene | 12 | 0 | 0 | 0 | — |
| G24 | Evidence labels allowed | 12 | 0 | 0 | 0 | web: `row labels: {"UNVERIFIED":151}`; native `{}` |
| **Total** | | **173** | **60** | **48** | **7** | 288 gate results |

FAIL = G01 12 + G02 12 + G04 8 + G07 4 + G08 12 + G14 8 + G19 4.
UNVERIFIED = 4 gates × 12 cells (G05, G15, G20, G21).
NA = G10 web ×4 + G11 en ×3.

## 2. Tally per cell

| Locale | Surface | PASS | FAIL | UNVERIFIED | NA | Failing gates |
|---|---|---:|---:|---:|---:|---|
| ar | web | 14 | 5 | 4 | 1 | G01, G02, G07, G08, G19 |
| ar | ios | 15 | 5 | 4 | 0 | G01, G02, G04, G08, G14 |
| ar | android | 15 | 5 | 4 | 0 | G01, G02, G04, G08, G14 |
| en | web | 13 | 5 | 4 | 2 | G01, G02, G07, G08, G19 |
| en | ios | 14 | 5 | 4 | 1 | G01, G02, G04, G08, G14 |
| en | android | 14 | 5 | 4 | 1 | G01, G02, G04, G08, G14 |
| fr | web | 14 | 5 | 4 | 1 | G01, G02, G07, G08, G19 |
| fr | ios | 15 | 5 | 4 | 0 | G01, G02, G04, G08, G14 |
| fr | android | 15 | 5 | 4 | 0 | G01, G02, G04, G08, G14 |
| es | web | 14 | 5 | 4 | 1 | G01, G02, G07, G08, G19 |
| es | ios | 15 | 5 | 4 | 0 | G01, G02, G04, G08, G14 |
| es | android | 15 | 5 | 4 | 0 | G01, G02, G04, G08, G14 |

Every cell fails 5 of 24 gates. 120 of the 173 PASSes are in the 8 empty native cells
(15 per cell, with no guides, no rows and no frames); the 4 web G09 passes are also on 0 frames.

## 3. What the bundle actually contains

- `inventory.json`: 151 tasks, all `AVAILABLE`, all `devices: ["web"]`, 77 featureIds,
  `appVersion: 1.0.0`. `derivedFrom: [{kind:"route-table", path:"Docs/guides/clinic/inventory/routes.json"}]` —
  that path does not exist in the worktree.
- `matrix.json`: 604 rows = 151 tasks × 4 locales, all web. Per locale 7 `AVAILABLE` + 144 `PLANNED_PRIVATE`.
  All 604 rows have `lastVerifiedResult: {result:"NOT_RUN", evidenceLabel:"UNVERIFIED"}`;
  0 rows have a screenshotId.
- `guides/`: 28 files = 7 guides × 4 locales (login, signup, pricing, switch, legal, forgot-password,
  reset-password). All are `MACHINE_DRAFT`. 15 visible steps across the 7 guides
  (forgot-password 3; the other six 2 each), 28 guides all schema-valid.
- No `screenshots/manifest.json`, no `screenshots/` images, no `approvals/` records.

## 4. Top remediation items (ranked)

1. **Capture evidence is entirely absent.** Add `screenshots/manifest.json` plus passing PNG frames.
   This is the direct cause of G08 FAIL 12/12, G07 FAIL on 4 web cells (15 missing images each = 60),
   and G19 FAIL on 4 web cells (15 missing `desktop`/`desktop-rtl` frames each = 60). It also removes
   vacuous G09/G18 (and native G10/G11) passes.
2. **Coverage is 0/604 web units.** All 604 rows are `NOT_RUN`/`UNVERIFIED`, and 576 of them are
   `PLANNED_PRIVATE` while the inventory marks all 151 tasks `AVAILABLE` (per locale: 144 vs 7).
   Reconcile inventory status with matrix rows, then record PASS verification for covered rows with
   guide, screenshots, checksums and valid evidence labels to clear G02 (151 problems per web cell)
   and coverage gate (604 missing).
3. **Native iOS/Android surfaces are unrepresented.** Inventory has only `devices: ["web"]`; matrix
   has only web rows; guides declare web only. Result: 8 native cells fail G02 (`denominator is 0 for
   this cell`), G04 (`no guides for this cell`), G14 (`no guides`), and G08 (no screenshots) — 32 of
   the 60 FAILs. Product spec requires web + native iOS/Android, so either produce native inventory
   tasks, guides and native capture evidence, or explicitly descope native with a recorded decision.
   Until then the 15 PASSes per native cell are vacuous.
4. **G01 fails 12/12 on provenance, not content.** `derivedFrom[0].path` is
   `Docs/guides/clinic/inventory/routes.json` (kind `route-table`), which matches the gate's
   `guides?/` heuristic and also does not exist in the repo. Move the source outside a `guides/`
   path or fix the heuristic, and rebuild provenance with an existing path + git sha.
5. **Supply the four optional inputs (48 UNVERIFIED).** `--registry` → G05, `--contexts` → G15,
   `--capture-config` → G20, `--routes` → G21. Each is UNVERIFIED in all 12 cells; under `--strict`
   these become 48 more failures (108 total).
6. **Human/release prerequisites (not gate FAILs today).** All 28 guides are `MACHINE_DRAFT`;
   G12 passes honesty only. Native-speaker review of ar/fr/es, human frame-vs-step checks and
   viewer accessibility tests remain manual per ACCEPTANCE.md. G22 informational: alias canonical
   terms absent from guides — en/fr/es `reschedule`, `issue-invoice`; ar also `cancel-appointment`,
   `receipt`, `add-patient`. G16's PASS covers only the reference filter self-test.
