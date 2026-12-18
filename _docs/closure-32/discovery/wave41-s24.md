# Wave 41 — S24 ACQUISITION THROUGH RETAINED USAGE evidence report (W286, 18 Dec 2026)

- **Worker:** W286 (zero-history swarm worker)
- **Worktree / branch:** `deepseek-round153-s24` · `swarm/closure32-s24-wave41` at base `origin/main` `d87396fd` (workspace)
- **Section:** `S24` — `ACQUISITION THROUGH RETAINED USAGE` (manifest section title; 64 rows)
- **Starting state:** 3 `MERGED` (`S24-R021`, `R022`, `R027`, twenty-fifth pass) / 61 `NOT_STARTED`
- **Outcome:** **1 advance to `MERGED`** — `S24-R024` Follow-up — and **60 negatives** remain `NOT_STARTED` (the other 3 already-`MERGED` rows are not re-listed).
- **Files written:** only `_docs/closure-32/discovery/wave41-s24.json` and this report. No manifest, status, scorecard, ledger, register, handoff or product file was edited; no flag, deploy or data change; no push/merge/PR.

## 1. Method and refs inspected

Re-read every remaining `NOT_STARTED` S24 row's `requirement`, `acceptanceAssertion` and prior negative (twenty-fifth pass in `_docs/closure-32/CLOSURE32_STATUS.md`, lines 902–962; baseline `_docs/closure-32/discovery/S24_BASELINE_2026-12-17.md`). Then hunted post-25th-pass merged evidence:

| Source | Ref inspected | How |
|---|---|---|
| workspace `platform/`, `_docs/closure-32/` | base `d87396fd` | in worktree; `git log 684a26bd..d87396fd` shows only closure-32 docs/ledger commits since the prior S24 pass; no platform/ code change |
| clinic clone `/Users/shall/Documents/Peraonal/Work/kx-depth/v6-clinic-ff-quota` | `origin/main` `f98d3103` (was `3ffea910`/`bee12e70`) | read-only `git diff --name-only bee12e70 origin/main -- apps/api/src apps/web/src` — no signup/onboarding/growth/verification/verification-review change since PR #317; only passport-v2/v3, MFA, plans projection, i18n/brand/infra/docs |
| marketplace clone `/Users/shall/Documents/Peraonal/Work/kiorly-marketplace` | `origin/main` `e6616794e393ca5ff666e30e4f237ce9f2b4a5b6` | read-only `git show origin/main:<path>` / `git diff` / `git grep`; nothing checked out or changed |

Marketplace first-parent commits merged after the prior S24 pass (`git log origin/main --first-parent --since=2026-12-17T20:45Z`), reviewed for S24 relevance:

| PR (merge) | Title | S24 relevance |
|---|---|---|
| #356 `223e7b68` (head `22f30cf4`, green `ci` run `50260115017`) | R11-11 CRM lifecycle + Provider 360 acquisition join | CRM prospect stage history with actor/at; post-conversion stages; duplicate investigation no-merge; history preserved through activation. See negatives R001/R002/R013/R016/R018/R056/R060 |
| #360 `70fbe86d` | R11-09 durable provider follow-up scheduler | **R024 advance** (below) |
| #361 `c22ff97e` | R11-06/08/10 Provider Intelligence fail-closed billing, registry index, activity policy | activity policy thresholds only; no currently-active vs last-active report, no usage count/exclusion definition (R008/R036/R041 negatives) |
| #358 `37d137e9` | R11-18/19 provider export assignee checks | export authz only; no S24 metric (R041 negative) |
| #364 `903ace4d` | R11-14..17 Commercial Management lifecycle | plan/package/offer catalogue verbs (`hide`/`pauseNewSales`/`retire`/`archive` → `isPublic=false`); plan-sales pause, not provider pause/expansion (R011/R057 negatives) |
| #370 `1fe7f0f0` (green PR-head `ci` run `50288745957`) | R11-20 Provider 360 reads independent Migration Hub jobs | per-org job stage/readiness projection (`COMPLETED`, `NOT_STARTED`, fail-closed `UNKNOWN`); no migration completion rate and no funnel events (R006/R046 negatives) |
| #371 `634ba2d5` (green PR-head `ci` run `50281032280`) | R11 synthetic qualification overlays + isolated dataset guard | SYN- fixture generator + DB-target guard only; not synthetic-tenant exclusion from provider reports (R037 negative) |
| #362 `0061f889` | R11-21 Unified Business Calendar | orchestration read model (renewals/tasks); no provider funnel/usage/retention metric |
| #354 `2f74e3df` (green PR-head `ci` run `50352840976`) | Passport V3 g5 Patient App & Marketplace Growth view | patient-app funnel/retention/exclusions (WEB_VISITOR/INSTALLATION/ACCOUNT/PERSON subjects), not provider acquisition/usage (R010/R038/R042/R045/R049/R051/R059/R062 negatives) |
| #355 `8ada23d1`, #365 `d3167503`, #375 `fec4dbd2`, #377 `1d38099e`, #376 `d05c24aa`, #366 `477cb7ab`, #369 `47178e76`, #373 `42dbdee3`, #372 `76fb5455`, #359 `f040aba3`, #357 `31e021fe`, #363 `0a73409a`, #353 `bfb37c7c`, #352/`61b7f9f0`, #349/#345/#344/#343 | passport navigation/links/domains/launch gates/logos/CMS/ABAC/activity env | no S24 acquisition-through-retained-usage code, definition or test |

