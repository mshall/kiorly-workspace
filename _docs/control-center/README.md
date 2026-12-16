# Kiorly Control Center

**Status:** ENABLED by default (config; founder GO 12 Dec 2026). **Founder order: finish all merges + AWS deploy.** **Marketplace tip `7067e188` tip-`DEPLOYED_TEST`** (#272 R9-08 + #273 CMS; CI `49388662741` + Deploy `49396547816`; prior `e4c48add` FINAL-GAP-03 **CLOSED** / `22ad3729` FINAL-GAP-01 **CLOSED**; OPEN #274 COM / #275 PROV). **Account tip `e03235c8` tip-`DEPLOYED_TEST`** (#82+#83 R9 residual; Cognito default; **cutover OFF**; CI `49382237742` + Deploy `49384393426`). **Dental tip `29c0cbea` tip-`DEPLOYED_TEST`** (FINAL-GAP-12; Egypt PlanPrice residual = founder). **Clinic runtime tip `df24cc24` tip-`DEPLOYED_TEST`**. **104-case evidence:** [ACCEPTANCE_104_EVIDENCE_REGISTER_2026-12-15.md](./ACCEPTANCE_104_EVIDENCE_REGISTER_2026-12-15.md) — **0 hosted PASS** (do not invent PASS / 9.9). Founder actions: [FOUNDER_ACTION_REGISTER_2026-12-14.md](./FOUNDER_ACTION_REGISTER_2026-12-14.md). Wave 4 residuals: [FINAL_RESIDUAL_REPORT_WAVE4_2026-12-14.md](./FINAL_RESIDUAL_REPORT_WAVE4_2026-12-14.md). Gate D OPEN; FINAL-016 held. No `PRODUCTION_QUALIFIED`. Authoritative tip ledger: [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) (refresh lag OK — trust tip SHAs above). Executable residuals: [EXECUTABLE_CLOSURE_BACKLOG.md](./EXECUTABLE_CLOSURE_BACKLOG.md).
**Programme start:** 13 Dec 2026 (founder Control Center assignment).  
**Canonical admin UI today:** `kiorly-marketplace` `apps/ops` (`@kiorly/admin-web`) — one SPA on ONE canonical origin per environment (`admin.<env>.kiorly.com`) with entry routes `/global`, `/marketplace`, `/business` (16 Dec 2026, `D-admin-single-origin`; the former second host family is a legacy host kept on a temporary redirect).  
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
| [ACCEPTANCE_104_EVIDENCE_REGISTER_2026-12-15.md](./ACCEPTANCE_104_EVIDENCE_REGISTER_2026-12-15.md) | **Workstream F** — 104-case evidence (A–Z, IDP, K, CMS-AT, COM-AT, PROV-AT); labels only |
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
5. `admin.<env>.kiorly.com` is the single Control Center origin (production `admin.kiorly.com`, prepared only); the legacy host redirects and keeps its Passport callbacks until the canonical origin is verified (`ADMIN_HOST_INVENTORY_2026-12-16.md`).
