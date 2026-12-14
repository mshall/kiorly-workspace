# Founder Action Register — Control Center final closure (14 Dec 2026)

**Owner:** WS6 (Programme Integration and Qualification). **Status:** DRAFT — genuine blockers only after Wave 1 + FINAL-SEC tip-`DEPLOYED_TEST` (refresh 130).  
**Rule:** an item belongs here **only** when the remaining step genuinely needs the founder (or AWS / PSP / counsel / a named human holder). Unfinished engineering is **never** listed here — it stays in [`CLOSE_TRACKER_2026-12-14.yaml`](./CLOSE_TRACKER_2026-12-14.yaml) as `IN_PROGRESS`.  
**Acceptance authority:** [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md).  
**Cognito remains default. Keycloak cutover stays OFF. No AI scope.**

## How to fill a row

| Field | Meaning |
|---|---|
| ID | `FA-NN` (stable once issued) |
| Decision / action | One sentence the founder can say yes / no to |
| Why founder | Which external authority is required (money, live PHI, production identity, legal, commercial ops) |
| Engineering prerequisite | CLOSE / FINAL-SEC / FINAL-GAP item(s) that must be tip-`DEPLOYED_TEST` first, with run ids |
| Evidence ready | Links to PR / CI run / Deploy run / runbook proving engineering is done |
| Unblocks | A–Z / IDP / K / CLOSE rows that move after the action |
| Status | `WAITING_ENGINEERING` → `READY_FOR_FOUNDER` → `APPROVED` / `DECLINED` / `HELD` (+ date, reference) |

## Register (genuine blockers only)

| ID | Decision / action | Why founder | Engineering prerequisite | Evidence ready | Unblocks | Status |
|---|---|---|---|---|---|---|
| FA-01 | Approve Gate D: live PSP / live money movement + live messaging providers | Live money + real messaging (Gate D / provider go-live) | CLOSE-019 sandbox refund (AZ-F) + FINAL-SEC-04 Passport OTP path tip-`DEPLOYED_TEST` | Marketplace tip `e4c48add` Deploy [`49359392496`](https://github.com/mshall/kiorly-marketplace/actions/runs/49359392496); Account tip `8efec53` Deploy [`49340482287`](https://github.com/mshall/kiorly-account/actions/runs/49340482287); FINAL-SEC-04 #79 Deploy [`49335477189`](https://github.com/mshall/kiorly-account/actions/runs/49335477189) | Live refunds / settlements / live OTP delivery only (sandbox qualification does **not** wait) | READY_FOR_FOUNDER (eng tip-Deployed; providers still mock) |
| FA-03 | Enrol physical / hardware MFA + recovery authenticator for privileged holders (Cognito pilot pools) | Named human holders + AWS pool + authenticator possession | [COGNITO_MFA_PILOT_RUNBOOK.md](./COGNITO_MFA_PILOT_RUNBOOK.md); CLOSE-005; FINAL-SEC-01 tip-`DEPLOYED_TEST` | Runbook exists; FINAL-SEC-01 #80 Deploy [`49338054975`](https://github.com/mshall/kiorly-account/actions/runs/49338054975) | `SIGNED_IN_VERIFIED` for any letter; K06 hosted; recovery drills | READY_FOR_FOUNDER |
| FA-10 | Account Keycloak **live cutover** decision (packaging already shipped) | Production identity provider change | IDP-A..L green; CLOSE-011..016; FINAL-SEC-02/03 tip-`DEPLOYED_TEST` | Packaging + FINAL-SEC tip `8efec53` tip-`DEPLOYED_TEST` (ci [`49338556678`](https://github.com/mshall/kiorly-account/actions/runs/49338556678) / Deploy [`49340482287`](https://github.com/mshall/kiorly-account/actions/runs/49340482287)); cutover remains **OFF** (`defaultForNewInstalls=cognito`) | Any **live** cutover (none planned; Cognito remains default) | HELD (do **not** enable live Keycloak cutover) |
| FA-11 | Publish Egypt Dental PlanPrice / SKU amounts (maker-checker commercial ops) | Commercial pricing decision — not engineering | FINAL-GAP-12 SoR tip-`DEPLOYED_TEST` | Dental tip `29c0cbea` ([#31](https://github.com/mshall/kiorly-dental/pull/31)+[#32](https://github.com/mshall/kiorly-dental/pull/32)); ci [`49337252894`](https://github.com/mshall/kiorly-dental/actions/runs/49337252894) / Deploy [`49338381710`](https://github.com/mshall/kiorly-dental/actions/runs/49338381710) | Dental public checkout activation (`NO_ACTIVE_PRICE` until publish) | READY_FOR_FOUNDER |
| FA-12 | Seat recovery principals (named humans) for admin recovery drills | Named holders outside agent automation | FINAL-SEC-01 tip-`DEPLOYED_TEST` | #80 recovery trust tip-`DEPLOYED_TEST` on Account tip `8efec53` | IDP-L live drills; break-glass recovery | READY_FOR_FOUNDER |
| FA-13 | Approve AWS OpenTofu plan role / SCP relax if `tofu plan` still blocked on org SCPs | AWS org / IAM authority | none (infra read path) | `LAUNCH_PREPARATION_GUIDE` §1.2; KX-21 | Read-only infra planning for kx-test/pilot | OPEN (confirm if still needed) |
| FA-14 | Approve real-user Cognito↔Keycloak migration cohort (non-synthetic) | Changes real identities | CLOSE-012 synthetic engine tip-`DEPLOYED_TEST`; cutover still OFF | Account tip `8efec53` tip-`DEPLOYED_TEST` | Live IDP-D/E/F | HELD (synthetic only until approved) |
| FA-15 | Approve live Pay + live messaging (non-mock adapters) on pilot | Live money + PHI-adjacent messaging | FA-01 Gate D + provider credentials | Eng tip-`DEPLOYED_TEST`; adapters still MODE=mock by standing order | Production-like money/messaging paths | HELD (mock default) |

## Explicitly **not** founder items (engineering — do not move here)

- FINAL-GAP-01 marketplace tip CI/Deploy (**CLOSED** on prior tip `22ad3729`).
- FINAL-GAP-03 empty seats / partner tuple ABAC (**CLOSED** eng on tip `e4c48add`); shared `LEGACY_BROAD=false` still founder.
- FINAL-SEC-01..04 engineering (tip-`DEPLOYED_TEST` on Account tip `8efec53`).
- FINAL-GAP-12 Dental SaaS SoR + plan_prices allow-list (tip-`DEPLOYED_TEST`; only PlanPrice **publish** is founder).
- AZ-F sandbox refund, AZ-D / AZ-I synthetic isolated authorization, AZ-M synthetic Passport migration, IDP-B..L in an approved isolated environment, P–Z lifecycles, marketplace A–O harness rename + P–Z suites, CLOSE-009/010 / CLOSE-038..047 title recovery.
- FA-02 / FA-04 / FA-07 / FA-08 / FA-09 style enablement flips remain blocked on acceptance evidence — not re-listed until engineering proves isolated synthetic PASS.
