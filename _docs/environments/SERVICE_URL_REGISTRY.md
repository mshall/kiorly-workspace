# Service URL registry

ADR-059 (Proposed). The canonical, machine-readable registry is **`../registry/service-url-registry.yaml`**. This page explains it and shows a generated snapshot. If the snapshot and the YAML ever differ, the YAML wins; regenerate the snapshot with the commands below. No document, script or app may keep its own host list.

## 1. Files

| File | Purpose |
|---|---|
| `_docs/registry/service-url-registry.yaml` | the registry; the schema is documented in its header comment |
| `_docs/registry/validate-registry.mjs` | dependency-free validator and generator (Node 18+); never touches the network, AWS or DNS |
| `_docs/registry/samples/config.sample.ts`, `env.sample` | the pattern apps follow; the validator fails if a sample contains a domain |

## 2. How hosts are formed

`host = [service label, environment label, domain]` joined with dots, skipping empty parts. The environment label of `prod` is empty. Example: service `passport` (label `passport`, domain `kiorex`) in `test` gives `passport.test.kiorex.com`; the marketplace (empty label) in `prod` gives `kiorex.com`.

## 3. What the validator checks (`node _docs/registry/validate-registry.mjs`)

1. Founder tags: `test` = `kx-test`, `pilot` = `kx-pilot`, `prod` = `kx-pro`; prod label empty; pilot runs on the prod plane; `oidc.issuer_env.pilot` is `prod`.
2. Naming: every host matches `<service>.<env>.<domain>`, at most two labels below the registrable domain, service label is one DNS label and never equals an environment label.
3. Uniqueness across all environments, legacy and superseded hosts.
4. HTTPS: only registry-generated `https://` origins; client paths must start with `/`; no literal host or scheme inside any `env:` template; legacy hosts must be bare hostnames.
5. Coverage: every service marked `core` has a host in `test`, `pilot` and `prod`; OIDC clients resolve in all three.
6. Exposure: `gateway-only` and `internal` services have `dns: none`.
7. Certificates: every public host is covered by its own environment's certificate (`<env>.<domain>` plus one wildcard level), and the production certificate never covers a non-production service host.
8. Code samples: no domain in `_docs/registry/samples` (strict). Repositories are scanned in report mode; `--strict` makes the findings failures.

A negative run was verified on 27 Nov 2026 (bad label, literal host in a template, missing pilot coverage and a hardcoded host in a sample were all rejected).

## 4. Generating consumers

```
node _docs/registry/validate-registry.mjs --print                       # host table, every environment
node _docs/registry/validate-registry.mjs --emit cors --env test        # CORS_ORIGINS per service
node _docs/registry/validate-registry.mjs --emit redirects --env pilot  # OIDC redirect, post-logout, back-channel URIs (JSON)
node _docs/registry/validate-registry.mjs --emit env --env test --service kiorly.clinics   # env var values for one service
node _docs/registry/validate-registry.mjs --emit certs                  # ACM certificate names per environment
node _docs/registry/validate-registry.mjs --emit dns --env test         # records to create (never run by an agent)
node _docs/registry/validate-registry.mjs --scan                        # hardcoded host literals in the repositories
```

Rules of use: pilot output is the **production plane**: `--emit cors --env prod` already includes the pilot origins, and `--emit redirects` for either `pilot` or `prod` lists both (their clients share the production issuer). The legacy Clinic host appears in the `test` output only.

## 5. Snapshot (generated 27 Nov 2026; refreshed 17 Dec 2026 from the YAML)

Hosts for `dev` and `staging` follow the same pattern (`api.dev.kiorex.com`, `clinics.staging.kiorly.com`, ...) and are reserved, not provisioned. 90 names in total: dev 15, test 20, staging 15, pilot 18, prod 22. Regenerate with `node _docs/registry/validate-registry.mjs --print`.

**Status is not deployment state (S20 C6, 17 Dec 2026).** The Status column is registry/rollout state and lags deployment: for example `kiorly.clinics` is hosted on kx-test since 27 Nov 2026 per its YAML note yet its `status` is `planned`, and only `kiorly.app` is marked `live`. The deployment record is `infra/tofu/docs/DEPLOY_LOG.md` (entries 27 Nov–6 Dec 2026) and the 17 Dec 2026 closure discovery baselines; no live probe was made for this note.

