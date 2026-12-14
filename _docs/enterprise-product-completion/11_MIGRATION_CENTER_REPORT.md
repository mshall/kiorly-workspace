# 11 — Migration Center (Clinic enterprise)

**Evidence:** FIXTURE_TESTED (node + integration, synthetic Postgres)  
**Flag:** `clinic.ops_depth_v4` (writes gated; preview/dry-run always readable)  
**AWS data:** Additive `OpsMigrationPatient` links only; incremental seed; no Dr Ahmed / S3 wipe.

## Patient CSV pipeline (V6)

| Step | API | Behaviour |
|---|---|---|
| Preview | `POST /api/v1/ops-depth/migration/patients/preview` | Side-effect free plan (`ImportPlan`) |
| Dry-run | `POST /api/v1/ops-depth/migration/patients/dry-run` | Compares against persisted `OpsMigrationPatient` rows only (client `committedFingerprints` hints are **ignored**) |
| Commit | `POST /api/v1/ops-depth/migration/patients/commit` | **Materialises `Patient` rows** idempotently; audits `OPS_MIGRATION_COMMIT` |

### CSV rules

- RFC4180-style parse (`parseCsvRecordsDetailed`, strict): quoted commas in names (e.g. `"Hassan, Jr"`), escaped quotes, embedded newlines, BOM/CRLF; physical line numbers in errors.
- **Structural validation (R05–R07, `csv-import.core.ts` + `csv-import-preview.core.ts`):** every row must have exactly the header's column count (`1,A,500,000` in a 3-column schema → `COLUMN_COUNT` reject, never amount 500; extra columns are never silently dropped); quotation syntax is validated (`3,B,500"`, stray quote mid-field, text after closing quote, unterminated quote → `MALFORMED_QUOTE` reject); empty/whitespace `name` (`2,,500`) → `REQUIRED` reject. A bad row never poisons neighbouring good rows. Patient CSV rows reject with `COLUMN_COUNT_MISMATCH` / `MALFORMED_QUOTE`.
- Leading whitespace before an opening quote (`a, "b"`) is treated as malformed (strict RFC4180) — operators must re-export.
- Required: `phone` (or `mobile`), `firstNameEn` (or `name`).
- Optional **`openingBalanceMinor`**: when column present, missing/invalid amounts **reject**; **zero is valid** (V6-001…004 parity with opening-balance import core).
- Idempotency: stable fingerprint `phone|nationalId|firstNameEn`; **DB-authoritative** via `OpsMigrationPatient` `@@unique(tenantId, fingerprint)`. Client-supplied fingerprints can neither suppress nor forge a commit. A concurrent-commit unique violation maps to HTTP 409 `MIGRATION_CONCURRENT_COMMIT` (transaction rolled back).
- COMMITTED means `Patient` rows + link rows persisted in the same transaction as the job row.

### Rollback (`POST …/migration/jobs/:id/rollback`)

- Soft-deletes (`deletedAt`) patients created by the job **that have no subsequent activity** (encounters, appointments, operations, documents, invoices, payments, clinical orders, packages, waitlist, allergies, problems, letters) and frees their fingerprint so the file can be re-imported. Never hard-deletes PHI, never touches S3.
- Patients with later activity are **retained** (fingerprint stays committed); job status becomes `ROLLED_BACK_PARTIAL` and `report.rollback.retained[]` lists patient + reason. Fully reversed → `ROLLED_BACK`. Audited (`OPS_MIGRATION_ROLLBACK`, counts).

### Remaining rollback gaps (honest)

1. Edits made to a migrated patient's demographics after commit are **not** detected; such a chart is soft-deleted if it has none of the listed activity relations.
2. Activity relations not in the checked list (e.g. messaging/consent rows, photos, external refs) do not block reversal.
3. Opening balances are **not materialised** to the ledger, so there is nothing to reverse; ledger posting + reversal via `postRevenue` is a follow-up.
4. `OPENING_BALANCES` preview jobs have no domain effects; rollback only stamps the job.
5. Soft-deleted MRNs are not recycled; a re-import allocates new MRNs.
6. Integration test for materialise + rollback runs on GitHub Actions only (not run locally per CI policy).

### Opening balances

- Commit records `totalSourceMinor` / `totalImportedMinor` on `OpsMigrationJob` from accepted opening balances.
- **Ledger posting of opening balances** remains a follow-up (no `postRevenue` in this slice).

## Synthetic TEST flag enablement (Agent 10)

**Only throwaway tenants** (`[TEST]` name prefix or `(DEMO)`), never production PHI orgs.

1. **KX E2E org (kx-test):** `ensureKxE2eOrg` upserts `tenantFeatureFlag` `clinic.ops_depth_v4` = ON (`apps/api/prisma/kx-e2e-org.seed.ts`).
2. **Manual (synthetic tenant id `T`):**

```sql
INSERT INTO "TenantFeatureFlag" ("id","tenantId","key","enabled")
VALUES (gen_random_uuid()::text, :tenantId, 'clinic.ops_depth_v4', true)
ON CONFLICT ("tenantId","key") DO UPDATE SET "enabled" = true;
```

3. **Group admin API:** `PATCH /api/v1/admin/tenant-feature-flags/clinic.ops_depth_v4` body `{ "enabled": true }` (use only after confirming `isSyntheticTestTenant` — see `apps/api/src/feature-flags/synthetic-test-tenant.ts`).

## Waitlist recovery maturity (Clinic ops depth)

- **L2:** `v5-clinic-exceptions.core.ts` (no-show, waitlist offer, accept).
- **L2 (enterprise):** `waitlist-recovery.core.ts` — missed appointment → autofill offer → accept → visit; **one net collected amount** via `foldSnapshots` on transaction id (FIXTURE_TESTED).
- **Residual:** Nest persistence + UI for waitlist autofill (`clinic.waitlist_autofill` OFF on production).

## Tests

- `csv-import.node.test.ts` (R05–R07 regressions A/B/C + quoting edge cases), `csv-import-preview.node.test.ts`, `ops-depth-migration-patients.integration.test.ts` (materialise, DB-authoritative idempotency, rollback), `waitlist-recovery.node.test.ts`.
