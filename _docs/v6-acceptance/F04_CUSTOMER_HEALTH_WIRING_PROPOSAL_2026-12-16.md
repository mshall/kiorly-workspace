# F04 Customer Success Health Score — wiring proposal (16 December 2026)

**Status:** PROPOSAL ONLY — this document changes no code and closes no requirement. F04 remains
`NOT_STARTED` in the closure register until wiring, playbooks, outcomes and evidence exist.

**Worktree / base:** `swarm/f04-customer-health` at `ae512f30` (origin/main). The engine, its tests and
the workspace docs were read in this worktree. The marketplace, clinic, account and other product
repositories are **not present here**; every statement about a marketplace or product file is a
documented claim from the workspace docs (named at the citation) and must be re-checked against the
target repo before editing. Evidence labels used below:

- **VERIFIED HERE** — file/line read in this worktree.
- **DOC CLAIM** — recorded in a workspace doc about another repo, not independently re-verified here.
- **NOT FOUND / DESIGN** — absent from the sources inspected, or a proposed design not yet built.

---

## 1. Acceptance requirement text

The F04-specific acceptance wording available in `_docs/v6-acceptance/` is the closure-register row
and the capability-audit row. No separate verbatim F04 sentence exists in the canonical E/X manifest
(that manifest covers E01–E20 and X01–X08 only; `platform/test/v6-acceptance-manifest-integrity.test.ts:1-8`).

`_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:208` (VERIFIED HERE):

> | F04 | Customer Success Health Score | CC/marketplace + products | reuse customer health if present | explainable factors/confidence, missing data, playbooks, outcomes | NOT_STARTED | audit existing |

`_docs/v6-acceptance/F_CAPABILITY_AUDIT_2026-12-16.md:54` (VERIFIED HERE) adds the audit receipt and
verdict `EXISTS_CANDIDATE`:

> Pure engine only. `_docs/v5/checkpoint/shared-services.md:4` lists `customer-health` as "Built and
> tested … not wired to any product"; `_docs/v5/FINAL_GO_NO_GO_MATRIX.md:24` "not wired to any
> product or screen". No playbooks/outcomes persistence found. Next: wire into CC/marketplace, add
> playbook/outcome records and real inputs.

The same audit names F04 the top reuse candidate: "already a transparent, weighted health score that
discloses missing components and returns `INSUFFICIENT_DATA` below 60% measured coverage; it is pure,
tested and unwired. Highest reuse value for CC/marketplace customer success — wiring and
playbook/outcome records are the work." (`_docs/v6-acceptance/F_CAPABILITY_AUDIT_2026-12-16.md:79-82`).

The broader Customer Success lifecycle acceptance text that contains "customer health" is AZ-P
(`_docs/control-center/ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md:56-57`):

> Verify onboarding, activation, actual standalone product adoption, customer health, account
> ownership, tasks, escalation, renewal and reporting.

Constraints that apply to any wiring (`_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:9-11`):
no production, no pilot mutation, TEST only, synthetic tenants only, no AI, no Migration Hub edits,
**no competing Control Center console**.

Acceptance focus decomposed:

| Acceptance phrase | What the shared engine gives today | What wiring must add | Status |
|---|---|---|---|
| explainable factors | 7 components, each with `weightBps`, `scoreBps`, static `note` (`platform/engines/customer-health.ts:22,31-37`) | raw input value, source and `asOf` per factor; EN/AR copy keyed by component id; display of the measured arithmetic | partial |
| confidence | **No `confidence` field.** Only `coverageBps` (measured weight), `missing[]`, `status`, `band` (`:23,39-44`) | label and explain coverage as **data coverage**, not a probability; no statistical confidence claim | design decision |
| missing data | null inputs are omitted, never zero-scored; coverage < 6000 bps → `INSUFFICIENT_DATA`, `scoreBps: null`, `band: null` (`:29-44`) | adapter must always pass explicit `null` (never `undefined`) and a reason per missing input; UI must show missing list without a score | engine exists; adapter needed |
| playbooks | none | versioned, advisory playbook records in the existing CS surface; no new console, no automatic execution | NOT FOUND |
| outcomes | none | outcome records linking a playbook/task to baseline and after-window health, with different-person verification | NOT FOUND |

---

## 2. Engine API (VERIFIED HERE in `platform/engines/customer-health.ts`)

### 2.1 Inputs — `HealthInputs` (`:5-21`)

All rates are integer basis points (`bps`, 0..10000) unless noted. `null` means **not measured**;
the engine has no other missing sentinel and no provenance fields.

| Field | Line | Meaning (as written in the source) | Used by component |
|---|---|---|---|
| `workflowCompletionBps: number \| null` | `:7` | "Workflow completions in the period divided by the completions the organisation's plan implies, in basis points (capped at 10000). Null when not measured." | `usage` (70% of the usage blend) |
| `activeUsersBps: number \| null` | `:8` | No comment in source. From `:29` it is a 0..10000 rate blended at 30% with workflow completion (denominator not defined by the engine). | `usage` (30% of the usage blend) |
| `featureAdoptionBps: number \| null` | `:9-10` | "Share of enabled features used at least once, in basis points." | `adoption` |
| `unresolvedIssues: number \| null` | `:11-12` | "Open technical issues older than the agreed time, count." | `issues` |
| `supportTicketsPer100Users: number \| null` | `:13` | Support tickets per 100 users (no source comment). | `support` |
| `feedbackBps: number \| null` | `:14-15` | "Authorised feedback score 0..10000 (for example CSAT mapped to basis points)." | `feedback` |
| `subscription: "ACTIVE" \| "TRIAL" \| "PAST_DUE" \| "CANCELLED" \| null` | `:16` | Subscription status. | `subscription` |
| `verifiedValueMultipleBps: number \| null` | `:17-18` | "Verified value delivered divided by subscription cost, in basis points of a multiple; null when no verified value report exists." | `value` |
| `loginsPerUser?: number \| null` | `:19-20` | "Logins alone. Accepted so a caller can pass it, but it never earns credit." | **unused** in scoring (`:29-44`) |

### 2.2 Outputs — `HealthScore` (`:23`)

```ts
interface HealthScore {
  status: "OK" | "INSUFFICIENT_DATA";
  scoreBps: number | null;
  band: "HEALTHY" | "WATCH" | "AT_RISK" | null;
  components: Component[];   // all 7, fixed order, always returned
  missing: string[];         // ids of components with scoreBps === null
  coverageBps: number;       // sum of weights of measured components (0..10000)
  restrictsService: false;   // literal false, always
}
```

