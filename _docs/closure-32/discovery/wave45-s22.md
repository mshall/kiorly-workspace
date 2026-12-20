# S22 — SECURITY, PRIVACY AND RECOVERY — wave 45 evidence (W315)

- **Section:** S22 `SECURITY, PRIVACY AND RECOVERY` (`_docs/closure-32/CLOSURE32_MANIFEST.json`, 55 rows; **22 already `MERGED`** at the start of this pass; **33 `NOT_STARTED`**; manifest section status `RUNNING` left untouched).
- **Worker / worktree / branch:** W315 (zero-history) · `deepseek-wave45-s22` · `swarm/closure32-s22-wave45` · base `origin/main` `6dac7547d287ac68d05ec6f1ee62955e61f1f08e` (workspace, `docs(closure32): wave 44 — S19 R006/R007 advanced by D-34 flag governance (368/1733)`).
- **Evaluated:** 19 Dec 2026 (Asia/Dubai), after the merged founder-directive implementations listed below.
- **Result:** **0 advances · 33 negatives · 33/33 remaining `NOT_STARTED` rows covered.** No `RUNNING`; no `DEPLOYED_TEST` / `VERIFIED_TEST` / `ACCEPTED`; `advances` is `[]` (so no `deployedBuild`, `sha`, `pr` or `testIds` is claimed). Manifest counts are unchanged: `MERGED` 368 / `NOT_STARTED` 1,733 overall; **S22 `MERGED` 22 / `NOT_STARTED` 33**.
- **Scope:** only two new files were written: this report and `_docs/closure-32/discovery/wave45-s22.json`. No shared closure32 file was edited (no manifest, manifest fragment, status, scorecard, snapshot, ledger, register, addendum or handoff). No Clinic, Marketplace or workspace source file was edited; the sibling clones were read **read-only** (`git show origin/main:<path>`, `git log`, `git grep`, `git ls-tree`, `gh pr view`, `gh run view`, `gh api`). Nothing was pushed, merged or opened as a PR.

## 1. New evidence inspected since the last S22 pass

| Repo | PR | Merge commit (merged UTC) | PR head checked | Recorded CI on the PR head | S22 relevance |
|---|---|---|---|---|---|
| Clinic (`mshall/kiorly-clinic`) | **#354** `fix(auth): D-50 fail-closed clinic scope — empty/missing allowedClinicIds deny access` | `3174e0fe934ef97d0d9f86d4e71ea2ce41aa9a05` (2026-12-19T01:03:57Z) | `b59ec6c4634f4bdbdd7b9fdc43034a5c8a2e5391` | `CI test` run **50418844909** `success`; `PR synth and build` run **50418844834** `success` (`CI test / CI test`, `synth-and-build`). PR head tree `703c13375da64368b20b9a49ac25ba5a30dbb0ab` **equals** merge tree. | Least-privilege / scope enforcement for integration clients (service accounts), clinic-admin insights, appointment/operation cancel; adds negative tests → candidates R011, R029, R030, R031. |
| Clinic | **#355** `fix(auth): D-45/D-46 physician clinical scope fails closed on explicit active Employee assignment` | `f3f934d1ad823896cbbfbfd6fc9120c4a306e472` (2026-12-19T01:52:27Z) | `dd15e521a07356ed7c828c2b6c74ac24c449d0c8` | `CI test` run **50425045525** `success`; `PR synth and build` run **50425045540** `success` (`CI test / CI test`, `synth-and-build`). All 4 changed-file blobs at PR head equal the merged commit blobs. | PHYSICIAN role clinic scope bounded to explicit active Employee assignment; negative tests → candidates R011, R025 (FHIR export fixture), R029, R030. |
| Clinic | **#358** `feat(auth): D-47 default-deny unwired record-share scope (SHARE_WITH_OTHER_CLINICS)` | `f02b837747bfa4422a866a51759aa2a371fb3cb5` (2026-12-19T02:44:59Z) | `c11695c77fbda364216313dfa3639ab8443ba600` | `CI test` run **50430874337** `success` (job 155603753418: steps `Unit tests (api)`, `Integration tests (api)` both `success`); `PR synth and build` run **50430874331** `success`. All 6 changed-file blobs at PR head equal the merged commit blobs. | Record-share default-deny: unwired scope cannot be granted, legacy grant authorizes nothing, dispatch claim guards, revocation cancels queued outbox claims; real-Postgres integration suite → candidates R011, R029, R030, R031, R036, R039. |
| Marketplace (`mshall/kiorly-marketplace`) | **#397** D-34 flag governance | `d146f35190dc13cfd22179db01df29d2c849d88b` (2026-12-19T02:11:47Z) | — | already evaluated in `wave44-s19` (S19-R006/R007 advanced) | Flag-governance metadata only; no S22 permission/encryption/recovery surface. |
| Marketplace | **#398** D-37 progressive hierarchical availability | `d8a18fdba5afdf0a3a373d89e092c4546ba9b688` (2026-12-19T03:28:59Z; local clone `origin/main` tip) | — | — | Flag evaluation hierarchy (`flag-hierarchy.ts`, `flag-evaluator.ts`, `flags.service.ts`, `flag-catalogue.ts`, control-plane DTO/OpenAPI). Extends the money-path two-person rule for broad-scope OFF overrides but is flag-evaluation/safeguard scope, not a role/permission least-privilege, privacy or recovery control → **no S22 row**. |

