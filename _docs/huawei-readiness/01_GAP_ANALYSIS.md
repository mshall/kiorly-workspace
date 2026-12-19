# 01 Gap analysis: what OpenTofu has for Huawei vs what the separated platform needs

Written 19 Dec 2026. PREPARE ONLY: no Huawei resource exists, no Huawei login was made, nothing was applied or deployed. Public repo: architecture only, no account ids, no security findings (those are in the private folder).

Evidence labels: BUILT (files exist), FIXTURE_TESTED (`tofu validate`, `tofu test` with a mock provider, local runs), UNVERIFIED (needs Huawei access or a live check), DOC_CLAIM (stated by public Huawei documentation, not observed on our account).

Sources read: workspace `infra/tofu` (main `2c6734a4`), marketplace PRs #418 (design), #421/#423/#426/#429 (data split), #420/#424/#427 (runtime) at their branch tips, Clinic `_docs/LLM_HANDOFF.md`.

## 1. What the separated platform is (the target to host)

| Piece | Source | Shape |
|---|---|---|
| Marketplace service | PR #420 `KIORLY_SERVICE_ROLE=marketplace`, port 4010 | one image, role switch, own database `DATABASE_URL_MARKETPLACE` |
| Provider service | PR #420 role `provider`, port 4020 | same image, own database `DATABASE_URL_PROVIDER` |
| Shared platform (control plane, Passport/identity, Pay ledger, Messaging Hub, audit, CMS) | embedded in BOTH services today (SHARED zone); own database `DATABASE_URL_PLATFORM` | founder decision still open: stay embedded or become a third deployable |
| Products: Pharmacy, Lab, Dental, Radiology, Clinic (+Nurse) | product repos | own Postgres database each today (`kx-pg-reconcile.sh`), own images |
| Control Center, web apps (marketplace web, admin, Kiorly Home, provider sites) | static bundles | object storage plus CDN |
| Cross-service transport | PR #424/#426 | signed HTTP ports (HMAC, `SEPARATION_PORT_SECRET`, peer URLs), outbox/inbox tables in each database. No broker, no Redis (marketplace `package.json` has no Redis client, checked) |

