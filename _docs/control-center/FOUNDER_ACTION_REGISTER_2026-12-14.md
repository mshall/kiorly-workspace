# Founder Action Register — Control Center final closure (14–15 Dec 2026)

**Owner:** WS6 (Programme Integration and Qualification). **Status:** DRAFT — genuine blockers only (refresh after Marketplace `#277` PROV nav **MERGED** on tip `c292678e` tip-`PENDING_DEPLOY`; `#274`/`#275`/`#276` in tip lineage; Account `#82`/`#83` tip-`DEPLOYED_TEST`).  
**Rule:** an item belongs here **only** when the remaining step genuinely needs the founder (or AWS / PSP / counsel / a named human holder). Unfinished engineering is **never** listed here — it stays in [`CLOSE_TRACKER_2026-12-14.yaml`](./CLOSE_TRACKER_2026-12-14.yaml) / [`ACCEPTANCE_104_EVIDENCE_REGISTER_2026-12-15.md`](./ACCEPTANCE_104_EVIDENCE_REGISTER_2026-12-15.md) as engineering residual.  
**Acceptance authority:** [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md) + 104-case evidence register.  
**Cognito remains default. Keycloak cutover stays OFF. No AI scope. Do not claim 9.9.**

## How to fill a row

| Field | Meaning |
|---|---|
| ID | `FA-NN` (stable once issued) |
| Decision / action | One sentence the founder can say yes / no to |
| Why founder | Which external authority is required (money, live PHI, production identity, legal, commercial ops) |
| Engineering prerequisite | CLOSE / FINAL-SEC / FINAL-GAP / PR item(s) that must be tip-`DEPLOYED_TEST` first, with run ids |
| Evidence ready | Links to PR / CI run / Deploy run / runbook proving engineering is done |
| Unblocks | A–Z / IDP / K / CMS-AT / COM-AT / PROV-AT rows that move after the action |
| Status | `WAITING_ENGINEERING` → `READY_FOR_FOUNDER` → `APPROVED` / `DECLINED` / `HELD` (+ date, reference) |

## Register (genuine blockers only)

