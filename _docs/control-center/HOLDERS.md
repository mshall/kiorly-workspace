# Control Center Passport holders (founder 12 Dec 2026)

**Evidence:** founder chat → Passport seed APPLIED locally (`npm run db:seed:demo`: roles + work emails); Cognito via `npm run passport:apply-cc-holders` (staging full seed; pilot/prod `--update-existing-only`). Config: `seed-users.json`, `idp.json`, staging `test_phone_numbers`. Canonical: `kiorly-account/Docs/CONTROL_CENTER_HOLDERS.md`. **Founder AWS / kx-test MFA qualification steps:** [COGNITO_MFA_PILOT_RUNBOOK.md](./COGNITO_MFA_PILOT_RUNBOOK.md) (R-04 / MP-P0-06; Cognito apply remains UNVERIFIED / BLOCKED_FOUNDER).

| Email | Role |
|---|---|
| `shall@kiorly.com` | `platform_owner` (+ `super_admin` compat) |
| `admin.marketplace@kiorly.com` | `marketplace_super_admin` |
| `admin.business@kiorly.com` | `business_super_admin` |
| `admin.ops@kiorly.com` | `ops_admin` |

Naming: `admin.<role>@kiorly.com` (Marketplace); `admin.business.<role>@kiorly.com` (Business; one Kiorly role per account).

## MFA (founder)

Required for all seat roles. First sign-in: login allowed, **must enrol** authenticator (non-skippable). No pre-seeded TOTP on holder demos. Live Cognito / privileged-pool / signed-in UAT: follow [COGNITO_MFA_PILOT_RUNBOOK.md](./COGNITO_MFA_PILOT_RUNBOOK.md) — do not treat seed APPLY as `SIGNED_IN_VERIFIED`.

## Transferable seats (founder)

Work emails are job seats. Reassign via Passport `POST /api/ops/control-center-seats/reassign` (strip previous roles + TOTP; grant to replacement). Marketplace directory `staff/:id/reassign` mirrors the seat holder without changing `workEmail`.

Control Center shell: **ENABLED** (test/pilot/prod). Live Pay / AI remain separately gated.