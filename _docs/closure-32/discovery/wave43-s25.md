# Wave 43 — S25 SCALABLE SUPPORT evidence re-evaluation (W298, 19 Dec 2026)

- **Section:** S25 SCALABLE SUPPORT — 44 rows in `_docs/closure-32/CLOSURE32_MANIFEST.json`; 6 already `MERGED` (S25-R007, R009, R013, R024, R026, R027 — not re-listed), 38 `NOT_STARTED` on entry.
- **Worktree:** `swarm/closure32-s25-wave43` at `6fb7428f` (workspace `origin/main` is the same commit; no new workspace commits since the prior pass). Doc-only pass; only this report and its JSON sibling were written. No manifest/status/shared file edited; no flag, deploy, or hosted claim.
- **Sources read (read-only):**
  - workspace `platform/`, `_docs/closure-32/**` in this worktree;
  - clinic clone `/Users/shall/Documents/Peraonal/Work/kx-depth/v6-clinic-ff-quota` at `origin/main` `73b2bed2` via `git show`/`git grep`/`git diff` (no checkout/run);
  - marketplace clone `/Users/shall/Documents/Peraonal/Work/kiorly-marketplace` at `origin/main` `e6616794e393ca5ff666e30e4f237ce9f2b4a5b6` via `git show`/`git grep`/`git diff` (no checkout/run);
  - recorded Marketplace main `ci` run **50371434734** at `e6616794e393ca5ff666e30e4f237ce9f2b4a5b6`, conclusion **success**; job logs downloaded with `gh api` and grepped locally (not re-run here).
- **Outcome:** **3 rows advanced to `MERGED`** — **S25-R003** (user-visible status board), **S25-R011** (repeat issue detection with occurrence count and correlation grouping), **S25-R014** (explainable customer health). **35 rows remain `NOT_STARTED`**. No row is `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`; `deployedBuild` is empty on all three.

## What changed since the 26th pass (W229)

