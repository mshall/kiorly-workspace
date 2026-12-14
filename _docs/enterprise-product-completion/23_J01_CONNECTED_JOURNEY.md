# J01 — Connected journey (01–21) on AWS TEST

**Programme:** Enterprise Product Completion  
**Agent:** 10 (E2E / reliability)  
**As of:** 2026-12-14 (Asia/Dubai)  
**Environment:** AWS TEST `eu-central-1` only — synthetic roles, no production PHI, no real SMS/PSP  
**Canonical matrix:** [`24_ENTERPRISE_E2E_MATRIX.json`](./24_ENTERPRISE_E2E_MATRIX.json)

## Founder authorization (locked 2026-12-14)

| Item | Status |
|------|--------|
| Full J01.01–J01.21 on AWS TEST | YES |
| Enable `clinic.ops_depth_v4` on **synthetic** TEST tenants | YES (coordinate Agent 4) |
| Dr Ahmed / live pilot org | **Out of scope** — do not use `@drahmedshall.com` accounts for this harness |

## Harness inventory (existing)

| Layer | Artifact | Repo / path | Evidence label |
|-------|-----------|-------------|----------------|
| Cross-product booking | `03-booking-golden.e2e.ts` | `kiorex-v2/e2e/test/` | FIXTURE_TESTED on private stack; **NOT_RUN** on kx-test without tokens |
| Clinic API hold→confirm→list | `kx04-marketplace-booking.integration.test.ts` | `kiorly-clinic/apps/api/src/marketplace/` | FIXTURE_TESTED (private DB) |
| Clinic money + T22 guard | `j01-money-invoice.integration.test.ts`, `t22-daily-close-guard.integration.test.ts` | `kiorly-clinic/apps/api/src/ops-depth/` | FIXTURE_TESTED (`clinic.ops_depth_v4` mocked) |
| Reception browser L4 | `qa01-golden-flow.spec.ts` (J01 describe) | `kiorly-clinic/apps/web/e2e/` | **LOCAL_E2E_TESTED** (3 cases, demo seed) |
| Scope doc | `j01-reception-browser-scope.node.test.ts` | `kiorly-clinic/apps/api/src/marketplace/` | FIXTURE_TESTED |
| V6 acceptance pointer | `ACCEPTANCE_V6_WAVE1.json` (`V6-013`, `V6-014`, `V6-065`) | `kiorex-v2/_docs/v6-product-completion/` | V6-065 **NOT_RUN** on TEST |
| V5 ledger rows | `V5-J01-01` … `V5-J01-21` | `kiorex-v2/_docs/v5-pilot-2026-12-13/coverage-ledger.json` | Historical **UNVERIFIED** |
| Runnable TEST runner | `scripts/j01-aws-test-plan.sh` + `scripts/j01/*.sh` | `kiorly-clinic` | **BUILT** (orchestrator, PR below); AWS TEST run **UNVERIFIED** without synthetic creds |

## J01 step definitions (01–21)

Source: V5 coverage ledger + V4 matrix (`_docs/v4-product-integration-2026-12-13/matrix/V4.md`).

| Step | Checkpoint | Primary products |
|------|------------|------------------|
| J01.01 | Passport identity present | Account / Passport, Marketplace patient |
| J01.02 | Market availability notice | Marketplace marketing |
| J01.03 | Provider search / listing | Marketplace |
| J01.04 | Slot query | Marketplace → Clinic availability |
| J01.05 | Clinic slot hold | Marketplace + Clinic |
| J01.06 | Marketplace booking POST | Marketplace |
| J01.07 | Clinic Appointment SoT (`externalReference`) | Clinic |
| J01.08 | Reception list after reload (**API**) | Clinic |
| J01.09 | Reception UI after reload (**L4**) | Clinic web |
| J01.10 | Confirm / `pending-clinic` | Marketplace + Clinic |
| J01.11 | Check-in | Clinic front desk |
| J01.12 | Encounter / visit record | Clinic |
| J01.13 | Payment / deposit (**Gate D**) | Clinic (mock/InstaPay only on TEST) |
| J01.14 | Receipt document | Clinic compliance |
| J01.15 | Consent grant | Clinic + Passport |
| J01.16 | Consent revoke / share stop | Clinic + events |
| J01.17 | Waitlist offer path | Clinic |
| J01.18 | Pharmacy connected slice | Pharmacy |
| J01.19 | Lab connected slice | Lab |
| J01.20 | Radiology connected slice | Radiology |
| J01.21 | Dental connected slice | Dental |

