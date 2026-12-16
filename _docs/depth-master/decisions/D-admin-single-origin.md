# D-admin-single-origin: one canonical admin origin, three workspaces, redirect-only aliases

Status: ACCEPTED by founder directive, 16 Dec 2026. Supersedes the multi-origin addendum (dual host families, host edition as the default workspace) in `_docs/control-center/ARCHITECTURE.md`, `README.md`, `DISCOVERY.md`, `MIGRATION.md` and `D-super-admin-inventory.md` section 1.
Evidence labels: see `_docs/control-center/ADMIN_ORIGIN_EVIDENCE_2026-12-16.md`. Host inventory and migration mapping: `_docs/control-center/ADMIN_HOST_INVENTORY_2026-12-16.md`.

## 1. Decision

1. **One admin browser origin per environment.** Test: `https://admin.test.kiorly.com` (registry service `kiorly.admin`). Production: `https://admin.kiorly.com`, PREPARED as IaC and documentation only (no apply, no DNS, no activation).
2. **Three stable entry routes on that origin:** `/global`, `/marketplace`, `/business`. The existing `/control-center/*` routes and deep links keep working unchanged.
3. **Role entry.** `/` opens the person's own entry: `platform_owner` (and legacy `super_admin`) to `/global`, `marketplace_super_admin` to `/marketplace`, `business_super_admin` to `/business`; any other console role to the first workspace it may open (Marketplace, Global, Business order). A role that opens nothing sees the access-denied page.
4. **Authority never comes from the route, host or query.** The path only selects a view. The SPA hides what a role cannot open (UX); the API guard authorizes every call (assignment-preserving RBAC/ABAC, `control-center-workspaces.ts`, `jwt-auth.guard.ts`), unchanged by this decision. The access-denied page links to the person's own entry only (never to the refused address), shows no role names and cannot loop.
5. **Redirect-only aliases.** `marketplace.admin.<env>.kiorly.com` answers `302` to `https://admin.<env>.kiorly.com/marketplace`; `business.admin.<env>.kiorly.com` answers `302` to `.../business`. Properties, all enforced by one edge function and proven by `infra/tofu/modules/admin_alias_redirect/aws/alias-redirect.test.mjs`:
   - fixed destinations; the Host header is only a key into a table, never copied into a `Location` (no open redirect, no host-header trust);
   - temporary redirect (302), `GET` and `HEAD` only (other methods 405), unknown hosts 421 with no `Location`, the canonical host is not an alias so a loop is impossible, no cross-environment destination;
   - no session, no cookie, no OAuth callback, no logout URL on an alias (not registered with Passport, Cognito or Keycloak);
   - the query string is never forwarded; the only path carried over is a deep link that matches `^/control-center(/[a-z0-9-]+){0,6}/?$`.
6. **Sessions.** The console is an OIDC SPA: the token lives in the browser (no application session cookie). Passport owns the only cookies and they stay host-only, Secure, HttpOnly. Authenticated API responses (`/api/v1/admin/*`) carry `Cache-Control: private, no-store` and the CDN behaviour for `/api/*` is `CachingDisabled`.
7. **Legacy hosts keep working.** The previous marketplace admin host answers a temporary `302` (path and query preserved, existing `redirect_to_service` mechanism) to the canonical origin; `/api/*`, assets and `/.well-known/` are served as before so an open tab does not break. Its Passport callbacks stay registered until the canonical origin is verified by a signed-in check.
8. **Identity.** Cognito stays the default identity provider. No Keycloak cutover. The canonical origin's exact callback (`https://admin.<env>.kiorly.com/auth/callback`) and logout (`https://admin.<env>.kiorly.com/`) URLs are already generated from the registry (client `kiorex-ops`, second redirect URI); no wildcard is added anywhere.
9. **Rollout flags.** `VITE_ADMIN_SINGLE_ORIGIN` (build flag, default OFF, set to 1 only by `scripts/build-kx-test-web.sh`) lifts the host-edition refusal of Business-only roles on the canonical origin. `admin_alias_redirect.enabled` (OpenTofu, default false) creates the alias infrastructure. Both are additive.

## 2. TLS

The environment certificate covers `test.kiorly.com` and `*.test.kiorly.com`. A wildcard covers exactly one label, so `business.admin.test.kiorly.com` (two labels below `test`) is NOT covered; the evidence file shows the SAN list and the failed coverage check before the change. The alias module issues a **separate ACM certificate in us-east-1** with the two alias names as explicit subject names and DNS validation in the existing zone. The shared certificate is not edited: changing its names would replace a certificate used by every site distribution.

