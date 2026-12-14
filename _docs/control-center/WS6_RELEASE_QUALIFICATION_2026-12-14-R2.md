# WS6 release qualification R2 — canonical A–Z / IDP-A..L / K01–K20 (CLOSE-037)

**When:** 14 Dec 2026 ~14:00 Asia/Dubai (UTC+4)  
**Supersedes:** [`WS6_RELEASE_QUALIFICATION_2026-12-14.md`](./WS6_RELEASE_QUALIFICATION_2026-12-14.md) (which wrongly treated P–Z as unspecified).  
**Acceptance authority:** [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md) — founder Control Center Final Runtime Integration directive, verbatim. Never reinterpret a scenario to match easier existing functionality.  
**Evidence vocabulary only:** `NOT_STARTED`, `IN_PROGRESS`, `BUILT`, `FIXTURE_TESTED`, `LOCAL_E2E_TESTED`, `CI_VERIFIED`, `DEPLOYED_TEST`, `SIGNED_IN_VERIFIED`, `ENABLED`, `PARTIAL`, `UNVERIFIED`, `BLOCKED`, `BLOCKED_FOUNDER`, `NOT_APPLICABLE`.  
**Companions:** [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) §6, [EXECUTABLE_CLOSURE_BACKLOG.md](./EXECUTABLE_CLOSURE_BACKLOG.md) §2/§8/§9, [CANONICAL_REQUIREMENTS.md](./CANONICAL_REQUIREMENTS.md), [CLOSE_TRACKER_2026-12-14.yaml](./CLOSE_TRACKER_2026-12-14.yaml).

**This document does not claim** `PRODUCTION_QUALIFIED`, `SIGNED_IN_VERIFIED`, Gate D closed, live flag enablement, or Keycloak cutover.

## Tips observed at this refresh

> **FINAL-GAP-21 tip revalidation (14 Dec 2026 ~18:05 Africa/Algiers):** supersedes prior tip tables for tip/CI/Deploy facts. A–Z / IDP / K status tables in this file are unchanged (**still 0 complete** — tip Deploy ≠ PASS).

