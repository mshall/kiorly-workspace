# S22 — Data-flow and permission matrix (CURRENT STATE, as-is)

**Section:** 22 of KIORLY_CLOSURE_32 — `_docs/closure-32/KIORLY_CLOSURE_32_PROMPT.txt:112-114` ("Create a data flow and permission matrix for tenant, branch, record, field, purpose, role, service account, export, support and mobile…")
**Deliverable:** `_docs/closure-32/deliverables/S22_PERMISSION_MATRIX_2026-12-17.md`
**Date:** 17 Dec 2026
**Author:** swarm worker W63 (zero-history), worktree `swarm-worktrees/w63-s22-permission-matrix`, branch `swarm/closure32-s22-permission-matrix`, base `f488c076`
**Manifest rows targeted:** S22-R001 … S22-R010 (the ten matrix dimensions) plus the adjacent controls the matrix depends on (R006, R007, R008, R009, R011, R012, R025, R028, R029, R030). Row IDs are from `_docs/closure-32/manifest/rows-21-24.json` (55 S22 rows).
**Status:** CURRENT-STATE (as-is) matrix and gap register drafted from code, docs and recorded tests. **No manifest row is closed by this file.** Not adjudicated by a product owner; not approved by legal, DPO, clinical or security reviewers; no compliance or certification claim.

> **This is a CURRENT-STATE (as-is) matrix.** Every "enforced" statement below describes what the cited code applies today and what the cited test records as expected. Where only a pure helper, a document or an unrun recorded test exists, the cell is marked PARTIAL / GAP / UNKNOWN. **No grant is fabricated:** absence of a check is written as a gap, and the "target policy" text is the prompt's desired state, not the observed state. Nothing here is product-owner sign-off (KX-PT-L6 remains open) and nothing here is a DPO/legal approval.

---

## 0. Sources, SHAs, date and method

| Source | Location | Revision / date | Use in this document |
|---|---|---|---|
| This workspace worktree | relative paths in this repo | branch `swarm/closure32-s22-permission-matrix`, base `f488c076` (17 Dec 2026) | prompt, manifest, baseline, shared engines, workspace e2e tests, pentest/decision docs |
| S22 discovery baseline | `_docs/closure-32/discovery/S22_SECURITY_PRIVACY_RECOVERY_BASELINE_2026-12-17.md` | 17 Dec 2026, W55; workspace `933740a0`, Clinic `8d5c2d2c` | prior findings; not re-run here |
| Clinic product repo | `/Users/shall/Documents/Peraonal/Work/kx-depth/v6-clinic-entitlement-limits` (read-only) | detached HEAD `08e71bda9c0f1958dfbd86349164f006ad929024`, 17 Dec 2026 06:09 +0100 — **one commit after the baseline's `8d5c2d2c`** (parent `8d5c2d2c`) | primary source for tenant/branch/record/field/purpose/role/export/support/mobile controls |
| Control Center / marketplace back-office API | `/tmp/v6-siblings/kiorex-platform` (read-only) | `efaa1395` | internal roles, product-scope workspace isolation, break-glass/JIT, support-ticket tuple isolation |
| Pharmacy sibling | `/tmp/v6-siblings/kiorly-pharmacy` (read-only) | `0e88805` | role→permission model comparison (§6) |
| Lab sibling | `/tmp/v6-siblings/kiorly-lab` (read-only) | `3275d77` | role→permission model comparison (§6) |
| Other siblings | `clinics-management bae481a2`, `kiorly-radiology fe8f85b`, `kiorly-dental 85d3a96`, `kiorex-account b636c56`, `kiorex-patient-identity 58615f2`, `kiorly 845969f`, `kiorex-contracts 23d9d5d`, `kiorex-erx-core ec91496`, `kiorex-health-twin d2cbd2f`, `kiorex-pay-contract 050dca2` | — | **not inspected** for this deliverable → UNKNOWN cells |
| Key workspace docs | `_docs/security/PENTEST_2026-11_REPORT.md (internal, not in repo)`; `_docs/depth-master/decisions/D-super-admin-separation.md`; `_docs/control-center/CAPABILITY_MATRIX.md`; `_docs/risk-mitigation-2026-12-07/SECURITY_PRIVACY_CLINICAL_AI_MATRIX.md`; `_docs/security/OLD_DEMO_TOTP_SECRETS.md (internal, not in repo)` | as committed at `f488c076` | pentest open items KX-PT-L4/L6; status drift; prior matrix inputs |
| Key workspace tests/engines | `platform/test/tenancy.test.ts`; `platform/engines/consent.ts`; `e2e/test/46-edge-tenant.e2e.ts`; `e2e/test/43-edge-identity.e2e.ts`; `e2e/test/56-security-phase34.e2e.ts`; `e2e/security-tools/matrix-clinic.ts`, `matrix-kiorex.ts` | as committed at `f488c076` | tenant/role tests, generated-matrix harness, shared consent engine |

**Method and limits**
- Read-only static inspection plus reading existing test sources and written records. **No test was executed by W63**; every "recorded test" statement is carried from the source file and is labelled as recorded, not as a fresh pass. No DB, AWS, GitHub API, DNS or deployed environment was called. No credential was read or used. No real customer, Clinic, Pilot or kx-test data was accessed. Only synthetic identifiers already appearing in tests (e.g. `demo_t_na`, `demo_t_df`) are quoted. No offensive testing was performed.
- Only the file named at the top was written. No manifest row, discovery baseline, Clinic file or sibling file was edited.
- Freshness caveat: the Clinic checkout moved from `8d5c2d2c` (baseline) to `08e71bda` during the same day; the workspace is at `f488c076` (vs baseline `933740a0`). Anything verified only against an older record is marked as such. See §7 for what changed.
- The prior `_docs/risk-mitigation-2026-12-07/SECURITY_PRIVACY_CLINICAL_AI_MATRIX.md` is a 14-row control-status table (VERIFIED/PARTIAL/MISSING) with a clinical-AI inventory, **not** a permission matrix by tenant/branch/record/field/purpose/role/service account/export/support/mobile. It is an input, not a substitute for this deliverable.

**Legend used in this document**

| Mark | Meaning |
|---|---|
| `E` | Enforced by code at the cited path and backed by a recorded test (not re-run by W63) or by a structural check |
| `P` | Partial: some enforcement / some evidence exists; scope, channel or test coverage is incomplete |
| `G` | Gap: not enforced, not tested, or contradicted — see gap register `GM-nn` |
| `?` | Unknown / not inspected in this pass (no claim either way) |
| `–` | Not applicable to this capability/dimension pair |

Evidence labels follow the closure vocabulary (`BUILT`, `FIXTURE_TESTED`, `LOCAL_STACK`, `DEPLOYED_TEST`, `UNVERIFIED`, `BLOCKED`, `HUMAN_REVIEW_PENDING`). Here `FIXTURE_TESTED` and `LOCAL_STACK` mean **recorded in the repo**, not re-run.

---

## 1. Data-flow overview (as-is)

Data categories observed in scope: patient identifiers (name EN/AR, phone, national ID, DOB, email, MRN); clinical records (encounters, visit notes, diagnoses, prescriptions, lab/radiology orders/results, vitals, documents); money data (invoices, invoice lines, payments, fees, operation/appointment fee fields, accountant ledger); staff/account data (email, role, `additionalRoles`, `isTenantOwner`, `passwordHash`, `mfaTotpSecret`, `mfaRecoveryHashes`, sessions, devices); consent records (`PatientConsent`, `MessagingConsent`, `PatientRecordShareConsent`); audit rows; integration credentials (`IntegrationClient.secretHash`).

| # | Flow (source → channel → destination) | What controls the flow today (evidence) | Current status |
|---|---|---|---|
| F1 | Staff browser SPA → Clinic REST API → Postgres | Per-request JWT validation re-reads the user row and active `UserSession` (`apps/api/src/auth/jwt.strategy.ts:31-62`); role guards / nav-tab checks; tenant id taken from the token, not from headers/query/body; `tenantId` on models (`platform/test/tenancy.test.ts:51-59` structural; Clinic `apps/api/src/e03-tenant-isolation.integration.test.ts:232-331` recorded HTTP sweep) | E (recorded) |
| F2 | Mobile staff app → Clinic `/mobile/*` → Postgres | `X-Kiorly-Client` + `X-Kiorly-Device`/`-Token` headers; device binding + plan gate (`apps/api/src/mobile/mobile.interceptor.ts:32-49`, `apps/api/src/mobile/mobile-plan.guard.ts`); per-module role list (`apps/api/src/mobile/mobile-roles.ts:23-56`); endpoint module check (`apps/api/src/mobile/mobile.service.ts:142-146`) | P (module/device tested; offline/queued sync gaps) |
| F3 | Partner / machine integration → Clinic `/integrations/*` | Integration client bearer `clientKey.secret` (hashed at rest), `scopes`, `allowedClinicIds` (`apps/api/src/integrations/integration-client.service.ts:31-52,136-139`); guard requires listed scopes (`apps/api/src/integrations/integration-auth.guard.ts:39-40`); machine-API tenant isolation test (`apps/api/src/e03-tenant-isolation.integration.test.ts:306-326`); standalone-connect intake HMAC/nonce/skew test (`e2e/test/22-standalone-connect.e2e.ts:102`) | P (scoped; empty clinic allow-list = all branches; no audit/rotation found) |
| F4 | Clinic outbox → Kiorly marketplace (patient app) | Per-scope patient consent (`RecordShareScope`); "nothing is shared without an active consent for that scope" (`Docs/KX11_RECORD_SHARE.md`); revocation cancels queued governed events and dispatch re-checks `shareStillConsented`, fail-closed when patient id cannot be resolved (`apps/api/src/compliance/consent-share-guard.service.ts:1-60`); scope list enforced in `marketplace/record-share.service.ts` | P (consent-gated; `SHARE_WITH_OTHER_CLINICS` stored, "enforced later" per doc) |
| F5 | Platform support → support access session → Clinic patient chart | Platform user requests with reason + duration; tenant owner/`GROUP_ADMIN` approves/denies; approval sets `expiresAt` + optional unmask; active approved session required to open chart; masked by default; read log + audit row (`apps/api/src/support/support-access-session.service.ts:13-14,33-48,102-148,169-230,255-340`) | P (one chart endpoint; only 2 recorded tests) |
| F6 | Owner/admin export → file artifact | SC-05 CSV/patient export owner/`GROUP_ADMIN` only + `EXPORT` subscription action, 72 h hashed download token, audited; data-explorer SQL/documents export `GROUP_ADMIN` or platform super admin with tenant membership + `EXPORT` action; credentials stripped from SQL export at `08e71bda`; report/accountant/FHIR exports have their own role gates (see §3.8) | P (multiple gates; no single export-control matrix; KX-PT-L4 fixed in code only) |
| F7 | Control Center operator → marketplace back-office API → dashboards/admin data | `apps/api/src/auth/internal-roles.ts` role table (brand, `productScope`, `scoped` allow-list, dashboards, `stepUp`); guard refuses mixed families and wrong workspace (`apps/api/src/auth/jwt-auth.guard.ts:230,249-261,304-306`); support ticket tuple isolation test (`apps/api/test/control-center-support-tuple-isolation.int.spec.ts:1-40`) | P (BUILT/FIXTURE_TESTED per `_docs/control-center/CAPABILITY_MATRIX.md:9-16`; deployed verification not done here) |
| F8 | Background jobs (audit digest → S3; messaging worker; outbox dispatcher) | Audit digest write-once S3 objects, per-org separation, job off by default (`apps/api/src/audit/e48-audit-digest.integration.test.ts` recorded); messaging worker re-checks consent before send (`Docs/MESSAGING_CONSENT.md`); outbox dispatch checks consent (`consent-share-guard.service.ts`). No complete service-account/job inventory found. | P / G (no inventory, no least-privilege grant list, no rotation proof) |

---

## 2. Permission crosswalk — key capabilities × the ten S22 dimensions

Markers: `E` enforced + recorded evidence, `P` partial, `G` gap/not enforced/untested, `?` unknown/not inspected, `–` n/a. The cell is a summary only; the evidence and the gap detail are in §3.1–§3.10 and the gap register §8.

| Capability (current code) | Tenant | Branch | Record | Field | Purpose | Role | Svc acct | Export | Support | Mobile |
|---|---|---|---|---|---|---|---|---|---|---|
| C1 Own-tenant staff reads patient/appointment/invoice | E | P | P | P | P | E | – | – | – | P |
| C2 Foreign-tenant id in path/query/header/body | E | – | – | – | – | – | – | – | – | – |
| C3 Branch-scoped admin/manager reads, lists, creates invoice (E04) | E | E | – | P | – | E | – | – | – | – |
| C4 Record share to Kiorly patient app (visit summary / Rx) | E | – | P | P | E | – | P | – | – | – |
| C5 Family/guardian delegation for booking/prescription collection | E | – | P | – | P | P | – | – | – | – |
| C6 Money fields on invoice / encounter / appointment / operation | E | P | – | E | – | E | – | – | – | P |
| C7 Platform support opens a Clinic patient chart | E | – | – | E | P | P | – | – | E | – |
| C8 SC-05 tenant / patient export | E | – | – | P | P | E | – | E | – | – |
| C9 Data-explorer SQL / org-backup / documents export | E | – | – | E | – | E | P | P | – | – |
| C10 Report / accountant / FHIR export | E | P | – | P | – | E | – | P | – | – |
| C11 Mobile bootstrap + endpoint module gating | E | P | – | P | – | E | – | – | – | E |
| C12 Mobile device register + remote sign-out | E | – | – | – | – | E | – | – | – | E |
| C13 Partner integration API (bearer client) | E | P | – | – | – | P | E | – | – | – |
| C14 Control Center internal route access | E | – | – | – | – | P | – | – | – | – |
| C15 Control Center support ticket access (tuple) | E | P | – | P | – | P | – | – | P | – |

