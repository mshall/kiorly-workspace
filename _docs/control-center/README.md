# Kiorly Control Center

**Status:** ENABLED by default (config; founder GO 12 Dec 2026) — code BUILT / FIXTURE_TESTED on marketplace `main`, **not** CI_VERIFIED and **not deployed** on kx-test as of 13 Dec 2026 (matrix refresh 8). Authoritative status: [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md).  
**Programme start:** 13 Dec 2026 (founder Control Center assignment).  
**Canonical admin UI today:** `kiorly-marketplace` `apps/ops` (`@kiorly/admin-web`) — one SPA on two host families (`admin.<env>.kiorex.com` marketplace edition, `admin.<env>.kiorly.com` Business edition).  
**Do not** implement two permanently independent Super Admin platforms.  
**Do not** leave day-to-day work on an unrestricted monolithic `super_admin`.  
**AI excluded** from this programme (still separately gated).

## Documents in this folder

| File | Purpose |
|---|---|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Target architecture: one Control Plane, three workspaces |
| [DISCOVERY.md](./DISCOVERY.md) | Current-state audit across repos |
| [CAPABILITY_MATRIX.md](./CAPABILITY_MATRIX.md) | Capability → REUSE/ENHANCE/… classification |
| [MIGRATION.md](./MIGRATION.md) | Phased migration and cutover |
| [PILOT_P0_CHECKLIST.md](./PILOT_P0_CHECKLIST.md) | Egypt Pilot P0 readiness |
| [ENABLEMENT.md](./ENABLEMENT.md) | Founder GO: enabled for test/pilot/prod |
| [HOLDERS.md](./HOLDERS.md) | Passport seat emails + MFA / reassignment |
| [COGNITO_MFA_PILOT_RUNBOOK.md](./COGNITO_MFA_PILOT_RUNBOOK.md) | Founder AWS / kx-test Cognito + mandatory MFA qualification (R-04 / MP-P0-06) |
| [ACCEPTANCE_SCENARIOS_AO.md](./ACCEPTANCE_SCENARIOS_AO.md) | Founder A–O scenarios + harness evidence |
| [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) | **Authoritative** closure status: Master Prompt P0 themes + review findings R-01..R-20 |

Related Depth Master briefs:

- `_docs/depth-master/decisions/D-super-admin-separation.md` — marketplace vs Business super-admin split
- `_docs/depth-master/decisions/D-super-admin-inventory.md` — route/workspace inventory (WP A)
- `_docs/adr/` — ADR for product scopes (number via `scripts/adr-new.sh`)
- `_docs/registry/service-url-registry.yaml` — `kiorex.admin` / `kiorly.admin` hosts

## Non-negotiables

1. Control Plane ≠ Data Plane: no blanket PHI/clinical record access for platform admins.
2. Marketplace and Business remain independently operable.
3. Authorization is server-side, default-deny, scope-aware.
4. Prefer existing engines and ops modules; consolidate, do not duplicate.
5. Prefer `admin.kiorly.com` as the long-term Control Center host family; keep dual hosts during migration.
