# Wave 47 — S24 ACQUISITION THROUGH RETAINED USAGE evidence report (W337, 19 Dec 2026)

- **Worker:** W337 (zero-history swarm worker, evidence wave 47)
- **Worktree / branch:** `deepseek-round179b-s24` · `swarm/closure32-s24-wave47` at base `origin/main` `2c6734a4` (workspace)
- **Section:** `S24` — `ACQUISITION THROUGH RETAINED USAGE` (manifest section title; 64 rows)
- **Starting state:** 4 `MERGED` (`S24-R021`, `R022`, `R024`, `R027`) / 60 `NOT_STARTED` (matches the wave-47 assignment: 60 NOT_STARTED of 64; the task text's "3 MERGED" was the pre-wave-41 count).
- **Outcome:** **12 advances to `MERGED`** — `S24-R025` (D-67) and `S24-R030`–`S24-R040` (D-65, 11 rows) — and **48 negatives** remain `NOT_STARTED`. The 4 already-`MERGED` rows are not re-listed.
- **Files written:** only `_docs/closure-32/discovery/wave47-s24.json` and this report. No manifest, status, scorecard, ledger, register, handoff, product, test or flag file was edited; no deploy, data change, push, merge or PR.

## 1. Method and refs inspected

Re-read every remaining `NOT_STARTED` S24 row's `requirement`, `acceptanceAssertion`, `reproduction` and the prior negative in `_docs/closure-32/discovery/wave41-s24.md` / `.json` (twenty-fifth pass, W286), plus the baseline `S24_BASELINE_2026-12-17.md` and the D-65/D-67 entries in `_docs/closure-32/decisions/DIRECTIVE_IMPLEMENTATION_BACKLOG_2026-12-19.md` (mapping of D-65 to S24-R030–R040 and D-67 to S24-R025/R026/R023). Then inspected new merged evidence after the wave-41 base (`e6616794` marketplace, `f98d3103` clinic):

| Source | Ref inspected | How |
|---|---|---|
| workspace | `origin/main` `2c6734a4` (fetched; base is also `2c6734a4`) | no new commits after base; read manifest, status, decisions, `platform/engines/provider-onboarding-workflow.ts` |
| marketplace clone `/Users/shall/Documents/Peraonal/Work/kiorly-marketplace` | `origin/main` `31b3c9e6` (fetched; was `e6616794`) | read-only `git log`, `git show`, `git diff`, `git grep` on `origin/main`; nothing checked out or changed |
| clinic clone `/Users/shall/Documents/Peraonal/Work/kx-depth/v6-clinic-ff-quota` | `origin/main` `cca337fa` (fetched; was `f98d3103`; latest code `87823f9d`) | read-only `git log`, `git diff --stat f98d3103 origin/main -- apps/api/src apps/web/src`; nothing checked out or changed |
| migration-hub clone `/Users/shall/Documents/Peraonal/Work/kx-depth/kiorly-migration-hub` | `origin/main` `e38c88b5` (PR #10) | read-only `git show --stat`, `git grep` on the PR commit; nothing checked out or changed |
| GitHub metadata | `gh pr view`, `gh run list`, `gh run view --json jobs` | read-only; see CI note below |

Marketplace first-parent commits merged after the wave-41 base (`git log origin/main --first-parent --since=2026-12-18T10:00Z`), reviewed for S24 relevance:

| PR / commit | Title | S24 relevance |
|---|---|---|
| **#404 `6012d2e3`** (`5c1e0b0d` merge #380) | feat(metrics): D-65 versioned active-usage definitions per vertical + wired adoption count | **R030–R040 advances** (below) |
| **#401 `3a48cb00`** | feat(applications): D-67 applicant-facing rejection reasons and unmet requirements | **R025 advance** (below); R023/R026 negatives |
| #389 `138fe88f` (head `430d56d4`/`e2d0dcf9`) | feat(growth-metrics): V7-J measurement with T12 reconciliation | patient Passport growth metrics (subjects, patient signup/first task/return); not provider acquisition/usage/retention → negatives |
| `047873bc` D-71 | canonical versioned customer-health definition with severe safety/reliability override | CS health score; retention dimension from renewal/trial dates; not cohort retention, active-vs-last-active or unit metrics → negatives |
| `ad475b6e` D-62 | acquisition-fee / processing-fee / tax-config kernel | fees config only, no S24 metric → negatives |
| `077afb86` D-61 | subscription downgrade credit kernel | billing credit only → negatives |
| `978e3715` D-69, `d146f351` D-34, `d8a18fdb` D-37 | diagnostics opt-in, flag governance, progressive flag availability | none S24 |
| `68685317` D-72, `31b3c9e6` D-73 | support root-cause taxonomy; measured support workload/reopen/resolution | D-73 measures ticket workload/reopen quality, not support cost per activation or retention → R054 etc. negatives |
| `5c1e0b0d` V5-E, `4994ade7` V6-C, `2f3cc2c1` #406, `baf78fec` #388, `14388155`, `ce7f7e4c`, `1f64d4d1`, `fd0635de`, `649c2184`, `34aee667`, `05781395`, `faded5f4`, `2b9da278` | provider entitlements/sites/domains, public early access, organizer, family hub, expenses, SEO, shadow run, subdomains | product/UI/billing features, no S24 funnel, usage-definition, retention metric or cohort test |
| rest (`d2d9d548`, `c00b96bf`, `47ef4bd9`, etc.) | patient health features | patient-subject, not S24 provider metrics |

Clinic code changes after `f98d3103` (D-50 `3174e0fe`, D-45/46 `f3f934d1`, D-47 `f02b8377`, D-48 `89799128`, D-51 `75a0f5d5`, D-52 `de2bf4df`, D-53 `87823f9d`, forced MFA `2d234d7d`, passport preview) are auth/scope/support-masking/export-control/MFA only; no signup, onboarding, verification, provider-growth or usage change. Migration Hub PR #10 `e38c88b5` adds a durable job journal, fencing and server-derived rehearsal evidence for the migration API plus queue entry MH-SUP02 — no onboarding funnel event, no initiated-vs-completed migration-completion rate, no greenfield bypass. Workspace had no commits after the base.

**Recorded CI (status metadata only, not re-run here):**
- D-65 PR #404 (`gh pr view`): `state MERGED`, `mergeCommit.oid 6012d2e380cde5041f6b58b44342b516106b544d`, `mergedAt 2026-12-19T10:12:55Z`. `gh run list --commit 6012d2e3 --workflow ci` → run **`50474907847`** conclusion **success**; jobs `api` (`155744067695`) and `api-integration (1)`–`(8)` all success. (`Deploy to kx-test` run `50475027053` conclusion **skipped**.)
- D-67 PR #401 (`gh pr view`): `state MERGED`, `mergeCommit.oid 3a48cb007c310ac3489886dc021dc10aba55edc7`, `mergedAt 2026-12-19T07:20:40Z`. `gh run list --commit 3a48cb00 --workflow ci` → run **`50459245516`** conclusion **success**; jobs `api` (`155696305265`) and `api-integration (1)`–`(8)` all success. (multiple `Deploy to kx-test` runs skipped.)
- Note: `gh run view --job <id> --log` returned empty output in this environment, so CI evidence is cited as recorded run/job status metadata on the exact merged commit; the test assertions below are read from merged test source via `git show origin/main:...`.

## 2. Advances — 12 rows to `MERGED`

### 2.1 D-65 — S24-R030 to S24-R040 (11 rows)

**Merged artifact:** marketplace PR **#404**, merge commit **`6012d2e380cde5041f6b58b44342b516106b544d`** (repo `mshall/kiorly-marketplace`, parent `047873bc`, on `origin/main` first-parent line via #380 merge `5c1e0b0d`), title `feat(metrics): D-65 versioned active-usage definitions per vertical + wired adoption count`.

| File (at `6012d2e3`) | Role |
|---|---|
| `apps/api/src/ops/active-usage.ts` (new, 596 lines) | version `ACTIVE_USAGE_DEFINITION_VERSION = '2026-12-19.v1'`; six vertical definitions (`ACTIVE_USAGE_DEFINITIONS`) each with ONE completion event + completion status; 7/30/90-day inclusive trailing windows; `evaluateActiveUsage`, `activeUsageExclusionOf`, `buildActiveUsageSnapshot`, `evaluateCompletionAggregate`, `isSyntheticUsageOrg`, `activeUsageRuleText` |
| `apps/api/src/ops/active-usage.unit.spec.ts` (new, 427 lines) | synthetic fixtures with fixed `NOW = 2026-12-19T12:00:00Z` covering version, per-vertical counting, non-completion proxies, window boundaries, exclusions (synthetic, cancelled/void, automated, auth, dedupe), deterministic snapshot, partner aggregate guard |
| `apps/api/src/ops/control-center-product-adoption.ts` (+ tests) | wired into OPS-02 `projectProductAdoption`: `activeUsage` (versioned evaluation), `featureUtilization.definitionVersion`/`basis` (`COMPLETION` vs `LEGACY_OPERATIONAL_PROXY`), `standaloneAdoption.inWindow`; `buildAdoptionReport` adds `activeUsageOrgs`, `byVertical[v].activeUsageOrgs`, `activeUsageDefinitionVersion` |
| `Docs/CONTROL_CENTER.md` (§ D-65 lines 286–301) | published rule: per-vertical table, 7/30/90 windows, exclusions fail-closed, residuals |
| `control-center-customer-success.service.ts` / `control-center-customer-success.ts` / `product-adoption-partner-enrichment.ts` | CS facts carry registry-heuristic `syntheticOrg`; legacy `workflowUtilizationOf` explicitly labelled legacy proxy; partner-reported `standaloneWindowDays` carried so a 90-day count is never shown as 30-day |

Wired behavior: only the vertical's completion event + completion status in its own vertical and in-window counts; partner-reported completion aggregates are admissible only for their own vertical and matching reported window and non-synthetic org; bookings, holds, paid-only orders, processed inbound messages, confirmations, logins, synthetic data, cancelled/voided transactions and automated events are excluded or fail closed; legacy operational proxies stay visible only with `basis: 'LEGACY_OPERATIONAL_PROXY'`, `definitionVersion: null`, and never contribute to `activeUsage`.

| Row | Acceptance assertion | Merged evidence + test assertion (source read at `origin/main`) |
|---|---|---|
| S24-R030 | Encounter counted for Clinic only when completed; synthetic test confirms completed count and in-progress do not. | `CLINIC` = `CLINICAL_ENCOUNTER_COMPLETED` + status `COMPLETED` only. `active-usage.unit.spec.ts` "each vertical counts only its own completion event and completion status (no booking/hold/paid proxy)" asserts the completed CLINIC fixture `count 1`, `active true`; "rejects mere bookings, holds, paid-but-not-completed..." asserts `CONFIRMED` and `CHECKED_IN` proxies `NOT_COMPLETED`, `count 0`; snapshot asserts CLINIC `activeOrgs 1` at 7 days (3 orgs). |
| S24-R031 | Sale counted for Pharmacy only when completed; synthetic test confirms. | `PHARMACY` = `PHARMACY_SALE_COMPLETED` + status `DISPENSED`. Canonical fixture counts 1; `PAID`, `OUT_FOR_DELIVERY`, `PARTIALLY_FULFILLED` excluded as `NOT_COMPLETED`; snapshot asserts `pharmacy-paid-only` not active and `pharmacy-1` active. |
| S24-R032 | Order counted for Lab only when processed; synthetic test confirms. | `LAB` = `LAB_SERVICE_COMPLETED` + status `RESULT_RELEASED` (alias `LAB_RESULT_RELEASED`). Canonical fixture counts 1; `SUBMITTED`, `COLLECTED` excluded as `NOT_COMPLETED`; snapshot asserts lab-1 active at 30 days and not at 7. Approved D-65 wording maps the prompt's "processed order" to completed laboratory service (result released); no status literally named `PROCESSED` counts (recorded divergence). |
| S24-R033 | Dental treatment stage counted only when recorded; synthetic test confirms. | `DENTAL` = `DENTAL_TREATMENT_OR_PROCEDURE_COMPLETED` + status `COMPLETED`; canonical fixture counts 1; `CONFIRMED`, `HELD` excluded as `NOT_COMPLETED`; snapshot asserts dental-1 active at 7 days. Approved D-65 policy direction defines Dental usage as completed treatment/procedure rather than the prompt's "recorded treatment stage" (documented divergence; no separate stage-recorded counter). |
| S24-R034 | Radiology counted only when examination/report completed; synthetic test confirms. | `RADIOLOGY` = `RADIOLOGY_EXAMINATION_COMPLETED` + status `REPORT_RELEASED`; canonical fixture counts 1; `CONFIRMED` excluded as `NOT_COMPLETED`; snapshot asserts radiology-1 active. |
| S24-R035 | Nursing visit counted only when completed; synthetic test confirms. | `NURSE` (aliases `NURSING`, `HOME_NURSING`, `HOME-NURSING`, `LAB_NURSE`) = `NURSING_CARE_VISIT_COMPLETED` + status `COMPLETED`; canonical fixture counts 1; `CONFIRMED` excluded; snapshot asserts `HOME_NURSING` org active at 7 days. |
| S24-R036 | Synthetic login excluded from active-usage counts per published definition; test confirms. | `AUTHENTICATION_EVENT_TYPES` (LOGIN, LOGOUT, SIGN_IN, SESSION_*, TOKEN_REFRESH, REFRESH, PASSWORD_RESET, MFA_*, OAUTH_CALLBACK, SSO_LOGIN ...) + `isAuthenticationOnly` → `AUTH_ONLY`. Unit test loops every auth kind asserting `active false`, `count 0`, `excluded.AUTH_ONLY 1`, incl. `LOGIN` with status `COMPLETED`; `activeUsageRuleText()` names mere authentication as excluded. |
| S24-R037 | Synthetic/demo tenant excluded from reported metrics per published definition; test confirms. | `isSyntheticUsageOrg()` heuristic (orgRef `synth-`/`synthetic:`/`synthetic-`/`fixture-`, or createdBy/legalName/registrationAuthority patterns); `orgSynthetic` → `SYNTHETIC_ORG`, `isSynthetic` → `SYNTHETIC_EVENT`. Unit test asserts synthetic org never counted in snapshot (`excludedOrgs.synthetic 1`, all windows `activeOrgs 0`); `control-center-product-adoption.unit.spec.ts` asserts `syntheticOrg: true` → `count 0`, `active false`, `exclusion SYNTHETIC_ORG`, `inWindow 0`; CS org facts now carry `syntheticOrg`. |
| S24-R038 | Duplicate events excluded per published definition; test confirms count unchanged. | `evaluateActiveUsage` dedupes by non-empty source `id` (order-independent ignored), increments `excluded.DUPLICATE`; test "deduplicates by source id..." asserts two records with id `e1` → `count 1`, `DUPLICATE 1`, `active true`; reversed order gives identical result; rows without id stay separate. `DUPLICATE` is an exported exclusion reason. |
| S24-R039 | Voided transactions excluded per published definition; test confirms count unchanged. | `ACTIVE_USAGE_CANCELLED_STATUSES` includes `VOID`, `VOIDED`, `CANCELLED`, `CANCELED`, `REVERSED`, `REFUNDED`, `REJECTED`, `EXPIRED`, `NO_SHOW`, `ABANDONED`, `FAILED`, `DECLINED`, `CHARGEBACK`; `isCancelled` flag honoured. Unit test loops every status asserting `active false`, `count 0`, `excluded.CANCELLED 1`; cancelled flag overrides `COMPLETED`; docs list cancelled/voided exclusion. |
| S24-R040 | A versioned published definition lists the four exclusions and is linked from the active-usage metric. | Version `2026-12-19.v1` (`ACTIVE_USAGE_DEFINITION_VERSION`); `Docs/CONTROL_CENTER.md` publishes the D-65 versioned definition section; `activeUsageRuleText()` is the human-readable rule; the definition's exclusion reasons cover logins (`AUTH_ONLY`), synthetic tenants (`SYNTHETIC_ORG`/`SYNTHETIC_EVENT`), duplicates (`DUPLICATE`, source-id dedupe) and voids (`CANCELLED` statuses); linked from the metric via `ProductAdoptionProjection.activeUsage.version`, `featureUtilization.definitionVersion` and `buildAdoptionReport.summary.activeUsageDefinitionVersion`; tests assert the version read-back. |

**Residuals recorded for the owner (why `MERGED` only):**
- D-65 is a pure deterministic definition/evaluator on caller-supplied records plus the partner-reported completion aggregate; **DB-level completion adapters for the seven source statuses are not built** and the synthetic-organisation flag is not on every read path (stated in `Docs/CONTROL_CENTER.md` residual).
- The CS `adoption_bookings` indicator / `workflowUtilizationOf` still reads legacy proxies (confirmed bookings, processed inbound events) and is **not** canonical active usage; OPS-02 `activeOrg` still means LIVE/ACTIVATED, not usage. Legacy proxies remain visible but labelled `LEGACY_OPERATIONAL_PROXY` with `definitionVersion: null`.
- The prompt's wording for Lab ("processed order") and Dental ("recorded treatment stage") is replaced by the approved D-65 definitions (completed laboratory service with result released; completed treatment/procedure); the divergence is recorded, not silently aligned.
- The published prose exclusion paragraph names synthetic/cancelled/automated/auth; duplicates are listed as dedupe/exclusion reason in the versioned code definition and docs test list.
- Existing OPS-02 flags are unchanged (default OFF); no hosted run, no deployed TEST evidence, no flag change; `MERGED` is merged code + recorded merged-tree tests only — not `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`.

**Next action (owner):** review the versioned definition and the approved wording divergence; add the per-vertical DB-level completion adapters and exercise the adoption metric on a deployed TEST build under the existing flags.

### 2.2 D-67 — S24-R025 (1 row)

**Merged artifact:** marketplace PR **#401**, merge commit **`3a48cb007c310ac3489886dc021dc10aba55edc7`** (repo `mshall/kiorly-marketplace`, parent `077afb86`, on `origin/main`), title `feat(applications): D-67 applicant-facing rejection reasons and unmet requirements`.

| Requirement element | Merged artifact | Test evidence |
|---|---|---|
| Rejecting an application with a reason requires a valid public reason code and stores it | `provider-applications.controller.ts`: `POST /api/v1/provider-applications/:id/transitions` with `applicantReasonCode` only valid with `to=REJECTED` (else 400 `APPLICANT_REASON_NOT_ALLOWED`), routes to `ProviderApplicationsService.rejectApplication`; `provider-rejection.ts` closed 6-code vocabulary `APPLICANT_REJECTION_REASONS` (`MISSING_DOCUMENTS`, `DOCUMENTS_NOT_ACCEPTED`, `INFORMATION_MISMATCH`, `REQUIREMENTS_NOT_MET`, `VERIFICATION_NOT_CONFIRMED`, `NOT_APPROVED`); invalid/internal/free-text code → 400 `INVALID_REJECTION_REASON` and no dispatch; stores strict token `applicant-rejection:v1:<code>` as engine history `note` (`applicantRejectionNote`) | `provider-rejection.unit.spec.ts`: `rejectApplication` gate accepts every public code and sends only the strict token; refuses `HIGH_RISK`, `KYC_REJECT`, `OPS_REJECTED`, free text, etc. with 400 and dispatches nothing. `provider-rejection.int.spec.ts` (3 HTTP cases): `HIGH_RISK` → 400; `MISSING_DOCUMENTS` → 200 `REJECTED`; stored history last entry `{to:'REJECTED', note:'applicant-rejection:v1:MISSING_DOCUMENTS'}` |
| Reason is visible to the provider (applicant portal) and recorded with unmet requirements | `applicant-portal.service.ts` adds `rejection` to the draft view for `REJECTED` applications via `applicantRejectionFor(record)`; `applicant-rejection.ts` returns `{reasonCode, messageKey, missingRequirements[]}` where missing requirements are mandatory tasks not VERIFIED/SUPERSEDED; internal risk signals/notes/scores never serialised; legacy free-text codes degrade to `NOT_APPROVED`; web `ApplyPage.tsx` renders localized rejection banner + `apply.*.json` en/ar/fr/es | `provider-rejection.int.spec.ts`: GET `/api/v1/applicant/drafts/:id` returns `rejection.reasonCode MISSING_DOCUMENTS`, `messageKey apply.rejection.MISSING_DOCUMENTS`, `missingRequirements` for all uploaded mandatory docs; serialized view contains none of `KYC_REJECT`, `NAME_MISMATCH`, `riskSignals`, `duplicateScore`, `0.87`, `synthetic`, token; legacy free-text rejection shows `NOT_APPROVED` and never echoes internal text; applicant `apply.test.tsx` 25-line addition covers banner |

**Residuals recorded for the owner (why `MERGED` only):**
- `applicantReasonCode` is **optional** on the transitions endpoint: a rejection without it still succeeds (legacy path; engine unit helper `rejected()` with no reason returns `REJECTED`) and the applicant then sees the generic `NOT_APPROVED` fallback. A specific reason is therefore not strictly mandatory at the API level; the fallback guarantees the provider always has a public reason.
- Resubmission after rejection and applicant appeal are **not implemented** (PR body residual: "resubmission after rejection not implemented (terminal); no applicant appeal endpoint"); the integration test asserts `POST drafts/:draftId/resubmit` → 409 `NOTHING_TO_RESUBMIT` and document upload → 409 `APPLICATION_LOCKED`. Internal `riskSignals` remain on the stored record contract (never returned to applicant).
- Integration test opens the applicant portal flag `kiorly.provider_applicant_portal` only through the `TEST-FIXTURE` gate; no hosted run, no flag change, no deploy.

**Next action (owner):** make a public rejection reason code mandatory for every rejection path and add the linked resubmission/appeal flow; then exercise the applicant-portal view on a deployed TEST build under the normal gate. `MERGED` only.

## 3. Negatives — 48 rows remain `NOT_STARTED`

The machine-readable one-line gaps are in `_docs/closure-32/discovery/wave47-s24.json`. Summary after new merged evidence:

| Row | Gap after wave 47 |
|---|---|
| S24-R001 | No timestamped lead funnel event linked to organization + acquisition source with test; CRM prospect history still precedes linkedOrgRef (only PROSPECT row at creation); D-65/D-67 add no lead event. |
| S24-R002 | No qualified funnel event with timestamp and actor read-back test; CRM prospect PATCH history (r11-11) unchanged since wave 41; D-65 emits no funnel events. |
| S24-R003 | No provider signup funnel event / one-per-organization assertion; V7-J growth-metrics signup events are patient Passport subjects, not provider organizations. |
| S24-R004 | No verification funnel event with timestamp + dedupe test; D-67 only records a rejection reason token, not a verification event. |
| S24-R005 | No configuration funnel event linked to org and actor; readiness steps/ON-04 unchanged; D-65 defines usage counts only. |
| S24-R006 | No migration start/completion funnel events or greenfield-bypass test; Migration Hub PR #10 (`e38c88b5`) adds durable job journal/fencing/rehearsal evidence but no onboarding funnel events; #370 mapping unchanged. |
| S24-R007 | No first-real-transaction funnel event exactly once per org; D-65 only counts completions in a window, emits no first-transaction event. |
| S24-R008 | D-65 provides a deterministic trailing 7-day active-usage evaluation/snapshot, but no recordable weekly-active funnel status recomputed per cohort week and no such test. |
| S24-R009 | No paying funnel event timestamped per org on actual paid evidence; D-65 active usage is not paying; D-61/D-62 billing kernels emit no paying event. |
| S24-R010 | No retention status recorded per cohort/window from events with recompute; D-71 retention dimension is a CS health indicator from renewal/trial dates, not event-derived cohort retention. |
| S24-R011 | No expanded event with before/after evidence; D-65 counts usage only; D-61 downgrade credit is billing, not expansion instrumentation. |
| S24-R012 | No provider referral event linking referring and referred orgs; no new merged evidence. |
| S24-R013 | No provider funnel event store with immutable timestamp read-back test; D-65 evaluates occurredAt on supplied records but persists nothing; CRM history unchanged. |
| S24-R014 | No acquisition source on provider funnel events / test tracing signup to source; D-65 records have no source field. |
| S24-R015 | No stored/readable reason on every stage transition; D-67 records a structured reason only on application rejection; CRM transition reason remains optional. |
| S24-R016 | No test asserting actor recorded on every provider funnel event; D-65 evaluation has no actor field. |
| S24-R017 | No consent snapshot on provider funnel/record events; D-65 has no consent field; D-67 rejection view has none; clinic/patient consent unchanged. |
| S24-R018 | No persisted funnel events keyed to a unique organization or repeat-event duplicate-organization test; D-65 ignores foreign-org rows but is in-memory only. |
| S24-R019 | No minimal-required-field oracle/assertion; D-67 leaves applicant questions unchanged; clinic signup unchanged. |
| S24-R020 | No partial-signup save/resume restored-data test in new merged evidence; D-67 does not change autosave; clinic signup remains atomic. |
| S24-R023 | D-67 adds application-level rejection reason + applicant read-back only; no document-review approve/reject with stored and read-back reason (per-document review untouched). |
| S24-R026 | D-67 explicitly leaves resubmission unimplemented (rejected terminal); `provider-rejection.int.spec.ts` asserts POST resubmit → 409 `NOTHING_TO_RESUBMIT` and documents locked; no linked resubmission attempts. |
| S24-R028 | No system-recorded end-to-end first successful task for a new provider; D-65 counts completions in a window purely in memory, no persisted first-task event; first-workflow milestone unchanged. |
| S24-R029 | No greenfield-migration negative test in new merged evidence; D-67/D-65 do not touch migration onboarding; Migration Hub #10 adds no greenfield bypass test. |
| S24-R041 | D-65 gives active-usage booleans/counts per 7/30/90-day window; Provider 360 still exposes activityStatus + lastLogin/lastMeaningfulUsage timestamps and no report fields for currently-active vs last-active with distinct fixture values (D-71 only wires health). |
| S24-R042 | No per-stage provider funnel conversion rate with explicit numerator/denominator matching a fixture; D-65 adoption counts are not stage conversion; V7-J funnel metrics are patient-subject. |
| S24-R043 | No verification-latency metric from application→verified with fixed-clock fixture in new merged evidence; D-71/V7-J/D-67 do not compute it; PA-03/OB-19 unchanged. |
| S24-R044 | V7-J time-to-value/first-task is patient Passport subjects (signup→first read-back task), not provider events; D-65 counts window totals; no provider first-value metric/fixture. |
| S24-R045 | No provider first booking/invoice milestone metric with timestamp and definition; V7-J direct_rebooking/first_task are patient-subject; #354/#370 unchanged. |
| S24-R046 | No migration completion rate from initiated vs completed; Migration Hub #10 adds a durable job journal/rehearsal evidence only, no onboarding completion metric or fixture. |
| S24-R047 | No active-staff-ratio computation with explicit denominator and fixture; D-71 adoption dimension is a CS health score, not an active staff ratio; clinic D-53 capability matrix is authz, not ratio. |
| S24-R048 | No matured-trial actual-paid conversion metric/fixture; D-61/D-62 add credit/fee kernels without conversion computation; D-71 trial_window indicator is CS health status. |
| S24-R049 | No provider 30-day cohort retention from cohort dates with explicit denominator/fixture; V7-J return_d7/d30/d90 is patient first-value subjects; D-65's 30-day active-usage window is not cohort retention. |
| S24-R050 | No provider 60-day cohort retention computation/fixture; V7-J measures D7/D30/D90 patient returns, not 60-day provider retention. |
| S24-R051 | No provider 90-day cohort retention computation/fixture; V7-J return_d90 is patient-subject; D-65's 90-day active-usage window is not cohort retention. |
| S24-R052 | No revenue churn metric from cohort revenue with explicit numerator/denominator/fixture; D-61 credit ledger is not churn; D-73 support workload is not revenue. |
| S24-R053 | No CAC metric with explicit period/source and fixture; D-62 acquisition-fee configuration kernel is not customer acquisition cost. |
| S24-R054 | No support-cost-per-activation metric at declared window/fixture; D-73 measures ticket workload/reopen/resolution quality and D-71 support_burden is a health indicator; no cost input. |
| S24-R055 | No payback-period metric from CAC and contribution/retention inputs with fixture; D-61/D-62 billing kernels do not compute payback. |
| S24-R056 | No synthetic test reactivating a dormant provider with cohort handling and no duplicate org; D-67 confirms rejected applications stay terminal, not reactivation; CRM RE_ENGAGING unchanged. |
| S24-R057 | No provider pause test with active/inactive and retention denominators; V5-E provider entitlements/plan matrix does not implement provider pause; D-65 has no pause semantics. |
| S24-R058 | No multi-branch unique-organization activity counting test; D-65 evaluates rows per orgRef but has no multi-branch fixture/assertion; D-71 has no cohort test. |
| S24-R059 | No provider immature-cohort not-yet-mature labelling/exclusion test; V7-J maturity is patient-subject; D-71 has no cohort maturity computation. |
| S24-R060 | No provider missing-source handling test reporting explicit unknown; D-65 records have no acquisition source; D-67 invalid reason codes are not source handling. |
| S24-R061 | No provider late-correction attributed to correct cohort/date with recomputation fixture; D-65 deterministic recompute with fixed now is not a late-correction test. |
| S24-R062 | No provider cohort metric keyed to cohort date; D-65 windows are trailing [now-days, now]; V7-J is patient-subject; clinic PA-05 unchanged. |
| S24-R063 | No provider rate exposing numerator and denominator with zero/ineligible denominators explicit; D-65 emits counts/excluded rows not rates; V7-J numerator/denominator is patient-subject; D-71 score is not a rate. |
| S24-R064 | No synthetic free-account test showing paying funnel excludes it; D-65 active usage is not paying; D-62 zero-default direct-booking fees is not a paying-funnel exclusion test. |

## 4. Verification

- `node --test platform/test/closure32-manifest-integrity.test.ts` — 4 pass / 0 fail (run in this worktree after writing the two files; result recorded in the worker completion report).
- `git diff --check` — clean on the two added files.
- No shared closure-32 manifest/status/scorecard/ledger/handoff/test/product file was edited by this worker; only `wave47-s24.json` and `wave47-s24.md` were added and committed on `swarm/closure32-s24-wave47` (commit message `docs(closure32): wave47 evidence — S24`). No push, merge or PR.
- Nothing was executed in the marketplace, clinic or migration-hub clones (read-only `git show`/`git grep`/`git diff` only); GitHub recorded CI was read via `gh` metadata. No row is `RUNNING`, `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`; `deployedBuild` is `""`; no flag change; no hosted claim.
