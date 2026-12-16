// Kiorly for Business V7 addendum registers (C01-C18 capabilities, B01-B24 supplemental acceptance).
// Added at the V6 checkpoint on 16 Dec 2026. V6 acceptance manifest (E/X) is untouched; V7 results are separate.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const V7_VERSION = "V7-2026-12-16";
export const STATUS_VOCABULARY = [
  "NOT_STARTED",
  "MAPPING_REQUIRED",
  "BUILT",
  "FIXTURE_TESTED",
  "LOCAL_VERIFIED",
  "CI_VERIFIED",
  "DEPLOYED_TEST",
  "SANDBOX_VERIFIED",
  "BLOCKED",
  "BLOCKED_FOUNDER",
  "BLOCKED_EXTERNAL",
  "NOT_APPLICABLE",
];

const C = [
  {
    id: "C01",
    title: "Automated Subscription Collection",
    requirement: "Explicit monthly/annual auto-renew opt-in or deliberate manual payment; show amount/currency/first charge/frequency/trial end/future price/merchant/cancel+revoke terms before consent; record terms version, actor, timestamp, mandate scope, provider ref; handle verification, additional auth, expiry, replacement, default selection, revocation; secure expiring customer-action link; never infer consent from a saved card; stop auto-debits on revocation.",
    owner: "Kiorly Pay (marketplace) + product subscription billing + Account entitlements",
    existing: "Product subscriptions and Kiorly Pay sandbox (pay-contract) exist; trial/renewal/price-indexation jobs exist in products; no proven off-session mandate/auto-renew collection path.",
    delta: "Mandate/consent record, off-session collection orchestration, pre-debit notice, revocation propagation, customer-action flow.",
    dependency: "C08 capability matrix; C17 reconciliation; Account/Control Center contract boundary.",
    next: "Map existing subscription, pay and entitlement services; define the mandate/consent contract.",
  },
  {
    id: "C02",
    title: "Intelligent Dunning Engine",
    requirement: "Deterministic configurable policy by market/method/contract/failure class: temporary vs permanent decline, expired instrument, user action, provider outage, unknown outcome; pre-due notice, retry budget, cooldown, quiet hours, dedup, escalation, grace, limited access, immediate recovery; test policy: 7d and 1d notices, due-date attempt, retries +1/+3/+7, restrict +10 if unpaid; stop retries/reminders on payment/cancel/revoked authority/dispute; protect clinical continuity and safety inbox; track recovery and involuntary churn.",
    owner: "Product subscription billing + Messaging Hub + Kiorly Pay",
    existing: "Trial/renewal/price-indexation jobs in products; no configurable dunning state machine proven.",
    delta: "Policy, obligation states, scheduler ownership, notification routing, grace/restriction, recovery metrics.",
    dependency: "C01; Messaging Hub; C08 failure classification.",
    next: "Locate existing renewal/dunning jobs and their owner; define deterministic policy fixture.",
  },
  {
    id: "C03",
    title: "Revenue Recognition",
    requirement: "Separate cash, invoices, receivables, discounts, tax, liabilities and earned revenue; versioned service-period recognition schedules with allocation, partial periods, refunds, credit notes, disputes, deferred balances, compensating entries in open periods; lock closed periods; opening-to-closing roll-forward and finance export; validate policy with designated owners; no statutory compliance claim.",
    owner: "Product accounting/finance (Clinic periods #235) + shared finance ledger",
    existing: "Per-currency day close, V5 accounting periods/dated adjustments (#235), ledger primitives; no versioned recognition schedules or roll-forward proven.",
    delta: "Recognition schedule, deferred revenue, credit notes, period locks, roll-forward export.",
    dependency: "C17; C05; F17.",
    next: "Inspect #235 period model and the shared ledger; define the recognition schedule contract.",
  },
  {
    id: "C04",
    title: "Usage-Based Billing",
    requirement: "Meter authorized billable units with unique source IDs, dimensions, units, effective price versions, included allowance, volume/graduated tiers, caps and warnings; distinguish informational vs explicitly accepted billable overage; handle late, duplicated, corrected, missing events; never bill unknown usage as estimated without an approved rule; line-by-line statement without patient data.",
    owner: "Product billing + entitlements + Kiorly Pay",
    existing: "Plan limits/entitlements and usage views exist; no durable meter or overage billing proven.",
    delta: "Meter ingestion, dedupe, allowance/tier calculation, usage statement.",
    dependency: "Contracts usage events; C01/C03; product owners.",
    next: "Map existing usage counters and plan limits; design the meter contract.",
  },
  {
    id: "C05",
    title: "Enterprise Contract Billing",
    requirement: "Negotiated rates, purchase orders, billing contacts, minimum commitments, prepaid/arrears schedules, invoice terms, renewal notices, amendments, branch exclusions, custom limits, authorized approval, contract expiry; invoice-only enterprise accounts without automatic debit; prospective amendments; historical statements preserved.",
    owner: "Account/Marketplace plans and contracts + Kiorly Pay + product billing",
    existing: "Plan catalog/prices, quote-only enterprise and maker-checker publication exist; negotiated contract billing and invoice-only accounts are not proven.",
    delta: "Contract snapshot, negotiated rates/POs/commitments, amendments, invoice-only path.",
    dependency: "C03/C17; existing plan-price contracts.",
    next: "Audit existing enterprise quote and plan-price surfaces for reuse.",
  },
  {
    id: "C06",
    title: "Consolidated Billing",
    requirement: "Group only compatible payer, seller, tax treatment, currency, market and cycle; parent payment and branch allocations, cost centers, line disputes, partial payment, split statements; every line belongs to exactly one billed scope; incompatible entities stay separate; dashboard reconciles to separate legal invoices.",
    owner: "Account/Marketplace finance (multi-entity, F17)",
    existing: "Multi-entity consolidation is not built (F17); per-tenant subscriptions exist.",
    delta: "Compatibility rules, consolidated statement, allocations, split payment, reconciliation view.",
    dependency: "F17; C05/C03.",
    next: "Confirm legal-entity ownership and the consolidation contract gap.",
  },
  {
    id: "C07",
    title: "Subscription Self-Service Portal",
    requirement: "Responsive Arabic RTL and English billing screens in Kiorly for Business: current plan, limits, usage, pending changes, next charge/date, mandate state, masked method, balance, grace deadline, invoice history; invoice/credit-note download, method replacement, manual payment, auto-renewal controls, upgrade/downgrade, pause/resume, cancel, dispute tracking; exact preview before confirmation; role-aware; honest pending state; AR/EN.",
    owner: "Kiorly for Business site (Account) + product billing",
    existing: "Business site plans/calculators and some subscription views exist; no complete billing portal (invoices, mandates, methods, disputes).",
    delta: "Billing screens, role matrix, previews, downloads, pending states.",
    dependency: "C01/C03/C08/C17 owner contracts.",
    next: "Inventory existing Account subscription screens and the billing API gap.",
  },
  {
    id: "C08",
    title: "Payment Orchestration",
    requirement: "Capability matrix by market/integration/merchant/currency/method after verifying provider docs and sandbox permissions; classify card, Fawry, Vodafone Cash, InstaPay and configured rails as proven off-session, customer-initiated only, manual reconciliation, unavailable or unverified; no assumed auto-debit; permitted fallbacks with separate authorization/token scope; never move a token between providers or charge a backup method without explicit authority; dated capability register.",
    owner: "Kiorly Pay (marketplace) + pay-contract",
    existing: "Pay orchestration core, provider adapters and sandbox-fake PSP exist; a dated recurring/off-session capability register is not proven.",
    delta: "Capability register, method classification, fallback rules, sandbox evidence per method.",
    dependency: "Founder-provided sandbox credentials per provider.",
    next: "Inspect pay adapters and draft the capability matrix from documented support.",
  },
  {
    id: "C09",
    title: "Loyalty & Retention Engine",
    requirement: "Transparent tenure benefits, approved service credits, optional save offers with eligibility, expiry, cost ceiling and reversal; record cancellation reasons and retention vs a control cohort; never obstruct cancellation or make medical access depend on marketing consent.",
    owner: "Account/Marketplace commercial",
    existing: "No loyalty/retention programme found in the programme docs.",
    delta: "Benefit rules, credits, save offers, reason capture, cohort measurement.",
    dependency: "C03/C06; Control Center commercial contracts.",
    next: "Check Control Center commercial/coupon surfaces for reuse.",
  },
  {
    id: "C10",
    title: "Cross-Product Bundles",
    requirement: "Model product/branch/seat/add-on combinations with shared allowances and separate auditable price allocation; preview add/remove mid-cycle; prevent double billing; handle grandfathering, partial cancellation, bundle expiry, renewed standalone terms with explicit acceptance.",
    owner: "Account plan catalog + product billing",
    existing: "Independent per-product plans exist; bundles are not proven.",
    delta: "Bundle definition, allocation, add/remove preview, renewal rules.",
    dependency: "C05; product plan catalogs.",
    next: "Inspect plan catalog for bundle readiness.",
  },
  {
    id: "C11",
    title: "Provider Referral Program",
    requirement: "Attribute a referred organisation once, validate independent eligibility, qualify after confirmed payment and the reversal window, issue auditable capped rewards; handle duplicates, self-referrals, cancellations, chargebacks; rewards only for qualifying software subscriptions; exclude clinical referrals/patient steering/patient data.",
    owner: "Marketplace growth/CRM + Account",
    existing: "Provider acquisition and attribution rails exist (ADR-110); a referral reward ledger is not proven.",
    delta: "Referral attribution, qualification, reward ledger, reversal.",
    dependency: "C03/C17; CRM owner contract.",
    next: "Locate existing acquisition attribution and its owner.",
  },
  {
    id: "C12",
    title: "Revenue Forecasting",
    requirement: "Deterministic baseline/conservative/upside projections for contracted recurring revenue, upcoming renewals, cash due, expected recoveries and recognised revenue; separate committed business from pipeline assumptions; show assumptions, horizon, currency, confidence limits and historical error; reproducible from dated inputs.",
    owner: "Marketplace/Control Center finance reporting",
    existing: "Business metrics and reporting foundations exist; a reproducible subscription forecast is not proven.",
    delta: "Model inputs, reproducible projections, error tracking.",
    dependency: "C03; C17; MRR definitions.",
    next: "Check Control Center reporting/forecast surfaces.",
  },
  {
    id: "C13",
    title: "Customer Expansion Engine",
    requirement: "Identify capacity/seat/branch/add-on/cross-product opportunities from agreed business usage thresholds; explain recommendations; route to the correct owner with contact limits and suppression; preview and require authorized acceptance; track incremental paid retention and margin; no automatic paid upgrade.",
    owner: "Marketplace CRM/Control Center + product usage",
    existing: "Customer-success/health-score work is partial (R10/R11); expansion recommendations are not proven.",
    delta: "Threshold rules, recommendation audit, owner routing, acceptance, outcome tracking.",
    dependency: "F04; C04; CRM contracts.",
    next: "Inspect F04 customer-success and CRM surfaces.",
  },
  {
    id: "C14",
    title: "Subscription Pause & Resume",
    requirement: "Eligibility, duration, outstanding invoices, prepaid treatment, access floor, anchor behaviour, restart notice, scheduled resume, mandate recheck, cancellation during pause; persist exact preview and policy; prevent overlapping pauses, duplicate debits, unearned extensions.",
    owner: "Product subscription billing + Kiorly Pay",
    existing: "Pause/cancel primitives may exist in plans/subscriptions; a proven policy is not established.",
    delta: "Pause policy, preview persistence, resume checks, overlap prevention.",
    dependency: "C01; C03.",
    next: "Locate existing pause/subscription transitions in product code.",
  },
  {
    id: "C15",
    title: "Enterprise SLA Management",
    requirement: "Version support commitments, business calendars, response/resolution clocks, acknowledged pauses, escalation, service credits, exclusions, approvals; breaches visible to authorized customer/support roles; one approved credit per qualifying incident, correct invoice application and reversal.",
    owner: "Control Center support (marketplace ops) + Account",
    existing: "Support tickets and some SLA reporting scaffolds exist in Control Center (R10/R11); the full SLA/credit flow is not proven.",
    delta: "SLA version, clocks, breach visibility, credit approval/application.",
    dependency: "Control Center contracts; C03/C17.",
    next: "Inspect Control Center support/SLA surfaces; no competing console.",
  },
  {
    id: "C16",
    title: "Provider Profitability Intelligence",
    requirement: "Two isolated views: provider own operating revenue/costs/margins by branch/practitioner/product/service via existing costing contracts; Kiorly internal finance sees subscription contribution after processing/messaging/support/rewards/allocated costs; show unavailable inputs, allocation assumptions and cost freshness; never expose internal margins to tenants or treat missing costs as zero.",
    owner: "Product financial intelligence (Clinic FI) + Control Center finance",
    existing: "Provider costing/FI foundations exist (F23, Clinic FI); the internal subscription-contribution view is not proven.",
    delta: "Cost inputs, allocation assumptions, two-view authorization isolation.",
    dependency: "F23; C03; finance owner contract.",
    next: "Audit existing FI/costing contracts for reuse.",
  },
  {
    id: "C17",
    title: "Automated Collections Reconciliation",
    requirement: "Match invoice, attempts, capture, refund, chargeback, provider statement, fees, settlement batch, payout and ledger entries; one-to-many/many-to-one allocation, partial settlement, delayed payout, missing ref, duplicate files, currency separation, variance thresholds, suspense; auto-close only unambiguous matches; unresolved exceptions via F06/F21 with owner/age/evidence/approval; replay identical; gross-to-net differences and closed-period protection.",
    owner: "Kiorly Pay + product finance/ledger",
    existing: "Payment/ledger reconciliation scaffolds and F06/F21 foundations exist; full provider-statement/chargeback auto-close is not proven.",
    delta: "Statement import, matching rules, allocation, exceptions, replay identity.",
    dependency: "F06/F21; C03; provider statement fixtures.",
    next: "Inspect existing reconciliation adapters and ledger posting.",
  },
  {
    id: "C18",
    title: "Commercial Experimentation Engine",
    requirement: "Authorized versioned campaign config, stable business-account cohorts, holdouts, mutual exclusions, start/end, margin limits, reversible publication; accepted terms stable after experiment changes; measure activation, paid conversion, collection success, refund, churn, contribution; keep Free Forever, Lite, paid plans, 3-month trial and 20% benchmark separate; test 3 free months then 25% off monthly or 40% off annual base; explicit duration/renewal; no accidental stacking or production campaign.",
    owner: "Marketplace growth/campaigns + Account plans",
    existing: "Campaign/coupon/price-indexation surfaces exist in part; holdouts, mutual exclusion and versioned experiments are not proven.",
    delta: "Experiment config, cohort assignment, holdout, eligibility, measurement, rollback.",
    dependency: "C05; plan-price contracts; Control Center commercial contracts.",
    next: "Inspect existing campaigns/offers and plan-price contracts.",
  },
];

