# S23 — Pricing, Packages and Unit Economics: discovery baseline (17 Dec 2026)

- **Stream:** KIORLY_CLOSURE_32 §23 (`_docs/closure-32/KIORLY_CLOSURE_32_PROMPT.txt:116-119`), manifest rows `S23-R001`…`S23-R074` (`_docs/closure-32/manifest/rows-21-24.json`).
- **Worktree:** `swarm/closure32-discovery-s23` at base `933740a0`. Docs-only pass: one file written (this one). No product code, plan, price, flag, register or runtime data was changed; no deploy, no push, no PR, no live PSP/tenant data.
- **Method:** read-only inspection of this worktree, the Clinic checkout, product checkouts and the marketplace `origin/main` ref (`git show origin/main:<path>`, no checkout). No test suite was run and the public plans endpoint was **not** re-probed in this pass; the latest recorded probe is the 16 Dec 2026 one in `S03_PRICE_PUBLICATION_EVIDENCE_2026-12-16.md`.
- **Status vocabulary used below:** `PUBLISHED_TEST` (in the dated public-plans probe), `SEEDED_TEST` (seed/price rows on kx-test per docs), `CODE_ONLY` (in code, not in public contract), `DRAFT_INTERNAL` (explicit draft target, not seeded), `PROPOSED` (design/proposal document, unsigned), `ABSENT`, `UNKNOWN`.
- **Sources inspected (read-only):**

