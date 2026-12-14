# Enterprise Product Completion — Agent Handoff State

**Programme:** Kiorly Enterprise Product Completion & Commercial Excellence (V7→V10→Commercial V1.0)  
**Started:** 2026-12-14  
**Wave:** 0 (Discovery) → concurrent Wave 1 integrity where independent  
**Market:** Egypt primary; AWS TEST eu-central-1 only for deploy  
**Exclusions:** AI, Control Center, IdP switching, production deploy, Huawei EG prod changes

## Founder decisions locked (2026-12-14)

| Decision | Authorization |
|---|---|
| Deploy push without `[skip ci]` for eligible TEST ships | YES |
| Enable `clinic.ops_depth_v4` on synthetic TEST tenants | YES |
| Patient CSV row materialisation | YES |
| Full J01 01–21 on AWS TEST | YES |
| Remaining V6/enterprise items in master prompt | YES |
| Auto-merge eligible PRs after required checks | YES |
| Auto-deploy eligible releases to AWS TEST | YES |

## Agent roster

| Agent | Responsibility | Status |
|---|---|---|
| 1 | Programme orchestration, GitHub merge, AWS TEST deploy | ACTIVE |
| 2 | Financial engine, accounting, compensation | **Wave 1 L2 cores** — `feat/enterprise-financial-ledger` (reports 09/10/12) |
| 3 | Enterprise org, policies, workflows | **DELIVERED (Wave 0 slice)** — `feat/enterprise-organization`: schema + `/enterprise-org` API, docs 06/07, flag `clinic.enterprise_org` OFF |
| 4 | Clinic + Dental | LAUNCHED |
| 5 | Pharmacy, inventory, procurement | LAUNCHED |
| 6 | Laboratory + Radiology | ACTIVE — §28/§29 FIXTURE_TESTED slices on feat branches |
| 7 | Nursing, workforce, home healthcare | DELIVERED (PR open) |
| 8 | Patient experience, CRM, business websites | **DELIVERED (14 Dec)** — V6 web on `main` (`837b0e30`); search prefs [PR #235](https://github.com/mshall/kiorly-marketplace/pull/235); CRM [PR #190](https://github.com/mshall/kiorly-clinic/pull/190); business calc `1e5400b` **FIXTURE_TESTED**; reports `18_` / `19_` |
| 9 | Interoperability, data governance, integrations | DELIVERED (MPI lineage + interop scaffolds; flags OFF) |
| 10 | E2E, reliability, release verification | ACTIVE — J01 matrix + TEST plan (`23_`, `24_`, `27_`, `scripts/j01-aws-test-plan.sh`) |

## Baseline tips (Wave 0 start)

| Repo | Tip | Branch |
|---|---|---|
| kiorly-clinic | `c36a16b4` | main (AWS Deploy SUCCESS) |
| kiorly-pharmacy | `8de11a2` | main |
| kiorly-lab | `a7e2042` | main |
| kiorly-radiology | `48f8877` | main |
| kiorly-dental | `c9a4824` | main |
| marketplace (platform) | `92424682` | main (+ PR #235 search prefs) |
| account | `fc4e4c7` | depth/v5-identity-verify |

## Agent 1 orchestration snapshot (2026-12-14T02:57Z)

| Repo | Main tip | TEST deploy live | CI on tip |
|---|---|---|---|
| kiorly-clinic | `ce63827c` | **`c36a16b4` DEPLOYED_TEST** ([AWS run 49193387287](https://github.com/mshall/kiorly-clinic/actions/runs/49193387287)) | Main AWS deploy **FAILURE** on `ce63827c` — enterprise wave ahead of live TEST |
| kiorly-pharmacy | `8a6c0270` | `8de11a2` (pre-§27) | `5ef047f` **FAILURE** (OpenAPI drift); follow-up tip CI queued |
| kiorly-lab | `1a820773` | **DEPLOYED_TEST** ([kx-test 49199847250](https://github.com/mshall/kiorly-lab/actions/runs/49199847250)) | **SUCCESS** |
| kiorly-radiology | `df841bf1` | prior tip (`48f8877` era) | **FAILURE** — `reading-assignment.e2e` expects `FEATURE_DISABLED` while GA default ON |
| kiorly-dental | `c684fb3a` | prior tip (`c9a4824` era) | CI **in progress** after #27 merge |

Evidence files: `30_GITHUB_MERGE_MANIFEST.json`, `31_AWS_TEST_DEPLOYMENT_MANIFEST.json`.

**Not merged (charter):** Control Center / IdP platform & account PRs.

## Immediate Wave 0/1 priorities

1. Capability register + maturity matrix scaffolding — **08_PRODUCT_DEPTH_MATRIX.md** (Agent 4)
2. Patient CSV materialisation (Clinic Migration Center) — **BUILT / FIXTURE_TESTED** (`feat/enterprise-migration-patients`; see **11_MIGRATION_CENTER_REPORT.md**)
3. Synthetic TEST flag enable for `clinic.ops_depth_v4` — **kx-e2e-org.seed** + doc in report § Agent 10
4. ~~J01 01–21 TEST harness execution plan + first runnable steps~~ → **BUILT** (`23_J01_CONNECTED_JOURNEY.md`, `24_ENTERPRISE_E2E_MATRIX.json`); **blocked** on `SMOKE_*` / KX E2E secret for PASS rows
5. Financial order-independence / revenue recovery verification
6. Vertical CI green → merge → kx-test deploy where pending — **lab shipped**; radiology + pharmacy + clinic main deploy blocked (see Agent 1 snapshot)

## Agent 9 delivery (2026-12-14)

- Clinic branches: `feat/enterprise-mpi`, `feat/enterprise-interoperability` (stacked PRs).
- Reports: `17_INTEROPERABILITY_REPORT.md`, `28_DATA_GOVERNANCE_REPORT.md`.
- Flags: `clinic.enterprise_mpi`, `clinic.enterprise_interop` (launch-locked OFF).
- MPI: `PatientMergeLineage`, review queue API, controlled demographics-only unmerge.
- Interop: HL7 ADT + DICOM MWL synthetic adapters; webhook JSON schemas v1.0.0 (not partner-certified).

## Hard rules (all agents)

- CI only on GitHub Actions (no local `ci:test` unless founder one-time ask)
- Additive Prisma migrations only; no production patient/S3 wipe
- Never merge patients on phone alone; no placeholder-phone auto-merge
- No AI features; no Control Center edits; no IdP switch
- AWS TEST only; no production / Huawei deploy
- Evidence labels only (BUILT / FIXTURE_TESTED / DEPLOYED_TEST / UNVERIFIED…)
- Update this file + capability register after each meaningful delivery
