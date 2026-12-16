# S03 price publication evidence — Pharmacy/Lab numeric prices, Dental/Radiology publication, Nursing coverage (16 Dec 2026)

Read-only evidence pass. No price was set, approved or published; no product code, plan, price
book or register was changed. This document is the only file created in this pass.

- **Worktree inspected:** branch `swarm/s03-pricing-evidence` at `ae512f30`.
- **Account checkout inspected:** `/Users/shall/Documents/Peraonal/Work/kx-depth/v6-account-login-sync`,
  branch `v6/unified-login-sync`, HEAD `604a4cf` (16 Dec 2026 06:22 +04). Paths below prefixed
  `account:` are in that checkout. This is not the Account main SHA recorded in the S03 row; only
  source/test files were read there, no Account file was modified.
- **Method:** grep of this worktree (`_docs/`, `platform/`) and the Account checkout (`apps/`,
  `Docs/`, site tests), plus one anonymous read-only probe of the public plans contract (below).
  No authenticated Control Center call, no database read, no product-repo checkout other than
  Account, and no Account vitest run was performed in this pass.
- **Scope:** the four S03 rows left unverified — Pharmacy/Lab numeric prices, Dental/Radiology
  publication, Nursing coverage. The already-verified S03 parts (PRICE-01 fixtures, plans/commercial
  tests, legacy-brand grep) are not re-verified here.

## Dated public-catalog probe — what the base data actually says

`GET https://test.kiorly.com/api/v1/public/plans` (public, no credentials, read-only) returned
**HTTP 200**, captured 2026-12-16 18:42:32 UTC (22:42 Asia/Dubai). Response metadata:
`contract: kiorly.public-plans.v1`, `generatedAt: 2026-12-16T18:41:56.319Z`,
`expiresAt: 2026-12-16T18:56:56.319Z`, `catalogRevision: 81d85e7930c4957f`,
`market: {code: EG, currency: EGP}`. Raw-body sha256:
`db15b08e812d5d6b7dc7e467b7bfd979d01dc77730d7308948365e2532a97f67`.
Module ids present: **`clinic`, `pharmacy`, `lab` only**; `offers: []`.

| Module | status | Plans / published prices in the answer |
|---|---|---|
| `clinic` | `OK` | Solo (`lite`) `SET`: `699` monthly / `6990` annual EGP; Team (`pro`) `SET`: `1599` / `15990`; Center (`clinic`) `SET`: `2999` / `29990`; Enterprise (`enterprise`) `QUOTE`, `prices: []` |
| `pharmacy` | `OK` | `lite`, `pro`, `chain` — each `priceStatus: TO_BE_ANNOUNCED`, `prices: []` |
| `lab` | `OK` | `lite`, `pro`, `chain` — each `priceStatus: TO_BE_ANNOUNCED`, `prices: []` |
| `dental` | not in response | no module, no plans, no prices |
| `radiology` | not in response | no module, no plans, no prices |
| `nurse` | not in response | no module, no plans, no prices |

The probe is one timestamped snapshot (the contract expires 15 minutes after `generatedAt`). It
agrees with the earlier snapshot recorded in `_docs/v5-closure/OPS_EVIDENCE.md:17` — same
`catalogRevision 81d85e7930c4957f` — so this is the same published state, not a new publication.

## Bottom line

| Gap | Verdict | One-line finding |
|---|---|---|
| Pharmacy numeric prices | **NOT_FOUND** | Pharmacy plans are published (Lite/Pro/Chain) but every one is `TO_BE_ANNOUNCED` with `prices: []`; the only numeric Pharmacy amount found is `'499'` inside Account test fixtures, explicitly pinned fixtures, not base data. |
| Lab numeric prices | **NOT_FOUND** | Lab plans are published (Lite/Pro/Chain) but every one is `TO_BE_ANNOUNCED` with `prices: []`; the Account fixtures carry `lab ... plans: []` and no Lab amount was found. |
| Dental/Radiology publication | **CONTRADICTED** | Dental and Radiology editions exist in their product code, but both are absent from the public plans contract; records say `BUILT; not in public plans` and `NO_ACTIVE_PRICE` until a founder publish. |
| Nursing coverage | **UNVERIFIED** (no distinct published Nursing offer; Clinic-edition coverage and a quote-only Account tab only) | The contract has no `nurse` module. Account has a Nursing tab that resolves to quote-only; `OPS_EVIDENCE` records Clinic and Nurse sharing the Clinic Plan/PlanPrice tables; the Nursing ladder is labelled Proposed and price proposals cover Clinic/Pharmacy/Lab only. |