Other commits checked and excluded: Clinic commits on `origin/main` after `3174e0fe` are only docs commits (`5b9c2902`, `57343502`, `134f03bf`, `dcfe9d3c`, `6e040b5f`) plus `#355`/`#358`; Marketplace merges `fd0635de` (V6-B provider sites) and `1f64d4d1` (V7-E expenses) are feature work with no S22 target. Workspace `origin/main` tip is the base commit (no newer workspace code).

**Evidence method.** Sibling test sources were read at the merged commits via `git show`; the recorded green CI logs were downloaded read-only through the GitHub API (`/actions/runs/<id>/logs`, `/actions/jobs/<id>/logs`) and the named test lines below are quoted from those logs. The sibling suites were **not executed here**; only the workspace manifest-integrity test and `git diff --check` ran in this worktree.

## 2. What the merged Clinic commits actually enforce (and what they still leave open)

### 2.1 PR #354 `3174e0fe` — D-50 fail-closed clinic scope

Files changed (17 files, +600/-25):

| File | What changed |
|---|---|
| `apps/api/src/integrations/integration-clinic-allowlist.ts` | New `ALL_CLINICS_SCOPE = "*"`, `ClinicAllowlistFilter` (`none` / `all` / `ids`), `clinicAllowlistFilter`, `isClinicAllowed`; `normalizeAllowedClinicIds` accepts `null`/`undefined`, skips non-strings; empty, missing, `null` or blank-only scope → `none` (deny); a valid list allows only listed ids; wildcard allows any non-blank clinic id; blank clinic id always denied. |
| `apps/api/src/integrations/integration-client.service.ts` | `toPrincipal` maps missing/blank allowlist to `[]`; `resolveAllowedClinicIds` stores empty/missing as `[]` (no access, never wildcard), rejects `["*", id…]` mixed wildcard with 400 and rejects `["*"]` unless `isTenantOwnerPrincipal` or `GROUP_ADMIN` (403); `clinicAllowed` delegates to `isClinicAllowed` (removes `if (!allowedClinicIds.length) return true`). |
| `apps/api/src/integrations/dto/create-integration-client.dto.ts` | API description updated: omitted/`[]` = NO clinic access; `["*"]` = explicit all active clinics (tenant-wide administrators only). |
| `apps/api/src/integrations/integrations-appointments.service.ts` | `listClinics`: `mode: "none"` returns `{items: []}` without querying; `ids` filters to ids, `all` is tenant-wide. `cancel`: reads the appointment via `getByIdForIntegration` and checks `clinicAllowed` **before** `cancelForIntegration` (ForbiddenException). |
| `apps/api/src/integrations/integrations-operations.service.ts` | `cancel`: same clinic-scope check before `cancelForIntegration` (ForbiddenException). |
| `apps/api/src/admin/admin-insights.service.ts` | `overview360` / `staffPerformance`: a clinic-scoped user (`CLINIC_ADMIN`/`BRANCH_MANAGER`) with zero `ClinicAdminScope` rows gets zeroed volumes / empty arrays instead of tenant-wide totals; `null` scope (`GROUP_ADMIN`) keeps tenant-wide access. |
| `apps/api/prisma/migrations/20271218920000_integration_allowed_clinics_explicit_all/migration.sql` | Adds migration rewriting existing empty/NULL `allowedClinicIds` to `ARRAY['*']` to preserve the previously implicit all-branch access of existing integration clients. |
| Tests | `apps/api/src/integrations/integration-clinic-allowlist.node.test.ts` (+4 D-50 tests); `apps/api/src/integrations/integration-clinic-scope.node.test.ts` (new, 284 lines); `apps/api/src/admin/admin-insights-clinic-scope.node.test.ts` (new, 94 lines, 3 tests); `apps/api/src/integrations/e03-tenant-isolation.integration.test.ts` updated; web admin panel + 4 locale files. |

