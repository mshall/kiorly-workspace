# T14 — Consumer pin compatibility (snapshot 13 Dec 2026)

Evidence label: **DISCOVERED** from local worktree `package.json` files (not lockfile-resolved on every vertical tip; re-verify before bump waves).

| Consumer | Scope path | contracts | engines | pay-contract | patient-identity | Namespace |
|---|---|---|---|---|---|---|
| Clinic | `V4-clinic/apps/api` | **1.87.0** | **0.25.0** | **1.3.0** | **0.3.2** | `@kiorex/*` |
| Marketplace | `V4-marketplace/apps/api` | **1.88.0** | **0.26.0** | **1.4.0** | **0.5.0** | `@kiorly/*` |
| Pharmacy | `D-kiorly-pharmacy/apps/api` | 1.84.0 | 0.25.0 | 1.2.0 | 0.3.2 | `@kiorex/*` |
| Lab | `D-kiorly-lab/apps/api` | 1.84.0 | 0.25.0 | 1.3.0 | 0.3.2 | `@kiorex/*` |
| Radiology | `D-kiorly-radiology/apps/api` | 1.84.0 | 0.25.0 | 1.3.0 | 0.3.2 | `@kiorex/*` |
| Dental | `D-kiorly-dental/apps/dental-api` | 1.84.0 | 0.25.0 | 1.3.0 | 0.3.2 | `@kiorex/*` |

## Decision criteria (do not bump from this doc alone)

1. **Clinic remains `@kiorex` namespace** until a coordinated rename wave with dual-read aliases and rollback tests (V4 §13).
2. Marketplace is ahead on **contracts 1.88 / engines 0.26 / pay 1.4 / pid 0.5** — verticals lag; treat as **compatible skew** until contract tests prove otherwise.
3. Pharmacy **pay-contract 1.2.0** is the oldest pay pin in this table — prioritize when exercising T04/Gate D (still OPEN).
4. Before any consumer bump: clean install, migration dry-run, event replay smoke, tenant data reconciliation, dual old/new consumer fixtures.
5. CI regression: add allowlisted exceptions with expiry when renaming `@kiorex` → `@kiorly`.

## Residual

- Nursing = Clinic edition (same pins as Clinic).
- Mobile / business-mobile not inventoried here.
- Versions alone ≠ failure; need contract tests for current + N−1.
