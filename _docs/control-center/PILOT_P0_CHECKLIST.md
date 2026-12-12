# Egypt Pilot — Control Center P0 checklist

Classify: READY | PARTIALLY READY | NOT READY | BLOCKED.  
Updated after foundation merge (marketplace #124, workspace #118) + continuation wave.

| P0 item | Class | Notes |
|---|---|---|
| Unified application shell | READY | Control Center branding, workspace switcher, env + EG country indicators |
| Marketplace / Business / Global workspaces | READY | Switcher + scopes + API tags; legacy ops multi-workspace during migration |
| Admin auth + MFA step-up | PARTIALLY READY | Step-up exists; founder seats seeded (Passport); Cognito real-pool MFA enrol on first login |
| Control Center enablement | READY | ENABLED default ON for test/pilot/prod (founder GO 12 Dec 2026); kill switch `CONTROL_CENTER_ENABLED=false` |
| Scoped RBAC + backend enforce | READY | productScope + FORBIDDEN_WORKSPACE; product supers blocked from Global `@Roles(super_admin)` |
| Tenant isolation | READY (products) | Admin must not bypass product SoR |
| Sensitive data protection | PARTIALLY READY | support-lookup masked; expand audits |
| Org / provider registry | PARTIALLY READY | Identity modules exist |
| Provider onboarding / verification | READY (flags OFF) | E09 + Connect |
| Org management | PARTIALLY READY | Business ops paths |
| Patient account admin | PARTIALLY READY | Masked lookup only |
| Marketplace booking/order mgmt | READY (ops) | Existing modules |
| Subscription / pricing / commission | READY (maker-checker) | Live money BLOCKED Gate D |
| Financial visibility / refunds | PARTIALLY READY | PCC; live PSP BLOCKED |
| Ops work queues | PARTIALLY READY | `/queues` landing links existing queues with live counts; full ticket SoR later |
| Approvals inbox | READY (aggregate) | `GET …/approvals-inbox` + `/control-center/approvals`; no new ticket SoR |
| Effective permissions | READY | `admin/internal/me` + `/control-center/permissions` |
| Admin search | PARTIALLY READY | Wrapper over masked support lookup |
| Customer support | PARTIALLY READY | Lookup + resolution; not full shared ticket desk |
| Compliance admin | PARTIALLY READY | License/onboarding docs |
| Audit logging | PARTIALLY READY | Seal + growth audit; migration preview audited |
| Approvals | READY (aggregate) | Unified inbox over domain maker-checker queues |
| Egypt country config | READY (packs) | Shell shows EG; other countries OFF |
| Feature flags | READY | Console ownership Business vs Marketplace (`FORBIDDEN_CONSOLE_SCOPE`) |
| Messaging Hub admin | READY (MOCK providers) | |
| Platform health dashboards | PARTIALLY READY | Outbox / ops; not full observability embed |
| Executive dashboard | PARTIALLY READY | `/executive` reuses aggregates; no fabricated GMV/PHI |
| Account migration dry-run | READY (dry-run) | API + UI; Passport apply BLOCKED until founder |
| Regression + security tests | READY (harness) | A–O FIXTURE_TESTED + LOCAL_E2E_TESTED shell; founder live-holder UAT optional |

**Pilot rule:** do not delay Egypt provider pilot for P1/P2 Control Center depth. Ship foundation + REUSE modules first; keep flags OFF for unapproved money/messaging.
