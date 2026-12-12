# Brief for Cursor and other agents: separate the super admin of Kiorly (patient marketplace) from the super admin of Kiorly for Business

Status: NOT STARTED. Requested by the founder on 13 Dec 2026. Evidence labels apply (BUILT, FIXTURE_TESTED, LOCAL_VERIFIED, DEPLOYED_TEST, UNVERIFIED, BLOCKED). Written by the coordinator from a read-only inspection of repo `kiorly-marketplace` (its local checkout folder carries the old name) at `origin/main` on 13 Dec 2026. Re-verify every claim against the code before you rely on it.

## 0. Rules for this task (binding)
- Do not write the legacy brand word anywhere new (founder rule, 12 Dec 2026): use "marketplace" or "Kiorly" for the patient side and "Kiorly for Business" for the provider side. The legacy brand value still exists in code (see 2); touch it only as part of the rename plan in `_docs/depth-master/E_NAMING_MIGRATION.md`.
- No deploy by hand, no production data, no real credentials, no live pilot changes. Additive migrations only. Fetch and rebase before you push; never force-push. Changes reach kx-test only through the existing GitHub Actions after CI is green.
- AI is excluded from this programme. Nothing in the design may depend on it.
- This task changes authorization. Everything must fail closed: when a role or scope is unknown, deny.
- Founder decision of 10 Dec 2026 stays: privileged step-up uses a separate staff user pool with required MFA (memory `privileged-mfa-pool`).

## 1. The question the founder asked
"Have you separated the super admin of Kiorly Marketplace from the super admin of Kiorly for Business?" Answer: **no, not fully.** There is a split for department roles, but one unscoped `super_admin` sits above both.

## 2. What exists today (verified by reading code, not by running it)
Files in `apps/api/src/auth/` of the marketplace API repo:
- `internal-roles.ts`: one table for the guard, the dashboards API, the ops console mirror (`apps/ops/src/lib/roleAccess.ts`) and the role-matrix test (`apps/api/test/internal-roles.int.spec.ts`). Each role has `brand` (two values: the marketplace brand, whose value still carries the legacy name, and `kiorly`), `department`, `scoped`, `dashboards`, `stepUp`, `allow`.
- Marketplace-brand roles: `super_admin`, `ops_admin`, `finance`, `support`, `growth_admin` (broad, NOT scoped: they keep their `@Roles` behaviour) and `marketing`, `pricing_publisher`, `sales`, `legal`, `hr`, three `identity_*_steward` roles (scoped, deny by default, listed `allow` routes).
- Kiorly-brand roles (Kiorly products / Business back office): `kiorly_admin`, `kiorly_ops`, `kiorly_marketing`, `kiorly_sales`, `kiorly_finance`, `kiorly_legal`, `kiorly_hr`, `kiorly_support`. All scoped, deny by default.
- `kiorly-roles.ts` and `jwt-auth.guard.ts`: a token holding both families is refused (`FORBIDDEN_MIXED_ROLES`, ADR-062). A scoped token reaches only its `allow` list.
- **There is no Kiorly-for-Business super admin.** `kiorly_admin` is scoped and cannot do what `super_admin` does. By ADR-062 these actions are `super_admin` only: the commission maker-checker flow (propose and approve), Kiorly market launch, every price approval, lead routing settings, and the approval and rejection of lead onboarding drafts.
- `super_admin` opens **all dashboards for both brands** and is referenced in about 135 places under `apps/api/src` (for example growth, commissions, continuity, comms, care-hub, applicant portal, AI-gateway admin which is being removed).
- Two admin hosts exist per environment: the marketplace back office and the Kiorly products back office (named "Kiorly Ops" on `admin.test.kiorly.com`). Confirm in the code and infra which console each host serves and whether the sign-in pools differ.
- Not verified at all: whether the Business site's admin content (`kiorly-account`, `apps/kiorly-site`) is edited through the marketplace API's `super_admin` (the site comments say "a Kiorly super admin and ops"), how Passport (`kiorly-account`) models staff, and whether the staff user pool with MFA from the 10 Dec decision exists in infra and is used by both consoles.

