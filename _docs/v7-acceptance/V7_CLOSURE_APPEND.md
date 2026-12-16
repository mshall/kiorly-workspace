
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
| C08 | Payment Orchestration | MAPPING_REQUIRED | Kiorly Pay (marketplace) + pay-contract | Founder-provided sandbox credentials per provider. | Inspect pay adapters and draft the capability matrix from documented support. |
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
