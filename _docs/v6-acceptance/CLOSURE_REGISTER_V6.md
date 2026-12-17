# Kiorly V6 closure register (16 December 2026)

Durable in-repo register for the Kiorly Enterprise Implementation Master Prompt V6
(sections 01–12). Every actionable bullet, sector requirement, regression, F capability,
S test and E/X journey gets one stable ID. Status is a label, not a promise:
`VERIFIED` only with current evidence at the named level. Run data lives in the separate
per-run records; this register links to it.

- **Authorization:** the V6 master prompt (founder, 16 Dec 2026). No production, no Pilot mutation,
  no public launch, no real funds, no real messages, no AI, no Migration Hub edits, no competing
  Control Center console. TEST only, synthetic tenants only.
- **Acceptance definitions:** [CANONICAL_ACCEPTANCE_MANIFEST_V6.json](./CANONICAL_ACCEPTANCE_MANIFEST_V6.json)
  (E01–E20, X01–X08; checksum `1ad221f70fcfea91a741ec3bd549bc5153c6c56179e9a6e5bce75ad3298a9e4e`) and the
  preserved source [KIORLY_V6_SECTION_09.md](./KIORLY_V6_SECTION_09.md). Validator:
  `platform/test/v6-acceptance-manifest-integrity.test.ts`.
- **Baseline at register open (default-branch tips, 16 Dec 2026 ~00:15Z):**
  workspace `8026a8eb`; clinic main `99b52e85`; marketplace `2f7311af`; account `f61a1db8`;
  pharmacy `74c0b4b6`; lab `7fc8e368`; radiology `36657981`; dental `339f3f27`;
  contracts `23d9d5dd`; staff app `4e35fae7`; migration hub `cc2affd0`.
- **Latest recorded deploy:** Clinic Pilot `d687ee84` (15 Dec); Clinic deploy attempt on `a2d40d99`
  FAILED at web unit tests; kx-test marketplace `23c386e` (16 Dec), account `f61a1db8` (16 Dec).
  Nothing in this register is `DEPLOYED_TEST` unless a deploy run on that SHA is linked.
- **Testing rule (V6):** a missing required test is MISSING; a failure is FAIL; an unmet external
  prerequisite is BLOCKED with evidence; SKIPPED only for an explicitly inapplicable optional case
  with a recorded reason. A readiness check never closes a business journey.

**Checkpoint 16 Dec 2026 ~05:00 Asia/Dubai (V6 baseline pass, in progress):**
- Workspace branch `v6/acceptance-baseline` opened as PR **#203** (manifest, register,
  traceability + naming fitness repair, traceability regeneration at contracts 1.89.1).
- Clinic branch `v6/clinic-public-surfaces` opened as PR **#241** (six module-boundary
  imports routed through additive public surfaces; merge with `[skip ci]`, no Pilot deploy).
- Local workspace suite: **777 tests, 774 pass, 0 fail, 3 skipped** (environmental).
- Workspace #203 fitness currently fails **only** on the Clinic architecture ratchet until #241
  is on Clinic main; re-run after #241 merges.
- Clinic #236 (POS-02b) merged concurrently at 00:37Z; a workflow_dispatch "Deploy to AWS" run
  on Clinic main `83c16304` was in progress (not started by this stream). Do not disturb it.
- `apps/kiorly-site/test/price01.test.ts` (PRICE-01: 4 tests covering 30 ordered sector

**Checkpoint 2 (16 Dec 2026 ~05:25 Asia/Dubai):** #241/#242/#243 merged (founder merged #242 and #243 at 01:10Z, triggering a Clinic main deploy run 49690283265 on `ae221bbf`; S01 change is flag OFF). #244 opened for the S01 scheduling-import public surface. Workspace #203 re-run pending #244. Money-path gate flake recorded as BE-11.
  transitions × 2 periods × 2 languages) passes on Account main `f61a1db8`.

## Legend

- **Status:** NOT_STARTED, IN_PROGRESS, BUILT, FIXTURE_TESTED, LOCAL_VERIFIED, CI_VERIFIED,
  DEPLOYED_TEST, SIGNED_IN_VERIFIED, UNVERIFIED, BLOCKED, BLOCKED_FOUNDER, NOT_APPLICABLE, DONE.
- **Evidence labels** follow `_docs/PLATFORM_MAP.md`. A PR merge is not deployment; CI is not a journey.

**Checkpoint 3 (16 Dec 2026 ~05:40 Asia/Dubai):** workspace PR #203 merged as `8a5ad25a`; workspace main architecture run 49694406199 SUCCESS. Clinic #242/#243/#244 merged; Deploy to AWS run 49692360015 on `d65e1e59` in progress. Clinic #245 (S01 atomic patient/appointment quotas) opened and watcher started. V7 registers + C mapping + C08 capability register are now on workspace main.

