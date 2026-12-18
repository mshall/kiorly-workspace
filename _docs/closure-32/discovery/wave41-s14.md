# Wave 41 — S14 KIORLY PAY, SUBSCRIPTIONS AND TOP-UP (W283, 18 Dec 2026)

**Result: 0 rows advanced; 69 rows remain `NOT_STARTED`; the 19 already-`MERGED` rows are untouched.**
Section status stays `RUNNING` (19/88 `MERGED`). No row is `RUNNING`, `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`; no flag, deploy, hosted call or real PSP call was made; `deployedBuild` stays `""`.

## Scope and method

Re-read all 69 `NOT_STARTED` S14 rows' `requirement` and `acceptanceAssertion` in `_docs/closure-32/CLOSURE32_MANIFEST.json` and the prior adjudication (thirtieth evidence pass, W241, `CLOSURE32_STATUS.md` §"Thirtieth evidence pass — S14", introduced at workspace `112183e1`). Then hunted only **new merged evidence since that pass** and advanced a row only if a new merged, in-tree artifact genuinely satisfied its acceptance assertion. Per the parallel constraint this worker edited no shared closure32 file; only this report and `wave41-s14.json` were added.

## Sources examined (read-only)

| Repo | Snapshot read | Relation to prior S14 pass |
|---|---|---|
| `mshall/kiorly-workspace` (this worktree) | `d87396fd414fb19f4557426c9d827633cd5fc304` (`origin/main`) | `git diff 112183e1..d87396fd` changes only docs/ledger/decisions/report/scorecard-test, other sections' wave39/40 discovery files, and the acceptance-scorecard test. No new `platform/` code or pay artifact. |
| `mshall/kiorly-marketplace` | `origin/main` `e6616794e393ca5ff666e30e4f237ce9f2b4a5b6` | Prior pass read `223e7b68`. New first-parent merges include #354 `2f74e3df` (passport-v3-g5), #355 `8ada23d1` (passport-v3-g2), #360 `70fbe86d` (provider follow-up scheduler), #361 `c22ff97e` (Provider Intelligence billing/registry), #362 `0061f889` (unified business calendar), #364 `903ace4d` (R11-14..17 commercial management lifecycle), #365 `d3167503` (passport-v3-g4), #375 `fec4dbd2` (provider domains), #377 `1d38099e`/`a8ad0d5d` (launch-gate registry), #378 `e6616794` (migration prefix fix), plus CMS/exports/CRM/ABAC/synthetic/seed commits. |
| `mshall/kiorly-clinic` | `origin/main` `f98d3103638fa0bd0c9f1772456aad478ee912d9` | Prior pass read `9a48d8b6`. New code since: PR #332 `1e213651` (signed plan catalogue doors + billing read-snapshot completeness), #338 infra, #340 favicons, #336/#337 provider-site infra, #339 docs, plus docs/handoff commits (includes `3ffea910`). No subscription/credits/billing-platform source changed. |
| `mshall/kiorly-pay-contract` | no local clone in this worker; prior-pass snapshot `050dca2c` recorded in `CLOSURE32_STATUS.md` | No new commit reported by the lead or the workspace ledger; the marketplace pay tree is byte-identical to the prior recorded-green snapshot. |

Recorded CI evidence from the prior pass remains the only executed-test record for the Pay code: marketplace PR #351 `5a01c2c5` with green `ci` main run 50243330400; pay-contract `050dca2c` run 49001398125; clinic PR #317 `bee12e70` run 50147894065. No sibling test was executed here. The new marketplace/clinic commits cited below were read with `git show`/`git show <sha>:<path>` and not re-run.

## What changed since the thirtieth pass, and why it does not meet an S14 acceptance assertion

