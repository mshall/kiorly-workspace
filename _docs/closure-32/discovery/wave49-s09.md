# S09 — RADIOLOGY AND COST — wave 49 evidence (W355)

- **Section:** S09 `RADIOLOGY AND COST` (`_docs/closure-32/CLOSURE32_MANIFEST.json`, 44 rows; **23 already `MERGED`** at the start of this pass; **21 `NOT_STARTED`**; manifest section status `RUNNING` left untouched).
- **Worker / worktree / branch:** W355 (zero-history) · `deepseek-round180b-s09` · `swarm/closure32-s09-wave49` · base `origin/main` `2c6734a497111a7e3b1520351413e74117f299a5` (workspace, `docs(closure32): wave 45 — S22 re-evaluation after D-50/D-45-46/D-47 (0 advances, 33 negatives)`).
- **Evaluated:** 19 Dec 2026 (Asia/Dubai), after the merged founder-directive and radiology CI commits listed below.
- **Result:** **0 advances · 21 negatives · 21/21 remaining `NOT_STARTED` rows covered.** No `RUNNING`; no `DEPLOYED_TEST` / `VERIFIED_TEST` / `ACCEPTED`; `advances` is `[]` (so no `deployedBuild`, `sha`, `pr` or `testIds` is claimed). Manifest counts are unchanged: `MERGED` 368 / `NOT_STARTED` 1,733 overall; **S09 `MERGED` 23 / `NOT_STARTED` 21**.
- **Scope:** only two new files were written: this report and `_docs/closure-32/discovery/wave49-s09.json`. No shared closure32 file was edited (no manifest, manifest fragment, status, scorecard, snapshot, ledger, register, addendum or handoff). No Clinic, Marketplace, Radiology or workspace source file was edited; the sibling clones were read **read-only** (`git show origin/main:<path>`, `git log`, `git grep`, `git ls-tree`, `git diff`, `git ls-remote`). Nothing was pushed, merged or opened as a PR.

## 1. New evidence inspected since the last S09 pass

The prior S09 pass (thirty-fourth evidence pass) evaluated the radiology tree identical to `0d91719fe7982b5779519437e26b378f58c866c6` at main `5be89e08ea96a3c1053814be1802572511bfe212` (recorded green CI run 50191164517).

| Repo | Main / commit inspected | Changes since prior S09 pass | S09 relevance |
|---|---|---|---|
| Radiology (`mshall/kiorly-radiology`) | `origin/main` `80e75c75780c0b52e30b4cd46b5884b190260480` (`git ls-remote origin refs/heads/main` matches) | Only **#40** `80e75c7` `ci: class B, do not cancel in-flight main CI (V9)` (`.github/workflows/ci.yml` +2/-1) and **#39** `5be89e08` docs link text (`AGENTS.md` +1/-1). `git diff --stat 0d91719..origin/main` = `ci.yml` + `AGENTS.md` only. | **No product code, migration, UI or test change.** The radiology code/tests tree at `origin/main` is identical to the prior pass's tested tree, so every prior per-row gap stands unchanged. |
| Clinic (`mshall/kiorly-clinic`) | `origin/main` `cca337fabb2f3b35fe4de173acba8c449f0c842f` (assignment named `c4b82b025e7dba570e0c6abbb62628a1e521a5e0`; commits after it are `[skip ci]` handoff docs) | New feature merges: D-50 `3174e0fe`, D-45/D-46 `f3f934d1`, D-47 `f02b8377`, D-48 `89799128`, D-51 `75a0f5d5`, D-52 `de2bf4df`, D-53 `87823f9d`; earlier #336 provider-site TLS/edge cost sheet `c307b551`, #332 plan catalogue `1e213651`. | None touches radiology workflow, radiology UI or radiology cost reporting. Clinic `radiology-referrals.*` (30 Nov 2026) predates this pass and is Clinic-side referral issuance, not the radiology product's external-referral record. Clinic atomic storage quota (`938e1266`, 17 Dec) is Clinic file quota (avatar/photo/expense/invoice/import), not radiology imaging quota. Clinic CM09 retention controller states disposal is disabled. |
| Marketplace (`mshall/kiorly-marketplace`) | `origin/main` `31b3c9e647ee017000dca5c50b33f1569af190ed` | New commits include D-34 `d146f351`, D-37 `d8a18fdb`, D-65 `6012d2e3`, D-71 `047873bc`, D-72 `68685317`, D-73 `31b3c9e6`; V5-E entitlements `5c1e0b0d`/`00d74dd8`, V6-B `fd0635de`, V6-C `4994ade7`, billing D-61/D-62 and V7-* features. | None adds radiology cost/quota/tier code: `git grep` over `origin/main` finds no `costPerStudy`/`cost_per_study`, `storageQuota`/`imagingQuota`, `lifecycleTier`/`archiveTier`/`storageTier`, `egress`, management/retrieval cost or radiology cost category. `control-center-cost-lines.ts` categories (`CLOUD_HOSTING`, `CLOUD_DATA`, `PSP_FEES`, `MESSAGING_COMMS`, `THIRD_PARTY_SERVICES`, `SUPPORT_TOOLING`, `SOFTWARE_LICENCES`, `OTHER_VARIABLE`, `ACQUISITION_PAID`, `ACQUISITION_OTHER`) are Kiorly management-accounting inputs, not radiology cost reporting. D-65 defines active-usage metrics (6 verticals, 7/30/90-day windows) — counting, not cost or quota. Marketplace `apps/api/src/imaging/*` was last touched 2026-12-16 (`bc4d7815`), before the prior S09 pass. |
| Workspace (`mshall/kiorly-workspace`) | `origin/main` `2c6734a497111a7e3b1520351413e74117f299a5` | New code commits only the naming scanner (`ca732897`, `c0d76b5e`); other changes are closure docs, scores and the founder-directive backlog `0c05a35d`. | The directive backlog maps S09 to **D-65 only**, classified `POLICY_DIRECTION` with unlock verdict **“NO — policy/planning direction only; no code authorised”**; D-65's candidate rows are S24/S31 rows. `CLOSURE32_OPEN_DECISIONS_2026-12-17.md` records **D-92** (radiology duplicate-identifier semantics) as **APPROVED 2026-12-18 (founder, Action Items)** — a decision only; no radiology code, migration or test implements it. |

