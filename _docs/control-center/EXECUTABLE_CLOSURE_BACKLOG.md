# Control Center — Final Executable Closure Backlog

**Status of this file:** executable residual backlog for the Control Center programme after the residual PR wave closed.  
**FINAL-001 (definitions):** exact approved ID meanings live in [`CANONICAL_REQUIREMENTS.yaml`](./CANONICAL_REQUIREMENTS.yaml) / [`CANONICAL_REQUIREMENTS.md`](./CANONICAL_REQUIREMENTS.md). Historical MATRIX_CROSSWALK / RECONSTRUCTED meanings are preserved under `HIST-*` IDs — never overwrite bare Final Directive IDs. Drive mirror of the 66-section directive: **N/A / UNVERIFIED**.  
**Tip SHA / CI tables:** evidence sibling owns tip-advance noise ([#167](https://github.com/mshall/kiorly-workspace/pull/167)); this file’s requirement **titles/meanings** are owned by FINAL-001 / Workstream 1.  
**Where this file and [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) disagree on tip/CI/Deploy facts, the matrix wins after re-verify; where either disagrees with code, code wins. Where titles disagree with `CANONICAL_REQUIREMENTS.yaml`, the YAML wins.**  
**Verified:** 14 Dec 2026 ~02:39 Europe/Madrid (UTC+1) — matrix **refresh 39** + Wave 3 (#68/`c5b68b6` + #217/`d1726ad6` PR-`CI_VERIFIED`; #218/`095a63e` CI **IN_PROGRESS**, supersedes `5ee1115e` FAILURE; #219/`11f1f1c4` CI **IN_PROGRESS**; #220/`393a5957` CI **FAILURE**; #221–#223 pending); Wave 2 #211–#216 all PR-`CI_VERIFIED`. *(Tip SHAs may have advanced — see YAML `tip_revalidation` and #167; do not assume §2 baselines.)*  
**Companion:** [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) (authoritative tip ledger + R/MP/SUP rows).

## Non-negotiable programme statement

**Residual Control Center marketplace PR wave CLOSED ≠ programme complete.**  
Master Prompt / Final Directive / A–Z / Multi-IdP work remains open. Do **not** claim `PRODUCTION_QUALIFIED`, 9.9, or PASS without evidence.

**Founder architecture (13 Dec 2026 — supersedes Keycloak-only cutover):** support **both** AWS Cognito and self-hosted Keycloak; **no forced cutover**; **Kiorly Passport** remains the branded governance layer; canonical identities stay independent of provider `sub`. Account [#64](https://github.com/mshall/kiorly-account/pull/64) stays **OPEN/CONFLICTING** — harvest packaging only; do **not** merge as mandatory cutover.

## Evidence vocabulary

**FINAL INTEGRATION §53 (authoritative for programme status):** `NOT_STARTED`, `IN_PROGRESS`, `BUILT`, `FIXTURE_TESTED`, `INTEGRATION_TESTED`, `LOCAL_E2E_TESTED`, `PR_CI_VERIFIED`, `MERGED`, `MAIN_CI_VERIFIED`, `DEPLOYED_TEST`, `SIGNED_IN_VERIFIED`, `PILOT_VERIFIED`, `PRODUCTION_QUALIFIED`, `BLOCKED_FOUNDER`, `BLOCKED_EXTERNAL`, `NOT_APPLICABLE`.

Legacy matrix aliases still appear in tip tables (`CI_VERIFIED`, `CLOSED`, `PARTIAL`, `UNVERIFIED`, `ENABLED`, `REUSE`, `PLANNED`, `BLOCKED`) — map carefully; do **not** treat unmerged/`MERGED` tips as `DEPLOYED_TEST` or `PRODUCTION_QUALIFIED`.

## Programme gates (column enum)

| Gate | Meaning |
|---|---|
| `ENGINEERING_COMPLETE` | Required code + automated tests merged; tip at least `CI_VERIFIED` for the owning change |
| `ACTIVATION_READY` | Engineering complete **and** tip `DEPLOYED_TEST` on the target env with documented enablement path (flag/env still may be OFF) |
| `EXTERNAL_APPROVAL_REQUIRED` | Cannot close without founder/AWS/counsel/PSP/human sign-off (genuine external) |
| `LIVE_ACTIVATED` | Enabled on the live/pilot path with `SIGNED_IN_VERIFIED` (or equivalent holder proof) |

A row may list its **current** gate and the **target** gate to close.

## Title provenance

| Tag | Meaning |
|---|---|
| `FINAL-001` | Exact approved meaning from FINAL INTEGRATION directive §4 / §41 — **authoritative** |
| `HIST-MATRIX-*` / `HIST-RECON-*` | Preserved historical MATRIX_CROSSWALK or RECONSTRUCTED meanings (namespaced; never overwrite bare IDs) |
| `VERBATIM` | Legacy tag (pre-FINAL-001); prefer `FINAL-001` |
| `MATRIX_CROSSWALK` | Legacy reconstructed titles — moved to `HIST-MATRIX-*` where they conflicted |
| `RECONSTRUCTED` | Legacy best-effort titles — moved to `HIST-RECON-*` where they conflicted |

## Tip evidence snapshot (refresh 39)

| Repo | Tip | CI | Deploy | Notes |
|---|---|---|---|---|
| `kiorly-marketplace` | **`d806f694`** (#204) | [`49158239329`](https://github.com/mshall/kiorly-marketplace/actions/runs/49158239329) **SUCCESS** → tip-**`CI_VERIFIED`** | [`49161508606`](https://github.com/mshall/kiorly-marketplace/actions/runs/49161508606) **SUCCESS** → tip-**`DEPLOYED_TEST`** | Residual CC code wave **CLOSED** on tip. Wave 1–2 Final Directive PRs **OPEN** (unmerged). Ready JSON HTTP 200 |
| `kiorly-account` | **`0738b8e4`** (#66) | [`49150800171`](https://github.com/mshall/kiorly-account/actions/runs/49150800171) **SUCCESS** → tip-**`CI_VERIFIED`** | [`49151934327`](https://github.com/mshall/kiorly-account/actions/runs/49151934327) **SUCCESS** → tip-**`DEPLOYED_TEST`** | Keycloak [#64](https://github.com/mshall/kiorly-account/pull/64) **OPEN/CONFLICTING** — do **not** merge as cutover. K01–K20 live TEST **UNVERIFIED** |
| Concurrent marketplace Wave 1–2 | see §Concurrent PR status below | PR-level CI per row (≠ tip) | n/a (unmerged) | Residual wave CLOSED ≠ programme complete |
| Concurrent account | [#67](https://github.com/mshall/kiorly-account/pull/67) IDP Wave 1 tip **`b90a9c9`** | [`49176477417`](https://github.com/mshall/kiorly-account/actions/runs/49176477417) **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged) | n/a | **OPEN** / MERGEABLE. Not #64 cutover |
| This backlog (workspace) | [#165](https://github.com/mshall/kiorly-workspace/pull/165) `cursor/cc-enterprise-closure-backlog-1a69` | docs `[skip ci]` | n/a | Refresh **39**; Wave 3 open-PR set #68 + #217–#223. Sibling [#166](https://github.com/mshall/kiorly-workspace/pull/166) |

### Concurrent Final Directive PR status (Wave 1–2 — verified ~01:40 Europe/Madrid)

**Title remapping (FINAL-001):** bare IDs use exact approved meanings in [`CANONICAL_REQUIREMENTS.yaml`](./CANONICAL_REQUIREMENTS.yaml). Conflicting MATRIX_CROSSWALK/RECONSTRUCTED titles are `HIST-*` only — e.g. fail-closed claims → `HIST-MATRIX-SEC-04`; emergency gates → `HIST-MATRIX-SEC-05`; finance scope → `HIST-MATRIX-FIN-01`; queues board → `HIST-MATRIX-OPS-01`; approvals inbox → `HIST-MATRIX-OPS-02`; ticket ABAC → `HIST-MATRIX-OPS-03`; exec dashboard → `HIST-MATRIX-ENT-03`; commercial simulate → `HIST-MATRIX-ENT-04`. Historical closed residual work remains attributable under `HIST-*` / residual PRs — it does **not** close Final Directive IDs.

| Final Directive ID | PR | Head | Mergeable | CI (re-verified) | Status |
|---|---|---|---|---|---|
| SEC-03 CS markets | marketplace [#211](https://github.com/mshall/kiorly-marketplace/pull/211) | `20c78c92` | OPEN / MERGEABLE | [`49174880775`](https://github.com/mshall/kiorly-marketplace/actions/runs/49174880775) **SUCCESS** → PR-**`CI_VERIFIED`** | **IN_PROGRESS** (unmerged) |
| SEC-01 ABAC dimensions | marketplace [#212](https://github.com/mshall/kiorly-marketplace/pull/212) | `97ba6edb` | OPEN / MERGEABLE | [`49175287819`](https://github.com/mshall/kiorly-marketplace/actions/runs/49175287819) **SUCCESS** → PR-**`CI_VERIFIED`** | **IN_PROGRESS** (unmerged) |
| IDP-05 provider ops (+ IDP-07 lifecycle scaffold) | marketplace [#213](https://github.com/mshall/kiorly-marketplace/pull/213) | `2be9bfd2` | OPEN / MERGEABLE | [`49184336885`](https://github.com/mshall/kiorly-marketplace/actions/runs/49184336885) **SUCCESS** → PR-**`CI_VERIFIED`** (13/13; unmerged; not tip Deployed) | **IN_PROGRESS** (unmerged) |
| SEC-04 role migration | marketplace [#214](https://github.com/mshall/kiorly-marketplace/pull/214) | `0074136e` | OPEN / MERGEABLE | [`49183880194`](https://github.com/mshall/kiorly-marketplace/actions/runs/49183880194) **SUCCESS** → PR-**`CI_VERIFIED`** (13/13; unmerged; not tip Deployed) | **IN_PROGRESS** (unmerged) |
| FIN-01 billing contracts | marketplace [#215](https://github.com/mshall/kiorly-marketplace/pull/215) | `34dc53c7` | OPEN / MERGEABLE | [`49181688571`](https://github.com/mshall/kiorly-marketplace/actions/runs/49181688571) **SUCCESS** → PR-**`CI_VERIFIED`** | **IN_PROGRESS** (unmerged) |
| OPS-01 CS UI (ENT-02 alias) | marketplace [#216](https://github.com/mshall/kiorly-marketplace/pull/216) | `70d7f5e3` | OPEN / MERGEABLE | [`49181999331`](https://github.com/mshall/kiorly-marketplace/actions/runs/49181999331) **SUCCESS** → PR-**`CI_VERIFIED`** | **IN_PROGRESS** (unmerged) |
| IDP-01..04/06 Wave 1 | account [#67](https://github.com/mshall/kiorly-account/pull/67) | `b90a9c9` | OPEN / MERGEABLE | [`49176477417`](https://github.com/mshall/kiorly-account/actions/runs/49176477417) **SUCCESS** → PR-**`CI_VERIFIED`** | **IN_PROGRESS** (unmerged) |
| Keycloak selfhost packaging | account [#64](https://github.com/mshall/kiorly-account/pull/64) | `b331ef3f` | **OPEN/CONFLICTING** | n/a for cutover | Keep open — **do not recommend merge as cutover** |
| Docs backlog / matrix | workspace [#165](https://github.com/mshall/kiorly-workspace/pull/165) | this branch | OPEN | docs `[skip ci]` | refresh **39** |
| IDP-05 handoff pointers | workspace [#166](https://github.com/mshall/kiorly-workspace/pull/166) | `cursor/cc-idp05-handoff-1a69` | OPEN | docs | pointer-only |
| IDP-08 migration engine (Wave 3) | account [#68](https://github.com/mshall/kiorly-account/pull/68) | **`c5b68b6`** (supersedes `aed9c128`) | OPEN / MERGEABLE | PR `ci` [`49186571611`](https://github.com/mshall/kiorly-account/actions/runs/49186571611) **SUCCESS** → PR-**`CI_VERIFIED`** (5/5; unmerged; not tip Deployed) | **IN_PROGRESS** (unmerged) |
| SEC-02 admin inventory (Wave 3) | marketplace [#217](https://github.com/mshall/kiorly-marketplace/pull/217) | **`d1726ad6`** (supersedes `b9cfcc9a`) | OPEN / MERGEABLE | PR `ci` [`49186697330`](https://github.com/mshall/kiorly-marketplace/actions/runs/49186697330) **SUCCESS** → PR-**`CI_VERIFIED`** (13/13; unmerged; not tip Deployed) | **IN_PROGRESS** (unmerged) |
| FIN-02 Executive Intelligence (Wave 3) | marketplace [#218](https://github.com/mshall/kiorly-marketplace/pull/218) | **`095a63e`** (supersedes `5ee1115e` FAILURE; Docs/API.md openapi export) | OPEN / MERGEABLE (UNSTABLE) | PR `ci` [`49192622016`](https://github.com/mshall/kiorly-marketplace/actions/runs/49192622016) **IN_PROGRESS**/queued; flag `CONTROL_CENTER_EXEC_INTELLIGENCE_ENABLED` default **OFF**; **not Deployed**; do **not** claim PR-`CI_VERIFIED` until green | **IN_PROGRESS** |
| ENT-02 CMS publish depth (Wave 3) | marketplace [#219](https://github.com/mshall/kiorly-marketplace/pull/219) | **`11f1f1c4`** (supersedes `1bfb7f61` FAILURE) | OPEN / MERGEABLE (UNSTABLE) | PR `ci` [`49192222846`](https://github.com/mshall/kiorly-marketplace/actions/runs/49192222846) **IN_PROGRESS**/queued (HttpCode 200 + INTERNAL_ROLES regen); flag `CONTROL_CENTER_CMS_PUBLISH_ENABLED` default **OFF**; **not Deployed**; do **not** claim PR-`CI_VERIFIED` until green | **IN_PROGRESS** |
| OPS-03 renewals/retention (Wave 3) | marketplace [#220](https://github.com/mshall/kiorly-marketplace/pull/220) | **`393a5957`** | OPEN / MERGEABLE (UNSTABLE) | PR `ci` [`49187206569`](https://github.com/mshall/kiorly-marketplace/actions/runs/49187206569) **FAILURE** (2/13: workspaces + web/ops typecheck — `ControlCenterRenewalsPage` EmptyState `title`/`hint` props); flag `CONTROL_CENTER_RENEWAL_RETENTION_ENABLED` default **OFF**; **not Deployed**; do **not** claim PR-`CI_VERIFIED` | **IN_PROGRESS** |
| SEC-05 privileged MFA scaffolding (Wave 3) | marketplace [#221](https://github.com/mshall/kiorly-marketplace/pull/221) | **`508a6a50`** | OPEN / MERGEABLE (UNSTABLE) | PR `ci` [`49187234302`](https://github.com/mshall/kiorly-marketplace/actions/runs/49187234302) **IN_PROGRESS**/queued; **FIXTURE_TESTED**; Cognito MFA UAT / live step-up = **BLOCKED_FOUNDER**; `LEGACY_BROAD` **not** flipped; **not Deployed** | **IN_PROGRESS** |
| ENT-03/04 reporting+exports (Wave 3) | marketplace [#222](https://github.com/mshall/kiorly-marketplace/pull/222) | **`0e760feb`** `cursor/cc-ent03-reporting-exports-1a69` | OPEN / MERGEABLE (UNSTABLE) | PR `ci` [`49187421882`](https://github.com/mshall/kiorly-marketplace/actions/runs/49187421882) **IN_PROGRESS**/queued; flag `CONTROL_CENTER_REPORTING_ENABLED` default **OFF**; **not Deployed** | **IN_PROGRESS** |
| OPS-02 Product Adoption Analytics (Wave 3) | marketplace [#223](https://github.com/mshall/kiorly-marketplace/pull/223) | **`c3d3594c`** `cursor/cc-ops02-adoption-1a69` | OPEN / MERGEABLE (UNSTABLE) | PR `ci` [`49187601958`](https://github.com/mshall/kiorly-marketplace/actions/runs/49187601958) **IN_PROGRESS**/queued; flag `CONTROL_CENTER_PRODUCT_ADOPTION_ENABLED` default **OFF** (CS flag also **OFF**); **not Deployed** | **IN_PROGRESS** |

**Wave 3 open-PR set (refresh 39):** account #68 + marketplace #217–#223 — pointers recorded. #68 PR-**`CI_VERIFIED`** 5/5; #217 PR-**`CI_VERIFIED`** 13/13; #218 tip **`095a63e`** CI **IN_PROGRESS** (supersedes `5ee1115e` FAILURE); #219 tip **`11f1f1c4`** CI **IN_PROGRESS**; #220 tip **`393a5957`** CI **FAILURE**; #221–#223 CI pending; **not Deployed**.

**Still `EXTERNAL_APPROVAL_REQUIRED` / `BLOCKED_FOUNDER` (not engineering excuses):** Cognito privileged-pool MFA UAT; Gate D live money; live R-17 apply with MAPR approval; `CONTROL_CENTER_LEGACY_BROAD_WORKSPACE=false` on kx-test; second-market seats; production IdP mode changes. Merging Wave 1–2 PRs ≠ programme complete / LIVE_ACTIVATED.

---

# 0. Index — all required IDs

**Titles = FINAL-001 exact approved meanings.** Prior conflicting titles preserved under `HIST-*` in [`CANONICAL_REQUIREMENTS.yaml`](./CANONICAL_REQUIREMENTS.yaml). Statuses use §53 evidence labels (no false Deployed/Cutover).

| ID | Title | Provenance | Pri | Status | Gate now | Owning repo |
|---|---|---|---|---|---|---|
| IDP-01 | Provider abstraction layer | FINAL-001 | P0 | MERGED | MAIN_CI incomplete (tip ci FAILURE) | kiorly-account |
| IDP-02 | Canonical identity independence | FINAL-001 | P0 | MERGED | MAIN_CI incomplete | kiorly-account |
| IDP-03 | Identity provider configuration model | FINAL-001 | P0 | MERGED | MAIN_CI incomplete | kiorly-account |
| IDP-04 | Supported operating modes | FINAL-001 | P0 | MERGED | MAIN_CI incomplete | kiorly-account |
| IDP-05 | Identity Provider Management Center | FINAL-001 | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace (+ account contracts) |
| IDP-06 | Identity provider permissions and governance | FINAL-001 | P0 | MERGED | MAIN_CI incomplete | kiorly-account |
| IDP-07 | Safe identity provider change lifecycle | FINAL-001 | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| IDP-08 | Bidirectional migration engine | FINAL-001 | P0 | IN_PROGRESS | ENGINEERING incomplete | kiorly-account |
| IDP-09 | Session and token security during coexistence | FINAL-001 | P1 | NOT_STARTED | ENGINEERING incomplete | kiorly-account |
| IDP-10 | Prevention of administrative lockout | FINAL-001 | P0 | NOT_STARTED | ENGINEERING + EXTERNAL when started | account |
| IDP-11 | Controlled rollback | FINAL-001 | P1 | NOT_STARTED | ENGINEERING incomplete | kiorly-account |
| IDP-12 | Monitoring, reliability and provider comparison | FINAL-001 | P2 | NOT_STARTED | ENGINEERING incomplete | account + marketplace |
| IDP-13 | Cloud placement and regional independence | FINAL-001 | P0 | NOT_STARTED | EXTERNAL likely | account + infra |
| IDP-14 | Completion of existing Keycloak work | FINAL-001 | P1 | IN_PROGRESS | #64 packaging only — not cutover | account |
| IDP-15 | Multi-provider acceptance tests | FINAL-001 | P0 | NOT_STARTED | ENGINEERING + EXTERNAL | account |
| IDP-A | Cognito continuation | FINAL-001 §41 | P0 | NOT_STARTED | see §2 | account |
| IDP-B | Keycloak independent operation | FINAL-001 §41 | P0 | NOT_STARTED | see §2 | account |
| IDP-C | Controlled coexistence | FINAL-001 §41 | P0 | NOT_STARTED | see §2 | account |
| IDP-D | Cognito-to-Keycloak migration | FINAL-001 §41 | P0 | NOT_STARTED | see §2 | account |
| IDP-E | Keycloak-to-Cognito migration | FINAL-001 §41 | P0 | NOT_STARTED | see §2 | account |
| IDP-F | Privileged workforce migration | FINAL-001 §41 | P0 | NOT_STARTED | see §2 | account |
| IDP-G | Migration rollback | FINAL-001 §41 | P0 | NOT_STARTED | see §2 | account |
| IDP-H | Provider failure and secure recovery | FINAL-001 §41 | P0 | NOT_STARTED | see §2 | account |
| IDP-I | Token confusion prevention | FINAL-001 §41 | P0 | NOT_STARTED | see §2 | account |
| IDP-J | Unauthorized provider change denial | FINAL-001 §41 | P0 | NOT_STARTED | see §2 | account |
| IDP-K | Concurrent activation protection | FINAL-001 §41 | P0 | NOT_STARTED | see §2 | account |
| IDP-L | Administrative recovery | FINAL-001 §41 | P0 | NOT_STARTED | see §2 | account |
| SEC-01 | Full-dimensional ABAC | FINAL-001 | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| SEC-02 | Authorization coverage across all domains | FINAL-001 | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| SEC-03 | Customer Success authorization correction | FINAL-001 | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| SEC-04 | Generalized persistent role migration | FINAL-001 | P0 | MERGED | tip ci IN_PROGRESS — not DEPLOYED_TEST | marketplace |
| SEC-05 | Privileged MFA, JIT and Break Glass | FINAL-001 | P0 | IN_PROGRESS | ENGINEERING + BLOCKED_FOUNDER for live MFA UAT | marketplace |
| SEC-06 | Cross-service emergency controls | FINAL-001 | P0 | NOT_STARTED | ENGINEERING incomplete | marketplace |
| SEC-07 | Healthcare data protection and audit | FINAL-001 | P0 | NOT_STARTED | ENGINEERING incomplete | marketplace |
| FIN-01 | Authoritative cross-vertical billing contracts | FINAL-001 | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| FIN-02 | Executive Intelligence Center | FINAL-001 | P2 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| FIN-03 | Financial management and commercial governance | FINAL-001 | P0 | NOT_STARTED | ENGINEERING + EXTERNAL for live money | marketplace Pay |
| OPS-01 | Complete Customer Success Center | FINAL-001 | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| OPS-02 | Product Adoption Analytics | FINAL-001 | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| OPS-03 | Renewal and Retention Management | FINAL-001 | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| OPS-04 | Organization, Facility and Branch Registry | FINAL-001 | P0 | NOT_STARTED | ENGINEERING incomplete | marketplace |
| OPS-05 | Patient Account Administration | FINAL-001 | P0 | NOT_STARTED | ENGINEERING incomplete | marketplace |
| OPS-06 | Enterprise Support and Unified Operations | FINAL-001 | P1 | NOT_STARTED | ENGINEERING incomplete | marketplace |
| OPS-07 | Marketplace and Business Administration | FINAL-001 | P1 | NOT_STARTED | ENGINEERING incomplete | marketplace |
| ENT-01 | Marketing and Growth Center | FINAL-001 | P1 | NOT_STARTED | ENGINEERING incomplete | marketplace |
| ENT-02 | Enterprise Content Management System | FINAL-001 | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| ENT-03 | Unified Reporting Center | FINAL-001 | P2 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| ENT-04 | Generalized Secure Export Framework | FINAL-001 | P2 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| ENT-05 | Compliance Center | FINAL-001 | P2 | NOT_STARTED | ENGINEERING incomplete | marketplace |
| ENT-06 | Platform Health and Incident Operations | FINAL-001 | P0 | NOT_STARTED | ENGINEERING incomplete | marketplace |
| ENT-07 | Custom Roles and Access Reviews | FINAL-001 | P1 | NOT_STARTED | ENGINEERING incomplete | marketplace |
| ENT-08 | Configuration, Feature Flags and Approval Governance | FINAL-001 | P2 | NOT_STARTED | ENGINEERING incomplete | marketplace |
| UX-01 | Complete authenticated administrative workflows | FINAL-001 | P0 | NOT_STARTED | ENGINEERING incomplete | marketplace |
| UX-02 | Enterprise tables, forms and responsive design | FINAL-001 | P1 | NOT_STARTED | ENGINEERING incomplete | marketplace |
| A–O | Founder mega-brief §40 scenarios | MATRIX_CROSSWALK | P0 | IN_PROGRESS | see §A–Z | marketplace |
| P–Z | Extended A–Z letters (beyond §40 A–O) | RECONSTRUCTED | P2 | NOT_STARTED | ENGINEERING incomplete | marketplace |
| K01–K20 | Identity acceptance suite | VERBATIM | P0 | NOT_STARTED (hosted) | not LIVE_ACTIVATED | account |

### Historical ID crosswalk (do not reuse bare IDs)

Former conflicting titles → `HIST-*` (full list in YAML). High-risk false-closure rows:

| Historical ID | Former bare ID | Preserved meaning |
|---|---|---|
| HIST-MATRIX-OPS-04 | OPS-04 | JIT PAM lifecycle (API+UI) |
| HIST-MATRIX-OPS-05 | OPS-05 | Kill switches (shell + finer) |
| HIST-MATRIX-OPS-06 | OPS-06 | Admin search + audit center |
| HIST-MATRIX-OPS-07 | OPS-07 | Platform health + compliance hubs |
| HIST-MATRIX-ENT-01 | ENT-01 | Customer Success Center API |
| HIST-MATRIX-ENT-05 | ENT-05 | CMS / content hub links |
| HIST-MATRIX-ENT-06 | ENT-06 | Trusted migration approval apply path |
| HIST-MATRIX-ENT-07 | ENT-07 | Per-seat EG countries (+ second market) |
| HIST-MATRIX-UX-01 | UX-01 | Control Center shell / workspaces / AR+EN |
| HIST-MATRIX-SEC-06 | SEC-06 | Legacy broad retirement (`NX-CC-LEGACY-BROAD`) |
| HIST-MATRIX-SEC-07 | SEC-07 | Cognito MFA / Break Glass holder proof |
| HIST-MATRIX-FIN-03 | FIN-03 | Live money / Gate D |
| HIST-RECON-IDP-A…L | IDP-A…L | Prior reconstructed acceptance titles |

---

# 1. Multi-IdP workstream (IDP-01..15)


### IDP-01

| Field | Value |
|---|---|
| Requirement ID | IDP-01 |
| Parent | Multi-IdP |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | Identity |
| Owner | Passport / IdP wave |
| Dependencies | Founder multi-IdP decision (recorded) |
| Existing implementation | Wave 1 on [#67](https://github.com/mshall/kiorly-account/pull/67): `packages/idp-provider` CognitoAdapter+KeycloakAdapter + contracts (`c9b068fa`) + lockfile sync (`80129dd`). Main: Cognito path + soft Keycloak packaging on #64 only. |
| Exact remaining defect | Abstraction not on `main`; no product runtime uses adapters; Wave 1 unmerged. |
| Required change | Merge Wave 1 package (#67 CI green); keep default COGNITO_ONLY; do not force #64 cutover. |
| Acceptance criteria | Capability matrix tests green; both adapters implement IdpProviderAdapter; honest unsupported capabilities throw (no silent fallback). |
| Expected evidence | FIXTURE_TESTED vitest on package; CI_VERIFIED on merge tip |
| PR | [#67](https://github.com/mshall/kiorly-account/pull/67) **OPEN** (docs also [#165](https://github.com/mshall/kiorly-workspace/pull/165)) |
| Commit SHA | head **`b90a9c9`** (`c9b068fa` + `80129dd`) |
| Test/CI/Deploy | PR `ci` [`49176477417`](https://github.com/mshall/kiorly-account/actions/runs/49176477417) **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged; not tip) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | target ENGINEERING_COMPLETE |

### IDP-02

| Field | Value |
|---|---|
| Requirement ID | IDP-02 |
| Title (FINAL-001) | Canonical identity independence |
| Parent | Multi-IdP / IDP-01 |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | Identity |
| Owner | Passport |
| Dependencies | IDP-01 |
| Existing implementation | Wave 1 #67 **MERGED**; prior RECONSTRUCTED “mapping” wording preserved as `HIST-RECON-IDP-02`. |
| Exact remaining defect | FINAL-001 meaning is **canonical identity independence** (not merely a mapping sketch). Durable issuer+subject independence may still be incomplete after #67 merge; tip ci FAILURE blocks MAIN_CI_VERIFIED. |
| Required change | Keep canonical identities independent of provider `sub`; additive binding; never auto-link by email/phone/name alone. |
| Acceptance criteria | Canonical identity survives provider change; two providers bind only via explicit link; orphaned bindings detectable. |
| Expected evidence | FIXTURE_TESTED + migration if schema |
| PR | [#67](https://github.com/mshall/kiorly-account/pull/67) (with IDP-01) |
| Commit SHA | head **`b90a9c9`** |
| Test/CI/Deploy | PR `ci` **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### IDP-03

| Field | Value |
|---|---|
| Requirement ID | IDP-03 |
| Parent | Multi-IdP |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | Identity config |
| Owner | Passport |
| Dependencies | IDP-01 |
| Existing implementation | `config/idp.json` + Wave 1 `multiProvider` config model on branch. |
| Exact remaining defect | Versioned multi-provider scopes not on main; secrets discipline must stay refs-only. |
| Required change | Ship versioned env/market/population scopes; trusted issuer allow-lists; secret refs only. |
| Acceptance criteria | Invalid issuer rejected; Cognito continuation config remains default. |
| Expected evidence | FIXTURE_TESTED config tests |
| PR | [#67](https://github.com/mshall/kiorly-account/pull/67) (with IDP-01) |
| Commit SHA | head **`b90a9c9`** |
| Test/CI/Deploy | PR `ci` **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### IDP-04

| Field | Value |
|---|---|
| Requirement ID | IDP-04 |
| Parent | Multi-IdP |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | Identity ops |
| Owner | Passport |
| Dependencies | IDP-01, IDP-03 |
| Existing implementation | Modes enum + transition guards on branch; default `COGNITO_ONLY`. |
| Exact remaining defect | Mode machine not wired to runtime on main; no audit of transitions. |
| Required change | Enforce allowed transitions; reject COGNITO_ONLY→KEYCLOAK_ONLY jumps; no silent failover. |
| Acceptance criteria | Transition tests; unauthorized mode change denied; auth failure never silently switches provider. |
| Expected evidence | FIXTURE_TESTED |
| PR | [#67](https://github.com/mshall/kiorly-account/pull/67) (with IDP-01) |
| Commit SHA | head **`b90a9c9`** |
| Test/CI/Deploy | PR `ci` **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### IDP-05

| Field | Value |
|---|---|
| Requirement ID | IDP-05 |
| Parent | Multi-IdP |
| Priority | P1 |
| Owning repo | kiorly-marketplace (Account #67 contracts) |
| Domain | Ops UX — Identity Provider Management Center |
| Owner | CC + Passport |
| Dependencies | IDP-01..04, IDP-06 |
| Existing implementation | Concurrent [#213](https://github.com/mshall/kiorly-marketplace/pull/213) `2be9bfd2`: Global › Identity & Access nav + stubs; Nest `identity-providers` routes; thin DTO seam mirroring Account `@kiorly/idp-provider`; `identity.provider.*` permissions; flag `CONTROL_CENTER_IDENTITY_PROVIDERS_ENABLED` default OFF. Workspace handoff [#166](https://github.com/mshall/kiorly-workspace/pull/166). |
| Exact remaining defect | Not on `main`; live OIDC probe / migration engine out of scope; flag OFF; PR-`CI_VERIFIED` 13/13; **not tip Deployed**. |
| Required change | Land #213 after CI green; keep Cognito default; no forced Keycloak cutover (#64). |
| Acceptance criteria | Operators can view provider health/mode without product-super auto-grants; mutations step-up + emergency gate. |
| Expected evidence | FIXTURE_TESTED → PR-`CI_VERIFIED` → tip-`CI_VERIFIED` → `DEPLOYED_TEST` |
| PR | [#213](https://github.com/mshall/kiorly-marketplace/pull/213) **OPEN**; docs [#166](https://github.com/mshall/kiorly-workspace/pull/166) |
| Commit SHA | `2be9bfd2` |
| Test/CI/Deploy | PR `ci` [`49184336885`](https://github.com/mshall/kiorly-marketplace/actions/runs/49184336885) **SUCCESS** → PR-**`CI_VERIFIED`** (13/13; unmerged; not tip Deployed) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### IDP-06

| Field | Value |
|---|---|
| Requirement ID | IDP-06 |
| Parent | Multi-IdP |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | RBAC |
| Owner | Passport |
| Dependencies | IDP-01 |
| Existing implementation | `identity.provider.*` keys on branch (`view`,`configure`,`mode.transition`,`migrate.plan`,`migrate.apply`,`rollback`,`health.read`,`binding.manage`). |
| Exact remaining defect | Keys not enforced in marketplace/Passport guards on main; product supers must not auto-receive. |
| Required change | Wire permissions into guards; document grants for platform_owner only by default. |
| Acceptance criteria | marketplace_super_admin / business_super_admin denied IdP mutate without explicit seat. |
| Expected evidence | FIXTURE_TESTED deny tests |
| PR | [#67](https://github.com/mshall/kiorly-account/pull/67) (with IDP-01) |
| Commit SHA | head **`b90a9c9`** |
| Test/CI/Deploy | PR `ci` **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### IDP-07

| Field | Value |
|---|---|
| Requirement ID | IDP-07 |
| Parent | Multi-IdP / IDP-05 |
| Priority | P0 |
| Owning repo | kiorly-marketplace |
| Domain | IdP lifecycle governance |
| Owner | CC + Passport |
| Dependencies | IDP-05, IDP-03/04 |
| Existing implementation | Concurrent [#213](https://github.com/mshall/kiorly-marketplace/pull/213): governed lifecycle state machine with invalid-transition rejection (no boolean toggle activation). |
| Exact remaining defect | Not on `main`; IDP-08 live migration engine / OIDC probe still out of scope. **Note:** an earlier RECONSTRUCTED title ("token trust boundary") is deferred — issuer/audience hardening remains required under coexistence but is not the Final Directive IDP-07 title used by Wave #213. |
| Required change | Land lifecycle with IDP-05; reject illegal mode/activation transitions; audit transitions. |
| Acceptance criteria | Illegal lifecycle transitions denied; Cognito remains default; no silent provider flip. |
| Expected evidence | FIXTURE_TESTED → CI → Deploy |
| PR | [#213](https://github.com/mshall/kiorly-marketplace/pull/213) **OPEN** |
| Commit SHA | `2be9bfd2` |
| Test/CI/Deploy | PR `ci` [`49184336885`](https://github.com/mshall/kiorly-marketplace/actions/runs/49184336885) **SUCCESS** → PR-**`CI_VERIFIED`** (13/13) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### IDP-08

| Field | Value |
|---|---|
| Requirement ID | IDP-08 |
| Parent | Multi-IdP |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | Migration |
| Owner | Passport |
| Dependencies | IDP-01..04, IDP-02 |
| Existing implementation | Concurrent Wave 3 [#68](https://github.com/mshall/kiorly-account/pull/68) **`c5b68b6`** (merged main + HTMLElement calc-mount fix; supersedes `aed9c128`): bidirectional Cognito↔Keycloak migration engine (pointer; not tip Deploy). Wave 1 eligibility stub superseded on branch. |
| Exact remaining defect | Not on `main`; PR-`CI_VERIFIED` 5/5 on `c5b68b6`; live apply still EXTERNAL; **not Deployed**. |
| Required change | Land #68 after review; dry-run/apply/rollback without deleting Cognito pools on incomplete migration; do not treat #64 as cutover. |
| Acceptance criteria | Dry-run report; apply requires IDP-06 migrate.apply + founder ref; rollback tested. |
| Expected evidence | FIXTURE_TESTED → PR-`CI_VERIFIED`; live apply EXTERNAL |
| PR | [#68](https://github.com/mshall/kiorly-account/pull/68) **OPEN** |
| Commit SHA | **`c5b68b6`** |
| Test/CI/Deploy | PR `ci` [`49186571611`](https://github.com/mshall/kiorly-account/actions/runs/49186571611) **SUCCESS** → PR-**`CI_VERIFIED`** (5/5; unmerged; not tip Deployed) |
| Status | IN_PROGRESS |
| Genuine external blocker | live apply needs founder |
| Programme gate | ENGINEERING_COMPLETE then EXTERNAL for LIVE |

### IDP-09

| Field | Value |
|---|---|
| Requirement ID | IDP-09 |
| Parent | Multi-IdP |
| Priority | P1 |
| Owning repo | kiorly-account |
| Domain | Sessions |
| Owner | Passport |
| Dependencies | IDP-01, @kiorly/backchannel |
| Existing implementation | Local back-channel fixtures; Cognito lacks native OIDC back-channel (compensating path documented). |
| Exact remaining defect | Cross-provider revoke fan-out not proven on kx-test. |
| Required change | Unify revoke → session.revoked fan-out for both adapters. |
| Acceptance criteria | Remote revoke propagates to test client within SLO; audited. |
| Expected evidence | LOCAL_E2E then DEPLOYED_TEST |
| PR | — |
| Commit SHA | — |
| Test/CI/Deploy | — |
| Status | OPEN |
| Genuine external blocker | none for eng; pool apply for Cognito UAT |
| Programme gate | ACTIVATION_READY |

### IDP-10

| Field | Value |
|---|---|
| Requirement ID | IDP-10 |
| Parent | Multi-IdP / R-04 / CC-SUP-008 |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | MFA |
| Owner | Founder + Passport |
| Dependencies | Privileged Cognito pool tofu; Keycloak TOTP if KEYCLOAK_ONLY/COEXISTENCE |
| Existing implementation | Passport mint MFA gate DEPLOYED_TEST (#53 lineage); Cognito pool MFA OPTIONAL / no acr — BLOCKED_FOUNDER. Runbook: COGNITO_MFA_PILOT_RUNBOOK.md. |
| Exact remaining defect | No holder SIGNED_IN_VERIFIED TOTP on kx-test; step-up refuses Cognito tokens without acr. |
| Required change | Founder/AWS apply privileged pool; enrol holders; prove step-up. |
| Acceptance criteria | Named holder MFA enrol + step-up observed → SIGNED_IN_VERIFIED. |
| Expected evidence | SIGNED_IN_VERIFIED |
| PR | infra/founder |
| Commit SHA | — |
| Test/CI/Deploy | runbook |
| Status | OPEN |
| Genuine external blocker | AWS/tofu credentials + founder UAT |
| Programme gate | EXTERNAL_APPROVAL_REQUIRED → LIVE_ACTIVATED |

### IDP-11

| Field | Value |
|---|---|
| Requirement ID | IDP-11 |
| Parent | Multi-IdP |
| Priority | P1 |
| Owning repo | kiorly-account |
| Domain | Clients |
| Owner | Passport |
| Dependencies | IDP-03 |
| Existing implementation | `config/idp.json` clients; K02 LOCAL_FIXTURE_MAPPED. |
| Exact remaining defect | Client registry portability across Cognito app clients vs Keycloak clients not proven. |
| Required change | Single registry → both adapters; env overrides tested. |
| Acceptance criteria | Same client id set renders on both backends in COEXISTENCE without secret leakage. |
| Expected evidence | FIXTURE_TESTED |
| PR | — |
| Commit SHA | — |
| Test/CI/Deploy | — |
| Status | PARTIAL |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### IDP-12

| Field | Value |
|---|---|
| Requirement ID | IDP-12 |
| Parent | Multi-IdP / OPS |
| Priority | P2 |
| Owning repo | kiorly-account + marketplace |
| Domain | Observability |
| Owner | Ops |
| Dependencies | IDP-01 healthCheck |
| Existing implementation | Adapter healthCheck contract only. |
| Exact remaining defect | No ops dashboard/alerts for IdP backends (K20). |
| Required change | Health endpoints + CC health hub cards; alerts NEEDS_HUMAN recipients. |
| Acceptance criteria | Unhealthy provider visible without PHI; page AR/EN. |
| Expected evidence | BUILT + DEPLOYED_TEST |
| PR | — |
| Commit SHA | — |
| Test/CI/Deploy | — |
| Status | OPEN |
| Genuine external blocker | alert recipients |
| Programme gate | ACTIVATION_READY |

### IDP-13

| Field | Value |
|---|---|
| Requirement ID | IDP-13 |
| Parent | Multi-IdP |
| Priority | P0 |
| Owning repo | kiorly-account / infra |
| Domain | Secrets |
| Owner | Founder + Passport |
| Dependencies | OpenTofu; Secrets Manager refs |
| Existing implementation | Config-as-code pattern; no secrets in git (standing rule). |
| Exact remaining defect | Dual-provider secret refs / tofu modules not applied for Keycloak HA or privileged Cognito pool. |
| Required change | Tofu modules with refs only; founder-approved apply. |
| Acceptance criteria | No secret material in repo; apply evidence recorded. |
| Expected evidence | DEPLOYED_TEST after founder apply |
| PR | — |
| Commit SHA | — |
| Test/CI/Deploy | tofu (founder) |
| Status | OPEN |
| Genuine external blocker | founder tofu/AWS |
| Programme gate | EXTERNAL_APPROVAL_REQUIRED |

### IDP-14

| Field | Value |
|---|---|
| Requirement ID | IDP-14 |
| Parent | Multi-IdP |
| Priority | P1 |
| Owning repo | kiorly-account |
| Domain | TEST rehearsal |
| Owner | Passport |
| Dependencies | IDP-01..04, IDP-13 |
| Existing implementation | None hosted. |
| Exact remaining defect | No kx-test dual-provider rehearsal; #64 cutover path must not be used. |
| Required change | Non-prod Keycloak sidecar or ECS rehearsal under COEXISTENCE without retiring Cognito. |
| Acceptance criteria | COEXISTENCE on TEST only; Cognito still authenticates pilot holders; documented rollback. |
| Expected evidence | DEPLOYED_TEST + runbook |
| PR | — |
| Commit SHA | — |
| Test/CI/Deploy | — |
| Status | OPEN |
| Genuine external blocker | founder AWS capacity |
| Programme gate | EXTERNAL_APPROVAL_REQUIRED |

### IDP-15

| Field | Value |
|---|---|
| Requirement ID | IDP-15 |
| Parent | Multi-IdP / K01–K20 |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | Evidence |
| Owner | Passport |
| Dependencies | IDP-01..14, identity-k-suite.json |
| Existing implementation | K01–K20 LOCAL_FIXTURE_MAPPED / NOT_APPLICABLE_LOCAL; awsTestStatus UNVERIFIED (#66 `0738b8e4`). |
| Exact remaining defect | No live AWS TEST PASS evidence under Cognito or Keycloak modes. |
| Required change | Run hosted suite per mode; never claim PASS from mapping alone. |
| Acceptance criteria | Per-case awsTestStatus evidence; productionLocked remains until founder unlock. |
| Expected evidence | CI artifact + SIGNED_IN where applicable |
| PR | #66 merged mapping only |
| Commit SHA | 0738b8e4 |
| Test/CI/Deploy | CI_VERIFIED + DEPLOYED_TEST tip; live K suite UNVERIFIED |
| Status | OPEN |
| Genuine external blocker | hosted IdP + founder for PASS claims |
| Programme gate | EXTERNAL for LIVE_ACTIVATED |

---

# 2. Multi-IdP acceptance scenarios (IDP-A..L) — FINAL-001 §41

> Exact approved acceptance definitions restored from FINAL INTEGRATION §41. Prior reconstructed titles preserved as `HIST-RECON-IDP-A`…`L` in [`CANONICAL_REQUIREMENTS.yaml`](./CANONICAL_REQUIREMENTS.yaml).  
> Do **not** substitute invalid-transition unit tests for bidirectional migration acceptance, or configuration fixtures for hosted provider qualification.

| ID | Scenario | Pri | Status | Defect / required change | Gate |
|---|---|---|---|---|---|
| IDP-A | Cognito continuation | P0 | NOT_STARTED | Prove Cognito continuation with provider-issued tokens + synthetic identities; canonical identity preserved | EXTERNAL for SIGNED_IN |
| IDP-B | Keycloak independent operation | P0 | NOT_STARTED | Keycloak operates independently; #64 packaging only — not cutover merge | EXTERNAL + eng |
| IDP-C | Controlled coexistence | P0 | NOT_STARTED | Both providers coexist under governed modes; session/token security (IDP-09) | ENGINEERING incomplete |
| IDP-D | Cognito-to-Keycloak migration | P0 | NOT_STARTED | Bidirectional migration engine (IDP-08) Cognito→Keycloak path; not unit-mode substitutes | ENGINEERING incomplete |
| IDP-E | Keycloak-to-Cognito migration | P0 | NOT_STARTED | Bidirectional migration engine (IDP-08) Keycloak→Cognito path | ENGINEERING incomplete |
| IDP-F | Privileged workforce migration | P0 | NOT_STARTED | Privileged seats migrate with MFA/scoped roles preserved | EXTERNAL + eng |
| IDP-G | Migration rollback | P0 | NOT_STARTED | Controlled rollback (IDP-11) proven after migration attempt | ENGINEERING incomplete |
| IDP-H | Provider failure and secure recovery | P0 | NOT_STARTED | Failure does not silently fail open; secure recovery | ENGINEERING incomplete |
| IDP-I | Token confusion prevention | P0 | NOT_STARTED | Issuer/audience confusion denied under coexistence | ENGINEERING incomplete |
| IDP-J | Unauthorized provider change denial | P0 | NOT_STARTED | Unauthorized IdP change denied (permissions + lifecycle) | ENGINEERING incomplete |
| IDP-K | Concurrent activation protection | P0 | NOT_STARTED | Concurrent activation cannot race into unsafe dual-primary | ENGINEERING incomplete |
| IDP-L | Administrative recovery | P0 | NOT_STARTED | Admin lockout prevention / recovery (IDP-10) proven | EXTERNAL + eng |

---

# 3. Security workstream (SEC-01..07)


### SEC-01

| Field | Value |
|---|---|
| Requirement ID | SEC-01 |
| Parent | Final Directive SEC |
| Priority | P0 |
| Owning repo | kiorly-marketplace |
| Domain | ABAC |
| Owner | CC auth |
| Dependencies | CC-SUP-002/004; scoped-role-assignments |
| Existing implementation | Tuple ABAC for product/country/org/tenant BUILT on tip `d806f694`. Concurrent [#212](https://github.com/mshall/kiorly-marketplace/pull/212) `97ba6edb`: full-dimension scope catalog extension (vertical, legalEntity, facility, branch, resourceType/Id, dataClassification, sessionAssurance, approvalRequired, effectivity). |
| Exact remaining defect | Extra dimensions not in kernel on main; Cartesian mix risk if partially added; unmerged. |
| Required change | Merge #212 (PR CI green); extend assignment/query kernel atomically; forbid Cartesian combination across seats; tests for forbidden combos. |
| Acceptance criteria | One assignment authorizes whole operation; mixed dimensions never synthesize a third seat. |
| Expected evidence | FIXTURE_TESTED + LOCAL_E2E |
| PR | [#212](https://github.com/mshall/kiorly-marketplace/pull/212) **OPEN** (docs [#165](https://github.com/mshall/kiorly-workspace/pull/165)) |
| Commit SHA | `97ba6edb` |
| Test/CI/Deploy | PR `ci` [`49175287819`](https://github.com/mshall/kiorly-marketplace/actions/runs/49175287819) **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged; not tip) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### SEC-02

| Field | Value |
|---|---|
| Requirement ID | SEC-02 |
| Parent | SEC-01 / Final Directive |
| Priority | P1 |
| Owning repo | kiorly-marketplace |
| Domain | Admin operation inventory / fitness |
| Owner | CC auth |
| Dependencies | SEC-01 |
| Existing implementation | CONTROL_CENTER_ADMIN_ROUTE_INVENTORY.json + classification lint on tip. Concurrent Wave 3 [#217](https://github.com/mshall/kiorly-marketplace/pull/217) **`d1726ad6`** (TS2367 sensitivePolicy fix; supersedes `b9cfcc9a`): admin operation inventory + fitness gates. |
| Exact remaining defect | Not on `main`; PR-`CI_VERIFIED` 13/13 on `d1726ad6`; **not Deployed**. |
| Required change | Land #217 after review; keep inventory/fitness drift tests green with SEC-01 dimensions. |
| Acceptance criteria | Inventory lists every admin operation/dimension binding; undeclared use fails fitness. |
| Expected evidence | FIXTURE_TESTED → PR-`CI_VERIFIED` → tip |
| PR | [#217](https://github.com/mshall/kiorly-marketplace/pull/217) **OPEN** |
| Commit SHA | **`d1726ad6`** |
| Test/CI/Deploy | PR `ci` [`49186697330`](https://github.com/mshall/kiorly-marketplace/actions/runs/49186697330) **SUCCESS** → PR-**`CI_VERIFIED`** (13/13; unmerged; not tip Deployed) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### SEC-03

| Field | Value |
|---|---|
| Requirement ID | SEC-03 |
| Parent | Final Directive SEC / ENT-01 |
| Priority | P0 |
| Owning repo | kiorly-marketplace |
| Domain | Customer Success |
| Owner | CC Business |
| Dependencies | assignment-scoped-query; CS Center #197 |
| Existing implementation | CS API BUILT (#197 `dc75658f`) flag OFF. [#211](https://github.com/mshall/kiorly-marketplace/pull/211) `20c78c92` replaces flat `allowedMarketsForRoles` with assignment-preserving markets for CS scopeOf/assignee checks. |
| Exact remaining defect | Main tip may still derive CS markets from flat-role helpers when structured seats exist until #211 merges. |
| Required change | Merge #211 (PR CI green): assignment-preserving markets; parity with tickets. |
| Acceptance criteria | Structured seat EG-only cannot see SA CS orgs; unit SEC-03 green on tip. |
| Expected evidence | FIXTURE_TESTED → CI_VERIFIED → DEPLOYED_TEST |
| PR | [#211](https://github.com/mshall/kiorly-marketplace/pull/211) **OPEN** (docs [#165](https://github.com/mshall/kiorly-workspace/pull/165)) |
| Commit SHA | `20c78c92` |
| Test/CI/Deploy | PR `ci` [`49174880775`](https://github.com/mshall/kiorly-marketplace/actions/runs/49174880775) **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged; not tip) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### SEC-04

| Field | Value |
|---|---|
| Requirement ID | SEC-04 |
| Parent | Final Directive SEC / R-17 migration depth |
| Priority | P0 |
| Owning repo | kiorly-marketplace |
| Domain | Persistent role migration |
| Owner | CC auth |
| Dependencies | Account #59 MAPR path; SEC-01 dimensions |
| Existing implementation | Concurrent [#214](https://github.com/mshall/kiorly-marketplace/pull/214) `0074136e`: generalized persistent seat migration beyond `super_admin → platform_owner` to ops/finance/support/growth (exact structured bindings; dry-run; privilege-expansion detection; last Platform Owner protection; session revoke hooks). Does **not** flip `CONTROL_CENTER_LEGACY_BROAD_WORKSPACE`. **Prior MATRIX_CROSSWALK title** ("Fail-closed claims + tuple isolation") remains **CLOSED on tip** via #196/#205 — not this Final Directive ID. |
| Exact remaining defect | Not on `main`; PR-`CI_VERIFIED` (13/13); live MAPR apply + `LEGACY_BROAD=false` are founder/EXTERNAL; **not tip Deployed**. |
| Required change | Merge #214 (PR CI green 13/13); keep MAPR approval path; no auto-convert every historical Super Admin → unrestricted Platform Owner. |
| Acceptance criteria | Dry-run + bindings for product/country/vertical/org/tenant/resource/permissions/effectivity; privilege expansion detected; last owner protected. |
| Expected evidence | FIXTURE_TESTED → PR-`CI_VERIFIED` → tip then EXTERNAL for live apply |
| PR | [#214](https://github.com/mshall/kiorly-marketplace/pull/214) **OPEN** |
| Commit SHA | `0074136e` |
| Test/CI/Deploy | PR `ci` [`49183880194`](https://github.com/mshall/kiorly-marketplace/actions/runs/49183880194) **SUCCESS** → PR-**`CI_VERIFIED`** (13/13; unmerged; not tip Deployed) |
| Status | IN_PROGRESS |
| Genuine external blocker | live apply / env flip = founder (SEC-06) |
| Programme gate | ENGINEERING_COMPLETE (then EXTERNAL for LIVE) |

### SEC-05

| Field | Value |
|---|---|
| Requirement ID | SEC-05 |
| Parent | Final Directive §23 / CC-SUP-008 |
| Priority | P0 |
| Owning repo | kiorly-marketplace |
| Domain | Privileged MFA / JIT / Break Glass |
| Owner | CC auth |
| Dependencies | SEC-07 holder UAT; existing break-glass + JIT PAM |
| Existing implementation | Concurrent Wave 3 [#221](https://github.com/mshall/kiorly-marketplace/pull/221) **`508a6a50`**: `privileged-access.ts` (trusted MFA assurance, provider-switch bypass denial, privileged session idle/max-age opt-in, standing owner ≠ unrestricted emergency, Break Glass lifecycle checklist, record-only security notifications) + FIXTURE_TESTED unit specs. **Prior MATRIX_CROSSWALK** "Emergency mutation gates" (#186/#208) remains **CLOSED on tip**. |
| Exact remaining defect | Not on `main`; Cognito MFA UAT / live step-up flags remain **BLOCKED_FOUNDER**; no live MFA-verified Break Glass on kx-test. |
| Required change | Land #221 after CI green; keep `CONTROL_CENTER_LEGACY_BROAD_WORKSPACE` unflipped; Cognito pool MFA + holder enrol = founder (SEC-07). |
| Acceptance criteria | Scaffolding refuses provider-switch bypass; privileged session policy opt-in; Break Glass checklist recorded; live step-up remains external. |
| Expected evidence | FIXTURE_TESTED → PR-`CI_VERIFIED` → tip; live MFA = SIGNED_IN_VERIFIED (founder) |
| PR | [#221](https://github.com/mshall/kiorly-marketplace/pull/221) **OPEN** |
| Commit SHA | **`508a6a50`** |
| Test/CI/Deploy | PR `ci` [`49187234302`](https://github.com/mshall/kiorly-marketplace/actions/runs/49187234302) **IN_PROGRESS**; **FIXTURE_TESTED**; **not Deployed** |
| Status | IN_PROGRESS |
| Genuine external blocker | Cognito MFA UAT / live step-up = **BLOCKED_FOUNDER** (SEC-07) |
| Programme gate | ENGINEERING_COMPLETE (eng) + EXTERNAL_APPROVAL_REQUIRED (live UAT) |

### SEC-06

| Field | Value |
|---|---|
| Requirement ID | SEC-06 |
| Parent | CC-SUP-006 / R-01 |
| Priority | P0 |
| Owning repo | kiorly-marketplace |
| Domain | Legacy roles |
| Owner | Founder + CC |
| Dependencies | ENT-06 live R-17 apply |
| Existing implementation | JIT scrubbed of legacy broad (#184). Standing `NX-CC-LEGACY-BROAD-WORKSPACE` still ON by default. |
| Exact remaining defect | ops_admin/finance/support/growth_admin still enter every workspace. |
| Required change | Founder-approved R-17 apply + set `CONTROL_CENTER_LEGACY_BROAD_WORKSPACE=false` on kx-test; then delete exception. |
| Acceptance criteria | D4/D4b with exception OFF on Deployed image. |
| Expected evidence | SIGNED_IN_VERIFIED / env evidence |
| PR | — |
| Commit SHA | — |
| Test/CI/Deploy | — |
| Status | OPEN |
| Genuine external blocker | founder env flip + migration apply |
| Programme gate | EXTERNAL_APPROVAL_REQUIRED |

### SEC-07

| Field | Value |
|---|---|
| Requirement ID | SEC-07 |
| Parent | CC-SUP-008 / R-04 / IDP-10 |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | MFA / Break Glass |
| Owner | Founder |
| Dependencies | IDP-10 |
| Existing implementation | Mint gate DEPLOYED_TEST; break-glass vs owner governance BUILT (#152). |
| Exact remaining defect | No MFA-verified break-glass use on kx-test; legacy super_admin still in BREAK_GLASS set until R-17. |
| Required change | Holder MFA UAT; retire legacy alias after migration. |
| Acceptance criteria | SIGNED_IN_VERIFIED for platform_owner step-up. |
| Expected evidence | SIGNED_IN_VERIFIED |
| PR | — |
| Commit SHA | — |
| Test/CI/Deploy | — |
| Status | OPEN |
| Genuine external blocker | AWS MFA pool + founder UAT |
| Programme gate | EXTERNAL_APPROVAL_REQUIRED |

---

# 4. Finance (FIN-01..03)

| ID | Parent | Pri | Repo | Existing | Remaining defect | Required change | Status | Gate | External blocker |
|---|---|---|---|---|---|---|---|---|---|
| FIN-01 | Final Directive billing contracts | P0 | marketplace | Concurrent [#215](https://github.com/mshall/kiorly-marketplace/pull/215) `34dc53c7`: authoritative billing read contracts (estimated/recognized/unavailable/cash); org×catalogue price never labelled contracted MRR; Clinic SoT **UNAVAILABLE** out-of-process. **Prior MATRIX_CROSSWALK** "Finance scope isolation" (#142) remains **CLOSED on tip** | Not on `main`; vertical SoR gaps honest | Merge #215 (PR CI green); no fabricated zeros; Gate D untouched | **IN_PROGRESS** | ENGINEERING_COMPLETE | none for eng |
| FIN-02 | Final Directive Executive Intelligence | P2 | marketplace | Concurrent [#218](https://github.com/mshall/kiorly-marketplace/pull/218) **`095a63e`** (Docs/API.md openapi export; supersedes `5ee1115e`); flag `CONTROL_CENTER_EXEC_INTELLIGENCE_ENABLED` default **OFF**. Prior #206 SaaS billing projections remain on tip flag OFF | Not on `main`; PR CI **IN_PROGRESS**; **not Deployed** | Land after CI green; keep flag OFF | **IN_PROGRESS** | ENGINEERING_COMPLETE | flag enable = founder |
| FIN-03 | Financial management and commercial governance | P0 | marketplace Pay | Sandbox/mock + SIMULATED commercial only | Full FIN-03 depth NOT_STARTED; live PSP path is **HIST-MATRIX-FIN-03** (Gate D) **BLOCKED_FOUNDER** / **BLOCKED_EXTERNAL** | Engineering for governance depth + founder/PSP for live money | **NOT_STARTED** | EXTERNAL for live money | PSP + counsel |

---

# 5. Operations (OPS-01..07)

| ID | Parent | Pri | Evidence | Status | Gate |
|---|---|---|---|---|---|
| OPS-01 | Complete Customer Success Center | P1 | Concurrent [#216](https://github.com/mshall/kiorly-marketplace/pull/216) CS UI + #197 API (flag OFF). **HIST-MATRIX-OPS-01** queues board (#143) remains closed under its historical ID — does **not** close OPS-01 | **IN_PROGRESS** | ENGINEERING incomplete |
| OPS-02 | Product Adoption Analytics | P1 | Concurrent [#223](https://github.com/mshall/kiorly-marketplace/pull/223); flag OFF. **HIST-MATRIX-OPS-02** approvals inbox (#156/#204) preserved historically | **IN_PROGRESS** (not Deployed) | ENGINEERING incomplete |
| OPS-03 | Renewal and Retention Management | P1 | Concurrent [#220](https://github.com/mshall/kiorly-marketplace/pull/220); flag OFF. **HIST-MATRIX-OPS-03** ticket ABAC preserved historically | **IN_PROGRESS** (not Deployed) | ENGINEERING incomplete |
| OPS-04 | Organization, Facility and Branch Registry | P0 | No Final Directive registry delivery yet. **HIST-MATRIX-OPS-04** JIT PAM lifecycle remains closed historically (#139/#166/#201/#203/#207) | **NOT_STARTED** | ENGINEERING incomplete |
| OPS-05 | Patient Account Administration | P0 | No Final Directive patient-admin delivery yet. **HIST-MATRIX-OPS-05** kill switches remain closed historically (#186/#208) | **NOT_STARTED** | ENGINEERING incomplete |
| OPS-06 | Enterprise Support and Unified Operations | P1 | No Final Directive unified ops delivery yet. **HIST-MATRIX-OPS-06** admin search/audit remains closed historically (#151/#154) | **NOT_STARTED** | ENGINEERING incomplete |
| OPS-07 | Marketplace and Business Administration | P1 | No Final Directive admin depth delivery yet. **HIST-MATRIX-OPS-07** health/compliance hubs remain closed historically (#180) | **NOT_STARTED** | ENGINEERING incomplete |

Canonical **OPS-04..07** are **NOT_STARTED** under FINAL-001 meanings. Historical closed residual hubs stay on `HIST-MATRIX-OPS-*`. **OPS-01..03** remain **IN_PROGRESS** (unmerged / flag OFF) — tip Deploy tables owned by #167.

---

# 6. Enterprise (ENT-01..08)

| ID | Title | Pri | Existing | Remaining | Status | Gate | External |
|---|---|---|---|---|---|---|---|
| ENT-01 | Marketing and Growth Center | P1 | None for Final Directive meaning. **HIST-MATRIX-ENT-01** CS Center API (#197 flag OFF) preserved historically | Build Marketing/Growth Center | **NOT_STARTED** | ENGINEERING incomplete | — |
| ENT-02 | Enterprise Content Management System | P1 | Concurrent [#219](https://github.com/mshall/kiorly-marketplace/pull/219) CMS publish depth (flag OFF). CS UI is **OPS-01**, not an ENT-02 alias | CMS not on `main`; **not Deployed** | **IN_PROGRESS** | ENGINEERING incomplete | none |
| ENT-03 | Unified Reporting Center | P2 | Concurrent [#222](https://github.com/mshall/kiorly-marketplace/pull/222); flag OFF. **HIST-MATRIX-ENT-03** exec dashboard preserved historically | Not on `main`; **not Deployed** | **IN_PROGRESS** | ENGINEERING incomplete | flag enable = founder |
| ENT-04 | Generalized Secure Export Framework | P2 | Same [#222](https://github.com/mshall/kiorly-marketplace/pull/222); flag OFF. **HIST-MATRIX-ENT-04** commercial simulate preserved historically | Not on `main`; **not Deployed** | **IN_PROGRESS** | ENGINEERING incomplete | flag enable = founder |
| ENT-05 | Compliance Center | P2 | Shell content links only. **HIST-MATRIX-ENT-05** CMS hub links preserved historically | Compliance Center depth | **NOT_STARTED** | ENGINEERING incomplete | none |
| ENT-06 | Platform Health and Incident Operations | P0 | Health hub shell exists under **HIST-MATRIX-OPS-07**; MAPR apply is **HIST-MATRIX-ENT-06** | Incident ops depth for ENT-06 meaning | **NOT_STARTED** | ENGINEERING incomplete | founder for live apply (historical) |
| ENT-07 | Custom Roles and Access Reviews | P1 | None for Final Directive meaning. **HIST-MATRIX-ENT-07** per-seat EG countries preserved historically | Custom roles + access reviews | **NOT_STARTED** | ENGINEERING incomplete | founder second market (historical) |
| ENT-08 | Configuration, Feature Flags and Approval Governance | P2 | Approvals inbox is **HIST-MATRIX-OPS-02**; insurance shells were **HIST-MATRIX-ENT-08** | Config/flags/approval governance depth | **NOT_STARTED** | ENGINEERING incomplete | counsel where needed |

---

# 7. UX (UX-01..02)

| ID | Title | Pri | Status | Notes | Gate |
|---|---|---|---|---|---|
| UX-01 | Complete authenticated administrative workflows | P0 | **NOT_STARTED** | Shell/i18n alone is **HIST-MATRIX-UX-01** — insufficient for complete authenticated admin workflows | ENGINEERING incomplete |
| UX-02 | Enterprise tables, forms and responsive design | P1 | **NOT_STARTED** | Prior IdP operator UX reconstruction is **HIST-RECON-UX-02** | ENGINEERING incomplete |

---

# 8. Acceptance scenarios A–Z

## A–O (founder mega-brief §40) — authoritative harness: ACCEPTANCE_SCENARIOS_AO.md

| Letter | Name | Status | Remaining | Gate |
|---|---|---|---|---|
| A | Standalone Clinic | PARTIAL→improved HTTP in Wave 1 | Holder UAT | SIGNED_IN_VERIFIED |
| B | Marketplace-Connected Pharmacy | REUSE | — | REUSE |
| C | Marketplace Suspension | LOCAL_E2E_TESTED (HTTP wave) | Holder UAT | ACTIVATION_READY |
| D | Scoped Operations Employee | LOCAL_E2E + residual R-01 | SEC-06 env flip | EXTERNAL for full close |
| E | Pricing Configuration | PARTIAL (SIMULATED) | ENT-04 depth | ENGINEERING_COMPLETE |
| F | Financial Refund | BLOCKED Gate D | FIN-03 | EXTERNAL_APPROVAL_REQUIRED |
| G | Global Executive View | LOCAL_E2E | — | ACTIVATION_READY |
| H | Unauthorized Data Access | LOCAL_E2E | Continuous free-text NLP ≠ heuristic | ACTIVATION_READY |
| I | Regional Isolation | LOCAL_E2E | Second markets EXTERNAL | ACTIVATION_READY (EG) |
| J | Kill switch outage | LOCAL_E2E | — | ACTIVATION_READY |
| K | Provider License Expiry | REUSE | — | REUSE |
| L | Multi-Role Administrator | FIXTURE + seats | — | ACTIVATION_READY |
| M | Legacy Migration | Dry-run + apply path BUILT | Live apply EXTERNAL (ENT-06) | EXTERNAL for LIVE |
| N | Configuration Rollback | PARTIAL | Deeper rollback drills | ENGINEERING incomplete |
| O | Provider Data Export | PARTIAL | TTL export REUSE | ENGINEERING_COMPLETE |

## P–Z (RECONSTRUCTED extended letters)

Programme text says **A–Z**. Letters **P–Z** are not specified in-repo; track as **OPEN / UNVERIFIED** placeholders (do not invent PASS):

| Letters | Working assumption | Status |
|---|---|---|
| P–R | Multi-IdP operator scenarios (overlap IDP-A..L) | OPEN — execute via IDP-A..L |
| S–U | Enterprise CS / exec / commercial operator paths | OPEN — ENT-01..05 |
| V–X | Cross-workspace denial + audit explainability | PARTIAL — explainEffectiveAccess BUILT |
| Y–Z | Production enablement + holder MFA graduation | OPEN — SEC-06/07, R-05 |

---

# 9. Identity K01–K20

Source: `kiorly-account` `config/identity-k-suite.json` @ tip `0738b8e4` (**CI_VERIFIED** + tip-**DEPLOYED_TEST**).  
**All `awsTestStatus=UNVERIFIED`. Mapping ≠ PASS.**

| ID | Scope | Local | AWS TEST | Blocker |
|---|---|---|---|---|
| K01 | local bootstrap twice | NOT_APPLICABLE_LOCAL | UNVERIFIED | Hosted Keycloak |
| K02 | client registry | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K03 | OIDC | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K04 | OTP | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Real OTP forbidden |
| K05 | passkeys | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K06 | privileged MFA | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Cognito pool EXTERNAL |
| K07 | linking boundaries | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K08 | seat/JIT invalidation | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K09 | sessions/logout | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K10 | refresh/key rotation | NOT_APPLICABLE_LOCAL | UNVERIFIED | Hosted JWKS |
| K11 | synthetic migration | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K12 | replica/restore | NOT_APPLICABLE_LOCAL | UNVERIFIED | Hosted ops |
| K13 | artifact hygiene | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K14 | portable path | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K15 | placement matrix | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K16 | product smoke | NOT_APPLICABLE_LOCAL | UNVERIFIED | Cross-product |
| K17 | i18n/a11y | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted a11y |
| K18 | prod isolation | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Production locked |
| K19 | TEST rollback / Huawei | NOT_APPLICABLE_LOCAL | UNVERIFIED | Huawei forbidden |
| K20 | ops evidence | NOT_APPLICABLE_LOCAL | UNVERIFIED | Dashboards UNPRICED |

---

# 10. Top OPEN P0 (engineering first)

Statuses below are engineering pointers; tip SHA tables owned by #167. FINAL-001 meanings from [`CANONICAL_REQUIREMENTS.yaml`](./CANONICAL_REQUIREMENTS.yaml).

1. **IDP-01..04 / IDP-06** — [#67](https://github.com/mshall/kiorly-account/pull/67) **MERGED** on account tip `08409277` — tip `ci` **FAILURE** → not `MAIN_CI_VERIFIED` / not tip-`DEPLOYED_TEST`
2. **SEC-04** — [#214](https://github.com/mshall/kiorly-marketplace/pull/214) **MERGED** on marketplace tip `92424682` — tip `ci` **IN_PROGRESS** → not `MAIN_CI_VERIFIED` / not tip-`DEPLOYED_TEST`
3. **SEC-03** — [#211](https://github.com/mshall/kiorly-marketplace/pull/211) — `IN_PROGRESS` (unmerged)
4. **SEC-01** — [#212](https://github.com/mshall/kiorly-marketplace/pull/212) Full-dimensional ABAC — `IN_PROGRESS` (unmerged)
5. **IDP-05 / IDP-07** — [#213](https://github.com/mshall/kiorly-marketplace/pull/213) Identity Provider Management Center + safe lifecycle — `IN_PROGRESS` (unmerged)
6. **FIN-01** — [#215](https://github.com/mshall/kiorly-marketplace/pull/215) Authoritative cross-vertical billing contracts — `IN_PROGRESS` (unmerged)
7. **OPS-01** — [#216](https://github.com/mshall/kiorly-marketplace/pull/216) Complete Customer Success Center — `IN_PROGRESS` (unmerged); **ENT-02** is CMS (#219), not a CS-UI alias
8. **Wave 3 open-PR set** — [#68](https://github.com/mshall/kiorly-account/pull/68) IDP-08 + [#217](https://github.com/mshall/kiorly-marketplace/pull/217)–[#223](https://github.com/mshall/kiorly-marketplace/pull/223) — flags OFF / **not Deployed**; Cognito MFA UAT **BLOCKED_FOUNDER**
9. **FINAL-001 false-closure fixes** — canonical **OPS-04..07 / ENT-01 / ENT-05..08 / UX-01..02 / SEC-06..07 / FIN-03 / IDP-09..13 / IDP-15 / IDP-A..L** are **NOT_STARTED** (or IN_PROGRESS only where a matching PR exists); historical closed work stays on `HIST-*`
10. **HIST-MATRIX-SEC-06 / HIST-MATRIX-SEC-07 / HIST-MATRIX-FIN-03 / HIST-MATRIX-ENT-06** — genuine **BLOCKED_FOUNDER** / **BLOCKED_EXTERNAL** (legacy broad, Cognito MFA holder proof, Gate D, live MAPR apply); #64 stays **OPEN/CONFLICTING** (not cutover)

---

# 11. Residual PR wave CLOSED ledger (evidence pointers)

Marketplace residual merges on tip **`d806f694`** (`CI_VERIFIED` `49158239329`, `DEPLOYED_TEST` `49161508606`): #184–#190, #192, #196–#197, #200–#201, #203–#209 (+ #210 demand copy). Account CC: #59 MAPR, #56 seats, #53 MFA gate; tip **`0738b8e4`** Deploy `49151934327` SUCCESS. See [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) §1a for SHA table.

---

*End of executable backlog. Update rows when PRs merge; never invent green CI.*
