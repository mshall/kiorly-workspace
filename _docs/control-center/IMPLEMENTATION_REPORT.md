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

Merged: marketplace PR #124 + #125 + #126 + **#127** (`9978ba74`, 13 Dec 2026); workspace PR #118 + #119 + #120 + **#121** (`29670cc5`, 13 Dec 2026).

## Implementation summary (selected)

| Capability | Previous | New | Status | Evidence |
|---|---|---|---|---|
| Workspace shell | Dual-host edition filter | Workspace switcher + env/country indicators | BUILT | `OpsLayout`, `workspaces.ts` |
| productScope RBAC | Brand/edition only | Global / marketplace / business + FORBIDDEN_WORKSPACE | BUILT / FIXTURE_TESTED | `internal-roles.ts`, unit specs |
| Product supers | Single `super_admin` | `platform_owner`, `marketplace_super_admin`, `business_super_admin` | BUILT | Roles matrix |
| Legacy OpsOnly continuity | Broad ops_admin | Governed exception `NX-CC-LEGACY-BROAD-WORKSPACE`, env-killable (#134) | BUILT / FIXTURE_TESTED (not retired) | `LEGACY_BROAD_WORKSPACE_EXCEPTION` |
| Fail-closed admin routes | Untagged routes skipped | `classifyAdminRoute` + lint fitness; unclassified admin → 403 (#134, #135) | BUILT / FIXTURE_TESTED | `admin-route-classification.ts` |
| Migration dry-run | None | `GET …/migration-preview` + ops page | BUILT / FIXTURE_TESTED | unit + UI |
| Executive strip | Role homes only | `/executive` reuses aggregates; no fabricated metrics | BUILT | `ControlCenterExecutivePage` |
| Live PSP / production enablement | — | — | **BLOCKED** Gate D / counsel | flags OFF |
| Flag console ownership | Shared SA flags | `flagOwner` / `FORBIDDEN_CONSOLE_SCOPE` (adapt PR #122) | BUILT / FIXTURE_TESTED | `flag-console.unit.spec.ts` |
| Effective permissions | `me` roles only | productScopes / workspaces / flagConsole | BUILT | `GET admin/internal/me` |
| Approvals inbox | Role homes only | Aggregate pending counts API + ops page | BUILT | `…/approvals-inbox` |
| Admin search / favorites | Support lookup page | Search wrapper + sessionStorage favorites | BUILT | ops pages + `favorites.ts` |
| Support tickets (P1) | Lookup only | Masked ticket SoR + ops page | BUILT / FIXTURE_TESTED | `ControlCenterSupportTicket`, `/control-center/support` |
| JIT elevation (P1) | None | Time-boxed grants + JWT merge | BUILT / FIXTURE_TESTED | `ControlCenterJitGrant`, step-up grant/revoke |
| Country ABAC (P2) | None | Role-scoped markets (non-governance = EG), conflicting headers fail closed (#133) | BUILT / FIXTURE_TESTED (partial) | `FORBIDDEN_COUNTRY`, markets endpoint |
| CMS hub (P1) | Separate SEO/plans | `/control-center/content` hub | BUILT | links `/seo` + `/kiorly-plans` |
| Commercial simulate (P2) | None | Dry-run `SIMULATED` only | BUILT / FIXTURE_TESTED | `…/commercial-simulate` |

## Security

- Product supers hard-isolated; cannot satisfy `@Roles('super_admin')` on **Global**-tagged routes (flags/gates intentionally untagged; console ownership applies).
- Marketplace + Business family mix refused without break-glass.
- Support lookup and support tickets remain masked; no clinical Data Plane in Control Center homes.
- Migration preview audited; no Passport writes.
- Cross-console flag writes → `FORBIDDEN_CONSOLE_SCOPE`.
- JIT cannot self-elevate; grant/revoke require fresh MFA step-up.

## Pilot P0 classification

See `PILOT_P0_CHECKLIST.md` (updated after foundation merge).

## Cost

No new infrastructure. Reuses existing ops SPA, Nest API, Passport workforce clients, and aggregate endpoints. Additive Prisma tables only.

## A–O harness (13 Dec 2026)

- Codified scenarios A–O: marketplace `control-center-ao` unit (**FIXTURE_TESTED**, 17 cases) + ops Playwright `control-center-ao.spec.ts` (**LOCAL_E2E_TESTED**, 6/6 on local API+IdP).
- Kill switch enforced: `CONTROL_CENTER_ENABLED=false` → `403 FEATURE_DISABLED` on CC APIs; ops hides shell nav.
- Migration preview bugfix: `OpsStaffContact.lastSeenAt` (was invalid `updatedAt`).

## Remaining (honest)

**Authoritative status is [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) (13 Dec 2026, matrix refresh 8).** None of the marketplace Control Center code is DEPLOYED_TEST: last completed `main` CI red since #127; #131 merged as `dc17404` (tip CI run `49047674356` still QUEUED — not CI_VERIFIED; agent cancel 403); Deploy to kx-test SKIPPED.

- Control Center shell: **ENABLED** for test/pilot/prod (founder GO 12 Dec 2026) — see `ENABLEMENT.md`.
- Passport holders **named + seeded** (local / Cognito demo path) — see `HOLDERS.md`. Staging/pilot **real** Cognito still human MFA apply.
- Gate D / live Pay / PSP — BLOCKED (not flipped by CC enablement).
- Full A–O E2E against live holders — founder UAT.
- Naming/fitness debt on workspace `main` (pre-existing; temporary naming exceptions for lab/contracts).
- Multi-country ABAC beyond EG shell — not claimed READY for non-EG production.