`Component` (`:22`): `{ id: string; weightBps: number; scoreBps: number | null; note: string }`.

There is **no** `confidence`, `asOf`, `period`, `input` echo, `source`, `engineVersion`,
`scoreVersion` or per-missing-reason field in either type.

### 2.3 Weights (`:25`) and per-component scoring (`:29-38`)

`W = { usage: 2500, adoption: 1500, issues: 1500, support: 1000, feedback: 1500, subscription: 1000, value: 1000 }`;
sum = 10000. `clamp(v) = max(0, min(10000, round(v)))` (`:26`). Weights are hard-coded, not configurable.

| Component id | Weight (bps) | Score formula (source line) | Note in output |
|---|---:|---|---|
| `usage` | 2500 | `clamp(((workflowCompletionBps ?? 0) * 7 + (activeUsersBps ?? 0) * 3) / 10 * (workflowCompletionBps === null ? 0.5 : 1))`; `null` only when **both** workflow and activeUsers are `null` (`:29`) | "workflow completion (70%) and active users (30%); logins alone earn nothing" (`:31`) |
| `adoption` | 1500 | `clamp(featureAdoptionBps)` (`:32`) | "share of enabled features used" |
| `issues` | 1500 | `clamp(10_000 - unresolvedIssues * 2_000)`; each overdue issue costs 20 points, 5+ scores 0 (`:33`) | "each overdue technical issue costs 20 points" |
| `support` | 1000 | `clamp(10_000 - supportTicketsPer100Users * 500)`; each ticket per 100 users costs 5 points, 20+ scores 0 (`:34`) | "support burden per 100 users" |
| `feedback` | 1500 | `clamp(feedbackBps)` (`:35`) | "authorised customer feedback" |
| `subscription` | 1000 | `ACTIVE: 10_000`, `TRIAL: 6_000`, `PAST_DUE: 2_000`, `CANCELLED: 0` (`:36`) | "subscription status" |
| `value` | 1000 | `clamp(Math.min(verifiedValueMultipleBps, 30_000) / 3)`; 3x multiple = 10000 (`:37`) | "verified value delivered against the subscription (a 3x multiple scores 100)" |

The `usage` blend has an important asymmetry visible at `:29`:

- both inputs measured → `(7·workflow + 3·activeUsers)/10`, full score;
- workflow measured, activeUsers missing → `7·workflow/10` (no penalty factor);
- workflow missing, activeUsers measured → `3·activeUsers/10 × 0.5` = **0.15 × activeUsers** (max 1500 bps);
- both missing → `usage` is unmeasured (`null`, weight excluded).

In every non-null case the `usage` component counts its **full 2500 weight** toward `coverageBps`,
even when only one of its two inputs exists. Wiring must either accept and display this behaviour or
raise a separate workspace engine change; this proposal does not change the engine.

### 2.4 Missing-data and aggregation rules (`:39-44`)

- `measured = components.filter(c => c.scoreBps !== null)` (`:39`).
- `coverageBps = sum(measured.weightBps)` (`:40`) — max 10000 only when all seven components are measured.
- `missing = components.filter(c => c.scoreBps === null).map(c => c.id)` (`:41`).
- If `coverageBps < 6000` (under 60% of total weight): return
  `{ status: "INSUFFICIENT_DATA", scoreBps: null, band: null, components, missing, coverageBps, restrictsService: false }`
  (`:42`). The components array and missing list are still returned so a reader can see what was measured.
- Otherwise `scoreBps = round(sum(scoreBps_i × weightBps_i) / coverageBps)` over **measured components only**
  (`:43`). Missing components reduce coverage (confidence) but are **not** scored as zero and do not
  drag the weighted average down.
- Band from the final score (`:44`): `HEALTHY` ≥ 7000; `WATCH` ≥ 4500 and < 7000; `AT_RISK` < 4500.
- `restrictsService` is always `false` (`:23,42,44`). Nothing in the engine gates service or access.
- `loginsPerUser` is never read (`:29-44`); `logins alone earn no usage credit` is asserted by the
  test at `platform/test/customer-health.test.ts:32-36`.

### 2.5 "Confidence" and explanation — where they come from

- **Explanation:** each returned component carries its weight, its score (or `null`) and a fixed
  English `note` (`platform/engines/customer-health.ts:31-37`). The explanation is rule-level and
  static; the engine does **not** return the raw input values, their sources, the period, or a
  rendered arithmetic trace. The caller/adapter must add those for an owner-facing explanation.
- **Confidence:** there is no statistical confidence, sample size, interval or calibration. The only
  confidence-like signals are `coverageBps` (how much of the 10000 weight was measured), `missing[]`,
  and `status` (`INSUFFICIENT_DATA` below 6000). Any UI that says "confidence" must define it as
  **data coverage**, never as a probability or model confidence. `band` is a threshold label, not
  a confidence level. Thresholds (6000 / 7000 / 4500) and weights are constants in source, so any
  change is a code/version change.

### 2.6 Test coverage today (`platform/test/customer-health.test.ts`, VERIFIED HERE; 5/5 pass)

- `:6` full fixture; `:8-16` full data → `OK`, `HEALTHY`, 7 explained components, coverage 10000,
  `restrictsService: false`.
- `:18-24` two null inputs → `missing` lists them, still `OK`, score is not dragged toward zero.
- `:26-30` only `subscription` measured plus logins → `INSUFFICIENT_DATA`, `scoreBps: null`.
- `:32-36` logins 0 vs 500 make no difference.
- `:38-42` struggling inputs → `AT_RISK`, still `restrictsService: false`.

Not covered by these five tests: exact weights/formulas, coverage boundary exactly 6000 vs 5999,
band boundaries 7000/4500, the asymmetric `usage` partial-input cases, `value` cap at 30000,
non-numeric/negative/undefined inputs, or `missing` order. Wiring tests should cover what the
adapter relies on; engine hardening can be a separate workspace engine PR if desired.

### 2.7 Input hazards the adapter must neutralise (VERIFIED HERE by reading `:26-44`)

The engine has TypeScript types but **no runtime validation**. It assumes every required property is
present and is either a finite number or exactly `null`. Consequences if a caller passes raw
database/JSON values:

- A missing property (`undefined`) is not equal to `null`. For `featureAdoptionBps`, `issues`,
  `support`, `feedback`, `subscription` and `value`, `undefined` falls through to `clamp(undefined)`
  or an object lookup and yields `NaN`/`undefined`; such a component is **not** treated as missing
  (`scoreBps !== null` is true), its weight is counted, and the final score can become `NaN`.
  `JSON.stringify(NaN)` becomes `null`, which would look like a missing score with `status: "OK"`.
