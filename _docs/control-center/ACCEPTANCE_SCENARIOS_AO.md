# Control Center Acceptance Scenarios A–O

**Source:** Founder mega-brief *Kiorly Control Center — Unified Enterprise Administration & Operations Platform* §40.  
**Harness:** Marketplace `apps/api/src/ops/control-center-ao.ts` + `.unit.spec.ts` (FIXTURE_TESTED) and `apps/ops/e2e/control-center-ao.spec.ts` (LOCAL_E2E_TESTED when the local stack is up).  
**Not flipped by this suite:** Gate D / live Pay, AI, Cognito AWS pool apply.

| Letter | Name | Harness evidence | Notes |
|---|---|---|---|
| A | Standalone Clinic | FIXTURE_TESTED | Business workspace isolation |
| B | Marketplace-Connected Pharmacy | FIXTURE_TESTED / REUSE | Dual-product paths + org identity REUSE |
| C | Marketplace Suspension | FIXTURE_TESTED | Marketplace vs Business tags |
| D | Scoped Operations Employee | FIXTURE_TESTED | Egypt ops scope + ABAC shell |
| E | Pricing Configuration | FIXTURE_TESTED / PARTIAL | CC commercial = SIMULATED only |
| F | Financial Refund | BLOCKED (Gate D) | Explicitly excluded from CC enablement |
| G | Global Executive View | FIXTURE_TESTED + LOCAL_E2E | `/executive`, `/queues` |
| H | Unauthorized Data Access | FIXTURE_TESTED + LOCAL_E2E | Masked support tickets |
| I | Regional Isolation | FIXTURE_TESTED + LOCAL_E2E | `FORBIDDEN_COUNTRY` for SA |
| J | Control Center Outage / kill switch | FIXTURE_TESTED | `CONTROL_CENTER_ENABLED=false` |
| K | Provider License Expiry | FIXTURE_TESTED / REUSE | JIT cannot mint clinical roles; credentials REUSE |
| L | Multi-Role Administrator | FIXTURE_TESTED | `FORBIDDEN_MIXED_ROLES` |
| M | Legacy Migration | FIXTURE_TESTED + LOCAL_E2E | Dry-run migration preview |
| N | Configuration Rollback | FIXTURE_TESTED / PARTIAL | Simulate is pure |
| O | Provider Data Export | FIXTURE_TESTED / PARTIAL | Market boundary + existing export modules |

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