- **Clinic:** `git diff a1a7cbbb..origin/main` over `apps/api/src/{support,onboarding,business-growth,onboarding}`, `apps/web/src/features/{support,help,guide}` and `Docs/{HELP_CENTRE,SUPPORT_OPS,GUIDE_BOOK,ONBOARDING}.md` is **empty** at clinic `origin/main` `73b2bed2`; the only changed S25-adjacent files since W229 are unrelated Passport portal docs/tests and plans tests. No new clinic S25 evidence; W229's six clinic advances stand, all its clinic negatives stand.
- **Workspace:** `HEAD` = `origin/main` = `6fb7428f`; `platform/` unchanged since the prior pass. No new workspace evidence.
- **Marketplace:** the 18 Dec merges (PRs #354–#378) were read. The S25-relevant surfaces are not new except CS service extensions; W229 had not examined Marketplace at all, and the S25 discovery baseline (17 Dec, `4dd25045`) recorded several Marketplace surfaces without advancing or rejecting them. Re-evaluation of `origin/main e6616794` found three rows whose acceptance assertions are met by merged Marketplace code + tests that passed in main `ci` run 50371434734:
  - public `/status` board (`apps/web/src/info/TrustExtras.tsx`, routed at `apps/web/src/App.tsx:270`, tested in `apps/web/src/__tests__/depth-j.test.tsx` "service status board (T20)");
  - Control Center exception lifecycle (`apps/api/src/ops/control-center-exception-map.ts`, tested in `control-center-exception-map.unit.spec.ts`);
  - Control Center Customer Success org profile with indicator explanations (`apps/ops/src/pages/ControlCenterCustomerSuccessOrgPage.tsx`, tested in `apps/ops/src/__tests__/customer-success.test.tsx`).
- **18 Dec PRs examined that did not change the judgment:** #354/#355/#365 (Passport V3 g2/g4/g5), #362 (Unified Business Calendar), #364 (Commercial Management lifecycle), #360 (provider follow-up scheduler), #375 (provider domains), #376 (brand assets), #377 (launch-gate registry), #378 (migration-prefix fix). Marketplace help files changed only by adding the calendar capability/feature-map entry (#362). No new diagnostics, ticket reopen/confirm, root-cause taxonomy, defect link, workload/staffing/seasonality/deflection or guardrail code was added.

## Advanced (3 → MERGED)

### S25-R003 — Status

- **Acceptance assertion:** "A user-visible status surface shows current service status and active incidents."
- **Merged evidence (Marketplace PR #118, `7c49dcfa8e4cb140fab3cd66f0c803a3dae33262`; present at `origin/main` `e6616794`):**
  - `apps/web/src/App.tsx:270` routes public `/status` to `InfoPage slug="status"`; `apps/web/src/info/extras.tsx:135` maps `status: StatusBoard`; `apps/web/src/info/TrustExtras.tsx` `StatusBoard` (lines 59–114) renders the overall status chip + `asOf`, all six components with state/freshness/sampled availability (UNKNOWN when unmeasured, explicit "old, so the state is unknown" for stale, percentage only when the API sends one), and the published incident/maintenance history (`status-history`, lines 99–110) with component, `startsAt` timestamp, ongoing/resolved state, localized title/body.
  - `apps/api/src/status/status.service.ts` composes `publicStatus` with `history: publicHistory(rows, now)` (`status-core.ts` `publicHistory` lines 76–82 returns published events from the last 90 days, newest first, with `startsAt/endsAt/resolvedAt`).
- **Tests (recorded green in main `ci` run 50371434734 at `e6616794e393ca5ff666e30e4f237ce9f2b4a5b6`):**
  - `apps/web/src/__tests__/depth-j.test.tsx` "service status board (T20)" (lines 71–116): 4 tests covering unmeasured→UNKNOWN with no invented uptime, measured age/staleness/percentage, "lists published incidents and maintenance with their end", and honest failed-load message; full file 13 tests passed in job 155399420867 (`✓ src/__tests__/depth-j.test.tsx (13 tests)`).
  - `apps/api/src/status/status-core.unit.spec.ts` PASS in job 155399420642.
  - `apps/api/test/status-support.int.spec.ts` PASS in job 155399420783.
- **Residuals:** public status API/board only (no hosted/pilot verification); the history entry has one `startsAt` per event and no timestamped update timeline, so **S25-R010 remains `NOT_STARTED`**; no clinic/provider-facing status surface found.

### S25-R011 — Repeat issue detection

- **Acceptance assertion:** "Repeated instances of the same issue are detected and grouped with an occurrence count."
- **Merged evidence (Marketplace PR #303, `3513ed593221ea0f9bdebcd93ae3609833018464`; extended by PRs #307/#317; present at `origin/main` `e6616794`):**
  - `apps/api/src/ops/control-center-exception-map.ts` `ExceptionLifecycle.observe` (lines 274–305): finds the existing non-final record for a `dedupeKey` (`find`, lines 265–269), returns `DEDUPED` on a repeat observation of the same queue issue, and on recurrence after verification/cooldown increments `occurrences` (`prev.occurrences++`, line 290), `reopenCount` and `lastSeen`; an identical `(key, observedAt)` is ignored idempotently.
  - `correlate()` (lines 408–415) groups related open exceptions from two or more queues of a `CORRELATION_GROUPS` set into one `groupId`; `view()` (lines 426–432) exposes `occurrences`, `reopenCount`, `groupId`, state and audit.
- **Tests:**
  - `apps/api/src/ops/control-center-exception-map.unit.spec.ts` — "one record per queue; repeat observations are counted; an identical observation is idempotent; an older one is ignored" (lines 133–141, asserts `occurrences: 2` after two observations of `cc:queue:outbox`) and "correlates open exceptions from two or more queues of one group, and not a single one" (lines 149–158, asserts `groupId: 'integration-health'`, single open exception not grouped).
  - `apps/api/src/ops/control-center-exception-feed.unit.spec.ts` — role feeds/no-leak/flag-OFF suite.
  - Recorded green in main `ci` run 50371434734: api job 155399420642 `PASS unit src/ops/control-center-exception-map.unit.spec.ts` and `PASS unit src/ops/control-center-exception-feed.unit.spec.ts`.
- **Residuals:** the surface is the ops-side Control Center exception lifecycle/role feeds (persona: support operations lead), not user support tickets; the guest-ticket repeat link (`duplicateOfId`) still has no occurrence count and the lookup never reveals it; the flag `control_center.exception_feed_v1` is default OFF (no flag change made); hosted/flag-on verification pending.

### S25-R014 — Explainable customer health

- **Acceptance assertion:** "Customer health displays a status or score together with the contributing factors and explanation."
- **Merged evidence (present at `origin/main` `e6616794e393ca5ff666e30e4f237ce9f2b4a5b6`; CS UI/test files trace to squashed base `ca526a30838105ad926ed74ea0960305909ad676` / PR #229 and are unchanged by the 18 Dec merges; CS service extended by merged PRs #361/#367/#358):**
  - `apps/ops/src/pages/ControlCenterCustomerSuccessOrgPage.tsx` (lines 143–180): org profile renders the overall health status (`cc-cs-org-overall`) and, under `cc-cs-org-indicators`, one row per contributing indicator with status badge, value, **source** (system of record) and **formula** (the explanation); page doc comment: "OPS-01 org profile: health with explanations".
  - `apps/api/src/ops/control-center-customer-success.ts` (lines 107–126, 216–258, 279–286): `Indicator` carries `status/value/source/formula`; `INDICATOR_CATALOGUE` documents each indicator's source, formula and thresholds; `indicatorsFor(f, now)` is deterministic and `overallHealth` is the worst known status (no weighted score; UNKNOWN/NOT_APPLICABLE excluded).
  - `apps/api/src/ops/control-center-customer-success.service.ts` `org()` returns `health: overallHealth(indicators)` and the full `indicators` array with source/formula.
- **Tests:**
  - `apps/ops/src/__tests__/customer-success.test.tsx` — "renders org profile with indicator explanations" (lines 187–201: asserts overall health `Red`, indicator row contains `ProviderApplication.record`, and support/task figures render); full file 7 tests passed in job 155399420867 (`✓ src/__tests__/customer-success.test.tsx (7 tests)`).
  - `apps/api/src/ops/control-center-customer-success.unit.spec.ts` — "every indicator is documented with a source, a formula and thresholds; indicators carry the same source and formula" (line 48) and "overall health is the worst known status (no weights); UNKNOWN / NOT_APPLICABLE never count" (line 130); PASS in job 155399420642. The companion specs `-final012`, `-sec03`, `-close004` also PASS in the same job.
- **Residuals:** flag `CONTROL_CENTER_CUSTOMER_SUCCESS_ENABLED` is default OFF (no flag change made); the surface is the internal customer-success/support-operations console (matching the row persona), not provider-facing; the explanation is deterministic per-indicator source/formula text rather than narrative causal analysis; hosted/flag-on verification pending.

## Not advanced (35 remaining `NOT_STARTED`)

| Row | Title | Gap against the acceptance assertion (closest artifact observed) |
|---|---|---|
| S25-R001 | Contextual help | Marketplace Control Center ops console has route-keyed, capability-filtered, localized contextual help (OpsLayout.tsx:249 `HelpLink route={pathname}` → `/admin/internal/help/context`; help.service.ts `context()` lines 166–177; `help-center.test.tsx:97-110` and `help.unit.spec.ts` PASS in run 50371434734), but it serves internal console seats only, not the provider end user persona; clinic provider help/guide is role-guide sections + searchable articles without screen/task context. Conservative no-advance; owner decision if ops-console coverage suffices. |
| S25-R002 | Guided troubleshooting | Marketplace help walkthroughs are numbered steps with start/next/skip/resume that only read and never act (`help-center.test.tsx:71-79`); clinic has static per-audit-action hints. No diagnosis flow launchable from help with recorded branches and outcome. |
| S25-R004 | Device diagnostics | No support device diagnostics: clinic telehealth pre-call `DeviceCheck`/WebRTC reconnect is call UX; POS device picker/receipt template are not diagnostics; marketplace has no printer/POS/reconnect self-test or diagnostic report. |
| S25-R005 | Integration health | Closest is the internal Marketplace Integrations Control Center (`apps/ops/src/pages/IntegrationsCenterPage.tsx:83-87`: mode, config ready/not-ready, circuit OPEN/HALF_OPEN/CLOSED, last config check ok/failed + timestamp) — founder/super-admin ops configuration readiness, not a provider-admin per-integration healthy/degraded/down health state with last-check failure reason; clinic integration-failure logs are admin failure rows. |
| S25-R006 | Self-service recovery | No user-completable recovery action restoring the expected state; workspace `platform/engines/self-healing.ts` remains an unwired ops rule table; clinic telehealth ICE restart is call UX. |
| S25-R008 | Accessible knowledge base | Marketplace ops Help Center is searchable/capability-filtered/localized and clinic `/help` is searchable, but no automated or manual WCAG 2.2 AA check covers help pages: ops e2e `ux/responsive-a11y.spec.ts` ROUTES exclude `/help`, `help-center.test.tsx` is functional/RTL only, no manual audit result found. |
| S25-R010 | Incident updates | `/status` board lists published incidents/maintenance with `startsAt` + ongoing/resolved and title/body (`TrustExtras.tsx:99-110`); `publicHistory` exposes `startsAt/endsAt/resolvedAt` only and updates mutate one body/status row without timestamped entries — no timestamped update timeline for an active incident. |
| S25-R012 | Root-cause classification | No defined root-cause taxonomy persisted: only free-text `rootCause` (marketplace `schema.prisma:8653`; workspace `quality-capa`), grep for `rootCauseCategory`/`rootCauseCode`/`ROOT_CAUSE_TAXONOMY` finds none. |
| S25-R015 | Diagnostics opt-in where needed | No support diagnostics collection exists to gate; consent patterns (guest ticket consent, OB-36 opt-in, lifecycle/passport/messaging consent) are unrelated; no opt-in-before-collection diagnostics test or opt-out path. |
| S25-R016 | Diagnostics scoped | No support diagnostic capture or declared scope; Marketplace `diagnostics` module is laboratory reports/wallet (`Docs/DIAGNOSTICS_AND_WALLET.md`), not support diagnostics. |
| S25-R017 | Diagnostics redacted | No support diagnostic payload or redaction pipeline; help feedback sensitive-text refusal and guest-ticket contact encryption are adjacent only; no seeded synthetic run showing PHI/credential/secret redaction. |
| S25-R018 | Attach permitted product | No submitted diagnostic context carrying a permitted product identifier; clinic ticket module/clinicId/patientId, CC ticket `productScope` and guest ticket carry no product field in a diagnostic submission. |
| S25-R019 | Attach version | No product or client version field on clinic SupportTicket/DTO, marketplace guest/CC ticket or any diagnostic-context submission. |
| S25-R020 | Attach step | No workflow-step field in submitted diagnostic context; clinic resourceType/resourceId/linkedAuditLogId record/audit linkage is not the workflow step. |
| S25-R021 | Attach locale | No user locale in submitted diagnostic context; guest-ticket `locale` (ar/en) is a contact preference and clinic/CC tickets carry no locale. |
| S25-R022 | Attach correlation ID | No correlation ID on tickets/diagnostic context traceable to the underlying request; clinic integration-failure logs store `correlationId` but SupportTicket/DTO/events do not. |
| S25-R023 | No automatic patient screenshots | No captured diagnostic/ticket payload or test demonstrates zero automatic patient screenshots; static absence of screenshot fields and static demo SVGs are not captured-payload/test proof. |
| S25-R025 | User-visible ticket owner | Guest support lookup shows only the owner role/team (`ownerRole` mapped in `TrustExtras.tsx` lookup-result `owner` row, never unassigned); clinic ticket detail renders neither assignee nor explicit unassigned state; no UI test. |
| S25-R028 | User-visible ticket resolution confirmation | No submitter resolution-confirmation control and no confirm/reopen action: clinic `patchTicket` sets RESOLVED/CLOSED with `resolutionNotes`; guest ops sets RESOLVED/CLOSED only; no confirm/reopen endpoint or UI found. |
| S25-R029 | Test: broken printer | No seeded broken-printer end-to-end support case observing diagnostic/recovery/fallback without hardware; clinic `gt04-support-ops.integration.test.ts` only uses printer wording as ticket text. |
| S25-R030 | Test: pending payment | No seeded pending-payment support case showing honest pending state with no false success and verified status/recovery path; adjacent product payment/subscription tests are not an S25 support journey. |
| S25-R031 | Test: migration exception | No seeded migration-exception support case showing guidance/route and recording the exception; import validation/quota/e2e import tests are adjacent only. |
| S25-R032 | Test: missing permission | No S25 synthetic missing-permission support-guidance case: broad authz/isolation/support-access denial tests exist but none assert clear denial + support guidance with no unauthorized exposure. |
| S25-R033 | Test: recurring failure | No recurring synthetic failure support scenario reporting frequency and linking occurrences; exception-map occurrence/correlation unit tests exist (advanced under R011) but no S25 support scenario. |
| S25-R034 | Help never triggers a real operation | No audit/log-verified test across all help/troubleshooting actions that no real payment/booking/message/mutation occurs; Marketplace help walkthrough test only asserts read-only steps/no submit button (`help-center.test.tsx:71-79`), help feedback POST deliberately creates a CC support ticket, and clinic sample-data revenue/commission exclusion covers sample patients only. |
| S25-R035 | Repeated issues link to product defects | No product-defect entity or persisted bidirectional ticket↔defect link in workspace, clinic or marketplace (grep `ProductDefect`/`defectId` none; `quality-capa` is clinical CAPA; `Docs/recovery/defects` is programme prose). |
| S25-R036 | Defect frequency | No linked product defect displaying frequency; exception-map occurrence counters and ticket counts are not defect frequency. |
| S25-R037 | Defect avoidable minutes | No avoidable-minutes field or aggregation attributable to a defect; ticket/SLA `responseMinutes` are not defect avoidable minutes. |
| S25-R038 | Support workload: 500 hours/month | No support workload model or fixture computing 1,000 institutions × 2 tickets × 15 minutes = 500 hours/month; prompt arithmetic only, workspace `fi-twin-multi` is financial. |
| S25-R039 | Model staffing | No support staffing model computing required staffing from ticket volume and handle time; clinic SLA hours and `fi-twin-multi` STAFFING capacity delta are not support staffing. |
| S25-R040 | Model seasonality | No support seasonality model or fixture; workspace `fi-twin-multi` `seasonalityBps` is financial multi-period demand, not support demand. |
| S25-R041 | Model deflection | No deflection model or metric in workspace, clinic or marketplace product code; no assumptions showing effect on ticket volume and workload. |
| S25-R042 | Reopen guardrail | No support reopen-rate guardrail with declared threshold/deterioration flag; exception-map `reopenCount` is per-record ops state, not a support model/dashboard guardrail. |
| S25-R043 | Satisfaction guardrail | No support satisfaction guardrail with declared threshold/deterioration flag; workspace feedback `csatBps`/NPS and clinic `SatisfactionSurveyResponse`/customer-health inputs are not a support model/dashboard guardrail. |
| S25-R044 | No artificial ticket reduction by access friction | No review/tests confirming ticket reduction is not achieved by access friction and no enforced reopen/satisfaction guardrails; clinic intake is authenticated/support-view roles and marketplace guest intake rate-limited, but access friction is not reviewed against this acceptance. |

## Recorded CI detail (read from logs, not re-run)

- Run: `gh run view 50371434734 -R mshall/kiorly-marketplace` → workflow `ci`, `headSha` `e6616794e393ca5ff666e30e4f237ce9f2b4a5b6`, conclusion **success**, 13 jobs all success including `api`, `api-integration (1)–(4)`, `web, ops, widget, public site (unit, build, budgets, bundle hygiene)`.
- Grepped log lines:
  - job 155399420642 (`api`): `PASS unit src/help/help.unit.spec.ts`; `PASS unit src/status/status-core.unit.spec.ts`; `PASS unit src/ops/control-center-exception-map.unit.spec.ts`; `PASS unit src/ops/control-center-exception-feed.unit.spec.ts`; `PASS unit src/ops/control-center-customer-success.unit.spec.ts`; `PASS unit src/ops/control-center-customer-success-final012.unit.spec.ts`; `PASS unit src/ops/control-center-customer-success-sec03.unit.spec.ts`; `PASS unit src/ops/control-center-customer-success-close004.unit.spec.ts`.
  - job 155399420867 (`web, ops, widget, public site ...`): `✓ src/__tests__/depth-j.test.tsx (13 tests)`; `✓ src/__tests__/customer-success.test.tsx (7 tests)`; `✓ src/__tests__/help-center.test.tsx (13 tests)`.
  - job 155399420783 (`api-integration (3)`): `PASS integration test/status-support.int.spec.ts`.
- Marketplace source was read via `git show origin/main:<path>` only; tests were not executed in this workspace. Clinic sources were read at `origin/main` `73b2bed2`; clinic recorded run 50147894065 from the prior pass was not re-run. No deploy/hosted/flag change was made.

## Limits of this pass

- Advances are merged-code + recorded-test evidence only (`MERGED`); none is `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`. Two of the three (R011, R014) sit behind default-OFF flags and were verified only through unit/UI specs with fixtures, not in a hosted environment. R003 is a public patient-facing status board, not a provider-tenant status surface.
- S25-R001 is deliberately left `NOT_STARTED` because the only route/role/locale-contextual help found is the internal Marketplace ops console, not the row's provider-end-user persona; if the integrator reads the row's channel ("support console") as sufficient, the cited evidence can be promoted in a later pass.
- No manifest, status, ledger, handoff or shared closure file was edited by this worker.
