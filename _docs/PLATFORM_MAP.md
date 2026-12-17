# Kiorly platform map (16 Dec 2026): start here, then read `LLM_HANDOFF.md`

Written by the coordinator for an agent that has to understand the whole platform. Git is the truth for anything code-synced (SHAs, PR states, flags). Evidence labels: BUILT, FIXTURE_TESTED, LOCAL_VERIFIED, DEPLOYED_TEST, UNVERIFIED, BLOCKED. Local folders still carry some old names; the GitHub names below are the real ones.

## 1. What the business is
One healthcare ecosystem for Egypt (one live market; the API is multi-market; Saudi and UAE are scaffolds).
- **Kiorly (patients, marketplace):** book providers, see availability, pay later through a gated payment layer. Repo `kiorly-marketplace`.
- **Kiorly for Business (providers):** independent SaaS products that each work without the marketplace: Clinic (+ Nurse, Physio pack), Pharmacy, Lab, Radiology, Dental, plus the staff mobile app. The marketplace is an optional channel for them.
- **Control Center:** one admin with Global, Marketplace and Business workspaces (not two Super Admin apps). Roles `platform_owner`, `marketplace_super_admin`, `business_super_admin`; see `_docs/control-center/` and `_docs/depth-master/decisions/D-super-admin-separation.md`.
- **Passport (`kiorly-account`):** identity, sign-in and the Business site (`business.test.kiorly.com`).
- Founder: Mohamed Shall. AI is excluded from the programme. No legacy brand word in anything new.

## 2. Repositories and local folders
Workspace root: `/Users/shall/Documents/Peraonal/Work/kiorex-v2/` (GitHub `mshall/kiorly-workspace`).