- `NaN` or `Infinity` inputs propagate; `clamp(NaN)` is `NaN`; comparisons in the band selection are
  false and fall through to `AT_RISK`.
- Negative `unresolvedIssues` or `supportTicketsPer100Users` increase the score up to the 10000 clamp;
  fractional counts are accepted; strings are not coerced safely.

**Adapter rule:** normalize every input to a finite number or explicit `null` before calling the
engine; reject/normalise negatives and non-integers per field; never pass `undefined` or raw DB
values. Keep the sanitizer's rejections in provenance so the missing list and reasons stay honest.

### 2.8 Package export and call shape

`kiorex-engines/build.mjs:17-20` compiles every `platform/engines/*.ts` and generates
`exports.<camelCaseFile> = require("./<file>")` plus `export * as <camelCaseFile>`. Therefore
`customer-health.ts` is exported as the **namespace** `customerHealth`, and the call is
`engines.customerHealth.customerHealth(inputs)` (two `customerHealth`s: namespace then function).
The engines package is at 0.27.0 in this worktree (`kiorex-engines/package.json:3`) and its description
records `customerHealth` from 0.23.0 as a V5 shared service (`kiorex-engines/package.json:4`). The V5
contract lists the camelCase namespace `customerHealth` and says products consume it through
`@kiorex/engines` (`_docs/v5/SHARED_SERVICES_CONTRACTS.md:3,32-33`).

---

## 3. Who calls it today

**No product or service calls it in this worktree.** Evidence:

- `grep -rn "engines/customer-health\|customerHealth\|customer-health" platform kiorex-engines kiorly-commerce-kernel --include=*.ts --include=*.js --include=*.mjs --include=*.json`
  finds, outside the engine file itself:
  - `platform/test/customer-health.test.ts:4` — the only import (`import * as C from "../engines/customer-health.ts"`);
  - `kiorex-engines/package.json:4` — package description only;
  - `platform/traceability/engine-product-map.json:11885` — a Clinic test filename listed under
    E50 (observability) proof samples, not an import or an F04 adoption receipt.
- The five node tests pass: `node --test platform/test/customer-health.test.ts` → tests 5, pass 5, fail 0.
- Workspace docs say the same: `_docs/v5/checkpoint/shared-services.md:4` — "Built and tested (BUILT,
  FIXTURE_TESTED, not wired to any product): … `customer-health` …"; `_docs/v5/FINAL_GO_NO_GO_MATRIX.md:24`
  — "`fi-roi` and `customer-health` engines FIXTURE_TESTED (7 and 5 tests, synthetic), not wired to
  any product or screen; no real baselines".
- **DOC CLAIM** for marketplace: `@kiorly/engines` 0.26.0 as vendored by `kiorly-marketplace`
  exports `customerHealth` from `dist/index.d.ts` (`_docs/control-center/STRATEGIC_REUSE_MATRIX_2026-12-16.md:14`),
  but "marketplace imports from `@kiorly/engines` only `fiRoi` among the decision-intelligence engines"
  (`:19`, citing `apps/api/src/provider-success/provider-value.ts`, UNVERIFIED beyond grep). So the
  package is available in marketplace; the engine is not called there either.
- The audit found no playbooks or outcomes persistence (`_docs/v6-acceptance/F_CAPABILITY_AUDIT_2026-12-16.md:54`).

---

## 4. Existing owned surfaces and boundary rules

Boundary rules — **do not create a new console**:

- One logical Control Center with three isolated workspaces (Global, Marketplace, Business);
  admin SPA is `kiorly-marketplace/apps/ops`, admin API is `kiorly-marketplace/apps/api`;
  functional modules are views inside workspaces, not separate platforms
  (`_docs/control-center/ARCHITECTURE.md:7,31-36,43-48`).
- Deliberately not built: a second Super Admin SPA/API, micro-frontends without demonstrated need,
  a central unrestricted clinical database, AI-dependent admin workflows
  (`_docs/control-center/ARCHITECTURE.md:76-82`).
- Authorization is API-side, not frontend hiding: one productScope per role, hard isolation for
  marketplace/business super admins, `FORBIDDEN_WORKSPACE`/`FORBIDDEN_ROLE`
  (`_docs/control-center/ARCHITECTURE.md:56-61`). Customer Success routes are assignment/market-scoped
  (`SEC-03`, `_docs/control-center/EXECUTABLE_CLOSURE_BACKLOG.md:619`;
  `_docs/control-center/STRATEGIC_REUSE_MATRIX_2026-12-16.md:62`).
- Control plane vs data plane: aggregated KPIs/queues allowed with purpose; medical records, eRx
  content, lab/rad reports, clinical attachments and unrestricted PHI are denied by default
  (`_docs/control-center/ARCHITECTURE.md:63-68`).
- Product independence: Control Center downtime must not stop bookings/provider workflows; standalone
  Business orgs need no Marketplace participation (`_docs/control-center/ARCHITECTURE.md:70-74`).

Existing surfaces a wiring slice can extend (marketplace files are DOC CLAIM, not present here):

