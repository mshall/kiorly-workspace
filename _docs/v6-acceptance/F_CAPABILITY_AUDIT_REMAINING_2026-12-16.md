# F remaining capability audit — F15, F16, F22 (and F08/F17/F18 re-check) — 16 December 2026

Scope: follow-up, read-only audit of the three F rows that the round-34 audit left `NOT_AUDITED`
(F15 Provider Demand Map, F16 Corporate Healthcare Contracts, F22 Customer Implementation Workspace),
plus a light re-check of the three rows it recorded `NOT_FOUND_IN_READ_ONLY_SCAN` (F08, F17, F18).
This document records what exists in code at the revisions below and what does **not**. It does not
edit the closure register, does not edit any other file, and does not claim any capability is
implemented, wired end-to-end, tested at journey level, or deployed.

Prior audit: `_docs/v6-acceptance/F_CAPABILITY_AUDIT_2026-12-16.md`.
Register rows read at `_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:214,224,228` (F15/F16/F22) and
`:219,223,224` (F08/F17/F18).

## Sources inspected

| Label | Checkout / revision | Used for |
|---|---|---|
| `workspace` | this worktree `swarm/f-remaining-audit` at `0735722c` (origin/main) | `platform/engines`, `platform/test`, `kiorly-commerce-kernel/src` |
| `clinic` | `/Users/shall/Documents/Peraonal/Work/kx-depth/v6-clinic-entitlement-limits` at `e2e3d6ba` | `apps/api/src`, `apps/web/src`, `apps/api/prisma/schema.prisma` |
| `account` | `/Users/shall/Documents/Peraonal/Work/kx-depth/v6-account-login-sync` at `604a4cf` (branch `v6/unified-login-sync`) | `apps/dev-idp`, `apps/kiorly-home`, `apps/kiorly-site`, `apps/passport-ui`, `packages/*` |

Revision note: the clinic checkout has advanced since the round-34 audit (`de3ed7c0` → `e2e3d6ba`);
account is unchanged (`604a4cf`); workspace is read at the round-35 base `0735722c` instead of
`d90880f0`. Line numbers are from the revisions above and may drift on later commits.

Method: targeted `grep`/`glob` across the three checkouts plus direct reads of every quoted hit;
external checkouts were read only. A filename, a directory name or a single generic word is never
treated as capability evidence — the quoted phrase or symbol is the receipt. `NOT_FOUND_IN_READ_ONLY_SCAN`
means not found in the repositories/paths named in the row; it is not proof of absence elsewhere.

## Verdict summary

| Verdict | Count | F ids |
|---|---:|---|
| `EXISTS_CANDIDATE` | 0 | — |
| `PARTIAL` | 3 | F15, F16, F22 |
| `NOT_FOUND_IN_READ_ONLY_SCAN` | 3 | F08, F17, F18 (unchanged on re-check) |
| `NOT_AUDITED` | 0 | — |

No F row remains `NOT_AUDITED` after this pass. F15/F16/F22 are now audited and each has a concrete
partial surface plus a stated gap; none is an acceptance pass. F08/F17/F18 remain
`NOT_FOUND_IN_READ_ONLY_SCAN` at the newer revisions.

## F15 — Provider Demand Map → `PARTIAL`

Register (`CLOSURE_REGISTER_V6.md:221`): owner `marketplace + CC`; reuse demand aggregation;
acceptance focus "suppress small groups, added supply vs fulfilled demand".

Evidence found:

