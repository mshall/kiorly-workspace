# Strategic reuse matrix: Control Center to Global Command, Decision Intelligence and Governance (Wave 0, 16 Dec 2026)

Scope: discovery and reuse only. No code was changed. No new app, engine or infrastructure is proposed; every slice below extends the Control Center in `kiorly-marketplace` (apps/api + apps/ops) or reuses an existing shared package. No runtime AI. Evidence labels: BUILT, FIXTURE_TESTED, LOCAL_VERIFIED, DEPLOYED_TEST, UNVERIFIED, BLOCKED. Nothing here is DEPLOYED_TEST or LOCAL_VERIFIED unless a run is cited; this wave ran no tests (read-only inspection of file contents on `origin/main`).

## 0. Sources inspected (tips on 16 Dec 2026)

| Repo | Tip read | Open PRs at read time |
|---|---|---|
| kiorly-marketplace (Control Center: apps/api, apps/ops, Docs/CONTROL_CENTER.md) | `efaa1395` | #301 (workspace-isolation matrix), #302 (single admin origin) |
| kiorly-account | `73d6c06` | none |
| kiorly-contracts | `23d9d5d` (1.89.1; `events/index.json` lists 224 events) | none |
| kiorly-clinic | `bae481a2` | none |
| kiorly-workspace (engines in `platform/engines`, commerce kernel, docs) | `e3a9c83d` | #215 (docs only) |
| `@kiorly/engines` as vendored by marketplace | 0.26.0 (`apps/api/package.json`); its `dist/index.d.ts` exports fiTwin, fiTwinMulti, fiMetrics, fiActionCenter, fiCommandCenter, exceptionCenter, processMining, selfHealing, slo, benchmark, customerHealth, executiveBriefing, financialClose, automationValue | n/a |
| `@kiorly/commerce-kernel` | 0.1.4 (`kiorly-commerce-kernel/package.json`); marketplace does NOT depend on it | n/a |

Note: `_docs/PLATFORM_MAP.md` and `_docs/LLM_HANDOFF.md` were read. `Docs/CONTROL_CENTER.md` in marketplace still says Clinic recognized MRR is out of process; the code has since added a signed Clinic projection (see section 3, metric MRR). Where a doc and code disagree, code wins.

Key finding that shapes every row: marketplace imports from `@kiorly/engines` only `fiRoi` among the decision-intelligence engines (`apps/api/src/provider-success/provider-value.ts`, UNVERIFIED beyond grep). The Clinic is the only product that adopts the Business Action Center, command center and twin (`apps/api/src/financial-intelligence/command-center.service.ts` in kiorly-clinic, BUILT). The Control Center has its own parallel, simpler implementations of queues, approvals and simulation. Reuse therefore means wiring the already-vendored engines to Control Center sources, not building new engines.

## 1. Classification summary

| # | Capability | Class | Priority |
|---|---|---|---|
| 1 | Strategic Decision Center and scenario planning | EXISTING_REQUIRES_EXTENSION | P2 |
| 2 | Unit economics and profitability | PARTIALLY_IMPLEMENTED | P1 |
| 3 | Customer Revenue Intelligence in Provider 360 | EXISTING_REQUIRES_EXTENSION | P1 |
| 4 | Decision lifecycle and impact tracking | EXISTING_REQUIRES_EXTENSION | P2 |
| 5 | Global Market Launch Center | EXISTING_REQUIRES_EXTENSION | P2 |
| 6 | Process intelligence from existing events | EXISTING_REQUIRES_EXTENSION | P2 |
| 7 | Executive Action Center and exception management | EXISTING_REQUIRES_EXTENSION | P1 |
| 8 | FinOps and cloud cost sources | BLOCKED_EXTERNAL | P1 |
| 9 | Policy simulation and governed change management | EXISTING_REQUIRES_EXTENSION | P1 |
| 10 | Operational continuity | PARTIALLY_IMPLEMENTED | P1 |
| 11 | Strategic planning, KPI targets, budgets | MISSING | P2 |
| 12 | Enterprise governance registry | PARTIALLY_IMPLEMENTED | P2 |

Counts: EXISTING_COMPLETE 0, EXISTING_REQUIRES_QUALIFICATION 0, EXISTING_REQUIRES_EXTENSION 7, PARTIALLY_IMPLEMENTED 3, MISSING 1, BLOCKED_EXTERNAL 1, NOT_APPLICABLE 0. No capability is EXISTING_COMPLETE: none has hosted evidence (all Control Center features are BUILT / FIXTURE_TESTED with flags OFF, per `Docs/CONTROL_CENTER.md`; hosted PASS count is 0 per `_docs/LLM_HANDOFF.md` section 7).

