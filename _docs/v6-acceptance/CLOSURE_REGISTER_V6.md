# Kiorly V6 closure register (16 December 2026)

Durable in-repo register for the Kiorly Enterprise Implementation Master Prompt V6
(sections 01–12). Every actionable bullet, sector requirement, regression, F capability,
S test and E/X journey gets one stable ID. Status is a label, not a promise:
`VERIFIED` only with current evidence at the named level. Run data lives in the separate
per-run records; this register links to it.

- **Authorization:** the V6 master prompt (founder, 16 Dec 2026). No production, no Pilot mutation,
  no public launch, no real funds, no real messages, no AI, no Migration Hub edits, no competing
  Control Center console. TEST only, synthetic tenants only.
- **Acceptance definitions:** [CANONICAL_ACCEPTANCE_MANIFEST_V6.json](./CANONICAL_ACCEPTANCE_MANIFEST_V6.json)
  (E01–E20, X01–X08; checksum `1ad221f70fcfea91a741ec3bd549bc5153c6c56179e9a6e5bce75ad3298a9e4e`) and the
  preserved source [KIORLY_V6_SECTION_09.md](./KIORLY_V6_SECTION_09.md). Validator:
  `platform/test/v6-acceptance-manifest-integrity.test.ts`.
- **Baseline at register open (default-branch tips, 16 Dec 2026 ~00:15Z):**
  workspace `8026a8eb`; clinic main `99b52e85`; marketplace `2f7311af`; account `f61a1db8`;
  pharmacy `74c0b4b6`; lab `7fc8e368`; radiology `36657981`; dental `339f3f27`;
  contracts `23d9d5dd`; staff app `4e35fae7`; migration hub `cc2affd0`.
- **Latest recorded deploy:** Clinic Pilot `d687ee84` (15 Dec); Clinic deploy attempt on `a2d40d99`
  FAILED at web unit tests; kx-test marketplace `23c386e` (16 Dec), account `f61a1db8` (16 Dec).
  Nothing in this register is `DEPLOYED_TEST` unless a deploy run on that SHA is linked.
- **Testing rule (V6):** a missing required test is MISSING; a failure is FAIL; an unmet external
  prerequisite is BLOCKED with evidence; SKIPPED only for an explicitly inapplicable optional case
  with a recorded reason. A readiness check never closes a business journey.

**Checkpoint 16 Dec 2026 ~05:00 Asia/Dubai (V6 baseline pass, in progress):**
- Workspace branch `v6/acceptance-baseline` opened as PR **#203** (manifest, register,
  traceability + naming fitness repair, traceability regeneration at contracts 1.89.1).
- Clinic branch `v6/clinic-public-surfaces` opened as PR **#241** (six module-boundary
  imports routed through additive public surfaces; merge with `[skip ci]`, no Pilot deploy).
- Local workspace suite: **777 tests, 774 pass, 0 fail, 3 skipped** (environmental).
- Workspace #203 fitness currently fails **only** on the Clinic architecture ratchet until #241
  is on Clinic main; re-run after #241 merges.
- Clinic #236 (POS-02b) merged concurrently at 00:37Z; a workflow_dispatch "Deploy to AWS" run
  on Clinic main `83c16304` was in progress (not started by this stream). Do not disturb it.
- `apps/kiorly-site/test/price01.test.ts` (PRICE-01: 4 tests covering 30 ordered sector

**Checkpoint 2 (16 Dec 2026 ~05:25 Asia/Dubai):** #241/#242/#243 merged (founder merged #242 and #243 at 01:10Z, triggering a Clinic main deploy run 49690283265 on `ae221bbf`; S01 change is flag OFF). #244 opened for the S01 scheduling-import public surface. Workspace #203 re-run pending #244. Money-path gate flake recorded as BE-11.
  transitions × 2 periods × 2 languages) passes on Account main `f61a1db8`.

## Legend

- **Status:** NOT_STARTED, IN_PROGRESS, BUILT, FIXTURE_TESTED, LOCAL_VERIFIED, CI_VERIFIED,
  DEPLOYED_TEST, SIGNED_IN_VERIFIED, UNVERIFIED, BLOCKED, BLOCKED_FOUNDER, NOT_APPLICABLE, DONE.
- **Evidence labels** follow `_docs/PLATFORM_MAP.md`. A PR merge is not deployment; CI is not a journey.

**Checkpoint 3 (16 Dec 2026 ~05:40 Asia/Dubai):** workspace PR #203 merged as `8a5ad25a`; workspace main architecture run 49694406199 SUCCESS. Clinic #242/#243/#244 merged; Deploy to AWS run 49692360015 on `d65e1e59` in progress. Clinic #245 (S01 atomic patient/appointment quotas) opened and watcher started. V7 registers + C mapping + C08 capability register are now on workspace main.

## 1. Release evidence, baseline and safety (P0)

