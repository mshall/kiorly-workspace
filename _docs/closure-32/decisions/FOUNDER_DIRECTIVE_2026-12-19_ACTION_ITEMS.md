# KIORLY — FOUNDER DECISIONS AND IMPLEMENTATION DIRECTIVE (Action Items register, December 2026)

**Received:** 19 Dec 2026 (Asia/Dubai, ~02:19 local / 2026-12-18 22:19Z) · **Reference workbook:** `action-items-2026-12-18-2211.xlsx`
**Scope:** all **63 pending decisions** of the Action Items register (D-14, D-15, D-20, D-28, D-30–D-33, D-34–D-63, D-64–D-73, D-74–D-76, D-77–D-83, D-85–D-89).
**Preserved:** all previously decided items (29 recorded approvals in `CLOSURE32_OPEN_DECISIONS_2026-12-17.md` §0.1, incl. D-01, D-90, D-91, D-92) remain approved; the founder refers to "30 previously decided items" in the workbook export. Do not reopen existing decisions unnecessarily.

## Classification scheme (as directed)

APPROVED_IMPLEMENTATION · APPROVED_TEST_ONLY · APPROVED_POLICY_DIRECTION · APPROVED_PLANNING_ONLY · CONDITIONAL_APPROVAL · EXTERNAL_APPROVAL_REQUIRED · PRODUCTION_NOT_AUTHORIZED · DEFERRED_WITH_REASON

An approval in one category is **never** an approval in another. Engineering implementation approval ≠ synthetic TEST activation ≠ commercial policy direction ≠ controlled pilot ≠ production activation ≠ external clinical/legal/financial approval.

## Per-decision classification (founder directive, 19 Dec 2026)

