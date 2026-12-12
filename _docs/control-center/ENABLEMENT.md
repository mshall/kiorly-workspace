# Control Center enablement (founder GO — 12 Dec 2026)

**Decision:** Enable the Kiorly Control Center for **test, pilot, and production**, ON by default.

| Layer | State |
|---|---|
| Ops SPA + admin API (three workspaces) | **ENABLED** wherever marketplace ops is deployed |
| Default | `CONTROL_CENTER_ENABLED` unset or `true` |
| Emergency kill | `CONTROL_CENTER_ENABLED=false` |
| Passport seats | Seed/idp APPLIED; Cognito demo on staging; real Cognito attributes still operator MFA apply |
| Live Pay / AI / launch-locked money flags | **Not** enabled by this decision — keep their own gates |

Evidence: founder chat 12 Dec 2026; marketplace `control-center-enablement.ts`; docs `Docs/CONTROL_CENTER.md`.
