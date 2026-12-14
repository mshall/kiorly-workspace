# Kiorly Control Center

**Status:** ENABLED by default (config; founder GO 12 Dec 2026). Marketplace tip **`92424682`** (#211–#214 MERGED; Deploy **SKIPPED**/UNVERIFIED — prior tip-`DEPLOYED_TEST` remains **`d806f694`**; matrix **refresh 45**). Account tip **`24e4bb57`** (#69 MERGED; main `ci` queued; **no** Deployed). Residual CC PR wave **CLOSED** ≠ programme complete — FIN-02 #218 tip `095a63e` PR-`CI_VERIFIED` 13/13; FINAL-012 #233 tip `d3879dd` **IN_PROGRESS** (flag OFF; hold merge until Wave1/Wave3 clear; FINAL-013 waits #70; FINAL-015 waits #217); **FINAL-017 Lab #21 tip advanced `478765d`** (PUBLIC_PINNED allowlist fix; supersedes `474978e` FAILURE) CI **IN_PROGRESS** — clear FAILURE only on green; Pharmacy #27/`fe419b4` unchanged; WS5 #228/`b84a20c1` + #229/`1dc8ed72` + #231/`f3475ae9` + #232/`ac1bca61` **IN_PROGRESS** — hold merge until Wave3 #218–#223 clear; no Gate D / live flags; tip advances #215/`3bcce86d` + #219/`a63670a8` + #220/`2647600d` + #221/`25f07784` + #222/`ab21fd4f` + #223/`bd952d55` + account #70/`33ff384d` + #224/`555bc597` + #225/`5e1bbeb7` + clinic #187/`e56327bc` + #170/`28db8396` CI **IN_PROGRESS** (not CI_VERIFIED); #64 **not** merge. FINAL-001 [#168](https://github.com/mshall/kiorly-workspace/pull/168) **MERGED** (`6dceb866`/`74782ac`). Tip/CI follow-up [#167](https://github.com/mshall/kiorly-workspace/pull/167). Authoritative tip ledger: [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md). Executable residuals: [EXECUTABLE_CLOSURE_BACKLOG.md](./EXECUTABLE_CLOSURE_BACKLOG.md).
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
| [ACCEPTANCE_SCENARIOS_AO.md](./ACCEPTANCE_SCENARIOS_AO.md) | Founder A–O scenarios + harness evidence |
| [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) | **Authoritative** tip/CI/Deploy + Master Prompt P0 themes + R-01..R-20 + CC-SUP |
| [EXECUTABLE_CLOSURE_BACKLOG.md](./EXECUTABLE_CLOSURE_BACKLOG.md) | **Final Directive** executable residual backlog (IDP/SEC/FIN/OPS/ENT/UX/A–Z/K01–K20) |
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