const B = [
  { id: "B01", title: "Trial without mandate expiry", requirement: "Trial with no mandate reaches expiry: manual action shown, zero debit attempts, access per accepted plan; Free Forever never accrues a paid renewal merely by reaching a limit.", owner: "Account/products/Kiorly Pay", next: "define controlled-clock fixture" },
  { id: "B02", title: "Monthly opt-in campaign math", requirement: "Synthetic EGP 1,000 monthly base; 3 free calendar months then 25% off first paid month = 750, then 1,000 before tax; exact first/second due dates, mandate, receipts.", owner: "Account/Kiorly Pay", next: "write controlled-clock fixture" },
  { id: "B03", title: "Annual opt-in campaign math", requirement: "Synthetic EGP 10,000 annual base with 40% off first year: 6,000 once after trial, then 10,000 at next annual renewal when agreed; no monthly debit or stacked discount.", owner: "Account/Kiorly Pay", next: "write controlled-clock fixture" },
  { id: "B04", title: "Revocation around dispatch", requirement: "Revocation just before dispatch stops pending charge; after submission reconciles status and prevents later collection; expired method and additional authentication exercised.", owner: "Kiorly Pay", next: "design revocation race fixture" },
  { id: "B05", title: "Concurrent Pay Now and workers", requirement: "Two workers + customer Pay Now collide with worker crash: one collectible obligation, one net capture, no duplicated entitlement period; duplicate capture is an incident even if refunded.", owner: "Kiorly Pay + product billing", next: "barrier/concurrency fixture" },
  { id: "B06", title: "Capture timeout and event reorder", requirement: "Provider captures but response times out; late success, duplicate webhook and stale failure in reverse order: no second charge, stale downgrade or duplicate receipt.", owner: "Kiorly Pay", next: "event ordering fixture" },
  { id: "B07", title: "Decline and recovery", requirement: "Temporary decline then recovery: policy timing, outstanding balance, stopped retries, restored rights; permanent decline follows customer-action route without blind retries.", owner: "Product billing + Kiorly Pay", next: "dunning policy fixture" },
  { id: "B08", title: "Retry budget exhausted", requirement: "Grace deadline, safety-preserving limits, manual payment, immediate recovery after confirmation; replay queued reminders after recovery is suppressed.", owner: "Product billing + Messaging", next: "grace/recovery fixture" },
  { id: "B09", title: "Fallback consent and link reuse", requirement: "Unsupported recurring rail shows manual path; customer-approved fallback vs absent consent; reject expired/reused payment link; never fail over an unresolved payment.", owner: "Kiorly Pay", next: "capability/fallback fixture" },
  { id: "B10", title: "Term and plan changes", requirement: "Monthly↔annual, mid-period upgrade, renewal-time downgrade: minor-unit proration, credit application, anchor, preserved records.", owner: "Product billing", next: "proration fixture" },
  { id: "B11", title: "Pause/resume/cancel", requirement: "Pause over a renewal, resume twice, cancel during another pause: no extra charge; month-end, leap year and Africa/Cairo transitions.", owner: "Product billing", next: "pause/calendar fixture" },
  { id: "B12", title: "Usage concurrency and corrections", requirement: "Concurrent metering, duplicated and late events, correction and usage cap: reconcile allowance, overage, invoice and audit timeline.", owner: "Product billing (C04)", next: "metering fixture" },
  { id: "B13", title: "Parent with branches and incompatible entity", requirement: "Parent with two eligible branches and incompatible third entity: consolidate correctly, purchase order, partial payment, dispute, isolate currencies, branch views.", owner: "Account finance (C06)", next: "consolidation fixture" },
  { id: "B14", title: "Bundle, referral and campaign collision", requirement: "Bundle change and referral reward collide with a campaign: no duplicate allowance/credit, correct price allocation, reversal after refund, block self-referrals.", owner: "Account/Marketplace commercial", next: "collision fixture" },
  { id: "B15", title: "Annual prepayment recognition", requirement: "Synthetic EGP 12,000 annual prepayment allocated equally over 12 service months: EGP 1,000 earned and 11,000 deferred after one month before tax; partial refund after close with dated adjustment.", owner: "Finance (C03)", next: "recognition fixture" },
  { id: "B16", title: "Settlement net and reimport", requirement: "EGP 1,000 captured, 100 refunded, 20 fees = 880 net; reimport same statement, missing line injected, exception handled without changing closed totals.", owner: "Kiorly Pay (C17)", next: "settlement fixture" },
  { id: "B17", title: "Chargeback after renewal", requirement: "Chargeback after renewal and settlement: preserve original payment, open dispute, approved access policy, reconcile won and lost outcomes independently.", owner: "Kiorly Pay (C17)", next: "chargeback fixture" },
  { id: "B18", title: "SLA and loyalty replay", requirement: "Replay an SLA breach and a loyalty event: one approved credit per eligible event, correct cap, expiry, deterministic reversal.", owner: "Control Center support/Account (C15/C09)", next: "idempotency fixture" },
  { id: "B19", title: "Amendment, rollback and stale checkout", requirement: "Contract amendment, experiment rollback and stale checkout tab: preserve accepted contracts, require reconfirmation, reconcile acquisition attribution.", owner: "Account (C05/C18)", next: "versioning fixture" },
  { id: "B20", title: "MRR bridge and forecasts", requirement: "Opening MRR 1,000, expansion 100, contraction 50, churn 100, new 200: closing MRR 1,150, ARR 13,800, GRR 85%, NRR 95%; verify forecasts and both profitability views with missing costs.", owner: "Finance reporting (C12/C16)", next: "metric fixture" },
  { id: "B21", title: "Authorization and revocation", requirement: "Authorized owner, restricted staff, revoked accountant and independent tenants across portal, invoice download, statement, saved method, adjustment, export and events: redaction and revocation after reload.", owner: "Account/Control Center (C07)", next: "authority fixture" },
  { id: "B22", title: "Paused dispatch and queue recovery", requirement: "Pause dispatch while provider events continue; simulate queue outage, restore consumers, replay backlog: reconciliation, bounded catch-up, zero accidental Pilot/external effects.", owner: "Kiorly Pay + queue owners", next: "queue outage fixture" },
  { id: "B23", title: "Acquisition to win-back", requirement: "Acquisition→paid→expansion→voluntary churn→win-back: consent, role-specific offers, suppression, measured attribution; expansion recommendation creates no debt.", owner: "Marketplace/Account (C11/C13/C18)", next: "funnel fixture" },
  { id: "B24", title: "Hosted renewal on provider sandbox", requirement: "Integrated hosted renewal from a real business UI against a supported provider sandbox; tie provider transaction to obligation, invoice, entitlements, receipt, accounting and statement; report settlement separately if unavailable; blocked stages stay BLOCKED.", owner: "Account/Kiorly Pay (C01/C08/C17)", next: "hosted sandbox run; requires sandbox evidence" },
];