## 3. Mechanism and incremental cost

One CloudFront distribution carries both aliases; one viewer-request CloudFront Function answers every request; the distribution's origin (the canonical host) is never contacted. No application deployment, no Lambda, no new bucket, no new compute. Cost (estimate, test): CloudFront Function $0.10 per million invocations, CloudFront requests about $0.01 per 10,000 HTTPS requests, ACM and the alias records free, so well under $0.10 per month at the expected traffic. Production repeats the same arithmetic on AWS; production runs on Huawei Egypt (founder decision, hosting per country), where an equivalent CDN rule is a separate founder decision (`NEEDS_FOUNDER`), so the production values are prepared and disabled.

## 4. Rejected alternatives

| Alternative | Why rejected |
| --- | --- |
| Keep two host families (dual hosts, host edition sets the default workspace) | The founder asked for one origin; two origins double callbacks, certificates, cookies and test surface, and the host decides who may sign in (a Business-only role is refused on the other host). |
| Three separate apps or three origins, one per workspace | Three deployments and three OIDC clients for one SPA build; no benefit because authorization is already per API call. |
| Wildcard `*.admin.<env>.kiorly.com` certificate | Covers hosts nobody asked for; directive requires explicit names. |
| Add the alias names to the shared environment certificate | Replaces the certificate that every site distribution uses (blast radius), for no gain over a dedicated certificate. |
| One distribution per alias, or an S3 website redirect bucket per alias | More resources and cost for the same two answers; S3 website endpoints are HTTP-only without CloudFront anyway. |
| Lambda@Edge, API Gateway, ALB rule | New runtime, IAM and cost for a static decision; a CloudFront Function is cheaper and has no cold start. |
| Permanent (301) redirects | Browsers cache them; the entry routes may still change during migration. 302 until founder sign-off. |
| Forward the query string or the whole path to the destination | Open-redirect and token-leak surface (`return_to`, `code`, `state`). Only a validated `/control-center/...` path is carried over. |
| Accept OAuth callbacks on aliases | Would put a session surface on a redirect-only host and widen Passport redirect lists. |
| Derive the workspace from the host or from `?workspace=` | Host and query are attacker-controlled; they would become an authority input. |

## 5. Migration

1. Merge the console change (`kiorly-marketplace` PR for the entry routes, flag OFF by default); the existing Deploy-to-kx-test action builds with `VITE_ADMIN_SINGLE_ORIGIN=1` and syncs both admin buckets. The canonical host serves `/global`, `/marketplace`, `/business` immediately (SPA fallback already routes them).
2. A human applies the test stack (no GitHub Action applies `infra/tofu/envs/test`; plan saved in the evidence file): creates the alias certificate, distribution, function and records, and converts the legacy host to the temporary redirect. The same plan also contains changes that are not part of this decision (three CDN 5xx alarms, two SNS subscriptions, an EBS volume attribute, one IAM policy; the bucket-policy updates only follow the legacy distribution change). The applier must read the whole plan before applying.
3. Run `platform/ops/admin-origin-verify.sh test` and record the output.
4. Sign-in checks per workspace with synthetic accounts (secrets in AWS are not readable by agents: `UNVERIFIED` until a human or a seeded runner does it).
5. After founder sign-off: remove the legacy Passport callbacks (`kiorex-ops` redirect and logout URIs of the legacy host), then retire the legacy host (`keep_until` in `legacy_hosts`), then consider 301.
6. Production: same steps on `admin.kiorly.com`, only after the founder decides the Huawei CDN equivalent and applies production. `planned_hosts` in the registry still lists a `ops` label that `replaces: kiorly.admin`; it must be retired in a separate registry change (registry hash bump) so no `ops.kiorly.com` host appears.

## 6. Rollback

- Console: rebuild with `VITE_ADMIN_SINGLE_ORIGIN=0` (or revert the PR); `/` returns to `/home` behaviour of the previous build; the entry routes then show the access-denied page for Business roles on the Marketplace-edition build as before.
- Edge: set `admin_alias_redirect.enabled = false` and remove `redirect_to_service` from the legacy host in `envs/test/terraform.tfvars`, plan, apply (the alias distribution, certificate and records are destroyed; the legacy host serves the console again). Passport callbacks of both hosts remain registered throughout, so sign-in works on either origin at every step.
- No data migration exists; nothing needs restoring.

## 7. Not decided here

Production activation, Huawei CDN equivalent, 301 permanence, removal of legacy callbacks and DNS, per-workspace sidebar content beyond the existing workspace filter, and any change to roles or to the API authorization model.
