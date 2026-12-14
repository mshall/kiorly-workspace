# FINAL-001 — Canonical requirement meanings

**Authority:** FINAL INTEGRATION directive §4 (FINAL-001) + §41 (IDP-A–L).  
**Machine registry:** [`CANONICAL_REQUIREMENTS.yaml`](./CANONICAL_REQUIREMENTS.yaml)  
**Drive mirror:** `N/A` / `UNVERIFIED` (repo-only evidence).  
**Tip SHA / CI tables:** owned by evidence sibling ([#167](https://github.com/mshall/kiorly-workspace/pull/167)); this registry owns **definitions** only.  
**Rule:** historical meanings live under `HIST-*` IDs — never overwrite bare Final Directive IDs.

Integrity gate: `cd platform && node --test test/final-001-requirement-integrity.test.ts`

## Canonical meanings (exact)

| ID | Exact approved meaning |
|---|---|
| IDP-01 | Provider abstraction layer |
| IDP-02 | Canonical identity independence |
| IDP-03 | Identity provider configuration model |
| IDP-04 | Supported operating modes |
| IDP-05 | Identity Provider Management Center |
| IDP-06 | Identity provider permissions and governance |
| IDP-07 | Safe identity provider change lifecycle |
| IDP-08 | Bidirectional migration engine |
| IDP-09 | Session and token security during coexistence |
| IDP-10 | Prevention of administrative lockout |
| IDP-11 | Controlled rollback |
| IDP-12 | Monitoring, reliability and provider comparison |
| IDP-13 | Cloud placement and regional independence |
| IDP-14 | Completion of existing Keycloak work |
| IDP-15 | Multi-provider acceptance tests |
| SEC-01 | Full-dimensional ABAC |
| SEC-02 | Authorization coverage across all domains |
| SEC-03 | Customer Success authorization correction |
| SEC-04 | Generalized persistent role migration |
| SEC-05 | Privileged MFA, JIT and Break Glass |
| SEC-06 | Cross-service emergency controls |
| SEC-07 | Healthcare data protection and audit |
| FIN-01 | Authoritative cross-vertical billing contracts |
| FIN-02 | Executive Intelligence Center |
| FIN-03 | Financial management and commercial governance |
| OPS-01 | Complete Customer Success Center |
| OPS-02 | Product Adoption Analytics |
| OPS-03 | Renewal and Retention Management |
| OPS-04 | Organization, Facility and Branch Registry |
| OPS-05 | Patient Account Administration |
| OPS-06 | Enterprise Support and Unified Operations |
| OPS-07 | Marketplace and Business Administration |
| ENT-01 | Marketing and Growth Center |
| ENT-02 | Enterprise Content Management System |
| ENT-03 | Unified Reporting Center |
| ENT-04 | Generalized Secure Export Framework |
| ENT-05 | Compliance Center |
| ENT-06 | Platform Health and Incident Operations |
| ENT-07 | Custom Roles and Access Reviews |
| ENT-08 | Configuration, Feature Flags and Approval Governance |
| UX-01 | Complete authenticated administrative workflows |
| UX-02 | Enterprise tables, forms and responsive design |
| IDP-A | Cognito continuation |
| IDP-B | Keycloak independent operation |
| IDP-C | Controlled coexistence |
| IDP-D | Cognito-to-Keycloak migration |
| IDP-E | Keycloak-to-Cognito migration |
| IDP-F | Privileged workforce migration |
| IDP-G | Migration rollback |
| IDP-H | Provider failure and secure recovery |
| IDP-I | Token confusion prevention |
| IDP-J | Unauthorized provider change denial |
| IDP-K | Concurrent activation protection |
| IDP-L | Administrative recovery |

## Evidence vocabulary (§53)

`NOT_STARTED` · `IN_PROGRESS` · `BUILT` · `FIXTURE_TESTED` · `INTEGRATION_TESTED` · `LOCAL_E2E_TESTED` · `PR_CI_VERIFIED` · `MERGED` · `MAIN_CI_VERIFIED` · `DEPLOYED_TEST` · `SIGNED_IN_VERIFIED` · `PILOT_VERIFIED` · `PRODUCTION_QUALIFIED` · `BLOCKED_FOUNDER` · `BLOCKED_EXTERNAL` · `NOT_APPLICABLE`

Do **not** mark scaffolding complete, unmerged code deployed, or unavailable integrations complete.

## Tip revalidation note (FINAL-001 vs directive §2)

§2 SHAs are a historical baseline — revalidated 14 Dec 2026 ~05:55 Asia/Dubai:

| Repo | §2 baseline | Current `main` tip | Evidence note |
|---|---|---|---|
| marketplace | `837b0e30` / deploy tip `d806f694` | **`92424682`** (#214) | tip `ci` **IN_PROGRESS** — not `MAIN_CI_VERIFIED` / not tip-`DEPLOYED_TEST` for this tip |
| account | `1e5400b3` / deploy tip `0738b8e4` | **`08409277`** (#67) | tip `ci` **FAILURE** — `MERGED` ≠ `MAIN_CI_VERIFIED`; #64 not cutover |
| workspace | `8142d6c4` | **`5fa8359f`** (#165) | docs tip advanced; #167 owns further tip-table refresh |

## Historical namespace

See `historical_requirements` in the YAML. Examples: `HIST-MATRIX-OPS-04` (former JIT PAM lifecycle), `HIST-MATRIX-ENT-01` (former CS Center API), `HIST-RECON-IDP-A`…`L` (former reconstructed acceptance titles).
