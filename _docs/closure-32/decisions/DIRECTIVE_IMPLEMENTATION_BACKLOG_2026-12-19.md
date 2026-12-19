# KIORLY CLOSURE 32 — FOUNDER DIRECTIVE IMPLEMENTATION BACKLOG (19 December 2026)

> **Status:** Planning backlog — **not evidence**. This file maps the **63 founder decisions** of the 19 Dec 2026 directive to concrete engineering work, closure32 sections and candidate NOT_STARTED rows. It does not change the manifest, status, scorecard, ledger, register, founder report or any test.
>
> **Base:** `origin/main` `818eb6e9` · manifest sha256 `2d8460b9e1ecd237ecbf3d47b456dd4c938e3d8d6785e9d8446c649542e86220` · revision 1 · frozen 2,101 rows
> **Sources read:** `_docs/closure-32/decisions/FOUNDER_DIRECTIVE_2026-12-19_ACTION_ITEMS.md`, `_docs/closure-32/CLOSURE32_MANIFEST.json`, `_docs/closure-32/CLOSURE32_STATUS.md`, `_docs/closure-32/reports/CLOSURE32_FOUNDER_REPORT_DRAFT_2026-12-17.md`
>
> **Companion:** `_docs/closure-32/decisions/DIRECTIVE_IMPLEMENTATION_BACKLOG_2026-12-19.json` (same decisions, machine-readable).

## 0. How to use this backlog

- Each of the 63 decisions has: ID, classification, one-line directive scope, affected closure32 section(s), candidate NOT_STARTED rows, repo/area, 1–4 next tasks, the acceptance evidence ceiling (`MERGED` at most for implementation work) and whether **hosted AWS TEST** verification is additionally required, plus the external/production gate.
- Candidate rows are pointers to the manifest's own acceptance assertions — they are **not** marked, renamed or claimed here. A row advances only through the normal evidence pass once its acceptance assertion is satisfied by merged code + recorded tests (or recorded hosted evidence where required).
- An approval in one class is **never** an approval in another: implementation approval ≠ synthetic TEST activation ≠ commercial policy direction ≠ controlled pilot ≠ production activation ≠ external clinical/legal/financial approval.
- Task lists for `APPROVED_POLICY_DIRECTION` / `APPROVED_PLANNING_ONLY` decisions are documentation/model/preparation work only. They do **not** authorise writing production code; where a policy artefact feeds an implementation-approved decision, that implementation approval is named explicitly.

## 1. Snapshot and reconciliation

### 1.1 Manifest snapshot (unchanged by this document)

| Measure | Count |
|---|---:|
| Total closure32 rows (frozen) | 2,101 |
| — Section rows S01–S32 | 1,716 |
| — Cross-cutting S00 rows | 385 |
| MERGED (sections) | 366 |
| NOT_STARTED total (sections + S00) | 1,735 |
| — NOT_STARTED section rows | 1,350 |
| — NOT_STARTED S00 rows | 385 |
| Sections RUNNING / NOT_STARTED | 25 / 7 |
| Hosted DEPLOYED_TEST / VERIFIED_TEST / ACCEPTED rows | 0 / 0 / 0 (deployedBuild empty on all rows) |

> **Note on the headline 1,735:** the status view's "NOT_STARTED 1735" = 1,350 section rows + 385 cross-cutting S00 rows. The manifest's `rows` array holds 1,716 section rows (366 MERGED / 1,350 NOT_STARTED) and `crossCutting.rows` holds 385 S00 rows (all NOT_STARTED).

### 1.2 Reconciliation of the 63 decisions

| Classification | Decisions | Count | What it authorises | Evidence consequence |
|---|---|---:|---|---|
| APPROVED_IMPLEMENTATION | D-15, D-20, D-34, D-37, D-44, D-45, D-46, D-47, D-48, D-49, D-50, D-51, D-53, D-54, D-55, D-59, D-60, D-61, D-62, D-67, D-68, D-69, D-71, D-72, D-73, D-76, D-80, D-83, D-85, D-86, D-87, D-88, D-89 | 33 | Engineering implementation of the named scope | Merged code + recorded tests → at most `MERGED`; hosted AWS TEST checks additionally where noted |
| APPROVED_TEST_ONLY | D-14, D-28, D-30, D-31, D-32, D-33, D-35, D-36, D-43, D-52, D-66, D-81 | 12 | Activation/verification in isolated AWS TEST with synthetic data only | Hosted AWS TEST evidence (`DEPLOYED_TEST`/`VERIFIED_TEST` on synthetic TEST); code fixes at most `MERGED`; never production, never `ACCEPTED` from this |
| APPROVED_POLICY_DIRECTION | D-38, D-39, D-41, D-42, D-56, D-58, D-63, D-64, D-65, D-74, D-75, D-82 | 12 | Commercial/operational policy direction; documentation/model preparation | Documentation only at most `MERGED` (`testIds: []`); no code implementation or production change |
| APPROVED_PLANNING_ONLY | D-40, D-57, D-70, D-77, D-78, D-79 | 6 | Planning artefacts, synthetic preparation, dry-run models | Planning documentation only at most `MERGED`; no code/production change; no achieved claim |
| **Total** | | **63** | | |

- **Prior decisions preserved:** 29 earlier approvals (incl. D-01, D-90–D-92) remain approved → **92 base decisions APPROVED, 0 OPEN**; **D-93–D-96 remain NEW — OPEN** and are outside this directive.
- **Approvals do not change any manifest row.** No row becomes `MERGED`, `DEPLOYED_TEST`, `VERIFIED_TEST` or `ACCEPTED` merely by approval; `manifestRowsChangedByDirective = 0`, `manifestRowsChangedByThisBacklog = 0`. Evidence is still required and this document claims none.
- Source-of-truth check: counts above were recomputed from the manifest at this worktree (manifest sha256 `2d8460b9e1ecd237ecbf3d47b456dd4c938e3d8d6785e9d8446c649542e86220`; directive table re-parsed: 63 rows, classifications match the per-decision entries below).

## 2. Evidence rules used in this backlog

| Decision class | Maximum label for this backlog's tasks | Hosted AWS TEST verification | Never implied |
|---|---|---|---|
| APPROVED_IMPLEMENTATION | `MERGED` (merged code + recorded tests; documentation-only deliverables `MERGED` with `testIds: []`) | Additionally required where the row's acceptance is runtime/deployed behaviour (marked per decision) | `ACCEPTED`, production, real data |
| APPROVED_TEST_ONLY | Code/config fixes at most `MERGED`; activation evidence at most `DEPLOYED_TEST`/`VERIFIED_TEST` on synthetic AWS TEST | **Required** for the activation deliverable | Production activation, real customers/data/payments/messages, `ACCEPTED` |
| APPROVED_POLICY_DIRECTION | `MERGED` documentation/model only (`testIds: []`) | N/A for the policy artefact | Code implementation, production change, published prices/claims |
| APPROVED_PLANNING_ONLY | `MERGED` planning documentation only (`testIds: []`) | Only after a separately authorised isolated synthetic drill/activation | Code change, achieved RPO/RTO/margin/SLA, real enrollment |

Evidence vocabulary stays the programme's (BUILT, FIXTURE_TESTED, MERGED, DEPLOYED_TEST, VERIFIED_TEST, ACCEPTED, etc.). This backlog only ever *targets* at most `MERGED` for implementation work; hosted labels require their own recorded runs.

## 3. First wave — next 3 rounds (prioritized shortlist)

**Why these first:** they are the highest-value, code-level, feasible decisions: fail-closed authorization and scope (D-44–D-55 subset), the data-use matrix (D-15), flag scope/registry (D-34, D-37), the commercial core (D-20, D-59–D-62), acquisition/customer-health/support (D-65 as policy input, D-71–D-73, D-67, D-68), and the first synthetic TEST activations (D-35, D-36, D-52, D-43). Every worker has a disjoint write scope; security core (R1-W1) lands the policy/scope decision contract before R1-W2/R3-W2 encode the matrix on top of it.

> **Concurrency:** suggested 4 workers in round 1, 5 in round 2, 6 in round 3 — within the runtime maximum of 8, each with an exclusive worktree (`swarm/<task-slug>`) and disjoint paths. If the lead prefers the prior 4-worker wave shape, move R2-W5 to round 3 and R3-W5/W6 to round 4; nothing in round 2 depends on R2-W5, and round 3 TEST workers depend only on R1-W3 (flags) and existing merged code.

### Round 1 — Fail-closed security, authorization and flag foundation

Highest-blast-radius code: every later feature, export, support and commercial surface depends on default-deny authorization, fail-closed branch scope, the 660-route adjudication, the flag scope engine and enforceable data-use rules. These are all APPROVED_IMPLEMENTATION and produce MERGED code+tests evidence.

| Worker | Decisions | Primary write scope (exclusive) | Primary candidate rows | Why this worker |
|---|---|---|---|---|
| **R1-W1** Authz fail-closed core (D-44, D-49, D-50) | D-44, D-49, D-50 | mshall/kiorly-clinic `apps/api/src/authz/**` + `apps/api/src/common/**` scope helper; additive workspace `e2e/test/**`; `_docs/security/**` addendum. No other worker touches these paths. | `S22-R011`, `S22-R029`, `S22-R030`, `S22-R031`, `S22-R032`, `S22-R033`, `S18-R002`, `S18-R003`, `S18-R077`, `S18-R078`, `S18-R079`, `S04-R050`, `S04-R051`, `S12-R020`, `S12-R024`, `S26-R029` | Default-deny guard + empty/missing allowedClinicIds = NO ACCESS + navigation-only hiding is not enforcement. Ship the policy/scope contract first; other workers consume its decision API rather than editing authz core. |
| **R1-W2** Clinical route-to-role adjudication & boundaries (D-45, D-46, D-47) | D-45, D-46, D-47 | mshall/kiorly-clinic `apps/api/src/authz/matrix*` (matrix data, not the guard), `apps/api/src/clinical/**` guards, `_docs/security/CLINIC_ROUTE_ROLE_ADJUDICATION_2026-12-19.md` (new), additive `_docs/closure-32/deliverables/S22_PERMISSION_MATRIX_ADDENDUM_2026-12-19.md`. | `S16-R001`, `S16-R025`, `S16-R027`, `S16-R037`, `S16-R039`, `S16-R040`, `S16-R042`, `S12-R020`, `S12-R021`, `S12-R028`, `S12-R029`, `S12-R030`, `S28-R018`, `S28-R028`, `S28-R032`, `S28-R040`, `S22-R025` | 660 route-to-role operations must be adjudicated with legitimate care relationship/assignment/purpose/scope; blanket nurse/doctor access removed; cross-branch and cross-provider sharing need explicit grants, expiry, revocation, audit. Open clinical questions stay NEEDS_POLICY (not fabricated). |
| **R1-W3** Flag registry & 9-level hierarchy (D-34, D-37) | D-34, D-37 | mshall/kiorly-workspace `platform/engines/flag-gate.ts`, `platform/test/e06-flag-gate.test.ts`; mshall/kiorly-marketplace `apps/api/src/control-plane/**`; `_docs/environments/**` addendum. | `S19-R001`, `S19-R002`, `S19-R003`, `S19-R004`, `S19-R005`, `S19-R006`, `S19-R007`, `S19-R008`, `S19-R009`, `S19-R010`, `S19-R011`, `S19-R012`, `S19-R013`, `S19-R014`, `S19-R017`, `S19-R022`, `S19-R026`, `S19-R027`, `S19-R028`, `S19-R029`, `S19-R030`, `S19-R032`, `S19-R033`, `S19-R037`, `S26-R001`, `S26-R002`, `S26-R026`, `S26-R027`, `S26-R028` | Register the 24 unregistered + any additional flags first (D-34), then implement the Global→…→User hierarchy with deterministic precedence/overrides (D-37). Feeds D-35 TEST flag activation and D-36 locale reports in round 3. |
| **R1-W4** Data-use matrix M1–M16 enforcement (D-15) | D-15 | mshall/kiorly-clinic `apps/api/src/consent/**`, purpose checks in `apps/api/src/clinical/**` / `apps/api/src/exports/**` (read-only consumers); mshall/kiorly-marketplace `apps/api/src/growth/**` + analytics boundary services; `_docs/security/S12_DATA_USE_MATRIX_ADDENDUM_2026-12-19.md` (new). | `S12-R001`, `S12-R002`, `S12-R003`, `S12-R004`, `S12-R005`, `S12-R006`, `S12-R007`, `S12-R008`, `S12-R009`, `S12-R010`, `S12-R020`, `S12-R021`, `S12-R024`, `S12-R025`, `S12-R027`, `S12-R029`, `S12-R030`, `S22-R020`, `S22-R021`, `S22-R022`, `S22-R023`, `S28-R028`, `S28-R040` | Publish the versioned matrix (source, purpose, controller/owner, lawful authorization, recipient, retention, withdrawal, audit) and enforce purpose/consent/retention/legal-hold in API/logic with audit; prepares DPO/legal records while keeping real-data activation gated. |

### Round 2 — Commercial core, customer health and support privacy

Revenue-bearing logic with high evidence value and additive designs: immutable commission snapshots, configurable fees/tax, versioned pricing catalogue, add-ons/metering/overage with TEST prices only, fair unused-value credit ledger, applicant appeals, customer health and support privacy. Every engineering decision here is APPROVED_IMPLEMENTATION (D-65 is a documentation-only policy input to D-71/D-80); real money/commission/tax collection stays disabled.

| Worker | Decisions | Primary write scope (exclusive) | Primary candidate rows | Why this worker |
|---|---|---|---|---|
| **R2-W1** Commission terms snapshot & configurable fees/tax (D-20, D-62) | D-20, D-62 | mshall/kiorly-marketplace `apps/api/src/**/commission*`, `.../fees*`, `.../tax*`, `.../bookings*`; mshall/kiorly-workspace `kiorly-commerce-kernel/**` fee/commission rules; additive `_docs/closure-32/discovery/wave*-s23.md` style evidence JSON. | `S12-R017`, `S12-R018`, `S12-R019`, `S15-R056`, `S15-R064`, `S15-R028`, `S15-R053`, `S23-R052`, `S23-R037`, `S14-R049`, `S14-R063`, `S14-R064`, `S14-R065`, `S14-R066`, `S14-R067` | Immutable applicable terms version + FeeCalculationSnapshot preserve historical commission calculations; direct provider-generated bookings default to zero marketplace acquisition commission; fees/tax configurable and versioned. Real collection/tax/custody/settlement disabled behind gate. |
| **R2-W2** Versioned pricing catalogue + add-ons/metering/overage (D-59, D-60) | D-59, D-60 | mshall/kiorly-workspace `kiorly-commerce-kernel/**` (price book, entitlement/overage calculation), mshall/kiorly-marketplace `apps/api/src/site-plans/**` + `apps/api/src/**/entitlements*`; `_docs/rev23/**` model addendum. | `S23-R007`, `S23-R008`, `S23-R009`, `S23-R010`, `S23-R011`, `S23-R012`, `S23-R013`, `S23-R014`, `S23-R015`, `S23-R038`, `S23-R039`, `S23-R040`, `S23-R041`, `S23-R042`, `S23-R043`, `S23-R044`, `S23-R045`, `S23-R046`, `S23-R047`, `S23-R048`, `S23-R049`, `S23-R050`, `S23-R051`, `S23-R052`, `S23-R053`, `S23-R054`, `S23-R055`, `S23-R067`, `S23-R068`, `S23-R069`, `S23-R071`, `S23-R072`, `S23-R074`, `S14-R047`, `S14-R048`, `S14-R051`, `S14-R053`, `S14-R054`, `S14-R055`, `S14-R057`, `S14-R058`, `S14-R060`, `S14-R061`, `S14-R062` | Single versioned catalogue + server-side entitlement enforcement + metered usage/overage with configurable TEST prices and simulated collection; real overage charges disabled until final pricing approval; 20% below cheapest is a scenario only. |
| **R2-W3** Unused-value credit ledger + applicant appeal flow (D-61, D-67) | D-61, D-67 | mshall/kiorly-workspace `kiorly-commerce-kernel/**` credit-ledger/proration (separate module from R2-W2 price book); mshall/kiorly-marketplace `apps/api/src/**/onboarding*`, `.../provider-approval*`, `apps/web/src/**/onboarding/**`. | `S14-R018`, `S14-R056`, `S14-R058`, `S14-R060`, `S23-R018`, `S23-R071`, `S23-R072`, `S15-R048`, `S15-R050`, `S15-R051`, `S24-R023`, `S24-R025`, `S24-R026`, `S24-R028`, `S18-R005`, `S18-R014`, `S18-R015`, `S18-R016`, `S18-R017`, `S18-R018`, `S18-R019`, `S18-R020`, `S18-R021`, `S18-R022`, `S18-R023`, `S18-R024`, `S18-R025`, `S18-R026`, `S18-R027`, `S18-R028` | Append-only credit ledger with idempotency prevents double credits and cash withdrawal; applicant rejection reason/missing requirements/resubmission/appeal closes a customer-facing gap without exposing internal risk controls. |
| **R2-W4** Canonical customer health & cohort maturity (D-71, D-80; D-65 definitions as input) | D-71, D-80, D-65 | mshall/kiorly-marketplace `apps/api/src/ops/control-center-customer-success*`; mshall/kiorly-workspace `platform/engines/business-metrics.ts`, `_docs/growth/**`, `platform/test/**`; D-65 definition authored as documentation-only input (no extra code authorization). | `S25-R012`, `S25-R035`, `S25-R036`, `S25-R037`, `S25-R038`, `S25-R039`, `S25-R042`, `S25-R043`, `S24-R041`, `S24-R042`, `S24-R043`, `S24-R044`, `S24-R045`, `S24-R046`, `S24-R047`, `S24-R048`, `S24-R049`, `S24-R050`, `S24-R051`, `S24-R052`, `S24-R053`, `S24-R054`, `S24-R055`, `S24-R058`, `S24-R059`, `S24-R062`, `S24-R063`, `S31-R002`, `S31-R003`, `S31-R004`, `S31-R005`, `S31-R006`, `S31-R007`, `S31-R008`, `S31-R009`, `S31-R010`, `S31-R011`, `S31-R012`, `S31-R013`, `S31-R014`, `S31-R015`, `S31-R018`, `S31-R019`, `S31-R020`, `S31-R043` | One versioned customer-health definition with severe safety/reliability override, explainable breakdown and explicit version read-back; cohort maturity computed from actual activation date so incomplete cohorts are never mature. D-65 definitions are authored as policy input only. |
| **R2-W5** Support masking & diagnostics opt-in (D-48, D-69) | D-48, D-69 | mshall/kiorly-clinic `apps/api/src/support/**`, `apps/api/src/diagnostics/**`; mshall/kiorly-marketplace `apps/api/src/ops/**` (support/search masking only); mshall/kiorly-pharmacy `apps/**` diagnostics. | `S22-R020`, `S22-R021`, `S18-R037`, `S18-R038`, `S18-R039`, `S25-R004`, `S25-R005`, `S25-R006`, `S25-R015`, `S25-R016`, `S25-R017`, `S25-R018`, `S25-R019`, `S25-R020`, `S25-R021`, `S25-R022`, `S25-R023`, `S25-R034`, `S12-R024`, `S06-R066` | Default server-side masking of sensitive healthcare/identity data for support, with justified/time-limited/authorized/audited exceptional access; explicit opt-in diagnostics with declared scope, redaction, expiration and minimum necessary collection. |

### Round 3 — Export/link controls, authorization depth, support case system and synthetic TEST activation

Finishes the security depth (export/watermark/revocation, role matrix/SoD, bounded offline), lands the canonical support case SoR and root-cause/workload models, and starts the hosted synthetic AWS TEST lane for the approved TEST-only decisions (flags, i18n, privileged MFA, Keycloak). Hosted evidence is DEPLOYED_TEST/VERIFIED_TEST, never ACCEPTED.

| Worker | Decisions | Primary write scope (exclusive) | Primary candidate rows | Why this worker |
|---|---|---|---|---|
| **R3-W1** Export controls, link revocation, watermarking & audit (D-51, D-55) | D-51, D-55 | mshall/kiorly-clinic `apps/api/src/exports/**`, `apps/api/src/reports/**` (export filter only), `_docs/security/**`; mshall/kiorly-marketplace `apps/api/src/**` (referral/share/export links). | `S22-R025`, `S22-R036`, `S22-R040`, `S22-R021`, `S12-R029`, `S15-R052`, `S16-R040` | Export-type + field-level authorization, scoped expiring session-bound tokens, revocation across link types, watermarking where appropriate, per-download audit, and honest exported-copy limits. |
| **R3-W2** Authorization matrix depth & bounded offline revocation (D-53, D-54) | D-53, D-54 | mshall/kiorly-clinic `apps/api/src/authz/matrix*` (role grants/SoD), `apps/web/src/lib/**`, `apps/mobile/**` offline queue, `apps/api/src/mobile/**`; mshall/kiorly-pharmacy offline POS. | `S22-R011`, `S22-R029`, `S22-R030`, `S22-R034`, `S22-R035`, `S22-R036`, `S22-R037`, `S22-R038`, `S22-R039`, `S22-R040`, `S22-R041`, `S06-R013`, `S06-R015`, `S10-R032`, `S10-R034`, `S10-R035`, `S05-R027`, `S11-R029`, `S27-R032`, `S04-R058`, `S19-R005`, `S19-R010`, `S23-R014` | Additional roles only via explicit authoritative-matrix grants; sensitive primary-role-only capabilities and SoD enforced; bounded offline access with session-level revocation, reconnect revalidation and cancellation of unauthorized pending actions. |
| **R3-W3** Canonical provider support case system of record (D-68) | D-68 | mshall/kiorly-marketplace `apps/api/src/**` support/tickets + `apps/ops/src/**`, `apps/web/src/**`; mshall/kiorly-clinic `apps/api/src/support/**` integration adapter only. | `S25-R001`, `S25-R002`, `S25-R004`, `S25-R005`, `S25-R006`, `S25-R008`, `S25-R010`, `S25-R025`, `S25-R028`, `S25-R029`, `S25-R030`, `S25-R031`, `S25-R032`, `S25-R033`, `S25-R034`, `S25-R035`, `S25-R036`, `S25-R037`, `S18-R004`, `S18-R005`, `S18-R006`, `S18-R007`, `S18-R008`, `S18-R009`, `S18-R010`, `S18-R011`, `S18-R012`, `S18-R013`, `S18-R014`, `S18-R015`, `S18-R016`, `S18-R017`, `S18-R018`, `S18-R019`, `S18-R020`, `S18-R021`, `S18-R022`, `S18-R023`, `S18-R024`, `S18-R025`, `S18-R026`, `S18-R027`, `S18-R028` | One canonical support case SoR integrating Clinic, Marketplace and Control Center with guest support preserved and dedupe keys; unified case attributes and assignment/reopen tests. |
| **R3-W4** Root-cause taxonomy, defect linking & support workload model (D-72, D-73) | D-72, D-73 | mshall/kiorly-marketplace `apps/api/src/ops/control-center-exception-*`, support analytics; mshall/kiorly-workspace `platform/engines/business-metrics.ts`, `_docs/**` taxonomy/model. | `S25-R012`, `S25-R033`, `S25-R035`, `S25-R036`, `S25-R037`, `S25-R038`, `S25-R039`, `S25-R040`, `S25-R041`, `S25-R042`, `S25-R043`, `S25-R044`, `S18-R011`, `S18-R012`, `S18-R013`, `S31-R038`, `S31-R040`, `S31-R041`, `S32-R015`, `S30-R052`, `S02-R005`, `S24-R054` | Centralized versioned root-cause taxonomy linking recurring issues to product defects with frequency/avoidable minutes; seeded staffing/seasonality/deflection models with reopen/satisfaction guardrails, MODELED until measured. |
| **R3-W5** TEST-only: revalidate 36 safe flags + i18n ar/en/fr/es defaults (D-35, D-36) | D-35, D-36 | TEST environment config/flag values (`_docs/environments/**`, control-plane flag config), i18n catalogues/fixtures across clinic/marketplace/dental/pharmacy/lab/radiology web+mobile; no production config. | `S19-R018`, `S19-R019`, `S19-R020`, `S19-R021`, `S19-R022`, `S19-R026`, `S19-R027`, `S19-R028`, `S19-R029`, `S19-R030`, `S19-R032`, `S19-R033`, `S19-R037`, `S19-R040`, `S19-R041`, `S19-R042`, `S19-R043`, `S19-R044`, `S19-R045`, `S19-R046`, `S18-R060`, `S18-R061`, `S18-R062`, `S18-R063`, `S18-R073`, `S18-R074`, `S27-R035`, `S27-R041`, `S03-R022`, `S03-R023`, `S04-R035`, `S04-R036`, `S04-R037` | TEST-only activation requires hosted verification (not MERGED-alone): revalidate each safe flag's dependencies/effects then enable on AWS TEST with synthetic data; fix i18n fixtures/config (never disable a valid language) and publish locale/capability completeness report. |
| **R3-W6** TEST-only: privileged MFA & self-hosted Keycloak (D-52, D-43) | D-52, D-43 | mshall/kiorly-clinic `apps/api/src/auth/**` (MFA interceptor/recovery, OIDC), Keycloak realm/client config for isolated AWS TEST (no secrets in repo), `_docs/environments/**`. | `S22-R011`, `S22-R029`, `S22-R030`, `S22-R053`, `S18-R002`, `S18-R003`, `S18-R045`, `S16-R002`, `S16-R003`, `S16-R004`, `S16-R008`, `S16-R009`, `S21-R020` | Synthetic administrator TEST accounts for privileged MFA enrollment/verification with recovery that preserves authorized admin access and avoids founder lockout; isolated self-hosted Keycloak with reversible provider selection and no production identity cutover. |

**First-wave coverage:** 31 decision IDs referenced (D-44, D-49, D-50, D-45, D-46, D-47, D-34, D-37, D-15, D-20, D-62, D-59, D-60, D-61, D-67, D-71, D-80, D-65, D-48, D-69, D-51, D-55, D-53, D-54, D-68, D-72, D-73, D-35, D-36, D-52, D-43) = 26 of 33 implementation-approved + 4 of 12 TEST-only + D-65 as a documentation-only policy input.

**Deferred beyond round 3 (not lower value — sequenced):**

| Cluster | Decisions | Note |
|---|---|---|
| Dental / WhatsApp / Nursing / Visit tracking / Growth / Referral / Passport synthetic TEST activation | D-14, D-28, D-30, D-31, D-32, D-33, D-66 | All APPROVED_TEST_ONLY; each needs its own hosted synthetic AWS TEST runbook and evidence pass (DEPLOYED_TEST/VERIFIED_TEST only). |
| Policy/planning artefacts | D-38, D-39, D-40, D-41, D-42, D-56, D-57, D-58, D-63, D-64, D-70, D-74, D-75, D-77, D-78, D-79, D-82 | Documentation/model only; no code unlocked by these classifications alone. Several are inputs to first-wave workers (D-65 → D-71; D-58 → D-60/D-59; D-63 → D-60). |
| Remaining implementation-approved decisions | D-65, D-76, D-83, D-85, D-86, D-87, D-88, D-89, D-81 | D-65 is policy direction (definitions only); D-81 is TEST-only synthetic WTP/pricing experiments; D-76 simplification + D-83 hypothesis register + D-85/D-86/D-87 governance registers + D-88 lab policy register + D-89 Kiorly Pay Gate D are strong round 4 candidates; D-76/D-83/D-85–D-87 are low-risk register/docs+tests work that can start earlier if a worker slot is free. |

