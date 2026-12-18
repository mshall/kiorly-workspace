# Speculative-Expansion Decision Register — S29 Stop and Defer Rules

- **Version:** 1.0
- **Date:** 17 December 2026
- **Status:** **PROPOSED v1.0 — complete draft submitted for founder approval.** Every item below is recorded as **DEFERRED / FROZEN**; no item is approved to start, no funds are committed, and no item has been reopened. The register records the S29 stop-and-defer position of the closure evidence pass; items change only by a new version under §7 and only on a ground in §5.
- **Owner / single decision maker:** **Mohamed Shall (@mshall), founder** — the single decision maker for KIORLY per S01. Only the founder may approve reopening an item or authorise a speculative-expansion start.
- **Prepared by:** W206 S29 evidence pass (closure-32 worker) as author and evidence steward; the worker is not a decision authority.
- **Scope:** the 13 enumerated speculative-expansion items of `KIORLY_CLOSURE_32_PROMPT.txt:165-166` (S29 STOP AND DEFER RULES), portfolio-wide, dated repo facts at 17 Dec 2026. This is a private-engineering-workspace governance record; it makes no runtime, billing, flag, deployment or customer-data change.
- **Manifest rows covered:** `S29-R001`–`S29-R014` (the register and its 13 item entries), `S29-R019`–`S29-R025` (the six reconsideration fields and the reopen rule). `S29-R015`–`S29-R018` and `S29-R026`–`S29-R028` are outcome/verification rows and remain `NOT_STARTED` — see §4, §6 and the manifest.

## 1. Purpose and reading rule

This register is the single versioned decision register for S29. It lists each enumerated speculative-expansion item, the decision to defer/freeze it in the KIORLY_CLOSURE_32 assignment, and the six required reconsideration fields for each item: **evidence needed to reconsider**, **owner**, **estimated cost**, **reversible alternative**, **customer impact** and **review date**.

- **Deferral is the recorded decision for every item.** Nothing here approves a speculative expansion to start, be funded or be shipped.
- **Costs are honest.** An explicit `UNKNOWN` with its basis is a complete entry. No cost figure is invented; the only number quoted (for uneconomic discounts) is the S23 *illustrative fixture*, clearly labelled, not a real cost.
- **Review dates are checkpoints, not approvals.** They are concrete dates on which the founder re-examines the deferral; the item stays frozen unless reopened under §5.
- **Status honesty.** v1.0 is a complete proposed register awaiting founder approval of its wording, owners, costs and dates. The founder may edit it through a new version; no entry is reopened or authorised by this document alone.

## 2. Register index — 13 enumerated items

| Ref | Enumerated item | Manifest rows | Decision | Reopened? | Review date |
|---|---|---|---|---|---|
| SE-01 | new UI templates | S29-R002 | DEFERRED — frozen | No | 2027-01-15 |
| SE-02 | fifth language | S29-R003 | DEFERRED — frozen | No | 2027-03-31 |
| SE-03 | decorative Twin expansion | S29-R004 | DEFERRED — frozen | No | 2027-01-31 |
| SE-04 | additional verticals | S29-R005 | DEFERRED — frozen | No | 2027-03-31 |
| SE-05 | standalone Pay company | S29-R006 | DEFERRED — frozen | No | 2027-02-28 |
| SE-06 | simultaneous multi-market launch | S29-R007 | DEFERRED — frozen | No | 2027-03-31 |
| SE-07 | premature microservices | S29-R008 | DEFERRED — frozen | No | 2027-03-31 |
| SE-08 | unlimited imaging | S29-R009 | DEFERRED — frozen | No | 2027-02-28 |
| SE-09 | uneconomic discounts | S29-R010 | DEFERRED — frozen | No | 2027-01-31 |
| SE-10 | blanket sensitive flags | S29-R011 | DEFERRED — frozen | No | 2027-01-15 |
| SE-11 | ownerless features | S29-R012 | DEFERRED — frozen | No | 2027-01-15 |
| SE-12 | unrelated CRM | S29-R013 | DEFERRED — frozen | No | 2027-03-31 |
| SE-13 | additional Control Center complexity | S29-R014 | DEFERRED — frozen | No | 2027-02-28 |

## 3. Decision entries — six reconsideration fields each