| ID | Requirement | Repro / finding | Owner repo | Risk | Dependency | Change | Acceptance check | Evidence / PR | Deployed SHA | Status | Next action |
|---|---|---|---|---|---|---|---|---|---|---|---|
| BE-01 | Versioned canonical acceptance manifest (E/X verbatim) | V6 section 09; no E/X manifest before | workspace | High | — | manifest + preserved source + pinned validator (6/6) | `node --test platform/test/v6-acceptance-manifest-integrity.test.ts` | PR #203 merged `8a5ad25a` | n/a (docs) | DONE (merged) | keep V6 manifest unchanged by V7 |
| BE-02 | Workspace `fitness` red: R7 contracts index drift | CI run 49681247966 on `07ef0afe`: 34 events missing from registries | workspace | High | contracts main | registries rebuilt at origin tips (contracts 1.89.1), alias-aware adoption, owners/dispositions, baseline reconciled | local 777+ tests / 0 fail; workspace main architecture run 49694406199 success | PR #203 merged `8a5ad25a` | n/a | RESOLVED (workspace main architecture green) | watch product-tip drift; re-run on drift |
| BE-03 | Workspace naming ceilings overrun | clinic/account/contracts over ceilings; later marketplace #298 drift | workspace | High | audited runbook + product tips | `.mdc` prose; ceilings aligned to audited measurements; marketplace brand-text 892, db 170, flag ceiling lowered to 381 | naming 17/17 local; workspace main architecture success | PR #203 merged `8a5ad25a` | n/a | RESOLVED (main green) | keep ceilings aligned when product tips move |
| BE-04 | Workspace Clinic arch ratchet | non-public imports from merged Free Forever/V5 finance/S01 work | clinic + workspace | Medium | Clinic public surfaces | #241/#242/#244 added enterprise/entitlements/billing/scheduling public surfaces and routed imports | engine-architecture 10/10; workspace main architecture 49694406199 success | PR #241/#242/#244 merged | n/a | DONE (workspace main architecture green) | route any new Clinic cross-module import through a surface |
| BE-05 | Clinic deploy state and Pilot safety | `a2d40d99` deploy failed at web tests; founder merged #242/#243 at 01:10Z (no `[skip ci]` in subjects) | clinic + workspace | High | founder merge action | Deploy to AWS runs 49690245516 (`d3849906`, cancelled) and 49690283265 (`ae221bbf`, in progress); S01 behaviour flag OFF | deploy run result + smoke | CI/deploy logs | `ae221bbf` (in progress) | UNVERIFIED (deploy in progress; not started by this stream) | let founder deploy finish; verify smoke, do not cancel |
| BE-06 | TEST vs Pilot isolation proof | Clinic main push deploys Pilot unless `[skip ci]` | clinic + workspace | Critical | workflow permissions | auditable dry-run proving TEST promotion cannot touch Pilot | dry-run evidence + workflow review | `_docs/depth-master/E_LIVE_RENAME_RUNBOOK.md` | n/a | NOT_STARTED | write dry-run check; hold unsafe merges |
| BE-07 | Competing sign-in hash PRs | Clinic #238–#240 vs `3692c394` | clinic | Medium | current parity test | determine current implementation and test deep links/back/reload/redirect/expired session | browser regression green | merged #239 + `3692c394`; #236 merged 00:37Z | `d687ee84` (deploy on `83c16304` in progress, not this stream) | UNVERIFIED | add deep-link/back/reload regression |
| BE-08 | Workspace e2e red | CI e2e runs failing (erx relay, corporate pay, growth, real clinic, lab orders) | workspace + products | High | synthetic stack | fresh logs; separate infra from behaviour; fix causes | workflow green | OPEN | n/a | NOT_STARTED | rerun with fresh logs |
| BE-09 | Dental CI red on main `339f3f27` | CI run failed; earlier `f90f263a` deploy skipped | dental | High | cause TBD | reproduce + fix | CI green | OPEN | `f90f263a` | NOT_STARTED | read fresh CI log, fix |
| BE-10 | Lab CI red on main `7fc8e368` and PR #26 | `typecheck + tests` fail; two `fi.e2e` tests (also present on main) | lab | High | parity fixes | reproduce, fix or classify | CI green | #26 | prior | NOT_STARTED | inspect fresh log |
| BE-11 | Money-path coverage gate flake | `cr05b-credit-fee-drawdown` expiry sweep: 1 !== 0 in CI run 49688420512; same commit passed in parallel run 49688420565 | clinic | Medium | time-dependent test? | record and stabilise; never hide with retries | deterministic rerun + red/green proof | CI logs | n/a | UNVERIFIED (flake) | inspect test time dependency, make deterministic |

## 2. P0/P1 leads, regressions and S-tests

| ID | Requirement / finding | Repro | Owner repo | Risk | Dependency | Change | Acceptance check | Evidence | Deployed SHA | Status | Next action |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PRICE-01 | Annual toggle must persist through sector change | `/ar/pricing/`: Annual → Clinic → Pharmacy → Clinic → Solo; URL flips to monthly and shows 699 instead of 6,990 | account (Business site) | High | published price context | already fixed; single state transition + canonical quote context + stale-response guard | regression exists and passes: 30 ordered transitions × 2 periods × 2 languages | `apps/kiorly-site/test/price01.test.ts` on Account main `f61a1db8` | TBD | FIXTURE_TESTED (already fixed on main; regression present) | verify on deployed TEST revision |
| S01 | Free Forever local month bounds + atomic quota | 2027-01-01 00:30 Africa/Cairo fell in December by UTC; quota check ran before the insert tx | clinic | High | `clinic.free_forever_v1` (OFF) | #243 clinicMonth local bounds; #245 measureUsage(tx) + tenant advisory lock in patient/appointment creating transactions | clinic-day + service tests 25/25 local; #243 merged; #245 open | PR #243 merged, PR #245 | `d65e1e59` deploy in progress | FIXTURE_TESTED (local bounds + tx lock); staff/branch/seat atomicity + wider matrix OPEN | merge #245; verify entitlement-limit atomicity for staff/branches/seats |
| S02 | Free Forever storage metering | 250 MB scope; atomic reservation/dedupe/deletion | clinic | Medium | S01 | atomic reserve, checksum dedupe, expiry, finalize, delete, reconcile | exact cap and one byte over concurrently | #237 | TBD | NOT_STARTED | add tests |
| S03 | Free Forever / pricing brand and catalog | Team annual 15,990 restore; localized catalog legacy text; Pharmacy/Lab prices; Dental/Radiology publication; Nursing coverage | account + marketplace + products | High | maker-checker TEST publish | content fix at source, cache invalidation, honest unavailable states | localized display + checkout/sandbox invoice parity | V6 prompt 06 | TBD | NOT_STARTED | reproduce + fix |
| FIN-05 | Overpayment EGP 600 vs 500 | #234 wiring merged; API/receipt/balances/daily close local; no web UI; flag OFF; APPLY not consuming credit | clinic | High | payment sandbox | prove REJECT/CREDIT/REFUND/APPLY with real sandbox fixtures, race tests | S05 scenarios; no double use; pending stays pending | #234 merged | TBD | BUILT (API), NOT DEPLOYED | verify wiring + add apply/refund race |
| POS-02 | Device timestamp validation | connected device with future/NaN/missing `lastSeenMs` could pass; #227 fix | clinic + pos | High | server-clock validation | reject absent/negative/invalid/future/expired; trusted receipt time | unit + dispatch tests | #227 merged | TBD | FIXTURE_TESTED | verify on deployed SHA |
| POS-02b | Cashier/shift/role/capability re-check at dispatch | #236 OPEN (conflicting earlier); provider-call counting | clinic | High | #236 | server re-check before dispatch; zero provider calls on rejection | S07 scenarios | #236 | TBD | IN_PROGRESS | rebase/merge when green |
| S04 | Replay/same-id different amounts; MAX_SAFE_INTEGER | `dayCloseSplit` same movement id 50000 vs 60000; 9007199254740991+2 | clinic + shared money | High | #230 | canonical provenance or quarantine; safe integer/decimal end-to-end | permutation/late-conflict/replay tests | #230 merged | TBD | FIXTURE_TESTED (partial) | reproduce exact cases |
| S06 | Dated adjustments / accounting periods | #235 merged; flag `clinic.period_adjustments_v1`? (verify name) | clinic | High | #235 | fingerprint closed period; linked compensation; as-closed vs adjusted | backdate denial, separation, re-export, reconcile | #235 merged | TBD | NOT_STARTED | inspect implementation + tests |
| S07 | Cashier shift guard | #236; shift closure between intent and dispatch; ambiguous provider status | clinic + pay | High | #236 | query by stable reference before retry | S07 tests; no second debit | #236 | TBD | IN_PROGRESS | finish #236 |
| S08 | Hosted E01 with patient browser + reception after reload; J01.17 barrier; J01.09 browser | Existing J01 evidence counts readiness/direct POST as pass | clinic + marketplace + workspace | High | synthetic bookable tenant + secrets | real drivers, strict mode `J01_STRICT=1` | immutable per-run evidence | `_docs/v5-closure/` | n/a | BLOCKED | build allowed-host harness |
| S09 | Flag reconciliation | 102 flags/39 enabled vs inventory; 7 mismatches; 23 unlisted; 150/107 snapshots | marketplace + workspace | High | #298 flag aliases | dated runtime export per target; correct causes; prove before/after | effective behaviour before/after disable/restore/redeploy | OPS_EVIDENCE §8 | TBD | NOT_STARTED | runtime export + reconcile |
| S10 | Identity + restore | Cognito default; Keycloak TEST; restore dry-run only | account + infra | High | AWS isolated env | real TEST sessions per product; isolated synthetic restore with RPO/RTO | proof + cleanup | OPS_EVIDENCE §7/§10 | n/a | BLOCKED (founder/cloud authorization) | prepare isolated drill |

