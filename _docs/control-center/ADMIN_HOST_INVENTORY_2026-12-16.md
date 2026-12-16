# Admin host inventory and migration mapping (16 Dec 2026)

Read-only inventory taken 16 Dec 2026 from the repositories, live DNS, ACM and CloudFront (account 990597228737 read calls). Decision: `_docs/depth-master/decisions/D-admin-single-origin.md`.

## 1. Mapping

| Legacy or alias host | Registry id | Today | Target | Mechanism | Kept until |
| --- | --- | --- | --- | --- | --- |
| `admin.test.kiorly.com` | `kiorly.admin` | live, CloudFront `EQGFK1VR1MHT5`, console build | **canonical** `admin.test.kiorly.com` | unchanged host, new entry routes | permanent |
| `admin.test.kiorex.com` (legacy marketplace admin host) | `kiorex.admin` | live, CloudFront `E3QZ8P1W9X4CC`, same console build | 302 to `https://admin.test.kiorly.com` + same path and query | `redirect_to_service` in `envs/test/terraform.tfvars` (existing function) | founder sign-off after verified sign-in; then 301 or retire |
| `marketplace.admin.test.kiorly.com` | none (alias, not a service) | no DNS | 302 `https://admin.test.kiorly.com/marketplace` | `admin_alias_redirect` | permanent alias |
| `business.admin.test.kiorly.com` | none | no DNS | 302 `https://admin.test.kiorly.com/business` | `admin_alias_redirect` | permanent alias |
| `admin.pilot.kiorly.com`, `admin.pilot.kiorex.com` | `kiorly.admin`, `kiorex.admin` (pilot) | no DNS, pilot not provisioned | not changed | prepared disabled block only | n/a |
| `admin.kiorly.com` | `kiorly.admin` (prod) | no DNS | canonical production origin | PREPARED only, not applied | n/a |
| `marketplace.admin.kiorly.com`, `business.admin.kiorly.com` | none | no DNS | production aliases | PREPARED only (`envs/prod`, `enabled = false`) | n/a |
| `admin.kiorex.com`, `ops.kiorex.com` | `kiorex.admin` (prod), `ops.kiorex.com` in older docs | no DNS | never created | none | n/a |

`planned_hosts` in `_docs/registry/service-url-registry.yaml` still lists a label `ops` that `replaces: kiorly.admin` ("Kiorly Control Center"). It contradicts the founder directive (admin.kiorly.com) and should be retired in a separate registry change; this change does not touch the registry because a registry edit bumps its hash for every consuming repository.

## 2. Where the hosts appear

| Place | What | Action |
| --- | --- | --- |
| DNS (Route 53 zones `test.kiorly.com`, `test.kiorex.com`) | A and AAAA alias for both live admin hosts | alias records for the two new hosts created by the module; legacy records stay |
| ACM us-east-1 | `test.kiorly.com` + `*.test.kiorly.com` (`52a002c3-...`), `test.kiorex.com` + wildcard (`d19314ab-...`) | wildcard does not cover `business.admin.test.kiorly.com`: new dedicated certificate with explicit names, shared one untouched |
| CloudFront | `EQGFK1VR1MHT5` (canonical), `E3QZ8P1W9X4CC` (legacy) | legacy gets the redirect function; one new alias distribution |
| IaC | `infra/tofu/envs/{test,pilot,prod}/terraform.tfvars`, `modules/stack`, `modules/static_site/aws`, `modules/admin_alias_redirect` | this change |
| Registry | `kiorex.admin`, `kiorly.admin`, OIDC clients `kiorex-ops`, `kiorex-ops-kiorly` (registered on Passport client `kiorex-ops`), `cors` lists, `VITE_KIORLY_ADMIN_HOSTS` | unchanged (hash stays); canonical callback and logout already generated; legacy ones stay until verified |
| Passport (`kiorly-account`) | `scripts/lib/client-overrides.ts` maps both ids to `kiorex-ops`; `config/idp.json` staging and production entries for `kiorex-ops` are `TODO_NEEDS_HUMAN` | no wildcard added; Cognito and Keycloak production or staging callbacks are founder items (`FOUNDER_ACTION_REGISTER`), Cognito stays default, no Keycloak cutover |
| Console (`kiorly-marketplace/apps/ops`) | `lib/edition.ts`, `emit-env-from-registry.mjs` (`VITE_KIORLY_ADMIN_HOSTS`), playwright configs | edition remains for rollback; the single-origin flag lifts its refusal |
| API CORS | `kiorex.api: [..., kiorex.admin ...]`, `kiorly.api: [..., kiorly.admin]`; Clinic `infra/config/kx-test.json` lists `https://admin.test.kiorly.com` | no change needed (same-origin `/api`); the canonical host is already listed |
| Tests and smoke | `platform/ops/kxtest-smoke.sh`, `e2e/kx-test/tests/15-landing-plans.spec.ts`, `e2e/kx-test/ui-review/*` | legacy host in smoke now answers 302 after apply: update smoke to follow redirects or use the canonical host |
| Emails and notifications | no template builds an admin URL (no reference in the API or product templates) | none |
| Docs | `_docs/control-center/*`, `_docs/environments/SERVICE_URL_REGISTRY.md`, `D-super-admin-inventory.md`, marketplace `Docs/CONTROL_CENTER.md`, `Docs/INTERNAL_ROLES.md` | reconciled in this change; generated registry doc follows registry |

## 3. Passport callbacks (exact, no wildcard)

Canonical test: `https://admin.test.kiorly.com/auth/callback`, logout `https://admin.test.kiorly.com/` (both already emitted for client `kiorex-ops`). Legacy test (kept): `https://admin.test.kiorex.com/auth/callback`, `https://admin.test.kiorex.com/`. Aliases: none, by design. Production canonical `https://admin.kiorly.com/auth/callback` and `https://admin.kiorly.com/` will be emitted when the production environment is generated; Cognito (privileged pool, `infra/tofu/live/*/kiorex-account/privileged.tf`) and Keycloak (`identity/keycloak/realms/kiorly-privileged.json`) hold local-only or `TODO_NEEDS_HUMAN` entries and are not edited here.