| Service id | Kind, exposure | test (kx-test) | pilot (kx-pilot) | prod (kx-pro) | Status |
|---|---|---|---|---|---|
| `kiorex.marketplace` | web, public | `test.kiorex.com` | `pilot.kiorex.com` | `kiorex.com` | planned |
| `kiorex.api` | gateway, public | `api.test.kiorex.com` | `api.pilot.kiorex.com` | `api.kiorex.com` | planned |
| `kiorex.admin` | web, public | `admin.test.kiorex.com` | `admin.pilot.kiorex.com` | `admin.kiorex.com` | planned |
| `kiorex.passport` | idp, public | `passport.test.kiorly.com` | `passport.pilot.kiorly.com` (redirect only) | `passport.kiorly.com` | planned |
| `kiorex.ai` | internal, gateway-only | `ai.test.kiorex.com` (no DNS) | `ai.pilot.kiorex.com` (no DNS) | `ai.kiorex.com` (no DNS) | reserved |
| `kiorex.webhooks` | gateway, public-signed | `webhooks.test.kiorex.com` | `webhooks.pilot.kiorex.com` | `webhooks.kiorex.com` | planned |
| `kiorex.cdn` | assets, public | `cdn.test.kiorex.com` | `cdn.pilot.kiorex.com` | `cdn.kiorex.com` | reserved |
| `kiorex.widget` | web, public | `book.test.kiorex.com` | `book.pilot.kiorex.com` | `book.kiorex.com` | planned |
| `kiorex.developers` | static, public | n/a | n/a | `developers.kiorex.com` | reserved |
| `kiorex.docs` | static, public | n/a | n/a | `docs.kiorex.com` | reserved |
| `kiorex.status` | static, public | n/a | n/a | `status.kiorex.com` | reserved |
| `kiorex.support` | static, public | n/a | n/a | `support.kiorex.com` | reserved |
| `kiorly.marketing` | static, public | `test.kiorly.com` | `pilot.kiorly.com` | `kiorly.com` | planned |
| `kiorly.business` | static, public | `business.test.kiorly.com` | `business.pilot.kiorly.com` | `business.kiorly.com` | planned |
| `kiorly.app` | web, public | `app.test.kiorly.com` | `app.pilot.kiorly.com` | `app.kiorly.com` | live (test only) |
| `kiorly.clinics` | web, public | `clinics.test.kiorly.com` | `clinics.pilot.kiorly.com` | `clinics.kiorly.com` | planned |
| `kiorly.pharmacies` | web, public | `pharmacies.test.kiorly.com` | `pharmacies.pilot.kiorly.com` | `pharmacies.kiorly.com` | planned |
| `kiorly.labs` | web, public | `labs.test.kiorly.com` | `labs.pilot.kiorly.com` | `labs.kiorly.com` | planned |
| `kiorly.radiology` | web, public | `radiology.test.kiorly.com` | n/a | n/a | planned |
| `kiorly.dental` | web, public | `dental.test.kiorly.com` | n/a | n/a | planned |
| `kiorly.admin` | web, public | `admin.test.kiorly.com` | `admin.pilot.kiorly.com` | `admin.kiorly.com` | planned (same Ops console, Kiorly edition by host) |
| `kiorly.api` | gateway, public | `api.test.kiorly.com` | `api.pilot.kiorly.com` | `api.kiorly.com` | planned |
| `kiorly.nurse` | alias, public | `nurse.test.kiorly.com` | `nurse.pilot.kiorly.com` | `nurse.kiorly.com` | alias |
| `kiorly.link` | web, public | `test.kiorly.link` | `pilot.kiorly.link` | `kiorly.link` | reserved |

Notes on the snapshot:
- `kiorex.passport` in pilot is a **redirect only**; pilot clients use `https://passport.kiorly.com` as issuer. The issuer lives on `kiorly.com` since the founder decision of 12 Dec 2026; `passport.test.kiorex.com` is retired.
- `kiorex.ai` has no DNS record in any environment.
- `kiorly.nurse` is an alias of `kiorly.clinics` (the Nurse edition is detected by host today).
- `kiorly.radiology` and `kiorly.dental` exist in `test` only (kx-test; founder-approved 3 Dec 2026); they have no pilot or prod host yet.
- `kiorly.business` is the Kiorly for Business public site (`business.test.kiorly.com` on test, noindex).
- `kiorly.app` is live in `test` only (`live_envs: [test]`); its pilot and prod hosts are planned.
- `kiorex.widget` and `kiorly.link` are not in the founder brief and are not marked core; they need confirmation.
- `kiorex.cdn` and the production-only shared hosts (`developers`, `docs`, `status`, `support`) are reserved names with nothing behind them; `kiorly.link` is reserved too.

## 6. Legacy and superseded hosts

| Host | Environment | State |
|---|---|---|
| `d92iz83i79c05.cloudfront.net` | test | **live**: the Clinic with the real organisation Dr Ahmed Shall, distribution `E1DE0H2K3M17YL`, account 990597228737, eu-central-1. Kept permanently (`keep_until: never-without-founder-approval`); allowed in kx-test CORS and OIDC lists; the custom name is added to the same distribution |
| ADR-038 hosts (`account.kiorex.com`, `account.staging.kiorex.com`, `www.staging.kiorex.com`, `www.kiorly.com`, `clinic.kiorly.com`, `pharmacy.kiorly.com`, `lab.kiorly.com`, `api.clinic|pharmacy|lab.kiorly.com`, `ops.kiorex.com`, `staging.kiorly.link`) | none | never went live, so no compatibility is needed; each maps to a registry service in `superseded_hosts` |

## 7. Changing the registry

1. Edit the YAML in a branch of the workspace repository; run the validator.
2. The pull request shows the generated diffs for CORS, redirects and DNS (`--emit`); the founder approves anything that adds a public host, an issuer redirect URI or a DNS record.
3. Generated files in each product repository are refreshed from the registry (see `ENVIRONMENTS.md`). Never edit a generated file by hand.
4. Never put a secret, credential, account id other than the documented AWS account ids, or an internal IP in the registry.