Recorded green CI lines (run `50418844909`, PR head `b59ec6c4634f`, `CI test / CI test`):

- `✔ D-50 fail-closed clinic scope` — "empty allowedClinicIds denies access and lists no clinics", "missing / undefined / blank-only scope denies access", "explicit wildcard allows every clinic but still rejects a blank clinic id", "a valid scoped list allows only the listed clinics".
- `✔ D-50 IntegrationClientService clinic scope (fail closed)` — "denies a principal with an empty allowedClinicIds list", "denies a principal with a missing/undefined allowedClinicIds scope", "authenticateBearer maps a missing/blank stored allowlist to [] and denies clinic access", "allows all-branch only through the explicit wildcard scope", "allows only the listed clinics for a valid scoped list", "keeps the legitimate admin path: GROUP_ADMIN and CLINIC_ADMIN can manage integration clients, others cannot", "admin create stores an omitted or empty allowlist as [] (no access), never as a wildcard", "admin create accepts the explicit wildcard from a tenant owner or GROUP_ADMIN only, never mixed with clinic ids", "admin create validates a scoped list against active tenant clinics and keeps it".
- `✔ D-50 integration clinic listing and cancel paths` — "listClinics returns no clinics for an empty or missing allowlist without querying", "listClinics returns the whole tenant only for the explicit wildcard, and only listed clinics for a scoped list", "appointment cancel is refused outside the clinic scope before any mutation", "operation cancel is refused outside the clinic scope before any mutation".
- `✔ D-50 AdminInsightsService — empty staff clinic scope fails closed` — "a clinic admin with no assigned clinics gets zeroed insight volumes, not tenant-wide totals", "a branch manager with no assigned clinics gets no staff rows, not the tenant's staff", "a tenant-wide GROUP_ADMIN keeps the legitimate tenant-wide overview (scope table is not consulted)".
- `✔ E03 tenant isolation (cross-tenant, real HTTP)` also passed in the same run with the updated allowlist fixtures.

Residuals: the migration deliberately makes **existing** empty-allowlist rows explicit `["*"]` (they keep all-branch access until an admin narrows them; the fail-closed default applies to new/updated clients); omitting `scopes` still defaults to `APPOINTMENTS_READ` + `APPOINTMENTS_WRITE` (`integration-client.service.ts:119` at `origin/main`); no service-account inventory, lifecycle audit or rotation; the new D-50 tests are node tests with fake Prisma / service stubs, not HTTP integration tests; no hosted verification.

### 2.2 PR #355 `f3f934d1` — D-45/D-46 physician clinical scope fails closed

Files changed (4 files, +210/-13):