| Receipt | Quoted evidence |
|---|---|
| `workspace:platform/engines/erx-analytics-guard.ts:4` | `export const K_ANONYMITY_FLOOR = 10;` — "The k floor matches the Platform analytics floor (k = 10)" (`:3`). |
| `workspace:platform/engines/erx-analytics-guard.ts:50-53` | `/** Drops cells below the floor (suppression) instead of refusing the whole result; the caller still runs guardAnalyticsQuery on the query shape. */` … `export function suppressSmallCells<T extends { n: number }>(cells: readonly T[]): { shown: T[]; suppressed: number }` … `const shown = cells.filter((c) => c.n >= K_ANONYMITY_FLOOR);` |
| `workspace:platform/engines/erx-analytics-guard.ts:30,44-45` | `GuardReason = … "SMALL_CELL" \| "CELL_SIZE_MISSING" …`; `if (!q.cellSizes \|\| q.cellSizes.length === 0) r.add("CELL_SIZE_MISSING"); else if (q.cellSizes.some((n) => !(n >= K_ANONYMITY_FLOOR))) r.add("SMALL_CELL");` |
| `workspace:platform/test/erx-analytics-guard.test.ts:30` | `assert.deepEqual(suppressSmallCells([{ n: 9 }, { n: 10 }, { n: 3 }]), { shown: [{ n: 10 }], suppressed: 2 });` |
| `clinic:apps/api/src/marketplace/kiorly-overview.ts:28,31-34` | `export type MarketplaceOverviewDay = { date: string; views: number; bookings: number; attended: number };` and `MarketplaceOverviewFigures = { profileViews: number; bookings: number; bookingsByChannel: …; attended: number; noShows: number; cancelled: number; newPatients: number; … daily: MarketplaceOverviewDay[] }` — per-clinic views, bookings and attended demand. |
| `clinic:apps/api/src/marketplace/kiorly-overview.service.ts:59` | `Performance for one branch, or the whole organization when clinicId is omitted / all.` (single tenant's marketplace performance, not a cross-provider map). |
| `clinic:apps/api/src/marketplace/adoption-signals.core.ts:2,32` | `CLOSE-020 — Clinic (+ Nurse) standalone workflow adoption aggregates (privacy-preserving).`; `guards: { aggregateCountsOnly: true, noPatientOrStaffIdentifiers: true }` — supply-side adoption snapshot, not demand. |

Not counted as F15 evidence (false friends checked): `workspace:platform/engines/fi-twin.ts:27`
(`interface Drivers { price: number; demand: number; capacity: number; … }`) and
`clinic:apps/api/src/financial-intelligence/command-center.service.ts:177` are what-if financial
scenario inputs, not provider demand aggregation; `workspace:platform/engines/workforce-plan.ts:42,51`
is staff demand estimation.

Gap / next: there is **no provider demand map** in the scanned code — no aggregation of demand
across providers, no "added supply vs fulfilled demand" comparison, and no demand-specific
suppression policy. What exists is one reusable generic privacy primitive (`suppressSmallCells` /
`guardAnalyticsQuery`, k floor 10, currently scoped to e-prescription product analytics) and one
tenant-scoped marketplace overview (profile views → bookings → attended). Next: audit the dedicated
marketplace/CC checkout (outside this pass) before any build decision; then compose a provider demand
map from intake/search/unmet-demand signals and the marketplace overview, apply the existing k ≥ 10
cell-suppression rule to every cut (including added-supply and fulfilled-demand cells), and test that
small groups are suppressed rather than rounded or dropped silently.

## F16 — Corporate Healthcare Contracts → `PARTIAL`

Register (`CLOSURE_REGISTER_V6.md:222`): owner `marketplace/products`; reuse corporate contracts;
acceptance focus "version rate cards, eligibility, retroactive amendments".

Evidence found (all in the clinic checkout unless labelled):

| Receipt | Quoted evidence |
|---|---|
| `clinic:apps/api/prisma/schema.prisma:4091-4097` | `model PayerCompany { … nameEn String; nameAr String; contractRef String?; active Boolean @default(true); contractPrices ContractServicePrice[]; … plans PayerPlan[] }` — a payer/TPA register with a free-text contract reference. |
| `clinic:apps/api/prisma/schema.prisma:4309-4320` | `model ContractServicePrice { tenantId String; payerCompanyId String; catalogItemId String; amount Decimal; currency String; effectiveFrom DateTime @db.Date; effectiveTo DateTime? @db.Date; patientCopayPercent Decimal @default(0) }` — effective-dated payer-wide contracted price. |
| `clinic:apps/api/prisma/schema.prisma:8711-8730,8736-8754` | `model PayerPlan { … coverageBps Int; copayMinor Int?; annualLimitMinor Int?; preauthRequired String[]; excludedServices String[]; isDefault Boolean; active Boolean; … }`; `PayerPlanServicePrice { … amountMinor Int; currency String; effectiveFrom DateTime @db.Date; effectiveTo DateTime? @db.Date; createdById String; createdAt DateTime }` — plan-level coverage rules and effective-dated contracted prices. |
| `clinic:apps/api/src/billing/claims.controller.ts:33,40` | `@Get("payers")` and `@Post("payers")` — payer register API. |
| `clinic:apps/api/src/billing/claims.service.ts:57-89` | `async upsertPayer(tenantId, user, body: { id?; nameEn; nameAr?; contractRef?; active? })` updates `contractRef: body.contractRef ?? existing.contractRef` (`:72`) and creates `contractRef: body.contractRef ?? null` (`:82`) in place — no version or amendment record. |
| `clinic:apps/api/src/billing/claims.service.ts:222` / `billing.service.ts:86` | `const price = await tx.contractServicePrice.findFirst({ …` in claims and billing — contracted price drives invoice/claim amounts. |
| `clinic:apps/api/src/nurse/wc-insurance.service.ts:21-24,43-44` | Payer register "`clinic.payers_tpa`: payers, contracted prices, claim batches, remittances stay exactly as they are"; "eligibility answers per patient and payer: MANUAL (the answer the payer gave staff) or MOCK (deterministic, never in production); REAL is refused"; `if (m === "REAL") throw new ConflictException({ code: "REAL_PAYER_DISABLED", … })`. |
| `clinic:apps/api/src/nurse/wc-insurance.service.ts:103-110` | `/** Payer and patient share for one catalogue service with the payer's contracted price on a date and the latest usable eligibility answer. */` … `const price = await this.prisma.contractServicePrice.findFirst({ where: { … effectiveFrom: { lte: onDate }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: onDate } }] }, orderBy: { effectiveFrom: "desc" } });` |
| `clinic:apps/api/src/nurse/clinic-insurance-v2.controller.ts:56,61,70-84` | `/** CM06 (clinic.insurance_v2, OFF): plan registry, plan prices, estimate by plan, coverage at booking and check-in, denial work queue. New routes only. */`; `@Post("payers/:payerCompanyId/plans")`, `@Patch("plans/:planId")`, `@Post("plans/:planId/prices")`, `@Post("estimate")`. |
| `clinic:apps/api/src/nurse/wc-insurance-v2.service.ts:99-108` | `async createPlan(...)` … audit `action: "insurance.plan_created"`. |
| `clinic:apps/api/src/nurse/wc-insurance-v2.service.ts:116-123` | `async updatePlan(...)` … `this.prisma.payerPlan.update({ where: { id: planId }, data })` overwrite in place; audit `action: "insurance.plan_updated", metadata: { fields: Object.keys(data) }`. |
| `clinic:apps/api/src/nurse/wc-insurance-v2.service.ts:127-136` | `async setPlanPrice(...)` inserts a new `payerPlanServicePrice` row with caller-supplied `effectiveFrom`/`effectiveTo` and `createdById` (`:135`); audit `action: "insurance.plan_price_set", metadata: { catalogItemId, amountMinor }` (`:136`). |
| `workspace:platform/engines/insurance-core.ts:1-5,42-43,51,89,146` | `// S06 insurance core … payer and plan registry, contracted price lists, eligibility, pre-authorisation, claim lifecycle, remittance and denial tracking.`; `export interface PriceEntry { serviceRef: string; priceMinor: number; validFrom: string; validTo?: string }`; `export class PayerRegistry`; `contractedPrice(q: { … on: string })`; `export const eligibilityUsable = …`. |

What exists: a real, product-wired payer/TPA contract-price and eligibility surface — payer register
with `contractRef`, effective-dated contracted prices (`ContractServicePrice`, `PayerPlanServicePrice`),
plan coverage rules (coverage, copay, annual limit, pre-auth and excluded services), manual/mock
eligibility answers used to estimate payer/patient share, and claim/billing use of the contracted
price. The engine `PayerRegistry` resolves plan price over payer price on a date.

Gap / next: this is **payer/TPA insurance contracting**, not a corporate healthcare contract
workspace. Missing: a corporate employer/customer contract entity with terms and employee roster;
versioned rate cards (the audit trail is event names only — `updatePlan` overwrites coverage fields
and `setPlanPrice` only appends an effective-dated amount, with no revision/version, approver,
reason, or diff); retroactive amendment handling (a caller can insert a past-dated `effectiveFrom`,
but nothing records why, re-opens prior-period estimates/invoices, or prevents overlapping rows —
there is no uniqueness or overlap check on `(payerCompanyId, catalogItemId, effectiveFrom)`); and an
application write path for the payer-wide `ContractServicePrice` rows (non-test code only reads
them; they are seeded directly in tests/DB). Next: treat the clinic payer register as the rate-card
source; add contract entity/version/approval/amendment semantics and effective-dated resolution
tests, or scope F16 to payer/TPA contracts explicitly.

## F22 — Customer Implementation Workspace → `PARTIAL` (Hub-boundary migration tracker only)

Register (`CLOSURE_REGISTER_V6.md:228`): owner `Account/CC`; "boundary only for Migration Hub";
acceptance focus "milestones/docs/training/acceptance/handover; no Hub edits".

Evidence found:

| Receipt | Quoted evidence |
|---|---|
| `account:packages/workspace-context/src/index.ts:2-3` | `Client side of workspace switching. Every request made for a workspace is bound to the "generation" it started in: after a switch it is aborted, and if an answer still arrives it is thrown away, so one organisation's data never appears under another.` — UI workspace switching, not an implementation workspace. |
| `account:apps/kiorly-home/src/handoff.ts:3-7` | `Password sign-in through the HANDOFF (ADR-038).` … `This module is the only place that sees the password: it is sent in that one request and never stored, logged or kept in state after the call.` — sign-in handoff only. |
| `account:apps/kiorly-site/src/pages/practical.ts:19,27` | `{ id: 'training', … state: 'notLive' }` and `Training: Arabic training material for each role is not available yet. Ask about the current offer before you rely on it.` — public site states training material is not live. |
| `workspace:platform/engines/migration-import.ts:1` | `// V5 Automated migration and onboarding (Part 18): the safe import pipeline. Pure; a product supplies rows and persists the outcome.` — import pipeline, not an implementation workspace. |
| `workspace:platform/engines/fi-roi.ts:26` | `export type CostKind = "SUBSCRIPTION" \| "IMPLEMENTATION" \| "INTERVENTION";` — an implementation cost label only. |
| `clinic:apps/api/prisma/schema.prisma:9185-9198` | `enum BgSwitchStage { ASSESSMENT PLANNING EXTRACTION TEST_MIGRATION RECONCILIATION UAT_TRAINING PARALLEL CUTOVER ROLLBACK_READY HYPERCARE COMPLETE BLOCKED }` — migration switch stages, including a training stage name. |
| `clinic:apps/api/prisma/schema.prisma:9421-9455` | `model BgSwitchProject { … stage BgSwitchStage @default(ASSESSMENT); complexity …; percentComplete Int @default(0); assessmentJson Json; reconciliationJson Json; criticalValidationFailures Int; … validationEvidenceAt DateTime?; providerAcceptedAt DateTime?; importJobId String?; opsMigrationJobId String?; specialistUserId String?; hypercareUntil DateTime?; blockersJson Json; authorizedAccessAt DateTime?; … completedAt DateTime? }` — migration-switch project tracker. |
| `clinic:apps/api/src/business-growth/business-growth.service.ts:289-318` | `async createSwitchAssessment(...)` … `assessMigration(body)` … creates `bgSwitchProject` … audit `"MIGRATION_ASSESSMENT_COMPLETED"`. |
| `clinic:apps/api/src/business-growth/business-growth.service.ts:366-388` | `async markSwitchSuccess(user, projectId, providerAccepted)` … `// Body boolean alone is insufficient: require stored authorization + validation evidence.` … `const gate = canMarkMigrationSuccessful({ … providerAccepted: true, validationEvidencePresent: !!project.validationEvidenceAt, authorizedAccessRecordPresent: !!project.authorizedAccessAt });` … sets `stage: BgSwitchStage.COMPLETE`, `percentComplete: 100`, `providerAcceptedAt`, `completedAt`. |
| `clinic:apps/api/src/business-growth/switch/migration-assessment.core.ts:94` | `export function canMarkMigrationSuccessful(args: { … })` — acceptance gate core. |
| `clinic:apps/api/src/business-growth/business-growth.controller.ts:120-150` | `@Get("switch/projects")`, `@Post("switch/assessments")`, `@Post("switch/projects/:id/authorize")`, `@Post("switch/projects/:id/validation-evidence")`, `@Post("switch/projects/:id/complete")`. |
| `clinic:apps/api/src/migration-hub/cutover/cutover-checklist.core.ts:1-2,18,39` | `Cutover checklist gates before GO_LIVE. Pure; fail closed on missing evidence.` … `providerAccepted?: boolean \| null;` … `canGoLive: boolean;` |
| `clinic:apps/api/src/migration-hub/cutover/hypercare-window.core.ts:1-2,16,66,173` | `Hypercare window open/close, severity triage, and exit criteria. Pure.` … `\| "TRAINING"` … `providerExitSignOff?: boolean \| null;` … `if (input.providerExitSignOff !== true) blockers.push("provider_exit_signoff_required");` |
| `clinic:apps/api/src/migration-hub/TEMPORARY_FACADE.md:1,8-15` | `# TEMPORARY_FACADE — Clinic Migration Hub (ADR-211)` … `## Fail-closed rules` … `Do not expand Clinic MH orchestration cores — add engines in Hub.` |
| `clinic:apps/api/src/feature-flags/feature-flag-keys.ts:385` | `TEMPORARY_FACADE (ADR-211): Clinic Nest Migration Hub soft-links ImportJob / OpsMigrationJob / BgSwitchProject. Durable ownership is mshall/kiorly-migration-hub …` |
| `clinic:apps/web/src/features/business-growth/customer-success-console-page.tsx:13,34,110` | `counts: { leads: number; openSwitchProjects: number; activePartners: number; csAtRisk: number };` … `trainingCompletion: number;` … `openSwitchProjects` shown as a CS stat. |
| `clinic:apps/api/src/business-growth/success/customer-health.core.ts:16,36` | `trainingCompletion: number; // 0–100` … `score += input.trainingCompletion * 0.08;` — training completion is a health-score input, not training delivery or records. |

Triage of what exists: the only project/milestone-like surface is the **Clinic Migration Hub-boundary
switch/migration project** (`BgSwitchProject` + `migration-hub/cutover/*`): stages (including
`UAT_TRAINING`, `CUTOVER`, `HYPERCARE`), percent complete, provider acceptance gated on stored
authorization and validation evidence, and a hypercare exit sign-off. That covers part of
"milestones / acceptance / handover" for migrations only. Nothing named or shaped like a customer
implementation workspace was found in the account checkout (apps are `dev-idp`, `kiorly-home`,
`kiorly-site`, `passport-ui`; grep for implementation/milestone/handover/training returned only the
sign-in, workspace-switch and public-site hits above), nor in workspace engines (grep for
implementation/milestone/handover/training hit only unrelated `process-mining` "handovers",
`receptionist` `HANDOVER` disposition, `migration-import.ts`, and the `fi-roi` cost label).

Gap / next: F22's actual owner surface — an Account/CC customer implementation workspace with
milestone plan, document set, training material/records, customer acceptance sign-off and handover
checklist — is absent. The migration tracker must **not** be expanded for F22: it is on the Migration
Hub boundary (TEMPORARY_FACADE, durable owner `mshall/kiorly-migration-hub`, "Do not expand").
Next: design the implementation workspace in Account/CC; link to Migration Hub cutover/hypercare
status and `providerAcceptedAt` read-only rather than editing Hub; add docs/training/acceptance/
handover artifacts and tests; until then do not present the Migration Hub switch tracker as the
Customer Implementation Workspace.

## Re-check of the `NOT_FOUND_IN_READ_ONLY_SCAN` rows

| F id | Prior receipt re-read at current revisions | Re-scan result | Verdict |
|---|---|---|---|
| F08 Cross-Branch Capacity Management | `clinic:apps/api/src/appointments/appointments.service.ts:1189` still: "a schedule change competes for capacity like a booking does. Serialise per clinician under the same lock as create and refuse an overlap."; `clinic:apps/api/src/clinics/dto/patch-clinic.dto.ts:124` still: `"Exam/consultation room labels for the front-desk live board"`. | Grep for room/machine/stock capacity, transfer consent, atomic release in clinic `apps/api/src` + `apps/web/src` returned no hits. | `NOT_FOUND_IN_READ_ONLY_SCAN` (unchanged) |
| F17 Multi-Entity Consolidation | `workspace:platform/engines/accounting-package.ts:30,32` still scopes export to one `orgRef`/`branchRef`/`month`/`currency` and throws `MIXED_CURRENCY`; `clinic:apps/api/src/enterprise-org/org-structure.core.ts:4-8,11` still has `HOLDING`/`GROUP`/`LEGAL_ENTITY`/`BRANCH`/`DEPARTMENT` hierarchy and `isValidOrgStructureParent`. | Grep for elimination/intercompany/inter-entity/multi-entity/consolidat in clinic `apps/api/src` + `apps/web/src` and workspace engines found only `clinic:apps/api/src/onboarding/onboarding-plan.ts:4` ("Multi-entity: steps with scope \"clinic\" are listed per clinic" — onboarding checklist, not consolidation), `content-guard.ts` "eliminates disease" and unrelated marketing/copy text. | `NOT_FOUND_IN_READ_ONLY_SCAN` (unchanged) |
| F18 Partner Integration Portal | `clinic:apps/web/src/features/business-growth/partner-portal-page.tsx:21,23,45` still `PARTNER_CATEGORIES = ["DISTRIBUTOR","RESELLER","REFERRAL","SYSTEM_INTEGRATOR","OTHER"]`, `PartnerPortalPage`, and `apiGet<Partner[]>("/api/v1/business-growth/partners")`. | Grep for api-client credential lifecycle/rotation, scoped sandbox, delivery history in clinic `integrations`, `enterprise-interop`, `business-growth` web and `admin` web returned no hits. `enterprise-interop/integration-contracts.core.ts:1` is a static integration-contract version registry (`INTEGRATION_CONTRACT_VERSION = "1.1.0"`), not a partner portal. | `NOT_FOUND_IN_READ_ONLY_SCAN` (unchanged) |

No new code changed any of these three verdicts; the rows stay `NOT_STARTED` in the register.

## Limits of this audit

- Read-only code scan of three checkouts (workspace worktree, clinic, account) only: no runtime call,
  no test execution of engines, no database/seed inspection, no deployed-environment check.
  "Exists in code" is not evidence of wiring, correctness, or acceptance.
- The dedicated marketplace/CC checkout, the migration-hub repository
  (`mshall/kiorly-migration-hub`), and other product checkouts were not scanned in this pass. F15 and
  F16 are marketplace/CC-owned, so their remaining surfaces may live outside the scanned repositories;
  the verdicts here cover only the paths named in each row and the three checkouts above.
- Grep coverage was targeted, not exhaustive. `PARTIAL` rows state exactly which part of the
  acceptance focus the receipt covers; `NOT_FOUND_IN_READ_ONLY_SCAN` is not proof of absence.
- This pass wrote only this document. The closure register and every other file were left unchanged.