| ID | Decision / action | Why founder | Engineering prerequisite | Evidence ready | Unblocks | Status |
|---|---|---|---|---|---|---|
| FA-01 | Approve Gate D: live PSP / live money movement + live messaging providers | Live money + real messaging (Gate D / provider go-live) | CLOSE-019 sandbox refund (AZ-F) + FINAL-SEC-04 Passport OTP path tip-`DEPLOYED_TEST` | Marketplace tip `7067e188` Deploy [`49396547816`](https://github.com/mshall/kiorly-marketplace/actions/runs/49396547816); Account tip `e03235c8` Deploy [`49384393426`](https://github.com/mshall/kiorly-account/actions/runs/49384393426); FINAL-SEC-04 #79 Deploy [`49335477189`](https://github.com/mshall/kiorly-account/actions/runs/49335477189) | Live refunds / settlements / live OTP delivery only (sandbox qualification does **not** wait) | READY_FOR_FOUNDER (eng tip-Deployed; providers still mock) |
| FA-03 | Enrol physical / hardware MFA + recovery authenticator for privileged holders (Cognito pilot pools) | Named human holders + AWS pool + authenticator possession | [COGNITO_MFA_PILOT_RUNBOOK.md](./COGNITO_MFA_PILOT_RUNBOOK.md); CLOSE-005; FINAL-SEC-01 tip-`DEPLOYED_TEST` | Runbook exists; FINAL-SEC-01 #80 Deploy [`49338054975`](https://github.com/mshall/kiorly-account/actions/runs/49338054975); Account tip `e03235c8` | `SIGNED_IN_VERIFIED` for any letter; K06 hosted; IDP-F/L recovery drills | READY_FOR_FOUNDER |
| FA-10 | Account Keycloak **live cutover** decision (packaging already shipped) | Production identity provider change | IDP-A..L green on isolated env; CLOSE-011..016; FINAL-SEC + R9 tip-`DEPLOYED_TEST` | Packaging + Account tip `e03235c8` tip-`DEPLOYED_TEST` (ci [`49382237742`](https://github.com/mshall/kiorly-account/actions/runs/49382237742) / Deploy [`49384393426`](https://github.com/mshall/kiorly-account/actions/runs/49384393426)); cutover remains **OFF** (`defaultForNewInstalls=cognito`) | Any **live** cutover (none planned; Cognito remains default); IDP-B hosted PASS | HELD (do **not** enable live Keycloak cutover) |
| FA-11 | Publish Egypt Dental PlanPrice / SKU amounts (maker-checker commercial ops) | Commercial pricing decision — not engineering | FINAL-GAP-12 SoR tip-`DEPLOYED_TEST`; R9-08 marketplace SoR recognition tip-`DEPLOYED_TEST`; COM [#274](https://github.com/mshall/kiorly-marketplace/pull/274) **MERGED** (`4e83ba33`) on tip `c292678e` (tip-`PENDING_DEPLOY`; COM nav wired via #276) — eng UI prerequisite done; **amounts still founder** | Dental tip `29c0cbea` ([#31](https://github.com/mshall/kiorly-dental/pull/31)+[#32](https://github.com/mshall/kiorly-dental/pull/32)); Marketplace [#272](https://github.com/mshall/kiorly-marketplace/pull/272) prior tip-`DEPLOYED_TEST` `7067e188`; COM #274 MERGED surfaces `NO_ACTIVE_PRICE` (no invented EGP) | COM-AT15/18; AZ-G/X Dental MRR; Dental public checkout | READY_FOR_FOUNDER (amounts **BLOCKED_FOUNDER**) |
| FA-12 | Seat recovery principals (named humans) for admin recovery drills | Named holders outside agent automation | FINAL-SEC-01 + [#82](https://github.com/mshall/kiorly-account/pull/82) R9-02/03 tip-`DEPLOYED_TEST` | #80 + #82 recovery isolation/evidence on Account tip `e03235c8` | IDP-L live drills; break-glass recovery | READY_FOR_FOUNDER |
| FA-13 | Approve AWS OpenTofu plan role / SCP relax if `tofu plan` still blocked on org SCPs | AWS org / IAM authority | none (infra read path) | `LAUNCH_PREPARATION_GUIDE` §1.2; KX-21 | Read-only infra planning for kx-test/pilot | OPEN (confirm if still needed) |
| FA-14 | Approve real-user Cognito↔Keycloak migration cohort (non-synthetic) | Changes real identities | CLOSE-012 synthetic engine tip-`DEPLOYED_TEST`; cutover still OFF | Account tip `e03235c8` tip-`DEPLOYED_TEST` | Live IDP-D/E/F | HELD (synthetic only until approved) |
| FA-15 | Approve live Pay + live messaging (non-mock adapters) on pilot | Live money + PHI-adjacent messaging | FA-01 Gate D + provider credentials | Eng tip-`DEPLOYED_TEST`; adapters still MODE=mock by standing order | Production-like money/messaging paths; K04 live OTP | HELD (mock default) |
| FA-16 | Enable `CONTROL_CENTER_CMS_PUBLISH_ENABLED` on an approved non-prod cell (after AT06–08 plan) | Live CMS publish / public HTML / CDN path | [#273](https://github.com/mshall/kiorly-marketplace/pull/273) tip-`DEPLOYED_TEST` (`b344291d` in tip `7067e188`); CMS-AT01–05/09–12 fixtures green | MP Deploy [`49396547816`](https://github.com/mshall/kiorly-marketplace/actions/runs/49396547816); `Docs/CONTROL_CENTER.md` | CMS-AT06–08 hosted verification; AZ-Q public render | READY_FOR_FOUNDER (flag still OFF) |
| FA-17 | Authorize **live** Cognito `AdminUserGlobalSignOut` + production Keycloak session revoke rehearsal (isolated holders) | Touches real IdP session APIs / prod-like credentials | [#83](https://github.com/mshall/kiorly-account/pull/83) FINAL-R9-01 tip lineage `INTEGRATION_TESTED`; cutover still OFF | Account tip `e03235c8`; `Docs/MULTI_PROVIDER_IDENTITY.md` latency bounds | IDP-C live revoke proof; K08/K09 hosted | READY_FOR_FOUNDER (synthetic only until authorized) |
| FA-18 | Approve privacy-minimized org/partner **login SoR** signal for Provider 360 `lastLogin` (Passport/Cognito) | Emits login activity metadata across products — privacy / SoR ownership | [#275](https://github.com/mshall/kiorly-marketplace/pull/275) PROV **MERGED** + [#277](https://github.com/mshall/kiorly-marketplace/pull/277) nav **wired** on tip `c292678e` tip-`PENDING_DEPLOY` — already returns `ACTIVITY_UNKNOWN` (never invents); #277 is nav audit only, **not** login SoR | PROV-AT03/04/14 fixtures on tip lineage #275+#277 | PROV lastLogin ≠ `ACTIVITY_UNKNOWN`; activity intelligence depth | READY_FOR_FOUNDER (eng merge + nav wire done; login SoR signal design still founder) |
| FA-19 | Confirm shared `LEGACY_BROAD=false` env flip on approved test cell (after AZ-D synthetic green) | Changes live authorization breadth for holders | CLOSE-003 / FINAL-GAP-03 eng tip-`DEPLOYED_TEST` | Marketplace tip `7067e188` (FINAL-GAP-03 CLOSED eng on prior `e4c48add` lineage) | AZ-D live-env posture (synthetic letter itself is eng) | HELD until AZ-D synthetic complete |

## Explicitly **not** founder items (engineering — do not move here)

- FINAL-GAP-01 / FINAL-GAP-03 marketplace tip CI/Deploy (**CLOSED** eng on tip lineage through `7067e188`).
- FINAL-SEC-01..04 + R9-01..04 Account tip engineering (`e03235c8` tip-`DEPLOYED_TEST`).
- FINAL-GAP-12 Dental SaaS SoR + plan_prices allow-list (tip-`DEPLOYED_TEST`; only PlanPrice **publish** is founder → FA-11).
- R9-08 Dental billing SoR recognition in executive intel ([#272](https://github.com/mshall/kiorly-marketplace/pull/272) tip-`DEPLOYED`).
- Enterprise CMS surface ABAC / fixtures ([#273](https://github.com/mshall/kiorly-marketplace/pull/273)) — only **flag enable** + hosted AT06–08 after enable are founder-adjacent (FA-16).
- COM #274 / PROV #275 / Ops #276 / PROV-nav #277 **MERGED** on tip `c292678e`; tip Deploy — engineering/CI; not founder. FA-11 amounts / FA-18 login SoR remain founder.
- AZ-F sandbox refund, AZ-D / AZ-I synthetic isolated authorization, AZ-M synthetic Passport migration, IDP-B..L in an approved **isolated** environment, P–Z lifecycles, marketplace A–O harness rename + P–Z suites, CLOSE title recovery.
- FA-02 / FA-04 / FA-07 / FA-08 / FA-09 style enablement flips remain blocked on acceptance evidence — not re-listed until engineering proves isolated synthetic PASS.
