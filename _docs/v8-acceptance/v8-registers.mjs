// Kiorly for Business V8 addendum registers (P01-P10 capabilities, T01-T20 acceptance tests).
// Appended at the V6/V7 checkpoint on 16 Dec 2026. V6 E/X and V7 C/B registers are preserved unchanged.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const V8_VERSION = "V8-2026-12-16";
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

const P = [
  {
    id: "P01",
    title: "Business Balance",
    requirement:
      'Use "Kiorly Business Balance" / "رصيد كيورلي للأعمال". Redeem only for eligible Kiorly business services; scope funds to the authorized billing account, seller legal entity, country and currency. Support Clinic, Dental, Pharmacy, Lab, Radiology and Nursing plus approved shared bundles. No cash withdrawal, peer transfer, FX, patient payment, clinical referral rewards, provider payout settlement or cross-entity pooling. No patient financial information. Traceable refunds under approved policy. Do not represent a licensed wallet or assume a regulatory exemption; live operation blocked pending documented market-specific legal, provider, tax and finance reviews.',
    owner: "Kiorly Pay (marketplace) + shared/product ledgers + finance",
    existing: "Kiorly Pay ledger and product ledgers exist; no Business Balance account/lot/eligibility model proven.",
    delta: "Balance account, credit lots, eligible-services catalog, scope rules, refunds, live gate.",
    dependency: "P09; V7 C17; legal/finance/provider reviews (founder).",
    repos: ["kiorly-marketplace (apps/api/src/pay)", "kiorly-clinic (billing/ledger)", "products' ledgers", "kiorly-account"],
    contract: "Kiorly Pay ledger + product ledger contracts; missing Business Balance account/lot contract.",
    next: "Map every ledger writer and define the Business Balance account/lot contract.",
  },
  {
    id: "P02",
    title: "Funding and plan choice",
    requirement:
      "Offer a prepaid path prominently in Egypt plus V7 manual invoice payment, authorized external recurring debit and opted-in hybrid payment. Do not preselect an expensive plan, infer consent, hide affordable plans or silently switch tiers. Preserve preferences. Free Forever and eligible trials work without funding. Support choose-plan-first and top-up-first. A standalone deposit never activates a plan. A combined 'Top up and activate' needs a clearly accepted purchase quote. Show separate funding-only and funding-plus-purchase actions.",
    owner: "Kiorly for Business site (Account) + product checkout + Kiorly Pay",
    existing: "Plan catalog/public plans and account site exist; no prepaid funding path or combined quote proven.",
    delta: "Prepaid entry, quote-bound intent, separate actions, affordability gating.",
    dependency: "V7 C05/C07; P03; P04.",
    repos: ["kiorly-account (apps/kiorly-site)", "kiorly-marketplace (public plans / pay)", "product checkout surfaces"],
    contract: "kiorly.public-plans.v1 + product subscription/pay APIs; missing funding-intent/quote contract.",
    next: "Map plan-selection and checkout entry points; define the funding intent contract.",
  },
  {
    id: "P03",
    title: "Affordability and Smart Top-Up",
    requirement:
      "Calculate server-side for every product, bundle and term from the latest eligible quote, discounts, proration, tax, fees, add-ons, applied payments and currency precision. Check prerequisites separately. Apply eligible lots to eligible lines only; respect shared caps and reservations. Never count a coupon twice. Available = maximum eligible spend after restrictions, budgets and other-purpose holds. Include this invoice's own valid reservation once. Shortfall = max(0, remaining payable - applicable balance). Show expected remainder, unavailable funds and reasons. Disclose actual charge, net credit and excess when a minimum/fee changes the amount. Offer another route when exact funding is impossible; never round a debit up silently. Bind intent to account, actor, quote version, expiry, invoice, amount, currency and action; revalidate before spending. Expired quote/eligibility/balance change/cancel during funding preserves confirmed credit, explains change, requires a new decision; never silently debit extra. Charge status recoverable after tab close, redirect failure or device switch.",
    owner: "Account checkout + Kiorly Pay + pricing/entitlements",
    existing: "Pricing, plan quotes and public plans exist; no server-side affordability/smart top-up calculation proven.",
    delta: "Server calculation, eligible-lot selection, intent binding/revalidation, recoverable charge state.",
    dependency: "P01/P04/P07; V7 C05/C17.",
    repos: ["kiorly-account", "kiorly-marketplace (pay)", "product pricing/entitlements"],
    contract: "PlanPrice/quote contracts + Kiorly Pay; missing smart top-up/affordability contract.",
    next: "Map quote/pricing sources and define the affordability/shortfall contract.",
  },
  {
    id: "P04",
    title: "Funding options",
    requirement:
      "Quick amount, custom amount, exact subscription amount, shortfall only, multi-month, scheduled, low-balance auto top-up, corporate funding, controlled single-use vouchers, promotional/referral/compensation credits. Distinguish depositing enough for several months from buying a fixed term at locked pricing. Enforce market limits, velocity controls, role approvals, method eligibility and receipts. No arbitrary operator edits to balances. Evaluate cards, Meeza, mobile wallets (Vodafone Cash), Fawry, payment links, approved bank transfer and InstaPay separately; verify official docs and sandbox capabilities; show pending until verified; screenshots or user references never create spendable value; never claim unsupported integration.",
    owner: "Kiorly Pay + Account + marketplace growth",
    existing: "Pay adapters, payment links and provider capability layers exist; C08 register shows no proven recurring; no funding-option orchestration or voucher ledger.",
    delta: "Funding options, vouchers, scheduled/low-balance funding, method evidence.",
    dependency: "V7 C08 capability register; provider sandbox credentials (founder).",
    repos: ["kiorly-marketplace (pay, growth)", "kiorly-pay-contract", "kiorly-account"],
    contract: "Kiorly Pay method/capability + payment-link contracts; missing voucher/funding-schedule contract.",
    next: "Confirm provider docs/sandbox for each method; draft the funding-option contract.",
  },
  {
    id: "P05",
    title: "Runway",
    requirement:
      "Show full cycles covered per plan at current terms, next due date, first uncovered date and amount, 12-month gap, annual alternative and impact of adding staff/branches/products. Simulate dated price phases, expiring credits, planned commitments, reservations, shared budgets and usage in the billing time zone. Distinguish actual committed funds from hypothetical comparisons. Avoid double-counting the same funds across simultaneous subscriptions. Explain variable usage uncertainty. Free plans need no funding. Never present a projection as guaranteed pricing.",
    owner: "Account/planning + product pricing",
    existing: "Plan prices, price indexation and some projections exist; no runway calculation proven.",
    delta: "Runway simulator, dated phases, uncertainty explanation.",
    dependency: "P01/P03/P07/P08; price versions.",
    repos: ["kiorly-account", "kiorly-marketplace (plans)", "product pricing"],
    contract: "PlanPrice versions + eligibility catalog; missing runway contract.",
    next: "Map dated price sources and define the runway calculation contract.",
  },
  {
    id: "P06",
    title: "Renewal and funding permissions",
    requirement:
      "Separate revocable permissions for balance renewal, scheduled external funding, threshold funding, ordinary V7 direct debit and hybrid shortfall debit; store scope, amount/calculation, caps, cadence, instrument ref, policy version, actor, timestamps and proof; recheck at dispatch. Balance renewal never enables card charging. Cancellation, remaining obligations and future schedules visible; no default opt-in. Balance-only renewal consumes the exact full amount when available; if short, leave funds intact unless explicitly reserved, show the gap, offer manual funding and use V7 reminders/grace/protected access. Subsequent funding re-evaluates only a still-authorized unpaid obligation; respect cancellation/expiry; never run V7 external retries for a balance-only shortfall; no silent partial renewal, negative balance or automatic downgrade; preserve safety, records and permitted exports. Hybrid holds eligible balance and charges only the authorized remainder directly to the invoice; finalize both allocations exactly once on success; release/retain holds per disclosed policy on definitive failure; unknown external status blocks competing collection and reconciles before retry; late capture after hold loss or concurrent payment preserves the movement and resolves excess via V6 FIN-05; the same external payment is never both top-up and invoice payment. Auto top-up is a distinct obligation with threshold/target/fixed amount, per-event/cumulative limits, cooldown, mandate and explicit notifications; one in-flight request per trigger, crossing-based rearming, hard stop after repeated failure; never retrigger from pending credits, unchanged low balance, hold churn or duplicate events; persisted priority policy resolves scheduled/manual/hybrid collisions; show independent scheduled deposits; no cascading debit loop.",
    owner: "Kiorly Pay + product subscription billing + commerce kernel",
    existing: "SubscriptionEngine auto-renew/forced/runDaily, BillingChargePort saved-method MIT consent guards; no balance-renewal or hybrid permissions.",
    delta: "Permission records, balance-only/hybrid allocation, auto top-up obligation, priority policy.",
    dependency: "P01/P03/P07/P09; V7 C01/C02/C17.",
    repos: ["kiorly-marketplace (pay)", "kiorly-clinic (subscriptions)", "kiorly-commerce-kernel", "products"],
    contract: "SubscriptionEngine/BillingChargePort + Pay product API; missing balance-renewal/hybrid permission contract.",
    next: "Map existing renewal dispatch and define the separate permission contract.",
  },
  {
    id: "P07",
    title: "Corporate budgets and reservations",
    requirement:
      "Shared eligible business balance with branch/product budgets, delegated limits, approval thresholds, renewal priorities and a stable tie-breaker. Budget allocation grants spending rights without creating funds. A reservation earmarks existing eligible lots for an invoice or future renewal. Display total, held, pending, available and expiry separately. Protect reserved value from SMS/WhatsApp/usage. Validate credit expiry against intended service dates. Release/resize holds on cancellation, plan change, expiry and finalization. Show conflicts and require authority to change priority. Prevent two branches spending the final unit simultaneously.",
    owner: "Kiorly Pay/ledger + enterprise org (Account/products)",
    existing: "Enterprise org/policy and multi-branch shells exist; no corporate budget or reservation model proven.",
    delta: "Budget rights, reservations, priority/tie-breaker, concurrency.",
    dependency: "P01/P09; F16/F17; enterprise org contracts.",
    repos: ["kiorly-marketplace", "kiorly-account", "kiorly-clinic (enterprise-org)"],
    contract: "Enterprise org/roles + ledger; missing budget/reservation contract.",
    next: "Map enterprise org ownership and define budget/reservation semantics.",
  },
  {
    id: "P08",
    title: "Eligible services and incentives",
    requirement:
      "Integrate subscriptions, seats, branches, cross-product bundles, approved usage packs, storage, messaging, add-ons, training, premium support and integrations through a versioned eligibility catalog. Marketplace promotion only if separately approved and supported. Avoid duplicate charging for a prepaid pack and its included usage. Support first-funding, seasonal, loyalty, referral, win-back and volume offers via V7 campaigns. Control allocation order, redemption limits, eligibility, expiry, exclusions, budget ceiling, stacking and clawbacks. Gifts separate from paid value. Synthetic fixtures only: 500/0, 1000/30, 3000/150, 5000/350, 10000/1000. No commercial publication. Do not silently expire paid funds or force refunds into promotional credit.",
    owner: "Account/marketplace commercial + products",
    existing: "Campaigns/price-indexation/coupon surfaces exist in part; no eligibility catalog or lot policy proven.",
    delta: "Eligibility catalog, incentive lot policy, stacking/clawbacks.",
    dependency: "V7 C18; P01/P09.",
    repos: ["kiorly-marketplace (growth/commercial)", "kiorly-account", "products"],
    contract: "Control Center commercial + campaign contracts; missing eligibility-catalog contract.",
    next: "Map existing campaign/coupon rules and define the eligibility catalog.",
  },
  {
    id: "P09",
    title: "Balance integrity and accounting",
    requirement:
      "Immutable balanced postings with exact currency units, unique business references and reversal links. Track source lots (paid, promotional, referral, compensation, approved refund). Pending/reserved/available are states or projections, never extra balances. Maintain an auditable chain: external transaction -> funding entry -> lot -> hold -> consumption -> invoice -> entitlement -> refund -> settlement -> adjustment. Verify account and currency on every transition. Scope idempotency keys, reject conflicting payloads, transactional concurrency controls, durable delivery, deduplicated consumers, auditable retries. Rebuild projections from entries and compare periodically; stale UI/cache cannot authorize spend. Separate funding confirmation, service purchase, cash settlement and revenue recognition. Issue funding evidence and service documents without duplicating tax, cash, revenue or MRR. Reconcile opening + funded + granted - spent - expired - reversed - returned = closing per currency/credit class; holds change availability only. Link V7 recognition/provider reconciliation to V6 exceptions. Preserve closed periods. Test partial refunds to original sources, proportional promo reversals, disputes after spending, cancelled services, orphan deposits, unused balance on closure. Deficits go to reviewed exceptions. Never erase history, mint credit twice or seize unrelated funds.",
    owner: "Shared ledger/Kiorly Pay + finance (Clinic accounting periods #235)",
    existing: "Shared ledger, V5 per-currency money closure and accounting periods exist; no Business Balance lots/projection model.",
    delta: "Lot ledger, holds/consumption, reconciliation, recognition links.",
    dependency: "P01; V7 C03/C17; F06/F17.",
    repos: ["kiorly-marketplace (pay-ledger)", "kiorly-clinic (enterprise/billing)", "kiorly-account"],
    contract: "Ledger/journal + period lock; missing Business Balance lot/hold contract.",
    next: "Map ledger writers and define immutable lot/hold postings.",
  },
  {
    id: "P10",
    title: "Experience and operations",
    requirement:
      'Arabic RTL and English mobile and desktop within V7 self-service. Clear labels (e.g. "اشحن الرصيد", "اشحن الفرق وفعّل الباقة", "جدّد من الرصيد فقط", "سجل المعاملات"). Show masked sources, current/pending plans, spendable vs restricted amounts, reservation details, renewal funding order and exact dates. Accessible confirmations, cancel paths, searchable statements, download, support reference, dispute status. Test 360px, large type, keyboard, slow network, multiple tabs. No sensitive values in analytics, URLs or logs. Use existing admin contracts for market rules, caps, campaign approvals, audit, policy rollback and scoped suspension. Independently pause funding, auto dispatch and new spending while retaining inbound confirmations, reconciliation and support visibility. Measure plan-view to funding to activation, shortfall completion, renewal success, days of coverage, outstanding paid balances, promo utilization, funding failure, duplicate attempts, payment cost, pending age, expired holds and unresolved variances. Distinguish deposits from subscription revenue in every owner report. Alert on discrepancies, stalled credits, double captures and entitlement drift with a named owner and recovery instructions.',
    owner: "Kiorly for Business site (Account) + product UI + Control Center ops",
    existing: "Business site plans/calculators exist; V7 C07 billing portal is not built; no Business Balance UI or ops.",
    delta: "Balance/top-up UI, operations controls, metrics and alerts.",
    dependency: "P01-P09; V7 C07; Control Center contracts.",
    repos: ["kiorly-account (apps/kiorly-site)", "product web apps", "kiorly-marketplace (ops/Control Center)"],
    contract: "Existing Control Center admin contracts; missing funding/top-up operation contract.",
    next: "Inventory current Business billing UI and operations surfaces; no competing console.",
  },
];

