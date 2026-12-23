# S22 — Security, Privacy and Recovery discovery baseline

**Section:** 22 of KIORLY_CLOSURE_32 (`_docs/closure-32/KIORLY_CLOSURE_32_PROMPT.txt:112-114`)
**Date:** 17 Dec 2026
**Author:** swarm worker W55 (zero-history), worktree `swarm-worktrees/w55-discovery-s22`, branch `swarm/closure32-discovery-s22`, base `933740a0`
**Manifest rows covered:** S22-R001 … S22-R055 (55 atomic rows in `_docs/closure-32/manifest/rows-21-24.json`)
**Status: DISCOVERY ONLY — no manifest row is closed or edited; no other repository file or worktree was written.**

## 0. Method, scope and limits

- Read-only inspection of this workspace at `933740a0` and of the Clinic checkout
  `/Users/shall/Documents/Peraonal/Work/kx-depth/v6-clinic-entitlement-limits` at `8d5c2d2c`
  (`main`, 17 Dec 2026 snapshot). Other sibling checkout folders were **not** opened.
- Documents inspected (non-exhaustive): `_docs/v6-acceptance/BE06_TEST_PILOT_ISOLATION_REVIEW_2026-12-16.md`,
  `_docs/v6-acceptance/E_DRIVER_READINESS_2026-12-16.md`, `_docs/v6-acceptance/CLOSURE_REGISTER_V6.md`,
  `_docs/security/PENTEST_2026-11_REPORT.md (internal, not in repo)`, `_docs/security/OLD_DEMO_TOTP_SECRETS.md (internal, not in repo)`,
  `_docs/final-closure-2026-12-09/SECURITY_QUALIFICATION_REPORT.md (internal, not in repo)`, `_docs/v5-closure/OPS_EVIDENCE.md`,
  `_docs/enterprise-product-completion/27_BACKUP_AND_RESTORE_REPORT.md`,
  `_docs/payments/PAY_DR_DRILL_2026-12-04.md`, `_docs/phase0/GATE_F_KXTEST_EVIDENCE.md`,
  `_docs/depth-master/E_INTEGRITY_AND_RELIABILITY.md`, `_docs/depth-master/decisions/D-super-admin-separation.md`,
  `_docs/control-center/COGNITO_MFA_PILOT_RUNBOOK.md`, `_docs/rev23/KX-10_Platform_DevOps_Security.md`,
  `_docs/rev23/KX-15_Risk_Compliance_Framework.md`, `_docs/handbook/05_Security_Compliance_and_Regulatory.md`,
  `_docs/erx/digital-trust/runbooks/INCIDENT_RESPONSE.md`, `_docs/payments/PAY_INCIDENT_RUNBOOK.md`,
  `_docs/adr/ADR-066-erx-signing-and-kms.md`, plus the Clinic `Docs/` security, consent, retention,
  export and backup documents listed below.
- No hosted service, AWS account, GitHub API, DNS or database was called; no credential was read or
  used; **no test was executed** in this discovery pass. Every test result below is **carried from the
  record where it is written**, not re-run. Where the record itself marks something unverified or
  blocked, this baseline keeps it unverified or blocked.
- No offensive testing, no pen test, no real customer access, no production/Pilot change. The
  environment facts in the state snapshot remain in force (BE-06: no isolated TEST Clinic stack,
  kx-test holds the designated real organisation in places and is not a safe Clinic TEST target).