## 3. Target (proposal for the founder to approve; build only after the design is approved)
1. Two product scopes: `marketplace` and `business`. Every internal role carries exactly one scope; the guard refuses a token whose scope does not match the route's product.
2. Two top roles: `marketplace_super_admin` (all marketplace routes and dashboards, none of Business) and `business_super_admin` (all Business routes and dashboards, none of the marketplace). The existing `super_admin` is retired or reduced to a break-glass `platform_owner` role: exactly one or two named people, MFA from the privileged staff pool, every use audited, no day-to-day use, alerts on use. Decide this with the founder.
3. Every route and every dashboard is tagged with a product scope. Shared platform routes (identity, audit integrity, messaging hub, flags catalogue, staff and access reviews) are either owned by `platform_owner` or split per scope with an explicit rule. Produce a table of every route that today accepts `super_admin` (about 135 references) and assign a scope or mark it shared; a reviewer must sign off the shared list.
4. Money and price approvals: keep two-person control. The approver and the proposer stay different people inside the same scope; a marketplace approver cannot approve a Business price and the reverse.
5. Feature flags, markets and launch controls: scope-aware. A marketplace super admin cannot change a Business flag and the reverse. Org-level flags follow the org's product.
6. Sign-in: separate Cognito app clients or claims per scope; the privileged staff pool with required MFA for both super admins. A token never carries both scopes. Extend `FORBIDDEN_MIXED_ROLES` to forbid mixing the two scopes.
7. Consoles: each console shows only its own navigation, dashboards and data; direct URL access to the other scope returns 403 and an audit event.
8. Data: audit and access-review tables record the scope; staff offboarding revokes every scope. No patient identifiers in any dashboard (existing rule).
9. Migration of existing accounts: an explicit, reviewed mapping (who becomes which super admin or a department role), additive, reversible, with a dry run and a report. Nobody loses access silently; nobody gains the other scope silently.

## 4. Work packages (suggested order)
- A. **Inventory (read-only):** list every route, controller guard and `@Roles('super_admin')` use, every dashboard key, every host, every user pool and app client, and every place the ops console mirrors the table. Deliver `_docs/depth-master/decisions/D-super-admin-inventory.md` with a route-by-route scope table. Evidence label for every row.
- B. **Design review:** short ADR (number only via `scripts/adr-new.sh`) with the target above, the break-glass rules and the migration plan. Founder approves before code.
- C. **Guard and table:** add the scope to `internal-roles.ts`, the guard, the console mirror and the generated route-table test; make the test fail when a route has no scope.
- D. **Consoles and hosts:** per-scope navigation and 403 handling; audit events for refused cross-scope attempts.
- E. **Identity:** claims or app clients per scope, privileged pool, MFA, session limits, tests that a token with both scopes is refused.
- F. **Migration and runbook:** dry run, mapping review, rollback.
- G. **Tests (required before any merge):** for every role and every scope a generated matrix proves allowed and denied routes; cross-scope attempts return 403 and write an audit row; mixed tokens refused; break-glass is audited; two-person price and commission approvals still hold per scope; no regression for the existing department roles.

## 5. Acceptance (what "done" means; nothing is "done" without evidence)
1. A route table generated from code shows every route with exactly one scope or an explicit `shared` mark, and a test fails on any untagged route.
2. A `marketplace_super_admin` token gets 403 on every Business route and the reverse (test proves it for all routes).
3. The break-glass role exists only for named people, is MFA-protected, and each use produces an alert and an audit row.
4. Existing scoped department roles behave as before (test).
5. The migration dry run lists every account with its new role and is reviewed by the founder before it is applied on kx-test.
6. Sign-in works on kx-test for both consoles with separate staff accounts (DEPLOYED_TEST evidence: command, date, result). Production stays a founder decision.

## 6. Needs the founder
- Approve the target in section 3, especially whether `platform_owner` exists and who holds it.
- Name the people for each super admin role and for break-glass.
- Decide which shared platform capabilities belong to `platform_owner` versus each scope.
- Approve the account migration mapping before it runs anywhere beyond a dry run.

## 7. Where to report
Update `_docs/LLM_HANDOFF.md` section 12 (newest first) and this file after each work package. Keep the matrix style of `_docs/depth-master/matrix/*.md` (requirement, status label, evidence, owner).
