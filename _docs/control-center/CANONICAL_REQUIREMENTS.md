# Control Center — Canonical Requirements (FINAL-001)

**Authority:** FINAL-001 founder-approved titles/meanings (14 Dec 2026).  
**Machine source:** [`CANONICAL_REQUIREMENTS.yaml`](./CANONICAL_REQUIREMENTS.yaml) (integrity test reads the YAML).  
**Drive mirror:** **N/A / UNVERIFIED** (no Google Drive sync for this artefact).  
**Tip/CI/Deploy:** do **not** treat this file as the tip ledger — see [`CLOSURE_MATRIX.md`](./CLOSURE_MATRIX.md) and evidence tables in [`EXECUTABLE_CLOSURE_BACKLOG.md`](./EXECUTABLE_CLOSURE_BACKLOG.md) (PR [#167](https://github.com/mshall/kiorly-workspace/pull/167) owns tip advances). This file owns **ID → title** only.

## Programme constraints

- **Cognito remains the default** identity provider.
- **No forced Keycloak cutover.**
- Account [#64](https://github.com/mshall/kiorly-account/pull/64) stays **OPEN/CONFLICTING** — packaging harvest only; **do not merge as cutover**.
- Status fields use **evidence labels only** (see vocabulary below). Never claim `DEPLOYED_TEST` / `ENABLED` / `SIGNED_IN_VERIFIED` without tip evidence in the matrix.

## Evidence status vocabulary (allowed)

`NOT_STARTED`, `PLANNED`, `IN_PROGRESS`, `BUILT`, `FIXTURE_TESTED`, `LOCAL_E2E_TESTED`, `CI_VERIFIED`, `DEPLOYED_TEST`, `SIGNED_IN_VERIFIED`, `ENABLED`, `PARTIAL`, `REUSE`, `UNVERIFIED`, `BLOCKED`, `BLOCKED_FOUNDER`, `NOT_APPLICABLE`, `CLOSED`.

Statuses below are **definition-time programme status** for the canonical meaning (not tip Deploy claims). Remapped IDs whose prior MATRIX_CROSSWALK/RECONSTRUCTED work survives under `HIST-*` start at `NOT_STARTED` for the new meaning.

---

## IDP (IDP-01..15)

| ID | Title (exact) | Status |
|---|---|---|
| IDP-01 | Provider abstraction layer | IN_PROGRESS |
| IDP-02 | Canonical identity independence | IN_PROGRESS |
| IDP-03 | Identity provider configuration model | IN_PROGRESS |
| IDP-04 | Supported operating modes | IN_PROGRESS |
| IDP-05 | Identity Provider Management Center | IN_PROGRESS |
| IDP-06 | Identity provider permissions and governance | IN_PROGRESS |
| IDP-07 | Safe identity provider change lifecycle | IN_PROGRESS |
| IDP-08 | Bidirectional migration engine | IN_PROGRESS |
| IDP-09 | Session and token security during coexistence | NOT_STARTED |
| IDP-10 | Prevention of administrative lockout | NOT_STARTED |
| IDP-11 | Controlled rollback | NOT_STARTED |
| IDP-12 | Monitoring, reliability and provider comparison | NOT_STARTED |
| IDP-13 | Cloud placement and regional independence | NOT_STARTED |
| IDP-14 | Completion of existing Keycloak work | NOT_STARTED |
| IDP-15 | Multi-provider acceptance tests | NOT_STARTED |

## SEC (SEC-01..07)

| ID | Title (exact) | Status |
|---|---|---|
| SEC-01 | Full-dimensional ABAC | IN_PROGRESS |
| SEC-02 | Authorization coverage across all domains | IN_PROGRESS |
| SEC-03 | Customer Success authorization correction | IN_PROGRESS |
| SEC-04 | Generalized persistent role migration | IN_PROGRESS |
| SEC-05 | Privileged MFA, JIT and Break Glass | IN_PROGRESS |
| SEC-06 | Cross-service emergency controls | NOT_STARTED |
| SEC-07 | Healthcare data protection and audit | NOT_STARTED |

## FIN (FIN-01..03)

| ID | Title (exact) | Status |
|---|---|---|
| FIN-01 | Authoritative cross-vertical billing contracts | IN_PROGRESS |
| FIN-02 | Executive Intelligence Center | IN_PROGRESS |
| FIN-03 | Financial management and commercial governance | NOT_STARTED |

## OPS (OPS-01..07)

| ID | Title (exact) | Status |
|---|---|---|
| OPS-01 | Complete Customer Success Center | IN_PROGRESS |
| OPS-02 | Product Adoption Analytics | IN_PROGRESS |
| OPS-03 | Renewal and Retention Management | IN_PROGRESS |
| OPS-04 | Organization, Facility and Branch Registry | NOT_STARTED |
| OPS-05 | Patient Account Administration | NOT_STARTED |
| OPS-06 | Enterprise Support and Unified Operations | NOT_STARTED |
| OPS-07 | Marketplace and Business Administration | NOT_STARTED |

## ENT (ENT-01..08)

| ID | Title (exact) | Status |
|---|---|---|
| ENT-01 | Marketing and Growth Center | NOT_STARTED |
| ENT-02 | Enterprise Content Management System | IN_PROGRESS |
| ENT-03 | Unified Reporting Center | IN_PROGRESS |
| ENT-04 | Generalized Secure Export Framework | IN_PROGRESS |
| ENT-05 | Compliance Center | NOT_STARTED |
| ENT-06 | Platform Health and Incident Operations | NOT_STARTED |
| ENT-07 | Custom Roles and Access Reviews | NOT_STARTED |
| ENT-08 | Configuration, Feature Flags and Approval Governance | NOT_STARTED |

## UX (UX-01..02)

| ID | Title (exact) | Status |
|---|---|---|
| UX-01 | Complete authenticated administrative workflows | NOT_STARTED |
| UX-02 | Enterprise tables, forms and responsive design | NOT_STARTED |

## IDP acceptance (IDP-A..L)

| ID | Title (exact) | Status |
|---|---|---|
| IDP-A | Cognito continuation | PARTIAL |
| IDP-B | Keycloak independent operation | NOT_STARTED |
| IDP-C | Controlled coexistence | NOT_STARTED |
| IDP-D | Cognito-to-Keycloak migration | NOT_STARTED |
| IDP-E | Keycloak-to-Cognito migration | NOT_STARTED |
| IDP-F | Privileged workforce migration | NOT_STARTED |
| IDP-G | Migration rollback | NOT_STARTED |
| IDP-H | Provider failure and secure recovery | NOT_STARTED |
| IDP-I | Token confusion prevention | NOT_STARTED |
| IDP-J | Unauthorized provider change denial | NOT_STARTED |
| IDP-K | Concurrent activation protection | NOT_STARTED |
| IDP-L | Administrative recovery | NOT_STARTED |

---

## Historical alternate meanings (`HIST-*`)

Pre–FINAL-001 backlog / MATRIX_CROSSWALK / RECONSTRUCTED titles that previously occupied the same IDs are preserved under namespaced IDs (full list in YAML `historical_aliases`). Examples:

| HIST ID | Former ID | Historical title |
|---|---|---|
| HIST-OPS-04-jit-pam-lifecycle | OPS-04 | JIT PAM lifecycle (API+UI) |
| HIST-OPS-05-kill-switches | OPS-05 | Kill switches (shell + finer) |
| HIST-ENT-01-customer-success-center-api | ENT-01 | Customer Success Center API |
| HIST-SEC-06-legacy-broad-retirement | SEC-06 | Legacy broad retirement (`NX-CC-LEGACY-BROAD`) |
| HIST-FIN-03-live-money-gate-d | FIN-03 | Live money / Gate D |
| HIST-IDP-A-cognito-only-happy-path | IDP-A | Cognito-only happy path (default) |

Executable residual notes for historical work remain in [`EXECUTABLE_CLOSURE_BACKLOG.md`](./EXECUTABLE_CLOSURE_BACKLOG.md) under the `HIST-*` section. Canonical IDs above must **not** be redefined with conflicting titles in the backlog index.

## Integrity

`platform/test/canonical-requirements-integrity.test.ts` fails if `EXECUTABLE_CLOSURE_BACKLOG.md` redefines a canonical ID with a conflicting title in the §0 index or IDP-A..L acceptance table.