Consequence: the platform needs NO message queue service and NO cache service today (Postgres outbox/inbox only). Do not buy DMS or DCS for the trial. Re-check when the shared platform becomes its own deployable. (DOC: PR #426, FIXTURE_TESTED locally only.)

## 2. What OpenTofu has today for Huawei (BUILT, `tofu validate` only, never applied)

`infra/tofu/modules/*/huawei` exist for: network (VPC and subnets), compute_host (one ECS family, EIP, security group, OBS deploy bucket, agency, pull-based deploy), database (host-mode EVS volume with CBR backup, or managed RDS single instance), static_site (OBS public-read plus CDN), cdn_api_edge, certificate (looks up an SCM certificate), dns_zone, container_registry (SWR), secrets (CSMS containers), budget_alarm, monitoring_alarms (SMN topic plus CES CPU alarm only), imaging_archive, payment_secrets, erx_signing_kms. `envs/prod` already points at Huawei with a placeholder region.

Design assumption of that tree (27 Nov 2026): ONE host, one docker compose, ONE PostgreSQL instance with one database per product, CDN in front. That design cannot host the separated platform as it is.

## 3. New in this pass (BUILT and FIXTURE_TESTED, plan-only)

| Path | What | Test |
|---|---|---|
| `infra/tofu/modules/huawei_split/rds_split` | three private RDS PostgreSQL instances (MARKETPLACE, PROVIDER, PLATFORM), HA optional, KMS volumes, SSL, one security group (5432 from app hosts only), optional read replica | `tofu validate`; mock-provider plan |
| `infra/tofu/modules/huawei_split/elb_edge` | dedicated ELB, HTTPS 443, one pool per service, host-name routing, health check per pool | same |
| `infra/tofu/modules/huawei_split/audit_logging` | CTS tracker to OBS, LTS group and one stream per service | same |
| `infra/tofu/envs/prod-huawei-split` | PRODUCTION root, Huawei only (no AWS provider), variables only, `terraform.tfvars.example` with placeholders, `plan.tftest.hcl` (mock provider) | `tofu test`: 1 passed |
| `compute_host/huawei/outputs.tf` | additive `private_ips` output (ELB backends) | validate-all |

`scripts/validate-all.sh` now also runs the mock-provider test. Pre-existing `envs/pilot` prints a provider warning in validate-all (unchanged by this work; the founder rule says there is no pilot environment, so retire that root in a separate change).

## 4. Service-by-service map to Huawei Cloud

Status: OT = OpenTofu module exists (and validated), GAP = needs work, NOEQ = no direct equivalent.

| Need (separated platform) | AWS today (kx-test) | Huawei equivalent | OT / status | Notes |
|---|---|---|---|---|
| App compute for marketplace, provider, platform, products | one EC2 host, docker compose | ECS (Kunpeng arm if offered in Cairo, else x86) in three host groups; or CCE (Kubernetes) | OT: compute_host/huawei, for_each in new root | Arm flavors in the Egypt region: UNVERIFIED. CCE is a later option, not needed for the trial (see 02) |
| Per-service independent deploy and rollback | profile `services` in compose (PR #427) | same compose profile per host group; pull-based deploy from OBS | BUILT for AWS; Huawei path uses the existing `deploy_mode=poll` | host-side compose files for the services are in PR #427 (workspace side not merged) |
| Three databases | one RDS/host Postgres | RDS for PostgreSQL x3, HA (primary plus standby) | OT: rds_split | DOC_CLAIM: Huawei RDS for PostgreSQL lists `pg_trgm` and `btree_gist` as supported extensions (PostgreSQL 13 to 18 on the international page). UNVERIFIED: our instance in the Egypt region, which minor version, and whether the app user may run `CREATE EXTENSION` (see 5) |
| Raw-SQL objects (57 functions, 72 triggers, 310 CHECKs, 2 exclusion constraints, 11 EMPI tables, Pay ledger guards) | in the single DB | plain PostgreSQL features | n/a | exclusion constraints need `btree_gist`; triggers and plpgsql need no extension. Supplement tool `data-split-supplement.mjs` runs `CREATE EXTENSION IF NOT EXISTS` itself |
| Migrations and bootstrap | CI or host | a host or runner INSIDE the VPC (RDS has no public address) | GAP (runbook step) | see 5 |
| Object storage (uploads, backups, deploy bundles, static sites, imaging) | S3 | OBS (S3-compatible API) | OT: obs buckets inside modules | static sites need public-read OBS plus CDN (documented difference) |
| CDN and TLS | CloudFront plus ACM | Huawei CDN (custom domain mandatory), SCM certificates | OT: static_site, cdn_api_edge, certificate | the apex cannot be a CNAME; certificates are bought or imported by the founder (no key in repo) |
| API edge, host routing | CloudFront to Caddy | ELB (dedicated) with host rules, optionally behind WAF | OT: elb_edge (new) | ELB flavor data sources and EIP binding: UNVERIFIED |
| WAF | AWS WAF (module) | Cloud WAF or dedicated WAF | GAP | no module; enable in the console for the trial, module later. `edge.waf_enabled=false` in the old prod tfvars |
| DNS | Route 53 | Huawei DNS | OT: dns_zone/huawei | NS delegation at the registrars is a founder step |
| Secrets | Secrets Manager | CSMS | OT: secrets/huawei | containers only; values by the founder |
| Keys | KMS | KMS (DEW) | OT: kms key in new root | per-environment key, rotation on |
| Container registry | ECR | SWR | OT: container_registry/huawei | |
| CI identity | GitHub OIDC role | IAM identity provider (OpenID Connect) plus `AssumeAgencyWithOIDC` | GAP (see 05) | DOC_CLAIM only; current template uses long-lived AK/SK |
| Audit trail | CloudTrail (not created) | CTS | OT: audit_logging (new) | |
| Logs | CloudWatch | LTS | OT: audit_logging (new) | agents on hosts (ICAgent) not provisioned: GAP |
| Metrics and alarms | CloudWatch | CES plus SMN | partial: CPU alarm only | RDS, ELB, disk, backup-freshness alarms: GAP |
| Backups | S3 dumps plus EBS snapshots | RDS automated backups, CBR for disks, OBS dumps | OT: partial | cross-region copy NOT recommended (residency); see 04 |
| DR | same-region snapshots, restore drill doc | Multi-AZ RDS, CBR restore, OBS | GAP: restore drill on Huawei | RPO/RTO targets are a founder decision (02) |
| Budget | AWS Budgets | Huawei cost center budgets | NOEQ in the provider | manual console step |
| Admin alias redirect (CloudFront Function) | admin_alias_redirect/aws | none | NOEQ | founder decision already recorded as NEEDS_FOUNDER; use ELB redirect rules or skip |
| Mail, SMS, WhatsApp | mock providers | external vendors | n/a | providers stay mock until counsel clears (04) |
| Search | Postgres (pg_trgm) | RDS | covered | confirm trigram indexes build on the RDS version |

Things with NO equivalent or no module (explicit): AWS Budgets resource, CloudFront Functions, a GitHub OIDC provider created by OpenTofu on Huawei, a WAF resource in our modules, an `aws.us_east_1`-style certificate region concept (not needed).

## 5. Gaps that block a Huawei production run (ordered by severity)

1. G1 Bootstrap needs a schema reference. `data-split.mjs bootstrap` copies triggers, CHECKs and raw indexes from a LIVE single database (`DATABASE_URL_SOURCE`). A fresh Huawei production has no such database. Option A (recommended): build a throwaway reference database from the monolith migrations on a scratch Postgres inside the VPC, bootstrap from it, delete it. Option B: ask agent D for a static supplement SQL artifact so no source is needed. Either way this is BLOCKED_ON_SEPARATION (PRs #423/#429 unmerged). Owner: agent D. Requested via mailbox FYI. Evidence the tooling itself works on a real Postgres: the Clinic mailbox of 19 Dec records the three split databases bootstrapped on the kx-test host with `supplement --verify` reporting 0 missing (305 / 102 / 187 tables, DEPLOYED_TEST, empty, `DATA_SPLIT_ENABLED` untouched); that run had a live single database as source, which production on Huawei will not.
2. G2 Extension and privilege check on RDS (UNVERIFIED). The exclusion constraints need `btree_gist`, search needs `pg_trgm`. Run `SELECT name FROM pg_available_extensions` and a throwaway `CREATE EXTENSION` as the app admin role on the first instance before anything else (day 1 of infra).
3. G3 CI credentials. Today's reusable workflow logs in to SWR with an AK/SK pair stored as GitHub secrets. Replace with the OIDC exchange before real traffic (05).
4. G4 WAF and alarms have no code. Enable WAF by hand for the trial, add the alarm set (RDS CPU/connections/storage, ELB 5xx, disk, backup age) before the trial (02, 06).
5. G5 One backup bucket name per environment is assumed by `compute_host`; the new root uses one bucket name and distinct deploy buckets per host group. Verify OBS bucket-name global uniqueness on the real account.
6. G6 Host-side compose for the two services is not on workspace `main` (PR #427 says "separate PR, not made"). Needed before a trial on Huawei. BLOCKED_ON_SEPARATION.
7. G7 Runtime changes from the separation PRs (`DATA_SPLIT_ENABLED`, `DATABASE_URL_*`, peer URLs, `SEPARATION_PORT_SECRET`) must be added to the secret bag list; the example tfvars already lists `separation-ports`.
8. G8 State backend residency (state contains the CDN origin secret and resource ids): Egypt-resident OBS (no lock file, single operator) or the existing AWS state bucket (locked, outside Egypt). Founder decision.
9. G9 Existing `envs/prod/terraform.tfvars` budget is 400 USD per month; the separated design is estimated well above that (02). Also `envs/pilot` should be retired (founder rule: only TEST and PRODUCTION).

## 6. What is READY, BLOCKED_ON_FOUNDER, BLOCKED_ON_SEPARATION

READY (BUILT / FIXTURE_TESTED): new modules and root skeleton, mock plan test, cost model, runbooks, checklists, CI design.
BLOCKED_ON_FOUNDER: Huawei account and region confirmation, quotas, budget, sizing, registrar edits, certificates, secret values, carry-over decision, operator decision (06).
BLOCKED_ON_SEPARATION: ported services under `DATA_SPLIT_ENABLED`, merged data-split tooling, host-side compose for the services, gateway route activation, R2/R4 boundary rules at zero.
