# Enterprise depth — Laboratory (mandatory scenario §28)

**Updated:** 2026-12-14  
**Repo:** `mshall/kiorly-lab` branch `feat/enterprise-lab-depth`  
**Evidence label:** FIXTURE_TESTED (synthetic, flags OFF)

## Scenario

Rejected sample → linked replacement → preserve history → release report → corrected report with version history.

| Step | Requirement | Status | Evidence |
|------|-------------|--------|----------|
| 1 | Reject received specimen with reason; row stays REJECTED | FIXTURE_TESTED | `v5-reject-recollect.core.ts`, `v5-reject-recollect.node.test.ts` |
| 2 | Linked replacement specimen (`recollectOfId`) | FIXTURE_TESTED | same |
| 3 | Collect replacement; rejected history preserved | FIXTURE_TESTED | same |
| 4 | Analyse replacement → validate result → sign & release v1 | FIXTURE_TESTED | `v5-reject-report-lifecycle.core.ts` |
| 5 | Correct released result → sign & release v2; v1 retained | FIXTURE_TESTED | `v5-reject-report-lifecycle.node.test.ts` |
| 6 | End-to-end DB journey (home visit, correction links) | IMPLEMENTED_UNVERIFIED | `depth-k2-handoff-correction.e2e.test.ts` (not re-run this pass) |

## Maturity

| Slice | Level | Notes |
|-------|-------|-------|
| Pure §28 orchestrator | L3 | No Prisma wire; composes existing reject + report rules |
| API `/specimens` reject + recollection | L6 | Production paths in `specimens.service` / `recollections.service` |
| Report correction versions | L6 | `reports.service.ts` sign/release/supersede |

## Blockers

- Wire `runRejectToCorrectedReportScenario` into a single integration test on private Postgres (optional next slice).
- No clinical auto-verification thresholds enabled (founder rule).