| Repo | `main` tip | CI | Deploy to kx-test | Label |
|---|---|---|---|---|
| `kiorly-workspace` | `c68b187b` ([#173](https://github.com/mshall/kiorly-workspace/pull/173) CLOSE-037 MERGED; later tip includes handoff merges) | [`49259018344`](https://github.com/mshall/kiorly-workspace/actions/runs/49259018344) SUCCESS | n/a (docs) | **CI_VERIFIED** |
| `kiorly-marketplace` | `e4c48add` ([#271](https://github.com/mshall/kiorly-marketplace/pull/271) FINAL-GAP-03; contains WS1–WS5 CLOSE + #246 + #270) | [`49352796233`](https://github.com/mshall/kiorly-marketplace/actions/runs/49352796233) SUCCESS | [`49359392496`](https://github.com/mshall/kiorly-marketplace/actions/runs/49359392496) SUCCESS | tip-`DEPLOYED_TEST` — **FINAL-GAP-03 CLOSED** eng (FINAL-GAP-01 still CLOSED on `22ad3729`) |
| `kiorly-account` | `8efec53` (FINAL-SEC-01..04 stack; cutover OFF) | [`49338556678`](https://github.com/mshall/kiorly-account/actions/runs/49338556678) SUCCESS | [`49340482287`](https://github.com/mshall/kiorly-account/actions/runs/49340482287) SUCCESS | tip-`DEPLOYED_TEST` |
| `kiorly-dental` | `29c0cbea` (FINAL-GAP-12 #31+#32) | [`49337252894`](https://github.com/mshall/kiorly-dental/actions/runs/49337252894) SUCCESS | [`49338381710`](https://github.com/mshall/kiorly-dental/actions/runs/49338381710) SUCCESS | tip-`DEPLOYED_TEST` (PlanPrice residual founder) |
| `kiorly-clinic` | `df24cc24` | Deploy to AWS | [`49279950391`](https://github.com/mshall/kiorly-clinic/actions/runs/49279950391) SUCCESS | tip-`DEPLOYED_TEST` |

CLOSE-001..036 code is **MERGED** and on marketplace tip-`DEPLOYED_TEST`, but every CLOSE row stays **IN_PROGRESS** — acceptance evidence incomplete; CLOSE-009/010 / CLOSE-038..047 titles remain `UNSPECIFIED_IN_REPO`. **Do not invent A–Z / IDP / K PASS.**

## Held / non-negotiable gates

| Gate | Status | Note |
|---|---|---|
| Gate D / live Pay / PSP | **OPEN** / **BLOCKED_FOUNDER** | Live money only. Scenario **F** sandbox engineering is **not** blocked by this gate |
| Live feature flags (CMS publish, reporting, adoption, CS) | **OFF** | No enablement in this refresh |
| `CONTROL_CENTER_LEGACY_BROAD_WORKSPACE` live env flip | Exception **ON** on kx-test; founder sign-off pending | Scenario **D** must still be proven with legacy broad disabled in an isolated test env (engineering) |
| Account [#64](https://github.com/mshall/kiorly-account/pull/64) Keycloak cutover | Packaging **MERGED** tip `2ad7f5ca` tip-`DEPLOYED_TEST`; cutover **OFF** | Not a live cutover; Cognito remains default |
| Cognito privileged MFA holder UAT | **BLOCKED_FOUNDER** | [COGNITO_MFA_PILOT_RUNBOOK.md](./COGNITO_MFA_PILOT_RUNBOOK.md) |
| Live R-17 role migration on real holders | **BLOCKED_FOUNDER** | Scenario **M** isolated synthetic migration is engineering (CLOSE-001) |

---

## A–Z (canonical — all 26 letters specified)

Evidence column lists what exists today; evidence gathered against pre-directive A–O meanings (`HIST-AZ-*`) does not close a canonical letter.

| Letter | Name | Status | Existing evidence (honest) | CLOSE / owner |
|---|---|---|---|---|
| A | Standalone Clinic | **PARTIAL** | Marketplace predicate FIXTURE_TESTED + #140 HTTP LOCAL_E2E_TESTED (workspace isolation); Clinic tip-`DEPLOYED_TEST` | CLOSE-020 (WS3) |
| B | Marketplace-Connected Pharmacy | **PARTIAL** | Pharmacy, Pay and commission engines exist (reusable engines ≠ complete); no single integrated journey test | CLOSE-017 (WS3) |
| C | Marketplace Suspension | **PARTIAL** | #140 HTTP suspension gate LOCAL_E2E_TESTED | CLOSE-031 (WS4) |
| D | Scoped Operations Employee | **IN_PROGRESS** | #140 Scenario D with legacy exception OFF LOCAL_E2E_TESTED; SEC-01 ABAC lineage | CLOSE-003 (WS1) |
| E | Future Pricing | **PARTIAL** | CC commercial SIMULATED only (R-12) | CLOSE-019 (WS3) |
| F | Financial Refund | **IN_PROGRESS** | #168 F1/F2 StepUp refund LOCAL_E2E_TESTED (sandbox; Gate D untouched) | CLOSE-019 (WS3) |
| G | Executive Intelligence | **IN_PROGRESS** | Executive dashboard BUILT (#147); SaaS billing projections BUILT flag OFF (#206); subscription MRR `unavailable` | CLOSE-018 (WS3) |
| H | Healthcare Data Protection | **IN_PROGRESS** | Masked lookup LOCAL_E2E_TESTED; ticket free text unfiltered (R-11) | CLOSE-007 (WS1) |
| I | Regional Isolation | **IN_PROGRESS** | EG `FORBIDDEN_COUNTRY` LOCAL_E2E_TESTED; no header ⇒ no check (R-06) | CLOSE-003 (WS1) |
| J | Control Center Outage | **PARTIAL** | Kill switch covers CC endpoints only (R-13) — Boolean switch evidence only | CLOSE-006 (WS1) |
| K | Credential Expiry | **PARTIAL** | Vertical licence-expiry logic exists; #160 K LOCAL_E2E_TESTED (JIT cannot mint clinical roles) | CLOSE-033 (WS4) |
| L | Multiple Assignments | **IN_PROGRESS** | `FORBIDDEN_MIXED_ROLES` FIXTURE_TESTED; Passport per-seat countries BUILT (#56) | CLOSE-002 (WS1/WS2) |
| M | Administrative Migration | **IN_PROGRESS** | Dry-run + apply path BUILT; MAPR (#59); trusted approval provenance in flight | CLOSE-001 (WS1) |
| N | Configuration Rollback | **PARTIAL** | Simulate is pure; #160 N LOCAL_E2E_TESTED | CLOSE-036 (WS4) |
| O | Secure Export | **PARTIAL** | Export modules + TTL export exist; no shared durable artifact storage | CLOSE-027 (WS5) |
| P | Customer Success Lifecycle | **IN_PROGRESS** | CS Center API/UI BUILT flag OFF (#197, #216) | CLOSE-020/021/022 (WS3) |
| Q | CMS Publishing Lifecycle | **IN_PROGRESS** | CMS publish (#219) + public consumer JSON (#229) BUILT flag OFF | CLOSE-023/024 (WS5) |
| R | Marketing Campaign Lifecycle | **IN_PROGRESS** | WS4 #246 enterprise-ops Growth/Marketing domain **BUILT** flag OFF; synthetic campaign acceptance unproven | CLOSE-032 (WS4) |
| S | Compliance Case Lifecycle | **IN_PROGRESS** | WS4 #246 Compliance Center tables/API **BUILT** flag OFF; full case lifecycle unproven | CLOSE-033 (WS4) |
| T | Support SLA Lifecycle | **PARTIAL** | Marketplace #231 queue SLA from priority age MERGED; WS4 #246 support depth on tip | CLOSE-030 (WS4) |
| U | Scheduled Reporting | **IN_PROGRESS** | Reporting center BUILT; no automatic scheduler | CLOSE-025/026 (WS5) |
| V | Platform Incident Recovery | **IN_PROGRESS** | WS4 #246 incidents domain **BUILT** flag OFF; isolated recovery drill unproven | CLOSE-034 (WS4) |
| W | Custom Role Lifecycle | **IN_PROGRESS** | WS4 #246 access-governance **BUILT** flag OFF; end-to-end role lifecycle unproven | CLOSE-035 (WS4) |
| X | Subscription and Entitlement Lifecycle | **PARTIAL** | Clinic subscriptions PARTIAL; vertical entitlement gating BUILT | CLOSE-017 (WS3) |
| Y | Identity Provider Compatibility | **NOT_STARTED** | IDP-A PARTIAL only; IDP-B..L NOT_STARTED | CLOSE-008..016 (WS2) |
| Z | Cross-Vertical Operational Independence | **PARTIAL** | Clinic / Pharmacy / Lab standalone tip-`DEPLOYED_TEST`; Dental / Radiology UNVERIFIED this refresh; no failure-isolation drill | CLOSE-037 (WS6) + CLOSE-020 |

**A–Z verdict:** **0 / 26 complete.** No letter is `SIGNED_IN_VERIFIED` or `PRODUCTION_QUALIFIED`. Every remaining item is engineering owned by WS1–WS6 — none is classified `BLOCKED_FOUNDER` (F explicitly not Gate-D-blocked; D / I / M verifiable with synthetic isolated accounts).

---

## IDP-A..L (canonical)

Use actual provider-issued tokens and synthetic accounts in approved isolated environments. Helper tests do not substitute for actual migration. Real-user production migration is not required.

| ID | Title | Status | Must prove | CLOSE / owner |
|---|---|---|---|---|
| IDP-A | Cognito continuation | **PARTIAL** | Existing approved Cognito path continues without migration | CLOSE-011 (WS2) |
| IDP-B | Keycloak independent operation | **NOT_STARTED** | Actual Keycloak-issued authentication, MFA, authorization, logout, session revocation | CLOSE-011/016 (WS2) |
| IDP-C | Controlled coexistence | **NOT_STARTED** | Different approved populations on different providers; no identity duplication or authorization leakage | CLOSE-013 (WS2) |
| IDP-D | Cognito-to-Keycloak migration | **NOT_STARTED** | Actual isolated migration preserving canonical identity and domain ownership | CLOSE-012 (WS2) |
| IDP-E | Keycloak-to-Cognito migration | **NOT_STARTED** | Reverse migration incl. credential re-enrollment | CLOSE-012 (WS2) |
| IDP-F | Privileged workforce migration | **NOT_STARTED** | MFA, scoped assignments, trusted approval, admin login, session revocation, recovery | CLOSE-012 (WS2) |
| IDP-G | Migration rollback | **NOT_STARTED** | Approved routing restored, identity reconciled, sessions invalidated | CLOSE-014 (WS2) |
| IDP-H | Provider failure | **NOT_STARTED** | No auth bypass, unsafe fallback or assurance downgrade during outage | CLOSE-013/014 (WS2) |
| IDP-I | Token confusion prevention | **NOT_STARTED** | Cross-issuer / audience / realm / environment / unauthorized-provider tokens denied | CLOSE-013 (WS2) |
| IDP-J | Unauthorized provider change denial | **NOT_STARTED** | Marketplace, Business and Global staff without authority cannot change provider config | CLOSE-015 (WS2) |
| IDP-K | Concurrent activation protection | **NOT_STARTED** | Only one authorized transition per scope + version | CLOSE-015 (WS2) |
| IDP-L | Administrative recovery | **NOT_STARTED** | Independently recoverable admin access after a failed isolated transition | CLOSE-014 (WS2) |

**IDP verdict:** 0 / 12 complete; Cognito remains default; #64 held.

---

## K01–K20

Source `kiorly-account` `config/identity-k-suite.json`; Account [#66](https://github.com/mshall/kiorly-account/pull/66) evidence gate (MERGED): missing / skipped / stale / blocked / malformed results never count as PASS; evidence must bind to git commit, environment, market, run id, manifest version and evidence digest.

| ID | Title | Local | Hosted / AWS TEST | Remaining |
|---|---|---|---|---|
| K01 | Local bootstrap twice | NOT_APPLICABLE_LOCAL | **UNVERIFIED** | Hosted Keycloak |
| K02 | Client registry | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K03 | OIDC | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K04 | OTP | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Real OTP forbidden — synthetic only |
| K05 | Passkeys | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K06 | Privileged MFA | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof (holder pool UAT is separate founder item) |
| K07 | Linking boundaries | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K08 | Seat/JIT invalidation | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K09 | Sessions/logout | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K10 | Refresh/key rotation | NOT_APPLICABLE_LOCAL | **UNVERIFIED** | Hosted JWKS |
| K11 | Synthetic migration | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K12 | Replica/restore | NOT_APPLICABLE_LOCAL | **UNVERIFIED** | Hosted ops |
| K13 | Artifact hygiene | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K14 | Portable path | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K15 | Placement matrix | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted proof |
| K16 | Product smoke | NOT_APPLICABLE_LOCAL | **UNVERIFIED** | Cross-product |
| K17 | i18n/a11y | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Hosted a11y |
| K18 | Prod isolation | LOCAL_FIXTURE_MAPPED | **UNVERIFIED** | Production locked |
| K19 | TEST rollback / Huawei | NOT_APPLICABLE_LOCAL | **UNVERIFIED** | Huawei forbidden |
| K20 | Ops evidence | NOT_APPLICABLE_LOCAL | **UNVERIFIED** | Dashboards UNPRICED |

**K verdict:** 0 / 20 hosted PASS.

---

## Acceptance integrity

`platform/test/acceptance-az-idp-integrity.test.ts` binds every A–Z / IDP-A..L table in the control-center docs to the headings of `ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`, forbids the withdrawn P–Z placeholder phrasing, requires K01–K20 complete with no hosted PASS claim, and enforces the B (not `REUSE`/`CLOSED`) and F (not `BLOCKED`/`BLOCKED_FOUNDER`) directive rules.

## Remaining programme gaps (engineering unless stated)

1. **FINAL-GAP-01 CLOSED** — marketplace prior tip `22ad3729` tip-`DEPLOYED_TEST` (ci `49331201731` / Deploy `49339878736`). **FINAL-GAP-03 CLOSED** eng — current tip `e4c48add` (ci `49352796233` / Deploy `49359392496`). Residual Wave 4 items: FINAL-SEC founder MFA/recovery seating, FINAL-GAP-12 PlanPrice publish, shared `LEGACY_BROAD=false`, A–Z/IDP/K acceptance still **0 complete** ([`FINAL_RESIDUAL_REPORT_WAVE4_2026-12-14.md`](./FINAL_RESIDUAL_REPORT_WAVE4_2026-12-14.md)).
2. Marketplace A–O harness (`control-center-ao.ts`) still uses pre-directive names / predicates and has no P–Z suites — rename + executable P–Z suites (CLOSE-037 follow-up, marketplace).
3. Integrated journeys B, P, Q, U, X, Z have no end-to-end test anywhere.
4. R, S, V, W canonical lifecycles incomplete vs acceptance (WS4 CLOSE-032..035 MERGED as code **BUILT**; acceptance still open).
5. IDP-B..L need isolated provider acceptance evidence (WS2 CLOSE-011..016 packaging ≠ PASS).
6. Founder-only: Gate D live money, live `LEGACY_BROAD=false`, Cognito holder MFA UAT, live R-17 apply, live Keycloak cutover — tracked in [`FOUNDER_ACTION_REGISTER_2026-12-14.md`](./FOUNDER_ACTION_REGISTER_2026-12-14.md).
