# V5 closure: operations evidence matrix (criteria 5 to 11)

Captured 2026-12-15 22:00 to 2026-12-16 UTC. Scope: kx-test and read-only probes of the live pilot, synthetic data only. Labels: BUILT, FIXTURE_TESTED, LOCAL_VERIFIED, DEPLOYED_TEST, UNVERIFIED, BLOCKED. No deploy, no `tofu apply`, no AWS command and no write to any hosted environment was run for this file. Legacy flag keys are written with the placeholder `<legacy>` as prefix.

| # | Criterion | Label | One line | Founder needed |
|---|---|---|---|---|
| 5 | Six catalogs have commercial configurations | PARTIAL (Clinic DEPLOYED_TEST priced; 5 gaps drafted) | Pharmacy and Lab plans exist without prices; Dental and Radiology editions exist but are absent from the public plans; the staff app has no plan of its own | Amounts, approvals (all NEEDS_FOUNDER) |
| 6 | Provider registration and documentation workflows | FIXTURE_TESTED (local) / UNVERIFIED (hosted) | 26 of 26 onboarding unit tests pass; hosted authenticated flow not run | Approve use of the ops sign-in secrets for the hosted suite |
| 7 | Keycloak demonstrated (TEST only) | LOCAL_VERIFIED (isolated) / BLOCKED (hosted) | PR 64 is merged; Cognito stays default, cutover OFF | Any production conversion decision |
| 8 | Effective flags verified | DEPLOYED_TEST (partial) / BLOCKED (pilot) | 102 public flags read on kx-test, 7 mismatches against the registry; pilot flags need a sign-in | Review 7 mismatches; give a read-only pilot token or confirm the BLOCKED |
| 9 | Deployed revisions traceable | PARTIAL | Revision per environment recorded below; four hosts expose no build stamp | Authorize a workflow edit (cannot be merged with the agent token) |
| 10 | Backup restoration demonstrated | UNVERIFIED / BLOCKED | No restore-drill workflow exists; Clinic dry-run is paperwork only | Run or authorize the Frankfurt drill (NH-018) |
| 11 | Critical defects in pilot scope | see section 11 | 0 open GitHub issues; 2 red main checks | Owners to triage |

## 5. Commercial catalogs

Source of truth by design: editions are code (commerce kernel PlanCatalog), prices are data (PlanPrice rows, maker/checker). Evidence: `curl https://test.kiorly.com/api/v1/public/plans` returned HTTP 200, contract `kiorly.public-plans.v1`, market EG, EGP, catalogRevision 81d85e7930c4957f. Counted from the response:

| Catalog | Plans found | Prices | Source | Label |
|---|---|---|---|---|
| Clinic and Nurse | Solo (lite), Team (pro), Center (clinic), Enterprise (quote only) | Solo 699 monthly / 6,990 annual; Team 1,599 monthly; Center 2,999 monthly; Enterprise quote | Clinic Plan and PlanPrice tables | DEPLOYED_TEST; production amounts NEEDS_FOUNDER |
| Pharmacy | Lite, Pro, Chain | none (TO_BE_ANNOUNCED) | edition matrix in code, PlanPrice empty | DEPLOYED_TEST (plans); prices MISSING |
| Lab | Lite, Pro, Chain | none (TO_BE_ANNOUNCED) | edition matrix in code | DEPLOYED_TEST (plans); prices MISSING |
| Dental | LITE, DENTAL_PRO | none | dentalCatalog in Dental subscription code; signed plans admin routes (R10-15) | BUILT; not in public plans |
| Radiology | LITE, RADIOLOGY_PRO | none | radiologyCatalog in Radiology subscription code | BUILT; not in public plans |
| Staff app / business | no plan | none | entitlement `mobile_staff_app` of Clinic plans | NO_SEPARATE_PLAN |

Draft for the missing configurations: `_docs/v5-closure/commercial-catalog-drafts.json` (data only, nothing reads it, enabled false, approved NEEDS_FOUNDER on every entry). Amounts are null on purpose: the Dental code states prices are not invented, and the benchmark has no first-party price source.

## 6. Provider registration and documentation

