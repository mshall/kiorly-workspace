# Control Center migration

Phased; no big-bang. Feature-flag / dual-role compatibility until cutover.

## Phase 1 — Discovery (this session)

- Inventory consoles, roles, hosts, Control Centers → DONE (docs).
- Classify capabilities → CAPABILITY_MATRIX.md.

## Phase 2 — Unified foundation (IN_PROGRESS in marketplace)

- productScope on roles; marketplace_super_admin / business_super_admin / platform_owner.
- Workspace catalogue + API deny.
- Ops shell: Control Center branding + workspace switcher.
- Drift tests updated.
- Legacy `super_admin` remains alias of platform_owner.

## Phase 3 — Module integration

- Map existing ops pages into workspaces without rewriting domain logic.
- Pay CC, Flags, Onboarding, Plans, Commissions stay REUSE.
- Executive aggregate dashboard (non-PHI).

## Phase 4 — Shared governance

- Approval framework consolidation (P1).
- Support / compliance / security views.
- Country selector with EG pilot enforcement.

## Phase 5 — Validation

- Permission matrix tests, isolation scenarios A–O from founder brief.
- Financial / auth / failure tests.
- UAT with ops users on kx-test.

## Phase 6 — Cutover

- Account mapping dry-run → founder review → apply on kx-test only.
  - API: `GET /api/v1/admin/internal/control-center/migration-preview` (marketplace repo; audited; no Passport writes).
  - Default proposal: legacy `super_admin` → `platform_owner`; product supers are founder-granted only; `ops_admin` kept.
  - **12 Dec 2026:** founder named holders; Passport seed + IdP allow-list APPLIED (`HOLDERS.md`). Staging Cognito demo seed path ready; real Cognito still human.
- Redirects from old mental model (“two admins”) to workspace switcher.
- Monitoring + rollback: re-enable legacy `super_admin` alias if needed.

## Phase 7 — Retirement

- Remove day-to-day use of unscoped `super_admin` after mapping complete.
- Do not delete audit history.

Rollback: keep the legacy host and its Passport callbacks and the legacy role name until DEPLOYED_TEST evidence and founder sign-off; host rollback steps are in `depth-master/decisions/D-admin-single-origin.md` section 6.