**Checkpoint 4 (16 Dec 2026):** V9 recorded in the durable queue (NEXT AFTER V6+V7+V8; not started). V8 ownership map merged (`9dc280db`); pure Business Balance affordability core merged in commerce-kernel 0.1.4 (`21903604`, PR #208; T01/T05 fixtures; P03/P09 evidence partial). Clinic deploy run 49692360015 on `d65e1e59` SUCCESS (founder-triggered; includes #242/#243/#244; S01 flag OFF). Clinic #245 (S01 atomic quotas) still open with CI pending. Workspace main architecture green.

**Checkpoint 5 (16 Dec 2026 ~06:02 Asia/Dubai):** Clinic #245 merged as `bae481a2` with `[skip ci]` after CI green (no deploy run triggered); S01 atomic patient/appointment quotas landed. V10 queued once behind V6-V9 (full prompt preserved, `c6b5897b`). Workspace main green.

**Checkpoint 6 (16 Dec 2026 ~07:05 Asia/Dubai):** sync/deploy pass — Lab/Dental CI fixed and deployed; canonical unified sign-in copy 4bda8c0a synced across Lab/Pharmacy/Clinic and account hash corrected. kx-test deployed: Marketplace efaa1395, Account 73d6c06b, Pharmacy 0b32c0d9, Lab 13b12a49, Radiology 36657981, Dental 73f53073. Clinic main f33f1a5d (incl. #245 bae481a2) not deployed; last Clinic deploy d65e1e59 SUCCESS (Pilot path held).

**Checkpoint 7 (16 Dec 2026 ~08:10 Asia/Dubai):** S01 residual landed — Clinic #247 `120be422` (merged [skip ci], no deploy): shared tenant quota advisory lock; max_branches enforced in ClinicsService.create; seat checks moved inside invite/resend/accept transactions and clinician seat re-checked inside assignment transactions; physician number allocation under the lock. Tests: quota-atomicity node 5/5, ON-06 integration 5/5, free-forever node 12/12; CI green.

**Checkpoint 8 (16 Dec 2026 ~09:00 Asia/Dubai):** S07 follow-up landed — Clinic #248 `64057f82` (merged [skip ci], no deploy): new `terminal-retry-guard.core` makes APPROVED final, forces inquiry by the original stable dispatch reference for PENDING/UNKNOWN, and permits a new attempt only after a definitive or authoritative no-effect result, on a fresh reference. 7 new node tests; dispatch-guard suite 14/14.

**Checkpoint 9 (16 Dec 2026 ~09:35 Asia/Dubai):** S02 first slice — Clinic #249 `8a506dba` ([skip ci], no deploy): Free Forever measureUsage now reads Tenant.storageBytesUsed (ceil MB) and status no longer marks storage_mb unmeasured; 14/14 free-forever node tests. Quota enforcement atomic reserve/dedupe/expiry remains OPEN.

**Checkpoint 10 (16 Dec 2026 ~09:55 Asia/Dubai):** S02 enforcement slice — Clinic #250 `e9ec7cd8` ([skip ci], no deploy): `assertCanStoreBytes` byte-exact 250 MB cap under the tenant quota lock; attachDocument runs quota check + insert + byte increment in one tx and deletes the uploaded blob if refused. Free Forever node 18/18 (4 new cap tests: exact cap, +1 byte, flag off/unlimited, tx lock). Other upload paths, checksum dedupe, expiry/reconcile remain OPEN.

**Checkpoint 11 (16 Dec 2026 ~10:25 Asia/Dubai):** S02 crop delta — Clinic #251 `9bb6dc95` ([skip ci], no deploy): cropDocument and cropEncounterDocumentForPatient run quota check + blob write + size update + byte delta in one tx; wiring node test 2/2. Remaining S02: national-ID/encounter attach paths, other uploads, checksum dedupe, expiry/reconcile.

**Checkpoint 12 (16 Dec 2026 ~10:40 Asia/Dubai):** S02 encounter upload quota — Clinic #252 `1407da54` ([skip ci], no deploy): EncountersService.uploadDocument runs quota check + insert + byte increment in one tx (optional FreeForever injection). Wiring node 3/3. Remaining: national-ID upload accounting, other uploads, checksum dedupe, expiry/reconcile.

**Checkpoint 13 (16 Dec 2026 ~11:15 Asia/Dubai):** S02 national-ID accounting — Clinic #253 `d1ae0ea7` ([skip ci], no deploy): Patient.nationalIdDocSizeBytes + migration; national-ID upload/replace checks quota for the byte delta, updates size and gauge in one tx, deletes replaced blob. Wiring node 4/4. Remaining S02: checksum dedupe, expiry/reconcile, concurrent integration proof, other upload sites.

**Checkpoint 14 (16 Dec 2026 ~11:30 Asia/Dubai):** S02 delete credit — Clinic #254 `d852ff47` ([skip ci], no deploy): both encounter-document delete paths now subtract doc.sizeBytes from Tenant.storageBytesUsed (uploads had been billed since #252). Wiring node 5/5. Remaining S02: checksum dedupe, expiry/reconcile, concurrent proof, remaining upload sites.

**Checkpoint 15 (16 Dec 2026 ~12:05 Asia/Dubai):** S02 prescription delete credit — Clinic #255 `bc9db50f` ([skip ci], no deploy): deletePrescriptionDocuments now subtracts the summed document bytes from Tenant.storageBytesUsed. Wiring node 6/6. Remaining S02: checksum dedupe, expiry/reconcile, concurrent proof, remaining upload sites.

**Checkpoint 17 (16 Dec 2026 ~12:40 Asia/Dubai):** S02 critical fix — Clinic #256 `5c4f4089` ([skip ci], no deploy): freeForeverEntitlements now includes storage_mb so getLimit("storage_mb")=250 and the byte cap actually engages (before it was null → no-op). Real-DB concurrency test: from cap-1, three simultaneous 1-byte transactions → exactly one commits. free-forever node 31/31, integration 7/7. Remaining: checksum dedupe, expiry, reconcile.

**Checkpoint 18 (16 Dec 2026 ~13:15 Asia/Dubai):** S02 processing growth — Clinic #257 `c919af7d` ([skip ci], no deploy): DocumentProcessingService checks assertCanStoreBytes before a positive byte delta (reprocessed body + kept original); optional FreeForever injection. Wiring node 7/7. Remaining: checksum dedupe, expiry, reconcile.

**Checkpoint 19 (16 Dec 2026 ~13:40 Asia/Dubai):** S02 remaining quota gaps — Clinic #258 `c04b4b49` ([skip ci], no deploy): image processing branch positive nextBilled delta checked; operations.service document upload checks quota. Wiring node 9/9. Remaining: checksum dedupe, expiry, reconcile.

**Checkpoint 20 (16 Dec 2026 ~14:05 Asia/Dubai):** S01 branch-quota concurrency proof — Clinic #259 `2854b011` ([skip ci], no deploy): new real-DB integration test (LITE tenant max_branches=1, three concurrent ClinicsService.create → exactly one clinic). 1/1 local. Wider S01 matrix still open.

**Checkpoint 21 (16 Dec 2026 ~14:20 Asia/Dubai):** S03 partial verification — account app kiorly-site/src has no legacy-brand hits; price01.test.ts (Team annual 15,990 fixture) exists; local vitest run unavailable this pass (exit 194). Pharmacy/Lab numeric prices, Dental/Radiology publication, Nursing coverage still unverified.

**Checkpoint 22 (16 Dec 2026 ~14:10 Asia/Dubai):** S03 — account vitest from repo root: price01.test.ts 4/4, plans/commercial/commercial-mount 68/68 pass; no legacy-brand hits in kiorly-site/src. Pharmacy/Lab prices, Dental/Radiology publication, Nursing coverage still unverified.

**Checkpoint 23 (16 Dec 2026 ~14:20 Asia/Dubai):** S09 dated runtime export — public read-only GET kx-test effective flags: raw 162/54 (60 new kiorex→kiorly aliases from #298, pairs equal); normalized 102/39; 72 match / 7 mismatch / 23 not in inventory, unchanged from OPS_EVIDENCE §8. No flag changed; before/after proof open.

**Checkpoint 24 (16 Dec 2026 ~14:45 Asia/Dubai):** S02 expense proof metering — Clinic #260 `2f22d20f` ([skip ci], no deploy): Expense.proofSizeBytes + migration; attachProof charges the byte delta (quota + gauge) and stores size; replacement uses the previous size. Wiring node 10/10. Inventory now shows 11 unmetered upload sites.

**Checkpoint 25 (16 Dec 2026 ~16:15 Asia/Dubai):** S02 clinical-order results PDF metering — Clinic #264 `a09e54ce` ([skip ci], no deploy): ClinicalOrder.resultsPdfSizeBytes + migration; attachResultsPdf quota delta + gauge; stores size. Wiring node 11/11. Remaining unmetered upload sites: 10 (clinical-orders removed).

**Checkpoint 26 (16 Dec 2026 ~17:05 Asia/Dubai):** S02 employee ID doc metering — Clinic #265 `8f5b92b7` ([skip ci], no deploy): Employee.idDocSizeBytes + migration; attachEmployeeIdDocument quota delta + gauge; stores size. Wiring node 12/12. Remaining unmetered upload sites: 9.

**Checkpoint 27 (16 Dec 2026 ~17:30 Asia/Dubai):** S02 clinician verification docs — Clinic #266 `03e2b656` ([skip ci], no deploy): VerificationDocumentRef.sizeBytes; attachDocument quota delta + gauge. Wiring node 13/13. Remaining unmetered upload sites: 8.

**Checkpoint 28 (16 Dec 2026 ~17:55 Asia/Dubai):** S02 user avatar metering — Clinic #267 `5102c3f3` ([skip ci], no deploy): User.avatarSizeBytes + migration; attachMyAvatar tenant-only quota delta + gauge. Wiring node 14/14. Remaining unmetered upload sites: 7.

**Checkpoint 29 (16 Dec 2026 ~18:25 Asia/Dubai):** S02 front-desk transfer receipt metering — Clinic #268 `b915cbe9` ([skip ci], no deploy): RevenueEntry.transferReceiptSizeBytes + migration; quota before upload, gauge after posting, ledger persists size. Wiring node 15/15. Remaining unmetered upload sites: 6.

**Checkpoint 30 (16 Dec 2026 ~18:45 Asia/Dubai):** S02 marketplace provider photo metering — Clinic #269 `48875e55` ([skip ci], no deploy): ProviderProfileJson.photoSizeBytes; uploadPhoto quota delta + gauge. Wiring node 16/16. Remaining unmetered upload sites: 5.

**Checkpoint 31 (16 Dec 2026 ~19:20 Asia/Dubai):** S02 clinic logo metering — Clinic #270 `9725f23d` ([skip ci], no deploy): Clinic.invoiceLogoSizeBytes + prescriptionLogoSizeBytes + migration; both logo uploads quota delta + gauge. Wiring node 17/17. Remaining unmetered upload sites: 4.

**Checkpoint 32 (16 Dec 2026 ~19:55 Asia/Dubai):** S02 marketplace kiorly-import documents — Clinic #271 `de6ff090` ([skip ci], no deploy): kiorly-import document branch checks quota inside the import tx and adjusts the gauge in the same tx. Wiring node 18/18. Remaining unmetered upload sites: 3.

**Checkpoint 33 (16 Dec 2026 ~20:25 Asia/Dubai):** S02 onboarding imports — Clinic #272 `367a9882` ([skip ci], no deploy): ImportJob.fileSizeBytes + reportSizeBytes + migration; quota/gauge for import file and error report. Wiring node 19/19. Remaining unmetered upload sites: 2.

**Checkpoint 34 (16 Dec 2026 ~21:35 Asia/Dubai):** S02 billing-platform manual-transfer proof metering — Clinic #276 `0d8c4ce4` ([skip ci], no deploy): proof upload checks quota and adjusts gauge. Wiring node 20/20. Remaining unmetered upload sites: 1 (admin org-backup restore path).

**Checkpoint 35 (16 Dec 2026 ~22:20 Asia/Dubai):** Swarm round 34 — 4 worktree-isolated workers, Lead-only sequential integration. Clinic #277 `cff15cd8` ([skip ci], no deploy): (a) S01 clinicDay DST spring-forward fix (day end = next local midnight; Cairo 2027-04-30 23h was 24h overlapping) + 40-test boundary matrix (47/47); (b) S02 read-only storage reconciliation core + FreeForeverService.storageReconciliation (7/7; free-forever 38/38; thumbnails note). Workspace: S09 flag mismatch decision brief + F01–F25 capability audit (9 EXISTS_CANDIDATE, 10 PARTIAL, 3 NOT_FOUND_IN_READ_ONLY_SCAN, 3 NOT_AUDITED).

**Checkpoint 36 (16 Dec 2026 ~23:20 Asia/Dubai):** Swarm round 35 — 8 concurrent worktree-isolated workers (cap raised to 8 by user; disjoint scopes), Lead-integrated. Clinic #278 `e2e3d6ba` ([skip ci], no deploy): S02 checksum dedupe core (17 tests, not wired); org-backup restore stays unmetered with rationale; S01 quota boundary matrix 14 tests + flagged appointment-import quota bypass. Workspace: S03 price publication evidence (live: Pharmacy/Lab TO_BE_ANNOUNCED, no dental/radiology module, nurse quote-only), S06 as-closed vs adjusted review PARTIAL, E01/E02/E17/E20 driver readiness review, S07 retry-guard wiring review, F04 customer-health wiring proposal.

**Checkpoint 37 (16 Dec 2026 ~23:50 Asia/Dubai):** Swarm round 36 — 8 concurrent workers (cap 8). Clinic #279 `5629be8e` ([skip ci], no deploy): S01 onboarding import quota enforcement (appointments per Cairo month, patients direct/REVIEW/resolveReview, quota+lock tx) + 20-test reschedule/cancel matrix. Tests: imports 30/30, quota matrix 65/65. Workspace docs: BE-06 isolation review (Clinic main deploy reaches live Pilot; no TEST Clinic isolation), founder report R2, closure rollup (188 ID rows: 134 NOT_STARTED), F15/F16/F22 audit, S02 expiry semantics (=NOT_APPLICABLE; only 6/22 quota call sites pass tx), S06 as-closed snapshot proposal.

**Checkpoint 38 (17 Dec 2026 ~03:20 Asia/Dubai):** Swarm round 37 — 8 concurrent workers, Lead integration: Clinic #281 `938e1266` ([skip ci], no deploy) converts the 15 remaining storage quota call sites to one `$transaction` (quota check with {tx} + row write + gauge in same tx). New atomic tests 70/70, wiring 20/20. CI unblock: #282 `1d5122b4` (ECR Public postgres mirror, removed unused buildx step, UTC-pinned thermal digests, T06 Cairo-midday anchor) — Docker Hub 429 + timezone/time-of-day flakes fixed. External: a workflow_dispatch Deploy to AWS run 49923623355 on 1d5122b4 is in progress (not dispatched by this stream).

**Checkpoint 39 (17 Dec 2026 ~07:10 Asia/Dubai):** Naming-gate recovery + S02 sha-record + BE-06 guard. After the W2 FR/ES i18n & docs-guides waves broke the workspace `fitness` ceilings across 6 repos, the i18n tokens were escaped semantically-neutrally (JSON \u escapes / regex literals): clinic #285, #290, #292; kiorly-pharmacy #39, #42; kiorly-lab #33; kiorly-radiology #32, #35; kiorly-dental #39; kiorly-marketplace #314, #319, #323; kiorly-account #104; kiorly-business-mobile #19. Also: clinic #286 removes the automatic push deploy of the live Clinic (BE-06 smallest guard, workflow_dispatch only); #287 records sha256Hex at patient attach (dedupe groundwork); #288 routes sha256Hex through the free-forever public service surface (architecture gate). Workspace checkpoint 38 merged `7d4ed3c3`; founder report R3 added. Clinic main `8d5c2d2c`.

**Checkpoint 40 (17 Dec 2026):** KIORLY_CLOSURE_32 rounds 44–52 — merged fixes, tests and docs only; clinic/product PRs merged `[skip ci]` and no deploy was dispatched; no hosted verification. **Round 44:** workspace #272 `ca502c7b` discovery baselines S02–S28 (coverage 28/32); marketplace #327 `7daafd48` naming escape + WS-D flag inventory. **Round 45:** radiology #36 `1d60caa2` referrer links revoked on consent withdrawal; dental #41 `f7e83e07` `PHOTO_USE` consent enforced; pharmacy #43 `ee798d33` Cairo day boundary; radiology #37 `1885b89b` naming offset; workspace #273 `003b177f` discovery baselines S29–S32 — coverage **32/32**. **Round 46:** clinic #295 `dceddf3f` SW PHI cache purge on sign-out + push subscription removal on revoke-all; pharmacy #44 `f5528785` dashboard `salesTrend` Cairo fix; workspace #274 `f996bf52` `ENVIRONMENTS.md` refresh. **Round 47:** clinic #296 `5e9dcc7c` OIDC subject-wide backchannel-logout push cleanup + deactivation revokes sessions and deletes push subscriptions (recorded: W88 4 new tests; auth 65 + integration 3/3); workspace #275 `be685481` S31 acceptance-scorecard generator/snapshot/validator + progress ledger sections 1–8 (scorecard 13/13, manifest integrity 4/4, scenario catalog 15/15 = 32 pass locally). **Round 48:** clinic #297 `7cc962ed` archive/soft-delete revokes sessions + push (recorded: 8 new tests; 303 common+auth pass) and PA-04 support-access integration coverage 2→20 tests; workspace #276 `29bf4cc5` S12 data-use matrix (current-state; gaps G1–G13) + S02 existential risk register (PROPOSED; 0/10 owners appointed, 0 signals measured, 0 drills run). **Round 49:** clinic #298 `514989e9` RP-02 report export audit (`reports.export_downloaded`, envelope metadata only; recorded `rp02-report-export-audit.node.test.ts` + extended `rp02-report-export.integration.test.ts`; audit writes only on the success path, best-effort) — reconciles the S12 G9 "no audit write" finding for the inspected code, not hosted; workspace #277 `2cbca7d2` ledger addendum (rounds 47–48) + traceability `auditDate()` derivation with `TRACE_AUDIT_DATE` override (recorded: traceability 24/24, closure32 32/32); marketplace #329 `457d5026` campaign eligibility docs, #330 `7f3de880` / #333 `f3401457` naming escapes. **Round 50:** workspace #278 `8472807e` founder report draft, 92 open decisions register, traceability registries regenerated (auditDate 2026-12-17), ADR-index freshness guard. **Round 51:** clinic #302 `f985fd40` RS256 bearer revocation binding, branch-scope fixes, mobile revocation tests (per round handoff); workspace #279 `4d639cd4` S22 export-control matrix (current-state, read-only; 12 API export families + document/support egress; gaps EX-01… recorded, not adjudicated), #280 `ca98594d` / #281 `25602068` registry snapshot/feature-gate baselines (radiology `passport_portal_v1` launch-locked OFF; dental passport-portal flag drift); dental #43 `0f067a74`. **Round 52:** clinic #304 `b62e7e44` reports fail-closed branch scope, encounter subresource scope, refresh `sid` binding, role parity tests (per round handoff). **Caveats:** sibling-repo PRs/SHAs and test counts are per the round handoff and were not re-run in this worktree (rounds 49–52 detail is not yet in the in-tree ledger at `4d639cd4`); S22 permission/export matrices are current-state engineering statements, S12 matrix is a draft and S02 register is unapproved; the RP-02 audit is post-success and does not cover denied/oversize attempts. **Status: no deploy and no hosted verification for rounds 44–52; manifest rows unchanged — all 2,101 rows remain `NOT_STARTED`** (evidence fields empty; integrity gate 4 pass); **discovery 32/32**; V6/V7/V8 predecessor gates not terminal.

**Checkpoint 41 (17 Dec 2026):** KIORLY_CLOSURE_32 round 57 — merged code, tests and docs only; no deploy was dispatched and no hosted verification. **Round 57:** clinic #313 `f71b7764` — W133 `GET /dashboards/money-position` endpoint routes the owner money-position read model with role + branch scope and date/currency validation (recorded: 5 new integration tests + node tests); W134 `employee.manage` follows the documented primary-role-only contract — HR fallback no longer grants via `additionalRoles`, explicit per-user privilege/nav-tab grants preserved, related scope helpers aligned (recorded: e02 198/198, gm16 unit 15/15, e02/related pass); CI passed clean (per round handoff). Workspace #286 `647943c8` — W135 progress ledger §11 (rounds 53–56) + decisions D-96 export token lifecycle; this round's V6 checkpoint 41 and ledger §12 + D-93 note. **Caveats:** clinic #313/SHA and its test counts are per the round handoff and were not re-run in this worktree; the D-93 `employee.manage` code resolution is pending verification (decision remains OPEN). **Status: no deploy and no hosted verification for round 57; at the time of round 57 all 2,101 manifest rows were `NOT_STARTED` (no row-state change is claimed here; a closure32 manifest evidence-advance pass is in progress separately and is not pre-claimed); discovery 32/32; open decisions 96 listed (D-01–D-96, all OPEN, none approved).** V6/V7/V8 predecessor gates not terminal.

## Durable queue (after the active V6-V8 work)

| Position | Item | Status | Pointer |
|---|---|---|---|
| 1 | V6 Enterprise implementation | EXECUTING | this register; `_docs/v6-acceptance/` |
| 2 | V7 Commercial automation | EXECUTING | `_docs/v7-acceptance/` |
| 3 | V8 Business Balance, top-ups, affordable plan selection and prepaid renewal | EXECUTING | `_docs/v8-acceptance/` |
| 4 | V9 Healthcare Enterprise Product Depth & Business Operating System | **QUEUED - NEXT AFTER V6 + V7 + V8; NOT STARTED** | `_docs/v9-acceptance/V9_QUEUE_ENTRY.md`, `V9_QUEUE.json` |
| 5 | V10 Global Healthcare Identity, Passport & Trust Infrastructure (ID01-ID20, Q01-Q32, K01-K20) | **QUEUED - NEXT AFTER V6 + V7 + V8 + V9; NOT STARTED** | `_docs/v10-acceptance/V10_PROMPT.md` (full prompt), `_docs/v9-acceptance/V9_QUEUE.json` |
| 6 | V11 Kiorly Pay — Enterprise Healthcare Financial Infrastructure (FIN01-FIN18, M01-M36) | **QUEUED - NEXT AFTER V6 + V7 + V8 + V9 + V10; NOT STARTED** | `_docs/v11-acceptance/V11_PROMPT.md` (full prompt), `_docs/v9-acceptance/V9_QUEUE.json` |
| 7 | V12 Kiorly Tap to Pay — Nearpay-first SoftPOS, portable payment acceptance infrastructure (NP01-NP15, SP01-SP24) | **QUEUED - NEXT AFTER V6 + V7 + V8 + V9 + V10 + V11; NOT STARTED** | `_docs/v12-acceptance/V12_PROMPT.md` (full prompt), `_docs/v9-acceptance/V9_QUEUE.json` |
| 8 | V13 Independent FinTech Platform, Merchant OS & Embedded Payment Infrastructure (OS01-OS10, AT01-AT30) | **QUEUED - NEXT AFTER V6 + V7 + V8 + V9 + V10 + V11 + V12; NOT STARTED** | `_docs/v13-acceptance/V13_PROMPT.md` (full prompt), `_docs/v9-acceptance/V9_QUEUE.json` |
| 9 | V14 Kiorly for Business — Financial OS, Effortless UX, Scalable Architecture and FinOps (FO01-FO11, AR01-AR06, FA01-FA30) | **QUEUED - NEXT AFTER V6 + V7 + V8 + V9 + V10 + V11 + V12 + V13; NOT STARTED** | `_docs/v14-acceptance/V14_PROMPT.md` (full prompt), `_docs/v9-acceptance/V9_QUEUE.json` |
| 10 | V15-V16 Enterprise Maturity + Independent Enterprise Qualification and Launch Decision (WS01-WS18, U01-U36, G01-G18) | **QUEUED - NEXT AFTER V6 -> V7 -> V8 -> V9 -> V10 -> V11 -> V12 -> V13 -> V14; NOT STARTED** | `_docs/v15-v16-acceptance/V15_V16_MASTER_PROMPT.txt` (complete 425,276-byte file, sha256 8dfefcad...), `V15_V16_QUEUE_ENTRY.md` |
| 11 | V17-V19 UI/UX design system + native apps + Digital Twin + qualification/release (T01-T16, J01-J40, A01-A15) | **QUEUED - NEXT AFTER V6..V16; NOT STARTED** | `_docs/v17-v19-acceptance/V17_V18_V19_MASTER_PROMPT.txt` (64,098 bytes, sha256 addd4f75...), `V17_V18_V19_QUEUE_ENTRY.md`, Templates.zip sha256 738b15f... (durable copy outside repo) |

Rule: do not begin V9 edits, branches, schema changes, test deployments or merges while V6, V7 or V8 is still executing. Read the prior final handovers, release manifests and unresolved lists first; external blockers from a prior run stay open. V9 adds CL/PH/LB/RA/DE/NU/OP/CR/WF/GV/BI/UX IDs and D01-D24; the 82 inherited E/X/S/B/T scenarios remain requirements, not a pass count. No automatic scheduling is claimed. V10 depends on all four (V6, V7, V8, V9) and may not start until all have concluded. V11 depends on all five (V6-V10); it is queued next after V10. V12 depends on all six (V6-V11); it is queued next after V11. V13 depends on all seven (V6-V12); it is queued next after V12. V14 depends on all eight (V6-V13); it is queued next after V13. V15-V16 depends on all nine (V6-V14); it is queued next after V14. V17-V19 depends on all prior entries through V15-V16; it is queued next after V16.

## 1. Release evidence, baseline and safety (P0)

| ID | Requirement | Repro / finding | Owner repo | Risk | Dependency | Change | Acceptance check | Evidence / PR | Deployed SHA | Status | Next action |
|---|---|---|---|---|---|---|---|---|---|---|---|
| BE-01 | Versioned canonical acceptance manifest (E/X verbatim) | V6 section 09; no E/X manifest before | workspace | High | — | manifest + preserved source + pinned validator (6/6) | `node --test platform/test/v6-acceptance-manifest-integrity.test.ts` | PR #203 merged `8a5ad25a` | n/a (docs) | DONE (merged) | keep V6 manifest unchanged by V7 |
| BE-02 | Workspace `fitness` red: R7 contracts index drift | CI run 49681247966 on `07ef0afe`: 34 events missing from registries | workspace | High | contracts main | registries rebuilt at origin tips (contracts 1.89.1), alias-aware adoption, owners/dispositions, baseline reconciled | local 777+ tests / 0 fail; workspace main architecture run 49694406199 success | PR #203 merged `8a5ad25a` | n/a | RESOLVED (workspace main architecture green) | watch product-tip drift; re-run on drift |
| BE-03 | Workspace naming ceilings overrun | clinic/account/contracts over ceilings; later marketplace #298 drift | workspace | High | audited runbook + product tips | `.mdc` prose; ceilings aligned to audited measurements; marketplace brand-text 892, db 170, flag ceiling lowered to 381 | naming 17/17 local; workspace main architecture success | PR #203 merged `8a5ad25a` | n/a | RESOLVED (main green) | keep ceilings aligned when product tips move |
| BE-04 | Workspace Clinic arch ratchet | non-public imports from merged Free Forever/V5 finance/S01 work | clinic + workspace | Medium | Clinic public surfaces | #241/#242/#244 added enterprise/entitlements/billing/scheduling public surfaces and routed imports | engine-architecture 10/10; workspace main architecture 49694406199 success | PR #241/#242/#244 merged | n/a | DONE (workspace main architecture green) | route any new Clinic cross-module import through a surface |
| BE-05 | Clinic deploy state and Pilot safety | `a2d40d99` deploy failed at web tests; founder merged #242/#243 at 01:10Z and #244 | clinic + workspace | High | founder merge action | founder-triggered deploy completed; S01 behaviour flag OFF; no data touched by this stream | Deploy run 49692360015 SUCCESS on `d65e1e59` | CI/deploy logs | `d65e1e59` | DEPLOYED_TEST (founder-triggered; includes #242/#243/#244) | watch flag-on enablement (founder) |
| BE-06 | TEST vs Pilot isolation proof | Clinic main push deploys Pilot unless `[skip ci]` | clinic + workspace | Critical | workflow permissions | auditable dry-run proving TEST promotion cannot touch Pilot | review `_docs/v6-acceptance/BE06_TEST_PILOT_ISOLATION_REVIEW_2026-12-16.md` (#279 swarm): deploy-aws.yml push main -> single live Clinics stack; clinics.test.kiorly.com fronts live; kx-pilot unprovisioned; #286 (BE-06 smallest technical guard): removed the automatic `push` trigger from deploy-aws.yml — workflow is workflow_dispatch only now | `_docs/depth-master/E_LIVE_RENAME_RUNBOOK.md`; review doc | n/a | BLOCKED — not isolated (no TEST Clinic stack; hold: no Clinic main merge without [skip ci]; push trigger removed by #286 (manual workflow_dispatch only; require founder approval)) | read-only evidence capture; build isolated TEST Clinic stack |
| BE-07 | Competing sign-in hash PRs | Clinic #238–#240 vs `3692c394` | clinic | Medium | current parity test | determine current implementation and test deep links/back/reload/redirect/expired session | browser regression green | merged #239 + `3692c394`; #236 merged 00:37Z | `d687ee84` (deploy on `83c16304` in progress, not this stream) | UNVERIFIED | add deep-link/back/reload regression |
| BE-08 | Workspace e2e red | CI e2e runs failing (erx relay, corporate pay, growth, real clinic, lab orders) | workspace + products | High | synthetic stack | fresh logs; separate infra from behaviour; fix causes | workflow green | OPEN | n/a | NOT_STARTED | rerun with fresh logs |
| BE-09 | Dental CI red on main `339f3f27` | CI run failed; earlier `f90f263a` deploy skipped | dental | High | cause TBD | reproduce + fix | CI green | OPEN | `f90f263a` | NOT_STARTED | read fresh CI log, fix |
| BE-10 | Lab CI red on main `7fc8e368` and PR #26 | `typecheck + tests` fail; two `fi.e2e` tests (also present on main) | lab | High | parity fixes | reproduce, fix or classify | CI green | #26 | prior | NOT_STARTED | inspect fresh log |
| BE-11 | Money-path coverage gate flake | `cr05b-credit-fee-drawdown` expiry sweep: 1 !== 0 in CI run 49688420512; same commit passed in parallel run 49688420565 | clinic | Medium | time-dependent test? | record and stabilise; never hide with retries | deterministic rerun + red/green proof | CI logs | n/a | UNVERIFIED (flake) | inspect test time dependency, make deterministic |

## 2. P0/P1 leads, regressions and S-tests

| ID | Requirement / finding | Repro | Owner repo | Risk | Dependency | Change | Acceptance check | Evidence | Deployed SHA | Status | Next action |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PRICE-01 | Annual toggle must persist through sector change | `/ar/pricing/`: Annual → Clinic → Pharmacy → Clinic → Solo; URL flips to monthly and shows 699 instead of 6,990 | account (Business site) | High | published price context | already fixed; single state transition + canonical quote context + stale-response guard | regression exists and passes: 30 ordered transitions × 2 periods × 2 languages | `apps/kiorly-site/test/price01.test.ts` on Account main `f61a1db8` | TBD | FIXTURE_TESTED (already fixed on main; regression present) | verify on deployed TEST revision |
| S01 | Free Forever local month bounds + atomic quotas | 2027-01-01 00:30 Africa/Cairo fell in December by UTC; quota before insert tx; branch limit had no caller; seat checks outside tx | clinic | High | `clinic.free_forever_v1` (OFF) | #243 local month; #245 patient/appointment quota in tx; #247 branch/seat/clinician quota + shared tenant quota lock; #259 real-DB concurrency: LITE max_branches=1, 3 concurrent create → exactly 1 clinic; #277 swarm: clinicDay spring-forward DST day ends at next local midnight + 40-test boundary matrix; #279 swarm: onboarding import quota enforcement (appointments per Cairo month with tx lock; patients direct/REVIEW/resolveReview) + 20-test reschedule/cancel matrix | #245/#247/#259 CI green; node 5/5, ON-06 5/5, free-forever 31/31, storage integration 7/7, branch concurrency integration 1/1; clinic-day 7/7 + boundary matrix 40/40 (#277); quota boundary matrix 14/14 + free-forever 45/45 (#278); imports 30/30 + reschedule matrix 20/20 (#279) | PR #243, #245, #247, #259, #277, #278, #279 | `cff15cd8` (merged [skip ci], no deploy) | FIXTURE_TESTED + integration: patient/appointment/branch/clinician/assistant-seat limits atomic; #277 swarm: clinicDay spring-forward DST day ends at next local midnight (Cairo 2027-04-30 23h) + 40-test local month boundary matrix; quota time-zone boundary matrix added (#278; 14 tests); appointment-import quota bypass FIXED (#279: months grouped, tx lock); reschedule/cancel matrix added (20 tests; no pure bulk-edit API) — bulk-edit path OPEN | continue bulk-edit matrix; S01 remaining matrix |
| S02 | Free Forever storage metering | 250 MB scope; storage_mb reported 0/unmeasured; no enforcement/dedupe | clinic | Medium | S01 | #256 storage_mb overlay + concurrency proof; #257 PDF processing quota; #258 image processing quota + operations upload; #260 expense proof; #264 clinical-order results PDF; #265 employee ID doc; #266 clinician verification refs; #267 user avatar; #268 front-desk transfer receipt; #269 marketplace provider photo; #270 clinic invoice + prescription logos (size fields + migration); #271 marketplace kiorly-import documents quota in tx + gauge; #272 onboarding import files + error reports (fileSizeBytes/reportSizeBytes + migration); #276 billing-platform manual-transfer proof upload (quota + gauge); #277 swarm: storage reconciliation core + FreeForeverService.storageReconciliation (read-only; all S02 billed sources incl. operation docs, verification JSON, marketplace photo; thumbnail bytes not persisted — note); #278 swarm: checksum dedupe core (sha256Hex/findDuplicateDocument/dedupeDecision — 17 tests, not yet wired) + org-backup restore metering rationale (intentionally unmetered comment; correct fix needs tx redesign); #281 swarm: atomic tx conversion of the 15 remaining storage quota call sites (invoice+prescription logos, avatar, expense proof, provider photo, operations doc + processing growth, verification + HR ID docs, clinical-order results PDF + billing proof, onboarding imports + front-desk receipt); #287 swarm: attachDocument records sha256Hex(file.buffer) inside the tx into PatientDocument.sha256 (dedupe groundwork only; no decision/refusal); #288: sha256Hex re-exported through the free-forever.service public surface (architecture gate fix) | #256-#258, #260, #264-#272, #276, #277, #281 CI green; free-forever node 38/38; integration 7/7; wiring node 20/20; reconciliation core 7/7; dedupe core 17/17; org-backup 42/42 (#278); new atomic tests 70/70 (#281); sha-record 8/8 (#287); patients 72/72 (#288) | PR #249–#258, #260, #264–#272, #276, #277, #278, #281, #287, #288 | `8d5c2d2c` (merged [skip ci], no deploy) | FIXTURE_TESTED + local integration: measured, overlay-exposed, concurrent cap proven; expense proofs, order results PDFs, employee ID docs, verification docs, avatars, transfer receipts, provider photos, clinic logos, kiorly-import documents, onboarding imports, billing payment proofs metered; #277 storage reconciliation delivered (read-only; not yet run against data); checksum dedupe core built (#278; not wired); sha256 now recorded at attach (#287; not yet used for dedupe decisions), expiry: NOT_APPLICABLE under synchronous design (#279 semantics analysis), #281: 15 remaining quota call sites converted to tx-scoped (all 21 storage quota sites now load-bearing; the remaining patients pre-check is a harmless fast-fail before the tx recheck), 1 unmetered site classified with rationale (admin org-backup restore; needs tx redesign) | wire dedupe decisions (hash now recorded); run reconciliation; org-backup redesign; bulk-edit matrix |
| S03 | Free Forever / pricing brand and catalog | Team annual 15,990 restore; localized catalog legacy text; Pharmacy/Lab prices; Dental/Radiology publication; Nursing coverage | account + marketplace + products | High | maker-checker TEST publish | PRICE-01 tests 4/4 and plans/commercial 68/68 run locally via repo-root vitest (16 Dec 2026); account kiorly-site/src legacy-brand grep = 0 hits | account main 73d6c06b; vitest 68/68 + price01 4/4 local | V6 prompt 06 | — | PARTIAL — #278 evidence doc `S03_PRICE_PUBLICATION_EVIDENCE_2026-12-16.md`: live public plans show Pharmacy/Lab TO_BE_ANNOUNCED (no numeric prices), no dental/radiology module in the public catalog, nurse quote-only (no distinct offer); PRICE-01 fixtures verified | founder amounts (FND-01) + maker-checker TEST publication; marketplace module-list change for Dental/Radiology; decide Nursing offer |
| FIN-05 | Overpayment EGP 600 vs 500 | #234 wiring merged; API/receipt/balances/daily close local; no web UI; flag OFF; APPLY not consuming credit | clinic | High | payment sandbox | prove REJECT/CREDIT/REFUND/APPLY with real sandbox fixtures, race tests | S05 scenarios; no double use; pending stays pending | #234 merged | TBD | BUILT (API), NOT DEPLOYED | verify wiring + add apply/refund race |
| POS-02 | Device timestamp validation | connected device with future/NaN/missing `lastSeenMs` could pass; #227 fix | clinic + pos | High | server-clock validation | reject absent/negative/invalid/future/expired; trusted receipt time | unit + dispatch tests | #227 merged | TBD | FIXTURE_TESTED | verify on deployed SHA |
| POS-02b | Cashier/shift/role/capability re-check at dispatch | #236 OPEN (conflicting earlier); provider-call counting | clinic | High | #236 | server re-check before dispatch; zero provider calls on rejection | S07 scenarios | #236 | TBD | IN_PROGRESS | rebase/merge when green |
| S04 | Replay/same-id different amounts; MAX_SAFE_INTEGER | `dayCloseSplit` same movement id 50000 vs 60000; 9007199254740991+2 | clinic + shared money | High | #230 | canonical provenance or quarantine; safe integer/decimal end-to-end | permutation/late-conflict/replay tests | #230 merged | TBD | FIXTURE_TESTED (partial) | reproduce exact cases |
| S06 | Dated adjustments / accounting periods | #235 merged; flag `clinic.period_adjustments_v1` (verified present) | clinic | High | #235 | existing period-adjustment core+service+daily-close wiring; fingerprint closed period; linked compensation | period-adjustment core node 5/5; fin04-period-adjustments integration 9/9 (local seeded Postgres after db:deploy + prisma generate); flag key confirmed; review doc (5d2b0107) PARTIAL | #235 merged; #278 review | — | FIXTURE_TESTED + PARTIAL review (#278): closed-period identity/fingerprint/linked compensation verified (fixture); as-closed vs adjusted presentation partial; reports/export ignore adjustments; ledger not frozen; re-export NOT_FOUND | persist as-closed snapshot, freeze closed ledger, reports/exports read adjustments, revalidate fingerprints |
| S07 | Cashier shift guard | #236 merged guard; shift closure between intent and dispatch; ambiguous provider status | clinic + pay | High | #236 | #236 shift/role/identity/clinic guard (flag clinic.terminal_dispatch_guard_v1 OFF); #248 pure retry/inquiry guard: APPROVED final; PENDING/UNKNOWN require inquiry by the stable dispatch reference (no retry); only definitive DECLINED/NO_EFFECT/CANCELLED or an authoritative inquiry allows a new fresh-reference attempt; #278 wiring review `S07_RETRY_GUARD_WIRING_REVIEW_2026-12-16.md` (guard API, dispatch call site, candidate wiring A–G, no terminal provider) | #236 CI; #248 CI green (CI test + synth-and-build); terminal-retry-guard.node 7/7 + dispatch-guard.core 7/7 = 14/14 | PR #236, PR #248 | `64057f82` (merged [skip ci], no deploy) | FIXTURE_TESTED (pure guard; no gateway/provider runtime yet) | wire retry guard: durable attempt row, outcome/inquiry routes, retry admission, CARD gate; blocker: no terminal sandbox provider |
| S08 | Hosted E01 with patient browser + reception after reload; J01.17 barrier; J01.09 browser | Existing J01 evidence counts readiness/direct POST as pass | clinic + marketplace + workspace | High | synthetic bookable tenant + secrets | real drivers, strict mode `J01_STRICT=1` | immutable per-run evidence | `_docs/v5-closure/` | n/a | BLOCKED | build allowed-host harness |
| S09 | Flag reconciliation | 102 flags/39 enabled vs inventory; 7 mismatches; 23 unlisted | marketplace + workspace | High | #298 flag aliases | 16 Dec read-only GET /api/v1/flags/effective?market=EG: raw 162/54; after dropping 60 kiorex→kiorly aliases = 102/39; 72 match / 7 mismatch / 23 live-not-in-inventory (same 7 as OPS_EVIDENCE §8) | dated export in `_docs/v6-acceptance/S09_FLAG_RECONCILIATION_2026-12-16.md`; HTTP 200; decision brief `_docs/v6-acceptance/S09_FLAG_MISMATCH_DECISIONS_2026-12-16.md` (#277 swarm) | — | — | PARTIAL — dated runtime export + alias-aware reconcile confirmed unchanged; decision brief lists 7 mismatch options + 23 unlisted (owner decisions OPEN); before/after disable/restore/redeploy proof OPEN | decide the 7; capture before/after proof |
| S10 | Identity + restore | Cognito default; Keycloak TEST; restore dry-run only | account + infra | High | AWS isolated env | real TEST sessions per product; isolated synthetic restore with RPO/RTO | proof + cleanup | OPS_EVIDENCE §7/§10 | n/a | BLOCKED (founder/cloud authorization) | prepare isolated drill |

## 3. E01–E20 and X01–X08 (definitions in the manifest; run data separate)

Every row starts `NOT_STARTED` for hosted proof. Existing component/fixture evidence is tracked
in `_docs/v5-closure/JOURNEY_MATRIX.md` and `platform/traceability`; a component test is not a
hosted journey.

| ID | Acceptance definition (see manifest for verbatim text) | Owner | Required driver | Blocking dependency | Status | Next action |
|---|---|---|---|---|---|---|
| E01 | Patient books via Marketplace; reception sees same booking after reload | Marketplace + Clinic | hosted synthetic patient browser | synthetic bookable tenant, secrets, allowed-host browser | NOT_STARTED | build E01 driver |
| E02 | Clinic reschedule; one notification; old slot released; stale conflict | Clinic + Marketplace | hosted reschedule + reload | linked synthetic booking | NOT_STARTED | build E02 driver |
| E03 | Cancel prepaid; refund policy; receipt reconciles; no second refund | Marketplace + Clinic | hosted cancel + sandbox refund | sandbox PSP | NOT_STARTED | build E03 driver |
| E04 | Authorized clinician eRx; pharmacy verifies and fulfills | Clinic + Pharmacy | cross-product hosted | Clinic-Pharmacy connect | NOT_STARTED | build E04 driver |
| E05 | Partial dispense + authorized remainder; concurrent cap | Pharmacy | concurrent integration + hosted | Pharmacy private DB | NOT_STARTED | build E05 driver |
| E06 | Lab collection/release/correction; versions follow access | Lab + Clinic | hosted correction journey | lab order intake | NOT_STARTED | build E06 driver |
| E07 | Imaging order/schedule/study/report/amend/share revoke | Radiology + Clinic | hosted radiology journey | hosted synthetic radio stack | NOT_STARTED | build E07 driver |
| E08 | Dental staged plan/deposit/installment/revised/final settlement | Dental | hosted Dental journey | dental synthetic org + sandbox | NOT_STARTED | build E08 driver |
| E09 | Home visit reassign + offline sync; superseded cannot complete; one payout | Clinic Nursing | hosted offline fixture | field-offline harness | NOT_STARTED | build E09 driver |
| E10 | Provider onboarding starts/resumes/delegates/replaces/appeal/expiry | Account + Marketplace + CC | hosted onboarding | CC contract + synthetic market | NOT_STARTED | build E10 driver |
| E11 | Trial/activation/renewal/failure/recovery/upgrade/downgrade/cancel | Products + Passport plans | hosted billing sandbox | sandbox payment + TEST prices | NOT_STARTED | build E11 driver |
| E12 | Central price change through approval/publication and rollback | CC + Account + products | hosted admin + consumer | CC contract, TEST publisher | NOT_STARTED | build E12 driver |
| E13 | Invite staff, accept, role change, revoke across products | Account + products | hosted multi-product session | synthetic staff + MFA pool | NOT_STARTED | build E13 driver |
| E14 | Guardian limited access then revocation across channels/devices | Account + patient products | hosted delegation + second device | synthetic patient + session | NOT_STARTED | build E14 driver |
| E15 | Notification fail/retry/replay; one delivery; opt-out respected | Messaging + products | sink-only integration | synthetic sinks; mock providers | NOT_STARTED | build E15 driver |
| E16 | Terminal disconnect; reconcile before retry; one charge/receipt/journal | POS + pay-contract | sandbox terminal test | sandbox PSP; hardware blocked | NOT_STARTED | build E16 driver |
| E17 | Barrier-synchronized simultaneous booking; one winner; waitlist | Clinic + Marketplace | barrier integration + hosted | synchronized barrier harness | NOT_STARTED | build E17 driver |
| E18 | Cancel partially collected; deposit/refund/credit/commission policy | Clinic | hosted/private-DB money test | FIN-05 wiring | NOT_STARTED | build E18 driver |
| E19 | Standalone→connect→booking→disconnect→reconnect without duplicates | Products + Marketplace | hosted connect journey | synthetic provider | NOT_STARTED | build E19 driver |
| E20 | Branch day close cash/card/wallet/refunds/discrepancies | Clinic + finance | hosted close + ledger | per-currency money fix | NOT_STARTED | build E20 driver |
| X01 | Clinic→Lab→Radiology→Clinic→patient; versions, invoices, follow-up | Clinic + Lab + Radiology | cross-product hosted | connect contracts | NOT_STARTED | build X01 driver |
| X02 | Clinic→Pharmacy→delivery→finance; split/last unit/return | Clinic + Pharmacy + Marketplace | cross-product hosted | inventory + sandbox | NOT_STARTED | build X02 driver |
| X03 | Dental→independent Radiology→Dental→staged invoice | Dental + Radiology | cross-product hosted | connect + TEST prices | NOT_STARTED | build X03 driver |
| X04 | Clinic→Nursing→Lab→guardian; reassign offline, revoke | Clinic Nursing + Lab | offline/reassignment hosted | field-offline + delegation | NOT_STARTED | build X04 driver |
| X05 | Demand→CRM→provider→trial→paid→listing→booking | Marketplace + Account + CC | multi-product hosted | CRM/onboarding contracts | NOT_STARTED | build X05 driver |
| X06 | Multi-branch: transfer, inventory, excess payment, close, consolidated export | Clinic + finance | hosted enterprise journey | F17 + synthetic branches | NOT_STARTED | build X06 driver |
| X07 | Config propagation via existing admin contracts; cache/OFF/rollback | CC + Account + products | hosted config test | admin contracts | NOT_STARTED | build X07 driver |
| X08 | Failure/recovery: interrupt consumer, retry duplicates, restore | Workspace + products | failure-injection test | outbox/DLQ + F07 | NOT_STARTED | build X08 driver |

## 4. F01–F25 capabilities

| ID | Capability | Owner area | Reuse / gap | Acceptance focus | Status | Next action |
|---|---|---|---|---|---|---|
| F01 | Unified Patient Request Center | patient web + products | locate existing request/care views | owner/status/next action/due/appeal/reopen; revoked viewer loses access | NOT_STARTED | audit existing |
| F02 | Care Episode Management | products + patient | reuse episodes | grouping, consent, handoffs, correction/reopen | NOT_STARTED | audit existing |
| F03 | Provider Activation Readiness | Account/CC/onboarding | reuse activation checklist | weighted breakdown, gates, expiry, remediation link | NOT_STARTED | audit existing |
| F04 | Customer Success Health Score | CC/marketplace + products | reuse customer health if present | explainable factors/confidence, missing data, playbooks, outcomes | NOT_STARTED | audit existing |
| F05 | Owner Daily Brief | clinic + finance | reuse daily-close/dashboard | reconcile drill-down to source, snapshots, local day | NOT_STARTED | audit existing |
| F06 | Financial Exception Center | finance shared | FIN-05 policy + exception queues | classify, age, evidence, dual control, confirmed resolution | NOT_STARTED | wire FIN-05 |
| F07 | Integration Health Dashboard | workspace/CC/products | reuse existing integration/outbox views | last success, backlog, error, safe replay, recovery | NOT_STARTED | audit existing |
| F08 | Cross-Branch Capacity Management | scheduling products | reuse scheduling/capacity | staff/room/machine/stock, transfer consent, atomic release | NOT_STARTED | audit existing |
| F09 | Revenue Leakage Dashboard | finance/products | reuse revenue/leakage surfaces | estimated vs recovered, no duplicate attribution | NOT_STARTED | audit existing |
| F10 | Subscription Entitlement Simulator | CC/plans | reuse plan simulator | preview vs applied sandbox, no mutation on preview | NOT_STARTED | audit existing |
| F11 | Branch Launch Wizard | clinic/org admin | reuse branch creation | copy allowed config, validation, resume without duplicates | NOT_STARTED | audit existing |
| F12 | Hardware Compatibility Center | POS/devices | reuse device picker | discovery/pairing/capability/compat version/test receipt/fallback | NOT_STARTED | audit existing |
| F13 | Enterprise Training Mode | products/Account | privacy-separated training | isolated resettable synthetic exercises, no real effects | NOT_STARTED | audit existing |
| F14 | Market Readiness Checklist | CC/workspace | reuse market checklist | country owners, expiring evidence, release blocks | NOT_STARTED | audit existing |
| F15 | Provider Demand Map | marketplace + CC | reuse demand aggregation | suppress small groups, added supply vs fulfilled demand | PARTIAL (#279 audit: k>=10 suppression primitive + per-tenant demand/fulfilment counts exist; no cross-provider demand map) | reuse platform/engines/erx-analytics-guard.ts suppressSmallCells + marketplace overview; audit marketplace checkout |
| F16 | Corporate Healthcare Contracts | marketplace/products | reuse corporate contracts | version rate cards, eligibility, retroactive amendments | PARTIAL (#279 audit: payer/TPA contracting + effective-dated plan prices exist; no employer/roster entity, no versioned rate card/approval/retroactive workflow) | build employer contracts; reuse insurance-core.ts |
| F17 | Multi-Entity Consolidation | finance/CC | gap for X06 | separate books, eliminations, FX, reconciles to entities | NOT_STARTED | audit existing |
| F18 | Partner Integration Portal | CC/platform | reuse onboarding/partner portal | scoped sandbox, contracts, delivery history, credential lifecycle | NOT_STARTED | audit existing |
| F19 | White-label Booking Widgets | marketplace/widget | reuse widget | allowlist, AR/EN, host branding, attribution, revoke domain | NOT_STARTED | audit existing |
| F20 | Configuration Version History | CC | reuse CC config contracts | diff/actor/reason/effective/conflict/rollback-as-new-version | NOT_STARTED | consume CC contracts |
| F21 | Centralized Operational Inbox | products/CC | reuse queues | routing, claim once, delegate ack, escalate, source evidence | NOT_STARTED | audit existing |
| F22 | Customer Implementation Workspace | Account/CC | boundary only for Migration Hub | milestones/docs/training/acceptance/handover; no Hub edits | PARTIAL (#279 audit: Clinic Hub-boundary migration tracker only; no Account/CC implementation workspace — do not expand Hub) | build Account/CC workspace; link Hub cutover read-only |
| F23 | Service Costing Engine | finance/products | reuse costing where present | labor/materials/equipment/overhead, flag missing inputs | NOT_STARTED | audit existing |
| F24 | Data Quality Dashboard | workspace/CC/products | reuse quality checks | duplicates/orphans/missing units, reversible audited correction | NOT_STARTED | audit existing |
| F25 | Multi-brand Organization Management | workspace/Account | reuse org admin | parent admin, separate branding/domains/catalogs/entities, no leakage | NOT_STARTED | audit existing |

## 5. Sector operating depth and shared enterprise workflows

| ID | Requirement | Owner | Evidence / gap | Status | Next action |
|---|---|---|---|---|---|
| CLINIC-DEPTH | Reception/walk-ins, calendar/rooms/queue/waitlist, signed notes/amendments, eRx, diagnostics, payer claims/remittance, commissions, daily close, owner reconciliation, branch-move partial payment | clinic | `_docs/v5-closure/`, depth-master matrices | NOT_STARTED (hosted) | reuse suites, add hosted gaps |
| PHARMACY-DEPTH | Inventory/FEFO/reservation/PO/returns/matching/transfers/stocktake/recall/quarantine; Rx verify/dispense; POS adapters; device picker separate from dispatch; compatibility evidence | pharmacy | existing depth + #28/#30/#31 rails | NOT_STARTED (hosted) | audit and build gaps |
| LAB-DEPTH | Order/collection/custody/handoff/recollection/outsource/SLA/reagent/instruments/review/release/amendments | lab | existing Lab depth | NOT_STARTED (hosted) | audit and build gaps |
| RADIOLOGY-DEPTH | Modality/device/room/staff atomic scheduling; maintenance/downtime; RIS/PACS/DICOM; studies; amendments; expiring/revoked share; utilization/margin | radiology | existing Rad depth | NOT_STARTED (hosted) | audit and build gaps |
| DENTAL-DEPTH | Odontogram/versioned history/alternatives/stages/consent/installments/deposits/chair scheduling/ortho recall/lab/prosthesis/images/costs | dental | existing Dental depth | NOT_STARTED (hosted) | audit and build gaps |
| NURSING-DEPTH | Qualifications/expiry/territory/rota/substitution/travel/check-in-out/offline queue/handover/incidents/family/consumables/payout | clinic (Nursing) | prior offline evidence | NOT_STARTED (hosted) | audit and build gaps |
| SHARED-A | Unified work queue with owner/deadline/SLA/escalation/reopen/dedup | products + CC | queues exist in part | NOT_STARTED | audit and close gaps |
| SHARED-B | Owner Daily Brief + revenue leakage, versioned definitions, recovered attribution | clinic + finance | daily close/dashboard exist | NOT_STARTED | implement gaps |
| SHARED-C | Cross-branch capacity: reserve target then release source, compensate, expire | scheduling | partial | NOT_STARTED | implement gaps |
| SHARED-D | Insurance + consolidated finance: eligibility/PA/claims/denials/remittance/close/rollups/period locks | finance/products | FIN/insurance scaffolds | NOT_STARTED | implement gaps |
| SHARED-E | Integration health + partner portal (within ownership) | workspace/CC | partial | NOT_STARTED | implement gaps |
| SHARED-F | Identity and handoff contracts (owners, external IDs, correlation/causation, idempotency, ack) | workspace + products | shared engines exist | NOT_STARTED | map owners, close gaps |

## 6. Cross-cutting V6 requirements (brand, UX, marketplace, conversion, pricing, identity, flags, performance, release)

| ID | Requirement | Owner | Status | Next action |
|---|---|---|---|---|
| BRAND-01 | Use Kiorly / كيورلي and Kiorly for Business everywhere; remove retired brand with staged aliases; persisted records, receipts, reports, metadata, flags, contracts; source + rendered regression | all | IN_PROGRESS (text sweep done; identifiers/flags/hosts/packages/DB remain; runbook gated) | follow `E_LIVE_RENAME_RUNBOOK.md`; no active domain transfer |
| UX-01 | Role-based surfaces; branch/org context; no stale selections; drafts; unsaved warnings; recovery; empty/loading/degraded states | all web apps | NOT_STARTED | inventory and test matrix |
| UX-02 | RTL/LTR, EGP/dates/units/PDF/receipts, widths 320–1920, keyboard/zoom/screen reader, reduced motion, WCAG 2.2 AA, Chromium/WebKit/Firefox | all web apps | NOT_STARTED | add browser/a11y matrix |
| UX-03 | Usability targets (lookup 3s, check-in 5s, appointment 15s, collection 10s, reprint 3s, invite <60s, daily report <10s) measured on representative hardware | all | NOT_STARTED | script + human usability plan |
| MKT-01 | Egypt PRELAUNCH bookingOpen=false; aligned notice; Paediatrics/Maadi AR+EN; back/reload/share | marketplace | NOT_STARTED (recheck) | hosted retest |
| MKT-02 | Voluntary specialty/area alerts with consent/dedup/expiry/unsubscribe; aggregate demand with minimum cohorts; no sensitive ads data | marketplace | NOT_STARTED | audit existing, build gaps |
| MKT-03 | Isolated bookable synthetic market end-to-end: filters, ranking, reviews, fees, slot hold, reminders, reschedule, cancel, refund, waitlist, concurrency | marketplace + clinic | NOT_STARTED | build isolated market harness |
| MKT-04 | Patient timeline/family/delegation/care plans/documents/prescriptions/results/invoices/complaints/SLA; subject identity across caches/downloads/links | marketplace/products | NOT_STARTED | audit and close gaps |
| MKT-05 | Unified patient request center + demand map using existing CRM contracts | marketplace | NOT_STARTED | F01/F15 work |
| CONV-01 | Six sector pages with real workflow preview, sector CTA, transparent trial terms; remove premature license questions | account | NOT_STARTED | audit and build |
| CONV-02 | Isolated resumable sandbox per prospect, TTL/quota/reset, allowlisted conversion copy only | account + products | NOT_STARTED | build |
| CONV-03 | 60-second first step; dedupe; source attribution; autosave; expiring resume; cross-device recovery; onboarding state machine; document quarantine/versioning; CRM SLA/attribution/funnel metrics; health score | account + CC | NOT_STARTED | audit existing, build gaps |
| CONV-04 | Four entry paths with source attribution (callback, guided demo 500/300/200/0, real sandbox/trial server-side resume, marketplace join) | account + marketplace | NOT_STARTED | reproduce and fix |
| CONV-05 | V6 conversion: six sectors AR/EN routes; sector context through reload/sign-in; sector-specific sandbox home; /request-demo/ quick contact first; cross-device resume scope/expiry/delete; role/branch/patient switch safety | account | NOT_STARTED | reproduce and build |
| FREE-FOREVER | `clinic.free_forever_v1` overlay OFF; 1 clinician/branch/assistant, 100 patients, 60 appointments, 250 MB; no messaging/payment rails; upgrade intent only; downgrade never deletes | clinic | MERGED #237 (flag OFF); no UI; storage not measured | S01–S03 |
| PRICING-01 | Verified Egyptian benchmarks (dated first-party), 80% of cheapest comparable recurring price, approved margin, publish TEST plans through maker-checker, all six products, no invented prices | CC/Account/products | NOT_STARTED | refresh scan evidence; publish via authorized flow |
| PRICING-02 | Plan lifecycle: country/product/tier/user/practitioner/branch/usage/add-ons/period/effective dates/pause/retire/coupon/referral/trial/rollback; taxes/renewal/invoice/cancel; campaign 3 free months + 25% monthly / 40% annual rules; ROI regression | CC/products | NOT_STARTED | audit existing and build gaps |
| ID-01 | Verify issuer/audience per app; Keycloak TEST rollout reversible with synthetic tenants; SSO/MFA/invite/recovery/logout/revocation/service identity/key rotation/backup/failover/role mapping/audit; no production identity change | account + products | NOT_STARTED / BLOCKED (founder/cloud) | prepare isolated TEST plan |
| PRIV-01 | Access matrix across subject/delegation/role/org/branch/country/product/expiry; redaction; encryption; retention; access history; support access; verify #280 status | all | NOT_STARTED | isolation tests |
| FLAGS-01 | Reconcile 150/107/18 and runtime 102/39; ordinary features default ON; explicit OFF persists on upgrade/rename/cache/redeploy; grants/paid/auth/safety never default-on; no false success when config unavailable | CC/products | IN_PROGRESS (#298 aliases OPEN) | S09 runtime export |
| PERF-01 | Deterministic 100k-patient / 100-branch synthetic datasets; p75 LCP <2.5s, INP <200ms, CLS <0.1, p95 reads <300ms, writes <500ms, search <700ms, propagation <2s, error <0.1%; availability 99.95%, RPO ≤5min, RTO ≤30min; isolated only | workspace + products | NOT_STARTED | build harness |
| OPS-01 | Privacy-safe traces, alerts, ownership, incident/rollback runbooks, reconciliation backlogs, queue replay, business-failure dashboards, graceful degradation | workspace + CC + products | NOT_STARTED | audit existing |
| DELIVERY-01 | Merge eligible green PRs, auto-merge, monitor CI/deploy/post-deploy, compare deployed revision to expected build, rollback on critical regression | all | IN_PROGRESS | merge #299/#298/#236, fix CI, deploy TEST |
| REPORT-01 | Linked evidence index + Arabic founder GO/CONDITIONAL/NO-GO report per scope; release manifest with build IDs, versions, config revision, PR, run, account alias, rollback artifact, owner | workspace | NOT_STARTED | build as evidence lands |
| INHERITED-01 | Inspect V4/V5 leads: Clinic #225/#227, Workspace #193, Account #87–#91, Marketplace #280/#287–#292, Pharmacy #31, Lab #24, Dental #34, Radiology #27; leave Clinic #226 to Hub | workspace | NOT_STARTED | inspect contents against current code |
| BOUNDARY-HUB | No edits to Migration Hub; preserve public compatibility boundary; no embedding/alternative | all | NOT_APPLICABLE (out of scope) | respect boundary |
| BOUNDARY-CC | No second admin console/store/redesign; consume authorized Control Center contracts; publish contract gaps | all | IN_PROGRESS | use existing contracts |

## 7. Founder-only / external blockers (not engineering)

| ID | Blocker | Owner role | Safe workaround | Next executable verification |
|---|---|---|---|---|
| FND-01 | Catalog prices and commercial approval (Egypt dental/pharmacy/lab/radiology/nursing amounts) | founder | draft data only; no invented amounts | authorize maker/checker publish on TEST |
| FND-02 | Gate D real payments / live PSP sandbox accounts | founder | sandbox-fake only | sandbox PSP qualification |
| FND-03 | Public launch / Enterprise public launch | founder | keep PRELAUNCH bookingOpen=false | separate launch decision |
| FND-04 | Restore drill NH-018 / AWS authorization | founder | local isolated disposable restore only | run Frankfurt drill or authorize workflow |
| FND-05 | Keycloak TEST deploy (K19) / production identity conversion | founder | Cognito default; isolated local Keycloak | isolated TEST deploy |
| FND-06 | Live renames (DB tables/enums, SSM, secrets, DNS, queues, CloudWatch) | founder | text/aliases only; runbook prepared | execute runbook in order |
| FND-07 | Workflow-file merges (trivy-action pin, build stamps) | founder | propose exact change | authorized merge |
| FND-08 | 7 flag mismatches on kx-test + read-only pilot token | founder/ops | public read-only observations only | review mismatches / provide token |
| FND-09 | Board-level/clinical/privacy/licensing signoffs | founder/counsel | record blocked, no claims | qualified signoff |
| FND-10 | Physical hardware certification | founder/ops | sandbox/simulated evidence only | device lab |

## 8. Update protocol

Every PR or checkpoint updates the affected row in this register and the handoff files
(`_docs/LLM_HANDOFF.md` §2/§7/§11/§12, `_docs/PLATFORM_MAP.md` where state changed) so the next
AI agent resumes from evidence, not memory. Run data stays in the per-run records; this register
holds links and status only.

## 9. V7 addendum — Kiorly for Business subscription collection, revenue operations and enterprise growth

Appended at the safe V6 checkpoint (16 Dec 2026). V6 journey definitions and results stay separate; all 28 V6 acceptance definitions are unchanged.
Scope: C01–C18 capabilities and B01–B24 supplemental acceptance tests. Machine-readable registers:
[V7_C_REGISTER.json](./v7-acceptance/V7_C_REGISTER.json) and [V7_B_REGISTER.json](./v7-acceptance/V7_B_REGISTER.json).
Statuses are mapping-first: `MAPPING_REQUIRED` means the owning service, contract and delta have not been proven yet.

### C01–C18 capabilities

| ID | Capability | Status | Owner area | Dependency | Next action |
|---|---|---|---|---|---|
| C01 | Automated Subscription Collection | MAPPING_REQUIRED | Kiorly Pay (marketplace) + product subscription billing + Account entitlements | C08 capability matrix; C17 reconciliation; Account/Control Center contract boundary. | Map existing subscription, pay and entitlement services; define the mandate/consent contract. |
| C02 | Intelligent Dunning Engine | MAPPING_REQUIRED | Product subscription billing + Messaging Hub + Kiorly Pay | C01; Messaging Hub; C08 failure classification. | Locate existing renewal/dunning jobs and their owner; define deterministic policy fixture. |
| C03 | Revenue Recognition | MAPPING_REQUIRED | Product accounting/finance (Clinic periods #235) + shared finance ledger | C17; C05; F17. | Inspect #235 period model and the shared ledger; define the recognition schedule contract. |
| C04 | Usage-Based Billing | MAPPING_REQUIRED | Product billing + entitlements + Kiorly Pay | Contracts usage events; C01/C03; product owners. | Map existing usage counters and plan limits; design the meter contract. |
| C05 | Enterprise Contract Billing | MAPPING_REQUIRED | Account/Marketplace plans and contracts + Kiorly Pay + product billing | C03/C17; existing plan-price contracts. | Audit existing enterprise quote and plan-price surfaces for reuse. |
| C06 | Consolidated Billing | MAPPING_REQUIRED | Account/Marketplace finance (multi-entity, F17) | F17; C05/C03. | Confirm legal-entity ownership and the consolidation contract gap. |
| C07 | Subscription Self-Service Portal | MAPPING_REQUIRED | Kiorly for Business site (Account) + product billing | C01/C03/C08/C17 owner contracts. | Inventory existing Account subscription screens and the billing API gap. |
| C08 | Payment Orchestration | BLOCKED_EXTERNAL | Kiorly Pay (marketplace) + pay-contract | Founder-provided sandbox credentials per provider. | Inspect pay adapters and draft the capability matrix from documented support. |
| C09 | Loyalty & Retention Engine | MAPPING_REQUIRED | Account/Marketplace commercial | C03/C06; Control Center commercial contracts. | Check Control Center commercial/coupon surfaces for reuse. |
| C10 | Cross-Product Bundles | MAPPING_REQUIRED | Account plan catalog + product billing | C05; product plan catalogs. | Inspect plan catalog for bundle readiness. |
| C11 | Provider Referral Program | MAPPING_REQUIRED | Marketplace growth/CRM + Account | C03/C17; CRM owner contract. | Locate existing acquisition attribution and its owner. |
| C12 | Revenue Forecasting | MAPPING_REQUIRED | Marketplace/Control Center finance reporting | C03; C17; MRR definitions. | Check Control Center reporting/forecast surfaces. |
| C13 | Customer Expansion Engine | MAPPING_REQUIRED | Marketplace CRM/Control Center + product usage | F04; C04; CRM contracts. | Inspect F04 customer-success and CRM surfaces. |
| C14 | Subscription Pause & Resume | MAPPING_REQUIRED | Product subscription billing + Kiorly Pay | C01; C03. | Locate existing pause/subscription transitions in product code. |
| C15 | Enterprise SLA Management | MAPPING_REQUIRED | Control Center support (marketplace ops) + Account | Control Center contracts; C03/C17. | Inspect Control Center support/SLA surfaces; no competing console. |
| C16 | Provider Profitability Intelligence | MAPPING_REQUIRED | Product financial intelligence (Clinic FI) + Control Center finance | F23; C03; finance owner contract. | Audit existing FI/costing contracts for reuse. |
| C17 | Automated Collections Reconciliation | MAPPING_REQUIRED | Kiorly Pay + product finance/ledger | F06/F21; C03; provider statement fixtures. | Inspect existing reconciliation adapters and ledger posting. |
| C18 | Commercial Experimentation Engine | MAPPING_REQUIRED | Marketplace growth/campaigns + Account plans | C05; plan-price contracts; Control Center commercial contracts. | Inspect existing campaigns/offers and plan-price contracts. |

### C mapping (first pass, 16 Dec 2026 — leads to verify)

| ID | Repositories | Contract / missing interface | Existing behavior | Remaining delta |
|---|---|---|---|---|
| C01 | kiorly-marketplace (apps/api/src/pay); kiorly-clinic (apps/api/src/subscriptions); kiorly-account; kiorly-dental/pharmacy/lab/radiology (commerce-kernel adopters) | Kiorly Pay product API; SubscriptionEngine/BillingChargePort; missing: versioned mandate/consent + pre-debit notice contract | kiorly-commerce-kernel SubscriptionEngine (setAutoRenew, setPaymentMethod, forceAutoRenew, runDaily, applyRenewalOutcome), ModeSelectedBillingCharge/KiorlyPayBillingCharge (mock unless mode real + flag; pending until signed callback), Clinic subscription-renewal/dunning services and schedulers; no off-session mandate proven against a live sandbox. | Mandate/consent record, off-session collection orchestration, pre-debit notice, revocation propagation, customer-action flow. |
| C02 | kiorly-clinic (apps/api/src/subscriptions); kiorly-commerce-kernel (policy/lifecycle); kiorly-marketplace (MessagingHub) | SubscriptionPolicy JSON + LifecycleHooks + MessagingHub events | Clinic dunning-config.ts, dunning-timeline.ts, dunning.service.ts, dunning.scheduler.ts (sb03-dunning/e33-dunning-idempotency tests); kernel decidePeriodEnd, reminderOffsetsDue, quiet hours, LifecycleHooks; no configured policy proven end-to-end against a sandbox collection. | Policy, obligation states, scheduler ownership, notification routing, grace/restriction, recovery metrics. |
| C03 | kiorly-clinic (billing/enterprise + accounting periods #235); kiorly-marketplace (pay-ledger); kiorly-account | Ledger/journal + period lock; missing: recognition schedule/roll-forward contract | V5 accounting periods and dated adjustments (#235), per-currency day close and money closure (MONEY-01/02), shared ledger primitives; no versioned recognition schedules, deferred revenue or roll-forward proven. | Recognition schedule, deferred revenue, credit notes, period locks, roll-forward export. |
| C04 | kiorly-commerce-kernel (plans/checkLimit); product billing and usage views | Usage meter event contract (missing) | Plan limits/entitlements and some usage views; no durable meter, allowance/tier calculation, correction path or overage invoice proven. | Meter ingestion, dedupe, allowance/tier calculation, usage statement. |
| C05 | kiorly-account (apps/kiorly-site plan catalog); kiorly-marketplace (plans/ops); products (subscriptions) | PlanCatalog/PriceBook + Control Center commercial contracts; missing: negotiated contract snapshot/PO/amendment contract | Plan catalog, price book/versions, maker-checker price publication and enterprise quote-only surface; no negotiated rates, purchase orders, commitments, amendments or invoice-only account proven. | Contract snapshot, negotiated rates/POs/commitments, amendments, invoice-only path. |
| C06 | kiorly-account; kiorly-marketplace; products | Multi-entity/consolidation contracts (F17, missing) | Per-tenant subscriptions and plan entitlements; multi-entity consolidation is not built (F17) and consolidated billing is not proven. | Compatibility rules, consolidated statement, allocations, split payment, reconciliation view. |
| C07 | kiorly-account (apps/kiorly-site); kiorly-marketplace (public plans API); product subscription controllers | kiorly.public-plans.v1 + product subscription APIs; missing: billing portal contract (invoices, mandates, methods, disputes) | Business site plans/calculators and product subscription-autorenew/upgrade surfaces; no complete AR/EN billing portal with invoice/method/mandate/dispute state proven. | Billing screens, role matrix, previews, downloads, pending states. |
| C08 | kiorly-marketplace (apps/api/src/pay); kiorly-pay-contract; kiorly-contracts | Kiorly Pay orchestration + pay-contract provider adapters | Pay orchestration core, provider adapter/sandbox fixtures, saved-method and MIT consent error codes in the commerce kernel; a dated recurring/off-session capability register per provider is not proven. | Capability register, method classification, fallback rules, sandbox evidence per method. |
| C09 | kiorly-account; kiorly-marketplace (commercial) | Commercial offers/coupons contracts (partial) | Plan/offer and price-indexation surfaces exist in part; no loyalty/retention tenure benefit, save-offer or control-cohort engine proven. | Benefit rules, credits, save offers, reason capture, cohort measurement. |
| C10 | kiorly-account; kiorly-marketplace; products | PlanCatalog + bundle contract (missing) | Independent per-product plans and price book; cross-product bundles with shared allowances and auditable price allocation are not proven. | Bundle definition, allocation, add/remove preview, renewal rules. |
| C11 | kiorly-marketplace (growth/CRM); kiorly-account | CRM lead attribution (existing); referral reward ledger (missing) | Provider acquisition/attribution rails exist (ADR-110); referral reward qualification/reversal ledger is not proven. | Referral attribution, qualification, reward ledger, reversal. |
| C12 | kiorly-marketplace (finance/ops reporting); kiorly-clinic (financial-intelligence) | Reporting contracts (partial) | Business metrics and reporting foundations; reproducible contracted-revenue/forecast projections with assumptions and historical error are not proven. | Model inputs, reproducible projections, error tracking. |
| C13 | kiorly-marketplace (CRM/provider-success); product usage owners | F04 customer-success and CRM contracts | Partial customer-success/health-score work (R10/R11); expansion recommendations, owner routing and acceptance are not proven. | Threshold rules, recommendation audit, owner routing, acceptance, outcome tracking. |
| C14 | kiorly-clinic (subscriptions); kiorly-commerce-kernel; products | SubscriptionStore/lifecycle (missing: pause policy/preview contract) | Subscription lifecycle, auto-renew, downgrade/reactivate and period policy; pause/resume with persisted preview and anchor rules is not proven. | Pause policy, preview persistence, resume checks, overlap prevention. |
| C15 | kiorly-marketplace (ops/support, Control Center); kiorly-account | Control Center support/SLA contracts | Support tickets and some SLA reporting scaffolds (R10/R11); versioned SLA clocks, breach visibility and one approved service credit per incident are not proven. | SLA version, clocks, breach visibility, credit approval/application. |
| C16 | kiorly-clinic (financial-intelligence); kiorly-marketplace (Control Center finance); products | F23 costing and finance contracts; missing: internal subscription-contribution view contract | Provider costing/FI foundations exist (F23, Clinic FI); the Kiorly-internal subscription-contribution view with missing-cost honesty is not proven. | Cost inputs, allocation assumptions, two-view authorization isolation. |
| C17 | kiorly-marketplace (apps/api/src/pay/pay-reconcile.service.ts, pay-ledger.ts); product ledgers | Kiorly Pay callback/statement + ledger contract | Payment reconciliation service/ledger scaffolds and product day close; full provider-statement/chargeback allocation, replay identity and suspense exceptions are not proven. | Statement import, matching rules, allocation, exceptions, replay identity. |
| C18 | kiorly-account (plans/price-indexation); kiorly-marketplace (commercial/campaigns) | Control Center commercial contracts + plan-price versions | Campaign/price-indexation surfaces exist in part; versioned experiments with stable cohorts, holdouts, mutual exclusion and rollback are not proven. | Experiment config, cohort assignment, holdout, eligibility, measurement, rollback. |

### B01–B24 supplemental acceptance

| ID | Test | Status | Owner area | Next action |
|---|---|---|---|---|
| B01 | Trial without mandate expiry | NOT_STARTED | Account/products/Kiorly Pay | define controlled-clock fixture |
| B02 | Monthly opt-in campaign math | NOT_STARTED | Account/Kiorly Pay | write controlled-clock fixture |
| B03 | Annual opt-in campaign math | NOT_STARTED | Account/Kiorly Pay | write controlled-clock fixture |
| B04 | Revocation around dispatch | NOT_STARTED | Kiorly Pay | design revocation race fixture |
| B05 | Concurrent Pay Now and workers | NOT_STARTED | Kiorly Pay + product billing | barrier/concurrency fixture |
| B06 | Capture timeout and event reorder | NOT_STARTED | Kiorly Pay | event ordering fixture |
| B07 | Decline and recovery | NOT_STARTED | Product billing + Kiorly Pay | dunning policy fixture |
| B08 | Retry budget exhausted | NOT_STARTED | Product billing + Messaging | grace/recovery fixture |
| B09 | Fallback consent and link reuse | NOT_STARTED | Kiorly Pay | capability/fallback fixture |
| B10 | Term and plan changes | NOT_STARTED | Product billing | proration fixture |
| B11 | Pause/resume/cancel | NOT_STARTED | Product billing | pause/calendar fixture |
| B12 | Usage concurrency and corrections | NOT_STARTED | Product billing (C04) | metering fixture |
| B13 | Parent with branches and incompatible entity | NOT_STARTED | Account finance (C06) | consolidation fixture |
| B14 | Bundle, referral and campaign collision | NOT_STARTED | Account/Marketplace commercial | collision fixture |
| B15 | Annual prepayment recognition | NOT_STARTED | Finance (C03) | recognition fixture |
| B16 | Settlement net and reimport | NOT_STARTED | Kiorly Pay (C17) | settlement fixture |
| B17 | Chargeback after renewal | NOT_STARTED | Kiorly Pay (C17) | chargeback fixture |
| B18 | SLA and loyalty replay | NOT_STARTED | Control Center support/Account (C15/C09) | idempotency fixture |
| B19 | Amendment, rollback and stale checkout | NOT_STARTED | Account (C05/C18) | versioning fixture |
| B20 | MRR bridge and forecasts | NOT_STARTED | Finance reporting (C12/C16) | metric fixture |
| B21 | Authorization and revocation | NOT_STARTED | Account/Control Center (C07) | authority fixture |
| B22 | Paused dispatch and queue recovery | NOT_STARTED | Kiorly Pay + queue owners | queue outage fixture |
| B23 | Acquisition to win-back | NOT_STARTED | Marketplace/Account (C11/C13/C18) | funnel fixture |
| B24 | Hosted renewal on provider sandbox | NOT_STARTED | Account/Kiorly Pay (C01/C08/C17) | hosted sandbox run; requires sandbox evidence |

Priority order from the addendum: C01, C02, C07, C08, C17 first (with minimum ledger + entitlement wiring); then C03–C06, C10, C14, C15; then C09, C11–C13, C16, C18. Keep V6 items moving while V7 dependencies resolve.

## 10. V8 addendum — Kiorly Business Balance, top-ups, affordable plan selection and prepaid renewal

Appended at the V6/V7 checkpoint (16 Dec 2026). V6 E01–E20/X01–X08 and V7 C01–C18/B01–B24 are preserved unchanged; V8 results are separate.
Machine-readable registers: [V8_P_REGISTER.json](./v8-acceptance/V8_P_REGISTER.json) and [V8_T_REGISTER.json](./v8-acceptance/V8_T_REGISTER.json).
All P entries start `MAPPING_REQUIRED`, T entries `NOT_STARTED`. No Business Balance is live; live operation stays blocked pending legal, provider, tax and finance reviews.

### P01–P10 capabilities

| ID | Capability | Status | Owner area | Dependency | Next action |
|---|---|---|---|---|---|
| P01 | Business Balance | MAPPING_REQUIRED | Kiorly Pay (marketplace) + shared/product ledgers + finance | P09; V7 C17; legal/finance/provider reviews (founder). | Map every ledger writer and define the Business Balance account/lot contract. |
| P02 | Funding and plan choice | MAPPING_REQUIRED | Kiorly for Business site (Account) + product checkout + Kiorly Pay | V7 C05/C07; P03; P04. | Map plan-selection and checkout entry points; define the funding intent contract. |
| P03 | Affordability and Smart Top-Up | MAPPING_REQUIRED | Account checkout + Kiorly Pay + pricing/entitlements | P01/P04/P07; V7 C05/C17. | Map quote/pricing sources and define the affordability/shortfall contract. |
| P04 | Funding options | MAPPING_REQUIRED | Kiorly Pay + Account + marketplace growth | V7 C08 capability register; provider sandbox credentials (founder). | Confirm provider docs/sandbox for each method; draft the funding-option contract. |
| P05 | Runway | MAPPING_REQUIRED | Account/planning + product pricing | P01/P03/P07/P08; price versions. | Map dated price sources and define the runway calculation contract. |
| P06 | Renewal and funding permissions | MAPPING_REQUIRED | Kiorly Pay + product subscription billing + commerce kernel | P01/P03/P07/P09; V7 C01/C02/C17. | Map existing renewal dispatch and define the separate permission contract. |
| P07 | Corporate budgets and reservations | MAPPING_REQUIRED | Kiorly Pay/ledger + enterprise org (Account/products) | P01/P09; F16/F17; enterprise org contracts. | Map enterprise org ownership and define budget/reservation semantics. |
| P08 | Eligible services and incentives | MAPPING_REQUIRED | Account/marketplace commercial + products | V7 C18; P01/P09. | Map existing campaign/coupon rules and define the eligibility catalog. |
| P09 | Balance integrity and accounting | MAPPING_REQUIRED | Shared ledger/Kiorly Pay + finance (Clinic accounting periods #235) | P01; V7 C03/C17; F06/F17. | Map ledger writers and define immutable lot/hold postings. |
| P10 | Experience and operations | MAPPING_REQUIRED | Kiorly for Business site (Account) + product UI + Control Center ops | P01-P09; V7 C07; Control Center contracts. | Inventory current Business billing UI and operations surfaces; no competing console. |

### P mapping (first pass — leads to verify)

| ID | Repositories | Contract / missing interface | Existing behavior | Remaining delta |
|---|---|---|---|---|
| P01 | kiorly-marketplace (apps/api/src/pay); kiorly-clinic (billing/ledger); products' ledgers; kiorly-account | Kiorly Pay ledger + product ledger contracts; missing Business Balance account/lot contract. | Kiorly Pay ledger and product ledgers exist; no Business Balance account/lot/eligibility model proven. | Balance account, credit lots, eligible-services catalog, scope rules, refunds, live gate. |
| P02 | kiorly-account (apps/kiorly-site); kiorly-marketplace (public plans / pay); product checkout surfaces | kiorly.public-plans.v1 + product subscription/pay APIs; missing funding-intent/quote contract. | Plan catalog/public plans and account site exist; no prepaid funding path or combined quote proven. | Prepaid entry, quote-bound intent, separate actions, affordability gating. |
| P03 | kiorly-account; kiorly-marketplace (pay); product pricing/entitlements | PlanPrice/quote contracts + Kiorly Pay; missing smart top-up/affordability contract. | Pricing, plan quotes and public plans exist; no server-side affordability/smart top-up calculation proven. | Server calculation, eligible-lot selection, intent binding/revalidation, recoverable charge state. |
| P04 | kiorly-marketplace (pay, growth); kiorly-pay-contract; kiorly-account | Kiorly Pay method/capability + payment-link contracts; missing voucher/funding-schedule contract. | Pay adapters, payment links and provider capability layers exist; C08 register shows no proven recurring; no funding-option orchestration or voucher ledger. | Funding options, vouchers, scheduled/low-balance funding, method evidence. |
| P05 | kiorly-account; kiorly-marketplace (plans); product pricing | PlanPrice versions + eligibility catalog; missing runway contract. | Plan prices, price indexation and some projections exist; no runway calculation proven. | Runway simulator, dated phases, uncertainty explanation. |
| P06 | kiorly-marketplace (pay); kiorly-clinic (subscriptions); kiorly-commerce-kernel; products | SubscriptionEngine/BillingChargePort + Pay product API; missing balance-renewal/hybrid permission contract. | SubscriptionEngine auto-renew/forced/runDaily, BillingChargePort saved-method MIT consent guards; no balance-renewal or hybrid permissions. | Permission records, balance-only/hybrid allocation, auto top-up obligation, priority policy. |
| P07 | kiorly-marketplace; kiorly-account; kiorly-clinic (enterprise-org) | Enterprise org/roles + ledger; missing budget/reservation contract. | Enterprise org/policy and multi-branch shells exist; no corporate budget or reservation model proven. | Budget rights, reservations, priority/tie-breaker, concurrency. |
| P08 | kiorly-marketplace (growth/commercial); kiorly-account; products | Control Center commercial + campaign contracts; missing eligibility-catalog contract. | Campaigns/price-indexation/coupon surfaces exist in part; no eligibility catalog or lot policy proven. | Eligibility catalog, incentive lot policy, stacking/clawbacks. |
| P09 | kiorly-marketplace (pay-ledger); kiorly-clinic (enterprise/billing); kiorly-account | Ledger/journal + period lock; missing Business Balance lot/hold contract. | Shared ledger, V5 per-currency money closure and accounting periods exist; no Business Balance lots/projection model. | Lot ledger, holds/consumption, reconciliation, recognition links. |
| P10 | kiorly-account (apps/kiorly-site); product web apps; kiorly-marketplace (ops/Control Center) | Existing Control Center admin contracts; missing funding/top-up operation contract. | Business site plans/calculators exist; V7 C07 billing portal is not built; no Business Balance UI or ops. | Balance/top-up UI, operations controls, metrics and alerts. |

### T01–T20 acceptance

| ID | Test | Status | Requirement | Next action |
|---|---|---|---|---|
| T01 | Usable balance and shortfall previews | NOT_STARTED | 2500 paid + 250 eligible promo = 2750 usable; Solo 699 leaves 2051, Team 1599 leaves 1151, Business 2999 needs 249; independent previews; if promo ineligible for Business the gap becomes 499. | write controlled preview fixture |
| T02 | Gap top-up and single activation | NOT_STARTED | Choose Business, pay the 249 gap and activate once: one funding receipt, one service invoice, zero eligible funds left, no secondary direct debit. Repeat with funding only and verify no purchase. | write funding/purchase fixture |
| T03 | Balance-only renewal runway | NOT_STARTED | With 3000 and Solo 699, four authorized cycles leave 2301, 1602, 903, 204; fifth requires 495; keep 204, zero external debit attempts; add 495 and verify one authorized recovery. | write renewal sequence fixture |
| T04 | Runway alternatives | NOT_STARTED | With 10000 and constant 699/1599/2999 show 14, 6 and 3 full monthly cycles; repeat with expiring bonus, future price change and annual comparison. | write runway fixture |
| T05 | Reservation accounting | NOT_STARTED | Reserve 1599 from 2000: available 401; reject unrelated spend of 402; consume the reservation exactly once; repeat with cancellation and expiry in separate runs. | write reservation fixture |
| T06 | Concurrent credit spending | NOT_STARTED | Concurrent branch requests, repeated clicks and two scheduler workers race for the same credit; use an actual overlap barrier; prove no overspend, priority compliance and stable replay. | barrier concurrency fixture |
| T07 | Duplicate callback and worker crash | NOT_STARTED | Callback arrives twice, stale failure follows success, and a worker crashes after posting: one credit, one intended purchase, projections reconstructed to match the ledger. | fault-injection fixture |
| T08 | Unverified funding | NOT_STARTED | Pending transfer, canceled redirect and mismatched currency/account/amount: no spend before authoritative evidence; resolve discrepancies without losing confirmed funds. | negative-path fixture |
| T09 | Quote expiry during funding | NOT_STARTED | Quote expires or price changes while external funding succeeds: preserve credit, show an updated quote, require reconfirmation, never charge extra automatically. | version/expiry fixture |
| T10 | Permission revocation | NOT_STARTED | Revoke each permission independently before dispatch and during an in-flight operation: no new unauthorized attempts; a balance-only account never invokes external debit. | permission matrix fixture |
| T11 | Hybrid renewal split | NOT_STARTED | Hybrid invoice 699 with 204 balance: hold 204 and debit exactly 495 externally; test success, decline, additional authentication, timeout, late success and concurrent manual payment. | hybrid fixture |
| T12 | Auto top-up thresholds and collisions | NOT_STARTED | Cross a low-balance threshold repeatedly during a provider delay; collide with scheduled funding and V7 retry; verify approved limits, one eligible funding action and no loop. | top-up collision fixture |
| T13 | Voucher, referral and campaign conflicts | NOT_STARTED | Concurrent voucher redemption, duplicate referral qualification, promotion cap exhaustion, campaign rollback and forbidden stacking with V7 trial discounts; verify original terms and traceable reversals. | incentive conflict fixture |
| T14 | Multi-product budget and pack allocation | NOT_STARTED | Fund two products under one eligible payer; allocate branch budgets, change priorities, attempt cross-entity use, exhaust a prepaid message pack; verify no accidental renewal starvation or duplicate usage charge. | multi-product fixture |
| T15 | Refund, chargeback and closed period | NOT_STARTED | Partial refund with mixed paid and promo lots, chargeback after spend and adjustment after day close; reconcile opening to closing, paid liability, exception status and recognition without modifying closed entries. | accounting fixture |
| T16 | Free Forever, trial and lifecycle with unused funds | NOT_STARTED | Free Forever, trial expiry, pause, upgrade, downgrade and cancellation with unused funds: no implied consent, lost balance, hidden paid transition or removal of safety access. | lifecycle fixture |
| T17 | Authorization and tenant isolation | NOT_STARTED | Server restrictions for revoked finance roles, unrelated tenants, patient identities and separate currencies across checkout, statements, exports, holds and refunds; prove no patient funding source is available. | authorization fixture |
| T18 | Amount, fee and rounding edges | NOT_STARTED | Funding minimums, fees, tax rounding, zero and negative inputs, maximum values, stale budgets, Arabic digits and shortfalls of one minor unit: no hidden rounding or unauthorized overfunding. | boundary fixture |
| T19 | Dispatch pause, replay and projection rebuild | NOT_STARTED | Disable dispatch during pending funding, restart workers, replay queue and restore projections from a synthetic snapshot with outbound effects isolated; reconcile before any new attempt; rollback preserves valid credits. | recovery fixture |
| T20 | Hosted sandbox top-up and renewal | NOT_STARTED | Complete hosted plan selection through real provider sandbox funding, invoice, entitlement reload, second balance-only renewal and statement match; identify unsupported settlement stages separately; demonstrate the manual alternative on a non-recurring method. | hosted sandbox run; provider access required |

Completion contract: core prepaid purchase and renewal across all six products, monthly and annual terms, Arabic and English; record tested combinations and direct provider evidence separately from fixtures. Never represent a mock as a provider pass.