| File | What changed |
|---|---|
| `apps/api/src/common/clinic-scope.ts` | `fetchPhysicianNetworkClinicIds` queries `employee.findMany({ where: { tenantId, userId, deletedAt: null, recordStatus: EmployeeRecordStatus.ACTIVE } })`; **no active link → `return []`** (the old fallback returning every ACTIVE clinic in the tenant is deleted); the assigned clinic's group root (HQ + active branches) remains the boundary. |
| `apps/api/src/common/physician-clinic-scope.node.test.ts` | New, 191 lines, 12 tests (3 describe blocks). |
| `apps/api/src/fhir/e12-fhir-export.integration.test.ts` | Fixture now creates an active `Employee` record for the physician ("a physician's clinic scope comes from an explicit active HR assignment; without it the export is denied"). |
| `apps/api/src/health-twin/health-twin.integration.test.ts` | Fixture now assigns the tenant physician via an active `Employee` record. |

Recorded green CI lines (run `50425045525`, PR head `dd15e521a073`, `CI test / CI test`):

- `✔ D-45/D-46 physician clinic scope — fail closed on missing/inactive assignment` — "a physician with NO Employee record gets [] and never falls back to the tenant's clinics" (asserts the only query is `employee.findMany`), "a soft-deleted or INACTIVE Employee link grants no clinic scope", "a link in another tenant never grants scope in this tenant", "another physician's active link does not leak into this physician's scope".
- `✔ D-46 physician clinic scope — explicit assignment, branch and organization boundaries` — "an active assignment grants its HQ group only: HQ-A + its ACTIVE branches", "a patient registered at a sibling branch of the assigned group is visible", "a patient whose home branch is in another clinic group of the same tenant is denied", "a patient without a home branch is visible only through an encounter in the assigned group", "a patient in the assigned group is denied to a physician without an active assignment", "the patient list scope is [] (deny), not null (tenant-wide), for an unassigned physician".
- `✔ non-physician scopes stay as they were (no widening from this slice)` — "GROUP_ADMIN keeps tenant-wide (null) access", "CLINIC_ADMIN keeps the explicit ClinicAdminScope clinic list".
- Integration suites passed with the updated fixtures: `✔ E12 FHIR export` — including "roles: reception is refused, a physician with branch access is served"; `✔ health twin marks`.

Residuals: only the PHYSICIAN path changed. At `origin/main`, `CLINIC_SCOPE_ROLES` is still only `{CLINIC_ADMIN, BRANCH_MANAGER}` and `fetchClinicScopeIds` still returns `null` (tenant-wide) for every role outside that set; `GROUP_ADMIN` keeps tenant-wide access and `CLINIC_ADMIN` keeps the explicit scope list. The 12 new tests are node tests over a fake Prisma "world", not HTTP integration; the 660-route role matrix is still unadjudicated.

### 2.3 PR #358 `f02b8377` — D-47 default-deny unwired record-share scope

Files changed (6 files, +509/-16):

| File | What changed |
|---|---|
| `apps/api/src/marketplace/record-share.scopes.ts` | New `RECORD_SHARE_SCOPE_POLICY` (`VISIT_SUMMARY`, `PRESCRIPTIONS`, `LAB_RESULTS`, `RADIOLOGY_REFERRALS` wired with record types; `SHARE_WITH_OTHER_CLINICS: { wired: false, recordTypes: [] }`), `isRecordShareScopeWired`, `WIRED_RECORD_SHARE_SCOPES`; `isActiveShareGrant` now returns false for a row whose known scope is unwired. |
| `apps/api/src/marketplace/record-share.service.ts` | `listForPatient` lists only `WIRED_RECORD_SHARE_SCOPES`; `upsertConsents` with `granted: true` on an unwired scope throws `BadRequestException` code `RECORD_SHARE_SCOPE_NOT_WIRED` (no row, no event, no token); revocation (`granted: false`) still passes; `wasActive` uses stored state so legacy rows can be withdrawn/published. |
| `apps/api/src/compliance/consent-share-guard.service.ts` | New `claimedRecordShareScope` / `shareScopeClaimAllows`: an unwired governing scope is denied with or without a claim; a wired scope requires no claim or the same claim; an unmapped event type may not claim a record-share scope. `shareStillConsented` applies the claim guard first. `cancelQueuedSharesOnRevoke` cancels queued PENDING/FAILED events for that patient when the payload claims the scope, even under an unmapped type; `withdrawConsentsOnPatientRemoval` withdraws legacy stored grants on unwired scopes. |
| Tests | `apps/api/src/marketplace/d47-record-share-policy.node.test.ts` (new, 224 lines, 13 tests); `apps/api/src/compliance/d47-record-share-default-deny.integration.test.ts` (new, 152 lines, 5 tests on real Postgres private test DB); `apps/api/src/compliance/e19-consent-parity.integration.test.ts` (+33: loops `WIRED_RECORD_SHARE_SCOPES`, adds D5 case). |