| Surface | Evidence | Relevance |
|---|---|---|
| **Customer Success Center API** — `kiorly-marketplace:apps/api/src/ops/control-center-customer-success.ts` (also CSV emitter via `csv-writer`), CS Center API #197 flag `CONTROL_CENTER_CUSTOMER_SUCCESS_ENABLED` OFF by default | `_docs/control-center/CLOSURE_MATRIX.md:153` ("Customer Success Center API (deterministic indicators)"); `_docs/control-center/STRATEGIC_REUSE_MATRIX_2026-12-16.md:60`; `platform/traceability/engine-product-map.json:421`; `platform/traceability/fitness-baseline.json:571`; flag `_docs/LLM_HANDOFF.md:157` | **Primary owned calculation surface.** Existing CS indicators/health explanations should call the shared engine instead of maintaining a parallel formula. |
| **Customer Success Center UI** — authenticated Business-workspace ops screens over CS APIs, routes `/control-center/customer-success` (+ org detail); portfolio, health explanations, org profile, ownership, milestones, subscription summary, support load, renewals/at-risk, tasks, reports/CSV; EN+AR; `CONTROL_CENTER_CUSTOMER_SUCCESS_ENABLED` | `_docs/LLM_HANDOFF.md:157,355`; `#216` merged `_docs/control-center/EXECUTABLE_CLOSURE_BACKLOG.md:62`; `_docs/control-center/CLOSURE_MATRIX.md:43`; OPS-01 status `_docs/control-center/EXECUTABLE_CLOSURE_BACKLOG.md:742`; gaps: product billing SoR (`needs_domain_api`), support-history drill-down beyond open/high counts, founder threshold/SLA sign-off (`_docs/LLM_HANDOFF.md:157`) | **Primary owned display surface.** Extend the health panel; no new page/nav/console. Note the docs conflict: CLOSURE_MATRIX/backlog say #216 MERGED; the same handoff says branch `82bf2a45` was "not tip-merged". Confirm current marketplace tip before editing. |
| **Provider 360** — `control-center-provider-360.ts` / `.service.ts` / `.controller.ts`, ops `ControlCenterProvider360Page.tsx`, flag `CONTROL_CENTER_PROVIDER_360_ENABLED` | `_docs/control-center/STRATEGIC_REUSE_MATRIX_2026-12-16.md:60`; PROV-AT06 "Health score = OB-36 only (null when unevaluated)" `_docs/control-center/ACCEPTANCE_104_EVIDENCE_REGISTER_2026-12-15.md:185` | Secondary read-only consumer of the same engine result. Its current "health score" is activation/OB-36 only and must stay **distinct** from customer success health (different names, no overwriting). |
| **Product Adoption Analytics (OPS-02)** — adoption analytics from "operational metadata/event envelopes; no clinical copies / invented dates"; flag `CONTROL_CENTER_PRODUCT_ADOPTION_ENABLED` OFF; versioned `ops/activity-policy.ts` thresholds (PROPOSED_DEFAULT) | `_docs/control-center/EXECUTABLE_CLOSURE_BACKLOG.md:743`; `_docs/control-center/STRATEGIC_REUSE_MATRIX_2026-12-16.md:143,163` | Candidate producer for usage/adoption aggregates (`orgs.active.engaged` uses OPS-02 milestones). Must not pull clinical content. |
| **Support tickets / support load** — masked `ControlCenterSupportTicket` SoR, `control-center-tickets.ts`, support load shown in CS Center; product+country ABAC | `_docs/control-center/IMPLEMENTATION_REPORT.md:34`; `_docs/control-center/CLOSURE_MATRIX.md:195`; `_docs/LLM_HANDOFF.md:157` | Candidate producer for support-ticket burden; ageing beyond open/high counts is a recorded gap, so `unresolvedIssues` (aged technical issues) has no proven source yet. |
| **Subscription status from signed product billing reads** — `BillingSubscriptionProjection` (`contractedRecurringMinor`, `subscriptionStatus`, interval, currency) via `partner-read-contracts.ts` / `executive-authoritative-billing.ts`; Provider 360 already maps subscription status | `_docs/control-center/STRATEGIC_REUSE_MATRIX_2026-12-16.md:59-60,136` | Candidate producer for `subscription` and for the cost denominator of `value`. Missing vertical door → UNAVAILABLE, never zero (`:61`). |
| **Renewals / retention (OPS-03)** — renewal/retention contracts + CS renewals API/UI, `CustomerSuccessAccount` renewal dates, `ControlCenterRenewalsPage.tsx`, flag `CONTROL_CENTER_RENEWAL_RETENTION_ENABLED` | `_docs/control-center/EXECUTABLE_CLOSURE_BACKLOG.md:744`; `_docs/control-center/STRATEGIC_REUSE_MATRIX_2026-12-16.md:59-60` | Existing "at-risk"/renewal surface; the shared engine can supply a factor-based explanation for at-risk without becoming a renewal calculator. |
| **Provider value / fiRoi** — `provider-success/provider-value.ts` already imports `fiRoi` | `_docs/control-center/STRATEGIC_REUSE_MATRIX_2026-12-16.md:19`; engine `platform/engines/fi-roi.ts` | Candidate producer for the verified-value numerator of `verifiedValueMultipleBps`; no verified baselines exist today (`_docs/v5/FINAL_GO_NO_GO_MATRIX.md:24`). |

Flags on TEST: the founder's 16 Dec "enable all safe flags on kx-test" note sets the deploy-time env
flag `CONTROL_CENTER_CUSTOMER_SUCCESS_ENABLED` (and `_PRODUCT_ADOPTION_ENABLED`, `_PROVIDER_360_ENABLED`,
`_RENEWAL_RETENTION_ENABLED`) ON **for kx-test only**, read-only analytics, with defaults in code still
OFF (`_docs/flags/KX_TEST_ENABLE_ALL_2026-12-16.md:16-19`; `_docs/registry/service-url-registry.yaml:140-154`).
That note labels hosted state UNVERIFIED. Wiring must therefore not assume the feature is unexposed;
any changed score/explanation on kx-test is a user-visible read-only change and must stay within
synthetic/authorized-org scope (the TEST Clinic still holds the designated real pilot org, per the same
note and `CLOSURE_REGISTER_V6.md:9-11`). No production/pilot mutation, no enablement change.

---

## 5. What data inputs exist — availability map

Honest reading of the workspace docs and engines. "Producer" is a candidate; nothing below is a
verified live product read. Any input without a real, scoped, period-matched source must be passed
as `null` and appear in `missing`.

