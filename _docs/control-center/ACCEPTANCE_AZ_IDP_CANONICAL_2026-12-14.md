# Canonical A–Z / IDP-A–L Acceptance Specification (2026-12-14)

**Authority:** Founder Control Center Final Runtime Integration directive (14 Dec 2026).  
**Supersedes:** Any reconstructed placeholder meanings for P–Z in `WS6_RELEASE_QUALIFICATION_2026-12-14.md`.  
**Rule:** Never reinterpret a scenario to match easier existing functionality. Preserve HIST-* cross-refs from Workspace #168.

---

## A–Z Business Acceptance

### A — Standalone Clinic
Verify actual organization registration, Clinic activation, subscription or entitlement, representative real Clinic workflow, and independence from Marketplace participation. A predicate that Marketplace participation is optional is insufficient.

### B — Marketplace-Connected Pharmacy
Verify one integrated journey: Canonical organization → Pharmacy Business activation → Marketplace connection → Marketplace pharmacy order → Acceptance → Fulfillment → Approved sandbox payment → Commission calculation → Settlement → Authorized reporting. Same canonical organization identity throughout. Verify independent Pharmacy operation, financial integrity, and that unrelated organizations cannot access the order or settlement. Do not classify B complete merely because reusable pharmacy/financial engines exist.

### C — Marketplace Suspension
Verify Marketplace participation suspension while Business subscription validity, independent product workflows, financial obligations and historical records remain intact.

### D — Scoped Operations Employee
Verify full structured ABAC using synthetic isolated accounts with legacy broad access disabled. Cover all applicable product, country, vertical, organization, tenant, facility, branch, resource, action, list, search, aggregate, mutation and export restrictions.

### E — Future Pricing
Verify draft pricing, simulation, independent approval, future effective date, actual activation, new contractual terms, historical preservation and audit.

### F — Financial Refund
Verify an actual approved isolated sandbox refund with initiation, maker-checker, fresh MFA, execution, idempotency, ledger entries, reconciliation and audit. Do not classify the whole sandbox scenario blocked solely because Gate D or live PSP is not approved. If a specific external sandbox credential is missing, complete all independent financial engineering and document that exact blocker.

### G — Executive Intelligence
Verify authoritative Marketplace and cross-vertical SaaS billing data, GMV, MRR, ARR, currency treatment, scope restrictions and no double counting.

### H — Healthcare Data Protection
Verify unauthorized disclosure is prevented through direct APIs, support, search, reports, exports, audit, logs, caches and notifications.

### I — Regional Isolation
Verify real structured multi-country resource authorization using synthetic regional records. No real future-country activation required for isolated authorization tests.

### J — Control Center Outage
Verify representative patient-facing and independent Business workflows remain operational during an isolated administrative failure. Do not test only a Boolean feature switch.

### K — Credential Expiry
Verify expiry, applicable eligibility restrictions, compliance case creation, historical preservation, reverification and restoration across relevant vertical models.

### L — Multiple Assignments
Verify no unauthorized Cartesian combination of roles, permissions, products, countries, verticals, organizations, tenants, resources and actions.

### M — Administrative Migration
Verify actual Passport-persisted structured assignment migration with inventory, proposal, trusted approval, execution, session revocation, authorization verification and governed recovery.

### N — Configuration Rollback
Verify versioned configuration publication, subsequent transactions, preserved historical terms, approved rollback and audit.

### O — Secure Export
Verify authorized scoped rows and fields, shared durable artifact storage, download authorization, expiration, revocation, offboarding denial and audit.

### P — Customer Success Lifecycle
Verify onboarding, activation, actual standalone product adoption, customer health, account ownership, tasks, escalation, renewal and reporting.

### Q — CMS Publishing Lifecycle
Verify draft, preview, approval, automatic scheduled publication, actual public website rendering, cache invalidation, version history and rollback.

### R — Marketing Campaign Lifecycle
Verify campaign configuration, approval, scheduling, synthetic conversion attribution, budget visibility where supported, performance reporting and completion. Do not activate unapproved real campaigns.

### S — Compliance Case Lifecycle
Verify credential issue, compliance case, assignment, evidence, decision, applicable restriction, reverification, restoration and audit.

### T — Support SLA Lifecycle
Verify ticket creation, assignment, priority, SLA calculation, escalation, resolution, reopening and reporting.

### U — Scheduled Reporting
Verify saved report, automatic authorized schedule execution, scoped generation, durable storage, download, revocation and audit.

### V — Platform Incident Recovery
Verify actual isolated operational failure, incident visibility, ownership, approved recovery, recovery result, audit and timeline.

### W — Custom Role Lifecycle
Verify role creation, permissions, scoped assignment, approval, actual authorized action, actual unauthorized denial, revocation and access review.

### X — Subscription and Entitlement Lifecycle
Verify subscription activation, entitlement provisioning, plan changes, renewal, approved cancellation, authoritative billing projection and historical preservation.

### Y — Identity Provider Compatibility
Verify the provider-independent authentication contract using actual provider acceptance evidence from IDP-A through IDP-L.

### Z — Cross-Vertical Operational Independence
Verify representative standalone and connected workflows across applicable healthcare verticals. Verify a failure or suspension in one product does not unintentionally disable unrelated products.

---

## IDP-A–L Multi-Provider Acceptance

### IDP-A — Cognito continuation
Existing approved Cognito authentication path continues without migration.

### IDP-B — Keycloak independent operation
Actual Keycloak-issued authentication, MFA, authorization, logout and session revocation.

### IDP-C — Controlled coexistence
Different approved populations use different providers without identity duplication or authorization leakage.

### IDP-D — Cognito-to-Keycloak migration
Actual isolated provider migration preserving canonical identity and domain ownership.

### IDP-E — Keycloak-to-Cognito migration
Supported reverse migration including required credential re-enrollment.

### IDP-F — Privileged workforce migration
MFA, scoped assignments, trusted approval, administrative login, session revocation and recovery.

### IDP-G — Migration rollback
Restoration of approved routing, identity reconciliation and session invalidation.

### IDP-H — Provider failure
Outage handling without authentication bypass, unsafe fallback or assurance downgrade.

### IDP-I — Token confusion prevention
Cross-issuer, cross-audience, cross-realm, cross-environment and unauthorized provider tokens denied.

### IDP-J — Unauthorized provider change denial
Unauthorized Marketplace, Business and Global staff cannot change authentication-provider configuration.

### IDP-K — Concurrent activation protection
Only one authorized configuration transition executes for a given scope and version.

### IDP-L — Administrative recovery
Independently recoverable administrative access after an isolated failed provider transition.

Use actual provider-issued tokens and synthetic accounts in approved isolated environments. Do not substitute helper tests for actual migration. Real-user production migration is not required to qualify these engineering scenarios.

---

## K01–K20
Preserve Account #66 evidence-gated verification. Missing/skipped/stale/blocked/malformed results must not count as PASS. Bind evidence to git commit, environment, market, run id, manifest version, evidence digest.
