# Egypt Pilot — Control Center P0 checklist

Classify: READY | PARTIALLY READY | NOT READY | BLOCKED.

| P0 item | Class | Notes |
|---|---|---|
| Unified application shell | PARTIALLY READY | Foundation in flight |
| Marketplace / Business / Global workspaces | PARTIALLY READY | Switcher + scopes in flight |
| Admin auth + MFA step-up | PARTIALLY READY | Step-up exists; privileged pool UNVERIFIED |
| Scoped RBAC + backend enforce | PARTIALLY READY | productScope + FORBIDDEN_WORKSPACE in flight |
| Tenant isolation | READY (products) | Admin must not bypass product SoR |
| Sensitive data protection | PARTIALLY READY | support-lookup masked; expand audits |
| Org / provider registry | PARTIALLY READY | Identity modules exist |
| Provider onboarding / verification | READY (flags OFF) | E09 + Connect |
| Org management | PARTIALLY READY | Business ops paths |
| Patient account admin | PARTIALLY READY | Masked lookup only |
| Marketplace booking/order mgmt | READY (ops) | Existing modules |
| Subscription / pricing / commission | READY (maker-checker) | Live money BLOCKED Gate D |
| Financial visibility / refunds | PARTIALLY READY | PCC; live PSP BLOCKED |
| Ops work queues | PARTIALLY READY | Multiple queues; unify later |
| Customer support | NOT READY | Lookup only |
| Compliance admin | PARTIALLY READY | License/onboarding docs |
| Audit logging | PARTIALLY READY | Seal + growth audit; expand |
| Approvals | PARTIALLY READY | Domain-specific maker-checker |
| Egypt country config | READY (packs) | Other countries OFF |
| Feature flags | READY | |
| Messaging Hub admin | READY (MOCK providers) | |
| Platform health dashboards | PARTIALLY READY | Ops pages; not full observability embed |
| Executive dashboard | NOT READY | Aggregates TBD |
| Regression + security tests | PARTIALLY READY | Matrix tests; workspace tests in flight |

**Pilot rule:** do not delay Egypt provider pilot for P1/P2 Control Center depth. Ship foundation + REUSE modules first; keep flags OFF for unapproved money/messaging.
