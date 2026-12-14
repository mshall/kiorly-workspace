# 09 — Financial integrity report

**Programme:** Kiorly Enterprise Final Completion  
**Wave:** 1 (integrity) — reassessment R01–R04  
**Date:** 2026-12-14  
**Repo:** `kiorly-clinic` PR [#198](https://github.com/mshall/kiorly-clinic/pull/198) `fix/enterprise-financial-integrity-r01-r04`

## Scope

Order-independent patient money semantics: collections, refunds, invoice obligation, currency separation, conflict reconciliation.

## Maturity (honest)

| Capability | L-level | Evidence |
|---|---|---|
| Single money write path (`postRevenue`) | **L4** (enforced) | `revenue-single-path.node.test.ts` |
| Invoice outstanding (lines − payments) | **L3** | `pay-collections.ts` `outstandingMinor` |
| Order-independent recovery fold (R01) | **L2** **FIXTURE_TESTED** | `recoveryNetAndDue` + R01-* tests |
| Currency-aware aggregation (R02) | **L2** **FIXTURE_TESTED** | `monthlyImpactByCurrency`; mixed → no scalar |
| Obligation-only receivable (R03) | **L2** **FIXTURE_TESTED** | `obligationMinor` / void; potential≠due |
| Conflict reconciliation state (R04) | **L2** **FIXTURE_TESTED** | `summarizeRecovery` statuses |
| AWS TEST deployed verification | **UNVERIFIED** until #198 merges + Deploy | |

## Regressions proved (synthetic)

| ID | Scenario | Result |
|---|---|---|
| R01-ORDER-B | v2 then delayed v1 (500 invoice, 300→500 collected) | Collected 500, outstanding **0** (was 200) |
| R02 | EGP 300 + AED 200 | Separate totals; scalar helper throws |
| R03 | Potential/booking without obligation | Due **0** |
| R04 | Same eventId conflicting payloads | `CONFLICT_DETECTED`, confirmed excludes tx |

Local:

```bash
cd apps/api && node --import tsx --test \
  src/enterprise/financial-integrity-r01-r04.node.test.ts \
  src/ops-depth/recovery-queue.node.test.ts
```

## Data safety

No seed wipe, no production deploy. Additive pure-core + recovery dashboard read fields only.