### SE-01 — new UI templates

- **Item:** new UI templates (enumerated item 1; manifest `S29-R002`).
- **Decision:** DEFERRED — frozen; not started, not funded, not shipped. Reopening status: **NOT REOPENED**.
- **Observed basis (17 Dec 2026):** the premium design programme is consolidating surfaces; `_docs/design/premium-experience/rights/USAGE.md` records as of 10 Dec that no template is verified on a test site yet; package 0.3.0 has only Ivory / Hand Atlas, several templates PENDING; one master `_brand/tokens.json` with generated outputs (S29 baseline §3; S04 §2.4).
- **Evidence needed to reconsider:** a measured usability/task-completion gap that the existing design system (`_brand/tokens.json` + ShellKit variants) cannot close; a confirmed template licence compatible with the brand tokens; a successful test-site verification; founder approval.
- **Owner:** Mohamed Shall (@mshall), founder — accountable owner and decision maker. Evidence steward: Design lead + Product lead.
- **Estimated cost:** `UNKNOWN` — explicit unknown status; basis: no build, licence or test-site estimate is recorded in the repo (`rights/USAGE.md`: no template verified on a test site yet). No figure is quoted without a scoped estimate.
- **Reversible alternative:** extend the existing tokens and ShellKit variants; add no new template.
- **Customer impact:** none direct from the deferral; avoids visual inconsistency and untested surfaces.
- **Review date:** `2027-01-15` (after the Days 1–15 task baseline).

### SE-02 — fifth language

- **Item:** fifth language (enumerated item 2; manifest `S29-R003`).
- **Decision:** DEFERRED — frozen; not started, not funded, not shipped. Reopening status: **NOT REOPENED**.
- **Observed basis (17 Dec 2026):** four locales defined — `LOCALES = ["ar","en","fr","es"]` (`platform/i18n/matrix.ts:11`); `platform/i18n/enabled.json` is empty (fr and es NOT_STARTED everywhere); clinic ar/en AUTHORED_UNREVIEWED, fr/es MACHINE_DRAFT; pharmacy/dental fr/es MACHINE_DRAFT with English fallback (S29 baseline §3; S18 §R060–R063; S27 Q24). No fifth-language proposal or decision found.
- **Evidence needed to reconsider:** evidence that ar/en coverage and review are complete and that fr/es coverage/review is evidenced; named-market demand for a specific fifth language; a translation + locale QA budget. (fr/es are NOT_STARTED; adding a fifth language before existing locales are reviewed is not justified.)
- **Owner:** Mohamed Shall (@mshall), founder — accountable owner and decision maker. Evidence steward: Localisation lead + Product lead.
- **Estimated cost:** `UNKNOWN` — explicit unknown status; basis: translation, review and locale-QA cost is not estimated in the repo, and ongoing locale maintenance would be incremental. No figure is quoted.
- **Reversible alternative:** keep ar/en; fr/es stay machine draft/fallback; add no locale. Existing locales are not removed.
- **Customer impact:** none from the deferral; protects Arabic/English quality and avoids an unreviewed locale.
- **Review date:** `2027-03-31`.

### SE-03 — decorative Twin expansion

- **Item:** decorative Twin expansion (enumerated item 3; manifest `S29-R004`).
- **Decision:** DEFERRED — frozen; not started, not funded, not shipped. Reopening status: **NOT REOPENED**.
- **Observed basis (17 Dec 2026):** expansion already happened before any utility baseline — specialty modules 0.2.0, layer explorer 0.4.0, brain module enabled in kx-test and Clinic builds, fr/es on remote main; engine README says "BUILT and FIXTURE_TESTED. Not deployed, not enabled, not clinically reviewed, not production ready"; no Twin utility metric exists (S29 baseline §3; S17 §2.5, §3 items 7–8; S01 row 17). Existing approved functionality is preserved, not removed.
- **Evidence needed to reconsider:** a registered Twin utility study (S17 R031–R035: task completion, repeat use, load and cost versus a text-records baseline); clinical and licence sign-off; founder approval.
- **Owner:** Mohamed Shall (@mshall), founder — accountable owner and decision maker. Evidence steward: Product lead + Clinical lead.
- **Estimated cost:** `UNKNOWN` — explicit unknown status; basis: the engine is private and there is no utility or cost baseline (S17). No figure is quoted.
- **Reversible alternative:** keep Twin build-/flag-gated; keep text records as the baseline path; add no new modules or regions.
- **Customer impact:** core booking and records remain usable without the viewer (S17); no existing approved surface is removed.
- **Review date:** `2027-01-31` (or earlier on a completed utility-study result).

