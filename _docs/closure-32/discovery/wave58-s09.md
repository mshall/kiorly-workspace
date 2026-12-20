# Wave 58 — S09 RADIOLOGY AND COST evidence report (W396, 20 Dec 2026)

- **Worker:** W396 (zero-history swarm worker, evidence wave 58)
- **Worktree / branch:** `/Users/shall/Documents/Peraonal/Work/_worktrees/kiorly-workspace/deepseek-round271-s09` · `swarm/closure32-s09-wave58` at base `origin/main` `e37b180959ec071bf454151516cfb74adc00207a` (workspace; `git rev-parse --show-toplevel` and `git branch --show-current` verified before any read/write)
- **Section:** `S09` — `RADIOLOGY AND COST` (21 `NOT_STARTED`, 23 `MERGED` of 44 rows; count re-verified from `_docs/closure-32/CLOSURE32_MANIFEST.json`; section status `RUNNING` left untouched)
- **Outcome:** **0 advances · 21 negatives.** `advances` is `[]`; no `sha`, `pr`, `testIds`, `deployedBuild` or `evidenceUri` is claimed for any row. All 21 remain `NOT_STARTED`.
- **Files written:** only `_docs/closure-32/discovery/wave58-s09.json` and this report. No manifest, status, scorecard, ledger, register, handoff, product, test or flag file was edited; nothing was pushed, merged or opened as a PR; sibling clones were read only (`git fetch origin main`, `git show`, `git log`, `git grep`, `git diff`, `git ls-remote`, `gh pr view`, `gh run list`).

## 1. Row set evaluated

The 21 manifest rows whose `result` is `NOT_STARTED` (the 23 already-`MERGED` rows are not re-listed):

`S09-R001`, `R010`, `R013`, `R016`, `R019`, `R020`, `R021`, `R023`, `R025`, `R027`, `R028`, `R029`, `R030`, `R032`, `R033`, `R037`, `R039`, `R040`, `R041`, `R042`, `R044`.

Each row's `requirement`, `acceptanceAssertion`, `reproduction`, `testIds`, `result` and `nextAction` were read from the manifest, together with the prior S09 pass (`_docs/closure-32/discovery/wave49-s09.md` / `.json`, W355) and the S09 baseline.

## 2. Tips inspected and delta since the wave-49 S09 pass