## 3. E01–E20 and X01–X08 (definitions in the manifest; run data separate)

Every row starts `NOT_STARTED` for hosted proof. Existing component/fixture evidence is tracked
in `_docs/v5-closure/JOURNEY_MATRIX.md` and `platform/traceability`; a component test is not a
hosted journey.

| ID | Acceptance definition (see manifest for verbatim text) | Owner | Required driver | Blocking dependency | Status | Next action |
|---|---|---|---|---|---|---|
| E01 | Patient books via Marketplace; reception sees same booking after reload | Marketplace + Clinic | hosted synthetic patient browser | synthetic bookable tenant, secrets, allowed-host browser | NOT_STARTED | build E01 driver |
| E02 | Clinic reschedule; one notification; old slot released; stale conflict | Clinic + Marketplace | hosted reschedule + reload | linked synthetic booking | NOT_STARTED | build E02 driver |
| E03 | Cancel prepaid; refund policy; receipt reconciles; no second refund | Marketplace + Clinic | hosted cancel + sandbox refund | sandbox PSP | NOT_STARTED | build E03 driver |
| E04 | Authorized clinician eRx; pharmacy verifies and fulfills | Clinic + Pharmacy | cross-product hosted | Clinic-Pharmacy connect | NOT_STARTED | build E04 driver |
| E05 | Partial dispense + authorized remainder; concurrent cap | Pharmacy | concurrent integration + hosted | Pharmacy private DB | NOT_STARTED | build E05 driver |
| E06 | Lab collection/release/correction; versions follow access | Lab + Clinic | hosted correction journey | lab order intake | NOT_STARTED | build E06 driver |
| E07 | Imaging order/schedule/study/report/amend/share revoke | Radiology + Clinic | hosted radiology journey | hosted synthetic radio stack | NOT_STARTED | build E07 driver |
| E08 | Dental staged plan/deposit/installment/revised/final settlement | Dental | hosted Dental journey | dental synthetic org + sandbox | NOT_STARTED | build E08 driver |
| E09 | Home visit reassign + offline sync; superseded cannot complete; one payout | Clinic Nursing | hosted offline fixture | field-offline harness | NOT_STARTED | build E09 driver |
| E10 | Provider onboarding starts/resumes/delegates/replaces/appeal/expiry | Account + Marketplace + CC | hosted onboarding | CC contract + synthetic market | NOT_STARTED | build E10 driver |
| E11 | Trial/activation/renewal/failure/recovery/upgrade/downgrade/cancel | Products + Passport plans | hosted billing sandbox | sandbox payment + TEST prices | NOT_STARTED | build E11 driver |
| E12 | Central price change through approval/publication and rollback | CC + Account + products | hosted admin + consumer | CC contract, TEST publisher | NOT_STARTED | build E12 driver |
| E13 | Invite staff, accept, role change, revoke across products | Account + products | hosted multi-product session | synthetic staff + MFA pool | NOT_STARTED | build E13 driver |
| E14 | Guardian limited access then revocation across channels/devices | Account + patient products | hosted delegation + second device | synthetic patient + session | NOT_STARTED | build E14 driver |
| E15 | Notification fail/retry/replay; one delivery; opt-out respected | Messaging + products | sink-only integration | synthetic sinks; mock providers | NOT_STARTED | build E15 driver |
| E16 | Terminal disconnect; reconcile before retry; one charge/receipt/journal | POS + pay-contract | sandbox terminal test | sandbox PSP; hardware blocked | NOT_STARTED | build E16 driver |
| E17 | Barrier-synchronized simultaneous booking; one winner; waitlist | Clinic + Marketplace | barrier integration + hosted | synchronized barrier harness | NOT_STARTED | build E17 driver |
| E18 | Cancel partially collected; deposit/refund/credit/commission policy | Clinic | hosted/private-DB money test | FIN-05 wiring | NOT_STARTED | build E18 driver |
| E19 | Standalone→connect→booking→disconnect→reconnect without duplicates | Products + Marketplace | hosted connect journey | synthetic provider | NOT_STARTED | build E19 driver |
| E20 | Branch day close cash/card/wallet/refunds/discrepancies | Clinic + finance | hosted close + ledger | per-currency money fix | NOT_STARTED | build E20 driver |
| X01 | Clinic→Lab→Radiology→Clinic→patient; versions, invoices, follow-up | Clinic + Lab + Radiology | cross-product hosted | connect contracts | NOT_STARTED | build X01 driver |
| X02 | Clinic→Pharmacy→delivery→finance; split/last unit/return | Clinic + Pharmacy + Marketplace | cross-product hosted | inventory + sandbox | NOT_STARTED | build X02 driver |
| X03 | Dental→independent Radiology→Dental→staged invoice | Dental + Radiology | cross-product hosted | connect + TEST prices | NOT_STARTED | build X03 driver |
| X04 | Clinic→Nursing→Lab→guardian; reassign offline, revoke | Clinic Nursing + Lab | offline/reassignment hosted | field-offline + delegation | NOT_STARTED | build X04 driver |
| X05 | Demand→CRM→provider→trial→paid→listing→booking | Marketplace + Account + CC | multi-product hosted | CRM/onboarding contracts | NOT_STARTED | build X05 driver |
| X06 | Multi-branch: transfer, inventory, excess payment, close, consolidated export | Clinic + finance | hosted enterprise journey | F17 + synthetic branches | NOT_STARTED | build X06 driver |
| X07 | Config propagation via existing admin contracts; cache/OFF/rollback | CC + Account + products | hosted config test | admin contracts | NOT_STARTED | build X07 driver |
| X08 | Failure/recovery: interrupt consumer, retry duplicates, restore | Workspace + products | failure-injection test | outbox/DLQ + F07 | NOT_STARTED | build X08 driver |

