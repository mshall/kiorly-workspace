# Control Center — FINAL residual report (Wave 4 skeleton)

**Owner:** WS6 / FINAL-GAP-21. **Status:** SKELETON — started 14 Dec 2026 ~14:08 Europe/Madrid (CET).  
**Purpose:** Durable place for Wave 4 residual gaps after the CLOSE-001..047 programme merges. Fill rows only with evidence labels and run ids. Empty cells mean “no evidence yet”, not “done”.  
**Companions:** [`CLOSE_TRACKER_2026-12-14.yaml`](./CLOSE_TRACKER_2026-12-14.yaml), [`FINAL_DELIVERY_REPORT_DRAFT_2026-12-14.md`](./FINAL_DELIVERY_REPORT_DRAFT_2026-12-14.md), [`WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md`](./WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md), [`FOUNDER_ACTION_REGISTER_2026-12-14.md`](./FOUNDER_ACTION_REGISTER_2026-12-14.md).

**This document does not claim** `PRODUCTION_QUALIFIED`, programme score 9.9, `SIGNED_IN_VERIFIED`, Gate D closed, live flag enablement, or Keycloak cutover.

## Tips observed at skeleton open

| Repo | Tip | CI | Deploy | Label |
|---|---|---|---|---|
| `kiorly-marketplace` | `44b96657` (#246 WS4) | [`49280130621`](https://github.com/mshall/kiorly-marketplace/actions/runs/49280130621) **FAILURE** (`Duplicate identifier 'siteCfg'`) | skipped | **BUILT** — not tip-`DEPLOYED_TEST` |
| `kiorly-marketplace` (prior) | `ca526a30` (#229) | [`49241204670`](https://github.com/mshall/kiorly-marketplace/actions/runs/49241204670) SUCCESS | [`49245085024`](https://github.com/mshall/kiorly-marketplace/actions/runs/49245085024) SUCCESS | last tip-`DEPLOYED_TEST` |
| `kiorly-account` | `2ad7f5ca` (#64 packaging; cutover OFF) | [`49279619200`](https://github.com/mshall/kiorly-account/actions/runs/49279619200) SUCCESS | [`49280968270`](https://github.com/mshall/kiorly-account/actions/runs/49280968270) SUCCESS | tip-`DEPLOYED_TEST` |
| `kiorly-clinic` | `df24cc24` | Deploy to AWS | [`49279950391`](https://github.com/mshall/kiorly-clinic/actions/runs/49279950391) SUCCESS | tip-`DEPLOYED_TEST` |

## FINAL-GAP register (Wave 4)

| ID | Title | Status | Evidence | Notes / unblock |
|---|---|---|---|---|
| FINAL-GAP-01 | Marketplace tip CI red — `Duplicate identifier 'siteCfg'` | **IN_PROGRESS** | tip `44b96657`; ci `49280130621` FAILURE (api lint annotation) | Stay **IN_PROGRESS** until tip CI SUCCESS → Deploy to kx-test SUCCESS on a tip that contains the fix. Do not promote `44b96657` to tip-`DEPLOYED_TEST`. |
| FINAL-GAP-21 | Closure tracking reconcile | **IN_PROGRESS** | this file + CLOSE tracker refresh | Docs-only; evidence labels only |

_Add further FINAL-GAP-NN rows in Wave 4 as residuals are discovered. Do not invent meanings for UNSPECIFIED CLOSE ids._

## CLOSE programme snapshot (not CLOSED)

| Band | Status summary |
|---|---|
| CLOSE-001..007 (WS1) | **IN_PROGRESS** — MERGED on marketplace tip; tip Deploy blocked by FINAL-GAP-01 |
| CLOSE-008..016 (WS2) | **IN_PROGRESS** — Account tip-`DEPLOYED_TEST` (`d36bd04b`, contains FINAL-GAP-04 [#77](https://github.com/mshall/kiorly-account/pull/77) MERGED); CLOSE-008 residual (structured SoR) **FIXTURE_TESTED**; marketplace [#261](https://github.com/mshall/kiorly-marketplace/pull/261) OPEN held for tip #259; acceptance / IDP-B..L incomplete; CLOSE-009/010 titles remain `UNSPECIFIED_IN_REPO` |
| CLOSE-017..022 (WS3) | **IN_PROGRESS** — MERGED; tip Deploy blocked by FINAL-GAP-01 |
| CLOSE-023..027 (WS5) | **IN_PROGRESS** — MERGED; tip Deploy blocked by FINAL-GAP-01 |
| CLOSE-028..036 (WS4) | **IN_PROGRESS** — #246 MERGED as tip `44b96657`; tip Deploy blocked by FINAL-GAP-01 |
| CLOSE-037 (WS6) | **IN_PROGRESS** — docs CI_VERIFIED; harness drift remains |
| CLOSE-038..047 (WS6) | **IN_PROGRESS** — titles `UNSPECIFIED_IN_REPO` (do not invent) |

**CLOSE CLOSED count:** 0 / 47. **A–Z complete:** 0 / 26. **IDP-A..L complete:** 0 / 12. **K01–K20 hosted PASS:** 0 / 20.

## Wave 4 fill-in checklist (later)

1. Record green marketplace tip CI + Deploy run ids when FINAL-GAP-01 clears.
2. Re-score A–Z / IDP / K only from [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md) evidence — never reinterpret.
3. Promote CLOSE rows to CLOSED only with merge SHA + tip CI + (for runtime) Deploy run ids.
4. Keep founder items in [`FOUNDER_ACTION_REGISTER_2026-12-14.md`](./FOUNDER_ACTION_REGISTER_2026-12-14.md); engineering gaps stay here / in the CLOSE tracker.
5. Refresh Drive `Folder bundles` copy when this file is filled for a founder-facing handoff.