| GitHub repo | Local path | Role |
|---|---|---|
| kiorly-workspace | `/Users/shall/Documents/Peraonal/Work/kiorex-v2/` | docs, platform/traceability, engines, e2e, infra, handoff |
| kiorly-clinic | `/Users/shall/Documents/Peraonal/Work/kiorly-clinics-management/` (also `kiorex-v2/clinics-management`) | Clinic + Nurse API/web; **live pilot deploy is manual `workflow_dispatch` only** (automatic push deploy removed by Clinic PR #286; no isolated TEST Clinic) |
| kiorly-marketplace | `kiorex-v2/kiorex-platform` | marketplace API, web, ops console, widget, public site |
| kiorly-account | `kiorex-v2/kiorex-account` | Passport and Business site |
| kiorly-pharmacy, kiorly-lab, kiorly-radiology, kiorly-dental | `kiorex-v2/kiorly-pharmacy` etc. | provider products |
| kiorly-contracts | `kiorex-v2/kiorex-contracts` | events, flags catalogue, schemas, `@kiorly/contracts` |
| kiorly-erx-core, kiorly-patient-identity, kiorly-pay-contract, kiorly-health-twin | `kiorex-v2/kiorex-erx-core` etc. | shared packages |
| kiorly-business-mobile | `kiorex-v2/kiorly` | staff and Business mobile app |
| kiorly-migration-hub | (separate repo) | independent Migration Hub (ADR-211) |

Work usually happens in git worktrees under `/Users/shall/Documents/Peraonal/Work/kx-depth/`. Do not disturb a checkout another agent is using; make your own worktree.

## 3. Environments and delivery
- **kx-test (AWS eu-central-1):** every product repo has `deploy-kx-test.yml` (runs after `ci` succeeds on `main`, or by `workflow_dispatch`). Hosts: `test.kiorly.com`, `business.test.kiorly.com`, `clinics.test.kiorly.com`, `admin.test.kiorly.com`.
- **Live pilot:** Clinic only, one organisation (Dr Ahmed). Deploy is manual `workflow_dispatch` only: Clinic PR #286 (commit `a56f434f`) removed the automatic `push` trigger from `deploy-aws.yml` (BE-06 guard). A push to `main` does NOT deploy, `[skip ci]` is not a deploy guard, and there is no isolated TEST Clinic — a dispatched deploy runs the Deploy to AWS pipeline against the live pilot. Never touch his data.
- **Production Egypt (Huawei), UAE, Saudi:** not active.
- Rules: no local deploy by hand (Clinic deploys only through manual `workflow_dispatch` on `Deploy to AWS`), additive migrations only, flags default OFF, no real credentials or PHI, providers stay mock, normal pushes only, fetch and rebase before pushing, never force-push. PRs that edit `.github/workflows` cannot be merged with the coordinator's token.
- Merging: branches are not protected, so merge only when every check is complete and green (an automatic watcher script did this on 16 Dec).

## 4. Where the money and identity rules live
- Payments: gated (Gate D open). No real charges, no real patient payments, no real subscription collection.
- Finance: per-currency day close, replay-safe posting, overpayment policy, cashier and shift validation (see `_docs/v5-closure/`, Clinic FIN-01..05, POS-02).
- Identity: Cognito default; Keycloak is TEST only, cutover OFF. Privileged step-up uses a separate staff pool with required MFA (founder decision 10 Dec).
- Plans: the Free Forever plan is specified behind the flag `clinic.free_forever_v1` (launch-locked, default OFF, no collection). Clinic PR 231 was CLOSED (not merged); its replacement **#237 merged 15 Dec 2026** and contracts #13 (1.89.1) is in main. Deployment is not verified (no UI; storage not measured). Re-check `gh pr list` / `gh run list` before assuming the deployed state.

## 5. How to read the documentation (in this order)
1. `AGENTS.md`, `CLAUDE.md`, `README.md`, `INTEGRATION.md` at the workspace root.
2. `_docs/LLM_HANDOFF.md`: sections 0 to 13. Section 12 is a newest-first log; read the top 15 entries.
3. `_docs/DOC_MAP.md` and `_docs/README.md`: where each folder lives.
4. Current programme: `_docs/depth-master/` (slices, matrix, decisions), `_docs/v5-closure/` (journeys, money, skip audit, ops evidence), `_docs/v5-pilot-2026-12-13/`, `_docs/control-center/`, `_docs/migration-hub/`.
5. Product folders: `_docs/verticals`, `dental`, `radiology`, `lab`, `erx`, `payments`, `identity`, `growth`, `mobile`, `marketing`, `security`, `environments`, `flags`, `adr`.
6. Machine-readable truth: `platform/traceability/*.json` (engines, events, gaps), `_docs/founder-approvals/DECISIONS.json`, the contracts flag catalogue.

## 6. State on 16 Dec 2026 (re-check with `gh pr list` and `gh run list`)
- DEPLOYED: Clinic live pilot (commit `d687ee8`, smoke green); kx-test: Account, Pharmacy, Lab, Radiology, Dental (15 Dec), Marketplace `23c386e` (16 Dec).
- State (16 Dec ~08:10 Asia/Dubai): kx-test deployed and matching main — Marketplace efaa1395, Account 73d6c06b, Pharmacy 0b32c0d9, Lab 13b12a49, Radiology 36657981, Dental 73f53073. Clinic main 8d5c2d2c (adds #292; includes #286 push-trigger removal) merged with [skip ci]; last automatic Clinic push deploy d65e1e59; automatic push deploys disabled by #286 (manual workflow_dispatch only). Workspace main 6c094923. V6/V7/V8 executing; V9-V14 queued; V15-V16 queued after V14; V17-V19 queued after V16.
- Closure criteria evidence: `_docs/v5-closure/OPS_EVIDENCE.md`, `JOURNEY_MATRIX.md`, `MONEY.md`, `SKIP_AUDIT.md`. Hosted authenticated journeys, restore drill, Keycloak TEST deploy, approved catalog prices and the real-payments gate stay with the founder.
- Red on workspace `main`: `fitness` (R7 contracts index and other ratchets), architecture, e2e. Dental CI was red on main. V6 PR #203 repairs fitness/traceability/naming (pending Clinic #241 for the architecture ratchet); e2e remains open.

## 7. Founder-only decisions (do not decide for him)
Catalog prices and approval, Gate D and any real charge, public launch, counsel text, privileged identity cutovers, live-production renames (Prisma tables, SSM paths, secrets, DNS, queues, CloudWatch), workflow-file merges.

## 8. Languages (programme KIORLY_I18N_FR_ES, 16 Dec 2026)
Four languages: Arabic (default, RTL), English, French, Spanish. Read `_docs/i18n-fr-es/` (PLAN, BASELINE_INVENTORY, CONTRACT). Shared code: `@kiorly/contracts/i18n` (1.90.0). French and Spanish are machine-assisted drafts until a native reviewer signs them; critical copy is never served unreviewed. Clinic deploy is manual `workflow_dispatch` only (#286): a push to `main` does not deploy, the CI-skip token is not a deploy control, and there is no isolated TEST Clinic — a dispatched deploy targets the live pilot.