## AWS TEST execution — session 2026-12-14

**Credentials:** `SMOKE_LOGIN_EMAIL` / `SMOKE_LOGIN_PASSWORD` **not set** in the agent shell. KX E2E org password lives in AWS Secrets Manager (`/kx/test/e2e`) and is **not** read in this session.

| Step | Status | Evidence / blocker |
|------|--------|-------------------|
| J01.01–J01.07 | **NOT_RUN** | No patient (`p1`) / Passport tokens; `passport.test.kiorly.com` → HTTP 302 (surface up only) |
| J01.08 | **BLOCKED** | Local harness only (`kx04`); TEST API login missing |
| J01.09 | **BLOCKED** | Playwright local demo seed only (`qa01` J01 describe) |
| J01.10–J01.17 | **NOT_RUN** | Blocked on authenticated Clinic staff session |
| J01.13–J01.14 | **NOT_RUN** + Gate D | No real PSP; use mock/InstaPay synthetic paths only |
| J01.18 | **NOT_RUN** | Pharmacy API ready (`/health/ready` ok); journey not driven |
| J01.19 | **NOT_RUN** | Lab API ready; journey not driven |
| J01.20 | **NOT_RUN** | `radiology.test.kiorly.com/api/v1/health/ready` → **404** (path/host mismatch — verify deploy manifest) |
| J01.21 | **NOT_RUN** | `dental.test.kiorly.com/api/v1/health/ready` → **404** |

**Infrastructure probes (not J01 pass):**

