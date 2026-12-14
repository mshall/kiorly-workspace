# Control Center Acceptance Scenarios A–O (harness view)

> **CLOSE-037 (14 Dec 2026):** canonical names and meanings for **all 26 letters A–Z** are in [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md); programme status in [`EXECUTABLE_CLOSURE_BACKLOG.md`](./EXECUTABLE_CLOSURE_BACKLOG.md) §8. This page lists only what the existing marketplace A–O harness proves. **Harness drift (open, engineering):** `control-center-ao.ts` still uses pre-directive names (Pricing Configuration, Global Executive View, Unauthorized Data Access, Provider License Expiry, Multi-Role Administrator, Legacy Migration, Provider Data Export) and narrower predicates, and has no P–Z suites — harness predicates do not close canonical letters.

**Source:** Founder mega-brief *Kiorly Control Center — Unified Enterprise Administration & Operations Platform* §40.  
**Harness:** Marketplace `apps/api/src/ops/control-center-ao.ts` + `.unit.spec.ts` (FIXTURE_TESTED: 18 pure-function tests over the workspace catalogue and helpers, **no HTTP, no guard, no tokens**) and `apps/ops/e2e/control-center-ao.spec.ts` (LOCAL_E2E_TESTED: 6 tests, 3 direct API calls, when the local stack is up).  
**Depth (R-14, 13 Dec 2026):** these predicates prove the catalogue says the right thing; they do **not** prove the API denies a real token. No letter is `DEPLOYED_TEST` (marketplace not deployed). Authoritative status: [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md).  
**Not flipped by this suite:** Gate D / live Pay, AI, Cognito AWS pool apply.

| Letter | Name | Harness evidence | Notes |
|---|---|---|---|
| A | Standalone Clinic | FIXTURE_TESTED (predicate) | Business workspace isolation; no HTTP-level test |
| B | Marketplace-Connected Pharmacy | PARTIAL | Code label `REUSE` (catalogue tags only) — reusable engines do not complete B; integrated journey required |
| C | Marketplace Suspension | FIXTURE_TESTED (predicate) | Marketplace vs Business tags |
| D | Scoped Operations Employee | FIXTURE_TESTED (predicate) | EG-only for non-governance roles since #133; legacy `ops_admin` still reaches all workspaces (R-01) |
| E | Future Pricing | PARTIAL | Harness name was "Pricing Configuration"; CC commercial = SIMULATED only (R-12) |
| F | Financial Refund | IN_PROGRESS | Harness code label `BLOCKED` (Gate D) is withdrawn by the directive: sandbox refund engineering is required regardless of Gate D; #168 F1/F2 StepUp LOCAL_E2E_TESTED |
| G | Executive Intelligence | FIXTURE_TESTED (predicate) + LOCAL_E2E_TESTED | `/executive`, `/queues`; no double-count check on data (R-08) |
| H | Healthcare Data Protection | FIXTURE_TESTED (predicate) + LOCAL_E2E_TESTED | Masked lookup; ticket free text unfiltered (R-11) and list unscoped (R-10) |
| I | Regional Isolation | FIXTURE_TESTED + LOCAL_E2E_TESTED | `FORBIDDEN_COUNTRY` for SA; role-scoped since #133; no header ⇒ no check (R-06) |
| J | Control Center Outage | FIXTURE_TESTED (predicate) | Kill switch covers CC endpoints only (R-13) |
| K | Credential Expiry | PARTIAL | Harness name was "Provider License Expiry" (code label `REUSE`); JIT cannot mint clinical roles |
| L | Multiple Assignments | FIXTURE_TESTED (predicate) | `FORBIDDEN_MIXED_ROLES`. Per-seat countries **BUILT** on Passport #56 (EG for department seats, `*` for governance). Second-market seat rows are founder-blocked |
| M | Administrative Migration | FIXTURE_TESTED + LOCAL_E2E_TESTED (dry-run) | No apply path (R-17) |
| N | Configuration Rollback | PARTIAL | Simulate is pure; no rollback exercised |
| O | Secure Export | PARTIAL | Existing export modules REUSE; no CC export SoR |

## How to run

```bash
# Fixture harness (no stack)
cd kiorly-marketplace && npm run test:unit -w apps/api -- --testPathPatterns=control-center-ao

# Local E2E (API :4000, Passport :4400, Postgres :5433)
cd kiorly-marketplace && npm run e2e -w apps/ops -- control-center-ao
```

## Still founder / infra

- Live Cognito holder MFA enrol on pilot/prod pools
- Gate D / live PSP refunds (Scenario F money path)
- Full human UAT walkthrough with named seats (`shall@`, `admin.*@`)
- HTTP-level A–O through `JwtAuthGuard` with one token per role (R-14) — IN_PROGRESS (Wave 1)
- Marketplace green CI (#131) + Deploy to kx-test (R-15, R-16)
