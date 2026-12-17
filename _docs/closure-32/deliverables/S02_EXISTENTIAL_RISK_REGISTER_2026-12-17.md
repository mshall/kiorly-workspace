# S02 — Existential Risk Register (PROPOSED)

**Section:** 02 `EXISTENTIAL RISK REGISTER` — `_docs/closure-32/KIORLY_CLOSURE_32_PROMPT.txt:24-25`.
**Manifest rows covered:** `S02-R001` … `S02-R027` (27 atomic rows, `_docs/closure-32/manifest/rows-01-04.json`).
**Date:** 17 Dec 2026 (Asia/Dubai).
**Author:** swarm worker W94 (zero-history), worktree `swarm-worktrees/w94-s02-risk-register`, branch `swarm/closure32-s02-risk-register`, base `origin/main` `be685481` (workspace).
**Status:** **PROPOSED — NOT AN APPROVED RECORD. AWAITING ACCOUNTABLE OWNER APPOINTMENT AND FOUNDER SIGN-OFF.**
**Supersedes:** nothing. This is the first S02-authored register; it does not replace or edit any existing risk register (see §1).

> **Read this first.** This document is a *proposed* register produced from read-only inspection of existing documents. It is **not** an approved risk record, not a control certification and not evidence that any control works.
>
> - **Owners:** none of the ten risks has an appointed named owner. Every owner field says **TO BE APPOINTED**; a proposed role is given only to start the appointment conversation.
> - **Measurements:** none of the ten leading signals has an observed value in the inspected sources. Every current value is **NO MEASUREMENT (missing)** — never read as zero, and never a pass.
> - **Thresholds:** every number is a **PROPOSED** acceptance goal or analyst estimate, not a benchmark, not a target already agreed and not an observed fact.
> - **Simulations:** all ten synthetic threshold-breach drills are **NOT RUN**. No fixture code exists, no alert was emitted, no state changed and no clear condition was observed.
> - **No real paging:** this document sent nothing. No S02 alert route exists to page anyone. The only alert mechanism found anywhere is Pay-specific and its SNS topic has **0 subscribers** (`_docs/payments/PAY_FINAL_STATUS_REPORT.md:46,73`). That is an absence of mechanism, not evidence that a drill ran safely.
> - **Manifest:** no manifest row was edited. All `S02-R001`…`S02-R027` remain `NOT_STARTED`.

---

## 0. Contents and how to read this document

| § | Content |
|---|---|
| 1 | Purpose, non-duplication and relationship to existing registers |
| 2 | Status at a glance and approval block |
| 3 | Method: scales, signal-state vocabulary, missing-vs-zero rule, alert posture |
| 4 | Signal availability and instrumentation status (all ten) |
| 5 | The register: `XR-01`…`XR-10` with all required fields and one synthetic drill each |
| 6 | Gap register |
| 7 | Next actions |
| 8 | Reassessment date and review cadence |
| 9 | Traceability to manifest rows, sources inspected, change control |

Paths are repo-root relative unless stated. Labels such as `BUILT`, `PARTIAL`, `EXTERNAL_BLOCKED`, `NOT_STARTED`, `NEEDS_HUMAN` are quoted from the cited source documents and are not re-verified here. Claims about existing controls are **doc claims** from the cited registers/baselines; they were not re-executed in this pass. No code, fixture, flag, deployment, database, alert route or hosted service was touched.

---

## 1. Purpose and relationship to existing registers (non-duplication)

S02 asks for something the existing registers do not provide: **ten existential-level risks mapped one-to-one to the prompt's ten categories, each with a measurable leading signal, a proposed trigger threshold, prevention/detection/contingency/residual exposure, a validation test, and a synthetic threshold-breach scenario.** The existing registers remain binding in their own scope and are **referenced, not copied or overwritten**:

| Existing artefact | Date / status | Scope | How this register uses it | Why S02 is not a duplicate |
|---|---|---|---|---|
| `_docs/risk-mitigation-2026-12-07/RISK_REGISTER.json` + its `README.md` | 7 Dec 2026 strategic mitigation programme | 12 risks `R01`–`R12`: scope, marketplace density, switching friction, paid conversion, retention, operating cost, privacy/legal, clinical AI, downtime, provider trust, founder dependency, international expansion. Fields: impact, likelihood, currentControl, baselineEvidence, requiredMitigation, testMeasurement, residualRisk, status, ownerRole. | Source of existing controls, role labels and residual statements. Linked from each `XR` row. | Different granularity: no S02 categories `inconsistent quality`, `easy imitation`, `excessive agent dependence`; no leading signal with a data source; no trigger threshold; no detection/contingency fields; no synthetic breach simulation; owners are role strings, not named people. |
| `_docs/rev23/KX-15_Risk_Compliance_Framework.md` | Rev 2.8, updated 27 Nov 2026 (`Approved reference` doc claim) | 18 compliance/business risks `R1`–`R18` with 1–5 likelihood × impact scores, mitigation, owner role. | Adjacent evidence for marketplace liquidity, conversion, incumbent price response, key-person dependency, adoption speed. Linked where relevant. | Older reference frame; no thresholds, signals, detection, contingency or simulation; scores are judgmental 1–5, not measurements. |
| `_docs/world-class-2026-12-08/RESIDUAL_PRODUCT_RISK_REGISTER.md` (`R-WC-01`…`R-WC-10`) | 8 Dec 2026 | Residual product/programme risks (launch-locked flags, shallow Lab controls, uncertified analyzers, stale harness). | Adjacent evidence for quality/completeness gaps. | Residual checklist, not existential categories; no owner or simulation. |
| `_docs/final-product-depth-2026-12-08/RESIDUAL_PLATFORM_RISK_REGISTER.md` (`FPD-R01`…`FPD-R18`) | 8 Dec 2026, "complements" R01–R12 | Residual platform risks (Gate D/F/G open, residency, AI-budget reservation, historical pass as RC evidence, human UX fabricated). | Adjacent evidence for `XR-07`, `XR-08`, `XR-10`. | Same: not mapped to the ten prompt risks, no threshold/simulation. |
| `_docs/final-closure-2026-12-07/RESIDUAL_RISK_REGISTER.md` (`FC-*` rows) | 7 Dec 2026, RC freeze | Closure findings and external blockers (`FC-PAY-01`, `FC-REG-01`, `FC-VER-01`, etc.). | Evidence that gates remain external-blocked. | Closure register, not S02 register. |
| `_docs/payments/PAY_METRICS_AND_ALERTS.md`, `_docs/payments/PAY_FINAL_STATUS_REPORT.md` | 3–12 Dec 2026 | Pay metrics/alert rules; kx-test CloudWatch alarms; SNS topic. | Alerting precedent and limitation: 8 alarms in OK, publisher live, **SNS topic 0 subscribers — "no one is paged yet"**; no Prometheus on kx-test (PAY_PROGRAMME_TRACKER:244 per S02 baseline). | Pay-specific money alarms, not existential-risk thresholds; must not be reused for S02 test alerts without explicit naming of subscribers. |
| `_docs/world-class-2026-12-08/FINANCIAL_METRIC_DEFINITIONS.json` | 8 Dec 2026, `BUILT_DRAFT`/`UNVERIFIED` | Metric dictionary, incl. `FI.MARGIN.CONTRIBUTION` ("Gross margin minus configurable allocated variable costs … when configured"; `basis: estimated`; not statutory profit). | Only existing definition for `XR-03`'s contribution-margin signal. | A definition only; no value, no S02 trigger or simulation; Control Center contribution slice is flag-OFF with revenue feed NOT_CONNECTED (`S23` baseline). |
| `platform/kpi/baseline.ts` | current workspace file | Prints architecture KPIs and an explicit `notMeasured` list. | Evidence that infrastructure cost per organization/active vertical, deployment lead time, regression rate, service reliability, etc. are unmeasured. | Not a risk register; reinforces missing-vs-zero rule. |
| `_docs/closure-32/discovery/S02_BASELINE_2026-12-17.md` | 17 Dec 2026, discovery only | 27 manifest rows, gap analysis, signal availability, baseline gaps. | The factual baseline for every "current state" statement in this register. | Observations only; does not author the register or set thresholds/drills. |
| `_docs/closure-32/discovery/S01_PRODUCT_INVENTORY_2026-12-17.md`, `S23_PRICING_PLANS_BASELINE_2026-12-17.md`, `S26_ENGINEERING_GOVERNANCE_BASELINE_2026-12-17.md`, `S22_SECURITY_PRIVACY_RECOVERY_BASELINE_2026-12-17.md` | 17 Dec 2026, discovery only | Current evidence on no-pilot/no-data, no real charging, owner fields `NEEDS_HUMAN`, CODEOWNERS coverage, security/recovery gaps. | Baseline evidence cited inline. | Discovery only; no S02 register. |

**Existing controls that this register explicitly does not re-litigate:** clinical AI stays OFF/launch-locked; acquisition/growth flags stay OFF; no live funds; no production/pilot data; no real notifications. The proposed drills below must not turn any of those on.

---

## 2. Status at a glance and approval block

| Item | Status (17 Dec 2026) |
|---|---|
| Register authored | **PROPOSED** — this document |
| Risks defined | **10 / 10** (`XR-01`…`XR-10`), one-to-one with the prompt's ten categories |
| Accountable owners appointed | **0 / 10** — every row is `TO BE APPOINTED`; proposed role only |
| Required fields populated as proposals | **10 / 10** — probability, impact, trigger, prevention, detection, contingency, residual exposure, validation test, plus signal and data source |
| Leading signals with an observed value | **0 / 10** — all `NO MEASUREMENT` (missing, not zero) |
| Leading signals with instrumentation found | **0 / 10** — see §4; some adjacent inputs exist (draft metric definition, event/migration/pay code) but no S02 signal is wired |
| Thresholds calibrated from baseline | **0 / 10** — all thresholds are proposed goals |
| Synthetic breach drills executed | **0 / 10** — all `NOT RUN`; specifications only (`S02-DRILL-01`…`S02-DRILL-10`) |
| Test alerts delivered | **0** — no S02 alert route or sink exists; nothing was sent |
| Real paging / real notifications / real data used | **NONE** |
| Manifest rows changed | **0** — all `S02-R001`…`S02-R027` remain `NOT_STARTED` |

**Approval block (all pending — do not treat as signed):**

| Decision needed | Proposed decision-maker | Name | Status | Date |
|---|---|---|---|---|
| Adopt this register as the S02 baseline record | Founder / CEO (to be appointed as risk owner) | — | PENDING | — |
| Appoint accountable owner for each of `XR-01`…`XR-10` | Founder / CEO | — | PENDING | — |
| Ratify or replace proposed probability, impact and thresholds | Each appointed risk owner + Founder | — | PENDING | — |
| Confirm internal test-sink ownership and no-real-paging rule | Founder + Engineering lead (to be appointed) | — | PENDING | — |
| Clinical-safety review of `XR-08` and `XR-07` thresholds | Clinical safety officer (to be appointed) + counsel | — | PENDING | — |
| Finance review of `XR-03`, `XR-04`, `XR-08` (financial harm) thresholds | CFO / Finance lead (to be appointed) | — | PENDING | — |

---

## 3. Method

### 3.1 Estimate scales (all estimates are analyst priors, not measured frequencies)

These are provisional bands so reviewers can argue with a number instead of an adjective. They have **no base rate**, no calibration data and **low confidence** because no pilot, usage, revenue or incident data exists (`S01`; `_docs/v5/PILOT_QUALIFICATION_AND_MEASUREMENT_PLAN.md`, 12 Dec 2026: "No pilot has started, no organization has been recruited, and no customer agreement exists"). Each owner must confirm or replace them.

- **Probability** — chance of the risk materially occurring within **12 months of the first authorized Egyptian pilot**, if current conditions persist (analyst estimate):
  - `LOW` — estimated < 15%
  - `MEDIUM` — estimated 15–40%
  - `MEDIUM–HIGH` — estimated ~30–55%
  - `HIGH` — estimated 40–70%
  - `VERY HIGH` — estimated > 70%
  - `UNSCORED` — no basis to estimate
- **Impact** — severity if it occurs:
  - `CRITICAL` — threatens the company's existence, a patient's safety, or legal/regulatory standing
  - `HIGH` — materially impairs revenue, retention or trust across the wedge
  - `MEDIUM` — slows growth or raises cost noticeably, recoverable
  - `LOW` — contained, local recovery
- **Residual exposure after controls** — the estimate of what remains if the listed prevention/detection/contingency operated as intended. It is an estimate, not a measured residual risk.

