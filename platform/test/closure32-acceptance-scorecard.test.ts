// KIORLY_CLOSURE_32 S31 — Enterprise Acceptance Scorecard generator checks.
// Proves the executable scorecard over the real frozen manifest + S27 scenario catalog:
// 32 sections, counts reconcile to the manifest's recorded row states (414 evidence-backed rows
// MERGED — 23 S22 rows: 12 documentation rows from the first pass, 9 code+test-backed enforcement
// rows (5 from the second pass, R024 offboarding from the fourth pass, R026 consent from the
// seventh pass, R028 support-view masking from the ninth pass, R012 privileged-role MFA from the
// twelfth pass), R050 loss-of-integration recovery from the thirteenth pass, and S22-R041 revocation across caches from wave 49 — plus 16 S26 rows:
// S26-R008 ADR registry from the fifth pass (generated handbook ADR index + freshness guard) and
// eleven S26 CI-gate rows from the fifteenth pass (R033 clean install, R034 typecheck, R035 build,
// R037 unit, R038 contract, R039 API, R040 persistence, R041 integration, R042 E2E, R044
// localization, R045 release compatibility — recorded green workspace main and clinic PR #317 CI
// runs; R036 lint remains NOT_STARTED (R043 accessibility advanced in wave 47); and the twentieth pass added
// S26-R020 duplicate-implementation scan (engine-product-map localDuplicates/localRoleDuplicates
// with file locations, ratcheted by R12) and S26-R025 contradictory-documentation report from
// the merged S26 discovery baseline §5 H5; the forty-second pass added S26-R032 migration conflict checks, and wave 47 added S26-R043 accessibility tests), plus 21 S29 rows advanced by the
// seventeenth pass — the versioned speculative-expansion decision register v1.0 (17 Dec 2026):
// R001 the register, R002–R014 the thirteen enumerated items with six reconsideration fields each,
// R019–R024 the six fields, and R025 the reopen rule. These 21 S29 rows are documentation-only
// in-tree evidence with pr/sha intentionally left empty until the register branch is merged by
// the integrator (no PR or merge SHA is fabricated); S29-R015–R018 (freeze / preserve / agents /
// products outcome rows) and R026–R028 (simplification checks) remain NOT_STARTED; plus 3 S21
// regional-portability rows advanced by the eighteenth evidence pass — S21-R002 regional provider
// adapters, S21-R009 market configuration and S21-R027 local validation of portable interfaces —
// in-tree code/tests passing in the recorded green workspace PR #313 run 50164605859
// (`3f17bd26`). The nineteenth pass added 29 S20 architecture/cost rows: 17 documentary rows
// from the merged S20 discovery baseline (inventories, risk analyses, proposed boundaries,
// extraction criteria and the options comparison) and 12 code+recorded-test backed reliability
// rows (contracts, outbox atomicity, idempotent consumers, bounded retries with jitter,
// dead-letter replay, backpressure, graceful degradation, delayed/duplicate events, queue
// saturation, dependency outage and recovery). The twenty-first pass added 18 S16 passport,
// identity and consent rows on merged clinic code + recorded tests (PR #317 merge bee12e70;
// g2 rows PR #319 squash 05143e17): S16-R005/R006/R007/R026 account linking, recovery, session
// revocation and device/session controls; R010/R011/R015/R016/R017/R020/R021/R022/R023/R024/
// R028/R038/R041/R043 MPI, multi-attribute identity, no phone-only merge, source links,
// reversible merge/unmerge, guardian authority, time-limited delegation, purpose/field/document
// scopes, consent receipts, withdrawal, shared household phone, revoked delegation while
// downloading, downloads/exports, and no blanket access from a common identity. The rest are
// NOT_STARTED, nothing past MERGED). The twenty-fourth pass added 5 S31 enterprise-acceptance-
// scorecard rows on the merged in-tree scorecard generator/snapshot + recorded CI tests
// (workspace PR #275 be685481, recorded green architecture main run 50245029083 at 5b21ff8e):
// R001 executable checks, R016 status vocabulary, R017 zero eligible denominator never passes,
// R045 proposed targets are not external benchmarks, R046 missing field evidence blocks a
// claim of proven commercial readiness; the other 43 S31 rows remain NOT_STARTED. The twenty-seventh
// pass added 16 S23 pricing rows: six documentary review-record rows from the merged S23 discovery
// baseline (R001–R006) and ten code+recorded-test rows on the workspace commerce kernel (PR #313
// run 50164605859) and/or clinic PR #317 (run 50147894065) — R016 grace, R017 plan changes, R019
// renewal, R020 cancellation, R021 invoices, R022 feature eligibility, R023 grandfathering, R025
// authorized preview, R026 future effective date and R073 rounding. The twenty-eighth
// pass added 3 S18 Control Center rows — R029 permission-aware admin search, R055 no unapproved
// spend (documentary) and R072 permission-filtered guide exports.
// The thirty-second pass added 11 S07 DENTAL AS A SPECIALTY rows on merged mshall/kiorly-dental
// code + recorded tests (main 05f826af82db546ff537fd4e449f7994420a2b4b, PR #44, recorded green
// `ci` push run 50190777880; photo-consent gate merged in PR #41
// f7e83e07f7bf02a5b74b8a2fcbb1a431e9335489): R001 accessible odontogram, R004 consistent FDI
// notation, R005 treatment alternatives, R009 chair scheduling, R010 clinician scheduling,
// R011 external lab tracking, R012 prosthesis tracking, R013 material consumption, R014
// material cost, R020 permitted before/after media and R023 preserve the accepted version when
// a proposal changes; the other 30 S07 rows remain NOT_STARTED.
// The thirty-third pass added 21 S08 LABORATORY TRACEABILITY rows on merged mshall/kiorly-lab code +
// recorded tests (main 9f04b71c78967cbd1d6d19daa49171ce905e4b38, PR #36; the code tree is identical to
// f547e20c17e9cf08f32740a5a20c7f45961b7d6c, PR #35, apart from three docs files; recorded green CI push
// run 50191176815 at that sha, job 154788621584 `typecheck + tests`: API unit 585/584 pass/1 skip, API
// e2e 618/618 pass, web node 213/213 pass; job 154788621209 web Playwright 30 + 18 + 2 passed): R001
// order root, R002 accession, R004 aliquot, R006 receipt, R007 worklist, R008 instrument association
// (simulated), R010 authorization, R011 release, R013 amendment, R014 unique barcode, R016 rejection,
// R017 recollection, R024 multi-stage sign-off, R025 critical acknowledgement, R026 version history,
// R031 handlers, R032 timestamps, R038 split specimens, R040 duplicate instrument message, R042 rejected
// sample and R045 preserve original report; S08 section status becomes RUNNING and the other 28 S08 rows
// and the other 1,888 rows remain NOT_STARTED.
// The thirty-fourth pass added 23 S09 RADIOLOGY AND COST rows on merged mshall/kiorly-radiology code + recorded
// tests (main 5be89e08ea96a3c1053814be1802572511bfe212, PR #39; code/tests tree identical to 0d91719f PR #38
// apart from AGENTS.md links; recorded green CI push run 50191164517 at that sha: vertical-framework 71/71,
// radiology-domain 47/47, edge-gateway 7/7, interop-fhir 6/6, adapters 39/39, test:arch 35 pass / 3 skipped of 38,
// API 477 pass / 2 skipped / 0 fail of 479, e2e:stack 25/25): R002 standalone centre, R003 RIS/PACS contracts,
// R004 DICOM, R005 modality worklists, R006 referral trace, R007 machine/resource scheduling, R008 examination
// trace, R009 study matching, R011 interpretation, R012 templates, R014 second review, R015 addendum,
// R017 controlled sharing, R018 mismatch hold, R022 revoked sharing, R024 prior signed versions preserved,
// R026 reporting cost, R031 allowlisted PACS, R034 legal holds, R035 utilisation, R036 forecasts, R038 alerts and
// R043 retrieval failure; S09 section status becomes RUNNING and the other 21 S09 rows and the other 1,865 rows
// remain NOT_STARTED.
// The thirty-fifth pass added 24 S06 PHARMACY AND HARDWARE rows on merged mshall/kiorly-pharmacy code + recorded
// tests (main 9dbad573d484971d363f41c0bc56ac825cd9be2b, PR #46; code/tests tree identical to df7be42 PR #45 apart
// from three docs links; recorded green CI push run 50191191266 at that sha: API unit 638 tests / 637 pass / 1 skipped,
// API e2e 663/663 pass, web node 173/173 pass; job 154788671552 web Playwright 31 + 18 + 2 passed): R001 keyboard and
// barcode-first sale, R003 park/resume, R005 split tender, R006 partial returns, R009 receipt recovery, R010 drawer,
// R011 shift open/close, R014 queue uniquely identified operations, R016 reconcile after reconnect, R017 never infer
// payment approval offline, R019 expiry tracking, R021 units and conversion rounding, R026 branch transfer in transit,
// R028 negative-stock policy, R031 adjustments with approval, R036 real margin after discounts, R038 purchase price
// changes, R039 payable aging, R041 partial counts, R043 shift sales, R044 sale affects exact batches and original
// costs, R047 pack-to-unit conversion, R048 recall while reserved and R074 old sales charts around Cairo midnight
// and DST; S06 section status becomes RUNNING and the other 51 S06 rows and the other 1,841 rows remain NOT_STARTED.
// The thirty-sixth pass added 10 S10 NURSING AND HOME CARE rows on merged mshall/kiorly-clinic code + recorded
// tests (PR #317 merge bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac, recorded green CI run 50147894065; nurse tree
// identical at origin/main 5e04ea8f; family-grant cross-check from marketplace ci run 50243330400 at 5a01c2c5):
// R003 credentials, R007 recurring visits, R011 offer/accept, R015 check-in/out, R023 scoped revocable family
// coordination, R024 location retention, R027 overlapping shifts, R029 reassignment while offline, R033 family
// access revoked and R036 one accountable assignment; S10 section status becomes RUNNING and the other 29 S10 rows
// and the other 1,813 rows remain NOT_STARTED.
// The thirty-seventh pass added 18 S11 MARKETPLACE LIQUIDITY, TRUST AND REPEAT USE rows on merged
// mshall/kiorly-marketplace code + recorded green `ci` main run 50243330400 at 5a01c2c5 (plus run
// 50115691396 at PR #337 merge 555a312f): R001 useful supply per neighborhood (supply report +
// independent fixture), R014 fee incl. home surcharge itemized with computed total, R017 localized
// sponsored label with no rank effect, R020 single slot truth across direct/marketplace origins,
// R021 reservation expiry, R022 concurrent booking protection, R023 slot/booking reconciliation,
// R024 stale suppression, R028 simultaneous direct+marketplace race, R031 provider-cancel refund,
// R034 verified-visit review eligibility, R035 review moderation, R037 complaint tracking,
// R041 family profiles, R042 follow-ups, R047 reminders, R049 user-chosen referral provider and
// R050 repeat metrics within permitted boundaries; the other 34 S11 rows remain NOT_STARTED.
// The thirty-ninth pass (wave 39, parallel: W266 S01, W267 S05, W268 S15, W269 S30) added 55 rows,
// none past MERGED: 33 S01 EXECUTIVE REALITY CHECK rows on the merged dated S01 product inventory
// (_docs/closure-32/discovery/S01_PRODUCT_INVENTORY_2026-12-17.md, PR #269
// cb7e739823794eeb87b3ba35a2939b30701d114b; merged documentation evidence only, testIds [],
// no hosted/live verification), 8 S05 CLINIC OPERATIONS AND PRACTITIONER COMPENSATION rows on
// merged mshall/kiorly-clinic code + recorded green CI run 50279152451 at PR #333 merge
// ffd0075545fa6167bcc1406fe6f5daa2b2aef4f2, and 14 S15 FINANCE THAT OWNERS CAN USE rows on merged
// clinic/workspace code + recorded tests (PR #313 f71b7764, PR #97 e6ff3dc5, PR #302 f985fd40,
// PR #69 2d73df50), with deployedBuild empty; S30 advanced 0/62 and all 62 S30 rows remain NOT_STARTED.
// S01 becomes RUNNING (33/39), S05 RUNNING (8/59) and S15 RUNNING (14/79); S30 stays NOT_STARTED.
// 24 sections now carry manifest status RUNNING and 8/32 remain NOT_STARTED.
// The fortieth pass (wave 40, parallel: W275 S02, W276 S03, W277 S13, W278 S32) added 8 rows,
// none past MERGED: 8 S13 MIGRATION HUB AS A STANDALONE SHARED SERVICE rows — S13-R008/R009/R010/
// R011/R012 on the merged S13 discovery baseline (_docs/closure-32/discovery/
// S13_BASELINE_2026-12-17.md, PR #272 ca502c7b424e74267c975b75d23d8d1d5ed55ab2; documentation
// evidence only, testIds []) and S13-R035/R040/R041 on merged mshall/kiorly-migration-hub PR #7
// code + recorded tests (merge 1632d3820c0f47c50c9de2d1de7f9d7155831d7a; evidenceUri
// _docs/closure-32/discovery/wave40-s13.md; testIds packages/migration-core/src/i18n/i18n.node.test.ts
// and packages/i18n-catalogue/src/mixed-language.node.test.ts), deployedBuild empty; S02 advanced
// 0/27, S03 0/23 and S32 0/34 (all their rows remain NOT_STARTED). S13 becomes RUNNING (8/102).
// 25 sections now carry manifest status RUNNING and 7/32 remain NOT_STARTED.
// The forty-first pass (wave 41, parallel: W283 S14, W284 S18, W285 S23, W286 S24) added 2 rows,
// none past MERGED: S23-R070 stacked discounts on merged mshall/kiorly-marketplace PR #364 code
// + recorded tests (merge 903ace4d1fa41e285c318ed403e231b2d7c21542; evidenceUri
// _docs/closure-32/discovery/wave41-s23.md; testIds apps/api/src/ops/control-center-commercial-lifecycle.unit.spec.ts
// and apps/api/src/site-plans/offers.unit.spec.ts) and S24-R024 follow-up on merged
// mshall/kiorly-marketplace PR #360 code + recorded tests (merge
// 70fbe86dd661c728a2c0e4ae0e3c7c7b7847f314; evidenceUri _docs/closure-32/discovery/wave41-s24.md;
// testIds apps/api/test/control-center-r11-09-followup-scheduler.int.spec.ts,
// apps/api/src/ops/provider-followup-scheduler.unit.spec.ts,
// apps/api/test/control-center-r11-05-followup-facts.int.spec.ts,
// apps/api/test/control-center-customer-success.int.spec.ts and
// apps/api/src/ops/control-center-customer-success.unit.spec.ts), deployedBuild empty; S14 advanced
// 0/69 and S18 0/76 (all their rows remain NOT_STARTED). S23 stays RUNNING (17/74) and S24 stays
// The forty-second pass (wave 42, parallel: W290 S06, W291 S31, W292 S19, W293 S26) added 8 rows,
// none past MERGED: 7 S19 FEATURE FLAGS AND SAFETY rows on merged mshall/kiorly-marketplace code +
// recorded tests (evidenceUri _docs/closure-32/discovery/wave42-s19.md; S19-R015 ordinary UX
// defaults and S19-R016 reporting defaults on PR #307 3750568e; S19-R034 flag definition drift on
// PR #346 8041a1c6; S19-R038 ON cannot bypass consent on PR #298 bc4d7815; S19-R039 ON cannot
// bypass payment readiness on PR #334 80fae59a; S19-R047 old clients and S19-R048 current clients
// degrade safely on PR #355 8ada23d1; testIds are listed in the wave-42 expected block below) and
// S26-R032 migration conflict checks on merged mshall/kiorly-marketplace PR #378
// e6616794e393ca5ff666e30e4f237ce9f2b4a5b6 (evidenceUri
// _docs/closure-32/discovery/wave42-s26.md; testIds the five growth-*-schema integration specs in
// apps/api/test/), deployedBuild empty; S06 advanced 0/51 and S31 advanced 0/43 (all their remaining
// rows stay NOT_STARTED). S19 stays RUNNING (13/48) and S26 stays RUNNING (15/56). 25 sections carry
// manifest status RUNNING and 7/32 remain NOT_STARTED. The seven S19 evidenceUri values are the
// in-tree merged wave-42 worker report: the worker proposal named sibling-repository test paths
// (apps/api/test/..., apps/mobile/...) that do not exist in this workspace, so the integrator
// normalized evidenceUri to the in-tree report and kept the strict on-disk existence guard intact;
// the sibling test paths remain recorded in testIds.
// The forty-third pass (wave 43, parallel: W297 S20, W298 S25, W299 S28, W300 S11) added 5 rows,
// none past MERGED: 2 S20 ARCHITECTURE AND UNIT COST rows — S20-R022 infrastructure cost inventory
// on merged mshall/kiorly-clinic PR #336 c307b55177836d5729d3c7ebf980583f1eb03f11 (provider-sites
// cost sheet + versioned price file) and S20-R065 modelled estimates labelled separately from
// invoices on merged mshall/kiorly-marketplace PR #304 5c2cbf337ed17306345e72bafb99e2d2ec131dfb
// (wired by PR #307 3750568ec490bc6fc3bf01f845e6b4cc10c025d9) — and 3 S25 SCALABLE SUPPORT rows on
// merged mshall/kiorly-marketplace code + recorded tests from main ci run 50371434734 at
// e6616794e393ca5ff666e30e4f237ce9f2b4a5b6: S25-R003 public status board (PR #118 7c49dcfa),
// S25-R011 repeat issue detection (PR #303 3513ed59) and S25-R014 explainable customer health
// (PR #378 e6616794). evidenceUri is _docs/closure-32/discovery/wave43-s25.md for the three S25
// rows and _docs/closure-32/discovery/wave43-s20.md for the two S20 rows. S28 (W299, 0/35) and
// S11 (W300, 0/34) advanced none and all their remaining rows stay NOT_STARTED. S20 stays RUNNING
// (31/70) and S25 stays RUNNING (9/44); S28 stays RUNNING (10/45) and S11 stays RUNNING (18/52).
// 25 sections carry manifest status RUNNING and 7/32 remain NOT_STARTED. The two S20 evidenceUri
// values are the in-tree merged wave-43 worker report: the worker proposal named sibling-repository
// paths (_docs/provider-domains/COST_SHEET.md in the clinic repo and
// apps/api/src/ops/control-center-cost-lines.ts in the marketplace repo) that do not exist in this
// workspace, so the integrator normalized evidenceUri to the in-tree report and kept the strict
// on-disk existence guard intact; S20-R022 keeps its proposed testIds [] and S20-R065 keeps its
// three sibling test paths in testIds.
// The forty-fourth pass (wave 44, re-evaluation: W311 S19 after D-34 flag governance) added 2 rows,
// none past MERGED: 2 S19 FEATURE FLAGS AND SAFETY rows on merged mshall/kiorly-marketplace PR #397
// merge d146f35190dc13cfd22179db01df29d2c849d88b (D-34 flag-governance register; evidenceUri
// _docs/closure-32/discovery/wave44-s19.md, the in-tree merged worker report named by the proposal,
// so no normalization was needed): S19-R006 flag owner (owner on every register row — explicit for
// the 24 S19 flags, policy-default from flagOwner(product) for the rest — and OWNERLESS audit
// finding for a blank owner) and S19-R007 flag purpose (purpose on every register row — bespoke
// for the 24 explicit flags, policy-default from whenOff for the rest — and PURPOSE_MISSING for an
// empty or key-only purpose); testIds are apps/api/src/control-plane/flag-governance.unit.spec.ts,
// apps/api/src/control-plane/flag-governance.ts and apps/api/src/control-plane/flags.service.ts in
// the sibling Marketplace repo. The other 33 S19 NOT_STARTED rows stay NOT_STARTED; S19 stays
// RUNNING (15/48) and all section statuses are unchanged (25 RUNNING, 7/32 NOT_STARTED). Recorded
// main ci run 50430059539 for d146f351 was still pending with no jobs at evaluation time; the
// tests were read in the merged tree and not executed here, and deployedBuild stays empty.
// The forty-sixth pass (wave 46, parallel 7: S13, S04, S18, S27, S14, S15, S30) added 3 rows,
// none past MERGED: 3 S13 MIGRATION HUB AS A STANDALONE SHARED SERVICE rows on merged
// mshall/kiorly-migration-hub PR #10 merge e38c88b50bd0206cbb7e7dadab9b6e2862a44998 (recorded
// green main CI run 50437821112): S13-R002 Migration Hub owns its own jobs (durable append-only
// single-node file journal with version CAS, lease tokens + fencing, idempotency key,
// transactional outbox and durable job IDs; SIGKILL restart e2e reaches CUTOVER_APPROVAL; testIds
// apps/migration-api/src/job-journal.node.test.ts, apps/migration-api/src/job-orchestrator.node.test.ts,
// apps/migration-api/src/http-jobs.node.test.ts and tests/e2e/hub-http-restart-journey.node.test.ts in
// the sibling Hub repo), S13-R013 historical type-check fixes rerun at current head (CI typecheck
// step; testIds []) and S13-R014 the F10 defect set linked fix + CI typecheck regression gate
// (testIds []); evidenceUri _docs/closure-32/discovery/wave46-s13.md (the in-tree merged worker
// report named by the proposal, so no normalization was needed; the strict on-disk existence guard
// is unchanged), repoPath mshall/kiorly-migration-hub, pr "10", deployedBuild "". The other 91 S13
// rows remain NOT_STARTED; S04 (0/77), S18 (0/76), S27 (0/72), S14 (0/69), S15 (0/65) and S30
// (0/62) advanced none and all their remaining rows stay NOT_STARTED. Section statuses are
// unchanged: S13 stays RUNNING (11/91); 25 sections RUNNING, 7/32 NOT_STARTED.
// The forty-seventh pass (waves 47–49, parallel 21 sections) added 18 rows, none past MERGED:
// 12 S24 ACQUISITION THROUGH RETAINED USAGE rows on merged mshall/kiorly-marketplace PR #404
// 6012d2e380 (R030–R040 active-usage definitions/exclusions) and PR #401 3a48cb00 (R025 rejection
// reason); 3 S25 SCALABLE SUPPORT rows on PR #405 68685317 (R012 root-cause classification,
// R033 recurring-failure test, R035 repeated issues link to product defects); 1 S22 SECURITY,
// PRIVACY AND RECOVERY row on PR #394 ce7f7e4c (R041 revocation across caches); 1 S26 ENGINEERING
// GOVERNANCE row on PR #391 14388155 (R043 accessibility tests); and 1 S31 ENTERPRISE ACCEPTANCE
// SCORECARD row on PR #407 31b3c9e6 (R041 track reopen rates). evidenceUri is the in-tree merged
// worker report named by each proposal (wave47-s24.md, wave47-s26.md, wave47-s31.md, wave48-s25.md,
// wave49-s22.md), so no normalization was needed and the strict on-disk existence guard is
// unchanged. All 18 rows have testIds; deployedBuild "". The other 48 S24, 32 S25, 32 S22, 40 S26
// and 42 S31 rows remain NOT_STARTED; the other 16 sections advanced none. Section statuses are
// unchanged: S24 RUNNING (16/48), S25 RUNNING (12/32), S22 RUNNING (23/32), S26 RUNNING (16/40),
// S31 RUNNING (6/42); 25 sections RUNNING, 7/32 NOT_STARTED. Totals 389 MERGED / 1,712 NOT_STARTED.
// The fifty-fifth pass (wave 55, parallel: S11, S32, S19, S22; 20 Dec 2026) added 2 rows, none past MERGED:
// 2 S19 FEATURE FLAGS AND SAFETY rows on merged mshall/kiorly-clinic PR #366 merge
// 10bfc2783c3a53a5282fd4256449df1aabdd23d0 (last-known-good flag cache hardening; evidenceUri
// _docs/closure-32/discovery/wave55-s19.md, the in-tree merged worker report named by the proposal,
// so no normalization was needed): S19-R029 stale caches (bounded staleness KIORLY_FLAGS_MAX_STALE_MS,
// states UNMANAGED/COLD/FRESH/STALE/EXPIRED, cache metrics, signature verification, poll breaker;
// control-plane-down drill serves STALE to launch-locked and ordinary flags, EXPIRED holds launch-locked
// OFF only, recovery restores FRESH/version 8/launch-locked effective, tampered cache ignored) and
// S19-R032 outage fallback (managed cold start COLD with launchLockedHeldOff true and launch-locked OFF;
// synthetic control-plane-down outage keeps ordinary clinic.ops_depth_v4 effective while STALE, fails
// launch-locked/high-impact flags OFF once EXPIRED, ignores a signature-failed cache as COLD and restores
// on refresh); the three sibling Clinic test/source paths remain testIds, deployedBuild is "". The other
// 31 S19 rows stay NOT_STARTED; S11 (0/34), S32 (0/34) and S22 (0/32) advanced none and all their remaining
// rows stay NOT_STARTED. Section statuses unchanged (25 RUNNING, 7/32 NOT_STARTED); S19 stays RUNNING
// (17/48). Totals 391 MERGED / 1,710 NOT_STARTED.
// The fifty-sixth pass (wave 56, parallel: S25, S21, S07, S10; 20 Dec 2026) added 13 rows, none past MERGED:
// 8 S10 NURSING AND HOME CARE rows on merged mshall/kiorly-marketplace PR #412 merge
// 9d0686a3ebccb3acedb51b855f55213dd605dad6 (V6-L Nursing adapter; evidenceUri
// _docs/closure-32/discovery/wave56-s10.md, the in-tree merged worker report named by the proposal,
// so no normalization was needed; tests apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts):
// S10-R008 package consumption, R013 cancellation recovery, R014 replacement handoff, R026 credential
// and eligibility enforcement, R030 staff no-show, R031 patient no-access, R035 exactly-once completion
// and R039 single consumed delivered visit; 5 S07 DENTAL AS A SPECIALTY rows on merged
// mshall/kiorly-marketplace PR #414 merge b9b248e2fc38de7b1ae22633c4d4c69e8fe85a19 (V6-H Dental
// private-pay adapter; evidenceUri _docs/closure-32/discovery/wave56-s07.md): S07-R015 plan deposits,
// R016 instalment schedule and partial refunds, R017 delegated payer, R018 delegated-payer scope and
// R036 plan revision after a deposit. S25 advanced 0 (R028 candidate excluded: the Care Hub
// resolution case is patient/passport-facing, not the provider end user SupportTicket persona, and the
// provider confirm/reopen surface remains absent) and S21 advanced 0 (31 negatives). S07 stays RUNNING
// (16/41), S10 RUNNING (18/39), S25 RUNNING (12/44), S21 RUNNING (3/34); section statuses unchanged
// (25 RUNNING, 7/32 NOT_STARTED). Totals 404 MERGED / 1,697 NOT_STARTED.
// The fifty-seventh pass (wave 57, parallel: S16, S12, S08, S02; 20 Dec 2026) added 7 rows, none past MERGED:
// 3 S16 PASSPORT, IDENTITY AND CONSENT rows — S16-R003 validate any existing provider switch on merged
// mshall/kiorly-account PR #70 merge 6b3df396e8742571ec3ee8c0c18ba6f2617e6e89 (tests
// packages/idp-provider/test/migration-engine.test.ts and packages/idp-provider/test/modes.test.ts;
// evidenceUri _docs/closure-32/discovery/wave57-s16.md), S16-R004 validate issuer isolation on merged
// mshall/kiorly-account PR #81 merge 8efec53094c0c9d30b00f04d1696dad1410a436e (tests
// packages/idp-provider/test/token-verification-security.test.ts and
// packages/idp-provider/test/effective-config.test.ts; evidenceUri _docs/closure-32/discovery/wave57-s16.md)
// and S16-R013 implement matching confidence on merged mshall/kiorly-patient-identity PR #5 merge
// dcecc33077a7cc8489f6696cae1f2900b538c514 (test test/matching.test.ts; evidenceUri
// _docs/closure-32/discovery/wave57-s16.md); 4 S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST rows —
// S12-R001 publish data-use matrix on merged mshall/kiorly-clinic PR #363 merge
// f6e287915f83c926a9c2b99cddad17e28c308d36 (test apps/api/src/compliance/data-use-matrix.node.test.ts),
// S12-R012 preserve provider control of published prices on merged mshall/kiorly-marketplace PR #408
// merge 521ad81135fcda9f275b291b12db2acad8a6dda7 (test apps/api/src/provider-site-clinic/clinic-site.unit.spec.ts),
// S12-R013 preserve provider control of published services on merged mshall/kiorly-marketplace PR #414
// merge b9b248e2fc38de7b1ae22633c4d4c69e8fe85a19 (test apps/api/src/provider-site-dental/dental-site.unit.spec.ts)
// and S12-R014 preserve provider control of published inventory on merged mshall/kiorly-marketplace PR #413
// merge e87f931d3c423e964d16e966b644283946deab8c (tests apps/api/src/provider-site-pharmacy/pharmacy-site.unit.spec.ts
// and apps/api/test/provider-site-pharmacy.int.spec.ts); all four S12 evidenceUri
// _docs/closure-32/discovery/wave57-s12.md. S08 advanced 0 (28 negatives) and S02 advanced 0 (27 negatives).
// S16 stays RUNNING (21/43), S12 stays RUNNING (10/30); section statuses unchanged (25 RUNNING,
// 7/32 NOT_STARTED). Totals 411 MERGED / 1,690 NOT_STARTED.
// The fifty-eighth pass (wave 58, parallel: S03, S09, S29, S01; 20 Dec 2026) added 3 rows, none past MERGED:
// 3 S03 PRODUCT IDENTITY AND VALUE rows — S03-R002 Clinic value proposition: booking through collection on merged
// mshall/kiorly-clinic PR #376 merge ef4ee67a06ff7ac3f1e29d643eedc85851d1730c (split-screen sign-in brand panel
// auth.authHero; no testIds; evidenceUri _docs/closure-32/discovery/wave58-s03.md), S03-R004 Dental value
// proposition: plan and installments on merged mshall/kiorly-dental PR #44 merge
// 05f826af82db546ff537fd4e449f7994420a2b4b (sign-in aside.kui-pane; tests test/brand.test.ts and
// apps/dental-api/test/world-class-2.e2e.test.ts; evidenceUri _docs/closure-32/discovery/wave58-s03.md) and
// S03-R006 Radiology value proposition: examination and report on merged mshall/kiorly-radiology PR #39 merge
// 5be89e08ea96a3c1053814be1802572511bfe212 (sign-in aside.kui-pane; tests apps/api/test/structured-reporting.e2e.test.ts,
// apps/api/test/ris.e2e.test.ts, apps/api/test/web-ris.e2e.test.ts and packages/adapters/test/dicomweb-orthanc.test.ts;
// evidenceUri _docs/closure-32/discovery/wave58-s03.md). S09 advanced 0 (21 negatives), S29 advanced 0
// (7 negatives) and S01 advanced 0 (6 negatives). S03 enters RUNNING (3/23); S09 stays RUNNING (23/44),
// S29 stays RUNNING (21/28), S01 stays RUNNING (33/39); section statuses now 26 RUNNING, 6/32 NOT_STARTED
// (S02, S04, S17, S27, S30, S32). Totals 414 MERGED / 1,687 NOT_STARTED.
// Pending
// metrics carry the 13 required fields as NOT_YET_MEASURED, zero eligible
// denominator is INSUFFICIENT_DATA (never PASS), and invalid/missing input is rejected with a
// non-zero CLI exit.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  DEFAULT_CATALOG_PATH,
  DEFAULT_MANIFEST_PATH,
  METRIC_RECORD_FIELDS,
  PENDING_VALUE,
  REPO_ROOT,
  SMALL_GROUP_SUPPRESSION_THRESHOLD,
  STATUSES,
  ScorecardInputError,
  aggregateStatus,
  applySmallGroupSuppression,
  buildScorecard,
  evaluateMetric,
  generateScorecard,
  renderMarkdown,
  validateInputs,
} from "../qualification/closure32/acceptance-scorecard.mjs";

