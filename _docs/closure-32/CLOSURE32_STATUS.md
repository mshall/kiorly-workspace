# KIORLY_CLOSURE_32 — status view (17 Dec 2026, second evidence pass)

- Section rows: **1716** (S01–S32, frozen) · cross-cutting **S00 rows: 385** · **total 2101**
- Kinds (sections): requirement 1197, scenario 255, metric 125, prohibition 102, contract 29, procedure 8
- Results: MERGED 17 | NOT_STARTED 2084 (S22: MERGED 17 / NOT_STARTED 38; the other 31 sections and S00 are NOT_STARTED)
- Prompt sha256 `fe0a494df3fd4d5e2f915d43f6728325d8aca1c8e198764341dd72c31e95f0b6` · manifest 2101 rows · revision 1 · frozen

> Authoring rows is NOT implementation. Seventeen S22 rows are now `MERGED`: the twelve documentation rows from the first evidence pass (current-state data-flow/permission matrix, export-control matrix and the two limits documents, workspace PRs #271 `e110bec9` and #279 `4d639cd4`) and five enforcement rows backed by merged code + recorded tests (S22-R013 session revocation, S22-R014 device revocation, S22-R015/R016/R017 scoped support access: reason / expiry / required approval). `MERGED` records merged documentation or merged code+test evidence only — no row is `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`, and the other 2,084 rows remain `NOT_STARTED`. Discovery baselines below supply current-behaviour pointers only.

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
| S22 | SECURITY, PRIVACY AND RECOVERY | 55 | MERGED 17 / NOT_STARTED 38 |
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
| **Total** | | **2101** | **MERGED 17 / NOT_STARTED 2084** |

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

> The first-pass section above is retained as the round-58 historical record. R013–R017 were subsequently advanced by the second evidence pass below; the manifest S22 section status remains `RUNNING` (17 of 55 rows MERGED).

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

