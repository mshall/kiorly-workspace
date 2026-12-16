# Kiorly Control Center — Architecture

Evidence: BUILT design (docs) + foundation implementation in `kiorly-marketplace` (see repo `Docs/CONTROL_CENTER.md`). Founder GO 12 Dec 2026: Control Center shell ENABLED by default for test/pilot/prod (see `ENABLEMENT.md`). Live Pay / AI remain separately gated.

## 1. Goal

One logical administrative application — **Kiorly Control Center** — with three isolated administrative workspaces, granular scoped authorization, shared governance, and independently operable products.

```mermaid
flowchart TB
  CC[Kiorly Control Center]
  CC --> G[Global workspace]
  CC --> M[Marketplace workspace]
  CC --> B[Business workspace]
  G --> CP[Administrative control plane]
  M --> CP
  B --> CP
  CP --> ID[Identity and access]
  CP --> POL[Policies and flags]
  CP --> FIN[Finance and Pay]
  CP --> OPS[Operations queues]
  CP --> AUD[Audit]
  CP --> ENG[Shared platform engines]
  ENG --> V1[Clinic / Nurse]
  ENG --> V2[Dental]
  ENG --> V3[Pharmacy]
  ENG --> V4[Lab]
  ENG --> V5[Radiology]
```

## 2. Deployment shape (REUSE)

| Layer | Owner repo | Notes |
|---|---|---|
| Admin SPA | `kiorly-marketplace` / `apps/ops` | Single build; workspace switcher + host default |
| Admin API | `kiorly-marketplace` / `apps/api` | `/api/v1/admin/*` + control-plane; workspace tags |
| Workforce IdP | `kiorly-account` (Passport) | Separate admin OIDC clients; MFA / step-up |
| Domain SoR | Clinic, Pharmacy, Lab, Radiology, Dental | Clinical logic stays in products |
| Docs / registry | `kiorly-workspace` | Hosts, ADRs, handoff |

Hosts (registry): ONE canonical admin origin per environment, `admin.<env>.kiorly.com` (production `admin.kiorly.com`, prepared only), with stable entry routes `/global`, `/marketplace`, `/business`; `marketplace.admin.<env>.kiorly.com` and `business.admin.<env>.kiorly.com` are redirect-only aliases (302, no session). The workspace comes from the route and the claims; the host never decides authority. Decision: `_docs/depth-master/decisions/D-admin-single-origin.md` (supersedes the multi-origin addendum).

## 3. Workspaces

| Workspace | Purpose | Typical roles |
|---|---|---|
| **Global** | Cross-product governance: flags, Pay control plane, identity registry, audit integrity, country packs, security | `platform_owner` (break-glass), identity stewards, finance for Pay CC |
| **Marketplace** | Patient-facing commercial ops: bookings, growth, reviews, marketplace commissions, patient account support | `marketplace_super_admin`, ops/growth/support (marketplace brand) |
| **Business** | Provider SaaS: orgs, plans, markets, partner onboarding, provider directory, Kiorly for Business finance views | `business_super_admin`, `kiorly_*` department roles |

Functional modules (Finance, Ops, Marketing, Compliance, Support, Security, Analytics) are **views inside workspaces**, not separate platforms.

## 4. Authorization model

RBAC + product scope + (later) country / org / vertical ABAC.

- Every internal role carries exactly one `productScope`: `global` | `marketplace` | `business`.
- Tokens must not mix Marketplace-family and Business-family roles (ADR-062). Extend to refuse mixed marketplace_super_admin + business_super_admin without `platform_owner`.
- Frontend hiding is never authorization. API returns `FORBIDDEN_WORKSPACE` / `FORBIDDEN_ROLE`.
- **Hard isolation** for `marketplace_super_admin` / `business_super_admin`. **Legacy broad roles** (`ops_admin`, `finance`, `support`, `growth_admin`) may enter every workspace during migration so historical OpsOnly routes keep working; `@Roles` stay authoritative until accounts migrate.
- Default deny for unknown product supers. `platform_owner` / legacy `super_admin` (compat): break-glass across workspaces; MFA step-up for sensitive actions; audited.

## 5. Control Plane vs Data Plane

| Control Plane (allowed with purpose) | Data Plane (denied by default) |
|---|---|
| Org/tenant admin, commercial config, flags, queues, aggregated KPIs | Medical records, eRx content, lab/rad reports, clinical attachments |
| Masked patient account support lookups | Unrestricted patient 360 / PHI export |

## 6. Product independence

- Control Center downtime must not stop bookings or provider product workflows.
- Marketplace suspension ≠ Business tenant disable (explicit separate action).
- Standalone Business orgs need no Marketplace participation.

## 7. What we deliberately do not build

- Second Super Admin SPA or second admin API.
- Micro-frontends without demonstrated need.
- Central unrestricted clinical database.
- AI-dependent admin workflows (excluded).
- Competing financial ledgers (use Kiorly Pay / existing money paths).