### SE-04 — additional verticals

- **Item:** additional verticals (enumerated item 4; manifest `S29-R005`).
- **Decision:** DEFERRED — frozen; not started, not funded, not shipped. Reopening status: **NOT REOPENED**.
- **Observed basis (17 Dec 2026):** existing entries are Clinic, Dental, Pharmacy, Lab, Radiology, Nursing (edition of Clinic), Marketplace, Pay, Passport, Migration Hub, Control Center, Communications and Digital Twin. Adjacent Surgical Care, Medical Travel, Universal Identity, Financial Intelligence and Insurance have flags OFF, "No capability is GO", nothing at L4 (S29 baseline §3; S01 §1.1, S01:93). No new vertical is approved by this register.
- **Evidence needed to reconsider:** pilot demand evidence for the specific vertical; its regulatory/clinical scope; a dedicated named owner; a cost-to-serve model; founder approval.
- **Owner:** Mohamed Shall (@mshall), founder — accountable owner and decision maker. Evidence steward: Product lead.
- **Estimated cost:** `UNKNOWN` — explicit unknown status; basis: no dedicated owner or cost-to-serve model exists (S20 §5.1 provides no verified cost source), and existing adjacent lines have no GO. No figure is quoted.
- **Reversible alternative:** keep the existing verticals; fix depth first rather than add a new vertical.
- **Customer impact:** none; no existing product or vertical is removed.
- **Review date:** `2027-03-31`.

### SE-05 — standalone Pay company

- **Item:** standalone Pay company (enumerated item 5; manifest `S29-R006`).
- **Decision:** DEFERRED — frozen; not started, not funded, not shipped. Reopening status: **NOT REOPENED**.
- **Observed basis (17 Dec 2026):** Pay is an in-product module the platform Pay module (`apps/api/src/pay/`) plus the `kiorly-pay-contract` package; the PSP-neutral core exists in code, labelled SIMULATED/FIXTURE_TESTED; Gate D is open; NearPay is absent; no separate company, entity or standalone Pay service exists (S29 baseline §3; S14:28-30; S01:77).
- **Evidence needed to reconsider:** the Gate D / PSP sandbox outcome and counsel/licensing outcome; transaction volume and cost evidence; founder approval.
- **Owner:** Mohamed Shall (@mshall), founder — accountable owner and decision maker. Evidence steward: Finance + Counsel.
- **Estimated cost:** `UNKNOWN` — explicit unknown status; basis: entity formation and licensing cost is not estimated in the repo, and Gate D is 0/3 (E4). No figure is quoted.
- **Reversible alternative:** keep in-product Pay and the `kiorly-pay-contract` single boundary with flags off; do not create an entity.
- **Customer impact:** no live money is lost (Gate D is already blocked); no existing Pay capability is removed.
- **Review date:** `2027-02-28`.

### SE-06 — simultaneous multi-market launch

- **Item:** simultaneous multi-market launch (enumerated item 6; manifest `S29-R007`).
- **Decision:** DEFERRED — frozen; not started, not funded, not shipped. Reopening status: **NOT REOPENED**.
- **Observed basis (17 Dec 2026):** only Egypt is live; `MARKET_PROFILE` versioned config exists; SA/AE are code defaults/scaffolds; the founder market sequence recorded 7 Dec is "Egypt first → UAE + Saudi together"; the Egypt data-cell conflict (Huawei Cairo vs `data-cells.json` Frankfurt/me-south-1 vs tofu) is unresolved (S29 baseline §3; S21 §R009, §R033, §0).
- **Evidence needed to reconsider:** Egypt retained-paying cohort evidence; an in-country legal/residency/data-cell decision resolving the S21 conflict; per-market compliance evidence; founder approval.
- **Owner:** Mohamed Shall (@mshall), founder — accountable owner and decision maker. Evidence steward: Counsel.
- **Estimated cost:** `UNKNOWN` — explicit unknown status; basis: no verified cost source exists (S20 §5.1); per-market compliance, data-cell and launch cost is not estimated. No figure is quoted.
- **Reversible alternative:** Egypt-only; keep market packs (ADR-014) with SA/AE scaffolds; add no new data cell.
- **Customer impact:** none for Egyptian providers; protects data residency and avoids a premature launch commitment.
- **Review date:** `2027-03-31`.

