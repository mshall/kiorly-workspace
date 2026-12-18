# Wave 42 — S06 PHARMACY AND HARDWARE (W290, 19 Dec 2026)

**Result: 0 rows advanced; 51 rows remain `NOT_STARTED`; the 24 already-`MERGED` rows are untouched.**
Section status stays `RUNNING` (24/75 `MERGED`). No row is `RUNNING`, `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`; no flag, deploy, hosted call, device or real data was touched; `deployedBuild` stays `""`.

## Scope and method

Re-read all 51 `NOT_STARTED` S06 rows' `requirement` and `acceptanceAssertion` in `_docs/closure-32/CLOSURE32_MANIFEST.json` and the prior S06 adjudication (thirty-fifth pass, W256, 18 Dec 2026, workspace `ec32aa9f`, `CLOSURE32_STATUS.md` §"Thirty-fifth evidence pass — S06"). Then hunted merged evidence newer than that pass, plus existing cross-repo hardware candidates, and advanced a row only where the acceptance assertion is genuinely met by merged in-tree artifacts/tests. Per the parallel constraint this worker edited no shared closure32 file; only this report and `wave42-s06.json` were added on `swarm/closure32-s06-wave42`.

## Sources examined (read-only)

| Repo | Snapshot read | Relation to prior S06 pass (`ec32aa9f`, 18 Dec 15:16 +0100) |
|---|---|---|
| `mshall/kiorly-workspace` (this worktree) | `302baa1c3bae814cd0d9474d0a58875c2932a743` (`origin/main`; base) | `git diff --name-only ec32aa9f..302baa1c` = 39 files, all under `_docs/**` except `platform/test/closure32-acceptance-scorecard.test.ts`; no `platform/` product code or S06 artifact changed. |
| `mshall/kiorly-pharmacy` | remote main `9dbad573d484971d363f41c0bc56ac825cd9be2b` (unchanged) | Prior pass read the same sha. `gh api compare df7be42...9dbad573` = only `AGENTS.md`, `Docs/OVERVIEW.md`, `README.md` (+1/-1 each), so code/tests are identical to `df7be42` and the recorded green CI push run **50191191266** at `9dbad573` (job 154788671570 API unit 638/637 pass/1 skipped, API e2e 663/663, web node 173/173; job 154788671552 Playwright 31+18+2; job 154788671155 web bundle) still describes the tree. A newer `Deploy to kx-test` workflow_run 50193055509 succeeded at the same sha; that is a workflow result, not hosted verification. No new pharmacy commit exists after `9dbad573` (`gh api repos/mshall/kiorly-pharmacy/commits`). |
| `mshall/kiorly-marketplace` | `origin/main` `e6616794e393ca5ff666e30e4f237ce9f2b4a5b6` | New first-parent merges after the prior pass include #375 `fec4dbd2` (provider domains), #362 `0061f889` (business calendar), #354 `2f74e3df` (patient app/growth view), #355 `8ada23d1` (navigation/Coming Soon), #360 `70fbe86d` (provider follow-up scheduler), #377 `1d38099e` (launch-gate registry), #364 `903ace4d` (commercial lifecycle), #365 `d3167503` (universal links/intents/notification policy), #376 `d05c24aa` (logos), #378 `e6616794` (migration prefix). `git diff --name-only 42dbdee3..e6616794` = 248 paths; none is a pharmacy/POS/hardware device/receipt/inventory file. Grep of the diff for printer/firmware/barcode/scanner/cash drawer/thermal/58mm/80mm/weighted-average/landed-cost/consignment/bonus/rebate finds only regenerated OpenAPI/`schema.d.ts` device-category enum lines from the pre-existing qualification module. |
| `mshall/kiorly-clinic` | `origin/main` `17cae6f79d5dd5a48b86bfdcfc3513668996c129` | Commits after `f98d3103` are docs/handoff only (`740a0d61`, `17cae6f7`); commits after the prior S06 pass also include favicon `8fc03a17`, infra `13a4dd40`/`c307b551`, and docs. No pharmacy/POS/hardware code changed. |
| Decisions register | `_docs/closure-32/decisions/CLOSURE32_OPEN_DECISIONS_2026-12-17.md` (commit `040dfa87`, 18 Dec 18:22 +0100, after the prior pass) | D-10 and D-11 are newly recorded `APPROVED 2026-12-18 (founder, Action Items)`. These are approvals of scope / costing-method choice only; the register rows themselves say the rows remain MISSING and the ledger (§50, `040dfa87`) records "approvals change no manifest row". No matrix, registry, costing implementation or test accompanies either approval. |
| Pre-existing cross-repo hardware candidates | Clinic `apps/api/src/ops-depth/pos-device-picker.core.ts`, `terminal-dispatch-guard.core.ts`, `terminal-retry-guard.core.ts`, `pharmacy-dispense.core.ts` + node/integration tests (last touched 14–15 Dec, e.g. `d99d0e54`, `d841a13e`); marketplace `apps/api/src/qualification/qualification-core.ts` + `qualification.dto.ts`/service/schema/tests (last touched 14 Dec `ca526a30`); workspace `platform/engines/thermal-width.ts` (unchanged) | None is new since the prior pass and none is wired into the pharmacy product. See below for why none meets an S06 acceptance assertion. |

Recorded CI cited above is from GitHub API reads; no sibling test was executed here. The only tests run in this worktree were the closure32 integrity test and `git diff --check` (below).

## What is new since the prior S06 pass, and why it does not meet an assertion