---

## 3. The ten dimensions — enforced today, missing/unknown, target policy

### 3.1 Tenant (S22-R001) — **PARTIAL (strongest dimension; recorded evidence, not re-run)**

**Enforced today**
- Prisma models carry `tenantId` or are children of tenant-scoped models, except a named GLOBAL allow-list. Structural check: `platform/test/tenancy.test.ts:19-59` (Clinic, Pharmacy, Lab schemas; rule comment says it is structural, "NOT a proof of runtime isolation"; skipped if sibling schemas missing).
- **Runtime real-HTTP sweep:** `apps/api/src/e03-tenant-isolation.integration.test.ts` (Clinic, 333 lines; `skip: !MAY_MUTATE`; needs a `test_*` DB or CI). It drives A's owner against every documented route using B's ids: FOREIGN reads (`:232-265`), FOREIGN mutations leave B's rows unchanged (`:268-271`), OWN reads never contain B identifiers (`:273-284`), ANON never 2xx on protected routes (`:286-303`), machine API client of A cannot read B (`:306-326`), no 5xx in sweeps (`:328-331`).
- Tenant id is never trusted from headers/query/body: `e2e/test/46-edge-tenant.e2e.ts` X1 reads 404/403 for foreign ids (`:21-31`), X2 writes refused and nothing changes (`:33-39`), X3 `?tenantId=`/`x-tenant-id` ignored (`:41-49`). Local stack (demo tenants), recorded.
- Per-request identity re-read: `apps/api/src/auth/jwt.strategy.ts:31-62` loads the user by `payload.sub` + tenant and checks `deletedAt`/`deactivatedAt` and active `UserSession` (`revokedAt: null`, not expired) — so disabled user / revoked session fails the next request. Recorded e2e `46-edge-tenant.e2e.ts` M2 (`:63-76`) for soft-delete and billing seat; M1 (`:54-61`) for role downgrade on the same token.
- `_docs/control-center/CAPABILITY_MATRIX.md:8-16` records product-scope workspace isolation (`marketplace_super_admin` / `business_super_admin` 403 across routes; `platform_owner` break-glass) as BUILT / FIXTURE_TESTED in the marketplace/Control Center API. Code: `/tmp/v6-siblings/kiorex-platform/apps/api/src/auth/internal-roles.ts:337-341,418-506`; guard `apps/api/src/auth/jwt-auth.guard.ts:230,249-261,304-306`; tests `apps/api/test/internal-roles.int.spec.ts:69-164`.

**Missing / unknown**
- A written tenant × channel matrix is absent. The recorded E03/E04/hosted specs are tests, not a policy; hosted `e2e/kx-test/tests/24-authorization-isolation.spec.ts` is API-level and older than the current HEAD; no hosted run at `08e71bda` was found or executed here (baseline §2.1, §5).
- Two-party models are cross-tenant by design (Referral, Lab network B2B): the structural test comment at `platform/test/tenancy.test.ts:17-18` says these need their own authorisation tests; not adjudicated here.
- Cache / CDN / file / job / backup tenant binding is not proven by runtime tests: the isolation crosswalk `apps/api/src/common/isolation-matrix.node.test.ts:31-47` marks cache, file, backup, event, report cells as covered by **pure predicates in the same test file** (`:50-96`) which are not imported by any production service (grep for the module name finds only the test itself). Treat those cells as PREDICATE-ONLY, not wired evidence.
- Cross-tenant IDOR on newer routes: internal pentest addendum says it was not repeated (baseline §2.1); this pass did not run it.
- Every other sibling product (Pharmacy, Lab, Radiology, Dental, Account, Passport) has its own tenant model; only their structural tenancy participation (Pharmacy/Lab in `tenancy.test.ts`) and the pharmacy/lab role tables were read. Their runtime tenant evidence is UNKNOWN in this pass.

**Target policy (prompt §22):** tenant isolation on every surface — APIs, exports, jobs, caches, files, search, reports, notifications, backups; tenant id derived from the authenticated principal, never from client input; zero cross-tenant disclosure as a release gate (prompt §31). Allowed/denied cases tested only through normal app interfaces/integration tests.

---

### 3.2 Branch (S22-R002) — **PARTIAL (one domain tested; scoped roles only)**