Recorded green CI lines (run `50430874337` job `155603753418`, PR head `c11695c77fbd`; node at 02:25Z, integration at 02:30Z):

- `✔ D-47 record-share scope policy` — "marks SHARE_WITH_OTHER_CLINICS unwired (no record types) and keeps the four wired scopes grantable"; "a scope is wired if and only if it governs at least one outbox event; SHARE_WITH_OTHER_CLINICS governs none". `✔ D-47 isActiveShareGrant` — "a legacy granted row on an unwired scope never authorises anything".
- `✔ D-47 dispatch guard: scope/purpose claim (default-deny)` — "wired governing scope: no claim or the same claim is allowed, any other claim is denied"; "an unwired governing scope is denied with or without a claim"; "an event type with no governing scope may not claim a record-share scope (other events are unaffected)".
- `✔ D-47 shareStillConsented` — "allowed: consent-backed wired scope, same tenant, active grant"; "denied: no grant, revoked grant, or a grant from another tenant"; "denied: a grant row whose stored scope is unwired is not an active grant"; "denied: a governed event that claims another/unwired scope is not sent under the wired scope's grant"; "denied: an unmapped event type that claims SHARE_WITH_OTHER_CLINICS (or any record-share scope) is not sent".
- `✔ D-47 revocation cancels queued events that claim the scope` — "unwired scope (no mapped event types): a stray event claiming it for this patient is still cancelled"; "wired scope: mapped event types AND payload scope claims for this patient are cancelled; other scopes are untouched".
- `✔ D-47 record-share default-deny on Postgres` — "refuses to grant SHARE_WITH_OTHER_CLINICS (no row, no consent event, no token); a wired scope still grants"; "a legacy stored SHARE_WITH_OTHER_CLINICS grant authorises nothing; events claiming it are cancelled, not delivered"; "revoking SHARE_WITH_OTHER_CLINICS cancels queued events claiming it for that patient only, and publishes the revocation"; "wired scope: an active consent-backed share is delivered; a revoked or cross-scope claim is cancelled"; "patient removal still withdraws a legacy stored SHARE_WITH_OTHER_CLINICS grant (stored state, not authorization state)".
- `✔ D5 SHARE_WITH_OTHER_CLINICS is default-deny (D-47): grant refused, no token, even a legacy stored grant is not active; the engine alone would allow it` and the four wired-scope parity blocks (`✔ record-share scope VISIT_SUMMARY/PRESCRIPTIONS/LAB_RESULTS/RADIOLOGY_REFERRALS`) passed in the same run.

Residuals (stated in the commit message and code): no expiry; **no server-side role check**; the real cross-clinic flow is not built; only `SHARE_WITH_OTHER_CLINICS` is unwired; wired scopes keep their existing no-expiry parity gap (D2); the integration test runs against a private Postgres in CI, not hosted TEST; no HTTP-level test.

## 3. Adjudication — why no remaining S22 row reaches its acceptance assertion

The founder-directive backlog (`_docs/closure-32/decisions/DIRECTIVE_IMPLEMENTATION_BACKLOG_2026-12-19.md`) lists R1-W1 (D-44, D-49, D-50) and R1-W2 (D-45, D-46, D-47) as **candidate** workstreams for S22-R011, R029–R033 and R025. The merged PRs implement only slices of those workstreams, and the acceptance text of each row is not reached:

