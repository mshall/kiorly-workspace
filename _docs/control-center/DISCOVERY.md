# Control Center — Current-state discovery

**Date:** 13 Dec 2026. Labels: verified by reading code in `kiorly-marketplace`, `kiorly-workspace` registry, Drive handoff snapshot. Re-verify before relying on counts.

## 1. What already exists (REUSE)

| Capability | Location | Classification |
|---|---|---|
| Single admin SPA | `kiorly-marketplace/apps/ops` (`@kiorly/admin-web`) | REUSE → ENHANCE (workspaces) |
| Dual host edition | `edition.ts` + registry `kiorex.admin` / `kiorly.admin` | SUPERSEDED 16 Dec 2026: single canonical origin + entry routes (`D-admin-single-origin`); edition kept only as rollback |
| Internal role matrix | `apps/api/src/auth/internal-roles.ts` + ops `roleAccess.ts` | REUSE → REFACTOR (productScope) |
| ADR-062 brand split | `kiorly-roles.ts`, FORBIDDEN_MIXED_ROLES | REUSE |
| Drift tests | `internal-roles.int.spec.ts`, `ops-role-matrix.int.spec.ts`, `kiorly-roles.int.spec.ts` | REUSE → ENHANCE |
| Payment Control Center | ops `/pay-control` + API control-plane | REUSE |
| Insurance Control Center | ops scaffold + flag OFF | ENHANCE (wire into Global) |
| Integrations / Flags / Comms / Onboarding ops | ops pages + admin APIs | REUSE |
| Organization / identity registry | `organization-registry/`, identity stewards | REUSE → ENHANCE (canonical registry UX) |
| Provider onboarding (E09) | engines + partner-onboarding + Clinic ON-04 | REUSE |
| Kiorly Pay orchestration | marketplace `src/pay` + pay-contract | REUSE (Gate D BLOCKED for live) |
| Messaging Hub admin | comms controllers | REUSE |
| Maker-checker (plans, commissions, Pay) | domain-specific | CONSOLIDATE → shared approval framework (P1) |
| Department dashboards | `admin/internal/*` | REUSE |
| Feature flags catalogue | control-plane | REUSE |

## 2. Gaps vs founder Control Center brief

| Gap | Classification | Priority |
|---|---|---|
| One unscoped `super_admin` for both brands | REFACTOR | P0 |
| No Business super admin | BUILD (`business_super_admin`) | P0 |
| No explicit Global workspace | BUILD / ENHANCE | P0 |
| No productScope on routes | BUILD | P0 |
| Unified executive dashboard (non-PHI aggregates) | BUILD (reuse finance aggregates) | P0 partial |
| Country ABAC beyond market packs | ENHANCE | P0 shell / P2 depth |
| JIT / break-glass PAM | ENHANCE (step-up exists) | P0 MFA / P1 JIT |
| Unified support ticketing | BUILD or integrate | P0 basic / P1 depth |
| CMS unification | ENHANCE existing SEO/site | P1 |
| Privileged staff pool MFA infra | BLOCKED / UNVERIFIED in this pass | P0 security |

## 3. Hosts and identity

- Marketplace ops: `admin.test.kiorex.com` (and pilot/prod analogues) — OIDC client `kiorex-ops`.
- Business ops: `admin.test.kiorly.com` — client `kiorex-ops-kiorly`.
- Preferred Control Center entry longer term: `admin.kiorly.com` with workspace switcher (registry already uses `kiorly.admin`).

## 4. Verticals

Clinical admin stays in product apps. Control Center only surfaces org/commercial/ops indicators via admin APIs — never routine clinical charting.

## 5. Evidence sources

- Explore inventory (this session): marketplace ops/auth discovery.
- Drive `00_D-super-admin-separation.md` / restored `_docs/depth-master/decisions/D-super-admin-separation.md`.
- Registry: `_docs/registry/service-url-registry.yaml`.