## 4. F01–F25 capabilities

| ID | Capability | Owner area | Reuse / gap | Acceptance focus | Status | Next action |
|---|---|---|---|---|---|---|
| F01 | Unified Patient Request Center | patient web + products | locate existing request/care views | owner/status/next action/due/appeal/reopen; revoked viewer loses access | NOT_STARTED | audit existing |
| F02 | Care Episode Management | products + patient | reuse episodes | grouping, consent, handoffs, correction/reopen | NOT_STARTED | audit existing |
| F03 | Provider Activation Readiness | Account/CC/onboarding | reuse activation checklist | weighted breakdown, gates, expiry, remediation link | NOT_STARTED | audit existing |
| F04 | Customer Success Health Score | CC/marketplace + products | reuse customer health if present | explainable factors/confidence, missing data, playbooks, outcomes | NOT_STARTED | audit existing |
| F05 | Owner Daily Brief | clinic + finance | reuse daily-close/dashboard | reconcile drill-down to source, snapshots, local day | NOT_STARTED | audit existing |
| F06 | Financial Exception Center | finance shared | FIN-05 policy + exception queues | classify, age, evidence, dual control, confirmed resolution | NOT_STARTED | wire FIN-05 |
| F07 | Integration Health Dashboard | workspace/CC/products | reuse existing integration/outbox views | last success, backlog, error, safe replay, recovery | NOT_STARTED | audit existing |
| F08 | Cross-Branch Capacity Management | scheduling products | reuse scheduling/capacity | staff/room/machine/stock, transfer consent, atomic release | NOT_STARTED | audit existing |
| F09 | Revenue Leakage Dashboard | finance/products | reuse revenue/leakage surfaces | estimated vs recovered, no duplicate attribution | NOT_STARTED | audit existing |
| F10 | Subscription Entitlement Simulator | CC/plans | reuse plan simulator | preview vs applied sandbox, no mutation on preview | NOT_STARTED | audit existing |
| F11 | Branch Launch Wizard | clinic/org admin | reuse branch creation | copy allowed config, validation, resume without duplicates | NOT_STARTED | audit existing |
| F12 | Hardware Compatibility Center | POS/devices | reuse device picker | discovery/pairing/capability/compat version/test receipt/fallback | NOT_STARTED | audit existing |
| F13 | Enterprise Training Mode | products/Account | privacy-separated training | isolated resettable synthetic exercises, no real effects | NOT_STARTED | audit existing |
| F14 | Market Readiness Checklist | CC/workspace | reuse market checklist | country owners, expiring evidence, release blocks | NOT_STARTED | audit existing |
| F15 | Provider Demand Map | marketplace + CC | reuse demand aggregation | suppress small groups, added supply vs fulfilled demand | NOT_STARTED | audit existing |
| F16 | Corporate Healthcare Contracts | marketplace/products | reuse corporate contracts | version rate cards, eligibility, retroactive amendments | NOT_STARTED | audit existing |
| F17 | Multi-Entity Consolidation | finance/CC | gap for X06 | separate books, eliminations, FX, reconciles to entities | NOT_STARTED | audit existing |
| F18 | Partner Integration Portal | CC/platform | reuse onboarding/partner portal | scoped sandbox, contracts, delivery history, credential lifecycle | NOT_STARTED | audit existing |
| F19 | White-label Booking Widgets | marketplace/widget | reuse widget | allowlist, AR/EN, host branding, attribution, revoke domain | NOT_STARTED | audit existing |
| F20 | Configuration Version History | CC | reuse CC config contracts | diff/actor/reason/effective/conflict/rollback-as-new-version | NOT_STARTED | consume CC contracts |
| F21 | Centralized Operational Inbox | products/CC | reuse queues | routing, claim once, delegate ack, escalate, source evidence | NOT_STARTED | audit existing |
| F22 | Customer Implementation Workspace | Account/CC | boundary only for Migration Hub | milestones/docs/training/acceptance/handover; no Hub edits | NOT_STARTED | audit existing |
| F23 | Service Costing Engine | finance/products | reuse costing where present | labor/materials/equipment/overhead, flag missing inputs | NOT_STARTED | audit existing |
| F24 | Data Quality Dashboard | workspace/CC/products | reuse quality checks | duplicates/orphans/missing units, reversible audited correction | NOT_STARTED | audit existing |
| F25 | Multi-brand Organization Management | workspace/Account | reuse org admin | parent admin, separate branding/domains/catalogs/entities, no leakage | NOT_STARTED | audit existing |

## 5. Sector operating depth and shared enterprise workflows

