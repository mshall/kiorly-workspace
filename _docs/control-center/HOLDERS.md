# Control Center Passport holders (founder 12 Dec 2026)

**Evidence:** founder chat → Passport seed APPLIED in `kiorly-account` (`config/seed-users.json`, `config/idp.json` allow-list + MFA, staging `test_phone_numbers`). Canonical table: `kiorly-account/Docs/CONTROL_CENTER_HOLDERS.md`.

| Email | Role |
|---|---|
| `shall@kiorly.com` | `platform_owner` (+ `super_admin` compat) |
| `admin.marketplace@kiorly.com` | `marketplace_super_admin` |
| `admin.business@kiorly.com` | `business_super_admin` |
| `admin.ops@kiorly.com` | `ops_admin` |

Naming: `admin.<role>@kiorly.com` (Marketplace departments); `admin.business.<role>@kiorly.com` (Kiorly-only roles, one per account).

Local: `npm run db:seed:demo` + restart IdP. Staging Cognito: human `DEMO_SEED_ALLOWED` + non-prod pool. Pilot/prod: founder MFA on real Cognito users. Enablement remains **NO-GO**.