**Hand-off contract between first-wave workers (lead to confirm):**

- R1-W1 owns the authorization decision API (scope resolution + explicit permission overrides); R1-W2, R3-W2 and R2-W5 consume it read-only and must not edit authz core; matrix data lives in a separate file owned by R1-W2/R3-W2.
- R1-W3 owns `platform/engines/flag-gate.ts` and the control-plane flag registry; R3-W5 enables TEST values only through config/registry, never a second evaluator.
- R2-W2 owns the price book/entitlement modules in `kiorly-commerce-kernel`; R2-W1 owns fee/commission rules; R2-W3 owns the credit-ledger/proration module — separate files, shared kernel tests re-run by each worker.
- R2-W4 authors the D-65 active-usage definition as documentation only; D-65 itself stays policy direction (no extra code authorisation).
- Every worker: docs/evidence additive, manifest/status/scorecard/ledger/register/founder-report untouched; the integrator advances rows only in a separate evidence pass after inspecting the diff and re-running the relevant tests.

## 4. Closure consequences by section

Approvals do not move any row: every section keeps the same MERGED / NOT_STARTED counts below. "Unlocked" means the directive now authorises implementation work (or synthetic TEST activation) for the decision-scoped candidate rows in that section; it does **not** mean all NOT_STARTED rows in the section are authorised, and rows not addressed by a mapped decision stay NOT_STARTED.

**Roll-up:** implementation unlocked for **27 of 33** entries (S01–S32 + S00) — S01, S02, S03, S04, S05, S06, S08, S10, S11, S12, S14, S15, S16, S18, S19, S21, S22, S23, S24, S25, S26, S27, S28, S29, S30, S31, S32. TEST-only unlock with no implementation decision: S07, S17. Not unlocked by this directive: S09, S13, S20, S00.

| Section | Title | MERGED | NOT_STARTED | Directive decisions mapped to this section | Implementation unlocked? |
|---|---|---:|---:|---|---|
| **S01** | EXECUTIVE REALITY CHECK | 33 | 6 | D-82, D-86 | YES — implementation authorised for decision-scoped rows (D-86) |
| **S02** | EXISTENTIAL RISK REGISTER | 0 | 27 | D-42, D-72, D-73, D-74, D-75, D-83, D-87 | YES — implementation authorised for decision-scoped rows (D-72, D-73, D-83, D-87) |
| **S03** | PRODUCT IDENTITY AND VALUE | 0 | 23 | D-36, D-76, D-82 | YES — implementation authorised for decision-scoped rows (D-76); TEST-only lane: D-36 |
| **S04** | UX THAT SURVIVES A BUSY SHIFT | 0 | 77 | D-36, D-49, D-54, D-76 | YES — implementation authorised for decision-scoped rows (D-49, D-54, D-76); TEST-only lane: D-36 |
| **S05** | CLINIC OPERATIONS AND PRACTITIONER COMPENSATION | 8 | 51 | D-54, D-56, D-65 | YES — implementation authorised for decision-scoped rows (D-54) |
| **S06** | PHARMACY AND HARDWARE | 24 | 51 | D-54, D-65, D-69 | YES — implementation authorised for decision-scoped rows (D-54, D-69) |
| **S07** | DENTAL AS A SPECIALTY | 11 | 30 | D-14, D-35, D-65 | TEST-only — synthetic AWS TEST activation (D-14, D-35); no general code implementation unlocked |
| **S08** | LABORATORY TRACEABILITY | 21 | 28 | D-65, D-88 | YES — implementation authorised for decision-scoped rows (D-88) |
| **S09** | RADIOLOGY AND COST | 23 | 21 | D-65 | NO — policy/planning direction only; no code authorised |
| **S10** | NURSING AND HOME CARE | 10 | 29 | D-30, D-31, D-35, D-54, D-65 | YES — implementation authorised for decision-scoped rows (D-54); TEST-only lane: D-30, D-31, D-35 |
| **S11** | MARKETPLACE LIQUIDITY, TRUST AND REPEAT USE | 18 | 34 | D-28, D-33, D-54, D-66 | YES — implementation authorised for decision-scoped rows (D-54); TEST-only lane: D-28, D-33, D-66 |
| **S12** | BUSINESS AND MARKETPLACE CONFLICT OF INTEREST | 6 | 24 | D-15, D-20, D-32, D-33, D-45, D-46, D-47, D-48, D-50, D-51, D-55, D-62, D-66, D-89 | YES — implementation authorised for decision-scoped rows (D-15, D-20, D-45, D-46, D-47, D-48, D-50, D-51, D-55, D-62, D-89); TEST-only lane: D-32, D-33, D-66 |
| **S13** | MIGRATION HUB AS A STANDALONE SHARED SERVICE | 8 | 94 | — | NO — no mapped directive decision; remains NOT_STARTED (not unlocked) |
| **S14** | KIORLY PAY, SUBSCRIPTIONS AND TOP-UP | 19 | 69 | D-20, D-35, D-58, D-59, D-60, D-61, D-62, D-63, D-89 | YES — implementation authorised for decision-scoped rows (D-20, D-59, D-60, D-61, D-62, D-89); TEST-only lane: D-35 |
| **S15** | FINANCE THAT OWNERS CAN USE | 14 | 65 | D-20, D-51, D-56, D-61, D-62, D-89 | YES — implementation authorised for decision-scoped rows (D-20, D-51, D-61, D-62, D-89) |
| **S16** | PASSPORT, IDENTITY AND CONSENT | 18 | 25 | D-15, D-35, D-43, D-44, D-45, D-46, D-47, D-50, D-51, D-52, D-53, D-55, D-66 | YES — implementation authorised for decision-scoped rows (D-15, D-44, D-45, D-46, D-47, D-50, D-51, D-53, D-55); TEST-only lane: D-35, D-43, D-52, D-66 |
| **S17** | DIGITAL TWIN WITH MEASURABLE UTILITY | 0 | 36 | D-66 | TEST-only — synthetic AWS TEST activation (D-66); no general code implementation unlocked |
| **S18** | CONTROL CENTER AS OPERATIONS WORKSPACE | 3 | 76 | D-36, D-37, D-44, D-45, D-46, D-48, D-49, D-50, D-52, D-53, D-64, D-67, D-68, D-70, D-72, D-76 | YES — implementation authorised for decision-scoped rows (D-37, D-44, D-45, D-46, D-48, D-49, D-50, D-53, D-67, D-68, D-72, D-76); TEST-only lane: D-36, D-52 |
| **S19** | FEATURE FLAGS AND SAFETY | 13 | 35 | D-14, D-28, D-30, D-31, D-32, D-34, D-35, D-36, D-37, D-44, D-53 | YES — implementation authorised for decision-scoped rows (D-34, D-37, D-44, D-53); TEST-only lane: D-14, D-28, D-30, D-31, D-32, D-35, D-36 |
| **S20** | ARCHITECTURE AND UNIT COST | 31 | 39 | D-38, D-39, D-40, D-41, D-42, D-57 | NO — policy/planning direction only; no code authorised |
| **S21** | REGIONAL PORTABILITY | 3 | 31 | D-37, D-38, D-39, D-40, D-41, D-43, D-52 | YES — implementation authorised for decision-scoped rows (D-37); TEST-only lane: D-43, D-52 |
| **S22** | SECURITY, PRIVACY AND RECOVERY | 22 | 33 | D-15, D-28, D-31, D-37, D-40, D-43, D-44, D-45, D-46, D-47, D-48, D-49, D-50, D-51, D-52, D-53, D-54, D-55, D-69, D-89 | YES — implementation authorised for decision-scoped rows (D-15, D-37, D-44, D-45, D-46, D-47, D-48, D-49, D-50, D-51, D-53, D-54, D-55, D-69, D-89); TEST-only lane: D-28, D-31, D-43, D-52 |
| **S23** | PRICING, PACKAGES AND UNIT ECONOMICS | 17 | 57 | D-14, D-20, D-37, D-38, D-39, D-53, D-56, D-57, D-58, D-59, D-60, D-61, D-62, D-63, D-76, D-81, D-82, D-83, D-89 | YES — implementation authorised for decision-scoped rows (D-20, D-37, D-53, D-59, D-60, D-61, D-62, D-76, D-83, D-89); TEST-only lane: D-14, D-81 |
| **S24** | ACQUISITION THROUGH RETAINED USAGE | 4 | 60 | D-32, D-33, D-56, D-63, D-64, D-65, D-67, D-71, D-73, D-80, D-81, D-82, D-83 | YES — implementation authorised for decision-scoped rows (D-67, D-71, D-73, D-80, D-83); TEST-only lane: D-32, D-33, D-81 |
| **S25** | SCALABLE SUPPORT | 9 | 35 | D-42, D-48, D-67, D-68, D-69, D-70, D-71, D-72, D-73 | YES — implementation authorised for decision-scoped rows (D-48, D-67, D-68, D-69, D-71, D-72, D-73) |
| **S26** | ENGINEERING GOVERNANCE FOR MULTIPLE AGENTS | 15 | 41 | D-34, D-42, D-44, D-50, D-64, D-72, D-74, D-86 | YES — implementation authorised for decision-scoped rows (D-34, D-44, D-50, D-72, D-86) |
| **S27** | ENTERPRISE QUALIFICATION | 0 | 72 | D-36, D-40, D-54, D-78, D-79, D-89 | YES — implementation authorised for decision-scoped rows (D-54, D-89); TEST-only lane: D-36 |
| **S28** | DEFENSIBLE CONNECTED CARE | 10 | 35 | D-15, D-33, D-35, D-47, D-55, D-66, D-71, D-82, D-83 | YES — implementation authorised for decision-scoped rows (D-15, D-47, D-55, D-71, D-83); TEST-only lane: D-33, D-35, D-66 |
| **S29** | STOP AND DEFER RULES | 21 | 7 | D-74, D-75, D-76, D-85, D-86 | YES — implementation authorised for decision-scoped rows (D-76, D-85, D-86) |
| **S30** | 90-DAY VALIDATION PROGRAM | 0 | 62 | D-42, D-63, D-73, D-75, D-77, D-78, D-79, D-80, D-81, D-83 | YES — implementation authorised for decision-scoped rows (D-73, D-80, D-83); TEST-only lane: D-81 |
| **S31** | ENTERPRISE ACCEPTANCE SCORECARD | 5 | 43 | D-40, D-57, D-63, D-65, D-70, D-71, D-72, D-73, D-78, D-79, D-80, D-81, D-83, D-86, D-87 | YES — implementation authorised for decision-scoped rows (D-71, D-72, D-73, D-80, D-83, D-86, D-87); TEST-only lane: D-81 |
| **S32** | FOUNDER DECISIONS AND DELIVERY CLOSURE | 0 | 34 | D-42, D-73, D-74, D-75, D-77, D-78, D-79, D-80, D-82, D-83, D-85, D-86, D-87 | YES — implementation authorised for decision-scoped rows (D-73, D-80, D-83, D-85, D-86, D-87) |
| **S00** | Execution contract A–F + Mandatory final release procedure (cross-cutting) | 0 | 385 | — | NO — cross-cutting execution contract; directive approvals do not discharge any S00 row |
| **Total** | | **366** | **1,735** | | |

**Section notes (what changes / what does not):**

- **S19 FEATURE FLAGS AND SAFETY** (35 NOT_STARTED): D-34 + D-37 unlock registry metadata, discovery and the 9-level hierarchy; D-35 unlocks synthetic AWS TEST activation of the revalidated 36 safe flags; remaining S19 rows (e.g. locale/capability report rows feed D-36) stay NOT_STARTED until evidenced.
- **S22 SECURITY, PRIVACY AND RECOVERY** (33 NOT_STARTED): D-44, D-45, D-46, D-47, D-48, D-49, D-50, D-51, D-53, D-54, D-55 (implementation) plus D-15/D-69/D-87; D-52/D-43 are synthetic TEST-only. Recovery drill metrics (R044–R049) remain planning-only under D-40 until an authorised drill is executed.
- **S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST** (24 NOT_STARTED): D-15 (matrix publish + enforce), D-20/D-62 (commission basis/version/direct-booking rule), D-33 (TEST referral fraud controls) and other first-wave boundaries.
- **S07 DENTAL** (30), **S10 NURSING/HOME CARE** (29), **S08 LABORATORY** (28, D-88 implementation), **S09 RADIOLOGY** (21): only the D-65 policy definition maps to S09 — no code implementation is unlocked there by this directive; S07 is TEST-only (D-14, D-35) and needs hosted synthetic evidence; S10 has implementation scope only via D-54 (offline/revocation) plus TEST-only D-30/D-31/D-35.
- **S20 ARCHITECTURE AND UNIT COST** (39): D-38/D-39/D-40/D-41/D-42 are policy/planning only; no implementation-approved decision targets S20 rows, so S20 is NOT unlocked for code — policy/model artefacts only (D-57 also planning).
- **S30 90-DAY VALIDATION PROGRAM** (62): D-77/D-78/D-79 planning only; implementation unlocks are **D-80** (cohort maturity from actual activation date, R004/R005/R059–R062) and the S30 rows targeted by D-73 (R052) and D-83 (R049–R057, strategic hypotheses/validation metrics).
- **S32 FOUNDER DECISIONS AND DELIVERY CLOSURE** (34): D-83/D-85/D-86/D-87 unlock registers + validation tests (documentation-governance work); verdicts/memo rows still need evidence and founder acceptance.
- **S00 cross-cutting (385 NOT_STARTED):** not touched by the directive or this backlog; approvals are not delivery. The execution contract A–F and mandatory release procedure still apply to every row.
- **S01, S02, S03, S04, S05, S06, S11, S14, S15, S16, S17, S18, S21, S23, S24, S25, S26, S27, S28, S29, S31:** see the table above; unlock is limited to the mapped decision scope (e.g. S17 only via D-66 Passport activity TEST; S13 is not unlocked — its i18n rows R035/R040/R041 are already MERGED and were used only as D-36 foundation, not as NOT_STARTED candidates).

## 5. Decision index (all 63)