| Row | Acceptance (short) | What the new merged code + recorded tests actually show | Verdict / decisive residual |
|---|---|---|---|
| **S22-R011** Least privilege | Role and permission tests show **every role, service account and support user** holds only the minimum permissions required; a negative test denies excess access | D-50 gives real negative tests that an integration client (service account) with an empty/missing allowlist is denied and that only a tenant owner/GROUP_ADMIN can grant `["*"]`; D-45/D-46 deny an unassigned/inactive/wrong-tenant physician and bound the assigned group; D-47 denies unwired record-share grants and claims. | **Negative (partial).** The 660-route role×role matrix is still not committed/adjudicated (GM-02; `apps/api/src/authz/matrix*` and the route-role addendum are absent), `CLINIC_SCOPE_ROLES` is unchanged (other roles tenant-wide), omitted scopes still default integration clients to `APPOINTMENTS_READ`+`WRITE` with no service-account inventory (GM-08), legacy `PLATFORM_SUPER_ADMIN_EMAILS`/`super_admin` remain unscoped (GM-08/GM-14), support scope beyond one chart surface and other product backends are uncovered (GM-10/GM-12). D-47 explicitly adds no server-side role check. |
| **S22-R025** Export controls | Export is gated by permissions and controls; a test shows export denied for an unauthorized role and permitted export is audited | D-45/D-46 only make the E12 FHIR export fail closed for a physician without an active Employee assignment (the existing integration test now seeds an assignment); `reception refused / physician served / export audited` predates this wave. D-50/D-47 touch no export path. | **Negative.** Eleventh-pass export gaps remain: EX-07 export audit fail-open (`AuditService.record` swallows errors), EX-10 no consent/purpose/legal-hold gate on any export path, EX-03/EX-15/D-95/D-96 72h reusable bearer tokens with `ORG_*` links outside revoke, EX-05 deletion executor absent, EX-12/EX-17 open. |
| **S22-R029** Test synthetic allowed cases | Automated suites exercise synthetic allowed cases through normal application interfaces and integration tests and pass | New allowed-path tests pass in recorded CI: D-50 explicit wildcard/scoped allowlists and allowed cancels; D-45/D-46 assigned-group access; D-47 wired-scope granted share delivered `SENT` on real Postgres. | **Negative (partial).** D-50/D-45/D-46 are node tests with fake Prisma/service stubs rather than normal application interfaces or integration tests; only the single D-47 suite is an integration suite. No S22 allowed-case set exists for the section (R018/R019/R034–R041 etc. remain uncovered). |
| **S22-R030** Test synthetic denied cases | Automated suites exercise synthetic denied cases through normal application interfaces and integration tests and pass | New denied-path tests pass in recorded CI: D-50 empty/missing allowlist deny, non-owner wildcard 403, mixed wildcard 400, out-of-scope cancel refused, empty admin-insights scope zeroed; D-45/D-46 unassigned/inactive/deleted/wrong-tenant physician denied; D-47 unwired grant refused, legacy grant authorizes nothing, cross-scope/unwired claims cancelled and not delivered. | **Negative (partial).** No complete S22 denied-case set: R018–R023, R025, R034–R041, R044–R049, R054–R055 have no denied tests; D-50/D-45/D-46 are fake-Prisma node tests. |
| **S22-R031** Testing only via normal application interfaces and integration tests | The test inventory shows allowed/denied cases are exercised only via normal application interfaces and integration tests, with no privileged backdoor access | The new D-50/D-45/D-46 node tests instantiate services/helpers with fake Prisma directly; the D-47 integration test seeds legacy consent rows and outbox events directly via Prisma (`prisma.patientRecordShareConsent.create`, `prisma.outboxEvent.create`). | **Negative.** No test inventory exists (S26-R010 remains `NOT_STARTED`); the prohibition cannot be shown satisfied. |
| **S22-R032** No offensive testing | Test and release records contain no offensive testing activity and a review check confirms none is scheduled or executed | The four commits are ordinary engineering changes. | **Negative.** No review record exists. |
| **S22-R033** No real customer access | Test records show only synthetic data was accessed; a review confirms no real customer accounts or data were accessed | New suites use synthetic ids/fixture tenants/synthetic patients. | **Negative.** No review record exists. |
| **S22-R036** Revocation across links | Previously issued links fail or require reauthorization after revocation, proven by test | D-47 shows revoking record-share consent cancels queued outbox claims for that patient and a legacy unwired grant authorizes nothing / mints no token; wired-scope revoke remains denied in the parity suite. | **Negative.** Not a link-revocation matrix: D-47 does not touch export links; `ORG_*` export links remain outside `POST /exports/:id/revoke`, export/record-share tokens remain reusable bearer capabilities, and no test shows a previously issued link failing after user/session revocation across link types. |
| **S22-R039** Revocation across notifications | Notifications stop delivering the revoked user data after revocation, proven by test | D-47 drives the real outbox dispatcher and asserts cancelled record-share events are not delivered. | **Negative.** These are Clinic→Marketplace record-share outbox events, not user notifications; push subscriptions still survive single-session and sid-only back-channel revoke; no test drives notification delivery and asserts nothing is delivered after revocation. |