Common to every row: incremental infrastructure cost is none (same API, same database via additive migrations, same ops SPA, flags default OFF). Common tests: unit spec per pure module, an integration spec in `apps/api/test/` per route group (flag OFF default, authorized vs denied, workspace and market scope, audit written), nav-audit entry in ops, EN and AR copy. Common security gaps to close in every slice: route must be added to the administrative operation inventory (`apps/api/src/ops/admin-operation-inventory.ts`, enforced by FINAL-015 fitness) and classified (`apps/api/src/auth/admin-route-classification.ts`, touched by PR #301); finance-sensitive reads need a finance scope (`apps/api/src/auth/finance-scopes.ts`); no PHI in any payload.

## 2. Capability rows

### 2.1 Strategic Decision Center and scenario planning: EXISTING_REQUIRES_EXTENSION, P2
- Authoritative data source: plan prices (`PlanPrice` via product plan APIs), commission policy (`apps/api/src/commissions/commission-math-public`), booking and order volume (`BookingIntent`), product billing reads (section 2.2).
- Reusable components (BUILT, FIXTURE_TESTED): `apps/api/src/ops/control-center-commercial-sim.ts` (pure, returns `mode: SIMULATED`, integer minor units, SaaS plus marketplace lanes, spec `control-center-commercial-sim.unit.spec.ts`); route `POST ...control-center/commercial-simulate` and ops page `apps/ops/src/pages/ControlCenterCommercialPage.tsx`; the engines twin `platform/engines/fi-twin.ts` (what-if over a supplied baseline, UNSUPPORTED when a driver is missing) and `fi-twin-multi.ts` (LOW/BASE/HIGH scenarios, cumulative margin, payback period), tests `platform/test/fi-twin-briefing.test.ts`, `fi-twin-multi.test.ts`. Clinic already uses `fiTwin` (kiorly-clinic `command-center.service.ts`).
- Gaps. Functional: scenarios are not saved, versioned, compared or linked to a decision; the marketplace simulator has no cost side (so no margin). Integration: the marketplace does not call the vendored twin; baseline is typed input, not read from authoritative sources. Security: simulate route must stay read-only (no write path) and scope baselines by market. Data quality: baseline values must carry provenance (measured, estimated, unavailable) as in `executive-dashboard.ts`.
- Required tests: baseline provenance propagates; UNSUPPORTED when a driver is unavailable; freeze invariant (inputs unchanged, no Prisma write); currency never mixed.
- Smallest first slice: read-only "baseline from executive aggregates" endpoint that fills the existing simulator input from FIXTURE-labelled authoritative values, plus LOW/BASE/HIGH via `fiTwinMulti`, no persistence.

### 2.2 Unit economics and profitability: PARTIALLY_IMPLEMENTED, P1
- Authoritative sources: marketplace money = Pay `LedgerEntry`, `GrowthRevenueFact`, `CommissionClaim`, `BookingIntent.feeMinor` (`apps/api/src/ops/executive-dashboard.service.ts`); Business SaaS = product billing via signed partner reads (`product-billing-projection.client.ts`, `partner-read-contracts.ts`, `executive-authoritative-billing.ts`, CLOSE-017/018, BUILT / FIXTURE_TESTED); Clinic recognized SaaS = kiorly-clinic `apps/api/src/marketplace/billing-projection.core.ts` and `billing-projection.controller.ts`; growth spend = `GrowthSpendEntry` (manual or adapter rows, maker-checked status) in `apps/api/prisma/schema.prisma`; costs = no authoritative platform cost source (see 2.8).
- Reusable: `platform/engines/fi-metrics.ts` (FI.MARGIN.GROSS, FI.MARGIN.CONTRIBUTION, FI.PROFIT.NET, one currency per computation, UNSUPPORTED never zero); `business-metrics.ts`; `fi-roi.ts` (verified-only ROI); executive KPI catalogue in `executive-dashboard.ts` (formula, SoT, currency, period, TZ, limitations); formula document and synthetic fixture `_docs/risk-mitigation-2026-12-07/UNIT_ECONOMICS_AND_FINOPS.md` and `unit-economics-fixture.json` (+ `unit-economics-fixture.node.test.ts`, FIXTURE_TESTED); growth cohorts and LTV `apps/api/src/growth/cohorts/*`, channel CAC `growth/analytics/channel-performance.service.ts`.
- Gaps. Functional: executive KPIs `financial.marginPct`, `financial.arpcMinor`, `customer.cacMinor`, `customer.ltvMinor`, `orgs.paying` are UNAVAILABLE by design today (`Docs/CONTROL_CENTER.md` FIN-02 matrix); no cost ledger for hosting, comms, PSP fees or support. Integration: Pharmacy, Lab, Dental, Radiology billing doors depend on each product exposing the signed read (Dental and Radiology SaaS SoT "not discovered" in `Docs/BILLING_READ_CONTRACTS.md` at the time of writing, UNVERIFIED now). Security: finance scope isolation (`finance-scopes.ts`) must apply; Global-only. Data quality: three CAC definitions and several MRR definitions in circulation (section 3).
- Required tests: reconcile fixture (expected contribution EGP 26,500 reproduced by the Control Center code, not only the doc test); mixed currency yields UNAVAILABLE; paid rows without amounts make a vertical unavailable (existing behaviour in `partner-read-contracts.ts`); k-anonymity floor for cohort cells.
- Smallest first slice: "contribution view" that combines already measured revenue lines (commission net, ledger fees, authoritative MRR) with manually entered, maker-checked cost lines (reuse the `GrowthSpendEntry` pattern; no new ledger), labelled `estimated` and per currency.

### 2.3 Customer Revenue Intelligence inside Provider 360: EXISTING_REQUIRES_EXTENSION, P1
- Authoritative sources: per-organization subscription rows from signed product reads (`BillingSubscriptionProjection`: `contractedRecurringMinor`, `subscriptionStatus`, interval, currency), `CommissionClaim`, `GrowthRevenueFact` by provider, `CustomerSuccessAccount` renewal dates (CS-recorded), Pay ledger `SAAS:*` accounts.
- Reusable: `apps/api/src/ops/control-center-provider-360.ts` and `.service.ts` / `.controller.ts` (subscription status mapping from billing input, independent status dimensions, tuple scope), `renewal-retention-contracts.ts`, `control-center-customer-success.ts`, ops `ControlCenterProvider360Page.tsx` and `ControlCenterRenewalsPage.tsx`, flag `CONTROL_CENTER_PROVIDER_360_ENABLED`. Tests: `control-center-provider-360.int.spec.ts`, provider 360 unit spec.
- Gaps. Functional: Provider 360 shows subscription STATUS only; grep of `control-center-provider-360.ts` finds no revenue, MRR, commission or margin fields. Integration: per-org billing rows exist in the contract but the Provider 360 service passes only status. Security: revenue per organization is finance-sensitive: needs `BUSINESS_FINANCE` scope check on the revenue block, not just Provider 360 scope; masked for roles without it. Data quality: UNAVAILABLE with reason when a vertical door is missing, never zero; marketplace commission and SaaS MRR never summed (double-count rule in `Docs/CONTROL_CENTER.md`).
- Required tests: seat with Provider 360 but without finance scope gets no revenue block; two organizations with the same name never share revenue; currency per row; assignment tuple isolation (pattern `control-center-customer-success-tuple-isolation.int.spec.ts`).
- Smallest first slice: add an optional `revenue` block to the Provider 360 org detail response carrying contractedRecurringMinor, currency, status, interval and renewal date from the existing billing read, behind a new env switch default OFF and the finance scope.

### 2.4 Decision lifecycle and impact tracking: EXISTING_REQUIRES_EXTENSION, P2
- Authoritative source: approvals already live in their domain tables (flag change requests, plan price proposals, SEO versions, campaign approvals, partner onboarding, JIT grants) and `ControlCenterGovernedAction` (`prisma/schema.prisma`, PENDING_APPROVAL to APPLIED / HANDED_OFF with content hash).
- Reusable: `apps/api/src/ops/control-center-approvals.ts` (actionable inbox, no second approval store), `enterprise-ops/governed-action.ts` (maker-checker, risk levels), engines `fi-action-center.ts` (DETECTED to VERIFIED with a measurement; realized value only on a VERIFIED item) and `fi-roi.ts`, `maker-checker.ts`. Tests: `control-center-approvals.unit.spec.ts`, `platform/test/fi-action-center.test.ts`, `fi-roi.test.ts`.
- Gaps. Functional: no decision record that links a proposed change, its approval, the expected impact, the observed impact after N days and the verdict. Integration: the Control Center does not use `fiActionCenter` and `fiActionStore`; its approvals are point-in-time. Security: impact measurements must come from authoritative sources, not typed input. Data quality: attribution window and baseline must be stated or the item cannot reach VERIFIED.
- Required tests: state machine transitions; maker cannot verify own item; VERIFIED requires a measurement with sources; value never summed across currencies.
- Smallest first slice: a `decision_ref` link on `ControlCenterGovernedAction` (additive column) plus a read-only "decided, awaiting measurement" list; measurement entry reuses `fiActionCenter` states.

### 2.5 Global Market Launch Center: EXISTING_REQUIRES_EXTENSION, P2
- Authoritative sources: Clinic owns the Market table (`apps/api/src/kiorly-markets/kiorly-markets.service.ts` is a role-gated audited proxy); launch gate flag `market.<cc>.live`; market registry `apps/api/src/market/market-registry.ts` (EG, SA, AE profiles, currency, time zone, quiet hours, regulation facts); country policy engine `platform/engines/country-policy.ts` with fixtures and `platform/test/country-pack-conformance.node.test.ts`.
- Reusable: controller `kiorly-markets.controller.ts` (launch, pause, disable, enable, change requests with approve and reject), ops `KiorlyMarketsPage.tsx`, Control Center market ABAC (`GET ...control-center/markets`, `CONTROL_CENTER_MARKETS`), onboarding KPIs `apps/api/src/onboarding-kpis`.
- Gaps. Functional: no per-market readiness checklist (legal text, price catalogue, providers live, payments mode, channels, support coverage) and no readiness percentage computed from sources. Integration: Saudi and UAE are scaffolds; Egypt catalogue prices for Dental, Pharmacy, Lab, Radiology are BLOCKED_FOUNDER (`_docs/v5-closure/OPS_EVIDENCE.md` section 5). Security: market launch is already `super_admin` only with change requests; a readiness view must not itself launch. Data quality: readiness items without a source are UNKNOWN, never ticked.
- Required tests: readiness item sources per market; EG default does not imply authorization for another market (pattern in `control-center-commercial-scope.ts`); counsel-gated items remain BLOCKED.
- Smallest first slice: read-only readiness endpoint per market assembled from the existing registry, flag state, plan price presence and provider counts, each item with source and state.

### 2.6 Process intelligence from existing events: EXISTING_REQUIRES_EXTENSION, P2
- Authoritative sources: the outbox and webhook receipts (`WebhookReceipt`, outbox module in `apps/api/src/outbox`), `AuditLog`, event registries `platform/traceability/event-producer-registry.json` and `event-consumer-registry.json`, 224 contract events (`kiorly-contracts` `events/index.json` at `23d9d5d` 1.89.1, 16 Dec 2026 read; the 17 Dec 2026 S26 baseline re-read `6217418d` 1.91.0 and also counts 224), onboarding application task records (`ProviderApplication.record`), `BookingIntent` state timestamps.
- Reusable: `platform/engines/process-mining.ts` (privacy by construction: events with user, keystroke or location fields are rejected; roles only) exported in the vendored engines 0.26.0; tests match in `platform/test/v51-automation-governance.test.ts` (grep match only, UNVERIFIED that it covers `acceptEvents` end to end); `self-healing.ts`.
- Gaps. Functional: no adapter turning outbox, audit or onboarding rows into `ProcessEvent`; no UI. Integration: no product consumes the engine (grep of marketplace src finds none; the Clinic adapter list does not include it). Security: only role, never user id, and no payload content; PHI forbidden. Data quality: event coverage is incomplete — registered events with no emission site: 41 at the 17 Dec 2026 S26 baseline read of the 224-event index; the handoff's 1–5 Dec figure was 17 (`_docs/LLM_HANDOFF.md` section 6) — so any map must show coverage.
- Required tests: forbidden-field rejection; case id derivation stable; coverage disclosure; no payload fields in output.
- Smallest first slice: onboarding funnel path map built from `ProviderApplication` task history only (single source, already scoped), via `acceptEvents`.

### 2.7 Executive Action Center and exception management: EXISTING_REQUIRES_EXTENSION, P1
- Authoritative sources: domain queues (partners, leads, flags, outbox, safety, lab holds, support, resolution, identity) plus support tickets, CS tasks, incidents, compliance items, JIT pending.
- Reusable: `apps/api/src/ops/ops-queue-board.ts` (9 queues, SLA from domain stamps only, NO_SLA otherwise), `control-center-approvals.ts`, `control-center-support-sla.ts`, `enterprise-ops/support-ops.ts`, engines `exception-center.ts` (one taxonomy, routing, de-dup that cannot suppress critical, role-limited visibility) and `executive-briefing.ts` (unresolved issues always listed). Marketplace controllers: `ops-queue-board.controller.ts`, `enterprise-ops.controller.ts`. Tests: `ops-queue-board` unit spec, `platform/test/v51-backoffice.test.ts` and `cx-and-briefing.test.ts` (grep match).
- Gaps. Functional: board counts queues but items are not ranked by impact and have no cross-queue owner or due state; exception taxonomy is not applied. Integration: `exceptionCenter` is vendored but unused in marketplace. Security: row-level visibility per workspace and tuple scope must be preserved (a queue is shown only to a principal who could open its domain route). Data quality: no invented SLA.
- Required tests: de-dup never hides a critical item; role-limited visibility; owner and due only where the domain records them.
- Smallest first slice: map existing queue items to `exceptionCenter` kinds and severities in a pure adapter and show a top-N list on the existing `ControlCenterQueuesPage.tsx`; no new storage.

### 2.8 FinOps and cloud cost sources: BLOCKED_EXTERNAL, P1
- What exists (evidence): tofu module `infra/tofu/modules/budget_alarm/aws/main.tf` (AWS monthly budget with actual and forecast notifications). **C3 correction (17 Dec 2026, S20 baseline §0.4 C3):** the 16 Dec wording "no env references it ... so not applied" is stale on the reference side — `infra/tofu/modules/stack/main.tf:427-445` instantiates `module "budget_alarm_aws"` when `local.is_aws && length(var.alert_emails) > 0`, and `infra/tofu/envs/test/terraform.tfvars:64-65` sets `alert_emails = ["admin@kiorex.com"]` and `monthly_budget_usd = 60`; so the module is **OBSERVED-CONFIG referenced** for test. Whether the live budget/alarms were applied and show data is **UNKNOWN** (not checked here; `EnvTag` cost-allocation activation is still founder-gated). Plan document `_docs/environments/KX_TEST_COST_RIGHTSIZING_PLAN.md` (manual findings 30 Nov 2026, headed PLAN ONLY; for the later conflicting Clinic Step A record see its 17 Dec 2026 status note); formula doc status "Live FinOps dashboard PARTIAL / OFF; Budget alerts live MISSING (do not provision)" in `UNIT_ECONOMICS_AND_FINOPS.md`; `platform/engines/automation-finops.ts` (cost reservation for automation costs only, not cloud billing); manual spend table `GrowthSpendEntry`.
- What does not exist: no code reads AWS Cost Explorer, CUR or Huawei billing (grep of marketplace, clinic, infra and scripts finds none). Automated cost ingestion needs a founder-authorized read-only billing role per cloud; I did not use any cloud access.
- Gaps. Functional: no cost lines by service, environment or product. Integration: BLOCKED_EXTERNAL for API ingestion (credentials, billing-read role, Huawei account). Security: read-only role, secret by reference, never in code. Data quality: allocation of shared cost across products needs a stated rule (tags `EnvTag` exist in the budget module).
- Required tests: parser fixtures for a console CSV export; allocation rule unit tests; unavailable when no import.
- Smallest first slice (no cloud access needed): manual or CSV import of monthly cost lines per cloud, service and product, maker-checked, stored in an additive table following the `GrowthSpendEntry` pattern, shown beside contribution (2.2). Automated ingestion stays BLOCKED_EXTERNAL until the founder grants read-only billing access.

### 2.9 Policy simulation and governed change management: EXISTING_REQUIRES_EXTENSION, P1
- Authoritative sources: commission policy and rates (`apps/api/src/commissions`), plan price proposals (`admin/kiorly-plans/proposals`), flags and change requests (`apps/api/src/control-plane`), Control Center policy (`apps/api/src/policy`), config governance (`enterprise-ops/config-governance.ts`, handoff-only for env switches).
- Reusable: commercial simulate (2.1), `governed-action.ts` maker-checker with content hash, `control-center-approvals.ts` decide bindings, flag catalogue ownership (`internal-roles.ts`), activity policy versioning (`activity-policy.ts`, defaults PROPOSED_DEFAULT), engines `policy.ts` and `config-store.ts`. Tests: governed-action specs, flag-console spec, `control-center-commercial-sim.unit.spec.ts`.
- Gaps. Functional: simulation covers price and commission only; no "what changes if this flag, threshold or policy version is approved" preview, and no link from a proposal to its simulation result. Integration: approval inbox and simulator are separate. Security: simulation must never write; approval must reference the simulated hash. Data quality: simulation inputs frozen and recorded with the proposal.
- Required tests: proposal stores simulation digest; changed inputs invalidate the digest; self-approval refused.
- Smallest first slice: attach the existing commercial-simulate output (digest plus mode SIMULATED) as read-only evidence on a plan price proposal in the approvals inbox row.

### 2.10 Operational continuity: PARTIALLY_IMPLEMENTED, P1
- Authoritative sources: `ControlCenterIncident` (severity, timeline, follow-ups, postmortem ref), platform health snapshot (`enterprise-ops/platform-health-ops.ts`, outbox counts, open incidents), `GET /health/ready`, Integrations Center readiness, restore drill scripts `platform/ops/kxtest-restore-drill.sh`, `product-restore-drill.sh`, `rollback-drill.sh`, `kxtest-smoke.sh`, load results `platform/ops/results/*.json`, Pay DR evidence `_docs/payments/PAY_DR_DRILL_2026-12-04.md` and `PAY_DR_RUNBOOK.md`, Clinic backup lambda `infra/lambda/db-backup/index.mjs` and `scripts/backup-restore-drill.sh` (kiorly-clinic), `_docs/v5-closure/OPS_EVIDENCE.md`.
- Reusable: ops `/control-center/health`, incident routes in `enterprise-ops.controller.ts`, engines `slo.ts` (burn-rate alerts, pure), `self-healing.ts`, `quality-monitor.ts`, `erx-slo.ts`.
- Gaps. Functional: incident and health views exist but no RTO and RPO record, no backup recency per product, no drill register, no SLO status; health "stress" is a fixed threshold. Integration: `slo.ts` is not wired to any source. Security: evidence must not expose hosts or secrets. Data quality: restoration is UNVERIFIED and BLOCKED for the hosted run (`OPS_EVIDENCE.md` section 10: no restore-drill workflow; a Frankfurt drill needs founder authorization); only the 4 Dec Pay drill (RTO 37 s, RPO 2 min on that snapshot) and 9 Dec local dump and restore are evidenced.
- Required tests: continuity register entry requires evidence reference and date; stale evidence (older than policy) shows STALE not OK (pattern in `quality-monitor.ts`); missing evidence is never compliance.
- Smallest first slice: read-only "continuity evidence register" listing each product's last backup, last restore drill, RTO and RPO with source file or run id, state UNVERIFIED when none, built on `quality-monitor` rules and existing compliance items.

### 2.11 Strategic planning, KPI targets, budgets: MISSING, P2
- Evidence of absence: no Prisma model for targets, objectives or budgets in marketplace `prisma/schema.prisma` (only growth campaign and reward budgets: `GrowthCampaignBudgetDaily`, `RewardIssuanceBudget`, which are campaign controls, not enterprise targets); no engine for targets.
- Reusable foundations: KPI catalogue with provenance (`executive-dashboard.ts`), reporting center (`control-center-reporting.ts`, saved and scheduled reports), config store pattern (`platform/engines/config-store.ts`), versioned policy with maker-checker (`activity-policy.ts`), governed actions.
- Gaps: everything. Data quality: a target needs a metric key from the governed catalogue (section 3), a grain, a period and a currency; a target without a catalogued metric is refused.
- Required tests: target must reference a catalogue key; versioned append-only; attainment returns UNAVAILABLE when the metric is unavailable.
- Smallest first slice: additive `ControlCenterKpiTarget` table (metric key, scope, period, currency, value, version, maker, checker) and attainment next to executive KPI cards. Blocked on the catalogue in section 3 being approved by the founder.

### 2.12 Enterprise governance registry: PARTIALLY_IMPLEMENTED, P2
- Authoritative sources: `ControlCenterComplianceItem` (obligation, exception, control test, attestation with owner, due date, evidence), `ControlCenterAccessReviewCampaign` and items, flag ownership (`internal-roles.ts`), config owners (`enterprise-ops/config-governance.ts` `CONFIG_OWNERS`), holders `_docs/control-center/HOLDERS.md`, risk register `_docs/risk-mitigation-2026-12-07/RISK_REGISTER.json` (12 risks, static file dated 7 Dec), founder decisions `_docs/founder-approvals/DECISIONS.json`, ADRs `_docs/adr`, `platform/traceability/*.json`.
- Reusable: ops `/control-center/compliance`, audit center, `compliance-ops.ts`.
- Gaps. Functional: the risk register, policy ownership and decision records are files, not queryable Control Center objects; no ownership map joining flags, policies, risks and controls. Integration: none read the files. Security: registry content about security findings must stay out of public repos (rule: security findings stay private; workspace and clinic repos are public). Data quality: risk likelihoods in the file are labelled estimates and must stay labelled.
- Required tests: every registry row has an owner and review date; stale review shown as STALE; no PHI-shaped notes (existing `refusePhiShapedNote`).
- Smallest first slice: read-only ownership view that joins existing sources (flag owners, config owners, compliance items) with an owner and last-reviewed column; no new store.

## 3. Metric governance catalogue proposal

Principles: one key per meaning; integer minor units; one currency per value (never converted silently); `revenueKind` always stated (`contracted_authoritative`, `contracted_estimated`, `recognized`, `cash`, `unavailable`); UNAVAILABLE with a reason, never zero; period timezone Africa/Cairo for Egypt; cohort cells below 10 suppressed. Founder approval is needed before any proposed default is treated as policy. All defaults are PROPOSED_DEFAULT.

### 3.1 Differing definitions found

| Metric | Definition A | Definition B | Definition C |
|---|---|---|---|
| MRR | Estimated: org count times active catalogue price, Pharmacy and Lab only, `apps/api/src/ops/executive-billing-projection.ts`, labelled `contracted_estimated` | Authoritative: sum of contracted recurring minor per paid row from signed product reads, `partner-read-contracts.ts` (assemble) and `executive-authoritative-billing.ts` (CLOSE-018) | Clinic PA-05: sum of `planPrice.amount` with annual divided by 12, major units as floats, statuses ACTIVE, PAST_DUE, GRACE, READ_ONLY (`PAID_STATUSES`), kiorly-clinic `apps/api/src/admin/platform-growth.service.ts` |
| MRR (more) | Unit economics doc: sum of paid-org monthly recurring, one-time setup excluded (`UNIT_ECONOMICS_AND_FINOPS.md`) | Commercial simulator: recognized MRR with trial days prorated on a 30-day month (`control-center-commercial-sim.ts`) | Clinic projection core: paid statuses ACTIVE, PAST_DUE, GRACE, READ_ONLY (`billing-projection.core.ts`) |
| ARR | 12 times MRR (executive, `partner-read-contracts.ts`) | KX-13 "ARR M36" in USD derived from total monthly revenue including marketplace fees (`_docs/rev23/KX-13_Financial_Model_Unit_Economics.md`) | none |
| CAC | Patient blended CAC: (spend + reward cost) over attended new patients, hidden below k = 10 or spend floor EGP 500 (`growth/analytics/channel-performance.service.ts`, KX-32) | Provider CAC: EGP 12,500 assumption (KX-13) | Sample CAC: sales time cost + paid acquisition + onboarding minutes times loaded rate (`UNIT_ECONOMICS_AND_FINOPS.md`) |
| LTV | Patient fee LTV: first-visit fee net of disputes, 12 months, group estimate with bootstrap interval (`growth/cohorts/ltv-policy.ts`, `ltv.model.ts`) | Provider LTV with 2 percent churn, EGP 115,498 (KX-13) | none |
| Payback | CAC divided by monthly contribution, requires contribution above zero (`UNIT_ECONOMICS_AND_FINOPS.md`) | CAC payback 5.4 months in KX-13 | First period where cumulative margin reaches investment (`platform/engines/fi-twin-multi.ts`); LTV policy "payback against blended CAC" (`ltv-policy.ts`) |
| Margin | Gross, contribution, net operating result from provider facts (`fi-metrics.ts`, management basis, not statutory) | Executive `financial.marginPct` UNAVAILABLE | Contribution = realized revenue minus variable cost (formula doc) |
| Active organizations | `orgs.partnerLive` (PartnerConnection LIVE) and `orgs.identityActive` (not MERGED or CLOSED) in the executive catalogue | Adoption milestones and `ACTIVE` bucket by days since activity (`ops/activity-policy.ts`, defaults PROPOSED_DEFAULT) | Clinic activation funnel (PA-05) and `orgs.paying` UNAVAILABLE |

### 3.2 Proposed single catalogue

| Key | Definition | Grain | Source of truth | Currency | Window |
|---|---|---|---|---|---|
| `saas.mrr.contracted` | Sum over paid subscription rows of monthly-equivalent contracted recurring amount (annual divided by 12, half-up integer). Excludes trials, one-time fees, usage, tax, seat overage and add-ons unless contracted. Paid statuses: ACTIVE, PAST_DUE, GRACE, READ_ONLY (decision needed: whether PAST_DUE, GRACE and READ_ONLY count as contracted; founder to confirm) | organization x product x currency | signed product billing reads (CLOSE-017) | minor units, per currency, no conversion | point-in-time snapshot at period end, labelled as-of |
| `saas.mrr.estimated` | catalogue price times org count, always labelled estimated; never shown as MRR without the label | product x edition | product plans overview | per currency | snapshot |
| `saas.mrr.recognized` | accrual-recognized subscription revenue per month (trial days prorated) | organization x month | product billing recognition | per currency | calendar month, Africa/Cairo |
| `saas.arr.contracted` | 12 times `saas.mrr.contracted`; the name ARR is reserved for this | as MRR | derived | per currency | snapshot |
| `rev.run_rate.annualized` | annualized total platform revenue including marketplace fees; replaces the KX-13 use of "ARR" | platform | KX-13 model, labelled model-based | USD or per currency stated | modelled period |
| `cac.patient.blended` | (approved acquisition spend + marketing-funded reward cost) divided by attended new patients | market x channel x month | growth analytics | market currency | month; hidden below k = 10 or EGP 500 spend floor |
| `cac.provider` | (sales time cost + paid acquisition + onboarding minutes times loaded rate) divided by newly paying organizations | market x vertical x month | spend entries plus manual time inputs; UNAVAILABLE without inputs | per currency | month |
| `ltv.patient.fee` | cohort estimate of marketplace revenue per attended new patient, 12-month horizon, with interval and n | acquisition cohort | growth cohorts | market currency | cohort month; k = 10 |
| `ltv.provider` | gross-margin contribution per paying organization divided by monthly churn rate; UNAVAILABLE until churn is measured from cohort snapshots | product x edition | product billing history (missing today) | per currency | trailing 12 months |
| `payback.cac_months` | `cac.provider` divided by monthly contribution per new paying organization; requires contribution above zero | product x edition | derived | per currency | cohort |
| `payback.investment_period` | first scenario period where cumulative margin reaches the investment (twin output); scenario only, never actual | scenario | `fi-twin-multi.ts` | scenario currency | scenario |
| `margin.gross` | net revenue minus direct cost | organization or platform | provider facts or the platform cost lines of 2.8 | per currency | month |
| `margin.contribution` | gross margin minus variable operating expense | same | same | per currency | month |
| `orgs.active.live` | organizations whose partner connection is LIVE | organization | `PartnerConnection` | n/a | snapshot |
| `orgs.active.engaged` | LIVE organizations with at least one meaningful vertical workflow in the window (OPS-02 milestones), classification thresholds from the versioned activity policy | organization x vertical | adoption signals | n/a | trailing 30 days default (PROPOSED_DEFAULT) |
| `orgs.paying` | organizations with at least one paid subscription row | organization | signed product billing reads | n/a | snapshot |

Rules carried from existing code: marketplace GMV, commission, ledger fees, refunds and SaaS money are never added into one total (`doubleCountGuard` in `executive-dashboard.ts`); provider-facing financial intelligence never mixes platform SaaS with provider revenue (`business-metrics.ts` header).

Reconciliation actions: (1) rename KX-13 "ARR" usage; (2) replace the Clinic PA-05 float MRR (same four paid statuses, but major-unit floats) with the integer rule above and add a spec that both Clinic read paths agree; (3) stop calling the estimated catalogue figure "MRR" in any UI; (4) split CAC and LTV into patient and provider keys everywhere; (5) update `Docs/CONTROL_CENTER.md` where it says Clinic recognized MRR is unavailable (the CLOSE-017 and CLOSE-018 code exists; hosted proof UNVERIFIED).

## 4. Dependency-ordered PR plan per repo

Constraint: PR #301 (workspace-isolation tests, inventory, route classification) and PR #302 (admin origin, `Docs/CONTROL_CENTER.md`, `INTERNAL_ROLES.md`, `control-center-workspaces.ts`, ops `App.tsx`, `OpsLayout.tsx`, locales, `roleAccess.ts`, `workspaces.ts`) are owned by other sessions. Their files are listed here only to be avoided. Every slice below ships as new files first (pure module, spec, service, controller); the touch to shared files (route inventory, classification, ops nav, locales, `Docs/CONTROL_CENTER.md`) is a final small "wire" PR after #301 and #302 merge.

### 4.1 kiorly-workspace (docs and engines)
1. W-1 (this PR): reuse matrix and metric catalogue (docs only).
2. W-2: after founder approval of the catalogue, a metric catalogue JSON beside the doc and a fitness check that executive KPI keys exist in it. Touches `_docs/control-center/` and `platform/traceability/` only.
3. W-3: engines change only if a pure helper is genuinely missing (candidate: queue-item to exception mapping). Bump engines and repack per the handoff rules; dependent on marketplace needing it. Collides with any session repacking engines; check first.

### 4.2 kiorly-contracts
1. C-1: add metric catalogue keys and the readiness and continuity read schemas as additive types (version bump after 1.89.1), only if the signed partner reads need new fields. Not needed for slices that use only existing reads. No collision with marketplace files.

### 4.3 kiorly-account
1. A-1: none required for Wave 1. Candidate later: Passport activity or identity facts for `orgs.active.engaged`, already consumed via `passport-activity.client.ts`. No PR planned.

### 4.4 kiorly-clinic (public repo, live pilot deploys from main, use the CI-skip token)
1. K-1: replace the float PA-05 MRR in `apps/api/src/admin/platform-growth.service.ts` with the integer rule, plus a parity spec against `billing-projection.core.ts`. Additive, no schema change. Wait for founder decision on paid statuses (section 3.2). Must not touch live data.

### 4.5 kiorly-marketplace (Control Center)
Order and parallel safety (each row lists the new files; "shared" means a shared registry file):

| PR | Slice | New files (no collision) | Shared files touched | Depends on | Parallel with |
|---|---|---|---|---|---|
| M-1 | 2.3 revenue block in Provider 360 | `ops/control-center-provider-revenue.ts` + spec, int spec | `control-center-provider-360.service.ts` (small hook) | none | M-2, M-3, M-4 |
| M-2 | 2.7 exception adapter and top-N list | `ops/control-center-exception-map.ts` + spec | `ops-queue-board.service.ts` read only, ops `ControlCenterQueuesPage.tsx` | none | M-1, M-3, M-4 |
| M-3 | 2.9 simulation digest on proposals | `ops/control-center-simulation-evidence.ts` + spec | `control-center-approvals.ts` (row field) | none | M-1, M-2, M-4 |
| M-4 | 2.2 contribution view and 2.8 manual cost lines | new Prisma migration (additive table), `ops/control-center-cost-lines.*`, `control-center-contribution.ts` | `executive-dashboard.ts` (new KPI keys) | catalogue approval | M-1, M-2, M-3 (distinct files); not parallel with another change to `executive-dashboard.ts` |
| M-5 | 2.10 continuity evidence register | `enterprise-ops/continuity-register.ts` + spec | `platform-health-ops.ts`, ops health page | none | M-1..M-4 |
| M-6 | 2.1 baseline and LOW/BASE/HIGH | extends `control-center-commercial-sim.ts` | that file only | M-4 (baseline source) | M-5 |
| M-7 | 2.5 market readiness, 2.12 ownership view, 2.6 onboarding path map | one new module each | none beyond wire PR | none | each other |
| M-8 | 2.4 decision link, 2.11 KPI targets | migration + modules | `governed-action.ts` (column) | M-3, catalogue approval | none |
| M-9 (wire) | route inventory, classification, ops nav, EN and AR copy, `Docs/CONTROL_CENTER.md` section | none | the shared files above | #301 and #302 merged, then after each of M-1..M-8 or as one batch | serial |

Safe parallel set for Wave 1: M-1, M-2, M-3, M-5 (and M-4 if its migration timestamp is later than the latest in `apps/api/prisma/migrations`, appended in order). Each adds its own files; the wire PR M-9 is the only serial point.

### 4.6 Other repos
Pharmacy, Lab, Radiology, Dental: no PR in Wave 1. Dental and Radiology billing doors are a dependency of `saas.mrr.contracted` completeness; verify before claiming coverage.

## 5. Conflicts and overlaps with other sessions
- #301 (marketplace): `Docs/CONTROL_CENTER_ADMIN_ROUTE_INVENTORY.json`, `admin-route-classification.ts`, `lint-admin-route-classification.mjs`, workspace isolation and flag-ownership specs. Every new route needs an entry there: hence the wire PR after #301.
- #302 (marketplace): `Docs/CONTROL_CENTER.md`, `Docs/INTERNAL_ROLES.md`, `control-center-workspaces.ts`, `common/security.ts`, ops `App.tsx`, `OpsLayout.tsx`, locales, `roleAccess.ts`, `workspaces.ts`. New pages must wait for it to merge.
- Workspace PR #215 (docs queue, unrelated files). The workspace `fitness` check is red on main already.
- Untracked worktrees in the Clinic checkout (`.wt-fin-r01`, `.wt-fix-*`, `.wt-mpi-ci`, `.wt-org-ui`) show active finance and migration work in kiorly-clinic; K-1 should be checked against them before starting.

## 6. Not verified in this wave
No tests were run; no deploy state was checked beyond the PLATFORM_MAP statement; no cloud account was accessed; hosted behaviour of every row is UNVERIFIED.
