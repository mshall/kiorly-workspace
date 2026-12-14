# 28 — Data governance report (Agent 9)

**Programme:** Kiorly Enterprise Product Completion  
**Date:** 2026-12-14  
**Repo:** `mshall/kiorly-clinic` branch `feat/enterprise-mpi`  
**Evidence:** BUILT + FIXTURE_TESTED (targeted: FF01, PL-04, inline-DTO ratchet, module-boundaries, MPI unmerge/review-queue, interop; api `tsc` clean); GitHub Actions CI pending on `96ff5578`; additive migration only; Dr Ahmed Shall live org unchanged (flags OFF).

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

## CI fixes after rebase onto #197 (14 Dec 2026)

- Rebased onto `aa64ccd4`; PL-04 / `enterprise_org` failures cleared by #197.
- `clinic.enterprise_mpi` and `clinic.enterprise_interop` added to `PENDING_CONTRACT_FLAG_KEYS`, `Docs/FEATURE_FLAGS.md`, and enforcement comments on both controllers.
- `enterprise-mpi` and `enterprise-interop` registered in `module-contexts.ts` (clinical).
- HL7 preview body bounded with `BoundedObjectPipe`.
- Preserved: `PatientMergeLineage`, review queue, demographics-only unmerge; no merge on phone alone, placeholder phones (`000…`/`111…`) never an identity.
- **Dr Ahmed Shall / AWS data impact:** additive migration only, flags launch-locked OFF, no seed/S3/document changes.

## Blockers / next

1. **UI:** No Identity Resolution Center / MPI inbox screen (API-only slice).
2. **Full clinical unmerge:** Blocked by design when clinical rows moved; ops playbook not written.
3. **Backfill:** Pre-existing merges have no lineage rows until re-merge or one-off backfill job (not shipped).
4. **Platform EMPI:** KUPID / cross-provider merge-unmerge in `kiorex-platform` still out of scope for Clinic-only flags.