1. **Marketplace Pay tree is unchanged.** `git diff --stat 223e7b68..e6616794 -- apps/api/src/pay` is empty (also empty from `5a01c2c5`). No pay ledger, pay service, webhook inbox, reconciliation, payout, dispute, refund, PSP vendor or pay test file changed. So every gap that depended on the Pay code (R001, R008, R009, R011–R014, R018, R023, R027, R030, R032/R033, R036/R037/R040, R042/R043, R068–R088, etc.) is unchanged.
2. **Marketplace #364 `903ace4d` — Commercial Management lifecycle.** This is a Business/Control Center **plan, price-proposal and offer catalogue** lifecycle over `site-plans`/`plan-price-proposals`/`offers` (create, edit, clone, version, configureEntitlements, validate, simulate, approve, schedule, activate, hide, pauseNewSales, resume, retire, archive, restore; offer draft/validate/simulate/approve/schedule/activate/pause/expire). It is not subscription billing:
   - `control-center-commercial-lifecycle.ts` marks every vertical's `subscriptionMutation` as `RESIDUAL`, and `lifecycleCatalogue().pauseDoesNotInterruptSubscribers = true`: `clinicPausePatch('hide'|'pauseNewSales'|'retire'|'archive')` returns `{ isPublic: false }` to stop **new** plan sales while existing subscribers keep their PlanPrice version.
   - `apps/api/src/ops/control-center-commercial-lifecycle.unit.spec.ts` asserts "pause does not interrupt subscribers"; `apps/api/test/control-center-r11-commercial-lifecycle.int.spec.ts` "pause Clinic new sales sets isPublic false and does not touch subscription rows; checkout ignores client amount" asserts the opposite of a subscription pause/merchant offboarding.
   - There is no ledger entry, credit-balance adjustment, subscription schedule, charge suppression, refund/settlement of outstanding funds, provider/PSP adapter change, or replay oracle in this PR.
   - Therefore **R057** (subscription pause/resume), **R056** (subscriber plan switch with credit balance and ledger entries), **R035** (merchant suspension/offboarding with funds settlement/refund/audit), **R018**, **R033**, **R040**, **R060** and the replay rows are **not** advanced; R035/R056/R057 now have this PR as their closest new artifact (see JSON gaps).
   - `evaluateEligibility` is deterministic offer-eligibility for new subscriptions (`appliesTo: 'NEW_SUBSCRIPTIONS'`, caps `RESIDUAL`) — not top-up eligibility (R048), not recurring opt-in (R044).
3. **Marketplace #361 `c22ff97e` + Clinic #332 `1e213651` — billing read contracts / read-snapshot completeness.** These add `sourceComplete`/`paginationComplete`/`historyIncluded`/`sourceFreshness`/`snapshotVersion`/`history` to the **Clinic subscription billing read projection** consumed by Control Center (`Docs/BILLING_READ_CONTRACTS.md`, `apps/api/src/ops/product-billing-projection.client.ts`, clinic `apps/api/src/marketplace/billing-projection.core.ts/.service.ts` + node test). This is a read-only MRR/subscription-fact snapshot for Product/Provider 360 analytics, explicitly not a payment record and not a ledger. It does not track authorised/captured/settled amounts on payments (R036/R037/R040), does not produce merchant statements with opening/closing balances (R033), and does not exercise a delayed payment balance update (R072). New test assertions cover complete vs truncated reads and terminal subscription history only.
4. **Clinic #332 `1e213651` plan doors.** `plans.service.ts`, `kiorly-admin-plans.controller.ts` and its integration test add signed admin plan create/clone/entitlements writes for the Control Center catalogue (plus the import fix in PR #333 `ffd00755`). These are plan-catalogue writes, not subscriber plan switch/proration/pause (R056/R057/R058) and not top-up (R047–R049).
5. **Other new marketplace merges are unrelated to Pay:** passport-v3-g2/g4/g5 (`2f74e3df`, `8ada23d1`, `d3167503`) are mobile navigation/universal links/intents/notification policy and patient-app growth view; #360 `70fbe86d` is the provider follow-up scheduler; #362 `0061f889` is a business-calendar read model; #375 `fec4dbd2` is the provider-domains host registry/resolver; #377 launch-gate registry is flag gate metadata; CMS/exports/CRM/ABAC/seed commits likewise. None adds a PSP adapter, top-up, subscription lifecycle, pay test/oracle, or reviewer approval.
6. **Workspace founder approvals (29 of 92, 18 Dec 2026).** The open-decisions register now records D-01…D-13, D-16…D-19, D-21…D-27, D-29, D-84, D-90–D-92 as `APPROVED` (founder, Action Items); **D-89 is still `OPEN`** (`_docs/closure-32/decisions/CLOSURE32_OPEN_DECISIONS_2026-12-17.md`). For S14 the only adjacent approvals are D-24 (approve Kiorly co-branding of provider/patient invoices and the provider legal-identity block), D-25 (obtain qualified-reviewer sign-off on seller identity and local invoice requirements) and D-26 (invoice VOID status / owner void total), plus D-27 (`kiorly.pay_deposits` flag decision) and D-22 (revenue-recognition policy).
   - D-24/D-26 are product/finance decisions, not qualified-reviewer sign-off evidence; D-25's approval records only the decision to **obtain** qualified-reviewer sign-off (no reviewer, dated sign-off, or evidence is recorded); D-89's consolidated reviewer decision register for S14-R049/R063–R067 remains OPEN and Gate D remains open. Therefore **R066** (and R063/R064/R065/R067) stay `NOT_STARTED`; R049's H-25 top-up price+tax is untouched.
   - D-27 approves a flag-inventory decision (`kiorly.pay_deposits`); it is not an S14 row artifact and changes no Pay code or live-claim guard (R010/R009 remain gaps).