Also reviewed and unchanged: every other remaining row (R018–R023, R027, R034, R035, R037, R038, R040, R041, R044–R049, R051–R055) — the new commits touch none of their surfaces (key management, encryption, diagnostics, audit protection, retention/legal hold, incident response, revocation on open tabs/mobile sync/search/reports/thumbnails/caches, backup/restore drills and RPO/RTO metrics, recovery scenarios, market-review checklist, certification claims).

## 4. Negatives — all 33 remaining S22 rows stay `NOT_STARTED`

Full one-line gaps are in `_docs/closure-32/discovery/wave45-s22.json`. Summary (rows not listed in §3 are unaffected by the new commits):

| Row(s) | Gap (closest artefacts and why the acceptance is not met) |
|---|---|
| S22-R011 | Partial only: D-50/D-45/D-46/D-47 close specific sub-gaps (integration-client empty allowlist; physician branch bounds; record-share unwired scope) but the full role/service-account/support least-privilege test evidence and adjudication do not exist (GM-01/GM-02/GM-08/GM-10/GM-12/GM-14/GM-16 open). |
| S22-R018 | No new key-management evidence; field-encryption/home-visit address key never rotated, no re-encryption job, only manual TURN rotation; no log scan for keys (source-tree scan only). |
| S22-R019 | Unchanged: only selected fields application-encrypted; other identifiers plaintext; DB TLS verification opt-in / no-verify in backup lambdas; no whole-data plaintext-absence test. |
| S22-R020 | No new masked-diagnostics/log evidence; only growth-line PHI log scan; no diagnostic sample scan; support masking is one chart surface. |
| S22-R021 | Unchanged: `AuditService.record` fail-open; no tamper-attempt/append-only test; no restricted audit-read test. |
| S22-R022 | Unchanged: no enforced per-record-class retention + purge-at-expiry test; retention/deletion executor absent/disabled. |
| S22-R023 | Unchanged: no legal-hold refusal test and no deletion executor; `legalHold` only in tenant-export offboarding. |
| S22-R025 | Not met across the export surface: only FHIR physician scope changed; EX-07 fail-open audit, EX-10 consent/purpose/legal-hold, EX-03/EX-15/D-95/D-96 token lifecycle, EX-05 deletion executor remain open. |
| S22-R027 | No incident-response runbook or synthetic tabletop. |
| S22-R029 | Partial: new allowed tests pass in CI but are mostly fake-Prisma node tests; only D-47 is integration; no S22 allowed-case set. |
| S22-R030 | Partial: new denied tests pass in CI but no complete S22 denied-case set; open S22 cells have no denied tests. |
| S22-R031 | No test inventory (S26-R010 `NOT_STARTED`); new node tests use fake Prisma/service stubs and D-47 seeds DB rows directly via Prisma. |
| S22-R032 | No review check of test/release records for offensive testing. |
| S22-R033 | No review record confirming only synthetic data was accessed. |
| S22-R034 | Unchanged: no browser-level open-tab revocation test; open tabs keep rendered data until next request/401. |
| S22-R035 | Unchanged: no mobile offline-queue/sync API or local-store purge/TTL test; session-less bearer without device headers still gets 200 (D-94 OPEN). |
| S22-R036 | Unchanged for links: D-47 record-share revoke is not export-link revocation; `ORG_*` links non-revocable; no previously issued link/token failure after user/session revocation across link types. |
| S22-R037 | Unchanged: no test that search excludes records after revocation. |
| S22-R038 | Unchanged: no test that a previously accessible report becomes unavailable after revocation. |
| S22-R039 | Unchanged: D-47 cancels record-share outbox events, not user notifications; push subscriptions survive single-session/sid-only revoke; no delivery test after revocation. |
| S22-R040 | Unchanged: no thumbnail/image-fetch test after revocation. |
| S22-R041 | Unchanged: no browser/HTTP/CDN cache invalidation on revocation; purge only on self sign-out/next 401 for one runtime cache; artifact cleanup expiry-only. |
| S22-R044 | Unchanged: no recorded encrypted-backup restore drill into a separate isolated destination; SC-08 dry-run/template only (NH-018 pending); D-40 planning-only. |
| S22-R045 | Unchanged: no restore report with per-domain recovered timestamp vs predeclared objective. |
| S22-R046 | Unchanged: no per-domain missing-record count vs predeclared objective. |
| S22-R047 | Unchanged: no per-domain integrity (hashes and relationships) verification vs predeclared objective. |
| S22-R048 | Unchanged: no per-domain RPO vs one approved/predeclared objective (targets conflict; none approved). |
| S22-R049 | Unchanged: no per-domain timed RTO vs a consistent approved/predeclared objective; Clinic RDS restore not run. |
| S22-R051 | Unchanged: no recovery scenario/test covering role change. |
| S22-R052 | Unchanged: no lost-phone recovery scenario/test. |
| S22-R053 | Unchanged: no safe-recovery-without-secrets test/runbook or secrets log/evidence scan. |
| S22-R054 | Unchanged: no evidence-based market review checklist with evidence requirements and sign-off states for privacy, legal and clinical owners. |
| S22-R055 | Unchanged: no review check linking every security/compliance claim to evidence; no unsupported-certification-claim scan. |