- Clinic `https://clinics.test.kiorly.com/api/v1/health/ready` → `200`, `database: ok` (deploy SHA `c36a16b4`, Actions run [49193387287](https://github.com/mshall/kiorly-clinic/actions/runs/49193387287))
- Marketing `https://test.kiorly.com/ar` → `200`
- Kiorly Home `https://app.test.kiorly.com/signin` → `200`
- Kiorex platform `https://api.test.kiorex.com/api/v1/health/ready` → `200`
- `GET /api/v1/ops-depth/status` without auth → `401` (route exists; auth required)

## J01 orchestrator command matrix (14 Dec 2026, branch `feat/enterprise-j01-orchestration`)

Rule: each step prints `PASS | FAIL | SKIPPED`. **SKIPPED = not executed, never PASS.** Verdict is `INCOMPLETE` while any step is SKIPPED (`J01_STRICT=1` makes SKIPPED exit non-zero). One `X-Correlation-Id` root per run; `X-Request-Id` = `<root>.<step>`; server echo is recorded per step (`echoed=yes|no`), not assumed. Reports: `$TMPDIR/<correlation>/steps.jsonl`.

| Command | Scope | Needs |
|---------|-------|-------|
| `smoke` | `/health/ready` (+ `cicd-post-deploy-smoke.sh` if `SMOKE_*` + AWS CLI) — **not** the journey | none for ready probe |
| `smoke-extended` | former limited `all`: smoke + `ops-depth/status` + list appointments | synthetic login |
| `journey` | J01.01–J01.21 | synthetic login; `J01_ALLOW_SYNTHETIC_WRITES=1` for write steps |
| `j01-full` (= `all`) | smoke + journey + nursing / enterprise-org / financial-recon, one correlation id | same |
| `clinic` | J01.07–J01.17 only | same |
| `dental` `pharmacy` `lab` `radiology` `nursing` | real readiness probe + SKIPPED connected-slice stub | none (probe) |
| `enterprise-org` | authenticated `ops-depth/status` + SKIPPED org slice | synthetic login |
| `financial-recon` | read-only `daily-close/preview` + SKIPPED close/export slice | synthetic login |
| `playwright-local` | J01.09 spec on **localhost demo seed only** (labelled LOCAL) | local stack |

Per-step executability:

| Step | Status in orchestrator | Blocker |
|------|------------------------|---------|
| J01.01 | SKIPPED | Passport patient token + driver (none in Clinic repo) |
| J01.02 | SKIPPED (surface probe recorded in detail) | content assertion not implemented |
| J01.03–J01.06 | SKIPPED | kiorex-v2 `03-booking-golden.e2e.ts` + kx-test HMAC secrets + patient token |
| J01.07 | Executable (write) | synthetic staff creds + `J01_ALLOW_SYNTHETIC_WRITES=1`; staff-API analogue (`bookingSource=KIOREX_MARKETPLACE`, no `externalReference`) |
| J01.08 | Executable | J01.07 |
| J01.09 | SKIPPED on TEST | web Playwright refuses non-localhost; local-only via `playwright-local` |
| J01.10 | Executable (Clinic-side `CONFIRMED` only) | J01.07 |
| J01.11–J01.12 | Executable (write) | front-desk role; `CASH_ON_VISIT`, no PSP |
| J01.13 | Executable (write) → SKIPPED on 401/403 | billing role; CASH allocation only (Gate D) |
| J01.14 | SKIPPED | no verified receipt endpoint wired |
| J01.15 | Executable (write) | synthetic creds; consent POST + read-back |
| J01.16–J01.17 | SKIPPED | no staff revoke endpoint wired / waitlist offer scenario not driven |
| J01.18–J01.21 | SKIPPED (readiness probe recorded separately) | per-vertical drivers not built; radiology/dental hosts last returned 404 |

Guards: refuses hosts other than `clinics.test.kiorly.com`/localhost (override `J01_ALLOW_CUSTOM_HOST=1` for another TEST host), refuses `*drahmedshall*` accounts. Evidence: scripts **BUILT**; authenticated steps exercised only against a local mock HTTP server (not AWS TEST); unauthenticated `j01-full` run on AWS TEST (14 Dec): ready PASS, Pharmacy/Lab ready PASS, Radiology/Dental/Nurse ready **FAIL (404/unreachable)**, all journey steps SKIPPED/INCOMPLETE. No journey PASS is claimed.

## Runnable TEST plan

### Prerequisites

1. **Synthetic tenant only** — prefer `[TEST] KX E2E Clinic` (`owner@kx-e2e.kiorly.test`) from `apps/api/prisma/kx-e2e-org.seed.ts`, provisioned via DbSeed Lambda `{"kxE2eOrg":"ensure"}` + secret `/kx/test/e2e`. Do **not** point harness at Dr Ahmed org.
2. Export credentials (from GH Actions secrets or `/kx/test/e2e`):
   - `SMOKE_LOGIN_EMAIL` / `SMOKE_LOGIN_PASSWORD` — post-deploy smoke user **or** KX E2E owner
   - For joint marketplace path: Kiorex e2e patient tokens (see `kiorex-v2/e2e/README.md`, private `_private/DEMO_ACCOUNTS.md`)
3. Optional Playwright against TEST:
   - `PLAYWRIGHT_BASE_URL=https://clinics.test.kiorly.com`
   - `CLINIC_E2E_EMAIL` / `CLINIC_E2E_PASSWORD` (synthetic)

### Phase A — Smoke (no PHI)

From `kiorly-clinic` repo root:

```bash
export CLINIC_TEST_BASE_URL=https://clinics.test.kiorly.com
bash scripts/j01-aws-test-plan.sh smoke
```

Uses the same checks as `scripts/cicd-post-deploy-smoke.sh` when `SMOKE_*` are set.

### Phase B — Ops depth flag on synthetic tenant

See **Enable `clinic.ops_depth_v4`** below. Then:

```bash
bash scripts/j01-aws-test-plan.sh ops-depth-status
```

Expect `enabled: true` for the synthetic org after override (or default ON on unmanaged AWS for Module class).

### Phase C — J01 API slice (Clinic staff token)

```bash
bash scripts/j01-aws-test-plan.sh j01-api-slice
```

Books via staff API with `bookingSource: KIOREX_MARKETPLACE` (mirrors `qa01` / `kx04`), lists appointments, optional `GET /ops-depth/status`.

### Phase D — Full cross-product (kiorex-v2 e2e)

On a operator machine with kx-test DB URLs + HMAC secrets ( **not** the live pilot DB ):

```bash
cd kiorex-v2/e2e
# configure test.env per e2e/kx-test/README.md
npm test -- test/03-booking-golden.e2e.ts
```

Maps to J01.04–J01.07, J01.10, consent-negative cases.

### Phase E — Playwright reception (TEST)

```bash
cd kiorly-clinics-management/apps/web
PLAYWRIGHT_BASE_URL=https://clinics.test.kiorly.com \
  CLINIC_E2E_EMAIL=owner@kx-e2e.kiorly.test \
  CLINIC_E2E_PASSWORD=... \
  npx playwright test e2e/qa01-golden-flow.spec.ts -g "J01 —"
```

Targets J01.08–J01.09 (UI). Adjust login helper if TEST uses Passport-only users.

### Phase F — Vertical slices (J01.18–21)

Run product-specific smoke after Agent 6 confirms rad/dental TEST URLs and health paths. Until then, steps stay **NOT_RUN**.

## Enable `clinic.ops_depth_v4` on synthetic TEST (Agent 4 coordination)

**Default on AWS TEST (14 Dec):** Clinic deploy `c36a16b4` ships `clinic.ops_depth_v4` as a **Module** with **default ON** on unmanaged AWS (`FeatureFlagsService.UNMANAGED_DEFAULT_ON` includes `clinic.ops_depth_v4`). Writes are gated in services; preview endpoints stay readable when OFF.

**Per-tenant override (synthetic org only):**

1. Sign in as **group admin** on the synthetic tenant (`owner@kx-e2e.kiorly.test` or dedicated TEST group admin).
2. `PATCH /api/v1/admin/tenant-feature-flags/clinic.ops_depth_v4`  
   Body: `{ "enabled": true }`  
   (OpenAPI: *Set organization feature flag override* — `admin.controller.ts`.)
3. Verify:
   - `GET /api/v1/ops-depth/status` → `{ enabled: true, flag: "clinic.ops_depth_v4" }`
   - UI `/ops-depth` shows flag on (EN/AR).
4. **Do not** bulk-enable on Dr Ahmed tenant; FLAG_TEST_ENV policy skips Clinic/Nurse global flips when the shared host serves the pilot (`kiorex-v2/_docs/flags/FLAG_TEST_ENV_REPORT.md`).

**Agent 4 follow-up:** confirm synthetic tenant row in `TenantFeatureFlag` after materialisation work; re-run `j01-money-invoice.integration.test.ts` scenarios against TEST with flag ON (mock deposit only).

## Health / ready check inventory (AWS TEST)

| Surface | URL | Role | 2026-12-14 probe |
|---------|-----|------|------------------|
| Clinic API ready | `https://clinics.test.kiorly.com/api/v1/health/ready` | Deploy gate (`cicd-post-deploy-smoke.sh`) | 200 `database: ok` |
| Clinic live | `…/health/live` | App Runner LB | 200 (may show `phase: starting` during boot) |
| Clinic providers detail | `…/health/providers` | Internal / authenticated | Not probed |
| Pharmacy ready | `https://pharmacies.test.kiorly.com/api/v1/health/ready` | Vertical deploy | 200 ok |
| Lab ready | `https://labs.test.kiorly.com/api/v1/health/ready` | Vertical deploy | 200 ok |
| Kiorex API | `https://api.test.kiorex.com/api/v1/health/ready` | Marketplace orchestration | 200 |
| Passport | `https://passport.test.kiorly.com/` | J01.01 | 302 redirect |
| Marketing | `https://test.kiorly.com/ar` | J01.02 | 200 HTML |
| Kiorly Home | `https://app.test.kiorly.com/signin` | Staff product chooser | 200 HTML |
| Business sites | `https://business.test.kiorly.com/ar/` | CRM / websites | 200 HTML |
| Radiology API | `https://radiology.test.kiorly.com/api/v1/health/ready` | J01.20 | 404 — verify host/path |
| Dental API | `https://dental.test.kiorly.com/api/v1/health/ready` | J01.21 | 404 — verify host/path |
| Nurse API | `https://nurse.test.kiorly.com/api/v1/health/ready` | Workforce | Not found / DNS — verify manifest |

Local equivalents: `npm run api:ensure` → branch `/api/v1/health/ready`; perf smoke `npm run test:perf` → `/health/live`.

## Next actions

1. Operator exports `SMOKE_*` or KX E2E secret → re-run `scripts/j01-aws-test-plan.sh all` and update matrix JSON statuses with real PASS/FAIL only.
2. Agent 6: confirm radiology/dental TEST health URLs in [`31_AWS_TEST_DEPLOYMENT_MANIFEST.json`](./31_AWS_TEST_DEPLOYMENT_MANIFEST.json).
3. Agent 4: synthetic tenant `ops_depth_v4` override + migration materialisation → unblocks J01 money/T22 checkpoints on TEST.
4. Schedule `03-booking-golden.e2e.ts` against kx-test credentials for J01.04–07.

## Credentials / ops_depth (2026-12-14 follow-up)

- Synthetic: `owner@kx-e2e.kiorly.test` via Secrets Manager `/kx/test/e2e` (`CLINIC_E2E_OWNER_PASSWORD`).
- `GET /ops-depth/status` → `enabled: true` (`clinic.ops_depth_v4`).
- Script PR: https://github.com/mshall/kiorly-clinic/pull/189 **MERGED**.
