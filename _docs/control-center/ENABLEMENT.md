# Control Center enablement (founder GO — 12 Dec 2026)

**Decision:** Enable the Kiorly Control Center for **test, pilot, and production**, ON by default.

| Layer | State |
|---|---|
| Ops SPA + admin API (three workspaces) | **ENABLED** wherever marketplace ops is deployed |
| Default | `CONTROL_CENTER_ENABLED` unset or `true` |
| Emergency kill | `CONTROL_CENTER_ENABLED=false` |
| Passport seats | Local seed APPLIED (roles + work emails). Staging: `passport:apply-cc-holders`. Pilot/prod: `--update-existing-only` on real Cognito users |
| Deploy env | `CONTROL_CENTER_ENABLED=true` in product-stack default + staging/prod tfvars |
| Live Pay / AI / launch-locked money flags | **Not** enabled by this decision — keep their own gates |

Evidence: founder chat 12 Dec 2026; marketplace `control-center-enablement.ts` + OpenTofu env; Passport `Docs/CONTROL_CENTER_HOLDERS.md`.


## Kill switch enforcement (13 Dec 2026)

`CONTROL_CENTER_ENABLED=false` returns `403 FEATURE_DISABLED { key: CONTROL_CENTER_ENABLED, scope: env }` on Control Center programme APIs. `GET admin/internal/me` remains available so the ops shell can show the disabled state and hide `/control-center/*`, `/executive`, and `/queues`.