**Enforced today**
- "Branch" in Clinic is the `Clinic` row; branch scope is `ClinicAdminScope` rows for exactly two roles: `CLINIC_ADMIN` and `BRANCH_MANAGER` (`apps/api/src/common/clinic-scope.ts:8-20`). Other roles get `null` = not limited by clinic assignment (`fetchClinicScopeIds` returns `null`).
- `fetchClinicScopeIds` / `CLINIC_SCOPE_ROLES` appear in **28 non-test source files** (grep, 17 Dec), including `patients.service.ts`, `appointments.service.ts`, `encounters.service.ts`, `invoices.service.ts`, `expenses.service.ts`, `operations.service.ts`, `revenue.service.ts`, `reports.service.ts`, `reports/accountant-export.service.ts`, `hr.service.ts`, `clinics.service.ts`, `admin-insights.service.ts`, `telehealth.service.ts`.
- HR scope is narrower for `HR_OFFICER` (linked employee's clinic only) and delegated `UserClinicEmployeePrivilegeGrant` (`clinic-scope.ts:23-46`; assignment management `user-clinic-privilege-grants.service.ts:25-60`, clinic admin can only assign inside their own `ClinicAdminScope`).
- Recorded integration test (see worked example §4): `apps/api/src/invoices/e04-clinic-scope.integration.test.ts:1-71` (branch-scoped admin/manager denied other branch's invoice on read/list/create; group admin sees both; foreign tenant denied; removing the scope row removes access at once).
- FHIR export applies branch scope: `apps/api/src/fhir/fhir-export.service.ts:28-31`; test `e12-fhir-export.integration.test.ts:66-77` (receptionist refused, physician with branch access served). Accountant export applies clinic scope via `fetchClinicScopeIds`: `apps/api/src/reports/accountant-export.service.ts:25-34`.
- Nav tabs are per-user/per-role, not per-branch: `apps/api/src/user-nav-tabs/tenant-role-nav-tabs.service.ts:15-45` (only `GROUP_ADMIN` manages role tabs); `user-nav-tabs.service.ts:30-45` (group admin or clinic admin; clinic admin limited to targets in their scope and cannot target org-wide roles); `clinic-admin-rbac-policy.ts:10-56`.
- Mobile physicians see only their own schedule (`mobile.service.ts:150-153`: `scheduleWhere` filters to `clinicianId = userId` for a non-owner PHYSICIAN) and module gating is role-based, not branch-based.

**Missing / unknown**
- No branch × role matrix exists. Beyond two roles there is no branch restriction mechanism in the shared helper: a `PHYSICIAN`, `NURSE`, `RECEPTIONIST`, `CALL_CENTER`, `FINANCE_OFFICER`, `GROUP_SUPERVISOR` etc. is tenant-wide by default. Whether that is intended is not adjudicated.
- Cross-branch denial tests are concentrated in invoices (E04) and a few suites (`patient-profile.integration.test.ts`, `invoice-shadow.integration.test.ts`, `t03-cross-channel-slot.integration.test.ts`, `field-visit.node.test.ts`, `hv01-home-visits.integration.test.ts`, `e12-fhir-export.integration.test.ts`, `accountant-export.integration.test.ts` reference `clinicAdminScope`/branch scope — grep). No systematic per-route branch sweep was found.
- `ClinicAdminScope` is loaded per request by services; there is no recorded test that a scope **change** mid-session (other than removal in E04) is reflected across search/reports/notifications/caches. Branch-level search/report/export consistency is UNVERIFIED.
- Group-wide roles (`GROUP_ADMIN`, `GROUP_SUPERVISOR`) are tenant-wide with no branch bound; branch switching is a UI concern. Target says least privilege — needs product-owner decision.
- Control Center has market/vertical/org/tenant seat tuples (not branches): `apps/api/test/control-center-support-tuple-isolation.int.spec.ts:1-40` (assignment tuple isolation on support tickets; supports `product × market × org × tenant` seat scoping per `internal-roles.ts:368-385`). That is not a Clinic branch control.

**Target policy (prompt §22 + §04/§16):** explicit branch grants resolved server-side per role; deny cross-branch reads/writes on all surfaces; no branch handover without authorization; branch scope honoured in search, reports, exports, notifications and mobile; branch changes effective on the next request.

---

### 3.3 Record (S22-R003) — **PARTIAL (mostly tenant/role-level, not per-record relationship)**

**Enforced today**
- Within a tenant, record access is primarily **role + tenant + (for two roles) branch** based. There is no universal per-record ACL for encounters, results, invoices or documents.
- Record sharing to the patient app: consent per scope (`RecordShareScope`: `VISIT_SUMMARY`, `PRESCRIPTIONS`, `LAB_RESULTS`, `RADIOLOGY_REFERRALS`, `SHARE_WITH_OTHER_CLINICS`) — `Docs/KX11_RECORD_SHARE.md`; share code `apps/api/src/marketplace/record-share.service.ts`; tests `kx11-record-share.node.test.ts` / `.integration.test.ts`; consent guard `compliance/consent-share-guard.service.ts:1-60`.
- Patient removal withdraws record-share grants, patient consents and messaging consents in the caller's transaction (`consent-share-guard.service.ts:62-106`) and cancels queued governed events.
- Family/guardian delegation exists in two layers:
  1. `PatientFamilyLink` persisted relations with scoped grants + expiry (`apps/api/src/patient-identity/patient-relationships.service.ts:19,82-111`; policy `relationship-policy.ts:1-90`). `resolveBookedBy` enforces `BOOK_APPOINTMENTS` at booking (`booked-by.ts:1-20`, used in `appointments.service.ts:4`); `canAct` endpoint is described as used by booking, prescription collection and UI (`patient-relationships.service.ts:105-111`).
  2. Pure policy `family-delegation.core.ts:1-38` (purpose-limited, expiry/revoke stop reads, `PRIVATE_NOTES` always denied); recorded unit test `family-delegation.node.test.ts:1-35`. **It is wired only to `/patients/family-delegation/preview`, documented as a synthetic check with no DB write** (`patient-relationships.controller.ts:30-45`).
- Share-with-other-clinics scope is stored, not enforced ("enforced later", `Docs/KX11_RECORD_SHARE.md`).
- Patient-scoped file download is a pure predicate only (see §3.1 gap) — no runtime wiring found.

**Missing / unknown**
- No record-type × role × channel matrix (patients, encounters, notes, invoices, documents, results, prescriptions) exists. Product-owner adjudication (KX-PT-L6) is open.
- **Family/guardian delegation does not gate general record reads** — only booking (`booked-by.ts`) and the `can-act`/preview checks. The recorded `family-delegation.core` test does not prove that `/patients/:id/encounters`, lab results, invoices or documents consult it; grep shows `canAccess` used only in `patient-relationships.controller.ts:41`.
- `SHARE_WITH_OTHER_CLINICS` stored but not enforced; cross-clinic sharing path unverified.
- Emergency/break-glass record access: not found as a Clinic record-access mechanism (Control Center has `platform_owner`/JIT break-glass for admin routes, §3.7).
- Per-record ownership for clinicians (e.g. only treating clinician's patients) is not applied broadly; physicians see tenant patients within role gates (`clinic-scope.ts:13-19` returns `null` for non-scope roles). Whether that is intended is a policy question.

**Target policy (prompt §16, §22):** separate authentication, person identity, roles and clinical relationship; purpose-bound record access; guardian/dependent authority time-limited and scope-limited; consent receipts, withdrawal and access history; revoked delegation denied while viewing; a common identity confers no blanket clinical access; emergency access only when approved and audited.

---

### 3.4 Field (S22-R004) — **PARTIAL (money visibility + support masking + selected encryption; no classification map)**

**Enforced today**
- **Money visibility (field-level masking):** role defaults + per-user override `UserMoneyVisibilityOverride` (`apps/api/src/common/money-access-override.ts:1-59`, tests `.node.test.ts`; loader/role defaults `apps/api/src/common/user-money-visibility.ts:1-126`). Role defaults: `PHYSICIAN` sees own encounter fee only; `RECEPTIONIST`, `CLINIC_ASSISTANT`, `BRANCH_MANAGER` front-desk set; `GROUP_ADMIN`, `GROUP_SUPERVISOR`, `FINANCE_OFFICER`, `CLINIC_ADMIN` are operation-money roles (`operations/operation-money-access.ts:5-20`); `CALL_CENTER` excluded by default. Enforced at read/format points: `invoices.service.ts:117-153,418`; `encounters.service.ts:265`; `appointments.service.ts:208`; `operations.service.ts:247`; `patient-360.service.ts:307`. Only `GROUP_ADMIN`/`CLINIC_ADMIN` may change a user's override; org admins cannot be overridden (`user-money-visibility.service.ts:17-70`). Report exports refuse hidden money fields (`reports-export.service.ts:40-49`).
- **Support chart masking:** phone `***…`, national ID only last 4, DOB/email null, `phiMasked` flag (`support-access-session.service.ts:286-318`); recorded test asserts these (`pa04-support-access.integration.test.ts:93-126`). Read log `supportAccessReadLog` + audit `support.patient_chart_read` (`:320-338`).
- **Application-level encryption:** AES-256-GCM, 12-byte IV, 16-byte tag, AAD binds tenant (+ purpose) (`apps/api/src/common/pii-crypto.ts:9-44`); used for home-visit addresses, CM04 patient address/emergency contact, clinician-verification fields (baseline §2.5). Key required in production (`pii-crypto.ts:19-23`).
- **Redaction of diagnostics:** assistant message sanitizer redacts email/phone/national ID/name/UUID before external LLM (baseline §2.5); audit/log redaction helpers (baseline §2.6); PHI scan in `e2e/test/56-security-phase34.e2e.ts:133-161` recorded.
- **SQL export credential fields:** `USER_SQL_EXPORT_SELECT` explicit allow-list + `stripUserCredentialFields` defence-in-depth (`apps/api/src/admin/data-explorer/tenant-sql-export.ts:9-44,150-158`); recorded node test `tenant-sql-export-redaction.node.test.ts:78-152` (new at `08e71bda`).

**Missing / unknown**
- No field classification map (identifiable / clinical / financial / credential / audit) and no field-level access policy beyond money visibility. Most PHI fields are not application-encrypted; DB storage encryption is the main at-rest control (CDK `storageEncrypted: true`, baseline §2.5). `DB_SSL_VERIFY` is opt-in/OFF by default (handbook 05, baseline §2.5) — in-transit verification gap.
- Support chart still returns national ID last-4, names, MRN; whether that satisfies "default support view excludes identifiable patient details" is a DPO/product decision (`pa04` asserts only phone mask, last-4, DOB null). No field map for support tickets, timeline, tracking logs or escalation payloads (baseline §2.4; `support.controller.ts:103` tracking logs endpoint).
- No masking policy for diagnostics/logs across every service; assistant sanitizer is one path.
- Money visibility is per-user override on 3 areas (operations, encounters, appointments) — not a general field-level permission system; list/formatters that bypass helpers are UNKNOWN.
- Other siblings' field-level controls not inspected.

**Target policy (prompt §16, §20, §22, §25):** documented data classification and field minimisation; default support view excludes identifiable patient details; least-privilege money visibility; encryption in transit and at rest with managed keys and rotation; masked/opt-in diagnostics with correlation ids only; no secrets or PHI in logs.

---

### 3.5 Purpose (S22-R005) — **PARTIAL (specific consent gates only)**

**Enforced today**
- Clinic consent purposes `DATA_PROCESSING`, `AI_PROCESSING`, `MARKETPLACE_SHARING`, `MESSAGING_MARKETING` (`apps/api/src/compliance/consent-policy.constants.ts:5-16`; doc `Docs/PATIENT_CONSENT.md`); `ConsentPolicyService.require(tenantId, patientId, purpose)` denies with `PATIENT_CONSENT_*_REQUIRED` (`consent-policy.service.ts:65-108`); tenant-bound lookup (`:75-92`); legacy `PatientDataProtectionConsent` counts for `DATA_PROCESSING` (`:79-85`). Gates: AI gateway when `patientId` set; marketplace integration booking; marketing messaging (doc + tests `sc03-consent-policy.*`, `g-p0-02-consent-events.integration.test.ts`).
- Messaging consent per patient × channel × purpose (`TRANSACTIONAL` default granted, `MARKETING` default not); send gates and worker re-check after queueing; STOP/إلغاء opt-out (`Docs/MESSAGING_CONSENT.md`; tests `ms03-messaging-consent.*`).
- Record sharing: per-scope consent (`Docs/KX11_RECORD_SHARE.md`, §3.3), revocation cancels queued shares and re-checks at dispatch (`consent-share-guard.service.ts:33-60`). Patient removal withdraws consents (`:62-106`).
- Shared engine: purpose-bound, expiring, revocable consent ledger; absent consent = deny (`platform/engines/consent.ts:1-21`; unit tests `platform/test/*`).
- Family delegation: purposes `BOOKING`, `RESULTS` allowed; `PRIVATE_NOTES` always denied; expiry/revoke stop (`family-delegation.core.ts:17-38`; recorded test `family-delegation.node.test.ts:16-35`). Relationship policy has explicit scopes (`relationship-policy.ts:1-90`, `@kiorly/patient-identity` engine).
- Documents: `Docs/LEGAL_PACK.md` (terms, DPA, privacy notice), `Docs/RECORDS_OF_PROCESSING_EG.md` (ROPA template), `Docs/PATIENT_CONSENT.md`, `Docs/MESSAGING_CONSENT.md` — these are clinic-facing docs/templates, not a platform purpose matrix.

**Missing / unknown**
- No purpose × data-category × role matrix; the ROPA is a template for clinics to complete. No single consent-purpose → data-flow map.
- Consent enforcement is at selected gates only; it is not a general read-time gate on every record endpoint. A patient who withdrew a purpose can still have records read by staff roles under role + tenant rules — whether that is intended is not adjudicated.
- Withdrawal across every downstream copy is only partly evidenced (baseline §2.9); exported copies after consent withdrawal not addressed (R043; W64 scope).
- Consent wording/versioning and privacy notice are counsel/DPO-pending; no gate evidence. No sign-off is claimed here.
- Purpose in the `platform/engines/consent.ts` ledger is not wired to Clinic `ConsentPolicyService` (separate engines; integration UNKNOWN).

**Target policy (prompt §12, §16, §22):** purpose-bound access on every processing activity; data-use matrix per source/purpose/controller/lawful authorization/recipient/retention/withdrawal/audit; absent consent = deny; withdrawal immediate; separate provider-originated records, marketplace bookings, referrals, analytics and campaigns; no secondary use of private patient lists; consent wording/versioning reviewed by qualified owners.

---

### 3.6 Role (S22-R006) — **PARTIAL (real role enforcement; generated matrix not adjudicated; additional-role divergences)**

**Enforced today**
- Clinic roles (Prisma enum): `PLATFORM_SUPER_ADMIN`, `GROUP_ADMIN`, `GROUP_SUPERVISOR`, `BRANCH_MANAGER`, `PHYSICIAN`, `NURSE`, `RECEPTIONIST`, `CALL_CENTER`, `HR_OFFICER`, `FINANCE_OFFICER`, `CLINIC_ADMIN`, `CLINIC_ASSISTANT`, `SALES_REP` (`apps/api/prisma/schema.prisma:16-31`).
- Model: primary `User.role` + `additionalRoles[]` + `isTenantOwner`; effective roles = union; `PLATFORM_SUPER_ADMIN` cannot be an additional role (`apps/api/src/common/effective-roles.ts:13-52`); JWT/session carries `roles[]` (`Docs/RBAC_MULTI_ROLE.md`). Guard-rail test forbids direct `.role === UserRole` checks outside the helper (`apps/api/src/common/rbac-role-check.node.test.ts:59-72`).
- **Adjudication harness already exists:** `apps/api/src/common/e02-authorization-parity.integration.test.ts:44-116` pins a golden table of **12 capabilities × all 13 roles** against the shared `@kiorly/engines` policy engine and default-deny; it also asserts that a new role added to the schema fails the suite until placed in the table, and pins the six privileged-MFA roles (`:110-114`). Capabilities: `invoice.generate`, `operation.admin_edit_completed`, `employee.manage`, `employee.archive`, `org.clinical_delete`, `money.handle_patient_money`, `patients.self_registration.manage`, `money.approve_refund`, `group_admin.create`, `integration_clients.admin`, `audit_integrity.verify`, `inbound_events.replay` (`:54-67`).
- Maker-checker for refunds: `NOT_SELF` condition, requester cannot approve own refund; role policy [GROUP_ADMIN, CLINIC_ADMIN, FINANCE_OFFICER, BRANCH_MANAGER] (`e02...integration.test.ts:62,126-153`; `billing/patient-money.ts` `canApproveRefunds`).
- Server-side nav-tab/module role gates: `nav-tab-module-roles.ts:4-70` (e.g. revenue view/mutate, patients mutate, HR, reports, clinics, support, dashboard); `nav-tab-keys.ts:57-94` `ROLE_MAX` per-role tab sets; `nav-tab-access.service.ts:44-74`; 48 call sites of `assertViewTab`/`assertMutateTab`/`assertDeleteTab`/`can*Tab` in non-test source (grep). Per-tab access modes `read`/`edit`/`write` (View/Edit/Full) and delete requires Full (`nav-tab-access.service.ts:50-74`; `nav-tab-access-modes.ts`; tests `hf-access-levels.node.test.ts`, `nav-tab-access-modes.node.test.ts`).
- MFA for privileged roles: `PRIVILEGED_MFA_ROLES` = `PLATFORM_SUPER_ADMIN`, `GROUP_ADMIN`, `GROUP_SUPERVISOR`, `BRANCH_MANAGER`, `CLINIC_ADMIN`, `FINANCE_OFFICER` (`apps/api/src/auth/privileged-mfa.ts:5-13`); enforcement `privileged-mfa-enforcement.ts` / `.guard.ts`; recorded tests `privileged-mfa-enforcement.node.test.ts:30,62` and `sc04-mfa-policy.integration.test.ts:39-60`; doc `Docs/SC04_MFA_POLICY.md` (production-like environments, 7-day grace, `401 MFA_SETUP_REQUIRED`). Baseline label: BUILT / FIXTURE_TESTED (local), hosted proof not recorded.
- Other role gates: `common/group-admin-role-policy.ts:1-29` (only a group admin can create/assign `GROUP_ADMIN`); `clinic-admin-rbac-policy.ts:10-56` (clinic admin cannot change org-wide roles); `invoice-generate-roles.ts`, `operation-admin-roles.ts`, `org-clinical-delete-roles.ts`, `employee-manage-roles.ts`.
- Generation harness exists but its output is not committed: `e2e/security-tools/matrix-clinic.ts` (Clinic 660 operations × 5 roles; excludes `/dev|webhooks|export|download|backup` paths and skips `{param}` GETs for the role sweep; also cross-tenant GET check) and `matrix-kiorex.ts`. Pentest record `_docs/security/PENTEST_2026-11_REPORT.md (internal, not in repo):95`: generated and spot-checked, **not adjudicated against a written policy (KX-PT-L6)**. Open item text at `:53` (nurses/doctors read `billing/kiorex/charges`, `billing/wallet`, `billing/addons`; front desk reads `billing/refunds` — product-owner question).
- Control Center internal roles (sibling `kiorex-platform` `efaa1395`): `platform_owner` (global, `stepUp: true`), legacy `super_admin` (deprecated compatibility alias), `marketplace_super_admin`, `business_super_admin`, plus scoped department roles (`apps/api/src/auth/internal-roles.ts:337-364`); product-scope workspace check (`:418-436`); mixed marketplace+Business families refused without platform owner (`:448-451`); dashboards per brand (`:471-489`); step-up roles (`:492-...`); generated role matrix `Docs/INTERNAL_ROLES.md:11-35`; drift test `apps/api/test/internal-roles.int.spec.ts:37-104`.

**Missing / unknown**
- **No written, owner-adjudicated role × capability policy.** The E02 golden table is a parity pin for 12 selected capabilities, not the full 660-operation Clinic matrix; KX-PT-L6 is still open (`_docs/security/PENTEST_2026-11_REPORT.md (internal, not in repo):53,95,132`). Generated matrix outputs are not in the repo.
- **Pinned divergences:** four capabilities are explicitly "primary role only" — an `additionalRoles` entry does not grant them (`e02...integration.test.ts:55-59` notes + assertion at `:94-104`): `invoice.generate`, `operation.admin_edit_completed`, `employee.manage`, `employee.archive`. Whether that is intended for multi-role users is a policy question.
- **Nav-tab semantics need confirmation:** `canViewTab` returns `true` immediately when the user's role is in `viewRoles` (`nav-tab-access.service.ts:44-48`), and `canMutateTab` returns `true` when the role is in `mutateRoles` unless the tab mode is `read` (`:50-58`). A user-level `UserNavTabGrant` that removes a tab therefore does not shorten the role-based API view/mutate gate; only the self-registration path explicitly checks `effectiveTabKeysForUser(user).has("patients")` (`patient-identity/self-registration-access.ts:26-29`; test `g-xp-04-receptionist-qr.integration.test.ts:82-88`). If user-level tab removal is meant to deny API access generally, this is a gap — flagged for verification, not asserted as an exploit.
- Custom roles: not found in Clinic (roles are the fixed enum); Control Center has JIT elevation + allow-list roles, and enterprise-ops has custom-role catalogue routes (`internal-roles.ts:97-115,340-364`) — enforcement not verified here.
- Privileged MFA live/hosted proof is missing: passkey/Cognito privileged pool flag defaults `false`, no `SIGNED_IN_VERIFIED` evidence (`_docs/control-center/COGNITO_MFA_PILOT_RUNBOOK.md`, baseline §2.2). `platform_owner` step-up exists in code but live verification not done here.
- `PLATFORM_SUPER_ADMIN` in Clinic can also be granted by env email allowlist (`common/platform-super-admin.ts:11-22`), a second path outside role assignment; its operational use is undocumented.
- Hosted role tests for the current HEAD not run; the E02 parity integration test needs Postgres and was not run here.
- Other product role models: Pharmacy/Lab use fine-grained permissions (see §6); Radiology/Dental/Account/Passport not inspected.

**Target policy (prompt §04, §16, §18, §22, §27):** one written role × capability matrix per product adjudicated by the product owner; least privilege; fail-closed default deny; MFA/step-up for privileged roles; maker-checker for money approvals; role changes effective consistently across surfaces; per-role/per-branch presentation never changes privileges; custom roles bounded by a locked safety floor.

---

### 3.7 Service account (S22-R007) — **PARTIAL (real client scoping; no inventory; global break-glass remains)**

**Enforced today**
- Clinic partner integration clients: tenant-scoped `IntegrationClient` (`apps/api/prisma/schema.prisma:3613-3635`: `tenantId`, `clientKey`, `secretHash`, `scopes`, `allowedClinicIds`, `deactivatedAt`); bearer `clientKey.secret` parsed/hashed (`integrations/integration-token.ts:19-40`); authenticate rejects deactivated clients (`integration-client.service.ts:31-52`); only organization admins manage clients (`:25-29`, `ADMIN_ROLES`); a client can only be created with `allowedClinicIds` resolved inside the tenant (`:70-72,88-112`); scope guard `integration-auth.guard.ts:39-40`; branch allow-list `clinicAllowed` (`:136-139`). Machine-API cross-tenant test `apps/api/src/e03-tenant-isolation.integration.test.ts:306-326`. Standalone-connect intake: unsigned/wrongly signed/old secret/replayed/revoked/expired refused with the same 401 (`e2e/test/22-standalone-connect.e2e.ts:102`).
- Control Center internal roles (sibling `kiorex-platform` `efaa1395`): `kiorly_*` department roles are deny-by-default allow-list (`internal-roles.ts:12-18,347-364`); mixed marketplace/Business families refused (`:448-451`); product-scope workspace isolation (`:418-436`); `platform_owner` standing break-glass is audited (`internal.break_glass_used`) and optionally step-up gated (`auth/break-glass.ts:1-30,82-102`; unit tests `auth/break-glass.unit.spec.ts`, `control-center-security-regression.unit.spec.ts`); temporary elevation via `ControlCenterJitGrant` re-validated per request, never elevatable to platform owner (`break-glass.ts:18-60`); `Docs/INTERNAL_ROLES.md` generated matrix. `CAPABILITY_MATRIX.md:9-16` records these as BUILT / FIXTURE_TESTED.
- Platform-role inventory decision context: `_docs/depth-master/decisions/D-super-admin-separation.md:3` still says **NOT STARTED** (13 Dec) and describes one unscoped `super_admin`; that contradicts the sibling code at `efaa1395` and `_docs/control-center/CAPABILITY_MATRIX.md:9-16` (see §7 drift).
- Database roles / IAM: per-product DB roles and least-privilege IAM intent exist in tofu (baseline §2.1/§2.5); not re-verified here.

**Missing / unknown**
- **No service-account inventory** (which job/integration/worker reads or writes what data, scope, owner, rotation, expiry). None found in the workspace or Clinic.
- Integration client `clinicAllowed` returns `true` when `allowedClinicIds` is empty (`integration-client.service.ts:136-139`) — empty allow-list means **all branches**, the permissive default; creation with no allow-list is allowed (`:88-112`). Policy decision needed.
- No audit call found in `integration-client.service.ts` or `integration-admin.controller.ts` for client create/rotate/deactivate (grep for `audit` returned none) — credential lifecycle not audited in code found.
- No expiry/rotation schedule for integration client secrets; `deactivatedAt` exists; no recorded test on deactivation/rotation audit.
- `platform_owner` / legacy `super_admin` remain **global across both brands and all workspaces** by design (`internal-roles.ts:337-341,377-379`); legacy `super_admin` still accepted and is not step-up-gated (`Docs/INTERNAL_ROLES.md:15-16` table: `super_admin` step-up = no). Retirement/migration of accounts is a founder decision, not verified as complete.
- Passport/Control Center privileged pool `privileged_pool_enabled` defaults `false` and MFA sign-in evidence is unverified (baseline §2.2; runbook checklist rows blocked on founder).
- Background workers/jobs (outbox dispatcher, audit digest job, messaging worker, scheduled reports) have no service-identity matrix; only their data-level behaviours are partially tested.
- Sibling other-product service accounts/IAM not inspected.

**Target policy (prompt §22, §18, §16):** full service-account registry with owner, purpose, tenant/branch data scope, least-privilege grants and rotation; deny-by-default; MFA/step-up and audit for privileged operator roles; a scoped support/break-glass model with reason, expiry, approval and audit; no shared standing super-admin across brands; deployed values and offboarding verified.

---

### 3.8 Export (S22-R008) — **PARTIAL (working gates; no consolidated export-control matrix; KX-PT-L4 fixed in code at Clinic HEAD)**

**Enforced today**

| Export | Who / gate (code) | Scope / limits | Audit | Recorded tests | Status |
|---|---|---|---|---|---|
| SC-05 tenant CSV export + patient export | tenant owner or `GROUP_ADMIN` (`exports/tenant-export.service.ts:36-40`); `JwtAuthGuard` + `SubscriptionAccessGuard` + `EXPORT` action on all routes (`exports.controller.ts:18-31,37-57,73`); download by 72 h token hash (`tenant-export.service.ts:20,86-88,187-214`) | tenant-bound jobs; owner-only error `EXPORT_OWNER_ONLY`; `SUSPENDED` still allowed (`Docs/SC05_TENANT_EXPORT.md`) | `tenant.export.ready`, `tenant.offboarding.started`; job status; offboarding retention 30 d (`:21,241-270`); legal hold (`:276-294`) | `sc05-tenant-export.node.test.ts:11-31`; `sc05-tenant-export.integration.test.ts:51-54` | P |
| Data-explorer SQL export (`GET /admin/data-explorer/export/sql`) | `GROUP_ADMIN` (tenant) or platform super admin with tenant membership (`admin/data-explorer/data-explorer-access.ts:7-18`); EXPORT subscription action (`admin-data-explorer.controller.ts:158-171`); `assertDataExplorerAccess` + `assertExplorerTenant` in service (`admin-data-explorer.service.ts:139-158`) | selected tables; tenant id from principal; **credential columns excluded** (`tenant-sql-export.ts:9-44,150-158`); org-backup uses same generator (`org-backup.service.ts:306,361`) | not verified for this path in this pass | `tenant-sql-export-redaction.node.test.ts:78-152` (new at `08e71bda`); `admin-data-explorer.*` other tests | P; KX-PT-L4 fixed in code only |
| Data-explorer documents ZIP | same access gate + EXPORT action (`admin-data-explorer.controller.ts:169-...`; `admin-data-explorer.service.ts:160-185`) | uploaded files for selected entities | not verified | not specifically reviewed | P |
| Report export (`GET /reports/:key/export`) | view `reports` tab (`reports.controller.ts:38-40,262-275`); money report keys additionally require money visibility (`reports-export.service.ts:40-49`) | 10,000-row limit (`:30`); xlsx/PDF | not reviewed | `rp02-report-export.*` | P |
| Accountant export (CM10, flag OFF) | owner, `GROUP_ADMIN`, `CLINIC_ADMIN`, `BRANCH_MANAGER`, `FINANCE_OFFICER` (`accountant-export.service.ts:25-26`); branch scope (`:34`) | one branch/month | not reviewed | `accountant-export.*` | P |
| FHIR export (E12) | env `FHIR_EXPORT_ENABLED === "true"` else 404 (`fhir-export.service.ts:11-15`); roles `GROUP_ADMIN`, `CLINIC_ADMIN`, `BRANCH_MANAGER`, `PHYSICIAN` (`:15-24`); branch scope (`:28-31`); read-only; audit `FHIR_EXPORT` (`:41`) | one patient bundle; drafts excluded | audited | `e12-fhir-export.integration.test.ts:46-77` | P |
| Control Center reporting exports | `CC_REPORTING_READ/WRITE` allow-lists + domain ABAC in service; flag OFF by default (`internal-roles.ts:81-95`) | own workspace scope | JIT/break-glass audit helpers exist | not verified here | ? |

**Missing / unknown**
- No single **export-control matrix** (role × export type × field set × tenant/branch scope × purpose/flag × audit × expiry) exists. This table is the first consolidated view in the closure docs; it is not product-owner adjudicated.
- KX-PT-L4 (`_docs/security/PENTEST_2026-11_REPORT.md (internal, not in repo):51`) was **fixed in Clinic code at `08e71bda`** (commit "tenant SQL export credential redaction (KX-PT-L4)") with a recorded node test; **not verified on a deployed environment**, and I did not execute the test. The baseline's "KX-PT-L4 open" is stale for the current HEAD's code (see §7).
- Export tokens are bearer tokens valid 72 h; downloaded CSV/PDF/SQL copies have no expiry or recall statement — exported-copy limits are a gap (S22-R043; handled by sibling W64, not this file).
- Tenant SQL export / documents export access gate allows platform super admin only with a tenant (assertExplorerTenant throws otherwise) — fine; but `PLATFORM_SUPER_ADMIN_EMAILS` env allowlist also satisfies `isPlatformSuperAdmin` (`platform-super-admin.ts:19-22`).
- No export-purpose/consent check on bulk clinical export beyond role/subscription; no field classification per export.
- No `export` audit test coverage for data-explorer/documents/report exports found in this read.
- Deletion executor for `deletionScheduledAt` / `retentionEndsAt` was not found at baseline; grep of current Clinic HEAD not repeated here → UNKNOWN (baseline §2.8, G10).

**Target policy (prompt §12, §22, §25, §32):** export controls per role/data class/purpose; owner/admin approval; credentials and secrets never exported; scoped expiring tokens; audit every export; documented exported-copy limits; exports respect tenant, branch, consent withdrawal and legal hold; masked/small-cell suppression for analytics.

---

### 3.9 Support (S22-R009) — **PARTIAL (one tightly scoped chart path; other support surfaces unproven)**

**Enforced today**
- Clinic support access session (`apps/api/src/support/support-access-session.service.ts`, 342 lines): only a platform super admin may request (`assertPlatform` `:33-37`; `openPatientChart` `:255-257`); `reason` trimmed and required (`:106-108`); duration clamped 15 min–8 h, default 60 (`:13-14,109-112`); tenant owner or `GROUP_ADMIN` approves/denies (`assertOwnerApprover` `:39-48`; `decide` `:169-226`); approval sets `expiresAt = now + durationMinutes` and `phiUnmasked` only if the request asked for unmask and the owner allows (`:203-213`); `expireIfNeeded` marks `EXPIRED` after `expiresAt` (`:80-92`); revoke sets `REVOKED` (`:228-248`); active approved, non-expired session required to open the chart (`:255-284`, `SUPPORT_ACCESS_REQUIRED`); masked by default (`:286-318`); every open writes `supportAccessReadLog` and `auditLog` `support.patient_chart_read` (`:320-338`); request/approve/deny/revoke audited (`:120-135,180-226`).
- Recorded integration test `pa04-support-access.integration.test.ts`: denied without active approved session (`:84-91`); allowed masked chart only after owner approval, asserts phone `***…`, nationalId ends `4567`, DOB null, read log `masked=true`, audit row (`:93-126`).
- Tenant support ticket tools use nav-tab roles `SUPPORT_VIEW_ROLES`/`SUPPORT_MUTATE_ROLES` (`user-nav-tabs/nav-tab-module-roles.ts:47-60`; `support/support-access.ts:1-45`). Support tickets remain tenant-side (clinic staff ↔ Kiorly support).
- Control Center support (sibling `kiorex-platform` `efaa1395`): `support` (marketplace, broad) / `kiorly_support` (Business, scoped allow-list) (`internal-roles.ts:345,364`); masked lookup route `admin/internal/support/lookup` (`:268-269`); ticket access tuples product×market×org×tenant (`control-center-support-tuple-isolation.int.spec.ts:1-40`); "no dashboard returns patient identifiers; support lookups are masked and audited, every dashboard view is audited" (comment `:15-16`; enforcement/tests `internal-roles.int.spec.ts:145-163`).
- `Docs/SUPPORT_OPS.md` covers ticket SLA/WhatsApp line (GT-04), not scoped data access.

**Missing / unknown**
- Only **two** recorded cases exist for PA-04 (no-session denied; approved masked allowed). **Not tested:** deny path, expiry after `durationMinutes`, revoke, unmask-approval path (positive), tenant mismatch, non-platform caller, platform caller with session for another tenant. Baseline §2.4; gap G4 still open.
- Support access covers **one patient-chart endpoint only** — not a scoped support console. No evidence that support ticket lists, tracking logs (`support.controller.ts:103`), escalation payloads, integration-failure admin views, dashboards or org lists mask patient identifiers or require reason/expiry/approval. "Default support view excludes identifiable patient details" is proven only for this chart endpoint (R028 → FIXTURE_TESTED chart only).
- No documented platform-support scope matrix (what a `support` / `kiorly_support` operator can see across tickets, logs, org lists, dashboards, lookups).
- Control Center support isolation tests not re-run here; deployed state not verified.

**Target policy (prompt §22, §25):** scoped support access with reason, expiry and required approval; default support view excludes identifiable patient details; diagnostics opt-in/scoped/redacted; no automatic patient screenshots; every support read audited; deny by default for any surface not explicitly granted; platform support least privilege and offboarding.

---

### 3.10 Mobile (S22-R010) — **PARTIAL (role/module allow-list and device sign-out tested; offline/queued-sync and push gaps)**

**Enforced today**
- Server-side role → module allow-lists (`apps/api/src/mobile/mobile-roles.ts:7-45`): `MANAGER_ROLES`, `CLINICIAN_ROLES`, `SIGNING_ROLES`, `VITALS_ROLES`, `REVENUE_ROLES`, `GROWTH_ROLES`, `ALERT_ROLES`, `DISPATCHER_ROLES`; `MODULES` map with screens (`:23-34`) — `clinic.visits` and `clinic.prescriptions` only PHYSICIAN/GROUP_ADMIN/GROUP_SUPERVISOR; `clinic.labs` same (`:26-28`); profession blocks: NURSE/ASSISTANT never prescriptions/visits (`:39-45,53`), lab review blocked for NURSE/ASSISTANT (`:45,54`). Nurse-edition home visits special case (`:52`).
- Endpoint-level module gate `MODULE_NOT_ALLOWED` (`mobile.service.ts:142-146`); bootstrap modules filtered (`:52,189`). Recorded node test `mobile-scoping.node.test.ts:23-37` (accountant/front desk/call centre denied prescriptions/labs; accountant denied patient search; nurse profession denied prescriptions even with PHYSICIAN role).
- Device binding: `X-Kiorly-Device` + token, sha256 token hash compare `timingSafeEqual`, inactive/mismatch → `401 DEVICE_REVOKED` (`mobile.interceptor.ts:32-49`).
- Entitlement gate: `mobile_staff_app` plan/config check, `PLAN_BELOW_PRO`/`FLAG_OFF`, suspended → off (`mobile-entitlement.service.ts:8,45-60`); global `MobilePlanGuard` runs before role guards so `FEATURE_DISABLED` wins (`mobile-plan.guard.ts:1-35`; `mobile.interceptor.ts` repeats).
- Device registration / rotation / list / push token / remote sign-out: `mobile.integration.test.ts:117-140` recorded — token hashed at rest, wrong token `DEVICE_REVOKED`, re-register rotates, non-admin cannot sign out another, org admin revokes device **and** refresh session (`UserSession.revokedAt`), idempotent. Workspace e2e `e2e/test/16-staff-mobile-clinic.e2e.ts:640,682` (device replay `DEVICE_REVOKED`; remote sign-out access token stops "everywhere (app AND web)"); `Docs/MOBILE.md:22-24,54-56`.
- Session/JWT: per-request session check (`jwt.strategy.ts:31-62`); refresh rotation and revoke-all recorded (`auth/e01-refresh-rotation.integration.test.ts:29-51`; e2e `43-edge-identity.e2e.ts:69,84`).
- Growth/marketing mobile endpoints separate `growth-mobile.*` (not reviewed in depth).

**Missing / unknown**
- **Offline/queued-sync scoping after role or device revocation is not tested.** Mobile app queues writes; `Docs/MOBILE.md:78` says "no offline conflict API (the app queues writes; `PATCH /encounters/:id` is last-write-wins on a draft)". No test that queued writes from a revoked device/role are rejected server-side; no proof local cached clinical data is purged on sign-out (baseline §4, R035/R042/R052).
- **Push payload / notification content** after device revocation or for a removed role is not tested (baseline §5; X04/E14 not started).
- No mobile permission matrix across screens × sync × offline store × push payload; modules are coarse (screen lists in code) and not cross-checked against web permissions.
- Branch scoping on mobile: physician schedule is own-filtered; other modules rely on service-layer scope, not a mobile-specific branch check → UNKNOWN for admin/manager mobile lists.
- Real Expo push is mock only (`Docs/MOBILE.md:50,78`); physical-device/platform evidence not in scope here.
- Mobile plan / entitlement edge cases (plan switch mid-session) not reviewed.

**Target policy (prompt §22, §16, §25, §27):** server-side role/module allow-list at least as strict as web; device binding, remote sign-out and session revocation with tested reconnect; offline store minimisation and documented offline revocation limits; queued writes re-authorized server-side; push payloads carry no unnecessary PHI; lost-phone recovery verified; old clients degrade safely.

---

## 4. Worked example — allowed vs denied using an existing authorization test

### 4.1 Primary example: branch scope inside one tenant (E04)

Test: `apps/api/src/invoices/e04-clinic-scope.integration.test.ts` (Clinic `08e71bda`, 71 lines; recorded integration test against real Postgres with real `InvoicesService`; **not re-run by W63**).

Fixture built in `before()` (`:25-51`):
- tenant A with branches `c1`, `c2`; tenant B as foreign tenant;
- users in A: `group` = `GROUP_ADMIN` (no scope row); `branch1` = `CLINIC_ADMIN` with a `clinicAdminScope` row only for `c1`; `manager1` = `BRANCH_MANAGER` with a row only for `c1`; `doc` = `PHYSICIAN`;
- `foreign` = `GROUP_ADMIN` of tenant B;
- encounters `enc1` in `c1`, `enc2` in `c2`; invoices `inv1`, `inv2` created by the group admin.

| Actor | Request | Expected | Source line |
|---|---|---|---|
| `branch1` (`CLINIC_ADMIN`, scope `c1`) | `svc.getOne(tenantId, inv1, branch1)` | **ALLOWED** — returns `inv1` | `:55` |
| `manager1` (`BRANCH_MANAGER`, scope `c1`) | `svc.getOne(tenantId, inv1, manager1)` | **ALLOWED** | `:56` |
| `branch1`, `manager1` | `svc.list(tenantId, u, {})` | `inv1` included, `inv2` **not** included | `:57-58` |
| `branch1`, `manager1` | `svc.getOne(tenantId, inv2, u)` | **DENIED** — rejects 403/404 (`forbidden` helper `:15-16`) | `:56` |
| `branch1` | `svc.create(tenantId, { encounterId: enc2, … }, branch1)` | **DENIED** — cannot invoice the other branch's visit | `:63` |
| `group` (`GROUP_ADMIN`) | `svc.create(tenantId, { encounterId: enc2, … }, group)` | **ALLOWED** — no clinic scope; tenant-wide | `:64` |
| `group` | `svc.list(tenantId, group, {})` | contains both `inv1` and `inv2` | `:65-66` |
| `foreign` (`GROUP_ADMIN` of tenant B) | `svc.getOne(foreignTenant, inv1, foreign)` | **DENIED** (403/404) | `:67` |
| `foreign` | `svc.list(foreignTenant, foreign, {})` | `[]` | `:68` |
| after deleting `branch1`'s `clinicAdminScope` row | `svc.getOne(tenantId, inv1, branch1)`; `svc.list(...)` | **DENIED** immediately; list `[]` — "access survived scope removal" assertion | `:70-71` |

Why it works (current code): `CLINIC_SCOPE_ROLES = {CLINIC_ADMIN, BRANCH_MANAGER}` and `fetchClinicScopeIds` reads `clinicAdminScope` (`apps/api/src/common/clinic-scope.ts:8-20`); `InvoicesService` applies the scope on read/list/create (`apps/api/src/invoices/invoices.service.ts` uses `fetchClinicScopeIds`; scope usages count 28 files). `GROUP_ADMIN` is not in `CLINIC_SCOPE_ROLES`, so it receives `null` = whole tenant.

Limits of this proof: covers the invoice domain only; it is a recorded local/Postgres integration test (not hosted); the E04 file was not re-run here; it does not prove branch scope on search, notifications, caches or mobile; other roles are not branch-scoped by this mechanism.

### 4.2 Secondary examples (compact)

- **Role + maker-checker:** `e02-authorization-parity.integration.test.ts:62,110-153` — `money.approve_refund` allowed for `[GROUP_ADMIN, CLINIC_ADMIN, FINANCE_OFFICER, BRANCH_MANAGER]`, denied for `RECEPTIONIST`; a finance officer who is also the requester is denied by `NOT_SELF` ("cannot approve your own refund"); a different finance officer succeeds; second decision on the same refund fails ("not waiting for approval"). MFA-required roles pinned to exactly the six listed (`:110-114`).
- **Support masked-by-default:** `pa04-support-access.integration.test.ts:84-126` — opening the chart before an approved session → `SUPPORT_ACCESS_REQUIRED`; after owner approval with `allowUnmaskPhi:false` → allowed with `phiMasked:true`, phone starts `***`, national ID ends `4567`, DOB `null`, read log `masked:true`, audit row present; `phiUnmasked` stays `false` even though the requester asked to unmask.
- **Mobile role scoping:** `mobile-scoping.node.test.ts:23-37` — `FINANCE_OFFICER`, `RECEPTIONIST`, `CALL_CENTER` receive `MODULE_NOT_ALLOWED` on prescriptions/lab results; `FINANCE_OFFICER` `search` denied; `NURSE` profession with `PHYSICIAN` role still denied prescriptions.
- **Tenant isolation:** `e2e/test/46-edge-tenant.e2e.ts:21-49` — DF owner requesting NA patient/appointment/clinic/encounter/invoice ids gets 404/403 (never 200/500); writes refused and data unchanged; `tenantId` in query/header ignored. Same token role downgrade → next request 401/403 (`:54-61`).

---

## 5. Reference tables (current Clinic defaults)

### 5.1 Clinic nav-tab defaults per role (`apps/api/src/user-nav-tabs/nav-tab-keys.ts:57-94,101-106`)

| Role | Default tabs (`ROLE_MAX`) | Money-visible by default | Privileged-MFA required |
|---|---|---|---|
| `GROUP_ADMIN` | dashboard, patients, encounters, appointments, operations, clinics, expenses, revenue, hr, reports, customer_support, admin, profile | yes (operation money roles) | yes |
| `GROUP_SUPERVISOR` | dashboard, patients, encounters, appointments, operations, expenses, revenue, reports, customer_support, admin, profile | yes | yes |
| `BRANCH_MANAGER` | FULL (same as GROUP_ADMIN) | yes; branch-scoped | yes |
| `CLINIC_ADMIN` | dashboard, patients, appointments, encounters, operations, clinics, expenses, revenue, hr, reports, admin, profile | yes; branch-scoped | yes |
| `CLINIC_ASSISTANT` | patients, appointments, encounters, operations, expenses, revenue, profile | front-desk set | no |
| `FINANCE_OFFICER` | operations, expenses, revenue, reports, profile | yes | yes |
| `HR_OFFICER` | FULL (tab default) — HR management scoped to linked clinic | no (not operation-money) | no |
| `PHYSICIAN` | patients, encounters, appointments, operations, doctor_revenue, profile, reports | own encounter fee only | no (may use WhatsApp OTP per `privileged-mfa.ts:15-18`) |
| `NURSE` | patients, appointments, encounters, profile | no | no |
| `RECEPTIONIST` | patients, appointments, encounters, operations, profile | front-desk set | no |
| `CALL_CENTER` | patients, appointments, encounters, operations, customer_support, profile | **no** by default (`user-money-visibility.ts:55-59`) | no |
| `SALES_REP` | (none; platform user, no tenant) | – | no |
| `PLATFORM_SUPER_ADMIN` | platform tabs only (`nav-tab-keys.ts:80-88`) | – | yes |

Note: per-user `UserNavTabGrant` can extend (group admin → any organization tab) or subset (clinic admin → subset of the user's effective role tabs) (`nav-tab-keys.ts:140-181`; `user-nav-tabs.service.ts:79-148`); see the API-semantics gap in §3.6. Tenant role-level tab overrides only by `GROUP_ADMIN`, sanitised to the role maximum (`tenant-role-nav-tabs.service.ts:15-84`).

### 5.2 Clinic E02 parity golden table (12 capabilities) — see `e02-authorization-parity.integration.test.ts:54-67`

`invoice.generate`: GROUP_ADMIN, GROUP_SUPERVISOR, BRANCH_MANAGER, CLINIC_ADMIN, CLINIC_ASSISTANT, RECEPTIONIST, CALL_CENTER, PHYSICIAN, FINANCE_OFFICER. `operation.admin_edit_completed`: GROUP_ADMIN, CLINIC_ADMIN, BRANCH_MANAGER. `employee.manage` / `employee.archive`: GROUP_ADMIN, CLINIC_ADMIN, HR_OFFICER, BRANCH_MANAGER. `org.clinical_delete`: GROUP_ADMIN, GROUP_SUPERVISOR, CALL_CENTER. `money.handle_patient_money`: GROUP_ADMIN, CLINIC_ADMIN, FINANCE_OFFICER, BRANCH_MANAGER, RECEPTIONIST, CLINIC_ASSISTANT. `patients.self_registration.manage`: GROUP_ADMIN, GROUP_SUPERVISOR, CLINIC_ADMIN, CLINIC_ASSISTANT, BRANCH_MANAGER, CALL_CENTER, RECEPTIONIST. `money.approve_refund`: GROUP_ADMIN, CLINIC_ADMIN, FINANCE_OFFICER, BRANCH_MANAGER. `group_admin.create`: GROUP_ADMIN. `integration_clients.admin`, `audit_integrity.verify`, `inbound_events.replay`: GROUP_ADMIN, CLINIC_ADMIN. Every other role is DENY by the engine and by the live predicate ("default deny"). `ownerAllowed: true` only for `money.handle_patient_money` and `money.approve_refund`.

### 5.3 Control Center internal role table (sibling `kiorex-platform` @ `efaa1395`, `Docs/INTERNAL_ROLES.md:11-35`; source `apps/api/src/auth/internal-roles.ts:337-364`)

`platform_owner` (global, step-up yes, all dashboards, break-glass) · `super_admin` (global, deprecated alias, step-up no) · `marketplace_super_admin` (marketplace, hard isolation) · `business_super_admin` (business, hard isolation) · `ops_admin`, `finance`, `support`, `growth_admin` (broad legacy roles) · `marketing`, `pricing_publisher`, `sales`, `legal`, `hr`, `identity_*_steward` (scoped deny-by-default) · `kiorly_admin`, `kiorly_ops`, `kiorly_marketing`, `kiorly_sales`, `kiorly_finance`, `kiorly_legal`, `kiorly_hr`, `kiorly_support` (Business family, scoped). Mixed marketplace+Business families refused without `platform_owner` (`internal-roles.ts:448-451`). JIT elevation cannot add standing break-glass roles (`break-glass.ts:18-60`).

---

## 6. Cross-product role model comparison (read-only sample; not a full matrix)

| Product (repo, SHA) | Role model observed | Strengths | Gaps / unknown |
|---|---|---|---|
| Clinic (`v6-clinic-entitlement-limits` @ `08e71bda`) | Fixed 13-role enum + `additionalRoles` + `isTenantOwner`; nav-tab grants; money visibility overrides; integration clients with `scopes` + `allowedClinicIds` | Many recorded tests; tenant sweep E03; E04 branch; PA04 support; E02 parity | Generated 660-op matrix not adjudicated; primary-role-only predicates; nav-tab API semantics; no record ACL; no custom roles; §3.1–§3.10 |
| Pharmacy (`kiorly-pharmacy` @ `0e88805`) | `StaffRole` OWNER/PHARMACIST/CASHIER/BRANCH_MANAGER/CHAIN_OPS/ASSISTANT; fine-grained `PERMISSIONS` and `ROLE_PERMISSIONS` map; per-tenant overrides (`TenantRolePermissionOverride` schema ~`:1651-1660`), `LOCKED_PERMISSIONS` never overridable (`apps/api/src/auth/permissions.ts:4-84`); `PRIVILEGED_ROLES` = OWNER, BRANCH_MANAGER, CHAIN_OPS, PHARMACIST (`:74`) | Permission-based (guards check permission not role); safety floor; tenant overrides | Override UI/enforcement tests not inspected; deployed not verified; not part of this matrix's row evidence yet |
| Lab (`kiorly-lab` @ `3275d77`) | `StaffRole` OWNER/LAB_DIRECTOR/AUTHORIZED_SIGNATORY/TECHNOLOGIST/PHLEBOTOMIST/RECEPTION/BRANCH_MANAGER/SUPERVISOR/FINANCE; `PERMISSIONS` + `ROLE_PERMISSIONS` (`apps/api/src/auth/rbac.ts:4-96`) | Fine-grained permissions | Not inspected beyond the role table |
| Control Center / marketplace API (`kiorex-platform` @ `efaa1395`) | Internal role table with brand/`productScope`/`scoped` allow-list/dashboards/step-up; top roles + break-glass + JIT; generated matrix doc + drift test | Product-scope isolation, deny-by-default department roles, audited break-glass, JIT bounds | Legacy `super_admin` accepted; broad legacy roles permitted while `LEGACY_BROAD_WORKSPACE_EXCEPTION` enabled; deployed MFA/step-up evidence not verified here |
| Radiology, Dental, Account, Patient Identity, Marketplace app | not inspected | — | UNKNOWN |

---

## 7. What changed since the S22 discovery baseline (17 Dec 2026)

| Item | Baseline said | Current state found in this pass | Source |
|---|---|---|---|
| Clinic checkout | `8d5c2d2c` | **`08e71bda`** (one commit after `8d5c2d2c`: KX-PT-L4 SQL export credential redaction + i18n flag default) | `git log` of Clinic; `git show --stat 08e71bda` |
| KX-PT-L4 (credentials in tenant SQL export) | Open (G10, baseline §2.8/§6) | **Fixed in code** with explicit safe `select` + defensive scrub + recorded node test (`tenant-sql-export-redaction.node.test.ts`); org-backup uses the same generator. **Deployed value not verified; test not re-run by W63.** Remaining: export-control matrix, other export types, exported-copy limits. | `apps/api/src/admin/data-explorer/tenant-sql-export.ts:9-44,150-158`; `tenant-sql-export-redaction.node.test.ts:78-152`; `org-backup.service.ts:306,361` |
| `super_admin` unscoped across both brands | Open; D-super-admin-separation status "NOT STARTED" (13 Dec); baseline G2 | **Built in sibling code at `efaa1395`**: `marketplace_super_admin` / `business_super_admin` hard workspace isolation + `platform_owner` break-glass with step-up/audit; legacy `super_admin` remains as deprecated global alias. Recorded in `_docs/control-center/CAPABILITY_MATRIX.md:9-16` as BUILT / FIXTURE_TESTED. Deployment/live verification and retirement of legacy alias not evidenced. Decision doc `D-super-admin-separation.md:3` is stale relative to code. | `kiorex-platform/apps/api/src/auth/internal-roles.ts:337-341,418-506`; `break-glass.ts:1-102`; `internal-roles.int.spec.ts:69-164`; workspace `_docs/depth-master/decisions/D-super-admin-separation.md:3` |
| Workspace revision | `933740a0` | `f488c076` (this worktree's base; no S22-specific security change in the delivered diff to this file) | `git log --oneline` of this worktree |
| KX-PT-L6 (role matrix adjudication) | Open | **Still open**; no adjudicated matrix found in `_docs` at `f488c076`; E02 parity table exists but covers 12 capabilities, not the 660-op matrix | `_docs/security/PENTEST_2026-11_REPORT.md (internal, not in repo):53,95,132` |
| PA-04 support tests | Two cases | **Still two cases** at `08e71bda` (no deny/expiry/revoke/unmask test found) | `pa04-support-access.integration.test.ts:84-126` |

---

## 8. Gap register (owners are suggestions; verification actions are safe/synthetic)

Owners are role suggestions pending assignment. All tests must be synthetic-tenant, in an isolated allowlisted target only; never shared kx-test Clinic/Pilot data, never production; no offensive testing.

| ID | Gap (current state) | Related rows | Suggested owner | Next verification action |
|---|---|---|---|---|
| GM-01 | Current-state matrix not adjudicated into a written policy; product-owner sign-off absent | R001–R010, R006, R011 | Security/privacy lead + product owners | Review §2/§3 cell by cell; record an adjudication (owner, date, decision per gap cell); only then can rows move beyond draft. |
| GM-02 | Clinic route×role matrix (660 ops × 5 roles) generated in pentest but not committed/adjudicated (KX-PT-L6); billing/wallet/addons/refunds role question open | R006, R011 | Clinic product owner + security lead | Regenerate `e2e/security-tools/matrix-clinic.ts` output against `08e71bda` (private evidence), adjudicate every open cell, commit a redacted policy table + drift test. |
| GM-03 | Branch scope only for CLINIC_ADMIN / BRANCH_MANAGER; all other roles tenant-wide; branch×role matrix absent; cross-branch tests concentrated in invoices | R002, R011 | Clinic API owner + product owner | Write branch×role decision table; add cross-branch denial tests for patients, encounters, appointments, reports, exports, search; decide whether clinical roles need branch bounds. |
| GM-04 | No record-type × role × channel matrix; family delegation gates booking / can-act / preview only, not general record reads; `SHARE_WITH_OTHER_CLINICS` stored not enforced | R003, R005, R011 | Clinic API owner + privacy lead | Inventory record types and endpoints; decide relationship/purpose scoping; wire or disable `SHARE_WITH_OTHER_CLINICS`; test allowed/denied reads for delegated vs non-delegated actors. |
| GM-05 | Field classification/masking map absent; most PHI not application-encrypted; `DB_SSL_VERIFY` off by default; support chart still returns names/MRN/last-4 national ID (DPO decision) | R004, R019, R028 | Security/privacy lead + Clinic API owner + DPO/counsel (decision only) | Produce field inventory + classification; define default support field set; decide at-rest/in-transit policy; test masking on support tickets/timeline/tracking logs. |
| GM-06 | No purpose × data-category × role matrix; consent gates are point checks; ROPA is a template; withdrawal propagation across copies only partial; exported copies after withdrawal unaddressed | R005, R026, R043 | Privacy lead + Clinic product owner + DPO/counsel (review) | Map purposes from `consent-policy.constants.ts` / messaging / record-share to data categories and flows; test withdrawal on each channel; record counsel review as HUMAN_REVIEW_PENDING (not approval claimed here). |
| GM-07 | Nav-tab API semantics: user-level tab grant does not shorten role-based `canViewTab`/`canMutateTab`; only self-registration checks `effectiveTabKeysForUser` | R006, R011, R002 | Clinic API owner + security lead | Confirm intended semantics with product owner; if removal is meant to deny API access, fix `canViewTab`/`canMutateTab` and add allowed/denied tests; if sidebar-only, document it. |
| GM-08 | Service-account inventory absent; integration client empty `allowedClinicIds` = all branches; no audit/rotation found for client lifecycle; `PLATFORM_SUPER_ADMIN` env-email path; legacy `super_admin` global alias + `platform_owner` global break-glass; deployed MFA/step-up unverified | R007, R011, R012, R024 | Platform/security lead + founder (break-glass/alias decision) + Clinic API owner | Produce service-account register (owner, scope, rotation, audit); decide default-deny for empty clinic allow-list; add client-lifecycle audit tests; decide legacy alias retirement/migration; verify step-up + audit on isolated TEST. |
| GM-09 | No consolidated export-control matrix; KX-PT-L4 fixed only in code at `08e71bda` (deployed unverified, test not re-run); export download tokens 72 h bearer; no exported-copy limits; no export audit evidence for data-explorer/reports | R008, R025, R043 | Clinic API owner + security lead + product owner | Build role × export type × field set × scope × audit matrix; run redaction test in CI/TEST and verify deployed build; decide token scoping/watermarking/expiry; hand exported-copy statement to R043 owner (W64 sibling deliverable). |
| GM-10 | Support access tested only for no-session-deny + approved-masked; deny/expiry/revoke/unmask/tenant-mismatch untested; masking unproven for tickets, tracking logs, escalation, dashboards; no support-scope matrix | R009, R015–R017, R028 | Clinic API owner + platform support lead | Add the six missing PA-04 tests (synthetic tenants); enumerate every support surface and its masked field list; extend masking/audit tests; verify Control Center support lookup masking on isolated TEST. |
| GM-11 | Mobile: no queued offline writes / local store re-auth after role or device revocation; push payload content untested; branch scoping on mobile UNKNOWN; mock push only | R010, R014, R035, R052, R042 | Clinic mobile + API owners | Synthetic tests: revoke device/role then replay a queued write → refused; inspect local store purge on sign-out; assert push payload fields; document offline revocation limits with R042 owner. |
| GM-12 | Other product backends not covered by this matrix (Radiology, Dental, Account, Passport, Marketplace app); Pharmacy/Lab seen only at role-table level | R001–R010 (all tenants/markets), R011 | Product owners per sibling + security lead | Repeat this ten-dimension matrix per product against its own repo/SHA and tests; link back to this file as the cross-product index. |
| GM-13 | Test evidence not re-run at current SHAs; E03/E04/E02 need Postgres and some are `skip` when siblings/DB absent; hosted evidence is older API-level only; zero-tenant-isolation-failure gate not re-verified on candidate | R001, R029–R031 | QA + SRE + Clinic API owner | In an isolated synthetic TEST target run E03/E04/E02 parity/PA04/E12 and hosted API-level suite against the candidate build; record build SHA, results, cleanup; keep 0 cross-tenant disclosure gate. |
| GM-14 | Documentation drift: `D-super-admin-separation.md` (13 Dec, NOT STARTED) contradicts built Control Center code/CAPABILITY_MATRIX; S22 baseline cites Clinic `8d5c2d2c` while HEAD is `08e71bda` (KX-PT-L4 fixed in code) | R007, R011, R025 | Security lead + documentation owner | Reconcile the decision record with code (owner-reviewed), update baseline cross-references in a later authorised change; never claim deployed state from code alone. |
| GM-15 | Privileged MFA: Clinic six roles + Control Center step-up roles exist in code/tests, but hosted/live MFA sign-in (`SIGNED_IN_VERIFIED`) and privileged Cognito pool (`privileged_pool_enabled` false) unverified | R012 | Identity/account lead + founder | In isolated TEST (founder/AWS approval): enrol synthetic privileged holder, record TOTP sign-in and acr/step-up freshness, maker-checker policy switch; do not touch production. |
| GM-16 | Additional roles ignored by four "primary role only" capabilities; role change effect on open tabs/search/reports/notifications/caches untested (W64 scope for revocation surfaces) | R006, R011, R034–R041 | Clinic API owner + Clinic web | Decide whether additional roles must grant invoice.generate / operation.admin_edit_completed / employee.manage / employee.archive; add tests; coordinate with W64's revocation-limits deliverable for surface matrix. |
| GM-17 | Retention/legal-hold/offboarding deletion executor and recovery objectives are outside this matrix but remain open from the baseline (G7–G11) | R022–R024, R044–R049 | Counsel/DPO + founder + SRE + Clinic owner | Track in the S22 baseline gap register; this deliverable does not change their status. |

---

## 9. Row mapping and what this deliverable does / does not do

| Row | Dimension | Current-state documentation | Status after this file (suggested) |
|---|---|---|---|
| S22-R001 | Tenant | §3.1, §2 C1–C2, worked example 4.2 | Current-state documented; requires adjudication + fresh run (GM-01, GM-13) |
| S22-R002 | Branch | §3.2, §4.1 | Documented; gaps GM-03, GM-07 |
| S22-R003 | Record | §3.3, §4.1 | Documented; gaps GM-04 |
| S22-R004 | Field | §3.4 | Documented; gaps GM-05 |
| S22-R005 | Purpose | §3.5 | Documented; gaps GM-06 |
| S22-R006 | Role | §3.6, §5.1–5.2 | Documented; gaps GM-01, GM-02, GM-16 |
| S22-R007 | Service account | §3.7, §5.3 | Documented; gap GM-08 |
| S22-R008 | Export | §3.8 | Documented; gap GM-09 |
| S22-R009 | Support | §3.9 | Documented; gap GM-10 |
| S22-R010 | Mobile | §3.10 | Documented; gap GM-11 |

**This file does:**
- supplies the missing consolidated S22 data-flow and permission matrix at **current-state** level, with code/test citations and explicit GAP/UNKNOWN markers for the ten prompt dimensions;
- records the drift since the S22 discovery baseline (KX-PT-L4 code fix; Control Center top-role separation built; KX-PT-L6 still open);
- gives a worked allowed/denied example from an existing authorization test (E04) plus compact secondary examples;
- lists an owner-suggested, next-action gap register.

**This file does not:**
- close or edit any manifest row, register row, test, workflow, Clinic file or sibling file;
- execute any test, scan, hosted call or restore; all test statements are recorded evidence, not fresh passes;
- claim product-owner adjudication, DPO/legal/counsel/clinical approval, certification or accreditation;
- change recovery objectives, retention/legal-hold, incident-response drills or MFA deployment status (see baseline G7–G13 for those);
- contain real customer data, PII or credentials.

**No legal/DPO/clinical approval is claimed or implied.** Qualified privacy, legal and clinical owners must review the target policy statements in §3 and the market review checklist work (S22-R054) separately. Allowed/denied tests must be run only through normal application interfaces and synthetic integration fixtures per prompt §22 and §31.

---

## 10. Evidence index (paths cited; relative to the repo named in the heading)

**Workspace @ `f488c076` (this worktree):**
- `_docs/closure-32/KIORLY_CLOSURE_32_PROMPT.txt:112-114`
- `_docs/closure-32/discovery/S22_SECURITY_PRIVACY_RECOVERY_BASELINE_2026-12-17.md`
- `_docs/closure-32/manifest/rows-21-24.json` (S22-R001…R055)
- `platform/test/tenancy.test.ts:17-59`
- `platform/engines/consent.ts:1-21`
- `e2e/test/46-edge-tenant.e2e.ts:20-76`
- `e2e/test/43-edge-identity.e2e.ts:56-104`
- `e2e/test/56-security-phase34.e2e.ts:27-76,133-161`
- `e2e/test/22-standalone-connect.e2e.ts:102`
- `e2e/security-tools/matrix-clinic.ts`, `matrix-kiorex.ts`
- `_docs/security/PENTEST_2026-11_REPORT.md (internal, not in repo):51,53,78,95,132`
- `_docs/depth-master/decisions/D-super-admin-separation.md:3`; `D-super-admin-inventory.md`
- `_docs/control-center/CAPABILITY_MATRIX.md:9-16`; `_docs/control-center/COGNITO_MFA_PILOT_RUNBOOK.md`
- `_docs/risk-mitigation-2026-12-07/SECURITY_PRIVACY_CLINICAL_AI_MATRIX.md`

**Clinic @ `08e71bda` (paths relative to Clinic):**
- `Docs/RBAC_MULTI_ROLE.md`, `Docs/AUTH_SESSIONS.md`, `Docs/SC04_MFA_POLICY.md`, `Docs/SC05_TENANT_EXPORT.md`, `Docs/KX11_RECORD_SHARE.md`, `Docs/PATIENT_CONSENT.md`, `Docs/MESSAGING_CONSENT.md`, `Docs/SUPPORT_OPS.md`, `Docs/MOBILE.md`, `Docs/CM09_RETENTION_LEGAL_HOLD.md`, `Docs/LEGAL_PACK.md`, `Docs/RECORDS_OF_PROCESSING_EG.md`
- `apps/api/prisma/schema.prisma:16-31,1683,3613-3635`
- `apps/api/src/auth/jwt.strategy.ts:31-62`; `auth/jwt-user.ts`; `auth/e01-refresh-rotation.integration.test.ts:29-51`; `auth/privileged-mfa.ts:5-18`; `auth/privileged-mfa-enforcement.node.test.ts:30,62`; `auth/sc04-mfa-policy.integration.test.ts:39-60`
- `apps/api/src/common/effective-roles.ts:13-62`; `common/rbac-role-check.node.test.ts:38-72`; `common/e02-authorization-parity.integration.test.ts:44-153`; `common/clinic-scope.ts:8-80`; `common/money-access-override.ts:1-59` + `.node.test.ts`; `common/user-money-visibility.ts:1-126`; `common/platform-super-admin.ts:11-22`; `common/isolation-matrix.node.test.ts:31-136`; `common/group-admin-role-policy.ts:1-29`
- `apps/api/src/user-nav-tabs/nav-tab-module-roles.ts:4-70`; `nav-tab-keys.ts:57-181`; `nav-tab-access.service.ts:39-74`; `nav-tab-access-modes.ts`; `tenant-role-nav-tabs.service.ts:15-104`; `user-nav-tabs.service.ts:28-148`; `clinic-admin-rbac-policy.ts:10-56`
- `apps/api/src/operations/operation-money-access.ts:5-36`; `operations/operations.service.ts:247`
- `apps/api/src/invoices/invoices.service.ts:27-29,117-153,418`; `invoices/e04-clinic-scope.integration.test.ts:1-71`
- `apps/api/src/encounters/encounters.service.ts:50,265`; `appointments/appointments.service.ts:4,26,208`; `patients/patient-360.service.ts:307,395-425`
- `apps/api/src/patient-identity/family-delegation.core.ts:1-38`; `family-delegation.node.test.ts:1-35`; `patient-relationships.controller.ts:18-78`; `patient-relationships.service.ts:19,82-111`; `relationship-policy.ts:1-90`; `booked-by.ts:1-20`; `self-registration-access.ts:26-29`; `g-xp-04-receptionist-qr.integration.test.ts:37-107`
- `apps/api/src/compliance/consent-policy.constants.ts:5-16`; `consent-policy.service.ts:65-108`; `consent-share-guard.service.ts:1-106`; `retention.service.ts`
- `apps/api/src/support/support-access-session.service.ts:13-14,33-48,80-148,169-248,255-340`; `support/pa04-support-access.integration.test.ts:84-126`; `support/support.controller.ts`; `support/support-access.ts:1-45`
- `apps/api/src/exports/tenant-export.service.ts:20-21,36-40,50-97,187-294`; `exports/exports.controller.ts:18-73`; `exports/sc05-tenant-export.node.test.ts:11-31`; `.integration.test.ts:38-54`
- `apps/api/src/admin/data-explorer/data-explorer-access.ts:7-18`; `admin-data-explorer.controller.ts:45-46,139-171`; `admin-data-explorer.service.ts:139-185`; `tenant-sql-export.ts:9-44,150-158`; `tenant-sql-export-redaction.node.test.ts:78-152`; `org-backup.service.ts:306,361`
- `apps/api/src/reports/reports.controller.ts:38-40,247-275`; `reports-export.service.ts:30-49`; `reports.controller.ts:247-275`; `accountant-export.controller.ts:1-25`; `accountant-export.service.ts:25-34`; `fhir/fhir-export.service.ts:11-41`; `fhir/e12-fhir-export.integration.test.ts:46-77`
- `apps/api/src/integrations/integration-client.service.ts:25-52,70-112,136-139`; `integration-auth.guard.ts:29-40`; `integration-token.ts:19-40`; `e2e/test/22-standalone-connect.e2e.ts:102`
- `apps/api/src/mobile/mobile-roles.ts:7-56`; `mobile-scoping.node.test.ts:23-37`; `mobile.service.ts:52,142-152,189`; `mobile.interceptor.ts:32-49`; `mobile-plan.guard.ts:1-35`; `mobile-entitlement.service.ts:8,45-60`; `mobile.integration.test.ts:117-140`
- `apps/api/src/audit/e48-audit-digest.integration.test.ts`; `auth/break-glass.ts` equivalents are in the sibling
- `apps/api/src/e03-tenant-isolation.integration.test.ts:232-331`; `apps/api/src/patients/e11-e12-tenant-isolation.integration.test.ts`

**Sibling `kiorex-platform` @ `efaa1395`:**
- `apps/api/src/auth/internal-roles.ts:1-20,81-115,268-269,337-364,368-385,418-506`; `auth/break-glass.ts:1-102`; `auth/jwt-auth.guard.ts:230,249-261,304-306`; `Docs/INTERNAL_ROLES.md:11-35`; `Docs/CONTROL_CENTER.md`; `apps/api/test/internal-roles.int.spec.ts:37-164`; `apps/api/test/control-center-support-tuple-isolation.int.spec.ts:1-40`; `apps/api/src/auth/break-glass.unit.spec.ts`; `control-center-security-regression.unit.spec.ts`

**Siblings `kiorly-pharmacy` @ `0e88805` / `kiorly-lab` @ `3275d77`:**
- `kiorly-pharmacy/apps/api/src/auth/permissions.ts:4-84`; `permissions.service.ts`; `prisma/schema.prisma` `StaffRole` & tenant override model
- `kiorly-lab/apps/api/src/auth/rbac.ts:4-96`; `prisma/schema.prisma` `StaffRole`

**Not inspected / UNKNOWN:** Radiology (`fe8f85b`), Dental (`85d3a96`), Account (`b636c56`), Patient Identity package (`58615f2`), Marketplace app (`845969f`), Contracts/Pay/Health Twin siblings; deployed AWS/Clinic/kx-test state; live MFA/Cognito pool; hosted test suites; any external penetration test or SAST/DAST.

---

## Appendix A — Evidence update after the snapshot (rounds 47–59; appended 17 Dec 2026, append-only)

> **Append-only; the original snapshot above is retained unchanged.** Sections 0–10 were written by W63 as a **CURRENT-STATE (as-is)** matrix at workspace base `f488c076` and clinic `08e71bda` (before clinic PRs #295–#313). This appendix records merged evidence that landed after it (rounds 46–59) and the manifest evidence pass at round 59 / workspace PR #289 `ec0471c8`. Statements above such as PA-04 having "only 2 recorded tests" (F5, §3.9, §7, GM-10), "no single export-control matrix" (§3.8, GM-09), or untested expiry / no export revoke API describe that **earlier snapshot**; the later merged evidence is recorded here and the original text is not rewritten in place.

**Status of this appendix:** compiled read-only from in-repo records; sibling-repo test counts are the round handoff's recorded results carried in the ledger and were **not re-run here**; no hosted environment was called. **Not hosted-verified; no manifest result changed by this appendix; the only manifest results changed in the window are the 17 S22 MERGED rows listed in §A.3; owner review pending.**

### A.1 Sources and verification basis

| Source | How it is treated in this appendix |
|---|---|
| `_docs/closure-32/PROGRESS_LEDGER_2026-12-17.md` §9–§13 (addenda rounds 47–58) | Read in this worktree. Contains the round 47–58 merged record and recorded test counts; sibling PR/SHA/test counts there are round-handoff figures. The ledger ends at §13 (round 58) and explicitly leaves the round 59 pass to a separate record; it is historical for rounds 47–58. |
| `_docs/closure-32/CLOSURE32_STATUS.md` (second evidence pass), `_docs/closure-32/CLOSURE32_MANIFEST.json`, `_docs/closure-32/acceptance/CLOSURE32_ACCEPTANCE_SCORECARD_2026-12-17.md` at `ec0471c8` | Read here. Manifest: **2,101 rows** = `MERGED` **17** / `NOT_STARTED` **2,084** (section rows 1,716: 17 `MERGED` / 1,699 `NOT_STARTED`; S00 385 all `NOT_STARTED`); all 17 `MERGED` rows are in S22; **S22 section status `RUNNING`** (17 of 55 rows `MERGED`, 38 `NOT_STARTED`); other 31 sections `NOT_STARTED`. Prompt sha256 `fe0a494d…5f0b6`; manifest sha256 `fca297b7127f0cb1c19801219cf3f1aafe063fe413d9c2cc227f1328fe0cf22d`; revision 1, denominator frozen; `deployedBuild` is `""` on every row. Acceptance scorecard: engineering status `NON_NOT_STARTED_ROWS_PRESENT`, release candidate `NONE_IDENTIFIED`, verification claimed **no**. |
| `_docs/closure-32/deliverables/S22_EXPORT_CONTROL_MATRIX_2026-12-17.md` (§0–§11) | Read here. Its §8/§10/§11 are read-only inspections of clinic #305/#306/#307; the file contains master matrix **E-01…E-19** and gap register **EX-01…EX-18** (counts verified in the file). |
| `node --test platform/test/closure32-manifest-integrity.test.ts` | Re-run in this worktree at this addendum: **4 pass / 0 fail**. This appendix did not edit the manifest. |
| Sibling `kiorly-clinic` PRs #295–#313 | Not opened and no sibling test run for this appendix; SHAs and test counts per ledger §9–§13 and the round-59 status view. The export-control matrix §8–§11 corroborates code/test state read for #305/#306/#307 only. |
| Workspace PR #289 (`ec0471c8`) | Round-59 second-evidence-pass PR; verified merged (base `3e460a17`, merge commit `ec0471c8`, HEAD of this worktree). |
| Hosted environments | **Nothing was called, deployed, probed or changed.** No `DEPLOYED_TEST` / `VERIFIED_TEST` / `ACCEPTED` evidence exists. |

### A.2 Evidence landed since the snapshot (rounds 47–58)

| Round | Repo / PR / SHA | Merged evidence as recorded | Relevance to this matrix / limits |
|---:|---|---|---|
| 47 | `kiorly-clinic` #296 `5e9dcc7c` | W87 OIDC subject-wide back-channel logout push cleanup; W88 deactivation revokes sessions + deletes push subscriptions. Recorded: auth 65 pass + integration 3/3 (W87); 4 new tests (W88). | §3.1 tenant / §3.10 mobile: session revocation on deactivation and OIDC back-channel logout; push cleanup. R013/R014/R039. Not hosted-verified. |
| 48 | `kiorly-clinic` #297 `7cc962ed` | W91 archive/soft-delete revokes sessions + push (8 new tests; 303 common + auth pass); W92 PA-04 support-access integration coverage **2→20 tests** (GA-04). | Supersedes "only 2 recorded tests" / "Still two cases at `08e71bda`" (F5, §3.9, §7, GM-10). Per manifest R015–R017 and the status view, the 20-test `pa04-support-access.integration.test.ts` covers reason, expiry/TTL, approval/deny/revoke, unmask and tenant-boundary denials. Support still covers one patient-chart endpoint only (R028 open). |
| 49 | `kiorly-clinic` #298 `514989e9` | RP-02 report-export audit — successful exports write `reports.export_downloaded` (envelope-only: resource `Report`, key/format/date range/rowCount; no patient rows); recorded audit tests 4 + 17. | §3.8 export / GM-09: the earlier "no export audit evidence for reports" is superseded in code; the export-control matrix §1/§3.1 records the audit present at clinic `6c2c7ce1` (S12 G9 finding stale for that head). Not re-run; not hosted-verified. |
| 51 | `kiorly-clinic` #302 `f985fd40` | W105 RS256 Passport bearer revocation binding to `UserSession` markers (**11 bearer tests** + 69 auth tests recorded); W106 branch-scope tests + fixes `EncountersService.getById` / `operationsReport` (**7 branch tests** + 30 related); W107 mobile device/role revocation tests (**6**). | §2.2 / §3 table ("bearer does not look up `UserSession`") describes the earlier `08e71bda` snapshot; #302 binds bearer validation to `UserSession` markers (manifest R013). §3.2 branch and §3.10 mobile updated in code. R014 residual: device binding conditional on device headers (D-94 OPEN). Not re-run. |
| 52 | `kiorly-clinic` #304 `b62e7e44` | Reports fail-closed branch scope + `patient-acquisition`/`arAging`/`payouts`/`payments` export leak fixes; encounter subresource branch guards; `rotateRefresh` keeps `kiorexSid`; additional-role parity tests + `employee.manage` HR divergence finding. Recorded: 35 reports (W113), 72 auth (W114), 18 encounter (W115), 198 e02 (W116) tests. | §3.2 branch, §3.6 role, §3.8 export; R006/R008/R013. Caveats: doctor-statement attribution only partly evidenced (W106/W113); encounter residuals `create`/`suggestCarePlan` later recorded merged via #305 (W118), patients document ops residual remains; `employee.manage` divergence raised here was later aligned in #313. Not re-run. |
| 53 | `kiorly-clinic` #305 `af3de984` | W117 export integrity — SC-05 cursor pagination removes the 5,000-row cap (EX-01 fixed in code); download-token lookup scope-isolated TENANT/PATIENT vs `ORG_*`; per-download audit `tenant_export.downloaded` / `org.export.downloaded`; org-backup JWT job paths restricted to the ORG scope family. W118 encounter `create` + `suggestCarePlan` branch scope. Recorded: 14 node + 35 reports/integration; export matrix §8 reads `tenant-export-integrity.node.test.ts` 11 unit + matching integration 6 (read, not run). | §3.8 export. Read-only merged evidence; not hosted-verified. |
| 54 | `kiorly-clinic` #306 `6155ee28` | W121 FHIR export pagination (EX-02 fixed in code); W122 multi-page RP-02 PDF with wrapped lines (EX-18 fixed in code); W123 export artifact expiry cleanup scheduler `ExportArtifactCleanupService` (hourly, `export.artifact_cleaned` audit; EX-09 cleanup half) + org-backup token remint hardening (`publicJob`/`ensureDownloadToken` no longer revive cleaned/expired tokens). Recorded: 27 node + FHIR 10; export matrix §10 reads FHIR 10/10, report-format 7/7 + reports 21/21, export-artifact-cleanup 14/14. | §3.8 export. Not hosted-verified. |
| 55 | `kiorly-clinic` #307 `1c6dea6b` | W125 clinical-photo file/list visibility scope + explicit `VIEW_CLINICAL_PHOTO` download audit + operation-document audit labels `VIEW_/UPLOAD_/DELETE_OPERATION_DOCUMENT` (EX-14 fixed in code); W126 data-explorer sync export audits `data_explorer.export_sql` / `data_explorer.export_documents` (envelope-only) + org-backup authenticated JWT `downloadJob` writes `org.export.downloaded` `{scope, via:"jwt"}` (EX-06/EX-07, EX-15 partial); W127 offboarding legal-hold set/release audit `tenant.offboarding.legal_hold_set` / `_released` (EX-16 partial). Recorded: 15 node + integration — photo 4, export-audit 9, offboarding 4. | §3.8 export / §3.4 field. Not hosted-verified; audit writes remain fail-open (EX-07 open). |
| 56 | `kiorly-clinic` #308 `710ba0b8` | W129 SC-05 export link revoke API `POST /exports/:id/revoke` + audit; W130 `startOffboarding` with `legalHold: true` no longer schedules deletion. Recorded: 38 node + integration — revoke 7, offboarding 6 (**round handoff only**; no in-tree doc records it). | §3.8 export; companion exported-copy limits. Not hosted-verified; token lifecycle D-95/D-96 stays OPEN (org-backup revoke not recorded; tokens remain reusable bearer capabilities, EX-03/EX-15 residual). |
| 56 | `kiorly-clinic` #309 `749f9cf8` | W132 credit-expiry `FOR UPDATE` lock fixing a recurring CI double-debit flake; regression test; `money-path-coverage` serial; recorded 417 money-path coverage (**round handoff only**). | Adjacent finance concurrency fix — **not** an S22 row and not mapped to one; recorded for completeness of rounds 47–58. |
| 57 | `kiorly-clinic` #313 `f71b7764` | W134 `employee.manage` follows the documented primary-role-only contract — HR nav-tab fallback no longer grants via `additionalRoles`; explicit per-user privilege/nav-tab grants preserved; related scope helpers aligned (gm16 node 15/15; e02 198/198 recorded). W133 `GET /dashboards/money-position` (finance). | §3.6 role / §5.2 parity; D-93 merged code resolution pending verification, decision itself still OPEN (not an owner ruling). S22-R006 was already docs-`MERGED` (round 58); it was not advanced by #313. Not hosted-verified. |
| 51 (docs) | `kiorly-workspace` #279 `4d639cd4`; remediation addenda workspace #283 `52063d27` (round 53), #284 `f02f5e8e` (round 54), #285 `cdb07bf0` (round 55) | W108 `S22_EXPORT_CONTROL_MATRIX_2026-12-17.md` merged round 51 — current-state export surface **E-01…E-19** and gap register **EX-01…EX-18**, inspected clinic `6c2c7ce1` (post-#298, pre-#302/#304); §8–§11 record rounds 53–55 remediation read-only. | Supersedes "No single export-control matrix … exists" (§3.8, GM-09): the matrix now exists and is S22-R008's docs evidence. Still current-state, unadjudicated, not hosted-verified; the matrix itself changed no manifest row, and S22-R008 became docs-`MERGED` only in the round 58 evidence pass. |
| 58 | `kiorly-workspace` #287 `3332d131` | W136 first manifest evidence pass: 12 S22 documentation rows `MERGED` — S22-R001–R007, R009, R010 (permission matrix); S22-R008 (export-control matrix); S22-R042/R043 (limits documents). | Manifest evidence bookkeeping only; the deliverables had already merged via workspace #271 `e110bec9` and #279 `4d639cd4`. Not enforcement coverage; `testIds` empty on these rows. |
| 46 (earlier, ledger §4) | `kiorly-clinic` #295 `dceddf3f` | PHI Service Worker cache purge on sign-out; push subscription deletion on revoke-all (per round handoff; tests not named/re-run). | Also post-dates the matrix snapshot and bears on the companion offline-revocation limits (§2.3/§3). Recorded in ledger §4, not in the rounds 47–58 handoff table. |

### A.3 Manifest evidence pass as of round 59 / workspace PR #289 `ec0471c8`

Read from `CLOSURE32_MANIFEST.json`, `CLOSURE32_STATUS.md` (second evidence pass) and the regenerated acceptance scorecard at `ec0471c8`.

| S22 rows | Result | Evidence recorded in the manifest |
|---|---|---|
| S22-R001–R007, R009, R010 | `MERGED` | `_docs/closure-32/deliverables/S22_PERMISSION_MATRIX_2026-12-17.md` — this current-state data-flow and permission matrix; docs-only evidence, `testIds` empty; merged via workspace #271 `e110bec9`; recorded in round 58 first pass. |
| S22-R008 | `MERGED` | `_docs/closure-32/deliverables/S22_EXPORT_CONTROL_MATRIX_2026-12-17.md` — current-state export-control matrix E-01…E-19 / EX-01…EX-18; docs-only evidence, `testIds` empty; merged via workspace #279 `4d639cd4`; recorded in round 58 first pass. |
| S22-R042 | `MERGED` | `_docs/closure-32/deliverables/S22_OFFLINE_REVOCATION_LIMITS_2026-12-17.md`; docs-only evidence, `testIds` empty; merged via workspace #271 `e110bec9`; recorded in round 58 first pass. |
| S22-R043 | `MERGED` | `_docs/closure-32/deliverables/S22_EXPORTED_COPY_LIMITS_2026-12-17.md`; docs-only evidence, `testIds` empty; merged via workspace #271 `e110bec9`; recorded in round 58 first pass. |
| S22-R013 Session revocation | `MERGED` | Code + recorded tests; `kiorly-clinic` PR #302 `f985fd40` (with #296 `5e9dcc7c`, #304 `b62e7e44`); `testIds` non-empty (bearer, refresh-rotation, OIDC, identity/mobile/web e2e); `evidenceUri` `_docs/closure-32/PROGRESS_LEDGER_2026-12-17.md`; advanced by round 59 second pass. |
| S22-R014 Device revocation | `MERGED` | Code + recorded tests; `kiorly-clinic` PR #302 `f985fd40`; `testIds` `mobile-revocation.integration.test.ts`, `mobile.integration.test.ts`, `e2e/test/16-staff-mobile-clinic.e2e.ts`; advanced by round 59 second pass. |
| S22-R015 Scoped support access: reason | `MERGED` | Code + recorded tests; `kiorly-clinic` PR #297 `7cc962ed`; `testIds` `apps/api/src/support/pa04-support-access.integration.test.ts`; advanced by round 59 second pass. |
| S22-R016 Scoped support access: expiry | `MERGED` | Code + recorded tests; `kiorly-clinic` PR #297 `7cc962ed`; same test file; advanced by round 59 second pass. |
| S22-R017 Scoped support access: required approval | `MERGED` | Code + recorded tests; `kiorly-clinic` PR #297 `7cc962ed`; same test file; advanced by round 59 second pass. |

**Counts after the round 59 pass:** total **2,101** rows = `MERGED` **17** / `NOT_STARTED` **2,084** (section rows 17 / 1,699; S00 385 all `NOT_STARTED`). **S22: 17 of 55 `MERGED`, 38 `NOT_STARTED`; S22 section status `RUNNING`.** Other 31 sections remain `NOT_STARTED`; discovery 32/32. `deployedBuild` stays `""` on every row; no row is `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`. The acceptance scorecard reports recorded states only (`NON_NOT_STARTED_ROWS_PRESENT`, release candidate `NONE_IDENTIFIED`, verification claimed no). Open decisions register: D-01–D-96, all OPEN, none approved.

### A.4 Remaining open gaps and residual caveats

**A.4.1 Open manifest rows (all still `NOT_STARTED`; W141 did not judge them satisfied):**

- **R012 MFA for privileged roles** — no live-MFA evidence is recorded in rounds 47–59; stays `NOT_STARTED`.
- **R025 Export controls** — stays `NOT_STARTED` despite the matrix and later remediation. Remaining gaps per export-control matrix: **EX-10** no consent/purpose/legal-hold gate on exports (DPO/legal ruling, D-55); **D-95/D-96** token lifecycle OPEN (one-time use, session/user binding; org-backup revoke path not recorded; EX-15 plaintext token return/in-process map/remint residual; EX-03 only partly narrowed); **EX-07** audit writes remain fail-open and denied attempts not audited; **EX-11** payroll side-effect; **EX-05** no deletion executor; **EX-13** accountant-export gate flag-only; **EX-17** matrix unadjudicated. Fixed in code but not hosted-verified: EX-01/EX-02/EX-18 completeness, EX-09 artifact cleanup, EX-14 clinical-photo scope/audit, EX-06/EX-15/EX-16 partial; EX-04 reports branch scope recorded fixed by #304.
- **R034–R041 revocation surfaces** — all `NOT_STARTED`: open tabs (R034), mobile sync (R035), links (R036), search (R037), reports (R038), notifications (R039), thumbnails (R040), caches (R041). R014's recorded replay-refusal test bears on R035 (queued mobile write) but does not advance it; offline queue TTL/local purge remains unproven; R039 push/outbox residuals remain; revoking an export link does not recall already-downloaded copies (R036/R043).
- **R044–R055 recovery / metrics / assurance** — all `NOT_STARTED`: R044–R053 restore into isolated destination, RPO/RTO/missing/integrity measurements, loss of integration/role-change/lost-phone recovery, safe recovery without secrets; R054 evidence-based market review checklist for qualified privacy/legal/clinical owners; R055 no unsupported certification claims. No restore drill or metric result is recorded in this window.
- **Also `NOT_STARTED`:** R011 least privilege, R018 key management, R019 encryption, R020 masked diagnostics, R021 protected audit, R022 retention, R023 legal hold, R024 offboarding, R026 consent, R027 incident response, R028 default support view excludes identifiable patient details, R029–R033 test/assurance constraints.

**A.4.2 Residual caveats on the five code+test `MERGED` rows (R013–R017):**

- **R013 Session revocation** — single-session push semantics are not shown (the recorded logout/deactivation/archive push cleanup is subject-wide); already-queued outbox notifications are not retroactive; export download tokens remain not session-bound (R025/R036; D-95/D-96). Code + recorded tests only: test sources were read at the merged SHAs, not executed in this worktree, and nothing is hosted-verified.
- **R014 Device revocation** — device binding is **conditional on device headers**: a synthetic session-less bearer without them survives `revokeDevice` (documented gap test in the same suite; **D-94 OPEN**). Push/outbox delivery residuals remain (R039).
- **R015–R017 Scoped support access (per W141)** — covers only the **patient-chart support path** (one chart endpoint), not the full support console; **R028 stays `NOT_STARTED`**. The 20-test `pa04-support-access.integration.test.ts` at clinic #297 `7cc962ed` is recorded, not executed here.
- **R001–R010, R042, R043 documentation rows** — current-state (as-is) and unadjudicated; docs-only, `testIds` empty; owner/security/DPO/legal review pending (KX-PT-L6 open; D-44…D-55, D-95/D-96 as applicable).

**A.4.3 Other standing caveats:** KX-PT-L4 SQL-export credential redaction remains code-only (not re-run/hosted-verified); the 96 open decisions are all OPEN — D-93 has a merged code resolution pending verification (#313) but no owner ruling, D-94 (device headers) and D-95/D-96 (export token lifecycle) remain OPEN; no restore/recovery or MFA live evidence exists.

### A.5 Verification and caveat

- `node --test platform/test/closure32-manifest-integrity.test.ts` → **4 pass / 0 fail** at this branch; the manifest was not edited by this appendix (sha256 unchanged at `fca297b7…cf22d`).
- This addendum edits only `_docs/closure-32/deliverables/S22_PERMISSION_MATRIX_2026-12-17.md`; the two companion limits documents receive their own appended addenda in the same commit. No manifest, code, test, sibling file or original text above was edited.
- **Not hosted-verified; no manifest result changed except the MERGED rows listed in §A.3; owner review pending.**