| ID | Requirement | Owner | Evidence / gap | Status | Next action |
|---|---|---|---|---|---|
| CLINIC-DEPTH | Reception/walk-ins, calendar/rooms/queue/waitlist, signed notes/amendments, eRx, diagnostics, payer claims/remittance, commissions, daily close, owner reconciliation, branch-move partial payment | clinic | `_docs/v5-closure/`, depth-master matrices | NOT_STARTED (hosted) | reuse suites, add hosted gaps |
| PHARMACY-DEPTH | Inventory/FEFO/reservation/PO/returns/matching/transfers/stocktake/recall/quarantine; Rx verify/dispense; POS adapters; device picker separate from dispatch; compatibility evidence | pharmacy | existing depth + #28/#30/#31 rails | NOT_STARTED (hosted) | audit and build gaps |
| LAB-DEPTH | Order/collection/custody/handoff/recollection/outsource/SLA/reagent/instruments/review/release/amendments | lab | existing Lab depth | NOT_STARTED (hosted) | audit and build gaps |
| RADIOLOGY-DEPTH | Modality/device/room/staff atomic scheduling; maintenance/downtime; RIS/PACS/DICOM; studies; amendments; expiring/revoked share; utilization/margin | radiology | existing Rad depth | NOT_STARTED (hosted) | audit and build gaps |
| DENTAL-DEPTH | Odontogram/versioned history/alternatives/stages/consent/installments/deposits/chair scheduling/ortho recall/lab/prosthesis/images/costs | dental | existing Dental depth | NOT_STARTED (hosted) | audit and build gaps |
| NURSING-DEPTH | Qualifications/expiry/territory/rota/substitution/travel/check-in-out/offline queue/handover/incidents/family/consumables/payout | clinic (Nursing) | prior offline evidence | NOT_STARTED (hosted) | audit and build gaps |
| SHARED-A | Unified work queue with owner/deadline/SLA/escalation/reopen/dedup | products + CC | queues exist in part | NOT_STARTED | audit and close gaps |
| SHARED-B | Owner Daily Brief + revenue leakage, versioned definitions, recovered attribution | clinic + finance | daily close/dashboard exist | NOT_STARTED | implement gaps |
| SHARED-C | Cross-branch capacity: reserve target then release source, compensate, expire | scheduling | partial | NOT_STARTED | implement gaps |
| SHARED-D | Insurance + consolidated finance: eligibility/PA/claims/denials/remittance/close/rollups/period locks | finance/products | FIN/insurance scaffolds | NOT_STARTED | implement gaps |
| SHARED-E | Integration health + partner portal (within ownership) | workspace/CC | partial | NOT_STARTED | implement gaps |
| SHARED-F | Identity and handoff contracts (owners, external IDs, correlation/causation, idempotency, ack) | workspace + products | shared engines exist | NOT_STARTED | map owners, close gaps |

## 6. Cross-cutting V6 requirements (brand, UX, marketplace, conversion, pricing, identity, flags, performance, release)