### SE-07 — premature microservices

- **Item:** premature microservices (enumerated item 7; manifest `S29-R008`).
- **Decision:** DEFERRED — frozen; not started, not funded, not shipped. Reopening status: **NOT REOPENED**.
- **Observed basis (17 Dec 2026):** prior decisions point the other way — ADR-003 (Clinic modular monolith; extract only when scale/ownership demands), ADR-004 (share kernel by package, not service), ADR-099/ADR-100 (engines are pure packages + ports, no runtime hop), `_docs/growth/GROWTH_ARCHITECTURE_DECISIONS.md` D1 "No new microservice, no Redis, no Kafka"; S20 §3.2 proposes keeping one deployable per product and "do not extract now" (no measured isolation need) (S29 baseline §3).
- **Evidence needed to reconsider:** a measured isolation/scaling/ownership need against the S20 extraction criteria, plus the cost of the added operational surface; founder approval.
- **Owner:** Mohamed Shall (@mshall), founder — accountable owner and decision maker. Evidence steward: Architecture lead.
- **Estimated cost:** `UNKNOWN` — explicit unknown status; basis: no measured need exists and no extraction cost estimate is recorded; extraction would add a fixed operational cost. No figure is quoted.
- **Reversible alternative:** modular monoliths + vendored/in-process engines (ADR-003/099/100); keep one deployable per product.
- **Customer impact:** avoids new failure modes; no visible change; no existing product removed.
- **Review date:** `2027-03-31`.

### SE-08 — unlimited imaging

- **Item:** unlimited imaging (enumerated item 8; manifest `S29-R009`).
- **Decision:** DEFERRED — frozen; not started, not funded, not shipped. Reopening status: **NOT REOPENED**.
- **Observed basis (17 Dec 2026):** no imaging storage/retrieval cost model or price exists (S23 §R030–R037 "ABSENT"; S20 §5.4 storage cost BLOCKED); ADR-105 sets a managed archive with lifecycle tiers (Standard-IA 90d, Glacier IR 365d) and current objects are never expired by default, with retention from the legal period; enterprise quote-only plan rows carry "unlimited" limits, not an imaging-storage promise (S29 baseline §3; S23:63).
- **Evidence needed to reconsider:** a measured storage/retrieval cost per study; the retention/legal-hold position; a quota/overage pricing model; founder approval.
- **Owner:** Mohamed Shall (@mshall), founder — accountable owner and decision maker. Evidence steward: Finance + Radiology lead.
- **Estimated cost:** `UNKNOWN` — explicit unknown status; basis: no storage/retrieval cost or price model exists (S23 ABSENT; S20 §5.4 BLOCKED). An uncapped imaging offer would create a liability that grows with every stored study, so no figure is quoted.
- **Reversible alternative:** metered quotas and retention tiers per ADR-105; protect legal-hold data from cost-driven deletion; offer no "unlimited" promise.
- **Customer impact:** prevents surprise cost; retention and legal hold are preserved; existing approved imaging functionality is not removed.
- **Review date:** `2027-02-28`.

### SE-09 — uneconomic discounts

