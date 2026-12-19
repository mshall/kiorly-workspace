# S07 — DENTAL AS A SPECIALTY — wave 48 evidence (W349)

- **Section:** S07 `DENTAL AS A SPECIALTY` (`_docs/closure-32/CLOSURE32_MANIFEST.json`, 41 rows; **11 already `MERGED`** at the start of this pass; **30 `NOT_STARTED`**; manifest section status `RUNNING` left untouched).
- **Worker / worktree / branch:** W349 (zero-history) · `deepseek-round180-s07` · `swarm/closure32-s07-wave48` · base `origin/main` `2c6734a497111a7e3b1520351413e74117f299a5` (`docs(closure32): wave 45 — S22 re-evaluation after D-50/D-45-46/D-47 (0 advances, 33 negatives)`).
- **Evaluated:** 19 Dec 2026 (Asia/Dubai).
- **Result:** **0 advances · 30 negatives · 30/30 remaining `NOT_STARTED` rows covered.** No `RUNNING`; no `DEPLOYED_TEST` / `VERIFIED_TEST` / `ACCEPTED`; `advances` is `[]`, so no `deployedBuild`, `sha`, `pr` or `testIds` is claimed. Manifest counts unchanged: **S07 `MERGED` 11 / `NOT_STARTED` 30**.
- **Scope:** only two new files were written: this report and `_docs/closure-32/discovery/wave48-s07.json`. No shared closure32 file was edited (manifest, fragment, status, snapshot, scorecard, ledger, register, addendum, handoff untouched). No product-repo file was edited; sibling clones were read **read-only** (`git show`, `git log`, `git ls-tree`, `git diff`, `git ls-remote`, `gh pr view`, `gh run list`). Nothing was pushed, merged or opened as a PR; no flag change; no live/hosted call.

## 1. Prior S07 pass and what changed since