### 3.2 Signal-state vocabulary (used in §4 and §5)

| Label | Meaning | Value shown |
|---|---|---|
| `MEASURED` | Computed from an instrumented source, with date, source and confidence recorded | number or range |
| `DEFINITION_ONLY` | A metric definition exists but no connected computation/value exists in the inspected sources | `NO MEASUREMENT` |
| `NOT_INSTRUMENTED` | No telemetry, logging or register was found in the inspected sources | `NO MEASUREMENT` |
| `INSUFFICIENT_DATA` | Instrumented but the denominator is below the declared minimum (including zero eligible cohort) | `NO MEASUREMENT` — never `0%` |
| `UNKNOWN` | Cannot be established from what was inspected | `UNKNOWN` |

Because the read-only clones used by the S02 baseline lag current GitHub `main` (S02 baseline §0), "not found in inspected sources" is not proof of absence at today's remote heads. It is, however, enough to say **no measured value is available to this register**.

### 3.3 Missing measurement is not zero — binding rules for this register

1. A missing source renders as `NO MEASUREMENT` (or `UNKNOWN`), never as numeric `0`, `0%`, `EGP 0`, "no incidents" or "no exceptions".
2. An empty event set or a zero denominator (no active tenants, no tasks started, no referrals issued, no paying customers) renders `INSUFFICIENT_DATA`/`NO_MEASUREMENT`, never `0%`. "0 of 0" is not a rate.
3. Absence of reports is **not** evidence of absence of harm: no incident register means harm may be unrecorded, not zero (`XR-08`).
4. Missing data never counts as **within threshold** and never produces a "green/clear". For a gate that authorizes more risk (e.g., expansion, new pricing, cutover, deploy), a missing required signal means **NOT PASSED → gate HELD / INSUFFICIENT_DATA** (proposed conservative default, pending owner ratification). For harm detection it means **no green claim**.
5. Every reported value must carry: metric id, numerator, denominator, window, data source, `asOf`, confidence/label. A value without those is `NO MEASUREMENT`.
6. Synthetic drill values are always labelled `SYNTHETIC` and are never reported as product, financial or clinical results.
7. **Demonstration test to build:** an empty-source fixture (`S02-MVZ-01`, not built, NOT RUN) feeds an empty dataset into each of the ten signal evaluators and asserts the output is `NO_MEASUREMENT`/`INSUFFICIENT_DATA` with no numeric zero, no breach and no clear. Today the distinction is a written rule only; it is not yet enforced by a test.

### 3.4 Alert posture for every synthetic drill (no real paging)

- Each drill is **internal-test-only**. The proposed recipient is a **role** ("S02 Risk Register Owner — to be appointed", plus role-specific reviewers). The proposed destination is an **internal test sink**: a repository-local/CI JSONL log artifact (suggested name `s02-test-sink.log`) with a synthetic recipient label such as `role:s02-risk-owner@test.invalid`. No real inbox, phone, pager, on-call rota, SNS topic, customer or production notification is addressed.
- No S02 alert route, rule, dashboard, subscriber or sink was found. The one existing alerting mechanism (Pay, kx-test CloudWatch + SNS) has 0 subscribers and is out of scope. Do **not** activate or subscribe that topic for S02 drills.
- What "changes" and "how it clears" in each drill is a **proposed simulated state change** inside an isolated fixture/register-state record (for example `XR-01.status: OK → BREACHED`, `expansion_gate: OPEN → HELD`). None of these gates, flags or state records is wired today. No production flag, tenant, ledger or real record may be changed by any S02 drill.
- **No-real-paging acceptance assertion:** a run must prove zero outbound messages to any destination other than the internal test sink (no SNS publish, email, SMS, push, pager, webhook to a live host). This is a design requirement of the future harness, **not a result** — no drill has run.

### 3.5 Common drill fixture conventions (proposed; none built)

For every drill below: fixed clock (Africa/Cairo or UTC, stated per drill), explicit seed, synthetic identifiers only (`syn-…`), no PHI and no real contact details, clean teardown by `runId`, expected results computed independently of the evaluator, labels `SYNTHETIC` and `NOT_RUN` until executed. Suggested fixture directory `platform/test/s02-risk/` does **not** exist yet. Each drill has a paired recovery dataset to demonstrate clearing; the register state machine (`OK → BREACHED → RESOLVED`, with `INSUFFICIENT_DATA` when unmeasured) is proposed, not built.

---

## 4. Signal availability and instrumentation status (all ten)

**Bottom line: 0 of 10 leading signals has an observed value; 0 of 10 is instrumented for S02 purposes in the inspected sources.** The table states what exists adjacent to each signal so the gap is actionable, and it deliberately shows `NO MEASUREMENT` rather than `0`.

| Risk | Primary signal (prompt example) | Definition exists? | Instrumentation / observed value found? | Current value for this register |
|---|---|---|---|---|
| `XR-01` | Unactivated accounts → activation rate | **NO** S02-level definition found (onboarding/activation concepts exist in product docs) | **NOT_INSTRUMENTED** — no observed activation rate in sources | `NO MEASUREMENT` |
| `XR-02` | Task abandonment | **NO** | **NOT_INSTRUMENTED** — no task-funnel telemetry found | `NO MEASUREMENT` |
| `XR-03` | Contribution margin | **PARTIAL** — `FI.MARGIN.CONTRIBUTION` in `FINANCIAL_METRIC_DEFINITIONS.json` (8 Dec 2026, `BUILT_DRAFT`/`UNVERIFIED`, `basis: estimated`) | **DEFINITION_ONLY** — Control Center contribution slice flag-OFF and revenue feed `REVENUE_FEED_NOT_CONNECTED` (`S23` baseline); no real charging (Gate D open, `FA-11` amounts blocked); no revenue data | `NO MEASUREMENT` |
| `XR-04` | Support hours | **NO** S02-level metric found | **NOT_INSTRUMENTED** — no support-time or cost-per-tenant measurement found; `platform/kpi/baseline.ts` lists infrastructure cost per organization as not measured; only env-cost estimates exist (not invoices) | `NO MEASUREMENT` |
| `XR-05` | Repeat core events | **NO** (S01: no usage/retention data) | **NOT_INSTRUMENTED** — no usage, retention or repeat-event data found; no pilot active | `NO MEASUREMENT` |
| `XR-06` | Migration exceptions | **NO** S02-level definition; Migration Hub jobs/certificates exist in code | **NOT_INSTRUMENTED** — no measured live exception metric found; Migration Hub not `AUTHORIZED_LIVE` | `NO MEASUREMENT` |
| `XR-07` | Cross-product error rates | **NO** | **NOT_INSTRUMENTED** — no cross-product error-rate telemetry found; `OPS-01` (traces, alerts, ownership, business-failure dashboards) is `NOT_STARTED` (`_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:281`); `platform/kpi/baseline.ts` lists regression rate and service reliability as not measured | `NO MEASUREMENT` |
| `XR-08` | Unresolved incidents | **NO** S02-level incident metric | **NOT_INSTRUMENTED** — no incident register or ownership found; `OPS-01` `NOT_STARTED`; only adjacent Pay alarms (8 CloudWatch alarms OK, SNS 0 subscribers) | `NO MEASUREMENT` |
| `XR-09` | Referral completion | **NO** | **UNKNOWN / NOT INSTRUMENTED** — `_docs/v5/CLINIC_VERTICAL_EXCELLENCE_REPORT.md:16` "referral completion not confirmed" (per S02 baseline); no referral funnel found | `UNKNOWN` → `NO MEASUREMENT` |
| `XR-10` | Change failure rate | **NO** | **NOT_INSTRUMENTED** — no change-failure measurement found; `platform/kpi/baseline.ts` lists deployment lead time and regression rate as not measured; S26: all 50 engine owner fields `NEEDS_HUMAN`, CODEOWNERS in 4/9 repos only (all `@mshall`), no branch protection | `NO MEASUREMENT` |

**What is *not* zero:** none of these rows means "the risk is not occurring". They mean nobody can currently tell. Reading any of them as zero would violate `S02-R013`.

---

## 5. The register — `XR-01`…`XR-10` (PROPOSED)

**Shared notes for all ten rows (not repeated in every cell):**
- **Accountable owner** is **TO BE APPOINTED** everywhere; the proposed role is a suggestion for the appointment, not an appointment and not a role string that counts as ownership. A row cannot satisfy "named owner" until a human accepts in an approved revision.
- **Probability and impact are analyst estimates** on the scales in §3.1, not measured values.
- **Signal state is `NO MEASUREMENT`** for all ten today (§4). Proposed data sources are named so instrumentation can be scoped; none is wired for S02.
- **Every threshold is PROPOSED** and uncalibrated; the minimum sample size is part of the threshold definition. Where data is absent, the state is `INSUFFICIENT_DATA`/`NO MEASUREMENT`, never `OK`.
- **Prevention/detection/contingency/residual** distinguish existing controls (cited doc claims) from proposed additions. No proposed control should be read as built.
- **Drill status: NOT RUN** for all ten. Each drill is a specification for a future isolated, synthetic, internal-test-sink run; no fixture file exists and no alert was sent.

### Summary matrix A — ownership, estimates and prompt mapping

| ID | Risk (prompt wording) | Accountable owner | Probability (analyst estimate) | Impact (estimate) | Residual after controls (estimate) | Manifest risk row | Drill | Drill row |
|---|---|---|---|---|---|---|---|---|
| `XR-01` | Premature expansion | **TO BE APPOINTED** — proposed: Founder/CEO (portfolio scope) | HIGH — est. 50–70% in 12 months | HIGH | MEDIUM–HIGH | `S02-R002` | `S02-DRILL-01` | `S02-R014` |
| `XR-02` | Feature complexity | **TO BE APPOINTED** — proposed: Product lead | HIGH — est. 45–65% | HIGH | MEDIUM–HIGH | `S02-R003` | `S02-DRILL-02` | `S02-R015` |
| `XR-03` | Weak monetization | **TO BE APPOINTED** — proposed: Founder/CEO with CFO/Finance | HIGH — est. 50–70% until paid conversion is measured | CRITICAL | HIGH | `S02-R004` | `S02-DRILL-03` | `S02-R016` |
| `XR-04` | High cost-to-serve | **TO BE APPOINTED** — proposed: CFO/Finance with Ops lead | MEDIUM–HIGH — est. 30–50% | HIGH | MEDIUM | `S02-R005` | `S02-DRILL-04` | `S02-R017` |
| `XR-05` | Low daily dependence | **TO BE APPOINTED** — proposed: Product lead with Growth | HIGH — est. 40–65% | HIGH | HIGH until measured | `S02-R006` | `S02-DRILL-05` | `S02-R018` |
| `XR-06` | Switching friction | **TO BE APPOINTED** — proposed: Provider Success / Migration Hub lead | HIGH — est. 45–65% | HIGH | MEDIUM–HIGH | `S02-R007` | `S02-DRILL-06` | `S02-R019` |
| `XR-07` | Inconsistent quality | **TO BE APPOINTED** — proposed: Engineering lead (Quality) | HIGH — est. 45–65% | HIGH | MEDIUM–HIGH | `S02-R008` | `S02-DRILL-07` | `S02-R020` |
| `XR-08` | Medical/financial harm | **TO BE APPOINTED** — proposed: Clinical Safety Officer with CFO (financial) | MEDIUM — est. 15–30% any reportable harm incident in first 12 months of real use; lower while clinical AI OFF and no live funds | CRITICAL | HIGH | `S02-R009` | `S02-DRILL-08` | `S02-R021` |
| `XR-09` | Easy imitation | **TO BE APPOINTED** — proposed: Founder/CEO with Growth/Partnerships | MEDIUM–HIGH — est. 40–60% over 12 months | HIGH | HIGH | `S02-R010` | `S02-DRILL-09` | `S02-R022` |
| `XR-10` | Excessive agent dependence | **TO BE APPOINTED** — proposed: Engineering Governance owner / CTO | HIGH — est. 50–70% today | HIGH | HIGH | `S02-R011` | `S02-DRILL-10` | `S02-R023` |

### Summary matrix B — primary measurable signal, threshold and current state