1. **Pharmacy main is unchanged.** `9dbad573` equals the sha the prior pass read; no new pharmacy commit/PR after #46. Every POS, offline, inventory, costing, report and hardware gap adjudicated by W256 therefore stands verbatim. No pharmacy source or test file changed.
2. **Workspace change is test-only.** `platform/test/closure32-acceptance-scorecard.test.ts` was edited for the wave-40 scorecard; it does not implement any S06 requirement. The prior-pass-unaware changes in `platform/` product code: none.
3. **Marketplace new merges are unrelated to pharmacy/hardware.** #375 provider domains, #362 business calendar, #354/#355/#365 passport app surfaces, #360 follow-up scheduler, #364 commercial plan/offer lifecycle, #377 launch gates and #376/#378 brand/migration fixes touch no pharmacy POS, inventory, receipt, printer, device registry or offline code. The only "firmware/device" hits in the diff are generated API schema lines for the pre-existing generic qualification endpoint.
4. **Clinic new commits are docs/infra/brand only.** No pharmacy/POS/hardware code was added or changed after the prior pass; `f98d3103`/`740a0d61`/`17cae6f7` are handoff docs.
5. **D-10 and D-11 approvals are decisions, not artifacts.** D-10 approves pharmacy pilot POS hardware scope and the compatibility matrix in principle; D-11 chooses an inventory valuation/costing direction. The register's rows still describe S06-R052–R073 as MISSING and R022/R023/R025/R032/R033/R035 as unbuilt; no matrix, adopter/registry, landed-cost/weighted-average/bonus/consignment/rebate code or tests exist in pharmacy, and the ledger records that the 29 approvals change no manifest row. Thus no row is advanced on an approval alone (same standard the S14 pass applied to D-24/D-25/D-26).
6. **Pre-existing cross-repo candidates do not close pharmacy rows.**
   - Clinic `pos-device-picker.core.ts` is a pure Clinic POS device state core (health states `CONNECTED/PAIRED/REMEMBERED/OFFLINE/BUSY/INCOMPATIBLE/SIMULATED`, dispatch/reprint guards) with node tests; it has no pharmacy UI, no compatibility registry keyed on OS/driver/SDK/firmware, no discovery picker, no adapter/bridge and is not imported by pharmacy. It is not a device compatibility matrix or a pharmacy print picker.
   - Clinic `terminal-retry-guard.core.ts` models `PENDING/UNKNOWN` terminal outcomes requiring inquiry by original reference, but it is a pure Clinic core (not pharmacy `sales.service.ts`), not a persisted pharmacy pending-payment sale, and predates the prior pass.
   - Clinic `pharmacy-dispense.core.ts` does FEFO among non-recalled lots and partial dispense, but is a pure Clinic core, not the pharmacy POS, adds no expiry/TTL reservation or FEFO override record, and predates the prior pass.
   - Marketplace `qualification-core.ts`/`DeviceModel` exposes generic device qualification levels `FIXTURE/REAL_DEVICE/CERTIFIED` (+`UNVERIFIED`) and device rows keyed on manufacturer/model/firmware only; no OS/driver/SDK dimensions, no supported/unsupported compatibility lookup, no pharmacy support records and no pharmacy hardware UI. It is a generic qualification registry for all products, last changed 14 Dec, and does not meet R052–R057/R069's pharmacy-device assertions.
   - Workspace `platform/engines/thermal-width.ts` only counts columns for 80mm/58mm text; pharmacy receipts still render 80mm/A4 HTML with no 58mm option, no printable-width receipt fixture and no hardware/RTL print verification (R070/R071).

## Closest-new-artifact summary (still not met)

| Rows | New/changed artifact checked | Why still `NOT_STARTED` |
|---|---|---|
| S06-R052–R073 (hardware set) | D-10 approval (`040dfa87`); Marketplace qualification diff/schema; Clinic `pos-device-picker`/`terminal-*` (pre-existing) | Decision only; no pharmacy compatibility registry/dimensions, adapters, bridge, discovery picker, branch defaults, reconnect, test print, connection check, diagnostics, fallback, evidence labels, 58mm/RTL print or unplug/terminal-uncertainty flows built or tested. |
| S06-R022, R023, R025, R032, R033, R035 | D-11 approval (`040dfa87`) | Approval of costing method/scope only; pharmacy still lot-actual `StockLot.unitCost`, no bonus/consignment/landed/weighted-average/rebate ledger, dead-stock threshold or drill-down. |
| S06-R075 | Clinic/marketplace calendar work (unrelated) | Pharmacy dashboard Cairo fixture still current-day only; no DST-transition fixture or old/new agreement across DST. |
| All other 41 rows | No new merged artifact | Prior W256 gaps stand (JSON carries one line per row). |

## Negatives (51 `NOT_STARTED` rows)

Every remaining `NOT_STARTED` row is listed in `wave42-s06.json` with a one-line gap; no already-`MERGED` row is listed. ID set (count 51, verified programmatically against the manifest): R002, R004, R007, R008, R012, R013, R015, R018, R020, R022, R023, R024, R025, R027, R029, R030, R032, R033, R034, R035, R037, R040, R042, R045, R046, R049, R050, R051, R052–R073, R075.

## Verification

- `node --test platform/test/closure32-manifest-integrity.test.ts` in this worktree — **4 pass / 0 fail**.
- `git diff --check` — clean.
- JSON cross-check: `section=S06`, `worker=W290`, `sectionTitle=PHARMACY AND HARDWARE`, `advances=[]`, `negatives.length=51`, exact ID match to the manifest's 51 S06 `NOT_STARTED` rows, no duplicates, no `MERGED` IDs, no empty gaps, valid JSON.
- Manifest untouched (`CLOSURE32_MANIFEST.json` unchanged from base `302baa1c`); only this file and `wave42-s06.json` were added and committed on `swarm/closure32-s06-wave42`.
- No hosted/deployed verification was performed; no sibling tests were executed here; no device, PSP, flag or real data was touched; no shared closure32 file was edited.
