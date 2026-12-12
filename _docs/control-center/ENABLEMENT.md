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
