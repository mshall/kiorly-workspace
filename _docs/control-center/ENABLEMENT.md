# Control Center enablement (founder GO — 12 Dec 2026)

**Decision:** Enable the Kiorly Control Center for **test, pilot, and production**, ON by default.

| Layer | State |
|---|---|
| Ops SPA + admin API (three workspaces) | **ENABLED** (config default) — but **NOT DEPLOYED** on kx-test as of 13 Dec 2026: marketplace `main` CI red since #127, Deploy skipped for `8c77aee`, `fcad96b` CI queued. See [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) §1 |
| Default | `CONTROL_CENTER_ENABLED` unset or `true` |
| Emergency kill | `CONTROL_CENTER_ENABLED=false` |
| Passport seats | Local seed APPLIED (roles + work emails). Passport `14e30e7` **DEPLOYED_TEST** (run `49039711091`). Cognito pool apply (`passport:apply-cc-holders`) **UNVERIFIED** — needs AWS credentials (founder). Pilot/prod: `--update-existing-only` on real Cognito users |
| Deploy env | `CONTROL_CENTER_ENABLED=true` in product-stack default + staging/prod tfvars |
| Live Pay / AI / launch-locked money flags | **Not** enabled by this decision — keep their own gates |

Evidence: founder chat 12 Dec 2026; marketplace `control-center-enablement.ts` + OpenTofu env; Passport `Docs/CONTROL_CENTER_HOLDERS.md`.


## Kill switch enforcement (13 Dec 2026)

`CONTROL_CENTER_ENABLED=false` returns `403 FEATURE_DISABLED { key: CONTROL_CENTER_ENABLED, scope: env }` on Control Center programme APIs. `GET admin/internal/me` remains available so the ops shell can show the disabled state and hide `/control-center/*`, `/executive`, and `/queues`.

**Coverage limit (R-13):** the switch covers `admin/internal/control-center*` and `control-center/` API paths only. Legacy ops routes (flags, finance, bookings, providers, …) stay up when it is `false`, and it is env-level (restart/redeploy to change).

## Enablement safety (R-05, 13 Dec 2026)

R-02 (fail-closed admin route classification) is BUILT / FIXTURE_TESTED (marketplace #134, #135) with a residual missing-route-key fail-open. R-01 (legacy broad roles reach every workspace) is a governed exception `NX-CC-LEGACY-BROAD-WORKSPACE`, ON by default; `CONTROL_CENTER_LEGACY_BROAD_WORKSPACE=false` removes it. Neither is deployed. `CONTROL_CENTER_ENABLED` does not affect either (both live in the shared `JwtAuthGuard`). Support isolation, JIT/PAM, HTTP-level A–O and Deploy remain IN_PROGRESS. Do not describe Control Center as production-safe until these are `DEPLOYED_TEST`. Status rows: [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md).
