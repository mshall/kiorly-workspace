# Control Center — FINAL residual report (Wave 4)

**Owner:** WS6 / FINAL-GAP-21. **Status:** FILLED (evidence refresh) — 14 Dec 2026 ~19:35 Africa/Algiers (UTC+1).  
**Purpose:** Durable place for Wave 4 residual gaps after the CLOSE-001..047 programme merges. Fill rows only with evidence labels and run ids. Empty cells mean “no evidence yet”, not “done”.  
**Companions:** [`CLOSE_TRACKER_2026-12-14.yaml`](./CLOSE_TRACKER_2026-12-14.yaml), [`FINAL_DELIVERY_REPORT_DRAFT_2026-12-14.md`](./FINAL_DELIVERY_REPORT_DRAFT_2026-12-14.md), [`WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md`](./WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md), [`FOUNDER_ACTION_REGISTER_2026-12-14.md`](./FOUNDER_ACTION_REGISTER_2026-12-14.md).

**This document does not claim** `PRODUCTION_QUALIFIED`, programme score 9.9, `SIGNED_IN_VERIFIED`, Gate D closed, live flag enablement, or Keycloak cutover. **Do not invent A–Z / IDP / K-suite PASS.**

## Tips observed (refresh 130)

| Repo | Tip | CI | Deploy | Label |
|---|---|---|---|---|
| `kiorly-marketplace` | `e4c48add` ([#271](https://github.com/mshall/kiorly-marketplace/pull/271) FINAL-GAP-03 residual) | [`49352796233`](https://github.com/mshall/kiorly-marketplace/actions/runs/49352796233) **SUCCESS** | [`49359392496`](https://github.com/mshall/kiorly-marketplace/actions/runs/49359392496) **SUCCESS** | tip-`DEPLOYED_TEST` — **FINAL-GAP-03 CLOSED** (eng) |
| `kiorly-marketplace` (prior) | `22ad3729` ([#270](https://github.com/mshall/kiorly-marketplace/pull/270); FINAL-GAP-01) | [`49331201731`](https://github.com/mshall/kiorly-marketplace/actions/runs/49331201731) SUCCESS | [`49339878736`](https://github.com/mshall/kiorly-marketplace/actions/runs/49339878736) SUCCESS | prior tip-`DEPLOYED_TEST` — **FINAL-GAP-01 CLOSED** |
| `kiorly-account` | `8efec53` ([#81](https://github.com/mshall/kiorly-account/pull/81) FINAL-SEC-02/03; contains #80/#79) | [`49338556678`](https://github.com/mshall/kiorly-account/actions/runs/49338556678) SUCCESS | [`49340482287`](https://github.com/mshall/kiorly-account/actions/runs/49340482287) SUCCESS | tip-`DEPLOYED_TEST` (cutover OFF) |
| `kiorly-dental` | `29c0cbea` ([#32](https://github.com/mshall/kiorly-dental/pull/32) ← [#31](https://github.com/mshall/kiorly-dental/pull/31) FINAL-GAP-12) | [`49337252894`](https://github.com/mshall/kiorly-dental/actions/runs/49337252894) SUCCESS | [`49338381710`](https://github.com/mshall/kiorly-dental/actions/runs/49338381710) SUCCESS | tip-`DEPLOYED_TEST` |
| `kiorly-clinic` | `df24cc24` | Deploy to AWS | [`49279950391`](https://github.com/mshall/kiorly-clinic/actions/runs/49279950391) SUCCESS | tip-`DEPLOYED_TEST` |

### Account FINAL-SEC stack (exact IDs)

| ID | PR | Tip-at-merge | CI | Deploy | Label |
|---|---|---|---|---|---|
| FINAL-SEC-04 | [#79](https://github.com/mshall/kiorly-account/pull/79) | `8b5cebb` | [`49333250255`](https://github.com/mshall/kiorly-account/actions/runs/49333250255) SUCCESS | [`49335477189`](https://github.com/mshall/kiorly-account/actions/runs/49335477189) SUCCESS | tip-`DEPLOYED_TEST` (intermediate; contained in `8efec53`) |
| FINAL-SEC-01 | [#80](https://github.com/mshall/kiorly-account/pull/80) | `d8634e9` | [`49336215325`](https://github.com/mshall/kiorly-account/actions/runs/49336215325) SUCCESS | [`49338054975`](https://github.com/mshall/kiorly-account/actions/runs/49338054975) SUCCESS | tip-`DEPLOYED_TEST` (intermediate; contained in `8efec53`) |
| FINAL-SEC-02/03 | [#81](https://github.com/mshall/kiorly-account/pull/81) | `8efec53` | [`49338556678`](https://github.com/mshall/kiorly-account/actions/runs/49338556678) SUCCESS | [`49340482287`](https://github.com/mshall/kiorly-account/actions/runs/49340482287) SUCCESS | tip-`DEPLOYED_TEST` (current Account tip) |

## FINAL-GAP / FINAL-SEC register

| ID | Title | Status | Evidence | Notes / unblock |
|---|---|---|---|---|
| FINAL-GAP-01 | Marketplace tip CI red — `Duplicate identifier 'siteCfg'` | **CLOSED** | tip `22ad3729`; ci `49331201731` SUCCESS; Deploy `49339878736` SUCCESS; #270 MERGED; #269 CLOSED superseded | Deploy block cleared. Contained in later tip `e4c48add`. Does **not** close A–Z / CLOSE acceptance. |
| FINAL-GAP-03 | Empty covering seats fail closed + partner tuple ABAC | **CLOSED** | tip `e4c48add`; #271 MERGED; ci `49352796233` SUCCESS; Deploy `49359392496` SUCCESS | Engineering residual tip-`DEPLOYED_TEST`. `LEGACY_BROAD=false` remains **BLOCKED_FOUNDER**. Does **not** invent A–Z Scenario D PASS. |
| FINAL-GAP-12 | Dental SaaS subscription SoR + plan_prices allow-list | **IN_PROGRESS** | tip `29c0cbea`; #31+#32; ci `49337252894`; Deploy `49338381710` | Engineering tip-`DEPLOYED_TEST`. Residual Egypt Dental PlanPrice unpublished = **founder commercial ops** (not engineering). |
| FINAL-SEC-01 | Recovery trust boundary (IDP-L) | **IN_PROGRESS** | #80 `d8634e9` → tip `8efec53` tip-`DEPLOYED_TEST` | Engineering FIXTURE_TESTED + tip-`DEPLOYED_TEST`. Residual: physical MFA / recovery authenticator + recovery principal seating (**BLOCKED_FOUNDER**). |
| FINAL-SEC-02 | Durable IdP config governs auth runtime | **IN_PROGRESS** | #81 tip `8efec53` tip-`DEPLOYED_TEST` | Cognito default; cutover OFF. IDP-B..L acceptance not PASS. |
| FINAL-SEC-03 | Provider token security | **IN_PROGRESS** | #81 tip `8efec53` tip-`DEPLOYED_TEST` | Same tip. Hosted K-suite PASS not claimed. |
| FINAL-SEC-04 | Passport-mediated Keycloak phone OTP (K04 eng) | **IN_PROGRESS** | #79 `8b5cebb` → tip `8efec53` tip-`DEPLOYED_TEST` | Live OTP / live messaging EXTERNAL / UNVERIFIED. |
| FINAL-GAP-21 | Closure tracking reconcile | **IN_PROGRESS** | this file + CLOSE tracker + matrix refresh 130 | Docs-only; evidence labels only |

## CLOSE programme snapshot (not CLOSED)

| Band | Status summary |
|---|---|
| CLOSE-001..007 (WS1) | **IN_PROGRESS** — MERGED + marketplace tip-`DEPLOYED_TEST` `e4c48add`; acceptance incomplete |
| CLOSE-008..016 (WS2) | **IN_PROGRESS** — Account tip-`DEPLOYED_TEST` `8efec53` (FINAL-SEC + prior SoR); cutover OFF; IDP acceptance incomplete; CLOSE-009/010 titles `UNSPECIFIED_IN_REPO` |
| CLOSE-017..022 (WS3) | **IN_PROGRESS** — MERGED + tip-`DEPLOYED_TEST`; Dental FINAL-GAP-12 SoR tip-`DEPLOYED_TEST` |
| CLOSE-023..027 (WS5) | **IN_PROGRESS** — MERGED + tip-`DEPLOYED_TEST` |
| CLOSE-028..036 (WS4) | **IN_PROGRESS** — #246 lineage + #270 OpenAPI + #271 on tip-`DEPLOYED_TEST` `e4c48add` |
| CLOSE-037 (WS6) | **IN_PROGRESS** — docs CI_VERIFIED; harness drift remains; **0/26 A–Z complete** |
| CLOSE-038..047 (WS6) | **IN_PROGRESS** — titles `UNSPECIFIED_IN_REPO` (do not invent) |

**CLOSE CLOSED count:** 0 / 47. **A–Z complete:** 0 / 26. **IDP-A..L complete:** 0 / 12. **K01–K20 hosted PASS:** 0 / 20.

## Residual founder blockers (genuine only)

See [`FOUNDER_ACTION_REGISTER_2026-12-14.md`](./FOUNDER_ACTION_REGISTER_2026-12-14.md):

1. AWS OpenTofu plan role / SCP read access (if still blocking `tofu plan`)
2. Physical MFA / recovery authenticator enrolment
3. Recovery principal seating
4. Egypt Dental PlanPrice publish (commercial ops)
5. Live Keycloak cutover decision (held OFF)
6. Real-user migration approval
7. Live Pay / messaging activation (Gate D + providers)

## Wave 4 fill-in checklist (later)

1. ~~Record green marketplace tip CI + Deploy run ids when FINAL-GAP-01 clears.~~ **DONE** (`22ad3729` / `49331201731` / `49339878736`).
1b. ~~Record FINAL-GAP-03 tip CI + Deploy.~~ **DONE** (`e4c48add` / `49352796233` / `49359392496`).
2. Re-score A–Z / IDP / K only from [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md) evidence — never reinterpret; tip Deploy ≠ PASS.
3. Promote CLOSE rows to CLOSED only with merge SHA + tip CI + (for runtime) Deploy run ids **and** acceptance evidence.
4. Keep founder items in the action register; engineering gaps stay here / in the CLOSE tracker.
5. Refresh Drive `Folder bundles` copy when this file is filled for a founder-facing handoff.
