# Control Center Final Delivery Report — DRAFT (14 Dec 2026)

**Owner:** WS6. **Status:** DRAFT skeleton — sections are filled only from recorded evidence (PR, merge SHA, CI run id, Deploy run id). Empty cells mean "no evidence yet", not "done".  
**Evidence labels only:** `BUILT`, `FIXTURE_TESTED`, `LOCAL_E2E_TESTED`, `CI_VERIFIED`, `DEPLOYED_TEST`, `SIGNED_IN_VERIFIED`, `ENABLED`, `PARTIAL`, `UNVERIFIED`, `BLOCKED_FOUNDER`.  
**Acceptance authority:** [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md).  
**Wave 4 residuals:** [`FINAL_RESIDUAL_REPORT_WAVE4_2026-12-14.md`](./FINAL_RESIDUAL_REPORT_WAVE4_2026-12-14.md).

**Not claimed:** `PRODUCTION_QUALIFIED`, programme score 9.9, `SIGNED_IN_VERIFIED`, Gate D closed, live flags, Keycloak cutover.

## 1. Executive summary

_Last refresh 14 Dec 2026 ~14:08 Europe/Madrid (CET) — FINAL-GAP-21._ Marketplace tip `44b96657` is **BUILT** (WS1–WS5 CLOSE merges including WS4 #246) but tip CI **FAILURE** (`Duplicate identifier 'siteCfg'`) — **FINAL-GAP-01 IN_PROGRESS**; Deploy skipped. Newest tip-`DEPLOYED_TEST` remains `ca526a30`. Account tip `2ad7f5ca` tip-`DEPLOYED_TEST` (#64 packaging, cutover OFF). Clinic runtime tip `df24cc24` tip-`DEPLOYED_TEST`. **0 / 47** CLOSE CLOSED; **0 / 26** A–Z complete. Founder decisions: [`FOUNDER_ACTION_REGISTER_2026-12-14.md`](./FOUNDER_ACTION_REGISTER_2026-12-14.md).

| Measure | Value at last refresh |
|---|---|
| A–Z complete (canonical) | 0 / 26 |
| IDP-A..L complete | 0 / 12 |
| K01–K20 hosted PASS | 0 / 20 |
| CLOSE items CLOSED | 0 / 47 |

## 2. Merge ledger (order WS1 → WS2 → WS3 → WS4 → WS5 → docs)

| # | Workstream | Repo | PR | Merge SHA | PR CI run | Tip CI run | Deploy to kx-test run | Deployed SHA | Label |
|---|---|---|---|---|---|---|---|---|---|
| 1 | WS1 critical security | kiorly-marketplace | [#254](https://github.com/mshall/kiorly-marketplace/pull/254) (+ [#253](https://github.com/mshall/kiorly-marketplace/pull/253)) | `ccca95f7` | — | tip `44b96657` [`49280130621`](https://github.com/mshall/kiorly-marketplace/actions/runs/49280130621) **FAILURE** | skipped | — | **BUILT** (FINAL-GAP-01) |
| 2 | WS2 identity governance | kiorly-account | [#72](https://github.com/mshall/kiorly-account/pull/72) + [#64](https://github.com/mshall/kiorly-account/pull/64) packaging | `23aad33` → tip `2ad7f5ca` | [`49259645005`](https://github.com/mshall/kiorly-account/actions/runs/49259645005) / tip [`49279619200`](https://github.com/mshall/kiorly-account/actions/runs/49279619200) | tip SUCCESS | [`49280968270`](https://github.com/mshall/kiorly-account/actions/runs/49280968270) | `2ad7f5ca` | tip-`DEPLOYED_TEST` (cutover OFF) |
| 3 | WS3 billing / EI | kiorly-marketplace | [#247](https://github.com/mshall/kiorly-marketplace/pull/247) | contained in tip `44b96657` | — | tip CI FAILURE | skipped | — | **BUILT** (FINAL-GAP-01) |
| 3b | WS3 billing adoption | kiorly-clinic / pharmacy / lab / dental / radiology | Clinic [#203](https://github.com/mshall/kiorly-clinic/pull/203) + peers | — | — | Clinic tip `df24cc24` Deploy SUCCESS | [`49279950391`](https://github.com/mshall/kiorly-clinic/actions/runs/49279950391) | `df24cc24` | Clinic tip-`DEPLOYED_TEST` |
| 4 | WS4 enterprise ops | kiorly-marketplace | [#246](https://github.com/mshall/kiorly-marketplace/pull/246) | `44b96657` | — | tip CI FAILURE (`siteCfg`) | skipped | — | **BUILT** (FINAL-GAP-01) |
| 5 | WS5 CMS / reporting / exports | kiorly-marketplace | [#245](https://github.com/mshall/kiorly-marketplace/pull/245) / [#249](https://github.com/mshall/kiorly-marketplace/pull/249) | contained in tip `44b96657` | — | tip CI FAILURE | skipped | — | **BUILT** (FINAL-GAP-01) |
| 6 | WS6 docs (CLOSE-037) | kiorly-workspace | [#173](https://github.com/mshall/kiorly-workspace/pull/173) | `c68b187b` | [`49259018344`](https://github.com/mshall/kiorly-workspace/actions/runs/49259018344) | — | n/a (docs) | — | **CI_VERIFIED** |

## 3. CLOSE-001..047 outcome

Source: [`CLOSE_TRACKER_2026-12-14.yaml`](./CLOSE_TRACKER_2026-12-14.yaml). Copy final status + evidence refs per item at close; never mark CLOSED without merge SHA + CI run (+ Deploy run for runtime changes). **Current:** all 47 remain **IN_PROGRESS**; CLOSE-009/010 and CLOSE-038..047 titles remain `UNSPECIFIED_IN_REPO`.

## 4. Acceptance outcome

- A–Z: [`EXECUTABLE_CLOSURE_BACKLOG.md`](./EXECUTABLE_CLOSURE_BACKLOG.md) §8 / [`CLOSURE_MATRIX.md`](./CLOSURE_MATRIX.md) §6a — **0 / 26 complete**
- IDP-A..L: backlog §2 / matrix §6b — **0 / 12 complete**
- K01–K20: backlog §9 / matrix §6c (Account #66 evidence gate) — **0 / 20 hosted PASS**

## 5. Deployments observed

| Repo | SHA | ci run | Deploy run | Result | Smoke |
|---|---|---|---|---|---|
| kiorly-marketplace | `44b96657` | 49280130621 | skipped | tip CI **FAILURE** (`siteCfg`) | FINAL-GAP-01 **IN_PROGRESS** |
| kiorly-marketplace (prior) | `ca526a30` | 49241204670 | 49245085024 | SUCCESS | last tip-`DEPLOYED_TEST` |
| kiorly-account | `2ad7f5ca` | 49279619200 | 49280968270 | SUCCESS | tip-`DEPLOYED_TEST` (cutover OFF) |
| kiorly-clinic | `df24cc24` | — | 49279950391 (Deploy to AWS) | SUCCESS | tip-`DEPLOYED_TEST` |

## 6. Founder decisions

See [`FOUNDER_ACTION_REGISTER_2026-12-14.md`](./FOUNDER_ACTION_REGISTER_2026-12-14.md). Only genuine external approvals; engineering gaps stay in §7 / Wave 4 residual report. FA-10 updated: Account #64 **MERGED as packaging** (cutover OFF) — not a live cutover approval.

## 7. Remaining engineering gaps

1. **FINAL-GAP-01** — marketplace tip CI `siteCfg` duplicate identifier (blocks tip Deploy).
2. Marketplace A–O harness (`control-center-ao.ts`) still uses pre-directive names and lacks P–Z suites (CLOSE-037 follow-up).
3. Integrated journeys B/P/Q/U/X/Z have no end-to-end test; R/S/V/W depth still incomplete vs canonical acceptance.
4. IDP-B..L need isolated provider acceptance evidence (packaging alone ≠ PASS).
5. CLOSE-009/010 / CLOSE-038..047 titles remain `UNSPECIFIED_IN_REPO` — recovered notes only; do not invent titles.

## 8. Data-safety statement

No seed, migration or deploy step in this programme may delete tenant data or S3 uploads (Dr Ahmed Shall Group pilot). Record any schema / seed / storage change per merged PR here. Additive migrations only on WS1–WS5 merges observed this refresh.