Recorded CI read via `gh` (not re-run here):

- **PR #360 head `10553ba070d67e67eb47bb0a70389211bd3df396`, run `50334849287`** (2026-12-18T16:10Z): `api` unit job `155272074913` success, log shows `PASS unit src/ops/provider-followup-scheduler.unit.spec.ts`, `PASS unit src/ops/provider-followup-facts.unit.spec.ts`, `PASS unit src/ops/provider-followup.unit.spec.ts`, `PASS unit src/ops/control-center-customer-success.unit.spec.ts`; `api-integration (2)` job `155272075385` log shows `PASS integration test/control-center-r11-09-followup-scheduler.int.spec.ts (16.001 s)` (776 passed / 1 failed in that shard: `test/passport-v2-g4.int.spec.ts`, unrelated main flake); green `api-integration (4)` job `155272075478` shows `PASS integration test/control-center-r11-05-followup-facts.int.spec.ts`; green `api-integration (1)` job `155272075507` shows `PASS integration test/control-center-customer-success.int.spec.ts`. The PR's final head run `50362340006` was superseded by `abandon superseded CI` (tests skipped); merge `70fbe86d` is the final content.
- **Marketplace `ci` main run `50371434734` at `e6616794`** (in progress at report time): `api` unit job `155399420642` success, log shows `PASS unit src/ops/provider-followup-scheduler.unit.spec.ts`, `PASS unit src/ops/provider-followup-facts.unit.spec.ts`, `PASS unit src/ops/provider-followup.unit.spec.ts`, `PASS unit src/ops/control-center-provider-followup-scope.unit.spec.ts`. `api-integration` jobs were still running when this report was prepared, so the integration test is cited from run `50334849287` instead.
- **PR #356 head `22f30cf4`, run `50260115017`**: `success` (green `ci` on the exact PR head; merge `223e7b68`).

## 2. Advance — S24-R024 Follow-up (`MERGED`, code + recorded tests)

**Acceptance assertion:** *A follow-up task or reminder is created for a pending signup, can be completed and is audited.*

**Merged evidence in `mshall/kiorly-marketplace` at `e6616794`:**