// First-pass mapping to existing owners, contracts and components (16 Dec 2026 checkpoint). It is a lead to verify,
// not a claim of completeness; corrected deltas stay in each capability row.
const C_MAPPING = {
  C01: {
    repos: ["kiorly-marketplace (apps/api/src/pay)", "kiorly-clinic (apps/api/src/subscriptions)", "kiorly-account", "kiorly-dental/pharmacy/lab/radiology (commerce-kernel adopters)"],
    contract: "Kiorly Pay product API; SubscriptionEngine/BillingChargePort; missing: versioned mandate/consent + pre-debit notice contract",
    existing: "kiorly-commerce-kernel SubscriptionEngine (setAutoRenew, setPaymentMethod, forceAutoRenew, runDaily, applyRenewalOutcome), ModeSelectedBillingCharge/KiorlyPayBillingCharge (mock unless mode real + flag; pending until signed callback), Clinic subscription-renewal/dunning services and schedulers; no off-session mandate proven against a live sandbox.",
  },
  C02: {
    repos: ["kiorly-clinic (apps/api/src/subscriptions)", "kiorly-commerce-kernel (policy/lifecycle)", "kiorly-marketplace (MessagingHub)"],
    contract: "SubscriptionPolicy JSON + LifecycleHooks + MessagingHub events",
    existing: "Clinic dunning-config.ts, dunning-timeline.ts, dunning.service.ts, dunning.scheduler.ts (sb03-dunning/e33-dunning-idempotency tests); kernel decidePeriodEnd, reminderOffsetsDue, quiet hours, LifecycleHooks; no configured policy proven end-to-end against a sandbox collection.",
  },
  C03: {
    repos: ["kiorly-clinic (billing/enterprise + accounting periods #235)", "kiorly-marketplace (pay-ledger)", "kiorly-account"],
    contract: "Ledger/journal + period lock; missing: recognition schedule/roll-forward contract",
    existing: "V5 accounting periods and dated adjustments (#235), per-currency day close and money closure (MONEY-01/02), shared ledger primitives; no versioned recognition schedules, deferred revenue or roll-forward proven.",
  },
  C04: {
    repos: ["kiorly-commerce-kernel (plans/checkLimit)", "product billing and usage views"],
    contract: "Usage meter event contract (missing)",
    existing: "Plan limits/entitlements and some usage views; no durable meter, allowance/tier calculation, correction path or overage invoice proven.",
  },
  C05: {
    repos: ["kiorly-account (apps/kiorly-site plan catalog)", "kiorly-marketplace (plans/ops)", "products (subscriptions)"],
    contract: "PlanCatalog/PriceBook + Control Center commercial contracts; missing: negotiated contract snapshot/PO/amendment contract",
    existing: "Plan catalog, price book/versions, maker-checker price publication and enterprise quote-only surface; no negotiated rates, purchase orders, commitments, amendments or invoice-only account proven.",
  },
  C06: {
    repos: ["kiorly-account", "kiorly-marketplace", "products"],
    contract: "Multi-entity/consolidation contracts (F17, missing)",
    existing: "Per-tenant subscriptions and plan entitlements; multi-entity consolidation is not built (F17) and consolidated billing is not proven.",
  },
  C07: {
    repos: ["kiorly-account (apps/kiorly-site)", "kiorly-marketplace (public plans API)", "product subscription controllers"],
    contract: "kiorly.public-plans.v1 + product subscription APIs; missing: billing portal contract (invoices, mandates, methods, disputes)",
    existing: "Business site plans/calculators and product subscription-autorenew/upgrade surfaces; no complete AR/EN billing portal with invoice/method/mandate/dispute state proven.",
  },
  C08: {
    repos: ["kiorly-marketplace (apps/api/src/pay)", "kiorly-pay-contract", "kiorly-contracts"],
    contract: "Kiorly Pay orchestration + pay-contract provider adapters",
    existing: "Pay orchestration core, provider adapter/sandbox fixtures, saved-method and MIT consent error codes in the commerce kernel; a dated recurring/off-session capability register per provider is not proven.",
  },
  C09: {
    repos: ["kiorly-account", "kiorly-marketplace (commercial)"],
    contract: "Commercial offers/coupons contracts (partial)",
    existing: "Plan/offer and price-indexation surfaces exist in part; no loyalty/retention tenure benefit, save-offer or control-cohort engine proven.",
  },
  C10: {
    repos: ["kiorly-account", "kiorly-marketplace", "products"],
    contract: "PlanCatalog + bundle contract (missing)",
    existing: "Independent per-product plans and price book; cross-product bundles with shared allowances and auditable price allocation are not proven.",
  },
  C11: {
    repos: ["kiorly-marketplace (growth/CRM)", "kiorly-account"],
    contract: "CRM lead attribution (existing); referral reward ledger (missing)",
    existing: "Provider acquisition/attribution rails exist (ADR-110); referral reward qualification/reversal ledger is not proven.",
  },
  C12: {
    repos: ["kiorly-marketplace (finance/ops reporting)", "kiorly-clinic (financial-intelligence)"],
    contract: "Reporting contracts (partial)",
    existing: "Business metrics and reporting foundations; reproducible contracted-revenue/forecast projections with assumptions and historical error are not proven.",
  },
  C13: {
    repos: ["kiorly-marketplace (CRM/provider-success)", "product usage owners"],
    contract: "F04 customer-success and CRM contracts",
    existing: "Partial customer-success/health-score work (R10/R11); expansion recommendations, owner routing and acceptance are not proven.",
  },
  C14: {
    repos: ["kiorly-clinic (subscriptions)", "kiorly-commerce-kernel", "products"],
    contract: "SubscriptionStore/lifecycle (missing: pause policy/preview contract)",
    existing: "Subscription lifecycle, auto-renew, downgrade/reactivate and period policy; pause/resume with persisted preview and anchor rules is not proven.",
  },
  C15: {
    repos: ["kiorly-marketplace (ops/support, Control Center)", "kiorly-account"],
    contract: "Control Center support/SLA contracts",
    existing: "Support tickets and some SLA reporting scaffolds (R10/R11); versioned SLA clocks, breach visibility and one approved service credit per incident are not proven.",
  },
  C16: {
    repos: ["kiorly-clinic (financial-intelligence)", "kiorly-marketplace (Control Center finance)", "products"],
    contract: "F23 costing and finance contracts; missing: internal subscription-contribution view contract",
    existing: "Provider costing/FI foundations exist (F23, Clinic FI); the Kiorly-internal subscription-contribution view with missing-cost honesty is not proven.",
  },
  C17: {
    repos: ["kiorly-marketplace (apps/api/src/pay/pay-reconcile.service.ts, pay-ledger.ts)", "product ledgers"],
    contract: "Kiorly Pay callback/statement + ledger contract",
    existing: "Payment reconciliation service/ledger scaffolds and product day close; full provider-statement/chargeback allocation, replay identity and suspense exceptions are not proven.",
  },
  C18: {
    repos: ["kiorly-account (plans/price-indexation)", "kiorly-marketplace (commercial/campaigns)"],
    contract: "Control Center commercial contracts + plan-price versions",
    existing: "Campaign/price-indexation surfaces exist in part; versioned experiments with stable cohorts, holdouts, mutual exclusion and rollback are not proven.",
  },
};

