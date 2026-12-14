# 14 — Workforce management report (Agent 7)

**Programme:** Kiorly Enterprise Product Completion  
**Wave:** 1 (integrity + §13 / §30 nursing/home health)  
**Date:** 2026-12-14  
**Repo:** `kiorly-clinic` branch `feat/enterprise-nursing`

## Repo map (discovery)

| Area | Location | Notes |
|---|---|---|
| Nursing product | **Edition of Clinic** (`Organization.edition = NURSE`) | No separate nursing repo |
| Home visits | `kiorly-clinic` `apps/api/src/home-visits/` | Shared by Clinic + Nurse |
| Nurse edition API/UI | `apps/api/src/nurse/`, `apps/web/src/features/nurse/` | Care plans, visit plans, dispatch |
| HR / workforce | `apps/api/src/hr/` | Employee lifecycle, attendance, leave |
| Nurse workforce proposals | `apps/api/src/nurse/nurse-workforce.*` | Replacement + payroll **draft** (flags OFF) |
| Shared engines | `kiorex-v2` `platform/engines/workforce-plan.ts` | via `@kiorly/engines` |
| Staff mobile field | `packages/field-visit` (Clinic monorepo) | Visit state machine; no continuous GPS tracking |

**Not in scope:** statutory payroll filing, invasive location tracking, Control Center, AI dispatch.

## Maturity (honest)

| Capability | L-level | Evidence |
|---|---|---|
| Recurring home visits (visit plans) | **L4** | `visit-plans.integration.test.ts`, `k1-nursing-day.integration.test.ts` |
| Dispatch reassignment | **L4** | `k1-nursing-day.integration.test.ts`, `v5-reassignment.node.test.ts` |
| Enterprise §30.1 mandatory scenario | **L2** **FIXTURE_TESTED** | `enterprise-nursing-mandatory-scenario.integration.test.ts` |
| Visit bill (service + travel lines, one total) | **L2** **FIXTURE_TESTED** | `nursing-visit-billing.core.ts` + node tests |
| HR leave → workforce planning hook | **L2** **FIXTURE_TESTED** | `workforce-leave-days.ts` wired in `NurseWorkforceService` |
| Licence expiry notices (CM08) | **L3** | `licence-expiry.service.ts` (flag `clinic.credential_expiry_v2` OFF) |
| Replacement suggestions API | **L2** | Flag `nurse.replacement_suggestions` launch-locked OFF |
| Payroll draft API | **L1** | Flag `nurse.payroll_draft` OFF; not statutory payroll |
| AWS TEST / DEPLOYED_TEST | **UNVERIFIED** | Not run this wave |

## §30.1 mandatory scenario (synthetic)

| ID | Step | Result |
|---|---|---|
| ENT-NU-SCENARIO-001 | Recurring plan → assign → HR leave + busy primary → reassign → complete → family update → one `postRevenue` → travel reconcile | **PASS** (local integration) |

Local commands:

```bash
cd apps/api && node --import tsx --test src/enterprise/nursing-visit-billing.node.test.ts src/enterprise/workforce-availability.node.test.ts
cd apps/api && node --import tsx --test --test-concurrency=1 src/enterprise/enterprise-nursing-mandatory-scenario.integration.test.ts
```

## §13 workforce gaps (next)

1. Wire `licenseBlocksAssignment` into dispatch assign path (read-only warn today via `LicenceExpiryService.signingWarnings`).
2. Attendance clock events → capacity dashboard (§13.3); no auto discipline from metrics.
3. Multi-branch shared staff availability (engine only; UI UNVERIFIED).
4. DEPLOYED_TEST on synthetic Nurse agency tenant (Agent 10).

## Data safety

Additive code only; no seed/migration changes in this delivery. Dr Ahmed Shall live org untouched. No production deploy claimed.