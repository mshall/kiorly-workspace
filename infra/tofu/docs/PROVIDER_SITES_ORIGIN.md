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
| `platform-sites` image | **Released with the route off**: host `release.env` carries `PLATFORM_SITES_TAG=3cb372dc-sites`; protected copy `kx-test/release@sha256:80631e8e1438…` (`deployed-platform-sites`). The build tag `3cb372dc-sites` has expired from `kx-test/platform`. |
| `KX_SITES_ROUTE` | **Unset (off)**; deployed Caddyfile matches main; `KX_PROVIDER_SPLIT=on` in the TEST override. Live `https://sites-origin.test.kiorly.com/` answers Caddy's `not found` 404. |
| `PROVIDER_SITE_INGRESS_SECRETS` | Secret `/kx/test/sites` **not created**; no `sites.env` on the host; the snapshot server refuses every request (421, fail closed). |
| `PROVIDER_SITES_ENABLED` | **Off** (not touched). |
| Tenant edge / wildcard DNS | **Not applied**: Clinic `provider-sites` stack has only the wildcard certificate `5a5444c7…`, SNS topic and three expiry alarms (state serial 1, 18 Dec); remaining plan **11 add, 0 change, 0 destroy**; `*.test.kiorly.com` is absent. The SNS topic has zero subscriptions (no cert-expiry alert reaches the monitored `kx-test-alerts-edge`). |

## Switches

| Switch | Where | Current |
|---|---|---|
| image tag `PLATFORM_SITES_TAG` | `release.env` (workflow `Deploy to kx-test` in provider-sites, `release=true`) | present on TEST (`3cb372dc-sites`); absent = the service does not run |
| `KX_SITES_ROUTE` | caddy container environment | unset = off: the route falls through to the final 404 |
| `PROVIDER_SITE_INGRESS_SECRETS` | secret `<prefix>/sites`, rendered to `/opt/kx/env/sites.env` by `kx-render-env.sh` | no secret: the service refuses every request (fail closed) |
| `PROVIDER_SITES_ENABLED` | provider-services flag | off |

## Tests that need no cloud
`bash infra/tofu/deploy/scripts/test-deploy-guards.sh` (tag accepted on test, refused on pilot and prod) and `bash infra/tofu/deploy/scripts/test-sites-route.sh <snapshot-server image>` (real Caddyfile in front of the real image; needs Docker). Re-validated 29 Dec 2026 on the snapshot-server image built from `3cb372d`: provider-sites workspace tests 52 files / 858 tests pass; `npm run e2e:local` 24/24 on a clean re-run (one loaded run 22/24, timing checks only).

## Rollback (validated read-only; nothing here is run by an agent)

1. **Instant**: `KX_SITES_ROUTE=off` and recreate caddy (nothing is served; the snapshot server and API edge stay).
2. **Stop the image**: release without `PLATFORM_SITES_TAG`, or roll back with an older image. The pinned build tag has expired from `kx-test/platform`: first restore from the protected copy — `infra/tofu/deploy/scripts/ecr-protect.sh restore --manifest <previous>` then `deploy.sh test --rollback` (`infra/tofu/docs/IMAGE_RETENTION_ROLLBACK.md`). On the current host the container still runs from the cached image; a fresh host cannot pull the pinned tag.
3. **S10 API edge**: remove the `kiorly.sites` `services` entry in `infra/tofu/envs/test/terraform.tfvars` and apply (founder step). MEASURED plan (29 Dec, read-only): **0 add, 2 change, 4 destroy** — destroys the `kiorly.sites` distribution, its A and AAAA records and its 5xx alarm; updates the CI role invalidation list and report-only CSP back. DNS records are removed before the distribution. A targeted `tofu destroy` of the distribution alone would leave the DNS records, alarm and IAM/CSP entries behind; use the services-entry removal or target all four.
4. **Delete the `sites` secret** if it was created (full revert; without it the service and any future journey route fail closed with 421).
5. **Tenant edge** (Clinic `provider-sites` stack): `enable_edge = false` and apply (keeps the certificate + alarms), or targeted order — wildcard DNS record, custom tenants, wildcard tenant, connection group, distribution, KVS/function/policies; certificate and alarms last.

No data is involved.

## Not part of this change / still open
- Applying the provider-edge plan (11 add, 0 change, 0 destroy), creating `/kx/test/sites` (about 0.4 USD/month fixed), setting `KX_SITES_ROUTE=on`, and the human-only `PROVIDER_SITES_ENABLED` flag: founder gates (D-AG / S10). The provider-site edge itself is prepared in `kiorly-clinic` `infra/tofu/live/staging/frankfurt/provider-sites`.
- Wildcard DNS and per-tenant TLS on `*.test.kiorly.com`: `www`/`mail` have no exact record (accepted unknown-host 404 unless exact records are added); see TLS contract section 6.
- The journey path: the edge's journey behaviours exist, but Caddy `@sites` only proxies to `platform-sites` (snapshot server, no journey handler); `kiorly-provider-services`' journey API is not routed for `kiorly.sites` and `platform-provider` does not receive `PROVIDER_SITE_INGRESS_SECRETS`. Follow-up row proposed in Q-448 (F4).
- Certificate-expiry alarm delivery: the provider-edge alarms publish to an unsubscribed topic; switching to `kx-test-alerts-edge` changes the plan (3 change, 1 destroy of the empty topic) and is left for a coordinator/founder decision (Q-448 F3).
- The snapshot store engine, signed revocation feed and publisher are built in `kiorly-provider-sites` (PRs 24, 25, 29); a published snapshot and its store wiring on TEST remain deployment work.