| ID | Primary signal (definition proposed here) | Proposed data source | Proposed trigger threshold (with minimum sample) | Current state |
|---|---|---|---|---|
| `XR-01` | `activation_rate` = activated accounts ÷ eligible accounts in a 30-day signup cohort; activated = first completion of the core wedge loop within 30 days | Onboarding/account state + core-workflow completion events (not wired) | `activation_rate < 80%` for an eligible cohort of ≥ 20 accounts; OR any non-wedge vertical/market acquisition flag enabled while the wedge gate is unmet; `< 20` eligible → INSUFFICIENT_DATA | `NO MEASUREMENT` |
| `XR-02` | `task_abandonment_rate` = tasks started but not completed within the task timeout (proposed 10 min) ÷ tasks started, per core task, rolling 14 days | Privacy-safe task funnel telemetry `task_started`/`task_completed`/`task_abandoned` (not wired; no PHI) | `> 20%` for any core task with ≥ 50 starts in 14 days | `NO MEASUREMENT` |
| `XR-03` | `monthly_contribution_margin` = recognized revenue − (payment fees + allocated variable delivery/support/staff share), EGP minor units, per tenant per month (`FI.MARGIN.CONTRIBUTION` definition) | Connected revenue/ledger feed + allocated cost feed (revenue feed NOT_CONNECTED; slice flag OFF) | `< 0 EGP` for 2 consecutive months with ≥ 5 paying tenants and a connected revenue feed; feed disconnected → INSUFFICIENT_DATA | `NO MEASUREMENT` (definition only) |
| `XR-04` | `support_hours_per_active_tenant_month` = support hours logged (tickets + scheduled onboarding/support calls) ÷ average active tenants in month | Support time-tracking tool tagged by tenant/category (not found/wired) + infra cost allocation | `> 2.0 h` per active tenant per month for 2 consecutive months with ≥ 5 active tenants; OR tracked infra cost per active tenant > subscription price for 2 consecutive months | `NO MEASUREMENT` |
| `XR-05` | `repeat_core_events_per_active_tenant_week` = completed core workflow events ÷ active tenants ÷ week; secondary: median active days/week per activated tenant; Day-30 retention of activated cohort | Product event stream with explicit core-event map (not wired; no PHI) | median active days/week `< 3` for 4 consecutive weeks with ≥ 10 activated tenants; OR repeat core events per tenant/week `< 10` for 4 consecutive weeks; OR D30 retention `< 85%` | `NO MEASUREMENT` |
| `XR-06` | `migration_exception_rate` = unresolved exceptions (quarantined + failed + pending review) ÷ source records in the job at dry-run/cutover; plus unexplained source↔target discrepancies | Migration Hub job certificate / exception register (code exists; metric not found; not AUTHORIZED_LIVE) | `> 2%` unresolved exceptions on any job with ≥ 100 source records; OR any unexplained source-vs-target discrepancy at cutover; dry-run `> 5%` holds cutover | `NO MEASUREMENT` |
| `XR-07` | `cross_product_error_rate` = failed core operations (5xx + defect-attributable user-visible failures) ÷ attempted core operations per product per 7-day window | Unified privacy-safe error telemetry across products (not wired; OPS-01 NOT_STARTED) | any product `> 0.5%` over 7 days with ≥ 1,000 operations; OR `> 2×` the cross-product median for 14 days | `NO MEASUREMENT` |
| `XR-08` | `unresolved_incidents` = open high-severity safety/financial-harm incidents by severity and age (Sev-1 unresolved > 24 h); plus unexplained financial reconciliation differences | Incident register/triage system (not built; OPS-01 NOT_STARTED); reconciliation only fixture-level | any Sev-1 incident unresolved > 24 h; OR any confirmed duplicate charge or unexplained ledger imbalance; OR ≥ 3 Sev-2 incidents in rolling 30 days. No incident channel → `NO MEASUREMENT`; absence of reports ≠ zero harm | `NO MEASUREMENT` |
| `XR-09` | `referral_completion_rate` = completed referrals ÷ referral invitations issued, per quarter; secondary: organic/referral share of new tenants, win/loss vs copied offerings | Consent-respecting referral funnel (not confirmed; `CLINIC_VERTICAL_EXCELLENCE_REPORT.md:16` "referral completion not confirmed") | `< 30%` for 2 consecutive quarters with ≥ 20 invitations issued | `UNKNOWN` / `NO MEASUREMENT` |
| `XR-10` | `change_failure_rate` = agent-authored deployed changes causing deploy failure, rollback, revert within 14 days or Sev-1/Sev-2 incident ÷ agent-authored changes deployed, rolling 14 days; secondary: named-owner coverage, human-approval rate | CI/deploy/incident records + ownership map (not wired); S26: 50/50 engine owners NEEDS_HUMAN, CODEOWNERS 4/9 repos, no branch protection | `> 10%` over 14 days with ≥ 20 deployed agent-authored changes; OR any change to a safety/financial/privileged path deployed without a named human approver; OR named-owner coverage `< 100%` for engines touched by a release | `NO MEASUREMENT` |

---

### XR-01 — Premature expansion

| Field | Proposed content |
|---|---|
| **Accountable owner** | **TO BE APPOINTED.** Proposed role: Founder/CEO (portfolio scope); supporting roles: Product lead, CFO/Finance. No person has accepted. |
| **Probability (estimate)** | HIGH — estimated 50–70% over 12 months if breadth stays as built; analyst prior, uncalibrated. |
| **Impact (estimate)** | HIGH — engineering, support and cash spread across verticals before the Egyptian wedge is proven; no single product becomes strong enough to retain or charge. |
| **Leading signal** | `unactivated_accounts` → `activation_rate` = activated accounts ÷ eligible accounts in a 30-day signup cohort. Activated = first completion of the core wedge loop (for the provisional Clinic wedge: a first completed real workflow such as booking → encounter → invoice → collection) within 30 days. Secondary: count of enabled non-wedge vertical/market acquisition flags; share of committed build scope outside the wedge. **Data source (proposed):** onboarding/account state joined to core-workflow completion events; not wired. |
| **Signal state today** | DEFINITION MISSING; NOT_INSTRUMENTED; observed value **NO MEASUREMENT** (not zero). |
| **Trigger threshold (proposed)** | `activation_rate < 80%` for an eligible cohort of ≥ 20 accounts over a rolling 30-day window; **OR** any non-wedge vertical/market acquisition flag enabled while the wedge gate record is not PASSED. Fewer than 20 eligible accounts → `INSUFFICIENT_DATA`: expansion gate stays HELD, not cleared. |
| **Prevention** | Existing (doc claims): S01's provisional single Egyptian wedge recommendation (Clinic) and its pre-registered falsifiers; acquisition/growth flags are launch-locked OFF (`_docs/risk-mitigation-2026-12-07/README.md`); strategic R01 mitigation "do not add engines without ADR" and vertical capability manifests; strategic R12 "no new market.live". Proposed: written expansion gates (evidence required before any new vertical/market/segment); launch-locked non-wedge flags; capacity rule that non-wedge work needs a passed gate record; one ADR per expansion; an owner-signed gate review before enabling any non-wedge flag. |
| **Detection** | Proposed: weekly activation dashboard by cohort (when authorized pilot data exists; synthetic first); audit of flag changes against gate records; release-manifest check listing enabled verticals/markets vs. gate status; review of roadmap/scope commitments at each release. |
| **Contingency** | Proposed: freeze new-vertical rollout and roadmap commitments; return non-wedge flags to OFF; redirect capacity to activation fixes for the wedge; escalate to Founder/CEO (to be appointed) within the declared window; re-open expansion only after two consecutive passing windows and a signed re-review. |
| **Residual exposure after controls (estimate)** | MEDIUM–HIGH — multi-vertical code and commercial pressure already exist; gates depend on honest measurement that is not built and on owner discipline; estimates are uncalibrated. |
| **Validation test** | `VT-01` (proposed): (a) gate-evaluator fixture — 25 eligible synthetic accounts with 9 activated (36%) → `BREACHED`, expansion gate HELD; 25 with 21 activated (84%) → `OK`; 0 eligible → `INSUFFICIENT_DATA` and gate HELD, never OK. (b) register-lint test — all nine fields non-empty, owner shown as unappointed, and missing values never rendered as numeric zero. Not built, NOT RUN. |
| **Existing register linkage** | Strategic `R01` (excessive scope), `R12` (international expansion); rev23 `R13` (slower adoption), `R17` (team capacity); `R-WC-01` (waves incomplete). |
| **Manifest mapping** | Risk `S02-R002`; signal/source `S02-R012`; missing-vs-zero `S02-R013`; drill `S02-R014`. |

**Synthetic threshold-breach drill `S02-DRILL-01` — status: NOT RUN** (no fixture exists; no alert emitted; no state changed; internal test only, no real paging):
- **Suggested fixture (not created):** `platform/test/s02-risk/premature-expansion.fixture.json`; seed `s02-01-20261217`; fixed clock `2027-01-15T09:00:00Z`.
- **Synthetic data that triggers:** 25 synthetic signup accounts (`syn-eg-clinic-001`…`025`), all labelled `SYNTHETIC`, created 1–15 Dec 2026; 9 complete the activation event within 30 days → activation 36% (16 unactivated, 64%) `< 80%` with n = 25 ≥ 20 → `BREACHED`. No real tenant, user or patient.
- **Who receives the internal test alert:** proposed role **S02 Risk Register Owner (to be appointed)**, copy for review to **Product lead (to be appointed)** and **Release Manager (to be appointed)**; destination = internal test sink only (`s02-test-sink.log`, label `role:s02-risk-owner@test.invalid`). No email/SMS/push/pager/SNS; no real on-call.
- **What changes (proposed simulated state):** `XR-01.status: OK → BREACHED`; `expansion_gate.state: OPEN → HELD`; all synthetic non-wedge flags recorded OFF; an evidence record is appended with `runId`, seed, signal value and threshold. No production flag/system is touched.
- **How it clears:** re-seed / recovery fixture `s02-01-recovery` with 25 eligible synthetic accounts and 22 activated within 30 days (88% ≥ 80%) in the next 30-day window; evaluator sets `XR-01.status → RESOLVED`, `expansion_gate.state → OPEN` (subject to owner sign-off), and appends a clear record (why, window, value). Clearing is not automatic on data change alone — an owner acknowledgement is proposed.
- **Safety assertions for the future run:** dataset flagged `SYNTHETIC`; zero real outbound messages; no write outside the test namespace; teardown by `runId`; an empty-source run must show `NO_MEASUREMENT` and keep the gate HELD.

---

### XR-02 — Feature complexity

| Field | Proposed content |
|---|---|
| **Accountable owner** | **TO BE APPOINTED.** Proposed role: Product lead; supporting: Design lead, Engineering lead. |
| **Probability (estimate)** | HIGH — estimated 45–65% over 12 months; analyst prior, uncalibrated. |
| **Impact (estimate)** | HIGH — busy-shift staff cannot find or finish core tasks; onboarding/training cost rises; adoption and retention fall despite feature breadth. |
| **Leading signal** | `task_abandonment_rate` = tasks started but not completed within the task timeout (proposed 10 min) ÷ tasks started, per core task, rolling 14 days. Core tasks are the top user tasks per product (e.g., reception queue → book/check-in, cashier collect invoice, pharmacist sale/search, technician worklist) as defined in the S04 task inventory when it exists. Secondary: exposed optional modules per role/preset; support contacts tagged "how do I…"/configuration. **Data source (proposed):** privacy-safe task funnel telemetry `task_started`/`task_completed`/`task_abandoned` with task id, role, locale and synthetic/consented user key — no PHI; not wired. |
| **Signal state today** | DEFINITION MISSING; NOT_INSTRUMENTED; **NO MEASUREMENT**. |
| **Trigger threshold (proposed)** | `task_abandonment_rate > 20%` for any core task with ≥ 50 starts in a rolling 14-day window. Below 50 starts → `INSUFFICIENT_DATA`. |
| **Prevention** | Existing (doc claims): modular monoliths, shared engines/contracts and CI fitness (`RISK_REGISTER.json` R01 currentControl); S04's proposed Essential/Professional/Advanced presets and progressive disclosure (requirements, not built); acquisition flags OFF. Proposed: map every feature to an outcome or mandatory safety/operational purpose (`S03`); hide irrelevant ecosystem complexity behind presets; default to the smallest useful surface; usage measurement before removing orphan features; UX review gate on core tasks before release; one canonical implementation per capability (S26 duplication findings). |
| **Detection** | Proposed: task-funnel telemetry per core task with explicit start/completion/timeout events; support-contact tagging and weekly review; periodic observed usability sessions (human, reported separately from automated checks); feature-exposure inventory per role/preset. |
| **Contingency** | Proposed: move optional modules behind presets or hide them; simplify the failing task flow; pause the affected rollout/release; targeted training or in-product guidance; fix before the next release; record the decision and retest the task. |
| **Residual exposure after controls (estimate)** | MEDIUM–HIGH — substantial optional surface is already built; telemetry and a task map do not exist yet; success requires sustained simplification discipline. |
| **Validation test** | `VT-02` (proposed): (a) task-abandonment evaluator — 60 synthetic starts with 18 abandoned (30%) → `BREACHED`; 60 with 8 abandoned (13.3%) → `OK`; 30 starts → `INSUFFICIENT_DATA`; empty source → `NO_MEASUREMENT`. (b) privacy check — event payload contains no patient identifiers. Not built, NOT RUN. |
| **Existing register linkage** | Strategic `R01` (scope/maintainability); rev23 `R17` (team capacity); `R-WC-01`; S01 completeness/quality findings; S26 duplication/drift baseline. |
| **Manifest mapping** | `S02-R003`; `S02-R012`; `S02-R013`; drill `S02-R015`. |

