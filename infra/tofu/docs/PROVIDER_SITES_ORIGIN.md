# Provider-site origin on kx-test (W268 preparation; live state validated 29 Dec 2026, Q-448)

The snapshot data plane (`kiorly-provider-sites` `apps/snapshot-server`) runs as the compose service `platform-sites` (profile `sites`). The provider-site edge reaches it through the registry service `kiorly.sites` (`sites-origin.test.kiorly.com`): extra API-edge distribution, Caddy `@sites`, then `platform-sites:4320`. Request path:

```
visitor -> provider edge (signs the host) -> API edge kiorly.sites (adds X-Origin-Secret, X-Kx-Service) -> Caddy @sites -> platform-sites:4320
```

Read-only validation, plans, DNS/TLS/routing/tenant-isolation/rollback evidence: `_docs/provider-domains/Q448_PROVIDER_SITE_INFRA_VALIDATION_2026-12-29.md` in `kiorly-clinic` (the founder runbook is `_docs/provider-domains/FOUNDER_APPLY_COMMANDS.md` there).

## Live state on TEST (29 Dec 2026, MEASURED)

| Piece | State |
|---|---|
| S10 API edge `kiorly.sites` | **Applied**: CloudFront `E4GM2GKS3SOMY`, alias `sites-origin.test.kiorly.com`, cert `52a002c3…`, TLSv1.2_2021, origin the kx-test host; custom headers `X-Kx-Service: kiorly.sites` + `X-Origin-Secret`; caching disabled; all methods; origin request `Managed-AllViewer`. |
| `sites-origin` DNS + alarm + in-place updates | **Applied**: A/AAAA alias records in `Z09450272NB6O70TDDFKF` (CREATE 2026-12-25T03:58:15+04:00), `kx-test-cdn-kiorly.sites-5xx`, CI role invalidation list and report-only CSP include the distribution / origin. Workspace state serial 83 (last modified 2026-12-25T22:53:37Z). |
| `platform-sites` image | **Released with the route off**: host `release.env` carries `PLATFORM_SITES_TAG=3cb372dc-sites`; protected copy `kx-test/release@sha256:80631e8e1438…` (`deployed-platform-sites`). The build tag `3cb372dc-sites` was restored from the protected copy into `kx-test/platform` on 30 Dec 2026 (digest `sha256:80631e8e1438…`, still protected as `deployed-platform-sites`), so the next TEST release preflight resolves the pin again. |
| `KX_SITES_ROUTE` | **Unset (off)**; deployed Caddyfile matches main; `KX_PROVIDER_SPLIT=on` in the TEST override. Live `https://sites-origin.test.kiorly.com/` answers Caddy's `not found` 404. |
| `PROVIDER_SITE_INGRESS_SECRETS` | Secret `/kx/test/sites` **not created**; no `sites.env` on the host; the snapshot server refuses every request (421, fail closed). |
| `PROVIDER_SITES_ENABLED` | **Off** (not touched). |
| Tenant edge / wildcard DNS | **Not applied**: Clinic `provider-sites` stack has only the wildcard certificate `5a5444c7…`, SNS topic and three expiry alarms (state serial 1, 18 Dec); remaining plan **11 add, 0 change, 0 destroy**; `*.test.kiorly.com` is absent. The SNS topic has zero subscriptions (no cert-expiry alert reaches the monitored `kx-test-alerts-edge`). |

## Switches

