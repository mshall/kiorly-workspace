# Separation truth scoreboard (W452)

Measured from the `main` of each repo on 25 Dec 2026, 04:24Z to 05:10Z. Docs only. Nothing was deployed, rerun, flipped or edited outside this file, the claim row, one knowledge note and one mailbox FYI. Public repo: no hosts, accounts, IPs, secrets or private findings.

Labels: **MEASURED** (a command run by W452 on the stated head, command given), **CODE-READ** (read from a file at the stated head, not executed), **UNVERIFIED** (not observed). No percentage appears without its denominator. A pass here is never a gate verdict: `launch-gates/launch-manifest.json` and the evaluator decide gates, and nothing below sets one.

This file follows `_docs/service-separation/` (the X1/X3/X5 recompute lives in `x-recompute/`) and refreshes, not replaces, the Clinic `_docs/architecture-hardening/SEPARATION_CLOSURE_STATUS_2026-12-25.md` (W244, 24 Dec 13:18Z). Re-measure by running the commands in section 8; update this file in place.

## 0. Heads measured

| Repo | main head | Package pin or version | main CI on that head (gh) |
|---|---|---|---|
| marketplace | `53ce8678` | platform 0.14.0 (`1ce1101e`) | `ci` success |
| provider-services | `3a3bff20` | platform 0.16.0 (`5aa27971`) | `ci` not finished when read (previous completed run on `4f594b3f` success) |
| provider-sites | `cdcb60e9` | no platform pin (own packages) | `ci` success |
| backend-components | `2f28e245` | is platform 0.16.1 | `ci` success |
| contracts | `39d1541b` | is 2.18.0 | `ci` success |
| ui-components | `913771fe` | is 0.10.1 | `ci` success |
| workspace | `6cf19815` | n/a | `architecture` success |

## 1. Headline

| # | Item | Value | Label |
|---|---|---|---|
| 1 | Marketplace R1 / R2 / R3 / R4 / R5 / R6 (workspace scanner, strict ownership) | 0 / 0 / 0 / **7** / 0 / 0 | MEASURED |
| 2 | Provider-services R1..R6 (same scanner, same inputs) | 0 / 0 / 0 / 0 / 0 / 0 | MEASURED |
| 3 | Marketplace own scoreboard (`module-dependency-map --metrics`) R1..R6 | all 0 | MEASURED |
| 4 | Repo guards on marketplace: `lint-boundaries`, `data-split check`, `ownership-registry --check` | pass, pass, pass | MEASURED |
| 5 | Provider guards: `handle-reads-guard`, `duplicate-guard`, `historical-artifacts-guard`, `bridge-register`, `data-ownership-check` | 62 of ceiling 62; 4 of ceiling 4; pass; 18 bridges; pass | MEASURED |
| 6 | Shared pins agree across marketplace and provider | **no** (section 5) | MEASURED |
| 7 | Physical databases on TEST for Marketplace and Provider | **one** (shared) | CODE-READ, host UNVERIFIED |
| 8 | Gates VERIFIED | 0 of 19 evaluated (G20 reserved) per W244; manifest statuses in section 6 | CODE-READ (manifest at Clinic main), MEASURED (read today) |
| 9 | Independent rollback drill ever run on TEST | **0 runs found** | MEASURED (run lists, section 7) |

## 2. R1-R6 per repo (workspace scanner)