**Synthetic threshold-breach drill `S02-DRILL-02` — status: NOT RUN** (specification only; no real paging):
- **Suggested fixture (not created):** `platform/test/s02-risk/feature-complexity.fixture.json`; seed `s02-02-20261217`; fixed clock `2027-01-15T11:00:00Z`.
- **Synthetic data that triggers:** 10 synthetic receptionist users (`syn-user-reception-01`…`10`) at one synthetic tenant, 60 `task_started` events for task `book_existing_patient` over 14 days; 18 `task_abandoned` (no completion within 10 min) → 30% `> 20%` with n = 60 ≥ 50 → `BREACHED`. Mixed Arabic/English locale values; `SYNTHETIC` label; no patient identifiers.
- **Who receives the internal test alert:** proposed role **S02 Risk Register Owner (to be appointed)**, copy to **Product lead (to be appointed)** and **Design lead (to be appointed)**; destination = internal test sink only (`s02-test-sink.log`).
- **What changes (proposed simulated state):** `XR-02.status: OK → BREACHED`; synthetic `ux_review_required: false → true` for `book_existing_patient`; synthetic release checklist item "task-flow review open" added; evidence record appended. No production flags or records touched.
- **How it clears:** recovery fixture `s02-02-recovery` — next 14-day window with 60 starts and 8 abandoned (13.3% ≤ 20%) and the synthetic review item marked complete by the simulated owner → `XR-02.status → RESOLVED` with clear record; below-threshold window alone does not silently clear.
- **Safety assertions:** synthetic only; no PHI; zero real outbound; the timeout definition and task map must be fixed before the run; empty source → `NO_MEASUREMENT`.

---

### XR-03 — Weak monetization

| Field | Proposed content |
|---|---|
| **Accountable owner** | **TO BE APPOINTED.** Proposed role: Founder/CEO with CFO/Finance; supporting: Pricing/Packaging owner. |
| **Probability (estimate)** | HIGH — estimated 50–70% until paid conversion and willingness-to-pay are measured; analyst prior, uncalibrated. |
| **Impact (estimate)** | CRITICAL — usage that does not convert into durable, collectible revenue leaves no sustainable business; existential. |
| **Leading signal** | `monthly_contribution_margin` per tenant: recognized revenue − (payment fees + allocated variable delivery/support/staff share), in EGP minor units, per tenant per month, using the existing definition `FI.MARGIN.CONTRIBUTION` (gross margin minus configurable allocated variable costs; `basis: estimated`; not statutory operating profit). Secondary: paid conversion rate (trial/activated → paid) and collections reconciliation. **Data source (proposed):** connected revenue/ledger feed + allocated cost feed; currently revenue feed `REVENUE_FEED_NOT_CONNECTED` and the contribution slice is flag-OFF (`S23` baseline); no real charging (Gate D open; `FA-11` amounts blocked). |
| **Signal state today** | DEFINITION_ONLY (`BUILT_DRAFT`/`UNVERIFIED`); **NO MEASUREMENT** — missing, not EGP 0, not a 0% margin. |
| **Trigger threshold (proposed)** | `monthly_contribution_margin < 0 EGP` per tenant for 2 consecutive months, with ≥ 5 paying tenants and a connected revenue feed; **OR** median per-tenant contribution margin below a positive floor to be set by the founder at owner review (no floor is ratified here). Revenue feed disconnected or < 5 paying tenants → `INSUFFICIENT_DATA`, never OK. |
| **Prevention** | Existing (doc claims): plan/entitlement catalogue and trial engine; strategic R04 controls (no auto-charge, provider-success nudges OFF until live); S23 baseline's identification of founder-blocked pricing decisions (`FND-01`, `FA-11`) and the warning that stacked discounts can turn contribution negative. Proposed: founder-approved pricing/packaging experiment with explicit terms and counsel review; price floor and discount guardrail; per-tenant cost-to-serve tracked from day one; value metric tied to the wedge outcome; no free-forever default without an owner decision; stop loss on discounting. |
| **Detection** | Proposed: monthly contribution-margin statement per tenant from source revenue and allocated costs (label `ESTIMATED`, separate from statutory accounts); paid-conversion funnel with timestamps; invoice/ledger readback and collections reconciliation; disconnected feed shows `UNAVAILABLE`, never zero. |
| **Contingency** | Proposed: reprice/repack within founder authority; pause or decline non-paying/low-margin segments; reduce variable costs; freeze expansion and non-essential spend; founder decision on continue/pivot; communicate price changes only through approved terms. |
| **Residual exposure after controls (estimate)** | HIGH — until real paid conversion and willingness-to-pay are measured; price sensitivity in Egypt is unknown; contribution is an estimate, not statutory profit. |
| **Validation test** | `VT-03` (proposed): synthetic cohort fixture with integer-minor-unit revenue and cost lines computes contribution and flags negative correctly; a disconnected revenue feed returns `UNAVAILABLE`/`NO_MEASUREMENT` (not zero); rounding and currency never summed across currencies; all values labelled `ESTIMATED`/`SYNTHETIC`. Not built, NOT RUN. |
| **Existing register linkage** | Strategic `R04` (low paid conversion); rev23 `R2` (trial conversion), `R14` (funding window); `FPD-R08` (metrics mistaken for statutory accounts); `FINANCIAL_METRIC_DEFINITIONS.json`; `S23` baseline. |
| **Manifest mapping** | `S02-R004`; `S02-R012`; `S02-R013`; drill `S02-R016`. |

**Synthetic threshold-breach drill `S02-DRILL-03` — status: NOT RUN** (specification only; no real paging):
- **Suggested fixture (not created):** `platform/test/s02-risk/weak-monetization.fixture.json`; seed `s02-03-20261217`; fixed clock at two consecutive synthetic month-ends (`2027-01-31`, `2027-02-28`).
- **Synthetic data that triggers:** 12 synthetic tenants (`syn-tenant-01`…`12`), each with hypothetical monthly revenue EGP 100 (total EGP 1,200) and allocated variable cost EGP 150 (total EGP 1,800) for both synthetic months → contribution **−EGP 600** (per tenant −EGP 50; −50% of revenue). All amounts are invented test fixtures, not Kiorly prices, not invoices and not real money; label `SYNTHETIC_ESTIMATE`. Negative for 2 consecutive months with 12 ≥ 5 paying synthetic tenants → `BREACHED`.
- **Who receives the internal test alert:** proposed role **S02 Risk Register Owner (to be appointed)**, copy to **CFO/Finance lead (to be appointed)** and **Founder/CEO (to be appointed)**; destination = internal test sink only (`s02-test-sink.log`).
- **What changes (proposed simulated state):** `XR-03.status: OK → BREACHED`; synthetic `pricing_review_required: false → true`; synthetic `discount_offer_freeze: false → true`; evidence record appended with the two-month arithmetic. No real price catalogue, invoice, ledger, PSP or tenant is touched.
- **How it clears:** recovery fixture `s02-03-recovery` — two consecutive synthetic months with revenue EGP 250/tenant (total EGP 3,000) and cost EGP 150/tenant (total EGP 1,800) → contribution **+EGP 1,200** (40%) plus a simulated owner pricing-review acknowledgement → `XR-03.status → RESOLVED`; a single positive month alone does not clear.
- **Safety assertions:** all amounts synthetic and labelled; no real money, PSP, invoice or customer; the definition's `ESTIMATED` label and "not statutory profit" caveat carried through; zero real outbound; separate empty-revenue-feed run must show `UNAVAILABLE`/`NO_MEASUREMENT`.

---

### XR-04 — High cost-to-serve

| Field | Proposed content |
|---|---|
| **Accountable owner** | **TO BE APPOINTED.** Proposed role: CFO/Finance with Ops/Support lead; supporting: SRE/Platform. |
| **Probability (estimate)** | MEDIUM–HIGH — estimated 30–50% over 12 months; analyst prior, uncalibrated. |
| **Impact (estimate)** | HIGH — support and operating cost per tenant outpaces price, margins erode and founder/support time becomes the bottleneck. |
| **Leading signal** | `support_hours_per_active_tenant_month` = support hours logged (time-tracked tickets + scheduled onboarding/support calls) ÷ average active tenants in the month. Secondary: infrastructure cost allocated per active organisation (listed `notMeasured` in `platform/kpi/baseline.ts`: "infrastructure cost per organization", "infrastructure cost per active vertical"); support contacts per active tenant. **Data source (proposed):** support time-tracking tool tagged by tenant/category (not found/wired) + cloud cost allocation by cost-allocation tag (not built). |
| **Signal state today** | DEFINITION MISSING; NOT_INSTRUMENTED; **NO MEASUREMENT** — missing, not 0 hours. |
| **Trigger threshold (proposed)** | `support_hours_per_active_tenant_month > 2.0 h` for 2 consecutive months with ≥ 5 active tenants; **OR** tracked infrastructure cost per active tenant exceeds the tenant's subscription price for 2 consecutive months. No support-time logging → `INSUFFICIENT_DATA`. (S01's proposed falsifier used "< 1 support ticket per active institution per month after stabilisation" — a related but different event; ticket counts are not hours.) |
| **Prevention** | Existing (doc claims): MessagingHub single-sender architecture and AI cost caps `PROPOSED_DEFAULT` (strategic R06 currentControl); environment cost estimates only, not invoices (S01: kx-test ≈ USD 45/month, kx-pilot ≈ 95, fallback ≈ 320; 1 Dec estimates); feature defaults/presets (proposed). Proposed: self-serve onboarding and in-product guidance; deflection content for top ticket drivers; templates and standard configuration instead of bespoke setup; cost-allocation tags from day one; vendor budget alerts (config only) and usage caps; assisted onboarding only as a paid tier; decline low-margin bespoke work. |
| **Detection** | Proposed: time-tracked support tickets with tenant/category tags and monthly hours report; monthly cost-to-serve statement (support hours × loaded rate + allocated infra + onboarding amortized) per tenant; anomaly alert when one tenant exceeds the floor; ticket-trend review. |
| **Contingency** | Proposed: move the tenant to a paid assisted/onboarding tier or narrow the SKU; template/automate the top ticket drivers; reprice or decline low-margin segments with founder approval; add support capacity only where price covers it; reduce scope of free support commitments. |
| **Residual exposure after controls (estimate)** | MEDIUM — real vendor prices remain UNKNOWN (strategic R06 residual); support load unmeasured; small-team capacity is structurally limited. |
| **Validation test** | `VT-04` (proposed): synthetic ticket-time + infra-cost fixture computes hours per active tenant and flags breach; boundary at exactly 2.0 (not breached) and 2.01 (breached); missing time logs → `NO_MEASUREMENT`; cost allocated without a tag is reported as unallocated, not zero. Not built, NOT RUN. |
| **Existing register linkage** | Strategic `R06` (unsustainable operating cost / AI / support; ownerRole `CFO / SRE`; residual "Real vendor prices UNKNOWN"); rev23 `R17` (capacity), `R10` (key-person); S01 §5 environment-cost estimates; `platform/kpi/baseline.ts` `notMeasured`. |
| **Manifest mapping** | `S02-R005`; `S02-R012`; `S02-R013`; drill `S02-R017`. |

