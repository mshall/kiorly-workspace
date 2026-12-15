# 104-case Acceptance Evidence Register — Control Center Final Enterprise

**Programme:** Kiorly Control Center Final Enterprise (Workstream F — qualification evidence).  
**Authority:** [`CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml`](./CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml) (R10 restored 150-case programme: 104 + BIZ-AT + VALUE-AT); [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md) (A–Z, IDP-A..L); Account `config/identity-k-suite.json` (K01–K20); Marketplace [#273](https://github.com/mshall/kiorly-marketplace/pull/273) / [#274](https://github.com/mshall/kiorly-marketplace/pull/274) / [#275](https://github.com/mshall/kiorly-marketplace/pull/275) (CMS/COM/PROV fixtures). Findings: [`R10_FINDINGS_REGISTER_2026-12-15.md`](./R10_FINDINGS_REGISTER_2026-12-15.md).  
**Verified:** 15 Dec 2026 ~03:40 Asia/Dubai via `gh` tip SHAs + R10-07 definition restore.  
**R10-07 note:** drifted COM-AT08/09/10, PROV-AT01/05/13, CMS-AT12 titles restored to Master Directive meanings; prior fixture claims moved to **`REG-*`** (tests not deleted).  
**Rule:** evidence labels only — `BUILT`, `FIXTURE_TESTED`, `INTEGRATION_TESTED`, `LOCAL_E2E_TESTED`, `DEPLOYED`, `ENABLED`, `UNVERIFIED`, `BLOCKED_FOUNDER`, `NOT_STARTED`. **Never invent PASS** for hosted / CDN / live. Mapping ≠ PASS. Tip Deploy ≠ `SIGNED_IN_VERIFIED` / `PRODUCTION_QUALIFIED` / programme 9.9. Use tip-`DEPLOYED_TEST` **only** when Deploy to kx-test is **SUCCESS** for that tip SHA.

## Tip ledger (this refresh)

| Repo | Tip SHA (short) | Tip evidence | Notes |
|---|---|---|---|
| `kiorly-marketplace` | `c292678e` | tip-`DEPLOYED_TEST` — tip CI [`49410389428`](https://github.com/mshall/kiorly-marketplace/actions/runs/49410389428) SUCCESS; Deploy [`49415588772`](https://github.com/mshall/kiorly-marketplace/actions/runs/49415588772) SUCCESS. | Tip = [#277](https://github.com/mshall/kiorly-marketplace/pull/277) PROV nav wire **MERGED**. Lineage includes [#276](https://github.com/mshall/kiorly-marketplace/pull/276)/[#275](https://github.com/mshall/kiorly-marketplace/pull/275)/[#274](https://github.com/mshall/kiorly-marketplace/pull/274) + prior [#273](https://github.com/mshall/kiorly-marketplace/pull/273)/[#272](https://github.com/mshall/kiorly-marketplace/pull/272). COM+PROV nav **wired** (#276+#277). Flags OFF. |
| `kiorly-marketplace` (prior tip-`DEPLOYED_TEST`) | `7067e188` | tip-`DEPLOYED_TEST` — ci [`49388662741`](https://github.com/mshall/kiorly-marketplace/actions/runs/49388662741) SUCCESS; Deploy [`49396547816`](https://github.com/mshall/kiorly-marketplace/actions/runs/49396547816) SUCCESS | Last Deploy SUCCESS tip before #274..#277 wave. |
| `kiorly-account` | `e03235c8` | tip-`DEPLOYED_TEST` — ci [`49382237742`](https://github.com/mshall/kiorly-account/actions/runs/49382237742) SUCCESS; Deploy [`49384393426`](https://github.com/mshall/kiorly-account/actions/runs/49384393426) SUCCESS | [#82](https://github.com/mshall/kiorly-account/pull/82) R9-02/03/04 on tip; [#83](https://github.com/mshall/kiorly-account/pull/83) `07553554` FINAL-R9-01 coexistence revocation in tip lineage. Cognito default; cutover OFF. |
| `kiorly-dental` | `29c0cbea` | tip-`DEPLOYED_TEST` (prior refresh) | FINAL-GAP-12 SoR; Egypt PlanPrice publish = founder. |
| `kiorly-workspace` | this PR | docs only | Post-#277 tip delta from main (incl. #185). |

**MERGED on tip lineage:** [#274](https://github.com/mshall/kiorly-marketplace/pull/274) COM, [#275](https://github.com/mshall/kiorly-marketplace/pull/275) PROV, [#276](https://github.com/mshall/kiorly-marketplace/pull/276) Ops nav/UX, [#277](https://github.com/mshall/kiorly-marketplace/pull/277) PROV nav audit wire. COM+PROV nav **wired**. COM-AT / PROV-AT remain **FIXTURE** until tip Deploy SUCCESS (never invent hosted PASS).

## Counts (honest)

| Suite | Cases | Strongest common label | Hosted / live PASS |
|---|---:|---|---|
| A–Z | 26 | mix `BUILT` / `FIXTURE_TESTED` / `LOCAL_E2E_TESTED` / `UNVERIFIED` | **0 / 26** |
| IDP-A..L | 12 | mix `BUILT` / `FIXTURE_TESTED` / `INTEGRATION_TESTED` / `UNVERIFIED` | **0 / 12** |
| K01–K20 | 20 | local map `FIXTURE_TESTED` or N/A; AWS TEST **`UNVERIFIED`** | **0 / 20** |
| CMS-AT | 12 | mostly `FIXTURE_TESTED` / `INTEGRATION_TESTED` on tip; AT06–08 **`UNVERIFIED`** | **0 hosted CDN PASS** |
| COM-AT | 18 | Canonical defs restored (R10-07); catalogue panels = `REG-*` only; lifecycle cases `NOT_STARTED` | **0 hosted PASS** |
| PROV-AT | 16 | Canonical defs restored (R10-07); prior fixture/int = `REG-*` where drifted; several `NOT_STARTED` | **0 hosted PASS** |
| BIZ-AT | 30 | Documented in R10 manifest | **0 / 30** |
| VALUE-AT | 16 | Documented in R10 manifest | **0 / 16** |
| **Total canonical** | **150** | — | **Do not claim programme complete / 9.9** |

Genuine founder residuals: [`FOUNDER_ACTION_REGISTER_2026-12-14.md`](./FOUNDER_ACTION_REGISTER_2026-12-14.md) (updated this refresh).

---

## 1. A–Z (26) — canonical business acceptance

Definitions: [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md). Pre-directive A–O harness evidence does **not** close a letter. Source detail: [`EXECUTABLE_CLOSURE_BACKLOG.md`](./EXECUTABLE_CLOSURE_BACKLOG.md) §8.

| ID | Title | Status (evidence label) | Artefact / PR refs | Residual |
|---|---|---|---|---|
| AZ-A | Standalone Clinic | `LOCAL_E2E_TESTED` (workspace isolation predicate) + Clinic tip-`DEPLOYED_TEST` — **not** letter-complete | MP harness / #140 lineage; Clinic `df24cc24` | Actual org registration → Clinic activation → subscription → real workflow with **no** Marketplace participation |
| AZ-B | Marketplace-Connected Pharmacy | `BUILT` (engines) — **not** integrated journey | Pharmacy/Pay/commission engines | One canonical-org journey through settlement + reporting; unrelated orgs denied |
| AZ-C | Marketplace Suspension | `LOCAL_E2E_TESTED` (suspension gate) | #140 HTTP | Prove subscription + independent workflows + financial history intact after suspension |
| AZ-D | Scoped Operations Employee | `LOCAL_E2E_TESTED` (partial ABAC) | #140 Scenario D; SEC-01 lineage | Full structured ABAC with synthetic isolated accounts + legacy broad disabled in test env |
| AZ-E | Future Pricing | `BUILT` / `FIXTURE_TESTED` (simulate) | CC commercial SIMULATED | Draft → approve → future effective → activation → historical terms → audit |
| AZ-F | Financial Refund | `LOCAL_E2E_TESTED` (sandbox StepUp) | #168 F1/F2 | Isolated sandbox refund full path; Gate D **not** a letter blocker |
| AZ-G | Executive Intelligence | `BUILT` + tip-`DEPLOYED` (R9-08 Dental SoR readable) | #147/#206; [#272](https://github.com/mshall/kiorly-marketplace/pull/272) `7067e188` | Authoritative GMV/MRR/ARR + no double count; Dental PlanPrice still `NO_ACTIVE_PRICE` until founder publish |
| AZ-H | Healthcare Data Protection | `LOCAL_E2E_TESTED` (masked lookup) | harness + support free-text residual | Unauthorized disclosure closed across APIs/support/search/exports/logs/caches |
| AZ-I | Regional Isolation | `LOCAL_E2E_TESTED` (EG `FORBIDDEN_COUNTRY`) | #140 | Synthetic multi-country resource authorization (no real future-country activation) |
| AZ-J | Control Center Outage | `BUILT` (kill switch only) | R-13 | Isolated admin failure while patient/Business workflows stay up — not a Boolean switch alone |
| AZ-K | Credential Expiry | `LOCAL_E2E_TESTED` (partial) | #160 K | Full expiry → compliance case → reverification → restoration across verticals |
| AZ-L | Multiple Assignments | `FIXTURE_TESTED` | `FORBIDDEN_MIXED_ROLES`; Passport seats | No unauthorized Cartesian product of scopes |
| AZ-M | Administrative Migration | `BUILT` / `FIXTURE_TESTED` | MAPR #59; FINAL-GAP-09 UI | Passport migration inventory → approval → execute → revoke → recovery (synthetic) |
| AZ-N | Configuration Rollback | `LOCAL_E2E_TESTED` (partial) | #160 N | Versioned publish → subsequent tx → approved rollback → audit |
| AZ-O | Secure Export | `BUILT` (partial) | export modules | Shared durable artifact storage + revoke + offboarding denial |
| AZ-P | Customer Success Lifecycle | `BUILT` / `FIXTURE_TESTED`; flag OFF | #197/#216; OPS-01 | Full CS lifecycle; not `ENABLED` |
| AZ-Q | CMS Publishing Lifecycle | `BUILT` / `FIXTURE_TESTED`; flag OFF; hosted render `UNVERIFIED` | [#273](https://github.com/mshall/kiorly-marketplace/pull/273) + ENT-02 | Public/CDN render (CMS-AT06–08); flag enable = founder |
| AZ-R | Marketing Campaign Lifecycle | `BUILT`; flag OFF | WS4 #246 | Synthetic campaign acceptance end-to-end |
| AZ-S | Compliance Case Lifecycle | `BUILT`; flag OFF | WS4 #246 | Full case lifecycle |
| AZ-T | Support SLA Lifecycle | `BUILT` / tip-`DEPLOYED` (queue SLA) | #231 | Escalation / reopen / reporting depth |
| AZ-U | Scheduled Reporting | `BUILT` (center) | reporting center | Automatic authorized scheduler |
| AZ-V | Platform Incident Recovery | `BUILT`; flag OFF | WS4 #246 | Isolated recovery drill |
| AZ-W | Custom Role Lifecycle | `BUILT`; flag OFF | WS4 #246 | End-to-end role lifecycle |
| AZ-X | Subscription and Entitlement Lifecycle | `BUILT` / `PARTIAL` | Clinic + vertical gates; Dental SoR #272 | Authoritative billing projection; Dental amounts founder |
| AZ-Y | Identity Provider Compatibility | `UNVERIFIED` as letter | depends on IDP-A..L | Needs actual provider acceptance evidence IDP-A through IDP-L |
| AZ-Z | Cross-Vertical Operational Independence | `DEPLOYED` (vertical tips) + drill `UNVERIFIED` | Clinic/Pharmacy/Lab/Dental tips | Failure-isolation drill across verticals |

---

## 2. IDP-A..L (12) — multi-provider acceptance

Canonical titles in [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md). Cognito remains default; Keycloak cutover **OFF**. Account tip `e03235c8` ([#82](https://github.com/mshall/kiorly-account/pull/82)+[#83](https://github.com/mshall/kiorly-account/pull/83)).

| ID | Title | Status (evidence label) | Artefact / PR refs | Residual |
|---|---|---|---|---|
| IDP-A | Cognito continuation | `BUILT` + tip-`DEPLOYED` (default path continues) | Account tip `e03235c8`; FINAL-SEC stack | Hosted multi-adapter acceptance still `UNVERIFIED` as suite PASS |
| IDP-B | Keycloak independent operation | `FIXTURE_TESTED` (packaging / OTP bridge / SoR link) — **not** live K04 PASS | #64 packaging; [#82](https://github.com/mshall/kiorly-account/pull/82) R9-04 OTP SoR; FINAL-SEC-04 | Hosted Keycloak consumer infra + live MFA/logout/revoke = `BLOCKED_FOUNDER` |
| IDP-C | Controlled coexistence | `INTEGRATION_TESTED` (revocation + assignment enforcement) | [#83](https://github.com/mshall/kiorly-account/pull/83) FINAL-R9-01 `coexistence-session-revocation.test.ts` | Live Cognito `AdminUserGlobalSignOut` + prod Keycloak session revoke = `BLOCKED_FOUNDER`; cutover OFF |
| IDP-D | Cognito-to-Keycloak migration | `BUILT` / `FIXTURE_TESTED` (synthetic engine + CC UI) | FINAL-GAP-09; CLOSE-012 | Isolated provider migration proof; real-user cohort = `BLOCKED_FOUNDER` |
| IDP-E | Keycloak-to-Cognito migration | `BUILT` / `FIXTURE_TESTED` (engine path) | same migration console | Reverse migration + re-enrollment evidence; live = `BLOCKED_FOUNDER` |
| IDP-F | Privileged workforce migration | `FIXTURE_TESTED` (local MFA/step-up) | K06 fixtures; FINAL-SEC | Physical / hardware MFA seating = `BLOCKED_FOUNDER` |
| IDP-G | Migration rollback | `BUILT` / `FIXTURE_TESTED` | migration rollback APIs | Isolated rollback drill with session invalidation |
| IDP-H | Provider failure | `UNVERIFIED` (canonical) | fail-closed design notes | Outage drill without bypass / assurance downgrade |
| IDP-I | Token confusion prevention | `FIXTURE_TESTED` / `INTEGRATION_TESTED` (issuer/audience denies) | FINAL-SEC-02/03; coexistence token auth | Full cross-realm/env matrix on hosted IdP |
| IDP-J | Unauthorized provider change denial | `FIXTURE_TESTED` | CC identity-provider permissions; product supers denied | Hosted config-change denial proof |
| IDP-K | Concurrent activation protection | `BUILT` / `FIXTURE_TESTED` (control plane) | IdP transition versioning | Concurrent transition race on hosted |
| IDP-L | Administrative recovery | `FIXTURE_TESTED` (isolation + evidence binding) | [#82](https://github.com/mshall/kiorly-account/pull/82) R9-02/03; FINAL-SEC-01 | Named recovery principals + hardware MFA = `BLOCKED_FOUNDER` |

---

## 3. K01–K20 (20) — identity suite (Account #66 evidence gate)

Source: `kiorly-account` `config/identity-k-suite.json` @ tip `e03235c8`. **`awsTestPassClaimed: false`**. Local mapping is **not** AWS TEST PASS.

| ID | Title | Local | Hosted / AWS TEST | Artefact / PR refs | Residual |
|---|---|---|---|---|---|
| K01 | Local bootstrap twice | N/A local | `UNVERIFIED` | suite map | Hosted Keycloak bootstrap |
| K02 | Client registry | `FIXTURE_TESTED` (mapped) | `UNVERIFIED` | `config/idp.json`, client-overrides tests | Hosted proof |
| K03 | OIDC | `FIXTURE_TESTED` (mapped) | `UNVERIFIED` | `apps/dev-idp/test/flow.test.ts` | Hosted proof |
| K04 | OTP | `FIXTURE_TESTED` (mapped; #82 SoR link) | `UNVERIFIED` | FINAL-SEC-04 + [#82](https://github.com/mshall/kiorly-account/pull/82); real OTP forbidden | Live messaging + hosted Keycloak = `BLOCKED_FOUNDER` |
| K05 | Passkeys | `FIXTURE_TESTED` (mapped) | `UNVERIFIED` | `ka03-passkey-login.test.ts` | Hosted proof |
| K06 | Privileged MFA | `FIXTURE_TESTED` (mapped) | `UNVERIFIED` | step-up / MFA policy fixtures | Cognito privileged pool + physical MFA = `BLOCKED_FOUNDER` |
| K07 | Linking boundaries | `FIXTURE_TESTED` (mapped) | `UNVERIFIED` | `ka08-linking.test.ts` | Hosted proof |
| K08 | Seat/JIT invalidation | `FIXTURE_TESTED` (mapped) + [#83](https://github.com/mshall/kiorly-account/pull/83) revoke hook | `UNVERIFIED` | seats + coexistence revocations | Live revoke = `BLOCKED_FOUNDER` |
| K09 | Sessions/logout | `FIXTURE_TESTED` (mapped) | `UNVERIFIED` | sessions-logout + backchannel | Hosted proof |
| K10 | Refresh/key rotation | N/A local | `UNVERIFIED` | — | Hosted JWKS |
| K11 | Synthetic migration | `FIXTURE_TESTED` (mapped) | `UNVERIFIED` | promotion/migration fixtures | Hosted proof |
| K12 | Replica/restore | N/A local | `UNVERIFIED` | — | Hosted ops |
| K13 | Artifact hygiene | `FIXTURE_TESTED` (mapped) | `UNVERIFIED` | no-published-totp / bypass security | Hosted proof |
| K14 | Portable path | `FIXTURE_TESTED` (mapped) | `UNVERIFIED` | suite map | Hosted proof |
| K15 | Placement matrix | `FIXTURE_TESTED` (mapped) | `UNVERIFIED` | placement fixtures | Hosted proof |
| K16 | Product smoke | N/A local | `UNVERIFIED` | — | Cross-product hosted |
| K17 | i18n/a11y | `FIXTURE_TESTED` (mapped) | `UNVERIFIED` | suite map | Hosted a11y |
| K18 | Prod isolation | `FIXTURE_TESTED` (mapped) | `UNVERIFIED` | production locked | Production locked |
| K19 | TEST rollback / Huawei | N/A local | `UNVERIFIED` | — | Huawei forbidden / TEST ops |
| K20 | Ops evidence | N/A local | `UNVERIFIED` | — | Dashboards / evidence store |

---

## 4. CMS-AT (12) — Enterprise CMS acceptance

**Tip:** Marketplace `7067e188` includes [#273](https://github.com/mshall/kiorly-marketplace/pull/273) `b344291d`. Flag `CONTROL_CENTER_CMS_PUBLISH_ENABLED` default **OFF** (not `ENABLED`).  
**Catalogue note:** PR #273 explicitly names AT01/02/03/04/10 fixtures and AT06–AT08 hosted residuals. AT05 / AT09 / AT11 / AT12 titles below are reconstructed from the same PR’s ENT-02 fixtures + ops hubs (no separate founder-signed AT YAML). Do not treat reconstruction as stronger than the named rows.

| ID | Title | Status | Artefact / PR refs | Residual |
|---|---|---|---|---|
| CMS-AT01 | Marketplace workspace surface mapping / create | `FIXTURE_TESTED` + `INTEGRATION_TESTED` | `control-center-cms-publish.unit.spec.ts` AT01; int AT01/AT02; #273 | — |
| CMS-AT02 | Business workspace surface / product create | `FIXTURE_TESTED` + `INTEGRATION_TESTED` | unit AT02/AT10; int AT01/AT02; #273 | — |
| CMS-AT03 | Unsafe HTML / page-builder constraints | `FIXTURE_TESTED` + `INTEGRATION_TESTED` | unit AT03; int AT04 (HTML/media); #273 | Naming overlap with int AT03 ABAC label — evidence is the fixtures, not PASS |
| CMS-AT04 | Media library MIME/size + clinical refusal | `FIXTURE_TESTED` + `INTEGRATION_TESTED` | unit AT04; int AT04; #273 | — |
| CMS-AT05 | Draft→Validate→…→Publish→Verify + staging | `FIXTURE_TESTED` + `INTEGRATION_TESTED` | ENT-02 int workflow; unit pipeline; #273 lineage | Hosted public consume still AT06–08 |
| CMS-AT06 | Hosted / public-site HTML render | `UNVERIFIED` | documented open in `Docs/CONTROL_CENTER.md` + #273 | kx-test public HTML after flag enable |
| CMS-AT07 | CDN cache invalidation after publish | `BUILT` / path unit `FIXTURE_TESTED`; hosted `UNVERIFIED` | `control-center-cms-publish.pipeline` purge paths | Live CDN purge on kx-test/prod |
| CMS-AT08 | Public website rendering verification | `UNVERIFIED` | #273 residual | Hosted consumer proof |
| CMS-AT09 | Ops-summary real pipeline counts (no fabricated traffic) | `FIXTURE_TESTED` (ops vitest) + tip-`DEPLOYED` code | #273 ops hubs + `GET …/cms/ops-summary` | Flag OFF — UI not `ENABLED` |
| CMS-AT10 | Product surface ABAC (`FORBIDDEN_SURFACE`) | `FIXTURE_TESTED` + `INTEGRATION_TESTED` | unit AT02/AT10; int AT03/AT10; #273 | — |
| CMS-AT11 | Shared / Global Content Governance (legal/break-glass, not product supers) | `FIXTURE_TESTED` | unit shared-surface cases under AT02/AT10; #273 | — |
| CMS-AT12 | **Canonical:** SEO, localization, responsive rendering and accessibility are verified | `NOT_STARTED` (definition restored R10-07) | See [`CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml`](./CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml) | Prior “flag OFF” fixture preserved as **`REG-CMS-AT12-FLAG-OFF`** (not a substitute for CMS-AT12) |

---

## 5. COM-AT (18) — Business Commercial Management

**PR:** [#274](https://github.com/mshall/kiorly-marketplace/pull/274) **MERGED** (`4e83ba33`) on tip lineage **`c292678e`**. COM nav **wired** via [#276](https://github.com/mshall/kiorly-marketplace/pull/276). Tip evidence = tip-`DEPLOYED_TEST` (CI `49410389428` SUCCESS + Deploy `49415588772` SUCCESS). COM-AT fixtures remain **`FIXTURE_TESTED`** for deep E2E; **not** `ENABLED` / hosted PASS / programme PASS.  
**Mapping:** COM-AT01..15 = panel catalogue COM-01..15; COM-AT16 draft propose; COM-AT17 marketplace deny; COM-AT18 Dental `NO_ACTIVE_PRICE`.

| ID | Title | Status | Artefact / PR refs | Residual |
|---|---|---|---|---|
| COM-AT01 | Overview panel (COM-01) | `BUILT` / catalogue `FIXTURE_TESTED` | #274 `COM_PANELS` + unit catalogue; tip `c292678e` | tip Deploy SUCCESS; deep E2E `UNVERIFIED` |
| COM-AT02 | Products / Packages (COM-02) | `BUILT` / catalogue `FIXTURE_TESTED` | #274 binds site-plans | same |
| COM-AT03 | Entitlements (COM-03) | `BUILT` / catalogue `FIXTURE_TESTED` | #274 | same |
| COM-AT04 | Pricing (COM-04) | `BUILT` / catalogue `FIXTURE_TESTED` | #274 proposals/preview | same |
| COM-AT05 | Billing Cycles (COM-05) | `BUILT` / catalogue `FIXTURE_TESTED` | #274 | same |
| COM-AT06 | Discounts / Promotions (COM-06) | `BUILT` / catalogue `FIXTURE_TESTED` | #274 offers | same |
| COM-AT07 | Trials (COM-07) | `BUILT` / catalogue `FIXTURE_TESTED` | #274 commercial-simulate | same |
| COM-AT08 | **Canonical:** Pause a package for new sales while existing subscribers remain operational | `NOT_STARTED` (definition restored R10-07) | Manifest R10 | Prior catalogue panel COM-08 → **`REG-COM-AT08-PANEL-SUBSCRIPTIONS`** |
| COM-AT09 | **Canonical:** Resume new sales | `NOT_STARTED` (definition restored R10-07) | Manifest R10 | Prior panel COM-09 → **`REG-COM-AT09-PANEL-ENTERPRISE`** |
| COM-AT10 | **Canonical:** Retire a package without deleting historical contracts | `NOT_STARTED` (definition restored R10-07) | Manifest R10 | Prior panel COM-10 → **`REG-COM-AT10-PANEL-SIMULATOR`** |
| COM-AT11 | Scheduled Changes (COM-11) | `BUILT` / catalogue `FIXTURE_TESTED` | #274 | same |
| COM-AT12 | Approvals (COM-12) | `BUILT` / catalogue `FIXTURE_TESTED` | #274 StepUp approve path reused | same |
| COM-AT13 | Analytics (COM-13) | `BUILT` / catalogue `FIXTURE_TESTED` | #274 | same |
| COM-AT14 | Change History (COM-14) | `BUILT` / catalogue `FIXTURE_TESTED` | #274 | same |
| COM-AT15 | Dental PlanPrice panel (COM-15) | `FIXTURE_TESTED` (`NO_ACTIVE_PRICE`) | #274 unit COM-AT15; ops vitest | Amounts = `BLOCKED_FOUNDER` (FA-11) |
| COM-AT16 | Draft propose (maker path) | `FIXTURE_TESTED` | #274 unit + ops “create draft posts propose” | tip Deploy SUCCESS |
| COM-AT17 | Marketplace-only mutation deny | `FIXTURE_TESTED` | #274 `FORBIDDEN_WORKSPACE` | tip Deploy SUCCESS |
| COM-AT18 | Dental Egypt amounts unpublished (no invented EGP) | `FIXTURE_TESTED` surface + `BLOCKED_FOUNDER` publish | #274 + [#272](https://github.com/mshall/kiorly-marketplace/pull/272) + Dental `29c0cbea` | Founder/commercial PlanPrice publish |

---

## 6. PROV-AT (16) — Provider 360° Management

**PR:** [#275](https://github.com/mshall/kiorly-marketplace/pull/275) **MERGED** (`53ec845f`) + [#277](https://github.com/mshall/kiorly-marketplace/pull/277) PROV nav **MERGED**/wired on tip **`c292678e`**. Flag `CONTROL_CENTER_PROVIDER_360_ENABLED` default **OFF**. Tip evidence = tip-`DEPLOYED_TEST` (CI `49410389428` SUCCESS + Deploy `49415588772` SUCCESS). PROV-AT remain **`FIXTURE_TESTED` / `INTEGRATION_TESTED`** for deep E2E; flag OFF; **not** hosted PASS.

| ID | Title | Status | Artefact / PR refs | Residual |
|---|---|---|---|---|
| PROV-AT01 | **Canonical:** Register an unconverted prospect | `NOT_STARTED` (definition restored R10-07) | Manifest R10 | Prior flag-OFF fixture → **`REG-PROV-AT01-FLAG-OFF`** |
| PROV-AT02 | Capabilities split CRM/commercial/compliance/bulk; marketplace empty | `FIXTURE_TESTED` | unit AT02; #275 | tip Deploy SUCCESS (nav wired via #277) |
| PROV-AT03 | `ACTIVITY_UNKNOWN` when login + usage sources unavailable | `FIXTURE_TESTED` | unit AT03; #275 | Login SoR wiring (FA-18) |
| PROV-AT04 | Separates `lastLogin` vs `lastMeaningfulUsage`; never invents login | `FIXTURE_TESTED` | unit AT04; #275 | Login SoR (FA-18) |
| PROV-AT05 | **Canonical:** Convert a trial into a paid synthetic subscription | `NOT_STARTED` (definition restored R10-07) | Manifest R10 | Prior six-dims fixture → **`REG-PROV-AT05-SIX-DIMS`** |
| PROV-AT06 | Health score = OB-36 only (null when unevaluated) | `FIXTURE_TESTED` | unit AT06; #275 | tip Deploy SUCCESS |
| PROV-AT07 | Server-side filter + pagination | `FIXTURE_TESTED` | unit AT07; #275 | tip Deploy SUCCESS |
| PROV-AT08 | Permission-gated 360 tabs | `FIXTURE_TESTED` | unit AT08; #275 | tip Deploy SUCCESS |
| PROV-AT09 | Bulk forbids financial verbs; governed allow-list only | `FIXTURE_TESTED` | unit AT09; int AT16; #275 | tip Deploy SUCCESS |
| PROV-AT10 | Stale meaningful usage → STALE/INACTIVE | `FIXTURE_TESTED` | unit AT10; #275 | tip Deploy SUCCESS |
| PROV-AT11 | HTTP OFF → `403 FEATURE_DISABLED` | `INTEGRATION_TESTED` | int AT11; #275 | tip Deploy SUCCESS |
| PROV-AT12 | Business seats list; EG-only never sees SA org | `INTEGRATION_TESTED` | int AT12; #275 | tip Deploy SUCCESS |
| PROV-AT13 | **Canonical:** Create an automated inactive-customer follow-up task without duplication | `NOT_STARTED` (definition restored R10-07) | Manifest R10 | Prior scope-deny int → **`REG-PROV-AT13-SCOPE-DENY`** |
| PROV-AT14 | `ACTIVITY_UNKNOWN` for lastLogin when source unavailable | `INTEGRATION_TESTED` | int AT14; #275 | Login SoR (FA-18) |
| PROV-AT15 | Marketplace seats denied; activity filter server-side | `INTEGRATION_TESTED` | int AT15; #275 | tip Deploy SUCCESS |
| PROV-AT16 | Governed bulk forbids financial; `ASSIGN_OWNER` in scope | `INTEGRATION_TESTED` | int AT16; #275 | tip Deploy SUCCESS |

---

## 7. What this register does **not** claim

- No A–Z / IDP / K / CMS-AT06–08 / COM / PROV **hosted PASS**.
- No `PRODUCTION_QUALIFIED`, `SIGNED_IN_VERIFIED`, Gate D closed, or programme score **9.9**.
- No live Keycloak cutover, `LEGACY_BROAD=false`, live Pay/messaging, or invented Egypt PlanPrice amounts.
- Tip **`c292678e`** is tip-`DEPLOYED_TEST` (CI `49410389428` SUCCESS + Deploy `49415588772` SUCCESS). Hosted/CDN/letter PASS still **not** invented.
- [#277](https://github.com/mshall/kiorly-marketplace/pull/277) PROV nav audit **MERGED** — COM+PROV nav **wired**; still no hosted PASS.