| Switch | Where | Current |
|---|---|---|
| image tag `PLATFORM_SITES_TAG` | `release.env` (workflow `Deploy to kx-test` in provider-sites, `release=true`) | present on TEST (`3cb372dc-sites`); empty/removed from the applied `release.env` = the `sites` profile is not enabled (the image is not started); **this does not turn the route off** — `KX_SITES_ROUTE` controls the route (the instant off switch is `KX_SITES_ROUTE=off` + caddy recreate); the existing `platform-sites` container is NOT removed by `docker compose up --remove-orphans` (a service behind an inactive profile is not an orphan) — remove it on the host with `sudo docker compose -p kx-test --env-file release.env --profile sites rm -sf platform-sites` from `/opt/kx/releases/current` (the host's `kx-deploy.sh` sets `COMPOSE_PROJECT_NAME=kx-test`; a manual shell without `-p` defaults to project `kx` and removes nothing). Omitting `--tag` carries the running value forward; `deploy.sh test --tag platform-sites=` writes an empty value |
| `KX_SITES_ROUTE` | caddy container environment | unset = off: the route falls through to the final 404 |
| `PROVIDER_SITE_INGRESS_SECRETS` | secret `<prefix>/sites`, rendered by `kx-render-env.sh` to the sites-owned `/opt/kx/env/sites.env` (read by `platform-sites`) and, for the provider-site journey route, to the provider-owned `/opt/kx/env/provider-sites.env` holding only this name (read by `platform-provider`) | no secret: the service refuses every request (fail closed) |
| `PROVIDER_SITES_ENABLED` | provider-services flag | off |

## Release order for the `sites.env` split (Q-1062, H1 batch: host render refresh first, then compose)

`platform-provider` now loads its own provider-owned `/opt/kx/env/provider-sites.env` (only `PROVIDER_SITE_INGRESS_SECRETS`); `platform-sites` keeps the sites-owned `/opt/kx/env/sites.env`. Both files are written by the host renderer `infra/tofu/deploy/host/kx-render-env.sh`.

**Order, carried out before the first release that ships the split compose:**

1. Apply the **host render refresh first** (`HOST_SCRIPT_REFRESH_TEST_2026-12-31.md`, route `HOST_SCRIPT_REFRESH_WORKFLOW_ROUTE_2026-12-31.md`), so `/opt/kx/env/provider-sites.env` is rendered on the host.
2. Confirm the rendered **file name** before the release: `/opt/kx/env/provider-sites.env` exists (mode `0600`, root-only, only `PROVIDER_SITE_INGRESS_SECRETS`) when the `sites` bag carries that string; the `platform-sites` path still has `/opt/kx/env/sites.env`.
3. Only then deploy the compose that mounts `provider-sites.env` in `platform-provider`.

With the new compose on the old renderer the file is absent; `required: false` lets the release come up healthy, while the provider-site journey route refuses every request until steps 1-2 are done — so the release itself would show no failure. The reverse order (compose first) is not a supported rollout.

**Revocation:** the renderer writes `provider-sites.env` only while the `sites` bag exists and carries a string `PROVIDER_SITE_INGRESS_SECRETS`. Removing the key (or setting it to a non-string) or deleting the bag removes a stale `provider-sites.env` on the next render, so the revoked ingress secret is no longer accepted. A describe call that is throttled or denied is treated as "no bag" (`kx_secret_exists` answers false), which also removes the file (fail closed; the next successful render restores it). A newline or carriage return in any `sites` value fails the render (exit 65) and removes any stale `provider-sites.env`.

## Tests that need no cloud
`bash infra/tofu/deploy/scripts/test-deploy-guards.sh` (tag accepted on test, refused on pilot and prod) and `bash infra/tofu/deploy/scripts/test-sites-route.sh <snapshot-server image>` (real Caddyfile in front of the real image; needs Docker). Re-validated 29 Dec 2026 on the snapshot-server image built from `3cb372d`: provider-sites workspace tests 52 files / 858 tests pass; `npm run e2e:local` 24/24 on a clean re-run (one loaded run 22/24, timing checks only).

## Rollback (validated read-only; nothing here is run by an agent)

1. **Instant**: `KX_SITES_ROUTE=off` and recreate caddy (nothing is served; the snapshot server and API edge stay).
2. **Stop the image**: `deploy.sh` starts from the running `release.env` and only upserts `--tag` values, so omitting the tag carries `PLATFORM_SITES_TAG=3cb372dc-sites` forward; pass an explicit empty override from a `kiorly-workspace` checkout — `infra/tofu/deploy/scripts/deploy.sh test --tag platform-sites=` — which writes `PLATFORM_SITES_TAG=` (empty): the host's `grep -q '^PLATFORM_SITES_TAG=.'` does not enable the `sites` profile, but `docker compose up --remove-orphans` does NOT remove the running container (a service behind an inactive profile is not an orphan); on the host run, from `/opt/kx/releases/current`, `sudo docker compose -p kx-test --env-file release.env --profile sites rm -sf platform-sites` after the empty-tag release (MEASURED locally: removes only that container; `-p kx-test` is required because the host's `kx-deploy.sh` sets `COMPOSE_PROJECT_NAME=kx-test`, while a manual shell would default to project `kx` and remove nothing), then verify with `docker ps -a --filter label=com.docker.compose.project=kx-test --filter label=com.docker.compose.service=platform-sites` (expect no rows). A protected CI release (`protect=true`) runs `kx-release-protect.sh pre` on the running release first and refuses the expired running pin until it is restored, so run this `deploy.sh` invocation directly or restore first; `--tag platform-sites=unset` is not a removal (it writes literal `unset`). **Roll back with an older image:** the pinned build tag has expired from `kx-test/platform`, so first restore it from the protected copy — `infra/tofu/deploy/scripts/ecr-protect.sh restore --manifest <manifest>` (`<manifest>` is a downloaded local JSON file, e.g. `aws s3 cp s3://<deploy-bucket>/releases/manifests/test/<previous-release-id>.json /tmp/kx-release-manifest.json`; needs `docker buildx` and an ECR login; exit 1 if the protected image is missing, exit 70 only if the post-copy digest still differs) — then `deploy.sh test --rollback` (promotes the whole `releases/previous` bundle and runs only the pin preflight, not the D-T compat gate; the pin preflight is added by workspace PR 652, which must merge before this claim holds) or `deploy.sh test --tag platform-sites=<older-sha8>-sites`. The `Deploy to kx-test` workflow always builds and releases current `main` HEAD's new tag and has no older-tag input. See `infra/tofu/docs/IMAGE_RETENTION_ROLLBACK.md`. On the current host the container still runs from the cached image; a fresh host cannot pull the pinned tag.
3. **S10 API edge**: remove the `kiorly.sites` `services` entry in `infra/tofu/envs/test/terraform.tfvars` and apply (founder step). MEASURED plan (29 Dec, read-only): **0 add, 2 change, 4 destroy** — destroys the `kiorly.sites` distribution, its A and AAAA records and its 5xx alarm; updates the CI role invalidation list and report-only CSP back. DNS records are removed before the distribution. A targeted `tofu destroy` of the distribution alone would leave the DNS records, alarm and IAM/CSP entries behind; use the services-entry removal or target all four.
4. **Delete the `sites` secret** if it was created (full revert; without it the service and any future journey route fail closed with 421).
5. **Tenant edge** (Clinic `provider-sites` stack): `enable_edge` is **not** a declared input of the live root `infra/tofu/live/staging/frankfurt/provider-sites` (no `variable "enable_edge"` in `variables.tf`; `main.tf` does not pass it to `module "provider_site_edge"`; the child module defaults it to `true`), so setting `enable_edge = false` in the stack's `terraform.tfvars` is undeclared and the edge stays enabled. Use the targeted destroy order instead: wildcard DNS record first, then custom tenants, then the wildcard tenant, then the connection group and the multi-tenant distribution, then the KVS/key/function/policies; keep the certificate, validation and alarms last (same order as Clinic `_docs/provider-domains/FOUNDER_APPLY_COMMANDS.md` `## Rollback`). For a single switch, first add a declared root `enable_edge` variable and pass it to `module "provider_site_edge"` in `main.tf` in a separate reviewed change.