**Synthetic threshold-breach drill `S02-DRILL-04` — status: NOT RUN** (specification only; no real paging):
- **Suggested fixture (not created):** `platform/test/s02-risk/cost-to-serve.fixture.json`; seed `s02-04-20261217`; fixed clock at two synthetic month-ends (`2027-01-31`, `2027-02-28`).
- **Synthetic data that triggers:** 6 synthetic active tenants (`syn-tenant-01`…`06`); month 1 support log = 18 h (3.0 h/tenant), month 2 = 15 h (2.5 h/tenant) → both `> 2.0` with 6 ≥ 5 → `BREACHED`. Ticket rows carry synthetic tenant ids, categories and minutes; any infra cost numbers are labelled `SYNTHETIC_ESTIMATE` (e.g., EGP 0 is not asserted; no real invoices).
- **Who receives the internal test alert:** proposed role **S02 Risk Register Owner (to be appointed)**, copy to **CFO/Finance lead (to be appointed)** and **Support/Ops lead (to be appointed)**; destination = internal test sink only (`s02-test-sink.log`).
- **What changes (proposed simulated state):** `XR-04.status: OK → BREACHED`; synthetic `support_cost_review_required: false → true`; synthetic onboarding capacity release recorded as HELD; evidence record appended. No real support tool, cloud account, invoice or tenant is touched.
- **How it clears:** recovery fixture `s02-04-recovery` — next two synthetic months with 6 h/6 tenants (1.0 h) and 8 h/6 tenants (1.33 h), both ≤ 2.0, plus simulated owner review acknowledgement → `XR-04.status → RESOLVED` with clear record.
- **Safety assertions:** synthetic tickets/hours only; no real vendor bills or customer names; zero real outbound; missing time logs → `NO_MEASUREMENT`; boundary test at exactly 2.0 not breached.

---

### XR-05 — Low daily dependence