const HERE = import.meta.dirname;
const GENERATOR = join(HERE, "..", "qualification", "closure32", "acceptance-scorecard.mjs");
const MANIFEST_FILE = join(REPO_ROOT, DEFAULT_MANIFEST_PATH);
const CATALOG_FILE = join(REPO_ROOT, DEFAULT_CATALOG_PATH);
const SNAPSHOT_FILE = join(REPO_ROOT, "_docs", "closure-32", "acceptance", "CLOSURE32_ACCEPTANCE_SCORECARD_2026-12-17.md");

const manifest = JSON.parse(readFileSync(MANIFEST_FILE, "utf8"));
const catalog = JSON.parse(readFileSync(CATALOG_FILE, "utf8"));
const FIXED_NOW = "2026-12-17T00:00:00.000Z";
const scorecard = generateScorecard({ generatedAt: FIXED_NOW });

const EXPECTED_FIELDS = [
  "definition",
  "numerator",
  "denominator",
  "exclusions",
  "source",
  "timeZone",
  "segmentation",
  "observationWindow",
  "minimumEvidence",
  "timestamp",
  "owner",
  "target",
  "confidence",
];

const SPAWN_OPTIONS = { cwd: REPO_ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 };

function withTempDir(fn: (dir: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), "closure32-scorecard-"));
  try {
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("closure32 S31: scorecard over the real manifest reports 32 sections, counts reconcile with manifest states, nothing past MERGED, S31 all NOT_STARTED", () => {
  assert.equal(scorecard.schema, "KIORLY_CLOSURE_32_S31_ACCEPTANCE_SCORECARD");
  assert.equal(scorecard.sections.length, 32);
  assert.deepEqual(
    scorecard.sections.map((section: any) => section.id),
    Array.from({ length: 32 }, (_, i) => `S${String(i + 1).padStart(2, "0")}`),
  );

  // Denominator: the frozen manifest has 1,716 section rows + 385 cross-cutting S00 rows.
  assert.equal(scorecard.totals.sectionRows, manifest.rows.length);
  assert.equal(scorecard.totals.sectionRows, 1716);
  assert.equal(scorecard.totals.crossCuttingRows, manifest.crossCutting.rows.length);
  assert.equal(scorecard.totals.crossCuttingRows, 385);
  assert.equal(scorecard.totals.totalRows, manifest.rows.length + manifest.crossCutting.rows.length);
  assert.equal(scorecard.totals.totalRows, 2101);

  // Per-section counts equal the manifest's recorded results and sum to the row count.
  let countedTotal = 0;
  for (const section of scorecard.sections) {
    const actual = manifest.rows.filter((row: any) => row.section === section.id);
    assert.equal(section.rowCount, actual.length, `${section.id} rowCount`);
    const expected: Record<string, number> = {};
    for (const state of manifest.states) expected[state] = 0;
    for (const row of actual) expected[row.result] = (expected[row.result] ?? 0) + 1;
    assert.deepEqual(section.counts, expected, `${section.id} counts equal the manifest's recorded results`);
    const counted = Object.values(section.counts).reduce((sum, n: any) => sum + n, 0);
    assert.equal(counted, section.rowCount, `${section.id} counts sum`);
    countedTotal += counted;
  }
  assert.equal(countedTotal, manifest.rows.length);
  assert.equal(
    Object.values(scorecard.totals.sectionRowCounts).reduce((sum, n: any) => sum + n, 0),
    scorecard.totals.sectionRows,
  );

  // Current recorded state: the first evidence-backed pass advanced 12 S22 documentation rows to
  // MERGED; the second conservative pass added 5 code+test-backed enforcement rows (R013-R017);
  // the fourth pass added R024 offboarding (staff offboarding revokes sessions/access, denial
  // recorded by tests); the fifth pass added S26-R008 ADR registry (generated handbook decisions
  // index linking the workspace ADR files, guarded by a passing freshness test); the seventh pass
  // added S22-R026 consent (an operation is denied without consent and allowed with recorded
  // consent in merged tests); the ninth pass added S22-R028 support-view masking (the default
  // masked support chart nulls/masks id, MRN, EN/AR names, gender, phone, nationalId and DOB/email,
  // and a test scans the chart JSON for raw identifiers); the twelfth pass added S22-R012 MFA for
  // privileged roles (clinic PR #317 moves enforcement to an APP_INTERCEPTOR after authentication,
  // wiring test + NestFactory HTTP probe: 401 without MFA past grace, 200 after mfaEnabled); the
  // thirteenth pass added S22-R050 loss-of-integration recovery (clinic PR #116 professional-calendar
  // sync outage test: 503 keeps the rows and returns {sent:0, complete:false}, next pass returns
  // {sent:2, complete:true}; plus PR #123 earnings sync, PR #144 eRx signing-provider outage/unknown
  // outcome, and recorded local xp/W9 integration-loss recovery runs); the fifteenth pass added
  // eleven S26 CI-gate rows — R033 clean install, R034 typecheck, R035 build, R037 unit tests,
  // R038 contract tests, R039 API tests, R040 persistence tests, R041 integration tests, R042 E2E
  // tests, R044 localization tests and R045 release compatibility tests — each backed by the
  // recorded green workspace `architecture` main run 50164605859 (PR #313 `3f17bd26`) and/or the
  // clinic PR #317 `CI test` run 50147894065 (merged `bee12e70`), with the workflow files and test
  // files cited in the rows; R036 lint and R043 accessibility remain NOT_STARTED. The sixteenth
  // pass added six S19 feature-flag rows — R023 production recommendation only and R024 no live
  // change (the merged S19 discovery baseline recommendation/read-only record), R025 global
  // precedence and R031 cyclic dependencies (merged shared flag-gate + Clinic synthetic tests, and
  // recorded green PR #313 / PR #317 runs), R035 ON cannot bypass role and R036 ON cannot bypass
  // contract (merged Clinic integration tests that force a capability flag ON while an
  // unauthorised role / ineligible plan is still denied). The seventeenth pass added 21 S29
  // rows: the speculative-expansion decision register v1.0 (R001), its 13 enumerated items
  // R002–R014 with the six reconsideration fields, the six field rows R019–R024 and the reopen
  // rule R025 — in-tree documentation evidence with pr/sha empty until the branch is merged;
  // S29-R015–R018 and R026–R028 remain NOT_STARTED. The eighteenth pass added three S21 regional-
  // portability rows backed by in-tree code/tests and the recorded green PR #313 run 50164605859
  // (3f17bd26): S21-R002 regional provider adapters (SecretStorePort AWS Secrets Manager + Huawei
  // CSMS adapters and the S3-compatible object-store adapter with fake-transport contract tests),
  // S21-R009 market configuration (versioned country-policy document; tests change regulatory
  // configuration and observe the decided effect), and S21-R027 local validation of portable
  // interfaces (attached scenario-J run output: command, date, PASS — J1–J6). The nineteenth
  // pass added 29 S20 architecture/cost rows — 17 documentary rows from the merged S20 discovery
  // baseline and 12 code+recorded-test backed reliability rows (workspace PR #313 run
  // 50164605859 and/or clinic PR #317 run 50147894065). The twentieth pass added 2 more S26
  // rows — R020 duplicate-implementation scan (engine-product-map localDuplicates/
  // localRoleDuplicates with locations, ratcheted by R12) and R025 contradictory-documentation
  // report (merged S26 discovery baseline §5 H5). The twenty-first pass added 18 S16 rows (see above).
  // The twenty-fourth pass added 5 S31 rows (see above). The twenty-fifth pass added 3 S24 rows
  // (S24-R021 delegated setup, S24-R022 staff invitation, S24-R027 activation checklist) on merged
  // clinic code + recorded tests at PR #317 merge bee12e70 (CI run 50147894065). The twenty-sixth pass added 6 S25 support rows
  // (R007 ticket intake, R009 role training, R013 onboarding progress, R024 ticket status, R026 ticket SLA, R027 ticket escalation)
  // on merged clinic code + recorded tests at PR #317 merge bee12e70 (CI run 50147894065). The twenty-seventh pass added 16 S23 pricing rows — six documentary review-record rows from the merged S23 discovery baseline (R001–R006) and ten code+recorded-test rows on the workspace commerce kernel (PR #313 run 50164605859) and/or clinic PR #317 (run 50147894065): R016 grace, R017 plan changes, R019 renewal, R020 cancellation, R021 invoices, R022 feature eligibility, R023 grandfathering, R025 authorized preview, R026 future effective date and R073 rounding. The twenty-eighth pass added 3 S18 Control Center rows — R029 permission-aware Control Center admin search (merged kiorly-marketplace code+tests, PR #151 `27e24de7` / denial test PR #271 `e4c48add`, green main CI run 50243330400), R055 no unapproved spend (documentary evidence in the merged S18 discovery baseline, workspace PR #272 `ca502c7b`, corroborated by merged WS-C `Docs/recovery/C_PROGRESS.md` at kiorly-marketplace PR #317 `a9e6f11b`) and R072 permission-filtered guide exports (merged kiorly-marketplace Help Center PR #318 `5ce9b6c4`, green main CI run 50243330400, plus in-tree `platform/kfb-guides/delivery/filter.test.ts` re-run 18/18 here); the other 76 S18 rows and the other 1,955 rows remain NOT_STARTED. The thirtieth pass added 19 S14 Kiorly Pay / subscriptions rows on merged kiorly-marketplace code+tests (PR #351 `5a01c2c5`, recorded green `ci` main run 50243330400), kiorly-pay-contract code+tests (PR #1 `050dca2c`, ci run 49001398125) and clinic code+tests (PR #317 `bee12e70`, run 50147894065): R007 fake adapter, R019 balanced double-entry journal, R020 integer minor units per currency, R021 immutable postings, R022 compensating entries, R024 idempotency, R025 payment lifecycle, R026 provider event verification, R028 controlled replay, R029 reconciliation, R031 suspense queue, R032 disputes, R038 refunded amount tracking, R039 disputed amount tracking, R041 never paid from client return, R045 recurring cancellation, R050 credit balance, R052 reserve/commit/release (provider promotional credit holds), R059 refund; S14 section status becomes RUNNING (19 MERGED / 69 NOT_STARTED) and the other 1,926 rows remain NOT_STARTED.
  // Scorecard totals must equal the manifest's own counts.
  const allRows = [...manifest.rows, ...manifest.crossCutting.rows];
  const manifestCounts: Record<string, number> = {};
  for (const state of manifest.states) manifestCounts[state] = 0;
  for (const row of allRows) manifestCounts[row.result] += 1;
  assert.deepEqual(scorecard.engineeringStatus.counts, manifestCounts);
  assert.deepEqual(scorecard.totals.counts, manifestCounts);
  assert.equal(manifestCounts.MERGED, 414);
  assert.equal(manifestCounts.NOT_STARTED, 1687);
  assert.equal(scorecard.totals.sectionRowCounts.MERGED, 414);
  assert.equal(scorecard.totals.sectionRowCounts.NOT_STARTED, 1302);
  assert.equal(scorecard.totals.crossCuttingRowCounts.NOT_STARTED, 385);
  assert.equal(scorecard.totals.crossCuttingRowCounts.MERGED, 0);
  assert.equal(scorecard.engineeringStatus.overall, "NON_NOT_STARTED_ROWS_PRESENT");
  assert.equal(scorecard.engineeringStatus.allRowsNotStarted, false);
  // S01, S03, S05, S06, S07, S08, S09, S10, S11, S12, S13, S14, S15, S16, S18, S19, S20, S21, S22, S23, S24, S25, S26, S28, S29 and S31 are the sections whose manifest status is RUNNING (partial:
  // 33 MERGED of 39 S01 rows, 3 MERGED of 23 S03 rows, 8 MERGED of 59 S05 rows, 24 MERGED of 75 S06 rows, 16 MERGED of 41 S07 rows, 21 MERGED of 49 S08 rows, 23 MERGED of 44 S09 rows, 18 MERGED of 39 S10 rows, 18 MERGED of 52 S11 rows, 10 MERGED of 30 S12 rows, 11 MERGED of 102 S13 rows, 19 MERGED of 88 S14 rows,
  // 14 MERGED of 79 S15 rows, 21 MERGED of 43 S16 rows, 3 MERGED of 79 S18 rows, 17 MERGED of 48 S19 rows, 31 MERGED of 70 S20 rows, 3 MERGED of 34 S21 rows, 23 MERGED of 55 S22 rows,
  // 17 MERGED of 74 S23 rows, 16 MERGED of 64 S24 rows, 12 MERGED of 44 S25 rows, 16 MERGED of 56 S26 rows, 10 MERGED of 45 S28 rows,
  // 21 MERGED of 28 S29 rows and 6 MERGED of 48 S31 rows); the other 6 section-level statuses remain NOT_STARTED
  // (S02, S04, S17, S27, S30, S32).
  assert.equal(manifest.sections.find((section: any) => section.id === "S01").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S01").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S03").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S03").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S05").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S05").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S06").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S06").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S07").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S07").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S08").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S08").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S09").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S09").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S10").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S10").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S11").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S11").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S14").status, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S15").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S15").manifestStatus, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S14").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S16").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S16").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S18").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S18").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S19").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S19").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S20").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S20").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S21").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S21").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S22").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S22").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S26").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S26").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S29").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S29").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S31").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S31").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S24").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S24").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S25").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S25").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S23").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S23").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S28").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S28").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S12").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S12").manifestStatus, "RUNNING");
  assert.equal(manifest.sections.find((section: any) => section.id === "S13").status, "RUNNING");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S13").manifestStatus, "RUNNING");
  assert.equal(scorecard.engineeringStatus.sectionsWithManifestStatusNotStarted, 6);
  assert.equal(manifest.sections.find((section: any) => section.id === "S30").status, "NOT_STARTED");
  assert.equal(scorecard.sections.find((section: any) => section.id === "S30").manifestStatus, "NOT_STARTED");
  const s01Counts = scorecard.sections.find((section: any) => section.id === "S01").counts;
  assert.equal(s01Counts.MERGED, 33);
  assert.equal(s01Counts.NOT_STARTED, 6);
  const s03Counts = scorecard.sections.find((section: any) => section.id === "S03").counts;
  assert.equal(s03Counts.MERGED, 3);
  assert.equal(s03Counts.NOT_STARTED, 20);
  const s05Counts = scorecard.sections.find((section: any) => section.id === "S05").counts;
  assert.equal(s05Counts.MERGED, 8);
  assert.equal(s05Counts.NOT_STARTED, 51);
  const s06Counts = scorecard.sections.find((section: any) => section.id === "S06").counts;
  assert.equal(s06Counts.MERGED, 24);
  assert.equal(s06Counts.NOT_STARTED, 51);
  const s07Counts = scorecard.sections.find((section: any) => section.id === "S07").counts;
  assert.equal(s07Counts.MERGED, 16);
  assert.equal(s07Counts.NOT_STARTED, 25);
  const s08Counts = scorecard.sections.find((section: any) => section.id === "S08").counts;
  assert.equal(s08Counts.MERGED, 21);
  assert.equal(s08Counts.NOT_STARTED, 28);
  const s09Counts = scorecard.sections.find((section: any) => section.id === "S09").counts;
  assert.equal(s09Counts.MERGED, 23);
  assert.equal(s09Counts.NOT_STARTED, 21);
  const s10Counts = scorecard.sections.find((section: any) => section.id === "S10").counts;
  assert.equal(s10Counts.MERGED, 18);
  assert.equal(s10Counts.NOT_STARTED, 21);
  const s11Counts = scorecard.sections.find((section: any) => section.id === "S11").counts;
  assert.equal(s11Counts.MERGED, 18);
  assert.equal(s11Counts.NOT_STARTED, 34);
  const s12Counts = scorecard.sections.find((section: any) => section.id === "S12").counts;
  assert.equal(s12Counts.MERGED, 10);
  assert.equal(s12Counts.NOT_STARTED, 20);
  const s13Counts = scorecard.sections.find((section: any) => section.id === "S13").counts;
  assert.equal(s13Counts.MERGED, 11);
  assert.equal(s13Counts.NOT_STARTED, 91);
  const s14Counts = scorecard.sections.find((section: any) => section.id === "S14").counts;
  assert.equal(s14Counts.MERGED, 19);
  assert.equal(s14Counts.NOT_STARTED, 69);
  const s15Counts = scorecard.sections.find((section: any) => section.id === "S15").counts;
  assert.equal(s15Counts.MERGED, 14);
  assert.equal(s15Counts.NOT_STARTED, 65);
  const s16Counts = scorecard.sections.find((section: any) => section.id === "S16").counts;
  assert.equal(s16Counts.MERGED, 21);
  assert.equal(s16Counts.NOT_STARTED, 22);
  const s18Counts = scorecard.sections.find((section: any) => section.id === "S18").counts;
  assert.equal(s18Counts.MERGED, 3);
  assert.equal(s18Counts.NOT_STARTED, 76);
  const s19Counts = scorecard.sections.find((section: any) => section.id === "S19").counts;
  assert.equal(s19Counts.MERGED, 17);
  assert.equal(s19Counts.NOT_STARTED, 31);
  const s20Counts = scorecard.sections.find((section: any) => section.id === "S20").counts;
  assert.equal(s20Counts.MERGED, 31);
  assert.equal(s20Counts.NOT_STARTED, 39);
  const s21Counts = scorecard.sections.find((section: any) => section.id === "S21").counts;
  assert.equal(s21Counts.MERGED, 3);
  assert.equal(s21Counts.NOT_STARTED, 31);
  const s22Counts = scorecard.sections.find((section: any) => section.id === "S22").counts;
  assert.equal(s22Counts.MERGED, 23);
  assert.equal(s22Counts.NOT_STARTED, 32);
  const s26Counts = scorecard.sections.find((section: any) => section.id === "S26").counts;
  assert.equal(s26Counts.MERGED, 16);
  assert.equal(s26Counts.NOT_STARTED, 40);
  const s24Counts = scorecard.sections.find((section: any) => section.id === "S24").counts;
  assert.equal(s24Counts.MERGED, 16);
  assert.equal(s24Counts.NOT_STARTED, 48);
  const s25Counts = scorecard.sections.find((section: any) => section.id === "S25").counts;
  assert.equal(s25Counts.MERGED, 12);
  assert.equal(s25Counts.NOT_STARTED, 32);
  const s23Counts = scorecard.sections.find((section: any) => section.id === "S23").counts;
  assert.equal(s23Counts.MERGED, 17);
  assert.equal(s23Counts.NOT_STARTED, 57);
  const s29Counts = scorecard.sections.find((section: any) => section.id === "S29").counts;
  assert.equal(s29Counts.MERGED, 21);
  assert.equal(s29Counts.NOT_STARTED, 7);
  const s28Counts = scorecard.sections.find((section: any) => section.id === "S28").counts;
  assert.equal(s28Counts.MERGED, 10);
  assert.equal(s28Counts.NOT_STARTED, 35);
  const s31Counts = scorecard.sections.find((section: any) => section.id === "S31").counts;
  assert.equal(s31Counts.MERGED, 6);
  assert.equal(s31Counts.NOT_STARTED, 42);
  const s30Counts = scorecard.sections.find((section: any) => section.id === "S30").counts;
  assert.equal(s30Counts.MERGED, 0);
  assert.equal(s30Counts.NOT_STARTED, 62);

  // Status vocabulary ordering: no row may be past MERGED (no DEPLOYED_TEST/VERIFIED_TEST/ACCEPTED),
  // and every advanced row must carry merged evidence that resolves to a real repo-relative file.
  const mergedIndex = manifest.states.indexOf("MERGED");
  assert.ok(mergedIndex > 0, "manifest.states contains MERGED");
  for (const row of allRows) {
    const idx = manifest.states.indexOf(row.result);
    assert.ok(idx >= 0, `${row.id} result is listed in manifest.states`);
    assert.ok(idx <= mergedIndex, `${row.id} result ${row.result} is past MERGED`);
  }
  const advanced = allRows.filter((row: any) => row.result !== "NOT_STARTED");
  assert.deepEqual(
    advanced.map((row: any) => row.id).sort(),
    ["S01-R001", "S01-R002", "S01-R003", "S01-R004", "S01-R005", "S01-R006", "S01-R007", "S01-R008", "S01-R009", "S01-R010", "S01-R011", "S01-R012", "S01-R013", "S01-R014", "S01-R015", "S01-R016", "S01-R017", "S01-R022", "S01-R023", "S01-R025", "S01-R026", "S01-R027", "S01-R028", "S01-R029", "S01-R030", "S01-R031", "S01-R032", "S01-R033", "S01-R034", "S01-R035", "S01-R036", "S01-R037", "S01-R038", "S03-R002", "S03-R004", "S03-R006", "S05-R016", "S05-R020", "S05-R025", "S05-R037", "S05-R041", "S05-R044", "S05-R045", "S05-R059", "S06-R001", "S06-R003", "S06-R005", "S06-R006", "S06-R009", "S06-R010", "S06-R011", "S06-R014", "S06-R016", "S06-R017", "S06-R019", "S06-R021", "S06-R026", "S06-R028", "S06-R031", "S06-R036", "S06-R038", "S06-R039", "S06-R041", "S06-R043", "S06-R044", "S06-R047", "S06-R048", "S06-R074", "S07-R001", "S07-R004", "S07-R005", "S07-R009", "S07-R010", "S07-R011", "S07-R012", "S07-R013", "S07-R014", "S07-R015", "S07-R016", "S07-R017", "S07-R018", "S07-R020", "S07-R023", "S07-R036", "S08-R001", "S08-R002", "S08-R004", "S08-R006", "S08-R007", "S08-R008", "S08-R010", "S08-R011", "S08-R013", "S08-R014", "S08-R016", "S08-R017", "S08-R024", "S08-R025", "S08-R026", "S08-R031", "S08-R032", "S08-R038", "S08-R040", "S08-R042", "S08-R045", "S09-R002", "S09-R003", "S09-R004", "S09-R005", "S09-R006", "S09-R007", "S09-R008", "S09-R009", "S09-R011", "S09-R012", "S09-R014", "S09-R015", "S09-R017", "S09-R018", "S09-R022", "S09-R024", "S09-R026", "S09-R031", "S09-R034", "S09-R035", "S09-R036", "S09-R038", "S09-R043", "S10-R003", "S10-R007", "S10-R008", "S10-R011", "S10-R013", "S10-R014", "S10-R015", "S10-R023", "S10-R024", "S10-R026", "S10-R027", "S10-R029", "S10-R030", "S10-R031", "S10-R033", "S10-R035", "S10-R036", "S10-R039", "S11-R001", "S11-R014", "S11-R017", "S11-R020", "S11-R021", "S11-R022", "S11-R023", "S11-R024", "S11-R028", "S11-R031", "S11-R034", "S11-R035", "S11-R037", "S11-R041", "S11-R042", "S11-R047", "S11-R049", "S11-R050", "S12-R001", "S12-R011", "S12-R012", "S12-R013", "S12-R014", "S12-R015", "S12-R016", "S12-R022", "S12-R023", "S12-R026", "S13-R002", "S13-R008", "S13-R009", "S13-R010", "S13-R011", "S13-R012", "S13-R013", "S13-R014", "S13-R035", "S13-R040", "S13-R041", "S14-R007", "S14-R019", "S14-R020", "S14-R021", "S14-R022", "S14-R024", "S14-R025", "S14-R026", "S14-R028", "S14-R029", "S14-R031", "S14-R032", "S14-R038", "S14-R039", "S14-R041", "S14-R045", "S14-R050", "S14-R052", "S14-R059", "S15-R003", "S15-R018", "S15-R019", "S15-R022", "S15-R032", "S15-R040", "S15-R042", "S15-R058", "S15-R066", "S15-R067", "S15-R068", "S15-R069", "S15-R070", "S15-R071", "S16-R003", "S16-R004", "S16-R005", "S16-R006", "S16-R007", "S16-R010", "S16-R011", "S16-R013", "S16-R015", "S16-R016", "S16-R017", "S16-R020", "S16-R021", "S16-R022", "S16-R023", "S16-R024", "S16-R026", "S16-R028", "S16-R038", "S16-R041", "S16-R043", "S18-R029", "S18-R055", "S18-R072", "S19-R006", "S19-R007", "S19-R015", "S19-R016", "S19-R023", "S19-R024", "S19-R025", "S19-R029", "S19-R031", "S19-R032", "S19-R034", "S19-R035", "S19-R036", "S19-R038", "S19-R039", "S19-R047", "S19-R048", "S20-R015", "S20-R017", "S20-R022", "S20-R024", "S20-R026", "S20-R027", "S20-R028", "S20-R029", "S20-R030", "S20-R031", "S20-R032", "S20-R033", "S20-R034", "S20-R035", "S20-R037", "S20-R039", "S20-R040", "S20-R041", "S20-R042", "S20-R043", "S20-R045", "S20-R046", "S20-R047", "S20-R048", "S20-R049", "S20-R050", "S20-R065", "S20-R066", "S20-R067", "S20-R068", "S20-R070", "S21-R002", "S21-R009", "S21-R027", "S22-R001", "S22-R002", "S22-R003", "S22-R004", "S22-R005", "S22-R006", "S22-R007", "S22-R008", "S22-R009", "S22-R010", "S22-R012", "S22-R013", "S22-R014", "S22-R015", "S22-R016", "S22-R017", "S22-R024", "S22-R026", "S22-R028", "S22-R041", "S22-R042", "S22-R043", "S22-R050", "S23-R001", "S23-R002", "S23-R003", "S23-R004", "S23-R005", "S23-R006", "S23-R016", "S23-R017", "S23-R019", "S23-R020", "S23-R021", "S23-R022", "S23-R023", "S23-R025", "S23-R026", "S23-R070", "S23-R073", "S24-R021", "S24-R022", "S24-R024", "S24-R025", "S24-R027", "S24-R030", "S24-R031", "S24-R032", "S24-R033", "S24-R034", "S24-R035", "S24-R036", "S24-R037", "S24-R038", "S24-R039", "S24-R040", "S25-R003", "S25-R007", "S25-R009", "S25-R011", "S25-R012", "S25-R013", "S25-R014", "S25-R024", "S25-R026", "S25-R027", "S25-R033", "S25-R035", "S26-R008", "S26-R020", "S26-R025", "S26-R032", "S26-R033", "S26-R034", "S26-R035", "S26-R037", "S26-R038", "S26-R039", "S26-R040", "S26-R041", "S26-R042", "S26-R043", "S26-R044", "S26-R045", "S28-R017", "S28-R019", "S28-R020", "S28-R021", "S28-R022", "S28-R023", "S28-R030", "S28-R031", "S28-R034", "S28-R036", "S29-R001", "S29-R002", "S29-R003", "S29-R004", "S29-R005", "S29-R006", "S29-R007", "S29-R008", "S29-R009", "S29-R010", "S29-R011", "S29-R012", "S29-R013", "S29-R014", "S29-R019", "S29-R020", "S29-R021", "S29-R022", "S29-R023", "S29-R024", "S29-R025", "S31-R001", "S31-R016", "S31-R017", "S31-R041", "S31-R045", "S31-R046"],
  );
  for (const row of advanced) {
    assert.equal(row.result, "MERGED", `${row.id} advanced result`);
    assert.equal(row.section, row.id.slice(0, 3), `${row.id} advanced section`);
    assert.ok(typeof row.evidenceUri === "string" && row.evidenceUri.trim().length > 0, `${row.id} evidenceUri`);
    assert.ok(!row.evidenceUri.startsWith("/") && !row.evidenceUri.includes(".."), `${row.id} evidenceUri is repo-relative`);
    assert.ok(existsSync(join(REPO_ROOT, row.evidenceUri)), `${row.id} evidence file exists: ${row.evidenceUri}`);
    if (row.section === "S29") {
      // S29 is documentation-only evidence authored on the swarm branch in this evidence pass.
      // No integration PR / merge SHA exists yet; the integrator records them at merge. Fabricating
      // a PR number or a merge SHA is never allowed, so these fields are intentionally empty.
      assert.equal(row.pr, "", `${row.id} pr intentionally empty until merged`);
      assert.equal(row.sha, "", `${row.id} sha intentionally empty until merged`);
    } else {
      assert.match(row.pr, /^\d+$/, `${row.id} pr number`);
      assert.match(row.sha, /^[0-9a-f]{40}$/, `${row.id} full merge sha`);
    }
    assert.ok(String(row.nextAction ?? "").trim().length > 0, `${row.id} nextAction records what remains`);
    assert.ok(Array.isArray(row.testIds), `${row.id} testIds is an array`);
    assert.equal(row.deployedBuild, "", `${row.id} claims no deployed build`);
  }
  // Every S01 advance is merged documentation evidence from the S01 product inventory (no testIds).
  for (const row of advanced.filter((row: any) => row.section === "S01")) {
    assert.equal(row.evidenceUri, "_docs/closure-32/discovery/S01_PRODUCT_INVENTORY_2026-12-17.md", `${row.id} evidenceUri is the S01 inventory`);
    assert.deepEqual(row.testIds, [], `${row.id} S01 documentation row carries no testIds`);
  }
  // The code+test-backed rows (second, fourth, seventh, ninth, twelfth and thirteenth passes) carry concrete test file
  // names from the merged clinic/workspace suites; S26-R008 from the fifth pass carries the in-tree
  // freshness guard for the generated handbook ADR index; the fifteenth-pass S26 CI rows R037,
  // R038, R042, R044 and R045 list the real test files their recorded CI runs executed (the pure
  // CI-step rows R033/R034/R035/R039/R040/R041 carry no testIds); documentation rows carry no testIds.
  // Sibling-repo testIds live outside this workspace, so only evidenceUri is checked for on-disk
  // existence above; the S26 test file and the workspace E19 reference-engine test are in-tree.
  const testsBacked = advanced.filter((row: any) => row.testIds.length > 0);
  assert.deepEqual(
    testsBacked.map((row: any) => row.id),
    ["S03-R004", "S03-R006", "S05-R016", "S05-R020", "S05-R025", "S05-R037", "S05-R041", "S05-R044", "S05-R045", "S05-R059", "S06-R001", "S06-R003", "S06-R005", "S06-R006", "S06-R009", "S06-R010", "S06-R011", "S06-R014", "S06-R016", "S06-R017", "S06-R019", "S06-R021", "S06-R026", "S06-R028", "S06-R031", "S06-R036", "S06-R038", "S06-R039", "S06-R041", "S06-R043", "S06-R044", "S06-R047", "S06-R048", "S06-R074", "S07-R001", "S07-R004", "S07-R005", "S07-R009", "S07-R010", "S07-R011", "S07-R012", "S07-R013", "S07-R014", "S07-R015", "S07-R016", "S07-R017", "S07-R018", "S07-R020", "S07-R023", "S07-R036", "S08-R001", "S08-R002", "S08-R004", "S08-R006", "S08-R007", "S08-R008", "S08-R010", "S08-R011", "S08-R013", "S08-R014", "S08-R016", "S08-R017", "S08-R024", "S08-R025", "S08-R026", "S08-R031", "S08-R032", "S08-R038", "S08-R040", "S08-R042", "S08-R045", "S09-R002", "S09-R003", "S09-R004", "S09-R005", "S09-R006", "S09-R007", "S09-R008", "S09-R009", "S09-R011", "S09-R012", "S09-R014", "S09-R015", "S09-R017", "S09-R018", "S09-R022", "S09-R024", "S09-R026", "S09-R031", "S09-R034", "S09-R035", "S09-R036", "S09-R038", "S09-R043", "S10-R003", "S10-R007", "S10-R008", "S10-R011", "S10-R013", "S10-R014", "S10-R015", "S10-R023", "S10-R024", "S10-R026", "S10-R027", "S10-R029", "S10-R030", "S10-R031", "S10-R033", "S10-R035", "S10-R036", "S10-R039", "S11-R001", "S11-R014", "S11-R017", "S11-R020", "S11-R021", "S11-R022", "S11-R023", "S11-R024", "S11-R028", "S11-R031", "S11-R034", "S11-R035", "S11-R037", "S11-R041", "S11-R042", "S11-R047", "S11-R049", "S11-R050", "S12-R001", "S12-R011", "S12-R012", "S12-R013", "S12-R014", "S12-R015", "S12-R016", "S12-R022", "S12-R023", "S12-R026", "S13-R002", "S13-R035", "S13-R040", "S13-R041", "S14-R007", "S14-R019", "S14-R020", "S14-R021", "S14-R022", "S14-R024", "S14-R025", "S14-R026", "S14-R028", "S14-R029", "S14-R031", "S14-R032", "S14-R038", "S14-R039", "S14-R041", "S14-R045", "S14-R050", "S14-R052", "S14-R059", "S15-R003", "S15-R018", "S15-R019", "S15-R022", "S15-R032", "S15-R040", "S15-R042", "S15-R058", "S15-R066", "S15-R067", "S15-R068", "S15-R069", "S15-R070", "S15-R071", "S16-R003", "S16-R004", "S16-R005", "S16-R006", "S16-R007", "S16-R010", "S16-R011", "S16-R013", "S16-R015", "S16-R016", "S16-R017", "S16-R020", "S16-R021", "S16-R022", "S16-R023", "S16-R024", "S16-R026", "S16-R028", "S16-R038", "S16-R041", "S16-R043", "S18-R029", "S18-R072", "S19-R006", "S19-R007", "S19-R015", "S19-R016", "S19-R025", "S19-R029", "S19-R031", "S19-R032", "S19-R034", "S19-R035", "S19-R036", "S19-R038", "S19-R039", "S19-R047", "S19-R048", "S20-R037", "S20-R039", "S20-R040", "S20-R041", "S20-R042", "S20-R043", "S20-R045", "S20-R046", "S20-R047", "S20-R048", "S20-R049", "S20-R050", "S20-R065", "S21-R002", "S21-R009", "S21-R027", "S22-R012", "S22-R013", "S22-R014", "S22-R015", "S22-R016", "S22-R017", "S22-R024", "S22-R026", "S22-R028", "S22-R041", "S22-R050", "S23-R016", "S23-R017", "S23-R019", "S23-R020", "S23-R021", "S23-R022", "S23-R023", "S23-R025", "S23-R026", "S23-R070", "S23-R073", "S24-R021", "S24-R022", "S24-R024", "S24-R025", "S24-R027", "S24-R030", "S24-R031", "S24-R032", "S24-R033", "S24-R034", "S24-R035", "S24-R036", "S24-R037", "S24-R038", "S24-R039", "S24-R040", "S25-R003", "S25-R007", "S25-R011", "S25-R012", "S25-R013", "S25-R014", "S25-R026", "S25-R027", "S25-R033", "S25-R035", "S26-R008", "S26-R020", "S26-R032", "S26-R037", "S26-R038", "S26-R042", "S26-R043", "S26-R044", "S26-R045", "S28-R017", "S28-R019", "S28-R020", "S28-R021", "S28-R022", "S28-R023", "S28-R030", "S28-R031", "S28-R034", "S28-R036", "S31-R001", "S31-R016", "S31-R017", "S31-R041", "S31-R045", "S31-R046"],
  );
  for (const row of testsBacked) {
    let expectedEvidenceUri = "_docs/closure-32/PROGRESS_LEDGER_2026-12-17.md";
    if (row.section === "S14") expectedEvidenceUri = "_docs/closure-32/CLOSURE32_STATUS.md";
    else if (row.section === "S05") expectedEvidenceUri = "_docs/closure-32/discovery/wave39-s05.md";
    else if (row.section === "S15") expectedEvidenceUri = "_docs/closure-32/discovery/wave39-s15.md";
    else if (row.section === "S13") expectedEvidenceUri = row.id === "S13-R002" ? "_docs/closure-32/discovery/wave46-s13.md" : "_docs/closure-32/discovery/wave40-s13.md";
    else if (row.section === "S16") expectedEvidenceUri = ["S16-R003", "S16-R004", "S16-R013"].includes(row.id) ? "_docs/closure-32/discovery/wave57-s16.md" : "_docs/closure-32/CLOSURE32_STATUS.md";
    else if (row.section === "S03") expectedEvidenceUri = ["S03-R004", "S03-R006"].includes(row.id) ? "_docs/closure-32/discovery/wave58-s03.md" : "_docs/closure-32/CLOSURE32_STATUS.md";
    else if (row.id === "S26-R008") expectedEvidenceUri = "_docs/handbook/12_Decisions_Index.md";
    else if (row.id === "S26-R020") expectedEvidenceUri = "platform/traceability/engine-product-map.json";
    else if (row.section === "S24") expectedEvidenceUri = row.id === "S24-R024" ? "_docs/closure-32/discovery/wave41-s24.md" : ["S24-R025", "S24-R030", "S24-R031", "S24-R032", "S24-R033", "S24-R034", "S24-R035", "S24-R036", "S24-R037", "S24-R038", "S24-R039", "S24-R040"].includes(row.id) ? "_docs/closure-32/discovery/wave47-s24.md" : "_docs/closure-32/CLOSURE32_STATUS.md";
    else if (row.section === "S25") expectedEvidenceUri = ["S25-R003", "S25-R011", "S25-R014"].includes(row.id) ? "_docs/closure-32/discovery/wave43-s25.md" : ["S25-R012", "S25-R033", "S25-R035"].includes(row.id) ? "_docs/closure-32/discovery/wave48-s25.md" : "_docs/closure-32/CLOSURE32_STATUS.md";
    else if (row.section === "S18") expectedEvidenceUri = row.id === "S18-R055" ? "_docs/closure-32/discovery/S18_BASELINE_2026-12-17.md" : "_docs/closure-32/CLOSURE32_STATUS.md";
    else if (row.section === "S28") expectedEvidenceUri = "_docs/closure-32/CLOSURE32_STATUS.md";
    else if (["S19-R029", "S19-R032"].includes(row.id)) expectedEvidenceUri = "_docs/closure-32/discovery/wave55-s19.md";
    else if (["S19-R006", "S19-R007"].includes(row.id)) expectedEvidenceUri = "_docs/closure-32/discovery/wave44-s19.md";
    else if (["S19-R015", "S19-R016", "S19-R034", "S19-R038", "S19-R039", "S19-R047", "S19-R048"].includes(row.id)) expectedEvidenceUri = "_docs/closure-32/discovery/wave42-s19.md";
    else if (row.id === "S26-R032") expectedEvidenceUri = "_docs/closure-32/discovery/wave42-s26.md";
    else if (row.id === "S26-R043") expectedEvidenceUri = "_docs/closure-32/discovery/wave47-s26.md";
    else if (row.id === "S22-R041") expectedEvidenceUri = "_docs/closure-32/discovery/wave49-s22.md";
    else if (row.id === "S26-R042" || row.id === "S22-R026" || row.id === "S22-R050" || row.id === "S19-R035" || row.id === "S19-R036") expectedEvidenceUri = "_docs/closure-32/CLOSURE32_STATUS.md";
    else if (["S26-R037", "S26-R038", "S26-R044", "S26-R045"].includes(row.id)) expectedEvidenceUri = ".github/workflows/architecture.yml";
    else if (["S19-R025", "S19-R031"].includes(row.id)) expectedEvidenceUri = "platform/test/e06-flag-gate.test.ts";
    else if (row.id === "S21-R002") expectedEvidenceUri = "platform/test/secret-store.test.ts";
    else if (row.id === "S21-R009") expectedEvidenceUri = "platform/test/country-policy.test.ts";
    else if (row.id === "S21-R027") expectedEvidenceUri = "_docs/payments/PAY_SCENARIO_J_EVIDENCE.md";
    else if (row.section === "S23") {
      const s23Evidence: Record<string, string> = {
        "S23-R016": "kiorly-commerce-kernel/test/kernel.test.ts",
        "S23-R017": "_docs/closure-32/CLOSURE32_STATUS.md",
        "S23-R019": "kiorly-commerce-kernel/test/kernel.test.ts",
        "S23-R020": "kiorly-commerce-kernel/test/kernel.test.ts",
        "S23-R021": "kiorly-commerce-kernel/test/kernel.test.ts",
        "S23-R022": "kiorly-commerce-kernel/test/kernel.test.ts",
        "S23-R023": "_docs/closure-32/CLOSURE32_STATUS.md",
        "S23-R025": "_docs/closure-32/CLOSURE32_STATUS.md",
        "S23-R026": "_docs/closure-32/CLOSURE32_STATUS.md",
        "S23-R070": "_docs/closure-32/discovery/wave41-s23.md",
        "S23-R073": "kiorly-commerce-kernel/test/kernel.test.ts",
      };
      expectedEvidenceUri = s23Evidence[row.id];
    }
    else if (row.section === "S06") expectedEvidenceUri = "_docs/closure-32/CLOSURE32_STATUS.md";
    else if (row.section === "S07") expectedEvidenceUri = ["S07-R015", "S07-R016", "S07-R017", "S07-R018", "S07-R036"].includes(row.id) ? "_docs/closure-32/discovery/wave56-s07.md" : "_docs/closure-32/CLOSURE32_STATUS.md";
    else if (row.section === "S08") expectedEvidenceUri = "_docs/closure-32/CLOSURE32_STATUS.md";
    else if (row.section === "S09") expectedEvidenceUri = "_docs/closure-32/CLOSURE32_STATUS.md";
    else if (row.section === "S10") expectedEvidenceUri = ["S10-R008", "S10-R013", "S10-R014", "S10-R026", "S10-R030", "S10-R031", "S10-R035", "S10-R039"].includes(row.id) ? "_docs/closure-32/discovery/wave56-s10.md" : "_docs/closure-32/CLOSURE32_STATUS.md";
    else if (row.section === "S11") expectedEvidenceUri = "_docs/closure-32/CLOSURE32_STATUS.md";
    else if (row.section === "S12") expectedEvidenceUri = ["S12-R001", "S12-R012", "S12-R013", "S12-R014"].includes(row.id) ? "_docs/closure-32/discovery/wave57-s12.md" : "_docs/closure-32/CLOSURE32_STATUS.md";
    else if (row.section === "S31") {
      const s31Evidence: Record<string, string> = {
        "S31-R001": "platform/qualification/closure32/acceptance-scorecard.mjs",
        "S31-R016": "platform/qualification/closure32/acceptance-scorecard.mjs",
        "S31-R017": "platform/qualification/closure32/acceptance-scorecard.mjs",
        "S31-R041": "_docs/closure-32/discovery/wave47-s31.md",
        "S31-R045": "_docs/closure-32/acceptance/CLOSURE32_ACCEPTANCE_SCORECARD_2026-12-17.md",
        "S31-R046": "_docs/closure-32/acceptance/CLOSURE32_ACCEPTANCE_SCORECARD_2026-12-17.md",
      };
      expectedEvidenceUri = s31Evidence[row.id];
    }
    else if (row.section === "S20") {
      const s20Evidence: Record<string, string> = {
        "S20-R037": "platform/test/contracts-compat.test.ts",
        "S20-R039": "platform/test/outbox-runner.test.ts",
        "S20-R040": "platform/test/event-inbox.test.ts",
        "S20-R041": "platform/test/event-inbox.test.ts",
        "S20-R042": "platform/test/event-inbox.test.ts",
        "S20-R047": "platform/test/event-inbox.test.ts",
        "S20-R065": "_docs/closure-32/discovery/wave43-s20.md",
      };
      expectedEvidenceUri = s20Evidence[row.id] ?? "_docs/closure-32/CLOSURE32_STATUS.md";
    }
    assert.equal(row.evidenceUri, expectedEvidenceUri, `${row.id} evidenceUri is the in-tree merged-evidence record`);
    for (const testId of row.testIds) {
      assert.ok(typeof testId === "string" && testId.trim().length > 0, `${row.id} testId is non-empty`);
      assert.ok(!testId.startsWith("/") && !testId.includes(".."), `${row.id} testId is repo-relative`);
    }
  }
  const s26Row = advanced.find((row: any) => row.id === "S26-R008");
  assert.deepEqual(s26Row.testIds, ["platform/test/adr-index-freshness.test.ts"]);
  for (const testId of s26Row.testIds) {
    assert.ok(existsSync(join(REPO_ROOT, testId)), `S26-R008 test file exists: ${testId}`);
  }
  const s10Expected: Record<string, { pr: string; sha: string; testIds: string[] }> = {
    "S10-R003": { pr: "317", sha: "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac", testIds: ["apps/api/src/clinician-verification/prsop-prver.integration.test.ts","apps/api/src/clinician-verification/licence-expiry.integration.test.ts","apps/api/src/nurse/wc-shared-rows.integration.test.ts"] },
    "S10-R007": { pr: "317", sha: "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac", testIds: ["apps/api/src/nurse/kn02-care-plans.integration.test.ts","apps/api/src/nurse/k1-nursing-day.integration.test.ts","apps/api/src/nurse/visit-plans.integration.test.ts","apps/api/src/nurse/visit-plan.node.test.ts"] },
    "S10-R011": { pr: "317", sha: "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac", testIds: ["apps/api/src/nurse/wc-nurse-should.integration.test.ts"] },
    "S10-R015": { pr: "317", sha: "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac", testIds: ["apps/api/src/home-visits/hv01-home-visits.integration.test.ts","apps/api/src/home-visits/e28-field-events-parallel.integration.test.ts","apps/api/src/nurse/k1-nursing-day.integration.test.ts","apps/api/src/nurse/nurse-integrity.integration.test.ts"] },
    "S10-R023": { pr: "317", sha: "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac", testIds: ["apps/api/src/nurse/family-grant-verifier.node.test.ts","apps/api/src/nurse/wc-vertical-v1.integration.test.ts","apps/api/src/nurse/kn01-nurse.integration.test.ts","apps/api/test/vertical-care.int.spec.ts","apps/api/src/verticals/vertical-core.unit.spec.ts"] },
    "S10-R024": { pr: "317", sha: "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac", testIds: ["apps/api/src/home-visits/hv01-home-visits.integration.test.ts","apps/api/src/home-visits/home-visit-rules.node.test.ts"] },
    "S10-R027": { pr: "317", sha: "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac", testIds: ["apps/api/src/nurse/nurse-integrity.integration.test.ts","apps/api/src/nurse/shift-overlap.integration.test.ts"] },
    "S10-R029": { pr: "317", sha: "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac", testIds: ["apps/api/src/nurse/k1-nursing-day.integration.test.ts","apps/api/src/home-visits/v5-reassignment.node.test.ts"] },
    "S10-R033": { pr: "317", sha: "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac", testIds: ["apps/api/src/nurse/family-grant-verifier.node.test.ts","apps/api/src/nurse/wc-vertical-v1.integration.test.ts","apps/api/test/vertical-care.int.spec.ts","apps/api/src/verticals/vertical-core.unit.spec.ts"] },
    "S10-R036": { pr: "317", sha: "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac", testIds: ["apps/api/src/nurse/k1-nursing-day.integration.test.ts","apps/api/src/enterprise/enterprise-nursing-mandatory-scenario.integration.test.ts","apps/api/src/nurse/nurse-integrity.integration.test.ts"] },
    "S10-R008": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
    "S10-R013": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
    "S10-R014": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
    "S10-R026": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
    "S10-R030": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
    "S10-R031": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
    "S10-R035": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
    "S10-R039": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
  };
  for (const [id, expected] of Object.entries(s10Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
  }
  const s12Expected: Record<string, { pr: string; sha: string; testIds: string[] }> = {
    "S12-R011": { pr: "335", sha: "7ec23ec36c610ad87a8410e6b742816b41f0c206", testIds: ["apps/api/test/passport-care.int.spec.ts", "apps/api/src/passport-care/passport-care-booking.unit.spec.ts"] },
    "S12-R015": { pr: "335", sha: "7ec23ec36c610ad87a8410e6b742816b41f0c206", testIds: ["apps/api/test/passport-care.int.spec.ts", "apps/api/src/passport-care/passport-care-booking.unit.spec.ts"] },
    "S12-R016": { pr: "119", sha: "2e421d453a2a65cf980089ef13004145e7bdac94", testIds: ["apps/api/test/growth-booking.int.spec.ts", "apps/api/test/growth-attribution.int.spec.ts"] },
    "S12-R022": { pr: "308", sha: "710ba0b812c36f70e15a18e2f734d14308056ebe", testIds: ["apps/api/src/exports/tenant-export-integrity.node.test.ts", "apps/api/src/exports/tenant-export-integrity.integration.test.ts", "apps/api/src/reports/rp02-report-export.integration.test.ts", "apps/api/src/reports/rp02-report-export-audit.node.test.ts"] },
    "S12-R023": { pr: "316", sha: "e77a758d903d2a92bb96c4c6d7fb6f649bcf3fc7", testIds: ["apps/api/src/support/pa04-support-access.integration.test.ts"] },
    "S12-R026": { pr: "119", sha: "2e421d453a2a65cf980089ef13004145e7bdac94", testIds: ["apps/api/test/growth-analytics.int.spec.ts"] },
    "S12-R001": { pr: "363", sha: "f6e287915f83c926a9c2b99cddad17e28c308d36", testIds: ["apps/api/src/compliance/data-use-matrix.node.test.ts"] },
    "S12-R012": { pr: "408", sha: "521ad81135fcda9f275b291b12db2acad8a6dda7", testIds: ["apps/api/src/provider-site-clinic/clinic-site.unit.spec.ts"] },
    "S12-R013": { pr: "414", sha: "b9b248e2fc38de7b1ae22633c4d4c69e8fe85a19", testIds: ["apps/api/src/provider-site-dental/dental-site.unit.spec.ts"] },
    "S12-R014": { pr: "413", sha: "e87f931d3c423e964d16e966b644283946deab8c", testIds: ["apps/api/src/provider-site-pharmacy/pharmacy-site.unit.spec.ts", "apps/api/test/provider-site-pharmacy.int.spec.ts"] },
  };
  for (const [id, expected] of Object.entries(s12Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
  }
  const s13Expected: Record<string, { pr: string; sha: string; testIds: string[] }> = {
    "S13-R002": { pr: "10", sha: "e38c88b50bd0206cbb7e7dadab9b6e2862a44998", testIds: ["apps/migration-api/src/job-journal.node.test.ts", "apps/migration-api/src/job-orchestrator.node.test.ts", "apps/migration-api/src/http-jobs.node.test.ts", "tests/e2e/hub-http-restart-journey.node.test.ts"] },
    "S13-R008": { pr: "272", sha: "ca502c7b424e74267c975b75d23d8d1d5ed55ab2", testIds: [] },
    "S13-R009": { pr: "272", sha: "ca502c7b424e74267c975b75d23d8d1d5ed55ab2", testIds: [] },
    "S13-R010": { pr: "272", sha: "ca502c7b424e74267c975b75d23d8d1d5ed55ab2", testIds: [] },
    "S13-R011": { pr: "272", sha: "ca502c7b424e74267c975b75d23d8d1d5ed55ab2", testIds: [] },
    "S13-R012": { pr: "272", sha: "ca502c7b424e74267c975b75d23d8d1d5ed55ab2", testIds: [] },
    "S13-R013": { pr: "10", sha: "e38c88b50bd0206cbb7e7dadab9b6e2862a44998", testIds: [] },
    "S13-R014": { pr: "10", sha: "e38c88b50bd0206cbb7e7dadab9b6e2862a44998", testIds: [] },
    "S13-R035": { pr: "7", sha: "1632d3820c0f47c50c9de2d1de7f9d7155831d7a", testIds: ["packages/migration-core/src/i18n/i18n.node.test.ts", "packages/i18n-catalogue/src/mixed-language.node.test.ts"] },
    "S13-R040": { pr: "7", sha: "1632d3820c0f47c50c9de2d1de7f9d7155831d7a", testIds: ["packages/migration-core/src/i18n/i18n.node.test.ts", "packages/i18n-catalogue/src/mixed-language.node.test.ts"] },
    "S13-R041": { pr: "7", sha: "1632d3820c0f47c50c9de2d1de7f9d7155831d7a", testIds: ["packages/migration-core/src/i18n/i18n.node.test.ts", "packages/i18n-catalogue/src/mixed-language.node.test.ts"] },
  };
  for (const [id, expected] of Object.entries(s13Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
  }
  // S13 evidenceUri mapping: R008–R012 rest on the merged discovery baseline; R035/R040/R041 on
  // the wave-40 S13 worker report; R002/R013/R014 on the wave-46 S13 worker report (the Hub test
  // files live in the sibling repo, not in this tree).
  for (const row of advanced.filter((row: any) => row.section === "S13")) {
    let expectedEvidence = "_docs/closure-32/discovery/wave40-s13.md";
    if (["S13-R008", "S13-R009", "S13-R010", "S13-R011", "S13-R012"].includes(row.id)) expectedEvidence = "_docs/closure-32/discovery/S13_BASELINE_2026-12-17.md";
    else if (["S13-R002", "S13-R013", "S13-R014"].includes(row.id)) expectedEvidence = "_docs/closure-32/discovery/wave46-s13.md";
    assert.equal(row.evidenceUri, expectedEvidence, `${row.id} evidenceUri is the S13 merged evidence record`);
  }
  const wave41Expected: Record<string, { pr: string; sha: string; repoPath: string; evidenceUri: string; testIds: string[] }> = {
    "S23-R070": { pr: "364", sha: "903ace4d1fa41e285c318ed403e231b2d7c21542", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave41-s23.md", testIds: ["apps/api/src/ops/control-center-commercial-lifecycle.unit.spec.ts", "apps/api/src/site-plans/offers.unit.spec.ts"] },
    "S24-R024": { pr: "360", sha: "70fbe86dd661c728a2c0e4ae0e3c7c7b7847f314", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave41-s24.md", testIds: ["apps/api/test/control-center-r11-09-followup-scheduler.int.spec.ts", "apps/api/src/ops/provider-followup-scheduler.unit.spec.ts", "apps/api/test/control-center-r11-05-followup-facts.int.spec.ts", "apps/api/test/control-center-customer-success.int.spec.ts", "apps/api/src/ops/control-center-customer-success.unit.spec.ts"] },
  };
  for (const [id, expected] of Object.entries(wave41Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.result, "MERGED", `${id} result`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.equal(row.repoPath, expected.repoPath, `${id} repoPath`);
    assert.equal(row.evidenceUri, expected.evidenceUri, `${id} evidenceUri is the wave-41 merged evidence record`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
    assert.equal(row.deployedBuild, "", `${id} deployedBuild empty`);
  }
  const wave42Expected: Record<string, { pr: string; sha: string; repoPath: string; evidenceUri: string; testIds: string[] }> = {
    "S19-R015": { pr: "307", sha: "3750568ec490bc6fc3bf01f845e6b4cc10c025d9", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave42-s19.md", testIds: ["apps/api/test/flag-off.contract.int.spec.ts", "apps/api/test/growth-flags.int.spec.ts", "apps/api/test/control-plane.int.spec.ts"] },
    "S19-R016": { pr: "307", sha: "3750568ec490bc6fc3bf01f845e6b4cc10c025d9", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave42-s19.md", testIds: ["apps/api/test/flag-off.contract.int.spec.ts"] },
    "S19-R034": { pr: "346", sha: "8041a1c6780c2e7b0d175bc2d2d1bf4a29e584d3", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave42-s19.md", testIds: ["apps/api/test/flag-definition-sync.int.spec.ts", "apps/api/src/control-plane/flag-definition-sync.unit.spec.ts"] },
    "S19-R038": { pr: "298", sha: "bc4d7815af72ff3086149a3e463827d1be009f38", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave42-s19.md", testIds: ["apps/api/test/diagnostics-wallet.int.spec.ts"] },
    "S19-R039": { pr: "334", sha: "80fae59ab78f6306c9615e4feae60e0e39b87e97", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave42-s19.md", testIds: ["apps/api/test/passport-finance-write.int.spec.ts"] },
    "S19-R047": { pr: "355", sha: "8ada23d1d112c90eb8b1956d6994266173ff46e7", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave42-s19.md", testIds: ["apps/api/test/passport-v3-g2.int.spec.ts", "apps/api/src/passport-v3-g2/stage-core.unit.spec.ts", "apps/mobile/src/__tests__/stage-nav.test.ts"] },
    "S19-R048": { pr: "355", sha: "8ada23d1d112c90eb8b1956d6994266173ff46e7", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave42-s19.md", testIds: ["apps/mobile/src/__tests__/stage-nav.test.ts", "apps/api/src/passport-v3-g2/stage-core.unit.spec.ts", "apps/api/test/passport-v3-g2.int.spec.ts", "apps/web/src/__tests__/components.test.tsx", "apps/mobile/src/__tests__/components.test.tsx", "apps/mobile/src/__tests__/features.test.tsx", "apps/web/src/__tests__/referral.test.tsx", "apps/api/test/flag-off.contract.int.spec.ts"] },
    "S26-R032": { pr: "378", sha: "e6616794e393ca5ff666e30e4f237ce9f2b4a5b6", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave42-s26.md", testIds: ["apps/api/test/growth-w8a2-schema.int.spec.ts", "apps/api/test/growth-p3-schema.int.spec.ts", "apps/api/test/growth-p3e-schema.int.spec.ts", "apps/api/test/growth-p4-schema.int.spec.ts", "apps/api/test/growth-p4-loyalty-schema.int.spec.ts"] },
  };
  for (const [id, expected] of Object.entries(wave42Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.result, "MERGED", `${id} result`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.equal(row.repoPath, expected.repoPath, `${id} repoPath`);
    assert.equal(row.evidenceUri, expected.evidenceUri, `${id} evidenceUri is the wave-42 merged evidence record`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
    assert.equal(row.deployedBuild, "", `${id} deployedBuild empty`);
  }
  const wave43Expected: Record<string, { pr: string; sha: string; repoPath: string; evidenceUri: string; testIds: string[] }> = {
    "S20-R022": { pr: "336", sha: "c307b55177836d5729d3c7ebf980583f1eb03f11", repoPath: "mshall/kiorly-clinic", evidenceUri: "_docs/closure-32/discovery/wave43-s20.md", testIds: [] },
    "S20-R065": { pr: "304", sha: "5c2cbf337ed17306345e72bafb99e2d2ec131dfb", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave43-s20.md", testIds: ["apps/api/src/ops/control-center-cost-lines.unit.spec.ts", "apps/api/src/ops/control-center-contribution.unit.spec.ts", "apps/api/src/ops/control-center-cost-records.unit.spec.ts"] },
    "S25-R003": { pr: "118", sha: "7c49dcfa8e4cb140fab3cd66f0c803a3dae33262", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave43-s25.md", testIds: ["apps/web/src/__tests__/depth-j.test.tsx", "apps/api/src/status/status-core.unit.spec.ts", "apps/api/test/status-support.int.spec.ts"] },
    "S25-R011": { pr: "303", sha: "3513ed593221ea0f9bdebcd93ae3609833018464", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave43-s25.md", testIds: ["apps/api/src/ops/control-center-exception-map.unit.spec.ts", "apps/api/src/ops/control-center-exception-feed.unit.spec.ts"] },
    "S25-R014": { pr: "378", sha: "e6616794e393ca5ff666e30e4f237ce9f2b4a5b6", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave43-s25.md", testIds: ["apps/ops/src/__tests__/customer-success.test.tsx", "apps/api/src/ops/control-center-customer-success.unit.spec.ts"] },
  };
  for (const [id, expected] of Object.entries(wave43Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.result, "MERGED", `${id} result`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.equal(row.repoPath, expected.repoPath, `${id} repoPath`);
    assert.equal(row.evidenceUri, expected.evidenceUri, `${id} evidenceUri is the wave-43 merged evidence record`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
    assert.equal(row.deployedBuild, "", `${id} deployedBuild empty`);
  }

  const wave44Expected: Record<string, { pr: string; sha: string; repoPath: string; evidenceUri: string; testIds: string[] }> = {
    "S19-R006": { pr: "397", sha: "d146f35190dc13cfd22179db01df29d2c849d88b", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave44-s19.md", testIds: ["apps/api/src/control-plane/flag-governance.unit.spec.ts", "apps/api/src/control-plane/flag-governance.ts", "apps/api/src/control-plane/flags.service.ts"] },
    "S19-R007": { pr: "397", sha: "d146f35190dc13cfd22179db01df29d2c849d88b", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave44-s19.md", testIds: ["apps/api/src/control-plane/flag-governance.unit.spec.ts", "apps/api/src/control-plane/flag-governance.ts", "apps/api/src/control-plane/flags.service.ts"] },
  };
  for (const [id, expected] of Object.entries(wave44Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.result, "MERGED", `${id} result`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.equal(row.repoPath, expected.repoPath, `${id} repoPath`);
    assert.equal(row.evidenceUri, expected.evidenceUri, `${id} evidenceUri is the wave-44 merged evidence record`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
    assert.equal(row.deployedBuild, "", `${id} deployedBuild empty`);
  }
  const wave46Expected: Record<string, { pr: string; sha: string; repoPath: string; evidenceUri: string; testIds: string[] }> = {
    "S13-R002": { pr: "10", sha: "e38c88b50bd0206cbb7e7dadab9b6e2862a44998", repoPath: "mshall/kiorly-migration-hub", evidenceUri: "_docs/closure-32/discovery/wave46-s13.md", testIds: ["apps/migration-api/src/job-journal.node.test.ts", "apps/migration-api/src/job-orchestrator.node.test.ts", "apps/migration-api/src/http-jobs.node.test.ts", "tests/e2e/hub-http-restart-journey.node.test.ts"] },
    "S13-R013": { pr: "10", sha: "e38c88b50bd0206cbb7e7dadab9b6e2862a44998", repoPath: "mshall/kiorly-migration-hub", evidenceUri: "_docs/closure-32/discovery/wave46-s13.md", testIds: [] },
    "S13-R014": { pr: "10", sha: "e38c88b50bd0206cbb7e7dadab9b6e2862a44998", repoPath: "mshall/kiorly-migration-hub", evidenceUri: "_docs/closure-32/discovery/wave46-s13.md", testIds: [] },
  };
  for (const [id, expected] of Object.entries(wave46Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.result, "MERGED", `${id} result`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.equal(row.repoPath, expected.repoPath, `${id} repoPath`);
    assert.equal(row.evidenceUri, expected.evidenceUri, `${id} evidenceUri is the wave-46 merged evidence record`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
    assert.equal(row.deployedBuild, "", `${id} deployedBuild empty`);
  }
  const wave47to49Expected: Record<string, { pr: string; sha: string; repoPath: string; evidenceUri: string; testIds: string[] }> = {
    "S22-R041": { pr: "394", sha: "ce7f7e4cfdebcae9daf7cdf957b91b1b0201e7f5", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave49-s22.md", testIds: ["apps/web/src/__tests__/familyHub.test.tsx", "apps/web/src/features/family-hub/familyHubCache.ts", "apps/web/src/features/family-hub/FamilyHubPage.tsx", "apps/api/test/family-hub.int.spec.ts", "apps/api/src/family-hub/family-hub-core.ts", "apps/api/src/family-hub/family-hub-core.unit.spec.ts", "apps/api/src/family-hub/family-hub.service.ts", "apps/api/src/family-hub/family-hub.controller.ts"] },
    "S24-R025": { pr: "401", sha: "3a48cb007c310ac3489886dc021dc10aba55edc7", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave47-s24.md", testIds: ["apps/api/src/provider-applications/provider-rejection.unit.spec.ts", "apps/api/src/applicant-portal/applicant-rejection.unit.spec.ts", "apps/api/test/provider-rejection.int.spec.ts", "apps/web/src/__tests__/apply.test.tsx"] },
    "S24-R030": { pr: "404", sha: "6012d2e380cde5041f6b58b44342b516106b544d", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave47-s24.md", testIds: ["apps/api/src/ops/active-usage.unit.spec.ts", "apps/api/src/ops/control-center-product-adoption.unit.spec.ts"] },
    "S24-R031": { pr: "404", sha: "6012d2e380cde5041f6b58b44342b516106b544d", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave47-s24.md", testIds: ["apps/api/src/ops/active-usage.unit.spec.ts", "apps/api/src/ops/control-center-product-adoption.unit.spec.ts"] },
    "S24-R032": { pr: "404", sha: "6012d2e380cde5041f6b58b44342b516106b544d", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave47-s24.md", testIds: ["apps/api/src/ops/active-usage.unit.spec.ts", "apps/api/src/ops/control-center-product-adoption.unit.spec.ts"] },
    "S24-R033": { pr: "404", sha: "6012d2e380cde5041f6b58b44342b516106b544d", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave47-s24.md", testIds: ["apps/api/src/ops/active-usage.unit.spec.ts", "apps/api/src/ops/control-center-product-adoption.unit.spec.ts"] },
    "S24-R034": { pr: "404", sha: "6012d2e380cde5041f6b58b44342b516106b544d", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave47-s24.md", testIds: ["apps/api/src/ops/active-usage.unit.spec.ts", "apps/api/src/ops/control-center-product-adoption.unit.spec.ts"] },
    "S24-R035": { pr: "404", sha: "6012d2e380cde5041f6b58b44342b516106b544d", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave47-s24.md", testIds: ["apps/api/src/ops/active-usage.unit.spec.ts", "apps/api/src/ops/control-center-product-adoption.unit.spec.ts"] },
    "S24-R036": { pr: "404", sha: "6012d2e380cde5041f6b58b44342b516106b544d", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave47-s24.md", testIds: ["apps/api/src/ops/active-usage.unit.spec.ts", "apps/api/src/ops/control-center-product-adoption.unit.spec.ts"] },
    "S24-R037": { pr: "404", sha: "6012d2e380cde5041f6b58b44342b516106b544d", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave47-s24.md", testIds: ["apps/api/src/ops/active-usage.unit.spec.ts", "apps/api/src/ops/control-center-product-adoption.unit.spec.ts"] },
    "S24-R038": { pr: "404", sha: "6012d2e380cde5041f6b58b44342b516106b544d", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave47-s24.md", testIds: ["apps/api/src/ops/active-usage.unit.spec.ts", "apps/api/src/ops/control-center-product-adoption.unit.spec.ts"] },
    "S24-R039": { pr: "404", sha: "6012d2e380cde5041f6b58b44342b516106b544d", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave47-s24.md", testIds: ["apps/api/src/ops/active-usage.unit.spec.ts", "apps/api/src/ops/control-center-product-adoption.unit.spec.ts"] },
    "S24-R040": { pr: "404", sha: "6012d2e380cde5041f6b58b44342b516106b544d", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave47-s24.md", testIds: ["apps/api/src/ops/active-usage.unit.spec.ts", "apps/api/src/ops/control-center-product-adoption.unit.spec.ts"] },
    "S25-R012": { pr: "405", sha: "686853172d7eea70fc22be7d784a410ca60dc2d7", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave48-s25.md", testIds: ["apps/api/src/ops/control-center-p12-support-root-cause.unit.spec.ts", "apps/api/src/ops/support-root-cause.unit.spec.ts"] },
    "S25-R033": { pr: "405", sha: "686853172d7eea70fc22be7d784a410ca60dc2d7", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave48-s25.md", testIds: ["apps/api/src/ops/control-center-p12-support-root-cause.unit.spec.ts"] },
    "S25-R035": { pr: "405", sha: "686853172d7eea70fc22be7d784a410ca60dc2d7", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave48-s25.md", testIds: ["apps/api/src/ops/control-center-p12-support-root-cause.unit.spec.ts", "apps/api/src/ops/support-root-cause.unit.spec.ts"] },
    "S26-R043": { pr: "391", sha: "14388155485b0d51a787d0c96ecef85537084b27", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave47-s26.md", testIds: ["apps/web/src/__tests__/patient-organizer.test.tsx"] },
    "S31-R041": { pr: "407", sha: "31b3c9e647ee017000dca5c50b33f1569af190ed", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave47-s31.md", testIds: ["apps/api/src/ops/support-workload.unit.spec.ts", "apps/api/src/ops/control-center-p12-support-workload.unit.spec.ts", "apps/api/src/enterprise-ops/support-queues-workload.unit.spec.ts", "apps/api/src/ops/support-workload.ts"] },
  };
  for (const [id, expected] of Object.entries(wave47to49Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.result, "MERGED", `${id} result`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.equal(row.repoPath, expected.repoPath, `${id} repoPath`);
    assert.equal(row.evidenceUri, expected.evidenceUri, `${id} evidenceUri is the wave-47–49 merged evidence record`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
    assert.equal(row.deployedBuild, "", `${id} deployedBuild empty`);
  }
  const wave55Expected: Record<string, { pr: string; sha: string; repoPath: string; evidenceUri: string; testIds: string[] }> = {
    "S19-R029": { pr: "366", sha: "10bfc2783c3a53a5282fd4256449df1aabdd23d0", repoPath: "mshall/kiorly-clinic", evidenceUri: "_docs/closure-32/discovery/wave55-s19.md", testIds: ["apps/api/src/feature-flags/ff-lkg-cache.node.test.ts", "apps/api/src/feature-flags/kiorly-flag-snapshot.service.ts", "apps/api/src/feature-flags/feature-flags.service.ts"] },
    "S19-R032": { pr: "366", sha: "10bfc2783c3a53a5282fd4256449df1aabdd23d0", repoPath: "mshall/kiorly-clinic", evidenceUri: "_docs/closure-32/discovery/wave55-s19.md", testIds: ["apps/api/src/feature-flags/ff-lkg-cache.node.test.ts", "apps/api/src/feature-flags/kiorly-flag-snapshot.service.ts", "apps/api/src/feature-flags/feature-flags.service.ts"] },
  };
  for (const [id, expected] of Object.entries(wave55Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.result, "MERGED", `${id} result`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.equal(row.repoPath, expected.repoPath, `${id} repoPath`);
    assert.equal(row.evidenceUri, expected.evidenceUri, `${id} evidenceUri is the wave-55 merged evidence record`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
    assert.equal(row.deployedBuild, "", `${id} deployedBuild empty`);
  }
  const wave56Expected: Record<string, { pr: string; sha: string; repoPath: string; evidenceUri: string; testIds: string[] }> = {
    "S10-R008": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave56-s10.md", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
    "S10-R013": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave56-s10.md", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
    "S10-R014": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave56-s10.md", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
    "S10-R026": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave56-s10.md", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
    "S10-R030": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave56-s10.md", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
    "S10-R031": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave56-s10.md", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
    "S10-R035": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave56-s10.md", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
    "S10-R039": { pr: "412", sha: "9d0686a3ebccb3acedb51b855f55213dd605dad6", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave56-s10.md", testIds: ["apps/api/src/provider-site-nursing/nursing-site.unit.spec.ts"] },
    "S07-R015": { pr: "414", sha: "b9b248e2fc38de7b1ae22633c4d4c69e8fe85a19", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave56-s07.md", testIds: ["apps/api/src/provider-site-dental/dental-site-core.unit.spec.ts","apps/api/src/provider-site-dental/dental-private.unit.spec.ts","apps/api/src/provider-site-dental/dental-site-core.ts","apps/api/src/provider-site-dental/dental-private.service.ts","apps/api/src/provider-site-dental/marketplace-dental-backend.ts"] },
    "S07-R016": { pr: "414", sha: "b9b248e2fc38de7b1ae22633c4d4c69e8fe85a19", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave56-s07.md", testIds: ["apps/api/src/provider-site-dental/dental-site-core.unit.spec.ts","apps/api/src/provider-site-dental/dental-private.unit.spec.ts","apps/api/src/provider-site-dental/dental-site-core.ts","apps/api/src/provider-site-dental/dental-private.service.ts","apps/api/src/provider-site-dental/marketplace-dental-backend.ts"] },
    "S07-R017": { pr: "414", sha: "b9b248e2fc38de7b1ae22633c4d4c69e8fe85a19", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave56-s07.md", testIds: ["apps/api/src/provider-site-dental/dental-private.unit.spec.ts","apps/api/src/provider-site-dental/dental-site-core.unit.spec.ts","apps/api/src/provider-site-dental/dental-site-core.ts","apps/api/src/provider-site-dental/dental-private.service.ts","apps/api/src/provider-site-dental/dental-site.ports.ts"] },
    "S07-R018": { pr: "414", sha: "b9b248e2fc38de7b1ae22633c4d4c69e8fe85a19", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave56-s07.md", testIds: ["apps/api/src/provider-site-dental/dental-private.unit.spec.ts","apps/api/src/provider-site-dental/dental-site-core.unit.spec.ts","apps/api/src/provider-site-dental/dental-site-core.ts","apps/api/src/provider-site-dental/dental-private.service.ts","apps/api/src/provider-site-dental/dental-site.ports.ts"] },
    "S07-R036": { pr: "414", sha: "b9b248e2fc38de7b1ae22633c4d4c69e8fe85a19", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave56-s07.md", testIds: ["apps/api/src/provider-site-dental/dental-site-core.unit.spec.ts","apps/api/src/provider-site-dental/dental-private.unit.spec.ts","apps/api/src/provider-site-dental/dental-site-core.ts","apps/api/src/provider-site-dental/dental-private.service.ts","apps/api/src/provider-site-dental/dental-site.testkit.ts"] },
  };
  for (const [id, expected] of Object.entries(wave56Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.result, "MERGED", `${id} result`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.equal(row.repoPath, expected.repoPath, `${id} repoPath`);
    assert.equal(row.evidenceUri, expected.evidenceUri, `${id} evidenceUri is the wave-56 merged evidence record`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
    assert.equal(row.deployedBuild, "", `${id} deployedBuild empty`);
  }
  const wave57Expected: Record<string, { pr: string; sha: string; repoPath: string; evidenceUri: string; testIds: string[] }> = {
    "S16-R003": { pr: "70", sha: "6b3df396e8742571ec3ee8c0c18ba6f2617e6e89", repoPath: "mshall/kiorly-account", evidenceUri: "_docs/closure-32/discovery/wave57-s16.md", testIds: ["packages/idp-provider/test/migration-engine.test.ts", "packages/idp-provider/test/modes.test.ts"] },
    "S16-R004": { pr: "81", sha: "8efec53094c0c9d30b00f04d1696dad1410a436e", repoPath: "mshall/kiorly-account", evidenceUri: "_docs/closure-32/discovery/wave57-s16.md", testIds: ["packages/idp-provider/test/token-verification-security.test.ts", "packages/idp-provider/test/effective-config.test.ts"] },
    "S16-R013": { pr: "5", sha: "dcecc33077a7cc8489f6696cae1f2900b538c514", repoPath: "mshall/kiorly-patient-identity", evidenceUri: "_docs/closure-32/discovery/wave57-s16.md", testIds: ["test/matching.test.ts"] },
    "S12-R001": { pr: "363", sha: "f6e287915f83c926a9c2b99cddad17e28c308d36", repoPath: "mshall/kiorly-clinic", evidenceUri: "_docs/closure-32/discovery/wave57-s12.md", testIds: ["apps/api/src/compliance/data-use-matrix.node.test.ts"] },
    "S12-R012": { pr: "408", sha: "521ad81135fcda9f275b291b12db2acad8a6dda7", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave57-s12.md", testIds: ["apps/api/src/provider-site-clinic/clinic-site.unit.spec.ts"] },
    "S12-R013": { pr: "414", sha: "b9b248e2fc38de7b1ae22633c4d4c69e8fe85a19", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave57-s12.md", testIds: ["apps/api/src/provider-site-dental/dental-site.unit.spec.ts"] },
    "S12-R014": { pr: "413", sha: "e87f931d3c423e964d16e966b644283946deab8c", repoPath: "mshall/kiorly-marketplace", evidenceUri: "_docs/closure-32/discovery/wave57-s12.md", testIds: ["apps/api/src/provider-site-pharmacy/pharmacy-site.unit.spec.ts", "apps/api/test/provider-site-pharmacy.int.spec.ts"] },
  };
  for (const [id, expected] of Object.entries(wave57Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.result, "MERGED", `${id} result`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.equal(row.repoPath, expected.repoPath, `${id} repoPath`);
    assert.equal(row.evidenceUri, expected.evidenceUri, `${id} evidenceUri is the wave-57 merged evidence record`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
    assert.equal(row.deployedBuild, "", `${id} deployedBuild empty`);
  }
  const wave58Expected: Record<string, { pr: string; sha: string; repoPath: string; evidenceUri: string; testIds: string[] }> = {
    "S03-R002": { pr: "376", sha: "ef4ee67a06ff7ac3f1e29d643eedc85851d1730c", repoPath: "mshall/kiorly-clinic", evidenceUri: "_docs/closure-32/discovery/wave58-s03.md", testIds: [] },
    "S03-R004": { pr: "44", sha: "05f826af82db546ff537fd4e449f7994420a2b4b", repoPath: "mshall/kiorly-dental", evidenceUri: "_docs/closure-32/discovery/wave58-s03.md", testIds: ["test/brand.test.ts", "apps/dental-api/test/world-class-2.e2e.test.ts"] },
    "S03-R006": { pr: "39", sha: "5be89e08ea96a3c1053814be1802572511bfe212", repoPath: "mshall/kiorly-radiology", evidenceUri: "_docs/closure-32/discovery/wave58-s03.md", testIds: ["apps/api/test/structured-reporting.e2e.test.ts", "apps/api/test/ris.e2e.test.ts", "apps/api/test/web-ris.e2e.test.ts", "packages/adapters/test/dicomweb-orthanc.test.ts"] },
  };
  for (const [id, expected] of Object.entries(wave58Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.result, "MERGED", `${id} result`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.equal(row.repoPath, expected.repoPath, `${id} repoPath`);
    assert.equal(row.evidenceUri, expected.evidenceUri, `${id} evidenceUri is the wave-58 merged evidence record`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
    assert.equal(row.deployedBuild, "", `${id} deployedBuild empty`);
  }
  const s11Expected: Record<string, { pr: string; sha: string; testIds: string[] }> = {
    "S11-R001": { pr: "337", sha: "555a312f5893cd3abe880d9f523040d5a5c68aa6", testIds: ["apps/api/src/passport-scale/supply-core.unit.spec.ts", "apps/api/test/passport-scale-supply-launch.int.spec.ts"] },
    "S11-R014": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/home-visits.int.spec.ts", "apps/web/src/__tests__/homevisits.test.tsx"] },
    "S11-R017": { pr: "341", sha: "3a951dae4cd0930ae5a443dede457619e2f1e3b5", testIds: ["apps/api/src/passport-v2-g6/search-core.unit.spec.ts"] },
    "S11-R020": { pr: "343", sha: "b29484a8cc7af3ab49757d1fcc9668bb8a30574d", testIds: ["apps/api/test/passport-v2-g5.int.spec.ts"] },
    "S11-R021": { pr: "335", sha: "7ec23ec36c610ad87a8410e6b742816b41f0c206", testIds: ["apps/api/test/passport-care.int.spec.ts", "apps/api/src/passport-care/passport-care-booking.unit.spec.ts"] },
    "S11-R022": { pr: "335", sha: "7ec23ec36c610ad87a8410e6b742816b41f0c206", testIds: ["apps/api/test/passport-care.int.spec.ts", "apps/api/src/passport-care/passport-care-booking.unit.spec.ts"] },
    "S11-R023": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/booking.int.spec.ts", "apps/api/test/passport-care.int.spec.ts"] },
    "S11-R024": { pr: "341", sha: "3a951dae4cd0930ae5a443dede457619e2f1e3b5", testIds: ["apps/api/src/passport-v2-g6/search-core.unit.spec.ts", "apps/api/test/passport-v2-g5.int.spec.ts", "apps/api/test/passport-care.int.spec.ts"] },
    "S11-R028": { pr: "343", sha: "b29484a8cc7af3ab49757d1fcc9668bb8a30574d", testIds: ["apps/api/test/passport-v2-g5.int.spec.ts", "apps/api/test/passport-care.int.spec.ts"] },
    "S11-R031": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/webhooks.int.spec.ts", "apps/api/test/slice-c-provider-disruption.int.spec.ts", "apps/api/test/financial-invariants.int.spec.ts"] },
    "S11-R034": { pr: "335", sha: "7ec23ec36c610ad87a8410e6b742816b41f0c206", testIds: ["apps/api/test/passport-care.int.spec.ts", "apps/api/src/passport-care/passport-care-trust-activation.unit.spec.ts", "apps/api/test/feedback.int.spec.ts"] },
    "S11-R035": { pr: "335", sha: "7ec23ec36c610ad87a8410e6b742816b41f0c206", testIds: ["apps/api/test/feedback.int.spec.ts", "apps/api/test/passport-care.int.spec.ts"] },
    "S11-R037": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/status-support.int.spec.ts"] },
    "S11-R041": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/patient.int.spec.ts", "apps/api/test/booking.int.spec.ts", "apps/api/test/continuity.int.spec.ts"] },
    "S11-R042": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/records.int.spec.ts"] },
    "S11-R047": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/booking.int.spec.ts", "apps/api/test/engagement.int.spec.ts"] },
    "S11-R049": { pr: "343", sha: "b29484a8cc7af3ab49757d1fcc9668bb8a30574d", testIds: ["apps/api/src/passport-v2-g5/referral-core.unit.spec.ts", "apps/api/test/passport-v2-g5.int.spec.ts"] },
    "S11-R050": { pr: "337", sha: "555a312f5893cd3abe880d9f523040d5a5c68aa6", testIds: ["apps/api/src/passport-scale/growth-core.unit.spec.ts", "apps/api/test/passport-scale-waitlist-growth.int.spec.ts"] },
  };
  for (const [id, expected] of Object.entries(s11Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
  }
  const s01Expected: Record<string, { pr: string; sha: string; testIds: string[] }> = {
    "S01-R001": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R002": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R003": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R004": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R005": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R006": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R007": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R008": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R009": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R010": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R011": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R012": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R013": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R014": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R015": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R016": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R017": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R022": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R023": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R025": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R026": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R027": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R028": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R029": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R030": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R031": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R032": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R033": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R034": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R035": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R036": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R037": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
    "S01-R038": { pr: "269", sha: "cb7e739823794eeb87b3ba35a2939b30701d114b", testIds: [] },
  };
  for (const [id, expected] of Object.entries(s01Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
  }
  const s05Expected: Record<string, { pr: string; sha: string; testIds: string[] }> = {
    "S05-R016": { pr: "333", sha: "ffd0075545fa6167bcc1406fe6f5daa2b2aef4f2", testIds: ["apps/api/src/appointments/fs04-deposit-links.integration.test.ts", "apps/api/src/billing/kx07-kiorly-deposits.integration.test.ts", "apps/api/src/marketplace/kx06-cancellation-policy.integration.test.ts", "apps/api/src/marketplace/edge-policy-boundaries.node.test.ts", "apps/api/src/marketplace/kx06-booking-policy.node.test.ts"] },
    "S05-R020": { pr: "333", sha: "ffd0075545fa6167bcc1406fe6f5daa2b2aef4f2", testIds: ["apps/api/src/invoices/e29-invoice-engine.integration.test.ts"] },
    "S05-R025": { pr: "333", sha: "ffd0075545fa6167bcc1406fe6f5daa2b2aef4f2", testIds: ["apps/api/src/patient-onboarding/patient-onboarding.integration.test.ts", "apps/api/src/patient-identity/patient-identity.integration.test.ts"] },
    "S05-R037": { pr: "333", sha: "ffd0075545fa6167bcc1406fe6f5daa2b2aef4f2", testIds: ["apps/api/src/revenue-share/mn02-revenue-share-engine.node.test.ts", "apps/api/src/revenue-share/mn02-revenue-share.integration.test.ts"] },
    "S05-R041": { pr: "333", sha: "ffd0075545fa6167bcc1406fe6f5daa2b2aef4f2", testIds: ["apps/api/src/revenue-share/mn02-revenue-share-engine.node.test.ts", "apps/api/src/revenue-share/mn02-revenue-share.integration.test.ts", "apps/api/src/k1-clinic-day.integration.test.ts"] },
    "S05-R044": { pr: "333", sha: "ffd0075545fa6167bcc1406fe6f5daa2b2aef4f2", testIds: ["apps/api/src/revenue-share/mn02-revenue-share-engine.node.test.ts", "apps/api/src/revenue-share/mn02-revenue-share.integration.test.ts", "apps/api/src/e31-ledger-invariants.integration.test.ts"] },
    "S05-R045": { pr: "333", sha: "ffd0075545fa6167bcc1406fe6f5daa2b2aef4f2", testIds: ["apps/api/src/revenue-share/mn02-revenue-share.integration.test.ts", "apps/api/src/revenue-share/e35-statement-adjustments.integration.test.ts"] },
    "S05-R059": { pr: "333", sha: "ffd0075545fa6167bcc1406fe6f5daa2b2aef4f2", testIds: ["apps/api/src/revenue-share/mn02-revenue-share.integration.test.ts", "apps/api/src/revenue-share/e35-statement-adjustments.integration.test.ts"] },
  };
  for (const [id, expected] of Object.entries(s05Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
  }
  const s15Expected: Record<string, { pr: string; sha: string; testIds: string[] }> = {
    "S15-R003": { pr: "313", sha: "f71b776442b35a42d6b7c9de3374570e9391305e", testIds: ["apps/api/src/dashboard/money-position.integration.test.ts"] },
    "S15-R018": { pr: "313", sha: "f71b776442b35a42d6b7c9de3374570e9391305e", testIds: ["apps/api/src/dashboard/money-position.integration.test.ts"] },
    "S15-R019": { pr: "313", sha: "f71b776442b35a42d6b7c9de3374570e9391305e", testIds: ["apps/api/src/dashboard/money-position.integration.test.ts"] },
    "S15-R022": { pr: "97", sha: "e6ff3dc542fc6dcbea61dd31fd9ac2bdc8e4f29e", testIds: ["apps/api/src/financial-intelligence/command-center.integration.test.ts", "platform/test/fi-metrics-detectors.test.ts"] },
    "S15-R032": { pr: "97", sha: "e6ff3dc542fc6dcbea61dd31fd9ac2bdc8e4f29e", testIds: ["apps/api/src/invoices/e29-invoice-engine.integration.test.ts"] },
    "S15-R040": { pr: "302", sha: "f985fd40c80f2e8736c8e70ced7ea804e62875bb", testIds: ["apps/api/src/reports/branch-scope.integration.test.ts", "apps/api/src/expenses/expenses-proof-storage-quota.node.test.ts", "apps/api/src/financial-intelligence/v43-clinic-integrity.integration.test.ts"] },
    "S15-R042": { pr: "97", sha: "e6ff3dc542fc6dcbea61dd31fd9ac2bdc8e4f29e", testIds: ["apps/api/src/reports/e49-reporting-integrity.integration.test.ts", "apps/api/src/reports/rp04-ar-aging.integration.test.ts", "apps/api/src/financial-intelligence/v43-clinic-integrity.integration.test.ts"] },
    "S15-R058": { pr: "69", sha: "2d73df501f0d4d39c579e74fb41e279a660ccfee", testIds: ["platform/test/fi-metrics-detectors.test.ts"] },
    "S15-R066": { pr: "69", sha: "2d73df501f0d4d39c579e74fb41e279a660ccfee", testIds: ["platform/test/fi-action-center.test.ts", "platform/test/v51-automation-governance.test.ts"] },
    "S15-R067": { pr: "69", sha: "2d73df501f0d4d39c579e74fb41e279a660ccfee", testIds: ["platform/test/v51-automation-governance.test.ts", "platform/test/fi-action-center.test.ts"] },
    "S15-R068": { pr: "69", sha: "2d73df501f0d4d39c579e74fb41e279a660ccfee", testIds: ["platform/test/fi-action-center.test.ts", "apps/api/src/financial-intelligence/command-center.integration.test.ts"] },
    "S15-R069": { pr: "97", sha: "e6ff3dc542fc6dcbea61dd31fd9ac2bdc8e4f29e", testIds: ["apps/api/src/financial-intelligence/command-center.integration.test.ts", "platform/test/fi-metrics-detectors.test.ts", "platform/test/fi-action-center.test.ts"] },
    "S15-R070": { pr: "69", sha: "2d73df501f0d4d39c579e74fb41e279a660ccfee", testIds: ["platform/test/fi-action-center.test.ts", "platform/test/v51-automation-governance.test.ts", "apps/api/src/financial-intelligence/command-center.integration.test.ts"] },
    "S15-R071": { pr: "69", sha: "2d73df501f0d4d39c579e74fb41e279a660ccfee", testIds: ["platform/test/fi-action-center.test.ts", "platform/test/v51-automation-governance.test.ts"] },
  };
  for (const [id, expected] of Object.entries(s15Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
  }
  const s07Expected: Record<string, { pr: string; sha: string; testIds: string[] }> = {
    "S07-R001": { pr: "44", sha: "05f826af82db546ff537fd4e449f7994420a2b4b", testIds: ["apps/dental-api/test/web.e2e.test.ts", "packages/dental-domain/test/domain.test.ts"] },
    "S07-R004": { pr: "44", sha: "05f826af82db546ff537fd4e449f7994420a2b4b", testIds: ["packages/dental-domain/test/domain.test.ts"] },
    "S07-R005": { pr: "44", sha: "05f826af82db546ff537fd4e449f7994420a2b4b", testIds: ["apps/dental-api/test/world-class-2.e2e.test.ts"] },
    "S07-R009": { pr: "44", sha: "05f826af82db546ff537fd4e449f7994420a2b4b", testIds: ["apps/dental-api/test/scheduling-invariants.e2e.test.ts", "apps/dental-api/test/practice.e2e.test.ts", "apps/dental-api/test/web.e2e.test.ts"] },
    "S07-R010": { pr: "44", sha: "05f826af82db546ff537fd4e449f7994420a2b4b", testIds: ["apps/dental-api/test/scheduling-invariants.e2e.test.ts", "apps/dental-api/test/practice.e2e.test.ts"] },
    "S07-R011": { pr: "44", sha: "05f826af82db546ff537fd4e449f7994420a2b4b", testIds: ["apps/dental-api/test/http.e2e.test.ts", "packages/dental-domain/test/domain.test.ts", "packages/dental-domain/test/world-class.test.ts"] },
    "S07-R012": { pr: "44", sha: "05f826af82db546ff537fd4e449f7994420a2b4b", testIds: ["apps/dental-api/test/http.e2e.test.ts", "packages/dental-domain/test/domain.test.ts"] },
    "S07-R013": { pr: "44", sha: "05f826af82db546ff537fd4e449f7994420a2b4b", testIds: ["apps/dental-api/test/v42-commercial.e2e.test.ts"] },
    "S07-R014": { pr: "44", sha: "05f826af82db546ff537fd4e449f7994420a2b4b", testIds: ["apps/dental-api/test/v42-commercial.e2e.test.ts", "apps/dental-api/test/fi.e2e.test.ts"] },
    "S07-R020": { pr: "41", sha: "f7e83e07f7bf02a5b74b8a2fcbb1a431e9335489", testIds: ["apps/dental-api/test/photo-consent.e2e.test.ts"] },
    "S07-R023": { pr: "44", sha: "05f826af82db546ff537fd4e449f7994420a2b4b", testIds: ["apps/dental-api/test/k1-staged-quotation.e2e.test.ts", "packages/dental-domain/test/v5-staged-plan.test.ts", "packages/dental-domain/test/enterprise-staged-quotation.domain.test.ts"] },
    "S07-R015": { pr: "414", sha: "b9b248e2fc38de7b1ae22633c4d4c69e8fe85a19", testIds: ["apps/api/src/provider-site-dental/dental-site-core.unit.spec.ts","apps/api/src/provider-site-dental/dental-private.unit.spec.ts","apps/api/src/provider-site-dental/dental-site-core.ts","apps/api/src/provider-site-dental/dental-private.service.ts","apps/api/src/provider-site-dental/marketplace-dental-backend.ts"] },
    "S07-R016": { pr: "414", sha: "b9b248e2fc38de7b1ae22633c4d4c69e8fe85a19", testIds: ["apps/api/src/provider-site-dental/dental-site-core.unit.spec.ts","apps/api/src/provider-site-dental/dental-private.unit.spec.ts","apps/api/src/provider-site-dental/dental-site-core.ts","apps/api/src/provider-site-dental/dental-private.service.ts","apps/api/src/provider-site-dental/marketplace-dental-backend.ts"] },
    "S07-R017": { pr: "414", sha: "b9b248e2fc38de7b1ae22633c4d4c69e8fe85a19", testIds: ["apps/api/src/provider-site-dental/dental-private.unit.spec.ts","apps/api/src/provider-site-dental/dental-site-core.unit.spec.ts","apps/api/src/provider-site-dental/dental-site-core.ts","apps/api/src/provider-site-dental/dental-private.service.ts","apps/api/src/provider-site-dental/dental-site.ports.ts"] },
    "S07-R018": { pr: "414", sha: "b9b248e2fc38de7b1ae22633c4d4c69e8fe85a19", testIds: ["apps/api/src/provider-site-dental/dental-private.unit.spec.ts","apps/api/src/provider-site-dental/dental-site-core.unit.spec.ts","apps/api/src/provider-site-dental/dental-site-core.ts","apps/api/src/provider-site-dental/dental-private.service.ts","apps/api/src/provider-site-dental/dental-site.ports.ts"] },
    "S07-R036": { pr: "414", sha: "b9b248e2fc38de7b1ae22633c4d4c69e8fe85a19", testIds: ["apps/api/src/provider-site-dental/dental-site-core.unit.spec.ts","apps/api/src/provider-site-dental/dental-private.unit.spec.ts","apps/api/src/provider-site-dental/dental-site-core.ts","apps/api/src/provider-site-dental/dental-private.service.ts","apps/api/src/provider-site-dental/dental-site.testkit.ts"] },
  };
  for (const [id, expected] of Object.entries(s07Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
  }
  const s08Expected: Record<string, { pr: string; sha: string; testIds: string[] }> = {
    "S08-R001": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/golden-flow.e2e.test.ts", "apps/api/test/electronic-orders.e2e.test.ts", "apps/api/test/closure-flow.e2e.test.ts", "apps/api/test/reception.e2e.test.ts"] },
    "S08-R002": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/mobile.e2e.test.ts", "apps/api/test/nurse-samples.e2e.test.ts", "apps/api/test/schema.e2e.test.ts"] },
    "S08-R004": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/preanalytics.e2e.test.ts"] },
    "S08-R006": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/nurse-samples.e2e.test.ts", "apps/api/test/preanalytics.e2e.test.ts", "apps/api/test/gateway-agent.e2e.test.ts", "apps/api/test/home-collection.e2e.test.ts"] },
    "S08-R007": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/analytics.e2e.test.ts", "apps/api/test/gateway-agent.e2e.test.ts", "apps/api/test/mobile.e2e.test.ts"] },
    "S08-R008": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/analysis.e2e.test.ts", "apps/api/test/gateway-agent.e2e.test.ts"] },
    "S08-R010": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/golden-flow.e2e.test.ts", "apps/api/test/depth-k2-handoff-correction.e2e.test.ts", "apps/api/test/compliance.e2e.test.ts"] },
    "S08-R011": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/golden-flow.e2e.test.ts", "apps/api/test/analysis.e2e.test.ts", "apps/api/test/reporting.e2e.test.ts"] },
    "S08-R013": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/analysis.e2e.test.ts", "apps/api/test/depth-k2-handoff-correction.e2e.test.ts", "apps/api/test/report-verification.e2e.test.ts"] },
    "S08-R014": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/reception.e2e.test.ts", "apps/api/test/nurse-samples.e2e.test.ts", "apps/api/test/mobile.e2e.test.ts", "apps/api/test/specimen-exceptions.e2e.test.ts", "apps/api/test/schema.e2e.test.ts"] },
    "S08-R016": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/preanalytics.e2e.test.ts", "apps/api/src/modules/specimens/specimens.node.test.ts", "apps/api/src/modules/specimens/v5-reject-recollect.node.test.ts", "apps/api/test/nurse-samples.e2e.test.ts"] },
    "S08-R017": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/preanalytics.e2e.test.ts", "apps/api/src/modules/specimens/v5-reject-recollect.node.test.ts", "apps/api/test/nurse-samples.e2e.test.ts"] },
    "S08-R024": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/golden-flow.e2e.test.ts", "apps/api/test/analysis.e2e.test.ts", "apps/api/test/depth-k2-handoff-correction.e2e.test.ts", "apps/api/test/state-machines.e2e.test.ts"] },
    "S08-R025": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/safety-stop-ship.e2e.test.ts", "apps/api/test/integration-contract-1180.e2e.test.ts", "apps/api/test/closure-flow.e2e.test.ts", "apps/api/test/mobile.e2e.test.ts", "apps/api/src/modules/critical/critical-ack.node.test.ts"] },
    "S08-R026": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/reception.e2e.test.ts", "apps/api/test/depth-k2-handoff-correction.e2e.test.ts", "apps/api/test/analysis.e2e.test.ts", "apps/api/test/safety-stop-ship.e2e.test.ts"] },
    "S08-R031": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/preanalytics.e2e.test.ts", "apps/api/test/depth-k2-handoff-correction.e2e.test.ts", "apps/api/test/nurse-samples.e2e.test.ts", "apps/api/test/mobile.e2e.test.ts"] },
    "S08-R032": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/golden-flow.e2e.test.ts", "apps/api/test/preanalytics.e2e.test.ts", "apps/api/test/nurse-samples.e2e.test.ts", "apps/api/test/mobile.e2e.test.ts"] },
    "S08-R038": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/preanalytics.e2e.test.ts", "apps/api/test/specimen-exceptions.e2e.test.ts"] },
    "S08-R040": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/analysis.e2e.test.ts", "apps/api/test/device-gateway-flow.e2e.test.ts", "apps/api/test/lab-integrity.e2e.test.ts", "apps/api/test/e17-result-duplicates.e2e.test.ts"] },
    "S08-R042": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/preanalytics.e2e.test.ts", "apps/api/test/nurse-samples.e2e.test.ts", "apps/api/src/modules/specimens/v5-reject-recollect.node.test.ts", "apps/api/src/modules/specimens/specimens.node.test.ts"] },
    "S08-R045": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/analysis.e2e.test.ts", "apps/api/test/report-verification.e2e.test.ts", "apps/api/test/safety-stop-ship.e2e.test.ts", "apps/api/test/depth-k2-handoff-correction.e2e.test.ts"] },
  };
  for (const [id, expected] of Object.entries(s08Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
  }
  const s28Expected: Record<string, { pr: string; sha: string; testIds: string[] }> = {
    "S28-R017": { pr: "343", sha: "b29484a8cc7af3ab49757d1fcc9668bb8a30574d", testIds: ["apps/api/src/passport-v2-g5/referral-core.unit.spec.ts", "apps/api/test/passport-v2-g5.int.spec.ts"] },
    "S28-R019": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/lab-network.e2e.test.ts", "apps/web/e2e/lx-network.spec.ts"] },
    "S28-R020": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/lab-network.e2e.test.ts"] },
    "S28-R021": { pr: "343", sha: "b29484a8cc7af3ab49757d1fcc9668bb8a30574d", testIds: ["apps/api/src/passport-v2-g5/referral-core.unit.spec.ts", "apps/api/test/passport-v2-g5.int.spec.ts"] },
    "S28-R022": { pr: "36", sha: "9f04b71c78967cbd1d6d19daa49171ce905e4b38", testIds: ["apps/api/test/lab-network.e2e.test.ts", "apps/api/test/consent.e2e.test.ts"] },
    "S28-R023": { pr: "343", sha: "b29484a8cc7af3ab49757d1fcc9668bb8a30574d", testIds: ["apps/api/src/passport-v2-g5/referral-core.unit.spec.ts", "apps/api/test/passport-v2-g5.int.spec.ts"] },
    "S28-R030": { pr: "343", sha: "b29484a8cc7af3ab49757d1fcc9668bb8a30574d", testIds: ["apps/api/src/passport-v2-g5/referral-core.unit.spec.ts", "apps/api/test/passport-v2-g5.int.spec.ts"] },
    "S28-R031": { pr: "36", sha: "1d60caa223cfdb593abc43a0628f0dc9f2dede6b", testIds: ["apps/api/test/referral-intake-flow.e2e.test.ts"] },
    "S28-R034": { pr: "317", sha: "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac", testIds: ["apps/api/src/clinical/g-p0-01-lab-correction.integration.test.ts", "apps/api/src/clinical/lab-orders.integration.test.ts"] },
    "S28-R036": { pr: "343", sha: "b29484a8cc7af3ab49757d1fcc9668bb8a30574d", testIds: ["apps/api/src/passport-v2-g5/referral-core.unit.spec.ts", "apps/api/test/passport-v2-g5.int.spec.ts"] },
  };
  for (const [id, expected] of Object.entries(s28Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
  }
  const s14Expected: Record<string, { pr: string; sha: string; testIds: string[] }> = {
    "S14-R007": { pr: "1", sha: "050dca2c7ec0f6b81fc11604c75a382c83e84457", testIds: ["test/contract-reference.test.ts", "test/reference-scenarios.test.ts", "test/contract-negative.test.ts", "apps/api/test/pay-scenarios.int.spec.ts"] },
    "S14-R019": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/src/pay/ledger.unit.spec.ts", "apps/api/test/pay-ledger-immutable.int.spec.ts", "apps/api/test/pay.int.spec.ts"] },
    "S14-R020": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["test/money-1.0.test.ts", "apps/api/src/pay/ledger.unit.spec.ts", "apps/api/test/pay-ledger-immutable.int.spec.ts"] },
    "S14-R021": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/pay-ledger-immutable.int.spec.ts"] },
    "S14-R022": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/pay-ledger-immutable.int.spec.ts", "apps/api/src/pay/ledger.unit.spec.ts"] },
    "S14-R024": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/src/pay/ledger.unit.spec.ts", "apps/api/test/pay.int.spec.ts", "apps/api/test/pay-edge.int.spec.ts", "apps/api/test/pay-webhook-inbox.int.spec.ts", "apps/api/src/pay/psp-vendors.unit.spec.ts"] },
    "S14-R025": { pr: "1", sha: "050dca2c7ec0f6b81fc11604c75a382c83e84457", testIds: ["test/manifest-domain.test.ts", "apps/api/test/pay-webhook-inbox.int.spec.ts", "apps/api/test/pay-edge.int.spec.ts", "apps/api/test/pay-real-psp.int.spec.ts"] },
    "S14-R026": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/pay.int.spec.ts", "apps/api/test/pay-real-psp.int.spec.ts", "apps/api/test/pay-edge.int.spec.ts", "apps/api/src/pay/psp-vendors.unit.spec.ts", "test/contract-negative.test.ts"] },
    "S14-R028": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/pay-webhook-inbox.int.spec.ts"] },
    "S14-R029": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/pay.int.spec.ts", "apps/api/test/pay-real-psp.int.spec.ts", "apps/api/test/pay-corporate.int.spec.ts", "apps/api/test/growth-sponsored-pay.int.spec.ts"] },
    "S14-R031": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/pay-unified.int.spec.ts", "apps/api/test/pay-webhook-inbox.int.spec.ts"] },
    "S14-R032": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/pay-payouts-disputes.int.spec.ts", "apps/api/test/pay-real-psp.int.spec.ts"] },
    "S14-R038": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/pay.int.spec.ts", "apps/api/test/pay-scenarios.int.spec.ts", "apps/api/test/pay-real-psp.int.spec.ts"] },
    "S14-R039": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/pay-payouts-disputes.int.spec.ts", "apps/api/test/pay-real-psp.int.spec.ts"] },
    "S14-R041": { pr: "317", sha: "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac", testIds: ["apps/api/src/billing-platform/ws5-kiorly-pay.integration.test.ts", "apps/api/test/pay-real-psp.int.spec.ts"] },
    "S14-R045": { pr: "317", sha: "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac", testIds: ["apps/api/src/subscriptions/sub01-renewal.integration.test.ts", "apps/web/e2e/sub01-plan-billing.spec.ts"] },
    "S14-R050": { pr: "317", sha: "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac", testIds: ["apps/api/src/credits/cr05-credit-wallet.integration.test.ts", "apps/api/src/credits/cr05c-credit-guards.integration.test.ts", "apps/api/src/credits/cr05-credit-wallet.node.test.ts"] },
    "S14-R052": { pr: "317", sha: "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac", testIds: ["apps/api/src/credits/cr05b-credit-fee-drawdown.integration.test.ts"] },
    "S14-R059": { pr: "351", sha: "5a01c2c532ee71f53401cbbbccd4adc4def78f9f", testIds: ["apps/api/test/pay.int.spec.ts", "apps/api/test/pay-scenarios.int.spec.ts", "apps/api/test/pay-real-psp.int.spec.ts"] },
  };
  for (const [id, expected] of Object.entries(s14Expected)) {
    const row = advanced.find((candidate: any) => candidate.id === id);
    assert.ok(row, `${id} advanced`);
    assert.equal(row.pr, expected.pr, `${id} pr`);
    assert.equal(row.sha, expected.sha, `${id} sha`);
    assert.deepEqual(row.testIds, expected.testIds, `${id} testIds`);
  }
  const s22ConsentRow = advanced.find((row: any) => row.id === "S22-R026");
  assert.deepEqual(s22ConsentRow.testIds, [
    "apps/api/src/passport-consent/passport-consent.node.test.ts",
    "apps/api/src/passport-consent/passport-consent.integration.test.ts",
    "apps/api/src/compliance/sc03-consent-policy.integration.test.ts",
    "apps/api/src/compliance/e19-consent-parity.integration.test.ts",
    "platform/test/reference-engines.test.ts",
  ]);
  assert.ok(existsSync(join(REPO_ROOT, "platform/test/reference-engines.test.ts")), "S22-R026 in-tree workspace test exists");
  const s22SupportViewRow = advanced.find((row: any) => row.id === "S22-R028");
  assert.deepEqual(s22SupportViewRow.testIds, [
    "apps/api/src/support/support-mask.node.test.ts",
    "apps/api/src/support/support-access-session.node.test.ts",
    "apps/api/src/support/pa04-support-access.integration.test.ts",
  ]);
  assert.equal(s22SupportViewRow.pr, "316");
  assert.equal(s22SupportViewRow.sha, "e77a758d903d2a92bb96c4c6d7fb6f649bcf3fc7");
  assert.equal(s22SupportViewRow.evidenceUri, "_docs/closure-32/PROGRESS_LEDGER_2026-12-17.md");
  const s22PrivilegedMfaRow = advanced.find((row: any) => row.id === "S22-R012");
  assert.deepEqual(s22PrivilegedMfaRow.testIds, [
    "apps/api/src/auth/privileged-mfa.interceptor.node.test.ts",
    "apps/api/src/auth/privileged-mfa-enforcement.node.test.ts",
    "apps/api/src/auth/sc04-mfa-policy.integration.test.ts",
  ]);
  assert.equal(s22PrivilegedMfaRow.pr, "317");
  assert.equal(s22PrivilegedMfaRow.sha, "bee12e70cce43ca8bd8d6e0a9d2584d7ac5bcbac");
  assert.equal(s22PrivilegedMfaRow.evidenceUri, "_docs/closure-32/PROGRESS_LEDGER_2026-12-17.md");
  const s22IntegrationRecoveryRow = advanced.find((row: any) => row.id === "S22-R050");
  assert.deepEqual(s22IntegrationRecoveryRow.testIds, [
    "apps/api/src/professional-calendar/calendar-sync.node.test.ts",
    "apps/api/src/professional-calendar/earnings-sync.node.test.ts",
    "apps/api/src/clinical/erx-wp2-lifecycle.integration.test.ts",
    "e2e/test/10-resilience.e2e.ts",
    "e2e/test/xp/xp-07-failure-injection.xp.ts",
    "e2e/test/xp/xp-08-comms.xp.ts",
    "e2e/test/xp/xp-26-pay-outage.xp.ts",
  ]);
  assert.equal(s22IntegrationRecoveryRow.pr, "116");
  assert.equal(s22IntegrationRecoveryRow.sha, "0b706d7fe0bfb25a081fb0e488299c56127935e4");
  assert.equal(s22IntegrationRecoveryRow.evidenceUri, "_docs/closure-32/CLOSURE32_STATUS.md");
  assert.deepEqual(
    advanced.filter((row: any) => row.testIds.length === 0).map((row: any) => row.id),
    ["S01-R001", "S01-R002", "S01-R003", "S01-R004", "S01-R005", "S01-R006", "S01-R007", "S01-R008", "S01-R009", "S01-R010", "S01-R011", "S01-R012", "S01-R013", "S01-R014", "S01-R015", "S01-R016", "S01-R017", "S01-R022", "S01-R023", "S01-R025", "S01-R026", "S01-R027", "S01-R028", "S01-R029", "S01-R030", "S01-R031", "S01-R032", "S01-R033", "S01-R034", "S01-R035", "S01-R036", "S01-R037", "S01-R038", "S03-R002", "S13-R008", "S13-R009", "S13-R010", "S13-R011", "S13-R012", "S13-R013", "S13-R014", "S18-R055", "S19-R023", "S19-R024", "S20-R015", "S20-R017", "S20-R022", "S20-R024", "S20-R026", "S20-R027", "S20-R028", "S20-R029", "S20-R030", "S20-R031", "S20-R032", "S20-R033", "S20-R034", "S20-R035", "S20-R066", "S20-R067", "S20-R068", "S20-R070", "S22-R001", "S22-R002", "S22-R003", "S22-R004", "S22-R005", "S22-R006", "S22-R007", "S22-R008", "S22-R009", "S22-R010", "S22-R042", "S22-R043", "S23-R001", "S23-R002", "S23-R003", "S23-R004", "S23-R005", "S23-R006", "S25-R009", "S25-R024", "S26-R025", "S26-R033", "S26-R034", "S26-R035", "S26-R039", "S26-R040", "S26-R041", "S29-R001", "S29-R002", "S29-R003", "S29-R004", "S29-R005", "S29-R006", "S29-R007", "S29-R008", "S29-R009", "S29-R010", "S29-R011", "S29-R012", "S29-R013", "S29-R014", "S29-R019", "S29-R020", "S29-R021", "S29-R022", "S29-R023", "S29-R024", "S29-R025"],
  );
  for (const row of allRows.filter((r: any) => r.result === "NOT_STARTED")) {
    assert.equal(row.evidenceUri, "", `${row.id} NOT_STARTED carries no evidenceUri`);
    assert.equal(row.pr, "", `${row.id} NOT_STARTED carries no pr`);
    assert.equal(row.sha, "", `${row.id} NOT_STARTED carries no sha`);
    assert.deepEqual(row.testIds, [], `${row.id} NOT_STARTED carries no testIds`);
  }

  // S31 itself: 48 rows — 5 MERGED by the twenty-fourth evidence pass plus S31-R041 from wave 47
  // and 42 NOT_STARTED; no verification or release candidate is claimed.
  assert.equal(scorecard.s31.rowCount, 48);
  assert.equal(scorecard.s31.counts.NOT_STARTED, 42);
  assert.equal(scorecard.s31.counts.MERGED, 6);
  assert.deepEqual(
    scorecard.s31.rows.filter((row: any) => row.result === "MERGED").map((row: any) => row.id).sort(),
    ["S31-R001", "S31-R016", "S31-R017", "S31-R041", "S31-R045", "S31-R046"],
  );
  assert.ok(scorecard.s31.rows.filter((row: any) => row.result === "NOT_STARTED").length === 42);
  assert.equal(scorecard.claims.releaseCandidate, "NONE_IDENTIFIED");
  assert.equal(scorecard.claims.verificationClaimed, false);
  assert.equal(scorecard.claims.acceptanceClaimed, false);
  assert.equal(scorecard.claims.provenCommercialReadiness, false);
  assert.equal(scorecard.selfChecks.allOk, true);
  assert.equal(scorecard.selfChecks.failed, 0);
});

test("closure32 S31: metric records carry the 13 required fields as NOT_YET_MEASURED; no metric is PASS", () => {
  assert.deepEqual([...METRIC_RECORD_FIELDS], EXPECTED_FIELDS);
  assert.deepEqual(scorecard.scorecard.metricRecordSchema.required, EXPECTED_FIELDS);
  assert.equal(Object.keys(scorecard.scorecard.metricRecordSchema.properties).length, 13);
  assert.equal(scorecard.scorecard.metricRecordSchema.pendingValue, PENDING_VALUE);

  const metrics = scorecard.scorecard.metrics;
  assert.ok(metrics.length >= 20, `expected the S31 metric catalog, got ${metrics.length}`);
  for (const metric of metrics) {
    for (const field of EXPECTED_FIELDS) {
      assert.ok(field in metric, `${metric.id} missing field ${field}`);
      assert.equal(metric[field], PENDING_VALUE, `${metric.id}.${field} must be pending`);
    }
    assert.ok(STATUSES.includes(metric.status), `${metric.id} status ${metric.status}`);
    assert.notEqual(metric.status, "PASS", `${metric.id} must not be PASS`);
    assert.notEqual(metric.status, "FAIL", `${metric.id} must not be FAIL`);
    assert.equal(metric.measured, false, `${metric.id} measured`);
    assert.equal(metric.measurement.value, null, `${metric.id} measurement.value`);
    assert.equal(metric.measurement.numerator, null, `${metric.id} measurement.numerator`);
    assert.equal(metric.measurement.denominator, null, `${metric.id} measurement.denominator`);
  }

  // Every metric record maps to a real S31 requirement row; S31-R021..R043 are covered exactly once.
  const mappedRows = [...new Set(metrics.flatMap((metric: any) => metric.requirementRows))];
  for (const row of mappedRows) {
    assert.ok(manifest.rows.some((r: any) => r.id === row && r.section === "S31"), `${row} is a real S31 requirement row`);
  }
  const expectedRows = Array.from({ length: 23 }, (_, i) => `S31-R${String(21 + i).padStart(3, "0")}`);
  assert.deepEqual([...mappedRows].sort(), [...expectedRows].sort());

  // Pending status counts add up; the vocabulary is exercised without any PASS or FAIL.
  const counts = scorecard.scorecard.statusCounts;
  assert.equal(counts.PASS, 0);
  assert.equal(counts.FAIL, 0);
  assert.ok(counts.BLOCKED > 0, "pending gates waiting on a candidate are BLOCKED");
  assert.ok(counts.INSUFFICIENT_DATA > 0, "unmeasured metrics are INSUFFICIENT_DATA");
  assert.ok(counts.NOT_YET_MATURE > 0, "the Day-90 cohort is NOT_YET_MATURE");
  assert.equal(Object.values(counts).reduce((sum, n: any) => sum + n, 0), metrics.length);
  for (const kind of Object.values(scorecard.scorecard.kindCounts) as any[]) {
    assert.equal(Object.values(kind.countsByStatus).reduce((sum: number, n: any) => sum + n, 0), kind.total);
  }
});

test("closure32 S31: release safety gates are pending (none PASS), a candidate gate is BLOCKED and Day-90 retention is NOT_YET_MATURE", () => {
  const gates = scorecard.releaseSafetyGates;
  assert.equal(gates.gates.length, 7);
  assert.equal(gates.materialDefectBlocks.length, 3);
  assert.ok(gates.gates.every((gate: any) => !["PASS", "FAIL"].includes(gate.status)));
  assert.ok(gates.materialDefectBlocks.every((block: any) => !["PASS", "FAIL"].includes(block.status)));
  assert.equal(gates.overall, "BLOCKED");
  assert.equal(gates.releaseReady, false);
  assert.equal(gates.countsByStatus.PASS, 0);
  assert.equal(gates.countsByStatus.BLOCKED, 3);
  assert.equal(gates.countsByStatus.INSUFFICIENT_DATA, 4);

  const criticalWorkflows = gates.gates.find((gate: any) => gate.id === "S31-G04");
  assert.ok(criticalWorkflows, "critical-workflows gate present");
  assert.equal(criticalWorkflows.requirementRows[0], "S31-R024");
  assert.equal(criticalWorkflows.status, "BLOCKED");

  const retention = scorecard.scorecard.metrics.find((metric: any) => metric.requirementRows.includes("S31-R034"));
  assert.ok(retention, "Day-90 retention metric present");
  assert.equal(retention.status, "NOT_YET_MATURE");

  // Thresholds come from the section-31 prompt as proposed targets; the 13-field record target stays pending.
  const completion = scorecard.scorecard.metrics.find((metric: any) => metric.requirementRows.includes("S31-R031"));
  assert.equal(completion.proposedTarget.comparator, ">=");
  assert.equal(completion.proposedTarget.threshold, 90);
  assert.equal(completion.proposedTarget.unit, "percent");
  assert.equal(completion.target, PENDING_VALUE);
  assert.equal(scorecard.claims.provenCommercialReadiness, false);
});

test("closure32 S31: zero eligible denominator is INSUFFICIENT_DATA and never PASS", () => {
  const target = { comparator: ">=", threshold: 90, unit: "percent" };
  for (const input of [
    { numerator: 0, denominator: 0, target },
    { numerator: 12, denominator: 0, target },
    { numerator: 0, denominator: 0, target, mature: false },
  ]) {
    const result = evaluateMetric(input);
    assert.equal(result.status, "INSUFFICIENT_DATA");
    assert.notEqual(result.status, "PASS");
  }
  assert.equal(evaluateMetric({ numerator: null, denominator: null, target }).status, "INSUFFICIENT_DATA");
  assert.equal(evaluateMetric({ numerator: 0, denominator: undefined, target }).status, "INSUFFICIENT_DATA");
  // A zero numerator over an eligible denominator is a real FAIL, not hidden as "no data".
  assert.equal(evaluateMetric({ numerator: 0, denominator: 10, target }).status, "FAIL");
});

test("closure32 S31: evaluateMetric distinguishes PASS, FAIL, BLOCKED, INSUFFICIENT_DATA and NOT_YET_MATURE", () => {
  const target = { comparator: ">=", threshold: 90, unit: "percent" };
  const pass = evaluateMetric({ numerator: 9, denominator: 10, target });
  assert.equal(pass.status, "PASS");
  assert.equal(pass.value, 90);

  assert.equal(evaluateMetric({ numerator: 8, denominator: 10, target }).status, "FAIL");
  assert.equal(evaluateMetric({ numerator: 9, denominator: 10, target, blocked: true }).status, "BLOCKED");
  assert.equal(evaluateMetric({ numerator: 0, denominator: 0, target }).status, "INSUFFICIENT_DATA");
  assert.equal(evaluateMetric({ numerator: 5, denominator: 10, target, mature: false }).status, "NOT_YET_MATURE");
  assert.equal(evaluateMetric({ numerator: 1, denominator: 2, target, minimumDenominator: 5 }).status, "INSUFFICIENT_DATA");

  // Comparator directions and units: ratio "< 1" (support) and count "== 0" (defects).
  const support = { comparator: "<", threshold: 1, unit: "ratio" };
  assert.equal(evaluateMetric({ numerator: 2, denominator: 3, target: support }).status, "PASS");
  assert.equal(evaluateMetric({ numerator: 1, denominator: 1, target: support }).status, "FAIL");
  const defects = { comparator: "==", threshold: 0, unit: "count" };
  assert.equal(evaluateMetric({ numerator: 0, denominator: 1, target: defects }).status, "PASS");
  assert.equal(evaluateMetric({ numerator: 2, denominator: 1, target: defects }).status, "FAIL");

  // Invalid measurements/targets throw instead of guessing.
  assert.throws(() => evaluateMetric({ numerator: -1, denominator: 1, target }), RangeError);
  assert.throws(() => evaluateMetric({ numerator: 1, denominator: -1, target }), RangeError);
  assert.throws(() => evaluateMetric({ numerator: Number.NaN, denominator: 1, target }), TypeError);
  assert.throws(() => evaluateMetric({ numerator: 1, denominator: 1, target: { comparator: "~", threshold: 1 } }), TypeError);
  assert.throws(() => evaluateMetric({ numerator: 1, denominator: 1, target: { comparator: ">=", threshold: Number.NaN } }), TypeError);
  assert.throws(() => evaluateMetric({ numerator: 1, denominator: 1, target: { comparator: ">=", threshold: 1, unit: "furlongs" } }), TypeError);
  assert.throws(() => evaluateMetric(null as any), TypeError);
});

test("closure32 S31: status vocabulary is the five S31 values and aggregate precedence never turns a blocker into PASS", () => {
  assert.deepEqual([...STATUSES], ["PASS", "FAIL", "BLOCKED", "INSUFFICIENT_DATA", "NOT_YET_MATURE"]);
  assert.equal(aggregateStatus(["PASS"]), "PASS");
  assert.equal(aggregateStatus(["PASS", "PASS", "PASS"]), "PASS");
  assert.equal(aggregateStatus([]), "INSUFFICIENT_DATA");
  assert.equal(aggregateStatus(["PASS", "NOT_YET_MATURE"]), "NOT_YET_MATURE");
  assert.equal(aggregateStatus(["NOT_YET_MATURE", "INSUFFICIENT_DATA"]), "INSUFFICIENT_DATA");
  assert.equal(aggregateStatus(["INSUFFICIENT_DATA", "BLOCKED"]), "BLOCKED");
  assert.equal(aggregateStatus(["BLOCKED", "FAIL"]), "FAIL");
  assert.throws(() => aggregateStatus(["PASS", "GREEN"]), TypeError);
  assert.throws(() => aggregateStatus("PASS" as any), TypeError);
});

test("closure32 S31: small sensitive groups are suppressed while non-sensitive or large groups keep raw counts", () => {
  assert.equal(SMALL_GROUP_SUPPRESSION_THRESHOLD, 5);
  const rows = [
    { group: "product:a", count: 4, sensitive: true },
    { group: "product:b", count: 5, sensitive: true },
    { group: "public-total", count: 3, sensitive: false },
    { group: "empty", count: null, sensitive: true },
  ];
  const out = applySmallGroupSuppression(rows);
  assert.equal(out[0].count, null);
  assert.equal(out[0].suppressed, true);
  assert.equal(out[1].count, 5);
  assert.equal(out[1].suppressed, false);
  assert.equal(out[2].count, 3);
  assert.equal(out[2].suppressed, false);
  assert.equal(out[3].count, null);
  // Original rows are untouched.
  assert.equal(rows[0].count, 4);
  // A stricter threshold suppresses more.
  const strict = applySmallGroupSuppression(rows, { threshold: 10 });
  assert.equal(strict[1].count, null);
  assert.equal(strict[1].suppressed, true);
  assert.throws(() => applySmallGroupSuppression(rows, { threshold: 0 }), RangeError);
  assert.throws(() => applySmallGroupSuppression("nope" as any), TypeError);
});

test("closure32 S31: validateInputs accepts the real manifest/catalog and rejects broken manifests", () => {
  assert.deepEqual(validateInputs(manifest, catalog), []);

  const expectManifestError = (mutate: (copy: any) => void, pattern: RegExp) => {
    const bad = structuredClone(manifest);
    mutate(bad);
    const errors = validateInputs(bad, catalog);
    assert.ok(errors.length > 0, "expected validation errors");
    assert.ok(errors.some((error: string) => pattern.test(error)), `expected an error matching ${pattern}, got: ${errors.join(" | ")}`);
    assert.throws(
      () => buildScorecard(bad, catalog),
      (error: any) => error instanceof ScorecardInputError && Array.isArray(error.errors) && error.errors.length === errors.length,
    );
  };

  expectManifestError((copy) => { copy.sections.pop(); }, /sections must contain 32/);
  expectManifestError((copy) => { copy.rows[1].id = copy.rows[0].id; }, /duplicate manifest row id/);
  expectManifestError((copy) => { copy.rows[0].result = "DONE"; }, /invalid result state "DONE"/);
  expectManifestError((copy) => { copy.rows[0].section = "S99"; }, /unknown section "S99"/);
  expectManifestError((copy) => { copy.sections[0].rowCount += 1; }, /declares rowCount/);
  expectManifestError((copy) => { copy.rows.pop(); }, /differs from manifest\.rows length|declares rowCount/);
  expectManifestError((copy) => { copy.denominator.rowsFrozen = false; }, /rowsFrozen must be true/);
  expectManifestError((copy) => { copy.crossCutting.rows.pop(); }, /crossCuttingRows|crossCutting\.rowCount/);
  expectManifestError((copy) => { copy.rows[0].id = "S01-X"; }, /not a well-formed section row id/);

  assert.throws(() => buildScorecard(null as any, catalog), ScorecardInputError);
  assert.throws(() => buildScorecard(manifest, null as any), ScorecardInputError);
});

test("closure32 S31: validateInputs rejects broken S27 scenario catalogs", () => {
  const expectCatalogError = (mutate: (copy: any) => void, pattern: RegExp) => {
    const bad = structuredClone(catalog);
    mutate(bad);
    const errors = validateInputs(manifest, bad);
    assert.ok(errors.length > 0, "expected validation errors");
    assert.ok(errors.some((error: string) => pattern.test(error)), `expected an error matching ${pattern}, got: ${errors.join(" | ")}`);
    assert.throws(() => buildScorecard(manifest, bad), ScorecardInputError);
  };

  expectCatalogError((copy) => { copy.metadata.id = "OTHER"; }, /catalog\.metadata\.id/);
  expectCatalogError((copy) => { copy.scenarios[1].id = copy.scenarios[0].id; }, /duplicate scenario id/);
  expectCatalogError((copy) => { copy.scenarios[0].status = "GREEN"; }, /not listed in catalog\.statusValues/);
  expectCatalogError((copy) => { copy.scenarios[0].evidence = null; }, /evidence must be an array/);
  expectCatalogError((copy) => { delete copy.performanceBudgets.metrics[0].observed; }, /must carry observed/);
  expectCatalogError((copy) => { delete copy.performanceBudgets; }, /performanceBudgets must be an object/);

  const claimsPass = structuredClone(catalog);
  claimsPass.scenarios[0].status = "PASS";
  assert.ok(validateInputs(manifest, claimsPass).some((error: string) => error.includes("claims PASS without a runId and evidence")));
  assert.throws(() => buildScorecard(manifest, claimsPass), ScorecardInputError);
});

test("closure32 S31: CLI emits markdown by default and parseable JSON with --json", () => {
  const md = spawnSync(process.execPath, [GENERATOR], SPAWN_OPTIONS);
  assert.equal(md.status, 0, md.stderr);
  assert.match(md.stdout, /^# KIORLY_CLOSURE_32 — S31 Enterprise Acceptance Scorecard/);
  assert.ok(md.stdout.includes("**Engineering status (recorded manifest state):** **NON_NOT_STARTED_ROWS_PRESENT**"));
  assert.ok(md.stdout.includes("**Release candidate:** **NONE_IDENTIFIED**"));
  assert.ok(md.stdout.includes("Status: recorded manifest state is not uniformly NOT_STARTED (NON_NOT_STARTED_ROWS_PRESENT)."));
  assert.ok(md.stdout.includes("Verification claimed:** **no**"));
  assert.ok(md.stdout.includes("NOT_YET_MEASURED"));
  assert.ok(md.stdout.includes("1,716"));
  assert.ok(md.stdout.includes("NOT_STARTED: 1,687 · MERGED: 414"));
  assert.ok(md.stdout.includes("| S01 | EXECUTIVE REALITY CHECK | 39 | NOT_STARTED: 6 · MERGED: 33 |"));
  assert.ok(md.stdout.includes("| S03 | PRODUCT IDENTITY AND VALUE | 23 | NOT_STARTED: 20 · MERGED: 3 |"));
  assert.ok(md.stdout.includes("| S05 | CLINIC OPERATIONS AND PRACTITIONER COMPENSATION | 59 | NOT_STARTED: 51 · MERGED: 8 |"));
  assert.ok(md.stdout.includes("| S15 | FINANCE THAT OWNERS CAN USE | 79 | NOT_STARTED: 65 · MERGED: 14 |"));
  assert.ok(md.stdout.includes("| S13 | MIGRATION HUB AS A STANDALONE SHARED SERVICE | 102 | NOT_STARTED: 91 · MERGED: 11 |"));
  assert.ok(md.stdout.includes("| S30 | 90-DAY VALIDATION PROGRAM | 62 | NOT_STARTED: 62 |"));
  assert.ok(md.stdout.includes("| S06 | PHARMACY AND HARDWARE | 75 | NOT_STARTED: 51 · MERGED: 24 |"));
  assert.ok(md.stdout.includes("| S07 | DENTAL AS A SPECIALTY | 41 | NOT_STARTED: 25 · MERGED: 16 |"));
  assert.ok(md.stdout.includes("| S10 | NURSING AND HOME CARE | 39 | NOT_STARTED: 21 · MERGED: 18 |"));
  assert.ok(md.stdout.includes("| S08 | LABORATORY TRACEABILITY | 49 | NOT_STARTED: 28 · MERGED: 21 |"));
  assert.ok(md.stdout.includes("| S14 | KIORLY PAY, SUBSCRIPTIONS AND TOP-UP | 88 | NOT_STARTED: 69 · MERGED: 19 |"));
  assert.ok(md.stdout.includes("| S28 | DEFENSIBLE CONNECTED CARE | 45 | NOT_STARTED: 35 · MERGED: 10 |"));
  assert.ok(md.stdout.includes("| S23 | PRICING, PACKAGES AND UNIT ECONOMICS | 74 | NOT_STARTED: 57 · MERGED: 17 |"));
  assert.ok(md.stdout.includes("| S24 | ACQUISITION THROUGH RETAINED USAGE | 64 | NOT_STARTED: 48 · MERGED: 16 |"));
  assert.ok(md.stdout.includes("| S25 | SCALABLE SUPPORT | 44 | NOT_STARTED: 32 · MERGED: 12 |"));
  assert.ok(md.stdout.includes("| S31 | ENTERPRISE ACCEPTANCE SCORECARD | 48 | NOT_STARTED: 42 · MERGED: 6 |"));
  assert.ok(md.stdout.includes("| S16 | PASSPORT, IDENTITY AND CONSENT | 43 | NOT_STARTED: 22 · MERGED: 21 |"));
  assert.ok(md.stdout.includes("| S12 | BUSINESS AND MARKETPLACE CONFLICT OF INTEREST | 30 | NOT_STARTED: 20 · MERGED: 10 |"));
  assert.ok(md.stdout.includes("| S18 | CONTROL CENTER AS OPERATIONS WORKSPACE | 79 | NOT_STARTED: 76 · MERGED: 3 |"));
  assert.ok(md.stdout.includes("| S20 | ARCHITECTURE AND UNIT COST | 70 | NOT_STARTED: 39 · MERGED: 31 |"));
  assert.ok(md.stdout.includes("| S21 | REGIONAL PORTABILITY | 34 | NOT_STARTED: 31 · MERGED: 3 |"));
  assert.ok(md.stdout.includes("| S19 | FEATURE FLAGS AND SAFETY | 48 | NOT_STARTED: 31 · MERGED: 17 |"));
  assert.ok(md.stdout.includes("| S22 | SECURITY, PRIVACY AND RECOVERY | 55 | NOT_STARTED: 32 · MERGED: 23 |"));
  assert.ok(md.stdout.includes("| S26 | ENGINEERING GOVERNANCE FOR MULTIPLE AGENTS | 56 | NOT_STARTED: 40 · MERGED: 16 |"));
  assert.ok(md.stdout.includes("| S29 | STOP AND DEFER RULES | 28 | NOT_STARTED: 7 · MERGED: 21 |"));
  for (const field of EXPECTED_FIELDS) assert.ok(md.stdout.includes(`\`${field}\``), `markdown lists field ${field}`);

  const json = spawnSync(process.execPath, [GENERATOR, "--json"], SPAWN_OPTIONS);
  assert.equal(json.status, 0, json.stderr);
  const parsed = JSON.parse(json.stdout);
  assert.equal(parsed.sections.length, 32);
  assert.deepEqual(parsed.totals.sectionRowCounts, scorecard.totals.sectionRowCounts);
  assert.equal(parsed.claims.verificationClaimed, false);
  assert.equal(parsed.claims.releaseCandidate, "NONE_IDENTIFIED");
  assert.equal(parsed.scorecard.statusCounts.PASS, 0);
  // Apart from generatedAt (which is "now" for the CLI), the JSON is the same scorecard.
  const { generatedAt: _cliGeneratedAt, ...cliRest } = parsed;
  const { generatedAt: _fixedGeneratedAt, ...fixedRest } = scorecard;
  assert.deepEqual(cliRest, fixedRest);
});

test("closure32 S31: CLI --write writes the same output to a nested path", () => {
  withTempDir((dir) => {
    const outPath = join(dir, "nested", "deeper", "scorecard.md");
    const run = spawnSync(process.execPath, [GENERATOR, "--write", outPath], SPAWN_OPTIONS);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(readFileSync(outPath, "utf8"), run.stdout);
    assert.match(run.stdout, /^# KIORLY_CLOSURE_32/);

    const jsonPath = join(dir, "scorecard.json");
    const runJson = spawnSync(process.execPath, [GENERATOR, "--json", "--write", jsonPath], SPAWN_OPTIONS);
    assert.equal(runJson.status, 0, runJson.stderr);
    assert.equal(readFileSync(jsonPath, "utf8"), runJson.stdout);
    assert.equal(JSON.parse(readFileSync(jsonPath, "utf8")).sections.length, 32);
  });
});

test("closure32 S31: CLI exits non-zero on missing, malformed or invalid input and on bad usage", () => {
  withTempDir((dir) => {
    const missing = spawnSync(process.execPath, [GENERATOR, "--manifest", join(dir, "does-not-exist.json")], SPAWN_OPTIONS);
    assert.notEqual(missing.status, 0);
    assert.match(missing.stderr, /cannot read manifest/);

    const malformedPath = join(dir, "broken.json");
    writeFileSync(malformedPath, "{ not json");
    const malformed = spawnSync(process.execPath, [GENERATOR, "--manifest", malformedPath], SPAWN_OPTIONS);
    assert.notEqual(malformed.status, 0);
    assert.match(malformed.stderr, /not valid JSON/);

    const invalid = structuredClone(manifest);
    invalid.rows[0].result = "DONE";
    const invalidPath = join(dir, "invalid-manifest.json");
    writeFileSync(invalidPath, JSON.stringify(invalid));
    const rejected = spawnSync(process.execPath, [GENERATOR, "--manifest", invalidPath], SPAWN_OPTIONS);
    assert.notEqual(rejected.status, 0);
    assert.match(rejected.stderr, /invalid input/);
    assert.match(rejected.stderr, /invalid result state "DONE"/);

    const badCatalog = structuredClone(catalog);
    badCatalog.metadata.id = "OTHER";
    const badCatalogPath = join(dir, "invalid-catalog.json");
    writeFileSync(badCatalogPath, JSON.stringify(badCatalog));
    const rejectedCatalog = spawnSync(process.execPath, [GENERATOR, "--catalog", badCatalogPath], SPAWN_OPTIONS);
    assert.notEqual(rejectedCatalog.status, 0);
    assert.match(rejectedCatalog.stderr, /catalog\.metadata\.id/);

    const unknown = spawnSync(process.execPath, [GENERATOR, "--bogus"], SPAWN_OPTIONS);
    assert.notEqual(unknown.status, 0);
    assert.match(unknown.stderr, /unknown argument/);

    const noValue = spawnSync(process.execPath, [GENERATOR, "--write"], SPAWN_OPTIONS);
    assert.notEqual(noValue.status, 0);
    assert.match(noValue.stderr, /missing value for --write/);

    const badTimestamp = spawnSync(process.execPath, [GENERATOR, "--generated-at", "not-a-date"], SPAWN_OPTIONS);
    assert.notEqual(badTimestamp.status, 0);
    assert.match(badTimestamp.stderr, /generatedAt must be an ISO timestamp/);

    const help = spawnSync(process.execPath, [GENERATOR, "--help"], SPAWN_OPTIONS);
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /Usage:/);
    assert.match(help.stdout, /Exit codes/);
  });
});

test("closure32 S31: committed snapshot is generator output, in sync, and claims no verification", () => {
  const snapshot = readFileSync(SNAPSHOT_FILE, "utf8");
  const match = snapshot.match(/- \*\*Generated at:\*\* `([^`]+)`/);
  assert.ok(match, "snapshot carries the generatedAt line");
  const generatedAt = match?.[1] ?? "";
  const regenerated = renderMarkdown(generateScorecard({ generatedAt }));
  assert.equal(snapshot, regenerated, "snapshot must equal current generator output (regenerate instead of editing by hand)");

  assert.ok(snapshot.includes("**Engineering status (recorded manifest state):** **NON_NOT_STARTED_ROWS_PRESENT**"));
  assert.ok(snapshot.includes("**Release candidate:** **NONE_IDENTIFIED**"));
  assert.ok(snapshot.includes("Status: recorded manifest state is not uniformly NOT_STARTED (NON_NOT_STARTED_ROWS_PRESENT)."));
  assert.ok(snapshot.includes("Verification claimed:** **no**"));
  assert.ok(snapshot.includes("S31 row states as recorded: NOT_STARTED: 42, MERGED: 6. The scorecard changes no manifest row."));
  assert.ok(snapshot.includes("All 13 fields of every metric record are pending (NOT_YET_MEASURED)"));
  assert.ok(snapshot.includes("NOT_STARTED: 1,687 · MERGED: 414"));
  assert.ok(snapshot.includes("| S01 | EXECUTIVE REALITY CHECK | 39 | NOT_STARTED: 6 · MERGED: 33 |"));
  assert.ok(snapshot.includes("| S03 | PRODUCT IDENTITY AND VALUE | 23 | NOT_STARTED: 20 · MERGED: 3 |"));
  assert.ok(snapshot.includes("| S05 | CLINIC OPERATIONS AND PRACTITIONER COMPENSATION | 59 | NOT_STARTED: 51 · MERGED: 8 |"));
  assert.ok(snapshot.includes("| S15 | FINANCE THAT OWNERS CAN USE | 79 | NOT_STARTED: 65 · MERGED: 14 |"));
  assert.ok(snapshot.includes("| S13 | MIGRATION HUB AS A STANDALONE SHARED SERVICE | 102 | NOT_STARTED: 91 · MERGED: 11 |"));
  assert.ok(snapshot.includes("| S30 | 90-DAY VALIDATION PROGRAM | 62 | NOT_STARTED: 62 |"));
  assert.ok(snapshot.includes("| S06 | PHARMACY AND HARDWARE | 75 | NOT_STARTED: 51 · MERGED: 24 |"));
  assert.ok(snapshot.includes("| S07 | DENTAL AS A SPECIALTY | 41 | NOT_STARTED: 25 · MERGED: 16 |"));
  assert.ok(snapshot.includes("| S08 | LABORATORY TRACEABILITY | 49 | NOT_STARTED: 28 · MERGED: 21 |"));
  assert.ok(snapshot.includes("| S09 | RADIOLOGY AND COST | 44 | NOT_STARTED: 21 · MERGED: 23 |"));
  assert.ok(snapshot.includes("| S10 | NURSING AND HOME CARE | 39 | NOT_STARTED: 21 · MERGED: 18 |"));
  assert.ok(snapshot.includes("| S14 | KIORLY PAY, SUBSCRIPTIONS AND TOP-UP | 88 | NOT_STARTED: 69 · MERGED: 19 |"));
  assert.ok(snapshot.includes("| S28 | DEFENSIBLE CONNECTED CARE | 45 | NOT_STARTED: 35 · MERGED: 10 |"));
  assert.ok(snapshot.includes("| S23 | PRICING, PACKAGES AND UNIT ECONOMICS | 74 | NOT_STARTED: 57 · MERGED: 17 |"));
  assert.ok(snapshot.includes("| S24 | ACQUISITION THROUGH RETAINED USAGE | 64 | NOT_STARTED: 48 · MERGED: 16 |"));
  assert.ok(snapshot.includes("| S25 | SCALABLE SUPPORT | 44 | NOT_STARTED: 32 · MERGED: 12 |"));
  assert.ok(snapshot.includes("| S31 | ENTERPRISE ACCEPTANCE SCORECARD | 48 | NOT_STARTED: 42 · MERGED: 6 |"));
  assert.ok(snapshot.includes("| S16 | PASSPORT, IDENTITY AND CONSENT | 43 | NOT_STARTED: 22 · MERGED: 21 |"));
  assert.ok(snapshot.includes("| S12 | BUSINESS AND MARKETPLACE CONFLICT OF INTEREST | 30 | NOT_STARTED: 20 · MERGED: 10 |"));
  assert.ok(snapshot.includes("| S18 | CONTROL CENTER AS OPERATIONS WORKSPACE | 79 | NOT_STARTED: 76 · MERGED: 3 |"));
  assert.ok(snapshot.includes("| S20 | ARCHITECTURE AND UNIT COST | 70 | NOT_STARTED: 39 · MERGED: 31 |"));
  assert.ok(snapshot.includes("| S21 | REGIONAL PORTABILITY | 34 | NOT_STARTED: 31 · MERGED: 3 |"));
  assert.ok(snapshot.includes("| S19 | FEATURE FLAGS AND SAFETY | 48 | NOT_STARTED: 31 · MERGED: 17 |"));
  assert.ok(snapshot.includes("| S22 | SECURITY, PRIVACY AND RECOVERY | 55 | NOT_STARTED: 32 · MERGED: 23 |"));
  assert.ok(snapshot.includes("| S26 | ENGINEERING GOVERNANCE FOR MULTIPLE AGENTS | 56 | NOT_STARTED: 40 · MERGED: 16 |"));
  assert.ok(snapshot.includes("| S29 | STOP AND DEFER RULES | 28 | NOT_STARTED: 7 · MERGED: 21 |"));
  assert.ok(snapshot.includes("| **All manifest rows** | | **2,101** | NOT_STARTED: 1,687 · MERGED: 414 |"));
  assert.ok(snapshot.includes("| **All 32 sections** | | **1,716** | NOT_STARTED: 1,302 · MERGED: 414 |"));
  assert.ok(snapshot.includes("Sections with manifest status `NOT_STARTED`: 6/32"));
  assert.ok(snapshot.includes("Overall gate status: **BLOCKED**"));
  assert.ok(snapshot.includes("Release ready (all gates PASS): **no**"));
  assert.ok(snapshot.includes("No field target has a measured value."));
  assert.ok(snapshot.includes("Release candidate evidence in inputs: NONE_IDENTIFIED. No verification is claimed by this scorecard itself."));
  assert.ok(snapshot.includes("it executes no product verification and is not acceptance evidence"));
  assert.ok(!snapshot.includes("All 2,101 recorded manifest rows are NOT_STARTED"));
});
