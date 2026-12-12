# Kiorly Control Center — Implementation Report

Evidence labels only. Date: 12 Dec 2026 (Europe/Madrid).

## Executive summary

| Item | Status |
|---|---|
| One logical Control Center | **BUILT** — single `apps/ops` SPA + `apps/api` admin surface |
| Three workspaces (Global / Marketplace / Business) | **BUILT / FIXTURE_TESTED** — switcher + productScope + API tags |
| Not two Super Admin apps | **Preserved** — no second SPA |
| Product independence | **Preserved** — domain SoR unchanged; Control Center is control plane |
| Egypt Pilot P0 foundation | **PARTIALLY READY** — foundation merged; account mapping + live money still founder/gate blocked |
| Full mega-brief (all modules P0–P2) | **NOT complete** — P1/P2 and many P0 depths remain; see checklist |

Merged: marketplace PR #124, workspace PR #118 (12 Dec 2026).

## Implementation summary (selected)

| Capability | Previous | New | Status | Evidence |
|---|---|---|---|---|
| Workspace shell | Dual-host edition filter | Workspace switcher + env/country indicators | BUILT | `OpsLayout`, `workspaces.ts` |
| productScope RBAC | Brand/edition only | Global / marketplace / business + FORBIDDEN_WORKSPACE | BUILT / FIXTURE_TESTED | `internal-roles.ts`, unit specs |
| Product supers | Single `super_admin` | `platform_owner`, `marketplace_super_admin`, `business_super_admin` | BUILT | Roles matrix |
| Legacy OpsOnly continuity | Broad ops_admin | Multi-workspace during migration | BUILT | canAccessWorkspace policy |
| Migration dry-run | None | `GET …/migration-preview` + ops page | BUILT / FIXTURE_TESTED | unit + UI |
| Executive strip | Role homes only | `/executive` reuses aggregates; no fabricated metrics | BUILT | `ControlCenterExecutivePage` |
| Live PSP / production enablement | — | — | **BLOCKED** Gate D / counsel | flags OFF |

## Security

- Product supers hard-isolated; cannot satisfy `@Roles('super_admin')` on **Global**-tagged routes.
- Marketplace + Business family mix refused without break-glass.
- Support lookup remains masked; no clinical Data Plane in Control Center homes.
- Migration preview audited; no Passport writes.

## Pilot P0 classification

See `PILOT_P0_CHECKLIST.md` (updated after foundation merge).

## Cost

No new infrastructure. Reuses existing ops SPA, Nest API, Passport workforce clients, and aggregate endpoints.

## Remaining (honest)

- Founder-named holders for platform_owner / product supers (Passport).
- Unify ops queues UX; deeper support / compliance modules.
- Full acceptance scenarios A–O as integration/E2E (unit coverage for D/L/C only so far).
- Naming/fitness debt on workspace `main` (pre-existing; docs PR did not raise brand-text).
- P1/P2 international, ABAC, commercial simulation — not claimed READY.
