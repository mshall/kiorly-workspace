# Kiorly Control Center

**Status:** ENABLED by default (config; founder GO 12 Dec 2026). **Founder order: finish all merges + AWS deploy.** **Clinic runtime tip `df24cc24` tip-`DEPLOYED_TEST`** (Deploy `49279950391`). **Marketplace tip `44b96657` BUILT** (WS4 #246 MERGED) — tip CI **FAILURE** (`siteCfg`; FINAL-GAP-01 **IN_PROGRESS**); newest tip-`DEPLOYED_TEST` remains **`ca526a30`** (CI `49241204670` + Deploy `49245085024`). **Account tip `2ad7f5ca` tip-`DEPLOYED_TEST`** (#64 packaging MERGED; **cutover OFF**). **WS6** A–Z/IDP/K: [WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md](./WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md) (CLOSE-037 canonical). Wave 4 residuals: [FINAL_RESIDUAL_REPORT_WAVE4_2026-12-14.md](./FINAL_RESIDUAL_REPORT_WAVE4_2026-12-14.md). Gate D OPEN; FINAL-016 held. No `PRODUCTION_QUALIFIED` / 9.9. Authoritative tip ledger: [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md). Executable residuals: [EXECUTABLE_CLOSURE_BACKLOG.md](./EXECUTABLE_CLOSURE_BACKLOG.md).
**Programme start:** 13 Dec 2026 (founder Control Center assignment).  
**Canonical admin UI today:** `kiorly-marketplace` `apps/ops` (`@kiorly/admin-web`) — one SPA on two host families (`admin.<env>.kiorex.com` marketplace edition, `admin.<env>.kiorly.com` Business edition).  
**Do not** implement two permanently independent Super Admin platforms.  
**Do not** leave day-to-day work on an unrestricted monolithic `super_admin`.  
**Do not** force Keycloak-only cutover — support Cognito **and** Keycloak; Passport remains governance (13 Dec 2026).  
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
| [ACCEPTANCE_SCENARIOS_AO.md](./ACCEPTANCE_SCENARIOS_AO.md) | Marketplace A–O harness evidence (canonical names; harness code drift noted) |
| [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) | **Authoritative** tip/CI/Deploy + Master Prompt P0 themes + R-01..R-20 + CC-SUP |
| [EXECUTABLE_CLOSURE_BACKLOG.md](./EXECUTABLE_CLOSURE_BACKLOG.md) | **Final Directive** executable residual backlog (IDP/SEC/FIN/OPS/ENT/UX/A–Z/K01–K20) |
| [ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md) | **Canonical** A–Z, IDP-A..L and K01–K20 acceptance text (founder Final Runtime Integration directive) — source for the integrity test |
| [WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md](./WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md) | **WS6** canonical A–Z / IDP-A..L / K01–K20 qualification (CLOSE-037) |
| [WS6_RELEASE_QUALIFICATION_2026-12-14.md](./WS6_RELEASE_QUALIFICATION_2026-12-14.md) | Superseded first WS6 note vs tip `ca526a30` (names corrected in place) |
| [CLOSE_TRACKER_2026-12-14.yaml](./CLOSE_TRACKER_2026-12-14.yaml) | CLOSE-001..047 tracker (owner WS, status, evidence refs) |
| [FOUNDER_ACTION_REGISTER_2026-12-14.md](./FOUNDER_ACTION_REGISTER_2026-12-14.md) | Founder-only decisions (never unfinished engineering) |
| [FINAL_DELIVERY_REPORT_DRAFT_2026-12-14.md](./FINAL_DELIVERY_REPORT_DRAFT_2026-12-14.md) | Final delivery report skeleton, filled as evidence arrives |
| [FINAL_RESIDUAL_REPORT_WAVE4_2026-12-14.md](./FINAL_RESIDUAL_REPORT_WAVE4_2026-12-14.md) | Wave 4 FINAL residual skeleton (FINAL-GAP-01+); evidence labels only |
| [CANONICAL_REQUIREMENTS.md](./CANONICAL_REQUIREMENTS.md) | **FINAL-001** exact approved ID → title meanings (+ [`CANONICAL_REQUIREMENTS.yaml`](./CANONICAL_REQUIREMENTS.yaml)); Drive mirror N/A/UNVERIFIED |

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
