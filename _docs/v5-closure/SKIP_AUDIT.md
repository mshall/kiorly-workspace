# V5 closure: skip / todo audit of the journey suites

Command: `git grep -nE "(test|it|describe)\.(skip|todo|fixme|fail)\(|\b(xit|xdescribe|xtest)\(|\{ *(skip|todo): |\.skip\(|\.todo\(" -- apps scripts e2e` on Clinic tip `d687ee84` (15 Dec 2026), plus `npm run test:unit` (api + web) which reported 5 skipped.

## Rule now enforced

- `scripts/j01/lib.sh`: `step_skip` no longer produces SKIPPED. It records BLOCKED with the reason; an empty reason is a FAIL. Verified: before, `journey.sh` printed PASS 10 / SKIPPED 12 / BLOCKED 4 and companion SKIPPED 4; after, SKIPPED 0, BLOCKED 16 and 4 (rerun 15 Dec 22:15Z, rows in `evidence/`).
- `scripts/j01/l2.sh` (unchanged): a test file that declares zero tests, runs zero, or has pass < tests (a skip or todo hides coverage) is FAIL; a missing file is MISSING; `scripts/j01/l2-runner-fixtures.sh` proves it (10/10 fixtures ok).

## Journey suites (every file named in `evidence/` L2 records)

The 37 files referenced by `scripts/j01/*.sh` plus the 18 records of `j01-l2.sh` contain no skip, todo or fixme marker (the grep above found none in them). Not hiding any mandatory failure.

## Skips elsewhere in the Clinic repo that a journey or money claim could lean on

| File | Marker | Why | Classification |
|---|---|---|---|
| `billing/qa02-billing-money-path.integration.test.ts`, `billing-platform/qa02-kiorly-money-path.integration.test.ts`, `credits/qa02-credit-wallet.integration.test.ts`, `compliance/sc02-pdpc-egypt-launch-gate.integration.test.ts` | `t.skip("DATABASE_URL not set")` | integration suites need Postgres | BLOCKED locally (no DB); run by CI job with a DB. Evidence is the CI run, not this session |
| `e03-tenant-isolation.integration.test.ts` | `skip` unless a `test_*` DB or CI=true | the sweep writes | BLOCKED locally; CI only |
| `billing-platform/ws5-kiorly-pay.joint.test.ts`, `kiorly/growth-evidence-live.integration.test.ts` | skip unless live flag set | joint test against the real product API | BLOCKED: needs the sibling product stack running |
| `marketplace/gc2-contract-gaps.node.test.ts` (2), `marketplace/cross-product-hints.integration.test.ts` | skip when the contracts sibling checkout is absent | contract schemas are read from the sibling repo | BLOCKED locally (this is the 2 api unit skips); needs the contracts checkout |
| `apps/web/src/features/health-twin/clinic-snapshot.node.test.ts` | skip when the private Health Twin package is not installed | vendor tarball is delivered only into AWS builds | BLOCKED (this is the 3 web unit skips); by design |
| `auth/kcv201-kiorly-oidc.integration.test.ts`, `encounters/cl05-encounter-lock.integration.test.ts` | data-conditional `t.skip` (seed has no phone / second physician) | seed shape | BLOCKED locally; CI seed decides |
| `apps/web/e2e/*.spec.ts` (qa01-golden-flow J01 describe, hf-access-levels, on07, onboarding, pl06, sb03, sb06, signin-edge, v42-command-center, wc2, growth-workspace) | `test.skip(cond, reason)` | Playwright against a local stack with demo seed; they refuse non-local hosts | BLOCKED on kx-test (J01.09 reason stated in `journey.sh`); local run only. `quick-setup-shots.spec.ts` is a screenshot tool, not coverage |

None of these is counted as PASS. Making them real on kx-test needs the synthetic bookable tenant, owner password, and an allowed-host browser driver (GOV-02 BLOCKED, unchanged).
