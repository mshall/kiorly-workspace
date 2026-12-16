# S02 storage metering — remaining gap inventory (16 Dec 2026)

State verified today: `storage_mb` measured from `Tenant.storageBytesUsed`; the Free Forever
overlay exposes `storage_mb = 250` (#256 — before that `getLimit` was null and the cap was a no-op);
byte-exact quota enforced under the tenant quota lock on patient document attach, both crop paths,
encounter upload/delete, national-ID upload, prescription-document delete, encounter document
delete, image/PDF processing growth, and operation document upload; concurrent proof: 3×1 byte
from cap−1 → exactly one commit. Node 31/31; integration 7/7; wiring node 9/9.

## Unmetered upload sites (uploads.put with no adjustTenantStorageBytes in the file)
Counts are uploads.put call sites (grep, 16 Dec 2026):

| file | uploads.put | adjust calls |
|---|---|---|
| ~~onboarding/imports/imports.service.ts~~ metered by #272 (fileSizeBytes/reportSizeBytes) | 2 | 2 |
| ~~invoices/invoices.service.ts~~ metered by #270 (logo size fields) | 2 | 2 |
| ~~marketplace/marketplace-provider-profile.service.ts~~ metered by #269 (photoSizeBytes) | 1 | 1 |
| ~~marketplace/kiorly-import.service.ts~~ metered by #271 (import tx quota) | 1 | 1 |
| ~~hr/hr.service.ts~~ metered by #265 (idDocSizeBytes) | 1 | 1 |
| ~~front-desk/front-desk.service.ts~~ metered by #268 (transferReceiptSizeBytes) | 1 | 1 |
| ~~expenses/expenses.service.ts~~ metered by #260 (proofSizeBytes) | 1 | 1 |
| ~~clinician-verification/clinician-verification.service.ts~~ metered by #266 (ref sizeBytes) | 1 | 1 |
| ~~clinical/clinical-orders.service.ts~~ metered by #264 (resultsPdfSizeBytes) | 1 | 1 |
| ~~billing-platform/kiorly-billing-payments.controller.ts~~ metered by #276 (proof upload) | 1 | 1 |
| ~~auth/auth.service.ts~~ metered by #267 (avatarSizeBytes) | 1 | 1 |
| admin/data-explorer/org-backup.service.ts | 1 | 0 |

These files upload bytes but never change the gauge → `storage_mb` under-reports for them and the
250 MB cap does not see those bytes. Do not claim full storage accounting until they are wired
(or explicitly classified as non-tenant / not-billed).

## Other known gaps
- Thumbnail credit: image processing bills thumbs (`nextBilled` includes thumbBytes) but
  `removeDocument` credits only `sizeBytes` (+`originalSizeBytes` when an original exists) —
  deleting an image-processed document leaks the thumb bytes.
- Checksum-aware dedupe not built.
- Reservation expiry / finalization / reconcile not built (current quota is synchronous on the
  write path; no pending-upload reservation state).
- `measureUsage` `unmeasured` is now `[]` but the table above shows coverage is not universal.

Next: wire the 12 unmetered upload sites behind `assertCanStoreBytes` + `adjustTenantStorageBytes`
with a deletion credit; then thumbnail credit, dedupe, expiry, reconcile.


**Update (checkpoint 24):** expenses.service proof uploads are now metered (Expense.proofSizeBytes + quota delta, #260) — remaining unmetered = 11 files.

**Update (checkpoint 24):** expenses.service metered (#260); remaining unmetered = 11 files.
**Update (checkpoint 25):** clinical-orders.service results PDF metered (#264); remaining unmetered = 10 files.

**Update (checkpoint 26):** hr.service employee ID doc metered (#265); remaining unmetered = 9 files.

**Update (checkpoint 27):** clinician-verification document refs metered (#266); remaining unmetered = 8 files.

**Update (checkpoint 28):** auth.service avatars metered (#267); remaining unmetered = 7 files.

**Update (checkpoint 29):** front-desk transfer receipts metered (#268); remaining unmetered = 6 files.

**Update (checkpoint 30):** marketplace provider profile photos metered (#269); remaining unmetered = 5 files.

**Update (checkpoint 31):** invoices.service clinic logos metered (#270); remaining unmetered = 4 files.

**Update (checkpoint 32):** marketplace kiorly-import documents metered (#271); remaining unmetered = 3 files.

**Update (checkpoint 33):** onboarding import files + error reports metered (#272); remaining unmetered = 2 files.

**Update (checkpoint 34):** billing-platform manual-transfer proof upload metered (#276); remaining unmetered = 1 file (admin org-backup restore path).

**Update (checkpoint 36):** admin org-backup restore stays unmetered by design rationale (#278): re-import double-counting, gauge must match persisted row sizes, no tx boundary. Needs a tx redesign. Verified tests 42/42.
