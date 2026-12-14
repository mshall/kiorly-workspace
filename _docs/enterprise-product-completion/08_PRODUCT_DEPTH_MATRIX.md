# 08 — Product depth matrix (Clinic + Dental excerpts)

| Area | Capability | Maturity | Evidence |
|---|---|---|---|
| Clinic | Migration Center patient CSV preview/dry-run | L3 | Nest + pure core FIXTURE_TESTED |
| Clinic | Migration Center patient CSV **commit → Patient rows** | L3 | `OpsMigrationPatient` + integration test |
| Clinic | Opening-balance column integrity on patient CSV | L2 | V6 money rules when column present |
| Clinic | Ops depth flag on synthetic TEST only | L3 | `kx-e2e-org.seed` + `synthetic-test-tenant.ts` |
| Clinic | Waitlist recovery (no-show → offer → visit, revenue once) | L2 | `waitlist-recovery.core.ts` FIXTURE_TESTED |
| Clinic | Finance daily close / recovery ingest (existing) | L3 | Prior V4/V6 ship |
| Dental | Three-stage treatment plan + clinical acceptance | L3 | `treatment-plan.ts` + domain tests |
| Dental | Partial payment / billed line lock on re-quote | L3 | `quotation.ts` + `quotation-locked.test.ts` |
| Dental | Lab delay / overdue worklist | L3 | `lab-work-orders.ts` + K1 e2e |
| Dental | Plan version preserve (`supersedes`, `acceptedDigest`) | L3 | `v5-staged-plan.test.ts`, K1 quotation e2e |
| Dental | Patient-visible remaining stages | L3 | `patient-profile.ts` + K1 e2e |

**Gaps (honest):** Clinic opening-balance **ledger** posting; waitlist autofill HTTP/UI on TEST; J01 01–21 DEPLOYED_TEST (Agent 10).