## Gap 1 — Pharmacy numeric prices: NOT_FOUND

No numeric Pharmacy subscription price exists in the inspected base data or in the public contract.

- Live probe (above): module `pharmacy`, `status: OK`, plans `lite` / `pro` / `chain`, all
  `priceStatus: TO_BE_ANNOUNCED`, all `prices: []`.
- `_docs/v5-closure/OPS_EVIDENCE.md:22` —
  "`| Pharmacy | Lite, Pro, Chain | none (TO_BE_ANNOUNCED) | edition matrix in code, PlanPrice empty | DEPLOYED_TEST (plans); prices MISSING |`".
- `_docs/v5-closure/commercial-catalog-drafts.json:19-28` — Pharmacy state
  "`PLANS_PRESENT_PRICES_MISSING (priceStatus TO_BE_ANNOUNCED)`", draft prices
  "`LITE: { MONTHLY: null, ANNUAL: null }`, `PRO: ... null`, `CHAIN: ... null`",
  `approved: NEEDS_FOUNDER`. Line 2 of the same file: "`DRAFT DATA ONLY. Not read by any runtime.
  ... No amount is invented: a null amount means the founder has not decided it.`"
- Account source carries no amount: `account:apps/kiorly-site/src/plans.ts:2-3` — "`The page
  holds NO plan, price or feature of its own: it reads the platform's public, read-only contract
  kiorly.public-plans.v1 ... and shows a price only when the contract carries one.`"; `:7-8` —
  "`Nothing is invented: no plan, price, trial, discount or commission.`" A grep of
  `account:apps/kiorly-site/src` found no plan price literal; the numeric hits are a generic
  minor-unit comment (`plans.ts:85`, `"6990.50" -> 699050`), ROI examples and guided-demo copy,
  not plan prices.
- The only numeric Pharmacy amount is a test fixture:
  `account:apps/kiorly-site/test/price01.test.ts:13-19` — "`// pinned fixture only: logic never
  hard-codes a price`", `FIXTURE = { solo: {...}, team: {...} }`, then
  "`{ id: 'pharmacy', status: 'OK', plans: [plan('lite', [price('MONTHLY', '499')])] }, { id: 'lab', status: 'OK', plans: [] }`".
  `account:apps/kiorly-site/test/plans.test.ts:24-25` — default test `price` amount `'499'` and
  "`the three historical Egypt checkpoints ... fixtures only, the page never types them`";
  `:75-78` asserts Pharmacy renders "`data-price-status="tbd"`" and must not match
  "`/\d{2,}|EGP|E£/`" — i.e. no number is shown for that fixture.
  `account:apps/kiorly-site/e2e/pricing-commercial.spec.ts:19-21` uses the same `'499'` stub,
  with `lab` empty.
- The monetization design volume is not publication evidence:
  `_docs/rev23/KX-12_Monetization_Pricing.md:71-80` heads its Pharmacy/Lab table "test points"
  and states at `:80` — "`WATCH: Pharmacy, lab and Kiorly Nurse prices are Proposed until >=15
  willingness-to-pay interviews per vertical (for Nurse: nurses and agencies) and a paid pilot.`"
  It is a proposal, unsigned per `:134`, and no PlanPrice row carries it.

**What evidence is still missing / next step:** the founder amount decision (FND-01; PRICING-01 is
`NOT_STARTED` at `_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:267`) and an authorized maker-checker
publication of Pharmacy PlanPrice rows on TEST (`_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:284`).
After that, re-read `GET /api/v1/public/plans` and record a Pharmacy module with numeric `amount`
values and `priceStatus: SET` (plus localized Account display and checkout/invoice/renewal use —
E12). No engineering-only evidence can close this gap without the founder publish.

## Gap 2 — Lab numeric prices: NOT_FOUND

No numeric Lab subscription price exists in the inspected base data or in the public contract.

- Live probe (above): module `lab`, `status: OK`, plans `lite` / `pro` / `chain`, all
  `priceStatus: TO_BE_ANNOUNCED`, all `prices: []`.
- `_docs/v5-closure/OPS_EVIDENCE.md:23` —
  "`| Lab | Lite, Pro, Chain | none (TO_BE_ANNOUNCED) | edition matrix in code | DEPLOYED_TEST (plans); prices MISSING |`".
- `_docs/v5-closure/commercial-catalog-drafts.json:31-40` — Lab state
  "`PLANS_PRESENT_PRICES_MISSING (priceStatus TO_BE_ANNOUNCED)`", draft prices all `null`,
  `approved: NEEDS_FOUNDER`; the file header says amounts are not invented.
- Account fixtures contain no Lab amount: `account:apps/kiorly-site/test/price01.test.ts:19` —
  "`{ id: 'lab', status: 'OK', plans: [] }`"; `account:apps/kiorly-site/test/plans.test.ts:30` —
  "`... { id: 'lab', status: 'OK', plans: [] }`"; `account:apps/kiorly-site/e2e/site.spec.ts:305-306`
  — Pharmacy `TO_BE_ANNOUNCED` with `prices: []`, Lab `plans: []`. A grep of
  `account:apps/kiorly-site/src` and `test` found no numeric Lab plan price fixture. The page's
  no-local-price rules are the same as Gap 1 (`account:apps/kiorly-site/src/plans.ts:2-3,7-8`;
  `account:apps/kiorly-site/README.md:52,62,64`).
- `_docs/rev23/KX-12_Monetization_Pricing.md:71-80` lists Lab alongside Pharmacy as Proposed test
  points only, "`Proposed until >=15 willingness-to-pay interviews`" — not published data.

**What evidence is still missing / next step:** the same founder amount decision and authorized
maker-checker Lab PlanPrice publication on TEST; then a fresh read-only probe must show a Lab
module with numeric `amount` values and `priceStatus: SET`, followed by localized Account display
and checkout/invoice/renewal evidence (E12). Nothing in the Lab side was found that could be
quoted as a live price.

## Gap 3 — Dental/Radiology publication: CONTRADICTED

Dental and Radiology are built editions in their product repositories, but they are not published:
neither appears in the public plans contract, and the records explicitly say so.

- Live probe (above): module ids are `clinic`, `pharmacy`, `lab` only; no `dental` and no
  `radiology` entry at all; `offers: []`.
- `_docs/v5-closure/OPS_EVIDENCE.md:24-25` —
  "`| Dental | LITE, DENTAL_PRO | none | dentalCatalog in Dental subscription code; signed plans admin routes (R10-15) | BUILT; not in public plans |`"
  and
  "`| Radiology | LITE, RADIOLOGY_PRO | none | radiologyCatalog in Radiology subscription code | BUILT; not in public plans |`".
  Criterion 5 at `:7` repeats: "`Dental and Radiology editions exist but are absent from the public plans`".
- `_docs/v5-closure/commercial-catalog-drafts.json:43-65` — both states are
  "`EDITIONS_PRESENT_NOT_IN_PUBLIC_PLANS_PRICES_MISSING`", with Dental prices
  `{ "LITE": "unpaid", "DENTAL_PRO": { "MONTHLY": null, "ANNUAL": null } }` and Radiology
  `{ "LITE": "unpaid", "RADIOLOGY_PRO": { "MONTHLY": null, "ANNUAL": null } }`,
  `approved: NEEDS_FOUNDER`. The file's own next step at `:76` is: "`Decide whether Dental and
  Radiology join the public plans contract (needs a code change in the marketplace module list)`".
- `_docs/control-center/FOUNDER_ACTION_REGISTER_2026-12-14.md:27` (FA-11) —
  "`Dental tip 29c0cbea; COM surfaces NO_ACTIVE_PRICE until publish; ... READY_FOR_FOUNDER
  (amounts BLOCKED_FOUNDER; eng connectivity ≠ published EGP)`"; `:41` — "`only PlanPrice publish
  is founder → FA-11`".
- `_docs/control-center/ACCEPTANCE_104_EVIDENCE_REGISTER_2026-12-15.md:167` (COM-AT15) —
  "`FIXTURE_TESTED (NO_ACTIVE_PRICE) ... Amounts = BLOCKED_FOUNDER (FA-11)`"; `:51` (AZ-G) —
  "`Dental PlanPrice still NO_ACTIVE_PRICE until founder publish`".
- `_docs/control-center/STRATEGIC_REUSE_MATRIX_2026-12-16.md:75` —
  "`Egypt catalogue prices for Dental, Pharmacy, Lab, Radiology are BLOCKED_FOUNDER`".
- `_docs/final-closure-2026-12-09/PROVIDER_ONBOARDING_QUALIFICATION.md:51` —
  "`| Dental, Radiology, Nurse price proposals | price proposals cover Clinic, Pharmacy, Lab only | MISSING |`".
- Account behaves exactly as the contract requires for absent products:
  `account:apps/kiorly-site/src/plans.ts:7-8` — a product the contract does not list "`says so and
  offers a quote. Nothing is invented`"; `account:apps/kiorly-site/README.md:64` — "`A product
  the contract does not list, or lists without a published (subscribable) plan, is quote-only`";
  `account:apps/kiorly-site/test/plans.test.ts:82-86` expects `data-product-quote` for `lab`,
  `radiology`, `dental`, `nurse` in the absent-module fixture and join links for `RADIOLOGY` /
  `DENTAL`; `account:apps/kiorly-site/test/site.test.ts:74-83` asserts the Dental/Radiology site
  pages make "`no invented price`" (`not.toMatch(/\d\s*(EGP|جنيه|USD|\$)|ج\.م/...)`).
  `account:apps/kiorly-site/e2e/site.spec.ts:329-333` shows a price only for Clinic and a
  `tbd` for Pharmacy, then a quote CTA for Dental.

**What evidence is still missing / next step:** (1) the product-side code change to add Dental and
Radiology to the marketplace public-plans module list; (2) the founder amounts and maker-checker
publication on TEST (`NO_ACTIVE_PRICE` is the current recorded state); (3) a fresh read-only probe
showing `dental` and `radiology` modules with numeric `amount` values and `priceStatus: SET`;
then verify the localized Account display and checkout (E12). Any statement that Dental/Radiology
are published would be contradicted by the current contract and by the records above.

## Gap 4 — Nursing coverage: UNVERIFIED (no distinct published Nursing offer; Clinic-edition coverage and quote-only tab only)

The evidence supports two narrower statements — Nursing is an edition covered by the Clinic
catalog, and the Account site has a Nursing tab that falls back to quote-only — but it does not
verify a distinct published Nursing offer or Nursing prices.

- Live probe (above): no `nurse` module in the public plans contract; only `clinic`, `pharmacy`,
  `lab`. There are no Nursing plans or amounts to display from the platform.
- Account coverage of the product surface:
  `account:apps/kiorly-site/src/plans.ts:17` — "`export const PRODUCT_IDS = ['clinic', 'pharmacy', 'lab', 'radiology', 'dental', 'nurse'] as const;`";
  `account:apps/kiorly-site/README.md:64` — "`Six products always have a tab (Clinic, Pharmacy,
  Lab, Radiology, Dental, Nursing). A product the contract does not list ... is quote-only`";
  `account:apps/kiorly-site/test/plans.test.ts:82-86` expects the `nurse` tab and
  `data-product-quote="nurse"` when absent; `:89-99` asserts the Nursing panel is quote-only in
  both languages (`data-quote-only`, "`Request a quote`", no "choose this plan"). In
  `account:apps/kiorly-site/test/commercial-mount.test.ts:43-48`, switching to nursing clears the
  clinic plan and selection ("`strip.hidden === true`, no pressed select-plan button"), sends
  "`{ product: 'nurse', plan: null, cadence: null, intent: 'quote' }`". `account:apps/kiorly-site/test/site.test.ts:74`
  forbids an invented price and `:235-240` forbids `offers`/`price` in structured data. No numeric
  Nursing plan amount exists in the Account source or tests.
- Worktree records place Nursing inside the Clinic catalog rather than a separate module:
  `_docs/v5-closure/OPS_EVIDENCE.md:21` —
  "`| Clinic and Nurse | Solo (lite), Team (pro), Center (clinic), Enterprise (quote only) | Solo 699 monthly / 6,990 annual; Team 1,599 monthly; Center 2,999 monthly; Enterprise quote | Clinic Plan and PlanPrice tables | DEPLOYED_TEST; production amounts NEEDS_FOUNDER |`".
  `_docs/v5-closure/commercial-catalog-drafts.json:12-16`: Clinic "`includes: ["nurse edition", "staff app entitlement mobile_staff_app"]`",
  "`state: PRICED on kx-test (Solo, Team, Center with amounts; Enterprise quote only)`", "`approved:
  NEEDS_FOUNDER (existing amounts are test-environment values; production publication is a founder act)`".
  The drafts list has no `nurse` catalog entry; its `openForFounder` list (`:74-78`) names only
  Pharmacy, Lab, Dental, Radiology amounts and Dental/Radiology module-list membership.
- Price-proposal coverage does not include Nursing:
  `_docs/final-closure-2026-12-09/PROVIDER_ONBOARDING_QUALIFICATION.md:51` —
  "`| Dental, Radiology, Nurse price proposals | price proposals cover Clinic, Pharmacy, Lab only | MISSING |`".
  `_docs/LAUNCH_PREPARATION_GUIDE.md:93` still puts "`nurse plan prices`" among the founder /
  clinical review items.
- The only Nursing price ladder found is explicitly proposed and unpublished:
  `_docs/rev23/KX-12_Monetization_Pricing.md:60` heads "`### Kiorly Nurse (edition, Egypt) — Proposed`"
  and `:80` says "`Pharmacy, lab and Kiorly Nurse prices are Proposed until >=15
  willingness-to-pay interviews per vertical (for Nurse: nurses and agencies) and a paid pilot.`"
  `_docs/rev23/KX-23_Kiorly_Nurse_PRD.md:78-79` — "`## 05 Plans (Proposed)` / `Validate with ≥15
  willingness-to-pay interviews (nurses and agencies) before publishing.`"

**What evidence is still missing / next step:** a decision on the Nursing commercial model — either
(a) keep Nursing as a Clinic edition: prove how a Nursing organisation is offered the Clinic plan
price through the public contract/Account flow (the current public contract has no `nurse` module
and the Account Nursing tab is quote-only), or (b) publish a distinct `nurse` module/PlanPrice
through the authorized maker-checker flow (price proposals currently do not cover Nursing). Either
way the founder-amount/publication evidence is missing; then re-probe the contract and record the
localized Nursing display or documented offer path. This matches the S03 next action "verify
Pharmacy/Lab prices and publication + Nursing offer" (`_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:153`).

## What evidence is still missing — summary

| Gap | Current state | Missing evidence | Next executable step |
|---|---|---|---|
| Pharmacy numeric prices | Plans published, all `TO_BE_ANNOUNCED`, `prices: []`; test fixture `'499'` only | Founder amount decision + authorized maker-checker PlanPrice publication on TEST | Publish/re-probe `GET /api/v1/public/plans`; expect numeric Pharmacy amounts + `SET`; then localized Account/checkout verification (E12) |
| Lab numeric prices | Plans published, all `TO_BE_ANNOUNCED`, `prices: []`; fixtures have `lab plans: []` | Founder amount decision + authorized maker-checker PlanPrice publication on TEST | Publish/re-probe as above; expect numeric Lab amounts + `SET`; then Account/checkout verification (E12) |
| Dental/Radiology publication | Editions built in product code; absent from public plans; `NO_ACTIVE_PRICE` until founder publish | Marketplace module-list code change + founder amounts + maker-checker publish | Add both to public plans, publish prices, re-probe for `dental`/`radiology` modules with `SET` amounts; verify Account/checkout (E12) |
| Nursing coverage | No `nurse` module in contract; Account Nursing tab quote-only; Clinic catalog "includes nurse edition"; Nurse ladder Proposed; proposal coverage MISSING | Decision on Nursing model (Clinic edition vs own module), founder amounts and publication if applicable; evidence of the offer path a nurse sees | Decide model; publish or document Clinic-edition offer; re-probe and record localized Nursing offer path |

Related unclosed rows consistent with these findings:
`_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:267` PRICING-01 `NOT_STARTED` ("publish TEST plans
through maker-checker, all six products, no invented prices"), `:284` FND-01 (founder blocker for
Egypt dental/pharmacy/lab/radiology/nursing amounts; "authorize maker/checker publish on TEST"),
and `_docs/LLM_HANDOFF.md:234,236` (16 Dec S03 partial entries).

No register or other file was edited by this pass. The S03 row remains `PARTIAL` until the
founder-authorized publication exists; this document does not change any status.
