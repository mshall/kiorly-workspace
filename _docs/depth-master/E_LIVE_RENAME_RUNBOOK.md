# Live rename runbook (Kiorly naming, 16 Dec 2026)

Evidence labels: BUILT (text sweep merged by PR, CI-checked), UNVERIFIED (runtime and deployed usage), GATED (needs founder approval). Nothing below was executed. No deploy, DNS, database, SSM, queue, secret or workflow change was made.

## 1. What was done
Text-only sweep (codemod kept outside the repos): capitalised brand word in prose, comments and UI copy, lowercase word in Markdown prose; `@kiorex/{patient-identity,pay-contract,erx-core}` in comments to the new `@kiorly/*` names. Skipped on purpose: generated files, lines that describe the legacy name, migrations, `.sql`/`.prisma`, openapi and schema copies, ledgers, baselines, evidence, historical records, `.github/`, `infra/`, guard tests (one-brand, brand-rendered), the canonical sign-in copy, contract-mirrored flag text. Contracts sweep was reverted (generated schemas drift); marketplace flag text mirrors contracts.

## 2. Steps for the founder, in order (each reader before writer)
1. **Contracts release (text and aliases).** In `kiorly-contracts`: edit `scripts/event-defs.mjs` and the catalogue, run the generators, bump the minor version, release. Then each consumer bumps and re-syncs its copies (Clinic `apps/api/openapi/events`, marketplace `flag-catalogue.ts`). Add an `aliases` list to flags so `kiorex.<flag>` and `kiorly.<flag>` both resolve; copy (never move) stored per-org decisions to the new key.
2. **Env keys.** Per product add one resolver reading `KIORLY_X` then `KIOREX_X`, logging `legacy_env_used` (key name only). Then, with approval, create the `KIORLY_*` values beside the old in SSM and task definitions, deploy, watch, then retire `KIOREX_*`. GitHub secrets: add new names, update workflows (workflow-file PRs cannot be merged with the automation token), delete old names last.
3. **Headers** (`x-kiorex-market`, `X-Kiorex-Assist`, `X-Kiorex-Product-Key`, `x-kiorex-signature`, `X-Kiorex-Enrolment`): servers accept both, signature check accepts either name; partner notice; then writers emit `x-kiorly-*`.
4. **Hosts** (`*.kiorex.com`, schema `$id` hosts, `no-reply@`/`ops@`/`shall@kiorex.com`): decide the target host per service (kiorly.com is hosted on Huawei Egypt), create DNS and certificates, Cognito/IdP callbacks, then change code and `$id`s.
5. **Database (live pilot, never touch Dr Ahmed's data).** Run the restore drill first (`platform/ops/product-restore-drill.sh`). Prisma models and enums such as `KiorexCommissionCharge`, `KiorexCommissionRate`, `KiorexCommissionDecision`, `BookingSource.KIOREX_MARKETPLACE`, `KIOREX_PAY`, `KIOREX_WHATSAPP`: rename in code with `@@map`/`@map` so the table and enum value stay, as an additive migration; no in-place rename of a populated table. Pharmacy/Lab `KiorexOrder*`, `kiorexIntakeKeyEnc`, `kiorexPassportRef` columns: add new column, dual write, backfill, switch readers, drop in a later approved migration.
6. **Infra names:** SSM `/kiorex/prod/*`, `/kiorex/connect`, `/kiorex/growth`, `alias/kiorex-tofu-state`, `kiorex-api`/`kiorex-ops`/`kiorex-account` resources, ECR, queues, topics, log groups, CloudWatch namespaces. Create new beside old, switch consumers, retire. `infra/` and `.github/` files (including the Clinic deploy workflow and `architecture.yml` clone lists) change only with the matching live step.
7. **Packages:** `@kiorex/contracts`, `@kiorex/engines`, `@kiorex/health-twin` still live. Publish the same tarball under `@kiorly/*` (registry decision, E_ALIAS_PACKAGE_DECISION_BRIEF.md), then one repo per PR switches imports.
8. **Wire fields and code identifiers** shared across repos (`kiorexStatus`, `kiorexPatientRef`, `kiorexAgreementRef`, `kiorexBaseUrl`, `kiorexPassportRef`, `KiorexEventEnvelope` and so on) and data values (`origin: "KIOREX"`): dual-accept in readers, version bump in contracts, then rename writers.
9. **Bundle id** `com.kiorex.app`: store listing decision.
10. **Gitleaks (marketplace):** the sweep touched test-fixture lines in `messaging-config.unit.spec.ts`, `messaging-real.int.spec.ts`, `provider-bound.unit.spec.ts`; the `secrets` job flags them as new lines. Add baseline entries (false positives) yourself.
11. **Historical records, lockfiles, ADRs, CHANGELOG, `_legacy`, `_wt`, `_private`:** kept as written (the gate treats them as report-only).

## 3. Measured counts (16 Dec 2026, default-branch tips plus the open fix-forward PRs)
Gated classes only; `platform/naming/ceilings.json` is lowered to these (never raised; the existing audited exceptions are untouched).

| repo | package | env | header | domain | db | flag/contract id | bundle-id | infra-name | code-identifier | brand-text | gated total |
|---|---|---|---|---|---|---|---|---|---|---|---|
| workspace | 704 | 488 | 15 | 278 | 3 | 838 | 2 | 293 | 261 | 2636 | 5518 |
| marketplace | 11 | 348 | 164 | 352 | 121 | 1390 | 10 | 316 | 314 | 767 | 3793 |
| clinic | 13 | 575 | 8 | 124 | 307 | 208 | 0 | 123 | 1375 | 406 | 3139 |
| pharmacy | 0 | 74 | 11 | 19 | 77 | 88 | 0 | 32 | 335 | 53 | 689 |
| lab | 0 | 196 | 14 | 24 | 40 | 52 | 0 | 32 | 301 | 41 | 700 |
| radiology | 15 | 42 | 2 | 0 | 23 | 44 | 0 | 0 | 45 | 112 | 283 |
| dental | 6 | 39 | 2 | 0 | 7 | 31 | 0 | 0 | 42 | 65 | 192 |
| account | 0 | 25 | 1 | 91 | 0 | 16 | 0 | 83 | 3 | 76 | 295 |
| business mobile | 0 | 11 | 0 | 8 | 0 | 6 | 0 | 0 | 5 | 7 | 37 |
| patient-identity | 0 | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 7 | 14 |
| erx-core | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| health-twin | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 7 |
| contracts | 20 | 337 | 70 | 591 | 0 | 527 | 0 | 0 | 106 | 1629 | 3280 |
| pay-contract | 0 | 1 | 3 | 0 | 0 | 5 | 0 | 0 | 13 | 0 | 22 |

Top tokens, class `package`:
- workspace: `@kiorex/engines` (430), `@kiorex/contracts` (103), `@kiorex/patient-identity` (56), `@kiorex/pay-contract` (44)
- marketplace: `@kiorex/premium` (2), `@kiorex/health-twin/contracts` (2), `@kiorex/mobile` (1), `@kiorex/` (1)
- clinic: `@kiorex/health-twin/contracts` (5), `@kiorex/engines` (2), `@kiorex/contracts` (1), `@kiorex/health-twin/assets/sagitta-classic-v1.no` (1)
- radiology: `@kiorex/engines` (10), `@kiorex/contracts` (4), `@kiorex/patient-identity` (1)
- dental: `@kiorex/engines` (4), `@kiorex/patient-identity` (1), `@kiorex/premium` (1)
- health-twin: `@kiorex/health-twin` (2), `@kiorex/health-twin/contracts` (1), `@kiorex/health-twin/core` (1), `@kiorex/health-twin/assets/sagitta-classic-v1.ma` (1)
- contracts: `@kiorex/pay-contract` (10), `@kiorex/engines` (5), `@kiorex/pay-contract/client.` (2), `@kiorex/patient-identity` (1)

Top tokens, class `env`:
- workspace: `KIOREX_API` (80), `KIOREX_PORT` (57), `E2E_KIOREX_URL` (27), `KIOREX_OIDC_ISSUER` (23)
- marketplace: `KIOREX_MARKETPLACE` (112), `KIOREX_VAULT` (27), `KIOREX_API_URL` (22), `KIOREX_BOOKING` (15)
- clinic: `BookingSource.KIOREX_MARKETPLACE` (78), `KIOREX_PAY` (71), `KIOREX_MARKETPLACE` (60), `KIOREX_WHATSAPP` (50)
- pharmacy: `KIOREX_PREPAID` (13), `KIOREX_UPLOAD` (11), `KIOREX_NOT_CONNECTED` (9), `KIOREX_UNREACHABLE` (8)
- lab: `KIOREX_BOOKING` (86), `KIOREX_VAULT` (73), `KIOREX_NOT_CONNECTED` (9), `KIOREX_UNREACHABLE` (6)
- radiology: `KIOREX_APP` (12), `KIOREX_` (4), `KIOREX_UNAVAILABLE` (4), `KIOREX_MARKETPLACE` (3)
- dental: `KIOREX_VERTICAL` (4), `KIOREX_MARKETPLACE` (4), `KIOREX_APP` (4), `KD_KIOREX_CLIENT_KEY` (4)
- account: `KIOREX_ENV` (5), `env.KIOREX_ENV` (4), `process.env.KIOREX_IDENTITY_APPLY` (4), `KIOREX_COMMS_` (2)
- business mobile: `KIOREX_FEES` (5), `KIOREX_NOT_CONNECTED` (2), `KIOREX_PREPAID` (2), `EXPO_PUBLIC_KIOREX_API` (1)
- patient-identity: `KIOREX_FHIR_BASE` (4), `KIOREX_MATCH_OUTCOME_URL` (1), `KIOREX_APPROX_AGE_URL` (1), `KIOREX_MOBILE_VERIFIED_URL` (1)
- contracts: `KIOREX_MARKETPLACE` (111), `KIOREX_WHATSAPP` (68), `KIOREX_BOOKING` (42), `KIOREX_VAULT` (32)
- pay-contract: `KIOREX_LEDGER` (1)

Top tokens, class `header`:
- workspace: `x-kiorex-product-key` (5), `X-Kiorex-Product-Key` (3), `x-kiorex-market` (2), `X-Kiorex-Enrolment` (1)
- marketplace: `x-kiorex-market` (60), `X-Kiorex-Assist` (34), `X-Kiorex-Market` (25), `X-Kiorex-Product-Key` (12)
- clinic: `X-Kiorex-Product-Key` (4), `X-Kiorex-Enrolment` (4)
- pharmacy: `x-kiorex-product-key` (8), `x-kiorex-signature` (2), `x-kiorex-branch-id` (1)
- lab: `x-kiorex-product-key` (8), `x-kiorex-signature` (2), `X-Kiorex-Product-Key` (2), `X-Kiorex-Enrolment` (2)
- radiology: `X-Kiorex-Product-Key` (1), `x-kiorex-product-key` (1)
- dental: `x-kiorex-product-key` (2)
- account: `x-kiorex-product-key` (1)
- contracts: `X-Kiorex-Product-Key` (36), `X-Kiorex-Contract-Version` (12), `X-Kiorex-Enrolment` (10), `X-Kiorex-Psp-Signature` (4)
- pay-contract: `x-kiorex-product-key` (2), `X-Kiorex-Product-Key` (1)

Top tokens, class `domain`:
- workspace: `//test.kiorex.com` (24), `//admin.test.kiorex.com` (24), `test.kiorex.com` (7), `//test.kiorex.com/` (4)
- marketplace: `kiorex.com` (31), `//kiorex.com` (27), `kiorex.comms_ingress` (22), `//book.kiorex.com` (15)
- clinic: `kiorex.commission_dispute.resolved` (5), `kiorex.comms_ingress` (3), `kiorex.commission_dispute.opened` (2), `kiorex.commission_charge.dispute_approved` (2)
- pharmacy: `shall@kiorex.com` (7), `kiorex.commission_statement.printed` (2), `kiorex.commission_statement.exported` (2), `kiorex.comms` (2)
- lab: `shall@kiorex.com` (7), `kiorex.comms_ingress` (6), `kiorex.commission_statement.printed` (2), `kiorex.commission_statement.exported` (2)
- account: `//account.kiorex.com` (25), `passport.test.kiorex.com` (9), `account.kiorex.com` (8), `api.test.kiorex.com` (4)
- business mobile: `//passport.kiorex.com` (4), `//passport.test.kiorex.com` (2), `//api.test.kiorex.com/api/v1` (2)
- contracts: `kiorex.comms_ingress` (26), `//kiorex.com` (11), `kiorex.comms_web_push` (9), `//book.kiorex.com` (6)

Top tokens, class `db`:
- workspace: `w9_kiorex_platform` (2), `-w9_kiorex_platform` (1)
- marketplace: `Kiorex` (71), `kiorex_pay` (6), `KIOREX` (5), `kiorex` (3)
- clinic: `Kiorex` (29), `KiorexCommissionCharge` (29), `KiorexCommissionDecision` (23), `KiorexCommissionRate` (9)
- pharmacy: `Kiorex` (13), `KiorexOrder` (11), `KiorexOrderStatus` (5), `KIOREX` (5)
- lab: `Kiorex` (12), `KiorexCommissionRateView` (5), `kiorexIntakeKeyEnc` (4), `kiorexPassportRef` (4)
- radiology: `Kiorex` (12), `kiorex_passport_ref` (3), `kiorex_source_ref` (3), `kiorex` (2)
- dental: `kiorex` (2), `kiorex_user_ref` (2), `Kiorex` (2), `Kiorex-curated` (1)

Top tokens, class `flag-or-contract-id`:
- workspace: `kiorex_platform` (628), `kiorex.pharmacy_orders` (35), `kiorex.lab_bookings` (26), `kiorex_account` (25)
- marketplace: `kiorex.home_visits` (91), `kiorex.marketplace` (82), `kiorex.pharmacy_orders` (68), `kiorex.lab_bookings` (68)
- clinic: `clinic.kiorex_listing` (17), `kiorex_profile` (15), `kiorex_progress` (10), `kiorex.depositPaid` (9)
- pharmacy: `pharmacy.kiorex_orders` (23), `kiorex_orders` (11), `kiorex.order.cancel` (9), `kiorex.erx` (9)
- lab: `lab.kiorex_bookings` (12), `kiorex_connect.state` (8), `kiorex_bookings` (7), `kiorex_listing.paused` (4)
- radiology: `kiorex_passport_ref` (27), `row.kiorex_passport_ref` (4), `kiorex_connect` (3), `kiorex_source_ref` (2)
- dental: `kiorex_user_ref` (18), `kiorex_connect` (2), `patient_links.kiorex_user_ref` (1), `kiorex_review` (1)
- account: `kiorex.api` (5), `kiorex.seo-settings.v1` (3), `kiorex.provider_applicant_portal` (2), `kiorex.marketplace` (2)
- business mobile: `kiorex.staff_onboarding` (5), `kiorex.professional_workspace` (1)
- contracts: `kiorex.marketplace` (73), `kiorex.home_visits` (29), `kiorex.telemedicine` (26), `pharmacy.kiorex_orders` (20)
- pay-contract: `kiorex_payment_id` (4), `kiorex_refund_id` (1)

Top tokens, class `bundle-id`:
- workspace: `com.kiorex.app` (2)
- marketplace: `com.kiorex.app` (10)

Top tokens, class `infra-name`:
- workspace: `/kiorex/prod/k` (24), `/kiorex/connect` (18), `kiorex-v2` (15), `kiorex` (15)
- marketplace: `kiorex-platform` (62), `Kiorex` (25), `/kiorex/prod/stripe-secret-key` (20), `kiorex-platform/package-lock.json` (7)
- clinic: `/kiorex/growth` (17), `Kiorex` (15), `kiorex-platform` (13), `/kiorex/connect` (12)
- pharmacy: `kiorex-platform` (10), `alias/kiorex-tofu-state` (2), `kiorex-account/config/idp.json` (2), `kiorex-platform/scripts/setup-partner-lead-secre` (2)
- lab: `kiorex-platform` (10), `alias/kiorex-tofu-state` (2), `kiorex-account/config/idp.json` (2), `kiorex-platform/scripts/setup-partner-lead-secre` (2)
- account: `kiorex-account` (18), `kiorex-ops` (8), `kiorex-api` (7), `kiorex` (5)

Top tokens, class `code-identifier`:
- workspace: `kiorexBaseUrl` (20), `kiorexWebhook` (17), `KiorexCommissionRate` (12), `alreadyLinkedToKiorex` (9)
- marketplace: `kiorexStatus` (145), `kiorexPatientRef` (72), `kiorexAgreementRef` (16), `kiorexUserRef` (10)
- clinic: `kiorexStatus` (145), `KiorexCommissionCharge` (19), `kiorexConnect` (17), `linkedToKiorex` (15)
- pharmacy: `kiorexBaseUrl` (19), `kiorexPatientRef` (19), `KiorexOrder` (18), `kiorexConnect` (12)
- lab: `kiorexPatientRef` (22), `kiorexBaseUrl` (14), `kiorexPassportRef` (8), `kiorexConnect` (7)
- radiology: `kiorexPatientRef` (26), `kiorexReachable` (7), `kiorexReviews` (3), `r.hardKiorexDependency` (2)
- dental: `kiorexUserRef` (25), `kiorexReachable` (7), `kiorexReviews` (4), `kiorexWebhook` (2)
- account: `KiorexAlias` (3)
- business mobile: `kiorexUrl` (4), `kiorexOnly` (1)
- contracts: `kiorexStatus` (28), `kiorexPatientRef` (23), `kiorexReviewId` (18), `KiorexReview` (14)
- pay-contract: `kiorexPatientRef` (13)

Top tokens, class `brand-text`:
- workspace: `kiorex` (1505), `Kiorex` (1082), `Kiorex-internal` (14), `Kiorex-held` (8)
- marketplace: `kiorex` (583), `Kiorex` (167), `Kiorex-owned` (9), `Kiorex-curated` (2)
- clinic: `kiorex` (237), `Kiorex` (153), `Kiorex.` (5), `kiorex.` (4)
- pharmacy: `kiorex` (51), `Kiorex` (2)
- lab: `kiorex` (35), `Kiorex` (6)
- radiology: `kiorex` (104), `Kiorex` (8)
- dental: `kiorex` (65)
- account: `kiorex` (68), `Kiorex` (7), `Kiorex-branded` (1)
- business mobile: `kiorex` (6), `Kiorex` (1)
- patient-identity: `kiorex` (7)
- contracts: `Kiorex` (998), `kiorex` (568), `Kiorex.` (25), `Kiorex-channel` (6)