| Source | Ref / date | Used for |
|---|---|---|
| this worktree `_docs/` | `933740a0` | S23 prompt + manifest rows; S03 evidence; V5/V6/V7/V8 registers; KX-12/KX-13; founder/launch docs |
| Clinic (`v6-clinic-entitlement-limits`, origin `kiorly-clinic`) | detached HEAD `8d5c2d2c` (2026-12-17; matches `CLOSURE32_STATE_SNAPSHOT` clinics-management main) | `Plan`/`PlanPrice`/`Subscription`/`PlanPriceMigration` schema, plan seed, entitlement matrix, settlement calculator, Docs |
| Marketplace (`W2-marketplace`, origin `kiorly-marketplace`) | `origin/main` `5ce9b6c4` (2026-12-17; snapshot main was `d5869d93`) | `site-plans.catalog.ts`, `offers.ts`, `commercial-selection.ts`, `plan-price-proposals.service.ts`, Control Center unit-economics slice |
| Pharmacy (`W2-pharmacy`) | `origin/main` `3698d4fb` (2026-12-17) | `PHARMACY_CATALOG`, `eg-launch-draft-targets.ts` |
| Lab (`W2-lab`) | `origin/main` `65e2c676` (2026-12-17) | `LAB_PLAN_CATALOG`, `eg-launch-draft-targets.ts` |
| Dental (`W2-kiorly-dental`) | `origin/main` `bee6a68b` (2026-12-17) | `dentalCatalog` (`apps/dental-api/src/subscription.ts`) |
| Radiology (`W2-kiorly-radiology`) | `origin/main` `93c5d951` (2026-12-17) | `radiologyCatalog` (`apps/api/src/subscription.ts`) |
| Unit-economics slice (`S2-unit-economics`) | `2a5ff31c` branch `feat/cc-unit-economics-finops` (16 Dec; landed on marketplace main as `5c2cbf33`, PR #304) | `control-center-unit-economics.ts`, `-contribution.ts`, `-cost-lines.ts`, unit spec |
| Public catalogue probe (recorded, not repeated) | `GET https://test.kiorly.com/api/v1/public/plans`, captured 2026-12-16 18:42:32 UTC; `catalogRevision 81d85e7930c4957f`; raw sha256 `db15b08e…` | `S03_PRICE_PUBLICATION_EVIDENCE_2026-12-16.md:19-40` |

> Paths prefixed `clinic:`, `marketplace:`, `pharmacy:`, `lab:`, `dental:`, `radiology:` are in those read-only checkouts. `origin/main` refs were read with `git show` / `git grep`; the product working trees were not modified.

---

## 0. Bottom line

1. **No plan named `Free`, `Essential`, `Professional` or `Business` exists in the inspected plan contracts.** `Enterprise` exists as a quote-only Clinic plan (and a code-only Pharmacy edition). The actual catalogue names are Clinic Solo/Team/Center/Enterprise (keys `LITE/PRO/CLINIC/ENTERPRISE`), Pharmacy and Lab Lite/Pro/Chain, Dental `LITE`/`DENTAL_PRO`, Radiology `LITE`/`RADIOLOGY_PRO`, Nurse `NURSE_LITE`/`NURSE_PRO`/`NURSE_AGENCY`. `Essential`/`Professional`/`Advanced` also appear in the prompt (§04) as **workspace presentation presets**, not pricing plans — do not conflate.
2. **Only Clinic is numerically priced in the public contract at the 16 Dec probe:** Solo (`lite`) 699 monthly / 6,990 annual EGP; Team (`pro`) 1,599 / 15,990; Center (`clinic`) 2,999 / 29,990; Enterprise (`enterprise`) `QUOTE`, `prices: []`. Pharmacy and Lab plans are published but every one is `TO_BE_ANNOUNCED` with `prices: []`. Dental, Radiology and Nursing have no module in the public contract. `offers: []`.
3. **A free tier exists only as overlay/acquisition mechanics**, not as a public `Free` plan card: Free Forever (`FREE_FOREVER` overlay on `LITE`, `priceMinor: 0`, flag `clinic.free_forever_v1` **OFF**) and the older commission-only "Kiorly Lite" flow (EGP 0 + Kiorex fees). The same `LITE` PlanKey is also the paid Solo card at 699 — a source-level ambiguity already flagged in `clinic:apps/api/prisma/plans.seed.ts:6-9`.
4. **Non-public amounts exist as draft seeds/targets and design proposals** and must not be quoted as published prices: Pharmacy Basic/LITE 599, Advanced/PRO 999; Lab Basic/LITE 499, Advanced/PRO 999; Radiology standalone 1,499 and internal-department 799 (no SKU); Nursing Agency 999 / Agency Plus 1,999 (pilot seed); KX-12 "Proposed/test point" ladders that **differ** from the EG seed (e.g. Clinic Pro 1,299/clinician; Pharmacy Pro 500/1,000/1,850 per branch; Lab Pro 850/1,800/3,500). All amounts are `NEEDS_FOUNDER` / unsigned.
5. **Subscription mechanics are largely built in Clinic (locally):** renewal, dunning/grace, downgrade-to-Lite with a 30-day read-only grace, prorated plan changes, invoices, grandfathering via effective-dated `PlanPrice` versions + `PlanPriceMigration` with notice and price lock, and preview/impact of price changes. **Overage and add-on billing are not wired** (`addons: []`, `usageOverage: 0` in the live settlement path). **No customer-facing subscription pause** exists. Product parity across Pharmacy/Lab/Dental/Radiology is asserted in docs but not verified in this pass.
6. **The S23 unit-economics fixture is not implemented anywhere.** It is a prompt test fixture only. Its arithmetic was hand-verified here: cost 360, list contribution 140, monthly equivalent 300 after 40% off, **discounted contribution −60 before fixed expenses** (the 40% hypothesis turns the fixture negative). No editable cohort scenario engine, no break-even/target-margin/sensitivity output, no stacked-discount/expiry/refund/rounding tests and no negative-economics review flag were found. What exists is (a) a static Estimated spreadsheet-style model in `_docs/rev23/KX-13…` (25 Nov 2026, different assumptions) and (b) a flag-OFF, unwired Control Center contribution/cost-line slice (16 Dec) whose revenue feed is explicitly not connected.
7. **Founder decisions block the rest of the catalogue:** Pharmacy/Lab/Dental/Radiology/Nursing amounts (`FND-01`, `FA-11`), whether Dental/Radiology join the public contract, the Nursing offer model, and production publication (existing Clinic amounts are test-environment values). `PRICING-01` / `PRICING-02` are `NOT_STARTED` in `_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:275-276`.

---

## 1. S23 label → existing contract

"Existing plan contract" = the product's own plan catalogue/entitlement matrix plus the public `kiorly.public-plans.v1` projection. There is no single cross-product plan table.

| S23 label | Same-named contract? | Closest existing contract(s) | Recorded value / note | Evidence |
|---|---|---|---|---|
| **Free** | No plan literally named "Free" | (a) Free Forever overlay `FREE_FOREVER` on `LITE`; (b) commission-only "Kiorly Lite" (marketplace acquisition flow, EGP 0 + Kiorex fees; KX-12 says min invoice EGP 100) | Free Forever: 0, `collectsMoney:false`, flag OFF; (b) is a flow, not the Solo card | `clinic:apps/api/src/free-forever/free-forever.plan.ts:38-65`; `clinic:apps/api/prisma/plans.seed.ts:6-9`; `clinic:Docs/EG_LAUNCH_PRICING.md:21`; `_docs/rev23/KX-12_Monetization_Pricing.md:53` |
| **Essential** | No | Lowest paid Clinic plan **Solo (`LITE`)**; Pharmacy/Lab `LITE`; Nurse Lite (draft) | Solo 699 / 6,990 EGP; others unpriced/`TO_BE_ANNOUNCED` | `plan-catalog-seed.ts:29-30`; S03 evidence :29-36 |
| **Professional** | No | `PRO` editions: Clinic **Team**; Pharmacy `PRO`; Lab `PRO`; Dental `DENTAL_PRO`; Radiology `RADIOLOGY_PRO`; Nurse `NURSE_PRO` (display "Agency Plus") | Team 1,599 / 15,990 EGP; all other `PRO` editions unpriced | same |
| **Business** | No | "Kiorly for Business" is the Account site/console reading the same public plan contract; the staff app is the `mobile_staff_app` entitlement of Clinic plans, not a plan | commercial drafts: `NO_SEPARATE_PLAN`; staff app model undecided | `_docs/v5-closure/commercial-catalog-drafts.json:67-76`; S03 evidence :152 |
| **Enterprise** | **Yes** | Clinic `ENTERPRISE` (public, quote-only); Pharmacy `ENTERPRISE` (code edition rank 3, not in the public probe) | Clinic: `QUOTE`, `prices: []`, unlimited limits, `enterprise_org` + `dedicated_support`; no negotiated terms/PO/amendment contract found | S03 evidence :31; `clinic:apps/api/prisma/plans.seed.ts:57-70`; `pharmacy:apps/api/src/kernel-adapter/kernel/pharmacy-kernel.ts:15`; `_docs/v7-acceptance/V7_CLOSURE_APPEND.md:40` |
| **Add-ons** | n/a | Specialty pack constants, `insurer_claims` capability, `ai_scribe`/`whatsapp_reminders` entitlements, usage meters | No add-on is wired to a charge (see §4) | `plans-matrix.ts:614-632`; `settlement.service.ts:413,415` |

---

## 2. Plans, prices and limits actually recorded

### 2.1 Clinic plan contract — `Plan` + `PlanPrice` (EG, EGP) — the only publicly priced catalogue

Seeded by `ensurePlanCatalog` (`clinic:apps/api/prisma/plan-catalog-seed.ts:28-37`), metadata by `plans.seed.ts:20-70`, entitlements by `PLAN_MATRIX` (`clinic:apps/api/src/entitlements/plans-matrix.ts:376-530`). The 16 Dec probe matches these values (`PUBLISHED_TEST`; production amounts `NEEDS_FOUNDER` per `_docs/v5-closure/OPS_EVIDENCE.md:21`).

| Plan (key) | Public name | Monthly EGP | Annual EGP | Price unit / included | Clinicians | Branches | Assistant seats | Status |
|---|---|---:|---:|---|---:|---:|---:|---|
| `LITE` | Solo | 699 | 6,990 | PER_TENANT; includedClinicians 1 | 1 | 1 | 2 | PUBLISHED_TEST (test-env values); production NEEDS_FOUNDER |
| `PRO` | Team (highlighted) | 1,599 | 15,990 | PER_TENANT; includedClinicians 5 | 5 | 1 | 10 | PUBLISHED_TEST |
| `CLINIC` | Center | 2,999 | 29,990 | PER_TENANT; includedClinicians 10 | 10 | 2 | 20 | PUBLISHED_TEST |
| `ENTERPRISE` | Enterprise | Quote | Quote | quoteOnly, `prices: []` | unlimited (−1) | unlimited (−1) | unlimited (−1) | PUBLISHED_TEST (quote only) |

- Annual vs monthly: Solo 6,990 vs 699×12 = 8,388 (≈16.7% saving); Team 15,990 vs 19,188 (≈16.7%); Center 29,990 vs 35,988 (≈16.7%). The annual discount is **not** 40% in the published Clinic list. `extraClinicianAmount` is **not set** in the EG seed (column exists, null).
- Module entitlements (`clinic:apps/api/src/entitlements/plans-matrix.ts:376-530`; `clinic:Docs/PLANS_AND_ENTITLEMENTS.md`):
  - **ON on all four:** `mod_clinical`, `mod_front_desk`, `mod_invoices`, `mod_revenue`, `mod_reports`, `deposits`, `telehealth_video`, `card_payments`, `instapay`, `fawry`, `mobile_staff_app`.
  - **Solo only lacks:** operations, expenses, hr, payroll, messaging, integrations, data_explorer, AI assistant/scribe, whatsapp_reminders, home_route_view, home_dispatch, multi_branch, enterprise_org, dedicated_support, packs.
  - **Team adds:** expenses, hr, messaging, `ai_assistant`, `whatsapp_reminders`, `home_route_view`. **Team still lacks:** operations, payroll, integrations, data_explorer, `ai_scribe` (comment: "Ambient scribe is a paid add-on"), multi_branch, dedicated_support, packs, `home_dispatch`.
  - **Center adds:** operations, payroll, integrations, data_explorer, `ai_scribe: true`, `multi_branch`, `home_dispatch`.
  - **Enterprise:** everything ON including `enterprise_org`, `dedicated_support`, all nurse entitlements, `pack_physio: true`; `pack_dental` and `pack_aesthetics` remain `false` on every Clinic plan.
- **`pack_dental` is `false` on Solo, Team, Center and Enterprise**, and `EG_LAUNCH_PRICING.md:34` says not to advertise dental charting on Clinic cards until this or the Dental SoR is verified ON.
- Design-doc ladder **differs** from the seed: `_docs/rev23/KX-12_Monetization_Pricing.md:49-58` lists Clinic Pro "EGP 1,299/clinician monthly · 999 annual", Clinic "EGP 3,499 incl. 5 clinicians · 699 per extra clinician", Lite EGP 0 + fees; marked "as built" in that Nov document but contradicted by the 16 Dec seed/probe. KX-13 assumptions use Pro 1,149 blended and Clinic 4,897 +15%/yr indexation (`KX-13…:48`) — planning assumptions, not published prices. Treat KX-12/KX-13 Clinic numbers as `PROPOSED/HISTORICAL`, not current.
- Other Clinic PlanKeys exist in the enum and are seeded as `PILOT`/`DRAFT`, not public: `NURSE_LITE`, `NURSE_PRO`, `NURSE_AGENCY` (see §2.4).

### 2.2 Free Forever overlay (`FREE_FOREVER`)

Source: `clinic:apps/api/src/free-forever/free-forever.plan.ts:19-66`; `clinic:Docs/FREE_FOREVER_PLAN.md`; `clinic:Docs/PLANS_AND_PRICING.md` (SUB-01 Lite definition). Flag `clinic.free_forever_v1` **default OFF**; overlay on entitlements, base plan `LITE`.

| Resource | Limit | Enforcement recorded |
|---|---:|---|
| Price | 0 (`priceMinor: 0`, `collectsMoney: false`, `messagingCost: "NONE"`) | No card step, no charge; upgrade only records an intent behind blocked payment gate |
| Clinicians (`max_clinicians`) | 1 | entitlement map |
| Branches (`max_branches`) | 1 | entitlement map |
| Assistant seats (`max_assistant_seats`) | 1 | entitlement map |
| Patients (not deleted) | 100 | count check on create |
| Appointments per calendar month | 60 | count check on create |
| Storage | 250 MB | **defined, not measured or enforced** (no per-tenant byte ledger) |

Modules ON only: `mod_clinical`, `mod_front_desk`, `mod_invoices`; everything else OFF (no messaging, no payment rails, no AI, no reports/revenue/expenses/HR/payroll/operations/integrations/data explorer/packs/multi-branch/enterprise/staff app). Marketplace commission rules unchanged. Upgrade ladder `LITE → PRO → CLINIC → ENTERPRISE`. Downgrade never deletes; over-limit rows stay readable/editable, new rows refused; modules not in Free Forever become read-only with no end date. Known gaps recorded in the doc: storage not measured; count-then-insert race; provisional-patient and integration booking paths uncapped; no web UI; not deployed-tested; `graduate()` not wired.

### 2.3 Pharmacy and Lab — edition catalogues in product code, PlanPrice empty

| Product | Edition (display) | Monthly EGP | Limits (code) | Capabilities / add-ons | Status |
|---|---|---|---:|---|---|
| Pharmacy | `LITE` (site "Basic") | **TO_BE_ANNOUNCED** on probe; draft target 599 | maxUsers 2, maxBranches 1 | `kiorex_orders` | `PUBLISHED_TEST` plans, price MISSING; draft `DRAFT_INTERNAL` |
| Pharmacy | `PRO` (site "Advanced") | **TO_BE_ANNOUNCED**; draft target 999 | maxUsers 5, maxBranches null | + purchasing, forecasting; add-on capability `insurer_claims` | same |
| Pharmacy | `CHAIN` (site "Chain") | **TO_BE_ANNOUNCED**; no draft amount | maxUsers null, maxBranches null | + transfers, central_price_book, insurer_claims | same |
| Pharmacy | `ENTERPRISE` | none | null / null | same as CHAIN | `CODE_ONLY` (not in probe, not in site content) |
| Lab | `LITE` (site "Basic") | **TO_BE_ANNOUNCED**; draft target 499 | maxUsers null, maxBranches null ("NOT decided … nothing enforced or promised") | `kiorex_bookings` | `PUBLISHED_TEST` plans, price MISSING; draft `DRAFT_INTERNAL` |
| Lab | `PRO` (site "Advanced") | **TO_BE_ANNOUNCED**; draft target 999 | null / null | + analyzer_interfaces, home_collection, referral_labs | same |
| Lab | `CHAIN` (site "Chain") | **TO_BE_ANNOUNCED**; no draft amount | null / null | + multi_branch | same |

Evidence: probe `_docs/v6-acceptance/S03_PRICE_PUBLICATION_EVIDENCE_2026-12-16.md:29-36`; `_docs/v5-closure/OPS_EVIDENCE.md:22-23`; `_docs/v5-closure/commercial-catalog-drafts.json:19-41` (all prices null, `approved: NEEDS_FOUNDER`, `enabled: false`, "DRAFT DATA ONLY. Not read by any runtime"); `pharmacy:apps/api/src/kernel-adapter/kernel/pharmacy-kernel.ts:11-16`; `pharmacy:apps/api/src/plan-prices/eg-launch-draft-targets.ts` (599/999 monthly EGP per branch, `visibility: DRAFT`, "NOT seeded … until maker-checker"); `lab:apps/api/src/kernel-adapter/plan-catalog.ts:9-13`; `lab:apps/api/src/plan-prices/eg-launch-draft-targets.ts` (499/999 monthly EGP per branch, DRAFT); `_docs/v5-closure/commercial-catalog-drafts.json:25,37` (LITE/PRO/CHAIN × MONTHLY/ANNUAL all null).

- The marketplace's default site copy for these two modules (`marketplace:apps/api/src/site-plans/site-plans.catalog.ts:135-146`, on `origin/main`) uses ids `basic`/`advanced`/`chain` with display names Basic/Advanced/Chain and feature/limit lines; the 16 Dec probe however returned plan ids `lite`/`pro`/`chain` (the saved Control Center content setting overrides the code default), with all `TO_BE_ANNOUNCED`. Both id sets exist; the public display name at probe time was not captured verbatim in S03 beyond the ids.
- KX-12 "test points" are a **different, proposed** ladder: Pharmacy Pro EGP 500 / 1,000 / 1,850 per branch/month (low/base/high) + order fee 3%/4%/6%; Lab Pro EGP 850 / 1,800 / 3,500 per lab/month + booking fee 6%/8%/12% — "Proposed until ≥15 willingness-to-pay interviews per vertical and a paid pilot" (`_docs/rev23/KX-12_Monetization_Pricing.md:71-80`). Not PlanPrice rows.
- The only numeric Pharmacy figure in Account is a pinned test fixture `'499'` (`account:apps/kiorly-site/test/price01.test.ts:13-19` per S03 evidence :71-76); not publication evidence.

### 2.4 Dental, Radiology, Nursing — built editions with no published price

| Product | Editions | Limits in code | Recorded amount | Public contract | Status |
|---|---|---|---|---|---|
| Dental | `LITE` rank 0 (CORE capabilities), `DENTAL_PRO` rank 1 (all manifest capabilities) | `maxUsers: null, maxBranches: null` (product draft, nothing enforced/promised) | none; `NO_ACTIVE_PRICE`; PlanPrice via signed plans admin routes | **not present** (no `dental` module) | `BUILT; not in public plans`; FA-11 `READY_FOR_FOUNDER`, amounts `BLOCKED_FOUNDER` |
| Radiology | `LITE` rank 0, `RADIOLOGY_PRO` rank 1 | `maxUsers: null, maxBranches: null` | none; pilot targets Standalone ≈ `RADIOLOGY_PRO` MONTHLY 1499 EGP; Internal department ≈ 799 EGP **has no dedicated edition/add-on SKU** | **not present** (no `radiology` module) | `BUILT; not in public plans`; pilot via Ops `setPlanPrice` |
| Nursing | `NURSE_LITE` (DRAFT, not public), `NURSE_PRO` display "Agency Plus" (PILOT), `NURSE_AGENCY` display "Agency" (PILOT) | `NURSE_LITE`: 1 clinician/1 branch/2 assistants; `NURSE_PRO`: 1/1/2 per matrix (but priced as including 30 — see conflict below); `NURSE_AGENCY`: 10/5/30 | seed rows only: `NURSE_AGENCY` 999 monthly incl 10; `NURSE_PRO` 1,999 monthly incl 30 — **not public**; no annual rows | **not present** (no `nurse` module; Account Nursing tab quote-only) | Clinic-cataloged edition; founder decision on model needed |

Evidence: S03 evidence :121-215; probe :29-36; `_docs/v5-closure/OPS_EVIDENCE.md:24-26`; `_docs/v5-closure/commercial-catalog-drafts.json:43-66`; `dental:apps/dental-api/src/subscription.ts:27-48`; `radiology:apps/api/src/subscription.ts:27-50`; `clinic:apps/api/prisma/plan-catalog-seed.ts:35-37`; `clinic:apps/api/prisma/plans.seed.ts:73-113`; `clinic:apps/api/src/entitlements/plans-matrix.ts:532-610`; `clinic:Docs/EG_LAUNCH_PRICING.md:19-20,42-50`; `_docs/control-center/FOUNDER_ACTION_REGISTER_2026-12-14.md:27,41`; `_docs/LAUNCH_PREPARATION_GUIDE.md:506` (18.13).

- **Nursing proposed ladder (KX-12 `:60-69`, unsigned):** Nurse Lite EGP 0 + Kiorex fees (min invoice EGP 100); Nurse Pro EGP 399/nurse/month · 299 annual-equivalent; Nurse Agency EGP 1,999/month incl 10 nurses · 149 per extra nurse; Enterprise custom. This **differs** from the seeded pilot rows (`NURSE_AGENCY` 999, `NURSE_PRO` 1,999) and from `EG_LAUNCH_PRICING.md:19-20` (Agency 999 ≤10, Agency Plus 1,999 ≤30).
- **Observed conflict to verify:** `NURSE_PRO` seed price row has `includedClinicians: 30` and description "up to 30 active nurses", but `PLAN_MATRIX[NURSE_PRO]` keeps `max_clinicians: 1` (only `NURSE_AGENCY` overrides to 10). Recorded as-is; not resolved here.
- **Dental/Radiology publication gap (S03 CONTRADICTED):** both are absent from the public module list; a marketplace module-list code change plus founder amounts plus authorized maker-checker publication are needed, then a re-probe and Account/checkout verification (E12).

### 2.5 Unknowns (explicit)

- Pharmacy/Lab/Dental/Radiology/Nursing **amounts**: undecided (`NEEDS_FOUNDER`); null in drafts. Announced chain/enterprise/product prices: **UNKNOWN**.
- Lab, Dental, Radiology **limits**: null / not decided (`NEEDS_HUMAN LG-SUB-6` for Lab; "product draft" for Dental/Radiology).
- **Production** publication of even the Clinic amounts: `NEEDS_FOUNDER`; the probe is kx-test.
- **Tax rate** value `kiorlyBilling.taxRatePercent`: `NEEDS_HUMAN`; display only, never submitted.
- **PSP fee** values: not set (`LG-INT-PAY-3`); KX-12 says undefined fees are never ranked cheap.
- **Extra seat / extra storage / pharmacy Chain / annual Pharmacy-Lab amounts**: no recorded value.
- Whether deployed builds equal today's `origin/main` offers/unit-economics code: **UNVERIFIED** (probe `offers: []`; flag default OFF in template).
- Real willingness-to-pay, churn, conversion and observed costs: no cohort evidence in the inspected material; every KX-13 figure is Estimated/assumption.

---

## 3. Buyer segments mapping (S23-R007…R012)

There is **no buyer-segment field or persona entity** in the plan contracts; the mapping below is derived from plan scope/limits and descriptions, not from coded segmentation.

| S23 buyer | Contract(s) that address it | Recorded scope/price | Gap |
|---|---|---|---|
| Individual | Clinic Solo `LITE` (1 clinician/1 branch/2 assistants, 699); Free Forever (OFF; 1/1/1, 100 patients, 60 appts, 250 MB); Pharmacy `LITE` (2 users/1 branch); Lab `LITE`; Nurse `NURSE_LITE` draft | See above; per-tenant prices only | No paid individual price for Pharmacy/Lab/Dental/Radiology/Nurse; Nurse Lite is draft-only |
| Small practice | Clinic Team `PRO` (≤5 clinicians, 1 branch, 10 assistants, 1,599/15,990); Pharmacy `PRO` (5 users); Lab `PRO`; Dental/Radiology editions (limits null) | Only Team is priced publicly | Pharmacy/Lab/Dental/Radiology prices absent; practice-size limits undefined for Lab/Dental/Radiology |
| Daily professional | No per-day SKU. `PriceUnit` includes `PER_CLINICIAN` and `PlanPrice.extraClinicianAmount` exists, but every EG seed row is `PER_TENANT` with no extra-clinician amount. KX-12 proposed Pro 1,299/clinician monthly, 999 annual-equiv; Clinic 3,499 incl 5 + 699 per extra | `PROPOSED` only | Decide per-clinician vs per-tenant; seed `extraClinicianAmount`; no daily pricing contract anywhere |
| Multi-user | Assistant seats limits 2 / 10 / 20 / unlimited and `mobile_staff_app` on every Clinic plan; Pharmacy users 2 / 5 / unlimited; settlement has a `SEAT` line ("Extra clinician seats") | Assistant seats are not billed; no seeded extra-clinician amount | No per-user/per-assistant paid add-on; seat billing only for clinicians with a price that is not seeded |
| Multi-branch | Clinic Center (2 branches, `multi_branch: true`), Enterprise unlimited; Pharmacy `CHAIN` (unlimited branches), `PRO` branches null; Lab `CHAIN` (multi_branch capability, limits null); Free Forever 1 branch | Included in Center/CHAIN/Enterprise only; extra-branch add-on EGP 500/month `PROPOSED` (KX-12 :120), no SKU in code | No extra-branch add-on SKU; no branch-limit enforcement for Pharmacy PRO/CHAIN or Lab |
| Enterprise | Clinic `ENTERPRISE` quote-only, unlimited limits, `enterprise_org`, `dedicated_support`; Pharmacy `ENTERPRISE` code edition; no other product | Quote, no amount | No negotiated contract snapshot, PO, commitment, amendment or invoice-only contract (V7 C05 `MAPPING_REQUIRED`); no enterprise self-serve/contract billing |

---

## 4. Mechanics: included value, limits, overage, grace, plan changes, pause, renewal, cancellation, invoices, eligibility, grandfathering

| Topic | What exists (observed, with source) | What is absent / unknown |
|---|---|---|
| **Included value** | `PlanEntitlement` rows seeded from `PLAN_MATRIX` (booleans + `max_clinicians`/`max_branches`/`max_assistant_seats`); `EntitlementsService.resolve` = plan (+ trial plan) ⊕ `TenantEntitlementOverride`; public contract whitelists feature labels and limits and drops unknown keys/cohort prices (`marketplace:site-plans.catalog.ts:44-122`); Clinic `/auth/me` returns plan+entitlements | Parity of entitlement sets across products unverified here; `pack_dental` false on all Clinic plans; Pharmacy/Lab site copy lists limits that product code does not enforce (Lab null; Pharmacy PRO branches null) |
| **Limits** | Clinic: clinicians 1/5/10/−1; branches 1/1/2/−1; assistant seats 2/10/20/−1. Free Forever: 1/1/1, 100 patients, 60 appts/month, 250 MB. Pharmacy: users 2/5/null/null, branches 1/null/null/null. Settlement enforces seats via PL-02/PL-07 (`billingSeatActive` read-only over cap) | Lab/Dental/Radiology limits null/not enforced; storage not measured (Free Forever KV-250 MB "defined, not measured"); count-then-insert races per Free Forever doc; provisional/import appointment paths uncapped; no patient/appointment quotas on paid plans found |
| **Overage** | `UsageMetric` enum + `UsageCounter` monthly meters (`WHATSAPP_MESSAGES`, `SMS_MESSAGES`, `AI_SCRIBE_MINUTES`, `AI_ASSISTANT_REQUESTS`, `ACTIVE_CLINICIANS`); `KiorlyLineType.USAGE_OVERAGE` and `ADDON`; calculator emits those lines (`clinic:apps/api/src/billing-platform/settlement-calculator.ts:145-181`); monthly statement totals them (`monthly-statement.ts:118-135`) | **Not wired:** `settlePeriod` input is built with `addons: []` and `usageOverage: 0` (`clinic:apps/api/src/billing-platform/settlement.service.ts:413,415`). No allowance/tier/rate calculation, no overage invoice proven; V7 C04 `MAPPING_REQUIRED`; usage bundle prices need CEO decision (H-30; KX-12 :161) |
| **Grace** | SUB-01: after downgrade to Lite, modules not in Lite stay readable for `liteReadOnlyGraceDays` (default 30; GET/HEAD only, gated writes 402 `PLAN_UPGRADE_REQUIRED`); dunning `GRACE` D+1…D+14 with full access + banner, then default `DOWNGRADE_TO_LITE` at D+15 (`downgradeAfterDays` 15); legacy `READ_ONLY_SUSPEND` path D+15 `READ_ONLY` / D+45 `SUSPENDED`; `Subscription.postTrialGraceUntil`, `liteReadOnlyGraceUntil` fields exist; reminder offsets D−3/D0 | No overage grace (no overage); customer-facing grace on payment failure is dunning-based only; `postTrialGraceUntil` semantics not inspected in depth; actual deployed policy values not probed |
| **Plan changes** | PL-07: `POST /billing/subscription/preview-change`, `change-plan`, `preview-seats`, `seats`; daily-prorated preview for upgrades, seat adds, annual mid-cycle; upgrades immediate, downgrades/seat removals default period end; over-cap clinicians read-only; `downgrade-impact`; `reactivate` returns to previously held plan; `SubscriptionEvent` audit; policy via maker-checker (`kiorlyBilling.subscription`) | `creditUnusedOnDowngrade` stored but **no credit granted** until founder decision `LG-SUB-3`; no cross-product transition parity evidence; closure-32 test for no-data-loss transitions absent |
| **Pause** | `autoRenew` off keeps the paid plan to period end then moves to Lite (not a pause); `kiorlyDunningPausedUntil` is an internal dunning hold (set on a payment path, 30 days); forced auto-renew ON/OFF by platform super admin | **No customer-facing subscription pause/resume.** V7 C14 `MAPPING_REQUIRED`: "pause/resume with persisted preview and anchor rules is not proven" |
| **Renewal** | `autoRenew` default ON; daily `runDaily` period roll with optimistic lock; saved-card auto-charge retries D+1/D+3/D+7 then dunning; reminder notices; a catalogue with no price rolls without charge (`renewed_without_charge`, reactivation needs active price `NO_ACTIVE_PRICE`); MRR/churn-lite metrics; SUB-01 built/tested locally, not deployed | No live SSP/sandbox collection proven (V7 C01); no price → no charge; fixed-clock renewal evidence not re-run here |
| **Cancellation** | `cancelAtPeriodEnd`; auto-renew off requires confirmation carrying downgrade impact (`AUTO_RENEW_CONFIRMATION_REQUIRED` until `confirmDowngrade:true`); paid term end month still billed; dunning/forced downgrade not billed forward; end state is Lite, data never deleted | No hard-delete/termination path inspected; no data-export/exit contract reviewed here |
| **Invoices** | `KiorlyInvoice`/`KiorlyInvoiceLine` with line types SUBSCRIPTION, SEAT, ADDON, USAGE_OVERAGE, KIOREX_COMMISSION, KIOREX_COMMISSION_OFFSET, PREPAID, CREDIT, DISCOUNT, TAX, PROMOTION_EXPENSE; gapless numbering; monthly statement (EN/AR) totals add-ons/usage; tax display from market pack; credit wallet/credit notes/refunds exist in the finance domain | Add-on/overage lines never populated today (see Overage); tax value `NEEDS_HUMAN`, not submitted to any authority (ADR-011); invoices for Pharmacy/Lab/Dental/Radiology not inspected |
| **Feature eligibility** | `@RequiresEntitlement`/`EntitlementGuard` coverage test; `PLAN_NAV_TAB_PRESETS`; `FeatureFlagsService` intersects flags; `402 PLAN_UPGRADE_REQUIRED` paywall + telemetry; `GET /billing/plans/compare` shows entitlements/prices or `priceNeedsHuman`; paywall modal | Some controllers explicitly open and gate inside services; plan-gating Pay collections is an open pricing decision (`pay-collections.controller.ts` comment); flags ON must not bypass payment readiness (S19) |
| **Grandfathering** | `PlanPrice.validFrom/validTo/priceVersion`; `Subscription.planPriceId` frozen; SB-06 `PlanPriceMigration` (`SCHEDULED→NOTICE_SENT→APPLIED/CANCELLED`): first renewal on/after `max(now+notice, priceLockUntil, validFrom)`, notice default 30 days (+2-day job beacon), never before `priceLockUntil`; notice & apply audits/events; preview returns affected/locked/MRR delta; founding cohort `FOUNDING_EG` cap 500, 24-month price lock, seeded; annual MRR ÷12; cancelled/changed-plan subscriptions cancel pending migrations | Explicit rollback of a published `PlanPrice` not found (only supersede via a newer version / cancel pending migration). Offers have explicit rollback. No cross-product SB-06 parity evidence in this pass; deployed behaviour not probed |
| **Price-change preview / future effective date / audit / rollback** | Clinic PL-01: `POST …/plans/:id/prices` with `preview:true` → tenants affected, locked tenants, MRR before/after/delta, per-tenant move dates; `validFrom`; closes prior active row; signed direct publish only with `ALLOW_DIRECT_PLAN_PRICE_PUBLISH=1`; clinic records `PriceApproval {proposalId, proposedBy}` and refuses self-approval (`clinic:apps/api/src/plans/price-approval.ts`); Marketplace `PlanPriceProposalService`: ops/marketing/super admin propose, **a different** `super_admin`/`pricing_publisher` approves, publish via product signed route, audit `kiorly.plans.price_*`, append-only proposal history, advisory preview warnings; Marketplace `offers`: DRAFT→PENDING→PUBLISHED/REJECTED/WITHDRAWN/ROLLED_BACK, scope by country/currency/sector/channel/plan/period, effective period, preview rows, history, rollback, **new subscriptions only, never stack, largest reduction wins**, no past-dated start | Rollback is complete only for **offers**; for PlanPrice only supersede/cancel-migration. Deployed state unknown; probe had `offers: []`. Whether any product checkout applies a published offer to an actual charge was not found (only catalogue preview/selection) — treat as preview-only until verified |

Additional discount/trial facts:
- `offers.ts` supports `PERCENT_OFF` (basis points) and `AMOUNT_OFF`; `amountAfter` floors `(amount*value+5000)/10000`; offer expiry is `effectiveFrom`/`effectiveTo`; catalogue selection TTL is 15 minutes and a changed catalogue is rejected as `CATALOG_STALE`.
- The S23 hypotheses "monthly 25%" and "annual 40%" are not recorded as configured offers or catalogue prices; `PERCENT_OFF` could express them, but no such published offer or scenario exists in evidence. The public Clinic annual discount is ≈16.7% (list), not 40%.
- Trial: `ensurePlanCatalog` sets EG `trial.standardDays` 30 (if absent or legacy 90) and `foundingDays` at least 30 (default 90) (`plan-catalog-seed.ts:55-69`). KX-12 proposed founding trial 180 days if ≥20 checked-in visits in first 30 days else 90, and a 24-month founding price lock (`KX-12…:101-111`); KX-13 assumed 6-month founding trials then 3 months (`KX-13…:44`). These are design assumptions, not a tested "three free months" rule. Referral/field-rep/no-show rules in KX-12 are proposed.

---

## 5. Add-ons and separately modelled items — recorded vs proposed

| Item | Recorded in code/docs | Status / what is absent |
|---|---|---|
| AI scribe | Entitlement `ai_scribe`: false on Solo/Team, true on Center/Enterprise (comment on PRO: "Ambient scribe is a paid add-on — enable via tenant override / catalog add-on"); meter `AI_SCRIBE_MINUTES`; KX-12 test price EGP 400/clinician/month (`KX-12…:115-120`) | No code price, no add-on line wired; `ai_scribe` true on Center/Enterprise conflicts with "paid add-on" comment — open product decision |
| WhatsApp pack | Meter `WHATSAPP_MESSAGES`; `whatsapp_reminders` entitlement false on Solo, true Team+; KX-12 test price EGP 150 per 1,000 messages beyond plan | No pack/pack price in code; no overage billing |
| SMS | Meter `SMS_MESSAGES` exists | No price, no pack |
| Specialty packs | `SPECIALTY_PACK_ADDONS`: `pack_dental` monthlyAmount 299; `pack_aesthetics` 249; `pack_physio` 300, currency EGP, `priceStatus: PROPOSED`, `needsHuman: NEEDS_HUMAN`, add-on for LITE/PRO/CLINIC, included in ENTERPRISE (`clinic:plans-matrix.ts:613-632`) | Enabled by tenant override after "purchase"; service comment "billed as ADDON later"; settlement never bills them; currency/approval status not stated for dental/aesthetics rows; `pack_dental`/`pack_aesthetics` are false in `PLAN_MATRIX` on every plan |
| `insurer_claims` (Pharmacy add-on capability) | Listed as add-on for Pharmacy `PRO` (`pharmacy-kernel.ts:13`); gated by flag `pharmacy.insurer_claims` + entitlement | No price, no billing wiring found |
| Extra clinician seats | `PlanPrice.extraClinicianAmount`; settlement `SEAT` line ("Extra clinician seats") uses `seatCount`/`seatUnitPrice`; `ClinicianSeats`/`seatDue` in calculator | No EG seed value; KX-12 proposed Clinic 699 per extra beyond 5 (vs 1,299/clinician Pro); not verified how seat price is sourced |
| Extra branch | KX-12 test price EGP 500/month ("Extra branch (Pro)"); `max_branches` limits exist | No SKU/add-on in code |
| Extra storage / storage packs | KX-12 §08 Proposed: storage meter Lite 2 GB / Pro 20 GB / Clinic 100 GB / Enterprise 1 TB, 80% warning + grace band, packs price "to be set by the CRO; NEEDS_HUMAN" | Not implemented; Free Forever 250 MB not measured; no per-tenant byte ledger |
| Premium support | Entitlement `dedicated_support` true only on ENTERPRISE | No price, no SLA contract in pricing |
| Hardware | Nothing in plan/add-on contracts inspected | No pricing model found |
| Payment services | Commission recommended defaults seeded (27 Nov): Clinic 3% (min 10, cap 75), Pharmacy 2% (min 5, cap 100), Lab 3% (min 10, cap 100), NET_FROM_PAYOUT, grace/retry/dispute; higher-of rule `max(subscription, commission)`; KX-12 Pharmacy order fee 3/4/6% and Lab booking fee 6/8/12% are test points; Lite EGP 0 + fees, min invoice EGP 100; `LG-COM-11` | PSP fee values not set; per-product commission inert until founder/CFO decision (KX-13 Rev 2.7 :238); counsel sign-off `NOT_REVIEWED`; not a subscription add-on; rate changes are separate maker-checker |
| SMS/WhatsApp cost model | Meters exist; Control Center cost category `MESSAGING_COMMS` exists (manual cost lines) | No per-tenant cost model/price; Meta price not modelled (KX-13 :189 "not yet modelled") |
| Imaging storage and retrieval | — | No storage/retrieval cost model or price found; KX-12 §08 storage packs Proposed only |
| Heavy migration | — | No migration pricing; no migration cost category in Control Center cost lines |
| Specialized connectors | — | No connector pricing/add-on found |
| Staff app / business | `mobile_staff_app` entitlement true on all Clinic plans (LITE…ENTERPRISE) | `NO_SEPARATE_PLAN` decision needed: entitlement or priced add-on (`commercial-catalog-drafts.json:67-76`) |

Control Center manual cost-line categories (`marketplace:apps/api/src/ops/control-center-cost-lines.ts:12-24`): `CLOUD_HOSTING`, `CLOUD_DATA`, `PSP_FEES`, `MESSAGING_COMMS`, `THIRD_PARTY_SERVICES`, `SUPPORT_TOOLING`, `SOFTWARE_LICENCES`, `OTHER_VARIABLE`, `ACQUISITION_PAID`, `ACQUISITION_OTHER`; source classes `ACTUAL_INVOICED`, `ACTUAL_ACCRUED`, `ALLOCATED`, `ESTIMATED`, `FORECAST`, `UNAVAILABLE`. **No migration, storage, hardware or premium-support category exists.**

---

## 6. Unit economics

### 6.1 The S23 fixture — arithmetic hand-verified (TEST FIXTURE ONLY)

Prompt (`KIORLY_CLOSURE_32_PROMPT.txt:119`): price EGP 500; costs 80 hosting, 100 support, 60 messaging, 40 storage, 50 migration, 30 other. No checked-in fixture, calculator or test for this exists in the inspected repos. The arithmetic below was recomputed by hand with exact fractions in this pass:

| Line | Value (EGP) | Check |
|---|---:|---|
| Price | 500 | fixture input |
| Hosting | 80 | fixture input |
| Support | 100 | fixture input |
| Messaging | 60 | fixture input |
| Storage | 40 | fixture input |
| Migration | 50 | fixture input |
| Other | 30 | fixture input |
| **Total cost** | **360** | 80+100+60+40+50+30 = 360 |
| **Contribution at list** | **140** | 500 − 360 = 140 (28.0% margin) |
| **Monthly equivalent after 40% discount** | **300** | 500 × (1 − 0.40) = 300; annual billed 300 × 12 = 3,600 (list annual 6,000) |
| **Discounted contribution before fixed expenses** | **−60** | 300 − 360 = −60 |

- The "monthly equivalent 300" is **revenue**, not contribution. At the 40% annual hypothesis the same 360 cost gives a **negative** contribution of −60 before fixed expenses. This is the expected value in the prompt's own fixture; under `S23-R074` it is exactly the case that should be flagged for review. It is **not** evidence that any real plan sells at 40% off (no such published offer was found) and not a real cost observation.
- Fixture status: **NOT_IMPLEMENTED / FIXTURE_ONLY**. It must be labelled a synthetic test fixture wherever used, never a price, cost or forecast.

### 6.2 What actually exists

1. **Control Center unit-economics slice — `BUILT / WIRED / FIXTURE_TESTED (M-9)`, flag OFF, revenue feed NOT connected.**
   - `marketplace:apps/api/src/ops/control-center-unit-economics.ts` (pure, bigint minor units, exact rationals, half-away-from-zero text; `UNAVAILABLE` with reason instead of zero/Infinity; `PROPOSED_DEFAULT` thresholds `minSample: 10`, `minChurnHistoryMonths: 3`): `contribution` (revenue − cost, labelled CONTRIBUTION not net profit), `contributionMarginPct`, `arpc` (paid revenue only), `cacPaid`/`cacBlended`/`cacSplit`, `monthlyChurn`, `ltvProvider` (churn 0 → `ZERO_CHURN_NO_FINITE_LTV`; non-positive margin rejected), `ltvToCac` (both OK + reliable), `paybackMonths` (needs positive monthly contribution), `sumPerCurrency` (never sums currencies; mixed currency → `NO_APPROVED_CONVERSION_POLICY`).
   - `control-center-contribution.ts`: revenue streams `SAAS_RECOGNIZED`, `SAAS_CONTRACTED`, `MARKETPLACE_COMMISSION_NET`, `LEDGER_FEE_NET`, `GMV` (not revenue), `TRIAL` (not paid); exclusions with reasons; cost sections `DIRECT` and `VARIABLE_OPEX`; acquisition shown beside, not subtracted; forecast costs excluded; no approved cost line → contribution UNAVAILABLE.
   - `control-center-cost-lines.ts`: manual, maker-checked, immutable management-accounting cost lines (not a ledger); categories in §5; compensation/payroll lines refused by construction.
   - `control-center-unit-economics-wire.ts` (origin/main): `REVENUE_FEED_NOT_CONNECTED` — revenue-dependent figures are forced to UNAVAILABLE until the revenue feed is connected; costs remain.
   - Flag `CONTROL_CENTER_UNIT_ECONOMICS_ENABLED` default **OFF**; kx-test template `false`; routes 404 while off; status in `marketplace:Docs/CONTROL_CENTER.md:409` = "BUILT / WIRED / FIXTURE_TESTED (M-9); kx-test template false; **not ENABLED**".
   - It is a retro **measurement** slice for actual periods, not a forward editable cohort pricing model. It has no fixture at EGP 500, no 30-new-providers/month cohorts, no free months, no 25%/40% discount hypotheses, no break-even/target-margin/sensitivity, no negative-economics review flag. Its tests were not re-run in this pass.

2. **`_docs/rev23/KX-13_Financial_Model_Unit_Economics.md` (Rev 2.7, 25 Nov 2026)** — a static reference financial model in a document: "Estimated. Month 1 = January 2027. All values in EGP … Planning assumptions, not forecasts or results." Selected recorded assumptions/outputs: new clinic signups 30 (M1) → 120 (M12) → 190 (M24) → 240 (M36); signup mix Lite 55%/Pro 35%/Clinic 10%; trial 6 months for M1–M8 founding then 3 months; trial→paid conversion 55% (45–62%); failed trials→Lite 60%; churn paid 2.0%/Lite 3.5%; prices Pro EGP 1,149 blended per doctor, Clinic EGP 4,897, +15%/yr indexation; Kiorex fee EGP 40; AI scribe 15% of paid doctors × EGP 400 from M7; Pharmacy ARPA EGP 1,000 / Lab EGP 1,800; Enterprise one contract/quarter at EGP 25k/month; COGS cloud USD 2.5k→15k, AI USD 1.5/active doctor, WhatsApp USD 3/clinic, PSP 2.5% of revenue; M36 revenue EGP 16.0M, gross margin 87%; M24 paid-clinic unit economics: ARPA EGP 3,239, gross margin 71%, blended CAC EGP 12,500 (assumption), payback 5.4 mo, LTV EGP 115,498, LTV/CAC 9. It explicitly says the model is not executable/input-editable and must be replaced with observed pilot cohorts; its assumptions differ from the S23 fixture/hypotheses (no 25%/40% discount hypothesis, no 30/month × 3 free months scenario tested, no EGP 500 cost stack).
   - Note KX-13's own caveats: "model outputs and every assumption unchanged", "not a forecast", PSP fee values not entered, commission per product inert until founder/CFO decision, no real ad spend, reward/credit amounts zero until a human sets them.

3. **Retro measurement of realized revenue exists elsewhere** (billing reads/predictions, MRR estimates in Control Center) but is outside this discovery's scope and not a pricing scenario model; not verified here.

### 6.3 Absent for S23

- Editable cohort scenario engine (30 new providers/month; three free months; pause; monthly 25% / annual 40% discounts; collections vs recognized revenue; churn; conversion; processing fees; migration amortization; variable margin; fixed costs).
- A checked-in EGP 500 fixture/test with an independent oracle; break-even floor; target margin; sensitivity; stacked-discount/expiry/refund/rounding tests; negative-economics review flag/workflow.
- Any observed cohort evidence for WTP, churn, conversion, support/marketing cost per provider or discount elasticity. Everything in KX-12/KX-13 is Proposed/Estimated.
- Real PSP fee values, Meta/WhatsApp prices, per-tenant hosting/storage/retrieval/migration costs. Control Center costs are manual lines and no feed is connected.

### 6.4 Derived arithmetic only (not policy, not a model)

- Fixture break-even list price = 360 (cost equals price, 0 contribution). At a 300 monthly equivalent the fixture is 60 below that floor.
- If one wanted a 75% contribution margin (the §31 field target, itself a proposed acceptance target, not an approved pricing policy) at cost 360, the list price would be 360 / 0.25 = 1,440. No code or approved document sets this for any plan.
- Sensitivity: cannot be computed from existing code; only the fixture arithmetic above can be shown.

---

## 7. Like-for-like Egyptian alternatives

- The only dated comparison found is the **vendor-published list snapshot of 2026-12-08** in `clinic:Docs/EG_LAUNCH_PRICING.md:40-74` (checked 2026-12-08): Reayaty (Starter 299/2,990; Basic 699/6,990; 1 doctor, patient caps; 30-day trial), Kashf w Roshetta (System 600; Booking 300; Full 800/month; 15-day trial), Docistra (Solo 9,999/yr; Team 24,999; Clinic 54,999; Center from 89,999; booking caps + overage), BioTech Lab (350 EGP/branch/month, updated 23 Nov 2026), PharmaEdge (Basic 1,000/10,200; Starter 2,000/20,400; Enterprise quote; 7-day trial), PharmaFlow (Promo 399 then 499/month; annual 3,999 first year), with first-year Kiorly-vs-peer clinic table and Lab/Pharmacy price recommendations. Dental RIS and home-nursing: "No reliable public list prices found same day **Low confidence — quote-only**".
- Caveats: these are vendor-published prices recorded by an internal doc nine days earlier, not first-party verified by this pass; currency EGP, monthly/annual periods and user/branch limits are noted only partially; **taxes, support and mandatory extras are not normalised**; no approved like-for-like methodology or refresh cadence is codified. `PRICING-01` ("Verified Egyptian benchmarks (dated first-party), 80% of cheapest comparable recurring price, approved margin, publish TEST plans…") is `NOT_STARTED` (`_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:275`).
- The "20% below the cheapest comparable offer" idea appears only in the prompt; no code, price rule or doc applies it automatically. The only related recommendations are narrative (e.g. Lab 499 draft vs BioTech 350, "keep 499 … do not hard-code a cut"; "recommend Ops review toward 399–449 if win-rate lags"). The KX-12 "warn if fee > 50% of lowest competitor benchmark" is a commission guardrail, not subscription pricing, and is not a 20%-below rule.
- No fresh web verification was performed for this baseline; anything beyond the above is **UNKNOWN**.

---

## 8. Gaps vs S23 requirements and next actions

| Cluster | Rows | Observed baseline | Gap | Next action (owner) |
|---|---|---|---|---|
| Label reconciliation | R001–R006 | §1 mapping: no Free/Essential/Professional/Business plan names; Enterprise exists; Free = overlay/acquisition; add-ons partial | Prompt package names do not match contracts | Founder/lead: confirm whether S23 names are generic labels or a rename/repackage request. Do **not** rename keys (subscriptions freeze `planId`/`planPriceId`). Record mapping in manifest `currentBehavior`. |
| Buyer segments & scope | R007–R014 | §3 derived mapping; Clinic & Pharmacy limits coded; Lab/Dental/Radiology limits null; no segment entity | Per-clinician/daily-professional pricing absent (EG seeds are per-tenant, no `extraClinicianAmount`); Lab/Dental/Radiology limits undecided; no priced user/assistant/branch/storage add-on | Founder + product owners: decide segment→plan mapping, per-clinician vs per-tenant and extra-seat/branch amounts; decide Lab/Dental/Radiology limits. |
| Commercial mechanics | R015–R023 | §4: grace/proration/grandfathering/renewal/cancellation/invoices/eligibility exist in Clinic (local); overage/add-ons unwired; pause absent; product parity unproven | Overage & add-on charges not wired; no pause; LG-SUB-3 open; multi-product parity | Engineering: wire or explicitly defer add-on/overage billing with prices from founder; decide LG-SUB-3; define pause contract (V7 C14). Verify same mechanics per product; add fixtures. |
| Transitions & price governance | R024–R029 | PL-07/SB-06/SUB-01 local tests referenced; preview/validFrom/audit exist; offers have rollback; PlanPrice has no explicit rollback; `offers: []` | No closure-32 transition test or independent oracle; PlanPrice rollback procedure undefined; deployed evidence absent | QA/engineering: add synthetic plan-transition-without-data-loss test + price-change preview/effective/audit/rollback test on a candidate; define rollback = supersede/cancel-migration; run existing Clinic tests against candidate; re-probe. |
| Separate cost models | R030–R037 | §5: meters and coarse Control Center cost categories only; all eight named cost lines lack a cost/price model | SMS/WhatsApp, imaging storage/retrieval, heavy migration, specialized connectors, premium support, hardware, extra branches/storage, payment services | Finance + product: define measurable unit cost/price for each line (or record DEFERRED with owner); extend cost categories/feeds; set PSP/Meta/retrieval values only with dated sources. |
| Egyptian comparison | R038–R041 | §7: one dated 8 Dec vendor snapshot, low-confidence gaps, no codified methodology, no 20% rule | First-party verified, like-for-like, dated sources with currency/period/limits/support/taxes not re-established; 20%-below scenario not implemented/never automatic | Finance/ops: refresh benchmark with URL/date/currency/period/limits/taxes/support columns, label unknown, keep 20%-below as scenario only. |
| Cohort scenario model | R042–R055 | KX-13 static Estimated doc only; no executable editable model; S2 slice flag OFF/unwired; revenue feed not connected | No editable assumptions, no separate lines (collections, recognized revenue, churn, conversion, processing fees, migration amortization, variable margin, fixed costs) | Engineering/finance: build a pure, versioned, synthetic cohort scenario calculator (bigint minor units, rounding half away from zero, currencies never summed) behind a flag/label `ESTIMATED`; keep disconnected from live prices. |
| Fixture & outputs | R056–R074 | §6.1 hand check only: 360 / 140 / 300 / −60; no checked-in fixture, no break-even/target margin/sensitivity/stacking/expiry/refund/rounding/negative-review | Nothing implemented or tested | Engineering/finance: check in the EGP 500 fixture with independent expected values; compute break-even, target margin, sensitivity; tests for stacked discounts (offers currently non-stacking/one-best), expiry, refunds, rounding; flag negative economics for review. |
| Founder catalogue decisions & publication | cross-cutting (FND-01, FA-11, PRICING-01/02, E12) | Only Clinic kx-test prices published; all other amounts undecided; production `NEEDS_FOUNDER` | Amounts + Dental/Radiology module list + Nursing model + production publication | Founder: decide amounts/visibility; then authorized maker-checker publish on TEST; re-probe `GET /api/v1/public/plans`; verify localized Account/checkout/invoice/renewal (E12). |

**Suggested order for the lead:** (1) record this baseline's `currentBehavior` into the S23 manifest rows without changing `result` (all remain `NOT_STARTED` until verified); (2) raise founder decisions FND-01/FA-11/Nursing/per-clinician/limits; (3) in parallel build the pure S23 cohort-scenario calculator + EGP 500 fixture behind an ESTIMATED flag (no live pricing changes); (4) decide whether add-on/overage billing is wired now or explicitly deferred; (5) re-probe the public catalogue once decisions/publishes exist.

---

## 9. Row-level baseline for S23-R001…R074

Status here is the **observed discovery state**, not a closure result; no row is verified/accepted. Evidence refs are to this document's sections and the sources above.

| Row | Requirement (manifest title) | Baseline observation | Gap / next |
|---|---|---|---|
| S23-R001 | Review Free against existing plan contracts | No public "Free" plan; Free Forever overlay (0, 1/1/1, 100 patients, 60 appts, 250 MB, flag OFF) + legacy commission Lite flow (0 + fees) | Confirm which is "Free"; enable/UI/deploy untested |
| S23-R002 | Review Essential | No Essential plan; nearest low paid = Solo 699; Pharmacy/Lab LITE TBD | Confirm label mapping |
| S23-R003 | Review Professional | No Professional plan; PRO editions: Team 1,599; Pharmacy/Lab/Dental/Radiology/Nurse PRO unpriced | Confirm label mapping; amounts |
| S23-R004 | Review Business | No Business plan; Business site reads same public contract; staff app = Clinic entitlement | Decide staff-app model |
| S23-R005 | Review Enterprise | Clinic ENTERPRISE quote-only; Pharmacy ENTERPRISE code-only; unlimited limits + enterprise_org/dedicated_support; no contract/PO/amendment tooling | Enterprise contract billing (V7 C05) |
| S23-R006 | Review add-ons | Constants only (packs 299/249/300; ai_scribe; insurer_claims; meters); no wired charge; no hardware/premium-support SKU; staff app none | Wire/defer; founder prices |
| S23-R007 | Individual buyers | Solo 699, Free Forever (OFF), Pharmacy/Lab LITE, Nurse Lite draft | Unpriced products; Free Forever not enabled |
| S23-R008 | Small-practice buyers | Team 1,599; Pharmacy PRO (draft 999); Lab PRO (draft 999); Dental/Radiology limits null | Amounts & limits |
| S23-R009 | Daily professional buyers | Only PER_TENANT seeds; PER_CLINICIAN column + extraClinicianAmount exist unused; KX-12 1,299/clinician proposed; no per-day pricing | Decide model and seed |
| S23-R010 | Multi-user buyers | Assistant limits 2/10/20/−1; Pharmacy users 2/5/null; staff app on all Clinic plans; no priced user/assistant add-on | Decide per-seat pricing |
| S23-R011 | Multi-branch buyers | Center 2 branches; Enterprise unlimited; Pharmacy CHAIN unlimited; Lab CHAIN capability only; extra branch 500 proposed | No extra-branch SKU; limits unenforced |
| S23-R012 | Enterprise buyers | Quote-only Clinic; no negotiated terms/PO/commitments/amendments | V7 C05; contract billing |
| S23-R013 | Included value | PLAN_MATRIX module sets; public whitelist; Pharmacy/Lab copy; `pack_dental` false on all Clinic plans | Parity/copy vs enforcement mismatches |
| S23-R014 | Limits | Clinic 1/5/10/−1 etc.; Free Forever quotas; Pharmacy users/branches; Lab/Dental/Radiology null | Decide null limits; storage not measured |
| S23-R015 | Overage | Meter enum/counters + USAGE_OVERAGE line type exist; live settlement passes `usageOverage: 0` | Not wired; V7 C04 |
| S23-R016 | Grace | 30-day Lite read-only grace; dunning GRACE D+1..D+14 then Lite at D+15; legacy READ_ONLY/SUSPENDED path | No overage grace; deployed values unprobed |
| S23-R017 | Plan changes | PL-07 preview/change/seats, immediate upgrade, period-end downgrade, proration, reactivate | `creditUnusedOnDowngrade` not applied (LG-SUB-3); parity unproven |
| S23-R018 | Pause | No subscription pause/resume; autoRenew-off is downgrade-at-period-end; dunning pause is internal only | V7 C14; build or defer |
| S23-R019 | Renewal | autoRenew ON default, daily roll w/ lock, retries D+1/3/7, NO_ACTIVE_PRICE rolls free | Live sandbox not proven (V7 C01) |
| S23-R020 | Cancellation | cancelAtPeriodEnd / auto-renew off → Lite at period end; confirmation; data retained | Cross-product parity unverified |
| S23-R021 | Invoices | KiorlyInvoice line types + monthly statement + gapless numbering + tax display | ADDON/OVERAGE lines zero; tax value NEEDS_HUMAN; other products unverified |
| S23-R022 | Feature eligibility | `@RequiresEntitlement`, PLAN_MATRIX, flag intersection, overrides, 402 paywall | Open gating decisions (e.g. Pay collections); parity |
| S23-R023 | Grandfathering | PlanPrice versions + frozen planPriceId + SB-06 migrations (30d notice, lock, consent-by-continuing) + founding cohort 500/24 mo | Local tests not re-run; deployed unverified |
| S23-R024 | Test plan transitions without data loss | Local test docs reference pl07/sub01/sb06 etc.; no closure-32 independent test | Add synthetic transition test with oracle; verify data retained |
| S23-R025 | Preview for pricing changes | Clinic `preview:true` MRR impact; PlanPriceProposal preview; offers preview rows | Deployed/UI unverified; other products not checked |
| S23-R026 | Future effective date | PlanPrice validFrom; offers effectiveFrom/To; migrations effectiveAt | Present in code; untested here |
| S23-R027 | Audit for pricing changes | Proposals audit `kiorly.plans.price_*`, offer history, SubscriptionEvent, Clinic PriceApproval trail | Runtime audit not inspected |
| S23-R028 | Rollback for pricing changes | Offers have ROLLED_BACK; PlanPrice has no explicit rollback (supersede/new version; pending migrations cancelled on plan change) | Define/implement PlanPrice rollback procedure or record as supersede-only |
| S23-R029 | Never silently reprice existing customers | Offers `NEW_SUBSCRIPTIONS` only; SB-06 moves existing only at renewal after notice/lock | Verify tests; no live reprice observed |
| S23-R030 | Separate cost model: SMS/WhatsApp | Meters + manual MESSAGING_COMMS category; no price/cost model; Meta rate not modelled | Build model or defer |
| S23-R031 | Separate cost model: imaging storage and retrieval | ABSENT | Build or defer |
| S23-R032 | Separate cost model: heavy migration | ABSENT (no migration cost category) | Build or defer |
| S23-R033 | Separate cost model: specialized connectors | ABSENT | Build or defer |
| S23-R034 | Separate cost model: premium support | Only `dedicated_support` entitlement on Enterprise | Price/model absent |
| S23-R035 | Separate cost model: hardware | ABSENT from plan/add-on contracts | Build or defer |
| S23-R036 | Separate cost model: extra branches/storage | Extra branch 500 proposed; storage packs proposed price TBD; storage not measured | Build or defer |
| S23-R037 | Separate cost model: payment services | Commission defaults seeded (3%/2%/3% etc.); PSP fee values unset; order/booking fee test points proposed | Not a subscription line; values absent |
| S23-R038 | Compare like-for-like Egyptian alternatives | Dated 8 Dec vendor snapshot in clinic Doc; partial limits; no tax/support normalisation; not first-party verified | Refresh with dated sources + criteria |
| S23-R039 | Label unknown when evidence unavailable | Docs label unknowns ("low confidence — quote-only", null drafts, NEEDS_FOUNDER); account shows quote/tbd | Practice not enforced by a tool |
| S23-R040 | Treat 20% below cheapest as scenario | ABSENT (prompt only) | Implement scenario-only once benchmark exists |
| S23-R041 | Never treat 20% below as automatic instruction | ABSENT/no rule; only narrative recommendations | Record as explicit prohibition |
| S23-R042 | Build editable cohort scenarios | ABSENT; KX-13 static doc only; S2 slice is retro measurement | Build pure editable scenario model |
| S23-R043 | Hypothesis: 30 new providers per month | Not editable; KX-13 static doc has 30 clinic signups/month (M1) | Build input |
| S23-R044 | Hypothesis: three free months | No 3-month hypothesis; EG seed trial standard 30 / founding 90; KX-12 180/90; KX-13 6→3 months | Decide trial policy; build hypothesis |
| S23-R045 | Hypothesis: pause | ABSENT as feature and model | Build/decide |
| S23-R046 | Hypothesis: monthly 25% discount | Not a configured offer/scenario; offers support PERCENT_OFF | Build hypothesis |
| S23-R047 | Hypothesis: annual 40% discount | Not configured; published Clinic annual saving ≈16.7% | Build hypothesis; fixture shows negative |
| S23-R048 | Separate model line: collections | No cohort cash-collections model; contribution view lists revenue streams (feed not connected) | Build line; connect feed |
| S23-R049 | Separate model line: recognized revenue | `SAAS_RECOGNIZED` stream exists in contribution view but UNAVAILABLE (feed not connected) | Connect feed; build cohort line |
| S23-R050 | Separate model line: churn | `monthlyChurn` KPI (≥3 months history, k≥10) in flag-OFF slice; no scenario churn | Build scenario churn |
| S23-R051 | Separate model line: conversion | ABSENT (KX-13 has 55% assumed trial→paid) | Build |
| S23-R052 | Separate model line: processing fees | `PSP_FEES` cost category exists; fee values unset; no scenario line | Set values; build line |
| S23-R053 | Separate model line: migration amortization | ABSENT | Build line |
| S23-R054 | Separate model line: variable margin | Contribution/margin KPIs exist (flag OFF, feed disconnected); no scenario variable margin | Build scenario line |
| S23-R055 | Separate model line: fixed costs | Manual cost lines exist; contribution excludes acquisition; no fixed-cost scenario or fixed-cost split | Build line |
| S23-R056 | Validate fixture at EGP 500 | Not in any test/code; hand-check done here only | Check in fixture/test |
| S23-R057 | Fixture input: hosting 80 | Prompt-only input; not in code | Fixture |
| S23-R058 | Fixture input: support 100 | Prompt-only | Fixture |
| S23-R059 | Fixture input: messaging 60 | Prompt-only | Fixture |
| S23-R060 | Fixture input: storage 40 | Prompt-only | Fixture |
| S23-R061 | Fixture input: migration 50 | Prompt-only | Fixture |
| S23-R062 | Fixture input: other 30 | Prompt-only | Fixture |
| S23-R063 | Fixture expectation: cost 360 | Hand-verified 80+100+60+40+50+30 = 360; no fixture yet | Fixture/test |
| S23-R064 | Fixture expectation: contribution 140 | Hand-verified 500−360 = 140 (28%); no fixture yet | Fixture/test |
| S23-R065 | Fixture expectation: monthly equivalent 300 after 40% discount | Hand-verified 500×0.60 = 300 (annual 3,600); no fixture yet | Fixture/test |
| S23-R066 | Fixture expectation: contribution minus 60 before fixed expenses | Hand-verified 300−360 = −60; negative review case; no fixture yet | Fixture/test + negative flag |
| S23-R067 | Show break-even floor | ABSENT; derived 360 at fixture only | Build output |
| S23-R068 | Show target margin | ABSENT for pricing model; §31 field target 75% is an acceptance target; derived list 1,440 at cost 360 only | Decide approved target; build output |
| S23-R069 | Show sensitivity | ABSENT | Build output |
| S23-R070 | Stacked discounts | Offers never stack (one largest reduction; new subscriptions only); no cohort stacking test | Define stacking policy; tests |
| S23-R071 | Expiry | Offers effectiveTo + 15-min catalogue TTL; PlanPrice validTo; no scenario discount expiry | Build test in scenario |
| S23-R072 | Refunds | Finance refunds/credit notes exist in product domains; no unit-economics refund simulation | Build scenario test |
| S23-R073 | Rounding | Money helpers exist (bigint minor units; half-away-from-zero; offer percent floor((a·v+5000)/10000)); no S23 fixture rounding test | Add rounding tests |
| S23-R074 | Flag negative economics for review | ABSENT; KPIs return values with UNAVAILABLE guards only (LTV rejects non-positive margin); no review flag/workflow | Implement flag (fixture −60 is the first case) |

---

## 10. Conflicts and handover notes for the lead

- **Clinic ladder conflict:** `KX-12` (25/27 Nov) says Pro 1,299/clinician and Clinic 3,499 + 699/extra; `clinic:Docs/EG_LAUNCH_PRICING.md` (8 Dec), `plan-catalog-seed.ts`, and the 16 Dec probe say Solo 699/6,990, Team 1,599/15,990, Center 2,999/29,990, all PER_TENANT. The EG seed/probe is the current kx-test state; KX-12 is a historical/proposed reference. Manifest rows that point `repoPath` at `KX-14_GTM_Marketing_Plan.md` or `KX-13` should also cite the actual contract files above.
- **KX-13 assumptions conflict with the S23 fixture** (e.g. 55% conversion, 2% churn, EGP 40 fee, 87% M36 gross margin vs 28% list / −20% discounted fixture margin). Do not merge them.
- **Nurse `NURSE_PRO`:** price seed says `includedClinicians: 30`; `PLAN_MATRIX` says `max_clinicians: 1`. Verify which is intended before any publication.
- **Pharmacy/Lab site ids:** code default content uses `basic`/`advanced`/`chain`; the 16 Dec probe showed `lite`/`pro`/`chain` (saved setting). Product editions are `LITE`/`PRO`/`CHAIN`/`ENTERPRISE` (Pharmacy) and `LITE`/`PRO`/`CHAIN` (Lab). Any manifest/test must not hard-code one display id without checking the live catalogue.
- **`pack_dental` false on all Clinic plans** while `SPECIALTY_PACK_ADDONS` lists a dental chart pack at 299 — do not advertise or bill it until resolved.
- **Offers code exists on `origin/main`** (since 12 Dec) but the 16 Dec probe returned `offers: []`; do not state any offer is live. Whether the deployed API equals `origin/main` (`5ce9b6c4`) is unverified.
- **No network probe, no test run, no database read** in this pass; all runtime claims are from the dated S03 probe/docs. Any row closure needs fresh evidence on an authorized candidate.
- All 74 manifest rows remain `NOT_STARTED`; this document only supplies `currentBehavior`/evidence pointers and next actions for the lead to fold into the manifest.
