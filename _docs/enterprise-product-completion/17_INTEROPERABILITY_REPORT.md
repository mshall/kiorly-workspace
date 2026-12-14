# 17 — Interoperability report (Agent 9)

**Programme:** Kiorly Enterprise Product Completion  
**Date:** 2026-12-14  
**Repo:** `mshall/kiorly-clinic` PR #194, branch `feat/enterprise-mpi` (interop scaffolds ship in the same commit as MPI)  
**Evidence:** BUILT + FIXTURE_TESTED (node tests); not partner-certified; AWS TEST deploy UNVERIFIED until CI green.

## #193 recovery (14 Dec 2026)

PR #193 (`feat/enterprise-interoperability`, closed unmerged) pointed at commit `5cf5de63`, the same MPI + interop commit as #194 (`feat/enterprise-mpi`). Tree comparison showed **nothing missing** from #194: all interop files (`enterprise-interop/*`, `contracts/v1/*.schema.json`, `customer-export-manifest.core.ts`) are on #194. Interop is **not orphaned**; it lands with #194. Recovery fixes applied on #194 (`96ff5578`): `BoundedObjectPipe` on the HL7 preview free-form body, flag registry/catalogue-pending/`Docs/FEATURE_FLAGS.md` entries for `clinic.enterprise_interop`, and `enterprise-interop` registered in `platform/module-contexts.ts`.

## Scope (sections 22 / 39 programme slice)

Interop surfaces for Clinic enterprise wave: canonical mappings, synthetic adapters, versioned partner webhook scaffolding. No Control Center, no IdP switch, no Cairo EG prod flip.

## Maturity matrix

| Surface | Label | Notes |
|--------|--------|-------|
| FHIR R4 patient bundle (E12) | **BUILT** | Existing `fhir/r4` read-only export; ICD-10 only; no SNOMED dump; `FHIR_EXPORT_ENABLED` |
| HL7 v2 ADT^A04 | **SYNTHETIC_VERIFIED** | `enterprise-interop/hl7-v2-synthetic.adapter.ts`; pipe message; no MLLP listener |
| DICOM Modality Worklist | **ADAPTER_DESIGNED** | JSON stand-in `dicom-mwl-synthetic.adapter.ts`; no SCP |
| Accounting webhook | **ADAPTER_DESIGNED** | JSON Schema `contracts/v1/accounting-ledger-event.schema.json` v1.0.0 |
| LIS ORU profile | **ADAPTER_DESIGNED** | `contracts/v1/lis-oru-observation.schema.json` |
| PACS study status | **ADAPTER_DESIGNED** | `contracts/v1/pacs-study-status.schema.json` |

All integration contracts explicitly set `partnerCertified: false`.

## API (`clinic.enterprise_interop` launch-locked OFF)

| Method | Path | Gate |
|--------|------|------|
| GET | `/api/v1/enterprise/interop/status` | Read maturity catalog |
| GET | `/api/v1/enterprise/interop/integration-contracts` | Group admin; contract list |
| POST | `/api/v1/enterprise/interop/preview/hl7-adt` | Flag ON |
| POST | `/api/v1/enterprise/interop/preview/dicom-mwl` | Flag ON |
| GET | `/api/v1/enterprise/interop/customer-export-manifest/preview` | Flag ON |

## Tests

- `apps/api/src/enterprise-interop/enterprise-interop.node.test.ts` — 4 assertions (HL7 segments, contract list, manifest schema, MWL item).

## Blockers / next

1. **Contracts pin:** Schemas live in Clinic repo; promote copies into `kiorex-contracts` when programme requests a platform pin (not done in this slice).
2. **Real devices:** HL7 MLLP, DICOM C-FIND, and partner GL/LIS/PACS certification remain UNVERIFIED.
3. **FHIR:** No official HL7 validator run in CI for E12 (pre-existing gap).

## Residency

Export manifest preview accepts `residencyCell` for documentation only; does not change `deploymentCell` or market production binding.