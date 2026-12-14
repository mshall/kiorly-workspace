# 09 — Financial integrity report (Agent 2)

**Programme:** Kiorly Enterprise Product Completion  
**Wave:** 1 (integrity)  
**Date:** 2026-12-14  
**Repo:** `kiorly-clinic` branch `feat/enterprise-financial-ledger`

## Scope

Order-independent patient money semantics: collections, refunds, invoice settlement, alignment with `postRevenue` read paths and Pay collections outstanding rules.

## Maturity (honest)

| Capability | L-level | Evidence |
|---|---|---|
| Single money write path (`postRevenue`) | **L4** (enforced) | `revenue-single-path.node.test.ts`; no alternate `RevenueEntry` writers in CI |
| Daily-close ledger figures | **L3** | `daily-close.core.ts` + adapter tests |
| Invoice outstanding (lines − payments) | **L3** | `pay-collections.ts` `outstandingMinor`; integration tests |
| Enterprise integrity façade (pure) | **L2** **FIXTURE_TESTED** | `enterprise/financial-integrity.core.ts` + `financial-integrity.node.test.ts` |
| End-to-end invoice 500 / 300 / 200 on AWS TEST | **UNVERIFIED** | No DEPLOYED_TEST run this wave |

## Fixtures proved (synthetic)

| ID | Scenario | Result |
|---|---|---|
| ENT-FIN-001 | Collected 300 + refund 100 | Net **200** EGP minor units; order of snapshot delivery irrelevant |
| ENT-FIN-002 | Invoice **500**, payments **300 + 200** | Outstanding **0**; chunk order irrelevant |
| ENT-FIN-003 | Invoice **500**, payment **300** | Outstanding **200** until second payment |

Local command:

```bash
cd apps/api && node --import tsx --test src/enterprise/financial-integrity.node.test.ts
```

## Gaps (next)

1. Wire enterprise integrity helpers into finance ops UI (read-only badges), not new write paths.
2. Property-based permutations for split-payment groups in `revenue-ledger.adapter` (J01 money).
3. DEPLOYED_TEST receipt on synthetic tenant with `clinic.ops_depth_v4` ON (Agent 10 / E2E).

## Data safety

No seed, migration, or production deploy in this delivery. Dr Ahmed Shall live org untouched.