**Evidence method.** Radiology sources and tests were read at `origin/main` via `git show`/`git grep`; the recorded green CI run 50191164517 at `5be89e08` is the same code/tests tree as `origin/main` (only docs and CI config differ). Clinic/Marketplace/workspace commits were checked read-only by log, stat and grep. No sibling suite was executed in this worktree; only the workspace manifest-integrity test and `git diff --check` ran here.

## 2. Adjudication — why no remaining S09 row reaches its acceptance assertion

Because the radiology product tree is unchanged from the prior pass's tested tree, all 21 prior per-row gaps remain. The new Clinic/Marketplace/workspace commits were checked and none implements any of: radiology department context shown in the UI (R001); an expected-vs-received missing-series rule/flag/hold (R010); a persisted remote-reading assignment (R013); an external-referral destination/status/unavailable state (R016); a late-study rule and test (R019); per-facility accession uniqueness or duplicate-identifier test (R020 — D-92 approval only); a degraded-viewer screen test (R021); archive-tier retrieval request status/time (R023); management, storage, archive-retrieval, egress or external-PACS cost categories (R025, R027–R030); lifecycle tiers (R032); executed retention/disposal (R033 — Clinic CM09 still disables disposal; radiology `automaticDeletion:false`); a radiology imaging quota with usage vs limit/source/period (R037); cost per study (R039); a modelled/denied/audited cost-savings deletion attempt (R040); a high-volume single-branch simulation with counts, latency, cost and oracle (R041); a cost-spike alert reconciled to a fixture oracle (R042); or finite-limit/metered imaging copy plus human review (R044).

Also checked and excluded as irrelevant to S09: Clinic D-50/D-45/D-46/D-47/D-48/D-51/D-52/D-53 (auth scope, record-share, support masking, exports, MFA, capability matrix); Marketplace D-34/D-37/D-65/D-71/D-72/D-73 (flags, active-usage definitions, customer health, support taxonomy/workload), V5-E/V6-B/V6-C/V7-* and D-61/D-62 billing (provider sites, domains, organizer, family hub, expenses, growth metrics, billing kernels); workspace naming scanner and founder-directive backlog.

## 3. Negatives — all 21 remaining S09 rows stay `NOT_STARTED`

Full one-line gaps are in `_docs/closure-32/discovery/wave49-s09.json`. Summary:

| Row | Closest merged artefact / why the acceptance is not met |
|---|---|
| S09-R001 | Department context persisted and authorisation-tested, but staff UI shows only `me.org.name` (`ris-ui.js:46`); `examDetail`/lists return no department field; no UI rendering/test. |
| S09-R010 | `study_refs` reports received `seriesCount`/`instance_count`; no expected-vs-received rule, no missing-series flag/hold and no short-series test; links `IMAGES_RECEIVED` on accession+patient match. |
| S09-R013 | Only non-persisting `readingAssignmentProposal`/`proposeReaders`; no assignment record (reader/time/report), no persisting route; `radiology.teleradiology` launch-locked OFF/PLANNED. |
| S09-R016 | Inbound `EXTERNAL_PAPER` stored `UNVERIFIED_EXTERNAL` plus manual confirm/announced Clinic referral; `ReferralDocument` has no destination, outbound status lifecycle or explicit unavailable state for unsupported integrations. |
| S09-R019 | No late-arrival rule/flag, clock assertion or test showing a late study is accepted/flagged without duplicate/lost records; archive/outage tests are not late-study tests. |
| S09-R020 | `apps/api/migrations/001_init.sql:76` keeps `exams.accession` globally unique; no two-facility same-identifier test; D-92 approved as decision only, no implementation/migration. |
| S09-R021 | Backend fails closed (`viewerLaunch` `VIEWER_NOT_CONFIGURED`, HTTP 409) and UI catches into toast/status; no test opens the study screen with the DICOM viewer unavailable asserting degraded error state with metadata accessible. |
| S09-R023 | No lifecycle archive tier (R032) and no archive-tier retrieval request/status/time distinct from general viewer/proxy; managed-archive/outage recovery do not record retrieval-request pending/failure. |
| S09-R025 | Only `readingFeeMinor`/`equipmentCostMinor`/`downtimeCostPerHourMinor` and consumable cost; no management-cost category, rate, computation or report with source/period. |
| S09-R027 | Managed archive stores objects in S3-compatible storage; no storage-cost metering/rate/category/report; other repos' cost sheets are not radiology cost reporting. |
| S09-R028 | Archive retrieval (viewer proxy/WADO) exists without metering; no archive-retrieval cost category/rate/report. |
| S09-R029 | No egress tracking/rate/category/report in radiology; other repo billing/provider-site cost work adds none. |
| S09-R030 | PACS connections exist; no external-PACS cost category/rate/report; cost inputs carry no external-PACS key. |
| S09-R032 | No lifecycle/storage tier code or config (`archive_tier`/`lifecycleTier`/`storageTier` absent); no tier assignable/persisted/displayed/reported. |
| S09-R033 | `retention_rules` evaluated into `erasurePlanFor`/`retentionReview`; `automaticDeletion:false`, disposal never executes, holds win; Clinic legal-hold/disposal changes are Clinic-side. |
| S09-R037 | No radiology imaging quota/plan limit with usage vs limit/source/period; only Google Drive `QUOTA_EXCEEDED` retry; Clinic atomic quota covers Clinic files. |
| S09-R039 | FI profitability shows per-exam-code group totals and partial direct cost; no cost-per-study metric/display = total cost ÷ counted studies with definition/period. |
| S09-R040 | No study/report delete route (only `DELETE /v1/integrations/secrets/:name`); no modelled/denied/audited attempt to delete protected/held study data for cost savings. |
| S09-R041 | No seeded high-volume single-branch simulation with counts/latency/cost and independent oracle; `business-simulation` reconciles revenue only; new workload metrics unrelated. |
| S09-R042 | `fiSimulate` accepts `SUPPLIER_COST` and recomputes margin, `fi_thresholds` detectors exist; no seeded cost-spike simulation raises a configured alert/flag and reconciles to a fixture oracle. |
| S09-R044 | No "unlimited" text found in radiology, but copy states no finite imaging storage limits or metered terms and no human content/pricing review record exists; S29 SE-08 freeze is not product copy/review. |

## 4. Verification and scope

- `node --test platform/test/closure32-manifest-integrity.test.ts` → **4 pass / 0 fail**.
- `git diff --check` → clean.
- JSON self-check: `advances` = `[]`; `negatives` = 21 entries whose ids are exactly the 21 S09 rows whose manifest `result` is `NOT_STARTED` (S09-R001, R010, R013, R016, R019, R020, R021, R023, R025, R027, R028, R029, R030, R032, R033, R037, R039, R040, R041, R042, R044), no missing, no extra, no duplicates; the 23 already-`MERGED` rows are not listed.
- Only the two new files were created and committed on `swarm/closure32-s09-wave49` (`docs(closure32): wave49 evidence — S09`). No shared closure32 file, manifest row, count, acceptance snapshot, scorecard, ledger, register, founder report or handoff was edited; manifest still records S09 `MERGED` 23 / `NOT_STARTED` 21 and overall 368/1,733.
- No sibling-repo suite was executed here; the prior recorded CI run 50191164517 covers the same radiology code/tests tree as `origin/main` `80e75c75` (only docs/CI config differ). No hosted TEST/pilot/production read or write was performed; no row is `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`.

## 5. Residual priorities (next actions)

1. **R001 / R021:** show persisted department context in the radiology staff UI and add a degraded-viewer study-screen test while metadata stays readable.
2. **R010 / R019 / R020 / R023:** expected-vs-received series completeness rule + flag/hold + test; late-arrival rule/flag/clock test; implement D-92 accession-uniqueness semantics with a two-facility duplicate-identifier test; archive-tier retrieval request state/time/pending/failure.
3. **R013 / R016:** persisted remote-reading assignment (reader, time, report) accessible from another authorised session; external-referral destination, outbound lifecycle/status and explicit unavailable state.
4. **R025 / R027–R030 / R032 / R033 / R037 / R039–R042 / R044:** the six radiology cost categories with source/period, lifecycle tier, executed retention/disposal, imaging quota usage vs limit, cost per study, cost-savings deletion denial + audit, high-volume branch simulation with counts/latency/cost/oracle, cost-spike alert simulation, and a human pricing-copy review with finite-limit/metered terms.