| ID | Classification | Directive scope (short) | Sections | Rows | Evidence ceiling | Hosted TEST |
|---|---|---|---|---:|---|---|
| **D-14** | TEST_ONLY | Dental: approve complete functionality for isolated AWS TEST with synthetic data; resolve flag discrepancies; verify… | S07, S19, S23 | 51 | MERGED (fixes) + hosted TEST | required (hosted TEST) |
| **D-15** | IMPLEMENTATION | Data-use matrix: implement M1–M16 (purpose limitation, consent, minimisation, retention, access restrictions, auditab… | S12, S16, S22, S28 | 36 | MERGED (code+tests) | additionally required |
| **D-20** | IMPLEMENTATION | Commission terms: every commission charge/contractual claim keeps an immutable applicable terms version and fee calcu… | S12, S15, S14, S23 | 10 | MERGED (code+tests) | additionally required |
| **D-28** | TEST_ONLY | WhatsApp booking: synthetic AWS TEST activation with sandbox/simulated messaging; no real customer messages; reconcil… | S11, S19, S22 | 14 | MERGED (fixes) + hosted TEST | required (hosted TEST) |
| **D-30** | TEST_ONLY | Nursing/Home Visits: activate in AWS TEST with synthetic locations, patients, providers. | S10, S19 | 31 | MERGED (fixes) + hosted TEST | required (hosted TEST) |
| **D-31** | TEST_ONLY | Visit Tracking: activate in AWS TEST with synthetic data and safe dependencies. | S10, S19, S22 | 16 | MERGED (fixes) + hosted TEST | required (hosted TEST) |
| **D-32** | TEST_ONLY | Growth experiments/analytics dependencies: synthetic TEST activation only. | S19, S12, S24 | 28 | MERGED (fixes) + hosted TEST | required (hosted TEST) |
| **D-33** | TEST_ONLY | Referral fraud controls: synthetic TEST activation; real tracking/enforcement behind gates. | S28, S11, S24, S12 | 34 | MERGED (fixes) + hosted TEST | required (hosted TEST) |
| **D-34** | IMPLEMENTATION | Register all 24 identified unregistered flags and discover any additional ones; assign ownership, purpose, classifica… | S19, S26 | 22 | MERGED (code+tests) | additionally required |
| **D-35** | TEST_ONLY | 36 SAFE_TO_ENABLE_ON_TEST flags: founder approval for activation in AWS TEST only with synthetic data after revalidat… | S19, S07, S10, S16, S28, S14 | 26 | MERGED (fixes) + hosted TEST | required (hosted TEST) |
| **D-36** | TEST_ONLY | i18n: enable Arabic, English, French, Spanish by default on eligible TEST surfaces; fix fixtures/config instead of di… | S19, S18, S27, S03, S04 | 19 | MERGED (fixes) + hosted TEST | required (hosted TEST) |
| **D-37** | IMPLEMENTATION | Feature flag scope: hierarchical availability Global → Environment → Market → Product → Plan → Organization → Branch… | S19, S21, S22, S23, S18 | 27 | MERGED (code+tests) | additionally required |
| **D-38** | POLICY_DIRECTION | Cloud billing: use existing authorised read-only billing access; manual CSV ingestion when API unavailable; no privil… | S20, S21, S23 | 18 | MERGED (docs only) | n/a |
| **D-39** | POLICY_DIRECTION | Cost allocation: direct attribution where possible; shared costs via measured resource drivers; explicit unallocated… | S20, S23, S21 | 29 | MERGED (docs only) | n/a |
| **D-40** | PLANNING_ONLY | Disaster recovery engineering objectives: financial transactions RPO 0 / RTO 15 min; identity & Passport RPO 5 / RTO… | S22, S20, S21, S27, S31 | 16 | MERGED (docs only) | only after authorised drill |
| **D-41** | POLICY_DIRECTION | Database & HA: approve managed DB / scalable HA architecture for future commercial operations; verify Clinic Multi-AZ… | S20, S21 | 32 | MERGED (docs only) | no |
| **D-42** | POLICY_DIRECTION | Operational ownership: interim accountable founder and engineering owner Mohamed Shall; role placeholders for future… | S02, S20, S25, S26, S32, S30 | 22 | MERGED (docs only) | n/a |
| **D-43** | TEST_ONLY | Keycloak: isolated self-hosted AWS TEST implementation and verification; preserve existing working identity access; r… | S16, S21, S22 | 8 | MERGED (fixes) + hosted TEST | required (hosted TEST) |
| **D-44** | IMPLEMENTATION | Security: least privilege, explicit authorization, default-deny. | S22, S16, S18, S19, S26 | 16 | MERGED (code+tests) | additionally required |
| **D-45** | IMPLEMENTATION | Review and adjudicate all 660 Clinic route-to-role operations; clinical access needs legitimate care relationship, as… | S22, S16, S18, S12 | 12 | MERGED (code+tests) | additionally required |
| **D-46** | IMPLEMENTATION | Branch-level and organization-level boundaries for clinical roles; explicit authorized cross-branch assignments and a… | S22, S16, S18, S12 | 13 | MERGED (code+tests) | additionally required |
| **D-47** | IMPLEMENTATION | Record-type, role and purpose-based access; cross-provider sharing requires patient authorization, scoped records, ex… | S16, S28, S22, S12 | 17 | MERGED (code+tests) | additionally required |
| **D-48** | IMPLEMENTATION | Support staff minimum operational info by default; mask sensitive healthcare/identity information; exceptional access… | S22, S18, S25, S12 | 16 | MERGED (code+tests) | additionally required |
| **D-49** | IMPLEMENTATION | Navigation visibility and backend authorization are separate; hiding a tab is not enforcement; implement explicit per… | S22, S18, S04 | 17 | MERGED (code+tests) | additionally required |
| **D-50** | IMPLEMENTATION | Empty `allowedClinicIds` = NO ACCESS; missing scope fails closed; all-branch access needs explicit authorized scope;… | S22, S16, S18, S12, S26 | 17 | MERGED (code+tests) | additionally required |
| **D-51** | IMPLEMENTATION | Export-type and field-level authorization, expiring download links, watermarking where appropriate, audit logging, sc… | S22, S12, S15, S16 | 7 | MERGED (code+tests) | additionally required |
| **D-52** | TEST_ONLY | Privileged MFA enrollment/verification with isolated synthetic administrator TEST accounts; preserve authorized admin… | S22, S18, S16, S21 | 10 | MERGED (fixes) + hosted TEST | required (hosted TEST) |
| **D-53** | IMPLEMENTATION | Additional roles may grant explicitly approved capabilities through the authoritative authorization matrix; sensitive… | S22, S16, S18, S19, S23 | 9 | MERGED (code+tests) | additionally required |
| **D-54** | IMPLEMENTATION | Bounded offline access, session-level revocation, revalidation on reconnect, cancellation of unauthorized pending act… | S22, S06, S10, S05, S11, S27, S04 | 17 | MERGED (code+tests) | additionally required |
| **D-55** | IMPLEMENTATION | Link revocation, watermarking where appropriate, per-download auditing; document that previously downloaded copies ca… | S22, S16, S28, S12 | 7 | MERGED (code+tests) | additionally required |
| **D-56** | POLICY_DIRECTION | Configurable discount approval thresholds (initial planning defaults): Sales Rep 5%, Sales Manager 10%, Commercial Di… | S23, S05, S15, S24 | 8 | MERGED (docs only) | n/a |
| **D-57** | PLANNING_ONLY | 75% gross margin internal planning objective; calculate break-even and actual contribution margin per product/segment… | S23, S31, S20 | 27 | MERGED (docs only) | n/a |
| **D-58** | POLICY_DIRECTION | Hybrid subscription pricing: base organization subscription + configurable included capacity + optional incremental e… | S23, S14 | 16 | MERGED (docs only) | n/a |
| **D-59** | IMPLEMENTATION | Centralized versioned pricing catalogue; research current Egypt competitors; model the 20% price advantage against ch… | S23, S14 | 38 | MERGED (docs only) | additionally required |
| **D-60** | IMPLEMENTATION | Add-ons, usage metering, bundles, entitlement enforcement, overage billing; configurable TEST prices and simulated co… | S23, S14 | 23 | MERGED (code+tests) | additionally required |
| **D-61** | IMPLEMENTATION | Fair unused-value credit on eligible downgrades: transparent prorated calculations and auditable subscription credit… | S14, S23, S15 | 11 | MERGED (code+tests) | additionally required |
| **D-62** | IMPLEMENTATION | Configurable payment-processing fees, commission rules and tax configuration; direct provider-generated bookings defa… | S12, S23, S14, S15 | 16 | MERGED (code+tests) | additionally required |
| **D-63** | POLICY_DIRECTION | 90-day standard initial free trial; temporary pause/restoration under configurable policy; founding offer 25% monthly… | S23, S14, S24, S30, S31 | 20 | MERGED (docs only) | n/a |
| **D-64** | POLICY_DIRECTION | Primary acquisition/customer entity is the Provider Organization; identify the authoritative organization system of r… | S26, S24, S18 | 11 | MERGED (docs only) | n/a |
| **D-65** | POLICY_DIRECTION | Versioned active usage per vertical (Clinic completed clinical encounter; Dental completed treatment/procedure; Pharm… | S24, S31, S05, S06, S07, S08, S09, S10 | 48 | MERGED (docs only) | n/a |
| **D-66** | TEST_ONLY | Passport activity integration using synthetic AWS TEST data only; no real patient activity without separate authoriza… | S16, S11, S28, S12, S17 | 35 | MERGED (fixes) + hosted TEST | required (hosted TEST) |
| **D-67** | IMPLEMENTATION | Applicants get clear actionable rejection reason, missing requirements, resubmission capability, appeal path; do not… | S24, S18, S25 | 23 | MERGED (code+tests) | additionally required |
| **D-68** | IMPLEMENTATION | One canonical provider-facing support case system of record; integrate Clinic, Marketplace and Control Center support… | S25, S18 | 44 | MERGED (code+tests) | additionally required |
| **D-69** | IMPLEMENTATION | Explicit opt-in diagnostics with declared scope, redaction, expiration, minimum necessary collection. | S25, S22, S06 | 17 | MERGED (code+tests) | additionally required |
| **D-70** | PLANNING_ONLY | Support SLA policy prepared and tested (internal pilot objectives: critical 15-min ack; high 2h; normal 1 business da… | S25, S31, S18 | 11 | MERGED (docs only) | n/a |
| **D-71** | IMPLEMENTATION | One canonical versioned customer-health definition combining adoption, successful usage, retention, billing health, s… | S25, S24, S31, S28 | 52 | MERGED (code+tests) | additionally required |
| **D-72** | IMPLEMENTATION | Centralized root-cause taxonomy and linking recurring support issues to product defects. | S25, S26, S18, S31, S02 | 12 | MERGED (code+tests) | additionally required |
| **D-73** | IMPLEMENTATION | Support workload, staffing, seasonality and deflection modelling; measure reopen rate, resolution quality, customer s… | S25, S31, S24, S32, S30, S02 | 14 | MERGED (code+tests) | additionally required |
| **D-74** | POLICY_DIRECTION | Structured stop/defer register as governance mechanism; evaluate all 13 identified items individually; NOT blanket ap… | S29, S32, S26, S02 | 17 | MERGED (docs only) | n/a |
| **D-75** | POLICY_DIRECTION | Reopen deferred capabilities on evidenced customer demand, safety, cost, regulatory obligation or measurable operatio… | S29, S32, S02, S30 | 11 | MERGED (docs only) | n/a |
| **D-76** | IMPLEMENTATION | Simplification checks covering critical tasks, accessible alternatives, contractual entitlements; prefer progressive… | S29, S04, S03, S23, S18 | 26 | MERGED (code+tests) | additionally required |
| **D-77** | PLANNING_ONLY | S30 planning cohort of 28 providers: 10 Clinics, 5 Dental, 5 Pharmacies, 3 Laboratories, 2 Radiology, 3 Nursing; reco… | S30, S32 | 28 | MERGED (docs only) | n/a |
| **D-78** | PLANNING_ONLY | Real enrollment and live healthcare operations NOT authorized through this directive; prepare workflows with syntheti… | S30, S27, S31, S32 | 31 | MERGED (docs only) | synthetic only |
| **D-79** | PLANNING_ONLY | 90-day validation programme: days 1–14 onboarding/migration/training; 15–30 usability/operational activation; 31–60 r… | S30, S32, S31, S27 | 92 | MERGED (docs only) | n/a |
| **D-80** | IMPLEMENTATION | Measure maturity from each organization's actual activation date; late participants get complete observation windows;… | S30, S24, S31, S32 | 15 | MERGED (code+tests) | additionally required |
| **D-81** | TEST_ONLY | Design and synthetic verification of willingness-to-pay measurements and pricing experiments; real customer experimen… | S23, S30, S24, S31 | 26 | MERGED (fixes) + hosted TEST | required (hosted TEST) |
| **D-82** | POLICY_DIRECTION | Primary initial commercial launch segment: small and medium-sized private outpatient clinics in Egypt; secondary segm… | S01, S03, S32, S23, S24, S28 | 32 | MERGED (docs only) | n/a |
| **D-83** | IMPLEMENTATION | Short versioned strategic hypothesis register with evidence, accountable owner, measurement period, explicit stop/con… | S32, S02, S23, S24, S28, S30, S31 | 81 | MERGED (docs only) | n/a |
| **D-85** | IMPLEMENTATION | Single authoritative founder decision register; reconcile the 21 previously unresolved founder items against this dir… | S32, S29 | 38 | MERGED (docs only) | n/a |
| **D-86** | IMPLEMENTATION | Mutually exclusive capability verdict register: KEEP / SIMPLIFY / FIX / TEST / DEFER / RETIRE_WITH_REASON; no removal… | S32, S29, S26, S01, S31 | 31 | MERGED (docs only) | n/a |
| **D-87** | IMPLEMENTATION | Prioritized top-ten residual risk register: severity, customer impact, frequency, mitigation, evidence, ownership. | S32, S02, S31 | 46 | MERGED (docs only) | n/a |
| **D-88** | IMPLEMENTATION | Laboratory clinical-policy and interface approval register; prepare reference ranges, clinical policies, integration… | S08 | 27 | MERGED (code+tests) | additionally required |
| **D-89** | IMPLEMENTATION | Kiorly Pay Gate D decision register: complete technical implementation and sandbox qualification wherever possible; r… | S14, S23, S12, S15, S27, S22 | 81 | MERGED (code+tests) | additionally required |

## 6. Decision-by-decision backlog

### 6.1 APPROVED_IMPLEMENTATION (33)

#### D-15 — APPROVED_IMPLEMENTATION

- **Directive scope:** Data-use matrix: implement M1–M16 (purpose limitation, consent, minimisation, retention, access restrictions, auditability, role classes); prepare DPO/legal records; no fabricated legal approval; real-data activation behind external gates.
- **Affected closure32 sections:** S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST; S16 PASSPORT, IDENTITY AND CONSENT; S22 SECURITY, PRIVACY AND RECOVERY; S28 DEFENSIBLE CONNECTED CARE
- **Candidate NOT_STARTED rows (36):** `S12-R001`, `S12-R002`, `S12-R003`, `S12-R004`, `S12-R005`, `S12-R006`, `S12-R007`, `S12-R008`, `S12-R009`, `S12-R010`, `S12-R020`, `S12-R021`, `S12-R024`, `S12-R025`, `S12-R027`, `S12-R029`, `S12-R030`, `S16-R001`, `S16-R012`, `S16-R013`, `S16-R014`, `S16-R018`, `S16-R019`, `S16-R025`, `S16-R027`, `S16-R039`, `S16-R040`, `S16-R042`, `S22-R020`, `S22-R021`, `S22-R022`, `S22-R023`, `S22-R025`, `S28-R018`, `S28-R028`, `S28-R040`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S16-R022`, `S16-R023`, `S16-R024`, `S22-R026`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/api/src/consent/**`, `apps/api/src/passport*/**`, `apps/api/src/support/**`, `apps/api/src/clinical/**`; mshall/kiorly-marketplace `apps/api/src/**` (growth, campaigns, analytics data boundaries); mshall/kiorly-workspace `platform/engines/**`, `_docs/security/**`, `_docs/closure-32/deliverables/S12_DATA_USE_MATRIX_2026-12-17.md` (additive addendum)
- **Next implementation tasks:**
  1. Version the M1–M16 data-use matrix as an enforceable policy (data category × source × purpose × role class × lawful authorization/consent × recipient × retention × withdrawal × audit) and publish it as an addendum reachable from workspace docs (S12-R001, S12-R002).
  2. Implement purpose-bound checks on API/logic paths used by analytics, campaigns, referrals, support and exports: deny or redact access outside allowed purpose/recipient/retention/withdrawal state and write an audit event; default-deny when purpose is missing (S12-R002, R003–R010, R020, R021, R024, R025, R027, S22-R021, R025).
  3. Implement retention and legal-hold policy per record class with tests that purge synthetic records at expiry and refuse deletion of held records; enforce minimisation/redaction for support and diagnostics views (S22-R020, R022, R023; S28-R028).
  4. Create the DPO/legal records register (open questions, evidence slots, approver roles) with status PENDING — no fabricated legal approval; real-data activation remains gated (external).
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests); matrix addendum alone is documentation-only MERGED with `testIds: []`
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED for claims that purpose/consent/retention are enforced on deployed TEST (synthetic seeded accesses outside allowed state must be denied/redacted and audited); not required for the matrix publication alone
- **External-approval / production gate:** DPO/legal approval required before any real-data activation; do not fabricate legal sign-off; no real customer/patient data in dev tests.

#### D-20 — APPROVED_IMPLEMENTATION

- **Directive scope:** Commission terms: every commission charge/contractual claim keeps an immutable applicable terms version and fee calculation snapshot; preserve historical calculations.
- **Affected closure32 sections:** S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST; S15 FINANCE THAT OWNERS CAN USE; S14 KIORLY PAY, SUBSCRIPTIONS AND TOP-UP; S23 PRICING, PACKAGES AND UNIT ECONOMICS
- **Candidate NOT_STARTED rows (10):** `S12-R017`, `S12-R018`, `S12-R019`, `S15-R056`, `S15-R064`, `S15-R028`, `S15-R051`, `S14-R018`, `S23-R027`, `S23-R028`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S11-R014`, `S14-R019`, `S14-R021`
- **Candidate repo/area:** mshall/kiorly-marketplace `apps/api/src/**` (commission/fee calculation, bookings, agreements); mshall/kiorly-workspace `kiorly-commerce-kernel/**` (fee/commission rule + tests); mshall/kiorly-clinic `apps/api/src/billing/**`, `apps/api/src/invoices/**` (where marketplace commission posts to ledger)
- **Next implementation tasks:**
  1. Add immutable, versioned applicable-terms records and a per-charge FeeCalculationSnapshot (rule version, basis points/fixed amount, base amount, caps, computed fee, currency, source booking/agreement, calculated timestamp); additive migration only, rollback-safe (S12-R017, R018).
  2. Enforce snapshot write in the commission calculation path; re-reads and reports use the persisted snapshot so a later terms change never alters historical calculations; tests assert old charge values unchanged after terms update (S15-R064, S14-R018).
  3. Record agreement/acquisition origin on every commission-bearing booking and default direct provider-generated bookings to zero marketplace acquisition commission without an explicit contract (S12-R019; mirrors D-62).
  4. Add audit read-back of commission terms/snapshots and a test that posted history cannot be edited (S15-R056); backfill only synthetic/fixture data — never rewrite live/historical rows.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED for tests that prove persistence/migration and historical calculation integrity on deployed AWS TEST with synthetic data
- **External-approval / production gate:** No production contract/fee changes; no real commission collection without approvals; posted-history immutability is hard.

#### D-34 — APPROVED_IMPLEMENTATION

- **Directive scope:** Register all 24 identified unregistered flags and discover any additional ones; assign ownership, purpose, classification, lifecycle, default, dependencies, cleanup; do not silently delete active functionality.
- **Affected closure32 sections:** S19 FEATURE FLAGS AND SAFETY; S26 ENGINEERING GOVERNANCE FOR MULTIPLE AGENTS
- **Candidate NOT_STARTED rows (22):** `S19-R001`, `S19-R006`, `S19-R007`, `S19-R008`, `S19-R009`, `S19-R010`, `S19-R011`, `S19-R012`, `S19-R013`, `S19-R014`, `S19-R017`, `S19-R020`, `S19-R022`, `S26-R001`, `S26-R002`, `S26-R009`, `S26-R021`, `S26-R022`, `S26-R026`, `S26-R027`, `S26-R028`, `S26-R029`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S19-R023`, `S19-R024`, `S19-R034`
- **Candidate repo/area:** mshall/kiorly-workspace `platform/engines/flag-gate.ts`, `platform/test/e06-flag-gate.test.ts`, flag catalogue/registry sources; mshall/kiorly-marketplace `apps/api/src/control-plane/**` (flag definitions, control plane); mshall/kiorly-clinic `apps/api/src/feature-flags/**` (ff02 resolution, flag definitions)
- **Next implementation tasks:**
  1. Run a full flag discovery across code/config/registry and reconcile against the 163-raw/54-on inventory and the 24 unregistered flags; produce one deduplicated register with owner, purpose, classification, lifecycle state, default, expiry, dependencies, override precedence, kill switch, exposure, telemetry and cleanup date (S19-R001, R006–R014).
  2. Register the 24 unregistered flags plus any additional discovered flags; assign an accountable owner to each; record disposition (keep / deprecate-with-plan / cleanup) — never silently delete active functionality (S19-R020, R020; S26-R027–R029).
  3. Add a CI guard that fails on unregistered, ownerless or stale flag definitions and on flag inventory drift (S19-R001, R006, R014; S26-R001, R002, R021, R022, R026).
  4. Add registry tests: every discovered flag has the required metadata; explicit override persists across reads/restarts (S19-R017); an unclassified high-impact flag resolves OFF/deny on every channel (S19-R022).
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for runtime registry parity/evaluated values on deployed TEST; not required for the registry/doc+unit-test portion
- **External-approval / production gate:** Do not delete or retire active functionality without D-74/D-86 verdict and authorization; never weaken flag/MFA gates; enabling MFA-gated or LAUNCH_LOCKED flags needs the founder gate.

#### D-37 — APPROVED_IMPLEMENTATION

- **Directive scope:** Feature flag scope: hierarchical availability Global → Environment → Market → Product → Plan → Organization → Branch → Role → User; deterministic inheritance/overrides; never bypass authorization, clinical safeguards or commercial entitlements.
- **Affected closure32 sections:** S19 FEATURE FLAGS AND SAFETY; S21 REGIONAL PORTABILITY; S22 SECURITY, PRIVACY AND RECOVERY; S23 PRICING, PACKAGES AND UNIT ECONOMICS; S18 CONTROL CENTER AS OPERATIONS WORKSPACE
- **Candidate NOT_STARTED rows (27):** `S19-R002`, `S19-R003`, `S19-R004`, `S19-R005`, `S19-R010`, `S19-R017`, `S19-R022`, `S19-R026`, `S19-R027`, `S19-R028`, `S19-R029`, `S19-R030`, `S19-R032`, `S19-R033`, `S19-R037`, `S21-R017`, `S21-R018`, `S22-R011`, `S23-R014`, `S23-R015`, `S18-R040`, `S18-R041`, `S18-R042`, `S18-R043`, `S18-R044`, `S18-R045`, `S18-R046`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S19-R025`, `S19-R031`, `S19-R035`, `S19-R036`, `S22-R026`
- **Candidate repo/area:** mshall/kiorly-workspace `platform/engines/flag-gate.ts`, `platform/test/e06-flag-gate.test.ts`; mshall/kiorly-marketplace `apps/api/src/control-plane/**` (flag definitions/resolution, sensitive configuration review); mshall/kiorly-clinic `apps/api/src/feature-flags/ff02-resolution*`, `apps/api/src/entitlements/**`
- **Next implementation tasks:**
  1. Extend the flag evaluator/data model to the full hierarchy Global → Environment → Market → Product → Plan → Organization → Branch → Role → User with explicit deterministic override precedence and inheritance rules; missing/ambiguous scope fails closed and unclassified high-impact capabilities evaluate OFF/deny everywhere (S19-R002–R005, R010, R017, R022, R026–R028, R037).
  2. Implement and test precedence/inheritance edge cases: region/tenant/user precedence, stale cache, propagation, dependency outage fallback, rollback and cyclic dependencies (S19-R029, R030, R032, R033; extend merged R025/R031).
  3. Enforce that a flag result can only narrow, never grant: ON cannot bypass authorization, clinical safeguards or commercial entitlements; add integration tests at role/plan/org/branch boundaries (S19-R037; S22-R011; S23-R014, R015; S21-R018).
  4. Document the precedence table and migration path for existing flags; for sensitive configuration changes expose old/new, effective date, affected institutions, validation, approval and reversal plan (S18-R040–R046); no production flag change without gate.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for runtime evaluated values across scopes on deployed AWS TEST (synthetic org/branch/user); not required for unit-level evaluator tests alone
- **External-approval / production gate:** No production flag changes; MFA-gated/LAUNCH_LOCKED flags require founder gate; never bypass authorization/clinical safeguards/entitlements; cross-market protected-record failover prohibited.

#### D-44 — APPROVED_IMPLEMENTATION

- **Directive scope:** Security: least privilege, explicit authorization, default-deny.
- **Affected closure32 sections:** S22 SECURITY, PRIVACY AND RECOVERY; S16 PASSPORT, IDENTITY AND CONSENT; S18 CONTROL CENTER AS OPERATIONS WORKSPACE; S19 FEATURE FLAGS AND SAFETY; S26 ENGINEERING GOVERNANCE FOR MULTIPLE AGENTS
- **Candidate NOT_STARTED rows (16):** `S22-R011`, `S22-R029`, `S22-R030`, `S22-R031`, `S22-R032`, `S22-R033`, `S22-R018`, `S22-R021`, `S16-R001`, `S16-R025`, `S16-R039`, `S18-R002`, `S18-R003`, `S19-R022`, `S26-R001`, `S26-R002`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S22-R012`, `S19-R025`, `S19-R035`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/api/src/auth/**`, `apps/api/src/authz/**` (new policy/guard), `apps/api/src/common/**`; mshall/kiorly-marketplace `apps/api/src/**` (guards/authorization); mshall/kiorly-workspace `_docs/security/**`, `e2e/test/**`
- **Next implementation tasks:**
  1. Inventory every authorization decision point (guards, interceptors, policies, scope helpers) across clinic/marketplace API; produce a route → permission/role matrix with explicit grant or deny; unknown/missing policy must deny (S22-R011, S18-R003).
  2. Implement/extend a default-deny policy guard so every protected route requires an explicit permission grant; add synthetic allowed/denied cases exercised only through normal interfaces and integration tests (S22-R029–R031).
  3. Apply least privilege to service accounts/internal endpoints and privileged actions; record audit events for denials and privileged operations (S22-R018, R021; S16-R025).
  4. Add a CI guard that fails when a route lacks an explicit authorization classification/owner; no offensive testing and no real customer access (S22-R032, R033).
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for deployed denial probes on AWS TEST (synthetic accounts); not required for unit/integration tests alone
- **External-approval / production gate:** No production changes; synthetic accounts/data only; no real customer access; never weaken MFA, naming or flag gates.

#### D-45 — APPROVED_IMPLEMENTATION

- **Directive scope:** Review and adjudicate all 660 Clinic route-to-role operations; clinical access needs legitimate care relationship, assignment, purpose, scope; no blanket record access for nurses/doctors.
- **Affected closure32 sections:** S22 SECURITY, PRIVACY AND RECOVERY; S16 PASSPORT, IDENTITY AND CONSENT; S18 CONTROL CENTER AS OPERATIONS WORKSPACE; S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST
- **Candidate NOT_STARTED rows (12):** `S22-R011`, `S22-R029`, `S22-R030`, `S16-R001`, `S16-R025`, `S16-R027`, `S16-R037`, `S18-R003`, `S18-R077`, `S18-R078`, `S18-R079`, `S12-R020`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S22-R013`, `S22-R014`, `S22-R024`, `S22-R028`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/api/src/authz/**` (authoritative matrix), `apps/api/src/clinical/**`, `apps/api/src/records/**`; mshall/kiorly-clinic `_docs/security/CLINIC_ROUTE_ROLE_ADJUDICATION_2026-12-19.md` (new register); mshall/kiorly-workspace `_docs/closure-32/deliverables/S22_PERMISSION_MATRIX_2026-12-17.md` (additive addendum)
- **Next implementation tasks:**
  1. Generate the complete 660 Clinic route-to-role operation inventory; adjudicate each operation ALLOW (with required relationship + assignment + purpose + scope) / DENY / NEEDS_POLICY in a dated register with owner and clinical-owner sign-off columns (never fabricate sign-off).
  2. Encode adjudicated decisions into the authoritative authorization matrix; remove blanket record access for nurses/doctors; clinical reads require a legitimate care relationship, assignment, purpose and record scope.
  3. Add allowed/denied tests for representative roles and operations (assigned vs unassigned clinician, nurse, support, cross-branch, cross-provider) through normal interfaces and integration tests (S22-R029–R031).
  4. Track every NEEDS_POLICY item as OPEN; mark a row MERGED only when code + recorded tests prove the operation is allowed or denied as adjudicated.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for deployed denial probes on AWS TEST with synthetic roles/patients; not required for the adjudication register alone
- **External-approval / production gate:** Open clinical-policy questions need qualified clinical-owner adjudication (not fabricated); synthetic data only; no production.

#### D-46 — APPROVED_IMPLEMENTATION

- **Directive scope:** Branch-level and organization-level boundaries for clinical roles; explicit authorized cross-branch assignments and audited emergency access.
- **Affected closure32 sections:** S22 SECURITY, PRIVACY AND RECOVERY; S16 PASSPORT, IDENTITY AND CONSENT; S18 CONTROL CENTER AS OPERATIONS WORKSPACE; S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST
- **Candidate NOT_STARTED rows (13):** `S22-R011`, `S22-R029`, `S22-R030`, `S16-R025`, `S16-R027`, `S16-R037`, `S12-R020`, `S12-R029`, `S12-R030`, `S18-R003`, `S18-R077`, `S18-R078`, `S18-R079`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S22-R013`, `S22-R015`, `S22-R016`, `S22-R017`, `S22-R024`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/api/src/authz/**` (scope resolution), `apps/api/src/branches/**`, `apps/api/src/clinical/**`; mshall/kiorly-clinic `apps/web/src/**` (branch context), `mshall/kiorly-workspace` `e2e/test/**`; mshall/kiorly-marketplace `apps/api/src/**` (organization boundary for shared records)
- **Next implementation tasks:**
  1. Enforce branch + organization boundaries on every clinical record query: scope derived from the authenticated session (server-side), never from client-supplied ids; missing branch context fails closed (S22-R011, R029, R030).
  2. Implement explicit, time-limited, approved cross-branch assignments with audit; tests prove authorized cross-branch access works and unauthorized same-org cross-branch access is denied (S12-R020, S16-R025).
  3. Implement audited emergency access: justification, time limit, approver and audit trail; tests prove it is logged, non-persistent and cannot be used silently (S16-R027; S18-R077–R079).
  4. Add boundary tests for exports and access history after branch/tenant/role change: no exposure of another organization's records (S12-R029, R030; S18-R078, R079).
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for deployed denial probes on AWS TEST (branch/tenant switch scenarios); not required for unit/integration tests alone
- **External-approval / production gate:** Emergency access and cross-branch policy require security/clinical owner approval; synthetic data only; no production.

#### D-47 — APPROVED_IMPLEMENTATION

- **Directive scope:** Record-type, role and purpose-based access; cross-provider sharing requires patient authorization, scoped records, expiry, revocation.
- **Affected closure32 sections:** S16 PASSPORT, IDENTITY AND CONSENT; S28 DEFENSIBLE CONNECTED CARE; S22 SECURITY, PRIVACY AND RECOVERY; S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST
- **Candidate NOT_STARTED rows (17):** `S16-R001`, `S16-R025`, `S16-R027`, `S16-R037`, `S16-R039`, `S16-R040`, `S16-R042`, `S28-R018`, `S28-R028`, `S28-R032`, `S28-R040`, `S22-R025`, `S12-R020`, `S12-R021`, `S12-R028`, `S12-R029`, `S12-R030`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S16-R022`, `S16-R023`, `S16-R024`, `S16-R038`, `S28-R017`, `S28-R031`, `S28-R036`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/api/src/clinical/**`, `apps/api/src/consent/**`, `apps/api/src/passport*/**`; mshall/kiorly-marketplace `apps/api/src/passport-care/**`, `apps/api/src/passport-v2-*/**`; mshall/kiorly-dental / `kiorly-lab` / `kiorly-radiology` sharing endpoints where record-type specific
- **Next implementation tasks:**
  1. Define and enforce the access tuple (recordType × role × purpose × patientAuthorization) on clinical record read/write; deny without relationship + purpose + scope (S16-R001, R025).
  2. Implement/verify cross-provider sharing grants: patient authorization, scoped record subset, expiry and revocation, with an audit event per access; tests prove expired requests fail and withdrawal stops future disclosure (S28-R018, R032, R040).
  3. Enforce that referral/sharing exports carry no unrelated records (S28-R028); verify search, images and downstream services respect record-type/purpose scope (S16-R039, R040, R042).
  4. Expose access history to authorized parties; test no cross-organization leakage and no blanket access from a common identity (S16-R025; S12-R030, R020, R021).
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for deployed synthetic cross-provider consent/revocation checks on AWS TEST; not required for unit/integration tests alone
- **External-approval / production gate:** Clinical policy sign-off for open purpose/record-type rules; patient data synthetic only; no real patient records; no production.

#### D-48 — APPROVED_IMPLEMENTATION

- **Directive scope:** Support staff minimum operational info by default; mask sensitive healthcare/identity information; exceptional access justified, time-limited, authorized, audited.
- **Affected closure32 sections:** S22 SECURITY, PRIVACY AND RECOVERY; S18 CONTROL CENTER AS OPERATIONS WORKSPACE; S25 SCALABLE SUPPORT; S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST
- **Candidate NOT_STARTED rows (16):** `S22-R011`, `S22-R020`, `S22-R021`, `S18-R037`, `S18-R038`, `S18-R039`, `S25-R015`, `S25-R016`, `S25-R017`, `S25-R018`, `S25-R019`, `S25-R020`, `S25-R021`, `S25-R022`, `S25-R023`, `S12-R024`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S22-R015`, `S22-R016`, `S22-R017`, `S22-R028`, `S12-R023`, `S18-R029`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/api/src/support/**` (support-access session, masked chart), `apps/api/src/diagnostics/**`; mshall/kiorly-marketplace `apps/api/src/ops/**` (Control Center support/search); mshall/kiorly-workspace `_docs/security/**`
- **Next implementation tasks:**
  1. Inventory support-facing endpoints/UI fields and define minimum operational information by role/case type; implement server-side masked projections by default (names, MRN, phone, nationalId, DOB, email, address, clinical notes) — never UI-only masking (S22-R020, R028 extension).
  2. Extend exceptional access beyond the single patient-chart endpoint: justification/reason, time limit, owner approval, audit record; verify PA-04 semantics hold across the full support console (S22-R015–R017 extension).
  3. Add tests: default support views never return raw sensitive identifiers; no access without approved unexpired session; reason/expiry/approval audited; search suggestions, counts and previews never leak across tenants (S18-R037–R039; S12-R024).
  4. Bind diagnostics/attachments to explicit opt-in, declared scope, redaction and expiry (S25-R015–R023; D-69 overlap); record residual limits honestly.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for deployed support-console masking probes on AWS TEST; not required for unit/integration tests alone
- **External-approval / production gate:** Support access policy needs security/privacy owner approval; synthetic tenants only; no real customers; no production.

#### D-49 — APPROVED_IMPLEMENTATION

- **Directive scope:** Navigation visibility and backend authorization are separate; hiding a tab is not enforcement; implement explicit permission overrides.
- **Affected closure32 sections:** S22 SECURITY, PRIVACY AND RECOVERY; S18 CONTROL CENTER AS OPERATIONS WORKSPACE; S04 UX THAT SURVIVES A BUSY SHIFT
- **Candidate NOT_STARTED rows (17):** `S22-R011`, `S22-R029`, `S22-R030`, `S18-R002`, `S18-R003`, `S18-R074`, `S18-R075`, `S18-R076`, `S18-R077`, `S18-R078`, `S18-R079`, `S04-R047`, `S04-R048`, `S04-R049`, `S04-R050`, `S04-R051`, `S04-R060`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S19-R035`, `S19-R036`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/web/src/**` (navigation, role guards, recents), `apps/api/src/authz/**`; mshall/kiorly-marketplace `apps/web/src/**` (web + ops), `apps/api/src/**`; other vertical web shells (`kiorly-dental`, `kiorly-pharmacy`, `kiorly-lab`, `kiorly-radiology`); mshall/kiorly-workspace `e2e/test/**`
- **Next implementation tasks:**
  1. Map every navigation entry to its backend permission; add a table/test proving that every hidden route/tab still returns 401/403/404 when called directly (deep-link, direct API, hostname tricks) — hiding a tab is never enforcement (S18-R003, R075–R079).
  2. Implement explicit permission overrides (additive grant/deny evaluated server-side) and surface them in navigation visibility; presentation presets and preferences never change privileges and never hide required warnings (S04-R047–R051).
  3. After role/branch/tenant change or help navigation, revalidate navigation, recents and permissions; tests for each transition (S04-R060; S18-R077–R079).
  4. Add e2e/integration tests for allowed and denied role journeys via normal interfaces (S22-R029, R030); record hosted TEST evidence.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for browser e2e on AWS TEST (role switch/deep-link denial); not required for unit/component tests alone
- **External-approval / production gate:** No production changes; permission-override governance by security owner; synthetic accounts only.

#### D-50 — APPROVED_IMPLEMENTATION

- **Directive scope:** Empty `allowedClinicIds` = NO ACCESS; missing scope fails closed; all-branch access needs explicit authorized scope; audit and migrate valid integrations before enforcing changed behaviour.
- **Affected closure32 sections:** S22 SECURITY, PRIVACY AND RECOVERY; S16 PASSPORT, IDENTITY AND CONSENT; S18 CONTROL CENTER AS OPERATIONS WORKSPACE; S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST; S26 ENGINEERING GOVERNANCE FOR MULTIPLE AGENTS
- **Candidate NOT_STARTED rows (17):** `S22-R011`, `S22-R029`, `S22-R030`, `S22-R034`, `S22-R037`, `S22-R038`, `S16-R001`, `S16-R025`, `S16-R037`, `S18-R003`, `S18-R077`, `S18-R078`, `S12-R020`, `S12-R024`, `S12-R029`, `S12-R030`, `S26-R029`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S22-R013`, `S22-R014`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/api/src/authz/**` / scope helper (`allowedClinicIds` resolution), `apps/api/src/common/**`; mshall/kiorly-clinic `apps/api/src/**` integration clients/service accounts (migration audit); mshall/kiorly-marketplace `apps/api/src/**` (org/branch scope helpers)
- **Next implementation tasks:**
  1. Locate every `allowedClinicIds`/branch-scope resolution and make empty = NO ACCESS and missing scope fail closed; explicit all-branch access requires an authorized scope grant; add unit tests for empty/missing/explicit-all/normal arrays (S22-R011, R029, R030).
  2. Audit existing integrations/service accounts/callers that rely on the old empty-array behaviour and migrate valid ones to explicit authorized scope with an audit record before enforcing (S26-R029 preserve compatibility).
  3. Verify the change propagates to search, reports, exports and downstream services: add boundary tests for empty/missing scope (S22-R037, R038; S12-R024, R029, R030; S18-R003, R077–R079).
  4. Migrate before enforce with rollback note; record hosted TEST evidence after enforcement on deployed TEST.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for deployed verification that empty/missing scope is denied on AWS TEST after integration migration; not required for unit tests alone
- **External-approval / production gate:** No production changes without migration + authorization; audit/migrate valid integrations first; do not break legitimate all-branch access without explicit grant.

#### D-51 — APPROVED_IMPLEMENTATION

- **Directive scope:** Export-type and field-level authorization, expiring download links, watermarking where appropriate, audit logging, scoped tokens.
- **Affected closure32 sections:** S22 SECURITY, PRIVACY AND RECOVERY; S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST; S15 FINANCE THAT OWNERS CAN USE; S16 PASSPORT, IDENTITY AND CONSENT
- **Candidate NOT_STARTED rows (7):** `S22-R025`, `S22-R036`, `S22-R021`, `S22-R020`, `S12-R029`, `S15-R052`, `S16-R040`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S16-R041`, `S18-R072`, `S22-R043`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/api/src/exports/**` (tenant/patient export, download tokens, revoke cleanup); mshall/kiorly-clinic `apps/api/src/reports/**` (export authorization/field filter); mshall/kiorly-marketplace `apps/api/src/**` (finance/report exports); mshall/kiorly-workspace `_docs/security/**`, `_docs/closure-32/deliverables/S22_EXPORT_CONTROL_MATRIX_2026-12-17.md`
- **Next implementation tasks:**
  1. Enforce the export-control matrix (E-01–E-19): export-type + field-level authorization per role/purpose/tenant; unknown export types/fields default-deny; tests show unauthorized role denied and permitted export audited (S22-R025; S12-R029).
  2. Bind download links/tokens to the user session, with short expiry, single-use/scoped resource and revocation on link revoke/logout; audit issue/download/deny events and prove revoked link fails immediately (S22-R036, R021).
  3. Add watermarking where appropriate for identifiable/exported copies and per-download audit; ensure exports carry no cross-tenant data and field exclusions apply server-side (S22-R020; S15-R052; S16-R040).
  4. Document exported-copy limits and compensating controls in an addendum; tests cover expiry, tampering/replay and cleanup of expired artifacts.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for deployed link expiry/revocation/field-filter probes on AWS TEST with synthetic exports; not required for unit/integration tests alone
- **External-approval / production gate:** Export policy needs privacy/DPO review for real data; synthetic exports only; no production exports or real patient data.

#### D-53 — APPROVED_IMPLEMENTATION

- **Directive scope:** Additional roles may grant explicitly approved capabilities through the authoritative authorization matrix; sensitive primary-role-only capabilities restricted unless explicit policy; separation of duties and explicit denials.
- **Affected closure32 sections:** S22 SECURITY, PRIVACY AND RECOVERY; S16 PASSPORT, IDENTITY AND CONSENT; S18 CONTROL CENTER AS OPERATIONS WORKSPACE; S19 FEATURE FLAGS AND SAFETY; S23 PRICING, PACKAGES AND UNIT ECONOMICS
- **Candidate NOT_STARTED rows (9):** `S22-R011`, `S22-R029`, `S22-R030`, `S16-R001`, `S18-R002`, `S18-R003`, `S19-R005`, `S19-R010`, `S23-R014`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S22-R024`, `S19-R035`, `S19-R036`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/api/src/authz/**` (authoritative matrix, SoD rules), `apps/api/src/users/**` (roles/grants); mshall/kiorly-marketplace `apps/api/src/**` (roles/permissions); mshall/kiorly-workspace `_docs/security/**`
- **Next implementation tasks:**
  1. Make the authoritative authorization matrix the single source for role→capability grants, additional-role capability grants, sensitive primary-role-only capabilities and explicit denials; publish a role/capability matrix addendum.
  2. Implement server-side evaluation with explicit-deny precedence and separation-of-duties rules (no self-approval where dual control is required); additional roles only receive explicitly approved capabilities.
  3. Add tests: approved capability grant to an additional role succeeds; sensitive primary-role-only capability denied unless explicit policy; explicit deny wins over allow; SoD conflict denied; decisions audited.
  4. Version the matrix with owner/review date; flag sensitive policy changes for security/clinical owner approval.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for deployed role/capability probes on AWS TEST; not required for unit/integration tests alone
- **External-approval / production gate:** Sensitive-capability policy changes need security/clinical owner approval; synthetic accounts only; no production role changes.

#### D-54 — APPROVED_IMPLEMENTATION

- **Directive scope:** Bounded offline access, session-level revocation, revalidation on reconnect, cancellation of unauthorized pending actions; stale offline permissions never authorize high-risk operations.
- **Affected closure32 sections:** S22 SECURITY, PRIVACY AND RECOVERY; S06 PHARMACY AND HARDWARE; S10 NURSING AND HOME CARE; S05 CLINIC OPERATIONS AND PRACTITIONER COMPENSATION; S11 MARKETPLACE LIQUIDITY, TRUST AND REPEAT USE; S27 ENTERPRISE QUALIFICATION; S04 UX THAT SURVIVES A BUSY SHIFT
- **Candidate NOT_STARTED rows (17):** `S22-R034`, `S22-R035`, `S22-R036`, `S22-R037`, `S22-R038`, `S22-R039`, `S22-R040`, `S22-R041`, `S06-R013`, `S06-R015`, `S10-R032`, `S10-R034`, `S10-R035`, `S05-R027`, `S11-R029`, `S27-R032`, `S04-R058`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S22-R013`, `S22-R014`, `S16-R026`, `S16-R038`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/web/src/lib/**` (phi-runtime-cache, auth-store, http), `apps/mobile/**` offline queue, `apps/api/src/mobile/**`; mshall/kiorly-marketplace `apps/mobile/**`, `apps/web/**`; mshall/kiorly-pharmacy `apps/**` (offline POS), `mshall/kiorly-clinic` `apps/api/src/home-visits/**` (offline field app); mshall/kiorly-workspace `e2e/test/**`, `_docs/security/**`
- **Next implementation tasks:**
  1. Define offline-allowed action classes per role with bounds (TTL, data scope) and an explicit high-risk deny list (payments, prescribing/signing, clinical finalisation, exports); stale offline permissions fail closed on reconnect and never authorise high-risk actions.
  2. Implement session-level revocation propagation: on revocation/401 purge caches/open-tab state and cancel or deny pending offline mutations before replay; server revalidates permissions and rejects unauthorized queued writes (S22-R034, R035, R040, R041).
  3. Add tests for revocation across open tabs, mobile sync, caches, links and notifications; reconnect revalidation; pending-write cancellation; duplicate sync idempotency (S22-R037–R041; S10-R034, R035; S06-R013, R015; S27-R032).
  4. Update `_docs/closure-32/deliverables/S22_OFFLINE_REVOCATION_LIMITS_2026-12-17.md` with an implementation addendum; keep documented residual limits (previously delivered notifications, already-downloaded copies) explicit.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for multi-device browser/mobile revocation e2e on AWS TEST with synthetic data; not required for unit/integration tests alone
- **External-approval / production gate:** No production; synthetic data only; document that previously downloaded copies cannot always be remotely revoked; no weaker offline authorization.

#### D-55 — APPROVED_IMPLEMENTATION

- **Directive scope:** Link revocation, watermarking where appropriate, per-download auditing; document that previously downloaded copies cannot always be remotely revoked.
- **Affected closure32 sections:** S22 SECURITY, PRIVACY AND RECOVERY; S16 PASSPORT, IDENTITY AND CONSENT; S28 DEFENSIBLE CONNECTED CARE; S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST
- **Candidate NOT_STARTED rows (7):** `S22-R036`, `S22-R040`, `S22-R025`, `S22-R021`, `S16-R040`, `S28-R040`, `S12-R029`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S16-R041`, `S22-R043`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/api/src/exports/**`, `apps/api/src/telehealth/**` / registration / invitation link handlers; mshall/kiorly-marketplace `apps/api/src/**` (referral/share/download links); mshall/kiorly-workspace `_docs/security/**`, `_docs/closure-32/deliverables/S22_EXPORTED_COPY_LIMITS_2026-12-17.md`
- **Next implementation tasks:**
  1. Extend revocation to all link types (share, referral, telehealth, registration/invitation, download/export, ORG tokens): make download tokens session/user-bound so user/session revocation invalidates links; build a common link-revocation matrix (S22-R036 residual).
  2. Add per-download auditing (who, when, which link/artifact/version, redacted IP/actor) and watermarking where appropriate on synthetic artifacts; tests assert the audit row and watermark exist (S22-R021, R025).
  3. Verify revoked links/thumbnails fail immediately after revocation and after open-tab/reload attempts; no cross-tenant access (S22-R040; S28-R040).
  4. Document in an addendum that previously downloaded copies cannot always be remotely revoked, with compensating controls; no over-claim of revocability.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for deployed link/thumbnail revocation probes on AWS TEST; not required for unit/integration tests alone
- **External-approval / production gate:** Synthetic data only; legal/DPO review of watermarking/export policy for real data; no production exports or real patient records.

#### D-59 — APPROVED_IMPLEMENTATION

- **Directive scope:** Centralized versioned pricing catalogue; research current Egypt competitors; model the 20% price advantage against cheapest comparable viable offering with cost/feature/margin analysis; no unsupported published prices; propose amounts and identify conflicts.
- **Affected closure32 sections:** S23 PRICING, PACKAGES AND UNIT ECONOMICS; S14 KIORLY PAY, SUBSCRIPTIONS AND TOP-UP
- **Candidate NOT_STARTED rows (38):** `S23-R038`, `S23-R039`, `S23-R040`, `S23-R041`, `S23-R042`, `S23-R043`, `S23-R044`, `S23-R045`, `S23-R046`, `S23-R047`, `S23-R048`, `S23-R049`, `S23-R050`, `S23-R051`, `S23-R052`, `S23-R053`, `S23-R054`, `S23-R055`, `S23-R056`, `S23-R057`, `S23-R058`, `S23-R059`, `S23-R060`, `S23-R061`, `S23-R062`, `S23-R063`, `S23-R064`, `S23-R065`, `S23-R066`, `S23-R067`, `S23-R068`, `S23-R069`, `S23-R071`, `S23-R072`, `S23-R074`, `S23-R027`, `S23-R028`, `S14-R049`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S23-R025`, `S23-R026`, `S23-R070`
- **Candidate repo/area:** mshall/kiorly-workspace `kiorly-commerce-kernel/**` (price book/catalogue), `_docs/rev23/KX-13_Financial_Model_Unit_Economics.md`, `_docs/rev23/KX-14_GTM_Marketing_Plan.md`; mshall/kiorly-marketplace `apps/api/src/**` (site-plans/pricing, offers); mshall/kiorly-clinic `apps/api/src/entitlements/**`, billing
- **Next implementation tasks:**
  1. Implement a centralized, versioned pricing catalogue (price book) as the single source for plan/add-on/usage prices with effective dates, version history and audit/rollback read-back; surfaces read effective price from the catalogue — no hardcoded prices (extend S23-R025–R028).
  2. Model the Egypt competitor comparison with stated criteria; label unknown where permitted evidence is unavailable; treat 20%-below-cheapest-comparable-viable-offering as a scenario only — never an automatic commercial instruction or published price (S23-R038–R041).
  3. Add model lines, editable cohort scenarios and hypotheses (30 new providers/month, three free months, pause, 25% monthly / 40% annual discount, expiry, refunds, negative-economics flag) as labelled MODELED inputs; tests for deterministic calculations (S23-R042–R055, R071–R074).
  4. Propose amounts and identify conflicts in a founder approval register; no production price changes or unsupported published prices without explicit approval.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests) for the catalogue; competitor/market model is documentation only at MERGED with `testIds: []`
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for catalogue persistence/effective-date read-back on deployed AWS TEST; not required for unit tests alone
- **External-approval / production gate:** Published amounts require founder approval; no unsupported prices or competitor claims; 20% advantage is a scenario only; no production repricing.

#### D-60 — APPROVED_IMPLEMENTATION

- **Directive scope:** Add-ons, usage metering, bundles, entitlement enforcement, overage billing; configurable TEST prices and simulated collection; real overage charges disabled until final pricing approval.
- **Affected closure32 sections:** S23 PRICING, PACKAGES AND UNIT ECONOMICS; S14 KIORLY PAY, SUBSCRIPTIONS AND TOP-UP
- **Candidate NOT_STARTED rows (23):** `S23-R007`, `S23-R008`, `S23-R009`, `S23-R010`, `S23-R011`, `S23-R012`, `S23-R013`, `S23-R014`, `S23-R015`, `S23-R071`, `S23-R072`, `S14-R047`, `S14-R048`, `S14-R049`, `S14-R051`, `S14-R053`, `S14-R054`, `S14-R055`, `S14-R057`, `S14-R058`, `S14-R060`, `S14-R061`, `S14-R062`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S23-R016`, `S23-R017`, `S23-R019`, `S23-R020`, `S23-R021`, `S23-R022`, `S14-R050`, `S14-R052`, `S14-R019`, `S14-R029`
- **Candidate repo/area:** mshall/kiorly-workspace `kiorly-commerce-kernel/**` (entitlement/overage calculation); mshall/kiorly-marketplace `apps/api/src/**` (plans, add-ons, usage metering, simulated collection); mshall/kiorly-clinic `apps/api/src/entitlements/**`, `apps/api/src/billing/**`
- **Next implementation tasks:**
  1. Implement add-ons, bundles and usage metering (billable unit, quantity, window, source) with idempotent dedupe; enforce entitlements server-side on every gated capability — deny without plan/add-on, no client-side-only gating (S23-R007–R015).
  2. Implement overage calculation and invoice lines against configurable TEST prices with simulated collection only; a hard guard/flag keeps real overage charges disabled until final founder pricing approval (S23-R015, R072; S14-R049).
  3. Boundary/unit tests: included capacity consumed → overage or block per plan; add-on composition deterministic; no double metering; overage disabled outside TEST; receipt/tax line minor-unit rounding (S23-R013–R015; S14-R049, R060, R061).
  4. Test the authorized subscription lifecycle around top-up/insufficient funds/grace/retry/pause/proration and no unauthorized tender fallback (S14-R051–R062); keep real collection disabled.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for configured TEST prices + simulated collection/entitlement enforcement on AWS TEST; not required for unit tests alone
- **External-approval / production gate:** Real overage charges disabled until final founder pricing approval; no real money movement/collection; TEST-simulated only.

#### D-61 — APPROVED_IMPLEMENTATION

- **Directive scope:** Fair unused-value credit on eligible downgrades: transparent prorated calculations and auditable subscription credit ledger; prevent double credits and unintended cash withdrawal.
- **Affected closure32 sections:** S14 KIORLY PAY, SUBSCRIPTIONS AND TOP-UP; S23 PRICING, PACKAGES AND UNIT ECONOMICS; S15 FINANCE THAT OWNERS CAN USE
- **Candidate NOT_STARTED rows (11):** `S14-R018`, `S14-R056`, `S14-R058`, `S14-R060`, `S23-R018`, `S23-R071`, `S23-R072`, `S15-R048`, `S15-R050`, `S15-R051`, `S15-R056`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S14-R050`, `S14-R019`, `S14-R021`, `S14-R022`, `S23-R017`, `S23-R020`, `S23-R021`
- **Candidate repo/area:** mshall/kiorly-workspace `kiorly-commerce-kernel/**` (credit ledger, proration); mshall/kiorly-marketplace `apps/api/src/**` (subscriptions/billing); mshall/kiorly-clinic `apps/api/src/billing/**`, `apps/api/src/subscriptions/**`
- **Next implementation tasks:**
  1. Implement an append-only subscription credit ledger (credit issuance, application, expiry, reversal) with source subscription/invoice/downgrade reference; credits apply only to future invoices — no cash-withdrawal path.
  2. Implement unused-value credit calculation for eligible downgrades prorated to minor units with an independent expected fixture; store and expose the transparent breakdown (S14-R056, R058; S23-R018, R071, R072).
  3. Prevent double credits via idempotency key + uniqueness on (subscription, credit event); tests for replay, concurrent downgrade, downgrade-then-upgrade and ineligible plan; audit read-back (S15-R048, R051, R056).
  4. Reconcile credit ledger with existing kernel business-balance tests and posted-history immutability; no edit of posted history; no cash refund/withdrawal without separate approval.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for ledger persistence/idempotency on deployed AWS TEST with synthetic subscriptions; not required for unit tests alone
- **External-approval / production gate:** Credit eligibility/proration policy requires financial approval; no cash withdrawal/refund; synthetic TEST only; no real money.

#### D-62 — APPROVED_IMPLEMENTATION

- **Directive scope:** Configurable payment-processing fees, commission rules and tax configuration; direct provider-generated bookings default to zero marketplace acquisition commission; no real commission collection, tax, custody or settlement without approvals.
- **Affected closure32 sections:** S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST; S23 PRICING, PACKAGES AND UNIT ECONOMICS; S14 KIORLY PAY, SUBSCRIPTIONS AND TOP-UP; S15 FINANCE THAT OWNERS CAN USE
- **Candidate NOT_STARTED rows (16):** `S12-R017`, `S12-R018`, `S12-R019`, `S23-R037`, `S23-R052`, `S14-R049`, `S14-R063`, `S14-R064`, `S14-R065`, `S14-R066`, `S14-R067`, `S15-R028`, `S15-R053`, `S15-R054`, `S15-R036`, `S15-R037`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S14-R019`, `S14-R020`, `S14-R021`, `S14-R024`, `S14-R025`, `S14-R026`, `S14-R038`, `S14-R039`, `S14-R041`
- **Candidate repo/area:** mshall/kiorly-workspace `kiorly-commerce-kernel/**` (fee/commission/tax rules), `_docs/payments/**`, `_docs/rev23/KX-13_Financial_Model_Unit_Economics.md`; mshall/kiorly-marketplace `apps/api/src/**` (commission/fees/tax config, bookings); mshall/kiorly-clinic `apps/api/src/billing/**`, `apps/api/src/invoices/**`
- **Next implementation tasks:**
  1. Implement versioned, configurable fee/commission/tax rules (processing fee, commission rule, tax rate/basis, effective dates) as the single source; no hardcoded rates; changes are audited with before/after and rollback (S12-R017, R018; S23-R052; S15-R053).
  2. Default direct provider-generated bookings to zero marketplace acquisition commission; charge commission only on marketplace-originated bookings per agreement version; tests for both paths and explicit-contract override (S12-R019).
  3. Keep real commission collection, tax remittance, custody and settlement behind disabled-by-default gates; TEST simulates only; route custody/transfer/wallet/invoicing/local-PSP questions to the qualified-reviewer register (S14-R063–R067; S14-R049).
  4. Add minor-unit invoice/tax line tests and effective-date boundary tests (S15-R028, R054; extend S23-R025/R026); verify invoice: provider legal identity/itemization/tax fields only as authorized.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for configurable fee/tax/commission enforcement on deployed AWS TEST with synthetic bookings; not required for unit tests alone
- **External-approval / production gate:** External legal/tax/financial/professional approval required for any real commission collection, tax custody or settlement; no real money movement; no production configuration.

#### D-67 — APPROVED_IMPLEMENTATION

- **Directive scope:** Applicants get clear actionable rejection reason, missing requirements, resubmission capability, appeal path; do not expose confidential internal risk controls.
- **Affected closure32 sections:** S24 ACQUISITION THROUGH RETAINED USAGE; S18 CONTROL CENTER AS OPERATIONS WORKSPACE; S25 SCALABLE SUPPORT
- **Candidate NOT_STARTED rows (23):** `S24-R023`, `S24-R025`, `S24-R026`, `S24-R028`, `S18-R005`, `S18-R014`, `S18-R015`, `S18-R016`, `S18-R017`, `S18-R018`, `S18-R019`, `S18-R020`, `S18-R021`, `S18-R022`, `S18-R023`, `S18-R024`, `S18-R025`, `S18-R026`, `S18-R027`, `S18-R028`, `S18-R074`, `S25-R025`, `S25-R028`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S24-R021`, `S24-R022`, `S24-R027`, `S18-R029`
- **Candidate repo/area:** mshall/kiorly-marketplace `apps/api/src/**` (provider onboarding/approval, application workflow), `apps/web/src/**` (applicant portal); mshall/kiorly-clinic `apps/api/src/**` (onboarding/verification where clinic applicants); mshall/kiorly-marketplace `apps/ops/src/**` (review queue)
- **Next implementation tasks:**
  1. Define structured, applicant-facing rejection reasons (codes + copy), required missing documents/requirements, resubmission flow and appeal path with status tracking; internal risk controls/fraud rules are never part of applicant-facing responses.
  2. Implement API contract + persistence for rejection reason/missing requirements/resubmission/appeal with audit trail and notification/outbox to the applicant; resubmission re-enters review without duplicate cases (S24-R025, R026, R023; S18-R005–R028).
  3. Add tests: rejected application returns actionable reason and missing requirements; resubmission re-enters review; appeal recorded and visible; internal risk fields are never serialised to applicant/admin responses (negative test).
  4. Update applicant UI for reasons/resubmission/appeal and show review status/owner/resolution confirmation where applicable (S25-R025, R028); record hosted TEST evidence.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for applicant-portal e2e on AWS TEST with synthetic applicants; not required for unit/integration tests alone
- **External-approval / production gate:** Final approval/appeal policy by operations/compliance; synthetic applicants only; no real applicant data; confidential internal risk controls never exposed.

#### D-68 — APPROVED_IMPLEMENTATION

- **Directive scope:** One canonical provider-facing support case system of record; integrate Clinic, Marketplace and Control Center support entry points; preserve guest support; avoid duplicate tickets.
- **Affected closure32 sections:** S25 SCALABLE SUPPORT; S18 CONTROL CENTER AS OPERATIONS WORKSPACE
- **Candidate NOT_STARTED rows (44):** `S25-R001`, `S25-R002`, `S25-R004`, `S25-R005`, `S25-R006`, `S25-R008`, `S25-R010`, `S25-R012`, `S25-R025`, `S25-R028`, `S25-R029`, `S25-R030`, `S25-R031`, `S25-R032`, `S25-R033`, `S25-R034`, `S25-R035`, `S25-R036`, `S25-R037`, `S18-R004`, `S18-R005`, `S18-R006`, `S18-R007`, `S18-R008`, `S18-R009`, `S18-R010`, `S18-R011`, `S18-R012`, `S18-R013`, `S18-R014`, `S18-R015`, `S18-R016`, `S18-R017`, `S18-R018`, `S18-R019`, `S18-R020`, `S18-R021`, `S18-R022`, `S18-R023`, `S18-R024`, `S18-R025`, `S18-R026`, `S18-R027`, `S18-R028`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S25-R007`, `S25-R009`, `S25-R011`, `S25-R013`, `S25-R024`, `S25-R026`, `S25-R027`
- **Candidate repo/area:** mshall/kiorly-marketplace `apps/api/src/**` (support/tickets, ops), `apps/ops/src/**` (Control Center), `apps/web/src/**`; mshall/kiorly-clinic `apps/api/src/support/**`, `apps/web/src/**` (HelpDrawer/tickets); mshall/kiorly-workspace `_docs/**` (support case contract)
- **Next implementation tasks:**
  1. Designate the canonical provider-facing support case system of record (schema/service) and map every entry point from Clinic, Marketplace and Control Center to it; define a dedupe key (external id + tenant/channel + case signature) so retries/duplicate reports do not create duplicate tickets; preserve guest support identity.
  2. Implement integration adapters/outbox events creating/linking cases from each entry point; unified case attributes: ownership, priority, clock, status, history, entity links, next action, escalation, evidence; assignment race/reassignment/pause/reopen/outage/durable-resolution tests (S18-R004–R028).
  3. Add tests: same case raised from two entry points dedupes; guest ticket works without account; cross-tenant isolation; ticket owner/resolution confirmation visible to the user (S25-R025, R028, R029–R034).
  4. Keep help/troubleshooting from triggering real operations (S25-R034); use synthetic tickets only; record hosted TEST evidence.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for cross-entry-point e2e on AWS TEST with synthetic tenants/guests; not required for unit/integration tests alone
- **External-approval / production gate:** No real customer support data; published SLAs/staffing approval remains external (D-70); synthetic only.

#### D-69 — APPROVED_IMPLEMENTATION

- **Directive scope:** Explicit opt-in diagnostics with declared scope, redaction, expiration, minimum necessary collection.
- **Affected closure32 sections:** S25 SCALABLE SUPPORT; S22 SECURITY, PRIVACY AND RECOVERY; S06 PHARMACY AND HARDWARE
- **Candidate NOT_STARTED rows (17):** `S25-R004`, `S25-R005`, `S25-R006`, `S25-R015`, `S25-R016`, `S25-R017`, `S25-R018`, `S25-R019`, `S25-R020`, `S25-R021`, `S25-R022`, `S25-R023`, `S25-R034`, `S22-R020`, `S22-R011`, `S22-R021`, `S06-R066`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S25-R014`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/api/src/diagnostics/**` (new/extend), `apps/web/src/**` diagnostics UI; mshall/kiorly-marketplace `apps/api/src/**` (diagnostics/control-center), `apps/ops/src/**`; mshall/kiorly-pharmacy `apps/**` (device diagnostics), `mshall/kiorly-workspace` `_docs/security/**`
- **Next implementation tasks:**
  1. Implement a diagnostics consent record (explicit opt-in, declared scope, expiry, withdrawal) and gate all collection/upload behind it; no default/pre-ticked collection and an opt-out path exists (S25-R015).
  2. Enforce minimum necessary collection + redaction allow-list on client and server: no automatic patient screenshots, no PHI/secrets; attach only permitted product, version, step, locale and correlation ID metadata (S25-R016–R023).
  3. Add tests: no collection before opt-in; opt-out stops collection; scope violation rejected; redaction strips sensitive identifiers; diagnostics expire and are purged; audit access to diagnostics (S22-R020, R021).
  4. Scope diagnostics to permitted data only; help/troubleshooting never triggers real operations; record residual limits and hosted TEST evidence with synthetic tenants.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for opt-in/redaction flow on deployed AWS TEST; not required for unit/integration tests alone
- **External-approval / production gate:** Privacy owner/DPO review for real diagnostics; synthetic data only; no production collection without approval.

#### D-71 — APPROVED_IMPLEMENTATION

- **Directive scope:** One canonical versioned customer-health definition combining adoption, successful usage, retention, billing health, support burden, operational reliability; severe safety/reliability issues override aggregate scores.
- **Affected closure32 sections:** S25 SCALABLE SUPPORT; S24 ACQUISITION THROUGH RETAINED USAGE; S31 ENTERPRISE ACCEPTANCE SCORECARD; S28 DEFENSIBLE CONNECTED CARE
- **Candidate NOT_STARTED rows (52):** `S25-R012`, `S25-R035`, `S25-R036`, `S25-R037`, `S25-R038`, `S25-R039`, `S25-R042`, `S25-R043`, `S24-R041`, `S24-R042`, `S24-R043`, `S24-R044`, `S24-R045`, `S24-R046`, `S24-R047`, `S24-R048`, `S24-R049`, `S24-R050`, `S24-R051`, `S24-R052`, `S24-R053`, `S24-R054`, `S24-R055`, `S24-R058`, `S24-R059`, `S31-R002`, `S31-R003`, `S31-R004`, `S31-R005`, `S31-R006`, `S31-R007`, `S31-R008`, `S31-R009`, `S31-R010`, `S31-R011`, `S31-R012`, `S31-R013`, `S31-R014`, `S31-R015`, `S31-R018`, `S31-R019`, `S31-R020`, `S28-R008`, `S28-R009`, `S28-R010`, `S28-R011`, `S28-R012`, `S28-R041`, `S28-R042`, `S28-R043`, `S28-R044`, `S28-R045`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S25-R014`, `S25-R011`, `S28-R023`
- **Candidate repo/area:** mshall/kiorly-marketplace `apps/api/src/ops/control-center-customer-success*`, `apps/ops/src/**` (CS view); mshall/kiorly-workspace `platform/engines/business-metrics.ts`, `_docs/growth/**`, `platform/qualification/closure32/**`; mshall/kiorly-clinic `apps/api/src/reports/**` (usage/retention inputs) for read-only inputs
- **Next implementation tasks:**
  1. Publish canonical Customer Health Definition v1: components adoption, successful usage (per D-65 definitions), retention, billing health, support burden, operational reliability; formula/weights, data sources, windows and versioning; severe safety/reliability events override the aggregate score.
  2. Implement/extend customer-health computation in the marketplace ops customer-success service (building on merged S25-R014) and/or workspace metrics engine; persist the definition version with each score; expose explainable indicator breakdown.
  3. Add synthetic-fixture tests: healthy/at-risk/critical states; severe safety or reliability event forces override regardless of aggregate; missing data is never treated as zero/healthy; version read-back; per-tenant isolation.
  4. Emit raw counts by product/cohort alongside aggregates and suppress small sensitive groups; mark field targets unproven; no customer-facing claim without field evidence.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests); D-65 definitions are MERGED documentation-only inputs
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for computation/breakdown on deployed AWS TEST with synthetic customer data; not required for unit tests alone
- **External-approval / production gate:** No real customer data; no customer-facing health/retention claim without field evidence; definition/version approval by product owner.

#### D-72 — APPROVED_IMPLEMENTATION

- **Directive scope:** Centralized root-cause taxonomy and linking recurring support issues to product defects.
- **Affected closure32 sections:** S25 SCALABLE SUPPORT; S26 ENGINEERING GOVERNANCE FOR MULTIPLE AGENTS; S18 CONTROL CENTER AS OPERATIONS WORKSPACE; S31 ENTERPRISE ACCEPTANCE SCORECARD; S02 EXISTENTIAL RISK REGISTER
- **Candidate NOT_STARTED rows (12):** `S25-R012`, `S25-R033`, `S25-R035`, `S25-R036`, `S25-R037`, `S18-R011`, `S18-R012`, `S18-R013`, `S26-R001`, `S26-R002`, `S31-R021`, `S02-R008`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S25-R011`, `S25-R014`, `S25-R026`
- **Candidate repo/area:** mshall/kiorly-marketplace `apps/api/src/ops/control-center-exception-map*`, `control-center-exception-feed*`, support/defect linking; mshall/kiorly-clinic `apps/api/src/support/**` (ticket root cause); mshall/kiorly-workspace `_docs/**` (taxonomy register)
- **Next implementation tasks:**
  1. Define a versioned, owner-assigned root-cause taxonomy (categories, subcategories, mapping from issue signals/ticket fields) stored centrally; classification is structured, not free-text only.
  2. Implement root-cause classification on support cases and link recurring issues (same signature/recurrence) to product defects, computing defect frequency and avoidable-minutes aggregation (S25-R012, R033, R035–R037; extend merged S25-R011).
  3. Add tests: identical observations are idempotent; recurring issue links to a defect; taxonomy version/owner recorded; frequency/avoidable minutes computed from seeded fixtures; no artificial ticket reduction via access friction (S25-R044).
  4. Add a period/queue reporting view linking defects to owning component and S26 owner registry; route knowledge/help content from taxonomy (S18-R011–R013).
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for defect-link reporting on deployed AWS TEST with synthetic tickets; not required for unit tests alone
- **External-approval / production gate:** Taxonomy approval by support/engineering owners; synthetic data only; no real customer support data.

#### D-73 — APPROVED_IMPLEMENTATION

- **Directive scope:** Support workload, staffing, seasonality and deflection modelling; measure reopen rate, resolution quality, customer satisfaction, actual workload; no capacity claims without evidence.
- **Affected closure32 sections:** S25 SCALABLE SUPPORT; S31 ENTERPRISE ACCEPTANCE SCORECARD; S24 ACQUISITION THROUGH RETAINED USAGE; S32 FOUNDER DECISIONS AND DELIVERY CLOSURE; S30 90-DAY VALIDATION PROGRAM; S02 EXISTENTIAL RISK REGISTER
- **Candidate NOT_STARTED rows (14):** `S25-R038`, `S25-R039`, `S25-R040`, `S25-R041`, `S25-R042`, `S25-R043`, `S25-R044`, `S31-R038`, `S31-R040`, `S31-R041`, `S24-R054`, `S32-R015`, `S30-R052`, `S02-R005`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S25-R026`, `S25-R014`, `S25-R011`
- **Candidate repo/area:** mshall/kiorly-marketplace `apps/api/src/ops/**` (support analytics/customer success); mshall/kiorly-workspace `platform/engines/business-metrics.ts`, `_docs/**`; mshall/kiorly-clinic `apps/api/src/support/**` (ticket workload inputs)
- **Next implementation tasks:**
  1. Implement seeded, reproducible workload/staffing/seasonality/deflection models: required staffing computed from ticket volume × handle time with explicit assumptions and editable inputs (S25-R038–R040).
  2. Measure reopen rate, resolution quality, customer satisfaction and actual workload from ticket data; add reopen and satisfaction guardrails preventing gaming (no artificial ticket reduction by access friction) (S25-R041–R044; S31-R038, R040, R041).
  3. Add unit tests with seeded fixtures and edge cases (seasonality peaks, deflection scenarios); label outputs MODELED until field data exists; no capacity claims without evidence.
  4. Report support effort/cost per activation and support load in the executive memo inputs only when measured (S24-R054; S32-R015; S30-R052).
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests); model outputs labelled MODELED, not achieved
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for measurement read-back on deployed AWS TEST with synthetic tickets; not required for unit/model tests alone
- **External-approval / production gate:** No staffing/hiring or public SLA/capacity claims without evidence and approval; synthetic data only.

#### D-76 — APPROVED_IMPLEMENTATION

- **Directive scope:** Simplification checks covering critical tasks, accessible alternatives, contractual entitlements; prefer progressive disclosure/configurable visibility over unnecessary removal.
- **Affected closure32 sections:** S29 STOP AND DEFER RULES; S04 UX THAT SURVIVES A BUSY SHIFT; S03 PRODUCT IDENTITY AND VALUE; S23 PRICING, PACKAGES AND UNIT ECONOMICS; S18 CONTROL CENTER AS OPERATIONS WORKSPACE
- **Candidate NOT_STARTED rows (26):** `S29-R026`, `S29-R027`, `S29-R028`, `S04-R014`, `S04-R015`, `S04-R047`, `S04-R048`, `S04-R049`, `S04-R050`, `S04-R051`, `S04-R052`, `S04-R053`, `S04-R054`, `S04-R055`, `S04-R056`, `S04-R057`, `S04-R058`, `S04-R059`, `S04-R060`, `S03-R015`, `S03-R019`, `S03-R020`, `S03-R021`, `S23-R013`, `S23-R014`, `S18-R064`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S23-R022`, `S23-R016`, `S18-R029`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/web/src/**`, `mshall/kiorly-marketplace` `apps/web/src/**`, `apps/ops/src/**`, other vertical web apps; mshall/kiorly-workspace `_docs/**` (simplification check template), `e2e/test/**`
- **Next implementation tasks:**
  1. Implement the simplification verification check as a reusable gate/template: critical task still completable, accessible alternative exists, contractual entitlement preserved (S29-R026–R028); require it before any simplification/removal.
  2. Implement progressive disclosure/configurable visibility (presentation presets, pinned/collapsed panels, saved views, recents, safe shortcuts, undo where valid) without removing capabilities, changing privileges or hiding required safety/legal/financial warnings (S04-R014–R015, R047–R060; S03-R015).
  3. Add tests: presets/preferences never alter authorization or hide warnings; each reduced/removed CTA has an accessible alternative; feature maps to an outcome or mandatory safety/operational purpose before hiding; usage measured before removing orphan features (S03-R019–R021; S04-R050, R051).
  4. Keep safety/legal/financial confirmations; record usability evidence for simplification decisions; hosted TEST verification for UI changes.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for UI/e2e verification of presets/visibility on AWS TEST; not required for unit tests alone
- **External-approval / production gate:** No removal of active capabilities/data without D-74/D-86 authorization; required warnings and safety confirmations stay; no production.

#### D-80 — APPROVED_IMPLEMENTATION

- **Directive scope:** Measure maturity from each organization's actual activation date; late participants get complete observation windows; do not classify incomplete cohorts as mature.
- **Affected closure32 sections:** S30 90-DAY VALIDATION PROGRAM; S24 ACQUISITION THROUGH RETAINED USAGE; S31 ENTERPRISE ACCEPTANCE SCORECARD; S32 FOUNDER DECISIONS AND DELIVERY CLOSURE
- **Candidate NOT_STARTED rows (15):** `S30-R004`, `S30-R005`, `S30-R059`, `S30-R060`, `S30-R061`, `S30-R062`, `S24-R059`, `S24-R062`, `S24-R063`, `S31-R010`, `S31-R018`, `S31-R019`, `S31-R043`, `S32-R017`, `S24-R042`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S31-R001`, `S31-R017`, `S31-R046`
- **Candidate repo/area:** mshall/kiorly-workspace `platform/engines/business-metrics.ts`, `platform/qualification/closure32/acceptance-scorecard.mjs`, `_docs/growth/**`; mshall/kiorly-marketplace `apps/api/src/**` (cohort analytics); mshall/kiorly-workspace `platform/test/**`
- **Next implementation tasks:**
  1. Implement cohort maturity/observation-window calculation from each organization's actual activation date, with late-joiner full-window extension and 3-month-trial conversion lag; tests include a day-31 joiner not mature at day 90 and trial conversion needing a longer window (S30-R059–R062).
  2. Wire maturity into cohort metrics/scorecards: explicit denominators, incomplete cohorts marked immature and excluded from maturity-gated targets; no invented elapsed time; missing activation date yields UNKNOWN (S24-R059, R062, R063; S31-R010, R018, R019, R043).
  3. Add synthetic-fixture tests across join dates, date boundaries/time zones and incomplete cohorts; assert never mature before full window.
  4. Document measurement semantics in metrics definitions; no real customer data.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED additionally for scorecard/maturity computation on deployed AWS TEST if surfaced there; not required for unit tests alone
- **External-approval / production gate:** No real customer data; no field-metric or maturity claim without field evidence.

#### D-83 — APPROVED_IMPLEMENTATION

- **Directive scope:** Short versioned strategic hypothesis register with evidence, accountable owner, measurement period, explicit stop/continuation criteria (provider acquisition, migration effectiveness, website adoption, Passport activation, retention, subscription conversion).
- **Affected closure32 sections:** S32 FOUNDER DECISIONS AND DELIVERY CLOSURE; S02 EXISTENTIAL RISK REGISTER; S23 PRICING, PACKAGES AND UNIT ECONOMICS; S24 ACQUISITION THROUGH RETAINED USAGE; S28 DEFENSIBLE CONNECTED CARE; S30 90-DAY VALIDATION PROGRAM; S31 ENTERPRISE ACCEPTANCE SCORECARD
- **Candidate NOT_STARTED rows (81):** `S32-R007`, `S32-R008`, `S32-R009`, `S32-R010`, `S32-R011`, `S32-R012`, `S32-R013`, `S32-R014`, `S32-R015`, `S32-R016`, `S32-R017`, `S32-R018`, `S23-R042`, `S23-R043`, `S23-R044`, `S23-R045`, `S23-R046`, `S23-R047`, `S24-R042`, `S24-R043`, `S24-R044`, `S24-R045`, `S24-R046`, `S24-R047`, `S24-R048`, `S24-R049`, `S24-R050`, `S24-R051`, `S24-R052`, `S24-R053`, `S24-R054`, `S24-R055`, `S28-R008`, `S28-R009`, `S28-R010`, `S28-R011`, `S28-R012`, `S28-R041`, `S28-R042`, `S28-R043`, `S28-R044`, `S28-R045`, `S30-R049`, `S30-R050`, `S30-R051`, `S30-R052`, `S30-R053`, `S30-R054`, `S30-R055`, `S30-R056`, `S30-R057`, `S31-R002`, `S31-R003`, `S31-R004`, `S31-R005`, `S31-R006`, `S31-R007`, `S31-R008`, `S31-R009`, `S31-R010`, `S31-R011`, `S31-R012`, `S31-R013`, `S31-R014`, `S31-R015`, `S31-R018`, `S31-R019`, `S31-R020`, `S02-R001`, `S02-R002`, `S02-R003`, `S02-R004`, `S02-R005`, `S02-R006`, `S02-R007`, `S02-R008`, `S02-R009`, `S02-R010`, `S02-R011`, `S02-R012`, `S02-R013`
- **Candidate repo/area:** mshall/kiorly-workspace `_docs/closure-32/decisions/STRATEGIC_HYPOTHESIS_REGISTER_2026-12-19.md` (new), `_docs/growth/**`, `_docs/rev23/KX-14_GTM_Marketing_Plan.md`; mshall/kiorly-workspace `platform/engines/business-metrics.ts`, `platform/test/**`
- **Next implementation tasks:**
  1. Create Strategic Hypothesis Register v1 (markdown + JSON): hypotheses for provider acquisition, migration effectiveness, website adoption, Passport activation, retention and subscription conversion, each with evidence link, accountable owner, measurement period, leading indicator and explicit stop/continuation criteria.
  2. Add a machine-readable register and validation test: every hypothesis has all required fields, a version, owner and dated review; status CONTINUE/STOP/ITERATE recorded per review; unresolved assumptions marked UNPROVEN.
  3. Point each hypothesis at its metric query definition/source (D-65 active-usage definitions, D-80 cohort maturity, D-71 customer health) without inventing data; link to S32 executive-memo inputs and S02 risk signals.
  4. Publish a review cadence and decision-log template; no external claims; founder owns strategic decisions.
- **Acceptance evidence ceiling:** MERGED (register documentation + validation test; `testIds` on the validation test; no product behaviour change)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — governance/metric-definition artefact; field evidence would be separate
- **External-approval / production gate:** No external claims; founder owns stop/continue decisions; evidence must be real, not invented.

#### D-85 — APPROVED_IMPLEMENTATION

- **Directive scope:** Single authoritative founder decision register; reconcile the 21 previously unresolved founder items against this directive and prior decisions; do not invent decisions for unmatched items.
- **Affected closure32 sections:** S32 FOUNDER DECISIONS AND DELIVERY CLOSURE; S29 STOP AND DEFER RULES
- **Candidate NOT_STARTED rows (38):** `S32-R001`, `S32-R002`, `S32-R003`, `S32-R004`, `S32-R005`, `S32-R006`, `S32-R007`, `S32-R008`, `S32-R009`, `S32-R010`, `S32-R011`, `S32-R012`, `S32-R013`, `S32-R014`, `S32-R015`, `S32-R016`, `S32-R017`, `S32-R018`, `S32-R019`, `S32-R020`, `S32-R021`, `S32-R022`, `S32-R023`, `S32-R024`, `S32-R025`, `S32-R026`, `S32-R027`, `S32-R028`, `S32-R029`, `S32-R030`, `S32-R031`, `S32-R032`, `S32-R033`, `S32-R034`, `S29-R015`, `S29-R016`, `S29-R017`, `S29-R018`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S26-R008`, `S26-R025`
- **Candidate repo/area:** mshall/kiorly-workspace `_docs/closure-32/decisions/CLOSURE32_OPEN_DECISIONS_2026-12-17.md`, `_docs/closure-32/decisions/FOUNDER_DIRECTIVE_2026-12-19_ACTION_ITEMS.md`, new authoritative register file, `platform/test/**` validation; `_docs/handbook/12_Decisions_Index.md` (if ADR links needed)
- **Next implementation tasks:**
  1. Consolidate one authoritative Founder Decision Register: D-01–D-96 with ID, status, classification, evidence, date, owner and 'manifest effect: none'; record 29 prior + 63 directive approvals = 92 APPROVED base decisions and D-93–D-96 as NEW — OPEN (plus D-84 if present in the 96-item register — reconcile, do not drop).
  2. Reconcile the 21 previously unresolved founder items one-to-one against this directive and prior decisions; unmatched items remain UNRESOLVED and listed for the founder — do not invent decisions.
  3. Reconcile register drift (e.g. stale manifest-state parentheticals) without editing the manifest; add a validation test/check that counts reconcile (63 directive rows: 33/12/12/6; 92 approved; open items listed; no duplicate/lost ID).
  4. Link decisions to this backlog and to candidate closure rows; manifest statuses remain untouched by approvals.
- **Acceptance evidence ceiling:** MERGED (register documentation + validation test at most MERGED; no manifest row change)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — governance/register artefact
- **External-approval / production gate:** Founder-only decisions; do not reopen prior approvals; do not invent decisions for unmatched items; no manifest/status/ledger edits by this task.

#### D-86 — APPROVED_IMPLEMENTATION

- **Directive scope:** Mutually exclusive capability verdict register: KEEP / SIMPLIFY / FIX / TEST / DEFER / RETIRE_WITH_REASON; no removal of active capabilities or customer data without appropriate authorization.
- **Affected closure32 sections:** S32 FOUNDER DECISIONS AND DELIVERY CLOSURE; S29 STOP AND DEFER RULES; S26 ENGINEERING GOVERNANCE FOR MULTIPLE AGENTS; S01 EXECUTIVE REALITY CHECK; S31 ENTERPRISE ACCEPTANCE SCORECARD
- **Candidate NOT_STARTED rows (31):** `S32-R028`, `S32-R029`, `S32-R030`, `S32-R031`, `S32-R032`, `S32-R033`, `S32-R034`, `S29-R015`, `S29-R016`, `S29-R017`, `S29-R018`, `S29-R026`, `S29-R027`, `S29-R028`, `S26-R027`, `S26-R028`, `S26-R029`, `S01-R018`, `S01-R019`, `S01-R020`, `S01-R021`, `S31-R021`, `S31-R022`, `S31-R023`, `S31-R024`, `S31-R025`, `S31-R026`, `S31-R027`, `S31-R028`, `S31-R029`, `S31-R030`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S01-R001`, `S29-R001`, `S31-R001`, `S31-R016`, `S31-R017`
- **Candidate repo/area:** mshall/kiorly-workspace `_docs/closure-32/decisions/CAPABILITY_VERDICT_REGISTER_2026-12-19.md` (new) + JSON, `platform/test/**` validation; evidence pointers only into `mshall/kiorly-clinic` / `mshall/kiorly-marketplace` / vertical repos
- **Next implementation tasks:**
  1. Create the mutually exclusive Capability Verdict Register: every capability gets exactly one of KEEP / SIMPLIFY / FIX / TEST / DEFER / RETIRE_WITH_REASON with evidence, owner, rationale, review date; add a validation test rejecting empty/multiple verdicts (S32-R028–R032).
  2. Enforce separate readiness axes: engineering ready / AWS TEST verified / controlled pilot eligible / commercial launch proven; green engineering never implies the other three (S32-R029–R034); verdicts never auto-change manifest result or authorize deletion.
  3. Guardrail: no removal of active capabilities or customer data without authorization; RETIRE_WITH_REASON requires a stated reason + D-74/D-85 link + explicit founder authorization; DEFER links the stop/defer register.
  4. Include review-gate metrics rows (S31-R021–R030) and S01 classification of surfaces as inputs where they exist; no code removal.
- **Acceptance evidence ceiling:** MERGED (register documentation + validation test at most MERGED; no code removal)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — governance register
- **External-approval / production gate:** Any retirement/deletion of active capability or data requires separate founder authorization; no removal under this register alone.

#### D-87 — APPROVED_IMPLEMENTATION

- **Directive scope:** Prioritized top-ten residual risk register: severity, customer impact, frequency, mitigation, evidence, ownership.
- **Affected closure32 sections:** S32 FOUNDER DECISIONS AND DELIVERY CLOSURE; S02 EXISTENTIAL RISK REGISTER; S31 ENTERPRISE ACCEPTANCE SCORECARD
- **Candidate NOT_STARTED rows (46):** `S32-R019`, `S32-R020`, `S32-R021`, `S32-R022`, `S32-R023`, `S32-R024`, `S32-R025`, `S32-R026`, `S32-R027`, `S02-R001`, `S02-R002`, `S02-R003`, `S02-R004`, `S02-R005`, `S02-R006`, `S02-R007`, `S02-R008`, `S02-R009`, `S02-R010`, `S02-R011`, `S02-R012`, `S02-R013`, `S02-R014`, `S02-R015`, `S02-R016`, `S02-R017`, `S02-R018`, `S02-R019`, `S02-R020`, `S02-R021`, `S02-R022`, `S02-R023`, `S02-R024`, `S02-R025`, `S02-R026`, `S02-R027`, `S31-R021`, `S31-R022`, `S31-R023`, `S31-R024`, `S31-R025`, `S31-R026`, `S31-R027`, `S31-R028`, `S31-R029`, `S31-R030`
- **Candidate repo/area:** mshall/kiorly-workspace `_docs/closure-32/decisions/TOP_TEN_RESIDUAL_RISKS_2026-12-19.md` (new) + JSON, `platform/test/**` validation; `_docs/closure-32/deliverables/S02_EXISTENTIAL_RISK_REGISTER_2026-12-17.md` (additive addendum)
- **Next implementation tasks:**
  1. Produce the prioritized Top-Ten Residual Risk Register with the required fields: severity, affected customer, frequency, financial/safety impact, mitigation, evidence, ownership, next verification; versioned and dated (S32-R019–R027).
  2. Reconcile with the S02 existential risk register owned risks/signals and thresholds: missing measurement is distinct from zero; no fabricated frequency/impact (S02-R001–R027).
  3. Add a validation test: exactly ten ranked entries, every field non-empty, each has an owner and next verification; priority ordering rationale present; evidence labelled (not overstated).
  4. Feed the executive-memo/risk sections via reference only (do not edit founder report/status/ledger in this task); risk acceptance decisions stay with founder.
- **Acceptance evidence ceiling:** MERGED (register documentation + validation test at most MERGED)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — governance register; no real paging (S02-R027)
- **External-approval / production gate:** Risk acceptance decisions by founder; no real paging/alerting; no fabricated measurements.

#### D-88 — APPROVED_IMPLEMENTATION

- **Directive scope:** Laboratory clinical-policy and interface approval register; prepare reference ranges, clinical policies, integration verification for qualified human review; do not fabricate clinical validation/medical approval/production lab authorization.
- **Affected closure32 sections:** S08 LABORATORY TRACEABILITY
- **Candidate NOT_STARTED rows (27):** `S08-R003`, `S08-R005`, `S08-R009`, `S08-R012`, `S08-R015`, `S08-R018`, `S08-R019`, `S08-R020`, `S08-R021`, `S08-R022`, `S08-R023`, `S08-R027`, `S08-R028`, `S08-R029`, `S08-R033`, `S08-R034`, `S08-R035`, `S08-R036`, `S08-R037`, `S08-R039`, `S08-R041`, `S08-R043`, `S08-R044`, `S08-R046`, `S08-R047`, `S08-R048`, `S08-R049`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S08-R001`, `S08-R002`, `S08-R004`, `S08-R006`, `S08-R007`, `S08-R008`, `S08-R010`, `S08-R011`, `S08-R013`, `S08-R014`, `S08-R016`, `S08-R017`, `S08-R024`, `S08-R025`, `S08-R026`, `S08-R031`, `S08-R032`, `S08-R038`, `S08-R040`, `S08-R042`, `S08-R045`, `S28-R019`, `S28-R020`, `S28-R022`, `S28-R023`, `S28-R030`, `S28-R034`, `S28-R036`
- **Candidate repo/area:** mshall/kiorly-lab `apps/**` (reference ranges, clinical policies, interfaces, reports); mshall/kiorly-workspace `_docs/**` (LAB_CLINICAL_POLICY_INTERFACE_APPROVAL_REGISTER_2026-12-19.md, new); mshall/kiorly-clinic `apps/api/src/**` (lab order/result integration, where clinic-side)
- **Next implementation tasks:**
  1. Create the Laboratory Clinical-Policy & Interface Approval Register: each reference range, clinical policy/threshold and interface/integration with owner, version, source citation, review status PENDING qualified human review (never 'approved' without named reviewer/date).
  2. Prepare reference-range/clinical-policy data model and synthetic fixtures for reviewer sign-off; mark unknown/unavailable ranges explicitly; never invent clinical thresholds (S08-R027, R028; S08-R003–R015).
  3. Prepare integration-verification evidence for lab interfaces and traceability (specimen → transport → quality review → acknowledgement → report; S08-R018–R023, R029–R037); run synthetic checks and label results pending review; cover missing handoff, late referral, corrected report, unauthorized approval (S08-R039–R049).
  4. Map to S28 connected-care rows; no clinical validation claim, no medical approval, no production lab authorization.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests for register/fixtures/tests); clinical/medical approval remains PENDING_EXTERNAL — never fabricated
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED only for synthetic TEST verification of prepared lab interfaces; no real lab data or patient samples
- **External-approval / production gate:** Qualified human clinical/medical review and production lab authorization required externally; do not fabricate clinical validation; synthetic data only.

#### D-89 — APPROVED_IMPLEMENTATION

- **Directive scope:** Kiorly Pay Gate D decision register: complete technical implementation and sandbox qualification wherever possible; real funds movement, payment custody, settlement, regulated services and live financial operations remain subject to legal, banking, commercial and professional approvals.
- **Affected closure32 sections:** S14 KIORLY PAY, SUBSCRIPTIONS AND TOP-UP; S23 PRICING, PACKAGES AND UNIT ECONOMICS; S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST; S15 FINANCE THAT OWNERS CAN USE; S27 ENTERPRISE QUALIFICATION; S22 SECURITY, PRIVACY AND RECOVERY
- **Candidate NOT_STARTED rows (81):** `S14-R001`, `S14-R002`, `S14-R003`, `S14-R004`, `S14-R005`, `S14-R006`, `S14-R008`, `S14-R009`, `S14-R010`, `S14-R011`, `S14-R012`, `S14-R013`, `S14-R014`, `S14-R015`, `S14-R016`, `S14-R017`, `S14-R018`, `S14-R023`, `S14-R027`, `S14-R030`, `S14-R033`, `S14-R034`, `S14-R035`, `S14-R036`, `S14-R037`, `S14-R040`, `S14-R042`, `S14-R043`, `S14-R044`, `S14-R046`, `S14-R047`, `S14-R048`, `S14-R049`, `S14-R051`, `S14-R053`, `S14-R054`, `S14-R055`, `S14-R056`, `S14-R057`, `S14-R058`, `S14-R060`, `S14-R061`, `S14-R062`, `S14-R063`, `S14-R064`, `S14-R065`, `S14-R066`, `S14-R067`, `S14-R068`, `S14-R069`, `S14-R070`, `S14-R071`, `S14-R072`, `S14-R073`, `S14-R074`, `S14-R075`, `S14-R076`, `S14-R077`, `S14-R078`, `S14-R079`, `S14-R080`, `S14-R081`, `S14-R082`, `S14-R083`, `S14-R084`, `S14-R085`, `S14-R086`, `S14-R087`, `S14-R088`, `S23-R037`, `S23-R052`, `S12-R017`, `S12-R018`, `S12-R019`, `S15-R028`, `S15-R053`, `S15-R054`, `S27-R019`, `S27-R022`, `S27-R036`, `S22-R011`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S14-R007`, `S14-R019`, `S14-R020`, `S14-R021`, `S14-R022`, `S14-R024`, `S14-R025`, `S14-R026`, `S14-R028`, `S14-R029`, `S14-R031`, `S14-R032`, `S14-R038`, `S14-R039`, `S14-R041`, `S14-R045`, `S14-R050`, `S14-R052`, `S14-R059`
- **Candidate repo/area:** mshall/kiorly-workspace `kiorly-pay-contract/**`, `kiorly-commerce-kernel/**`, `_docs/payments/**`; mshall/kiorly-marketplace `apps/api/src/**` (payments, ledger, reconciliation, subscriptions); mshall/kiorly-clinic `apps/api/src/billing/**` (invoices/payments); `_docs/security/**` (card-secret exclusion), `_docs/environments/**` (sandbox config, no secrets)
- **Next implementation tasks:**
  1. Maintain the Kiorly Pay Gate D Decision Register: one entry per Gate D question (PSP neutrality, NearPay default SoftPOS, SDK/versions/licensing, custody/wallet classification, invoicing, local PSP, tax, settlement, regulated services) with status, evidence, required approver and decision date — PENDING until external approval (S14-R001–R006, R063–R067).
  2. Implement replay scenarios R068–R088 with independently expected journal/state/balance/invoice/reconciliation (R083–R087); unexplained drift or duplicated charge blocks release (R088); add PSP-neutral contract tests and card-secret exclusion, recurring opt-in, top-up exact price/tax, settlement/statement/period-close rows where not already merged (S14-R001, R008, R042–R049, R030–R036).
  3. Sandbox qualification: use authorised Paymob/Fawry/NearPay sandbox configuration in isolated TEST; verify canonical callback generation, TEST routing/config and sandbox receipt; keep readiness states separate (simulator / official sandbox / certified hardware / contracted live) and make no live claim from SDK presence (S14-R009–R014).
  4. Keep real funds movement, custody, settlement and regulated services behind a disabled-by-default gate; route custody/transfer/wallet/invoicing/PSP questions to qualified reviewers; record sandbox evidence and release-blocking conditions.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests) for technical work; sandbox qualification is hosted TEST evidence at most DEPLOYED_TEST / VERIFIED_TEST — never live, never ACCEPTED
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED — sandbox/simulated qualification on isolated AWS TEST where authorised; no real money movement
- **External-approval / production gate:** Legal, banking, commercial and professional approvals required for real funds movement, custody, settlement or live financial operations; no real charges/collection/tax remittance without approval.

### 6.2 APPROVED_TEST_ONLY (12)

#### D-14 — APPROVED_TEST_ONLY

- **Directive scope:** Dental: approve complete functionality for isolated AWS TEST with synthetic data; resolve flag discrepancies; verify package visibility/entitlements; no commercial GA claim.
- **Affected closure32 sections:** S07 DENTAL AS A SPECIALTY; S19 FEATURE FLAGS AND SAFETY; S23 PRICING, PACKAGES AND UNIT ECONOMICS
- **Candidate NOT_STARTED rows (51):** `S07-R002`, `S07-R003`, `S07-R006`, `S07-R007`, `S07-R008`, `S07-R015`, `S07-R016`, `S07-R017`, `S07-R018`, `S07-R019`, `S07-R021`, `S07-R022`, `S07-R024`, `S07-R025`, `S07-R026`, `S07-R027`, `S07-R028`, `S07-R029`, `S07-R030`, `S07-R031`, `S07-R032`, `S07-R033`, `S07-R034`, `S07-R035`, `S07-R036`, `S07-R037`, `S07-R038`, `S07-R039`, `S07-R040`, `S07-R041`, `S19-R001`, `S19-R006`, `S19-R007`, `S19-R008`, `S19-R009`, `S19-R010`, `S19-R011`, `S19-R012`, `S19-R013`, `S19-R014`, `S19-R018`, `S19-R019`, `S23-R007`, `S23-R008`, `S23-R009`, `S23-R010`, `S23-R011`, `S23-R012`, `S23-R013`, `S23-R014`, `S23-R015`
- **Candidate repo/area:** mshall/kiorly-dental `apps/**` (API, web, contracts, tests); mshall/kiorly-marketplace `apps/api/src/control-plane/**` (flag definitions); mshall/kiorly-workspace `platform/engines/flag-gate.ts`
- **Next implementation tasks:**
  1. Seed a synthetic dental tenant in isolated AWS TEST (synthetic locations, providers, patients) and run the dental journey end-to-end — chart → plan → deposit/installment → consent — recording run IDs and redacted proofs for the S07 rows.
  2. Reconcile every dental flag across code, registry and runtime: list owner, purpose, classification, default and TEST effective value; resolve discrepancies without silently deleting active functionality (S19-R001, R006–R014).
  3. Verify dental package visibility and entitlements on TEST: included value/limits/overage per plan and OFF/DENY surfaces do not expose or act on gated capability (S23-R007–R015, S07-R035–R041).
  4. Record hosted TEST evidence and keep commercial GA/published-price claims off; mark no row ACCEPTED and no GA claim.
- **Acceptance evidence ceiling:** MERGED (merged code + recorded tests) for any code/config fix; TEST activation evidence is hosted AWS TEST only (DEPLOYED_TEST → VERIFIED_TEST where recorded), never ACCEPTED
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED — synthetic AWS TEST activation and runtime verification of dental functionality, flags and package visibility
- **External-approval / production gate:** Synthetic data only, no real patients, no production resources; no commercial GA or published price claim; real-data/pilot activation stays behind D-78 gate; MFA-gated/LAUNCH_LOCKED flags untouched without founder gate.

#### D-28 — APPROVED_TEST_ONLY

- **Directive scope:** WhatsApp booking: synthetic AWS TEST activation with sandbox/simulated messaging; no real customer messages; reconcile configuration and inventory.
- **Affected closure32 sections:** S11 MARKETPLACE LIQUIDITY, TRUST AND REPEAT USE; S19 FEATURE FLAGS AND SAFETY; S22 SECURITY, PRIVACY AND RECOVERY
- **Candidate NOT_STARTED rows (14):** `S11-R025`, `S11-R026`, `S11-R027`, `S11-R029`, `S11-R030`, `S11-R032`, `S11-R033`, `S11-R036`, `S11-R038`, `S19-R018`, `S19-R019`, `S19-R020`, `S22-R020`, `S22-R021`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S11-R020`, `S11-R021`, `S11-R022`, `S11-R023`, `S11-R047`, `S11-R017`
- **Candidate repo/area:** mshall/kiorly-marketplace `apps/api/src/**` (booking, messaging/whatsapp adapters, reminders); mshall/kiorly-workspace `platform/engines/**` (comms client), `_docs/environments/**`; mshall/kiorly-clinic `apps/api/src/messaging/**` (shared outbox patterns only)
- **Next implementation tasks:**
  1. Inventory WhatsApp/booking configuration in TEST: transport mode (sandbox/simulated), sender IDs, webhook routing, templates, retry/outbox; record discrepancies (S11-R025–R027, R033; S19-R018, R019).
  2. Activate the synthetic WhatsApp booking journey on isolated AWS TEST with sandbox/simulated transport only; assert zero real outbound messages via a sink/stub assertion and no real customer identifiers.
  3. Exercise confirmation, reservation expiry, concurrent booking, cancellation/reschedule, reminder, alternate-slot and abandoned-checkout paths with synthetic patients; record hosted run IDs and redacted proofs (S11-R029, R030, R032).
  4. Fix config/fixtures or defects (code+tests at MERGED) and reconcile configuration/inventory; keep real messaging and production credentials/number gates closed.
- **Acceptance evidence ceiling:** MERGED for code/config fixes; synthetic TEST activation evidence at most VERIFIED_TEST on hosted AWS TEST (never ACCEPTED)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED — synthetic AWS TEST activation with sandbox/simulated messaging and runtime verification
- **External-approval / production gate:** No real customer messages, no real phone numbers/credentials, no production resources; real communications require separate gate (D-78 real enrollment not authorized).

#### D-30 — APPROVED_TEST_ONLY

- **Directive scope:** Nursing/Home Visits: activate in AWS TEST with synthetic locations, patients, providers.
- **Affected closure32 sections:** S10 NURSING AND HOME CARE; S19 FEATURE FLAGS AND SAFETY
- **Candidate NOT_STARTED rows (31):** `S10-R001`, `S10-R002`, `S10-R004`, `S10-R005`, `S10-R006`, `S10-R008`, `S10-R009`, `S10-R010`, `S10-R012`, `S10-R013`, `S10-R014`, `S10-R016`, `S10-R017`, `S10-R018`, `S10-R019`, `S10-R020`, `S10-R021`, `S10-R022`, `S10-R025`, `S10-R026`, `S10-R028`, `S10-R030`, `S10-R031`, `S10-R032`, `S10-R034`, `S10-R035`, `S10-R037`, `S10-R038`, `S10-R039`, `S19-R018`, `S19-R019`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S10-R003`, `S10-R007`, `S10-R011`, `S10-R015`, `S10-R023`, `S10-R024`, `S10-R027`, `S10-R029`, `S10-R033`, `S10-R036`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/api/src/nurse/**`, `apps/api/src/home-visits/**`; mshall/kiorly-marketplace `apps/api/src/**` (vertical care/nursing booking where hosted there); mshall/kiorly-clinic `apps/web/src/**` (nurse workspace), `apps/mobile/**`
- **Next implementation tasks:**
  1. Seed a synthetic nursing/home-care organization on isolated AWS TEST: synthetic locations/territories, providers with approved skills/capacity/shifts, packages, patients; no real PII or locations.
  2. Activate nursing/home-visit flows: availability → booking → assignment → visit → documentation → handover → reconciliation; verify capacity, travel buffers, multi-stop scheduling and package balance (S10-R001–R010, R016–R019, R037–R038).
  3. Verify TEST gating and safety: synthetic-only flag/config, no continuous off-duty tracking, proportionate proof of visit, single payable event for each eligible service (S10-R025, R016, R039).
  4. Record hosted TEST evidence per row and fix defects with code+tests at MERGED; keep real provider/patient enrollment closed.
- **Acceptance evidence ceiling:** MERGED for code/config fixes; TEST activation evidence at most DEPLOYED_TEST / VERIFIED_TEST on hosted AWS TEST
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED — synthetic AWS TEST activation and runtime verification of nursing/home-visit flows
- **External-approval / production gate:** Synthetic data only; real enrollment/live healthcare operations not authorized (D-78); no real patient visits or location tracking.

#### D-31 — APPROVED_TEST_ONLY

- **Directive scope:** Visit Tracking: activate in AWS TEST with synthetic data and safe dependencies.
- **Affected closure32 sections:** S10 NURSING AND HOME CARE; S19 FEATURE FLAGS AND SAFETY; S22 SECURITY, PRIVACY AND RECOVERY
- **Candidate NOT_STARTED rows (16):** `S10-R014`, `S10-R016`, `S10-R019`, `S10-R026`, `S10-R028`, `S10-R030`, `S10-R031`, `S10-R032`, `S10-R034`, `S10-R035`, `S10-R037`, `S10-R039`, `S19-R018`, `S19-R019`, `S22-R029`, `S22-R030`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S10-R003`, `S10-R007`, `S10-R011`, `S10-R015`, `S10-R023`, `S10-R024`, `S10-R027`, `S10-R029`, `S10-R033`, `S10-R036`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/api/src/home-visits/**`, `apps/api/src/nurse/**`; mshall/kiorly-clinic `apps/mobile/**` (field app), `apps/api/src/mobile/**`; mshall/kiorly-workspace `_docs/environments/**`
- **Next implementation tasks:**
  1. Inventory visit-tracking dependencies (location/maps/geofence, push, offline queue, sync) and confirm TEST-safe synthetic substitutes — no real GPS, no real customer locations, no production push credentials (S19-R018, R019).
  2. Activate hosted TEST visit tracking with synthetic visits covering delayed travel, no-show, unavailable patient, lost connection, interrupted visit and duplicate sync; assert proportionate proof of visit and safe fallback (S10-R028, R030–R032, R034, R035).
  3. Verify revalidation/revocation on reconnect: queued visit events re-check permissions, duplicates are idempotent, and stale offline permissions cannot authorise high-risk/payment actions (S10-R035; D-54 overlap, S22-R029/R030).
  4. Record hosted TEST evidence for safe dependency behaviour (e.g. simulated location outage) and fix defects with code+tests at MERGED.
- **Acceptance evidence ceiling:** MERGED for code/config fixes; TEST activation evidence at most DEPLOYED_TEST / VERIFIED_TEST on hosted AWS TEST
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED — synthetic AWS TEST activation and runtime verification of visit-tracking flows and dependencies
- **External-approval / production gate:** Synthetic locations/patients/providers only; no real tracking/off-duty surveillance; no production resources; D-78 real operations not authorized.

#### D-32 — APPROVED_TEST_ONLY

- **Directive scope:** Growth experiments/analytics dependencies: synthetic TEST activation only.
- **Affected closure32 sections:** S19 FEATURE FLAGS AND SAFETY; S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST; S24 ACQUISITION THROUGH RETAINED USAGE
- **Candidate NOT_STARTED rows (28):** `S19-R018`, `S19-R019`, `S19-R020`, `S19-R021`, `S19-R022`, `S12-R006`, `S12-R007`, `S12-R009`, `S12-R010`, `S12-R027`, `S24-R001`, `S24-R002`, `S24-R003`, `S24-R004`, `S24-R005`, `S24-R006`, `S24-R007`, `S24-R008`, `S24-R009`, `S24-R010`, `S24-R011`, `S24-R012`, `S24-R013`, `S24-R014`, `S24-R015`, `S24-R016`, `S24-R017`, `S24-R018`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S12-R016`, `S12-R026`, `S19-R015`, `S19-R016`, `S19-R034`, `S19-R038`, `S19-R039`, `S19-R047`, `S19-R048`
- **Candidate repo/area:** mshall/kiorly-marketplace `apps/api/src/**` (growth, analytics, campaigns, control-plane); mshall/kiorly-clinic `apps/api/src/**` (clinic growth/analytics event emitters); mshall/kiorly-workspace `platform/engines/**`, `_docs/environments/**`
- **Next implementation tasks:**
  1. Inventory growth-experiment and analytics dependencies for TEST: event sources/sinks, experiment flags, analytics providers, campaign audiences; ensure synthetic event sources and no production analytics sink or real customer data.
  2. Activate experiment flags and the analytics pipeline in isolated AWS TEST only: sandbox external services, isolate unfinished experiments, use synthetic sensitive data, and keep unclassified high-impact experiments fail-closed (S19-R018–R022).
  3. Add boundary tests: private lists never feed competitor recommendations/advertising/unrelated acquisition; analytics and campaign audiences enforce boundaries; funnel stages Lead→Qualified→Signup→Verification→Configuration→Migration→First real transaction→Weekly active→Paying→Retained→Expanded→Referred persist timestamp/source/reason/actor/consent (S12-R006–R010, R027; S24-R001–R018).
  4. Record hosted TEST evidence (run IDs, config snapshot) and disable by default outside TEST; fix defects with code+tests at MERGED.
- **Acceptance evidence ceiling:** MERGED for code/config fixes; synthetic TEST activation evidence at most VERIFIED_TEST on hosted AWS TEST
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED — synthetic AWS TEST activation and runtime verification of growth experiments/analytics with sandboxed dependencies
- **External-approval / production gate:** Synthetic data and sandboxed external services only; no real customer tracking/experiments/payouts; real experiments require separate activation (D-81); D-78 real enrollment not authorized.

#### D-33 — APPROVED_TEST_ONLY

- **Directive scope:** Referral fraud controls: synthetic TEST activation; real tracking/enforcement behind gates.
- **Affected closure32 sections:** S28 DEFENSIBLE CONNECTED CARE; S11 MARKETPLACE LIQUIDITY, TRUST AND REPEAT USE; S24 ACQUISITION THROUGH RETAINED USAGE; S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST
- **Candidate NOT_STARTED rows (34):** `S28-R014`, `S28-R015`, `S28-R016`, `S28-R018`, `S28-R024`, `S28-R025`, `S28-R026`, `S28-R027`, `S28-R029`, `S28-R032`, `S28-R033`, `S28-R035`, `S28-R037`, `S28-R038`, `S28-R039`, `S28-R040`, `S28-R041`, `S28-R042`, `S28-R043`, `S28-R044`, `S28-R045`, `S11-R036`, `S11-R038`, `S11-R040`, `S11-R043`, `S11-R044`, `S11-R045`, `S11-R046`, `S11-R048`, `S11-R051`, `S11-R052`, `S24-R012`, `S12-R020`, `S12-R021`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S28-R017`, `S28-R019`, `S28-R020`, `S28-R021`, `S28-R022`, `S28-R023`, `S28-R030`, `S28-R031`, `S28-R034`, `S28-R036`, `S11-R034`, `S11-R037`, `S11-R049`, `S11-R050`
- **Candidate repo/area:** mshall/kiorly-marketplace `apps/api/src/passport-v2-g5/**` (referral-core), `apps/api/src/passport-care/**`, `apps/api/src/ops/**`; mshall/kiorly-clinic `apps/api/src/**` (referral chains where clinic-originated); mshall/kiorly-workspace `_docs/**` (referral policy/fraud controls)
- **Next implementation tasks:**
  1. Define synthetic referral-fraud control scenarios (self-referral, duplicate household, collusion ring, synthetic provider/patient, cancel-then-rebook, repeated-account abuse, expired request) with detection signals, thresholds and false-positive review; keep controls behind a TEST-only flag.
  2. Activate referral tracking plus fraud controls on isolated AWS TEST with synthetic actors only; assert no real tracking/enforcement, no real rewards/payouts, no automatic steering to paying partners, no double billing and no future disclosure after revocation (S28-R038–R040).
  3. Add unit/integration tests for detection thresholds, idempotent attribution, audit trail, appeal/manual review and persistence of referral stages (request, consent, fulfillment, receipt, follow-up, reconciliation) on synthetic data (S28-R014–R026).
  4. Record hosted TEST evidence; document the gate for real tracking/enforcement and any payout (separate approval), and keep it OFF outside TEST.
- **Acceptance evidence ceiling:** MERGED for code/config fixes; synthetic TEST activation evidence at most VERIFIED_TEST on hosted AWS TEST
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED — synthetic AWS TEST activation and runtime verification of referral tracking/fraud controls
- **External-approval / production gate:** No real referral tracking/enforcement or real money/rewards without separate approval; synthetic actors only; D-78 real enrollment not authorized.

#### D-35 — APPROVED_TEST_ONLY

- **Directive scope:** 36 SAFE_TO_ENABLE_ON_TEST flags: founder approval for activation in AWS TEST only with synthetic data after revalidating dependencies/effects; no real payments, communications, production resources, real medical data or external irreversible operations; verify runtime behaviour.
- **Affected closure32 sections:** S19 FEATURE FLAGS AND SAFETY; S07 DENTAL AS A SPECIALTY; S10 NURSING AND HOME CARE; S16 PASSPORT, IDENTITY AND CONSENT; S28 DEFENSIBLE CONNECTED CARE; S14 KIORLY PAY, SUBSCRIPTIONS AND TOP-UP
- **Candidate NOT_STARTED rows (26):** `S19-R018`, `S19-R019`, `S19-R020`, `S19-R021`, `S19-R022`, `S19-R026`, `S19-R027`, `S19-R028`, `S19-R029`, `S19-R030`, `S19-R032`, `S19-R033`, `S19-R037`, `S19-R040`, `S19-R041`, `S19-R042`, `S19-R043`, `S19-R044`, `S19-R045`, `S19-R046`, `S07-R025`, `S10-R016`, `S16-R025`, `S28-R018`, `S14-R009`, `S14-R010`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S16-R022`, `S19-R015`, `S19-R016`, `S19-R025`, `S19-R031`, `S19-R035`, `S19-R036`, `S19-R038`, `S19-R039`, `S19-R047`, `S19-R048`
- **Candidate repo/area:** mshall/kiorly-marketplace `apps/api/src/control-plane/**` (flag definitions/effective values); mshall/kiorly-clinic `apps/api/src/feature-flags/**`; mshall/kiorly-workspace `platform/engines/flag-gate.ts`, `_docs/environments/**`; per-flag owning product repos: `mshall/kiorly-dental`, `kiorly-pharmacy`, `kiorly-lab`, `kiorly-radiology`, `kiorly-clinic` (nursing), `kiorly-marketplace` (Passport/pay)
- **Next implementation tasks:**
  1. Revalidate each of the 36 SAFE_TO_ENABLE_ON_TEST flags before enabling: owner, dependencies, downstream effects/external calls, data touched, synthetic substitute; exclude any flag whose effect would touch real payments, real communications, production resources, real medical data or external irreversible operations.
  2. Enable the validated flags in isolated AWS TEST only with synthetic data; capture before/after effective evaluation per flag and scope (environment/market/plan/role) and the locale/capability report for fr/es and earlier requested capabilities (S19-R041–R046).
  3. Verify runtime behaviour of every enabled flag: feature works end-to-end or is deliberately blocked; ON cannot bypass approved market, consent/payment readiness, role or contract; OFF features are never marked delivered (S19-R037, R040; extend merged R035/R036/R038/R039).
  4. Exercise kill switch/rollback and dependency-failure fallback for each enabled flag (S19-R033, R011, R032); record config snapshots, run IDs and per-flag verdicts.
- **Acceptance evidence ceiling:** MERGED for any code/config fix; flag activation evidence is hosted AWS TEST DEPLOYED_TEST/VERIFIED_TEST only — never MERGED-alone, never ACCEPTED
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED — AWS TEST runtime verification of each enabled flag's effective value and behaviour with synthetic data
- **External-approval / production gate:** TEST only, synthetic data only; no real payments/communications/production resources/medical data/irreversible external operations; production activation and MFA-gated/LAUNCH_LOCKED flags need separate founder gate.

#### D-36 — APPROVED_TEST_ONLY

- **Directive scope:** i18n: enable Arabic, English, French, Spanish by default on eligible TEST surfaces; fix fixtures/config instead of disabling valid language functionality; measure completeness / identify content needing professional review.
- **Affected closure32 sections:** S19 FEATURE FLAGS AND SAFETY; S18 CONTROL CENTER AS OPERATIONS WORKSPACE; S27 ENTERPRISE QUALIFICATION; S03 PRODUCT IDENTITY AND VALUE; S04 UX THAT SURVIVES A BUSY SHIFT
- **Candidate NOT_STARTED rows (19):** `S19-R041`, `S19-R042`, `S19-R043`, `S19-R044`, `S19-R045`, `S19-R046`, `S18-R060`, `S18-R061`, `S18-R062`, `S18-R063`, `S18-R073`, `S18-R074`, `S27-R035`, `S27-R041`, `S03-R022`, `S03-R023`, `S04-R035`, `S04-R036`, `S04-R037`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S11-R017`, `S13-R035`, `S13-R040`, `S13-R041`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/web/src/**` (i18n catalogues), `apps/mobile/**`, `apps/api/src/**` (locale-aware messages); mshall/kiorly-marketplace `apps/web/src/**`, `apps/mobile/**`; mshall/kiorly-dental / `kiorly-pharmacy` / `kiorly-lab` / `kiorly-radiology` web+mobile i18n catalogues; mshall/kiorly-workspace `platform/**` i18n matrix/parity tests, `_docs/environments/**`
- **Next implementation tasks:**
  1. Inventory locale configuration and fixtures for ar/en/fr/es across eligible TEST surfaces; identify fixtures/config that disabled a valid language and fix config/fixtures — never disable a valid language to make a test pass (S19-R041–R046).
  2. Enable Arabic, English, French, Spanish by default on eligible TEST surfaces (TEST-scoped config), verify RTL/layout parity, small widths and mid-task language switch (S27-R035, R041; S18-R060–R063; S04-R035–R037).
  3. Measure translation completeness per surface/locale and publish the locale/capability report with effective values, reasons and blockers for fr/es and earlier requested capabilities (S19-R041–R046); mark content needing professional review/translation without claiming reviewer approval (S18-R073, R074; S03-R022, R023).
  4. Add tests that no valid language is disabled by config, missing keys are reported (not silently hidden), locale fallback is deterministic; record hosted TEST evidence.
- **Acceptance evidence ceiling:** MERGED for code/config/fixture fixes; i18n enablement evidence is hosted AWS TEST VERIFIED_TEST where recorded (never ACCEPTED)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED — verify ar/en/fr/es default enablement and completeness on eligible AWS TEST surfaces; not required for unit-level catalogue tests alone
- **External-approval / production gate:** TEST only; professional translation/linguistic sign-off is external human review (not fabricated); no production locale claims without gate.

#### D-43 — APPROVED_TEST_ONLY

- **Directive scope:** Keycloak: isolated self-hosted AWS TEST implementation and verification; preserve existing working identity access; reversible provider selection; no production identity cutover, no destroying identity records/credentials.
- **Affected closure32 sections:** S16 PASSPORT, IDENTITY AND CONSENT; S21 REGIONAL PORTABILITY; S22 SECURITY, PRIVACY AND RECOVERY
- **Candidate NOT_STARTED rows (8):** `S16-R002`, `S16-R003`, `S16-R004`, `S16-R008`, `S16-R009`, `S21-R020`, `S22-R018`, `S22-R053`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S16-R005`, `S16-R006`, `S16-R007`, `S16-R010`, `S16-R011`, `S16-R015`, `S16-R016`, `S16-R017`, `S16-R020`, `S16-R021`, `S16-R022`, `S16-R023`, `S16-R024`, `S16-R026`, `S16-R028`, `S16-R038`, `S16-R041`, `S16-R043`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/api/src/auth/**` (kiorly-oidc/bearer/back-channel, OIDC integration tests); Keycloak realm/client config for isolated AWS TEST (no secrets in repo), `_docs/environments/**`; mshall/kiorly-workspace `infra/tofu/**` (plan only if needed), `_docs/security/**`
- **Next implementation tasks:**
  1. Stand up self-hosted Keycloak in isolated AWS TEST with synthetic identities only; verify issuer, client and realm configuration and login/session/logout evidence against the clinic auth integration (S16-R002, R004; S21-R020).
  2. Verify reversible provider selection: switch TEST to Keycloak, preserve existing working identity access, roll back to the prior provider and prove no identity records or credentials are destroyed (S16-R003, R008, R009).
  3. Add tests for issuer isolation/allow-list, token validation, JWKS rotation, back-channel logout/session revocation compatibility; ensure no production cutover path is enabled (S22-R053).
  4. Record hosted TEST evidence (run IDs, config snapshot, rollback proof) and keep production identity cutover prohibited.
- **Acceptance evidence ceiling:** MERGED for code/config fixes; identity provider implementation evidence is hosted AWS TEST DEPLOYED_TEST/VERIFIED_TEST (never ACCEPTED)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED — isolated self-hosted Keycloak on AWS TEST with synthetic identities and rollback verification
- **External-approval / production gate:** No production identity cutover; no destruction of identity records/credentials; synthetic users only; secrets out of repo.

#### D-52 — APPROVED_TEST_ONLY

- **Directive scope:** Privileged MFA enrollment/verification with isolated synthetic administrator TEST accounts; preserve authorized admin access; prevent founder lockout.
- **Affected closure32 sections:** S22 SECURITY, PRIVACY AND RECOVERY; S18 CONTROL CENTER AS OPERATIONS WORKSPACE; S16 PASSPORT, IDENTITY AND CONSENT; S21 REGIONAL PORTABILITY
- **Candidate NOT_STARTED rows (10):** `S22-R011`, `S22-R029`, `S22-R030`, `S22-R053`, `S18-R002`, `S18-R003`, `S18-R045`, `S16-R002`, `S16-R003`, `S21-R020`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S22-R012`, `S22-R013`, `S22-R014`, `S16-R026`
- **Candidate repo/area:** mshall/kiorly-clinic `apps/api/src/auth/**` (PrivilegedMfaInterceptor, checkPrivilegedMfa, recovery); mshall/kiorly-marketplace `apps/api/src/**` (admin/ops auth); mshall/kiorly-workspace `_docs/environments/**`, Keycloak/MFA TEST config (no secrets)
- **Next implementation tasks:**
  1. Enroll and verify privileged MFA (TOTP/WebAuthn as supported) with isolated synthetic administrator accounts on AWS TEST; confirm enforcement timing (after authentication, before privileged handlers) and denial responses (401 MFA_SETUP_REQUIRED past grace; 200 after MFA) (S22-R012 extension).
  2. Prove the recovery/break-glass path preserves authorized admin access and cannot lock out the founder: second admin/recovery codes, documented runbook, tested with synthetic accounts; no secrets in logs or repo (S22-R053).
  3. Verify non-privileged and service-account flows are unaffected; negative tests for missing/wrong/replayed MFA factor and for privileged role without MFA.
  4. Record hosted TEST evidence (run IDs, config, redacted enrollment proof); do not enable MFA-gated flags or production identity changes.
- **Acceptance evidence ceiling:** MERGED for code/config fixes; MFA activation evidence is hosted AWS TEST DEPLOYED_TEST/VERIFIED_TEST (never ACCEPTED)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED — synthetic administrator MFA enrollment/verification on isolated AWS TEST
- **External-approval / production gate:** Synthetic admin TEST accounts only; preserve authorized admin access and prevent founder lockout; no production identity/MFA changes; MFA-gated flags need founder gate.

#### D-66 — APPROVED_TEST_ONLY

- **Directive scope:** Passport activity integration using synthetic AWS TEST data only; no real patient activity without separate authorization and privacy controls.
- **Affected closure32 sections:** S16 PASSPORT, IDENTITY AND CONSENT; S11 MARKETPLACE LIQUIDITY, TRUST AND REPEAT USE; S28 DEFENSIBLE CONNECTED CARE; S12 BUSINESS AND MARKETPLACE CONFLICT OF INTEREST; S17 DIGITAL TWIN WITH MEASURABLE UTILITY
- **Candidate NOT_STARTED rows (35):** `S16-R001`, `S16-R012`, `S16-R013`, `S16-R014`, `S16-R018`, `S16-R019`, `S16-R025`, `S16-R027`, `S16-R029`, `S16-R030`, `S16-R031`, `S16-R032`, `S16-R033`, `S16-R034`, `S16-R035`, `S16-R036`, `S16-R037`, `S16-R039`, `S16-R040`, `S16-R042`, `S11-R043`, `S11-R044`, `S11-R045`, `S11-R046`, `S11-R048`, `S11-R051`, `S11-R052`, `S28-R018`, `S28-R028`, `S28-R040`, `S12-R020`, `S12-R021`, `S12-R027`, `S17-R009`, `S17-R010`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S16-R005`, `S16-R006`, `S16-R007`, `S16-R010`, `S16-R011`, `S16-R015`, `S16-R016`, `S16-R017`, `S16-R020`, `S16-R021`, `S16-R022`, `S16-R023`, `S16-R024`, `S16-R026`, `S16-R028`, `S16-R038`, `S16-R041`, `S16-R043`
- **Candidate repo/area:** mshall/kiorly-marketplace `apps/api/src/passport-v2-*/**`, `apps/api/src/passport-care/**` (Passport activity, consent/preferences); mshall/kiorly-clinic `apps/api/src/passport*/**`, `apps/api/src/passport-consent*`; mshall/kiorly-workspace `_docs/environments/**`, `_docs/security/**`
- **Next implementation tasks:**
  1. Activate the Passport activity integration in isolated AWS TEST with synthetic patient identities and synthetic activity only; verify consent/preferences gate activity visibility and record an access audit.
  2. Test end-to-end: activity events surface with provenance/source date/author; withdrawal stops future activity and disclosure (S28-R040; S16-R024 extension); access history recorded (S16-R025); activity does not lock a patient into a provider or obstruct direct contact (S11-R051, R052).
  3. Add a guard/test that non-synthetic sources are blocked in TEST and no real patient activity is ingested/persisted; no production credentials or endpoints.
  4. Record hosted TEST evidence; real patient activity requires separate authorization and privacy controls (D-15/D-78 gates).
- **Acceptance evidence ceiling:** MERGED for code/config fixes; TEST activation evidence is hosted AWS TEST DEPLOYED_TEST/VERIFIED_TEST (never ACCEPTED)
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED — synthetic AWS TEST verification of Passport activity integration and consent gating
- **External-approval / production gate:** Synthetic patient data only; real patient activity prohibited without separate authorization and privacy controls; no production.

#### D-81 — APPROVED_TEST_ONLY

- **Directive scope:** Design and synthetic verification of willingness-to-pay measurements and pricing experiments; real customer experiments and financial collection require separate activation.
- **Affected closure32 sections:** S23 PRICING, PACKAGES AND UNIT ECONOMICS; S30 90-DAY VALIDATION PROGRAM; S24 ACQUISITION THROUGH RETAINED USAGE; S31 ENTERPRISE ACCEPTANCE SCORECARD
- **Candidate NOT_STARTED rows (26):** `S23-R042`, `S23-R043`, `S23-R044`, `S23-R045`, `S23-R046`, `S23-R047`, `S23-R056`, `S23-R057`, `S23-R058`, `S23-R059`, `S23-R060`, `S23-R061`, `S23-R062`, `S23-R063`, `S23-R064`, `S23-R065`, `S23-R066`, `S30-R049`, `S30-R054`, `S30-R056`, `S30-R057`, `S30-R058`, `S24-R048`, `S24-R053`, `S24-R055`, `S31-R035`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S31-R045`, `S31-R046`
- **Candidate repo/area:** mshall/kiorly-workspace `platform/engines/business-metrics.ts`, `_docs/rev23/**`, `platform/qualification/**`, `e2e/test/**`; mshall/kiorly-marketplace `apps/api/src/**` (pricing experiment harness, synthetic fixtures); mshall/kiorly-workspace `_docs/growth/**`
- **Next implementation tasks:**
  1. Design the willingness-to-pay measurement and pricing-experiment protocol: hypotheses, cohorts, price points, sample size, decision criteria and ethical guardrails (no dark patterns, no customer contact) — verified with synthetic data only.
  2. Implement synthetic WTP/pricing-experiment fixtures or harness that simulate acceptance/refusal and produce trial-to-paid/WTP metrics with independently expected values; no real customers, no real collection.
  3. Add tests: scenario calculations deterministic; experiment assignment respects consent/eligibility and never steers patients to paying partners; results labelled SYNTHETIC; no invented WTP data.
  4. Document the separate activation gate for real customer experiments and financial collection; keep disabled by default outside TEST.
- **Acceptance evidence ceiling:** MERGED for code/fixtures; synthetic verification recorded as TEST/FIXTURE_TESTED evidence (never ACCEPTED)
- **Hosted AWS TEST / DEPLOYED verification:** Synthetic AWS TEST verification required if the experiment harness is deployed; otherwise recorded local fixture runs are the ceiling
- **External-approval / production gate:** Real customer experiments and financial collection require separate founder activation; no customer contact; synthetic data only.

### 6.3 APPROVED_POLICY_DIRECTION (12)

#### D-38 — APPROVED_POLICY_DIRECTION

- **Directive scope:** Cloud billing: use existing authorised read-only billing access; manual CSV ingestion when API unavailable; no privileged credentials, no IAM broadening, no public exposure.
- **Affected closure32 sections:** S20 ARCHITECTURE AND UNIT COST; S21 REGIONAL PORTABILITY; S23 PRICING, PACKAGES AND UNIT ECONOMICS
- **Candidate NOT_STARTED rows (18):** `S20-R054`, `S20-R055`, `S20-R056`, `S20-R057`, `S20-R058`, `S20-R059`, `S20-R060`, `S20-R064`, `S20-R069`, `S21-R011`, `S23-R030`, `S23-R031`, `S23-R032`, `S23-R033`, `S23-R034`, `S23-R035`, `S23-R036`, `S23-R037`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S20-R022`, `S20-R065`
- **Candidate repo/area:** mshall/kiorly-workspace `_docs/environments/**`, `infra/tofu/**` (read-only evidence only), `_docs/closure-32/**`; mshall/kiorly-marketplace `apps/api/src/ops/control-center-cost-*` (cost lines consumer, spec only); billing data exports/CSV files kept out of repo (private, no secrets)
- **Next implementation tasks:**
  1. Document the authorised read-only billing access actually available (permission set, scope, owner) with dated evidence; do not request or create privileged credentials, do not broaden IAM, do not expose billing data publicly.
  2. Define a manual CSV-ingestion schema/runbook for periods where the billing API is unavailable (normalise cost lines to available cost categories), with synthetic sample files and reconciliation checks — no real billing secrets in repo.
  3. Map billing sources to the S20 cost-allocation rows (R054–R060) and to product cost lines (S23-R030–R037); mark any figure not backed by a source UNVERIFIED/MODELED — never fabricate measurements.
  4. Escalate any access gap as an external approval request; no provisioning or spend authorised by this decision.
- **Acceptance evidence ceiling:** MERGED (documentation only; `testIds: []` — no code implementation authorised by POLICY_DIRECTION alone)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — no app behaviour is authorised to change; read-only evidence capture is recorded, not deployed
- **External-approval / production gate:** Existing authorised read-only access only; no privileged credentials, no IAM broadening, no public exposure; new access or spend requires separate approval.

#### D-39 — APPROVED_POLICY_DIRECTION

- **Directive scope:** Cost allocation: direct attribution where possible; shared costs via measured resource drivers; explicit unallocated category; internal target ≥95% attributable with transparent reconciliation; no fabricated measurements.
- **Affected closure32 sections:** S20 ARCHITECTURE AND UNIT COST; S23 PRICING, PACKAGES AND UNIT ECONOMICS; S21 REGIONAL PORTABILITY
- **Candidate NOT_STARTED rows (29):** `S20-R053`, `S20-R054`, `S20-R055`, `S20-R056`, `S20-R057`, `S20-R058`, `S20-R059`, `S20-R060`, `S20-R061`, `S20-R062`, `S20-R063`, `S20-R064`, `S23-R030`, `S23-R031`, `S23-R032`, `S23-R033`, `S23-R034`, `S23-R035`, `S23-R036`, `S23-R037`, `S23-R048`, `S23-R049`, `S23-R050`, `S23-R051`, `S23-R052`, `S23-R053`, `S23-R054`, `S23-R055`, `S21-R011`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S20-R022`, `S20-R065`
- **Candidate repo/area:** mshall/kiorly-workspace `_docs/rev23/KX-13_Financial_Model_Unit_Economics.md`, `platform/engines/business-metrics.ts`, `_docs/environments/**`; mshall/kiorly-marketplace `apps/api/src/ops/control-center-cost-*`, `control-center-contribution*` (extend existing cost lines); mshall/kiorly-workspace `_docs/closure-32/**`
- **Next implementation tasks:**
  1. Publish the allocation policy: direct attribution where possible, measured resource drivers for shared costs, explicit `unallocated` category, internal ≥95% attributable target and transparent reconciliation formula (documentation/model).
  2. Prepare the allocation computation spec + seeded fixtures labelled MODELED; never represent modeled values as measured; mark missing evidence UNVERIFIED.
  3. Map each cost line (SMS/WhatsApp, imaging storage/retrieval, heavy migration, specialized connectors, premium support, hardware, extra branches/storage, payment services) to an allocation method, driver and owner (S23-R030–R037; S20-R054–R060).
  4. Reconcile cost totals to available sources only where source data exists (S20-R064); flag gaps to D-38; no real financial or margin claim.
- **Acceptance evidence ceiling:** MERGED (documentation/model only; `testIds: []` — no code implementation authorised by POLICY_DIRECTION alone)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — policy/model artefact; actual figures require source evidence, not hosted deployment
- **External-approval / production gate:** Financial/founder approval for targets and any external representation; no fabricated measurements; internal planning only.

#### D-41 — APPROVED_POLICY_DIRECTION

- **Directive scope:** Database & HA: approve managed DB / scalable HA architecture for future commercial operations; verify Clinic Multi-AZ by read-only evidence; keep TEST cost-efficient; prepare IaC and cost comparisons; do not provision expensive new infra or modify production; preserve Egypt Huawei Cloud / AWS TEST strategy.
- **Affected closure32 sections:** S20 ARCHITECTURE AND UNIT COST; S21 REGIONAL PORTABILITY
- **Candidate NOT_STARTED rows (32):** `S20-R001`, `S20-R002`, `S20-R003`, `S20-R004`, `S20-R005`, `S20-R006`, `S20-R007`, `S20-R008`, `S20-R009`, `S20-R010`, `S20-R011`, `S20-R012`, `S20-R013`, `S20-R014`, `S20-R016`, `S20-R021`, `S20-R023`, `S21-R003`, `S21-R019`, `S21-R020`, `S21-R021`, `S21-R022`, `S21-R023`, `S21-R024`, `S21-R025`, `S21-R026`, `S21-R029`, `S21-R030`, `S21-R031`, `S21-R032`, `S21-R033`, `S21-R034`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S20-R017`, `S20-R027`, `S20-R030`, `S20-R031`, `S20-R032`, `S20-R033`, `S20-R034`, `S20-R035`, `S20-R066`, `S20-R067`, `S20-R068`, `S20-R070`, `S21-R009`
- **Candidate repo/area:** mshall/kiorly-workspace `infra/tofu/**`, `_docs/environments/**`, `_docs/closure-32/discovery/S20_ARCHITECTURE_COST_BASELINE_2026-12-17.md`, `_docs/security/**`
- **Next implementation tasks:**
  1. Capture dated read-only evidence of Clinic database topology/Multi-AZ (describe/list only; no modification) and record gaps against the managed-DB/HA target architecture (S20-R016, R021; S21-R019–R026).
  2. Prepare IaC plan/design and cost comparison for managed DB/HA for future commercial operations while keeping TEST cost-efficient; plan-only, no apply/provisioning (S21-R003, R019–R026, R029, R030; S20-R061–R064).
  3. Preserve the Egypt Huawei Cloud / AWS TEST strategy: document regional parity gaps and plan-only configurations, marking unverified items (Huawei restore, provider approvals, Saudi selection, local compliance) as unverified (S21-R029–R034).
  4. Record the decision/plan in the architecture baseline addendum; any provisioning, spend or production change requires explicit founder approval.
- **Acceptance evidence ceiling:** MERGED (documentation/planning only; `testIds: []` — read-only evidence record); no code implementation claim
- **Hosted AWS TEST / DEPLOYED verification:** NOT REQUIRED for the plan; read-only evidence capture must be dated and recorded
- **External-approval / production gate:** No expensive new infra provisioning, no production modification, no spend without explicit approval; AWS TEST only; external approvals not fabricated.

#### D-42 — APPROVED_POLICY_DIRECTION

- **Directive scope:** Operational ownership: interim accountable founder and engineering owner Mohamed Shall; role placeholders for future on-call/infrastructure/security/database/financial owners; do not invent employees/support coverage.
- **Affected closure32 sections:** S02 EXISTENTIAL RISK REGISTER; S20 ARCHITECTURE AND UNIT COST; S25 SCALABLE SUPPORT; S26 ENGINEERING GOVERNANCE FOR MULTIPLE AGENTS; S32 FOUNDER DECISIONS AND DELIVERY CLOSURE; S30 90-DAY VALIDATION PROGRAM
- **Candidate NOT_STARTED rows (22):** `S02-R001`, `S02-R002`, `S02-R003`, `S02-R004`, `S02-R005`, `S02-R006`, `S02-R007`, `S02-R008`, `S02-R009`, `S02-R010`, `S02-R011`, `S02-R024`, `S02-R027`, `S20-R023`, `S25-R038`, `S25-R039`, `S25-R040`, `S25-R041`, `S25-R044`, `S26-R002`, `S32-R026`, `S30-R012`
- **Candidate repo/area:** mshall/kiorly-workspace `_docs/closure-32/decisions/**`, `_docs/closure-32/deliverables/S02_EXISTENTIAL_RISK_REGISTER_2026-12-17.md` (addendum), `_docs/security/**`, `platform/**` owner registry
- **Next implementation tasks:**
  1. Publish the ownership register: interim accountable founder and engineering owner Mohamed Shall; explicit ROLE PLACEHOLDER entries for future on-call, infrastructure, security, database and financial owners — no invented employees, no claimed 24/7 coverage.
  2. Link ownership fields in S02 owned risks, S20-R023 on-call owners, S26-R002 registry owners and S32-R026 top-ten risk owners to the register; record interim ownership where roles are unfilled.
  3. Record support coverage as interim/unassigned in the support model (S25-R038–R044 inputs); do not claim staffed support or real paging (S02-R027).
  4. Log gaps and hiring/staffing needs as external business decisions; no code changes claimed.
- **Acceptance evidence ceiling:** MERGED (documentation/ownership register only; `testIds: []`)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — ownership/governance artefact
- **External-approval / production gate:** Staffing/hiring and real on-call coverage are external business decisions; do not invent support coverage or named employees.

#### D-56 — APPROVED_POLICY_DIRECTION

- **Directive scope:** Configurable discount approval thresholds (initial planning defaults): Sales Rep 5%, Sales Manager 10%, Commercial Director 20%, Founder/executive case-specific; prevent unauthorized stacking and uncontrolled below-cost pricing.
- **Affected closure32 sections:** S23 PRICING, PACKAGES AND UNIT ECONOMICS; S05 CLINIC OPERATIONS AND PRACTITIONER COMPENSATION; S15 FINANCE THAT OWNERS CAN USE; S24 ACQUISITION THROUGH RETAINED USAGE
- **Candidate NOT_STARTED rows (8):** `S23-R071`, `S23-R072`, `S23-R074`, `S05-R023`, `S05-R048`, `S15-R011`, `S15-R060`, `S24-R046`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S23-R070`
- **Candidate repo/area:** mshall/kiorly-marketplace `apps/api/src/**` (promotions/discounts/service terms); mshall/kiorly-clinic `apps/api/src/promotions/**`, `apps/api/src/billing/**` (discount approvals, invoices); mshall/kiorly-workspace `_docs/**` (commercial policy register)
- **Next implementation tasks:**
  1. Document the discount approval threshold policy as versioned planning defaults: Sales Rep 5%, Sales Manager 10%, Commercial Director 20%, Founder/executive case-specific, with roles, approval evidence and exception process — marked draft/planning until separately approved.
  2. Map existing discount/promotion code paths against the thresholds; identify gaps for unauthorized discount, stacking, below-cost pricing and expiry; record as proposed rules (no code activation under POLICY_DIRECTION alone).
  3. Prepare synthetic fixtures/scenario definitions (unauthorized discount, stacked discount, below-cost, expired discount, refund) for the future implementation tests (S23-R071, R072; S05-R023; S15-R060).
  4. List decisions needed: threshold owner, effective date, audit, below-cost floor; route to founder/commercial approval.
- **Acceptance evidence ceiling:** MERGED (documentation only; `testIds: []` — code implementation requires separate approval)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — policy artefact; no app behaviour change authorised
- **External-approval / production gate:** Founder/commercial approval for thresholds and below-cost policy; never present planning defaults as final contractual terms.

#### D-58 — APPROVED_POLICY_DIRECTION

- **Directive scope:** Hybrid subscription pricing: base organization subscription + configurable included capacity + optional incremental entitlements per product (Clinic org + clinicians; Dental org + clinicians/chairs; Pharmacy branch + POS capacity; Laboratory branch + usage bands; Radiology branch + equipment/usage; Nursing org + active service providers; Enterprise configurable agreement).
- **Affected closure32 sections:** S23 PRICING, PACKAGES AND UNIT ECONOMICS; S14 KIORLY PAY, SUBSCRIPTIONS AND TOP-UP
- **Candidate NOT_STARTED rows (16):** `S23-R007`, `S23-R008`, `S23-R009`, `S23-R010`, `S23-R011`, `S23-R012`, `S23-R013`, `S23-R014`, `S23-R015`, `S23-R018`, `S14-R047`, `S14-R048`, `S14-R049`, `S14-R056`, `S14-R057`, `S14-R058`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S23-R016`, `S23-R017`, `S23-R019`, `S23-R020`, `S23-R021`, `S23-R022`, `S23-R023`, `S23-R025`, `S23-R026`, `S23-R073`
- **Candidate repo/area:** mshall/kiorly-workspace `kiorly-commerce-kernel/**` (PlanCatalog/entitlement model), `_docs/rev23/**`; mshall/kiorly-marketplace `apps/api/src/**` (plans/entitlements); mshall/kiorly-clinic `apps/api/src/entitlements/**`
- **Next implementation tasks:**
  1. Publish the hybrid pricing policy model: base organization subscription + configurable included capacity + optional incremental entitlements per product, with the per-vertical capacity drivers (Clinic org+clinicians; Dental org+clinicians/chairs; Pharmacy branch+POS capacity; Laboratory branch+usage bands; Radiology branch+equipment/usage; Nursing org+active service providers; Enterprise configurable agreement).
  2. Map each product's capacity drivers to the configurable plan/entitlement schema and document proposed defaults and conflicts with the current plan matrix; no live price changes.
  3. Prepare fixture scenarios showing base + included + incremental entitlement/overage computation aligned with S23-R013–R015 and S14-R047–R049; label as MODELED proposals.
  4. Separate policy-only changes from implementation-approved follow-ups (D-59/D-60); record decisions needed (final amounts, packaging, effective dates).
- **Acceptance evidence ceiling:** MERGED (documentation/model only; `testIds: []` — code implementation requires separate approval)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — policy artefact; no app behaviour change authorised
- **External-approval / production gate:** Final pricing/packaging approval by founder; no published prices or live plan changes.

#### D-63 — APPROVED_POLICY_DIRECTION

- **Directive scope:** 90-day standard initial free trial; temporary pause/restoration under configurable policy; founding offer 25% monthly / 40% annual discount; configurable, time-bounded, non-stacking by default; no universal 180-day trials or automatic 24-month price locks; approved exceptions via commercial controls; prevent repeated trial abuse.
- **Affected closure32 sections:** S23 PRICING, PACKAGES AND UNIT ECONOMICS; S14 KIORLY PAY, SUBSCRIPTIONS AND TOP-UP; S24 ACQUISITION THROUGH RETAINED USAGE; S30 90-DAY VALIDATION PROGRAM; S31 ENTERPRISE ACCEPTANCE SCORECARD
- **Candidate NOT_STARTED rows (20):** `S23-R042`, `S23-R043`, `S23-R044`, `S23-R045`, `S23-R046`, `S23-R047`, `S23-R071`, `S23-R072`, `S23-R074`, `S14-R044`, `S14-R046`, `S14-R054`, `S14-R055`, `S14-R057`, `S24-R048`, `S24-R056`, `S24-R057`, `S30-R061`, `S30-R062`, `S31-R035`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S23-R016`, `S23-R070`
- **Candidate repo/area:** mshall/kiorly-workspace `kiorly-commerce-kernel/**` (trial/discount/pause rules), `_docs/rev23/**`, `_docs/growth/**`; mshall/kiorly-marketplace `apps/api/src/**` (subscriptions/plans/promotions); mshall/kiorly-clinic `apps/api/src/subscriptions/**`, `apps/api/src/billing/**`
- **Next implementation tasks:**
  1. Document the trial/pause/founding-offer policy spec: 90-day standard initial trial, configurable pause/restoration, founding offer 25% monthly / 40% annual discount, configurable/time-bounded/non-stacking by default; explicitly exclude universal 180-day trials and automatic 24-month price locks.
  2. Define commercial-control exception path and anti-abuse eligibility for repeated trials (one initial trial per verified organization; identity/verification signals), with synthetic scenarios; real enforcement needs separate implementation approval and privacy review.
  3. Map existing trial/discount/pause code paths and gaps against the policy; any implementation beyond D-60's configurable TEST prices requires separate implementation approval — no live policy activation.
  4. Feed assumptions into unit-economics hypotheses (S23-R043–R047) as labelled scenarios; ensure trial-to-paid metric denominators handle the 3-month trial and extended observation (S24-R048; S30-R061, R062).
- **Acceptance evidence ceiling:** MERGED (documentation/policy/model only; `testIds: []` — code implementation requires separate approval)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — policy artefact; no app behaviour change authorised
- **External-approval / production gate:** Founder/commercial approval for final trial/discount policy; exceptions only via commercial controls; no real discounts/charges.

#### D-64 — APPROVED_POLICY_DIRECTION

- **Directive scope:** Primary acquisition/customer entity is the Provider Organization; identify the authoritative organization system of record; no duplicate provider registries.
- **Affected closure32 sections:** S26 ENGINEERING GOVERNANCE FOR MULTIPLE AGENTS; S24 ACQUISITION THROUGH RETAINED USAGE; S18 CONTROL CENTER AS OPERATIONS WORKSPACE
- **Candidate NOT_STARTED rows (11):** `S24-R001`, `S24-R002`, `S24-R003`, `S24-R004`, `S24-R018`, `S26-R003`, `S26-R004`, `S26-R016`, `S26-R017`, `S26-R018`, `S18-R030`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S20-R028`, `S20-R017`, `S24-R021`, `S24-R022`, `S24-R027`
- **Candidate repo/area:** mshall/kiorly-marketplace `apps/api/src/**` (organizations/providers registry); mshall/kiorly-clinic `apps/api/src/**` (tenants/clinics); mshall/kiorly-workspace `_docs/**` (architecture/entity register), `platform/**`
- **Next implementation tasks:**
  1. Publish the canonical entity definition: Provider Organization is the primary acquisition/customer entity; name the authoritative system of record and owner; list any duplicate provider registries or derived copies and record a consolidation plan (no deletion).
  2. Map the acquisition funnel stages (Lead → Qualified → Signup → Verification → Configuration → Migration → First real transaction → Weekly active → Paying → Retained → Expanded → Referred) to the canonical organization identifier; document dedupe rules (S24-R001–R004, R018).
  3. Reconcile tenant/branch/plan definitions across repos (S26-R016–R018) and record conflicts with owners; reference the S20 duplicate-sources baseline (S18-R030 search by facility).
  4. No code migration/merge of registries without separate implementation approval and data-owner sign-off; no data deletion.
- **Acceptance evidence ceiling:** MERGED (documentation only; `testIds: []` — POLICY_DIRECTION does not authorise code/registry changes)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — policy/entity definition artefact
- **External-approval / production gate:** Data migration/consolidation requires separate approval and explicit data-owner sign-off; no duplicate registry creation, no data loss.

#### D-65 — APPROVED_POLICY_DIRECTION

- **Directive scope:** Versioned active usage per vertical (Clinic completed clinical encounter; Dental completed treatment/procedure; Pharmacy completed sale; Lab completed laboratory service; Radiology completed examination; Nursing completed care visit); 7/30/90-day windows; exclude synthetic data, cancelled transactions, automated events, mere authentication.
- **Affected closure32 sections:** S24 ACQUISITION THROUGH RETAINED USAGE; S31 ENTERPRISE ACCEPTANCE SCORECARD; S05 CLINIC OPERATIONS AND PRACTITIONER COMPENSATION; S06 PHARMACY AND HARDWARE; S07 DENTAL AS A SPECIALTY; S08 LABORATORY TRACEABILITY; S09 RADIOLOGY AND COST; S10 NURSING AND HOME CARE
- **Candidate NOT_STARTED rows (48):** `S24-R030`, `S24-R031`, `S24-R032`, `S24-R033`, `S24-R034`, `S24-R035`, `S24-R036`, `S24-R037`, `S24-R038`, `S24-R039`, `S24-R040`, `S24-R041`, `S24-R042`, `S24-R043`, `S24-R044`, `S24-R045`, `S24-R046`, `S24-R047`, `S24-R048`, `S24-R049`, `S24-R050`, `S24-R051`, `S24-R052`, `S24-R053`, `S24-R054`, `S24-R055`, `S24-R058`, `S24-R059`, `S24-R062`, `S24-R063`, `S24-R064`, `S31-R002`, `S31-R003`, `S31-R004`, `S31-R005`, `S31-R006`, `S31-R007`, `S31-R008`, `S31-R009`, `S31-R010`, `S31-R011`, `S31-R012`, `S31-R013`, `S31-R014`, `S31-R015`, `S31-R018`, `S31-R019`, `S31-R020`
- **Candidate repo/area:** mshall/kiorly-workspace `platform/engines/business-metrics.ts`, `_docs/growth/**`, `_docs/closure-32/**`; mshall/kiorly-marketplace `apps/api/src/**` (growth/analytics metrics); per-vertical event sources: `mshall/kiorly-clinic` (encounter), `kiorly-dental` (treatment), `kiorly-pharmacy` (sale), `kiorly-lab` (lab service), `kiorly-radiology` (examination), `mshall/kiorly-clinic` (care visit)
- **Next implementation tasks:**
  1. Publish Active Usage Definition v1 per vertical: Clinic completed clinical encounter; Dental completed treatment/procedure; Pharmacy completed sale; Lab completed laboratory service; Radiology completed examination; Nursing completed care visit; 7/30/90-day windows; exclusions for synthetic tenants, cancelled transactions, automated events, duplicates, voids and mere authentication (S24-R030–R040).
  2. Specify each metric record (definition, numerator, denominator, exclusions, source, time zone, segmentation, observation window, minimum evidence, timestamp, owner, target, confidence) and a human-readable scorecard layout (S31-R002–R015, R018–R020).
  3. Prepare synthetic counting fixtures per vertical with known expected counts, ensuring excluded events do not count and currently-active vs last-active are shown separately (S24-R041, R058, R062, R063); mark unimplemented measurement as PROPOSED.
  4. Record this as policy definition: code implementation of counting is only authorised where another decision (D-71/D-80) covers it; otherwise request implementation approval before writing production code; no published usage claims.
- **Acceptance evidence ceiling:** MERGED (documentation/definition only; `testIds: []`) — code measurement needs separate implementation approval
- **Hosted AWS TEST / DEPLOYED verification:** N/A for the definition; actual counts require source evidence and later verification
- **External-approval / production gate:** No real customer data; no fabricated metrics; no published usage claims without field evidence.

#### D-74 — APPROVED_POLICY_DIRECTION

- **Directive scope:** Structured stop/defer register as governance mechanism; evaluate all 13 identified items individually; NOT blanket approval to delete/retire existing functionality.
- **Affected closure32 sections:** S29 STOP AND DEFER RULES; S32 FOUNDER DECISIONS AND DELIVERY CLOSURE; S26 ENGINEERING GOVERNANCE FOR MULTIPLE AGENTS; S02 EXISTENTIAL RISK REGISTER
- **Candidate NOT_STARTED rows (17):** `S29-R015`, `S29-R016`, `S29-R017`, `S29-R018`, `S29-R026`, `S29-R027`, `S29-R028`, `S32-R028`, `S32-R029`, `S32-R030`, `S32-R031`, `S32-R032`, `S26-R027`, `S26-R028`, `S26-R029`, `S02-R002`, `S02-R003`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S29-R001`, `S29-R002`, `S29-R003`, `S29-R004`, `S29-R005`, `S29-R006`, `S29-R007`, `S29-R008`, `S29-R009`, `S29-R010`, `S29-R011`, `S29-R012`, `S29-R013`, `S29-R014`, `S29-R019`, `S29-R020`, `S29-R021`, `S29-R022`, `S29-R023`, `S29-R024`, `S29-R025`
- **Candidate repo/area:** mshall/kiorly-workspace `_docs/closure-32/decisions/SPECULATIVE_EXPANSION_DECISION_REGISTER.md` (addendum), `_docs/closure-32/decisions/**` (stop/defer register); no application code
- **Next implementation tasks:**
  1. Convert the speculative-expansion register and its 13 SE items into a structured stop/defer register: per-item status (candidate KEEP/SIMPLIFY/FIX/TEST/DEFER/RETIRE_WITH_REASON), owner, evidence, review date; evaluate all 13 individually — no blanket approval.
  2. Record the guardrail explicitly: D-74 is not approval to delete or retire existing functionality or data; any retirement requires D-86 verdict plus separate authorization; preserve approved functionality/data (S29-R016; S26-R027–R029).
  3. Add simplification verification checklist entries (critical task, accessible alternative, contractual entitlement) for future proposals (S29-R026–R028); link to D-76 implementation.
  4. Link register to the authoritative founder decision register (D-85) and D-75 reopen procedure; publish dated version.
- **Acceptance evidence ceiling:** MERGED (documentation/register only; `testIds: []` — no code or deletion authorised)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — governance artefact
- **External-approval / production gate:** Deletion/retirement of active functionality or data requires separate founder authorization; no removal of existing products; do not terminate other agents.

#### D-75 — APPROVED_POLICY_DIRECTION

- **Directive scope:** Reopen deferred capabilities on evidenced customer demand, safety, cost, regulatory obligation or measurable operational requirement.
- **Affected closure32 sections:** S29 STOP AND DEFER RULES; S32 FOUNDER DECISIONS AND DELIVERY CLOSURE; S02 EXISTENTIAL RISK REGISTER; S30 90-DAY VALIDATION PROGRAM
- **Candidate NOT_STARTED rows (11):** `S29-R015`, `S29-R016`, `S29-R017`, `S29-R018`, `S29-R026`, `S29-R027`, `S29-R028`, `S32-R017`, `S02-R012`, `S02-R013`, `S30-R049`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S29-R001`, `S29-R025`
- **Candidate repo/area:** mshall/kiorly-workspace `_docs/closure-32/decisions/**` (registers), `_docs/**`
- **Next implementation tasks:**
  1. Define the reopen-request procedure and evidence schema: evidenced customer demand, safety, cost, regulatory obligation or measurable operational requirement; require accountable owner and explicit decision record — no reopen without evidence.
  2. Extend the stop/defer register fields with state (ACTIVE / DEFERRED / REOPENED / RETIRED), evidence links, reopen date and decision owner; log events append-only (D-74 register).
  3. Review deferred items against available evidence and record decisions/status; do not change code or data.
  4. Reference in the strategic hypothesis/decision register (D-83/D-85).
- **Acceptance evidence ceiling:** MERGED (documentation/register only; `testIds: []`)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — governance artefact
- **External-approval / production gate:** Founder decision required per reopen; no code/data change under this policy; evidence required.

#### D-82 — APPROVED_POLICY_DIRECTION

- **Directive scope:** Primary initial commercial launch segment: small and medium-sized private outpatient clinics in Egypt; secondary segments Dental, Pharmacy, Laboratory, Radiology, Nursing; all six products remain in engineering scope; founder owner Mohamed Shall.
- **Affected closure32 sections:** S01 EXECUTIVE REALITY CHECK; S03 PRODUCT IDENTITY AND VALUE; S32 FOUNDER DECISIONS AND DELIVERY CLOSURE; S23 PRICING, PACKAGES AND UNIT ECONOMICS; S24 ACQUISITION THROUGH RETAINED USAGE; S28 DEFENSIBLE CONNECTED CARE
- **Candidate NOT_STARTED rows (32):** `S01-R024`, `S03-R001`, `S03-R002`, `S03-R003`, `S03-R004`, `S03-R005`, `S03-R006`, `S03-R007`, `S03-R008`, `S03-R009`, `S03-R010`, `S03-R011`, `S03-R012`, `S03-R013`, `S03-R014`, `S03-R015`, `S03-R016`, `S03-R017`, `S03-R018`, `S32-R005`, `S32-R006`, `S23-R007`, `S23-R008`, `S23-R009`, `S23-R010`, `S23-R011`, `S23-R012`, `S24-R001`, `S24-R002`, `S24-R003`, `S24-R004`, `S28-R039`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S01-R001`
- **Candidate repo/area:** mshall/kiorly-workspace `_docs/**` (launch strategy, value proposition register), `_docs/rev23/KX-14_GTM_Marketing_Plan.md`; product web landing content in `mshall/kiorly-marketplace` `apps/web/src/**` / vertical apps (docs/copy only, no commercial GA claim)
- **Next implementation tasks:**
  1. Publish the launch-segment decision record: primary initial commercial launch segment = small and medium-sized private outpatient clinics in Egypt; secondary = Dental, Pharmacy, Laboratory, Radiology, Nursing; all six products remain in engineering scope; owner Mohamed Shall; review date.
  2. Align landing/value-proposition, pilot-ranking and cohort docs to the primary segment; tag secondary segments as engineering scope only (no GTM commitment); no invented statistics/testimonials/superlatives (S03-R016–R018).
  3. Reconcile S01 launch wedge/S30 cohort/S23 buyer segments with this decision; identify conflicts for the founder to resolve; no code changes beyond docs/copy.
  4. Keep commercial publication and pricing claims behind founder approval; no market traction claim.
- **Acceptance evidence ceiling:** MERGED (documentation/policy only; `testIds: []`)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — strategy artefact; no app behaviour change authorised
- **External-approval / production gate:** Marketing/commercial publication approval by founder; no invented traction or published prices.

### 6.4 APPROVED_PLANNING_ONLY (6)

#### D-40 — APPROVED_PLANNING_ONLY

- **Directive scope:** Disaster recovery engineering objectives: financial transactions RPO 0 / RTO 15 min; identity & Passport RPO 5 / RTO 30; medical records/booking/inventory/financial management RPO 5 / RTO 30; provider websites RPO 1h / RTO 2h; analytics RPO 24h / RTO 8h; authorised isolated synthetic restore drills; no achieved claim without measured evidence.
- **Affected closure32 sections:** S22 SECURITY, PRIVACY AND RECOVERY; S20 ARCHITECTURE AND UNIT COST; S21 REGIONAL PORTABILITY; S27 ENTERPRISE QUALIFICATION; S31 ENTERPRISE ACCEPTANCE SCORECARD
- **Candidate NOT_STARTED rows (16):** `S22-R044`, `S22-R045`, `S22-R046`, `S22-R047`, `S22-R048`, `S22-R049`, `S22-R051`, `S22-R052`, `S22-R053`, `S20-R021`, `S21-R007`, `S21-R021`, `S21-R026`, `S21-R031`, `S27-R026`, `S31-R026`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S22-R050`, `S20-R027`
- **Candidate repo/area:** mshall/kiorly-workspace `platform/qualification/dr/**`, `platform/ops/**`, `infra/tofu/**`, `_docs/environments/**`, `_docs/security/**`
- **Next implementation tasks:**
  1. Publish the domain-by-domain DR objective table with the exact RPO/RTO objectives (financial transactions 0/15m; identity & Passport 5m/30m; medical records, booking, inventory, financial management 5m/30m; provider websites 1h/2h; analytics 24h/8h), owner and required evidence per domain.
  2. Prepare the authorised isolated synthetic restore-drill plan/runbook (separate isolated destination, synthetic backups only, cleanup, measurement timestamps); do not claim achieved RPO/RTO until measured drill evidence exists.
  3. Prepare drill harness/measurement template and fixtures in `platform/qualification/dr` (dry-run/mocked synthesis only) covering R044–R049 metrics; identify domains missing backups/restore evidence (S20-R021, S21-R007, R021, R026, R031; S27-R026, S31-R026).
  4. Record planned drills as planning evidence only; executing an isolated synthetic restore drill needs explicit authorization; no production restore or production data.
- **Acceptance evidence ceiling:** MERGED (planning documentation only; `testIds: []`) — no achieved RPO/RTO claim; drill results require hosted isolated synthetic evidence
- **Hosted AWS TEST / DEPLOYED verification:** REQUIRED ONLY AFTER an authorised isolated synthetic restore drill is executed; planning artefacts require no hosted verification
- **External-approval / production gate:** Isolated synthetic drills only, explicit authorization; no production data/modification; no achieved RPO/RTO or DR certification claim without measured evidence.

#### D-57 — APPROVED_PLANNING_ONLY

- **Directive scope:** 75% gross margin internal planning objective; calculate break-even and actual contribution margin per product/segment; not represented as achieved.
- **Affected closure32 sections:** S23 PRICING, PACKAGES AND UNIT ECONOMICS; S31 ENTERPRISE ACCEPTANCE SCORECARD; S20 ARCHITECTURE AND UNIT COST
- **Candidate NOT_STARTED rows (27):** `S23-R048`, `S23-R049`, `S23-R050`, `S23-R051`, `S23-R052`, `S23-R053`, `S23-R054`, `S23-R055`, `S23-R056`, `S23-R057`, `S23-R058`, `S23-R059`, `S23-R060`, `S23-R061`, `S23-R062`, `S23-R063`, `S23-R064`, `S23-R065`, `S23-R066`, `S23-R067`, `S23-R068`, `S23-R069`, `S23-R074`, `S31-R036`, `S20-R061`, `S20-R062`, `S20-R063`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S23-R073`, `S20-R065`
- **Candidate repo/area:** mshall/kiorly-workspace `_docs/rev23/KX-13_Financial_Model_Unit_Economics.md`, `platform/engines/business-metrics.ts`, `_docs/closure-32/**`
- **Next implementation tasks:**
  1. Extend the unit-economics model with break-even floor, 75% internal gross-margin target and sensitivity analysis — MODELED and labelled, not achieved; show formulas and editable assumptions.
  2. Calculate contribution margin per product/segment from the model; where actuals are unavailable mark UNVERIFIED/MODELED and never represent as achieved.
  3. Reconcile the EGP 500 fixture (cost 360, contribution 140, monthly equivalent 300 after 40% discount) with independent hand-calculation tests; cover cost lines and variable/fixed split (S23-R048–R069).
  4. Link S31-R036 target as internal planning objective only; no published or external pricing/margin claim.
- **Acceptance evidence ceiling:** MERGED (model/documentation only; `testIds: []`) — no achieved-margin claim
- **Hosted AWS TEST / DEPLOYED verification:** N/A — planning model; actuals require source evidence, not deployment
- **External-approval / production gate:** Finance/founder approval before external claims; internal planning only; no fabricated measurements.

#### D-70 — APPROVED_PLANNING_ONLY

- **Directive scope:** Support SLA policy prepared and tested (internal pilot objectives: critical 15-min ack; high 2h; normal 1 business day; general 2 business days); no published contractual commitments before staffing validation and secondary approval.
- **Affected closure32 sections:** S25 SCALABLE SUPPORT; S31 ENTERPRISE ACCEPTANCE SCORECARD; S18 CONTROL CENTER AS OPERATIONS WORKSPACE
- **Candidate NOT_STARTED rows (11):** `S25-R038`, `S25-R039`, `S25-R040`, `S25-R041`, `S25-R042`, `S25-R043`, `S25-R044`, `S31-R038`, `S31-R040`, `S31-R041`, `S18-R013`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S25-R026`, `S25-R027`, `S25-R014`
- **Candidate repo/area:** mshall/kiorly-marketplace `apps/api/src/ops/**`, support SLA engine, `_docs/**` (SLA policy draft); mshall/kiorly-clinic `apps/api/src/support/**` (SLA clocks/calendar); mshall/kiorly-workspace `_docs/**`
- **Next implementation tasks:**
  1. Prepare the Support SLA policy draft v0 with internal pilot objectives (critical 15-min ack; high 2h; normal 1 business day; general 2 business days), escalation and business-calendar handling; explicitly marked internal draft, not contractual/public.
  2. Test SLA clock behaviour with synthetic tickets in code+tests where the existing SLA engine supports it (business hours/timezone, pause, breach, escalation) — extend merged S25-R026/R027.
  3. Model staffing capacity/seasonality/deflection to validate whether targets are staffable using seeded, reproducible inputs (S25-R038–R044); measure reopen rate, satisfaction and actual workload; no capacity claim without evidence.
  4. Define the secondary approval + staffing validation gate before any published commitment; no real paging or customer obligations.
- **Acceptance evidence ceiling:** MERGED (documentation/fixtures only; `testIds: []`) for the plan; any existing-SLA-engine test additions at most MERGED (code+tests)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — planning artefact; no published SLA claim
- **External-approval / production gate:** Secondary approval and staffing validation required before publishing any SLA; no contractual commitments; no real paging.

#### D-77 — APPROVED_PLANNING_ONLY

- **Directive scope:** S30 planning cohort of 28 providers: 10 Clinics, 5 Dental, 5 Pharmacies, 3 Laboratories, 2 Radiology, 3 Nursing; reconcile older conflicting cohort definitions.
- **Affected closure32 sections:** S30 90-DAY VALIDATION PROGRAM; S32 FOUNDER DECISIONS AND DELIVERY CLOSURE
- **Candidate NOT_STARTED rows (28):** `S30-R024`, `S30-R025`, `S30-R026`, `S30-R027`, `S30-R028`, `S30-R029`, `S30-R030`, `S30-R031`, `S30-R032`, `S30-R033`, `S30-R034`, `S30-R035`, `S30-R036`, `S30-R037`, `S30-R038`, `S30-R039`, `S30-R040`, `S30-R041`, `S30-R042`, `S30-R043`, `S30-R044`, `S30-R059`, `S30-R060`, `S30-R061`, `S30-R062`, `S32-R005`, `S32-R006`, `S32-R007`
- **Candidate repo/area:** mshall/kiorly-workspace `_docs/closure-32/discovery/S30_BASELINE_2026-12-17.md` (addendum), `_docs/**`; no application code
- **Next implementation tasks:**
  1. Publish the reconciled planning cohort definition: 28 providers = Clinics 10, Dental 5, Pharmacies 5, Laboratories 3, Radiology 2, Nursing 3; mark as planning assumption only (not enrolled), cite and supersede older conflicting cohort definitions.
  2. Prepare controlled-pilot plan artefacts as dry-run/synthetic plans: eligibility, informed participation, onboarding, roles, training, task scripts, escalation, stop conditions, data controls, fallback, exit/export, weekly review (S30-R032–R043).
  3. Specify cohort maturity rules (actual activation date per org, full observation windows for late joiners, incomplete cohorts not mature) (S30-R059–R062).
  4. Keep the real-pilot activation gate closed (D-78); no customer contact or real enrollment.
- **Acceptance evidence ceiling:** MERGED (planning documentation only; `testIds: []`)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — planning artefact; no real enrollment
- **External-approval / production gate:** Real enrollment/live operations require separate founder-controlled authorization (D-78); no customer contact.

#### D-78 — APPROVED_PLANNING_ONLY

- **Directive scope:** Real enrollment and live healthcare operations NOT authorized through this directive; prepare workflows with synthetic data; separate explicit founder-controlled real-pilot activation gate.
- **Affected closure32 sections:** S30 90-DAY VALIDATION PROGRAM; S27 ENTERPRISE QUALIFICATION; S31 ENTERPRISE ACCEPTANCE SCORECARD; S32 FOUNDER DECISIONS AND DELIVERY CLOSURE
- **Candidate NOT_STARTED rows (31):** `S30-R032`, `S30-R033`, `S30-R034`, `S30-R035`, `S30-R036`, `S30-R037`, `S30-R038`, `S30-R039`, `S30-R040`, `S30-R041`, `S30-R042`, `S30-R043`, `S30-R044`, `S30-R045`, `S30-R046`, `S30-R047`, `S30-R048`, `S30-R058`, `S27-R014`, `S27-R015`, `S27-R071`, `S27-R072`, `S31-R047`, `S31-R048`, `S32-R028`, `S32-R029`, `S32-R030`, `S32-R031`, `S32-R032`, `S32-R033`, `S32-R034`
- **Candidate repo/area:** mshall/kiorly-workspace `_docs/environments/**`, `_docs/closure-32/**`, `platform/qualification/**` (synthetic harness), `platform/test/**`
- **Next implementation tasks:**
  1. Document the real-pilot activation gate: explicit written founder authorization, prerequisites (safety gates, data controls, DPO/legal/clinical approvals, staffing/fallback), rollback and revocation; status CLOSED by default; no enrollment or live operations.
  2. Prepare the synthetic workflow runbook and fixtures for 28 fictional tenants (S30-R044) across roles/tasks; verify no real customer contact or real data.
  3. Add/verify TEST-only guardrails: synthetic data only; no real patient data/payments/messages; no live load testing (S27-R071); lab/simulated sessions cannot establish field metrics (S27-R072).
  4. Record separate readiness axes and evidence labels so green engineering cannot imply pilot eligibility or commercial launch proven (S32-R028–R034; S31-R047, R048).
- **Acceptance evidence ceiling:** MERGED (planning documentation + synthetic fixtures only; `testIds: []`) — no real activation
- **Hosted AWS TEST / DEPLOYED verification:** Synthetic AWS TEST workflows allowed and required only for synthetic verification; real enrollment/live operations NOT authorized
- **External-approval / production gate:** Explicit founder-controlled real-pilot activation gate required; DPO/legal/clinical approvals external; no real customer data or contact.

#### D-79 — APPROVED_PLANNING_ONLY

- **Directive scope:** 90-day validation programme: days 1–14 onboarding/migration/training; 15–30 usability/operational activation; 31–60 retention/workflow adoption/reliability; 61–90 commercial validation/willingness to pay.
- **Affected closure32 sections:** S30 90-DAY VALIDATION PROGRAM; S32 FOUNDER DECISIONS AND DELIVERY CLOSURE; S31 ENTERPRISE ACCEPTANCE SCORECARD; S27 ENTERPRISE QUALIFICATION
- **Candidate NOT_STARTED rows (92):** `S30-R001`, `S30-R002`, `S30-R003`, `S30-R004`, `S30-R005`, `S30-R006`, `S30-R007`, `S30-R008`, `S30-R009`, `S30-R010`, `S30-R011`, `S30-R012`, `S30-R013`, `S30-R014`, `S30-R015`, `S30-R016`, `S30-R017`, `S30-R018`, `S30-R019`, `S30-R020`, `S30-R021`, `S30-R022`, `S30-R023`, `S30-R024`, `S30-R025`, `S30-R026`, `S30-R027`, `S30-R028`, `S30-R029`, `S30-R030`, `S30-R031`, `S30-R032`, `S30-R033`, `S30-R034`, `S30-R035`, `S30-R036`, `S30-R037`, `S30-R038`, `S30-R039`, `S30-R040`, `S30-R041`, `S30-R042`, `S30-R043`, `S30-R044`, `S30-R045`, `S30-R046`, `S30-R047`, `S30-R048`, `S30-R049`, `S30-R050`, `S30-R051`, `S30-R052`, `S30-R053`, `S30-R054`, `S30-R055`, `S30-R056`, `S30-R057`, `S30-R058`, `S30-R059`, `S30-R060`, `S30-R061`, `S30-R062`, `S32-R008`, `S32-R009`, `S32-R010`, `S32-R011`, `S32-R012`, `S32-R013`, `S32-R014`, `S32-R015`, `S32-R016`, `S32-R017`, `S32-R018`, `S31-R031`, `S31-R032`, `S31-R033`, `S31-R034`, `S31-R035`, `S31-R036`, `S31-R037`, `S31-R038`, `S31-R039`, `S31-R040`, `S31-R041`, `S31-R042`, `S31-R043`, `S31-R044`, `S27-R047`, `S27-R048`, `S27-R049`, `S27-R050`, `S27-R051`
- **Existing MERGED foundation to extend/re-verify (not re-claimed here):** `S31-R001`, `S31-R016`, `S31-R017`, `S31-R045`, `S31-R046`
- **Candidate repo/area:** mshall/kiorly-workspace `_docs/closure-32/discovery/S30_BASELINE_2026-12-17.md`, `_docs/closure-32/**`, `platform/qualification/closure32/**` (acceptance scorecard)
- **Next implementation tasks:**
  1. Publish the versioned 90-day validation programme plan aligned to D-79 windows (onboarding/migration/training; usability/operational activation; retention/workflow adoption/reliability; commercial validation/willingness to pay); reconcile the D-79 'days 1–14' wording against manifest S30 'Days 1–15' rows as a recorded reconciliation item — do not silently edit manifest rows.
  2. Prepare the measurement plan with cohort activation dates and extension rules (D-80 overlap), explicit denominators and maturity; do not invent elapsed time (S30-R005).
  3. Prepare decision templates and interview guides without contacting customers (S30-R056–R058); calendar periods are planning windows and never grant automatic approval (S30-R001, R002).
  4. Map each S30 row to owner/evidence source and maturity; plan-only, no customer contact or real enrollment.
- **Acceptance evidence ceiling:** MERGED (planning documentation only; `testIds: []`)
- **Hosted AWS TEST / DEPLOYED verification:** N/A — planning window artefact; field evidence requires real authorised programme later
- **External-approval / production gate:** No customer contact/real enrollment without separate founder authorization (D-78); calendar periods do not grant approvals.

## 7. JSON companion and verification

- `_docs/closure-32/decisions/DIRECTIVE_IMPLEMENTATION_BACKLOG_2026-12-19.json` mirrors every decision (ID, classification, scope, sections, candidateRows, extendsMergedRows, repoAreas, tasks, evidenceCeiling, hostedTest, productionGate), the section consequences and the first-wave/later-wave split.
- **Validation built into this document's generation:** all 63 directive IDs present once; every classification equals the directive table (33/12/12/6); every candidate row exists in the manifest and is `NOT_STARTED`; every `extendsMerged` row exists and is `MERGED`; every section id valid; every decision has 1–4 tasks; first-wave decisions/rows validated and non-overlapping.
- **Manifest effect: none.** Manifest sha256 remains `2d8460b9e1ecd237ecbf3d47b456dd4c938e3d8d6785e9d8446c649542e86220`; counts remain 2,101 rows, 366 MERGED / 1,735 NOT_STARTED. No manifest, status, scorecard, ledger, register, founder report, source or test file was edited for this backlog.
- **Verification run (W307):** `node --test platform/test/closure32-manifest-integrity.test.ts` → 4 pass / 0 fail; `git diff --check` clean.
- **Non-goals:** this backlog is not an evidence pass, does not deploy, does not enable any flag, does not change any price, does not approve any code, does not grant any external approval and does not convert an approval into a manifest state.