Command (from a workspace checkout, `<M>` marketplace main, `<P>` provider main, `<BCm>` and `<BCp>` backend-components at each repo's own pinned ref, so the scanned shared source is what the repo ships):

```
node tools/fitness/boundary-r1-r6.mjs <M> --classification <M>/apps/api/boundaries/generated/module-zones.json --classification <M>/apps/api/boundaries/classification.json --ownership <M>/apps/api/boundaries/generated/model-databases.json --decisions <M>/apps/api/boundaries/table-ownership.json --platform-src <BCm>/src --json
node tools/fitness/boundary-r1-r6.mjs <P> --classification <P>/apps/api/boundaries/generated/module-zones.json --classification <P>/apps/api/boundaries/provider-zones.json --classification <M>/apps/api/boundaries/classification.json --ownership <M>/apps/api/boundaries/generated/model-databases.json --decisions <M>/apps/api/boundaries/table-ownership.json --platform-src <BCp>/src --json
```

(The marketplace classification goes LAST: it carries the `provider-` prefix rules and the SHARED package modules; see `w428.md`.)

| Scanner input (denominators) | marketplace `53ce8678` | provider-services `3a3bff20` |
|---|---|---|
| source files scanned | 1692 (+6 root) | 1297 (+5 root) |
| modules (MARKETPLACE / PROVIDER / SHARED / UNCLASSIFIED) | 92 (41 / 0 / 51 / 0) | 96 (0 / 46 / 50 / 0) |
| import edges judged | 2494 | 1987 |
| model accesses judged | 1279 | 692 |
| models in the schema | 591 | 275 |
| shared package source files | 855 (platform 0.14.0) | 845 (platform 0.16.0) |
| **R1 R2 R3 R4 R5 R6** | 0 0 0 **7** 0 0 | 0 0 0 0 0 0 |

The 7 marketplace R4 sites (all SHARED package code touching a zone-owned model; the register guard `boundary-r4-strict.unit.spec.ts` lists the same 7, CODE-READ):
`address/address.service.ts` x BookingVisitAddress; `ops/activity-policy.service.ts` and `ops/control-center-customer-success.service.ts` x GrowthActivityPolicyVersion; `ops/provider-followup-scheduler.service.ts` x GrowthProviderFollowUpSchedulerLease and x GrowthProviderFollowUpRule; `ops/provider-followup.service.ts` x GrowthProviderFollowUpRule and x GrowthProviderFollowUpRun.

Why it is 7 here and 0 in the marketplace's own scoreboard: the own scoreboard infers a model as shared when nobody in a zone touches it; `--ownership` counts a model the map declares zone-owned (stricter, same as W428). Both numbers are true; the strict one is the one to drive to zero. The cure is already on main in the shared package (backend-components `cebd62f4` moved the Growth families out, `8327e514` added the BookingVisitAddress access port, 0.16.0) but the marketplace pin is still 0.14.0 and its half is open as PR 561 (`aa65fa32`, `api-integration (1)` check FAILED when read). Provider R4 is already 0 because its pin is 0.16.0 (PR 155).

Other repos: R1-R6 is **not applicable** to provider-sites, backend-components, contracts, ui-components and workspace (no `apps/api/src/<module>` tree and no Prisma schema; the scanner exits with usage, MEASURED). Their boundary checks are:

| Check (shadow, `tools/fitness/boundary-checks.mjs`) | Result | Label |
|---|---|---|
| F-12 provider-sites vs marketplace, no runtime import or dependency either way | provider-sites 0 offenders, marketplace 0 offenders | MEASURED |
| F-10 import specifier to marketplace code | 0 in provider-services, 0 in marketplace, 0 in provider-sites | MEASURED |
| F-10 literal marketplace database name | provider-services 19 files (12 tests, 7 source: `schema.prisma`, `applicant-questions.ts`, `partner-onboarding.controller.ts`, `provider-policy-advice.ts`, `enterprise.service.ts`, `templates.ts`, `scripts/smoke.mjs`), marketplace 8, provider-sites 0 | MEASURED; whether any of the 7 is a runtime coupling or only text: UNVERIFIED |
| F-11 owner-only write | **not scored**: the shadow check needs a per-repo exceptions file; the only one in the estate is the provider's and it does not fit the marketplace map, so the 117 and 318 raw hits were not used | UNVERIFIED |

## 3. Data separation (marketplace guards and provider ratchets)

| Item | Value | Label |
|---|---|---|
| Models placed (MARKETPLACE / PROVIDER / PLATFORM / REPLICATED) of 591 | 299 / 117 / 170 / 5 | MEASURED (`table-database-map.json` counts, `data-split check` OK) |
| Cross-database access models | 23 (READ_REPLICA 10, OWNER_API 12, EVENT_APPEND 1) | MEASURED (`data-split report`) |
| Files touching more than one database | 97 | MEASURED |
| Transaction hazards / raw SQL hazards | 41 / 10 | MEASURED |
| Models touched by both zones | 0 | MEASURED |
| Ownership registry: module roots owned, files scanned, cross-zone bridges | 102 of 102, 1686, 0 | MEASURED (`ownership-registry --check` OK) |
| Provider handle-reads (R7, foreign-table calls through injected handles) | **62 sites in 19 files**, ceiling 62; 15 delegates with a replacement row (waves W1 2, W2 1, W3 1, W4 8, W5 2, W6 1; kinds: versioned-api 12, event-snapshot 1, event-and-versioned-api 1, ownership-move 1) | MEASURED (`handle-reads-guard`, contracts file read) |
| Provider no-copies ratchet | 4 existing duplicates of ceiling 4, 0 new, 920 files checked; the 4 are the immutable historical migration artifacts (G02 Option B) | MEASURED (`duplicate-guard --manifest`, manifest recorded at marketplace main `aca9b2a0`, not today's head) |
| Provider foreign-owned write targets | 3 declared, pass | MEASURED (`data-ownership-check`) |
| Bridge register (503 stand-ins) | 18 bridges, OK | MEASURED |

Reading: R1-R6 are about code; these rows are the data coupling that remains behind handles and replicas. 62 handle sites means the provider still reads Marketplace tables at runtime through the signed port in 19 files; each site degrades to a typed unavailable answer by design (CODE-READ), but the degraded-answer behaviour was exercised on TEST only for the G06 specialties and care-types probes.

## 4. Independence checks

| Check | State | Label |
|---|---|---|
| Provider runs with Marketplace stopped (G06, business level, TEST build `aca9b2a0`, 25 Dec 03:02Z) | **PARTIAL**: Marketplace health 502 while stopped, provider specialties 200, care-types 200, restored 502 then 200. Not exercised: provider sites (flag off, 403), CLINIC_LINK booking, widget, onboarding flow, provider log shows 0 requests to marketplace, attribution outbox queueing | MEASURED by an earlier lane, evidence file `_docs/separation-drills/evidence/G06-business-20261225T030257Z.json` (CODE-READ here); 22 business-level evidence files exist, all 22 PARTIAL |
| Business products (Clinic, Pharmacy, Lab, Dental, Radiology, Business mobile) run with Marketplace absent | Not re-measured by W452: lane W454 (claimed 25 Dec) owns the per-repo measurement and any additive fixes. Existing instruments: `deploy.sh test --hold marketplace` (S0 hold, `MARKETPLACE_HOLD_S0.md`), business-only journey script, shared smoke reporting EXPECTED_DOWN. All FIXTURE_TESTED, none run on TEST as a full Business-only journey | UNVERIFIED (state), CODE-READ (instruments) |
| Marketplace and provider-sites do not depend on each other at runtime | F-12 pass both ways | MEASURED |
| Shared package pins consistent | no, see section 5 | MEASURED |
| One physical database | TEST compose points `platform-provider` at the same `platform.env` and database as the marketplace; the provider migration step reports `SKIPPED_SHARED_LEDGER` while they share; the three-database switch (`DATA_SPLIT_ENABLED`, `DATABASE_URL_MARKETPLACE/PROVIDER/PLATFORM`) is built and rehearsed only with all three names on one database. A Huawei split module (`rds_split`, three keys) exists as code | CODE-READ (docker-compose, `MARKETPLACE_HOLD_S0.md`, `provider-migrate.mjs`, `DATA_SEPARATION_PLAN.md`); live host env UNVERIFIED |
| Provider has no start-up dependency on Marketplace | `platform-provider` has no `depends_on` the marketplace and its readiness reads only its own database and flag definitions | CODE-READ |
| Provider image from its own repository | `kx-test/provider` since #612 (W445); provider-services pushes both repos | CODE-READ; the successful provider deploy after it ran, see section 7 |

## 5. Shared package pins

| Package | marketplace | provider-services | backend-components dev pin | main of the package repo |
|---|---|---|---|---|
| `@kiorly/platform` | **0.14.0** | **0.16.0** | n/a | 0.16.1 |
| `@kiorly/contracts` | **2.0.0** (api vendor), 2.15.0 (mobile) | **2.3.0** | 2.15.0 | 2.18.0 |
| `@kiorly/pay-contract` | 2.2.0 | **2.0.0** | 2.1.0 | n/a (not measured) |
| `@kiorly/patient-identity` | 0.5.0 | 0.5.0 | 0.5.0 | n/a |
| `@kiorly/engines` | 1.0.0 | 1.0.0 | 1.0.0 | n/a |
| `@kiorly/ui-components` | **0.5.0** | 0.5.1 | none | 0.10.1 (provider-sites pins 0.5.1) |

CODE-READ (`libs.lock.json`, `package.json` at each head). Skew that matters for separation: the two services run **different platform minors** (0.14.0 vs 0.16.0) and different contracts versions on the same signed ports, so any port change between them is a live mixed-version case (the D-T compat gate and the provider-sites compat descriptor exist; the release run that exercises them failed once, section 7). `pay-contract` 2.2.0 in the marketplace is newer than the provider's 2.0.0.

## 6. Launch gates touching separation (Clinic `launch-gates/launch-manifest.json` at `origin/main`, MEASURED read)

| Gate | Manifest status | Note |
|---|---|---|
| G01 | NOT_RUN | W244 evaluator (24 Dec): FAIL, 728 critical open in 32 sections (CODE-READ, not re-run) |
| G02 | NOT_RUN | provider CI green; no-copies 4 (immutable by Option B) |
| G03 | NOT_RUN | R1-R6 all zero required across the estate: marketplace strict R4 = 7 today |
| G04 | NOT_RUN | single writer; cross-access 23 models, 62 handle sites |
| G05 | NOT_RUN | |
| G06 | BLOCKED | PARTIAL on TEST (section 4) |
| G07 | BLOCKED | last real run was pre-split |
| G08, G09, G10, G11, G12 | NOT_RUN | dry-run or fixture evidence only |
| G13 | BLOCKED | deploy and rollback both orders, cases A-H UNVERIFIED |
| G18 | BLOCKED | |
| G19 | FAIL | |
| G20 | BLOCKED | founder-only |

Separation drill evidence files on main: G06 11 (infrastructure level) plus 22 business level; G07 2; G08 2; G09 1; G10 2; G11 1; G12 1; G13 1 (dry runs except the G06 files; none is a manifest-valid record).

## 7. Deploy independence and rollback evidence (gh run lists, MEASURED 25 Dec ~04:30Z)

| Item | Evidence |
|---|---|
| Provider deploy path | own workflow `Deploy to kx-test` (manual dispatch) in provider-services: 11 runs listed, last success **51722698916** on `3a3bff20` at 04:13Z; failures 51720865060 (`3a3bff20`, 03:58Z, retried green 15 min later), 51709812253 (`d0740051`, 02:30Z: release manifest required compat `appVersion`, `dbSchema`, `apiContract` for services other than the provider; owner W415), 51699564262 (`c913c21d`, 01:10Z, same family) |
| Marketplace deploy path | `Deploy to kx-test` runs on `workflow_run` after green main CI: last success **51714425353** on `aca9b2a0` at 03:07Z; run 51722862945 for `53ce8678` in progress when read |
| Provider-sites deploy | workflow `Deploy to kx-test` exists (PR 23, manual); **0 runs** in the 76 most recent runs of the repo (only `ci` and Dependabot) |
| Independence observed | the two services deployed on different triggers, from different repositories and images, in the same hours (provider image `kx-test/provider` since #612). A release of one with the other held was FIXTURE_TESTED only |
| Rollback | `deploy.sh test --rollback` and `ecr-protect.sh restore` exist (FIXTURE_TESTED). **No run of any workflow with rollback in its name or title** in the lists read. The TEST rollback drill (W277) waits for the founder to apply the protected release repository (D-T); W415 owns the compat drill that is still failing |
| Release order both ways (G13 cases A-H) | UNVERIFIED, blocked by the above |

## 8. What changed in the last 24 hours (git log and gh, merged PRs since 24 Dec 04:27Z)

Merged PR counts: marketplace at least 40 (listing capped at 40), provider-services at least 40 (capped), provider-sites 16, backend-components 32, contracts 26, ui-components 29, workspace at least 40 (capped). Separation-relevant ones:

| Area | Change (PR, merge sha) |
|---|---|
| Provider R6 | `flag-snapshot` zoned, R6 1 to 0 (provider #121 `17fc6c37`); `document-intel` zoned, R6 1 to 0 (#149 `4a6b68a0`) |
| Provider R4 | BookingVisitAddress access port in the shared package, 0.16.0 (backend-components #153 `8327e514`); provider pins it (#155 `9b8f5b1a`): provider strict R4 1 to 0 |
| Marketplace R4 | strict-R4 shrink-only register (marketplace #556 `c8515579`); Growth families leave the shared ops pack, 0.15.0 (backend-components #152 `cebd62f4`); marketplace half PR 561 still open, so marketplace strict R4 stays 7 |
| Handle-reads | provider baseline shrank 70 to 69 (#145 reviews) to 68 to 62 (#146 analytics) and R7 guard added (#129); marketplace serves reviewsPublic and analyticsAggregate (#550 `8b64e371`) and the analytics recorder (#558 `53ce8678`); the provider delivers analytics events to it (#156 `4f594b3f`) |
| Data ownership | PartnerRegistration is provider-owned (marketplace #534 `8943f9ab`, provider #126, backend-components #133); growthOwner handle (#542, #138) |
| Independent builds | platform built once as a release asset, installed from it with no Marketplace schema fetch (backend-components #134/#137, provider #128/#132); G02 Option B guard and record (provider #139, marketplace #544) |
| Deploy path | provider image to `kx-test/provider` (provider #148, workspace #612); protect and compat gates in the release (workspace #602, #608, #610, provider #153, provider-sites #31) |
| Evidence | G06 business-level re-runs on TEST builds `ec8fd8a8`, `380bccfc`, `688702ab`, `f7a07671`, `8b64e371`, `0297ff44`, `aca9b2a0`: all PARTIAL |
| Measured values that moved | provider R6 1 to 0; provider strict R4 1 to 0; marketplace strict R4 4 (W244, 24 Dec 13:18Z, older pin, not the same denominator) to 7 (today, pin 0.14.0); handle-reads 62 (was 70 at the start of wave 2); R7 and no-copies unchanged at their ceilings |
| Not changed | marketplace pin (still 0.14.0), one shared TEST database, 0 rollback runs, G06 PARTIAL, 0 of 19 gates VERIFIED |

## 9. Gap list, ordered by launch-blocking weight

| # | Gap | Gate | Evidence | Owner lane (proposed) | Next action |
|---|---|---|---|---|---|
| 1 | Marketplace and Provider share one database and one migration ledger on TEST; the three-database switch is rehearsed on one database only | G04, G02, G13 | CODE-READ, host UNVERIFIED | AH-C2 / data-split (W451), release lane | decide a Provider database on TEST and a migration job (the S0 note names it), then run `data-split` with three real databases |
| 2 | No independent deploy-and-rollback proof: 0 rollback runs, G13 cases A-H UNVERIFIED, compat gate drill failed in the manifest step | G13, G02 | MEASURED run lists | W415, W277 (needs the founder to apply D-T) | founder apply of the release repository, then the single window in the W277 request |
| 3 | Gate evidence is dry-run or PARTIAL: G06 business PARTIAL (sites, CLINIC_LINK booking, widget, onboarding, attribution queueing not exercised), G07 last run pre-split, G08-G12 dry-run | G06-G12 | MEASURED evidence files | separation QA | enable the missing probes (site flag, booking) in a TEST window, then re-run G06 and G07 on the current pair |
| 4 | Marketplace strict R4 = 7 and pin 0.14.0 behind the shared fix; PR 561 open with a failing `api-integration (1)` | G03 | MEASURED | W433 (PR 561), then a marketplace pin bump | fix the failing job, merge, bump the pin to 0.16.x, re-run the scanner (expect 1 then 0) |
| 5 | Version skew between the two services: platform 0.14.0 vs 0.16.0, contracts 2.0.0 vs 2.3.0, pay-contract 2.2.0 vs 2.0.0, ui-components 0.5.0 vs 0.5.1 | G13 (mixed-version order) | CODE-READ | release lane | choose the supported N and N-1 window per package and record it; bump the marketplace pins |
| 6 | Provider still reaches Marketplace tables through 62 handle sites in 19 files (15 delegates, 8 of them in wave W4) | G04, G06 | MEASURED | provider handle-reads plan | continue W1-W3 contracts; wave W4 needs an owner decision |
| 7 | Cross-database access in marketplace code: 23 models, 97 files on more than one database, 41 transaction hazards, 10 raw SQL hazards | G04 | MEASURED | data-split lane | rank the 41 hazards, close with owner ports or events |
| 8 | Business products with Marketplace absent: not measured in this pass, no full Business-only TEST journey | G06 (business scope), launch independence | UNVERIFIED | W454 | wait for its report, then fold the table into section 4 |
| 9 | Provider-sites has never been deployed by its own workflow in the recent run history (0 of 76 runs) | G15 | MEASURED | sites lane | first manual deploy in a window after W415's compat drill is green |
| 10 | Literal marketplace database names in 7 provider source files (F-10 shadow) and F-11 not scorable | G04 | MEASURED / UNVERIFIED | boundary lane | read the 7 sites; add per-repo exception files so F-11 can be scored |

## 10. Commands to reproduce (read-only; no install needed except the pin source tree)

```
# R1-R6: section 2. Guards (marketplace, with node_modules/@kiorly/platform/src pointing at the pinned backend-components src):
cd <M>/apps/api && node scripts/lint-boundaries.mjs && node scripts/data-split.mjs check && node scripts/ownership-registry.mjs --check && node scripts/module-dependency-map.mjs --metrics && node scripts/data-split.mjs report
# Provider guards (needs node_modules/@kiorly/platform/model-databases.json and vendor/kiorly-platform/moved.json from the pinned source):
cd <P> && node scripts/handle-reads-guard.mjs && node scripts/duplicate-guard.mjs --manifest scripts/ratchet/marketplace-manifest.json && node scripts/historical-artifacts-guard.mjs && node scripts/bridge-register.mjs && node scripts/data-ownership-check.mjs
# Fitness checks:
node tools/fitness/boundary-checks.mjs F-10 <checkout> --json ; node tools/fitness/boundary-checks.mjs F-12 <checkout> --side provider-sites|marketplace --json
# Runs: gh run list --repo mshall/kiorly-<repo> --limit 100 --json workflowName,conclusion,headSha,createdAt,databaseId
```

Not run: `boundary-r4-strict.unit.spec.ts` (a Jest spec, no install done; its register rows were read instead), the full marketplace `lint` chain (needs `npm ci`), `sast-growth`, `lint-admin-route-classification`.

## 11. Honest limits

- The shared package source scanned is each repo's own pinned ref (checkout of backend-components at that SHA), not a built `vendor/kiorly-platform`; the marketplace's own `lint-boundaries` and the workspace scanner agree on R1-R6 = 0 where they overlap.
- Run lists read at one moment; a run in progress is reported as such. The 40-item caps on merged-PR listings mean the 24 h counts for three repos are lower bounds.
- Section 4 and 9 rows marked CODE-READ describe what the files say, not what the TEST host currently runs.
- Evaluator and manifest statuses are not changed by this document.