| Check | Command and result | Label |
|---|---|---|
| Clinic onboarding unit tests | `node --import tsx --test src/onboarding/{on04-onboarding,onboarding-plan,provider-onboarding-modes,provider-policy}.node.test.ts` in the Clinic checkout: 26 pass, 0 fail. Note: that checkout carries uncommitted changes of another session | FIXTURE_TESTED |
| Hosted public site test | `npx playwright test -c e2e/kx-test 10-site-leads -g "public form configuration"`: 1 passed. Same file, test "single-page Kiorly experience": FAILED, locator `[data-join]` not found on the new site (the spec predates the V3 site; spec drift, not triaged) | DEPLOYED_TEST (1 pass) / FAIL (1) |
| Hosted join request, draft, credentialing (specs 10b, 10c, 18, 19) | Not run: they need ops and super-admin sessions whose TOTP secrets and one-time codes come from AWS Secrets Manager and SSM. I did not use AWS access | UNVERIFIED |
| Capability status | `_docs/final-closure-2026-12-09/PROVIDER_ONBOARDING_QUALIFICATION.md` (9 Dec): Lab, Dental, Radiology have no self-serve sign-up; provisioning port is a mock | BUILT / PARTIAL |

## 7. Keycloak (TEST only)

State: `mshall/kiorly-account` PR 64 (self-hosted Keycloak packaging, cutover OFF) is MERGED (2026-12-14, merge commit 2ad7f5ca). Account main tip d1a81a99. Nothing was merged or converted by this work.

- `npm run test:identity` in a clean checkout of main: 29 pass, 0 fail. It includes "Cognito default / Keycloak cutover OFF" and the placement refusal rules. LOCAL_VERIFIED.
- Keycloak phone OTP bridge: `vitest run` on the three phone-OTP test files: 3 files, 30 tests passed. FIXTURE_TESTED.
- Realm config as code: `identity/keycloak/realms/kiorly-{consumer,privileged,workforce}.json`, `identity/keycloak-isolated/realm-kiorly-qualification.json`, compose files, a committed isolated run record `identity/keycloak/evidence/k04-phone-otp-isolated.LOCAL_ISOLATED_RUN.json`. BUILT.
- `Docs/KEYCLOAK_ACCEPTANCE.json` is a historical snapshot: 5 PASS, 13 NOT RUN, 2 BLOCKED (K19 no TEST Keycloak release deployed, K20 ops evidence). I did not start Docker or a Keycloak.
- Needs the founder: any production identity conversion (earlier ruling: none); deploying a TEST Keycloak release (K19).

## 8. Effective feature flags

Read-only method: `GET https://test.kiorly.com/api/v1/flags/effective?market=EG` (public, no credentials). The authenticated admin list used by `scripts/flags/test-env-flags.mjs` needs a super-admin token with fresh MFA, so it was not run.

Result on kx-test: market EG, version 1, 102 flags, 39 enabled. Compared with the 275 registry rows of `_docs/flags/FLAG_INVENTORY.json` (testEnv column): 72 match, 7 mismatch, 23 are live but not in the inventory.

| Mismatch | Inventory says | Live | Note |
|---|---|---|---|
| `<legacy>.pay_deposits` | KEEP_OFF (money path) | ON | providers are mock in test; confirm intended |
| `<legacy>.whatsapp_booking` | KEEP_OFF | ON | same |
| `growth.integrations.whatsappcloud` | KEEP_OFF | ON | same |
| `<legacy>.category.nursing` | ON | OFF | |
| `<legacy>.visit_tracking` | ON | OFF | |
| `growth.experiments` | ON | OFF | |
| `growth.referral_fraud_enforce` | ON | OFF | |

Live but not in the inventory (23): `<legacy>.` workflow_automation, diagnostic_wallet, lab_compare, lab_orders, lab_order_intake, radiology_bookings, wallet_ocr, onboarding_kpis, provider_success, provider_success_nudges, provider_ops_center, provider_provisioning, enterprise_onboarding, resolution_center, patient_care_hub, continuity, identity_relationships, revenue_assurance, revenue_advisor_ai, professional_workspace, professional_profiles, professional_calendar, plus `growth.cross_product`. The inventory was generated 12 Dec and is stale. Not read: per-product snapshots (HMAC), org-scope values. Label: DEPLOYED_TEST (public subset only).

Live pilot: the Clinic flag route `GET /api/v1/feature-flags/effective` answered HTTP 401 without a token. I used no credentials. BLOCKED. Needed from the founder: a read-only pilot token, or the founder reads the Clinic admin flag panel.

## 9. Deployed revisions

Method: `gh run list -R mshall/<repo> --branch main` (Deploy workflows) and `GET /build-id.json` on each web host (value is the git sha of the bundle).