const T = [
  { id: "T01", title: "Usable balance and shortfall previews", requirement: "2500 paid + 250 eligible promo = 2750 usable; Solo 699 leaves 2051, Team 1599 leaves 1151, Business 2999 needs 249; independent previews; if promo ineligible for Business the gap becomes 499.", next: "write controlled preview fixture" },
  { id: "T02", title: "Gap top-up and single activation", requirement: "Choose Business, pay the 249 gap and activate once: one funding receipt, one service invoice, zero eligible funds left, no secondary direct debit. Repeat with funding only and verify no purchase.", next: "write funding/purchase fixture" },
  { id: "T03", title: "Balance-only renewal runway", requirement: "With 3000 and Solo 699, four authorized cycles leave 2301, 1602, 903, 204; fifth requires 495; keep 204, zero external debit attempts; add 495 and verify one authorized recovery.", next: "write renewal sequence fixture" },
  { id: "T04", title: "Runway alternatives", requirement: "With 10000 and constant 699/1599/2999 show 14, 6 and 3 full monthly cycles; repeat with expiring bonus, future price change and annual comparison.", next: "write runway fixture" },
  { id: "T05", title: "Reservation accounting", requirement: "Reserve 1599 from 2000: available 401; reject unrelated spend of 402; consume the reservation exactly once; repeat with cancellation and expiry in separate runs.", next: "write reservation fixture" },
  { id: "T06", title: "Concurrent credit spending", requirement: "Concurrent branch requests, repeated clicks and two scheduler workers race for the same credit; use an actual overlap barrier; prove no overspend, priority compliance and stable replay.", next: "barrier concurrency fixture" },
  { id: "T07", title: "Duplicate callback and worker crash", requirement: "Callback arrives twice, stale failure follows success, and a worker crashes after posting: one credit, one intended purchase, projections reconstructed to match the ledger.", next: "fault-injection fixture" },
  { id: "T08", title: "Unverified funding", requirement: "Pending transfer, canceled redirect and mismatched currency/account/amount: no spend before authoritative evidence; resolve discrepancies without losing confirmed funds.", next: "negative-path fixture" },
  { id: "T09", title: "Quote expiry during funding", requirement: "Quote expires or price changes while external funding succeeds: preserve credit, show an updated quote, require reconfirmation, never charge extra automatically.", next: "version/expiry fixture" },
  { id: "T10", title: "Permission revocation", requirement: "Revoke each permission independently before dispatch and during an in-flight operation: no new unauthorized attempts; a balance-only account never invokes external debit.", next: "permission matrix fixture" },
  { id: "T11", title: "Hybrid renewal split", requirement: "Hybrid invoice 699 with 204 balance: hold 204 and debit exactly 495 externally; test success, decline, additional authentication, timeout, late success and concurrent manual payment.", next: "hybrid fixture" },
  { id: "T12", title: "Auto top-up thresholds and collisions", requirement: "Cross a low-balance threshold repeatedly during a provider delay; collide with scheduled funding and V7 retry; verify approved limits, one eligible funding action and no loop.", next: "top-up collision fixture" },
  { id: "T13", title: "Voucher, referral and campaign conflicts", requirement: "Concurrent voucher redemption, duplicate referral qualification, promotion cap exhaustion, campaign rollback and forbidden stacking with V7 trial discounts; verify original terms and traceable reversals.", next: "incentive conflict fixture" },
  { id: "T14", title: "Multi-product budget and pack allocation", requirement: "Fund two products under one eligible payer; allocate branch budgets, change priorities, attempt cross-entity use, exhaust a prepaid message pack; verify no accidental renewal starvation or duplicate usage charge.", next: "multi-product fixture" },
  { id: "T15", title: "Refund, chargeback and closed period", requirement: "Partial refund with mixed paid and promo lots, chargeback after spend and adjustment after day close; reconcile opening to closing, paid liability, exception status and recognition without modifying closed entries.", next: "accounting fixture" },
  { id: "T16", title: "Free Forever, trial and lifecycle with unused funds", requirement: "Free Forever, trial expiry, pause, upgrade, downgrade and cancellation with unused funds: no implied consent, lost balance, hidden paid transition or removal of safety access.", next: "lifecycle fixture" },
  { id: "T17", title: "Authorization and tenant isolation", requirement: "Server restrictions for revoked finance roles, unrelated tenants, patient identities and separate currencies across checkout, statements, exports, holds and refunds; prove no patient funding source is available.", next: "authorization fixture" },
  { id: "T18", title: "Amount, fee and rounding edges", requirement: "Funding minimums, fees, tax rounding, zero and negative inputs, maximum values, stale budgets, Arabic digits and shortfalls of one minor unit: no hidden rounding or unauthorized overfunding.", next: "boundary fixture" },
  { id: "T19", title: "Dispatch pause, replay and projection rebuild", requirement: "Disable dispatch during pending funding, restart workers, replay queue and restore projections from a synthetic snapshot with outbound effects isolated; reconcile before any new attempt; rollback preserves valid credits.", next: "recovery fixture" },
  { id: "T20", title: "Hosted sandbox top-up and renewal", requirement: "Complete hosted plan selection through real provider sandbox funding, invoice, entitlement reload, second balance-only renewal and statement match; identify unsupported settlement stages separately; demonstrate the manual alternative on a non-recurring method.", next: "hosted sandbox run; provider access required" },
];

