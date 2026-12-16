# S02 reservation / expiry semantics — requirement-by-requirement analysis (16 Dec 2026)

Read-only analysis of the Clinic checkout at `e2e3d6ba689780ff365cdbdb6644224ff70b18b9`
(also covering the two S02 commits `cff15cd8` → `e2e3d6ba`). No Clinic code was changed by this
review; no Clinic tests were re-run — the test counts below are the committed suites, inspected
read-only. All `apps/...` paths are relative to the Clinic checkout; `_docs/v6-acceptance/...`
paths are relative to this workspace.

**Requirement text analysed**

- Frozen V6 prompt, `_docs/v15-v16-acceptance/V15_V16_MASTER_PROMPT.txt:396`:
  "S02 — meter uploads with atomic reservation, checksum-aware deduplication within authorized
  scope, expiry, finalization, deletion, failed retries and reconciliation against storage. Test
  exact cap and one byte over with concurrent requests."
- Refreshed closure language, `_docs/post-v19-acceptance/POST_V19_ENTERPRISE_CLOSURE_PROMPT.txt:47`:
  "shared tenant-bound accounting and atomic reservation, delta on replace, delete credit, scoped
  deduplication, failed upload cleanup, thumbnails, expiry, reconciliation and safe rebuild."
- Register row `_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:154` (S02): status
  `FIXTURE_TESTED + local integration`; "expiry OPEN", "checksum dedupe core built (#278; not
  wired)", remaining work "wire dedupe core to upload path; expiry semantics; org-backup restore
  metering redesign; run a reconciliation report". Latest S02 checkpoints: `:106` (#272),
  `:108` (#276), `:110` (#277 reconciliation), `:112` (#278 dedupe core + org-backup rationale).

**Bottom line.** The implementation is a synchronous, transaction-scoped **admission check**, not a
two-phase reservation. There is no pending/reservation state anywhere in the storage schema, so
"expiry" has nothing to expire: it is **NOT_APPLICABLE to the current design** (evidence in §4),
not a missing feature of an existing reservation store. Of the eight requirement words, only
"expiry" is inapplicable; the rest are PARTIAL because atomicity, cleanup and dedupe wiring do not
cover every upload path.

| Requirement | Verdict at `e2e3d6ba` | Short reason |
|---|---|---|
| Atomic reservation | PARTIAL | Real tx-scoped advisory-lock admission exists and is concurrency-tested, but it is not a reservation with a lifecycle, and only 6 of 22 quota call sites pass `tx` to it. |
| Expiry | NOT_APPLICABLE (current design) | No reservation/pending state exists; the advisory lock is transaction-scoped and auto-released. No `expiresAt`/sweeper in the storage path. |
| Finalization | PARTIAL | DB row + gauge commit atomically on the 6 tx paths; blob storage is not covered by the transaction (orphan/overwritten blobs on rollback, processing finalizes after writing blobs). |
| Deletion credit | PARTIAL | Credits exist for patient/encounter/prescription/operation deletes, but run outside any transaction/lock; thumbnail bytes are not credited; some decrements swallow errors. |
| Failed retry cleanup | PARTIAL | `attachDocument` deletes its blob on tx failure (best effort); other paths have no compensation; failed processing retries can leave blobs written before the quota check. |
| Reconciliation | PARTIAL | Pure bigint core + `FreeForeverService.storageReconciliation` exist (7 tests), read-only, DB-gauge vs DB size columns only; no controller route, no scheduled run, never run on data, no repair/rebuild, thumbnails excluded by construction, org-backup restore unmetered. |
| Dedupe (checksum-aware, scoped) | BUILT, NOT WIRED | Core `storage-dedupe.core.ts` (17 tests) is imported only by its own test; upload paths never call it and do not set `sha256` on attach. |

Enforcement itself sits behind `clinic.free_forever_v1`, registered `class: "Launch-locked"`,
`launchLocked: true` (`apps/api/src/feature-flags/feature-flag-keys.ts:392-399`). Everything below
is inert until founder approval / an isolated test override. No deployed evidence exists.

---

## 1. What "atomic reservation" actually is here

`FreeForeverService.assertCanStoreBytes(tenantId, bytes, opts)` —
`apps/api/src/free-forever/free-forever.service.ts:324-345`:

1. returns immediately if `bytes` is non-finite or `<= 0`, or the org is not active/enrolled
   (`isActive`, `:51-55`), or `getLimit(tenantId, "storage_mb")` is null (`:332-333`);
2. **only when `opts.tx` is provided**, calls `lockTenantQuota(tx, tenantId)` (`:331`);
3. reads `Tenant.storageBytesUsed` through `tx` (`:334-336`), compares
   `used + bytes > limitMb * 1024 * 1024` (`:337-338`), throws `FreeForeverLimitException`
   (402, `FREE_FOREVER_LIMIT_REACHED`, `upgradeIntentPath`, `:32-36`, `:339-343`).

`lockTenantQuota` is `SELECT pg_advisory_xact_lock(hashtext('free-forever:' || tenantId))`
(`apps/api/src/common/tenant-quota-lock.ts:10-12`). It is held until the caller's transaction ends
and is released automatically by PostgreSQL on COMMIT or ROLLBACK.

This is a **synchronous admission reservation**: for the duration of the transaction the tenant's
byte decision is serialised and the gauge is read through that same transaction. It is not a
reservation object: nothing is written as "pending", no token identifies a hold, no capacity is
earmarked between check and write beyond the transaction itself, and no code path finalises or
expires a hold.

### 1.1 Where it is actually atomic (6 of 22 call sites pass `{tx}`)

| Call site | Locked tx? | What commits together |
|---|---|---|
| `patients.service.ts:880-929` `attachDocument` | Yes, inside `$transaction` at `:905` (plus a non-tx fast pre-check at `:898`) | re-check + `patientDocument.create` (`:906-918`) + gauge `+file.size` (`:920`) |
| `patients.service.ts:813-855` `attachNationalIdDocument` | Yes (only when `delta > 0`, `:835`) | quota + blob put + `patient.update` + gauge delta (`:837-848`) |
| `patients.service.ts:1024-1060` `cropDocument` | Yes when `delta > 0` (`:1046`) | quota + in-place blob overwrite + row size update + gauge delta (`:1048-1053`) |
| `patients.service.ts:1065-1108` `cropEncounterDocumentForPatient` | Yes when `delta > 0` (`:1093`) | same shape (`:1095-1100`) |
| `encounters.service.ts:1169-1233` `uploadDocument` | Yes (`:1213`) | quota + blob put + `encounterDocument.create` + gauge `+file.size` (`:1214-1230`) |
| `marketplace/kiorly-import.service.ts:239-243` import documents | Yes, caller's import tx | quota + blob put + `patientDocument.create` + gauge delta |

Concurrency evidence: `free-forever.integration.test.ts:88-107` sets the gauge to cap−1, runs
three concurrent transactions that each call `assertCanStoreBytes(..., {tx})` and increment by
1 byte, and asserts exactly one fulfilled, gauge = cap, and a subsequent 1-byte call rejects.
`free-forever.service.node.test.ts:223-231` asserts the tx path issues the
`free-forever:<tenantId>` lock. Register records free-forever node 38/38 and integration 7/7
(`CLOSURE_REGISTER_V6.md:154`).

### 1.2 Where it is not atomic (16 call sites without `tx`)

These call `assertCanStoreBytes(tenantId, bytes)` with no transaction, then write the blob, then
update the row and the gauge as separate statements: `invoices.service.ts:616,689` (logos),
`auth.service.ts:493` (avatar), `expenses.service.ts:181` (proof),
`marketplace-provider-profile.service.ts:230` (photo), `operations.service.ts:1233` (document),
`document-processing.service.ts:162,189` (image/PDF growth), `clinician-verification.service.ts:442`,
`hr.service.ts:746` (ID doc), `clinical-orders.service.ts:43` (results PDF),
`kiorly-billing-payments.controller.ts:71` (transfer proof), `onboarding/imports.service.ts:175,210`
(import file/report), `front-desk.service.ts:468` (transfer receipt), and the unlocked pre-check
`patients.service.ts:898`. Two concurrent requests on any of these can both read the same
`storageBytesUsed`, both pass the check, and both increment afterwards — the 250 MB cap is
exceedable there, and a crash between row update and gauge update drifts the gauge. Delta-on-replace
paths also read the previous size outside any lock, so concurrent replacements can both charge
against the same prior size.

So "atomic reservation" is **PARTIAL**: proven on patient/encounter document attach, crop, national
ID and kiorly-import documents; implemented elsewhere only as an unlocked check-then-act.

---

## 2. The gauge being reserved against

`Tenant.storageBytesUsed` (`apps/api/prisma/schema.prisma:1365`, `BigInt @default(0)`) is the only
storage accounting state. It is incremented/decremented by `adjustTenantStorageBytes`
(`apps/api/src/storage/processing/storage-usage.ts`, a Prisma `increment`), and reported by
`measureUsage` as `ceil(storageBytesUsed / 1024 / 1024)` (`free-forever.service.ts:81-86`).
Per-document sizes are persisted on `sizeBytes`/`originalSizeBytes`/`*SizeBytes` columns (added
across #253–#272) purely as the source for the gauge and for reconciliation. There is no table,
column, status or queue describing an in-flight upload or a held amount: `grep` for
reservation/pending/`expiresAt` in `apps/api/src/free-forever/` gives no storage-reservation hit,
and the schema's only `*Reservation*` model is `CreditReservation` (wallet credit, unrelated).

---

## 3. Finalization

Finalization point on the tx paths is the PostgreSQL COMMIT: the row insert/update and the gauge
update share the transaction, and the advisory lock is released then. A rollback discards both.

Blob storage is not part of that transaction, so finalization is only partial:

- **`attachDocument`** (`patients.service.ts:898-926`): blob is written before `$transaction`; if
  the in-tx quota re-check, insert or gauge update throws, the `.catch` deletes the just-written
  blob (`:924`). Cleanup is best-effort (`.catch(() => undefined)`): a failed delete leaves an
  orphaned blob. Two concurrent uploads at the cap may both have written blobs before one loses.
- **`uploadDocument`** (`encounters.service.ts:1210-1231`): `uploads.put` happens *inside* the
  transaction callback (`:1214`). If the transaction fails after the write (insert/gauge error,
  connection loss), there is no compensating delete → orphan blob; DB and gauge stay consistent.
- **`cropDocument` / `cropEncounterDocumentForPatient`** (`patients.service.ts:1044-1054`,
  `1091-1101`): `uploads.put` **overwrites the same storage key in place** inside the transaction
  (`:1048`, `:1095`). If the row update or gauge adjustment then fails and the transaction rolls
  back, the old DB row/size and gauge remain but the object at `relativePath` is already the new
  crop, and nothing restores the old bytes.
- **`attachNationalIdDocument`** (`patients.service.ts:834-851`): new blob written inside the tx
  with no catch; rollback leaves an orphan. The old blob is deleted only after commit (`:850-852`).
  `kiorly-import.service.ts:240-243` also writes inside the tx; the import tracks `blobs` for
  later cleanup — check the import failure path before relying on it.
- **Document processing** (`document-processing.service.ts:130-218`): thumbnails, optional
  `orig/` copy and the processed body are written to storage *before* the quota check
  (`:155-163`, `:172-190`) and before the row update (`:202-218`). If `assertCanStoreBytes`
  rejects or the row update fails, the catch (`:225-234`) marks the job retryable/failed and the
  row `FAILED`, but never removes the already-written blobs or reconciles sizes. The worker
  retries (`failJob`, `:232-248`: up to 5 attempts, exponential backoff capped at 30 min); a
  retry after a pre-check failure re-reads the row (possibly seeing partially rewritten storage)
  with the old billed `sizeBytes`.

---

## 4. Expiry — evidence-based judgment

**Judgment: NOT_APPLICABLE to the S02 design as it stands at `e2e3d6ba`.** There is no reservation
state to expire.

Evidence:

1. The only lock is `pg_advisory_xact_lock` (`tenant-quota-lock.ts:12`), held by the caller's
   transaction; PostgreSQL releases it on commit or rollback. There is nothing to clean up after
   a timeout and no orphaned hold that can outlive a connection/transaction.
2. Capacity is checked against `Tenant.storageBytesUsed`, which reflects **already persisted**
   rows; it is not a sum of held/pending reservations (`free-forever.service.ts:334-338`).
3. No storage reservation model/field, status enum, `expiresAt`, lease, or sweeper exists in
   `apps/api/prisma/schema.prisma` for storage or in `apps/api/src/free-forever/**`.
4. Upload paths are fully synchronous request → blob → DB tx; there is no pre-signed direct-to-
   storage URL, asynchronous finalize endpoint, or pending-upload row that would need a TTL.

What "expiry" *would* mean if an asynchronous reservation is introduced later (not present
today): a `StorageReservation`-style row with `tenantId`, `bytes`, `status` (PENDING / FINALIZED /
EXPIRED), `expiresAt`, idempotency key; `assertCanStoreBytes` would have to count
`storageBytesUsed + SUM(PENDING bytes)` under the same advisory lock; finalisation would convert
PENDING → FINALIZED and add to the gauge in one tx; a sweeper would mark stale PENDING rows
EXPIRED (or release them) with the same lock and be idempotent; reconciliation would include
pending rows. That is a design change, not a bug fix, and it is only needed if uploads become
two-phase (e.g. direct-to-object-storage with delayed confirmation).

Two related things that are **not** reservation expiry and should not be conflated with it:
the `free_forever_v1` feature flag lock; and over-quota states caused by accumulated drift or
leaked credits — those need the reconciliation/repair work in §8, not a TTL. There is also a
separate "grace policy / reset date" display requirement in the V6 prompt (`V15_V16_MASTER_PROMPT.txt:395`)
that is plan/lifecycle presentation, not reservation expiry.

**Recommended minimal next step:** record in the closure register that reservation-expiry is
**NOT_APPLICABLE (synchronous transaction-scoped check; no reservation state exists)** rather than
leaving S02 "expiry OPEN" as if a store were missing. This worker cannot edit the register; the
Lead should decide and update the S02 row / checkpoint on integration. Do not build a TTL,
sweeper or reservation table unless a two-phase upload flow is adopted.

---

## 5. Deletion credit

- `PatientService.removeDocument` (`patients.service.ts:970-998`): deletes the `patientDocument`
  row, best-effort deletes the blob + original + both thumbnails, then credits
  `sizeBytes + (originalRelativePath ? originalSizeBytes : 0)` via `adjustTenantStorageBytes(this.prisma, ...)`
  (`:996`) **outside any transaction and without the quota lock**. If the process dies or the
  gauge update fails after the row delete, the credit is lost permanently (gauge overstates).
- `removeEncounterDocumentForPatient` (`patients.service.ts:1000-1022`): same non-transactional
  row delete (`:1019`) then gauge `-doc.sizeBytes` (`:1020`); only `sizeBytes` is credited.
- Encounter `removeDocument` (`encounters.service.ts:1257-1273`) and
  `deletePrescriptionDocuments` (`encounters.service.ts:754-763`) do the same: `delete`/`deleteMany`,
  blob delete, then gauge decrement as separate statements.
- Replace paths credit only the byte delta (e.g. national ID `:820-822` + `:847`) — usually
  after a previous size read outside a lock; old blobs are deleted on a best-effort basis.
- **Thumbnail credit gap (known, confirmed):** processing bills `nextBody + thumbBytes + origStoredBytes`
  into the gauge (`document-processing.service.ts:160-163`) but stores only the processed
  `nextBody.length` in `row.sizeBytes` (`:202-210`), while image deletion credits only
  `row.sizeBytes` (+ original) — the thumbnail bytes billed at processing are never credited on
  delete. Thumbnail sizes are not persisted in the schema, so nothing can even compute the credit.
- `operations.service.ts:1524` decrements the gauge with `.catch(() => undefined)` — a failed
  credit is silently swallowed. `createClinicalPhotoMeta` (`patient-360.service.ts:769-801`)
  creates a `patientClinicalPhoto` and adds `sizeBytes` to the gauge without calling
  `assertCanStoreBytes`; it currently has no call site in `apps/api/src`, so this is a latent
  gap if it is ever wired, not an active bypass.

Credit is applied per-row and unconditionally; because dedupe is not wired there is no shared-blob
reference counting to worry about yet — but any future dedupe that makes two rows share one blob
must add refcounting (or copy-on-delete) before the current unconditional blob deletion becomes
safe.

---

## 6. Failed retries and cleanup

- `attachDocument`: covered by the `.catch` at `patients.service.ts:923-925` (delete blob on any
  tx failure). The outer fast pre-check at `:898` refuses before writing. This is the only upload
  path with an explicit compensating delete.
- `attachNationalIdDocument`, `uploadDocument`, both crops, kiorly-import: blob writes inside the
  transaction but no compensating delete on rollback (see §3); crops can additionally leave the
  in-place object out of sync with the DB/gauge.
- `document-processing.service.ts` as above: writes before quota check; failure/retry does not
  remove written thumbnails/original/processed bodies.
- No idempotency key on uploads; a client retry after a commit-unknown response re-uploads and is
  charged again (dedupe not wired), and a retry after a failed tx simply repeats with the same
  pre-check (fine for `attachDocument`; unlocked paths remain racy).

---

## 7. Reconciliation against storage

- Pure core `apps/api/src/free-forever/storage-reconciliation.core.ts:58-79`:
  `reconcileStorage({recordedBytes, sources})` sums sources in `bigint`, sets
  `difference = recordedBytes - expectedBytes`, `ok = difference === 0n`;
  `reconciliationToNumbers` maps to plain numbers. 7 node tests in
  `storage-reconciliation.core.node.test.ts`.
- Service `FreeForeverService.storageReconciliation(tenantId)`
  (`free-forever.service.ts:95-301`): read-only; fetches the tenant gauge and aggregates 16
  sources — `patientDocument`/`encounterDocument` (`sizeBytes` + non-null `originalSizeBytes`),
  `patientClinicalPhoto.sizeBytes`, `patient.nationalIdDocSizeBytes`, `expense.proofSizeBytes`,
  `clinicalOrder.resultsPdfSizeBytes`, `employee.idDocSizeBytes`, `user.avatarSizeBytes`,
  `revenueEntry.transferReceiptSizeBytes`, `clinic.invoiceLogoSizeBytes`,
  `clinic.prescriptionLogoSizeBytes`, `importJob.fileSizeBytes`, `importJob.reportSizeBytes`,
  `operationDocument` (+ originals), `clinicianVerification.documentKeys` JSON `sizeBytes`,
  `marketplaceListing.profileJson.photoSizeBytes`. It never updates the gauge.
- Limits: a grep for `storageReconciliation` across the Clinic repo finds only the service method
  — no controller route, no cron/scheduler caller, no CLI; it has not been run against real data
  (register: "read-only; not yet run against data"). It compares the gauge with **DB-persisted
  size columns**, not with actual object-storage bytes; there is no listing/recompute against
  storage blobs. Thumbnail bytes are not persisted, so the result carries an explicit
  `unreconciledNote` (`:28-29`, `:212-213`) and any processed image can show a positive
  difference that reconciliation cannot explain. Admin org-backup restore is intentionally
  unmetered (#278 rationale) and so is not in the source list either. There is no repair/rebuild
  ("safe rebuild") action.

---

## 8. Dedupe (checksum-aware, authorized scope)

- `storage-dedupe.core.ts`: `sha256Hex` (`:39-41`), `findDuplicateDocument` (`:53-68`: match only
  when both normalized SHA-256 and exact `sizeBytes` match; null/blank hashes never match),
  `dedupeDecision` (`:74-83`: `DUPLICATE` → `chargeBytes: false`, `NEW` → `true`). 17 node tests
  in `storage-dedupe.core.node.test.ts`. Purity: caller supplies already tenant-scoped rows; the
  core never touches the DB.
- **Not wired:** the only importer of `storage-dedupe.core` in `apps/api/src` is its own test
  (`grep` over non-test sources finds none). No upload path computes a hash before billing,
  consults duplicates, or skips the gauge increment. `PatientDocument`, `EncounterDocument`,
  `OperationDocument` and `PatientClinicalPhoto` do have a `sha256 String?` column
  (`schema.prisma:2383,2913,3255,3736`), but `attachDocument` (`patients.service.ts:906-918`)
  inserts without setting it; it is only populated later by document processing
  (`document-processing.service.ts:202-206`). So even a wired dedupe would only see hashes for
  processed documents unless attach/upload paths compute and store the hash. Non-document uploads
  (avatars, logos, proofs, receipts, etc.) have no checksum logic at all.

---

## 9. Remaining S02 gaps (short list)

1. **Atomic reservation:** only 6 of 22 `assertCanStoreBytes` call sites pass `{tx}`; the other 16
   are unlocked check-then-act with gauge updates outside any transaction (§1.2). Delta-on-replace
   prior-size reads are also outside a lock.
2. **Finalization / blob cleanup:** blob storage is outside the DB transaction; orphans on
   rollback in encounters upload, national-ID, kiorly-import; in-place crops can leave blob bytes
   out of sync with DB/gauge; processing writes before the quota check and failed retries leave
   blobs behind.
3. **Deletion credit:** done outside a transaction/quota lock (lost credit on failure);
   thumbnail bytes never credited and not persisted; `operations` delete swallows errors;
   `createClinicalPhotoMeta` adds gauge without a quota check (currently uncalled).
4. **Reconciliation:** read-only DB-vs-DB only; no route/run/schedule; never run on data; no
   comparison with actual storage objects; thumbnail bytes excluded by design; org-backup restore
   unmetered; no repair/rebuild.
5. **Dedupe:** core built and tested, not wired to any upload path; attach does not compute/store
   `sha256`; no refcounting design for shared blobs on delete; retries double-charge duplicates.
6. **Expiry:** not a feature gap — N/A for the synchronous design (§4). Register wording still
   says "expiry OPEN".
7. **Activation evidence:** `clinic.free_forever_v1` is Launch-locked OFF; no deployed TEST
   evidence; one unmetered site remains (admin org-backup restore, needs tx redesign).

## 10. Recommended minimal next steps

1. **Expiry (this assignment):** close "expiry semantics" as **NOT_APPLICABLE** in the closure
   register with the §4 reason — no pending state exists; the transaction-scoped advisory lock
   is released by PostgreSQL. Do not build a TTL/sweeper unless a two-phase upload flow is
   adopted; if it ever is, use the reservation sketch in §4.
2. **Highest-value real S02 work (in order):** wrap the remaining upload + gauge updates in the
   same `$transaction` with `lockTenantQuota` (start with the 16 unlocked call sites), move
   delete credit into the same transaction with the row delete, add compensating blob cleanup
   for rollback paths, persist thumbnail sizes so deletion can credit them, then wire
   `storage-dedupe.core` into attach/upload with `sha256` computed at write and shared-blob
   refcounting, then expose `storageReconciliation` via an operator-only read route / scheduled
   report and run it on data (plus a rebuild action).
3. Leave the frozen V6 S02 wording untouched (it is the requirement, not a changelog).

---

## Verification

- Workspace branch `swarm/s02-expiry-semantics` at base `0735722c`.
- Only this document is added; no code or register edits.
- `node --test platform/test/v6-acceptance-manifest-integrity.test.ts` — pass, 6/6 tests
  (16 Dec 2026, Node test runner, exit 0).
