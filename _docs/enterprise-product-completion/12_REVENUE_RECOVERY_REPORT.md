# 12 — Revenue recovery report (Agent 2)

**Programme:** Kiorly Enterprise Product Completion  
**Wave:** 1 (integrity)  
**Date:** 2026-12-14  
**Repo:** `kiorly-clinic` branch `feat/enterprise-financial-ledger`

## Scope

V5/V6 ops-depth recovery: versioned `COMPLETE_SNAPSHOT` folding, idempotent `eventId`, refunds, outstanding balance due, Nest ingest + dashboard.

## Maturity (honest)

| Layer | L-level | Evidence |
|---|---|---|
| Pure fold / net / attribute | **L2** **FIXTURE_TESTED** | `recovery-queue.core.ts`, `recovery-queue.node.test.ts` |
| V5 queue ingest (kind per event) | **L2** | `revenue-recovery.core.ts` |
| Nest ingest + `OpsRecoveryOpportunity` | **L3** **BUILT** | `ops-depth-recovery.service.ts`; flag `clinic.ops_depth_v4` |
| Dashboard net recovered | **L3** **BUILT** | `GET .../recovery` (finance roles) |
| Contact workflows / campaigns | **L0** | Not started |
| DEPLOYED_TEST with flag ON | **UNVERIFIED** | Enablement NO-GO on pilot |

## Integrity rules (proved)

1. **300 collect + 100 refund → net 200** — any delivery order (`V6-008/009`).
2. **Duplicate `eventId`** — idempotent; conflicting payload → conflict, excluded from fold.
3. **Higher `eventVersion` wins** per `transactionId` (DB prior row + ingest).
4. **Invoice 500 → pay 300 → pay 200** — `balanceDueMinor` 200 then 0 on snapshots (`V6-011`).

Local command:

```bash
cd apps/api && node --import tsx --test \
  src/ops-depth/recovery-queue.node.test.ts \
  src/ops-depth/ops-depth-recovery-fold.node.test.ts \
  src/enterprise/financial-integrity.node.test.ts
```

## Gaps (next)

1. Auto-emit recovery snapshots from live `RevenueEntry` + receivables (read-only projector), not manual ingest JSON.
2. Reconciliation job: folded net vs dashboard `netRecoveredMinor` on synthetic TEST tenant.
3. Overlap guard with comms campaigns (programme item).
4. Cross-link outstanding_balance opportunities to patient invoice ids.

## Data safety

Additive schema already live (`OpsRecoveryOpportunity`). This wave adds **no migration**. No wipe of Dr Ahmed Shall data.