## 5. Verification and scope

- `node --test platform/test/closure32-manifest-integrity.test.ts` → **4 pass / 0 fail**.
- `git diff --check` → clean.
- JSON self-check: `advances` = 0; `negatives` = 33 ids, exactly the 33 S22 rows whose manifest `result` is `NOT_STARTED` (no missing, no extra, no duplicates; the 22 already-`MERGED` rows are not listed). `advances` has no entries (so no advance schema fields to validate); `deployedBuild` is `""` everywhere it appears (not applicable with zero advances).
- Only the two new files were created and committed (`docs(closure32): wave45 evidence — S22`). No shared closure32 file, manifest row, count, acceptance snapshot, scorecard, ledger, register, founder report or handoff was edited; manifest still records S22 `MERGED` 22 / `NOT_STARTED` 33 and overall 368/1,733.
- No sibling-repo suite was executed here; the CI logs cited above are recorded GitHub Actions results on the PR heads whose changed-file blobs match the merged commits. No hosted TEST/pilot/production read or write was performed; no row is `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`.

## 6. Residual priorities (next actions)

1. **R011 / R029–R031:** commit and adjudicate the 660-route role matrix / permission addendum; produce the S22 allowed/denied case set through HTTP/E2E and integration tests (not fake-Prisma node tests) plus the test inventory; produce the service-account inventory and decide default integration scopes; retire or bound the legacy `super_admin` / `PLATFORM_SUPER_ADMIN_EMAILS` paths; extend to other product backends.
2. **R025:** D-51/D-55 export controls — fail-closed export audit, consent/purpose/legal-hold gate, session-bound expiring tokens, `ORG_*` link revocation.
3. **R034–R041:** D-53/D-54 authorization depth and surface revocation tests (open tabs, mobile sync, links, search, reports, notifications, thumbnails, caches).
4. **R044–R049:** D-40 authorised encrypted-backup restore drill into an isolated destination with per-domain timestamps, missing-record counts, integrity, RPO and RTO against predeclared objectives; **R051–R055:** recovery scenarios (role change, lost phone, no-secret recovery), market-review checklist and certification-claim review.