| Engine input | Required measurement | Candidate existing source | Verdict for first wiring |
|---|---|---|---|
| `workflowCompletionBps` | completions in period ÷ plan-implied completions, bps, capped 10000 | No "plan-implied completions" denominator found anywhere in this worktree. OPS-02 adoption signals use operational metadata/event envelopes and versioned activity policy (`EXECUTABLE_CLOSURE_BACKLOG.md:743`; `STRATEGIC_REUSE_MATRIX_2026-12-16.md:163`), and could supply per-org workflow activity counts; the plan-implied target is a product/commercial policy decision, not stored in the engine. | `null` until product owner defines numerator and denominator; do not invent a target. |
| `activeUsersBps` | active users rate 0..10000 (denominator not stated by engine) | Not verified in this worktree. Candidate: distinct staff users with a meaningful product action in the period ÷ entitled/active seats; seat/subscription identities live in products/Passport, not in workspace. Product-side aggregate or event envelope would be needed if not present in OPS-02. | `null` until source + denominator are defined and agreed with product owners. |
| `featureAdoptionBps` | share of enabled features used at least once, bps | Candidate: OPS-02 adoption signals per org/product; enabled-feature list from the plan definition. The workspace `internal-ops.ts:4,6` shows a plan's `features` and subscription status shape (contract reference only, not product data). | `null` until enabled-feature set and used-feature set are read from the same product/plan snapshot. |
| `unresolvedIssues` | open technical issues older than agreed time, count | No aged technical-issue source found. CC support tickets are customer-support tickets (`ControlCenterSupportTicket`); OPS-01 records "support-history drill-down beyond open/high counts" as a gap (`LLM_HANDOFF.md:157`). | `null`; do not substitute open ticket count for aged technical issues. |
| `supportTicketsPer100Users` | support tickets per 100 users | Support load in CS Center (`LLM_HANDOFF.md:157`), masked tickets/ticket ABAC (`IMPLEMENTATION_REPORT.md:34`; `CLOSURE_MATRIX.md:195`), over the same period and user denominator as the metric. | `null` until ticket count and user denominator are available for the same period; if both exist, map directly. |
| `feedbackBps` | authorised customer feedback score 0..10000 | Workspace feedback engine has `csatBps(ratings)` for 1..5 ratings → floor(share of 4–5 × 10000), `null` when no ratings (`platform/engines/feedback.ts:38-39`), and `nps()` (`:29-37`). **But that engine is patient→provider S08 feedback** (`feedback.ts:1-3`; quality page NPS/feedback/complaints per `_docs/v6-acceptance/F_CAPABILITY_AUDIT_2026-12-16.md:74`), not the provider organisation's authorised satisfaction with Kiorly. | `null` unless/until an authorised customer-feedback source exists. Never silently reuse patient survey scores as customer feedback. If used, map CSAT with `csatBps`; no invented NPS→bps conversion. |
| `subscription` | enum ACTIVE/TRIAL/PAST_DUE/CANCELLED/null | Signed product billing reads expose `subscriptionStatus`; Provider 360 maps subscription status from billing input (`STRATEGIC_REUSE_MATRIX_2026-12-16.md:59-60`). Note the billing docs also list `GRACE` and `READ_ONLY` among paid statuses (`:136,149`), which are **not** in `HealthInputs`. | Map only exact known statuses; unknown/`GRACE`/`READ_ONLY` → `null` + reason until a product-approved mapping exists. Never map unknown to `CANCELLED` or `PAST_DUE` by guess. |
| `verifiedValueMultipleBps` | verified value delivered ÷ subscription cost, bps of a multiple; 3x → 10000 | `fi-roi.ts` only counts benefits in state `VERIFIED` and requires `evidenceRefs`; one benefit per `dedupeKey`; other currencies excluded, never converted (`platform/engines/fi-roi.ts:1-5,23-24,59-80`). `RoiReport.benefitCostRatioBps` is gross/cost ("a multiple, not ROI", null when cost 0) (`:47-48,114`), and costs include SUBSCRIPTION, IMPLEMENTATION and INTERVENTION (`:26-27`). `provider-value.ts` uses `fiRoi` (DOC CLAIM, reuse matrix `:19`). The F04 denominator is specifically **subscription cost**. | `null` until a verified value report with real baselines exists. Do not feed `benefitCostRatioBps` directly unless its cost denominator is subscription-only, cost scope is complete and currency matches; if no report exists pass `null`. |
| `loginsPerUser` | logins per user (unused) | Product auth/usage telemetry may exist. | Omit or pass `null`; never used for credit (`customer-health.ts:19-20,29-44`). Do not display it as a factor. |

Cross-cutting data rules for the adapter:

1. **No clinical content.** The engine's own contract says "Inputs are counts and rates about product
   use, never clinical content" (`platform/engines/customer-health.ts:1-3`). Control Center data-plane
   rules agree (`ARCHITECTURE.md:63-68`). Only aggregates are passed.
2. **No synthetic substitution.** Missing source → `null`, never 0, never a default, never last
   known value presented as current. This mirrors `UNAVAILABLE, never zero` in
   `STRATEGIC_REUSE_MATRIX_2026-12-16.md:61`.
3. **Same period, same org, per product/vertical.** Each input must carry its own `period`, `asOf`,
   `source`, and `orgRef`/product scope. The engine does not enforce comparability; the adapter does.
4. **Finance sensitivity.** `verifiedValueMultipleBps` touches subscription cost and verified value;
   per the Provider 360 finance rule, revenue-sensitive blocks need the finance scope and are masked
   without it (`STRATEGIC_REUSE_MATRIX_2026-12-16.md:61-62`). Either mask/pass `null` without the
   finance scope, or gate the block; never leak cost/value in the explanation to an unscoped seat.
5. **Currency.** Value is a ratio in basis points, but numerator/denominator must be the same currency;
   `fi-roi` excludes other currencies and never converts (`fi-roi.ts:78,102`). Never sum mixed
   currencies into the value factor.

---

## 6. Proposal

### 6.1 Principle: one engine call, one owned surface, no new console

Compute the score **once** in a marketplace-side adapter used by the existing Customer Success
Center service. The existing CS Center API/UI (Business workspace, assignment/market scoped, flag
`CONTROL_CENTER_CUSTOMER_SUCCESS_ENABLED`) remains the only customer-success console. Provider 360
may later read the same result as a read-only secondary display. Products stay systems of record for
usage counts and never render a Kiorly admin health console. No new SPA, no new admin API, no new
engine, no second score formula.

### 6.2 Phase 1 — adapter and CS Center wiring (marketplace)

1. **New pure adapter** (suggested `kiorly-marketplace:apps/api/src/ops/control-center-customer-health.ts`
   plus `control-center-customer-health.unit.spec.ts`; placement to confirm against CS Team
   conventions). It owns:
   - `toHealthInputs(facts)` → `{ inputs: HealthInputs, provenance: Record<field, {value, state, source, period, asOf, reason?}> }`.
     Normalise every field to a finite number or explicit `null`; reject negatives/non-integers per
     field; unknown subscription statuses → `null` + reason.
   - `customerHealthView(facts)` → calls the already-vendored `@kiorly/engines` namespace
     `customerHealth.customerHealth(inputs)` (confirm the installed 0.26.0 dist export at build time;
     if its build differs, use the exact exported symbol) and returns an additive envelope:
     `{ engine: "customer-health/v1", asOf, period, score: HealthScore, inputs: provenance, missingReasons }`.
     The `score` object is the raw engine result; the envelope fields are adapter-owned. No new
     scoring arithmetic in marketplace.
   - Keep the engine untouched. If the team wants runtime validation, version stamps or
     `asOf`/`period` inside the engine, that is a separate `platform/engines/customer-health.ts`
     change with its own tests and package bump; it is not required for Phase 1.
2. **Replace the parallel CS health calculation.** In the existing CS Center service (the code behind
   `control-center-customer-success.ts`), where the deterministic indicators/health explanations
   are assembled today, call `customerHealthView` instead of computing a second score. Do not return
   two different scores in one payload. If the current response has a health shape, make the new
   fields additive/backward-compatible or version the block; confirm the actual contract in
   marketplace before editing. Keep the flag `CONTROL_CENTER_CUSTOMER_SUCCESS_ENABLED`/default OFF
   and kx-test-only enablement as is.
