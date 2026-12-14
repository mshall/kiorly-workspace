# Founder Action Register — Control Center final closure (template, 14 Dec 2026)

**Owner:** WS6 (Programme Integration and Qualification). **Status:** DRAFT — filled as evidence arrives.  
**Rule:** an item belongs here **only** when the remaining step genuinely needs the founder (or AWS / PSP / counsel / a named human holder). Unfinished engineering is **never** listed here — it stays in [`CLOSE_TRACKER_2026-12-14.yaml`](./CLOSE_TRACKER_2026-12-14.yaml) as `IN_PROGRESS`.  
**Acceptance authority:** [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md).

## How to fill a row

| Field | Meaning |
|---|---|
| ID | `FA-NN` (stable once issued) |
| Decision / action | One sentence the founder can say yes / no to |
| Why founder | Which external authority is required (money, live PHI, production identity, legal) |
| Engineering prerequisite | CLOSE item(s) that must be `CI_VERIFIED` + `DEPLOYED_TEST` first, with run ids |
| Evidence ready | Links to PR / CI run / Deploy run / runbook proving engineering is done |
| Unblocks | A–Z / IDP / K / CLOSE rows that move after the action |
| Status | `WAITING_ENGINEERING` (prereq not met) → `READY_FOR_FOUNDER` → `APPROVED` / `DECLINED` (+ date, reference) |

## Register

| ID | Decision / action | Why founder | Engineering prerequisite | Evidence ready | Unblocks | Status |
|---|---|---|---|---|---|---|
| FA-01 | Approve Gate D: live PSP / live money movement | Live money (Gate D, standing founder 1C) | CLOSE-019 sandbox refund (AZ-F) + CLOSE-017 settlement (AZ-B) green on kx-test | — | Live refunds / settlements only (AZ-F and AZ-B sandbox qualification do **not** wait for this) | WAITING_ENGINEERING |
| FA-02 | Flip `CONTROL_CENTER_LEGACY_BROAD_WORKSPACE=false` on kx-test → pilot | Retires a governed exception on live staff access | CLOSE-003 (AZ-D synthetic isolated proof with legacy broad off) + CLOSE-005 legacy-retirement engineering | — | R-01 / CC-SUP-006 closure; live D | WAITING_ENGINEERING |
| FA-03 | Cognito privileged MFA holder enrolment / UAT on pilot pools | Named human holders + AWS pool | [COGNITO_MFA_PILOT_RUNBOOK.md](./COGNITO_MFA_PILOT_RUNBOOK.md); CLOSE-005 | Runbook exists | `SIGNED_IN_VERIFIED` for any letter; K06 hosted | READY_FOR_FOUNDER (runbook) |
| FA-04 | Apply live R-17 role migration to real holders | Changes real staff access in production-like env | CLOSE-001 + CLOSE-002 (AZ-M isolated synthetic migration green) | — | Live M | WAITING_ENGINEERING |
| FA-05 | Approve isolated Keycloak TEST environment spend / hosting (if new infra needed) | AWS spend / new hosted service | CLOSE-016 packaging + cost note | — | IDP-B..L, K01/K10/K12 hosted | WAITING_ENGINEERING |
| FA-06 | PDPC / data-residency approval before live Egyptian PHI (Path A or B) | Legal / government permission | none (legal) | `Docs/DATA_RESIDENCY_DECISION.md` (Clinic) | Production launch only | OPEN |
| FA-07 | Approve enabling Control Center feature flags (CMS publish, reporting, CS, adoption) on pilot | Live behaviour change for real tenants | CLOSE-020..027 `DEPLOYED_TEST` with flag OFF | — | `ENABLED` labels | WAITING_ENGINEERING |
| FA-08 | Approve any real (non-synthetic) marketing campaign activation | Spend + external communication | CLOSE-032 (AZ-R synthetic) | — | Live campaigns only | WAITING_ENGINEERING |
| FA-09 | Second-market (non-EG) activation | Market launch decision | CLOSE-003 (AZ-I synthetic regional proof) | — | Live second market only (AZ-I does not wait) | WAITING_ENGINEERING |
| FA-10 | Account [#64](https://github.com/mshall/kiorly-account/pull/64) Keycloak **live cutover** decision | Production identity provider change | IDP-A..L green; CLOSE-011..016 | Packaging **MERGED** tip `2ad7f5ca` tip-`DEPLOYED_TEST` (ci [`49279619200`](https://github.com/mshall/kiorly-account/actions/runs/49279619200) / Deploy [`49280968270`](https://github.com/mshall/kiorly-account/actions/runs/49280968270)); cutover remains **OFF** (`defaultForNewInstalls=cognito`) | Any **live** cutover (none planned; Cognito remains default) | HELD (packaging shipped; do **not** enable live Keycloak cutover) |

## Explicitly **not** founder items (engineering — do not move here)

- AZ-F sandbox refund (Gate D is not this scenario's blocker), AZ-D / AZ-I synthetic isolated authorization, AZ-M synthetic Passport migration, IDP-B..L in an approved isolated environment, P–Z lifecycles, marketplace A–O harness rename + P–Z suites.