| Requirement | Merged artifact | Test / recorded evidence |
|---|---|---|
| Follow-up task is **created for a pending signup / incomplete registration** | `apps/api/src/ops/provider-followup-scheduler.service.ts` (`runDue`: DB lease, `ProviderFollowupService.evaluateTarget(..., mode: 'execution')`, then `processDueFollowupRuns`); `apps/api/src/ops/provider-followup-facts.loader.ts` (`loadAuthoritativeFollowupFacts`); `apps/api/src/ops/provider-followup-facts.ts` `mapOrgSourcesToFollowupFacts` (`registrationComplete = !!app && ACTIVATED_APP.has(app.status)`, so a LIVE org with no ACTIVATED application is `REGISTRATION_INCOMPLETE`); `apps/api/src/ops/provider-followup.ts` `triggerMatches('REGISTRATION_INCOMPLETE'/'ONBOARDING_INCOMPLETE', {registrationComplete:false})` → match | `apps/api/test/control-center-r11-09-followup-scheduler.int.spec.ts`: synthetic org `fu_r11_09_eg` (LIVE partner connection, no activated application), rule `REGISTRATION_INCOMPLETE` → `INTERNAL_TASK`; after `runDue`: one run `EXECUTED`, `taskId` truthy, exactly **one** `customerSuccessTask`; double-run idempotent; cooldown blocks second fire; flag OFF creates no run/task; unavailable facts create no task. `apps/api/test/control-center-r11-05-followup-facts.int.spec.ts`: forged client facts cannot suppress the SoR-backed `REGISTRATION_INCOMPLETE` run. `apps/api/src/ops/provider-followup-scheduler.unit.spec.ts`: jobs only when both `JOBS_ENABLED` and the follow-up env flag are on; trigger matches `ONBOARDING_INCOMPLETE` with `registrationComplete:false`. |
| Task is **completable** | Follow-up `INTERNAL_TASK` executes into a persisted `customerSuccessTask` (`apps/api/src/ops/provider-followup.service.ts` `executeRunInternal`, `kind: 'TASK'`, `category: 'ACTIVATION'`, `status` default OPEN, `dueAt` +72 h, run `EXECUTED` + `taskId`); the CS task API `PATCH .../tasks/:id` (`control-center-customer-success.service.ts` `patchTask` → `planTaskPatch`) allows the legal `OPEN → IN_PROGRESS → DONE` lifecycle with revision OCC and sets `closedAt` | `apps/api/test/control-center-customer-success.int.spec.ts` (`persisted task + escalation lifecycle with revisions, tiers and audit`): PATCH `IN_PROGRESS`, escalate, PATCH `DONE` returns 200 with `closedAt`, illegal transition 409; `control-center-customer-success.unit.spec.ts` `planTaskPatch` OPEN→DONE / ILLEGAL_TRANSITION cases |
| Is **audited** | `provider-followup.service.ts` `audit(u, 'provider_followup.run_executed', runId, {actionKind, taskId, ...})` on task creation; scheduler writes `provider_followup.scheduler_tick` audit; `control-center-customer-success.service.ts` `patchTask` writes `customer_success.task_updated` with `{orgRef, events, status, escalationLevel}` | CS int test asserts the audit count (4 rows across `customer_success.escalation_created` / `task_updated` / `task_escalated` for the task, including the DONE update); no dedicated assertion of `provider_followup.run_executed` in the scheduler int test (code inspection only) |

**PR / SHA / repo:** marketplace PR #360, merge `70fbe86dd661c728a2c0e4ae0e3c7c7b7847f314` (title `feat(ops): R11-09 durable provider follow-up scheduler (#360)`), repo `mshall/kiorly-marketplace`.

**Residuals recorded for the owner (why MERGED only):**
- The durable scheduler and manual `run-due` are **flag-OFF by default** (`CONTROL_CENTER_PROVIDER_FOLLOWUP_AUTOMATION_ENABLED` + `JOBS_ENABLED` for the background job) and were exercised in fixture/integration tests only; no hosted run, no live external messaging, no financial mutation, no deploy.
- The follow-up-generated task's completion is covered by the general CS task lifecycle test, not by a single end-to-end test that completes the scheduler-created task and reads back both audit rows; `provider_followup.run_executed` is asserted by code inspection, not by test.
- The target org in the scheduler test is a LIVE connection with no activated provider application (registration/onboarding incomplete); it is not a self-signup form draft.

**Next action:** Owner review pending. Next: add one integration test that completes the scheduler-created `customerSuccessTask` to `DONE` and asserts `provider_followup.run_executed` + `customer_success.task_updated` audit rows, then exercise on a deployed TEST build under the normal flag gate. `MERGED` is merged code + recorded-test evidence only — not `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`.

## 3. Negatives — 60 rows remain `NOT_STARTED`

The machine-readable one-line gaps are in `_docs/closure-32/discovery/wave41-s24.json`. Summary by row:

| Row | Gap after wave 41 |
|---|---|
| S24-R001 | Merged CRM #356 creates a prospect with source and one PROSPECT history row, but a lead is not linked to an organization until conversion (`linkedOrgRef` null at creation) and no test asserts a timestamped lead funnel event linked to organization + source. |
| S24-R002 | CRM #356 writes a `GrowthProviderProspectHistory` row with `toStage`/`actor`/`at` when a synthetic prospect is marked QUALIFIED, but the r11-11 history assertion maps/checks stage names only (not the QUALIFIED entry, timestamp or actor) and there is no dedicated qualified funnel event test. |
| S24-R003 | No signup funnel event or one-per-organization assertion; clinic signup unchanged since `bee12e70`; CRM `REGISTERED` is a manual prospect PATCH. |
| S24-R004 | No verification funnel event with timestamp and duplicate-dedup test; task VERIFIED status/audit is not a funnel event. |
| S24-R005 | No configuration funnel event linked to organization and actor; CRM ONBOARDING stage is a manual prospect PATCH; clinic ON-04 checklist unchanged. |
| S24-R006 | #370 projects Migration Hub job stage/readiness per organization, but no migration start/completion funnel events and no greenfield-bypass event test. |
| S24-R007 | No first-real-transaction event exactly once per org; CRM ACTIVATED PATCH and migration stage are not transaction completions. |
| S24-R008 | No weekly-active computation recordable per published definition / cohort-week recompute; provider-360 activity bucket is recency classification only. |
| S24-R009 | No paying funnel event timestamped per org on actual paid evidence; provider-360 subscriptionStatus is a status projection. |
| S24-R010 | No retention status recorded per cohort/window from events with recompute; #354 app-growth retention is patient-subject; clinic PA-05 unchanged. |
| S24-R011 | No expanded event with before/after evidence; #364 plan/offer lifecycle is catalogue administration, not per-provider expansion events. |
| S24-R012 | No provider referral event linking referring and referred orgs; patient referrals unchanged, CRM has no referral link event. |
| S24-R013 | CRM history returns `at`, but the r11-11 test maps only `to`; no test reads back an immutable provider funnel-event timestamp. |
| S24-R014 | CRM prospect `source` is not carried on history rows; no test traces a provider signup back to its source. |
| S24-R015 | Reason/note remains optional on CRM prospect and application transitions; no test asserts every transition preserves a readable reason. |
| S24-R016 | CRM history rows carry `actor`, but the r11-11 test casts `{to}` only; no test asserts the actor recorded on every funnel event. |
| S24-R017 | No consent snapshot on provider funnel/record events; CRM history has no consent field; clinic/patient consent unchanged. |
| S24-R018 | CRM prospect history precedes `linkedOrgRef`; #356 no-duplicate-org test checks conversion counts, not funnel events keyed to a unique org or repeat-event dedupe. |
| S24-R019 | No minimal-required-field assertion/oracle; clinic signup DTO/tests unchanged since `bee12e70`. |
| S24-R020 | No partial-signup save/resume with restored data and test in new merged evidence; clinic signup still atomic complete; applicant portal untouched. |
| S24-R023 | No reviewer approve/reject with stored and read-back reason; workspace provider-onboarding-workflow and clinic verification unchanged. |
| S24-R025 | No provider-visible rejection reason read-back test; clinic verification unchanged; CRM `LOST` requires `lostReason` but that is a prospect loss, not an application rejection. |
| S24-R026 | No linked resubmission attempt history; clinic prver unchanged; CRM `RE_ENGAGING` is lead re-engagement, not resubmitting rejected documents. |
| S24-R028 | No system-recorded end-to-end first successful task; CRM `ACTIVATED` is a manual prospect PATCH, not a completed encounter/sale/order; clinic ON-04 unchanged. |
| S24-R029 | No greenfield-migration negative test; clinic import remains optional; #370 migration jobs do not assert greenfield bypass. |
| S24-R030 | No completed-encounter usage counter/test in new merged evidence. |
| S24-R031 | No pharmacy completed-sale usage definition/counter/test in new merged evidence. |
| S24-R032 | No lab processed-order usage definition/counter/test in new merged evidence. |
| S24-R033 | No dental recorded-treatment-stage usage definition/counter/test in new merged evidence. |
| S24-R034 | No radiology completed-examination/report usage definition/counter/test in new merged evidence. |
| S24-R035 | No nursing completed-visit usage definition/counter/test in new merged evidence. |
| S24-R036 | No provider active-usage count and no published four-exclusion definition; #361 meaningful-usage kind exclusions (refresh/health/poll/M2M) are not a login-exclusion count test. |
| S24-R037 | No synthetic/demo tenant exclusion from reported provider metrics or test; #371 only generates SYN- fixtures and guards the DB target. |
| S24-R038 | No provider usage-event dedupe rule/test; #354 duplicate exclusion applies to patient app-growth events. |
| S24-R039 | No provider void-exclusion definition or test in new merged evidence. |
| S24-R040 | No versioned published definition listing logins/synthetic tenants/duplicates/voids linked from an active-usage metric; #361 docs cover activity-signal kinds only. |
| S24-R041 | Provider 360 still exposes `activityStatus` + `lastLogin`/`lastMeaningfulUsage` timestamps; no report field for currently-active separate from last-active with distinct fixture values. |
| S24-R042 | No per-stage provider funnel conversion rate with explicit numerator/denominator matching a fixture; #354 funnel is patient-subject. |
| S24-R043 | No verification-latency metric from application→verified with fixed-clock fixture; PA-03 unchanged. |
| S24-R044 | No first-value timing/value computed from recorded provider events with fixture. |
| S24-R045 | No provider first booking/invoice milestone metric with timestamp, explicit definition and fixture; #354 first bookings are patient-side. |
| S24-R046 | #370 maps a Migration Hub job's `COMPLETED` stage to readiness only; no migration completion rate from initiated vs completed with explicit denominator/fixture. |
| S24-R047 | No active-staff-ratio computation with explicit denominator and fixture. |
| S24-R048 | No matured-trial actual-paid conversion metric/fixture; #361 subscription projection is status classification, not trial-to-paid. |
| S24-R049 | No 30-day provider cohort retention from cohort dates with explicit denominator/fixture; #354 D7/D30 is patient app cohorts. |
| S24-R050 | No 60-day provider cohort retention computation/fixture. |
| S24-R051 | No 90-day provider cohort retention computation/fixture; #354 D90 is patient-subject. |
| S24-R052 | No revenue churn metric from cohort revenue with explicit numerator/denominator/fixture. |
| S24-R053 | No CAC metric with explicit period/source and fixture. |
| S24-R054 | No support-cost-per-activation metric at a declared window with fixture. |
| S24-R055 | No payback-period metric from CAC and contribution/retention inputs with fixture. |
| S24-R056 | #356 adds CRM `RE_ENGAGING` transition rules, but no synthetic test reactivates a dormant provider; no cohort handling or duplicate-organization check. |
| S24-R057 | No provider pause test with active/inactive and retention denominators; #364 `pauseNewSales` is a plan/offer catalogue verb, not a provider pause. |
| S24-R058 | No multi-branch unique-organization activity counting test for provider metrics. |
| S24-R059 | No immature-cohort not-yet-mature labelling/exclusion test; #354 maturity is patient app-growth. |
| S24-R060 | No provider missing-source handling test reporting explicit unknown; #356 tests always pass OUTBOUND/INBOUND and CRM history has no source field. |
| S24-R061 | No provider late-correction attributed to the correct cohort/date with recomputation fixture. |
| S24-R062 | No provider cohort metric fixture keyed to cohort date rather than report date; #354 is patient-subject; clinic PA-05 unchanged. |
| S24-R063 | No provider rate exposing numerator and denominator with zero/ineligible denominators explicit and tested. |
| S24-R064 | No synthetic free-account test asserting paying funnel metrics exclude it; clinic PAID_STATUSES unchanged; #361 subscriptionStatus classification is not a paying funnel test. |

## 4. Verification

- `node --test platform/test/closure32-manifest-integrity.test.ts` — run in this worktree (result recorded in the worker completion report; expected 4 pass / 0 fail).
- `git diff --check` — clean.
- No shared closure-32 manifest/status/scorecard/test file was edited by this worker; only the two new discovery files were added and committed on `swarm/closure32-s24-wave41`.
- Nothing was executed in the marketplace or clinic clones (read-only `git show`/`git grep`/`git diff` only); recorded CI was read via `gh`. No row is `RUNNING`, `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`; no hosted claim; no flag change.
