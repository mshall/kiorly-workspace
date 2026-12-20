# Wave 51 — D-55 targeted discovery: export/link revocation, watermarking, per-download auditing (W364, 20 Dec 2026)

- **Worker / worktree / branch:** W364 (zero-history swarm worker) · `/Users/shall/Documents/Peraonal/Work/_worktrees/kiorly-workspace/deepseek-d55-discovery` · `swarm/closure32-d55-discovery` · base workspace `origin/main` `fd881b19c6eb0933c942b593893918e7ae213adc`.
- **Directive:** D-55 (APPROVED_IMPLEMENTATION) — link revocation, watermarking where appropriate, per-download auditing; document that previously downloaded copies cannot always be remotely revoked.
- **Candidates read from `_docs/closure-32/CLOSURE32_MANIFEST.json` (all `NOT_STARTED`):** S22-R036, S22-R040, S22-R025, S22-R021 (section S22) and cross-section S16-R040, S28-R040, S12-R029.
- **Outcome:** **0 advances · 4 S22 negatives · 3 cross-section alsoChecked negatives.** `advances` is `[]`; no `sha`, `pr`, `testIds`, `deployedBuild` or `evidenceUri` is claimed for any row. All 7 stay `NOT_STARTED`.
- **Files written:** only `_docs/closure-32/discovery/wave51-d55.json` and this report. No manifest, status, ledger, scorecard, handoff, product or test file was edited; nothing pushed; Clinic/Marketplace clones were read only via `git show` / `git log` / `git grep` / `git merge-base` / `gh` list.

## 1. Row definitions read from the manifest (keys: `id, section, kind, title, requirement, predecessorIds, currentBehavior, persona, capability, channel, tenantMarket, risk, dependency, owner, repoPath, reproduction, acceptanceAssertion, testIds, evidenceUri, pr, sha, deployedBuild, rollback, result, nextAction`)

| Row | Title | Requirement | Acceptance assertion | Result |
|---|---|---|---|---|
| S22-R036 | Revocation across links | Verify revocation across links. | Previously issued links fail or require reauthorization after revocation, proven by test. | NOT_STARTED |
| S22-R040 | Revocation across thumbnails | Verify revocation across thumbnails. | Thumbnails previously accessible fail to load after revocation, proven by test. | NOT_STARTED |
| S22-R025 | Export controls | Enforce export controls. | Export is gated by permissions and controls; a test shows export denied for an unauthorized role and permitted export is audited. | NOT_STARTED |
| S22-R021 | Protected audit | Enforce protected audit. | Audit events are protected and append-only; a test shows tampering attempts fail and access to audit reads is restricted. | NOT_STARTED |
| S16-R040 | Verify images | Verify search, images, downloads and downstream services. | Medical images/media are served only under record-level consent, purpose and relationship checks; a denied identity cannot fetch the image. | NOT_STARTED |
| S28-R040 | Verify no future disclosure after revocation | Verify no future disclosure after revocation. | After consent revocation, no future disclosure occurs through API, notifications, sync, links or any other surface. | NOT_STARTED |
| S12-R029 | Prove approved export works without exposing another organization | Prove approved export and access history work without exposing another organization — approved export. | An approved synthetic export for provider A returns expected own records with a verifiable audit/hash and zero provider-B data. | NOT_STARTED |

## 2. Tips inspected and delta since wave 49

