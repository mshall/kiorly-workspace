# V5 closure: journey-to-test matrix (Clinic stream, 15 Dec 2026)

Evidence labels only. A label is stated only where a command ran and returned the result shown. Synthetic data only, AI excluded, all flags at their committed defaults (the L2 tests set none), no deploy by this stream.

**Scope note.** The programme brief says "28 journeys" but no document in either repo enumerates 28. The executable journey surface in the Clinic repo is J01.01-J01.21 (21 steps, `scripts/j01/journey.sh`), the companion journeys J02-J10 (28 steps after this PR adds J04.07, `scripts/j01/companion-journeys.sh` + `scripts/j01/j01-l2.sh`) and the E01-E20 acceptance matrix (`scripts/j01/e01-e20-matrix.sh`). All are tabulated. If the 28 are a different list, supply it and map it here.

**Runs.** Clinic repo `mshall/kiorly-clinic`, branch `test/v5-closure-journeys` (PR #230) on tip `d687ee84` + this PR, run 2026-12-15 22:15-22:16 UTC from `/Users/shall/Documents/Peraonal/Work/kx-depth/v5c-clinic`. Hosted target: `https://clinics.test.kiorly.com` and `https://test.kiorly.com` (kx-test), anonymous GET probes only. Raw rows: `evidence/*.steps.jsonl`.

How to run (from the Clinic repo root, `npm ci` then `DATABASE_URL=postgresql://x:x@localhost:5432/x npm run -w apps/api prisma:generate` once):

| What | Command |
|---|---|
| J01 L2 fixtures (18 records) | `bash scripts/j01/j01-l2.sh` |
| J01.01-21 hosted (kx-test, no credentials: public probes + BLOCKED) | `bash scripts/j01/journey.sh` |
| J02-J10 | `bash scripts/j01/companion-journeys.sh` |
| E01-E20 | `bash scripts/j01/e01-e20-matrix.sh` |
| Runner semantics (fixtures) | `bash scripts/j01/l2-runner-fixtures.sh` |
| Any single test | `cd apps/api && node --import tsx --test <file>` |

## J01.01-J01.21

Columns: hosted = result of `journey.sh` against kx-test; labels earned = FIXTURE_TESTED when the `j01-l2.sh` record for that step is PASS, DEPLOYED_TEST when a hosted check on kx-test passed. Every J01 step now has an executable test or a hosted probe; steps 02 and 03 are marketplace-owned and have only the hosted probe.

| Journey | Title | Test file(s) | Hosted (kx-test, 15 Dec 22:15Z) | Labels earned | Blocker (BLOCKED reason) |
|---|---|---|---|---|---|
| J01.01 | Passport identity present | `src/auth/kiorly-bearer.node.test.ts`<br>`src/auth/kiorly-oidc-config.node.test.ts` | BLOCKED | FIXTURE_TESTED | J01_PASSPORT_TOKEN unset; staff clinic login is not Passport patient identity |
| J01.02 | Market notice, EG PRELAUNCH booking closed | hosted probe only (marketplace-owned; no Clinic test) | PASS | DEPLOYED_TEST |  |
| J01.03 | Paediatrics Maadi search AR+EN | hosted probe only (marketplace-owned; no Clinic test) | PASS | DEPLOYED_TEST |  |
| J01.04 | Slot query | `src/scheduling/kx03-slot-engine.node.test.ts`<br>`src/scheduling/fs01-scheduling.node.test.ts` | BLOCKED | FIXTURE_TESTED | public EG bookingOpen=false; set J01_SYNTHETIC_MARKET_LIVE=1 and J01_SYNTHETIC_PROVIDER_ID for scoped live-market slot proof (never open public booking) |
| J01.05 | Clinic slot hold | `src/appointments/provisional-booking.node.test.ts`<br>`src/common/optimistic-concurrency.node.test.ts` | BLOCKED | FIXTURE_TESTED | requires J01_SYNTHETIC_MARKET_LIVE=1 + J01_SYNTHETIC_PROVIDER_ID + J01_PASSPORT_TOKEN; public EG must stay closed |
| J01.06 | Marketplace booking | `src/marketplace/kx06-booking-policy.node.test.ts`<br>`src/appointments/cr02-booking-attribution.node.test.ts` | BLOCKED | FIXTURE_TESTED | requires scoped synthetic live market + Passport token; refusing to open public EG booking |
| J01.07 | Clinic Appointment SoT | `src/appointments/cr02-booking-attribution.node.test.ts` | BLOCKED | FIXTURE_TESTED | no synthetic credentials (SMOKE_LOGIN_* / CLINIC_E2E_*) or login failed |
| J01.08 | Reception list after reload (API) | `src/marketplace/j01-reception-browser-scope.node.test.ts` | BLOCKED | FIXTURE_TESTED | no synthetic credentials (SMOKE_LOGIN_* / CLINIC_E2E_*) or login failed |
| J01.09 | Reception UI after reload (browser) | `src/marketplace/j01-reception-browser-scope.node.test.ts`<br>apps/web/e2e/qa01-golden-flow.spec.ts (Playwright, local only) | BLOCKED | FIXTURE_TESTED | apps/web Playwright specs refuse non-localhost hosts and use demo-seed logins; no TEST browser driver. Local-only evidence: 'j01-aws-test-plan.sh playwright-local' (labelled LOCAL, not AWS TEST) |
| J01.10 | Confirm | `src/common/e44-state-machines.node.test.ts` | BLOCKED | FIXTURE_TESTED | no synthetic credentials (SMOKE_LOGIN_* / CLINIC_E2E_*) or login failed |
| J01.11 | Check-in | `src/front-desk/check-in-idempotent.node.test.ts` | BLOCKED | FIXTURE_TESTED | no synthetic credentials (SMOKE_LOGIN_* / CLINIC_E2E_*) or login failed |
| J01.12 | Encounter opened | `src/front-desk/appointment-check-in-revert.node.test.ts`<br>`src/encounters/cl05-encounter-lock.node.test.ts` | BLOCKED | FIXTURE_TESTED | depends on J01.11 check-in succeeding in this run |
| J01.13 | Payment (cash) | `src/billing/mn06-split-payments.node.test.ts` | BLOCKED | FIXTURE_TESTED | no synthetic credentials (SMOKE_LOGIN_* / CLINIC_E2E_*) or login failed |
| J01.14 | Receipt | `src/billing-platform/ux04-thermal-print.node.test.ts` | BLOCKED | FIXTURE_TESTED | no synthetic credentials (SMOKE_LOGIN_* / CLINIC_E2E_*) or login failed |
| J01.15 | Consent grant | `src/compliance/sc03-consent-policy.node.test.ts` | BLOCKED | FIXTURE_TESTED | no synthetic credentials (SMOKE_LOGIN_* / CLINIC_E2E_*) or login failed |
| J01.16 | Access revoke | `src/marketplace/kx11-record-share.node.test.ts` | BLOCKED | FIXTURE_TESTED | no synthetic credentials (SMOKE_LOGIN_* / CLINIC_E2E_*) or login failed |
| J01.17 | Waitlist single winner | `src/messaging/fs03-waitlist-autofill.node.test.ts`<br>`src/ops-depth/waitlist-recovery.node.test.ts` | BLOCKED | FIXTURE_TESTED | no synthetic credentials (SMOKE_LOGIN_* / CLINIC_E2E_*) or login failed |
| J01.18 | Pharmacy connected slice | `src/ops-depth/pharmacy-dispense.node.test.ts` | PASS | FIXTURE_TESTED, DEPLOYED_TEST (readiness probe only) |  |
| J01.19 | Lab connected slice | `src/ops-depth/lab-report-versions.node.test.ts` | PASS | FIXTURE_TESTED, DEPLOYED_TEST (readiness probe only) |  |
| J01.20 | Radiology connected slice | `src/ops-depth/radiology-resource-lock.node.test.ts` | PASS | FIXTURE_TESTED, DEPLOYED_TEST (readiness probe only) |  |
| J01.21 | Dental connected slice | `src/dental/staged-balance.node.test.ts` | PASS | FIXTURE_TESTED, DEPLOYED_TEST (readiness probe only) |  |

J01.02 and J01.03 are the only J01 steps with DEPLOYED_TEST: public GET probes against kx-test returned the PRELAUNCH contract (bookingOpen=false) in both languages. J01.18-J01.21 hosted PASS is a readiness probe (HTTP 200) plus the L2 fixture; it is not a connected-slice proof and the staff/token end-to-end stays BLOCKED.
J01.01, J01.04-J01.17 hosted are BLOCKED, not skipped: see the blocker column (no synthetic owner password in the repo seed/fixture files: `kx-e2e-org.seed.ts` takes the password from the seed-Lambda payload held in AWS Secrets Manager; no Passport token; no isolated bookable synthetic market; no allowed-host browser driver). Public EG booking was not opened.

## J02-J10 companion journeys

| Journey | Test file(s) | Companion run (L2) | j01-l2 | Labels | Note |
|---|---|---|---|---|---|
| J02.01 | `src/enterprise/workforce-availability.node.test.ts`<br>`src/nurse/nurse-workforce.logic.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J02.02 | `src/enterprise/nursing-visit-billing.node.test.ts`<br>`src/patient-identity/family-delegation.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J02.03 | `src/enterprise/nursing-agency-quote.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J02.04 | `src/dental/staged-balance.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J03.01 | `src/enterprise-org/refund-policy.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J03.02 | `src/enterprise/maker-checker.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J03.03 | `src/enterprise-org/enterprise-org.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J04.01 | `src/ops-depth/daily-close.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J04.02 | `src/enterprise/practitioner-compensation.node.test.ts`<br>`src/kiorly/commission-decision.node.test.ts`<br>`src/business-growth/channels/commission-milestones.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J04.03 | `src/ops-depth/exceptions-inbox.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J04.04 | `src/ops-depth/lab-report-versions.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J04.05 | `src/ops-depth/radiology-resource-lock.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J04.06 | `src/ops-depth/standalone-resilience.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J04.07 | src/enterprise/v5-money-closure.node.test.ts (new)<br>`src/enterprise/overpayment.node.test.ts`<br>`src/enterprise/financial-integrity-r01-r04.node.test.ts`<br>`src/ops-depth/daily-close.node.test.ts` | see j01-l2 | PASS | FIXTURE_TESTED |  |
| J05.01 | `src/signup/on01-signup.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J05.02 | `src/onboarding/on04-onboarding.node.test.ts`<br>`src/enterprise/maker-checker.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J05.03 | `src/subscriptions/cr01-trial.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J06.01 | `src/migration-hub/cutover/cutover-checklist.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J06.02 | `src/migration-hub/cutover/rollback-plan.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J07.01 | `src/ops-depth/pos-device-picker.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J07.02 | `src/ops-depth/pharmacy-dispense.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J07.03 | none (hardware / restore environment) | BLOCKED | - | BLOCKED | simulator ≠ hardware proof (BLOCKED until device lab) |
| J08.01 | `src/feature-flags/unmanaged-default-on.node.test.ts` | PASS | - | FIXTURE_TESTED |  |
| J08.02 | `src/feature-flags/ff-admin-toggle.node.test.ts`<br>`src/feature-flags/ff02-resolution.node.test.ts` | BLOCKED | PASS | FIXTURE_TESTED | needs Control Center admin credentials + effective-state export |
| J09.01 | `scripts/egypt-market-scan.sh` | PASS | - | FIXTURE_TESTED |  |
| J09.02 | `src/plans/price-approval.node.test.ts` | BLOCKED | PASS | FIXTURE_TESTED | Ops maker-checker publish required |
| J10.01 | none (hardware / restore environment) | BLOCKED | - | BLOCKED | BLOCKED: isolated restore environment + backup credentials |
| J10.02 | `src/migration-hub/cutover/rollback-plan.node.test.ts` | PASS | - | FIXTURE_TESTED |  |

All J02-J10 L2 PASS rows are FIXTURE_TESTED only. None is DEPLOYED_TEST: their hosted counterparts need credentials or an environment that is not provisioned. J07.03 (physical terminal), J10.01 (isolated restore drill), and J09.02 / J08.02 on the TEST host (Ops / Control Center credentials) stay BLOCKED; J08.02 and J09.02 additionally have a FIXTURE_TESTED L2 record from `j01-l2.sh`.

## E01-E20

| ID | `e01-e20-matrix.sh` | Detail | Hosted counterpart |
|---|---|---|---|
| E01 | BLOCKED | isolated bookable synthetic tenant/market not provisioned: set J01_E01_SYNTHETIC_MARKET | - |
| E02 | PASS | Reschedule + patient notify L2 (L2 fixture, 5 tests; not hosted proof) [src/appointments/reschedule-guard-env.node.test.ts src/messaging/out | BLOCKED |
| E03 | PASS | Cancel prepaid + refund L2 (L2 fixture, 5 tests; not hosted proof) [src/enterprise-org/refund-policy.node.test.ts] | BLOCKED |
| E04 | PASS | eRx -> pharmacy fulfil L2 (L2 fixture, 19 tests; not hosted proof) [src/clinical/e16-erx-claims.node.test.ts src/clinical/erx-policy.node.te | BLOCKED |
| E05 | PASS | Pharmacy FEFO / dispense L2 (L2 fixture, 3 tests; not hosted proof) [src/ops-depth/pharmacy-dispense.node.test.ts] | - |
| E06 | PASS | Lab report lineage L2 (L2 fixture, 1 tests; not hosted proof) [src/ops-depth/lab-report-versions.node.test.ts] | - |
| E07 | PASS | Radiology room race L2 (L2 fixture, 2 tests; not hosted proof) [src/ops-depth/radiology-resource-lock.node.test.ts] | - |
| E08 | PASS | Dental staged balance L2 (L2 fixture, 2 tests; not hosted proof) [src/dental/staged-balance.node.test.ts] | - |
| E09 | PASS | Nursing workforce L2 (L2 fixture, 9 tests; not hosted proof) [src/enterprise/workforce-availability.node.test.ts src/nurse/nurse-workforce.l | - |
| E10 | PASS | Onboarding FSM L2 (L2 fixture, 3 tests; not hosted proof) [src/onboarding/on04-onboarding.node.test.ts] | - |
| E11 | PASS | Trial/renewal L2 (L2 fixture, 3 tests; not hosted proof) [src/subscriptions/cr01-trial.node.test.ts] | - |
| E12 | PASS | Price publish approval L2 (L2 fixture, 3 tests; not hosted proof) [src/plans/price-approval.node.test.ts] | BLOCKED |
| E13 | PASS | Staff role/revoke L2 (L2 fixture, 6 tests; not hosted proof) [src/common/rbac-role-check.node.test.ts src/admin/admin-user-role-reset.node.t | BLOCKED |
| E14 | PASS | Family grant/revoke L2 (L2 fixture, 3 tests; not hosted proof) [src/patient-identity/family-delegation.node.test.ts] | - |
| E15 | PASS | Notification fail/retry L2 (L2 fixture, 5 tests; not hosted proof) [src/messaging/outbox-delivery.node.test.ts src/messaging/outbox-lag.node | BLOCKED |
| E16 | PASS | POS device picker L2 (hardware BLOCKED) (L2 fixture, 13 tests; not hosted proof) [src/ops-depth/pos-device-picker.node.test.ts] | - |
| E17 | PASS | Concurrent slot / optimistic concurrency L2 (L2 fixture, 5 tests; not hosted proof) [src/common/optimistic-concurrency.node.test.ts src/sche | BLOCKED |
| E18 | PASS | Financial integrity V4-P0-FIN (L2 fixture, 27 tests; not hosted proof) [src/enterprise/financial-integrity-r01-r04.node.test.ts] | - |
| E19 | PASS | Standalone resilience L2 (L2 fixture, 3 tests; not hosted proof) [src/ops-depth/standalone-resilience.node.test.ts] | - |
| E20 | PASS | Daily close L2 (L2 fixture, 14 tests; not hosted proof) [src/ops-depth/daily-close.node.test.ts] | - |

E01.public-closed is a DEPLOYED_TEST probe (kx-test public EG decision is PRELAUNCH, bookingOpen=false). E01 itself is BLOCKED: no isolated bookable synthetic market (`J01_E01_SYNTHETIC_MARKET`). E02, E03, E04, E12, E13, E15, E17 `.hosted` are BLOCKED (credentialed driver). All other E rows are FIXTURE_TESTED.

## Totals (this run)

See `SUMMARY.md`.