- **Item:** uneconomic discounts (enumerated item 9; manifest `S29-R010`).
- **Decision:** DEFERRED — frozen; not started, not funded, not shipped. Reopening status: **NOT REOPENED**.
- **Observed basis (17 Dec 2026):** published Clinic annual saving is ≈16.7% (Solo 6,990 vs 699×12 = 8,388); monthly 25% / annual 40% are prompt hypotheses, not configured offers; offers are non-stacking/one-best; there is no editable cohort scenario engine and no negative-economics review flag; the prompt fixture at 40% gives contribution −60 EGP on a 500 list / 360 cost stack — illustrative, not a real cost (S29 baseline §3; S23:65,169-171,218-221,274).
- **Evidence needed to reconsider:** a validated unit-economics model and margin floor; a negative-economics review workflow; real cost data; founder approval.
- **Owner:** Mohamed Shall (@mshall), founder — accountable owner and decision maker. Evidence steward: Finance + Founder.
- **Estimated cost:** `UNKNOWN` for real cost — explicit unknown status; the only figure is illustrative: the 40%-off hypothesis yields **−60 EGP contribution** per unit on the S23 prompt fixture (500 EGP list / 360 EGP cost stack), which is not real cost data. No real-cost figure is quoted.
- **Reversible alternative:** use only the existing published offers; keep 25%/40% as hypotheses; no auto-application of discounts.
- **Customer impact:** protects service quality and margin; no silent repricing; existing published offers stay as they are.
- **Review date:** `2027-01-31`.

### SE-10 — blanket sensitive flags

- **Item:** blanket sensitive flags (enumerated item 10; manifest `S29-R011`).
- **Decision:** DEFERRED — frozen; not started, not funded, not shipped. Reopening status: **NOT REOPENED**.
- **Observed basis (17 Dec 2026):** flag inventory has 329 rows / 318 unique names; `testEnv` ON 163 / KEEP_OFF 112 / KEEP_AS_IS 54; class launch-locked 93; risk high 110; there is no expiry, cleanup-date, telemetry, exposure or kill-switch field (S19 §1.1). ADR-024 keeps flags launch-locked; ADR-025 says safety controls are never flags. No blanket sensitive-flag policy or decision was found (S29 baseline §3).
- **Evidence needed to reconsider:** per-flag purpose, owner, risk, expiry, effective values and kill-switch/exposure evidence (S19); founder approval.
- **Owner:** Mohamed Shall (@mshall), founder — accountable owner and decision maker. Evidence steward: Platform flag owner + Security lead.
- **Estimated cost:** `UNKNOWN` — explicit unknown status; basis: no expiry, cleanup, telemetry or exposure fields exist (S19) and no tooling/cleanup cost is estimated in the repo. No figure is quoted.
- **Reversible alternative:** per-flag/per-scope overrides and launch-locked gates (ADR-024); safety controls never become flags (ADR-025); no blanket flip.
- **Customer impact:** safety and consent gates stay in place; no surprise exposure; existing approved flag-gated behaviour is not changed.
- **Review date:** `2027-01-15`.

### SE-11 — ownerless features

- **Item:** ownerless features (enumerated item 11; manifest `S29-R012`).
- **Decision:** DEFERRED — frozen; not started, not funded, not shipped. Reopening status: **NOT REOPENED**.
- **Observed basis (17 Dec 2026):** the manifest names only `lead` as owner on every S29 row; S01 states founder Mohamed Shall / @mshall is the single decision maker; CODEOWNERS exists only in 4 repos; S26 finds no cross-repo canonical owner map; S20 R033 real accountable owner per deployable is UNKNOWN (S29 baseline §3).
- **Evidence needed to reconsider:** a named accountable owner per capability/feature in a canonical registry, and an owner map for all deployables; founder approval.
- **Owner:** Mohamed Shall (@mshall), founder — accountable owner and decision maker. Evidence steward: Delivery lead + Founder.
- **Estimated cost:** `UNKNOWN` — explicit unknown status; basis: no owner map exists (CODEOWNERS only 4 repos; S20 R033 UNKNOWN) and registry maintenance cost is not estimated. No figure is quoted.
- **Reversible alternative:** keep an orphan feature behind its flag until an accountable owner is named; freeze new build for it; no deletion.
- **Customer impact:** may delay orphan features; preserves critical tasks and existing approved functionality.
- **Review date:** `2027-01-15`.

### SE-12 — unrelated CRM

