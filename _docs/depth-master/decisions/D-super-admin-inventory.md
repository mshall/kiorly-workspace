# D-super-admin-inventory (Work package A)

**Status:** BUILT (initial inventory from code read 13 Dec 2026). Re-run against tip before cutover.  
**Related:** [D-super-admin-separation.md](./D-super-admin-separation.md), `_docs/control-center/`.

## 1. Consoles and hosts

> SUPERSEDED 16 Dec 2026 by `D-admin-single-origin.md`: one canonical origin (`admin.<env>.kiorly.com`) serves all three workspaces; the table below is the history.

| Host family | Registry id | SPA | Default workspace (target) | OIDC client |
|---|---|---|---|---|
| `admin.<env>.kiorex.com` | `kiorex.admin` | apps/ops | Marketplace (+ Global if permitted) | `kiorex-ops` |
| `admin.<env>.kiorly.com` | `kiorly.admin` | apps/ops (same build) | Business (+ Global if permitted) | `kiorex-ops-kiorly` |

Evidence: `apps/ops/src/lib/edition.ts`, workspace `service-url-registry.yaml`.

## 2. Role → productScope (target mapping)

| Role | Brand (today) | productScope (target) | Notes |
|---|---|---|---|
| `super_admin` | kiorex | global (legacy alias of platform_owner) | Opens all dashboards both brands today — MIGRATE |
| `platform_owner` | — | global | NEW break-glass |
| `marketplace_super_admin` | — | marketplace | NEW |
| `business_super_admin` | — | business | NEW |
| `ops_admin`, `support`, `growth_admin`, `marketing`, `sales`, `pricing_publisher` | kiorly | marketplace | Broad/scoped as today |
| `finance`, `legal`, `hr` | kiorly | global *(shared governance)* or marketplace | Confirm: finance often Pay → global |
| Identity stewards | kiorly | global | Registry |
| `kiorly_*` | kiorly | business | ADR-062 family |

## 3. Ops nav → workspace (initial)

| Workspace | Paths (prefix) |
|---|---|
| **Global** | `/flags`, `/pay-control`, `/integrations`, `/identity`, `/identity-governance`, `/comms`, `/staff`, `/access-review`, `/insurance-control`, `/channels-config`, `/operations` (system) |
| **Marketplace** | `/bookings`, `/moderation`, `/reviews`, `/liquidity`, `/safety`, `/held-deposits`, `/home-gate`, `/availability`, `/acquisition`, `/growth`, `/growth-*`, `/resolution`, `/reliability` |
| **Business** | `/providers`, `/orders`, `/onboarding`, `/partner-onboarding`, `/partner-leads`, `/leads`, `/kiorly-markets`, `/kiorly-plans`, `/reference-catalogues`, `/lab-facilities`, `/provider-ops`, `/provider-success`, `/onboarding-kpis`, `/fees` (Business view), `/rx-relay`, `/imaging-links`, `/lab-result-holds` |
| **Shared / Money** | `/finance`, `/commissions`, `/commission-policy`, `/pay-ops`, `/payments-connection`, `/reconciliation`, `/revenue-assurance` — tag per API surface; UI may appear in multiple workspaces with scope checks |

Exact machine table lives in marketplace `apps/api/src/auth/control-center-workspaces.ts` once merged (source of truth for tests).

## 4. `super_admin` / SuperAdminOnly surface (categories)

Counts from discovery (API src, excluding specs): ~63 `@SuperAdminOnly()`, ~45 `@Roles(...super_admin...)`, ~102 `@OpsOnly()` (includes SA). Grouped:

- **Global:** control-plane flags/gates, Pay orchestration CC, insurance CC, ops audit seal, organization-registry/EMPI, comms, messaging reveal, channel-config, webhooks replay
- **Marketplace:** growth writes, bookings/moderation/liquidity/safety, care-hub/medical-travel/continuity, availability pause
- **Business:** kiorly-markets launch, site-plans publish, partner-onboarding approve, lab/imaging/pharmacy ops, provider-ops/provisioning

Full route-by-route CSV regeneration: run marketplace role-matrix test harness after foundation lands; attach output to this file’s “Evidence” section.

## 5. Founder decisions still required

See D-super-admin-separation §6: who holds `platform_owner`, shared capability ownership, migration mapping before kx-test apply.