Prior pass: **thirty-second evidence pass (W247, 18 Dec 2026)** in `CLOSURE32_STATUS.md` §"Thirty-second evidence pass — S07 DENTAL AS A SPECIALTY": 11 rows advanced to `MERGED` (S07-R001, R004, R005, R009, R010, R011, R012, R013, R014, R020, R023) and 30 left `NOT_STARTED`, on the dental repo **mshall/kiorly-dental** at `main` `05f826af82db546ff537fd4e449f7994420a2b4b` (PR #44) with its recorded green `ci` push run **50190777880**. That pass also noted the S07 discovery baseline (`_docs/closure-32/discovery/S07_BASELINE_2026-12-17.md`) and in-tree `_docs/dental/*` are static pointers only.

### 1.1 Dental repo — no new merged evidence at all

| Check | Result (19 Dec 2026) |
|---|---|
| `git ls-remote origin main` in the read-only clone `kiorly-dental` | `05f826af82db546ff537fd4e449f7994420a2b4b` — **identical** to the prior pass |
| `gh pr list -R mshall/kiorly-dental --state merged` | newest merged PR is **#44** (`05f826af`, merged 2026-12-18T00:16:19Z), already covered by the prior pass; no PR merged after it |
| Local clone working branch | `fix/vert-ga-default-on-tests` at `10645a88`, irrelevant; all source citations below read from `origin/main` `05f826af` via `git show` |

Therefore every dental-side gap recorded by W247 still holds verbatim: the odontogram/periodontal/chart, plan versioning, phases, sessions, practice billing, consent templates, recalls, case-acceptance, patient-home and work-order code and tests are byte-identical to what the prior pass examined. The 11 previously `MERGED` rows are not re-listed here.

### 1.2 Clinic — new merged commits since the prior pass, none S07-relevant

Read-only clone `kx-depth/v6-clinic-ff-quota`; **clinic main `c4b82b02`** (`docs(handoff): V6-E claim row, mailbox FYI [skip ci]`, 2026-12-19 16:35:30 +0400) as cited; clone `origin/main` is `cca337fa` (five later docs-only handoff commits). Non-doc commits after the prior pass (18 Dec 13:07 +0100):

`ffd00755` plans-matrix import fix · `c307b551`/`13a4dd40` provider-site TLS/edge IaC · `8fc03a17` favicon · `4f5cfd4b`/`c6c2057a` passport-portal staff draft preview · `2d234d7d` forced MFA enrollment screen · `3174e0fe` D-50 fail-closed clinic scope · `f3f934d1` D-45/D-46 physician scope · `f02b8377` D-47 record-share default-deny · `89799128` D-48 support-ticket masking · `75a0f5d5` D-51 export-control matrix · `de2bf4df` D-52 MFA pilot · `87823f9d` D-53 capability matrix.

Checked against S07:

- `git ls-tree -r c4b82b02 | grep -i -E 'dental|odont|perio|tooth'` yields only pre-existing `apps/api/src/dental/kde-bridge.ts` (**last touched 30 Nov / naming 13 Dec**), `apps/api/src/dental/staged-balance.core.ts` (14 Dec), `apps/api/src/migration-hub/verticals/dental.adapter.ts` (14 Dec), `Docs/DENTAL_KDE_INTEGRATION.md` and `scripts/j01/product-dental.sh`. None changed in `5e04ea8f..c4b82b02`.
- `git diff --name-only 5e04ea8f c4b82b02 | grep -i -E 'dental|consent|family|instal|deposit|recall|treatment|quotation|passport'` returns only passport-scale docs/tools, `compliance/consent-share-guard.service.ts` + `e19-consent-parity.integration.test.ts` (D-47 record-share consent, not treatment-consent versions), and the new `passport-portal` preview files. **No dental plan/chart/billing/consent-template/recall code changed.**
- D-47/consent-share-guard and `passport-consent/*` (ps-04, `5c3443b9`, 17 Dec) govern record-share/passport grant sharing — not dental consent-template versions (R019) or Passport proposal consent (R033).
- `passport-portal-preview.integration.test.ts` tests "staff portal preview" of a branded profile (empty state, unpublished draft projection, flag OFF 404 / wrong role 403 / other org); `passport-portal.service.ts` has `issuePersonalCode`/check-in code, no plan proposal elements. Not R025/R026–R034.

### 1.3 Marketplace — new merged commits since the prior pass; one adjacent feature examined and not credited

Read-only clone `kiorly-marketplace`; **origin/main `31b3c9e647ee017000dca5c50b33f1569af190ed`** (2026-12-19 13:38 +0100). New merged features after the prior pass: D-34 flag governance, D-37 hierarchical flags, D-61 downgrade credit kernel, D-62 acquisition/processing-fee tax kernel, D-65 active-usage metrics, D-67 applicant rejection reasons, D-69 wallet-share diagnostics, D-71 customer-health definition, D-72 root-cause taxonomy, D-73 support workload, V6-B site engine, V6-C My Website, V7-B organizer, V7-D Family Health Hub, V7-E patient expenses, V7-H public early access, V7-I Patient Trust Center, V7-J growth metrics, subdomain lifecycle, booking-privacy V5-F, SEO V5-B, shadow-run button, nursing Passport flag.

Three were examined for S07 overlap and **not credited**:

1. **V7-D Family Health Hub — PR #394, merge `ce7f7e4cfdebcae9daf7cdf957b91b1b0201e7f5`** (2026-12-19 05:51:42 +0100). `Docs/FAMILY_HUB_CONTRACT.md`: `VIEW`/`BOOK`/`PAY`/`RESHARE` are separate per-person permissions; `PAYER` gets `PAY` only, "never an appointment, document, reminder, insurance, clinic or title"; item kinds are `APPOINTMENT`, `DOCUMENT`, `PAYMENT`, `REMINDER`, `INSURANCE_EXPIRY` (no dental plan, no treatment media). Tests: `apps/api/src/family-hub/family-hub-core.unit.spec.ts` §"payer without clinical access" — `can pay for a dependant but cannot view, book or reshare`, `sees amounts and statuses of payments only: no appointment, document, reminder or insurance and no clinic or title`, `an adult payer for another adult gets PAY only on that account, and not the owner's dependants`; `apps/api/test/family-hub.int.spec.ts` §"payer without clinical access" — `can pay for the child and see the amount and status, nothing about the care itself`, `a payer may only ever be PAY`, `an adult asks someone to pay for them: PAY only on that account, and none of their dependants`; the integration suite also asserts every route answers 403 `FEATURE_DISABLED` until the `kiorly.family_hub` launch gate is recorded. PR #394 checks are green (api, security, integration shards) except the merge-commit push run 50445587231 `ci` had `api-integration (3)` failure; no green main-run claim is made here.
   - **R017 not met:** the hub links a payer to another person's marketplace care payments; it is not billing for a member's **dental plan/installments** and references no plan/version/schedule, so "each member's plan individually referenced" is absent.
   - **R018 not credited:** the PAYER privacy assertions are real but cover marketplace `DOCUMENT`/appointment/insurance items only — no dental plan clinical record or dental media link, no dental linked-family-billing construct; the hub is marketplace-only and launch-locked OFF. Crediting marketplace payer privacy as dental linked-family-billing privacy would overstate the row. Recorded as negative with this residual.
2. **V7-E patient expenses — PR #392, merge `1f64d4d1`**. `apps/api/src/patient-expenses/patient-expenses-core.ts` `splitInstalments(totalMinor, n)` splits a manual, patient-entered expense into instalments; `CATEGORIES` includes `DENTAL`. This is a private manual expense ledger (duplicate review, reimbursements, summaries), not a persisted dental plan instalment schedule with paid/outstanding status — **R016 remains negative**.
3. **V7-J growth metrics / D-65 metrics / D-71 customer-health / D-61–D-62 billing kernels**: subscription/growth/customer-health/booking-fee metrics — no dental plan presented-vs-accepted/rejected-alternative numerator/denominator/cohort/drill-down — **R022 remains negative**; no plan deposits/instalments — R015/R016 negative.

No marketplace path implements odontogram/periodontal charting, tooth history, treatment-plan phases/sessions, dental deposits, dental recalls, dental plan acceptance analytics, Passport dental proposal, or dental cross-surface reconciliation.

### 1.4 Workspace

Workspace `origin/main` is still the base `2c6734a4` (`git ls-remote origin main`). Since the prior pass commit `c7a44632` no file under `_docs/dental`, `_docs/closure-32/discovery/S07_*` or any S07 evidence was changed; the newer workspace commits are founder-directive docs and other sections' evidence waves. The S07 baseline and `_docs/dental/DENTAL_STATUS.md` remain static pointers, not new merged product evidence. No manifest row/state changed.

## 2. Per-row result (all 30 remaining `NOT_STARTED` rows → negative)

Every gap below is a one-line summary; the authoritative gap text is in `wave48-s07.json`. All dental source/test citations refer to merged `mshall/kiorly-dental` `main` `05f826af82db546ff537fd4e449f7994420a2b4b` (unchanged since the prior pass).

| Row | Requirement | Gap (unchanged unless noted) |
|---|---|---|
| S07-R002 | Accessible periodontal chart | `perio.js` grid is an aria/label native table, but no executed test shows the populated grid is axe-clean/keyboard/screen-reader operable; no separate text/table alternative to the grid. |
| S07-R003 | Historical tooth states | `chart.js` loads only the latest exam and compares the last two; selecting a tooth shows no state history across prior exams/dates. |
| S07-R006 | Plan versions | `draftPlan({supersedes})` gives version+1/`supersedesPlanId`, but no author or timestamp on a version, no plan-row immutability trigger, no test of immutable version with number+author+timestamp. |
| S07-R007 | Phases | `TreatmentItem.phase` gives ordered phases/subtotals but no stage dates; phase progress derived only from item status/sessionsDone. |
| S07-R008 | Sessions | `completeSession`/`recordSession` increment per-item counters only; no per-session record (date/actor/appointment/service) and no test of performed services per session. |
| S07-R015 | Deposits | No persisted plan-level deposit or posted linked ledger entry; accrual deposits are a derived read mapping; no deposit-reduces-plan-balance test. |
| S07-R016 | Installments | Instalment plan only on an ISSUED invoice; no plan-linked schedule persisted with amounts/due dates/paid-outstanding or partial-payment test; marketplace V7-E is a manual expense ledger. |
| S07-R017 | Linked family billing | No dental family/responsible-payer plan billing; marketplace PR #394 PAYER covers general care payments only, no plan/instalments referenced. |
| S07-R018 | Separate patient privacy in linked family billing | No dental family-billing link/privacy model; marketplace PR #394 tests marketplace PAYER without clinical access but covers no dental plan clinical record/media and is marketplace-only, OFF. |
| S07-R019 | Versioned consent | Only v1 template exercised; no v2/retired retrieval, no `withdrawnBy` actor asserted, no enforcement test against a replaced v2; clinic D-47/passport grants are not dental consent versions. |
| S07-R021 | Recalls | Recalls carry no tooth field; cancel transition exists in the machine but no test marks a recall cancelled. |
| S07-R022 | Plan acceptance analytics | `caseAcceptance` returns accepted/presented/rate only: no rejected-alternative metric, no explicit numerator/denominator/cohort fields, no drill-down rows/endpoint test. |
| S07-R024 | Clinician-entered facts distinct from proposed work | Separation is code-reading only (exams vs plans, separate export recordTypes); no negative/acceptance/export test that proposed work cannot overwrite recorded findings. |
| S07-R025 | Passport proposal | No single versioned patient-facing proposal with all listed elements; both dental flags launch-locked OFF; new clinic passport-portal preview is a branded practice page, not a dental plan proposal. |
| S07-R026 | Proposal: clinician-selected services | No Passport proposal render; only plan-item codes/teeth without explicit provenance to clinician selection and no only-selected-services test. |
| S07-R027 | Proposal: stages | No Passport proposal; only shared `patientPlanView` groups by phase ascending. |
| S07-R028 | Proposal: expected dates | No expected-date model on plan items/stages in clinic time zone; patient-home appointments are scheduled appointments, not expected dates. |
| S07-R029 | Proposal: price breakdown | `patientPlanView`/presentation breakdown exists but is not a Passport proposal render; no proposal-to-invoice-basis consistency test. |
| S07-R030 | Proposal: inclusions | No inclusion fields on plan/quotation/presentation; only free-text explanation per code. |
| S07-R031 | Proposal: remaining amounts | `remainingMinor` only in patient-home plan account from invoices; not derived from accept-time proposal/deposit schedule, statement reconciliation untested; requires `dental.patient_app`. |
| S07-R032 | Proposal: installments | patient-home/proposal returns no installment schedule; instalment plans exist only on issued invoices. |
| S07-R033 | Proposal: consent | patient-home returns no consent text/version; `patient-accept-plan` signs a consent then accepts the plan, but no single proposal presents versioned text and records accept/decline with timestamp+version; clinic passport-consent is grant sharing. |
| S07-R034 | Proposal: next appointment | patient-home returns appointments `{id,start,end,state,reason}` without branch or clinician; no explicit not-scheduled state or plan link. |
| S07-R035 | Test: rejected alternative | No test asserts a rejected alternative is recorded with rejected status and retained in history while selected option/totals stay unaffected. |
| S07-R036 | Test: plan revision after deposit | No deposit entity linked to plan/quotation/revision; no test revising after a deposit with deposit applied, prior accepted version preserved, amounts/instalments recomputed. |
| S07-R037 | Test: withdrawn media consent | Unchanged since dental PR #41: withdrawal audit only generic write-op row, no attachment retention rule/test, no photo export path, list/annotate not gated; no new dental commits. |
| S07-R038 | Test: delayed lab work | `dueAt` set at draft with no update path; no scenario test that a delayed order leaves the plan item not completed while patient and plan views stay consistent. |
| S07-R039 | Test: partial completion | `linesFromPlan` accepts PLANNED items; recorded tests invoice unperformed work; no performed-only invoicing test; sessions are counters only. |
| S07-R040 | Test: cancellation | No single end-to-end cancellation test with reason+actor checking scheduling release and deposit/instalment/refund reconciliation without phantom balances; plan cancel takes no reason. |
| S07-R041 | Cross-surface agreement | No reconciliation check/test comparing chart history, material inventory/consumption, remaining plan, patient Passport view and statement; `reconcile.e2e` is payout/bank reconciliation. |

**Why no advance is honest:** the only product repo that implements S07's dental plan/chart/clinical surfaces (`mshall/kiorly-dental`) has had **no merged commit since the prior pass** (`05f826af`, PR #44), and the new clinic/marketplace merges since then are auth/scope, support, exports, MFA, passport-portal preview, flags, growth/support metrics, provider sites, family hub (marketplace care payments), patient expense ledger, and subscription-fee kernels — none of which adds or tests the missing dental behavior above. The prior pass already accounted for dental PR #41 (photo consent) and PR #42 (passport portal) at this same main.

## 3. Verification in this worktree

- `node --test platform/test/closure32-manifest-integrity.test.ts` → **4 pass / 0 fail**.
- `git diff --check` → clean.
- Only `_docs/closure-32/discovery/wave48-s07.json` and `_docs/closure-32/discovery/wave48-s07.md` added; committed as `docs(closure32): wave48 evidence — S07`. No push, merge or PR.
- Sibling dental/clinic/marketplace sources and tests were read at the named commits; they were not executed in this workspace and no hosted verification was attempted. `deployedBuild` stays `""` on every row (no advances).
