# Provider-site origin on kx-test (W268, G15 preparation; nothing applied)

The snapshot data plane (`kiorly-provider-sites` `apps/snapshot-server`) runs as the compose service `platform-sites` (profile `sites`). The provider-site edge reaches it through the registry service `kiorly.sites` (`sites-origin.test.kiorly.com`): extra API-edge distribution, Caddy `@sites`, then `platform-sites:4320`. Request path:

```
visitor -> provider edge (signs the host) -> API edge kiorly.sites (adds X-Origin-Secret, X-Kx-Service) -> Caddy @sites -> platform-sites:4320
```

## Switches (all off until the founder gate)
| Switch | Where | Default |
|---|---|---|
| image tag `PLATFORM_SITES_TAG` | `release.env` (workflow `Deploy to kx-test` in provider-sites, `release=true`) | absent: the service does not run |
| `KX_SITES_ROUTE` | caddy container environment | unset = off: the route falls through to the final 404 |
| `PROVIDER_SITE_INGRESS_SECRETS` | secret `<prefix>/sites`, rendered to `/opt/kx/env/sites.env` by `kx-render-env.sh` | no secret: the service refuses every request (fail closed) |
| `PROVIDER_SITES_ENABLED` | provider-services flag | off |

## Tests that need no cloud
`bash infra/tofu/deploy/scripts/test-deploy-guards.sh` (tag accepted on test, refused on pilot and prod) and `bash infra/tofu/deploy/scripts/test-sites-route.sh <snapshot-server image>` (real Caddyfile in front of the real image; needs Docker).

## Rollback
`KX_SITES_ROUTE=off` and recreate caddy (instant, nothing is served); stop the service by releasing without `PLATFORM_SITES_TAG`; remove the `kiorly.sites` `services` entry and apply to delete the distribution and its DNS records (founder step); delete the `sites` secret if it was created.

## Not part of this change
Applying the tofu delta, creating the secret, the route and flag flips, DNS and TLS for tenant hosts (Clinic stack `provider-sites`, `_docs/provider-domains/FOUNDER_APPLY_COMMANDS.md` in kiorly-clinic): founder gates, tracked as D-AF in the Clinic register. The production snapshot store and the revocation feed are not built yet, so even a fully routed service would serve nothing today.
