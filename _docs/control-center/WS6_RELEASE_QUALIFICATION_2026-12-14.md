# WS6 release qualification — marketplace tip-DEPLOYED `ca526a30`

> **SUPERSEDED by [`WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md`](./WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md) (CLOSE-037).** Letter names and the P–Z section below were corrected in place to the canonical definitions in [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md); tip evidence is unchanged.

**When:** 14 Dec 2026 ~12:45 Asia/Dubai (UTC+4)  
**Scope:** Control Center programme release-qualification notes for **A–Z**, **IDP (01–15 + IDP-A..L)**, and **K01–K20** against tip-**`DEPLOYED_TEST`** marketplace image.  
**Evidence vocabulary only:** `BUILT`, `FIXTURE_TESTED`, `LOCAL_E2E_TESTED`, `CI_VERIFIED`, `DEPLOYED_TEST` / tip-`DEPLOYED_TEST`, `SIGNED_IN_VERIFIED`, `ENABLED`, `PARTIAL`, `REUSE`, `UNVERIFIED`, `BLOCKED`, `BLOCKED_FOUNDER`, `NOT_APPLICABLE`, `OPEN`.  
**Authoritative companions:** [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md), [EXECUTABLE_CLOSURE_BACKLOG.md](./EXECUTABLE_CLOSURE_BACKLOG.md), [ACCEPTANCE_SCENARIOS_AO.md](./ACCEPTANCE_SCENARIOS_AO.md), [CANONICAL_REQUIREMENTS.md](./CANONICAL_REQUIREMENTS.md).

## Tip under qualification (marketplace)