No data is involved.

## Not part of this change / still open
- Applying the provider-edge plan (11 add, 0 change, 0 destroy), creating `/kx/test/sites` (about 0.4 USD/month fixed), setting `KX_SITES_ROUTE=on`, and the human-only `PROVIDER_SITES_ENABLED` flag: founder gates (D-AG / S10). The provider-site edge itself is prepared in `kiorly-clinic` `infra/tofu/live/staging/frankfurt/provider-sites`.
- Wildcard DNS and per-tenant TLS on `*.test.kiorly.com`: `www`/`mail` have no exact record (accepted unknown-host 404 unless exact records are added); see TLS contract section 6.
- The journey path: the edge's journey behaviours exist, but Caddy `@sites` only proxies to `platform-sites` (snapshot server, no journey handler); `kiorly-provider-services`' journey API is not routed for `kiorly.sites` and `platform-provider` does not receive `PROVIDER_SITE_INGRESS_SECRETS`. Follow-up row proposed in Q-448 (F4).
- Certificate-expiry alarm delivery: the provider-edge alarms publish to an unsubscribed topic; switching to `kx-test-alerts-edge` changes the plan (3 change, 1 destroy of the empty topic) and is left for a coordinator/founder decision (Q-448 F3).
- The snapshot store engine, signed revocation feed and publisher are built in `kiorly-provider-sites` (PRs 24, 25, 29); a published snapshot and its store wiring on TEST remain deployment work.