- **S10 evidence note:** the assignment mentioned `_docs/v6-acceptance/S10*`, but no `S10*` file exists
  in the worktree (`find _docs -iname 'S10*'` returns nothing). The S10 subject ("Identity + restore |
  Cognito default; Keycloak TEST; restore dry-run only") is a single row in
  `CLOSURE_REGISTER_V6.md:170`, status `BLOCKED (founder/cloud authorization)`, pointing at
  `OPS_EVIDENCE.md` §7/§10. That row and `_docs/v5-closure/OPS_EVIDENCE.md` were used instead.
- Evidence labels used below: `BUILT`, `FIXTURE_TESTED` (recorded unit/integration test, not re-run
  here), `LOCAL_VERIFIED` (recorded local-stack/e2e run), `DEPLOYED_TEST`, `LOCAL_STACK` (local
  private stack, not hosted), `UNVERIFIED`, `BLOCKED`, `HUMAN_REVIEW_PENDING`.

## 1. Bottom line

**No S22 row has evidence at the `DEPLOYED_TEST`/`VERIFIED_TEST` level for the security, privacy or
recovery requirement it states.** What exists is a real set of product controls in the Clinic repo
(MFA enforcement, session revocation, scoped support access, field encryption, audit tamper
evidence, consent gates, retention/legal-hold code, tenant-scoped export) plus shared pure engines
in this workspace and a set of recorded internal penetration tests and recovery drills. What is
missing is the S22 *baseline artefacts* and the hosted/independent evidence:

1. **No consolidated data-flow and permission matrix** for tenant / branch / record / field / purpose
   / role / service account / export / support / mobile (R001–R010). Its inputs exist but are spread
   across RBAC docs, generated route×role matrices that were never adjudicated (KX-PT-L6), and the
   Clinic ROPA template. This is the single biggest missing deliverable.
2. **Least privilege is only partly adjudicated**: internal pentest findings were fixed with
   regression tests, but the platform's `super_admin` is still unscoped across both brands
   (separation brief status NOT STARTED at 13 Dec), the Clinic role matrix was "generated and
   spot-checked, not adjudicated against a written policy", and the independent security
   qualification still lists D-QUAL-02 (production-default partner secrets) OPEN.
3. **MFA**: Clinic privileged-role MFA is built and has local tests; Passport/Cognito privileged
   pool is built but not enabled/live-verified (`privileged_pool_enabled` defaults `false`,
   "no SIGNED_IN_VERIFIED evidence"), so a real-device MFA sign-in cannot be claimed.
4. **Scoped support access** exists only for the patient chart in the Clinic (reason, duration,
   owner approval, expiry, revoke, masked-by-default, read log). It has two recorded integration
   tests (denied without session; masked allowed after approval). Expiry, revoke, deny, other
   support surfaces and the default support view are not tested.
5. **Recovery: no Clinic backup/restore drill has ever been run.** Only the dry-run (paperwork)
   passes. Clinic pilot SLO RPO ≤24 h / RTO ≤8 h is unverified, and the objectives conflict across
   documents (KX-10 §07 says Clinic RPO ≤5 min PITR / RTO ≤4 h). Measured restores exist only for
   kx-test and local synthetic drills (below). RPO/RTO per domain against predeclared, approved
   objectives: not measured.
6. **Revocation** is tested for sessions (refresh rotation, revoke-all, in-flight requests,
   back-channel logout), mobile remote sign-out and some link/delegation tokens — on local stacks —
   and API-level on kx-test for the older hosted spec. Open tabs, search, reports, notifications,
   thumbnails, caches and offline/mobile sync after revocation have **no** matching evidence, and
   there is no document of offline-revocation or exported-copy limits.
7. **Offboarding** records a 30-day retention period and a deletion date; no code path was found in
   the Clinic repo that processes `deletionScheduledAt` / `retentionEndsAt` to delete or anonymise
   data. Deletion is therefore scheduled on paper only.
8. **Retention/legal hold** code exists but is launch-locked OFF (`clinic.data_retention_v2`), no
   market has a counsel-approved period, and disposal is permanently disabled by design. eRx has a
   10-year signature-retention floor in code.
9. **Incident response** runbooks exist (Clinic PDPL breach with 72 h/3 days clocks, eRx, Pay,
   integrity runbooks) but no tabletop/drill is recorded; named incident owners and contacts are
   `NEEDS_HUMAN` placeholders; Pay alert definitions are "defined but not deployed".
10. **Assurance gaps carried forward**: the internal pentest (24 Nov) is not an external test and the
    external test is still required (NH017); the independent security qualification is "in progress"
    and explicitly says tenant/branch/object authorisation, session/MFA step-up, upload, webhook
    replay and audit integrity are not yet done; SAST not run; no certification/accreditation may be
    claimed. No compliance claim in this document is a legal opinion.

## 2. What exists vs missing, by control area

### 2.1 Data-flow and permission matrix (R001–R010)

The section asks for one matrix covering: tenant, branch, record, field, purpose, role, service
account, export, support, mobile. **No such consolidated matrix or data-flow document was found** in
the workspace or the Clinic repo.

| Dimension | What exists | Missing / gap |
|---|---|---|
| **Tenant** (R001) | `tenantId` scoping on product models; structural test `platform/test/tenancy.test.ts:52-58` (models tenant-scoped, named global tables; skipped when a checkout is absent). Clinic e2e `e2e/test/46-edge-tenant.e2e.ts:20-49` (X1–X3: another tenant's ids 404, untrusted tenantId in header/query/body). Hosted API-level `e2e/kx-test/tests/24-authorization-isolation.spec.ts` ("full pass 28 Nov 2026" in header; not re-run here). Pentest: cross-tenant object checks on Phase-1 routes, KX-PT-01 restore tenant confinement. | No written tenant×channel matrix (apps, APIs, exports, jobs, caches, files, search); pentest addendum says cross-tenant/IDOR on new routes was not repeated; hosted coverage is API-level only (E_DRIVER_READINESS:63). |
| **Branch** (R002) | Branch entities and branch-manager roles exist (`RBAC_MULTI_ROLE.md`); per-branch nav/module grants are resolved server-side (Clinic `user-nav-tabs` assertions). | No branch×role matrix; no dedicated cross-branch denial evidence found in this scan. |
| **Record** (R003) | Record-level sharing and delegation engines with purpose/scope: `apps/api/src/patient-identity/family-delegation.node.test.ts:16-29` (purpose-limited, revoke/expiry stop future reads); `apps/api/src/marketplace/kx11-record-share.*.test.ts` (only active consent scope; revoked/denied inactive); tenant-isolation e2e 46. | No single record-type×role matrix (patients, encounters, invoices, documents, results) covering all channels. |
| **Field** (R004) | Money-visibility per-user override (`user-money-visibility`); default support chart masks phone/nationalId/DOB (`pa04-support-access.integration.test.ts:84-101`); field encryption for address/national ID (`common/pii-crypto.ts`, `home-visits/address-crypto.ts`, `clinician-verification/field-crypto.ts`). | No field-level permission/classification matrix; masking rules not documented as a field map; national ID still returned as last-4 in support chart. |
| **Purpose** (R005) | Clinic consent purposes `DATA_PROCESSING`, `AI_PROCESSING`, `MARKETPLACE_SHARING`, `MESSAGING_MARKETING` (`Docs/PATIENT_CONSENT.md`); messaging consent purposes `TRANSACTIONAL`/`MARKETING` (`Docs/MESSAGING_CONSENT.md`); ROPA purposes (`Docs/RECORDS_OF_PROCESSING_EG.md`); shared `platform/engines/consent.ts` purpose+scope grants. | No purpose×data-category×role matrix; ROPA is a template for clinics to complete, not the S22 matrix. |
| **Role** (R006) | `Docs/RBAC_MULTI_ROLE.md` (primary role + additional roles in JWT, per-tab read/write grants, effective-role helpers); role check test `common/rbac-role-check.node.test.ts`; pentest generated a Clinic route×role matrix (`e2e/security-tools/matrix-clinic.ts`, 660 operations × 5 roles) and a Kiorly 295-operation matrix, plus suite 56 anonymous/patient/low-role checks. | The Clinic matrix was "generated and spot-checked, not adjudicated against a written policy (KX-PT-L6)" — e.g. nurses/doctors reading `billing/kiorex/charges`, `billing/wallet`, `billing/addons` left to product owner. No matrix baseline in `_docs/closure-32/`. |
| **Service account** (R007) | Platform internal roles (`internal-roles.ts` family, scoped `kiorly_*` roles deny-by-default, mixed-role tokens refused — D-super-admin-separation §2); partner HMAC with skew/nonce (`e2e/test/22-standalone-connect.e2e.ts:102`); DB role per product; least-privilege IAM intent in tofu. | `super_admin` remains one unscoped global role over both brands (D-super-admin-separation status "NOT STARTED", 13 Dec; inventory `D-super-admin-inventory.md` BUILT initial only). No service-account permission matrix (which integration/job reads what, least-privilege grant list, rotation). |
| **Export** (R008) | SC-05 tenant export and patient export: owner/`GROUP_ADMIN` only, `EXPORT_OWNER_ONLY`; 72 h expiring download token (hash stored); allowed while `SUSPENDED`; audited (`tenant.export.ready`); `apps/api/src/exports/tenant-export.service.ts:20-21,36-46,88-92,188-214`, tests `sc05-tenant-export.node.test.ts`, `.integration.test.ts:51`. Reports/accountant/FHIR exports have own tests (`rp02-report-export.*`, `accountant-export.*`, `e12-fhir-export.*`). | No export-control matrix (role × export type × field set × plan/flag × audit); pentest decision KX-PT-L4 still open: tenant SQL export contains `passwordHash`, `mfaTotpSecret`, recovery hashes of the tenant's own staff. |
| **Support** (R009) | PA-04 support access session for patient chart (see §2.4); support ticket tools (`support.controller.ts`, `Docs/SUPPORT_OPS.md`); support access roles via nav-tab module roles (`support-access.ts`). | No support-scope matrix (what a platform support user can see in tickets, logs, org lists, dashboards); default-masked support view proven for one chart endpoint only. |
| **Mobile** (R010) | Server-side role/module allow-lists `apps/api/src/mobile/mobile-roles.ts` (MANAGER/CLINICIAN/SIGNING/VITALS/REVENUE/GROWTH/ALERT/DISPATCHER; module→role map); `mobile-scoping.node.test.ts:23-36` (accountant/front desk/call centre denied prescriptions/results; nurse-edition PHYSICIAN denial); plan entitlement guard `mobile-entitlement.service.ts`; device register/remote sign-out (`mobile.integration.test.ts:117-140`). | No mobile permission matrix across screens/sync/offline store/push payload; offline store and queued-sync scoping not tested after a role change. |

**Suggested first artefact:** one versioned `S22_DATA_FLOW_PERMISSION_MATRIX` (rows = capability/data
object × channel; columns = tenant, branch, record, field, purpose, role, service account, export,
support, mobile; evidence per cell). Generate role columns from code/tests where possible, then have
the product owner adjudicate KX-PT-L6. Owners: security/privacy lead + product owners.

### 2.2 Least privilege and MFA (R011–R012)

**Least privilege**
- Shipped/recorded: internal pentest 24 Nov 2026 (KX-PT-01 Critical SQL-in-restore; KX-PT-02 SSRF;
  KX-PT-03 dev auth helpers in production; KX-PT-04 published dev secrets at start; KX-PT-05
  unauthenticated sandbox capture; KX-PT-06..13) all **fixed with regression tests**; suite
  `e2e/test/30-security.e2e.ts` (28/28 recorded 24 Nov; later record says 31/31 twice on a
  production-mode stack, `_docs/growth/W9_A2_P3H_HARDENING_EVIDENCE.md:104-106`); addendum
  `e2e/test/56-security-phase34.e2e.ts` authorisation matrix; Clinic role/nav-tab/money-visibility
  controls; structural tenant isolation test; Clinic platform-role helpers.
- Open: KX-PT-L6 role matrix not adjudicated; unscoped `super_admin` until the D-super-admin target
  is approved and built; KX-PT-L4 credentials in tenant SQL export; `TRUSTED_PROXY_HOPS=2`
  operator action (PENTEST §5.1); WAF rules are intent only; independent qualification
  `_docs/final-closure-2026-12-09/SECURITY_QUALIFICATION_REPORT.md (internal, not in repo)` records D-QUAL-02 High
  (platform boots in production with published default partner webhook/client secrets —
  reproduced; deployed env values UNVERIFIED), D-QUAL-03/04/05 low open, and "Not yet done:
  tenant, branch, object and function authorisation; session, MFA/step-up; ... audit integrity".
- Recorded scope of evidence: internal white-box local stack; no external pentest (NH017 still
  founder/ops); mobile only static review; no ZAP/SAST.

**MFA for privileged roles**
- Clinic: `Docs/SC04_MFA_POLICY.md` — privileged roles (owner, group/clinic admin, supervisor,
  branch manager, finance) and tenant owners must enable MFA in production-like environments
  (`KIORLY_ENV=staging|production`, AWS deploy or `PRIVILEGED_MFA_ENFORCE=true`); 7-day grace from
  user creation, then `401 MFA_SETUP_REQUIRED`; factors TOTP (owners/admins/finance) and WhatsApp OTP
  (physicians). Tests recorded: `auth/privileged-mfa-enforcement.node.test.ts:30,62`,
  `auth/sc04-mfa-policy.integration.test.ts:39`. Label: BUILT / FIXTURE_TESTED (local), not
  re-run here; hosted SC-04 proof not recorded in this pass.
- Passport/Cognito control center: `_docs/control-center/COGNITO_MFA_PILOT_RUNBOOK.md:16-28` —
  server-side MFA gate at token mint and seat offboarding BUILT + `DEPLOYED_TEST` (account tips
  `87627625`, `8a67e59a`/#53, #54); Marketplace JIT PAM + staff offboard companion BUILT +
  `DEPLOYED_TEST` (`0fd998f2`); **main Cognito pool MFA is OPTIONAL**, pre-token lambda emits no
  `acr`; the privileged staff pool module (`identity-privileged`, `mfa_configuration = ON`) is
  BUILT but `privileged_pool_enabled` defaults `false`, live create **UNVERIFIED**; "Named holder
  signed in with TOTP on kx-test / Cognito — UNVERIFIED"; checklist rows 12/15/16 `BLOCKED_FOUNDER`.
- Recorded hosted specs: `e2e/kx-test/tests/08-mfa-policy.spec.ts` (maker-checker MFA policy for the
  pharmacy demo org; header says it CHANGES the live policy through maker-checker and is
  founder-gated; "not run by the agent that changed the product rule"); `06-privileged-mfa.spec.ts`
  (policy OFF by default for pharmacy/lab; positive owner TOTP sign-in; "never enables policy").
  No hosted pass record for these in the docs scanned.
- Keycloak: self-hosted Keycloak packaging MERGED (account PR 64), cutover OFF; Cognito remains
  default; no TEST Keycloak release deployed (`OPS_EVIDENCE.md:39-47`; S10 row `:170` BLOCKED).

### 2.3 Session and device revocation (R013–R014)

- Clinic `Docs/AUTH_SESSIONS.md`: password reset revokes all active sessions and consumes unused
  reset tokens (`:12`); access JWT includes `sid` and "revoked sessions invalidate the access
  token" (`:21`); `GET /auth/sessions`, `DELETE /auth/sessions/:id`, `POST
  /auth/sessions/revoke-all` (`:23`); refresh rotation 30-day lifetime, prior refresh invalidated;
  OIDC back-channel logout verifies issuer/audience/`typ`/RS256 against JWKS, de-duplicates `jti`,
  revokes sessions by `sid` or all sessions of a linked subject; `subject.deleted` revokes all and
  removes the link (`:47`).
- Tests recorded (local, Clinic repo):
  - `apps/api/src/auth/e01-refresh-rotation.integration.test.ts:29,38,47` — 24 parallel uses of one
    refresh token → exactly one succeeds; replay refused; revoke-all kills every token, other
    users' sessions untouched.
  - `apps/api/src/auth/kcv201-kiorly-oidc.integration.test.ts:178,193,217` — MFA user needs TOTP
    step-up; back-channel logout revokes by sid, rejects bad aud/signature/replay; `subject.deleted`
    revokes all sessions.
  - `apps/api/src/mobile/mobile.integration.test.ts:117-140` — device registration/rotation/list;
    remote sign-out by org admin revokes device AND refresh session (idempotent; other non-admin
    denied).
- Workspace local-stack e2e: `e2e/test/43-edge-identity.e2e.ts:69,84` (R2 requests that START after
  revocation are 401, none 5xx; R3 three devices, revoke one leaves two, sign-out-everywhere ends
  the others); `e2e/test/09-backchannel-logout.e2e.ts:10` and
  `e2e/test/21-staff-web-session-revocation.e2e.ts:48-81` (Pharmacy/Lab staff web session ends via
  Passport back-channel logout; unsigned/garbage tokens refused); `e2e/test/16-staff-mobile-clinic.e2e.ts:682`
  (remote sign-out only owner/admin or device owner; kills refresh session so access token stops
  working "everywhere (app AND web)"); `e2e/test/46-edge-tenant.e2e.ts:54-76` (M1 role downgrade
  effective on the very next request with the same token; M2 soft-deleted user / removed billing
  seat locked out next request and restored after).
- Hosted: `e2e/kx-test/tests/24-authorization-isolation.spec.ts` is API-level; no hosted
  session-revocation/device-revocation test was found in `e2e/kx-test/tests` (the host suite is
  headed by E_DRIVER_READINESS as lacking many drivers). Register `E13` (invite staff, role change,
  revoke across products, `:192`) and `E14` (guardian revocation across channels/devices, `:193`)
  are `NOT_STARTED`; `T10` permission revocation is `NOT_STARTED` (`:443`).
- **Not covered:** see the surface matrix in §5 and R042/R043 (no offline-revocation limits or
  exported-copy limits document was found).

### 2.4 Scoped support access (R015–R017, R028)

- Clinic `support/support-access-session.service.ts` (342 lines) and
  `support/support.controller.ts:140-195`. Flow: platform user `POST /support/access-requests`
  with `reason` (trimmed, required → 400), `durationMinutes`, optional `requestedUnmaskPhi`, status
  `PENDING`; tenant owner `GET /support/access-requests`, then `POST .../:id/decide` (approve/deny,
  `allowUnmaskPhi`); approval sets `expiresAt = now + durationMinutes`, `approverUserId`; statuses
  include APPROVED/DENIED/REVOKED/EXPIRED (`expireIfNeeded`); `POST .../:id/revoke`; only platform
  users may request/open (`assertPlatform`); `GET /support/access-sessions/patients/:patientId`
  opens the chart only under an active approved non-expired session. Chart is **masked by default**
  (`phiMasked`, phone `***…`, nationalId only last 4, dateOfBirth null); an unmask requires the
  owner's `allowUnmaskPhi`; every read writes `supportAccessReadLog` (masked flag) and `auditLog`
  (`support.patient_chart_read`); request/approve/revoke are audited. All built in Clinic main.
- Recorded tests: `apps/api/src/support/pa04-support-access.integration.test.ts` — only **two**
  cases: (1) `:76` blocks patient chart without an active approved session (`SUPPORT_ACCESS_REQUIRED`);
  (2) `:84` allows masked chart only after owner approval, asserts masked fields, read log and
  audit row, `phiUnmasked: false`.
- Missing: tests for deny, expiry (after `durationMinutes`), revoke, unmask approval path, tenant
  mismatch, closed-ticket/other support surfaces; no `PHI` default-masking test for support ticket
  lists/timeline/tracking logs; support access is one patient-chart endpoint, not a scoped support
  console model. No evidence of a "reason/expiry/approval" matrix for platform ops tooling.
  `Docs/SUPPORT_OPS.md` covers support ticket SLA and WhatsApp line (GT-04), not scoped data access.

### 2.5 Key management and encryption (R018–R019)

- Clinic CDK (`infra/src/kiorly-clinics-management-stack.ts`): RDS `storageEncrypted: true`,
  `backupRetention: 35 days`, `deleteAutomatedBackups: false`, `removalPolicy: SNAPSHOT`,
  `deletionProtection: true`, `publiclyAccessible: false`, private isolated subnets (`:179-202`);
  uploads bucket `ApiUploadsBucket` and web bucket `S3_MANAGED` encryption, `enforceSSL`,
  `blockPublicAccess: BLOCK_ALL`, uploads bucket `versioned`, `RETAIN` (`:70-102`). Note the
  in-code comment (`:189-192`): the **live** instance was switched to **single-AZ out of band**
  on 1 Dec 2026 (cost-rightsizing, founder-approved) and `multiAz: true` is deliberately left so
  a deploy does not touch it — so Multi-AZ is not a current live fact. KMS VPC endpoint exists for
  Secrets Manager/RDS decrypt; JWT secret generated in Secrets Manager; DB credentials generated
  secret. No customer-managed KMS key or key-rotation policy is visible for the Clinic RDS/S3.
  `infra/tofu/modules/database/aws/main.tf:161-171` declares `storage_encrypted = true`,
  optional `kms_key_id`, backup retention, deletion protection for the tofu path.
- Application encryption: `apps/api/src/common/pii-crypto.ts` — AES-256-GCM, 12-byte IV, 16-byte
  tag (`authTagLength: 16`), key from `HOME_VISIT_ADDRESS_ENCRYPTION_KEY` (32 bytes, hex/base64,
  required in production; dev dev-key otherwise), AAD binds tenant (and purpose); used for home-visit
  addresses and CM04 patient address/emergency contact; `assistant-message-sanitize.ts` redacts
  email/phone/national-id/name/UUID before external LLM. `clinician-verification/field-crypto.ts`,
  `clinical/rx-signer.ts` (LocalDev / AWS KMS / Huawei KMS signers behind `ERX_SIGNER`, default off).
  Handbook 05: "AES-GCM decrypt passes authTagLength:16 everywhere" (shipped 1 Dec 2026);
  "Database TLS verification (`DB_SSL_VERIFY=true`, bundled RDS CA) is opt-in, OFF by default;
  Prisma CLI did not enforce a CA... `migrate deploy` TLS stays unverified."
- eRx KMS (`_docs/adr/ADR-066-erx-signing-and-kms.md`): interface, AWS/Huawei signers, JWKS,
  signature storage, tofu modules `infra/tofu/modules/erx_signing_kms/{aws,huawei}` "validated, AWS
  plan checked, **never applied**"; "no KMS key, no IAM policy, no secret, no paid resource";
  `infra` KMS exists only for database encryption. Retention of public keys 10 years per floor.
- Secrets: by reference only (`/{product}/{env}/{purpose}`), Secrets Manager; pentest found no cloud
  key; expired local-issuer JWTs in `platform/ops/results/api-load-*.json` (D-QUAL-04 low);
  `_docs/security/OLD_DEMO_TOTP_SECRETS.md (internal, not in repo)` records the 27 Nov 2026 old demo TOTP secrets incident
  (removed from trees; history of workspace/account/platform rewritten with founder approval; not
  valid on kx-test).
- Missing / unverified: no customer-managed CMK or documented rotation for Clinic RDS/S3/field
  key; no key-rotation runbook test; DB TLS verification off by default; the live single-AZ fact
  vs declared Multi-AZ; no hosted encryption-at-rest verification (AWS config/CloudTrail evidence
  not gathered here); eRx KMS never provisioned. KX-PT-04 published dev secrets at start fixed in
  code with `assertProductionSecrets`, deployed env values UNVERIFIED (D-QUAL-02).

### 2.6 Protected audit and masked diagnostics (R020–R021)

- Audit trail: `AuditLog` writes across the Clinic; audit coverage for billing/credits/plan changes
  `Docs/AUDIT_BILLING.md` (SC-07) with tests `sc07-money-audit-coverage.node.test.ts`,
  `sc07-platform-audit.integration.test.ts`. Org admins `GET /admin/audit-logs`; platform super
  admin `/api/v1/admin/platform/audit` (90-day default window).
- Tamper evidence: `apps/api/src/audit/` E48 hash chain and daily digest store. Recorded tests:
  `e48-audit-integrity.node.test.ts` and `.integration.test.ts` (detects edited/deleted/back-dated
  rows, separates org chains, read-only, endpoint off by default → 404, own-org admins only, job
  script exits 1 on tampering); `e48-audit-digest.integration.test.ts` (write-once S3 object per
  org/day, `If-None-Match: *`, server-side encrypted; detects tampering, refuses to store new
  evidence on top; skips safely when store refuses/missing; per-org separation; scheduled 02:00 UTC
  only while `AUDIT_INTEGRITY_ENABLED=true`). Per `Docs/PHASE0_ENGINES.md:54-58`: default OFF;
  operator must add S3 IAM permissions for `audit-digests/*` or job skips. Shared pure engine
  `platform/engines/audit-chain.ts` (tests in `platform/test/*`).
- Masked diagnostics: support chart masking (§2.4); assistant redaction; audit/log redaction
  helpers exist in `audit.service.ts`, `integration-failure-log.service.ts`,
  `appointments.service.ts`, etc. Pentest addendum PHI scan: every growth/lifecycle/referral/...
  table and outbox for Egyptian mobile, e-mail, 14-digit IDs, demo patient names → zero hits (79
  tables); exception: business contact columns of corporate leads. `provider-http`/redaction for AI.
- Missing/gaps: no consolidated audit-protection doc (retention/WORM/immutability beyond hash chain
  and write-once digest files); `AUDIT_INTEGRITY_ENABLED` off by default and IAM not added; no
  hosted evidence the digest job runs; no test of audit integrity on the deployed Clinic; audit
  log writes are app-level (a DB superuser can edit; digest is the detection control); KX-PT-L4
  credentials in tenant SQL export open; no documented "protected audit" retention period.

### 2.7 Retention and legal hold (R022–R023)

- Clinic `Docs/CM09_RETENTION_LEGAL_HOLD.md`: `clinic.data_retention_v2` (contracts 1.73.0) is
  **launch-locked OFF**; BUILT, FIXTURE_TESTED. Per-market/record-type periods come only from the
  market pack `clinicalConfig.retentionRules` and only when counsel-approved (`approvedBy`);
  **without an approved period every record is kept (`NO_APPROVED_PERIOD`) — today no market has
  one**. Legal hold always wins (one patient/MRN, one record type, whole org, with reason;
  released holds stay as history; offboarding legal hold counts as org-wide). **Disposal is
  permanently disabled** — no code path deletes or anonymises; overview reports "would be
  eligible" only. Erasure plan shows could-erase vs must-keep and why; owner/group-admin only;
  every hold audited. API `compliance/retention` (overview, `erasure-plan/:requestId`, `holds`,
  `holds/:id/release`); web `/quality/retention` only when flag ON.
- Tests recorded: `apps/api/src/compliance/retention.integration.test.ts:46-77` — flag OFF refuses
  and only owner/group admin; no approved period retains all, unapproved rule ignored, nothing
  deleted; approved period marks old records would-be-eligible, legal hold and offboarding hold
  win, holds keep history; erasure plan read-only.
- Shared `platform/engines/data-protection.ts` (S19): per-market retention schedules, legal hold,
  data-subject requests (ACCESS/PORTABILITY/CORRECTION/ERASURE/OBJECTION) with deadlines and
  history; "a record type with no counsel-approved period is RETAINED until counsel sets one".
  eRx: 10-year retention floor / signature retainUntil (+10 years), retained public keys.
- Missing: counsel-approved periods (HUMAN, counsel); retention flag OFF so no hosted evidence;
  no actual disposal/erasure executor in the Clinic; DSR routes? The S19 register
  (`clinic.data_requests`) is separate, but erasure execution and retention purge are not run.
  Retention is "BUILT in five product areas" per handbook; not verified across all products here.

### 2.8 Offboarding and export controls (R024–R025)

- Tenant export / offboarding (SC-05): `Docs/SC05_TENANT_EXPORT.md`;
  `apps/api/src/exports/{exports.controller.ts,tenant-export.service.ts}`. Owner full export (CSV
  bundle) and patient-level export; expiring `downloadToken` (72 h, `EXPORT_TTL_HOURS=72`,
  stored as hash); job status; download by token; start cancellation → retention 30 days
  (`RETENTION_DAYS=30`) → `deletionScheduledAt`; `PUT /exports/offboarding/legal-hold` toggles
  hold (clears `deletionScheduledAt` when on; restores retention end when off); `EXPORT` stays
  allowed for the owner while `SUSPENDED`; audits `tenant.export.ready`,
  `tenant.offboarding.started`; owner/`GROUP_ADMIN` only (`EXPORT_OWNER_ONLY`), subscription-state
  denied otherwise. UI Settings → Data & privacy. Tests: `sc05-tenant-export.node.test.ts`,
  `sc05-tenant-export.integration.test.ts:51` (export works in SUSPENDED).
- **Gap found in this scan:** no Clinic code found that consumes `deletionScheduledAt` /
  `retentionEndsAt` to delete or anonymise tenant data (grep of non-test Clinic code: the fields are
  written in `tenant-export.service.ts`, read only for `offboarding.legalHold` in
  `compliance/retention.service.ts:46-49`). So offboarding is a recorded schedule/status, not an
  implemented deletion executor. No test exists for deletion because no executor was found.
- Staff offboarding: Passport seat offboarding BUILT + `DEPLOYED_TEST` (strips every seat role,
  deletes TOTP, clears seat email, revokes sessions and refresh-token grants; last platform owner
  cannot be offboarded; never offboard self — runbook:66,92); Marketplace companion offboard + JIT
  revoke `DEPLOYED_TEST` runbook:21. NOT verified in this pass (no hosted call); offboard of staff
  in product orgs beyond the Clinic `deletedAt` path not audited here.
- Export controls beyond SC-05: report/accountant/FHIR exports have tests (`reports/rp02-*`,
  `reports/accountant-export.*`, `fhir/e12-fhir-export.*`), but no consolidated export-control
  matrix; KX-PT-L4 open (credentials in tenant SQL export); export download links are bearer
  tokens valid for 72 h → exported-copy limits not documented (R043). `Docs/REPORTS_EXPORTS.md`,
  `Docs/CM10_ACCOUNTANT_EXPORT.md` exist.

### 2.9 Consent (R026)

- Clinic SC-03 `Docs/PATIENT_CONSENT.md`: purposes `DATA_PROCESSING` (PDPL tablet/staff capture;
  legacy count), `AI_PROCESSING` (AiGateway with patientId), `MARKETPLACE_SHARING` (Kiorly
  integration appointments before webhook), `MESSAGING_MARKETING` (marketing WhatsApp/SMS).
  `ConsentPolicyService.require(tenantId, patientId, purpose)`; API `GET /patients/:id/consents`,
  `POST /compliance/patients/:id/data-protection-consent`, check-in `consentCapture`; errors
  `PATIENT_CONSENT_*_REQUIRED`; tests `sc03-consent-policy.node.test.ts`,
  `.integration.test.ts` (AI, marketplace, marketing); `e19-consent-parity.integration.test.ts`,
  `g-p0-02-consent-events.integration.test.ts`. Follow-ups listed by the doc itself: tablet
  signature capture UI, per-channel marketing chip, encounter scribe LLM via AiGateway.
- MS-03 `Docs/MESSAGING_CONSENT.md`: per patient/channel/purpose; TRANSACTIONAL default granted,
  MARKETING default not granted; send gates check consent; worker marks FAILED/CONSENT if revoked
  after queueing; inbound STOP/إلغاء revokes both transactional and marketing WhatsApp consent for
  matching phone(s); audited `MESSAGING_CONSENT_UPDATED`,
  `MESSAGING_CONSENT_WHATSAPP_OPT_OUT`; tests `ms03-messaging-consent.node.test.ts`,
  `.integration.test.ts`. Follow-ups: SMS STOP, campaign runner UI, unified enforcement via
  `ConsentPolicyService`.
- Legal pack GT-02 `Docs/LEGAL_PACK.md`: terms, subscription, Kiorly fees, DPA, patient privacy
  notice (AR), AUP, refund; versioned acceptance (`LegalAcceptance`), required at signup/paid plan
  change; pack version 2026-11-18; tests `gt02-legal.*`. Counsel review before production charging
  or marketplace listing; PDPC filings before Egypt paid launch.
- Shared `platform/engines/consent.ts`: E19 purpose-bound, expiring, revocable consent with
  append-only ledger; absent consent = deny; revocation immediate; emergency access separate
  audited path. ROPA `Docs/RECORDS_OF_PROCESSING_EG.md`; growth consent-locked flags
  (`growth.analytics_visitor`, `growth.marketing_messaging` launch-locked; DPO/counsel open).
  eRx/xp tests: consent revoked before hand-off refused; after hand-off `PatientConsentRevoked`
  published for downstream withdrawal (`e2e/test/xp/xp-07-failure-injection.xp.ts:97,106`).
- Missing: no single consent-purpose→data-flow map; consent wording/versioning and privacy notice
  are counsel/DPO-pending (no gate evidence); withdrawal across every downstream copy is only
  partly evidenced; "exported copy after consent withdrawal" is not addressed.

### 2.10 Incident response (R027)

- Runbooks exist:
  - Clinic `Docs/runbooks/PDPC_DATA_BREACH.md` — Egypt PDPL: contain within 1 hour; record; assess;
    notify Kiorly platform (`security@kiorly.com` + on-call Slack); Clinic controller leads PDPC
    and patient communication; PDPC **72 h**, data subjects **3 days**, processor notice without
    undue delay; aftercare/post-incident review, ROPA update, retraining.
  - eRx `_docs/erx/digital-trust/runbooks/INCIDENT_RESPONSE.md` — SEV1–3, roles (incident lead,
    clinical lead, security lead, communications, scribe; names/phones to be filled in the pilot
    record, `NEEDS_HUMAN`), detect/contain via kill switch, revoke tokens, rotate secrets,
    preserve evidence, notify where counsel decides, recover per `DISASTER_RECOVERY.md`, review
    within 5 working days; prepared first moves.
  - Pay `_docs/payments/PAY_INCIDENT_RUNBOOK.md` — acknowledge 15 min page / 1 day ticket;
    protect money first; no unknown-outcome failover; no sensitive data in incident channel;
    post-incident review within 5 days for pages; alerts defined in
    `platform/observability/payments/definitions.ts` but **"defined but not deployed"**.
  - `_docs/depth-master/E_INTEGRITY_AND_RELIABILITY.md` §4 — short integrity incident procedures
    (restore from backup into a new DB, compare row counts/hashes, second-person sign-off; legacy
    name incident; owner roles); "Recovery objectives: not yet approved".
- Real incident record: `_docs/security/OLD_DEMO_TOTP_SECRETS.md (internal, not in repo)` (27 Nov 2026 old demo TOTP
  secrets; removed from trees, repos' histories rewritten with founder approval, not valid on
  kx-test, mirror backups kept). This is remediation evidence, not a tabletop/drill.
- Missing: no incident tabletop/drill recorded anywhere (`PAY_PCI_READINESS.md:70` lists one
  tabletop before go-live as open; `LAUNCH_PREPARATION_GUIDE.md:385` "practise once (tabletop)
  before launch" `[NEEDS_HUMAN]`; `PRODUCTION_READINESS_CHECKLIST.md:43` unchecked); named
  incident commander/owner contacts unfilled; no incident register/status page evidence found;
  no uniform breach-notification procedure across Clinic/Pharmacy/Lab/Radiology/Dental (Clinic
  runbook and eRx/Pay runbooks exist; no cross-product incident procedure was found); security
  alerts not deployed for Pay.

## 3. Backup, restore and disaster recovery — recorded evidence

**Short answer:** there are recorded restore tests, but **none on the Clinic AWS deployment**.
Clinic has only a dry-run artefact check. Measured RPO/RTO exist only for kx-test (EBS snapshot /
daily dumps) and a synthetic local laptop drill. No measured per-domain RPO/RTO against a single
approved objective exists.

### 3.1 Recorded drills / tests

| Date | Target / scope | What was actually done | Result (as recorded) | Label |
|---|---|---|---|---|
| 3 Dec 2026 | kx-test daily logical dumps (platform, lab, pharmacy, passport) | `platform/ops/kxtest-restore-drill.sh` restored each `dumps/test/<db>/2026-12-03.sql.gz` into scratch DBs, caught up migrations, compared schema/row counts | RTO **~15–21 s per DB, ~54 s for all four** (fetch+restore+catch-up+verify; excludes repointing services; tiny test DBs 5–38k rows). RPO: data age **11.5 h** at restore; design RPO up to 24 h (daily dump). No WAL/PITR on kx-test; managed RDS path not exercised. Note: host role can write but not read backup bucket; restore needs operator presigned URLs. | `DEPLOYED_TEST` (kx-test, synthetic), recorded in `_docs/phase0/GATE_F_KXTEST_EVIDENCE.md:13-44`, raw output `platform/ops/results/kxtest-restore-drill-2026-12-03.txt` |
| 4 Dec 2026 | kx-test Pay DR: kx-test host Postgres on encrypted EBS volume (`kx-test-data`) | Took EBS snapshot `snap-001849020503cd1e9`; created new volume from snapshot; mounted; started a temporary Postgres container `--network none`; queried; ledger balance/count checks; deleted volume+snapshot; confirmed NotFound; kx-test containers healthy | **RTO 37 s** snapshot→usable DB (DB only; full environment rebuild excluded; runbook target 4 h). **Snapshot RPO 2 min 0 s** for that snapshot (7 platform rows written after snapshot absent). **Configured kx-test RPO ≈24 h** (daily dump; daily EBS snapshots at 02:15 UTC after 4 Dec fix). Ledger balanced per currency (EGP 56 entries, debit=credit 357,600; 0 unbalanced; 0 orphan entries); 103 migrations applied; `amcheck` 712 indexes no errors. Does not meet proposed payment RPO 15 min. | `DEPLOYED-ENV DRILL (kx-test, synthetic data)`; `_docs/payments/PAY_DR_DRILL_2026-12-04.md:11-60,62-90` |
| 9–10 Dec 2026 | Local laptop throwaway Postgres 17 containers; six product schemas (clinics-management, kiorex-platform, kiorly-pharmacy, kiorly-lab, kiorly-radiology, kiorly-dental) | All origin/main migrations on empty DB + 1,000,000-row synthetic table; `pg_dump`; drop; `pg_restore --exit-on-error`; per-table count + content hash. PITR: base backup + WAL archive, ~4 writes/s, SIGKILL, recover from backup+archive | Restore: all six `contentIdentical: true`, `restoreExit: 0`, tables 56–322; restore times ~2–8 s (10 Dec rerun under load). PITR: archive_timeout 10 s → **RPO 7.5 s** (31 rows lost), RTO **5.49 s**; archive_timeout 60 s → RPO 41.8 s (173 rows lost), RTO 5.29 s. `productionVerdict: NO-GO`; product tables empty except bulk table; not a deployed environment; kiorex-account not drilled (no SQL migrations); business/platform table contents not at real volume. | `FIXTURE_TESTED` / local synthetic; `_docs/final-closure-2026-12-09/DISASTER_RECOVERY_RESULTS.json`; recorded in `OPS_EVIDENCE.md:95` |
| 12 Dec 2026 | Local laptop re-run of the six-product restore drill, 200,000 synthetic rows | Same pg_dump/pg_restore + per-table fingerprint | 6/6 products with migrations restored, content identical, zero restore errors; account skipped (no migrations); timings not capacity; recovery objectives not approved so no pass/fail claimed. | `LOCAL_VERIFIED`; `_docs/depth-master/E_INTEGRITY_AND_RELIABILITY.md:46-59`, raw `E_RESTORE_DRILL_2026-12-12.json` |
| 14 Dec 2026 | Clinic AWS TEST (eu-central-1) SC-08 | `./scripts/backup-restore-drill.sh --mode dry-run` only — validates runbook/report/script exist and report mentions RPO/RTO | `PASS: SC-08 dry-run` (paperwork only; explicitly "does not measure RPO/RTO"). **Isolated TEST RDS restore rehearsal UNVERIFIED — not executed.** Quarterly Frankfurt drill pending NH-018; drill log row 2026-Q4 `_pending NH-018_`; E70 backup/restore quarterly drill `NOT_RUN`. | `BUILT` dry-run; `_docs/enterprise-product-completion/27_BACKUP_AND_RESTORE_REPORT.md:9-15,39,43`; Clinic `Docs/SC08_BACKUP_RESTORE_DRILL_REPORT.md`; `scripts/backup-restore-drill.sh` |
| — | GitHub Actions | Workflow lists of Clinic, Pharmacy, Lab, Dental, Radiology, Account, Marketplace, Workspace contain **no restore drill workflow** | `MISSING` | `OPS_EVIDENCE.md:94` |

### 3.2 RPO/RTO against predeclared objectives

| Source | Domain | Declared target | Measured / status |
|---|---|---|---|
| Clinic `Docs/SC08_BACKUP_RESTORE_DRILL_REPORT.md` ("Pilot targets"); `Docs/SC08_BACKUP_RESTORE_DRILL.md` | Clinic pilot RDS | **RPO ≤ 24 h; RTO ≤ 8 h**; region eu-central-1 | UNVERIFIED — no timed restore; drill pending NH-018 |
| `_docs/rev23/KX-10_Platform_DevOps_Security.md:128-135` (§07 Resilience targets) | Clinic | **RPO ≤ 5 min (PITR); RTO ≤ 4 h** | No measurement; **conflicts with the Clinic pilot SLO above** |
| same | Kiorex (marketplace) | RPO ≤ 15 min; RTO ≤ 8 h | No measurement found |
| same | Pharmacy / Lab | RPO ≤ 5 min; RTO ≤ 4 h | No measurement found |
| `_docs/depth-master/E_INTEGRITY_AND_RELIABILITY.md:31` | all | "There is no approved recovery objective in the repository to measure against: RPO and RTO targets need a founder decision. BLOCKED until then." | — |
| `_docs/payments/PAY_DR_RUNBOOK.md` / `PAY_DR_DRILL_2026-12-04.md:26,85` | Pay checkout | target 4 h RTO; proposed payment RPO 15 min | kx-test drill RTO 37 s DB-only; kx-test RPO ≈24 h → does not meet 15 min |
| `_docs/phase0/GATE_F_KXTEST_EVIDENCE.md:38-44` | kx-test | design RPO up to 24 h (daily dump); 5-min target not demonstrated | measured RTO ~15–21 s/DB; data age 11.5 h |

So: **no domain has a measured RPO/RTO against a consistent approved objective**, and the
objectives themselves conflict (Clinic 24 h/8 h vs 5 min/4 h). R045–R049 cannot pass until one
objective set is approved and a timed restore records recovered timestamp, missing records,
integrity, RPO and RTO per domain.

### 3.3 What is missing for R044–R053

- **Restore encrypted synthetic backups into a separate isolated destination (R044):** not done for
  the Clinic RDS or any managed product database. The closest are the kx-test EBS-volume restore
  into a network-none temporary container (same account/env, synthetic, not Clinic) and local
  laptop pg_dump restores. No evidence of restoring a Clinic backup to an isolated account/stack
  or separate isolated destination; BE-06 says kx-test is not a safe Clinic TEST target.
- **Recovered timestamp / missing records / integrity per domain (R045–R047):** measured only in the
  local 9–10 Dec drill (row counts/hashes per product; PITR lost rows 31/173) and kx-test 4 Dec
  (counts vs live, ledger balanced, migrations, amcheck). Not measured on Clinic.
- **Loss of an integration (R050):** runbooks exist (integration-failure governance, provider
  outage, outbox pending lag, WhatsApp failure spike) but no recovery drill result found; X08
  (`CLOSURE_REGISTER_V6.md:207`) NOT_STARTED. Application rollback on deployed env not verified
  (`DISASTER_RECOVERY_RESULTS.json` notVerified).
- **Role change (R051):** Clinic role-downgrade next-request test locally (`e2e/test/46-edge-tenant.e2e.ts:54`);
  restore/recovery after role change across surfaces not tested.
- **Lost phone (R052):** mobile remote sign-out revokes device+session (`mobile.integration.test.ts:117-140`;
  `e2e/test/16-staff-mobile-clinic.e2e.ts:682`); Passport account sessions endpoints exist; no
  full "lost phone → revoke → reconnect → verify protected local state" journey (Q13 not found in the
  V6 register) and no evidence that locally cached clinical data on the device is protected/cleared.
- **Safe recovery without exposing secrets (R053):** runbooks say rotate affected secrets through
  the secret store, never log them; no drill for key/secret recovery; KX-PT-04 D-QUAL-02 open;
  keys not customer-managed (see §2.5). Restore of DB credentials uses generated secrets; no
  tested secret-rotation-under-recovery exercise found.
- **Backup config caveats:** Clinic CDK RDS is declared encrypted, 35-day backups, PITR implied by
  RDS; live single-AZ; PITR not tested against Clinic; no separate backup for S3 uploads bucket
  restore (Retain policy only; no restore drill); no documented RPO/RTO for attachments/objects.

## 4. Offline / exported-copy limits (R042–R043)

- No document or test found that states **offline revocation limits** (what a signed-out/revoked
  user can still see in an offline PWA or mobile store, for how long, and what is cleared on
  reconnect). The Clinic mobile integration proves the remote sign-out revokes the device and
  refresh session and the access token stops working; it does not prove local cached PHI is
  purged.
- No document or test found that states **exported-copy limits** (an export/download already
  fetched cannot be recalled; retention/expiry of export artifacts). SC-05 download tokens expire
  after 72 h and jobs are audited, but the downloaded CSV itself has no expiry/recall statement.
  PENTEST KX-PT-L4 credentials in tenant SQL export also open.
- Both are plain missing procedures; next action = write and test (where testable) them.

## 5. Revocation surfaces — test coverage matrix (R034–R041)

| Surface | Covered by tests? | Evidence | Gap |
|---|---|---|---|
| **Open tabs / cached SPA view** | **No** | — | `e2e/test/43-edge-identity.e2e.ts:69` proves requests STARTED after revocation get 401; no browser-tab test that an already-open tab loses access, refetches or hides cached records/permissions. |
| **Mobile sync** | **Partial** | `apps/api/src/mobile/mobile.integration.test.ts:117-140` (remote sign-out revokes device + refresh session; idempotent; admin-only); `e2e/test/16-staff-mobile-clinic.e2e.ts:682` (access token stops working app AND web); `e2e/test/16...:640` device replay → `DEVICE_REVOKED`. | No test for queued offline writes/sync being rejected after revocation; no push payload/notification content after device revocation; no local store purge proof. |
| **Links** | **Partial** | Specific tokens: `e2e/test/42-edge-growth.e2e.ts:80` (provider link revoked → same token no longer removes fee); `e2e/test/53-growth-product-ingest.e2e.ts:96`; `e2e/test/04-pharmacy.e2e.ts:168` (revoked Rx token → INVALID); `e2e/test/41-lab-orders-cross-product.e2e.ts:177` (report revoked withdraws in wallet/ordering doctor); `e2e/test/22-standalone-connect.e2e.ts:102` (revoked request refused); Clinic `family-delegation.node.test.ts:29` (revoke/expiry stop future reads); `kx11-record-share.node.test.ts:20` (revoked/denied inactive). Hosted spec `e2e/kx-test/tests/27-clinic-erx.spec.ts:127-133` (cancelled prescription QR turns REVOKED, PDF 404, print/send fail; hosted pass not re-verified here). | No common link-revocation matrix across share/referral/telehealth/download links; no test that an already-opened link tab/reload loses access. |
| **Search** | **No** | — | No test that search results/suggestions/counts/previews shrink after revocation. Marketplace admin search "permission-aware multi-category search, SHARED, market ABAC" is on an unmerged branch per `LLM_HANDOFF.md:410` (#151, CI pending) — not evidence. |
| **Reports** | **No** | Reports exports have authorization tests (`rp02-report-export.*`, `accountant-export.*`), but no test of an already-open report/cached download after revocation. | No revocation re-check test for reports/dashboards; T10 NOT_STARTED. |
| **Notifications** | **No** | — | No test that a queued/pending notification is suppressed or redacted after permission/consent revocation; V6 X04 (`CLOSURE_REGISTER_V6.md:203`) NOT_STARTED; E14 NOT_STARTED. |
| **Thumbnails** | **No** | — | No thumbnail/image fetch test after consent/role revocation; milestone S02 note says thumbnail bytes are not persisted (S02 register row `:160`), but access re-check not tested. |
| **Caches** | **No** | — | No cache/ETag/CDN revocation test; no documented cache-invalidation policy for permission/consent changes. |
| *Related — session/device* | **Yes (local) / partial (hosted API-level)** | §2.3 citations: refresh rotation, revoke-all, back-channel logout, in-flight requests, three devices, mobile remote sign-out; hosted `24-authorization-isolation.spec.ts` (API-level, older pass) | Hosted browser E2E for session revoke not found; E13/E14 NOT_STARTED. |
| *Related — role change mid-session* | **Local only** | `e2e/test/46-edge-tenant.e2e.ts:54-76` M1 role downgrade → next request denied with same token; M2 soft-deleted user / removed seat locked out next request (direct DB update in demo tenants) | Not hosted; not across search/report/notification/cache surfaces; T10 NOT_STARTED; Q07 not in V6 register. |

## 6. Gap register and next actions

No offensive testing, no real customer access, no production/Pilot change, no secret exposure.
Actions are ordered by dependency; owners are roles pending assignment. All test evidence must use
synthetic tenants/data in the isolated allowlisted TEST target only (never the shared kx-test
Clinic/Pilot data).

| # | Gap | Next safe action | Suggested owner | Evidence needed to close |
|---|---|---|---|---|
| G1 | No consolidated data-flow & permission matrix (R001–R010) | Draft `S22_DATA_FLOW_PERMISSION_MATRIX` from generated route×role/nav-tab tables + ROPA + consent purposes + export/support/mobile roles; get product owner to adjudicate KX-PT-L6 and untagged/global roles (incl. `super_admin`) | Security/privacy lead + product owners | versioned matrix file + generated route×role table + sign-off record; tests for denied cells |
| G2 | Unscoped `super_admin`; no service-account matrix (R007, R011) | Approve and build D-super-admin separation (marketplace/business scopes, break-glass audited); inventory service accounts/IAM roles with least privilege; pin Actions to SHA (D-QUAL-05) | Platform/security lead + founder | matrix rows, mixed-scope token refused, cross-scope 403+audit tests |
| G3 | Privileged MFA not live-verified; Cognito pool MFA optional (R012) | In isolated TEST only: enable `privileged_pool_enabled` (founder/AWS), enrol a named synthetic holder with TOTP, record `acr`/step-up freshness, maker-checker policy switch; do not touch production | Account/identity lead + founder | `SIGNED_IN_VERIFIED` record, step-up tests, policy maker-checker evidence |
| G4 | Support access sparse tests/masking scope (R015–R017, R028) | Add tests: deny, expiry, revoke, unmask-approval, tenant mismatch, non-platform denied; masking for support ticket/timeline/log endpoints; document default support view | Clinic API owner | integration tests + support-view field list |
| G5 | Revocation surface gaps (R034–R041) | Add synthetic-tenant tests for open tab, search, reports, notifications, thumbnails, caches, mobile queued sync after revoke; publish cache/next-request policy | Clinic/web/mobile + marketplace | per-surface pass/fail evidence; T10 fixture; E13/E14 drivers |
| G6 | Offline revocation / exported-copy limits undocumented (R042–R043) | Write both statements from actual behaviour (offline PWA/mobile store, push payloads, already-downloaded CSV/PDF/export artifacts); test what is testable | Security + product owners | doc + tests/attestation |
| G7 | No approved recovery objective; conflicting targets (R045–R049) | Founder/ops fixes one objective per domain (reconcile Clinic 24 h/8 h vs 5 min/4 h; Pay 15 min/4 h) and records approval with date and owner | Founder + SRE/ops | approved objective doc with date/owner |
| G8 | No Clinic restore drill; no isolated destination (R044) | After an isolated synthetic TEST Clinic target exists: run clinic restore (temporary instance/separate destination, never promote), record recovered timestamp, missing rows, integrity checks, RPO/RTO, cleanup; add a scheduled CI/ops drill; never touch live Clinic RDS/Pilot | SRE/ops + founder | drill report rows filled, logs, cleanup proof, hashes/counts |
| G9 | Retention flag OFF, no approved periods, no disposal/erasure executor (R022–R023) | Counsel sets periods per market/record type; keep disposal off until founder decision; decide/build deletion executor for offboarding and erasure with legal hold wins | Counsel + DPO + founder + Clinic | approved market pack rules; flag ON in TEST; disposal/erasure tests |
| G10 | Offboarding deletion only scheduled; export-controls matrix missing (R024–R025) | Build/decide tenant deletion executor for `deletionScheduledAt` (legal hold wins) and test; decide KX-PT-L4 (no credentials in tenant SQL export); produce export-controls matrix | Clinic owner + product owner/founder | executor tests; matrix; decision record |
| G11 | Incident response not drilled; owners unfilled; alerts not deployed (R027) | Tabletop with named incident commander/deputy/contacts (human); post-incident review template; deploy alert definitions only in isolated TEST; unify cross-product breach runbook | Founder + security lead + ops | tabletop record, roster, alert links tests, post-review |
| G12 | Assurance gaps (R018–R019, R021, R029–R030, R055) | Commission external penetration test (NH017) and SAST/DAST/container scans on staging after fixes; verify deployed env values for D-QUAL-02; decide customer-managed KMS & key rotation; add DB TLS verification default review; enable audit digest IAM & TEST evidence; keep allowed/denied cases through normal app interfaces/integration tests only | Founder + security lead + engineering | external report + retest, scan outputs, AWS read-only evidence, no unsupported certification claim |
| G13 | Market review checklist (R054) | Assemble evidence-based checklist for qualified privacy/legal/clinical owners from `_docs/phase0/REGULATORY_READINESS_MATRIX.md`, `_docs/handbook/05_*`, `KX-15` §06, Clinic ROPA/legal pack/SC docs; mark each item evidence vs `HUMAN_REVIEW_PENDING` | Security + counsel/DPO/CMO | signed checklist; no claim of legal compliance |

## 7. Row-level discovery map (S22-R001 … S22-R055)

Values in "Observed state" are discovery findings only; **no manifest result was written**. Labels
are from the vocabulary; "n/a (standing)" marks prohibitions that are continuous constraints.

| Row | Requirement (short) | Observed state | Key evidence / note |
|---|---|---|---|
| R001 | Permission matrix: tenant | MISSING (inputs exist) → FIXTURE_TESTED pieces | tenancy structural test; e2e 46 X1–X3; hosted 24 API-level |
| R002 | Permission matrix: branch | MISSING | no branch×role matrix found |
| R003 | Permission matrix: record | MISSING (record-share/delegation engines exist) | kx11 record-share, family-delegation |
| R004 | Permission matrix: field | MISSING (masking/encryption pieces) | money visibility; PA04 mask; pii-crypto |
| R005 | Permission matrix: purpose | MISSING (consent purposes + ROPA exist) | PATIENT_CONSENT, MESSAGING_CONSENT, ROPA |
| R006 | Permission matrix: role | MISSING (generated matrix not adjudicated) | RBAC_MULTI_ROLE; PENTEST KX-PT-L6 |
| R007 | Permission matrix: service account | MISSING | internal roles; super_admin unscoped |
| R008 | Permission matrix: export | MISSING (SC-05 exists) | SC05 owner-only/72h; KX-PT-L4 open |
| R009 | Permission matrix: support | MISSING (PA-04 chart only) | support-access-session.service.ts |
| R010 | Permission matrix: mobile | MISSING (mobile role allow-lists exist) | mobile-roles.ts; mobile-scoping.node.test.ts |
| R011 | Least privilege | FIXTURE_TESTED (partial; policy questions open) | pentest fixes; KX-PT-L6; D-QUAL-02; super_admin |
| R012 | MFA for privileged roles | FIXTURE_TESTED (Clinic) / BLOCKED on founder for live pool | SC04 docs+tests; COGNITO_MFA_PILOT_RUNBOOK |
| R013 | Session revocation | FIXTURE_TESTED / LOCAL_STACK | e01-refresh-rotation; 43-edge R2/R3; kcv201 |
| R014 | Device revocation | FIXTURE_TESTED / LOCAL_STACK | mobile.integration:117; e2e 16:682,640 |
| R015 | Support access: reason | FIXTURE_TESTED (one test path) | service requires non-empty reason; PA04 test |
| R016 | Support access: expiry | BUILT, not tested | `expiresAt` computed; `expireIfNeeded`; no test |
| R017 | Support access: required approval | FIXTURE_TESTED (approved path) | PA04 test; deny path untested |
| R018 | Key management | BUILT (partial) / UNVERIFIED | Secrets Manager; eRx KMS never applied; no CMK/rotation proof |
| R019 | Encryption | BUILT / FIXTURE_TESTED (field), DB TLS verify OFF | pii-crypto tests; CDK storageEncrypted; handbook 05 |
| R020 | Masked diagnostics | BUILT / partial tests | PA04 mask; assistant sanitize; audit redaction; PHI scan |
| R021 | Protected audit | FIXTURE_TESTED; hosted/job UNVERIFIED | E48 hash chain + digest tests; flag OFF by default; IAM pending |
| R022 | Retention | BUILT / FIXTURE_TESTED; flag OFF; HUMAN_REVIEW_PENDING | CM09; no counsel-approved periods |
| R023 | Legal hold | FIXTURE_TESTED (code); flag OFF | retention.integration; CM09; eRx floor |
| R024 | Offboarding | BUILT schedule only; no deletion executor | SC05 docs/tests; grep found no processor |
| R025 | Export controls | BUILT/FIXTURE_TESTED partial; no matrix | SC05; reports/FHIR tests; KX-PT-L4 |
| R026 | Consent | BUILT / FIXTURE_TESTED; counsel pending | SC03, MS03, GT02, S19 engine; counsel/DPO open |
| R027 | Incident response | BUILT runbooks; no drill; BLOCKED on human | PDPC_DATA_BREACH; eRx; Pay; guidance NEEDS_HUMAN |
| R028 | Default support view excludes identifiable details | FIXTURE_TESTED (chart endpoint only) | PA04 masked chart assertions |
| R029 | Test synthetic allowed cases | FIXTURE_TESTED for some controls, not the S22 set | many local tests; no S22 allowed-case set |
| R030 | Test synthetic denied cases | FIXTURE_TESTED for some controls, not the S22 set | 46-edge; 56-security; 24 hosted API-level |
| R031 | Test only via normal app interfaces and integration tests | standing constraint; satisfied in the evidence cited | no offensive tooling used |
| R032 | No offensive testing | n/a (standing); none done in this discovery | internal pentest is historical; external not run |
| R033 | No real customer access | n/a (standing); none done in this discovery | records use synthetic data; kx-test caution BE-06 |
| R034 | Revocation across open tabs | NOT_STARTED / no test | §5 |
| R035 | Revocation across mobile sync | PARTIAL (remote sign-out tested; queued sync not) | §5 |
| R036 | Revocation across links | PARTIAL (specific token tests) | §5 |
| R037 | Revocation across search | no test | §5 |
| R038 | Revocation across reports | no test | §5 |
| R039 | Revocation across notifications | no test | §5; X04/E14 NOT_STARTED |
| R040 | Revocation across thumbnails | no test | §5 |
| R041 | Revocation across caches | no test | §5 |
| R042 | Document offline revocation limits | MISSING | §4 |
| R043 | Document exported-copy limits | MISSING | §4 |
| R044 | Restore encrypted synthetic backups into isolated destination | NOT_STARTED for Clinic / local & kx-test partial only | §3 |
| R045 | Recovered timestamp per domain vs objectives | NOT_MEASURED on Clinic; local/kx-test only | §3.2 |
| R046 | Missing records per domain vs objectives | NOT_MEASURED on Clinic; local 31/173 rows; kx-test 7 rows | §3.1–3.2 |
| R047 | Integrity per domain vs objectives | NOT_MEASURED on Clinic; local content identical; kx-test hashes/ledger ok | §3.1 |
| R048 | RPO per domain vs objectives | NOT_MEASURED; objectives conflict/unapproved | §3.2 |
| R049 | RTO per domain vs objectives | NOT_MEASURED; objectives conflict/unapproved | §3.2 |
| R050 | Recovery includes loss of integration | no drill evidence; runbooks exist | §3.3; X08 NOT_STARTED |
| R051 | Recovery includes role change | LOCAL_STACK next-request test only | e2e 46 M1; §3.3 |
| R052 | Recovery includes lost phone | partial (mobile remote sign-out tests); no full journey/local-state proof | §2.3, §3.3 |
| R053 | Safe recovery without exposing secrets | BUILT runbook guidance; UNVERIFIED by drill | §2.5, §3.3 |
| R054 | Evidence-based market review checklist for privacy/legal/clinical owners | MISSING as a signed checklist; inputs exist | regulatory matrix, handbook 05, KX-15 §06, ROPA |
| R055 | No unsupported certification claims | n/a (standing); none made here | no certification/accreditation claimed |

## 8. Evidence index (paths cited)

Workspace (this worktree):
- `_docs/security/PENTEST_2026-11_REPORT.md (internal, not in repo)` (24 Nov 2026 internal white-box; findings table; §5 operator actions; §7 honest gaps; §8 addendum)
- `_docs/final-closure-2026-12-09/SECURITY_QUALIFICATION_REPORT.md (internal, not in repo)` (9 Dec scans; D-QUAL-02 open; not-yet-done list)
- `_docs/security/OLD_DEMO_TOTP_SECRETS.md (internal, not in repo)` (27 Nov incident remediation)
- `_docs/v6-acceptance/CLOSURE_REGISTER_V6.md` (S10:170; E13:192; E14:193; X04:203; X08:207; T10:443)
- `_docs/v6-acceptance/BE06_TEST_PILOT_ISOLATION_REVIEW_2026-12-16.md` (no isolated TEST Clinic; kx-test holds real org)
- `_docs/v6-acceptance/E_DRIVER_READINESS_2026-12-16.md` (hosted harness limits; 24-authorization-isolation API-level; no hosted revocation driver)
- `_docs/v5-closure/OPS_EVIDENCE.md:9-12,39-47,88-96` (Keycloak TEST/BLOCKED, backup restoration §10)
- `_docs/enterprise-product-completion/27_BACKUP_AND_RESTORE_REPORT.md`
- `_docs/payments/PAY_DR_DRILL_2026-12-04.md`; `_docs/payments/PAY_DR_RUNBOOK.md`; `_docs/payments/PAY_INCIDENT_RUNBOOK.md`; `_docs/payments/PAY_PCI_READINESS.md:70`
- `_docs/final-closure-2026-12-09/DISASTER_RECOVERY_RESULTS.json`
- `_docs/phase0/GATE_F_KXTEST_EVIDENCE.md:13-44`; `_docs/phase0/REGULATORY_READINESS_MATRIX.md`
- `_docs/depth-master/E_INTEGRITY_AND_RELIABILITY.md:26-59`; `_docs/depth-master/decisions/D-super-admin-separation.md`, `D-super-admin-inventory.md`
- `_docs/control-center/COGNITO_MFA_PILOT_RUNBOOK.md:16-28,66,89-92,143-157`
- `_docs/rev23/KX-10_Platform_DevOps_Security.md:88-136`; `_docs/rev23/KX-15_Risk_Compliance_Framework.md` (§02, §03, §06, §07)
- `_docs/handbook/05_Security_Compliance_and_Regulatory.md`; `_docs/erx/digital-trust/runbooks/INCIDENT_RESPONSE.md`; `_docs/adr/ADR-066-erx-signing-and-kms.md`
- `_docs/growth/W9_A2_P3H_HARDENING_EVIDENCE.md:104-106`; `_docs/LLM_HANDOFF.md:410`; `_docs/LAUNCH_PREPARATION_GUIDE.md:385`
- `platform/engines/{consent.ts,data-protection.ts,audit-chain.ts}`; `platform/test/tenancy.test.ts:52-59`
- `e2e/test/{09-backchannel-logout,16-staff-mobile-clinic,21-staff-web-session-revocation,22-standalone-connect,30-security,41-lab-orders-cross-product,42-edge-growth,43-edge-identity,46-edge-tenant,56-security-phase34,53-growth-product-ingest,04-pharmacy}.e2e.ts`; `e2e/test/xp/xp-07-failure-injection.xp.ts`
- `e2e/kx-test/tests/{06-privileged-mfa,08-mfa-policy,24-authorization-isolation}.spec.ts`
- `e2e/security-tools/matrix-clinic.ts`, `matrix-kiorex.ts`; `platform/qualification/security/`; `_docs/kfb-guides/DELIVERY.md:11` (authEpoch permission evaluation fact)

Clinic checkout (read-only, `8d5c2d2c`; paths relative to Clinic):
- `Docs/AUTH_SESSIONS.md`, `Docs/RBAC_MULTI_ROLE.md`, `Docs/SC04_MFA_POLICY.md`, `Docs/SC05_TENANT_EXPORT.md`, `Docs/CM09_RETENTION_LEGAL_HOLD.md`, `Docs/SUPPORT_OPS.md`, `Docs/AUDIT_BILLING.md`, `Docs/PATIENT_CONSENT.md`, `Docs/MESSAGING_CONSENT.md`, `Docs/LEGAL_PACK.md`, `Docs/SC08_BACKUP_RESTORE_DRILL.md`, `Docs/SC08_BACKUP_RESTORE_DRILL_REPORT.md`, `Docs/RECORDS_OF_PROCESSING_EG.md`, `Docs/SC06_RATE_LIMIT_WAF_SECRETS.md`, `Docs/PHASE0_ENGINES.md:54-58`, `Docs/runbooks/PDPC_DATA_BREACH.md`, `Docs/runbooks/BACKUP_RESTORE_DRILL.md`
- `apps/api/src/auth/{e01-refresh-rotation.integration.test.ts,sc04-mfa-policy.integration.test.ts,privileged-mfa-enforcement.node.test.ts,kcv201-kiorly-oidc.integration.test.ts}`
- `apps/api/src/support/{support-access-session.service.ts,support.controller.ts,pa04-support-access.integration.test.ts}`
- `apps/api/src/audit/{e48-audit-integrity.node.test.ts,e48-audit-integrity.integration.test.ts,e48-audit-digest.integration.test.ts}`
- `apps/api/src/compliance/{retention.integration.test.ts,retention.service.ts,sc03-consent-policy.*,g-p0-02-consent-events.integration.test.ts}`
- `apps/api/src/exports/{exports.controller.ts,tenant-export.service.ts,sc05-tenant-export.*}`
- `apps/api/src/mobile/{mobile-roles.ts,mobile.integration.test.ts,mobile-scoping.node.test.ts}`
- `apps/api/src/common/pii-crypto.ts`; `apps/api/src/home-visits/address-crypto.ts`; `apps/api/src/assistant/assistant-message-sanitize.ts`; `apps/api/src/patient-identity/family-delegation.node.test.ts`; `apps/api/src/marketplace/kx11-record-share.*`; `apps/api/src/clinical/rx-signer.ts`; `apps/api/src/clinician-verification/field-crypto.ts`
- `infra/src/kiorly-clinics-management-stack.ts:70-102,150-202`; `infra/tofu/modules/database/aws/main.tf:161-171`; `infra/tofu/modules/erx_signing_kms/`
- `scripts/backup-restore-drill.sh`

## 9. Verification and change scope of this baseline

- Only this file was created: `_docs/closure-32/discovery/S22_SECURITY_PRIVACY_RECOVERY_BASELINE_2026-12-17.md`. No other workspace file, manifest row, register row, workflow, infra, Clinic file or sibling file was edited. Clinic was read at `8d5c2d2c` only.
- No test, scan, hosted call, AWS/GitHub/DNS query, credential use, offensive test or real-customer access was performed in this pass. All test results are unmodified records from the cited documents.
- Not done / not verified here: live Clinic or kx-test state (flags, deployed image, RDS endpoints, GitHub repo settings, branch protection, Cognito pool apply), the hosted test suites, SAST/DAST, the external penetration test, any restore on the Clinic deployment, and legal/counsel review of privacy texts.
- Do not claim compliance, certification or accreditation from this document. It is an engineering discovery baseline and records remaining risk, status and next steps for S22 only.