- **Item:** unrelated CRM (enumerated item 12; manifest `S29-R013`).
- **Decision:** DEFERRED — frozen; not started, not funded, not shipped. Reopening status: **NOT REOPENED**.
- **Observed basis (17 Dec 2026):** existing CRM-like pieces are bounded — `GrowthProviderProspect` provider-acquisition CRM (flag `GROWTH_PROVIDER_ACQUISITION_CRM_ENABLED` default OFF, BUILT/FIXTURE_TESTED), `PartnerLead`, Clinic `patient-crm` lifecycle; no general-purpose/unrelated sales CRM was found (S29 baseline §3; S24:29-30, S24:115).
- **Evidence needed to reconsider:** a defined clinical/operational job, consent basis and retention need tied to measured use; founder approval.
- **Owner:** Mohamed Shall (@mshall), founder — accountable owner and decision maker. Evidence steward: Product lead + Privacy lead.
- **Estimated cost:** `UNKNOWN` — explicit unknown status; basis: no estimate exists; building or integrating a general-purpose CRM is not scoped. No figure is quoted.
- **Reversible alternative:** use the existing provider-acquisition CRM (flag OFF) / Clinic patient CRM within current scope only; add no new CRM surface.
- **Customer impact:** consent boundaries stay intact; no marketing misuse; existing bounded CRM pieces remain.
- **Review date:** `2027-03-31`.

### SE-13 — additional Control Center complexity

- **Item:** additional Control Center complexity (enumerated item 13; manifest `S29-R014`).
- **Decision:** DEFERRED — frozen; not started, not funded, not shipped. Reopening status: **NOT REOPENED**.
- **Observed basis (17 Dec 2026):** one admin SPA + one admin API; `Docs/CONTROL_CENTER.md` claims enabled by default while the 15 Dec handoff ledger records "0 hosted PASS; not 9.9"; S18 records many partial controls and help coverage 15.4% (12/78 features); S20/S27 record gaps (S29 baseline §3).
- **Evidence needed to reconsider:** hosted acceptance evidence and a measured operational need; a consolidated ops inbox; founder approval.
- **Owner:** Mohamed Shall (@mshall), founder — accountable owner and decision maker. Evidence steward: Ops lead + Platform lead.
- **Estimated cost:** `UNKNOWN` — explicit unknown status; basis: no estimate exists; one admin build exists today and added complexity would carry ongoing operational cost. No figure is quoted.
- **Reversible alternative:** keep the existing ops console; route backlog through the governed register; add no new Control Center module.
- **Customer impact:** no added ops workload; existing admin surface is not removed.
- **Review date:** `2027-02-28`.

## 4. Freeze rules

**In force: 17 December 2026, for the duration of the KIORLY_CLOSURE_32 assignment.**

1. **No speculative expansion.** No speculative expansion item listed in §3 is started, funded or shipped during the KIORLY_CLOSURE_32 assignment. Work related to these items is limited to evidence gathering, decision-register updates and non-speculative authorized tasks. The same default applies to any other speculative expansion, including a new UI template, locale, Twin module/region, vertical, Pay company, market, microservice, unlimited-imaging offer, uneconomic discount, blanket flag change, ownerless feature, CRM line or Control Center module.
2. **Preserve existing approved functionality and data.** No existing approved feature or data set is removed, disabled or overwritten by reason of this register or any simplification. Existing approved functionality and data remain intact.
3. **Do not remove existing products.** No existing product is removed or decommissioned by reason of this register. Deferral is not decommissioning.
4. **Do not terminate other agents.** No other agent is terminated, cancelled or deactivated by reason of this register.
5. **The freeze is not simplification authority.** Any simplification proposal must still pass the §6 verification rule; the freeze never authorises removing a critical task, an accessibility alternative or a contractual entitlement.

**Compliance note (honest status):** this register *records* the freeze rule. It does not by itself prove that no stream started, funded or shipped speculative work across the whole assignment, nor that existing products and agents are intact — those outcome assertions are `S29-R015`–`S29-R018` and remain `NOT_STARTED` in the manifest pending separate verification.

## 5. Reopen rule

**Rule: an item is reopened only on demand, safety, cost or measured operational need.** No item is reopened for speculation alone.

| Allowed ground | What must be evidenced | Not a ground |
|---|---|---|
| **Actual demand** | Named prospective customers or measured usage showing demand the deferred item would serve | Interest, popularity, competitor presence, roadmap ambition |
| **Safety** | A safety, clinical, privacy or regulatory finding that cannot be addressed within current scope | "It would be nice", fear of missing out |
| **Cost** | Validated cost or unit-economics evidence showing the deferral is more expensive, or the item is required for financial viability | An unvalidated discount hypothesis, a markdown assumption |
| **Measured operational need** | A measured operational incident, capacity limit or workload tied to the deferred item | A hypothetical scale scenario |