7. **No NearPay/SoftPOS or top-up code appeared.** `git grep` at marketplace `e6616794` and clinic `origin/main` finds 0 `nearpay`/`softpos` matches in source; clinic has 0 `top-up`/`topup` matches in credits/subscriptions/billing-platform/plans; marketplace `topup`/`top-up` matches are only negative guards in growth rewards/loyalty/corporate ("no top-up" in a wallet sense), not a customer credit top-up.

## Closest-new-artifact summary (still not met)

| Rows | New artifact checked | Why still `NOT_STARTED` |
|---|---|---|
| S14-R035, R056, R057 | marketplace #364 `903ace4d` commercial lifecycle + unit/int tests | Plan/offer catalogue pause/resume/retire/hide only; `subscriptionMutation` RESIDUAL; pause explicitly does not touch subscription rows; no merchant funds settlement/refund/audit, no subscriber switch/credit/ledger. |
| S14-R066 (and R049, R063–R065, R067) | workspace founder approvals D-24/D-25/D-26 (register §0.1, status column); D-89 still OPEN | Approvals are founder Action-Items decisions with no qualified-reviewer sign-off evidence or reviewer register; Gate D open; H-25 untouched. |
| S14-R018, R033, R036, R037, R040, R072 | marketplace #361 billing read contracts + clinic #332 billing-snapshot completeness | Subscription MRR read projection only (no ledger postings, no payment amount tracks, no opening/closing statement, no delayed-balance replay). |
| S14-R009, R010 | marketplace #377 launch-gate registry; D-27 flag approval | Flag gate metadata/flag decision, not PSP readiness states or a live-readiness-from-SDK claim guard. |
| All other 54 rows | no relevant new merged artifact | Prior thirtieth-pass gaps stand (JSON carries one line per row). |

## Negatives (69 `NOT_STARTED`)

Every remaining `NOT_STARTED` row is listed in `wave41-s14.json` with a one-line gap; no already-`MERGED` row is listed. ID set (count 69, verified programmatically against the manifest): R001–R006, R008–R018, R023, R027, R030, R033–R037, R040, R042–R044, R046–R049, R051, R053–R058, R060–R067, R068–R082, R083–R087, R088.

## Verification

- `node --test platform/test/closure32-manifest-integrity.test.ts` in this worktree — **4 pass / 0 fail** (manifest identity/prompt hash; 32 sections; unique well-formed rows; denominator unchanged).
- `git diff --check` — clean.
- JSON cross-check: `section=S14`, `worker=W283`, `sectionTitle=KIORLY PAY, SUBSCRIPTIONS AND TOP-UP`, `advances=0`, `negatives=69`, exact match to the manifest's 69 S14 `NOT_STARTED` IDs, no duplicates, no `MERGED` IDs, no empty gaps.
- Manifest untouched (`CLOSURE32_MANIFEST.json` unchanged from base `d87396fd`); only this file and `wave41-s14.json` were added and committed on `swarm/closure32-s14-wave41`.
- No hosted/deployed verification; no sibling tests executed here; no real PSP call; no flag change; no shared closure32 file edited.