| Field | Value | Label |
|---|---|---|
| Repo | `mshall/kiorly-marketplace` `main` | — |
| Tip SHA | **`ca526a30838105ad926ed74ea0960305909ad676`** (#229 CMS public consumer; flag OFF) | **BUILT** |
| Tip CI | [`49241204670`](https://github.com/mshall/kiorly-marketplace/actions/runs/49241204670) **SUCCESS** | tip-**`CI_VERIFIED`** |
| Deploy to kx-test | [`49245085024`](https://github.com/mshall/kiorly-marketplace/actions/runs/49245085024) **SUCCESS** | tip-**`DEPLOYED_TEST`** |
| Prior tip-`DEPLOYED_TEST` | `ec4d2766` (Deploy `49236167261`); `c33b6632` (Deploy `49227861509`) | historical |

**This document does not claim** `PRODUCTION_QUALIFIED`, `SIGNED_IN_VERIFIED`, Gate D closed, live flag enablement, or Keycloak cutover.

## Held / non-negotiable gates (re-verified this run)

| Gate | Status | Evidence |
|---|---|---|
| Gate D / live Pay / PSP | **OPEN** / **BLOCKED_FOUNDER** | Standing founder 1C; Scenario F remains BLOCKED; no PSP sandbox flip in this tip |
| Live feature flags (CC CMS publish, reporting, adoption, etc.) | **OFF** (not ENABLED) | #229 landed with **flag OFF**; no enablement in Deploy `49245085024` |
| `CONTROL_CENTER_LEGACY_BROAD_WORKSPACE` | Default **true** (exception ON); **not** flipped to `false` | Code default in `legacyBroadWorkspaceEnabled`; no founder sign-off for env kill |
| Account [#64](https://github.com/mshall/kiorly-account/pull/64) Keycloak cutover | Packaging **MERGED** tip `2ad7f5ca` tip-`DEPLOYED_TEST`; cutover **OFF** (FINAL-GAP-21) | Not a live cutover; Cognito remains default |
| **FINAL-016** | **Held** (not executed) | Explicit hold after FINAL-015 (#238); no LEGACY_BROAD retirement / env flip |
| Cognito privileged MFA UAT | **BLOCKED_FOUNDER** | [COGNITO_MFA_PILOT_RUNBOOK.md](./COGNITO_MFA_PILOT_RUNBOOK.md); no `SIGNED_IN_VERIFIED` |
| Live R-17 role-migration apply | **BLOCKED_FOUNDER** | Dry-run/apply path BUILT earlier; live apply not signed |

---

## A–Z qualification notes

Harness SoT: marketplace `control-center-ao` unit + ops Playwright A–O ([ACCEPTANCE_SCENARIOS_AO.md](./ACCEPTANCE_SCENARIOS_AO.md)).  
**Tip image:** `ca526a30` is tip-`DEPLOYED_TEST`, but **no new signed-in A–Z walk on this Deploy was run in WS6** → do **not** promote letters to `SIGNED_IN_VERIFIED` or invent PASS from Deploy alone.

### A–O

| Letter | Name | Evidence on tip `ca526a30` | Remaining |
|---|---|---|---|
| A | Standalone Clinic | **FIXTURE_TESTED** (predicate) + prior HTTP wave **PARTIAL**; tip-`DEPLOYED_TEST` hosts code only | Holder UAT → `SIGNED_IN_VERIFIED` **UNVERIFIED** |
| B | Marketplace-Connected Pharmacy | **PARTIAL** (engines exist; integrated journey unproven) | Integrated journey (CLOSE-017) |
| C | Marketplace Suspension | **LOCAL_E2E_TESTED** (prior HTTP wave); code on tip-`DEPLOYED_TEST` | Holder UAT **UNVERIFIED** |
| D | Scoped Operations Employee | **LOCAL_E2E_TESTED** + residual R-01 (legacy broad ON) | Full close needs LEGACY_BROAD=false (**BLOCKED_FOUNDER**) |
| E | Future Pricing | **PARTIAL** (SIMULATED commercial) | ENT-04 depth; no live money |
| F | Financial Refund | **IN_PROGRESS** (#168 sandbox StepUp LOCAL_E2E) | Sandbox refund engineering (CLOSE-019); Gate D is not this scenario's blocker |
| G | Executive Intelligence | **LOCAL_E2E_TESTED**; on tip-`DEPLOYED_TEST` | Holder UAT **UNVERIFIED** |
| H | Healthcare Data Protection | **LOCAL_E2E_TESTED** | Continuous free-text NLP ≠ heuristic |
| I | Regional Isolation | **LOCAL_E2E_TESTED** (EG) | Second markets **BLOCKED_FOUNDER** |
| J | Control Center Outage | **LOCAL_E2E_TESTED** / **FIXTURE_TESTED** | — |
| K | Credential Expiry | **PARTIAL** | Compliance case + reverification (CLOSE-033) |
| L | Multiple Assignments | **FIXTURE_TESTED** + Passport seats **BUILT** | Second-market seats **BLOCKED_FOUNDER** |
| M | Administrative Migration | Dry-run + apply path **BUILT**; live apply **BLOCKED_FOUNDER** | Live R-17 |
| N | Configuration Rollback | **PARTIAL** | Deeper rollback drills **UNVERIFIED** |
| O | Secure Export | **PARTIAL** / export modules **REUSE** | CC export SoR depth **UNVERIFIED** |

### P–Z

**Correction (CLOSE-037):** an earlier version of this section treated P–Z as unspecified and listed reconstructed placeholder groupings. That was wrong — P–Z are fully specified by the founder directive ([`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md)). Canonical P–Z statuses: [`WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md`](./WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md).

**A–Z verdict:** tip-`DEPLOYED_TEST` advances hosting evidence only. **No letter is `PRODUCTION_QUALIFIED`.**

---

## IDP qualification notes (IDP-01..15 + IDP-A..L)

Canonical titles: [CANONICAL_REQUIREMENTS.md](./CANONICAL_REQUIREMENTS.md).  
Account tip under Multi-IdP: **`6b3df396`** (#70 WS2 Operational Identity) tip-`DEPLOYED_TEST` (prior evidence); [#64](https://github.com/mshall/kiorly-account/pull/64) **held**. Marketplace tip `ca526a30` carries IDP-05/07 provider-ops code from earlier merges (#213 lineage) on the Deployed image.

| ID | Title (short) | Status | Evidence label | Notes |
|---|---|---|---|---|
| IDP-01 | Provider abstraction layer | **BUILT** / **PARTIAL** | tip-`DEPLOYED_TEST` (account #70 lineage) | Cognito default preserved |
| IDP-02 | Canonical identity independence | **BUILT** / **PARTIAL** | tip-`DEPLOYED_TEST` | Provider `sub` not canonical |
| IDP-03 | IdP configuration model | **BUILT** / **PARTIAL** | tip-`DEPLOYED_TEST` | — |
| IDP-04 | Supported operating modes | **BUILT** / **PARTIAL** | tip-`DEPLOYED_TEST` | No forced Keycloak cutover |
| IDP-05 | IdP Management Center | **BUILT** | marketplace tip-`DEPLOYED_TEST` `ca526a30` | Ops UI depth **UNVERIFIED** signed-in |
| IDP-06 | IdP permissions / governance | **BUILT** / **PARTIAL** | account tip-`DEPLOYED_TEST` | — |
| IDP-07 | Safe IdP change lifecycle | **BUILT** / **PARTIAL** | marketplace tip-`DEPLOYED_TEST` | Scaffold; live change **UNVERIFIED** |
| IDP-08 | Bidirectional migration engine | **PARTIAL** | #70 preferred over #68 **CLOSED** | Dry-run/hosted proof **UNVERIFIED** |
| IDP-09 | Session/token security coexistence | **OPEN** / **UNVERIFIED** | — | Not closed |
| IDP-10 | Prevention of admin lockout | **OPEN** / **UNVERIFIED** | — | EXTERNAL residual |
| IDP-11 | Controlled rollback | **OPEN** / **UNVERIFIED** | — | — |
| IDP-12 | Monitoring / provider comparison | **OPEN** / **UNVERIFIED** | — | — |
| IDP-13 | Cloud placement / regional independence | **BLOCKED_FOUNDER** | — | **EXTERNAL_APPROVAL_REQUIRED** |
| IDP-14 | Completion of existing Keycloak work | **PARTIAL** (packaging) | #64 packaging MERGED tip-`DEPLOYED_TEST`; cutover OFF | **Not** a live cutover |
| IDP-15 | Multi-provider acceptance tests | **OPEN** / **UNVERIFIED** | K01–K20 mapping ≠ PASS | — |

### IDP-A..L acceptance scenarios

| ID | Title | Status on tip-`DEPLOYED_TEST` | Label |
|---|---|---|---|
| IDP-A | Cognito continuation | Path exists; holder MFA UAT open | **PARTIAL** / Cognito MFA **BLOCKED_FOUNDER** |
| IDP-B | Keycloak independent operation | #64 held; no cutover | **NOT_STARTED** (isolated-env engineering, CLOSE-011) |
| IDP-C | Controlled coexistence | — | **NOT_STARTED** / **UNVERIFIED** |
| IDP-D | Cognito-to-Keycloak migration | — | **NOT_STARTED** / **UNVERIFIED** |
| IDP-E | Keycloak-to-Cognito migration | — | **NOT_STARTED** / **UNVERIFIED** |
| IDP-F | Privileged workforce migration | — | **NOT_STARTED** / **UNVERIFIED** |
| IDP-G | Migration rollback | — | **NOT_STARTED** / **UNVERIFIED** |
| IDP-H | Provider failure | — | **NOT_STARTED** / **UNVERIFIED** |
| IDP-I | Token confusion prevention | — | **NOT_STARTED** / **UNVERIFIED** |
| IDP-J | Unauthorized provider change denial | — | **NOT_STARTED** / **UNVERIFIED** |
| IDP-K | Concurrent activation protection | — | **NOT_STARTED** / **UNVERIFIED** |
| IDP-L | Administrative recovery | — | **NOT_STARTED** / **EXTERNAL** residual |

**IDP verdict:** Multi-IdP engineering **PARTIAL** on Deployed tips; **no** `LIVE_ACTIVATED`; **#64 held**; Cognito remains default.

---

## K01–K20 qualification notes

Source: `kiorly-account` `config/identity-k-suite.json` (account tip lineage **`6b3df396`** tip-`DEPLOYED_TEST`).  
**All `awsTestStatus` remain UNVERIFIED. Mapping ≠ PASS. Tip-`DEPLOYED_TEST` ≠ hosted K-suite PASS.**

| ID | Scope | Local | AWS / hosted TEST | Blocker |
|---|---|---|---|---|
| K01 | local bootstrap twice | NOT_APPLICABLE_LOCAL | **UNVERIFIED** | Hosted Keycloak |
| K02 | client registry | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K03 | OIDC | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K04 | OTP | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Real OTP forbidden |
| K05 | passkeys | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K06 | privileged MFA | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Cognito pool **BLOCKED_FOUNDER** |
| K07 | linking boundaries | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K08 | seat/JIT invalidation | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K09 | sessions/logout | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K10 | refresh/key rotation | NOT_APPLICABLE_LOCAL | **UNVERIFIED** | Hosted JWKS |
| K11 | synthetic migration | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K12 | replica/restore | NOT_APPLICABLE_LOCAL | **UNVERIFIED** | Hosted ops |
| K13 | artifact hygiene | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K14 | portable path | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K15 | placement matrix | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K16 | product smoke | NOT_APPLICABLE_LOCAL | **UNVERIFIED** | Cross-product |
| K17 | i18n/a11y | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted a11y |
| K18 | prod isolation | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Production locked |
| K19 | TEST rollback / Huawei | NOT_APPLICABLE_LOCAL | **UNVERIFIED** | Huawei forbidden |
| K20 | ops evidence | NOT_APPLICABLE_LOCAL | **UNVERIFIED** | Dashboards UNPRICED |

**K verdict:** **LOCAL_FIXTURE_MAPPED** where applicable; **0/20** hosted PASS; not `LIVE_ACTIVATED`.

---

## WS6 overall verdict

| Question | Answer |
|---|---|
| Is marketplace tip `ca526a30` tip-`DEPLOYED_TEST`? | **Yes** — CI `49241204670` + Deploy `49245085024` **SUCCESS** |
| A–Z release-qualified? | **No** — 0/26 complete under canonical definitions (see R2) |
| IDP release-qualified? | **No** — **PARTIAL** engineering on Deployed tips; IDP-A..L mostly **NOT_STARTED** / **UNVERIFIED**; #64 **held** |
| K01–K20 release-qualified? | **No** — all hosted **UNVERIFIED** |
| Gate D / live flags / FINAL-016 / #64 | **Held as required** — Gate D OPEN; flags OFF; FINAL-016 held; #64 packaging shipped with cutover OFF |
| `PRODUCTION_QUALIFIED` / `SIGNED_IN_VERIFIED`? | **Not claimed** |

**WS6 action this pass:** documentation + tip evidence only. No flag enablement, no #64 merge, no FINAL-016 execution, no additional Deploy.