const P_EVIDENCE = {
  P03: "Partial: pure businessBalanceAffordability core merged in @kiorly/commerce-kernel 0.1.4 (PR #208; T01/T05-style fixtures). Ledger writer, funding-intent, provider funding, product adoption and hosted proof pending.",
  P09: "Partial: pure eligibility/shortfall fixture core merged in @kiorly/commerce-kernel 0.1.4 (PR #208). Immutable lot/hold ledger writer, reconciliation and recognition links pending.",
};
const P_PR = { P03: "PR #208 (partial)", P09: "PR #208 (partial)" };

export const P_REGISTER = P.map((p) => ({
  ...p,
  status: "MAPPING_REQUIRED",
  evidence: P_EVIDENCE[p.id] ?? null,
  pr: P_PR[p.id] ?? null,
  deployedSha: null,
}));
export const T_REGISTER = T.map((t) => ({
  ...t,
  owner: "V8 balance/funding owners (see P01-P10)",
  status: "NOT_STARTED",
  evidence: null,
}));

export function buildP() {
  return {
    registerVersion: V8_VERSION,
    family: "V8-P",
    authority: "Kiorly for Business V8 addendum (16 Dec 2026)",
    counts: { P: P_REGISTER.length },
    statusVocabulary: STATUS_VOCABULARY,
    capabilities: P_REGISTER,
  };
}
export function buildT() {
  return {
    registerVersion: V8_VERSION,
    family: "V8-T",
    authority: "Kiorly for Business V8 addendum (16 Dec 2026)",
    counts: { T: T_REGISTER.length },
    statusVocabulary: STATUS_VOCABULARY,
    tests: T_REGISTER,
  };
}
export function markdown() {
  const pRows = P_REGISTER.map(
    (p) => `| ${p.id} | ${p.title} | ${p.status} | ${p.owner} | ${p.dependency} | ${p.next} |`,
  ).join("\n");
  const mapRows = P_REGISTER.map(
    (p) => `| ${p.id} | ${p.repos.join("; ")} | ${p.contract} | ${p.existing} | ${p.delta} |`,
  ).join("\n");
  const tRows = T_REGISTER.map(
    (t) => `| ${t.id} | ${t.title} | ${t.status} | ${t.requirement} | ${t.next} |`,
  ).join("\n");
  return [
    "",
    "## 10. V8 addendum — Kiorly Business Balance, top-ups, affordable plan selection and prepaid renewal",
    "",
    "Appended at the V6/V7 checkpoint (16 Dec 2026). V6 E01–E20/X01–X08 and V7 C01–C18/B01–B24 are preserved unchanged; V8 results are separate.",
    "Machine-readable registers: [V8_P_REGISTER.json](./v8-acceptance/V8_P_REGISTER.json) and [V8_T_REGISTER.json](./v8-acceptance/V8_T_REGISTER.json).",
    "All P entries start `MAPPING_REQUIRED`, T entries `NOT_STARTED`. No Business Balance is live; live operation stays blocked pending legal, provider, tax and finance reviews.",
    "",
    "### P01–P10 capabilities",
    "",
    "| ID | Capability | Status | Owner area | Dependency | Next action |",
    "|---|---|---|---|---|---|",
    pRows,
    "",
    "### P mapping (first pass — leads to verify)",
    "",
    "| ID | Repositories | Contract / missing interface | Existing behavior | Remaining delta |",
    "|---|---|---|---|---|",
    mapRows,
    "",
    "### T01–T20 acceptance",
    "",
    "| ID | Test | Status | Requirement | Next action |",
    "|---|---|---|---|---|",
    tRows,
    "",
    "Completion contract: core prepaid purchase and renewal across all six products, monthly and annual terms, Arabic and English; record tested combinations and direct provider evidence separately from fixtures. Never represent a mock as a provider pass.",
    "",
  ].join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = new URL("./", import.meta.url);
  writeFileSync(new URL("V8_P_REGISTER.json", base), `${JSON.stringify(buildP(), null, 2)}\n`);
  writeFileSync(new URL("V8_T_REGISTER.json", base), `${JSON.stringify(buildT(), null, 2)}\n`);
  writeFileSync(new URL("V8_CLOSURE_APPEND.md", base), markdown());
  console.log(`V8 registers written: P=${P_REGISTER.length} T=${T_REGISTER.length}`);
}
