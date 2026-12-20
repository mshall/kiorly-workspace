# DS-5b — raw R1–R6 verification on marketplace main `4e207ce9` (read-only)

Lane DS-5 (DeepSeek), 2026-12-20. Read-only: no code, scanner or baseline edited.
Method: fresh worktree at marketplace `origin/main 4e207ce9`; ran `npm run boundaries:metrics -w apps/api` (= `node scripts/module-dependency-map.mjs --metrics`) and `cd apps/api && node scripts/lint-boundaries.mjs`.

## Raw metrics (MEASURED 12:47Z)
| Rule | Count |
|---|---|
| R1 marketplace↔provider direct import files | **2** |
| R2 cross-owner table access files | **2** |
| R3 shared imports zone files | **0** |
| R4 shared touches zone table files | **0** |
| R5 undeclared contested tables | **0** |
| R6 unclassified modules | **0** |

- marketplace↔provider module pairs **1**; models 589, declared owner 61, touched by both zones 16; modules MARKETPLACE 39 / PROVIDER 36 / SHARED 43 / UNCLASSIFIED 0; LOC 61,110 / 35,205 / 109,765.
- `lint-boundaries.mjs`: `boundaries: 4 known violations in baseline scope, 0 new (0 failing)`.
- `boundaries/baseline.json`: `counts {}`, `violations []` (0 entries — the old baseline was emptied by #440).
- `boundaries/baseline-inflight.json`: 5 entries; 4 match the current scan exactly, 1 is stale (below).

## The 4 current findings = the historic Lab/Dental entries (in baseline-inflight only)
| Key | Verified in source |
|---|---|
| `R1\|provider-site-lab/marketplace-lab-backend.ts\|records` | `marketplace-lab-backend.ts:6` imports `RecordsService` from `../records/records-public`; uses it at :97 |
| `R1\|provider-site-lab/provider-site-lab.module.ts\|records` | `provider-site-lab.module.ts:11` imports `RecordsModule, RecordsService` from `../records/records-public` |
| `R2\|provider-site-dental/marketplace-dental-backend.ts\|Review` | `marketplace-dental-backend.ts:41` `db.review.findMany(...)` |
| `R2\|provider-site-lab/marketplace-lab-backend.ts\|SharedRecord` | `db.sharedRecord.findUnique/findMany` at :98, :108, :139 |

These are the historic Lab/records, Lab/SharedRecord and Dental/Review findings; still present on main 4e207ce9, covered only by `baseline-inflight.json` (no new violations).

## Stale in-flight entry (recommend deleting)
`R4|address/address.service.ts|PatientAddress` — **not** in the current scan (`current.size = 4`, raw R4 = 0); the R4 entry is fixed and should be deleted from `baseline-inflight.json` so the inflight file only lists still-existing lane findings. (`--update-baseline` rewrites baseline.json, not the inflight file → manual deletion.)

## Conclusion
Raw R1–R6 on 4e207ce9 = **R1 2, R2 2, R3 0, R4 0, R5 0, R6 0**; 0 new failures; the only remaining findings are the 4 inflight Provider-site entries above. No R3–R6 violation found by the canonical scanner; no scanner/baseline weakened.