3. **Keep roles and isolation.** The handler stays in the Business workspace, with existing
   assignment/org/market scoping (SEC-03) and `@Roles` authorization; two orgs with the same name
   never share a health result. The finance-sensitive `value` factor follows section 5 rule 4.
   Write an audit entry for any new mutation (playbook assignment/outcome), not for read-only GETs
   unless existing CS audit policy requires it.
4. **UI in the existing CS Center health panel.** Render:
   - `status`, `band` (when `OK`), `scoreBps` formatted as a score out of 100 (or bps; choose once),
     `coverageBps` labelled as **data coverage** (e.g. "measured factors carry 65% of the weight"),
     and `asOf`/period;
   - every component: weight, score/`null`, translated note; for `null` show "not measured: reason";
   - `INSUFFICIENT_DATA`: show **no score and no band**, state that under 60% measured weight no
     score is given, list what is measured and what is missing;
   - "Never restricts service" / `restrictsService: false` is explicit; no countdown, suspension or
     service-block copy;
   - EN and AR copy keyed by component id (`usage`, `adoption`, `issues`, `support`, `feedback`,
     `subscription`, `value`) and status/band, in existing ops locales. The engine `note` strings are
     fixed English; do not assume they are localised.
5. **Provider 360 (optional, same Phase or Phase 2).** Add a clearly labelled "Customer success
   health" read-only block from the same adapter result on the org detail; leave the existing
   PROV-AT06 activation health ("OB-36 only, null when unevaluated",
   `ACCEPTANCE_104_EVIDENCE_REGISTER_2026-12-15.md:185`) under its own activation name. Do not
   overwrite it with the CS score or merge the two concepts.

Smallest first slice: adapter + unit tests + CS Center returns the engine output with the inputs
that genuinely exist today (likely few → `INSUFFICIENT_DATA` on real sparse orgs, which is the
honest result). That proves wiring and missing-data behaviour without fabricating any input.

### 6.3 Phase 2 — real inputs, inside existing owners

In priority order, using already-owned sources before any new contract:

1. **Subscription & support load**: map signed `BillingSubscriptionProjection.subscriptionStatus` and
   current support load/ticket counts (same period, same user denominator). Explicit mapping table
   for status values; unknown → `null`.
2. **Adoption/usage**: consume OPS-02 product adoption signals/activity policy and plan-implied
   targets once product owners define them; do not copy clinical data. If a product lacks an
   aggregate read for its SoR counters, add an **additive aggregate read/event** in that product and
   contracts repo as a separate, flagged slice — not a product console. Any new contract is a new
   data source, not a new health engine.
3. **Feedback**: only an authorised customer-feedback source; if it is CSAT ratings, use the
   workspace `feedback.csatBps` mapping; if only patient feedback exists, keep `null`.
4. **Verified value**: once a verified value report exists (fiRoi verified benefits, subscription
   cost, same currency), compute `verifiedValueMultipleBps`; until then keep `null`. No real
   baselines exist today (`FINAL_GO_NO_GO_MATRIX.md:24`).

For every producer, enforce org/product isolation, period/asOf, no clinical payload, and UNAVAILABLE
instead of zero. Products are not asked to render F04; they only supply aggregate facts through their
existing signed/read paths.

### 6.4 Phase 3 — playbooks and outcomes (the part the engine lacks)

The engine computes a score; it has no recommendation or outcome persistence. Add these inside the
existing CS Center domain (marketplace), behind the same customer-success flag, with additive
migrations, no new console and no automatic execution:

- **Playbook catalogue (`CustomerSuccessPlaybook`)** — versioned, advisory, A1 "Recommend" only.
  Reuse the *shape and rules* of the existing Business Autopilot `Playbook` contract
  (`platform/engines/autopilot.ts:1-3,22-32,36`): `id`, `version`, `title` EN/AR, `trigger`
  (health status/band/component id), `requiredEvidence`, `preconditions`, `eligibility`, `severity`,
  `recommendedAction`, `expectedOutcome`, `riskClass`, `requiredPermissions`, `auditEventType`, and
  `measurement { windowDays, metric, direction, verificationRule }`. Set no execution adapter and
  never auto-run: Business Autopilot is "NO-GO for customer use; framework only", with 0 registered
  playbooks and 0 execution adapters (`_docs/v5/FINAL_GO_NO_GO_MATRIX.md:23`;
  `_docs/v5/DOMAIN_ACTION_PLAYBOOK_REGISTRY.json:11-16`), and "a recommendation is not an execution"
  (`platform/engines/autopilot.ts:3`). Do not register these in `PlaybookRegistry` or add a second
  action state machine. A playbook is a governed recommendation attached to the existing CS
  task/ownership surface (CS Center already has tasks, ownership, milestones; `LLM_HANDOFF.md:157`).
- **Outcome records (`CustomerSuccessOutcome`)** — one record per playbook run/task:
  - scope: `orgRef`, product/vertical, `playbookId`, `playbookVersion`, `componentId`, CS owner seat,
    existing CS task reference (idempotent key from org + playbook + component + window);
  - `baselineHealth`: engine snapshot at start (`status`, `scoreBps`, `band`, `coverageBps`,
    per-component `scoreBps`, `asOf`, `period`);
  - `windowStart`/`windowEnd` from the playbook's `measurement.windowDays`;
  - `observedHealth`: engine snapshot after the window only (no early claims, mirroring Autopilot
    `buildMeasurement`, `platform/engines/autopilot.ts:193-200` and
    `_docs/v5/BUSINESS_AUTOPILOT_ARCHITECTURE.md:30-31`);
  - `verdict`: `IMPROVED` / `NO_CHANGE` / `WORSE` / `NOT_MEASURABLE`, computed from the target
    component's `scoreBps` delta (higher is better for every component) with the same engine
    version/weights; if the target component is missing at baseline or observed, or the snapshot is
    `INSUFFICIENT_DATA`, the verdict is `NOT_MEASURABLE` (no imputation, no score from missing data);
  - `evidenceRefs` and `verifiedBy` a different seat/person from the owner/executor; `verifiedAt`;
    only then is the outcome verified. This mirrors the existing different-person rule
    (`_docs/v5/BUSINESS_AUTOPILOT_ARCHITECTURE.md:31`; `_docs/v5/SHARED_SERVICES_CONTRACTS.md:8` for
    fi-roi); the workspace `fi-action-center`/`autopilot` cannot simply be reused as a CS task store
    without checking its store/persistence gaps (`_docs/v5/BUSINESS_AUTOPILOT_ARCHITECTURE.md:35-37`),
    so keep the outcome record in the CS domain and reference evidence rather than inventing a
    general action engine.
  - outcomes are health changes, **not money**; do not convert them to ROI or count them in
    `fi-roi` verified value. If a currency value is claimed, it goes through the separate verified
    value/roi path.
  - immutability/audit: verified snapshot and outcome are append-only/audited; edits create a new
    version or an audit entry. No automatic service restriction, suspension or access removal —
    `restrictsService` stays false and no workflow is triggered from a low score.
