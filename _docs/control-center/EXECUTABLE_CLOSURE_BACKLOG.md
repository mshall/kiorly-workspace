# Control Center — Final Executable Closure Backlog

**Status of this file:** executable residual backlog for the Control Center programme after the residual PR wave closed.  
**Where this file and [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) disagree on tip/CI/Deploy facts, the matrix wins after re-verify; where either disagrees with code, code wins.**  
**Verified:** 14 Dec 2026 ~02:40 Europe/Madrid (UTC+1) — matrix **refresh 39** + Wave 3 (#68/`c5b68b6` + #217/`d1726ad6` PR-`CI_VERIFIED`; #218/`095a63e` CI **IN_PROGRESS**, supersedes `5ee1115e` FAILURE; #219/`11f1f1c4` CI **IN_PROGRESS**; #220/`393a5957` CI **FAILURE**; #221/`508a6a50` CI **FAILURE**; #222–#223 pending); Wave 2 #211–#216 all PR-`CI_VERIFIED`.  
**Companion:** [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) (authoritative tip ledger + R/MP/SUP rows).

## Non-negotiable programme statement

**Residual Control Center marketplace PR wave CLOSED ≠ programme complete.**  
Master Prompt / Final Directive / A–Z / Multi-IdP work remains open. Do **not** claim `PRODUCTION_QUALIFIED`, 9.9, or PASS without evidence.

**Founder architecture (13 Dec 2026 — supersedes Keycloak-only cutover):** support **both** AWS Cognito and self-hosted Keycloak; **no forced cutover**; **Kiorly Passport** remains the branded governance layer; canonical identities stay independent of provider `sub`. Account [#64](https://github.com/mshall/kiorly-account/pull/64) stays **OPEN/CONFLICTING** — harvest packaging only; do **not** merge as mandatory cutover.

## Evidence vocabulary

Same as the Closure Matrix: `PLANNED`, `IN_PROGRESS`, `BUILT`, `FIXTURE_TESTED`, `LOCAL_E2E_TESTED`, `CI_VERIFIED`, `DEPLOYED_TEST`, `SIGNED_IN_VERIFIED`, `ENABLED`, `PARTIAL`, `REUSE`, `UNVERIFIED`, `BLOCKED`, `BLOCKED_FOUNDER`, `NOT_APPLICABLE`, `CLOSED`.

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
| `VERBATIM` | Title taken from Wave-1 IdP / concurrent SEC agent prompts or `MULTI_PROVIDER_IDENTITY.md` |
| `MATRIX_CROSSWALK` | Title reconstructed from Closure Matrix R-/MP-/CC-SUP-/CC-ENT rows (Final Directive source file not in repo) |
| `RECONSTRUCTED` | Best-effort title for a required ID range with no verbatim source; treat as backlog placeholder until founder brief is filed |

## Tip evidence snapshot (refresh 39)

| Repo | Tip | CI | Deploy | Notes |
|---|---|---|---|---|
| `kiorly-marketplace` | **`d806f694`** (#204) | [`49158239329`](https://github.com/mshall/kiorly-marketplace/actions/runs/49158239329) **SUCCESS** → tip-**`CI_VERIFIED`** | [`49161508606`](https://github.com/mshall/kiorly-marketplace/actions/runs/49161508606) **SUCCESS** → tip-**`DEPLOYED_TEST`** | Residual CC code wave **CLOSED** on tip. Wave 1–2 Final Directive PRs **OPEN** (unmerged). Ready JSON HTTP 200 |
| `kiorly-account` | **`0738b8e4`** (#66) | [`49150800171`](https://github.com/mshall/kiorly-account/actions/runs/49150800171) **SUCCESS** → tip-**`CI_VERIFIED`** | [`49151934327`](https://github.com/mshall/kiorly-account/actions/runs/49151934327) **SUCCESS** → tip-**`DEPLOYED_TEST`** | Keycloak [#64](https://github.com/mshall/kiorly-account/pull/64) **OPEN/CONFLICTING** — do **not** merge as cutover. K01–K20 live TEST **UNVERIFIED** |
| Concurrent marketplace Wave 1–2 | see §Concurrent PR status below | PR-level CI per row (≠ tip) | n/a (unmerged) | Residual wave CLOSED ≠ programme complete |
| Concurrent account | [#67](https://github.com/mshall/kiorly-account/pull/67) IDP Wave 1 tip **`b90a9c9`** | [`49176477417`](https://github.com/mshall/kiorly-account/actions/runs/49176477417) **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged) | n/a | **OPEN** / MERGEABLE. Not #64 cutover |
| This backlog (workspace) | [#165](https://github.com/mshall/kiorly-workspace/pull/165) `cursor/cc-enterprise-closure-backlog-1a69` | docs `[skip ci]` | n/a | Refresh **39**; Wave 3 open-PR set #68 + #217–#223. Sibling [#166](https://github.com/mshall/kiorly-workspace/pull/166) |

### Concurrent Final Directive PR status (Wave 1–2 — verified ~01:40 Europe/Madrid)

**Title remapping (refresh 39):** Final Directive IDs win over older MATRIX_CROSSWALK titles — **SEC-04** = role migration (not fail-closed claims); **SEC-05** = privileged MFA / JIT / Break Glass scaffolding (not emergency mutation gates); **FIN-01** = billing read contracts (not finance scope isolation); **OPS-01** = CS authenticated UI (not queues board); **OPS-02** = Product Adoption Analytics (not approvals inbox); **OPS-03** = renewals/retention (not ticket ABAC); **ENT-03** = Unified Reporting Center (not exec dashboard aggregates); **ENT-04** = Secure Export depth (not commercial simulate). Prior MATRIX_CROSSWALK closed work remains on tip `d806f694` under its residual PRs (#142/#143/#147/#156/#186/#196/#204/#205/#209).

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
| SEC-05 privileged MFA scaffolding (Wave 3) | marketplace [#221](https://github.com/mshall/kiorly-marketplace/pull/221) | **`508a6a50`** | OPEN / MERGEABLE (UNSTABLE) | PR `ci` [`49187234302`](https://github.com/mshall/kiorly-marketplace/actions/runs/49187234302) **FAILURE** (3/13: api-integration 1/3/4 — growth-recommendations, control-center-ao-money, lead-onboarding-enrolment); **FIXTURE_TESTED**; Cognito MFA UAT / live step-up = **BLOCKED_FOUNDER**; `LEGACY_BROAD` **not** flipped; **not Deployed**; do **not** claim PR-`CI_VERIFIED` | **IN_PROGRESS** |
| ENT-03/04 reporting+exports (Wave 3) | marketplace [#222](https://github.com/mshall/kiorly-marketplace/pull/222) | **`0e760feb`** `cursor/cc-ent03-reporting-exports-1a69` | OPEN / MERGEABLE (UNSTABLE) | PR `ci` [`49187421882`](https://github.com/mshall/kiorly-marketplace/actions/runs/49187421882) **IN_PROGRESS**/queued; flag `CONTROL_CENTER_REPORTING_ENABLED` default **OFF**; **not Deployed** | **IN_PROGRESS** |
| OPS-02 Product Adoption Analytics (Wave 3) | marketplace [#223](https://github.com/mshall/kiorly-marketplace/pull/223) | **`c3d3594c`** `cursor/cc-ops02-adoption-1a69` | OPEN / MERGEABLE (UNSTABLE) | PR `ci` [`49187601958`](https://github.com/mshall/kiorly-marketplace/actions/runs/49187601958) **IN_PROGRESS**/queued; flag `CONTROL_CENTER_PRODUCT_ADOPTION_ENABLED` default **OFF** (CS flag also **OFF**); **not Deployed** | **IN_PROGRESS** |

**Wave 3 open-PR set (refresh 39):** account #68 + marketplace #217–#223 — pointers recorded. #68 PR-**`CI_VERIFIED`** 5/5; #217 PR-**`CI_VERIFIED`** 13/13; #218 tip **`095a63e`** CI **IN_PROGRESS** (supersedes `5ee1115e` FAILURE); #219 tip **`11f1f1c4`** CI **IN_PROGRESS**; #220 tip **`393a5957`** CI **FAILURE**; #221 tip **`508a6a50`** CI **FAILURE**; #222–#223 CI pending; **not Deployed**.

**Still `EXTERNAL_APPROVAL_REQUIRED` / `BLOCKED_FOUNDER` (not engineering excuses):** Cognito privileged-pool MFA UAT; Gate D live money; live R-17 apply with MAPR approval; `CONTROL_CENTER_LEGACY_BROAD_WORKSPACE=false` on kx-test; second-market seats; production IdP mode changes. Merging Wave 1–2 PRs ≠ programme complete / LIVE_ACTIVATED.

---

# 0. Index — all required IDs

| ID | Title | Provenance | Pri | Status | Gate now | Owning repo |
|---|---|---|---|---|---|---|
| IDP-01 | Provider abstraction layer | VERBATIM | P0 | IN_PROGRESS | ENGINEERING incomplete | kiorly-account |
| IDP-02 | Canonical identity mapping | VERBATIM | P0 | IN_PROGRESS | ENGINEERING incomplete | kiorly-account |
| IDP-03 | Configuration model | VERBATIM | P0 | IN_PROGRESS | ENGINEERING incomplete | kiorly-account |
| IDP-04 | Operating modes | VERBATIM | P0 | IN_PROGRESS | ENGINEERING incomplete | kiorly-account |
| IDP-05 | Identity Provider Management Center (provider ops) | VERBATIM | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace (+ account contracts) |
| IDP-06 | Permissions constants (`identity.provider.*`) | VERBATIM | P0 | IN_PROGRESS | ENGINEERING incomplete | kiorly-account |
| IDP-07 | Governed IdP lifecycle (state machine; not boolean toggle) | VERBATIM (Wave #213) | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| IDP-08 | Bidirectional Cognito↔Keycloak migration engine | VERBATIM | P0 | IN_PROGRESS | ENGINEERING incomplete | kiorly-account |
| IDP-09 | Session revoke + back-channel across providers | RECONSTRUCTED | P1 | OPEN | ENGINEERING incomplete | kiorly-account |
| IDP-10 | MFA / step-up parity (Cognito + Keycloak) | RECONSTRUCTED | P0 | OPEN | EXTERNAL_APPROVAL_REQUIRED (pool) + eng | account |
| IDP-11 | Client registry portability | RECONSTRUCTED | P1 | PARTIAL (config) | ENGINEERING incomplete | kiorly-account |
| IDP-12 | IdP health / observability | RECONSTRUCTED | P2 | OPEN | ENGINEERING incomplete | account + marketplace |
| IDP-13 | Secret refs + tofu wiring (no secrets in git) | RECONSTRUCTED | P0 | OPEN | EXTERNAL_APPROVAL_REQUIRED | account + infra |
| IDP-14 | kx-test dual-provider rehearsal (non-prod) | RECONSTRUCTED | P1 | OPEN | EXTERNAL_APPROVAL_REQUIRED | account |
| IDP-15 | Evidence pack: K01–K20 under chosen modes | RECONSTRUCTED | P0 | OPEN | ENGINEERING + EXTERNAL | account |
| IDP-A..L | Multi-IdP acceptance scenarios A–L | RECONSTRUCTED | P0/P1 | OPEN | see §IDP-A–L | account |
| SEC-01 | Full-dimensional ABAC extension | VERBATIM | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| SEC-02 | Admin operation inventory and fitness gates | VERBATIM | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| SEC-03 | Customer Success assignment-scoped markets | VERBATIM | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| SEC-04 | Generalized persistent role migration | VERBATIM | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| SEC-05 | Privileged MFA / JIT / Break Glass scaffolding | VERBATIM (Wave #221) | P0 | IN_PROGRESS | ENGINEERING incomplete + EXTERNAL for live UAT | marketplace |
| SEC-06 | Legacy broad retirement (`NX-CC-LEGACY-BROAD`) | MATRIX_CROSSWALK | P0 | OPEN | EXTERNAL_APPROVAL_REQUIRED | marketplace + account |
| SEC-07 | Cognito MFA / Break Glass holder proof | MATRIX_CROSSWALK | P0 | OPEN | EXTERNAL_APPROVAL_REQUIRED | account |
| FIN-01 | Cross-vertical billing read contracts | VERBATIM | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| FIN-02 | Executive Intelligence Center (flag OFF) | VERBATIM | P2 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| FIN-03 | Live money / Gate D | MATRIX_CROSSWALK | P0 | BLOCKED | EXTERNAL_APPROVAL_REQUIRED | marketplace Pay |
| OPS-01 | Customer Success Center authenticated UI | VERBATIM | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| OPS-02 | Product Adoption Analytics (§30) | VERBATIM (Wave #223) | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| OPS-03 | Renewal and Retention Management (§31) | VERBATIM (Wave #220) | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| OPS-04 | JIT PAM lifecycle (API+UI) | MATRIX_CROSSWALK | P0 | CLOSED (code) | ACTIVATION_READY | marketplace |
| OPS-05 | Kill switches (shell + finer) | MATRIX_CROSSWALK | P0 | CLOSED (code) | ACTIVATION_READY | marketplace |
| OPS-06 | Admin search + audit center | MATRIX_CROSSWALK | P1 | CLOSED (code) | ACTIVATION_READY | marketplace |
| OPS-07 | Platform health + compliance hubs | MATRIX_CROSSWALK | P1 | CLOSED (code) | ACTIVATION_READY | marketplace |
| ENT-01 | Customer Success Center API | MATRIX_CROSSWALK | P1 | CLOSED (code) | ENGINEERING_COMPLETE (flag OFF) | marketplace |
| ENT-02 | CMS publish depth (+ CS UI alias OPS-01) | VERBATIM | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| ENT-03 | Unified Reporting Center (§38) | VERBATIM (Wave #222) | P2 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| ENT-04 | Secure Export framework depth (§39) | VERBATIM (Wave #222) | P2 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| ENT-05 | CMS / content hub links | MATRIX_CROSSWALK | P2 | CLOSED (code) | ENGINEERING_COMPLETE | marketplace |
| ENT-06 | Trusted migration approval apply path | MATRIX_CROSSWALK | P0 | PARTIAL | EXTERNAL_APPROVAL_REQUIRED for live apply | account + marketplace |
| ENT-07 | Per-seat EG countries (+ second market) | MATRIX_CROSSWALK | P1 | PARTIAL | EG BUILT; SA/AE EXTERNAL | account |
| ENT-08 | Enterprise depth shells (insurance CC, etc.) | MATRIX_CROSSWALK | P2 | OPEN / PARTIAL | ENGINEERING incomplete | marketplace |
| UX-01 | Control Center shell / workspaces / AR+EN | MATRIX_CROSSWALK | P0 | CLOSED (code) | ACTIVATION_READY | marketplace |
| UX-02 | IdP / migration operator UX | RECONSTRUCTED | P1 | OPEN | ENGINEERING incomplete | account + marketplace |
| A–O | Founder mega-brief §40 scenarios | MATRIX_CROSSWALK | P0 | PARTIAL | see §A–Z | marketplace |
| P–Z | Extended A–Z letters (beyond §40 A–O) | RECONSTRUCTED | P2 | OPEN / UNVERIFIED | ENGINEERING incomplete | marketplace |
| K01–K20 | Identity acceptance suite | VERBATIM | P0 | LOCAL only | not LIVE_ACTIVATED | account |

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
| Parent | Multi-IdP / IDP-01 |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | Identity |
| Owner | Passport |
| Dependencies | IDP-01 |
| Existing implementation | Canonical mapping sketch in `identity-mapping.ts` (branch). |
| Exact remaining defect | No durable issuer+subject binding store on main; risk of email/phone auto-link if rushed. |
| Required change | Additive binding model; uniqueness (issuer, subject); never auto-link by email/phone/name alone. |
| Acceptance criteria | Two providers can bind to one canonical sub only via explicit link; orphaned bindings detectable. |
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

# 2. Multi-IdP acceptance scenarios (IDP-A..L) — RECONSTRUCTED

> Final Directive listed `IDP-A..L` without titles in-repo. These twelve scenarios are the reconstructed acceptance set for multi-provider Passport. Replace titles if the founder brief differs.

| ID | Scenario | Pri | Status | Defect / required change | Gate |
|---|---|---|---|---|---|
| IDP-A | Cognito-only happy path (default) | P0 | PARTIAL (prod Cognito path exists; multi-adapter not on main) | Prove via IDP-01 adapter on main + holder sign-in | ACTIVATION_READY |
| IDP-B | Keycloak-only happy path (non-prod) | P0 | OPEN | Needs IDP-14 rehearsal; #64 not a cutover merge | EXTERNAL + eng |
| IDP-C | Coexistence: both issuers trusted | P0 | OPEN | IDP-04 COEXISTENCE + IDP-07 allow-list | ENGINEERING_COMPLETE |
| IDP-D | Reject invalid mode transition | P0 | IN_PROGRESS (branch tests) | Merge Wave 1 mode tests | ENGINEERING_COMPLETE |
| IDP-E | No silent failover on auth failure | P0 | IN_PROGRESS (contract) | Runtime wiring must preserve | ENGINEERING_COMPLETE |
| IDP-F | Canonical bind without email/phone auto-link | P0 | IN_PROGRESS (sketch) | Persist bindings (IDP-02) | ENGINEERING_COMPLETE |
| IDP-G | Permission deny for product supers on IdP mutate | P0 | OPEN | Wire IDP-06 | ENGINEERING_COMPLETE |
| IDP-H | Migration dry-run only by default | P0 | OPEN | IDP-08 | ENGINEERING_COMPLETE |
| IDP-I | Migration apply requires founder + permission | P0 | OPEN | IDP-08 + EXTERNAL | EXTERNAL_APPROVAL_REQUIRED |
| IDP-J | Rollback keeps Cognito primary | P0 | OPEN | IDP-08 rollback | ENGINEERING_COMPLETE |
| IDP-K | MFA step-up works on privileged pool | P0 | OPEN | IDP-10 | EXTERNAL_APPROVAL_REQUIRED |
| IDP-L | Evidence: K-suite under mode under test | P0 | OPEN | IDP-15 | EXTERNAL for PASS |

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
| Test/CI/Deploy | PR `ci` [`49187234302`](https://github.com/mshall/kiorly-marketplace/actions/runs/49187234302) **FAILURE** (api-integration 1/3/4); **FIXTURE_TESTED**; **not Deployed**; do **not** claim PR-`CI_VERIFIED` |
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
| FIN-03 | Gate D | P0 | marketplace Pay | Sandbox/mock only | Live PSP refunds/charges blocked | Founder + PSP sandbox evidence | **OPEN** | EXTERNAL_APPROVAL_REQUIRED | PSP + counsel |

---

# 5. Operations (OPS-01..07)

| ID | Parent | Pri | Evidence | Status | Gate |
|---|---|---|---|---|---|
| OPS-01 | Final Directive CS UI / ENT-02 | P1 | Concurrent [#216](https://github.com/mshall/kiorly-marketplace/pull/216) `70d7f5e3`: authenticated Customer Success Center UI (portfolio/health/org/renewals/tasks/reports); flag OFF; includes SEC-03 markets helper. **Prior MATRIX_CROSSWALK** "Operations queues board" (#143) remains **CLOSED on tip** | **IN_PROGRESS** | ENGINEERING_COMPLETE |
| OPS-02 | Final Directive §30 Product Adoption Analytics | P1 | Concurrent [#223](https://github.com/mshall/kiorly-marketplace/pull/223) **`c3d3594c`**: adoption analytics (operational metadata/event envelopes; no clinical copies / invented dates); flag `CONTROL_CENTER_PRODUCT_ADOPTION_ENABLED` default **OFF** (CS flag also **OFF**). **Prior MATRIX_CROSSWALK** approvals inbox (#156/#204) remains **CLOSED on tip** | **IN_PROGRESS** (CI pending; not Deployed) | ENGINEERING_COMPLETE |
| OPS-03 | Final Directive §31 renewals/retention | P1 | Concurrent [#220](https://github.com/mshall/kiorly-marketplace/pull/220) **`393a5957`**: renewal/retention contracts + CS renewals API/UI; flag `CONTROL_CENTER_RENEWAL_RETENTION_ENABLED` default **OFF**. PR `ci` [`49187206569`](https://github.com/mshall/kiorly-marketplace/actions/runs/49187206569) **FAILURE** (ops EmptyState props). **Prior MATRIX_CROSSWALK** ticket ABAC/hard-block (#182/#192/#209) remains **CLOSED on tip** | **IN_PROGRESS** (CI **FAILURE**; not Deployed) | ENGINEERING_COMPLETE |
| OPS-04 | R-09 / #139/#166/#201/#203/#207 | P0 | JIT PAM API+UI; dead P12 writers removed | **CLOSED** | ACTIVATION_READY |
| OPS-05 | R-13 / #186/#208 | P0 | Emergency + shell kill | **CLOSED** | ACTIVATION_READY |
| OPS-06 | #151/#154 | P1 | Admin search + audit center | **CLOSED** | ACTIVATION_READY |
| OPS-07 | #180 | P1 | Health + compliance hubs | **CLOSED** | ACTIVATION_READY |

Residual OPS hubs OPS-04..07 (+ MATRIX_CROSSWALK approvals inbox) remain CLOSED on tip. Final Directive **OPS-01** (CS UI) + **OPS-02** (adoption) + **OPS-03** (renewals) + SEC-01/03/04/05 + IDP-05 remain **IN_PROGRESS** until merge + tip Deploy.

---

# 6. Enterprise (ENT-01..08)

| ID | Title | Pri | Existing | Remaining | Status | Gate | External |
|---|---|---|---|---|---|---|---|
| ENT-01 | CS Center API | P1 | #197 BUILT flag OFF; on tip | Flag OFF; SEC-03 scope fix (#211) | **CLOSED** eng / SEC-03 **IN_PROGRESS** | ENGINEERING_COMPLETE | flag enable founder |
| ENT-02 | CS ops UI (= OPS-01) + CMS publish depth | P1 | CS UI [#216](https://github.com/mshall/kiorly-marketplace/pull/216) `70d7f5e3` PR-`CI_VERIFIED`; CMS [#219](https://github.com/mshall/kiorly-marketplace/pull/219) **`11f1f1c4`** (flag `CONTROL_CENTER_CMS_PUBLISH_ENABLED` OFF; supersedes `1bfb7f61`) | CS UI + CMS not on `main`; CMS CI **IN_PROGRESS**; **not Deployed** | **IN_PROGRESS** | ENGINEERING_COMPLETE | none |
| ENT-03 | Unified Reporting Center | P2 | Concurrent [#222](https://github.com/mshall/kiorly-marketplace/pull/222) **`0e760feb`**: reporting catalogue + saved/scheduled views over existing SoRs (no warehouse); flag `CONTROL_CENTER_REPORTING_ENABLED` OFF. **Prior MATRIX_CROSSWALK** exec dashboard (#147+#206) remains **CLOSED on tip** | Not on `main`; CI **IN_PROGRESS**; **not Deployed** | **IN_PROGRESS** | ENGINEERING_COMPLETE | flag enable = founder |
| ENT-04 | Secure Export depth | P2 | Same [#222](https://github.com/mshall/kiorly-marketplace/pull/222) **`0e760feb`**: secure export framework depth with auth revalidation. **Prior MATRIX_CROSSWALK** commercial simulate (#144) remains **CLOSED on tip** (SIMULATED by design) | Not on `main`; CI **IN_PROGRESS**; **not Deployed** | **IN_PROGRESS** | ENGINEERING_COMPLETE | flag enable = founder |
| ENT-05 | CMS hub links | P2 | `/control-center/content` | No second CMS | **CLOSED** | ENGINEERING_COMPLETE | none |
| ENT-06 | Trusted migration apply | P0 | Passport #59 MAPR; tip DEPLOYED; marketplace #190/#200 | Live founder-approved apply not executed | **OPEN** (live) | EXTERNAL_APPROVAL_REQUIRED | founder apply |
| ENT-07 | Per-seat countries | P1 | Passport #56 EG seats DEPLOYED_TEST | SA/AE seats | **PARTIAL** | EG ACTIVATION_READY; SA/AE EXTERNAL | founder second market |
| ENT-08 | Enterprise shells | P2 | Insurance CC OFF; R-20 | Depth modules incomplete | **OPEN** | ENGINEERING incomplete | counsel for insurance |

---

# 7. UX (UX-01..02)

| ID | Title | Pri | Status | Notes | Gate |
|---|---|---|---|---|---|
| UX-01 | CC shell / workspaces / i18n | P0 | **CLOSED** | Dual hosts; AR/EN; tip DEPLOYED_TEST | ACTIVATION_READY |
| UX-02 | IdP / migration operator UX | P1 | **IN_PROGRESS** | Tracks IDP-05/#213 + migration UX; multi-provider ops UI on branch | ENGINEERING_COMPLETE |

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

1. **IDP-01..04 / IDP-06** — [#67](https://github.com/mshall/kiorly-account/pull/67) Multi-IdP Wave 1 (`b90a9c9`) — `IN_PROGRESS` (PR-`CI_VERIFIED`, unmerged)
2. **SEC-03** — [#211](https://github.com/mshall/kiorly-marketplace/pull/211) `20c78c92` — `IN_PROGRESS` (PR-`CI_VERIFIED`)
3. **SEC-01** — [#212](https://github.com/mshall/kiorly-marketplace/pull/212) `97ba6edb` — `IN_PROGRESS` (PR-`CI_VERIFIED`)
4. **IDP-05 / IDP-07** — [#213](https://github.com/mshall/kiorly-marketplace/pull/213) `2be9bfd2` provider ops + lifecycle — `IN_PROGRESS` (PR-`CI_VERIFIED` 13/13; unmerged)
5. **SEC-04** — [#214](https://github.com/mshall/kiorly-marketplace/pull/214) `0074136e` role migration — `IN_PROGRESS` (PR-`CI_VERIFIED` 13/13; unmerged)
6. **FIN-01** — [#215](https://github.com/mshall/kiorly-marketplace/pull/215) `34dc53c7` billing contracts — `IN_PROGRESS` (PR-`CI_VERIFIED`)
7. **OPS-01 / ENT-02** — [#216](https://github.com/mshall/kiorly-marketplace/pull/216) `70d7f5e3` CS UI — `IN_PROGRESS` (PR-`CI_VERIFIED`)
8. **Wave 3 open-PR set** — [#68](https://github.com/mshall/kiorly-account/pull/68) **`c5b68b6`** + [#217](https://github.com/mshall/kiorly-marketplace/pull/217) **`d1726ad6`** PR-**`CI_VERIFIED`**; [#218](https://github.com/mshall/kiorly-marketplace/pull/218) **`095a63e`** CI **IN_PROGRESS** (supersedes `5ee1115e` FAILURE); [#219](https://github.com/mshall/kiorly-marketplace/pull/219) **`11f1f1c4`** CI **IN_PROGRESS**; [#220](https://github.com/mshall/kiorly-marketplace/pull/220) **`393a5957`** CI **FAILURE**; [#221](https://github.com/mshall/kiorly-marketplace/pull/221) **`508a6a50`** CI **FAILURE**; [#222](https://github.com/mshall/kiorly-marketplace/pull/222)–[#223](https://github.com/mshall/kiorly-marketplace/pull/223) CI pending / flags OFF / **not Deployed** (SEC-05 FIXTURE_TESTED; Cognito MFA UAT **BLOCKED_FOUNDER**)
9. **IDP-15 / K01–K20 live** — hosted evidence — `OPEN` (partially EXTERNAL)
10. **SEC-06 / SEC-07 / IDP-10 / FIN-03 / ENT-06 live apply** — genuine **EXTERNAL_APPROVAL_REQUIRED** (not eng excuses); #64 stays **OPEN/CONFLICTING** (not cutover); `LEGACY_BROAD` **not** flipped

---

# 11. Residual PR wave CLOSED ledger (evidence pointers)

Marketplace residual merges on tip **`d806f694`** (`CI_VERIFIED` `49158239329`, `DEPLOYED_TEST` `49161508606`): #184–#190, #192, #196–#197, #200–#201, #203–#209 (+ #210 demand copy). Account CC: #59 MAPR, #56 seats, #53 MFA gate; tip **`0738b8e4`** Deploy `49151934327` SUCCESS. See [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) §1a for SHA table.

---

*End of executable backlog. Update rows when PRs merge; never invent green CI.*
