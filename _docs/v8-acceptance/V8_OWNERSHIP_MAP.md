# V8 ownership map (read-only first pass, 16 December 2026)

Scope: Kiorly for Business balance, top-ups, affordable plan selection and prepaid renewal.
This is a **read-only map** of existing owners and contracts, made before any V8 code. It is a
lead to verify, not a claim that a capability is complete or deployed. Source tips inspected:
workspace `273624bb`, Clinic `d65e1e59`, marketplace `bc4d7815`, account `f61a1db8`,
contracts `23d9d5dd` (product mains may move; re-check before relying on a line).

## 1. Ownership table

| Domain | Owner repo / service | Key paths (current) | Contract / entry | V8 relevance and gap |
|---|---|---|---|---|
| Kiorly Pay orchestration | `kiorly-marketplace` (`apps/api/src/pay`) | `orchestration/pay-orchestrator.service.ts`, `routing.ts`, `control-plane.ts`, `adapter-registry.ts`, `adapters/` | Kiorly Pay product API; `@kiorly/pay-contract` | The only payment orchestrator; V8 top-up and hybrid renewals must extend it. Balance/top-up obligation is not modelled. |
| Pay contracts | `kiorly-pay-contract` | `src/capabilities.ts`, `recurring.ts`, `methods.ts`, `manifest.ts`, `psp-vendors/manifests.ts`, `wallet.ts`, `links.ts` | Capability ids, eligibility layers, token/mandate refusals, provider manifests | Already carries MIT consent, mandate limits, non-portability, capability layers. Reuse; do not invent a second token/mandate model. |
| Provider adapters | `kiorly-marketplace` + `kiorly-pay-contract` | marketplace `pay/orchestration/adapters/kashier.ts`; pay-contract `psp-vendors/{paymob,fawry,stripe}.ts` | Provider manifests + adapter registry | C08 register (16 Dec) shows no vendor `SANDBOX_VERIFIED`; recurring is NOT_IMPLEMENTED for Paymob, CIT-only Fawry, not declared Stripe (not an Egypt option). |
| Ledger | `kiorly-marketplace` (`pay/ledger.ts`, `pay-ledger.ts`), product ledgers, `kiorly-commerce-kernel/src/ledger.ts` | Pay ledger books; Clinic `billing/patient-money.ts`, `credits/`, `enterprise/overpayment.core.ts`; commerce-kernel `ledgerBalances` / `LedgerPort` / credit wallet / settlement | Ledger/journal contracts; no Business Balance account/lot contract yet | V8 P01/P09 must add a Business Balance account and credit lots **inside** the existing ledger ownership. Patient credit/patient money must stay separate and is not an eligible V8 source. |
| Invoices | Clinic `apps/api/src/invoices/`, `billing/`, `billing-platform/`; commerce-kernel lifecycle invoices; marketplace `finance-documents/` | `billing.controller.ts`, `billing.service.ts`, `subscriptionInvoice` model in product stores; kernel `InvoiceRow` | Product invoice + payment API; `kiorly.public-plans.v1` for catalog | One service invoice must link funding receipt and purchase; no second invoice writer. Balance funding evidence is distinct from the service invoice. |
| Subscriptions and schedulers | Clinic `apps/api/src/subscriptions/` (local product lifecycle); `kiorly-commerce-kernel/src/lifecycle.ts` (shared) | Clinic `subscription.service.ts`, `subscription-renewal.service.ts`, `subscription-lifecycle.scheduler.ts`, `dunning.scheduler.ts`, `dunning-config.ts`, `subscription-policy.ts`, `subscription-proration.ts`, `trial-activation.ts`; kernel `SubscriptionEngine` (`ensure`, `runDaily`, `applyRenewalOutcome`, `setAutoRenew`, `setPaymentMethod`) | SubscriptionStore + SubscriptionPolicy + Kiorly Pay billing-charge port | One owner per obligation: do not add a second renewal scheduler. V8 adds balance-only/hybrid permission branches inside the same engine/product owner. |
| Entitlements | `kiorly-commerce-kernel/src/plans.ts`; Clinic `entitlements/`; marketplace plan/flag surfaces | kernel `PlanCatalog`, `decideEntitlement`, `checkLimit`, `KernelEntitlements`; Clinic `entitlement-overlay.port.ts`, `entitlements.service.ts`; flag catalogue | Plan/entitlement contracts; flags | Free Forever and paid entitlements already flow through the overlay. A standalone top-up must never grant a plan; only a purchase/activation may change rights. |
| Pricing | Account `apps/kiorly-site/src/plans.ts` / `commercial.ts`; marketplace `site-plans/`, public plans API; Clinic `plans/`; commerce-kernel `price-book.ts` | Account plan cards/quote; marketplace `kiorly` plan surfaces; Clinic `price-indexation.service.ts`; kernel `resolvePrice`, `nextPrice` | PlanPrice + maker/checker publication; `kiorly.public-plans.v1` | V8 affordability/shortfall must read the same versioned price/quote. No duplicate price logic. PRICE-01 regression already fixed (Account test 4/4). |
| Jobs | Clinic `*.scheduler.ts` (subscriptions, plans, credits, billing-platform, messaging, no-show, etc.); marketplace `common/job-scheduler.ts`, `growth/campaigns/campaign-scheduler.service.ts` | Locks/leases are product-owned | Existing scheduler ownership per product | V8 top-up/auto-dispatch/hold expiry must have a named owner and a persisted priority policy; never run two collectors for the same invoice. |
| Messaging | `kiorly-marketplace` (`messaging/`, `comms/`) — the Kiorex MessagingHub per ADR-101; shared `commsClient` in engines; product `comms-hub`/outbox | Product outbox dispatchers; marketplace hub | ADR-101; `@kiorly/contracts` communication contracts | V8 notifications (receipts, top-up, grace) go through the hub with dedupe and channel controls. No direct provider send. |
| Identity | `kiorly-account` Passport + product auth/roles | Passport OIDC/claims; product guards; Control Center roles | Passport contracts, `FORBIDDEN_*` guards, Control Center roles | Funding permissions are additional explicit records (separate from identity/roles). Role checks still required at every funding/purchase action. |
| CRM | `kiorly-marketplace` `leads/`, `growth/`, `provider-*`; Control Center CRM contracts | Lead attribution, campaigns, provider success | Control Center/CRM contracts | V8 incentives/referrals/vouchers must extend V7 campaign/CRM contracts, not create a parallel engine. |
| Finance and accounting | Clinic `financial-intelligence/`, `enterprise/`, `billing/`, `ops-depth/`; marketplace `revenue-assurance/`, `finance-documents/`, `pay/pay-reconcile.service.ts`, `pay/pay-ledger.ts` | Daily close, accounting periods (#235), reconciliation service, overpayment core | Ledger + period lock + Control Center finance contracts | P09 must link funding lots to service purchase and V7 recognition/reconciliation; closed periods stay untouched; exceptions via F06/F21. |
| Admin contracts | `kiorly-marketplace` Control Center (`apps/api/src/ops`, `apps/ops` SPA) + `kiorly-contracts` flags | Existing admin APIs/workspaces; flag catalogue | Control Center contracts (no second admin console) | Market rules, caps, campaign approvals, audit, rollback and scoped suspension must use existing Control Center contracts; missing owner interfaces are recorded as contract gaps. |
| Business Balance (V8 new) | **Not built** | — | Missing: account/lot/hold/consumption contract | Future capability must extend the existing ledger and pay orchestrator. It is not a licensed wallet; live use is blocked pending legal, provider, tax and finance reviews. |

## 2. Invariants to hold from the first V8 commit

1. One writer per financial object; one scheduler owner per obligation; one financial ledger per accounting scope.
2. No second billing system, account identity, general ledger, scheduler or admin console.
3. Business Balance funds are scoped to the authorized billing account, seller legal entity, country and currency; no cross-entity pooling, peer transfer, FX, cash withdrawal, patient payment or provider-payout settlement.
4. Patient financial records are never an eligible funding source and never appear in business balance screens, analytics, URLs or logs.
5. A standalone deposit never activates a plan. Purchase activation requires an accepted quote. No inferred consent or preselected expensive plan.
6. Balance-only renewal never triggers external collection. Hybrid renewal holds eligible balance and charges only the authorized remainder; the same external payment is never both a top-up and an invoice payment.
7. Free Forever and eligible trials work without funding; safety access and records survive non-payment.

## 3. First-slice dependency map (P02/P03/P06/P09)

| Step | Existing owner to extend | Contract gap to publish |
|---|---|---|
| Account selects plan; server computes eligible monthly/annual price and shortfall | Account plan/quote + PlanPrice/quote contract | Funding-intent bound to account, actor, quote version, expiry, invoice, amount, currency and action |
| Owner funds the shortfall through a supported sandbox method | Kiorly Pay orchestration + provider adapter | Funding obligation/attempt and receipt contract; pending/confirmed/reversed states |
| Confirmed funding credits Business Balance | Existing ledger owner (Kiorly Pay ledger) | Balance account, credit lot (paid/promo/referral/compensation/refund), immutable postings, hold/consumption |
| Plan purchased once; invoice and entitlements | Product subscription owner + PlanPrice + entitlement overlay | Purchase quote acceptance; service invoice; link to funding entry and entitlement period |
| Balance-only renewal opt-in | SubscriptionEngine / product scheduler | Separate revocable balance-renewal permission; no external debit authority |
| Hosted refresh and statements | V7 C07 self-service portal | Read model over authoritative projections; reload-safe state |

## 4. Open questions that must be answered before live operation

- Which existing ledger book owns Business Balance by seller entity and currency, and who is its single writer?
- What is the authoritative refund policy for paid vs promotional lots, and who approves exceptions?
- Which provider sandbox (if any) supports the intended Egyptian recurring/top-up methods? Until then C08/T20 stay `BLOCKED_EXTERNAL`.
- Which Control Center contract owns market caps, velocity limits, voucher budgets and rollback?
- Which legal, tax and finance reviews must be documented before any live use (P01)? No licensed-wallet claim is made.
