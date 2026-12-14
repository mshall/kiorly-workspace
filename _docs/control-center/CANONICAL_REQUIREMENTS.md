# Control Center — Canonical Requirements (FINAL-001)

**Authority:** FINAL-001 founder-approved titles/meanings (14 Dec 2026).  
**Machine source:** [`CANONICAL_REQUIREMENTS.yaml`](./CANONICAL_REQUIREMENTS.yaml) (integrity test reads the YAML).  
**Drive mirror:** **N/A / UNVERIFIED** (no Google Drive sync for this artefact).  
**Tip/CI/Deploy:** do **not** treat this file as the tip ledger — see [`CLOSURE_MATRIX.md`](./CLOSURE_MATRIX.md) and evidence tables in [`EXECUTABLE_CLOSURE_BACKLOG.md`](./EXECUTABLE_CLOSURE_BACKLOG.md) (PR [#167](https://github.com/mshall/kiorly-workspace/pull/167) owns tip advances). This file owns **ID → title** only.

## Programme constraints

- **Cognito remains the default** identity provider.
- **No forced Keycloak cutover.**
- Account tip **`8efec53` tip-`DEPLOYED_TEST`** (FINAL-SEC-01..04 + [#64](https://github.com/mshall/kiorly-account/pull/64) packaging lineage) — cutover **OFF**; Cognito remains default; **do not** treat as live Keycloak cutover. Marketplace tip **`e4c48add` tip-`DEPLOYED_TEST`** (FINAL-GAP-03 **CLOSED** eng; prior `22ad3729` FINAL-GAP-01 **CLOSED**).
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
| OPS-04 | Organization, Facility and Branch Registry | IN_PROGRESS |
| OPS-05 | Patient Account Administration | IN_PROGRESS |
| OPS-06 | Enterprise Support and Unified Operations | IN_PROGRESS |
| OPS-07 | Marketplace and Business Administration | IN_PROGRESS |

## ENT (ENT-01..08)

| ID | Title (exact) | Status |
|---|---|---|
| ENT-01 | Marketing and Growth Center | IN_PROGRESS |
| ENT-02 | Enterprise Content Management System | IN_PROGRESS |
| ENT-03 | Unified Reporting Center | IN_PROGRESS |
| ENT-04 | Generalized Secure Export Framework | IN_PROGRESS |
| ENT-05 | Compliance Center | IN_PROGRESS |
| ENT-06 | Platform Health and Incident Operations | IN_PROGRESS |
| ENT-07 | Custom Roles and Access Reviews | IN_PROGRESS |
| ENT-08 | Configuration, Feature Flags and Approval Governance | IN_PROGRESS |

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
| IDP-H | Provider failure | NOT_STARTED |
| IDP-I | Token confusion prevention | NOT_STARTED |
| IDP-J | Unauthorized provider change denial | NOT_STARTED |
| IDP-K | Concurrent activation protection | NOT_STARTED |
| IDP-L | Administrative recovery | NOT_STARTED |

Full acceptance text (what each IDP-A..L must prove): [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md) §IDP-A–L. Use actual provider-issued tokens and synthetic accounts in approved isolated environments; helper tests do not substitute for actual migration.

## A–Z business acceptance (CLOSE-037)

**Authority:** Founder Control Center Final Runtime Integration directive (14 Dec 2026), verbatim in [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md). All 26 letters are specified — **P–Z are not placeholders**. Never reinterpret a scenario to match easier existing functionality; evidence for a pre-directive A–O meaning (HIST-AZ-*) does **not** satisfy the canonical scenario.

| ID | Title (exact) | Status | Primary CLOSE item |
|---|---|---|---|
| AZ-A | Standalone Clinic | PARTIAL | CLOSE-020 |
| AZ-B | Marketplace-Connected Pharmacy | PARTIAL | CLOSE-017 |
| AZ-C | Marketplace Suspension | PARTIAL | CLOSE-031 |
| AZ-D | Scoped Operations Employee | IN_PROGRESS | CLOSE-003 |
| AZ-E | Future Pricing | PARTIAL | CLOSE-019 |
| AZ-F | Financial Refund | IN_PROGRESS | CLOSE-019 |
| AZ-G | Executive Intelligence | IN_PROGRESS | CLOSE-018 |
| AZ-H | Healthcare Data Protection | IN_PROGRESS | CLOSE-007 |
| AZ-I | Regional Isolation | IN_PROGRESS | CLOSE-003 |
| AZ-J | Control Center Outage | PARTIAL | CLOSE-006 |
| AZ-K | Credential Expiry | PARTIAL | CLOSE-033 |
| AZ-L | Multiple Assignments | IN_PROGRESS | CLOSE-002 |
| AZ-M | Administrative Migration | IN_PROGRESS | CLOSE-001 |
| AZ-N | Configuration Rollback | PARTIAL | CLOSE-036 |
| AZ-O | Secure Export | PARTIAL | CLOSE-027 |
| AZ-P | Customer Success Lifecycle | IN_PROGRESS | CLOSE-021 |
| AZ-Q | CMS Publishing Lifecycle | IN_PROGRESS | CLOSE-024 |
| AZ-R | Marketing Campaign Lifecycle | IN_PROGRESS | CLOSE-032 |
| AZ-S | Compliance Case Lifecycle | IN_PROGRESS | CLOSE-033 |
| AZ-T | Support SLA Lifecycle | PARTIAL | CLOSE-030 |
| AZ-U | Scheduled Reporting | IN_PROGRESS | CLOSE-026 |
| AZ-V | Platform Incident Recovery | IN_PROGRESS | CLOSE-034 |
| AZ-W | Custom Role Lifecycle | IN_PROGRESS | CLOSE-035 |
| AZ-X | Subscription and Entitlement Lifecycle | PARTIAL | CLOSE-017 |
| AZ-Y | Identity Provider Compatibility | NOT_STARTED | CLOSE-016 |
| AZ-Z | Cross-Vertical Operational Independence | PARTIAL | CLOSE-037 |

Scenario-specific rules carried from the directive (enforced by the integrity test):

- **B** is not complete merely because reusable pharmacy / financial engines exist (`REUSE` / `CLOSED` forbidden until the integrated journey is proven).
- **F** must not be classified blocked solely because Gate D or live PSP is not approved (`BLOCKED` / `BLOCKED_FOUNDER` forbidden); only a named missing sandbox credential may be recorded as the exact blocker.
- **D** and **I** are verified with synthetic isolated accounts / regional records — engineering, not founder-blocked.
- **J** is not satisfied by a Boolean feature switch test alone.
- **Y** depends on actual provider acceptance evidence from IDP-A through IDP-L.

## K01–K20 identity acceptance suite

Source: `kiorly-account` `config/identity-k-suite.json`. Status = hosted / AWS TEST status. Account [#66](https://github.com/mshall/kiorly-account/pull/66) evidence gate: missing, skipped, stale, blocked or malformed results never count as PASS; evidence binds to git commit, environment, market, run id, manifest version and evidence digest.

| ID | Title (exact) | Status |
|---|---|---|
| K01 | Local bootstrap twice | UNVERIFIED |
| K02 | Client registry | UNVERIFIED |
| K03 | OIDC | UNVERIFIED |
| K04 | OTP | UNVERIFIED |
| K05 | Passkeys | UNVERIFIED |
| K06 | Privileged MFA | UNVERIFIED |
| K07 | Linking boundaries | UNVERIFIED |
| K08 | Seat/JIT invalidation | UNVERIFIED |
| K09 | Sessions/logout | UNVERIFIED |
| K10 | Refresh/key rotation | UNVERIFIED |
| K11 | Synthetic migration | UNVERIFIED |
| K12 | Replica/restore | UNVERIFIED |
| K13 | Artifact hygiene | UNVERIFIED |
| K14 | Portable path | UNVERIFIED |
| K15 | Placement matrix | UNVERIFIED |
| K16 | Product smoke | UNVERIFIED |
| K17 | i18n/a11y | UNVERIFIED |
| K18 | Prod isolation | UNVERIFIED |
| K19 | TEST rollback / Huawei | UNVERIFIED |
| K20 | Ops evidence | UNVERIFIED |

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
| HIST-IDP-H-final001-title | IDP-H | Provider failure and secure recovery |
| HIST-AZ-E-pricing-configuration | AZ-E | Pricing Configuration |
| HIST-AZ-G-global-executive-view | AZ-G | Global Executive View |
| HIST-AZ-H-unauthorized-data-access | AZ-H | Unauthorized Data Access |
| HIST-AZ-J-kill-switch-outage | AZ-J | Control Center Outage / kill switch |
| HIST-AZ-K-provider-license-expiry | AZ-K | Provider License Expiry |
| HIST-AZ-L-multi-role-administrator | AZ-L | Multi-Role Administrator |
| HIST-AZ-M-legacy-migration | AZ-M | Legacy Migration |
| HIST-AZ-O-provider-data-export | AZ-O | Provider Data Export |

The withdrawn WS6 P–Z placeholder groupings (P–R / S–U / V–X / Y–Z) are recorded in YAML `historical_aliases` only so they are never reintroduced.

Executable residual notes for historical work remain in [`EXECUTABLE_CLOSURE_BACKLOG.md`](./EXECUTABLE_CLOSURE_BACKLOG.md) under the `HIST-*` section. Canonical IDs above must **not** be redefined with conflicting titles in the backlog index.

## Integrity

`platform/test/canonical-requirements-integrity.test.ts` fails if `EXECUTABLE_CLOSURE_BACKLOG.md` redefines a canonical ID with a conflicting title in the §0 index or IDP-A..L acceptance table.

`platform/test/acceptance-az-idp-integrity.test.ts` (CLOSE-037) fails if:

- YAML AZ-A..AZ-Z / IDP-A..L titles differ from the headings in `ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`, or any letter is missing;
- any A–Z / IDP-A..L table in `CANONICAL_REQUIREMENTS.md`, `EXECUTABLE_CLOSURE_BACKLOG.md` §8/§2, `CLOSURE_MATRIX.md` §6, `ACCEPTANCE_SCENARIOS_AO.md` or any `WS6_RELEASE_QUALIFICATION_*.md` uses a different name for a letter;
- any of those files describes P–Z as unspecified / reconstructed placeholders;
- K01–K20 are incomplete in YAML or any K row claims a hosted PASS;
- B is labelled `REUSE`/`CLOSED`, or F is labelled `BLOCKED`/`BLOCKED_FOUNDER`.
