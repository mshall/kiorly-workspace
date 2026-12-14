# 11 — Migration Center (Clinic enterprise)

**Evidence:** FIXTURE_TESTED (node + integration, synthetic Postgres)  
**Flag:** `clinic.ops_depth_v4` (writes gated; preview/dry-run always readable)  
**AWS data:** Additive `OpsMigrationPatient` links only; incremental seed; no Dr Ahmed / S3 wipe.

## Patient CSV pipeline (V6)

| Step | API | Behaviour |
|---|---|---|
| Preview | `POST /api/v1/ops-depth/migration/patients/preview` | Side-effect free plan (`ImportPlan`) |
| Dry-run | `POST /api/v1/ops-depth/migration/patients/dry-run` | Merges client fingerprints + `OpsMigrationPatient` rows |
| Commit | `POST /api/v1/ops-depth/migration/patients/commit` | **Materialises `Patient` rows** idempotently; audits `OPS_MIGRATION_COMMIT` |

### CSV rules

- RFC4180-style parse (`parseCsvRecords`): quoted commas in names (e.g. `"Hassan, Jr"`).
- Required: `phone` (or `mobile`), `firstNameEn` (or `name`).
- Optional **`openingBalanceMinor`**: when column present, missing/invalid amounts **reject**; **zero is valid** (V6-001…004 parity with opening-balance import core).
- Idempotency: stable fingerprint `phone|nationalId|firstNameEn`; persisted in `OpsMigrationPatient` per tenant.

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

- `csv-import-preview.node.test.ts`, `ops-depth-migration-patients.integration.test.ts`, `waitlist-recovery.node.test.ts`.