const C_EVIDENCE = {
  C08: "C08_PAYMENT_CAPABILITY_REGISTER.md (code-inspected provider manifests; no vendor calls, no sandbox verification)",
};

for (const c of C) {
  if (!/^C\d{2}$/.test(c.id)) throw new Error(`bad C id ${c.id}`);
  const m = C_MAPPING[c.id] ?? { repos: [], contract: "" };
  c.repos = m.repos;
  c.contract = m.contract;
  if (m.existing) c.existing = m.existing;
  c.status = c.id === "C08" ? "BLOCKED_EXTERNAL" : "MAPPING_REQUIRED";
  c.evidence = C_EVIDENCE[c.id] ?? null;
  c.pr = null;
  c.deployedSha = null;
}
for (const b of B) {
  if (!/^B\d{2}$/.test(b.id)) throw new Error(`bad B id ${b.id}`);
  b.status = "NOT_STARTED";
  b.evidence = null;
}

export const C_REGISTER = C.map((c) => ({ ...c }));
export const B_REGISTER = B;

export function buildC() {
  return { registerVersion: V7_VERSION, family: "V7-C", authority: "Kiorly for Business V7 addendum (16 Dec 2026)", counts: { C: C.length }, statusVocabulary: STATUS_VOCABULARY, capabilities: C_REGISTER };
}
export function buildB() {
  return { registerVersion: V7_VERSION, family: "V7-B", authority: "Kiorly for Business V7 addendum (16 Dec 2026)", counts: { B: B.length }, statusVocabulary: STATUS_VOCABULARY, tests: B_REGISTER };
}
export function markdown() {
  const cRows = C_REGISTER.map((c) => `| ${c.id} | ${c.title} | ${c.status} | ${c.owner} | ${c.dependency} | ${c.next} |`).join("\n");
  const mRows = C_REGISTER.map((c) => `| ${c.id} | ${c.repos.join("; ")} | ${c.contract} | ${c.existing} | ${c.delta} |`).join("\n");
  const bRows = B_REGISTER.map((b) => `| ${b.id} | ${b.title} | ${b.status} | ${b.owner} | ${b.next} |`).join("\n");
  return [
    "",
    "## 9. V7 addendum — Kiorly for Business subscription collection, revenue operations and enterprise growth",
    "",
    "Appended at the safe V6 checkpoint (16 Dec 2026). V6 journey definitions and results stay separate; all 28 V6 acceptance definitions are unchanged.",
    "Scope: C01–C18 capabilities and B01–B24 supplemental acceptance tests. Machine-readable registers:",
    "[V7_C_REGISTER.json](./v7-acceptance/V7_C_REGISTER.json) and [V7_B_REGISTER.json](./v7-acceptance/V7_B_REGISTER.json).",
    "Statuses are mapping-first: `MAPPING_REQUIRED` means the owning service, contract and delta have not been proven yet.",
    "",
    "### C01–C18 capabilities",
    "",
    "| ID | Capability | Status | Owner area | Dependency | Next action |",
    "|---|---|---|---|---|---|",
    cRows,
    "",
    "### C mapping (first pass, 16 Dec 2026 — leads to verify)",
    "",
    "| ID | Repositories | Contract / missing interface | Existing behavior | Remaining delta |",
    "|---|---|---|---|---|",
    mRows,
    "",
    "### B01–B24 supplemental acceptance",
    "",
    "| ID | Test | Status | Owner area | Next action |",
    "|---|---|---|---|---|",
    bRows,
    "",
    "Priority order from the addendum: C01, C02, C07, C08, C17 first (with minimum ledger + entitlement wiring); then C03–C06, C10, C14, C15; then C09, C11–C13, C16, C18. Keep V6 items moving while V7 dependencies resolve.",
    "",
  ].join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = new URL("./", import.meta.url);
  writeFileSync(new URL("V7_C_REGISTER.json", base), `${JSON.stringify(buildC(), null, 2)}\n`);
  writeFileSync(new URL("V7_B_REGISTER.json", base), `${JSON.stringify(buildB(), null, 2)}\n`);
  writeFileSync(new URL("V7_CLOSURE_APPEND.md", base), markdown());
  console.log(`V7 registers written: C=${C.length} B=${B.length}`);
}
