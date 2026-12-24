# Provider sites: AWS TEST to Huawei Cloud Cairo equivalence map (W277, D-AG; 26 Dec 2026)

Public-safe: no account ids, endpoints or keys. Code-level adapters (storage, DNS, CDN, secrets, certificates) are W276's `docs/CLOUD_PORTABILITY.md` and `packages/cloud-adapters` in `kiorly-provider-sites`; this page maps the **infrastructure** the provider-sites path uses and its OpenTofu modules. Labels: CODE-READ (our modules), DOC-READ (vendor documentation, not run), UNVERIFIED (no Huawei account is used; no spend, nothing provisioned).

## Component map
| Concern | AWS TEST today | Adapter / seam in our repos | Huawei Cloud Cairo equivalent | Gap or risk |
|---|---|---|---|---|
| CDN / edge | CloudFront (`cdn_api_edge/aws`; per-host distribution adds `X-Origin-Secret` and `X-Kx-Service` as origin headers) | `cdn_api_edge/{aws,huawei}` modules; purge adapter (W142: CloudFront adapter + Huawei stub) | CDN with custom origin request headers; purge by URL/directory | Header-override semantics (origin custom header wins over viewer value) and per-tenant purge rate limits must be re-measured; CloudFront Functions have no direct equivalent (edge rules differ). NOT equivalent yet |
| DNS | Route 53 (`dns_zone/aws`) | `dns_zone/{aws,huawei}`; registry hostnames | DNS service (public zones, record sets) | Alias records to CDN do not exist: CNAME at the apex needs care. TXT ownership proofs equivalent |
| Certificates | ACM in us-east-1 for the CDN, DNS validation; wildcard `*.test.kiorly.com` | `certificate` module | SSL Certificate Manager (SCM) with DNS validation, CDN binds a certificate | Automated renewal and per-custom-domain issuance (the provider-owned custom-domain lifecycle) need the adapter and a rate-limit check; not run |
| Secrets | Secrets Manager under `/kx/<env>/<name>` (`secrets` module; host role reads the prefix) | `secrets` module; `kx-render-env.sh` fetch step | Data Encryption Workshop CSMS (`kx-<env>-<name>`; already used by the Huawei path in `RUNBOOK` 4) | Rotation hooks differ; the cost line (about USD 0.40 per secret-month on AWS) has a CSMS price to confirm |
| Object storage (snapshots, media, backups, release bundles) | S3 (SSE, `deploy.sh` via `aws s3`) | storage port (W275: S3-compatible adapter; Huawei OBS S3 API); `deploy.sh` `KX_PROVIDER=huawei` uses `obsutil` | OBS (S3-compatible API) | Conditional writes (`If-None-Match`) used for the deploy lock and the atomic activation pointer are NOT guaranteed on OBS: use an explicit compare-and-swap object or a lock in the database. Versioning and lifecycle semantics differ. NOT equivalent yet |
| Container registry | ECR (`container_registry/aws`) + protected release repository (this PR) | `container_registry/{aws,huawei}`; protection scripts use only the OCI API | SWR organisation + repositories | SWR has retention policies by days or newest-N tags with tag filters (DOC-READ, enterprise edition more rules); whether a filter can protect `deployed-*` by pattern is UNVERIFIED, so keep the structural release repository (no policy) rather than rely on it. Image digests must match across copies: re-check on SWR |
| Compute origin | EC2 host + Docker Compose + Caddy (`compute_host/aws`) | `compute_host/{aws,huawei}`, same compose | ECS + the same compose bundle (pull deploy: host polls OBS) | Region-local; VNC instead of SSM |
| Deploy trigger | SSM Run Command | `deploy.sh` push (AWS) / poll (Huawei) | host polls OBS `releases/current` | Already implemented, UNVERIFIED at runtime |
| Alarms | CloudWatch + SNS | `monitoring_alarms` | Cloud Eye + SMN | Metric names differ (5xx rate, origin health) |
| IAM for CI | GitHub OIDC role | `container_registry` module | Interim: push-only IAM user keys as environment secrets (OIDC federation not created) | Weaker: key rotation duty; flagged in the Huawei module header |

## Region-aware config
One `region`, one `provider_name` (aws or huawei) and one registry file per environment (`envs/<env>`); every module takes `region`, `name_prefix`, `tags`. Hostnames come only from the registry, never typed. A Huawei environment is a **separate stack with its own state, secrets, buckets and release channel**: the Egypt production data never shares a bucket, key or distribution with the AWS TEST stack (independent regional deployments).

## Data residency and tenant isolation
Provider snapshots, media and revocation state live only in the environment's own object store and region (Egypt data: Huawei Cairo; AWS TEST holds synthetic data only). Tenant isolation is by key prefix per site and by the signed edge host (W141/W275), not by shared mutable state; no cross-region replication is configured; backups stay in region. A cross-region read path is a new decision, not a default.

## Migration path (no step is run now)
1. Provision the Huawei stack from `envs/prod` huawei variables with the same modules (founder gate, spend, Huawei production) .
2. Stand up OBS buckets with the S3 adapter; replace conditional-write locks (above); run the storage contract tests against OBS.
3. SWR: create the organisation and repositories; run `ecr-protect.sh` against SWR in a scratch namespace to confirm digest-preserving copy and tag moves.
4. DNS + SCM + CDN in front of the origin; replay the origin trust tests (`test-sites-route.sh`) and the revocation-propagation drill against the Huawei CDN purge adapter.
5. Cut over per hostname by low TTL CNAME; AWS stays as rollback until the SLA drill passes. Snapshots are immutable and signed, so they copy without transformation.

## What is NOT yet equivalent (summary)
CDN edge functions and header-override semantics; conditional writes on OBS; certificate automation for provider custom domains; CI identity federation; SWR tag protection by pattern; every Huawei item is UNVERIFIED until a Huawei test account is used (not approved, no spend).