| Repo | `origin/main` inspected | What changed since the wave-49 S22 pass |
|---|---|---|
| Workspace | `fd881b19c6eb0933c942b593893918e7ae213adc` | closure32 docs/ledger, separation-product addenda, wave-50 discovery; no product source. |
| Clinic (`mshall/kiorly-clinic`) | `6562f5bb76be84e2bbd89326e2ae186a40106158` (docs/mailbox tip) | New non-doc commits since wave-49 tip `cca337fa`: **D-15 M1–M16 data-use matrix `f6e28791` (#363)** plus import-path fixes `ef0fd4e8`, `2b21182c`, `40186b0c`; flags LKG cache `10bfc278` (#366), Passport sign-in `844550a4` (#367), launch gates `f74f36e5` (#374), demo/CI fixes `b95d12ec`, `907fedf5`, `050ab331`, data-split boundary fix `54f6892f` (#375). D-15's live wiring is only `patients/acquisition-invite.controller.ts:45` (`git grep decideDataUse|assertDataUseAllowed` finds no export/image/link caller). Only change under `apps/api/src/{exports,audit,reports}` since wave 49 is the reports import-path fix `40186b0c`. |
| Marketplace (`mshall/kiorly-marketplace`) | `8cc80bbc3089d99bcc642221540a56909b33118c` | New merges after wave-49 tip `31b3c9e6`: V6-E/F/G/I/L provider-site adapters (#408 `521ad811`, #410 `02dc3ce3`, #411 `08251676`, #413 `e87f931d`, #412 `9d0686a3`), ops MFA step-up (#415 `4ab27b4d`), alt-factor flags (#422), service ports (#420/#424), boundary docs/lint (#418 `fab49ffe`), CI (#419 `973f49a4`), data-split #421 `8cc80bbc`, naming fix #433 `5cde75af`. None adds export revocation, watermarking, thumbnail handling or protected audit. #410 is service-only, flags OFF, and report-only sharing never includes images. Open PRs (#414–#432) are booking gate, dental, data-split, ports, CI, runtime — no D-55 implementation. |

`gh pr list --state merged` confirmed these tips are the latest merged state; `git merge-base --is-ancestor` confirmed every cited feature commit is on the respective `origin/main`.

## 3. Adjudication

### 3.1 S22-R036 Revocation across links — NEGATIVE

Merged at current tips:
- **SC-05 export link revoke (D-95 / EX-03, clinic `710ba0b8`, `af3de984`)**: `TenantExportService.revokeDownloadLink` clears `downloadTokenHash`, so the previously issued link returns 404 immediately while artifact/status/rowCounts stay; writes `tenant_export.link_revoked`; non-owners 403; repeated revoke idempotent. Tests: `apps/api/src/exports/tenant-export-revoke.integration.test.ts` and `tenant-export-integrity.node.test.ts:397+`.
- **Passport consent revoke (clinic)**: revocation stops every evaluated channel/surface; `apps/api/src/passport-consent/passport-consent.integration.test.ts:74-118` (IMAGE included at `:389`).
- **Marketplace wallet share links (D-69, PR #399 `978e3715`)**: withdrawing `LAB_RESULTS` opt-in ends existing share links with uniform 404; `DELETE me/wallet/shares/:id` revokes; `apps/api/test/diagnostics-wallet.int.spec.ts:150-200`; `apps/api/src/diagnostics/wallet-share.ts`.
- **Radiology provider-site report share (#410 `02dc3ce3`)**: `SHARE_REPORT`/`REVOKE_SHARE` revoke returns `SHARE_REVOKED` (flags OFF, service-only, report-only, never images).

Why still negative: there is no common link-revocation matrix. `ORG_SQL/ORG_DOCUMENTS/ORG_FULL/ORG_IMPORT` links are outside `POST /exports/:id/revoke` (404 and the token keeps working — `tenant-export-revoke.integration.test.ts:159-170`; `org-backup.service.ts` has no revoke path). SC-05 and org-backup tokens are 72 h reusable bearer capabilities, not bound to a user or session (`tenant-export.service.ts:20,160-170`; `org-backup.service.ts:29,299-305`; both download endpoints are token-only, no JWT). No test shows an issued export link failing after user/session/password/role revocation. Telehealth, registration/invitation and referral link types have no shared revocation test set. This matches wave-49 residual and D-55 task 1.

### 3.2 S22-R040 Revocation across thumbnails — NEGATIVE

Merged: clinic image processing generates small/large WebP thumbnails (`apps/api/src/storage/processing/image-processor.ts:23,285-302`; `document-processing.service.ts:147-150,214-215` write `<path>-t256.webp` / `<path>-t1024.webp`, stored as `thumbSmallRelativePath`/`thumbLargeRelativePath`), deleted with the parent record (`patients.service.ts:996-1000`; `operations.service.ts:1538`). `passport-consent` IMAGE-channel tests cover consent-gated vault previews.

Why still negative: thumbnails exist only as stored derivatives. No thumbnail-serving API route or UI field was found (patient `mapDoc` `patients.service.ts:145-168` does not expose thumb paths; `git grep thumb apps/web/src` returns no thumbnail usage; marketplace has no thumbnail references). Passport Vault preview is not a thumbnail pipeline. No test proves that a previously accessible thumbnail fails to load after revocation.

### 3.3 S22-R025 Export controls — NEGATIVE

Merged: D-51 export-control register for 7 surfaces plus RP-02 field-level authorization, default-deny principal/format and audit metadata (`75a0f5d5`; `apps/api/src/reports/export-control-matrix.ts`, `export-control-matrix.node.test.ts`, `rp02-report-export-field-auth.node.test.ts`, `rp02-report-export.integration.test.ts`); SC-05 owner-only gate (`EXPORT_OWNER_ONLY`), per-download `tenant_export.downloaded` audit and link revoke (`tenant-export.service.ts:35-48,133-196`; `sc05-tenant-export.node.test.ts`, `sc05-tenant-export.integration.test.ts`, `tenant-export-revoke.integration.test.ts`, `tenant-export-integrity.integration.test.ts`); org-backup `org.export.downloaded` per download (`org-backup.service.ts:287,320`); EX-09 expired-artifact cleanup (`export-artifact-cleanup.service.ts`, tests under `export-artifact-cleanup.node.test.ts`).

Why still negative (EX register residuals): the register is descriptive for the six non-RP-02 surfaces; `AuditService.record` still catches every error and only warns (`apps/api/src/audit/audit.service.ts:315-349`, warn at `347-348`), so export audit is fail-open (EX-07); no consent/purpose/legal-hold gate on any export path (EX-10; `tenant-export.service.ts` legalHold only schedules offboarding; D-15 `f6e28791` is wired only to acquisition invites); SC-05/ORG tokens are 72 h reusable bearer links not session-bound and ORG_* is outside revoke (EX-03/EX-15/D-95/D-96); no export watermark (`git grep -i watermark` finds only `highWaterMark` in `org-backup-stream.ts:28`, a calendar watermark and a brand backdrop); no deletion executor (EX-05); EX-12/EX-17 open. No D-55/D-51 watermark or per-download-audit change has merged beyond the above.

### 3.4 S22-R021 Protected audit — NEGATIVE

Merged: E48 tamper evidence — hash chain (`apps/api/src/audit/audit-integrity.ts`), read-only `compute`/`verify` with `TAMPERING_SUSPECTED` verdict and admin-only `audit_integrity.verify` capability (`audit-integrity.service.ts`, `audit-integrity.controller.ts`, 404 unless `AUDIT_INTEGRITY_ENABLED=true`), daily external digest store and job (`audit-digest.service.ts`, file/S3 adapters). Tests: `e48-audit-integrity.node.test.ts` (changed/deleted/back-dated detection), `e48-audit-integrity.integration.test.ts` (detects edited/deleted/back-dated rows; off by default; own-org admins only; verify is read-only), `e48-audit-digest.integration.test.ts` (write-once digest store, tampered row detected).

Why still negative: this is after-the-fact tamper **detection**, not protected append-only events. `audit_logs` remain ordinary mutable rows; no enforcement or test shows a tampering attempt failing (the tests assert tampering is detected; the "read-only" test only covers the verify call). `AuditService.record` remains fail-open (`audit.service.ts:315-349`). `export-artifact-cleanup.node.test.ts:406` explicitly still clears the DB row when the audit write fails and reports `auditFailures`. Audit-read restriction exists for `admin/audit-logs` (`admin.controller.ts:70,77`) and audit integrity (admin only), but the acceptance's tamper-attempt-fails/append-only test and full restricted audit-read proof are absent.

### 3.5 S16-R040 Verify images — NEGATIVE (alsoChecked)

Merged: Passport consent engine is deny-by-default across channels `API, IMAGE, JOB, EXPORT, CHALLENGE` (`apps/api/src/passport-consent/consent-engine.core.ts`); `passport-vault.service.ts:122-127` `staffRead` enforces consent for resource `VAULT_ITEM:<id>` with channel `IMAGE`; `passport-consent.integration.test.ts:74-118,389` shows revoke stops every channel including IMAGE. Marketplace radiology adapter (`02dc3ce3`, #410) only hands off a 15-min opaque viewer URL to the radiology product and shares reports only (never images); service-only, flags OFF.

Why negative: clinic clinical comparison photos (`GET /patients/:id/clinical-photos/:photoId/file`, `patients.controller.ts:462-478` → `getClinicalPhotoMeta`) gate only on patient visibility/tenant-branch scope and write a `VIEW_CLINICAL_PHOTO` audit; there is no record-level consent/purpose/relationship check (`clinical-photo-audit.integration.test.ts`). Patient/encounter/operation document streams are scope-gated only. D-15 data-use matrix wiring is limited to `patients/acquisition-invite.controller.ts:45`. No test shows a denied identity failing to fetch a clinic clinical image under record-level consent/purpose checks.

### 3.6 S28-R040 Verify no future disclosure after revocation — NEGATIVE (alsoChecked)

Merged pieces: clinic D-47 revoking `SHARE_WITH_OTHER_CLINICS` cancels queued outbox claims for that patient and publishes revocation; wired-scope revoked claims are cancelled (`apps/api/src/compliance/d47-record-share-default-deny.integration.test.ts:98,116`); D-69 wallet share links 404 after `LAB_RESULTS` withdrawal (`apps/api/test/diagnostics-wallet.int.spec.ts:150-180`); clinic Passport consent revoke stops evaluated channels and wipes an export bundle (`passport-consent.integration.test.ts:74,444`); radiology report-share revoke follows revisions but is report-only, service-only, flags OFF.

Why negative: no all-surface negative test proves no future disclosure through API, notifications, sync, links or any other surface after referral consent revocation. The D-47 outbox is not user notifications; push subscriptions survive a single-session revoke (wave-49 finding); no referral-consent revocation matrix across notifications, sync, API and links is merged.

### 3.7 S12-R029 Prove approved export works without exposing another organization — NEGATIVE (alsoChecked)

Merged: SC-05 tenant export is tenant-scoped on every query and `apps/api/src/exports/tenant-export-integrity.node.test.ts:136-181` asserts rows of another tenant are never exported (plus full pagination); audit rows `tenant.export.ready` and per-download `tenant_export.downloaded`; org-backup per-download audit; token family isolation (`tenant-export-integrity.integration.test.ts:145-158`).

Why negative: no verifiable content digest/hash binds the exported artifact to expected own records. Only `sha256(downloadToken)` is stored (`tenant-export.service.ts:289-291`); audit metadata carries job/tenant/actor/scope/patientId but no artifact digest. `sc05-tenant-export.integration.test.ts` asserts only READY + a string token on an existing tenant, with no two-organization synthetic fixture and no hash verification; export audit is fail-open (`audit.service.ts:315-349`). No approved provider-A vs provider-B export test with a content hash exists.

## 4. Residual next actions

1. **S22-R036:** bind download tokens to user/session with short expiry, make ORG_* links revocable through the same API, and add a common link-revocation matrix (share, referral, telehealth, registration/invitation, export/download, ORG tokens) proving previously issued links fail or re-authorise after revocation.
2. **S22-R025 / S22-R021:** fail-closed export audit, consent/purpose/legal-hold gate, append-only/immutable audit or rejected-tamper test with restricted audit reads, artifact watermark where appropriate, deletion executor.
3. **S22-R040 / S16-R040 / S28-R040 / S12-R029:** thumbnail fetch-after-revoke test against the real derivative-serving path; record-level consent/purpose checks on clinical photos and document media; all-surface referral post-revocation negative test; artifact digest signed/stored and a two-organization export test.

## 5. Verification and scope

- `advances` = `[]`; `negatives` = 4 ids (`S22-R036, S22-R040, S22-R025, S22-R021`); `alsoChecked` = 3 ids (`S16-R040, S28-R040, S12-R029`), all `verdict: "negative"`; no overlap, no duplicates.
- `node --test platform/test/closure32-manifest-integrity.test.ts` and `git diff --check` were run in this worktree after writing; manifest untouched (all 7 rows still `NOT_STARTED`).
- No sibling-repo test suite was executed here; tests named are read from merged tip sources. No hosted TEST/production access, no flag change, no push/PR/merge.

**Reporter:** W364, wave 51 D-55 targeted discovery, 20 Dec 2026.