- Seed only synthetic playbooks on TEST (e.g. a missing/low factor → recommended CS conversation or
  feature-enablement task); founder sign-off is needed for thresholds/SLA wording (recorded OPS-01
  gap: `LLM_HANDOFF.md:157`).

### 6.5 Proposed API shape (illustrative, adapter-owned)

```
GET CS Center portfolio / org detail (existing routes, existing flag & scope)
  health: {
    engine: "customer-health/v1",
    asOf, period: { from, to },
    score: HealthScore,                     // raw engine result (7 components, missing, coverageBps)
    inputs: { field: { value, state, source, asOf, period, reason? } },
    missingReasons: { [componentId]: string }
  }
```

No new top-level console or route group is required for the score. Playbook/outcome endpoints (if
exposed) belong in the same CS controller/API group, Business workspace, behind the same flag, and
must be added to the admin operation inventory/route classification and audit per existing CC rules.

---

## 7. Test proposal

Testing rule reminder: missing required test is MISSING, failure is FAIL, external prerequisite is
BLOCKED with evidence (`_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:23-25`). Do not mark F04 verified
from pure engine tests alone.

### 7.1 Engine regression (workspace, no engine change in this proposal)

- Keep `node --test platform/test/customer-health.test.ts` green (5/5 today).
- If/when the engine is hardened in its own PR, add node tests for: all seven weights and formula
  outputs; `usage` partial-input asymmetry (both / workflow-only / activeUsers-only / neither);
  coverage boundary exactly 6000 (`OK`) vs 5500/5999 (`INSUFFICIENT_DATA`), using real weight
  subsets (e.g. usage 2500 + adoption 1500 + support 1000 + value 1000 = 6000); band boundaries
  exactly 7000 (`HEALTHY`) vs 6999 (`WATCH`) and 4500 (`WATCH`) vs 4499 (`AT_RISK`); `value` cap at
  30000; subscription mapping for all four enum values; NaN/undefined/negative/fractional inputs
  produce explicit, documented behaviour rather than silent NaN; `restrictsService` always false;
  `loginsPerUser` ignored.

### 7.2 Adapter unit tests (marketplace, pure, FIXTURE_TESTED)

- Full measured fixture → engine `status OK`, `band HEALTHY`, `coverageBps 10000`, 7 components,
  every component has weight/score/note (same expectations as workspace test).
- Partial fixture (some `null`) → missing ids sorted as expected, score not dragged toward zero,
  provenance state `MISSING` with reason, never 0.
- Sparse fixture (e.g. only subscription) → `INSUFFICIENT_DATA`, `scoreBps null`, `band null`;
  UI/API keeps `missing`.
- Missing JS properties/undefined/NaN/Infinity/negative/fractional counts are normalized to `null`
  or rejected with reason; **no NaN reaches the engine or JSON**. Explicit test that raw `undefined`
  is never passed for a required field.
- `usage` cases: both inputs present, workflow-only, activeUsers-only (max 1500 bps), neither →
  matches engine behaviour; test documents that partial usage counts full 2500 weight in coverage.
- Subscription mapping table: ACTIVE/TRIAL/PAST_DUE/CANCELLED as engine; unknown/GRACE/READ_ONLY →
  `null` with reason, never guessed.
- `verifiedValueMultipleBps`: only passed with a verified report, same-currency subscription cost,
  complete cost scope; otherwise `null` with reason; benefit-cost ratio not substituted when its
  cost scope includes implementation/intervention.
- `loginsPerUser` 0 vs 500 changes nothing (mirror workspace test); not shown as a factor.
- Provenance/asOf/period propagate; `engine`/version stamp is stable; no clinical fields exist in the
  output shape (assert allowed keys only).

### 7.3 CS Center integration tests (marketplace, `apps/api/test/...int.spec.ts`)

- Flag OFF (default) → CS health routes behave as disabled/hidden per existing flag contract; kx-test
  env flag only as registry dictates; no new flag invented for the score.
- Authorized Business-workspace CS seat reads its assigned org's engine-backed health; a seat in
  another workspace/market or an unassigned org is denied or sees no row (`FORBIDDEN_WORKSPACE`/
  `FORBIDDEN_ROLE`/tuple isolation; pattern `control-center-customer-success-tuple-isolation.int.spec.ts`
  cited in `STRATEGIC_REUSE_MATRIX_2026-12-16.md:62`).
- Two organizations with the same name never share a health result; assignment tuple isolation holds.
- Finance-sensitive value factor/explanation masked without the finance scope (`BUSINESS_FINANCE`
  pattern, `STRATEGIC_REUSE_MATRIX_2026-12-16.md:61-62`).
- No clinical/PHI fields in the payload; only aggregate counts/rates.
- Provider 360 secondary block (if included) returns the same score as CS for the same org/asOf,
  and PROV-AT06 activation health remains separate/null-when-unevaluated.
- Add route(s) to admin operation inventory/classification if new endpoints; audit written on any
  playbook/outcome mutation.

### 7.4 Ops UI tests (marketplace ops vitest/Playwright, FIXTURE_TESTED)

- Health panel renders component weights/scores/notes, coverage as data coverage, missing reasons,
  asOf/period; `INSUFFICIENT_DATA` shows no score/band and the below-60% explanation; "never
  restricts service" present; EN+AR copy for components/bands/status; nav audit shows no new
  console/page if only existing CS Center page is extended. Existing OPS-01 ops tests stay green.

### 7.5 Playbook/outcome tests (marketplace, pure + integration)

- Playbook version is required/positive; a used version is immutable; trigger/component id must be
  one of the seven engine ids; expectedOutcome and measurement window/direction present; A1 only,
  no adapter/execution path exists; no automatic action is triggered by score/band.
- Outcome baseline/observed snapshots use the engine output; observation before window end is
  rejected/no claim; target component missing at baseline or observed → `NOT_MEASURABLE`; snapshot
  `INSUFFICIENT_DATA` → `NOT_MEASURABLE`; verdict directions correct for each component; same
  engine version/weights required for comparison.