| ID | Directive decision (summary) | Classification |
|---|---|---|
| D-14 | Dental: approve complete functionality for isolated AWS TEST with synthetic data; resolve flag discrepancies, verify package visibility/entitlements; no commercial GA claim | APPROVED_TEST_ONLY |
| D-15 | Data-use matrix: implement M1–M16 (purpose limitation, consent, minimisation, retention, access restrictions, auditability, role classes); prepare DPO/legal records; no fabricated legal approval; real-data activation behind external gates | APPROVED_IMPLEMENTATION |
| D-20 | Commission terms: every commission charge/contractual claim keeps an immutable applicable terms version and fee calculation snapshot; preserve historical calculations | APPROVED_IMPLEMENTATION |
| D-28 | WhatsApp booking: synthetic AWS TEST activation with sandbox/simulated messaging; no real customer messages; reconcile configuration and inventory | APPROVED_TEST_ONLY |
| D-30 | Nursing/Home Visits: activate in AWS TEST with synthetic locations, patients, providers | APPROVED_TEST_ONLY |
| D-31 | Visit Tracking: activate in AWS TEST with synthetic data and safe dependencies | APPROVED_TEST_ONLY |
| D-32 | Growth experiments/analytics dependencies: synthetic TEST activation only | APPROVED_TEST_ONLY |
| D-33 | Referral fraud controls: synthetic TEST activation; real tracking/enforcement behind gates | APPROVED_TEST_ONLY |
| D-34 | Register all 24 identified unregistered flags and discover any additional ones; assign ownership, purpose, classification, lifecycle, default, dependencies, cleanup; do not silently delete active functionality | APPROVED_IMPLEMENTATION |
| D-35 | 36 SAFE_TO_ENABLE_ON_TEST flags: founder approval for activation in AWS TEST only with synthetic data after revalidating dependencies/effects; no real payments, communications, production resources, real medical data or external irreversible operations; verify runtime behaviour | APPROVED_TEST_ONLY |
| D-36 | i18n: enable Arabic, English, French, Spanish by default on eligible TEST surfaces; fix fixtures/config instead of disabling valid language functionality; measure completeness / identify content needing professional review | APPROVED_TEST_ONLY |
| D-37 | Feature flag scope: hierarchical availability Global → Environment → Market → Product → Plan → Organization → Branch → Role → User; deterministic inheritance/overrides; never bypass authorization, clinical safeguards or commercial entitlements | APPROVED_IMPLEMENTATION |
| D-38 | Cloud billing: use existing authorised read-only billing access; manual CSV ingestion when API unavailable; no privileged credentials, no IAM broadening, no public exposure | APPROVED_POLICY_DIRECTION |
| D-39 | Cost allocation: direct attribution where possible; shared costs via measured resource drivers; explicit unallocated category; internal target ≥95% attributable with transparent reconciliation; no fabricated measurements | APPROVED_POLICY_DIRECTION |
| D-40 | Disaster recovery engineering objectives: financial transactions RPO 0 / RTO 15 min; identity & Passport RPO 5 / RTO 30; medical records/booking/inventory/financial management RPO 5 / RTO 30; provider websites RPO 1h / RTO 2h; analytics RPO 24h / RTO 8h; authorised isolated synthetic restore drills; no achieved claim without measured evidence | APPROVED_PLANNING_ONLY |
| D-41 | Database & HA: approve managed DB / scalable HA architecture for future commercial operations; verify Clinic Multi-AZ by read-only evidence; keep TEST cost-efficient; prepare IaC and cost comparisons; do not provision expensive new infra or modify production; preserve Egypt Huawei Cloud / AWS TEST strategy | APPROVED_POLICY_DIRECTION |
| D-42 | Operational ownership: interim accountable founder and engineering owner Mohamed Shall; role placeholders for future on-call/infrastructure/security/database/financial owners; do not invent employees/support coverage | APPROVED_POLICY_DIRECTION |
| D-43 | Keycloak: isolated self-hosted AWS TEST implementation and verification; preserve existing working identity access; reversible provider selection; no production identity cutover, no destroying identity records/credentials | APPROVED_TEST_ONLY |
| D-44 | Security: least privilege, explicit authorization, default-deny | APPROVED_IMPLEMENTATION |
| D-45 | Review and adjudicate all 660 Clinic route-to-role operations; clinical access needs legitimate care relationship, assignment, purpose, scope; no blanket record access for nurses/doctors | APPROVED_IMPLEMENTATION |
| D-46 | Branch-level and organization-level boundaries for clinical roles; explicit authorized cross-branch assignments and audited emergency access | APPROVED_IMPLEMENTATION |
| D-47 | Record-type, role and purpose-based access; cross-provider sharing requires patient authorization, scoped records, expiry, revocation | APPROVED_IMPLEMENTATION |
| D-48 | Support staff minimum operational info by default; mask sensitive healthcare/identity information; exceptional access justified, time-limited, authorized, audited | APPROVED_IMPLEMENTATION |
| D-49 | Navigation visibility and backend authorization are separate; hiding a tab is not enforcement; implement explicit permission overrides | APPROVED_IMPLEMENTATION |
| D-50 | Empty `allowedClinicIds` = NO ACCESS; missing scope fails closed; all-branch access needs explicit authorized scope; audit and migrate valid integrations before enforcing changed behaviour | APPROVED_IMPLEMENTATION |
| D-51 | Export-type and field-level authorization, expiring download links, watermarking where appropriate, audit logging, scoped tokens | APPROVED_IMPLEMENTATION |
| D-52 | Privileged MFA enrollment/verification with isolated synthetic administrator TEST accounts; preserve authorized admin access; prevent founder lockout | APPROVED_TEST_ONLY |
| D-53 | Additional roles may grant explicitly approved capabilities through the authoritative authorization matrix; sensitive primary-role-only capabilities restricted unless explicit policy; separation of duties and explicit denials | APPROVED_IMPLEMENTATION |
| D-54 | Bounded offline access, session-level revocation, revalidation on reconnect, cancellation of unauthorized pending actions; stale offline permissions never authorize high-risk operations | APPROVED_IMPLEMENTATION |
| D-55 | Link revocation, watermarking where appropriate, per-download auditing; document that previously downloaded copies cannot always be remotely revoked | APPROVED_IMPLEMENTATION |
| D-56 | Configurable discount approval thresholds (initial planning defaults): Sales Rep 5%, Sales Manager 10%, Commercial Director 20%, Founder/executive case-specific; prevent unauthorized stacking and uncontrolled below-cost pricing | APPROVED_POLICY_DIRECTION |
| D-57 | 75% gross margin internal planning objective; calculate break-even and actual contribution margin per product/segment; not represented as achieved | APPROVED_PLANNING_ONLY |
| D-58 | Hybrid subscription pricing: base organization subscription + configurable included capacity + optional incremental entitlements per product (Clinic org + clinicians; Dental org + clinicians/chairs; Pharmacy branch + POS capacity; Laboratory branch + usage bands; Radiology branch + equipment/usage; Nursing org + active service providers; Enterprise configurable agreement) | APPROVED_POLICY_DIRECTION |
| D-59 | Centralized versioned pricing catalogue; research current Egypt competitors; model the 20% price advantage against cheapest comparable viable offering with cost/feature/margin analysis; no unsupported published prices; propose amounts and identify conflicts | APPROVED_IMPLEMENTATION |
| D-60 | Add-ons, usage metering, bundles, entitlement enforcement, overage billing; configurable TEST prices and simulated collection; real overage charges disabled until final pricing approval | APPROVED_IMPLEMENTATION |
| D-61 | Fair unused-value credit on eligible downgrades: transparent prorated calculations and auditable subscription credit ledger; prevent double credits and unintended cash withdrawal | APPROVED_IMPLEMENTATION |
| D-62 | Configurable payment-processing fees, commission rules and tax configuration; direct provider-generated bookings default to zero marketplace acquisition commission; no real commission collection, tax, custody or settlement without approvals | APPROVED_IMPLEMENTATION |
| D-63 | 90-day standard initial free trial; temporary pause/restoration under configurable policy; founding offer 25% monthly / 40% annual discount; configurable, time-bounded, non-stacking by default; no universal 180-day trials or automatic 24-month price locks; approved exceptions via commercial controls; prevent repeated trial abuse | APPROVED_POLICY_DIRECTION |
| D-64 | Primary acquisition/customer entity is the Provider Organization; identify the authoritative organization system of record; no duplicate provider registries | APPROVED_POLICY_DIRECTION |
| D-65 | Versioned active usage per vertical (Clinic completed clinical encounter; Dental completed treatment/procedure; Pharmacy completed sale; Lab completed laboratory service; Radiology completed examination; Nursing completed care visit); 7/30/90-day windows; exclude synthetic data, cancelled transactions, automated events, mere authentication | APPROVED_POLICY_DIRECTION |
| D-66 | Passport activity integration using synthetic AWS TEST data only; no real patient activity without separate authorization and privacy controls | APPROVED_TEST_ONLY |
| D-67 | Applicants get clear actionable rejection reason, missing requirements, resubmission capability, appeal path; do not expose confidential internal risk controls | APPROVED_IMPLEMENTATION |
| D-68 | One canonical provider-facing support case system of record; integrate Clinic, Marketplace and Control Center support entry points; preserve guest support; avoid duplicate tickets | APPROVED_IMPLEMENTATION |
| D-69 | Explicit opt-in diagnostics with declared scope, redaction, expiration, minimum necessary collection | APPROVED_IMPLEMENTATION |
| D-70 | Support SLA policy prepared and tested (internal pilot objectives: critical 15-min ack; high 2h; normal 1 business day; general 2 business days); no published contractual commitments before staffing validation and secondary approval | APPROVED_PLANNING_ONLY |
| D-71 | One canonical versioned customer-health definition combining adoption, successful usage, retention, billing health, support burden, operational reliability; severe safety/reliability issues override aggregate scores | APPROVED_IMPLEMENTATION |
| D-72 | Centralized root-cause taxonomy and linking recurring support issues to product defects | APPROVED_IMPLEMENTATION |
| D-73 | Support workload, staffing, seasonality and deflection modelling; measure reopen rate, resolution quality, customer satisfaction, actual workload; no capacity claims without evidence | APPROVED_IMPLEMENTATION |
| D-74 | Structured stop/defer register as governance mechanism; evaluate all 13 identified items individually; NOT blanket approval to delete/retire existing functionality | APPROVED_POLICY_DIRECTION |
| D-75 | Reopen deferred capabilities on evidenced customer demand, safety, cost, regulatory obligation or measurable operational requirement | APPROVED_POLICY_DIRECTION |
| D-76 | Simplification checks covering critical tasks, accessible alternatives, contractual entitlements; prefer progressive disclosure/configurable visibility over unnecessary removal | APPROVED_IMPLEMENTATION |
| D-77 | S30 planning cohort of 28 providers: 10 Clinics, 5 Dental, 5 Pharmacies, 3 Laboratories, 2 Radiology, 3 Nursing; reconcile older conflicting cohort definitions | APPROVED_PLANNING_ONLY |
| D-78 | Real enrollment and live healthcare operations NOT authorized through this directive; prepare workflows with synthetic data; separate explicit founder-controlled real-pilot activation gate | APPROVED_PLANNING_ONLY |
| D-79 | 90-day validation programme: days 1–14 onboarding/migration/training; 15–30 usability/operational activation; 31–60 retention/workflow adoption/reliability; 61–90 commercial validation/willingness to pay | APPROVED_PLANNING_ONLY |
| D-80 | Measure maturity from each organization's actual activation date; late participants get complete observation windows; do not classify incomplete cohorts as mature | APPROVED_IMPLEMENTATION |
| D-81 | Design and synthetic verification of willingness-to-pay measurements and pricing experiments; real customer experiments and financial collection require separate activation | APPROVED_TEST_ONLY |
| D-82 | Primary initial commercial launch segment: small and medium-sized private outpatient clinics in Egypt; secondary segments Dental, Pharmacy, Laboratory, Radiology, Nursing; all six products remain in engineering scope; founder owner Mohamed Shall | APPROVED_POLICY_DIRECTION |
| D-83 | Short versioned strategic hypothesis register with evidence, accountable owner, measurement period, explicit stop/continuation criteria (provider acquisition, migration effectiveness, website adoption, Passport activation, retention, subscription conversion) | APPROVED_IMPLEMENTATION |
| D-85 | Single authoritative founder decision register; reconcile the 21 previously unresolved founder items against this directive and prior decisions; do not invent decisions for unmatched items | APPROVED_IMPLEMENTATION |
| D-86 | Mutually exclusive capability verdict register: KEEP / SIMPLIFY / FIX / TEST / DEFER / RETIRE_WITH_REASON; no removal of active capabilities or customer data without appropriate authorization | APPROVED_IMPLEMENTATION |
| D-87 | Prioritized top-ten residual risk register: severity, customer impact, frequency, mitigation, evidence, ownership | APPROVED_IMPLEMENTATION |
| D-88 | Laboratory clinical-policy and interface approval register; prepare reference ranges, clinical policies, integration verification for qualified human review; do not fabricate clinical validation/medical approval/production lab authorization | APPROVED_IMPLEMENTATION |
| D-89 | Kiorly Pay Gate D decision register: complete technical implementation and sandbox qualification wherever possible; real funds movement, payment custody, settlement, regulated services and live financial operations remain subject to legal, banking, commercial and professional approvals | APPROVED_IMPLEMENTATION |

## Guardrails restated (binding)

- Never treat one approval category as another. Synthetic TEST approvals do not authorize real customers, real payments, real communications, real medical data processing, production resources or external irreversible operations.
- Real enrollment/live operations are **not** authorized (D-78); retain separate founder-controlled gate.
- Do not fabricate legal, clinical, DPO or professional approvals; real-data activation stays behind external approval gates.
- No production modifications; no real financial transactions; no real medical records access; no unapproved recurring infrastructure spend.
- Update the action-items workbook or its authoritative generator; reconcile affected closure requirements; resume previously blocked engineering work that is now authorized.
- Continue implementing what these decisions unblock; do not stop after recording the decisions.
