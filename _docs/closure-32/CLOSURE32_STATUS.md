# KIORLY_CLOSURE_32 — status view (17 Dec 2026, fourth evidence pass)

- Section rows: **1716** (S01–S32, frozen) · cross-cutting **S00 rows: 385** · **total 2101**
- Kinds (sections): requirement 1197, scenario 255, metric 125, prohibition 102, contract 29, procedure 8
- Results: MERGED 18 | NOT_STARTED 2083 (S22: MERGED 18 / NOT_STARTED 37; the other 31 sections and S00 are NOT_STARTED)
- Prompt sha256 `fe0a494df3fd4d5e2f915d43f6728325d8aca1c8e198764341dd72c31e95f0b6` · manifest 2101 rows · revision 1 · frozen

> Authoring rows is NOT implementation. Eighteen S22 rows are now `MERGED`: the twelve documentation rows from the first evidence pass (current-state data-flow/permission matrix, export-control matrix and the two limits documents, workspace PRs #271 `e110bec9` and #279 `4d639cd4`), five enforcement rows backed by merged code + recorded tests from the second pass (S22-R013 session revocation, S22-R014 device revocation, S22-R015/R016/R017 scoped support access: reason / expiry / required approval), and S22-R024 offboarding from the fourth pass (staff user deactivation/archive revokes sessions and access; merged clinic code + recorded tests). `MERGED` records merged documentation or merged code+test evidence only — no row is `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`, and the other 2,083 rows remain `NOT_STARTED`. Discovery baselines below supply current-behaviour pointers only.

| Section | Title | Rows | Result |
|---|---|---:|---|
| S01 | EXECUTIVE REALITY CHECK | 39 | NOT_STARTED |
| S02 | EXISTENTIAL RISK REGISTER | 27 | NOT_STARTED |
| S03 | PRODUCT IDENTITY AND VALUE | 23 | NOT_STARTED |
| S04 | UX THAT SURVIVES A BUSY SHIFT | 77 | NOT_STARTED |
| S05 | CLINIC OPERATIONS AND PRACTITIONER COMPENSATION | 59 | NOT_STARTED |
| S06 | PHARMACY AND HARDWARE | 75 | NOT_STARTED |
| S07 | DENTAL AS A SPECIALTY | 41 | NOT_STARTED |
| S08 | LABORATORY TRACEABILITY | 49 | NOT_STARTED |
| S09 | RADIOLOGY AND COST | 44 | NOT_STARTED |
| S10 | NURSING AND HOME CARE | 39 | NOT_STARTED |
| S11 | MARKETPLACE LIQUIDITY, TRUST AND REPEAT USE | 52 | NOT_STARTED |
| S12 | BUSINESS AND MARKETPLACE CONFLICT OF INTEREST | 30 | NOT_STARTED |
| S13 | MIGRATION HUB AS A STANDALONE SHARED SERVICE | 102 | NOT_STARTED |
| S14 | KIORLY PAY, SUBSCRIPTIONS AND TOP-UP | 88 | NOT_STARTED |
| S15 | FINANCE THAT OWNERS CAN USE | 79 | NOT_STARTED |
| S16 | PASSPORT, IDENTITY AND CONSENT | 43 | NOT_STARTED |
| S17 | DIGITAL TWIN WITH MEASURABLE UTILITY | 36 | NOT_STARTED |
| S18 | CONTROL CENTER AS OPERATIONS WORKSPACE | 79 | NOT_STARTED |
| S19 | FEATURE FLAGS AND SAFETY | 48 | NOT_STARTED |
| S20 | ARCHITECTURE AND UNIT COST | 70 | NOT_STARTED |
| S21 | REGIONAL PORTABILITY | 34 | NOT_STARTED |
| S22 | SECURITY, PRIVACY AND RECOVERY | 55 | MERGED 18 / NOT_STARTED 37 |
| S23 | PRICING, PACKAGES AND UNIT ECONOMICS | 74 | NOT_STARTED |
| S24 | ACQUISITION THROUGH RETAINED USAGE | 64 | NOT_STARTED |
| S25 | SCALABLE SUPPORT | 44 | NOT_STARTED |
| S26 | ENGINEERING GOVERNANCE FOR MULTIPLE AGENTS | 56 | NOT_STARTED |
| S27 | ENTERPRISE QUALIFICATION | 72 | NOT_STARTED |
| S28 | DEFENSIBLE CONNECTED CARE | 45 | NOT_STARTED |
| S29 | STOP AND DEFER RULES | 28 | NOT_STARTED |
| S30 | 90-DAY VALIDATION PROGRAM | 62 | NOT_STARTED |
| S31 | ENTERPRISE ACCEPTANCE SCORECARD | 48 | NOT_STARTED |
| S32 | FOUNDER DECISIONS AND DELIVERY CLOSURE | 34 | NOT_STARTED |
| S00 | Execution contract A–F + mandatory final release procedure | 385 | NOT_STARTED |
| **Total** | | **2101** | **MERGED 18 / NOT_STARTED 2083** |

Discovery coverage: **32/32 sections** baselined (S01–S32). See `discovery/README.md`.

## First evidence pass — MERGED rows (W136, 17 Dec 2026)

| Row(s) | Result | Evidence (merged to main) | Merged via |
|---|---|---|---|
| S22-R001 … S22-R007, S22-R009, S22-R010 | MERGED | `deliverables/S22_PERMISSION_MATRIX_2026-12-17.md` — current-state data-flow and permission matrix, explicit tenant / branch / record / field / purpose / role / service-account / support / mobile dimensions (§3.1–§3.7, §3.9–§3.10) | workspace PR #271 `e110bec9` |
| S22-R008 | MERGED | `deliverables/S22_EXPORT_CONTROL_MATRIX_2026-12-17.md` — current-state export-control matrix (E-01–E-19, gaps EX-01…); remediation addenda in workspace PRs #283/#284/#285 | workspace PR #279 `4d639cd4` |
| S22-R042 | MERGED | `deliverables/S22_OFFLINE_REVOCATION_LIMITS_2026-12-17.md` — documented offline revocation limits and gaps | workspace PR #271 `e110bec9` |
| S22-R043 | MERGED | `deliverables/S22_EXPORTED_COPY_LIMITS_2026-12-17.md` — documented exported-copy limits and compensating controls | workspace PR #271 `e110bec9` |

- **Scope of the advance:** documentation deliverables only; `testIds` is empty on these rows. The matrices are current-state (as-is) and unadjudicated; the limits documents are engineering statements, not legal/DPO approval.
- **Still open on these rows:** security-owner review/adjudication (D-44, D-45, D-46, D-47, D-48, D-49, D-50, D-51, D-53, D-54, D-55, D-95, D-96 as applicable), a link from the security documentation index for the two limits documents (S22-R042/R043 acceptance wording), and hosted/pilot verification. None of the 12 rows is DEPLOYED_TEST, VERIFIED_TEST or ACCEPTED.
- **Not advanced:** S22 enforcement rows (R011–R041, R044–R055) and every row in the other 31 sections and S00 remain `NOT_STARTED`; open decisions and acceptance assertions beyond the merged documentation are recorded above and in `decisions/CLOSURE32_OPEN_DECISIONS_2026-12-17.md`. The S22 section status in the manifest is `RUNNING` (12 of 55 rows MERGED).

> The first-pass section above is retained as the round-58 historical record. R013–R017 were subsequently advanced by the second evidence pass below and R024 by the fourth; the manifest S22 section status remains `RUNNING` (18 of 55 rows MERGED).

## Second evidence pass — MERGED rows (W141, 17 Dec 2026)

Second pass advances five S22 enforcement rows only where the row's acceptance assertion is satisfied by merged code AND recorded tests. Test sources were read at the merged `kiorly-clinic` SHAs (via the GitHub API); the suites were not executed in this workspace and no hosted build was verified.

| Row | Title | Result | Merged evidence (code + recorded tests) | Merged via |
|---|---|---|---|---|
| S22-R013 | Session revocation | MERGED | RS256 Passport bearer validation bound to `UserSession` markers (revoke-all / sid back-channel revocation refuses the token; other devices keep working); revoke-all kills refresh tokens; back-channel logout by sid and `subject.deleted` revoke sessions; workspace e2e confirms requests started after revocation are 401 and that mobile/web access tokens stop working. Tests: `apps/api/src/auth/kiorly-bearer.node.test.ts`, `apps/api/src/auth/e01-refresh-rotation.integration.test.ts`, `apps/api/src/auth/kcv201-kiorly-oidc.integration.test.ts`, `e2e/test/43-edge-identity.e2e.ts`, `e2e/test/16-staff-mobile-clinic.e2e.ts`, `e2e/test/21-staff-web-session-revocation.e2e.ts` | `kiorly-clinic` PR #302 `f985fd40c80f2e8736c8e70ced7ea804e62875bb` (with #296 `5e9dcc7c`, #304 `b62e7e44`) |
| S22-R014 | Device revocation | MERGED | `revokeDevice` marks the device REVOKED, revokes the bound `UserSession`, clears the push token; the same bearer and a replayed queued `POST /mobile/vitals` write are refused 401 before the handler; a session-less bearer presenting the revoked device credential gets 401 `DEVICE_REVOKED` from device binding. Tests: `apps/api/src/mobile/mobile-revocation.integration.test.ts`, `apps/api/src/mobile/mobile.integration.test.ts`, `e2e/test/16-staff-mobile-clinic.e2e.ts` | `kiorly-clinic` PR #302 `f985fd40c80f2e8736c8e70ced7ea804e62875bb` |
| S22-R015 | Scoped support access: reason | MERGED | request records a trimmed reason; blank reason → 400 `reason is required`; chart opens only through an approved request carrying that recorded reason. Test: `apps/api/src/support/pa04-support-access.integration.test.ts` ("rejects unknown tenants/sessions and requests without a reason") | `kiorly-clinic` PR #297 `7cc962ed566b080a4e0bd13daa35d783e2b135d9` |
| S22-R016 | Scoped support access: expiry | MERGED | approval sets `expiresAt` from `durationMinutes` (15–480 clamp, default 60); `expireIfNeeded` marks EXPIRED after TTL; `openPatientChart` refuses with `SUPPORT_ACCESS_REQUIRED`. Test: same file ("expires the session after its TTL…", "sets expiresAt from the approved duration…") | `kiorly-clinic` PR #297 `7cc962ed566b080a4e0bd13daa35d783e2b135d9` |
| S22-R017 | Scoped support access: required approval | MERGED | chart access requires an APPROVED, non-expired session; only the owning tenant's owner / `GROUP_ADMIN` decides (records `approverUserId`; approve/deny/revoke audited). Test: same file ("blocks patient chart without an active approved session", "allows masked chart only after owner approval and audits the read", deny and non-platform/tenant-boundary denials) | `kiorly-clinic` PR #297 `7cc962ed566b080a4e0bd13daa35d783e2b135d9` |

- **Scope of the advance:** merged code + recorded tests only. `testIds` is non-empty on R013–R017; `evidenceUri` points to the in-tree merged-evidence record [`PROGRESS_LEDGER_2026-12-17.md`](PROGRESS_LEDGER_2026-12-17.md) because the `kiorly-clinic` test files live in the sibling repo and are not present in this workspace. No row is `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`; `deployedBuild` stays `""`.
- **Still open on these rows:** hosted/pilot verification and owner/security adjudication. R013 residuals: single-session push semantics and non-retroactive queued outbox notifications (R039, ledger §9.6), and export download tokens are not session-bound (R025/R036, D-95/D-96). R014 residual: D-94 OPEN — device binding is conditional on device headers, so a synthetic session-less bearer without them survives `revokeDevice` (a documented gap test in the same suite; normal login tokens carry `sid`). R015–R017 residual: support access covers one patient-chart endpoint only, not the full support console (R028 stays `NOT_STARTED`).
- **Documentation caveat:** the in-tree `S22_PERMISSION_MATRIX_2026-12-17.md` and the two S22 limits documents were written at clinic `08e71bda` (before #297/#302) and still describe PA-04 as two tests with expiry untested and mobile replay untested. They were not edited in this pass; ledger §9.6/§10.6 and the merged test sources at the named SHAs record the later merged state.
- **Not advanced (judgment):** the remaining S22 rows — R011, R012, R018–R041 (including R024 offboarding, R025 export controls with its consent/legal-hold/token-lifecycle/fail-open-audit gaps, R029/R030 generic synthetic allowed/denied cases, R034–R041 surface revocation across open tabs/mobile sync/links/search/reports/notifications/thumbnails/caches) and R044–R055 — plus every row in the other 31 sections and S00 remain `NOT_STARTED`. No `RUNNING` result is used.

## Discovery baselines (17 Dec 2026, verified read-only)
- `_docs/closure-32/discovery/S01_PRODUCT_INVENTORY_2026-12-17.md`
- `_docs/closure-32/discovery/S19_FLAG_INVENTORY_2026-12-17.md`
- `_docs/closure-32/discovery/S20_ARCHITECTURE_COST_BASELINE_2026-12-17.md`
- `_docs/closure-32/discovery/S22_SECURITY_PRIVACY_RECOVERY_BASELINE_2026-12-17.md`
- `_docs/closure-32/discovery/S23_PRICING_PLANS_BASELINE_2026-12-17.md`
- `_docs/closure-32/discovery/S26_ENGINEERING_GOVERNANCE_BASELINE_2026-12-17.md`
- `_docs/closure-32/discovery/S27_QUALIFICATION_HARNESS_BASELINE_2026-12-17.md`

Headline facts: live access/usage is UNKNOWN for every product; no verified cost source; flags 163 raw/54 on with 7 open mismatches; no S27 scenario catalog (Q01–Q24 partly covered, Q06/Q14 absent); no complete Clinic restore drill; no confirmed approved RPO/RTO; pricing amounts mostly founder-gated.

> The second-pass section above is retained as the round-59 historical record. R024 offboarding was subsequently advanced by the fourth evidence pass below (the third pass advanced no rows); the manifest S22 section status remains `RUNNING` (18 of 55 rows MERGED).

## Third evidence pass — no additional rows advanced (W147, 17 Dec 2026)

Third pass re-examined the S22 surface-revocation rows deliberately left `NOT_STARTED` in round 59 — **R034–R041**, focused on **R035** (mobile sync), **R036** (links), **R039** (notifications) and **R041** (caches) — against each row's acceptance assertion and the merged clinic test sources at their merged SHAs. **Conclusion: none of the rows is defensible as satisfied; all remain `NOT_STARTED`. No manifest row, fragment, count or acceptance snapshot changed.** Counts remain `MERGED` **17** / `NOT_STARTED` **2,084** (S22: `MERGED` 17 / `NOT_STARTED` 38). `testIds`/`evidenceUri`/`pr`/`sha` stay empty on these rows; `deployedBuild` stays `""` everywhere.

**Verification basis.** A read-only clinic clone at `main` `5e249ff2` (2026-12-17T16:32:25Z; includes #295–#313 and the flag-OFF #310 passport work) was used to read test sources; the merged commits were fetched and read at their exact SHAs — `dceddf3f` (#295), `5e9dcc7c` (#296), `7cc962ed` (#297), `f985fd40` (#302), `af3de984` (#305), `6155ee28` (#306), `1c6dea6b` (#307), `710ba0b8` (#308). Workspace e2e files were read at `0f55fb7b`. Test sources were **read, not executed**; nothing was deployed, hosted or probed.

| Row | Title | Merged code + recorded tests read | Why still `NOT_STARTED` (residual gap against the acceptance assertion) |
|---|---|---|---|
| S22-R034 | Revocation across open tabs | Workspace `e2e/test/43-edge-identity.e2e.ts` R2 proves requests **started after** revocation get 401; `e2e/test/21-staff-web-session-revocation.e2e.ts` proves Pharmacy/Lab web `/auth/me` 401 after Passport back-channel logout. Clinic `auth-store.ts` / `http.ts` call `signOut()` on a 401 response. | Acceptance requires an open tab to stop showing/performing authorized actions and a test recording denial. No browser-level open-tab test exists: an already-open tab keeps already-rendered data until its next request/navigation; sign-out runs only when that request is made. `43` R2 and `21` are HTTP-level only. |
| S22-R035 | Revocation across mobile sync | `apps/api/src/mobile/mobile-revocation.integration.test.ts` (6 tests, #302 `f985fd40`): real-DB suite proves a normal `sid`-bearing bearer is refused 401 on `GET /mobile/inbox`, `/mobile/schedule`, `/mobile/prescriptions` after `revokeDevice`; a queued write replay (`POST /mobile/vitals` + `Idempotency-Key`) is refused 401 **before** the stubbed writer (calls stay at 2); `MobileDevice.status=REVOKED`, `pushToken=null`, bound `UserSession.revokedAt` set. Workspace `e2e/test/16-staff-mobile-clinic.e2e.ts` §f proves org-admin remote sign-out kills `/mobile/summary`, web `/auth/me` and refresh (401) and revokes the session. | Acceptance requires that mobile sync no longer returns revoked user data. The suite's own header records "There is **NO** mobile offline-queue / sync API" — only the idempotent vitals write is replayable; there is no local device-store purge/TTL test. Its last case records the current contract gap: a session-less bearer that omits the device headers still receives `GET /mobile/inbox` **200** after `revokeDevice` (D-94 OPEN). Partial only. |
| S22-R036 | Revocation across links | `apps/api/src/exports/tenant-export-revoke.integration.test.ts` (7 tests, #308 `710ba0b8`): owner revokes an SC-05 TENANT/PATIENT export link; `downloadTokenHash` cleared, `downloadByToken` 404 immediately, audit `tenant_export.link_revoked`, idempotent, non-owner 403 (link still works), cross-tenant/unknown 404. Earlier tests already cover specific link/token revocations (telehealth link version, registration/invitation links, growth/pharmacy/Rx tokens, family delegation). | The same test titles record the limits: "the seeded link works before revoke (**reusable bearer link**)" and "admin **ORG_\*** jobs are 404 (**ORG token keeps working**)" — ORG_FULL/ORG_* links are not revocable here; export tokens remain reusable bearer capabilities not session/user-bound, so user/session revocation does not invalidate an issued link; no common link-revocation matrix across share/referral/telehealth/download links; no test that an already-opened link tab/reload loses access. Support-access expiry (PA-04) is one patient-chart endpoint (R015–R017) and not a link surface. Partial only. |
| S22-R039 | Revocation across notifications | #295 `dceddf3f`: `apps/api/src/auth/auth-session.revoke-push.node.test.ts` (3) — `revokeAllSessions` revokes sessions and deletes that user's `PushSubscription` rows in one `$transaction`; cleanup failure propagates; single-session revoke deliberately leaves subscriptions alone. `e01-refresh-rotation.integration.test.ts` asserts `pushSubscription.count` for the user is 0 after revoke-all (other user untouched). #296 `5e9dcc7c`: `kiorly-oidc-backchannel-push.node.test.ts` (6) — `sub`-only and `subjectDeleted` delete that user's push subscriptions; `sid`-only does not; `subjectDeleted` wins. `user-employee-cascade.deactivation.node.test.ts` (4 at #296; 12 at #297 incl. archive/soft-delete) — deactivation/archival revokes sessions and deletes push subscriptions. #302 `f985fd40`: `mobile-revocation.integration.test.ts` asserts `pushToken=null` on device revoke; `MobilePushService` selects only `status:"ACTIVE", pushToken:{not:null}` devices at send time. | All are fake-Prisma / DB-row assertions — **no test drives notification delivery/dispatch and asserts nothing is delivered after revocation**. `sid`-only back-channel logout and single-session revoke leave push subscriptions in place (tests assert they are kept), so notifications can still target a revoked session's browser; queued/handed-off outbox notifications are not retracted (ledger §9.6); already-delivered notifications remain. Partial only. |
| S22-R040 | Revocation across thumbnails | No merged test of a thumbnail/image fetch failing after revocation was found in clinic `main` `5e249ff2` (the #307 `clinical-photo-audit`/visibility tests check access-time scope/audit, not post-revocation thumbnail loading). | Acceptance requires thumbnails previously accessible to fail to load after revocation, proven by test. Not tested. |
| S22-R041 | Revocation across caches | #295 `dceddf3f`: `apps/web/src/lib/phi-runtime-cache.node.test.ts` (4) — `purgePhiRuntimeCaches()` deletes only the Workbox runtime cache `kiorly-today-offline`, spares precache/unrelated caches, is a safe no-op without Cache Storage, and tolerates delete failures; `auth-store.ts` calls it from `signOut()`, from a 401 in `refreshSessionFromServer()`, and from `setSession()`; `http.ts` calls `signOut()` on 401. #306 `6155ee28`: `export-artifact-cleanup.node.test.ts` (14) — hourly cleanup deletes only `READY` artifacts whose `expiresAt < now`, clears `artifactPath`/`downloadTokenHash`, audits `export.artifact_cleaned`; non-expired/non-READY/null-expiry rows untouched. | No test exercises the sign-out/401 wiring or a browser Cache Storage / HTTP cache; the purge is best-effort fire-and-forget only on self sign-out or the next 401 — no revocation-time purge on another signed-in device; only one runtime cache is covered (no HTTP cache/ETag/CDN invalidation policy); already-open tab data is not scrubbed. Artifact cleanup is expiry-driven, not revocation-triggered, and #308 link revoke leaves the artifact file on disk until expiry. The flag-OFF Passport ps-04 work (#310 `5c3443b9`, clinic `main`) bumps a consent epoch and wipes a Passport export bundle on `withdrawAll`, but has no concrete cache-drop test and is patient-consent scope on a flag-OFF feature, not general user revocation across caches. Partial only. |

**Also judged (unchanged):** **S22-R037** search — no merged test that search results/suggestions/counts shrink after revocation; **S22-R038** reports — reports tests cover branch scope and export authorization/audit, plus the flag-OFF Passport report/export consent channel, not removal/re-check of an already-accessible report after user revocation. Both remain `NOT_STARTED`.

**Manifest/snapshot integrity:** `CLOSURE32_MANIFEST.json` and the `manifest/rows-*.json` fragments remain deep-equal (section rows 1,716 + S00 385 = 2,101); manifest sha256 remains `fca297b7…0cf22d`; acceptance snapshot and closure32 scorecard test are unchanged (same counts/IDs). `node --test platform/test/closure32-manifest-integrity.test.ts platform/test/closure32-scenario-catalog.test.ts platform/test/closure32-acceptance-scorecard.test.ts` → **32 pass / 0 fail**; `git diff --check` clean.

> The third-pass section above is retained as the round-61 historical record. R024 was subsequently advanced by the fourth evidence pass below; the manifest S22 section status remains `RUNNING` (18 of 55 rows MERGED).

## Fourth evidence pass — MERGED row (W157, 17 Dec 2026)

Fourth pass advances one S22 enforcement row — **S22-R024 Offboarding** — because the row's acceptance assertion is satisfied by merged code AND recorded tests. Test sources were read at the merged `kiorly-clinic` SHAs (main `c7edd81d`, #297 `7cc962ed`, #302 `f985fd40`) and in this workspace at HEAD `5b71326b`; the suites were not executed in this worktree and no hosted build was verified.

| Row | Title | Result | Merged evidence (code + recorded tests) | Merged via |
|---|---|---|---|---|
| S22-R024 | Offboarding | MERGED | Staff offboarding revokes access: the admin tenant-user deactivate/archive routes (`POST /admin/users/:userId/deactivate`, `DELETE /admin/users/:userId`) and HR employee deactivate/archive routes (`POST /hr/employees/:id/deactivate`, `DELETE /hr/employees/:id`) call the user-employee cascade — `User` marked `deactivatedAt` or `deletedAt`, every live `UserSession` revoked (refresh-token rotation refused), `PushSubscription` rows deleted, linked `Employee` deactivated/archived. `JwtStrategy.validate` refuses a deactivated or archived account (401) or a revoked `sid` session; password login refuses deactivated/archived accounts; Passport bearer auth refuses deactivated/deleted users and revoked sessions. Tests: clinic `apps/api/src/common/user-employee-cascade.deactivation.node.test.ts` (12 tests, fake Prisma tx — deactivate/archive/soft-delete sweep sessions + push, idempotent re-sweep, cross-tenant users untouched); clinic `apps/api/src/auth/kiorly-bearer.node.test.ts` ("a deactivated or deleted user is refused" + Passport bearer revocation); workspace `e2e/test/46-edge-tenant.e2e.ts` M2 (soft-deleted synthetic staff user locked out on the very next request with the SAME token — 401/403 — and login refused; restored user works again); workspace `e2e/test/21-staff-web-session-revocation.e2e.ts` (deactivating a synthetic Pharmacy/Lab staff member via `PATCH`/`PUT /staff/:id` `active:false` ends the Passport web session at once — `/auth/me` 401) | `kiorly-clinic` PR #297 `7cc962ed566b080a4e0bd13daa35d783e2b135d9` (expanding #296 `5e9dcc7c`; bearer refusal at #302 `f985fd40`) |

- **Scope of the advance:** merged code + recorded tests only. `testIds` on R024 lists the four test files; `evidenceUri` points to the in-tree merged-evidence record [`PROGRESS_LEDGER_2026-12-17.md`](PROGRESS_LEDGER_2026-12-17.md) because the `kiorly-clinic` test files live in the sibling repo and are not present in this workspace. No row is `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`; `deployedBuild` stays `""`.
- **Test-evidence caveat:** the clinic cascade suite is a fake-Prisma unit test and the clinic admin deactivate/archive endpoints have no single clinic e2e that calls the endpoint and then asserts a 401; the cascade unit tests prove sessions/push are revoked by that code, the refusal checks are in `jwt.strategy.ts` / `auth.service.ts` / `kiorly-bearer.service.ts`, and HTTP-level next-request denial is recorded by workspace e2e 46 M2 (soft-delete applied directly in the DB) and e2e 21 (Pharmacy/Lab staff deactivation through the API). Suites were read, not run here; not hosted-verified.
- **Still open on this row:** hosted/pilot verification and owner/security adjudication. Residuals: staff offboarding evidence only — tenant offboarding still records a schedule with no deletion executor and legal-hold/exported-copy gaps remain (`EX-05`, `EX-16`; D-55, D-95, D-96 OPEN), and already-issued export download tokens are not invalidated by user deactivation (`EX-03`).

**Manifest/snapshot integrity (fourth pass):** `CLOSURE32_MANIFEST.json` and the `manifest/rows-*.json` fragments are deep-equal (section rows 1,716 + S00 385 = 2,101); manifest sha256 is `3aba5b1910dcfdc0626126c2e8068a7e54367ae34724ba0cb2052b330df1f0f4`; the acceptance snapshot was regenerated with the same `generatedAt` (`2026-12-17T07:47:32.686Z`) at counts `MERGED` 18 / `NOT_STARTED` 2,083 (section rows `MERGED` 18 / `NOT_STARTED` 1,698; S22 `MERGED` 18 / `NOT_STARTED` 37). `node --test platform/test/closure32-manifest-integrity.test.ts platform/test/closure32-scenario-catalog.test.ts platform/test/closure32-acceptance-scorecard.test.ts` → **32 pass / 0 fail**; `git diff --check` clean.