- Verifier cannot be owner/executor; audit entry written; duplicate outcome for same
  org+playbook+component+window suppressed by idempotency key; no service restriction or workflow
  side effect from a low score; outcome never adds money/ROI.
- Integration: tenant/assignment isolation on playbook assignment and outcome lists; finance scope
  where outcome references value; flag OFF denies.

### 7.6 Acceptance evidence still needed before F04 can be called done

Unit/fixture tests alone are not acceptance. Evidence needs: a hosted TEST run on synthetic tenants
showing the CS Center rendering engine output with missing-data disclosure; one playbook assigned to
a CS-owned task and one outcome verified by a different seat; audit/route isolation checks; EN/AR
screens; and a fresh register status with linked evidence. Until then F04 stays `NOT_STARTED`.

---

## 8. Risks, open decisions, non-goals

**Open decisions (owners):**
1. Product owners: define the `workflowCompletionBps` numerator and the plan-implied completion
   denominator per product/plan; define `activeUsersBps` denominator. Without these, both stay `null`.
2. Product/CS owners: where does an authorised customer feedback score come from (not patient S08)?
3. Finance/CS owners: finance scope handling for `verifiedValueMultipleBps`; whether the subscription
   cost denominator is list/contracted/billed; no real verified baselines exist today.
4. Product/billing owner: mapping for statuses outside the engine enum (`GRACE`, `READ_ONLY`, other
   product statuses); unknown stays `null` until decided.
5. Founder/CS: threshold/SLA wording for playbooks and any "confidence/coverage" display wording;
   thresholds/weights are hard-coded in the engine and changing them is a versioned engine change.
6. Platform/CS: whether to harden the workspace engine in a separate PR (input validation,
   `usage` partial-input semantics, engine/scoring version in output, i18n keys instead of English
   notes) before or after Phase 1; this proposal keeps the engine unchanged.

**Risks:**
- Marketplace docs disagree on whether the OPS-01 CS UI #216 is merged to the current tip
  (`CLOSURE_MATRIX.md:43,90` and `EXECUTABLE_CLOSURE_BACKLOG.md:62` say MERGED; `LLM_HANDOFF.md:157,355`
  says branch `82bf2a45` not tip-merged). Re-verify current marketplace tip and code before wiring.
- The CS Center already describes "health explanations"/"deterministic indicators"; it may have a
  parallel score formula. Wiring must replace/absorb it, not display a second score. The exact existing
  response shape is not visible in this worktree.
- Treating `coverageBps` as statistical confidence would overclaim. The engine has no statistical
  confidence.
- Wiring a score into kx-test while the CS flag is enabled for TEST could change what operators see;
  keep scope synthetic/authorised, read-only, no service restriction, no production/pilot change.
- Playbooks/outcomes could drift into a second action engine; keep them advisory CS records attached
  to existing CS tasks, not Autopilot execution.

**Non-goals / explicitly not proposed:** new console, new admin API/SPA, new engine, second health
formula, automatic service restriction or suspension, clinical data in inputs, patient feedback as
customer feedback, AI-generated scores/explanations, edits to Migration Hub, production/pilot
mutation, money or auto execution from health score, changing closure-register status in this doc.

---

## 9. Reference index

| Topic | Citation |
|---|---|
| Engine source, weights, formulas, missing rules, bands, literal `restrictsService:false` | `platform/engines/customer-health.ts:1-45` |
| Engine tests (5) | `platform/test/customer-health.test.ts:1-42` |
| Export shape (`customerHealth` namespace) | `kiorex-engines/build.mjs:17-20`; `kiorex-engines/package.json:3-4` |
| V5 shared-services contract | `_docs/v5/SHARED_SERVICES_CONTRACTS.md:3,32-33` |
| Not wired to any product/screen | `_docs/v5/checkpoint/shared-services.md:4`; `_docs/v5/FINAL_GO_NO_GO_MATRIX.md:24` |
| F04 register row / acceptance focus | `_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:208`; `_docs/v6-acceptance/F_CAPABILITY_AUDIT_2026-12-16.md:54,79-82` |
| AZ-P canonical lifecycle text | `_docs/control-center/ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md:56-57` |
| V6 authorization/boundaries | `_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:9-25` |
| Control Center architecture & no second console | `_docs/control-center/ARCHITECTURE.md:7,31-36,43-48,56-68,70-82` |
| Existing CS Center API/UI and gaps | `_docs/control-center/CLOSURE_MATRIX.md:43,90,153,204`; `_docs/control-center/EXECUTABLE_CLOSURE_BACKLOG.md:62,74,78,742-744`; `_docs/LLM_HANDOFF.md:157,355`; `_docs/control-center/STRATEGIC_REUSE_MATRIX_2026-12-16.md:59-62` |
| Provider 360 health = OB-36 only | `_docs/control-center/ACCEPTANCE_104_EVIDENCE_REGISTER_2026-12-15.md:185` |
| TEST flag enablement note | `_docs/flags/KX_TEST_ENABLE_ALL_2026-12-16.md:16-19`; `_docs/registry/service-url-registry.yaml:140-154` |
| Billing reads, support tickets, OPS-02 adoption, provider value | `_docs/control-center/STRATEGIC_REUSE_MATRIX_2026-12-16.md:19,52,59-61,136,143,163`; `_docs/control-center/EXECUTABLE_CLOSURE_BACKLOG.md:743`; `_docs/control-center/IMPLEMENTATION_REPORT.md:34`; `_docs/control-center/CLOSURE_MATRIX.md:195` |
| Workspace feedback (`csatBps`) and internal-ops contract shapes | `platform/engines/feedback.ts:1-3,29-39`; `platform/engines/internal-ops.ts:1-19` |
| Verified value / fiRoi honesty rules | `platform/engines/fi-roi.ts:1-5,12-27,37-55,59-80,99-118` |
| Autopilot playbook contract and limits | `platform/engines/autopilot.ts:1-3,22-32,36,193-200`; `_docs/v5/BUSINESS_AUTOPILOT_ARCHITECTURE.md:1-3,25-37`; `_docs/v5/DOMAIN_ACTION_PLAYBOOK_REGISTRY.json:11-16`; `_docs/v5/FINAL_GO_NO_GO_MATRIX.md:23` |
| Manifest validator (unrelated to this doc's integrity) | `platform/test/v6-acceptance-manifest-integrity.test.ts`; `_docs/v6-acceptance/canonical-acceptance-v6.mjs` |

**This proposal changes no runtime behavior.** Only this document was added; no engine, product,
traceability, register or manifest file was modified.