**Procedure.** A reopening requires (1) a written request citing at least one allowed ground and its evidence, (2) founder Mohamed Shall (@mshall) recorded approval, (3) a new version of this register with the owner, bounded scope and next review date, and (4) the reopening entry added to the log below. A review date passing does not reopen an item; only this procedure does.

**Reopen log (as of v1.0, 17 December 2026):**

| Date | Item | Ground cited | Evidence | Founder approval | Version |
|---|---|---|---|---|---|
| — | None — no item has been reopened | — | — | — | v1.0 |

## 6. Simplification verification rule

**Rule: simplification must never remove (1) a critical task, (2) an accessibility alternative, or (3) a contractual entitlement.** The three are protected; a proposed simplification that removes any of them is blocked or must be redesigned to keep it.

- **Critical task** — a task without which a user cannot complete an essential job; a simplification check must show each identified critical task still exists on the simplified surface.
- **Accessibility alternative** — an equivalent path for users with disabilities (e.g. keyboard, screen-reader, assistive or non-visual channel); a simplification check must show the alternative is preserved.
- **Contractual entitlement** — anything a customer's plan or contract entitles them to; a simplification check must show no entitlement is removed or silently reduced.

**Required check before any simplification removes or merges a surface:** the responsible owner records the protected item(s) affected, the evidence that each is preserved or replaced by an equivalent, the accountable sign-off and the version of this register. No check, no removal. **This rule is a prohibition, not a completed check.**

**Check status as of v1.0 (17 Dec 2026): NOT COMPLETED.** No complete critical-task list exists (S04 top-20 tasks MISSING); accessibility evidence is partial (S04 partial, no WCAG 2.2 AA manual result); contractual entitlements are not mapped to simplifications (S23). Therefore `S29-R026`, `S29-R027` and `S29-R028` remain `NOT_STARTED` in the manifest, and no simplification may rely on this register as proof that a protected item is safe.

## 7. Version history and change control

| Version | Date | Author | Change | Approval |
|---|---|---|---|---|
| 1.0 | 2026-12-17 | W206 S29 evidence pass (closure-32) | Initial complete register: 13 enumerated items × six reconsideration fields; freeze (§4), reopen rule and empty reopen log (§5), simplification verification rule (§6). | Proposed — founder Mohamed Shall (@mshall) approval pending |

- Only the founder may approve an entry, a reopening or a change to owners, costs or review dates. Changes require a new version row with date and approver; earlier versions are kept in git history.
- This file is the source of truth for the S29 speculative-expansion register; manifest `evidenceUri` for `S29-R001`–`S29-R014` and `S29-R019`–`S29-R025` points here.

## 8. Evidence basis (17 Dec 2026)

- `_docs/closure-32/KIORLY_CLOSURE_32_PROMPT.txt:165-166` — canonical S29 text.
- `_docs/closure-32/discovery/S29_BASELINE_2026-12-17.md` — read-only S29 discovery baseline (sources, observed state of the 13 items, draft wording).
- `_docs/closure-32/CLOSURE32_MANIFEST.json` and `manifest/rows-29-32.json` — `S29-R001`–`S29-R028` requirements, acceptance assertions, results.
- Repo facts cited in the entries: `_docs/design/premium-experience/rights/USAGE.md`; `platform/i18n/matrix.ts:11` and `platform/i18n/enabled.json`; `_docs/rev23/KX-01_Decision_Log_ADRs.md` (ADR-003/004/014/024/025/099/100/105); `_docs/growth/GROWTH_ARCHITECTURE_DECISIONS.md` D1; `_docs/adr/ADR-105-radiology-real-image-storage.md`; and S01/S04/S14/S17/S18/S19/S20/S21/S23/S24/S26/S27 baselines as cited by S29 baseline §3.
- The evidence is dated repo observation; no new runtime measurement, hosted call, flag read or test was executed to author this register. Costs are `UNKNOWN` as stated; the discount figure is illustrative only; all review dates and owners are proposed for founder approval.

*End of register v1.0 — 17 December 2026.*
