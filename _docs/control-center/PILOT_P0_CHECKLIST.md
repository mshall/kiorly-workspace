# Egypt Pilot — Control Center P0 checklist

Classify: READY | PARTIALLY READY | NOT READY | BLOCKED.  
Updated after foundation merge (marketplace #124, workspace #118) + continuation wave. **13 Dec 2026 (refresh 8):** match [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) (authoritative). Nothing below is DEPLOYED_TEST / CI_VERIFIED: marketplace `main` last completed CI red since #127; tip `dc17404` (#131 merged) CI run `49047674356` still QUEUED (agent cancel 403); Deploy to kx-test SKIPPED.

| P0 item | Class | Notes |
|---|---|---|
| Unified application shell | READY | Control Center branding, workspace switcher, env + EG country indicators |
| Marketplace / Business / Global workspaces | READY | Switcher + scopes + API tags; legacy ops multi-workspace during migration |
| Admin auth + MFA step-up | PARTIALLY READY | Step-up exists; Passport `14e30e7` DEPLOYED_TEST; Cognito holder apply + signed-in TOTP UNVERIFIED (R-04). Founder runbook: [COGNITO_MFA_PILOT_RUNBOOK.md](./COGNITO_MFA_PILOT_RUNBOOK.md) |
| Control Center enablement | PARTIALLY READY | ENABLED is config only; code NOT DEPLOYED; kill switch covers CC endpoints only (R-05, R-13) |
| Scoped RBAC + backend enforce | PARTIALLY READY | Fail-closed classification BUILT (#134/#135, R-02); legacy-broad bypass ON by default (R-01); missing route key still fails open |
| Tenant isolation | READY (products) | Admin must not bypass product SoR |
| Sensitive data protection | PARTIALLY READY | support-lookup masked; expand audits |
| Org / provider registry | PARTIALLY READY | Identity modules exist |
| Provider onboarding / verification | READY (flags OFF) | E09 + Connect |
| Org management | PARTIALLY READY | Business ops paths |
| Patient account admin | PARTIALLY READY | Masked lookup only on `main`; governed reference-only lookup IN_PROGRESS ([#150](https://github.com/mshall/kiorly-marketplace/pull/150), unit-tested on branch, CI pending, not deployed); suspend/restore stays in the reliability domain |
| Marketplace booking/order mgmt | READY (ops) | Existing modules |
| Subscription / pricing / commission | READY (maker-checker) | Live money BLOCKED Gate D |
| Financial visibility / refunds | PARTIALLY READY | PCC; live PSP BLOCKED |
| Ops work queues | PARTIALLY READY | `/queues` landing links existing queues with live counts; full ticket SoR later |
| Approvals inbox | READY (aggregate) | `GET …/approvals-inbox` + `/control-center/approvals`; no new ticket SoR |
| Effective permissions | READY | `admin/internal/me` + `/control-center/permissions` |
| Admin search | PARTIALLY READY | Wrapper over masked support lookup on `main`; permission-aware multi-category search IN_PROGRESS ([#151](https://github.com/mshall/kiorly-marketplace/pull/151), unit-tested on branch, CI pending, not deployed) |
| Customer support | PARTIALLY READY | Lookup + resolution; tip still status-only; product+country ABAC + `supportTicketFreeTextWarnings` OPEN await CI on [#136](https://github.com/mshall/kiorly-marketplace/pull/136) `c471e340` (FIXTURE_TESTED on branch; R-10/R-11) |
| Compliance admin | PARTIALLY READY | License/onboarding docs |
| Audit logging | PARTIALLY READY | Seal + growth audit; migration preview audited |
| Approvals | READY (aggregate) | Unified inbox over domain maker-checker queues |
| Egypt country config | READY (packs) | Shell shows EG; other countries OFF |
| Feature flags | READY | Console ownership Business vs Marketplace (`FORBIDDEN_CONSOLE_SCOPE`) |
| Messaging Hub admin | READY (MOCK providers) | |
| Platform health dashboards | PARTIALLY READY | Outbox / ops; not full observability embed |
| Executive dashboard | PARTIALLY READY | `/executive` reuses aggregates; no fabricated GMV/PHI |
| Account migration dry-run | READY (dry-run) | API + UI; Passport apply BLOCKED until founder |
| Regression + security tests | NOT READY | Merged: A–O = predicates + 6 Playwright. Open [#140](https://github.com/mshall/kiorly-marketplace/pull/140): real HTTP C/H/J (await CI, not deployed; R-14). Tip `dc17404` GHA CI still QUEUED run `49047674356` (R-15; not CI_VERIFIED) |

**Pilot rule:** do not delay Egypt provider pilot for P1/P2 Control Center depth. Ship foundation + REUSE modules first; keep flags OFF for unapproved money/messaging.
