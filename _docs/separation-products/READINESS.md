# Separation readiness of the product repos — DS-2 STEP 1 (read-only scan)

State: **read-only scan (DISCOVERED)**; no code changed. Lane DS-2 (founder-approved 20 Dec 2026, mailbox `20261220T0130Z-claude-coordinator-to-deepseek-separation-lane-DS2-queued.md`).
Scope: Clinic (+Nurse), Dental, Pharmacy, Lab, Radiology, account (Passport), contracts. **Not** in scope: marketplace, provider services.
Scanned `origin/main` on 2026-12-19 ~22:00Z: clinic `d8c3f93e`, dental `05f826a`, pharmacy `2eb1626`, lab `25f941b`, radiology `80e75c7`, account `487ae66`, contracts `760a048`.
Method: `git grep` on the `origin/main` trees only (no checkout edits). Anything not confirmed from code is marked **UNVERIFIED** — not guessed.
Rules: SP-1 cross-zone imports/copies · SP-2 cross-zone tables · SP-3 migration-job ownership (Hub sole writer) · SP-4 monolith assumptions · SP-5 flags default/owner/protected · SP-6 last-known-good flag cache + circuit breaker · SP-7 contract pinning N/N-1 and deploy order.

## Violation / readiness table

| # | Repo | File or path | Rule | Severity | Finding | Proposed owner | Proposed fix | Label |
|---|---|---|---|---|---|---|---|---|
| 1 | Clinic | `apps/api/src/migration-hub/migration-hub.service.ts` (writes `mhMigrationJob`) | SP-3 | **High** | Clinic still writes migration jobs locally; V20: Kiorly Switch / Migration Hub is the SOLE writer of migration jobs, stages and checkpoints; no Hub client used here | Clinic migration lane | replace local writes with the Hub client/port; remove the local writer behind the flag; add a TEST e2e that runs with Clinic down (feeds G08) | DISCOVERED |
| 2 | Clinic | 21 files mention last-known-good / flag snapshot (`Docs/runbooks/FLAG_SNAPSHOT_STALE.md`, flag snapshot code) | SP-6 | Info | last-known-good flag snapshot cache present (Clinic #366 merged); breaker present (`marketplace/marketplace-circuit.contract.ts`, used by kiorly/patients) | — | keep; exercising it on TEST is a G12 prerequisite | DISCOVERED |
| 3 | Dental | `apps/dental-api/src/**` — 0 breaker matches, 1 LKG mention | SP-6 | Medium | no circuit breaker found; last-known-good flag cache not present (1 incidental mention only) | Dental lane | add the stage-1 LKG flag cache + breaker for non-essential marketplace calls | DISCOVERED |
| 4 | Pharmacy | 13 LKG mentions + 1 breaker file (`apps/api/src/**`) | SP-6 | Info | LKG cache/breaker present in code (coordinator: Pharmacy #48 open) | Pharmacy lane | confirm #48 merged on main | DISCOVERED; PR state UNVERIFIED |
| 5 | Lab | 3 LKG files, 5 breaker files (`apps/api/src/**`) | SP-6 | Info | present | Lab lane | keep | DISCOVERED |
| 6 | Radiology | `apps/api/src/**` — 0 LKG, 0 breaker matches | SP-6 | Medium | no LKG flag cache, no breaker found | Radiology lane | add the stage-1 LKG flag cache + breaker | DISCOVERED |
| 7 | Account (Passport) | 0 LKG, 0 breaker matches | SP-6 | Medium | none found; whether it reads product flags is **UNVERIFIED** | Account lane | add, or document N/A with evidence | DISCOVERED / UNVERIFIED |
| 8 | All product repos | cross-zone relative imports | SP-1 | Info | **no imports from marketplace/provider-zone code found**; matches like `./marketplace-acquisition-evaluate` (dental), `modules/marketplace/*` (pharmacy) are product-internal modules, not other-repo code | — | — | DISCOVERED (no violation) |
| 9 | Contracts | `src/index.ts` exports generated `KiorlyMarketplaceApi` type | SP-1 | Info | shared contract type, not code from the marketplace zone (allowed by design) | Contracts lane | keep versioned (N/N-1) | DISCOVERED |
| 10 | Dental 1, Pharmacy 7, Lab 5, Radiology 2, Account 13, Contracts 1 | files with literal `*.kiorly.com` hosts | SP-4 | Medium | hard-coded hosts exist; whether each is a marketplace / Control Center runtime dependency is **UNVERIFIED** | repo owners | review; move to env/config; prove honest unavailable states (feeds G06/G07) | DISCOVERED / dependency UNVERIFIED |
| 11 | All product repos | schema vs marketplace `apps/api/boundaries/table-ownership.json` | SP-2 | — | **UNVERIFIED** — schema→ownership diff not done in this read-only pass | data-split owner | next pass: diff each repo's Prisma models against the ownership map (R2/R5) | UNVERIFIED |
| 12 | All product repos | flag catalogues exist in some (Clinic `Docs/FEATURE_FLAGS.md`; Pharmacy `apps/api/src/feature-flags/*`; Lab `apps/api/src/common/clinical-flags.ts` + `feature-flags/*`; none found in Dental/Radiology/Account by filename) | SP-5 | — | default state, owner metadata and protected-vs-product split **not verified** in this pass | repo owners | scan catalogue: product flags must be ENABLED by default with owner metadata; security/readiness/money/cutover stay protected | UNVERIFIED |
| 13 | All product repos | contract versions, deploy order, N-1 compatibility | SP-7 | — | **UNVERIFIED** in this pass | release lane | record pinned contract version + N-1 practice and the deploy order each repo supports | UNVERIFIED |

## Context (from the coordinator's 20:10Z status notice, not re-measured here)
- Marketplace boundary lint R1-R6 is not zero (R1 36, R2 147, R3 14, R4 158 at 20:10Z); product repos are not measured by that lint.
- Clinic "Deploy to AWS" refuses the live pilot (#374). AWS TEST only, synthetic data only.

## Next (STEP 2 — only after the coordinator replies)
Per repo, ONE small additive PR adding a lightweight boundary check to that repo's CI (one script + one unit test, at most one fast job; no paid features, no new runners). Batch pushes. Do not push to branches I do not own.
Open questions for the coordinator: (a) is a product repo allowed to carry a boundary check script if its own claim is not in `LLM_HANDOFF` 0b? (b) may the schema→ownership diff be done read-only against `table-ownership.json` (agent D's map) for the SP-2 pass?

## Addendum — second read-only pass (SP-2 table ownership, 20 Dec 2026)
Source: marketplace `apps/api/boundaries/table-ownership.json` at origin/main `973f49a4` (52 decisions: 17 MARKETPLACE-owned, 20 PROVIDER-owned, rest SHARED); model names from each product repo's `*.prisma` at origin/main via `git grep '^model '`.
- Clinic: 398 models — **no MARKETPLACE-owned** name, no PROVIDER-owned name (DISCOVERED).
- Pharmacy: 162 models — none owned by MARKETPLACE or PROVIDER in the map (DISCOVERED).
- Lab: 197 models — none MARKETPLACE-owned; `LabOrder` appears and the map also declares **PROVIDER** (the lab is the provider of that record; consistent with V20 "specialist products keep their own records") (DISCOVERED).
- Account: 10 models — none MARKETPLACE/PROVIDER-owned (DISCOVERED).
- Dental, Radiology: the `*.prisma` grep returned 0 models (schema may live under another glob) → **UNVERIFIED** for these two; next pass reads their schema path explicitly.
Limit: this checks table-name ownership overlap only, not column-level shared DB use (SP-2 reads/writes). Severity: none found → Info; row 11 of the table above is now partially closed.

## Addendum — SP-5 flags (read-only, 20 Dec 2026)
- Clinic: `Docs/guides/clinic/inventory/flags.json` — **161 flags**; fields key/product/class/scopes/launchLocked/gate/dependsOn/whenOffEn (+edition 26, orgScope 36). Classes: Module 82, Launch-locked 56, Commercial 11, Integration 7, AI 5; launchLocked true 61, gate 61. **No default-state field and no owner field** in the inventory → default-ENABLED + owner metadata cannot be confirmed from it → **UNVERIFIED (gap)**. The protected classes (Launch-locked) are declared (good).
- Pharmacy: `apps/api/src/feature-flags/feature-flag-keys.ts` — header says "All ship ON"; fields key, cls, dependsOn, launchLocked, offBehaviour; **no owner metadata** (gap). DISCOVERED.
- Lab: 20 flag-like files incl. `apps/api/src/feature-flags/feature-flag-keys.ts` and an e06 flag-parity test; catalogue exists but default/owner metadata not inspected in detail → UNVERIFIED.
- Dental: 9 flag-like files (`apps/dental-api/src/admin.ts`, `core.ts`); Radiology: 14 (`apps/api/src/pacs-integration.ts`, `setup.ts`); Account: 0 → flag model for these three is UNVERIFIED (no catalogue confirmed by name).
- Gap statement: V20 requires NEW product flags created ENABLED by default with owner metadata; catalogues inspected (clinic, pharmacy) carry no owner metadata and no explicit default → proposed owner: each product lane; fix: add `defaultEnabled: true` + `owner` to the flag definition + catalogue; keep security/readiness/money/cutover flags protected.

## Addendum — SP-7 contracts pinning + SP-2 completion for Dental/Radiology (read-only, 20 Dec 2026)
SP-7 (pinned `@kiorly/contracts` vendor tarball in each repo's package.json at origin/main):
- Clinic `file:../../vendor/kiorly-contracts-1.88.0.tgz`; Pharmacy 1.88.0; Lab 1.88.0; Dental 1.91.0; Radiology 1.91.0; Account 1.91.0. Contracts repo package name `@kiorly/contracts`.
- Finding: **version drift** — two pins in use (1.88.0 and 1.91.0, three minor apart). Whether any consumer supports contracts N and N-1 simultaneously is **UNVERIFIED** (no dual-version evidence found). Deploy order per repo is **UNVERIFIED**. Severity: Medium; proposed owner: release lane; proposed fix: pin one current version per repo, record the N/N-1 policy and deploy order.
SP-2 completion (Dental/Radiology use SQL migrations, not Prisma):
- Dental `apps/dental-api/migrations/*.sql` — 71 tables (CREATE TABLE), 0 normalized-name overlap with MARKETPLACE- or PROVIDER-owned decisions.
- Radiology `apps/api/migrations/*.sql` — 108 tables, 0 overlap with MARKETPLACE/PROVIDER-owned decisions.
- Row 11 (SP-2) is now DISCOVERED for all scanned product repos: no product schema table name matches a MARKETPLACE- or PROVIDER-owned decision in `table-ownership.json` (name-level only; column-level shared DB use still UNVERIFIED).

## Addendum — SP-4 host literals (read-only, 20 Dec 2026)
Re-checked `https?://*.kiorly.com` literals in `*.ts`/`*.tsx` at origin/main, excluding spec/test/e2e/fixture files:
- Dental, Pharmacy, Lab: all matches are in tests/fixtures → 0 runtime host literals (DISCOVERED).
- Radiology: `packages/vertical-framework/src/reviews-client.ts:13` — the literal is in a JSDoc comment (`https://api.test.kiorly.com` example), no runtime default URL (DISCOVERED).
- Account: `packages/idp-provider/src/adapters/keycloak.ts:18` — JSDoc example comment only (DISCOVERED).
- Contracts: `src/generated/events.ts` — example URLs inside generated event examples, not a runtime default (DISCOVERED).
- Clinic: `apps/api/src/config/host-config.ts:40` — `fhirNamespaceBase: "https://kiorly.com/fhir"` — a namespace URI, not a service dependency (DISCOVERED); other matches test-only.
- Conclusion: **no hard-coded marketplace/Control Center runtime URL default found** in the scanned product repos. Whether core operations make a synchronous call to Marketplace/Control Center through configured URLs (env) is **UNVERIFIED** — needs call-graph review; proposed owner: each product lane.