| Repo | `origin/main` inspected (fetched this pass) | What changed since the wave-49 S09 pass | S09 relevance |
|---|---|---|---|
| Radiology (`mshall/kiorly-radiology`) | `80e75c75780c0b52e30b4cd46b5884b190260480` | **Nothing new.** `git fetch origin main` matched the wave-49 tip; `gh pr list --state merged` latest is #40 `80e75c75` (CI class B) and #39 `5be89e08` (docs link only). Diff `0d91719f..origin/main` remains `.github/workflows/ci.yml` + `AGENTS.md` only. | Product code, migrations, UI and tests are the same tree as the recorded green run `50191164517` at `5be89e08`; **no radiology-suite change and no new merged radiology PR**. All prior per-row gaps stand. |
| Marketplace (`mshall/kiorly-marketplace`) | `c3cfe97e` (merge #429) | Merges after wave-49 tip `31b3c9e6`: #410 `02dc3ce3` **V6-I provider-site Radiology adapter (flags OFF)**, #408 V6-E Clinic, #411 V6-G Lab, #412 V6-L Nursing, #413 V6-F Pharmacy, #414 V6-H Dental, #415 MFA step-up modal, #418 boundaries, #419 CI, #421/#429 data-split and backfill, #422 alternative-factor flags, #433 naming fix, #438 ports train. | **Only #410 touches radiology.** V6-I is a provider-site booking adapter (service-only, no HTTP route, no UI, flags `PROVIDER_SITES_ENABLED` and launch-locked `radiology.passport_portal_v1` OFF); it adds no radiology cost, quota, tier, retention, missing-series, remote-reading, late-study or outbound-referral evidence. The other merges are other verticals, boundaries/ports/data-split refactors or auth/CI. Marketplace origin/main has no `costPerStudy`/`cost_per_study`, `storageQuota`/`imagingQuota`, `lifecycleTier`/`archiveTier`/`archive_tier`/`storageTier`, `retrievalCost`, `managementCost`, `externalPacs` or radiology egress terms. |
| Clinic (`mshall/kiorly-clinic`) | `ab846a39bb7de2a63da83d7983abafacbb817764` (mailbox docs tip; earlier `6562f5bb` in wave 51) | Non-doc commits after wave-49 tip `cca337fa`: **D-15 M1–M16 data-use matrix `f6e28791`**, D-55 export watermark `ef4ee67a`, LKG flag cache `10bfc278`, Passport sign-in `844550a4`, launch gates `f74f36e5`, demo/CI/import-path fixes. | None touches radiology workflow/UI or radiology cost, quota, tier or executed retention. D-15 is Clinic privacy compliance: every retention period is `PENDING_COUNSEL_DPO_APPROVAL`, `decideRetention` retains (`NO_APPROVED_PERIOD`, never deletes/anonymises) and legal hold wins — it executes no configured expiry action and no cost-savings-deletion denial+audit. |
| Workspace (`mshall/kiorly-workspace`) | `e37b1809` (unchanged after fetch) | After wave-49 base `2c6734a4`: closure ledger/waves/checkpoint docs, DS-1 separation-drill harness `9c8dd2b5` (G06–G13 specs + synthetic runner, **8 BLOCKED, 0 PASS**), DS-2 read-only readiness addenda `ec6701d7`–`ff0ccb6a`. | No product source and no S09 evidence. DS-1 drills are BLOCKED specs with no run; DS-2 addenda are read-only readiness docs. |

**Recorded CI (status metadata only, not re-run here):** Marketplace PR **#410** (`gh pr view`): `state MERGED`, `mergeCommit.oid 02dc3ce3d50bf100d9d927126a3eafde6dd93a88`, `mergedAt 2026-12-19T14:21:41Z`, title `feat(provider-sites): Radiology adapter V6-I (binding, staff checks, reservations, separate statuses, viewer handoff, sharing; flags OFF)`; PR head `ac5c230d38a2ab20b7a63024fd9bc8bd53662431` has all checks SUCCESS (`api`, `api-integration (1)`–`(8)`, web, patient mobile, security, SEO, etc.). Main `ci` run `50498313642` on the merge sha is `cancelled` (superseded), so no green main run is claimed; `git merge-base --is-ancestor 02dc3ce3 origin/main` is true. `gh` log access was not used for assertions: every test assertion below was read from merged test source via `git show 02dc3ce3:<path>` (or `origin/main:<path>` for radiology).

## 3. New merged artefact adjudicated — V6-I Radiology adapter (marketplace PR #410, `02dc3ce3`)

Files read at `02dc3ce3`: `Docs/PROVIDER_SITE_RADIOLOGY_ADAPTER.md`, `apps/api/src/provider-site-radiology/{radiology-site-core.ts, radiology-site.service.ts, radiology-site.ports.ts, radiology-site.adapter.ts, radiology-site.binding.ts, radiology-site.testkit.ts, radiology-site-core.unit.spec.ts, radiology-site.service.unit.spec.ts, imaging-port-centre.ts}`, `apps/api/test/provider-site-radiology.int.spec.ts`.

What V6-I genuinely adds (all service-level, flags OFF, no HTTP route/renderer): an `INTERNAL_DEPARTMENT` mode with effective scope (own staff pool/permissions, parent brand or override, parent ledger + department cost centre); a booking journey with checks routed to qualified staff, atomic reservations, seven forward-only statuses, downtime reassignment, document vault/scanner, portal viewer handoff with one-time references, report-only patient sharing/revocation/expiry, and tenant/branch/patient isolation. Unit tests: 61; real-database tests: 2 (`MemoryRadiologySiteStore`/`PrismaRadiologySiteStore`).

Why it does **not** meet any of the 21 acceptance assertions:

- **S09-R001 (department scope):** V6-I's `departmentTenant()` (orgDEPT, `departmentId: 'dept-rad'`, parent ledger `led-hosp`, `costCentre: 'CC-RAD'`) creates a `REQUEST` and reads it back with `financial { entity: 'PARENT_FACILITY', costCentre: 'CC-RAD' }`, and `STATUS` returns `scope { mode, brandingSource, financialEntity }`. But the acceptance requires department context **shown in the UI**; V6-I is service-only ("no HTTP route: the renderer and the staff surfaces call RadiologySiteService"; doc lists staff HTTP surface/renderer routes UNVERIFIED) and the Radiology staff UI (`apps/web/public/ris-ui.js:46`) still shows only `me.org.name`, with exam lists/examDetail returning no department field. Negative — stronger partial evidence recorded.
- **S09-R021 (unavailable viewer):** V6-I returns `REPORT_PAGE` fallbacks when the viewer is unavailable or the study is missing/mismatched: `PORTAL_HANDOFF` with `viewerOn=false` → `VIEWER_NOT_OFFERED`; missing study → `STUDY_UNAVAILABLE`/`next: REQUEST_IMAGE_COPY_AT_CENTRE`; mismatch → `STUDY_UNAVAILABLE` with `STATUS images.available=false reason UNAVAILABLE` and incident; report remains readable. But this is a patient-portal **service** handoff, not the study screen; no renderer route or UI test exists, and the radiology product's own backend still fails closed with `VIEWER_NOT_CONFIGURED` (409). Negative — closest near-miss recorded.
- **S09-R020 (duplicate identifiers across facilities):** the SQL store test creates the same key `k1` under `siteA` and `siteB` independently and a `siteDEPT`/other-patient `STATUS` lookup returns null; that is per-site record-store scoping over opaque generated request/accession ids, not per-facility study/patient local identifiers. Radiology `exams.accession` remains globally unique; D-92 is a decision only. Negative.
- **S09-R013 / R016 (remote reading / external referral):** V6-I statuses record interpretation/report versions (no remote-reader assignment record) and its referral is an inbound document verified by INTAKE for a booking (no destination, outbound status or explicit unavailable state for unsupported external referrals). Negative.
- **Remaining rows (R010, R019, R023, R025, R027–R030, R032, R033, R037, R039–R042, R044):** V6-I contains none of the required rules, categories, tiers, quota, cost-per-study, deletion denial/audit, simulations or copy; greps over `02dc3ce3` and `origin/main` for the row terms returned only unrelated lifecycle/retention prose. Negative.

## 4. Negatives — all 21 remaining S09 rows stay `NOT_STARTED`

Full gap text is in `_docs/closure-32/discovery/wave58-s09.json`. Summary:

| Row | Closest merged artefact / why the acceptance is not met |
|---|---|
| S09-R001 | Radiology UI `ris-ui.js:46` shows only `me.org.name`; no department field in exam read models. V6-I persists department mode/costCentre on a REQUEST and returns it in STATUS, but is service-only with no UI/screen. |
| S09-R010 | Radiology `pacs-integration.ts:155` reports received `seriesCount`/`instanceCount` only; no expected-vs-received rule, no missing-series flag/hold, no short-series test. V6-I's `STUDY_MISSING` is an absent study fallback, not series completeness. |
| S09-R013 | Only non-persisting `readingAssignmentProposal`/`proposeReaders`; `radiology.teleradiology` OFF, engine module PLANNED. V6-I interpretation statuses record no remote-reader assignment. |
| S09-R016 | Inbound `EXTERNAL_PAPER` stored `UNVERIFIED_EXTERNAL`; `ReferralDocument` has no destination, outbound status lifecycle or unavailable state. V6-I verifies an inbound referral document for a booking only. |
| S09-R019 | No late-arrival rule/flag/clock test. V6-I "late payment after expiry" is a payment callback, not a late study. |
| S09-R020 | `exams.accession` globally unique (`001_init.sql:76`); D-92 decision only. V6-I store test is same-key-per-site record scoping, not per-facility study/patient identities. |
| S09-R021 | Backend still fails closed `VIEWER_NOT_CONFIGURED` (409); no study-screen test. V6-I service-level `REPORT_PAGE` fallback (`VIEWER_NOT_OFFERED` / `STUDY_UNAVAILABLE`, images unavailable, report readable) but no screen/renderer test. |
| S09-R023 | No lifecycle archive tier and no archive-tier retrieval request/status/time distinct from viewer/proxy/WADO; V6-I adds none. |
| S09-R025 | `cost-inputs.ts` has only `readingFeeMinor`/`equipmentCostMinor`/`downtimeCostPerHourMinor`; FI adds consumables only. No management-cost category/rate/report with source and period. |
| S09-R027 | No storage-cost metering/rate/category/report in radiology or new merges. |
| S09-R028 | Archive retrieval exists (viewer proxy/WADO) without metering; no archive-retrieval cost category/rate/report. |
| S09-R029 | No egress tracking/rate/category/report in radiology or new merges. |
| S09-R030 | PACS connections exist; no external-PACS cost category/rate/report; cost inputs carry no external-PACS key. |
| S09-R032 | No lifecycle/storage tier code or config (`archive_tier`/`archiveTier`/`lifecycleTier`/`storageTier` absent); V6-I statuses are workflow statuses, not storage tiers. |
| S09-R033 | `retention_rules` evaluated into `erasurePlanFor`/`retentionReview`, `automaticDeletion:false`, disposal never executes, holds win. Clinic D-15 retains every record (`PENDING_COUNSEL_DPO_APPROVAL`/`NO_APPROVED_PERIOD`) and executes no expiry action. |
| S09-R037 | No radiology imaging quota/plan limit with usage vs limit/source/period; only Drive `QUOTA_EXCEEDED` retry and Clinic file-scoped quota. |
| S09-R039 | FI profitability shows per-exam-code group totals and partial direct cost (consumables/reading/equipment); no cost-per-study = total cost ÷ counted studies with definition and period. |
| S09-R040 | No study/report delete route; no modelled, denied and audited cost-savings deletion attempt on retention-protected/held study data. V6-I cancels/declines but never deletes studies; D-15 has no such denial+audit. |
| S09-R041 | No seeded high-volume single-branch simulation with counts/latency/cost and independent oracle; `business-simulation` reconciles revenue only; V6-I slot-race/idempotency are service unit tests; DS-1 drills G06–G13 BLOCKED with no run. |
| S09-R042 | `fiSimulate` accepts `SUPPLIER_COST` and recomputes margin; `fi_thresholds` detectors exist; no seeded cost-spike simulation raising a configured alert/flag and reconciling to a fixture oracle. |
| S09-R044 | No "unlimited" text found, but no copy states finite imaging storage limits or metered terms and no human content/pricing review record exists; SE-08 freeze and DS-2 readiness doc are not product copy or human review. |

## 5. Verification and scope

- `node --test platform/test/closure32-manifest-integrity.test.ts` → **4 pass / 0 fail**.
- `git diff --check` → clean.
- JSON self-check: `section` `S09`, `worker` `W396`, `sectionTitle` `RADIOLOGY AND COST`, `advances` `[]`, `negatives` 21 entries whose ids are exactly the 21 S09 rows whose manifest `result` is `NOT_STARTED`, no missing, extra or duplicate; the 23 already-`MERGED` rows are not listed.
- Manifest still records S09 `MERGED` 23 / `NOT_STARTED` 21 (overall 389 / 1,712); no shared closure32 file, manifest row, count, acceptance snapshot, scorecard, ledger, register, founder report or handoff was edited.
- No sibling-repo suite was executed in this worktree; the asserted test assertions were read from merged source at the stated commits, and CI is cited as recorded status metadata only. No hosted TEST/pilot/production read or write; no row is `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED`.

## 6. Residual priorities (next actions)

1. **R001 / R021:** surface persisted department context in the radiology staff UI (or wire a V6-I renderer route) and add a degraded-viewer study-screen test while metadata stays readable.
2. **R010 / R019 / R020 / R023:** expected-vs-received series completeness rule + flag/hold + test; late-arrival rule/flag/clock test; implement D-92 per-facility accession semantics with a two-facility duplicate-identifier test; archive-tier retrieval request state/time/pending/failure.
3. **R013 / R016:** persisted remote-reading assignment (reader, time, report) reachable from another authorised session; outbound external referral destination, lifecycle status and explicit unavailable state.
4. **R025 / R027–R030 / R032 / R033 / R037 / R039–R042 / R044:** six radiology cost categories with source and period, lifecycle tier, executed retention/disposal, imaging quota usage vs limit, cost per study, cost-savings deletion denial + audit, high-volume branch simulation with counts/latency/cost/oracle, cost-spike alert simulation, and human pricing-copy review with finite-limit/metered terms.