| Repo | Main tip | Last successful deploy (headSha, run id) | Environment | Build stamp seen |
|---|---|---|---|---|
| kiorly-clinic | d687ee84 | d687ee84, 49630787494 (Deploy to AWS, 2026-12-15 19:43Z) | live pilot and kx-test clinics host | `build-id.json` = d687ee84 on both the pilot CloudFront host and clinics.test (same value) |
| kiorly-pharmacy | 47e881c8 | 47e881c8, 49467975833 | kx-test | pharmacies.test = 47e881c8 |
| kiorly-lab | 7209a543 | 7209a543, 49467937813 | kx-test | labs.test = 7209a543 |
| kiorly-radiology | 36657981 | 36657981, 49467441163 | kx-test | none |
| kiorly-dental | 339f3f27 | f90f263a, 49427380779 (tip 339f3f27 deploy skipped; its CI is red) | kx-test | none |
| kiorly-account | d1a81a99 | d1a81a99, 49627365762 | kx-test | none (passport and business hosts) |
| kiorly-marketplace | 23c386e2 | 23c386e2, 49656573050 | kx-test | test and admin hosts = 23c386e2 |
| kiorly-workspace | 21f8bd83 | not deployed (docs, e2e, reusable release workflow) | none | n/a |
| libraries (contracts, engines, pay, identity) | per repo | packaged as vendored tarballs, no deployment | none | n/a |
| staff app, business mobile | per repo | no store release recorded | none | n/a |

Gaps: no `/version` or build-info API route exists on any service (`/api/v1/version` answered 404 on the marketplace host); Radiology, Dental, Passport and Business hosts expose no stamp. Image tags are the 8-character sha (pharmacy deploy workflow builds `pharmacy-api:<short sha>`), so ECR and run data give traceability inside AWS only. The Clinic live pilot cannot be separated from kx-test by this stamp because both serve the same bundle. I did not add stamps: the fix needs the sha passed as a build argument in each deploy workflow, and workflow-file changes cannot be merged with this token. Proposed change (additive): copy the `build-id.json` plugin of the Clinic and Pharmacy web builds into the other apps and pass the sha in the Docker build. Label: PARTIAL.

## 10. Backup restoration

| Item | Finding | Label |
|---|---|---|
| Runbook | Clinic `Docs/runbooks/BACKUP_RESTORE_DRILL.md`, `Docs/SC08_BACKUP_RESTORE_DRILL.md`, report template; pilot SLO RPO 24 h, RTO 8 h; RDS backups 35 days with PITR | BUILT |
| Drill script | `scripts/backup-restore-drill.sh --mode dry-run` in the Clinic checkout: "PASS: SC-08 dry-run", exit 0. It only checks that files exist. `--mode aws` restores a temporary RDS instance and was not run | LOCAL_VERIFIED (paperwork only) |
| Restore drill workflow in GitHub Actions | None. Workflow lists of Clinic, Pharmacy, Lab, Dental, Radiology, Account, Marketplace, Workspace contain no restore drill | MISSING |
| Prior evidence | 4 Dec kx-test Pay volume-snapshot drill: RTO 37 s, RPO 2 min for that snapshot, about 24 h as configured (`_docs/payments/PAY_DR_DRILL_2026-12-04.md`). 9 Dec local pg_dump/pg_restore of six product schemas, content identical, synthetic rows (`_docs/final-closure-2026-12-09/DISASTER_RECOVERY_RESULTS.json`, production verdict NO-GO) | DEPLOYED_TEST (4 Dec, human-run) / FIXTURE_TESTED |
| Today | No restore was run: nothing in Actions can do it, and the AWS route needs founder authorization and AWS access I must not use | UNVERIFIED |

Needs the founder: run the Frankfurt drill (NH-018) or authorize a workflow-dispatch drill job for kx-test, written as a workflow file by a person with merge rights.

## 11. Critical defects in pilot scope

Open GitHub issues across the nine repos: 0 (`gh issue list --state open`). Failing checks on main at capture time:

| Item | Evidence | Owner |
|---|---|---|
| Dental main CI red at 339f3f27 (job `test`; cause not read) | `gh run list -R mshall/kiorly-dental --workflow ci`; prior main commits green; deploy of this tip skipped | Dental owner |
| Workspace architecture check red at 21f8bd83 | failing: legacy-name ceilings for the account and contracts packages, registry snapshot, traceability fitness check (`gh run view 49659097469`) | Workspace docs owner |
| Workspace e2e red at 3bb59c50 | 5 own-stack jobs failed (erx relay, corporate pay, growth, real clinic, lab orders) (`gh run view 49644361284`) | Workspace e2e owner |
| Spec drift: kx-test home page spec fails on the new site | section 6 | Site owner |
| Flag mismatches and stale inventory | section 8 | Control Center owner |
| No restore drill, no build stamps | sections 9 and 10 | Founder for authorization |

The handoff file lists other open items (Cognito default, 0 hosted PASS in the Control Center matrix); they are not re-counted here.