| Field | Proposed content |
|---|---|
| **Accountable owner** | **TO BE APPOINTED.** Proposed role: Product lead with Growth lead; supporting: Founder/CEO. |
| **Probability (estimate)** | HIGH — estimated 40–65% over 12 months; analyst prior, uncalibrated. |
| **Impact (estimate)** | HIGH — if the product is not part of the daily workflow, usage decays, retention and subscription revenue cannot hold, and the wedge fails. |
| **Leading signal** | `repeat_core_events_per_active_tenant_week` = completed core workflow events ÷ active tenants ÷ week, using an explicit per-product core-event map (Clinic example: completed encounter closed, invoice paid; Pharmacy: completed sale; Lab: sample accessioned/result released). Secondary: median active days/week per activated tenant; Day-30 retention of the activated cohort; breadth of roles using the product daily. **Data source (proposed):** privacy-safe product event stream with tenant-scoped, non-PHI event names; not wired; no usage/retention data exists (`S01`, `S02` baseline). |
| **Signal state today** | DEFINITION MISSING; NOT_INSTRUMENTED; **NO MEASUREMENT** — no pilot active, no usage or retention data; not 0 repeat events. |
| **Trigger threshold (proposed)** | Median active days/week `< 3` among activated tenants for 4 consecutive weeks with ≥ 10 activated tenants; **OR** repeat core events per active tenant/week `< 10` for 4 consecutive weeks (proposed floor); **OR** Day-30 retention of the activated cohort `< 85%` (aligned with S01's proposed falsifier). Below 10 activated tenants → `INSUFFICIENT_DATA`. |
| **Prevention** | Existing (doc claims): launch-locked growth/acquisition flags OFF; S04 requirements for daily-priority workspaces (reception queue/bookings, clinician current encounter, cashier unpaid invoices, pharmacist sale/search, technician worklist, owner exceptions) — requirements, not measured adoption. Proposed: design around the daily wedge tasks; remove steps from the daily core loop; in-product recall/reminders that bring real work back; value-first onboarding to first repeated use; honest value proposition; do not add breadth in place of daily habit. |
| **Detection** | Proposed: weekly active-tenants and active-days-per-week report; repeat core event counts by tenant; activated-cohort retention curves (D7/D30/D90); role-level daily-use breakdown; empty/insufficient data shown as `NO MEASUREMENT`. |
| **Contingency** | Proposed: interview low-use and churned tenants; cut low-value breadth and double down on the daily wedge; create a daily-habit workstream with measured goals; consider a lower-touch tier for genuinely infrequent users; if no daily need exists, narrow or change the wedge rather than force usage. |
| **Residual exposure after controls (estimate)** | HIGH until measured — the product may be weekly rather than daily by nature; no retention baseline exists; proposed targets are unvalidated. |
| **Validation test** | `VT-05` (proposed): synthetic event log computes active days and repeat events; below-threshold fixture triggers; empty log → `NO_MEASUREMENT`; payloads contain no PHI and analytics respect data-use boundaries (no private patient lists for acquisition). Not built, NOT RUN. |
| **Existing register linkage** | Strategic `R05` (vanity registrations / low retention), `R02` (marketplace density); rev23 `R1` (liquidity), `R13` (slower adoption); S01 no-usage-data finding. |
| **Manifest mapping** | `S02-R006`; `S02-R012`; `S02-R013`; drill `S02-R018`. |

**Synthetic threshold-breach drill `S02-DRILL-05` — status: NOT RUN** (specification only; no real paging):
- **Suggested fixture (not created):** `platform/test/s02-risk/low-daily-dependence.fixture.json`; seed `s02-05-20261217`; fixed clock across four synthetic weeks ending `2027-02-07T00:00:00Z`.
- **Synthetic data that triggers:** 10 synthetic activated tenants (`syn-tenant-01`…`10`); `core_event_recorded` events for 4 weeks = 3 repeat core events per tenant per week (`< 10`) and median 2 active days/week (`< 3`) → `BREACHED`. Event rows contain synthetic tenant id, event type, timestamp only — no patient identifiers, no real users.
- **Who receives the internal test alert:** proposed role **S02 Risk Register Owner (to be appointed)**, copy to **Product lead (to be appointed)** and **Growth lead (to be appointed)**; destination = internal test sink only (`s02-test-sink.log`).
- **What changes (proposed simulated state):** `XR-05.status: OK → BREACHED`; synthetic `retention_review_required: false → true`; synthetic roadmap-expansion pause recorded; evidence record appended. No real analytics pipeline, tenant or user touched.
- **How it clears:** recovery fixture `s02-05-recovery` — next 4-week window with median 5 active days/week and 12 repeat core events per tenant per week across the same 10 synthetic tenants, plus simulated owner review acknowledgement → `XR-05.status → RESOLVED`.
- **Safety assertions:** synthetic-only event store; no PHI; no real contact details; zero real outbound; empty event store → `NO_MEASUREMENT`; data-use boundaries respected.

---

### XR-06 — Switching friction

| Field | Proposed content |
|---|---|
| **Accountable owner** | **TO BE APPOINTED.** Proposed role: Provider Success lead / Migration Hub lead; supporting: Engineering lead (Migration Hub), Founder/CEO. |
| **Probability (estimate)** | HIGH — estimated 45–65% over 12 months; analyst prior, uncalibrated. |
| **Impact (estimate)** | HIGH — clinics refuse to switch or switch unsuccessfully; migration errors corrupt trust and data; migration is a core wedge promise and a switching-cost moat. |
| **Leading signal** | `migration_exception_rate` = unresolved exceptions (quarantined + failed + pending-review records) ÷ source records in the job, measured at dry-run and at cutover; plus count of unexplained source-vs-target discrepancies (counts, sums, IDs, hashes). Secondary: time-to-first-value after import (business days); onboarding completion. **Data source (proposed):** Migration Hub job certificate and exception register (code exists; no measured live exception metric found; Migration Hub not `AUTHORIZED_LIVE`). |
| **Signal state today** | DEFINITION MISSING at S02 level; NOT_INSTRUMENTED; **NO MEASUREMENT** (not 0 exceptions). |
| **Trigger threshold (proposed)** | `migration_exception_rate > 2%` unresolved exceptions on any migration job with ≥ 100 source records; **OR** any unexplained source-vs-target discrepancy at cutover; at dry-run, `> 5%` holds cutover. Jobs below 100 records → `INSUFFICIENT_DATA` (manual review still required). |
| **Prevention** | Existing (doc claims): Clinic CSV import dry-run/quarantine, Connect wizard and tenant export (strategic R03 currentControl); Migration Hub's proposed mapping preview, sampled comparison, quarantine, rehearsal, checkpoint/resume, idempotent batches and migration certificate (S02 prompt section 13; code presence only, not verified live). Proposed: mandatory dry-run and staged rehearsal before cutover; manual assisted-entry fallback for unconvertible material; per-vertical import templates; dedicated onboarding support capacity (concierge staffing remains external-blocked per strategic R03 residual); protect newly entered target records on reversal; read-only archive for approved unconvertible material. |
| **Detection** | Proposed: per-job migration certificate listing imported, excluded, failed, pending, discrepancies and reviewer decisions; exception inbox with owner and age; reconciliation of counts/sums/IDs/hashes; time-to-first-value timer; an "unexplained difference" prevents job completion from being treated as success. |
| **Contingency** | Proposed: hold cutover; keep the source as source-of-truth; manual remediation with reviewer sign-off; roll back using the rehearsed procedure; re-plan onboarding timeline and communicate honestly; add manual-entry capacity; do not declare completion with unexplained differences. |
| **Residual exposure after controls (estimate)** | MEDIUM–HIGH — real source data variety (paper, handwriting, spreadsheets, damaged files) is untested; concierge staffing is not secured; exception-rate measurement does not exist yet. |
| **Validation test** | `VT-06` (proposed): synthetic migration job with seeded exceptions triggers at `> 2%`; a clean job does not; missing counts show `NO_MEASUREMENT`; a job with an unexplained difference is not allowed to be signed off as success; empty source → `INSUFFICIENT_DATA`. Not built, NOT RUN. |
| **Existing register linkage** | Strategic `R03` (provider switching friction / migration resistance; ownerRole `Provider success`; residual "Concierge staffing EXTERNAL-BLOCKED"); rev23 `R13`; `_docs/risk-mitigation-2026-12-07/PROVIDER_SWITCHING_AND_FIRST_VALUE.md`; S01 Migration Hub status. |
| **Manifest mapping** | `S02-R007`; `S02-R012`; `S02-R013`; drill `S02-R019`. |

**Synthetic threshold-breach drill `S02-DRILL-06` — status: NOT RUN** (specification only; no real paging):
- **Suggested fixture (not created):** `platform/test/s02-risk/switching-friction.fixture.json`; seed `s02-06-20261217`; fixed clock `2027-01-20T10:00:00Z`.
- **Synthetic data that triggers:** synthetic migration job `syn-mig-001` with 1,000 synthetic source records for synthetic tenant `syn-clinic-001`; 45 unresolved exceptions (quarantined duplicate candidates, local service-code mapping failures, malformed dates, leading-zero IDs) = 4.5% `> 2%` → `BREACHED`; one synthetic unexplained balance difference recorded. Source data is invented CSV-like rows, no real patients, no real provider, no real files.
- **Who receives the internal test alert:** proposed role **S02 Risk Register Owner (to be appointed)**, copy to **Migration Hub lead (to be appointed)** and **Provider Success lead (to be appointed)**; destination = internal test sink only (`s02-test-sink.log`).
- **What changes (proposed simulated state):** `XR-06.status: OK → BREACHED`; synthetic job state `CUTOVER_HELD`; source remains source-of-truth; exception inbox items opened; evidence record appended. No real migration job, source system or tenant is touched.
- **How it clears:** recovery fixture `s02-06-recovery` — exceptions resolved or entered manually down to 15/1,000 (1.5% ≤ 2%), unexplained discrepancies = 0 in the synthetic reconciliation, and a simulated reviewer marks the certificate reviewed → `XR-06.status → RESOLVED`.
- **Safety assertions:** synthetic source only; no real source-system access; zero real outbound; a completed job with unexplained differences must never pass; missing counts → `NO_MEASUREMENT`.

---

### XR-07 — Inconsistent quality

| Field | Proposed content |
|---|---|
| **Accountable owner** | **TO BE APPOINTED.** Proposed role: Engineering lead (Quality); supporting: Product lead, SRE, Clinical Safety (for clinical surfaces). |
| **Probability (estimate)** | HIGH — estimated 45–65% over 12 months; analyst prior, uncalibrated. |
| **Impact (estimate)** | HIGH — quality that varies across products and releases erodes trust, increases support load and risks safety; modernisation claims outrun evidence. |
| **Leading signal** | `cross_product_error_rate` = failed core operations (5xx + defect-attributable user-visible failures) ÷ attempted core operations, per product, per rolling 7-day window; compared across products. Secondary: regression/change-failure rate, release-gate pass parity across products, open severity defects by product. **Data source (proposed):** unified privacy-safe error telemetry across products (not found; `OPS-01` `NOT_STARTED`; `platform/kpi/baseline.ts` lists regression rate and service reliability as not measured). |
| **Signal state today** | DEFINITION MISSING; NOT_INSTRUMENTED; **NO MEASUREMENT** — not 0% errors. |
| **Trigger threshold (proposed)** | Any product `cross_product_error_rate > 0.5%` over 7 days with ≥ 1,000 core operations; **OR** any product `> 2×` the cross-product median for 14 days. Below 1,000 operations → `INSUFFICIENT_DATA`. |
| **Prevention** | Existing (doc claims): shared engines/contracts pins and CI fitness checks; independent expected results for financial/medical state checks; feature flags and launch gates; 188-row V6 acceptance register (134 `NOT_STARTED` per S01/S02 baseline — the gap itself). Proposed: one canonical implementation per capability (S26 duplication/drift findings); contract and parity tests across verticals; identical definition of done and release-gate evidence per product; independent verification with different assertions from implementation; no historical pass reused as RC evidence (`FPD-R16`); no whitelisting regressions. |
| **Detection** | Proposed: unified error taxonomy and dashboard per product; weekly cross-product error-rate report; regression/change-failure tracking; release-evidence parity matrix; customer-reported defect tagging; missing telemetry shows `NO_MEASUREMENT` and blocks "quality OK" claims. |
| **Contingency** | Proposed: halt rollout to the affected product; rollback; hotfix with independent verification; communicate; run a cross-product audit; block releases while a parity gap is open; record the incident and corrective test. |
| **Residual exposure after controls (estimate)** | MEDIUM–HIGH — telemetry and incident controls are `NOT_STARTED`; products are at different maturity levels; historical evidence gaps weaken confidence. |
| **Validation test** | `VT-07` (proposed): synthetic cross-product error dataset flags the product above threshold; a balanced control dataset passes; missing telemetry shows `NO_MEASUREMENT` and is treated as "quality unknown" for release decisions; per-product denominators are enforced. Not built, NOT RUN. |
| **Existing register linkage** | No S02-equivalent row in prior registers; adjacent `R-WC-01`/`R-WC-03`/`R-WC-09`, `FPD-R16` (historical pass used as RC evidence), `FC-VER-01` (xp-222 not re-run on RC SHAs), `OPS-01` `NOT_STARTED`, strategic `R01`; S26 duplication/drift baseline. |
| **Manifest mapping** | `S02-R008`; `S02-R012`; `S02-R013`; drill `S02-R020`. |

**Synthetic threshold-breach drill `S02-DRILL-07` — status: NOT RUN** (specification only; no real paging):
- **Suggested fixture (not created):** `platform/test/s02-risk/inconsistent-quality.fixture.json`; seed `s02-07-20261217`; fixed clock `2027-01-18T07:00:00Z`.
- **Synthetic data that triggers:** 7-day aggregates for three synthetic products, ~2,000 synthetic core operations each: `syn-clinic` 3 failures (0.15%), `syn-pharmacy` 24 failures (1.2%), `syn-lab` 6 failures (0.3%). `syn-pharmacy` `> 0.5%` with 2,000 ≥ 1,000 → `BREACHED`.
- **Who receives the internal test alert:** proposed role **S02 Risk Register Owner (to be appointed)**, copy to **Engineering lead (to be appointed)** and **Quality owner (to be appointed)**; destination = internal test sink only (`s02-test-sink.log`).
- **What changes (proposed simulated state):** `XR-07.status: OK → BREACHED`; synthetic release gate `quality_hold` set for `syn-pharmacy`; synthetic rollback checklist invoked; evidence record appended. No real product, dashboard, alert or release is touched.
- **How it clears:** recovery fixture `s02-07-recovery` — next 7-day synthetic window for `syn-pharmacy` with 2,000 operations and 4 failures (0.2% ≤ 0.5%, within 2× the cross-product median) and the synthetic `quality_hold` released by the simulated owner → `XR-07.status → RESOLVED`.
- **Safety assertions:** aggregates are synthetic counts only; no raw customer data; zero real outbound; insufficient operations → `INSUFFICIENT_DATA`; missing telemetry must not display 0% or a green dashboard.

---

### XR-08 — Medical/financial harm

| Field | Proposed content |
|---|---|
| **Accountable owner** | **TO BE APPOINTED.** Proposed role: Clinical Safety Officer with CFO/Finance (financial harm); supporting: Counsel/DPO, Engineering lead. |
| **Probability (estimate)** | MEDIUM — estimated 15–30% of any reportable harm incident in the first 12 months of real use; lower today while clinical AI is OFF and no live funds are processed. Analyst prior, uncalibrated. |
| **Impact (estimate)** | CRITICAL — patient injury, wrong-patient/wrong-result harm, financial loss to a patient or clinic, regulatory action and loss of trust; threatens existence. |
| **Leading signal** | `unresolved_incidents` = open high-severity safety/financial-harm incidents by severity and age, especially Sev-1 unresolved > 24 h; plus unexplained financial reconciliation differences (duplicate charges, ledger imbalance, lost payment). Incident examples: wrong-patient record attached, wrong medication/dose, amended report not reaching recipient, duplicate charge, refund after payout failure. **Data source (proposed):** incident register/triage system with severity and resolution time (not built; `OPS-01` `NOT_STARTED`); financial reconciliation is fixture-level only; no live funds; no incident channel exists → absence of reports is **not** zero harm. |
| **Signal state today** | DEFINITION MISSING at S02 level; NOT_INSTRUMENTED; **NO MEASUREMENT** — no incident register; not "0 incidents". |
| **Trigger threshold (proposed)** | Any Sev-1 incident unresolved > 24 h; **OR** any confirmed duplicate charge or unexplained ledger imbalance; **OR** ≥ 3 Sev-2 incidents in a rolling 30-day window. No incident channel/instrumentation → `NO MEASUREMENT` (no green claim; release/launch decisions must treat harm detection as absent). |
| **Prevention** | Existing (doc claims): clinical AI always OFF/launch-locked; human approval for clinical decisions; maker-checker patterns; double-entry journal in integer minor units with idempotency/outbox (Pay, fixture-level); payloads exclude card secrets; consent/audit controls; tenant isolation checks; mandatory identity checks; `FPD-R04`–`R07` gates. Proposed: incident severity policy with zero-tolerance escalation; mandatory independent review for corrective actions; reconciliation jobs scheduled and alerting; kill switches per clinical/financial surface; role-based access review; no real funds until Gate D/counsel clear. |
| **Detection** | Proposed: incident intake and triage register with severity, owner and age; scheduled reconciliation with independent expected values; audit-log anomaly alerts; complaint tagging; unresolved-incident weekly review; drill evidence labelled. |
| **Contingency** | Proposed: immediate feature kill switch/flags OFF; contain and preserve evidence; notify accountable clinical/counsel/DPO per approved policy (human decision — no real notification in drills); remediation and compensation decided by accountable owner; post-incident review; block release until independently verified. |
| **Residual exposure after controls (estimate)** | HIGH — clinical and financial flows remain; external gates (Gate D financial integrity, Gate F recovery, Gate G clinical/regulatory) are open; no incident register; clinical/legal review is human and pending. |
| **Validation test** | `VT-08` (proposed): synthetic Sev-1 incident unresolved > 24 h triggers breach; closing it with verified corrective action clears; missing incident data shows `NO_MEASUREMENT` (not zero); test asserts no real PHI, no real money, no real notification; reconciliation with an unexplained difference cannot pass. Not built, NOT RUN. |
| **Existing register linkage** | Strategic `R07` (privacy/legal/regulatory, `EXTERNAL-BLOCKED`), `R08` (clinical AI and medical responsibility), `R09` (downtime/data loss), `R10` (provider trust); rev23 `R4`, `R5`, `R6`, `R7`, `R8`, `R9`, `R15`; `FPD-R04`–`R07`; `FC-PAY-01`, `FC-REG-01`; S22 baseline. |
| **Manifest mapping** | `S02-R009`; `S02-R012`; `S02-R013`; drill `S02-R021`. |

**Synthetic threshold-breach drill `S02-DRILL-08` — status: NOT RUN** (specification only; no real paging; no real patient, no real funds, no real incident):
- **Suggested fixture (not created):** `platform/test/s02-risk/harm-incident.fixture.json`; seed `s02-08-20261217`; fixed clock `2027-01-10T08:00:00Z` detection, evaluated `2027-01-11T09:00:00Z` (25 h later).
- **Synthetic data that triggers:** synthetic incident `INC-SYN-FIN-001` — duplicate charge of hypothetical EGP 250 on synthetic invoice `syn-inv-0007` for synthetic tenant `syn-clinic-001` via the fake PSP adapter (no real PSP); severity Sev-1; detected `2027-01-10T08:00Z`; still unresolved at +25 h → `> 24 h` → `BREACHED`. Optional second synthetic case `INC-SYN-CLIN-001` — a synthetic result attached to the wrong synthetic patient `syn-pt-0003` (fictional data only) — same Sev-1 path.
- **Who receives the internal test alert:** proposed role **S02 Risk Register Owner (to be appointed)**, copy to **Clinical Safety Officer (to be appointed)** and **CFO/Finance lead (to be appointed)**; destination = internal test sink only (`s02-test-sink.log`). No real incident hotline, regulator, patient, clinician or pager is contacted.
- **What changes (proposed simulated state):** `XR-08.status: OK → BREACHED`; synthetic `safety_hold: false → true`; the affected synthetic feature flag recorded OFF; incident state `OPEN → ESCALATED` with owner label `role:s02-risk-owner (to be appointed)`; evidence record appended. No real feature flag, tenant, ledger or person is touched.
- **How it clears:** recovery fixture `s02-08-recovery` — synthetic incident marked `RESOLVED` with an independent reviewer verification record and a seeded 14-day clean synthetic window with no new Sev-1 incident; reconciliation difference = 0 re-checked → `XR-08.status → RESOLVED` and `safety_hold → false` only on simulated owner sign-off.
- **Safety assertions:** synthetic patient/tenant/invoice IDs only; no PHI; no real money or PSP; zero real outbound; absence of incident data must render `NO_MEASUREMENT`, never "0 incidents".

---

### XR-09 — Easy imitation

| Field | Proposed content |
|---|---|
| **Accountable owner** | **TO BE APPOINTED.** Proposed role: Founder/CEO with Growth/Partnerships lead; supporting: Product lead, Finance. |
| **Probability (estimate)** | MEDIUM–HIGH — estimated 40–60% over 12 months; analyst prior, uncalibrated. (No imitation risk row was found in prior registers; competitor analysis exists but is not a risk assessment.) |
| **Impact (estimate)** | HIGH — software capability is copyable; if growth depends on features alone, price competition compresses margin and the wedge loses pricing power. |
| **Leading signal** | `referral_completion_rate` = completed referrals ÷ referral invitations issued, per quarter — used as a proxy for trust/network pull that competitors cannot copy with code. A referral is completed when an invited/referred provider finishes onboarding, or a referred patient completes the referred step, within the declared window. Secondary: organic/referral share of new tenants; recorded win/loss against copied offerings; depth of workflow and migration data actually in use. **Data source (proposed):** consent-respecting referral funnel (not confirmed; `_docs/v5/CLINIC_VERTICAL_EXCELLENCE_REPORT.md:16` "referral completion not confirmed"); no tracking found. Must respect the S12 data-use matrix: no use of private business patient lists for acquisition or competitor recommendations. |
| **Signal state today** | DEFINITION MISSING; UNKNOWN / NOT_INSTRUMENTED; **UNKNOWN → NO MEASUREMENT**. |
| **Trigger threshold (proposed)** | `referral_completion_rate < 30%` for 2 consecutive quarters with ≥ 20 invitations issued per quarter. Below 20 invitations → `INSUFFICIENT_DATA`. |
| **Prevention** | Existing (doc claims): provider-first attribution and optional marketplace, no fee for provider-led direct bookings (strategic R10); multi-vertical workflow depth; tenant export and Migration Hub (switching cost built on real value, not lock-in); Arabic-first/localisation assets. Proposed: deepen the wedge's non-copyable assets — integrated daily workflow, migration/onboarding, audit and compliance readiness, provider relationships and reference customers; win/loss and competitor scan discipline; no feature arms race; honest claims; protect trust (no data misuse). |
| **Detection** | Proposed: referral funnel events (invite → accept → complete) with consented synthetic/pilot data only; quarterly competitor feature/price scan and recorded win/loss log; pipeline-loss reasons; review of organic/referral share. |
| **Contingency** | Proposed: sharpen the wedge and accelerate depth in Clinic + migration + local compliance; protect provider trust and fee transparency; adjust pricing/packaging only with founder approval; lean on relationships and service; do not respond with an unfocused feature race. |
| **Residual exposure after controls (estimate)** | HIGH — software features are inherently copyable; no proven moat exists yet; referral and win/loss data do not exist; retention/switching costs are unproven. |
| **Validation test** | `VT-09` (proposed): synthetic referral funnel triggers below floor; empty source → `NO_MEASUREMENT`; asserts only consented/synthetic identifiers and no private patient list; boundary at exactly 30% is not breached. Not built, NOT RUN. |
| **Existing register linkage** | No prior row on imitation/defensibility; adjacent rev23 `R3` (incumbent price response), `R18` (home-care operators undercut), strategic `R02`/`R10` (liquidity, provider trust); `_docs/v5/CURRENT_COMPETITOR_ANALYSIS.md` (not a risk register). |
| **Manifest mapping** | `S02-R010`; `S02-R012`; `S02-R013`; drill `S02-R022`. |

**Synthetic threshold-breach drill `S02-DRILL-09` — status: NOT RUN** (specification only; no real paging):
- **Suggested fixture (not created):** `platform/test/s02-risk/easy-imitation.fixture.json`; seed `s02-09-20261217`; fixed clock at two synthetic quarter-ends (`2027-03-31`, `2027-06-30`).
- **Synthetic data that triggers:** 40 synthetic referral invitations per quarter issued by 8 synthetic providers to other synthetic providers (`syn-provider-001`…); quarter 1: 8/40 completed (20%); quarter 2: 8/40 completed (20%) → both `< 30%` with n = 40 ≥ 20 → `BREACHED`. Synthetic consent flag true on each record; no real contact details, no patient lists.
- **Who receives the internal test alert:** proposed role **S02 Risk Register Owner (to be appointed)**, copy to **Founder/CEO (to be appointed)** and **Growth/Partnerships lead (to be appointed)**; destination = internal test sink only (`s02-test-sink.log`).
- **What changes (proposed simulated state):** `XR-09.status: OK → BREACHED`; synthetic `moat_review_required: false → true`; synthetic pricing-review flag raised; evidence record appended. No real referral message, invite, contact or pricing record is touched.
- **How it clears:** recovery fixture `s02-09-recovery` — next synthetic quarter with 40 invitations and 16 completions (40% ≥ 30%) plus a recorded win/loss review note → `XR-09.status → RESOLVED`.
- **Safety assertions:** synthetic/consented records only; no real contacts, no private patient lists; zero real outbound; empty funnel → `NO_MEASUREMENT`; boundary 30% not breached.

---

### XR-10 — Excessive agent dependence

| Field | Proposed content |
|---|---|
| **Accountable owner** | **TO BE APPOINTED.** Proposed role: Engineering Governance owner / CTO; supporting: Founder/CEO, Quality owner. |
| **Probability (estimate)** | HIGH — estimated 50–70% today; analyst prior, uncalibrated. |
| **Impact (estimate)** | HIGH — agent-built code without durable human accountability leads to silent regressions, unowned systems, slow incident response and a workforce that cannot maintain what was generated. |
| **Leading signal** | `change_failure_rate` = agent-authored deployed changes causing deploy failure, rollback, revert within 14 days, or a Sev-1/Sev-2 incident ÷ agent-authored changes deployed, rolling 14 days. Secondary: named-human-owner coverage for engines/paths touched by a release; human-approval rate of merges/deploys; agent-authored share of changes. **Data source (proposed):** CI/deploy records + pull-request/deploy audit + incident records + ownership map (not wired). Evidence today: `platform/kpi/baseline.ts` lists deployment lead time and regression rate as not measured; S26: all 50 engine `owner` fields are `NEEDS_HUMAN`, CODEOWNERS in 4 of 9 repos (all `@mshall`), no branch protection; only GitHub Actions is a verified runner and no scheduler exists (`CLOSURE32_STATE_SNAPSHOT`). |
| **Signal state today** | DEFINITION MISSING; NOT_INSTRUMENTED; **NO MEASUREMENT** — not 0% failure, not "all changes fine". |
| **Trigger threshold (proposed)** | `change_failure_rate > 10%` over 14 days with ≥ 20 deployed agent-authored changes; **OR** any change to a safety/financial/privileged path deployed without a named human approver; **OR** named-human-owner coverage `< 100%` for engines/paths touched by a release. Below 20 changes → `INSUFFICIENT_DATA`. |
| **Prevention** | Existing (doc claims): Deploy via GitHub Actions; maker-checker patterns; audit logs; feature flags; engine registry and contracts. Proposed: name a human owner per engine and critical schema (replace `NEEDS_HUMAN`); branch protection + enforced CODEOWNERS review; independent verification for every change; small reversible changes with rollback artifacts and release manifests; hand-written runbooks and architecture decision records; agents do not approve their own changes and have no unchecked privilege on safety/financial paths; human sign-off on merges/deploys; knowledge transfer/shadowing. |
| **Detection** | Proposed: change-failure metric computed from deploy/revert/incident records; ownership-coverage report (engines/paths with named owner); merge/deploy audit showing a named human approver; bus-factor / knowledge map; sample review of agent-authored PRs; missing data shown as `NO_MEASUREMENT`. |
| **Contingency** | Proposed: freeze agent-authored merges/deploys; revert; human takeover of the affected subsystem; re-run tests independently; pause delivery until an owner is assigned and the incident is resolved; escalate to founder; record corrective action. |
| **Residual exposure after controls (estimate)** | HIGH — single-human concentration and agent-heavy delivery persist; no branch protection; governance controls are proposed; ownership fields and change telemetry are missing. |
| **Validation test** | `VT-10` (proposed): synthetic change log triggers when change-failure rate exceeds threshold or a privileged change lacks a named human approver; a compliant fixture passes; missing data shows `NO_MEASUREMENT`; empty or named-owner-missing report fails release readiness; assert agent changes carry a distinct reviewer identity. Not built, NOT RUN. |
| **Existing register linkage** | Strategic `R11` (founder dependency / weak operational ownership; residual "Staffing not solved by code"); rev23 `R10` (key-person dependency); `FPD-R16` (historical pass reused as RC evidence); S26 baseline; `CLOSURE32_STATE_SNAPSHOT` (only GitHub Actions verified runner; no scheduler). |
| **Manifest mapping** | `S02-R011`; `S02-R012`; `S02-R013`; drill `S02-R023`. |

**Synthetic threshold-breach drill `S02-DRILL-10` — status: NOT RUN** (specification only; no real paging):
- **Suggested fixture (not created):** `platform/test/s02-risk/agent-dependence.fixture.json`; seed `s02-10-20261217`; fixed clock `2027-01-21T12:00:00Z`.
- **Synthetic data that triggers:** 40 synthetic agent-authored deployed changes over 14 days (`syn-chg-001`…`040`), each with synthetic reviewer id `syn-reviewer-001`; 6 recorded deploy failures/rollbacks/reverts = 15% `> 10%` with n = 40 ≥ 20 → `BREACHED`; plus 1 synthetic change to a `safety_path` recorded with `human_approver: null` → second independent trigger.
- **Who receives the internal test alert:** proposed role **S02 Risk Register Owner (to be appointed)**, copy to **Engineering Governance owner/CTO (to be appointed)** and **Quality owner (to be appointed)**; destination = internal test sink only (`s02-test-sink.log`).
- **What changes (proposed simulated state):** `XR-10.status: OK → BREACHED`; synthetic `agent_deploy_freeze: false → true`; synthetic merge queue paused; evidence record appended. No real repository, CI, deploy, flag or reviewer identity is touched.
- **How it clears:** recovery fixture `s02-10-recovery` — next 14-day synthetic window with 40 agent-authored changes, 2 failures/reverts (5% ≤ 10%), 100% carrying a named human approver and owner coverage complete, plus simulated governance-owner acknowledgement → `XR-10.status → RESOLVED` and `agent_deploy_freeze → false`.
- **Safety assertions:** synthetic change records only; no real commits, repos, reviewers or deploys; zero real outbound; missing telemetry → `NO_MEASUREMENT`; an agent-authored change must never self-approve.

---

## 6. Gap register

Every gap below is open at 17 Dec 2026 unless stated. "Owner role (to be appointed)" is a proposed assignment, not an appointment. None of these gaps is closed by this document; it only records them and proposes next actions.

| ID | Gap | Evidence (baseline) | Consequence for S02 | Proposed owner role (to be appointed) | Next action → closure criterion |
|---|---|---|---|---|---|
| `G-01` | **No accountable named owner for any risk.** All ten are `TO BE APPOINTED`. | This register; S02 baseline §4.2; S26 §3.1: all 50 engine `owner` fields `NEEDS_HUMAN`; CODEOWNERS only in 4 repos, all `@mshall`. | "Owned risks" (`S02-R001`) not met; no one accepts thresholds, owns triggers or can invoke contingency. | Founder/CEO; each risk owner | Founder appoints one named human per `XR-01`…`XR-10`; each accepts in a signed revision → ten named acceptances recorded. |
| `G-02` | **No baseline measurement for any of the ten leading signals; missing ≠ zero rule not enforced by a test.** | S02 baseline §3; S01 (no pilot, no usage/retention/revenue/margin data); `platform/kpi/baseline.ts` `notMeasured`; S23 revenue feed NOT_CONNECTED; S02 §4 here. | All values `NO MEASUREMENT`; thresholds cannot be calibrated; no risk can show "within threshold"; absent data could be misread as zero. | Product lead + Data/Engineering owner | Define and wire instrumentation per §4/§5; build `S02-MVZ-01` empty-source test; display `NO MEASUREMENT`, never 0 → each signal either has a dated measured value with source or is explicitly labelled unmeasured. |
| `G-03` | **No S02 alert route, rule, dashboard, subscriber or internal test sink.** | S02 baseline §2 R024; only Pay alerts exist (CloudWatch 8 OK); SNS topic 0 subscribers — "no one is paged yet"; no Prometheus on kx-test. | A breach cannot notify anyone; drill recipients are role labels only; risk of reusing a dormant topic that reaches no one or, worse, real subscribers later. | SRE/Platform owner + Founder | Confirm internal test-sink ownership in writing; build repo-local/CI JSONL sink; explicitly do not enable the dormant SNS topic for S02 → sink receives labelled test alert; zero real outbound asserted. |
| `G-04` | **No synthetic breach harness, fixture or threshold evaluator; all ten drills `NOT RUN`.** | S02 baseline §2 R014–R023, R025–R026 all MISSING; no breach simulation found; `platform/test/s02-risk/` suggested path does not exist. | No evidence of threshold detection, state change or clearing; `S02-R014`…`R023`, `R025`, `R026` cannot pass. | QA/Engineering owner | Build pure evaluator + register-state store (`OK`/`BREACHED`/`INSUFFICIENT_DATA`/`RESOLVED`); implement fixtures `S02-DRILL-01`…`10`; run seeded drills; record run IDs, receipts, transitions and clears → 10/10 drills executed with evidence and no real paging. |
| `G-05` | **Signal definitions missing for 9 of 10 signals; contribution margin only a draft definition.** | S02 baseline §3; `FINANCIAL_METRIC_DEFINITIONS.json` `FI.MARGIN.CONTRIBUTION` `BUILT_DRAFT`/`UNVERIFIED`; no S02 metric dictionary. | Teams would compute differently; no numerator/denominator/window/minimum sample; inconsistent reporting. | Product lead + Finance + Data owner | Write metric dictionary entries `S02-M-01`…`S02-M-10` (formula, source, window, min sample, privacy, missing-value rendering); ratify at owner review → dictionary merged and accepted. |
| `G-06` | **Contingency actions have no pre-authorized invoker and no wiring.** | This register's proposed gates (`expansion_gate`, `pricing_review`, `support_cost_review`, `retention_review`, `CUTOVER_HELD`, `quality_hold`, `safety_hold`, `agent_deploy_freeze`) are paper only; flags launch-locked; no S02 automation found. | "What changes" on a real breach depends on informal action; delay or no response. | Founder/CEO; each risk owner | For each risk, record the named decision-maker, the reversible control, who may invoke it and how; founder pre-authorizes → one-page response card per risk approved. |
| `G-07` | **No clearing/re-entry rule engine or evidence record.** | S02 baseline R026 MISSING; no clear-condition or synthetic-reset evidence found. | Alert could stick indefinitely or clear prematurely; no audit of why it cleared. | QA/Engineering owner | Implement hysteresis (2 consecutive passing windows, minimum sample), owner acknowledgement, `RESOLVED` evidence record → drill shows `OK → BREACHED → RESOLVED` and an empty/low-sample case never clears. |
| `G-08` | **Human-accountability prerequisites for agent-heavy delivery are unaddressed.** | S26: 50/50 engine owner `NEEDS_HUMAN`; CODEOWNERS in 4/9 repos only (all `@mshall`); no branch protection; only GitHub Actions verified runner; no scheduler. | `XR-10` cannot be mitigated; change accountability unknown; single-human concentration. | Engineering Governance owner/CTO | Assign named owner per engine/schema touched; enable enforced CODEOWNERS review and branch protection; record a named human approver per deploy → owner coverage 100%; every privileged change has a human approver. |
| `G-09` | **No incident register and no cross-product error / change-failure telemetry.** | `CLOSURE_REGISTER_V6.md:281` `OPS-01` `NOT_STARTED`; S02 baseline §3: unresolved incidents, cross-product error rates, change failure rate all MISSING; S26 governance findings. | `XR-07`, `XR-08`, `XR-10` are blind; patient/financial harm could occur without detection; no quality comparison across products. | Engineering lead + Clinical Safety Officer (to be appointed) | Stand up privacy-safe incident intake with severity/age; unified cross-product error metric; change-failure extraction from CI/deploy records → synthetic incident, error and change fixtures are detected and escalated. |
| `G-10` | **No referral or competitive-defensibility measurement.** | S02 baseline §3: referral completion `UNKNOWN`/not confirmed (`_docs/v5/CLINIC_VERTICAL_EXCELLENCE_REPORT.md:16`); no prior imitation risk row; competitor analysis only. | `XR-09` cannot be evaluated; moat assumptions unverified; risk of copying-driven price erosion unseen. | Growth/Partnerships lead + Founder/CEO | Define consent-respecting referral funnel within the S12 data-use matrix; set up quarterly competitor scan and win/loss log → signal measured; first win/loss review recorded. |
| `G-11` | **No pilot or real cohort; probability/impact priors are uncalibrated and thresholds are proposed goals only.** | S01 §5; pilot plan 12 Dec 2026: no pilot started, no organisation recruited; no usage/revenue; S02 §3.1 here. | All estimates are analyst priors; thresholds are not evidence-based; presenting them as observed would violate the prompt. | Founder/CEO + each risk owner | Keep `PROPOSED` labels; calibrate only after authorized pilot; record first real baseline with date, source and confidence → calibrated revision after real data exists. |
| `G-12` | **Register is unapproved and not reconciled with manifest or existing registers.** | This document `PROPOSED`; all `S02-R001`…`S02-R027` remain `NOT_STARTED`; existing registers (R01–R12, rev23, residuals) keep their own scope. | Draft could be cited as approved; duplicate risk tracking could drift; manifest lacks currentBehavior/evidence links. | Founder/CEO + delivery lead | Owner review + founder sign-off; update manifest `currentBehavior`/evidence only after independent verification → approved v1.0 with signature and manifest links; no row marked passed without evidence. |

---

## 7. Next actions

All actions are proposed. None has been executed by this deliverable. Roles are "to be appointed".

| # | Action | Proposed owner | Target (relative) | Exit criterion | Gaps addressed |
|---|---|---|---|---|---|
| `NA-01` | Founder appoints one named accountable owner for each of `XR-01`…`XR-10`; owner accepts in writing. | Founder/CEO | Before any other action (D0–D3) | Ten named acceptances in a register revision | G-01, G-06, G-12 |
| `NA-02` | Owner review: ratify or replace probability/impact priors and proposed thresholds; record rationale; approve register v0.1. | Each risk owner + Founder | D3–D7 | Signed approval with tracked changes | G-11, G-12 |
| `NA-03` | Write metric dictionary `S02-M-01`…`S02-M-10` (formula, numerator, denominator, window, source, minimum sample, privacy, missing-value rendering) and define compliance with the data-use matrix. | Product lead + Data owner + Finance | D1–D5 | Dictionary merged; empty-source test shows `NO_MEASUREMENT` | G-02, G-05 |
| `NA-04` | Build internal test sink + pure threshold evaluator + register-state store + ten synthetic fixtures; run seeded drills and record receipts/transitions/clears; assert zero real outbound. | QA/Engineering owner | D3–D10 | 10/10 drills `RUN` with evidence; no real paging | G-03, G-04, G-07 |
| `NA-05` | Wire instrumentation in priority order: (1) `XR-08`, `XR-07`, `XR-10` (harm/quality/governance), (2) `XR-03`, `XR-04` (money), (3) `XR-01`, `XR-02`, `XR-05`, `XR-06`, `XR-09` (coverage). | Engineering + Data owners | D5–D21 | Each signal has a dated value with source, or is explicitly `NO MEASUREMENT` | G-02, G-05, G-09, G-10 |
| `NA-06` | Pre-authorize contingency actions and named invokers per risk (freeze expansion, pricing review, support-cost review, retention workstream, migration cutover hold, cross-product quality hold, clinical/financial safety hold, agent deploy freeze). | Founder + each risk owner | D3–D7 | One-page response card per risk approved | G-06 |
| `NA-07` | Stand up privacy-safe incident intake and unified cross-product error/change-failure telemetry; link to the `OPS-01` workstream. | Engineering lead + Clinical Safety Officer (to be appointed) | D7–D21 | Synthetic harm/error/change fixtures detected and escalated | G-09 |
| `NA-08` | Reassess the register; revise estimates and thresholds only with recorded evidence; update manifest rows only after independent verification; publish approved v1.0. | Founder + risk owners + delivery lead | At reassessment date (§8) | Approved v1.0; manifest links verified | G-11, G-12 |

**Immediate (not waiting for the full programme):** appoint owners and approve the internal-test-sink / no-real-paging rule first, because almost every other gap is blocked on someone with authority to accept a risk and on a safe destination for a test alert. Do not turn on any flag, real pricing, pilot, notification, SNS subscriber or live migration to make a signal measurable.

---

## 8. Reassessment date and review cadence

- **Proposed first reassessment date: 2027-01-14** (28 days after this draft; Asia/Dubai). This date is proposed, not yet accepted by an owner.
- **Interim owner/threshold checkpoint: 2026-12-24** — confirm appointed owners, ratified thresholds and the internal test-sink decision.
- **Reassess earlier if any of the following happens:** an accountable owner is appointed and asks for it; a pilot or any real charging/payment/patient use is authorised; any signal is instrumented or crosses its proposed threshold; a breach drill is run for the first time; the register is approved or materially amended; or a material incident occurs.
- **At reassessment:** re-check every field and evidence state; revise probability/impact only with recorded new evidence; mark each threshold as still proposed or ratified; update the gap register; do not mark a manifest row passed without independent verification. Record the reassessment (who, when, what changed) in a dated revision of this document.

---

## 9. Traceability, sources inspected, change control

### 9.1 Manifest row traceability (no manifest result changed)

| Manifest row(s) | Requirement | Where addressed in this deliverable | Status after this deliverable |
|---|---|---|---|
| `S02-R001` | Ten owned risks with all nine fields | §2, §5 (summary matrices + `XR-01`…`XR-10`), §6 G-01 | Proposed register contains ten distinct risks with every field; **named owners absent → row remains `NOT_STARTED`** |
| `S02-R002`…`S02-R011` | One owned risk per prompt category (premature expansion … excessive agent dependence) | §5 `XR-01`…`XR-10` respectively | Proposed entries only; **`NOT_STARTED`** |
| `S02-R012` | Tie each risk to a measurable signal with named data source | §4 table; §5 each "Leading signal" and "Data source (proposed)" row | Signals defined and sourced as proposals; **no instrumentation → `NOT_STARTED`** |
| `S02-R013` | Distinguish missing measurement from zero | §3.2–§3.3; §4 (all `NO MEASUREMENT`); §6 G-02, G-05; future test `S02-MVZ-01` | Rule stated; **not yet enforced by a test → `NOT_STARTED`** |
| `S02-R014`…`S02-R023` | Simulate a breach of each threshold with synthetic data | §5 drill blocks `S02-DRILL-01`…`S02-DRILL-10` | Scenario specifications only; **all `NOT RUN` → `NOT_STARTED`** |
| `S02-R024` | Show who receives the internal test alert | §3.4; "Who receives the internal test alert" bullet in each drill | Role recipients and synthetic sink named as proposal; **no route wired → `NOT_STARTED`** |
| `S02-R025` | Show what changes when a threshold is breached | "What changes (proposed simulated state)" bullet in each drill | Proposed state changes only; **not wired or executed → `NOT_STARTED`** |
| `S02-R026` | Show how the simulated breach clears | "How it clears" bullet in each drill; §6 G-07 | Proposed clear conditions only; **not executed → `NOT_STARTED`** |
| `S02-R027` | No real paging | §2, §3.4, each drill's safety assertions, §6 G-03 | Design constraint stated; nothing sent; no S02 route exists; **not yet demonstrated by a run → `NOT_STARTED`** |

No file under `_docs/closure-32/manifest/`, `_docs/closure-32/CLOSURE32_MANIFEST.json` or any existing risk register was edited. This deliverable changes no manifest `result`, `currentBehavior` or evidence field.

### 9.2 Sources inspected (read-only, this worktree at `be685481`)

- `_docs/closure-32/KIORLY_CLOSURE_32_PROMPT.txt` — section 02 (lines 24–25) and adjacent context.
- `_docs/closure-32/discovery/S02_BASELINE_2026-12-17.md` — primary baseline; all "current state" statements trace to it.
- `_docs/closure-32/manifest/rows-01-04.json` — `S02-R001`…`S02-R027` titles, requirements and acceptance assertions.
- `_docs/risk-mitigation-2026-12-07/RISK_REGISTER.json`, `README.md` — strategic `R01`–`R12`, controls and residuals.
- `_docs/rev23/KX-15_Risk_Compliance_Framework.md` — risk register section (`R1`–`R18`), revisions.
- `_docs/world-class-2026-12-08/RESIDUAL_PRODUCT_RISK_REGISTER.md`, `_docs/final-product-depth-2026-12-08/RESIDUAL_PLATFORM_RISK_REGISTER.md`, `_docs/final-closure-2026-12-07/RESIDUAL_RISK_REGISTER.md` — adjacent residual risks.
- `_docs/world-class-2026-12-08/FINANCIAL_METRIC_DEFINITIONS.json` — `FI.MARGIN.CONTRIBUTION`.
- `_docs/payments/PAY_METRICS_AND_ALERTS.md`, `_docs/payments/PAY_FINAL_STATUS_REPORT.md` — alerting state (SNS 0 subscribers).
- `platform/kpi/baseline.ts` — `notMeasured` list.
- `_docs/v6-acceptance/CLOSURE_REGISTER_V6.md` — `OPS-01` `NOT_STARTED` (line 281).
- `_docs/closure-32/discovery/S01_PRODUCT_INVENTORY_2026-12-17.md`, `S23_PRICING_PLANS_BASELINE_2026-12-17.md`, `S26_ENGINEERING_GOVERNANCE_BASELINE_2026-12-17.md`, `S22_SECURITY_PRIVACY_RECOVERY_BASELINE_2026-12-17.md` — baseline facts cited inline.
- `_docs/closure-32/discovery/S02_BASELINE_2026-12-17.md` §0 lists the read-only clones and dated docs it inspected; those were not re-inspected by this worker and are cited only through the baseline.

### 9.3 Change control and what this deliverable did not do

- **Did:** authored this proposed register only (one new Markdown file).
- **Did not:** run any test; create a fixture or harness; emit a log line or alert; touch SNS, CloudWatch, email, SMS, push, pager or any notification destination; change a flag, deployment, database, ledger, tenant, manifest row, existing register or code file; call a hosted service, AWS account, GitHub API or database; read or use any real patient, customer or personal data; push, merge or open a PR.
- **Next controlled edit:** after `NA-01`/`NA-02`, a signed revision records appointed owners, ratified estimates/thresholds and approval. Until then, cite this document only as **PROPOSED**.

---

*End of S02 Existential Risk Register (PROPOSED) — 17 Dec 2026. Ten risks defined; zero owners appointed; zero signals measured; zero drills run; no real paging.*