| ID | Requirement | Owner | Status | Next action |
|---|---|---|---|---|
| BRAND-01 | Use Kiorly / كيورلي and Kiorly for Business everywhere; remove retired brand with staged aliases; persisted records, receipts, reports, metadata, flags, contracts; source + rendered regression | all | IN_PROGRESS (text sweep done; identifiers/flags/hosts/packages/DB remain; runbook gated) | follow `E_LIVE_RENAME_RUNBOOK.md`; no active domain transfer |
| UX-01 | Role-based surfaces; branch/org context; no stale selections; drafts; unsaved warnings; recovery; empty/loading/degraded states | all web apps | NOT_STARTED | inventory and test matrix |
| UX-02 | RTL/LTR, EGP/dates/units/PDF/receipts, widths 320–1920, keyboard/zoom/screen reader, reduced motion, WCAG 2.2 AA, Chromium/WebKit/Firefox | all web apps | NOT_STARTED | add browser/a11y matrix |
| UX-03 | Usability targets (lookup 3s, check-in 5s, appointment 15s, collection 10s, reprint 3s, invite <60s, daily report <10s) measured on representative hardware | all | NOT_STARTED | script + human usability plan |
| MKT-01 | Egypt PRELAUNCH bookingOpen=false; aligned notice; Paediatrics/Maadi AR+EN; back/reload/share | marketplace | NOT_STARTED (recheck) | hosted retest |
| MKT-02 | Voluntary specialty/area alerts with consent/dedup/expiry/unsubscribe; aggregate demand with minimum cohorts; no sensitive ads data | marketplace | NOT_STARTED | audit existing, build gaps |
| MKT-03 | Isolated bookable synthetic market end-to-end: filters, ranking, reviews, fees, slot hold, reminders, reschedule, cancel, refund, waitlist, concurrency | marketplace + clinic | NOT_STARTED | build isolated market harness |
| MKT-04 | Patient timeline/family/delegation/care plans/documents/prescriptions/results/invoices/complaints/SLA; subject identity across caches/downloads/links | marketplace/products | NOT_STARTED | audit and close gaps |
| MKT-05 | Unified patient request center + demand map using existing CRM contracts | marketplace | NOT_STARTED | F01/F15 work |
| CONV-01 | Six sector pages with real workflow preview, sector CTA, transparent trial terms; remove premature license questions | account | NOT_STARTED | audit and build |
| CONV-02 | Isolated resumable sandbox per prospect, TTL/quota/reset, allowlisted conversion copy only | account + products | NOT_STARTED | build |
| CONV-03 | 60-second first step; dedupe; source attribution; autosave; expiring resume; cross-device recovery; onboarding state machine; document quarantine/versioning; CRM SLA/attribution/funnel metrics; health score | account + CC | NOT_STARTED | audit existing, build gaps |
| CONV-04 | Four entry paths with source attribution (callback, guided demo 500/300/200/0, real sandbox/trial server-side resume, marketplace join) | account + marketplace | NOT_STARTED | reproduce and fix |
| CONV-05 | V6 conversion: six sectors AR/EN routes; sector context through reload/sign-in; sector-specific sandbox home; /request-demo/ quick contact first; cross-device resume scope/expiry/delete; role/branch/patient switch safety | account | NOT_STARTED | reproduce and build |
| FREE-FOREVER | `clinic.free_forever_v1` overlay OFF; 1 clinician/branch/assistant, 100 patients, 60 appointments, 250 MB; no messaging/payment rails; upgrade intent only; downgrade never deletes | clinic | MERGED #237 (flag OFF); no UI; storage not measured | S01–S03 |
| PRICING-01 | Verified Egyptian benchmarks (dated first-party), 80% of cheapest comparable recurring price, approved margin, publish TEST plans through maker-checker, all six products, no invented prices | CC/Account/products | NOT_STARTED | refresh scan evidence; publish via authorized flow |
| PRICING-02 | Plan lifecycle: country/product/tier/user/practitioner/branch/usage/add-ons/period/effective dates/pause/retire/coupon/referral/trial/rollback; taxes/renewal/invoice/cancel; campaign 3 free months + 25% monthly / 40% annual rules; ROI regression | CC/products | NOT_STARTED | audit existing and build gaps |
| ID-01 | Verify issuer/audience per app; Keycloak TEST rollout reversible with synthetic tenants; SSO/MFA/invite/recovery/logout/revocation/service identity/key rotation/backup/failover/role mapping/audit; no production identity change | account + products | NOT_STARTED / BLOCKED (founder/cloud) | prepare isolated TEST plan |
| PRIV-01 | Access matrix across subject/delegation/role/org/branch/country/product/expiry; redaction; encryption; retention; access history; support access; verify #280 status | all | NOT_STARTED | isolation tests |
| FLAGS-01 | Reconcile 150/107/18 and runtime 102/39; ordinary features default ON; explicit OFF persists on upgrade/rename/cache/redeploy; grants/paid/auth/safety never default-on; no false success when config unavailable | CC/products | IN_PROGRESS (#298 aliases OPEN) | S09 runtime export |
| PERF-01 | Deterministic 100k-patient / 100-branch synthetic datasets; p75 LCP <2.5s, INP <200ms, CLS <0.1, p95 reads <300ms, writes <500ms, search <700ms, propagation <2s, error <0.1%; availability 99.95%, RPO ≤5min, RTO ≤30min; isolated only | workspace + products | NOT_STARTED | build harness |
| OPS-01 | Privacy-safe traces, alerts, ownership, incident/rollback runbooks, reconciliation backlogs, queue replay, business-failure dashboards, graceful degradation | workspace + CC + products | NOT_STARTED | audit existing |
| DELIVERY-01 | Merge eligible green PRs, auto-merge, monitor CI/deploy/post-deploy, compare deployed revision to expected build, rollback on critical regression | all | IN_PROGRESS | merge #299/#298/#236, fix CI, deploy TEST |
| REPORT-01 | Linked evidence index + Arabic founder GO/CONDITIONAL/NO-GO report per scope; release manifest with build IDs, versions, config revision, PR, run, account alias, rollback artifact, owner | workspace | NOT_STARTED | build as evidence lands |
| INHERITED-01 | Inspect V4/V5 leads: Clinic #225/#227, Workspace #193, Account #87–#91, Marketplace #280/#287–#292, Pharmacy #31, Lab #24, Dental #34, Radiology #27; leave Clinic #226 to Hub | workspace | NOT_STARTED | inspect contents against current code |
| BOUNDARY-HUB | No edits to Migration Hub; preserve public compatibility boundary; no embedding/alternative | all | NOT_APPLICABLE (out of scope) | respect boundary |
| BOUNDARY-CC | No second admin console/store/redesign; consume authorized Control Center contracts; publish contract gaps | all | IN_PROGRESS | use existing contracts |

## 7. Founder-only / external blockers (not engineering)

| ID | Blocker | Owner role | Safe workaround | Next executable verification |
|---|---|---|---|---|
| FND-01 | Catalog prices and commercial approval (Egypt dental/pharmacy/lab/radiology/nursing amounts) | founder | draft data only; no invented amounts | authorize maker/checker publish on TEST |
| FND-02 | Gate D real payments / live PSP sandbox accounts | founder | sandbox-fake only | sandbox PSP qualification |
| FND-03 | Public launch / Enterprise public launch | founder | keep PRELAUNCH bookingOpen=false | separate launch decision |
| FND-04 | Restore drill NH-018 / AWS authorization | founder | local isolated disposable restore only | run Frankfurt drill or authorize workflow |
| FND-05 | Keycloak TEST deploy (K19) / production identity conversion | founder | Cognito default; isolated local Keycloak | isolated TEST deploy |
| FND-06 | Live renames (DB tables/enums, SSM, secrets, DNS, queues, CloudWatch) | founder | text/aliases only; runbook prepared | execute runbook in order |
| FND-07 | Workflow-file merges (trivy-action pin, build stamps) | founder | propose exact change | authorized merge |
| FND-08 | 7 flag mismatches on kx-test + read-only pilot token | founder/ops | public read-only observations only | review mismatches / provide token |
| FND-09 | Board-level/clinical/privacy/licensing signoffs | founder/counsel | record blocked, no claims | qualified signoff |
| FND-10 | Physical hardware certification | founder/ops | sandbox/simulated evidence only | device lab |

## 8. Update protocol

Every PR or checkpoint updates the affected row in this register and the handoff files
(`_docs/LLM_HANDOFF.md` §2/§7/§11/§12, `_docs/PLATFORM_MAP.md` where state changed) so the next
AI agent resumes from evidence, not memory. Run data stays in the per-run records; this register
holds links and status only.

## 9. V7 addendum — Kiorly for Business subscription collection, revenue operations and enterprise growth

Appended at the safe V6 checkpoint (16 Dec 2026). V6 journey definitions and results stay separate; all 28 V6 acceptance definitions are unchanged.
Scope: C01–C18 capabilities and B01–B24 supplemental acceptance tests. Machine-readable registers:
[V7_C_REGISTER.json](./v7-acceptance/V7_C_REGISTER.json) and [V7_B_REGISTER.json](./v7-acceptance/V7_B_REGISTER.json).
Statuses are mapping-first: `MAPPING_REQUIRED` means the owning service, contract and delta have not been proven yet.

### C01–C18 capabilities

| ID | Capability | Status | Owner area | Dependency | Next action |
|---|---|---|---|---|---|
| C01 | Automated Subscription Collection | MAPPING_REQUIRED | Kiorly Pay (marketplace) + product subscription billing + Account entitlements | C08 capability matrix; C17 reconciliation; Account/Control Center contract boundary. | Map existing subscription, pay and entitlement services; define the mandate/consent contract. |
| C02 | Intelligent Dunning Engine | MAPPING_REQUIRED | Product subscription billing + Messaging Hub + Kiorly Pay | C01; Messaging Hub; C08 failure classification. | Locate existing renewal/dunning jobs and their owner; define deterministic policy fixture. |
| C03 | Revenue Recognition | MAPPING_REQUIRED | Product accounting/finance (Clinic periods #235) + shared finance ledger | C17; C05; F17. | Inspect #235 period model and the shared ledger; define the recognition schedule contract. |
| C04 | Usage-Based Billing | MAPPING_REQUIRED | Product billing + entitlements + Kiorly Pay | Contracts usage events; C01/C03; product owners. | Map existing usage counters and plan limits; design the meter contract. |
| C05 | Enterprise Contract Billing | MAPPING_REQUIRED | Account/Marketplace plans and contracts + Kiorly Pay + product billing | C03/C17; existing plan-price contracts. | Audit existing enterprise quote and plan-price surfaces for reuse. |
| C06 | Consolidated Billing | MAPPING_REQUIRED | Account/Marketplace finance (multi-entity, F17) | F17; C05/C03. | Confirm legal-entity ownership and the consolidation contract gap. |
| C07 | Subscription Self-Service Portal | MAPPING_REQUIRED | Kiorly for Business site (Account) + product billing | C01/C03/C08/C17 owner contracts. | Inventory existing Account subscription screens and the billing API gap. |
| C08 | Payment Orchestration | BLOCKED_EXTERNAL | Kiorly Pay (marketplace) + pay-contract | Founder-provided sandbox credentials per provider. | Inspect pay adapters and draft the capability matrix from documented support. |
| C09 | Loyalty & Retention Engine | MAPPING_REQUIRED | Account/Marketplace commercial | C03/C06; Control Center commercial contracts. | Check Control Center commercial/coupon surfaces for reuse. |
| C10 | Cross-Product Bundles | MAPPING_REQUIRED | Account plan catalog + product billing | C05; product plan catalogs. | Inspect plan catalog for bundle readiness. |
| C11 | Provider Referral Program | MAPPING_REQUIRED | Marketplace growth/CRM + Account | C03/C17; CRM owner contract. | Locate existing acquisition attribution and its owner. |
| C12 | Revenue Forecasting | MAPPING_REQUIRED | Marketplace/Control Center finance reporting | C03; C17; MRR definitions. | Check Control Center reporting/forecast surfaces. |
| C13 | Customer Expansion Engine | MAPPING_REQUIRED | Marketplace CRM/Control Center + product usage | F04; C04; CRM contracts. | Inspect F04 customer-success and CRM surfaces. |
| C14 | Subscription Pause & Resume | MAPPING_REQUIRED | Product subscription billing + Kiorly Pay | C01; C03. | Locate existing pause/subscription transitions in product code. |
| C15 | Enterprise SLA Management | MAPPING_REQUIRED | Control Center support (marketplace ops) + Account | Control Center contracts; C03/C17. | Inspect Control Center support/SLA surfaces; no competing console. |
| C16 | Provider Profitability Intelligence | MAPPING_REQUIRED | Product financial intelligence (Clinic FI) + Control Center finance | F23; C03; finance owner contract. | Audit existing FI/costing contracts for reuse. |
| C17 | Automated Collections Reconciliation | MAPPING_REQUIRED | Kiorly Pay + product finance/ledger | F06/F21; C03; provider statement fixtures. | Inspect existing reconciliation adapters and ledger posting. |
| C18 | Commercial Experimentation Engine | MAPPING_REQUIRED | Marketplace growth/campaigns + Account plans | C05; plan-price contracts; Control Center commercial contracts. | Inspect existing campaigns/offers and plan-price contracts. |

### C mapping (first pass, 16 Dec 2026 — leads to verify)

| ID | Repositories | Contract / missing interface | Existing behavior | Remaining delta |
|---|---|---|---|---|
| C01 | kiorly-marketplace (apps/api/src/pay); kiorly-clinic (apps/api/src/subscriptions); kiorly-account; kiorly-dental/pharmacy/lab/radiology (commerce-kernel adopters) | Kiorly Pay product API; SubscriptionEngine/BillingChargePort; missing: versioned mandate/consent + pre-debit notice contract | kiorly-commerce-kernel SubscriptionEngine (setAutoRenew, setPaymentMethod, forceAutoRenew, runDaily, applyRenewalOutcome), ModeSelectedBillingCharge/KiorlyPayBillingCharge (mock unless mode real + flag; pending until signed callback), Clinic subscription-renewal/dunning services and schedulers; no off-session mandate proven against a live sandbox. | Mandate/consent record, off-session collection orchestration, pre-debit notice, revocation propagation, customer-action flow. |
| C02 | kiorly-clinic (apps/api/src/subscriptions); kiorly-commerce-kernel (policy/lifecycle); kiorly-marketplace (MessagingHub) | SubscriptionPolicy JSON + LifecycleHooks + MessagingHub events | Clinic dunning-config.ts, dunning-timeline.ts, dunning.service.ts, dunning.scheduler.ts (sb03-dunning/e33-dunning-idempotency tests); kernel decidePeriodEnd, reminderOffsetsDue, quiet hours, LifecycleHooks; no configured policy proven end-to-end against a sandbox collection. | Policy, obligation states, scheduler ownership, notification routing, grace/restriction, recovery metrics. |
| C03 | kiorly-clinic (billing/enterprise + accounting periods #235); kiorly-marketplace (pay-ledger); kiorly-account | Ledger/journal + period lock; missing: recognition schedule/roll-forward contract | V5 accounting periods and dated adjustments (#235), per-currency day close and money closure (MONEY-01/02), shared ledger primitives; no versioned recognition schedules, deferred revenue or roll-forward proven. | Recognition schedule, deferred revenue, credit notes, period locks, roll-forward export. |
| C04 | kiorly-commerce-kernel (plans/checkLimit); product billing and usage views | Usage meter event contract (missing) | Plan limits/entitlements and some usage views; no durable meter, allowance/tier calculation, correction path or overage invoice proven. | Meter ingestion, dedupe, allowance/tier calculation, usage statement. |
| C05 | kiorly-account (apps/kiorly-site plan catalog); kiorly-marketplace (plans/ops); products (subscriptions) | PlanCatalog/PriceBook + Control Center commercial contracts; missing: negotiated contract snapshot/PO/amendment contract | Plan catalog, price book/versions, maker-checker price publication and enterprise quote-only surface; no negotiated rates, purchase orders, commitments, amendments or invoice-only account proven. | Contract snapshot, negotiated rates/POs/commitments, amendments, invoice-only path. |
| C06 | kiorly-account; kiorly-marketplace; products | Multi-entity/consolidation contracts (F17, missing) | Per-tenant subscriptions and plan entitlements; multi-entity consolidation is not built (F17) and consolidated billing is not proven. | Compatibility rules, consolidated statement, allocations, split payment, reconciliation view. |
| C07 | kiorly-account (apps/kiorly-site); kiorly-marketplace (public plans API); product subscription controllers | kiorly.public-plans.v1 + product subscription APIs; missing: billing portal contract (invoices, mandates, methods, disputes) | Business site plans/calculators and product subscription-autorenew/upgrade surfaces; no complete AR/EN billing portal with invoice/method/mandate/dispute state proven. | Billing screens, role matrix, previews, downloads, pending states. |
| C08 | kiorly-marketplace (apps/api/src/pay); kiorly-pay-contract; kiorly-contracts | Kiorly Pay orchestration + pay-contract provider adapters | Pay orchestration core, provider adapter/sandbox fixtures, saved-method and MIT consent error codes in the commerce kernel; a dated recurring/off-session capability register per provider is not proven. | Capability register, method classification, fallback rules, sandbox evidence per method. |
| C09 | kiorly-account; kiorly-marketplace (commercial) | Commercial offers/coupons contracts (partial) | Plan/offer and price-indexation surfaces exist in part; no loyalty/retention tenure benefit, save-offer or control-cohort engine proven. | Benefit rules, credits, save offers, reason capture, cohort measurement. |
| C10 | kiorly-account; kiorly-marketplace; products | PlanCatalog + bundle contract (missing) | Independent per-product plans and price book; cross-product bundles with shared allowances and auditable price allocation are not proven. | Bundle definition, allocation, add/remove preview, renewal rules. |
| C11 | kiorly-marketplace (growth/CRM); kiorly-account | CRM lead attribution (existing); referral reward ledger (missing) | Provider acquisition/attribution rails exist (ADR-110); referral reward qualification/reversal ledger is not proven. | Referral attribution, qualification, reward ledger, reversal. |
| C12 | kiorly-marketplace (finance/ops reporting); kiorly-clinic (financial-intelligence) | Reporting contracts (partial) | Business metrics and reporting foundations; reproducible contracted-revenue/forecast projections with assumptions and historical error are not proven. | Model inputs, reproducible projections, error tracking. |
| C13 | kiorly-marketplace (CRM/provider-success); product usage owners | F04 customer-success and CRM contracts | Partial customer-success/health-score work (R10/R11); expansion recommendations, owner routing and acceptance are not proven. | Threshold rules, recommendation audit, owner routing, acceptance, outcome tracking. |
| C14 | kiorly-clinic (subscriptions); kiorly-commerce-kernel; products | SubscriptionStore/lifecycle (missing: pause policy/preview contract) | Subscription lifecycle, auto-renew, downgrade/reactivate and period policy; pause/resume with persisted preview and anchor rules is not proven. | Pause policy, preview persistence, resume checks, overlap prevention. |
| C15 | kiorly-marketplace (ops/support, Control Center); kiorly-account | Control Center support/SLA contracts | Support tickets and some SLA reporting scaffolds (R10/R11); versioned SLA clocks, breach visibility and one approved service credit per incident are not proven. | SLA version, clocks, breach visibility, credit approval/application. |
| C16 | kiorly-clinic (financial-intelligence); kiorly-marketplace (Control Center finance); products | F23 costing and finance contracts; missing: internal subscription-contribution view contract | Provider costing/FI foundations exist (F23, Clinic FI); the Kiorly-internal subscription-contribution view with missing-cost honesty is not proven. | Cost inputs, allocation assumptions, two-view authorization isolation. |
| C17 | kiorly-marketplace (apps/api/src/pay/pay-reconcile.service.ts, pay-ledger.ts); product ledgers | Kiorly Pay callback/statement + ledger contract | Payment reconciliation service/ledger scaffolds and product day close; full provider-statement/chargeback allocation, replay identity and suspense exceptions are not proven. | Statement import, matching rules, allocation, exceptions, replay identity. |
| C18 | kiorly-account (plans/price-indexation); kiorly-marketplace (commercial/campaigns) | Control Center commercial contracts + plan-price versions | Campaign/price-indexation surfaces exist in part; versioned experiments with stable cohorts, holdouts, mutual exclusion and rollback are not proven. | Experiment config, cohort assignment, holdout, eligibility, measurement, rollback. |

### B01–B24 supplemental acceptance

| ID | Test | Status | Owner area | Next action |
|---|---|---|---|---|
| B01 | Trial without mandate expiry | NOT_STARTED | Account/products/Kiorly Pay | define controlled-clock fixture |
| B02 | Monthly opt-in campaign math | NOT_STARTED | Account/Kiorly Pay | write controlled-clock fixture |
| B03 | Annual opt-in campaign math | NOT_STARTED | Account/Kiorly Pay | write controlled-clock fixture |
| B04 | Revocation around dispatch | NOT_STARTED | Kiorly Pay | design revocation race fixture |
| B05 | Concurrent Pay Now and workers | NOT_STARTED | Kiorly Pay + product billing | barrier/concurrency fixture |
| B06 | Capture timeout and event reorder | NOT_STARTED | Kiorly Pay | event ordering fixture |
| B07 | Decline and recovery | NOT_STARTED | Product billing + Kiorly Pay | dunning policy fixture |
| B08 | Retry budget exhausted | NOT_STARTED | Product billing + Messaging | grace/recovery fixture |
| B09 | Fallback consent and link reuse | NOT_STARTED | Kiorly Pay | capability/fallback fixture |
| B10 | Term and plan changes | NOT_STARTED | Product billing | proration fixture |
| B11 | Pause/resume/cancel | NOT_STARTED | Product billing | pause/calendar fixture |
| B12 | Usage concurrency and corrections | NOT_STARTED | Product billing (C04) | metering fixture |
| B13 | Parent with branches and incompatible entity | NOT_STARTED | Account finance (C06) | consolidation fixture |
| B14 | Bundle, referral and campaign collision | NOT_STARTED | Account/Marketplace commercial | collision fixture |
| B15 | Annual prepayment recognition | NOT_STARTED | Finance (C03) | recognition fixture |
| B16 | Settlement net and reimport | NOT_STARTED | Kiorly Pay (C17) | settlement fixture |
| B17 | Chargeback after renewal | NOT_STARTED | Kiorly Pay (C17) | chargeback fixture |
| B18 | SLA and loyalty replay | NOT_STARTED | Control Center support/Account (C15/C09) | idempotency fixture |
| B19 | Amendment, rollback and stale checkout | NOT_STARTED | Account (C05/C18) | versioning fixture |
| B20 | MRR bridge and forecasts | NOT_STARTED | Finance reporting (C12/C16) | metric fixture |
| B21 | Authorization and revocation | NOT_STARTED | Account/Control Center (C07) | authority fixture |
| B22 | Paused dispatch and queue recovery | NOT_STARTED | Kiorly Pay + queue owners | queue outage fixture |
| B23 | Acquisition to win-back | NOT_STARTED | Marketplace/Account (C11/C13/C18) | funnel fixture |
| B24 | Hosted renewal on provider sandbox | NOT_STARTED | Account/Kiorly Pay (C01/C08/C17) | hosted sandbox run; requires sandbox evidence |

Priority order from the addendum: C01, C02, C07, C08, C17 first (with minimum ledger + entitlement wiring); then C03–C06, C10, C14, C15; then C09, C11–C13, C16, C18. Keep V6 items moving while V7 dependencies resolve.
