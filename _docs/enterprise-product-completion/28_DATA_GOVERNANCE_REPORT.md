# 28 — Data governance report (Agent 9)

**Programme:** Kiorly Enterprise Product Completion  
**Date:** 2026-12-14  
**Repo:** `mshall/kiorly-clinic` branch `feat/enterprise-mpi`  
**Evidence:** BUILT + FIXTURE_TESTED; additive migration only; Dr Ahmed Shall live org unchanged (flags OFF).

## MPI / duplicate merge (discovered behaviour)

| Control | Implementation | Evidence |
|---------|----------------|----------|
| No merge on phone alone | `double-linked-patients.ts` + `isSafeAutoMergeCluster` requires compatible names | Existing + unchanged rules |
| Placeholder phones ignored | `isPlaceholderPatientPhone` (000…, 111…) | Existing |
| Manual / safe merge | `Patient360Service.mergePatients` + admin safe merge | Audit `patient.merge`; outbox `PatientIdentityMerged` |
| Review queue | **NEW** `GET /enterprise/mpi/review-queue` aggregates duplicate clusters, import `PENDING_REVIEW`, intake `PATIENT_DUPLICATE_REVIEW_FLAGGED` | BUILT |
| Historical IDs | **NEW** `PatientMergeLineage` + resolve/list APIs | Additive migration `20271214193000_enterprise_mpi_lineage` |
| Controlled unmerge | Demographics-only when `clinicalMoveCounts` all zero; flag `clinic.enterprise_mpi` | FIXTURE_TESTED `mpi-unmerge.core.ts` |

## Schema (additive)

`PatientMergeLineage`: survivor id, merged (retired) id, MRN, merge audit id, JSON clinical move counts, optional unmerge audit.

Merge path records counts **before** row moves and writes lineage in the same transaction as `patient.merge`.

## API (`clinic.enterprise_mpi` launch-locked OFF)

| Method | Path | Gate |
|--------|------|------|
| GET | `/api/v1/enterprise/mpi/status` | Flag status |
| GET | `/api/v1/enterprise/mpi/review-queue` | Group admin / group supervisor |
| GET | `/api/v1/enterprise/mpi/patients/:id/resolve` | Historical id → survivor |
| GET | `/api/v1/enterprise/mpi/patients/:id/historical-ids` | Retired charts for survivor |
| POST | `/api/v1/enterprise/mpi/lineage/:id/unmerge` | Flag ON + group admin |

## Data portability

- **Existing:** Admin data explorer SQL/documents/full ZIP + `manifest.json` (S3-safe; incremental seed policy unchanged).
- **NEW prep:** `customer-export-manifest.core.ts` — v1 manifest template (`kiorly.clinic.customer-export-manifest.v1`) for authorized group-admin export; does not replace explorer jobs.

## Governance rules honoured

- No auto-merge on phone-only clusters in review queue (unsafe clusters surface as HIGH priority).
- No production patient/S3 wipe; migration is additive.
- EG prod / Cairo cell not touched (residency gate).
- EMPI platform persistence (`kiorex-platform` empi module) remains separate; Clinic tenant MPI is org-scoped lineage, not a second EMPI engine.

## Tests

- `mpi-unmerge.node.test.ts` (3)
- `mpi-review-queue.node.test.ts` (1)
- Patient identity merge integration test updated for constructor only (lineage requires DB for full path — follow-up integration optional).

## Blockers / next

1. **UI:** No Identity Resolution Center / MPI inbox screen (API-only slice).
2. **Full clinical unmerge:** Blocked by design when clinical rows moved; ops playbook not written.
3. **Backfill:** Pre-existing merges have no lineage rows until re-merge or one-off backfill job (not shipped).
4. **Platform EMPI:** KUPID / cross-provider merge-unmerge in `kiorex-platform` still out of scope for Clinic-only flags.