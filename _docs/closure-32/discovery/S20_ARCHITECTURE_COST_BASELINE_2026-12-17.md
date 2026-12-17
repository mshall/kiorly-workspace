# S20 — Architecture and Unit Cost: discovery baseline (17 Dec 2026)

**Programme:** KIORLY_CLOSURE_32 · section 20 · manifest rows `S20-R001` … `S20-R070` (70 rows, all `NOT_STARTED` in `_docs/closure-32/manifest/rows-17-20.json`).
**Workstream:** swarm worker W52, worktree `swarm/closure32-discovery-s20` at base `origin/main` `933740a0`.
**Status of this document:** DISCOVERY BASELINE ONLY. It changes no code, no infra, no flag, no manifest row and no deployment. It is the evidence input for closing S20 rows; it does **not** close any row by itself.
**Scope:** current architecture from available evidence (checked-in config/docs, manifest), plus (a) cost/unit-cost reality, (b) duplicate-infrastructure / chatty-call / synchronous-chain / SPOF / duplicate-source-of-truth candidates, (c) gap list against the 70 S20 atomic rows, (d) next actions.

---

## 0. Evidence boundary and reading rules

### 0.1 What was read

| Source | What it gave |
|---|---|
| `_docs/closure-32/KIORLY_CLOSURE_32_PROMPT.txt` §20 (lines 103–106) and `_docs/closure-32/manifest/rows-17-20.json` | The canonical S20 requirement text and the 70 atomic rows (`S20-R001`..`S20-R070`). |
| `_docs/closure-32/CLOSURE32_STATE_SNAPSHOT_2026-12-17.md`, `CLOSURE32_STATUS.md` | Recorded repo heads (~2026-12-17 04:00Z), queue state, safety facts (BE-06, no Clinic TEST stack, GitHub Actions only). |
| Workspace docs: `_docs/PLATFORM_MAP.md`, `_docs/LLM_HANDOFF.md` (§3–§11), `_docs/environments/ENVIRONMENTS.md`, `_docs/environments/GITHUB_ACTIONS_KX_TEST_DEPLOY.md`, `_docs/environments/KX_TEST_COST_RIGHTSIZING_PLAN.md`, `_docs/environments/SERVICE_URL_REGISTRY.md`, `_docs/depth-master/E_INTEGRITY_AND_RELIABILITY.md`, `_docs/depth-master/E_ENTITY_STATE_OWNERSHIP.md`, `_docs/adr/ADR-074-three-layer-platform-architecture.md`, `_docs/adr/ADR-099-shared-engines-package.md`, `_docs/payments/PAY_ARCHITECTURE.md`, `_docs/payments/PAY_FINAL_STATUS_REPORT.md`, `_docs/control-center/STRATEGIC_REUSE_MATRIX_2026-12-16.md` §2.8, `_docs/risk-mitigation-2026-12-07/UNIT_ECONOMICS_AND_FINOPS.md`, `_docs/onboarding/COST_MODEL.md`, `_docs/growth/DAILY_COST_CAP.md`, `_docs/growth/GROWTH_ARCHITECTURE_DECISIONS.md`, `_docs/v5-closure/OPS_EVIDENCE.md`, `_docs/handbook/08_Operations_Runbooks_and_Cost.md`, `_docs/registry/service-url-registry.yaml`. | Architecture claims, the recorded deploy/runtime state, and the cost-artifact inventory. |
| Workspace infra/config: `infra/tofu/README.md`, `infra/tofu/docs/COSTS.md`, `infra/tofu/docs/RUNBOOK.md`, `infra/tofu/docs/DEPLOY_LOG.md`, `infra/tofu/envs/test/terraform.tfvars`, `infra/tofu/envs/test/*.tf`, `infra/tofu/modules/stack/main.tf`, `infra/tofu/deploy/compose/docker-compose.yml`, `infra/tofu/deploy/compose/test/docker-compose.override.yml`, `infra/tofu/deploy/host/*`, `infra/tofu/envs/public-sites/README.md`, `infra/tofu/modules/*`. | What is **declared** to run in kx-test and what is plan-only. |
| Workspace workflows `.github/workflows/kx-test-release.yml`, `architecture.yml`; `platform/README.md`. | Release mechanism, architecture-fitness scope. |
| Read-only Clinic checkout `/Users/shall/Documents/Peraonal/Work/kx-depth/v6-clinic-entitlement-limits` (head `8d5c2d2c`): `.github/workflows/deploy-aws.yml`, `infra/src/kiorly-clinics-management-stack.ts`, `infra/config/kx-test.json`, `infra/lambda/db-backup/`, sibling workflow lists. | Live Clinic stack: RDS, App Runner, S3, CloudFront, secrets, endpoints, Lambdas, backup settings, deploy trigger. |
| Read-only sibling snapshots `/tmp/v6-siblings/<name>` (13 product/package checkouts): `*/infra`, `*/docker*`, `*/Dockerfile`, `*/.github/workflows/deploy-kx-test.yml` / `deploy-aws.yml`, selected source files (`verticals-http.adapter.ts`, `job-scheduler`, outbox modules, `main.ts`). | Deployable list per product, static buckets/distribution ids, in-process job scheduling, outbox/inbox presence, sync call adapter. **These are read-only snapshots whose branch/head may lag `main`; they were used for content evidence only, not as deployed-tip evidence.** |
| Read-only Migration Hub checkout `/Users/shall/Documents/Peraonal/Work/kx-depth/kiorly-migration-hub` (head `506cd46`, branch `wave-a/supplement-01-queue`): `README.md`, `docs/architecture/ECOSYSTEM.md`, `deployment/profiles/kx-test.json`, `apps/` listing. | Independent Hub boundary and its deployment-profile status. |

### 0.2 What was NOT done (and therefore is not claimed)

- **No cloud/API/console calls.** No AWS account, Cost Explorer, CUR, Billing, CloudWatch, SSM, RDS or Huawei call was made. No `gh` call was made. No billing export, invoice or console screenshot exists in this baseline.
- **No live runtime probe.** "DEPLOYED_TEST" facts below are what the **checked-in docs** record (state snapshot dated 17 Dec ~04:00Z; `infra/tofu/docs/DEPLOY_LOG.md` whose newest entries are 6 Dec 2026; handoff §7). They were not re-observed against the running hosts.
- **No `tofu plan/apply`, no deploy, no migration, no flag read/write.** No production/Pilot/live-Clinic mutation.
- **Cost figures: none are invoice-backed.** Every figure quoted from a doc below is a **modelled estimate or a manual/undated observation** and is labelled as such. No fabricated numbers are introduced here.

### 0.3 Evidence labels used in this document

| Label | Meaning |
|---|---|
| `OBSERVED-CONFIG` | Directly read in checked-in configuration / source (e.g. compose file, CDK source, tfvars, workflow). |
| `DOCUMENTED` | Stated in a checked-in doc as a past/present fact (deploy log, state snapshot, handoff), not re-verified live here. |
| `PLAN-ONLY` | IaC/design exists but the doc itself says nothing was applied. |
| `MODELED` | A number from a doc explicitly labelled estimate/assumption (never an invoice). |
| `HYPOTHESIS` | Inference from config/docs; needs measurement before being treated as fact. |
| `UNKNOWN` | No evidence found in the sources read. |

### 0.4 Conflicts and staleness found while reading (resolve before relying on a single doc)

| # | Conflict / staleness | Evidence | Handling in this baseline |
|---|---|---|---|
| C1 | `infra/tofu/README.md` (27 Nov) says "**Nothing here has been applied**"; `DEPLOY_LOG.md` and the 17 Dec snapshot record kx-test deployed on an EC2 host. | `infra/tofu/README.md:3`, `infra/tofu/docs/DEPLOY_LOG.md` (27 Nov entries onward), snapshot §State | Treat kx-test as **DOCUMENTED deployed**; treat README's "nothing applied" as stale for kx-test and still true for pilot/prod/Huawei/public-sites. Flag for owner correction. |
| C2 | `infra/tofu/docs/RUNBOOK.md` opens "Nothing has been executed". | `infra/tofu/docs/RUNBOOK.md:3` | Same as C1: stale header. Procedures still cited as design/runbook. |
| C3 | `_docs/control-center/STRATEGIC_REUSE_MATRIX_2026-12-16.md` §2.8 says the `budget_alarm` module is referenced by no env and "not applied"; the current `modules/stack/main.tf` does reference `budget_alarm_aws` when `alert_emails` is non-empty, and `envs/test/terraform.tfvars` sets `alert_emails` and `monthly_budget_usd = 60`. | matrix line 94 vs `infra/tofu/modules/stack/main.tf:426-445`, `envs/test/terraform.tfvars` | Module is **OBSERVED-CONFIG referenced**; whether the live budget/alarms were applied and show data is **UNKNOWN** (tag activation also founder-gated). |
| C4 | Live Clinic CDK source comment (1 Dec): the LIVE RDS instance "was switched to single-AZ out of band (ModifyDBInstance, KX_TEST_COST_RIGHTSIZING_PLAN Step A, founder-approved)", while the rightsizing plan (30 Nov) is headed "Status: PLAN ONLY. Nothing applied." | `clinic infra/src/kiorly-clinics-management-stack.ts:185-193`; `_docs/environments/KX_TEST_COST_RIGHTSIZING_PLAN.md:3` | Live RDS Multi-AZ state is **UNKNOWN** (CDK keeps `multiAz: true` deliberately so a deploy never touches the DB). Do not assume HA for the live Clinic DB. |
| C5 | `deploy/compose/docker-compose.yml` comments say radiology/dental profiles are "not set today" in `KX_PRODUCTS`; `deploy/host/cloud-init.yaml.tftpl:18` sets `KX_PRODUCTS="${databases}"` and `envs/test/terraform.tfvars` lists `radiology`/`dental` in `databases` and images. Snapshot records them DEPLOYED_TEST. | compose comments vs cloud-init + tfvars + snapshot | Treat radiology/dental as **enabled on kx-test per tfvars/cloud-init**; compose comment is stale. |
| C6 | `service-url-registry.yaml` status column still shows most test hosts as `planned`/`live` only for `kiorly.app`; deploy log/DEPLOY_LOG show many live responses. | registry print (updated 2026-12-11) vs DEPLOY_LOG | Do not read registry `status` as deployment truth; it lags. |
| C7 | Event catalogue count: handoff §6 says 138 events; matrix §2.6 says 224 contract events; `platform/README.md` / `_docs/sdk` counts vary by date. | `_docs/LLM_HANDOFF.md:67-69`, matrix §2.6 | Count is **UNKNOWN** for this baseline; cite existence, not a number. |
| C8 | Cost estimate for three Clinic interface endpoints appears as "about 44" in the rightsizing plan and "about 50" in `COSTS.md`. | `KX_TEST_COST_RIGHTSIZING_PLAN.md`, `infra/tofu/docs/COSTS.md:23` | Both are **MODELED**; note the inconsistency, use neither as actuals. |
| C9 | Sibling checkouts in `/tmp/v6-siblings/` show heads/branches differing from the 17 Dec snapshot's `main` table (e.g. platform `efaa1395` vs snapshot `d5869d93`, account `b636c56` vs `cc69e38`). | `git log -1` in each sibling vs snapshot | Sibling snapshots are **not deployed-tip evidence**; deployed SHAs only from snapshot. |

---

## 1. Current architecture (as evidenced)

### 1.1 Planes at a glance

| Plane | Hosting (declared/observed) | Evidence | State |
|---|---|---|---|
| **kx-test** (`test`, `EnvTag=kx-test`) | AWS account `990597228737`, `eu-central-1`: **one EC2 host** (`t4g.medium`, 2 vCPU, 4 GB, arm64, root 30 GB) running Docker Compose with Caddy, PostgreSQL 16 and all product APIs; S3 + CloudFront for static sites; ECR `kx-test/*`; Secrets Manager; Route 53 child zones `test.kiorex.com`, `test.kiorly.com`. | `infra/tofu/envs/test/terraform.tfvars`; `infra/tofu/deploy/compose/docker-compose.yml`; `DEPLOY_LOG.md` (host `i-0823d9ef0bcda4a52`, 27 Nov); snapshot | **DOCUMENTED deployed** (last automatic/recorded releases: see snapshot: Marketplace `efaa1395`, Account `73d6c06b`, Pharmacy `0b32c0d9`, Lab `13b12a49`, Radiology `36657981`, Dental `73f53073`; workspace `ae7d0b8b`). Also holds one designated real organisation in Clinic DB (data class `synthetic-plus-designated-real-org`) — **not a safe isolated Clinic TEST** (BE-06). |
| **Live Clinic pilot** (one org, Dr Ahmed Shall) | Same AWS account `990597228737`, `eu-central-1`, but its **own CDK stack** (`kiorly-clinics-management`): VPC, RDS PostgreSQL 16, App Runner API, S3 web/uploads, CloudFront `E1DE0H2K3M17YL`, Secrets Manager, 3 interface VPC endpoints (KMS, STS, Secrets Manager) + S3 gateway endpoint, NAT instance, Lambda(s). | read-only `clinic/infra/src/kiorly-clinics-management-stack.ts`; `.github/workflows/deploy-aws.yml`; `_docs/PLATFORM_MAP.md` §3; snapshot (BE-06) | **DOCUMENTED live pilot**. Deploys now `workflow_dispatch` only (push trigger removed by #286). Outside the kx-test OpenTofu state (only read as data source `clinic_distribution_id`). |
| **kx-pilot** (`pilot`) | Declared as its own stack in `infra/tofu/envs/pilot` (design). Docs disagree whether pilot shares the prod plane or is its own stack (ADR-059 vs founder decision in `infra/tofu/README.md` risk 4). | `infra/tofu/README.md` risks 4; `ENVIRONMENTS.md` §Pilot strategy | **PLAN-ONLY / not provisioned.** |
| **kx-pro / production Egypt** | Huawei Cloud Cairo on the roadmap (decision, not provisioned). AWS fallback example only. Region availability/residency unverified. | `infra/tofu/README.md`; `envs/prod`; snapshot | **PLAN-ONLY.** No production exists. |
| **Public sites** (`kiorly.com`, `business.kiorly.com` on Huawei) | `infra/tofu/envs/public-sites`: one ECS + Caddy, OBS releases, SMN alarm, CBR backup; pages say "coming soon". | `infra/tofu/envs/public-sites/README.md`, `operations.tf` | **PLAN-ONLY** ("Nothing has been created"). |
| **Migration Hub** | Separate repo `mshall/kiorly-migration-hub`; apps `migration-api`, `migration-web`, `browser-execution-worker`, `portable-migration-agent`, `windows-migration-agent`, `browser-extension`; packages `@kiorly/migration-*`; Hub-owned Prisma schema. | migration-hub `README.md`, `docs/architecture/ECOSYSTEM.md`, `apps/` listing; `_docs/migration-hub/FOUNDER_CREATE_REPO.md` | **Independent boundary; not deployed.** `deployment/profiles/kx-test.json` status `SCAFFOLD`, `liveCutover:false`, `liveConnectors:false`, `authzMode: fixture_tokens`. Handoff §11: migration-api STUB, browser RPA mock-only, live Nest cutover worker + six vertical adapters SCAFFOLD. |
| **Mobile clients** | Staff/Business app `kiorly-business-mobile` (Expo, `kiorly`); patient app inside `kiorex-platform/mobile` (Expo, `com.kiorex.app` per `ENVIRONMENTS.md` §11). | `_docs/environments/GITHUB_ACTIONS_KX_TEST_DEPLOY.md` ("CI only (no AWS host image)"; store/EAS out of band); sibling workflow lists; `_docs/LLM_HANDOFF.md:111` ("real devices and store readiness unverified") | **No deployed mobile surface evidenced.** CI only. Store release explicitly out of scope. |

### 1.2 kx-test deployables (containers on the shared EC2 host)

Source: `infra/tofu/deploy/compose/docker-compose.yml` + `test/docker-compose.override.yml` (OBSERVED-CONFIG); memory limits are from the test override. Internal container names only — no host secrets.

| Service (compose) | Image | Role / port | Test mem limit | Notes / evidence |
|---|---|---|---|---|
| `caddy` | `caddy:2-alpine` | Edge on host port 80: routes by `X-Kx-Service`, adds/validates origin secret, sets `X-Forwarded-*`; health `/__health` | 128m | Only published port on the host. Compose comment: base file identical in every env; per-env differences in override. |
| `platform-api` | `${KX_REGISTRY}/platform:${PLATFORM_TAG}` | Marketplace/platform API, `:4000`, `JOBS_ENABLED=false`, `PRISMA_MIGRATE_ON_BOOT=true`, `TRUSTED_PROXY_HOPS=1` | 640m | Same image as platform-jobs. `/srv/kx/vault` local file vault (`STORAGE_MODE=local`). |
| `platform-jobs` | same platform image | Background jobs, `:4001`, `JOBS_ENABLED=true`, fixed `container_name: kx-<env>-platform-jobs`, `deploy.replicas: 1`, `depends_on: platform-api healthy` | 512m | "JOBS: exactly ONE instance, ever" — in-process `setInterval` timers wrapped by `installJobScheduler()` (`kiorex-platform/apps/api/src/main.ts:17`), gated by `JOBS_ENABLED`. |
| `postgres` | `postgres:16-alpine`, profile `localdb` | Host-mode DB, `/srv/kx/pgdata`, `max_connections=120`, healthcheck | 640m | No published port; one container hosting **per-product databases/roles** (see §1.5). |
| `passport` | `${KX_REGISTRY}/passport:${PASSPORT_TAG}` | Passport / dev IdP (`NODE_ENV: development` deliberately), `:4400` | 384m | `depends_on: otp-guard: service_completed_successfully`. Compose comment: dev IdP refuses production by design. |
| `otp-guard` | `caddy:2-alpine` (one-shot, `restart: "no"`) | Deploy guard: refuses pilot/prod release if Passport would log OTPs (mock messaging); test only prints notice | 16m | `kx-guard-otp.sh`; hard dependency of `passport`. |
| `pharmacy-api` | `pharmacy-api` | Pharmacy API `:3100`, `AUTH_MODE=oidc` default, `TRUSTED_PROXY_HOPS=1` | 384m | Own DB/role, own migrations on boot. |
| `lab-api` | `lab-api` | Lab API `:3200`, `AUTH_MODE=oidc` default | 384m | Own DB/role. |
| `radiology-api` + `radiology-web` | `radiology-api`, `radiology-web` | Profile `radiology`: API `:4600`, `RM_MODE=production`; web = non-root nginx serving `/app/` and proxying to API | 320m / 48m | Enabled when image tags present **and** product in `KX_PRODUCTS` (`cloud-init:18` sets it from `databases`; tfvars includes radiology). |
| `dental-api` + `dental-web` | `dental-api`, `dental-web` | Profile `dental`: API `:4700`, `KD_MODE=production`; web proxy | 256m / 48m | Same enablement rule; tfvars includes dental. |
| `orthanc` | pinned official `orthancteam/orthanc` mirrored in registry | Profile `pacs`: managed DICOM archive, index in host Postgres DB `orthanc`, image objects in private KMS-encrypted imaging bucket | 512m | **Dormant** — tfvars comment: "The Orthanc image archive stays off"; release must carry `ORTHANC_TAG` and `orthanc` in `KX_PRODUCTS`. |

**Static edge surfaces (S3 buckets + CloudFront, declared in deploy workflows)** — OBSERVED-CONFIG in the read-only sibling workflows:

| Site | Bucket | Distribution id | Source repo/workflow |
|---|---|---|---|
| Patient web (marketplace, `test.kiorex.com`) | `kx-test-site-kiorex-marketplace-990597228737` | `E2LL663XIANQEF` | `kiorex-platform/.github/workflows/deploy-kx-test.yml` |
| Patient web same build (`test.kiorly.com`, "PATIENT site") | `kx-test-site-kiorly-marketing-990597228737` | `E15BCBE1TTZP1L` | same workflow (`APEX_BUCKET`/`APEX_DISTRIBUTION_ID`) |
| Ops console legacy host (`kiorex.admin`) | `kx-test-site-kiorex-admin-990597228737` | `E3QZ8P1W9X4CC` | same workflow |
| Ops console canonical (`kiorly.admin`) | `kx-test-site-kiorly-admin-990597228737` | `EQGFK1VR1MHT5` | same workflow; tfvars comment: canonical admin origin, one Control Center build with `/global` `/marketplace` `/business` entry routes |
| Kiorly Home (`app.test.kiorly.com`) | `kx-test-site-kiorly-app-990597228737` | `E1OVD4ZLIWAK4P` | `kiorex-account/.github/workflows/deploy-kx-test.yml` |
| Business site (`business.test.kiorly.com`) | `kx-test-site-kiorly-business-990597228737` | `E2MKVCAQWG9NSM` | same workflow (Landing V3, `with_api=false` in tfvars) |
| Pharmacy web (`pharmacies.test.kiorly.com`) | `kx-test-site-kiorly-pharmacies-990597228737` | `E3G9V72X5CEJC2` | `kiorly-pharmacy/.github/workflows/deploy-kx-test.yml` |
| Lab web (`labs.test.kiorly.com`) | `kx-test-site-kiorly-labs-990597228737` | `E2L76Q76R1IOYS` | `kiorly-lab/.github/workflows/deploy-kx-test.yml` |
| Radiology / Dental webs | **host containers**, not S3 (tfvars comment: "Type api: the web container serves /app/ and proxies its own API") | — | compose profiles above |

Plus the OpenTofu stack's own CDN/edge modules (`modules/cdn_api_edge`, `modules/static_site`, `modules/admin_alias_redirect`) declared in `infra/tofu/modules/stack/main.tf` (module list lines 89–515): API edge distributions for the API hosts, static-site buckets/distributions and admin alias redirects generated from the registry. **Exact live count of distributions/buckets is UNKNOWN without reading AWS.**

**API hosts (test, from `envs/test/terraform.tfvars` services map):** `kiorex.api` (`api.test.kiorex.com`, alias `kiorly.api`), `kiorex.webhooks`, `kiorex.passport`, `kiorex.marketplace`, `kiorex.admin` (legacy), `kiorly.pharmacies`, `kiorly.labs`, `kiorly.marketing`, `kiorly.business`, `kiorly.admin`, `kiorly.app`, `kiorly.radiology`, `kiorly.dental`. Registry print lists `nurse.test.kiorly.com` as an alias of `kiorly.clinics`. The registry's own `status` column lags (C6).

**Other AWS resources declared in kx-test (`envs/test/terraform.tfvars`, `modules/stack/main.tf`):** ECS? no — **EC2 host** (`compute_host`), EBS root+data volumes, Elastic IP, ECR repositories (`images = platform, passport, pharmacy-api, lab-api, radiology-api, radiology-web, dental-api, dental-web`), Secrets Manager secrets, Route 53 child zones, ACM certificates, CloudFront distributions, S3 site buckets/backup bucket/deploy bucket, SSM documents (`kx-test-deploy`, release via SSM Run Command), CloudWatch alarms (monitoring), budget (conditional), GitHub OIDC role (references existing provider, `create_github_oidc_provider=false`), `clinic_link` (second CloudFront distribution in front of live Clinic + NAT instance), `payment_alarms` (separate targeted module), optional `erx_signing_kms` (OFF unless enabled) and `imaging_archive` (OFF in test). **SQS/SNS data topics: none in the app design** (SNS only for alarm e-mail).

**Deploy/release path (DOCUMENTED):** GitHub Actions is the only verified runner. Product `Deploy to kx-test` builds arm64 image on `ubuntu-24.04-arm`, pushes ECR, syncs static to S3+invalidates CloudFront, then calls reusable `mshall/kiorex-workspace/.github/workflows/kx-test-release.yml` → `gha-kx-test-release.sh` (S3 lock → disk guard → `deploy.sh test --tag …` → SSM → `docker compose up -d --wait` → smoke). OIDC role `arn:aws:iam::990597228737:role/GitHubAction-AssumeRole` (AdministratorAccess accepted for kx-test only per `ENVIRONMENTS.md` §7; must be replaced before pilot). Evidence: `_docs/environments/GITHUB_ACTIONS_KX_TEST_DEPLOY.md`, `.github/workflows/kx-test-release.yml`, `infra/tofu/docs/RUNBOOK.md` §§5–6. The 7 Dec disk-full incident (root ~29G; unused ECR images; SSM prune ~15.6 GB) and the preflight disk guard are documented in `GITHUB_ACTIONS_KX_TEST_DEPLOY.md` §Disk guard.

### 1.3 Live Clinic deployables (read-only Clinic repo)

Source: `.github/workflows/deploy-aws.yml`, `infra/src/kiorly-clinics-management-stack.ts`, `infra/config/kx-test.json` (OBSERVED-CONFIG), `_docs/environments/ENVIRONMENTS.md`, `_docs/environments/KX_TEST_COST_RIGHTSIZING_PLAN.md` (DOCUMENTED facts).

| Component | Evidence |
|---|---|
| **App Runner API service** `kiorly-api-<suffix>` (eu-central-1) | `infra/src/kiorly-clinics-management-stack.ts`: `CfnService`; image from ECR; `autoDeploymentsEnabled:false`; observability disabled; autoscaling config `minSize:1`, `maxSize:25`, `maxConcurrency:100` (lines ~362-395). Tech domain `qdmz9f29cb.eu-central-1.awsapprunner.com` recorded in `envs/test/terraform.tfvars`. Deployed by `deploy-aws.yml` (`workflow_dispatch` only; scopes auto/web/api/full). |
| **RDS PostgreSQL 16** `db.t4g.micro` | `DatabaseInstance` private-isolated subnets, `storageEncrypted:true`, `allocatedStorage:20`, `maxAllocatedStorage:100`, `publiclyAccessible:false`, `backupRetention:35 days`, `deleteAutomatedBackups:false`, `removalPolicy:SNAPSHOT`, `deletionProtection:true`, `cloudwatchLogsExports:["postgresql"]`; `multiAz:true` in template but line 185 comment says live instance was switched single-AZ out of band (see conflict C4). |
| **VPC + endpoints** | `natGateways: 0` in the stack; S3 gateway endpoint; **3 interface endpoints**: Secrets Manager, KMS, STS (rightsizing plan: about USD 44/month modelled). NAT instance (t4g.nano + EIP + recovery alarms) comes from workspace `modules/clinic_link`, not the Clinic stack (`COSTS.md` says about 8.6 USD/month modelled). |
| **NAT instance (egress)** | `infra/tofu/modules/clinic_link`; `clinic_egress_instance_enabled = true`, `clinic_egress_route_via = "instance"`, gateway disabled (`envs/test/terraform.tfvars`). One instance — no managed multi-AZ failover (`COSTS.md`). |
| **S3** | `WebBucket` (SPA static, S3-managed encryption, versioning/lifecycle per comment), `ApiUploadsBucket` (tenant uploads, S3-managed encryption), plus buckets referenced by workflows for backup (`infra/lambda/db-backup`). |
| **CloudFront** | Legacy distribution `E1DE0H2K3M17YL` in front of the App Runner + S3 (SPA function); plus a second distribution via workspace `clinic_link` for `clinics.test.kiorly.com` ("second distribution in front of the LIVE Clinic", `envs/test/clinic_link.tf` comment). |
| **Lambda functions** | `DbSeedFn` (post-deploy idempotent Prisma seed, VPC/RDS + endpoints), `AppRunnerOriginHostParser` / `AppRunnerOriginHostProvider` custom resource, `db-backup` Lambda (`infra/lambda/db-backup/index.mjs`: pg_dump → S3 → SES mail), demo-seed lambda (`infra/lambda/demo-seed/`). |
| **Backup Lambda / pre-deploy backup** | `deploy-aws.yml` header: post-deploy seed invokes DbSeedFn, smoke `cicd-post-deploy-smoke.sh`; `infra/lambda/db-backup` is the pre-deploy snapshot path. `_docs/LLM_HANDOFF.md` evidence: "Pre-deploy snapshot, recorded rollback image" rules for live Clinic deploys. |
| **Deploy triggers** | `deploy-aws.yml` = `workflow_dispatch` only (push trigger removed by #286; BE-06). Also `deploy-aws-kiorex.yml` manual, `deploy.yml`, `release.yml`, `drift.yml`, `infra-plan.yml`, `ci-test.yml`/`ci-test-reusable.yml`, `security-scan.yml`, `pr-synth-build.yml` exist in the Clinic repo workflow list. |
| **Config / secrets wiring** | `infra/config/kx-test.json` (generated from registry, no secret values): env URLs + `secrets` map referencing secret **names** `/kx/test/clinic` keys (OIDC client secret, outbox webhook secret, marketplace client key/secret, patient reg link keys). Stack also creates `JwtSecret` and references `openAiSecret` by name. |

### 1.4 Data stores (databases, object storage)

| Store | Engine / location | Purpose / owner (evidenced) | Evidence |
|---|---|---|---|
| kx-test host PostgreSQL | `postgres:16-alpine` container on host, `/srv/kx/pgdata` on encrypted data volume, private compose network | Databases listed in `databases = [platform, passport, pharmacy, lab, radiology, dental]`; one role per product owns only its DB, `PUBLIC` revoked (`kx-pg-reconcile.sh`); `orthanc` DB only if PACS enabled (dormant); platform DB holds Pay ledger etc. | `envs/test/terraform.tfvars`, compose, README hygiene table, `RUNBOOK` §4 |
| Live Clinic PostgreSQL | RDS PostgreSQL 16 `db.t4g.micro`, private isolated subnets, encrypted, 20→100 GB | Clinic system of record (`clinic` DB; 328 tables / 266 migrations in 12 Dec local restore drill, `E_INTEGRITY_AND_RELIABILITY.md` §5) | Clinic stack; `E_INTEGRITY_AND_RELIABILITY.md` §5 |
| Object storage — site buckets (8) | S3 (static site + API uploads) | Static webs listed §1.2; Clinic `WebBucket`, `ApiUploadsBucket` | workflows, tfvars, Clinic stack |
| Object storage — backups | S3 backup bucket (`s3://<backup bucket>/dumps/<env>/<db>/<date>.sql.gz`), versioned + encrypted per README | DR dumps, retention 30 d test / 60 d pilot (`backup_retention_days`), `BackupOk` alarm | `RUNBOOK` §7, tfvars `database{}`, README hygiene |
| Object storage — deploy/release | S3 deploy bucket `kx-test-deploy-990597228737` | Release bundles + `releases/current`, `releases/previous` rollback artefacts, S3 lock for release serialisation | `kx-test-release.yml` env, `GITHUB_ACTIONS_KX_TEST_DEPLOY.md` |
| Object storage — imaging archive | private KMS-encrypted imaging bucket via `modules/imaging_archive` (declared) | Orthanc image objects if PACS enabled | compose `orthanc` comment; stack module (conditional) |
| Local file vault | `/srv/kx/vault` on data volume (`STORAGE_MODE=local`) | Platform file vault | compose comment; README risk 11 (managed DB mode loses snapshot of vault) |
| Migration Hub DB | `MH_DATABASE_URL`, Hub-owned Prisma schema | Hub data | migration-hub README; profile says `database.required:false` for kx-test |
| Caches | none dedicated found | see §1.6 | — |

### 1.5 Databases and ownership (per-product separation)

- **One Postgres server, separate DB + role per product** on kx-test (design: "Separate database and role per product", `infra/tofu/README.md`; `databases` list in tfvars). So a product cannot read another's DB by credential; cross-product integration is over HTTP/webhooks (`_docs/LLM_HANDOFF.md` §3: "Products never share a database or import each other's source; they integrate over versioned contracts, HMAC-signed REST and outbox webhooks").
- Pay ledger is inside the platform DB (append-only migration `20270506091500_pay_ledger_append_only`, `PAY_ARCHITECTURE.md` §3).
- State ownership per entity is documented in `_docs/depth-master/E_INTEGRITY_AND_RELIABILITY.md` §1: appointment = Clinic (marketplace holds a projection); prescription = issuing Clinic (digital-trust ledger) + each pharmacy's dispensing record; result = lab; payment = provider authoritative, Kiorly Pay canonical state, product row a reflection; consent = owning product + mirrored consent registry (mock). Order transitions and membership ownership: not extracted as tables — **UNOWNED/UNVERIFIED**.

### 1.6 Caches

- **No dedicated cache deployable** (no Redis/Memcached in compose; no broker in design).
- Evidence for the intended design: `_docs/growth/GROWTH_ARCHITECTURE_DECISIONS.md` D1: "**No new microservice, no Redis, no Kafka.** … Queues are the existing Postgres outbox. Rate limiting stays on the shared Postgres limiter." (ADR-041).
- CDN caching exists for static sites (CloudFront); API responses are not evidenced as cached at CDN.
- Application-level in-memory caches (feature-flag snapshots etc.) exist in product code but were not inventoried; **any shared cache state is UNKNOWN**.
- Consequence for S20-R018: inventory entry is "none dedicated; CDN static cache only; application caches not inventoried → UNKNOWN".

### 1.7 Queues, events, jobs (no external broker observed)

| Mechanism | Evidence |
|---|---|
| **Transactional outbox / inbox in Postgres** | `platform/engines` outbox-runner / inbox-runner, tests `platform/test/outbox-runner.test.ts`, `platform/test/event-inbox.test.ts`; `E_INTEGRITY_AND_RELIABILITY.md` §2 (3,000-event fault-injection FIXTURE_TESTED; NO-GO for production verdict). Outbox is **copied in four repos** (G-02), shared inbox in `@kiorex/engines` (`LLM_HANDOFF.md` §4). |
| **In-process timer jobs** | `platform-jobs` container (`JOBS_ENABLED=true`, single replica) running `installJobScheduler()` around product `setInterval` timers (`kiorex-platform/apps/api/src/main.ts:17`, `common/job-scheduler`). Products have their own schedulers (e.g. Clinic `commission-charge.scheduler.ts`, `slot-hold-expiry.scheduler.ts`, `telehealth.scheduler.ts`; Pharmacy `jobs.module.ts`; Lab `outbox.dispatcher.ts`; Pay orchestrator unknown-outcome job). |
| **Outbox webhooks / HMAC REST** | Marketplace consumer `/webhooks` route (`webhooks.service.ts`), Clinic outbox → `KIORLY_OUTBOX_WEBHOOK_URL` → `webhooks.test.kiorex.com/api/v1/webhooks/kiorly`; contracts events index in `kiorex-contracts/events`; 17 registered events with no emission site / discrepancies recorded (`event-producer-registry.json`, `event-discrepancies.json`). |
| **Pay webhook inbox + DLQ + replay** | `pay/pay-webhook-inbox.service.ts` flag `KX_PAY_WEBHOOK_INBOX`; pay architecture §3 ("Webhook inbox, DLQ, replay") — FIXTURE_TESTED, flags off / Gate D open. |
| **Comms** | Only Kiorex MessagingHub talks to SMS/WhatsApp/e-mail/push (ADR-101 rule 10); products keep durable `comms_outbox` and call hub via `commsClient`. |
| **Queues/topics external** | None found in compose/config/docs (no SQS/Kafka/Rabbit/Redis). SNS exists for alarms e-mail (payment alerts topic has **0 subscribers**, `PAY_FINAL_STATUS_REPORT.md`). |
| **Scheduler / queued prompts** | Snapshot: "GitHub Actions is the only verified runner; no scheduler exists for queued prompts (registration ≠ running)". |

### 1.8 Secrets (names/locations only; no values)

| Location | What is stored (names only) | Evidence |
|---|---|---|
| AWS Secrets Manager, prefix `/kx/test/` | Product bags: `platform`, `passport`, `pharmacy`, `lab` (+ `radiology`, `dental` per tfvars/compose env files), `postgres`, `edge`; optional `orthanc`; Clinic `/kx/test/clinic` keys. Host renders `/opt/kx/env/*.env`; DB passwords generated on host (`kx-init-secrets.sh`); founder sets product bags via CLI. | `RUNBOOK.md` §4, `DEPLOY_LOG.md` (27 Nov steps), `envs/test/terraform.tfvars`, `infra/config/kx-test.json`, compose `env_file` list |
| OpenTofu state | `edge` origin secret (documented exception: CDN config needs the value; state encrypted/restricted); a routing guard, not a data credential; rotation RUNBOOK §10 | `infra/tofu/README.md` risk 1 |
| Live Clinic secrets | RDS generated secret (`rds.Credentials.fromGeneratedSecret("clinicapp")`), `JwtSecret`, OpenAI API key reference (by name), wiring secrets referenced by name+key from `infra/config/kx-test.json`; App Runner injects by ARN/field. | Clinic stack lines ~151–166, 343–356, 408–427; `infra/config/kx-test.json` |
| Convention | Docs convention `/{product}/{env}/{purpose}` (`ENVIRONMENTS.md` §6/§8.5); actual deployed names observed are `/kx/<env>/<bag>` (`RUNBOOK` §4, `DEPLOY_LOG`). Both are recorded; naming is owned by founder (live rename decisions). | `ENVIRONMENTS.md`, `RUNBOOK.md`, `DEPLOY_LOG.md` |
| Other | GitHub OIDC secret `AWS_DEPLOY_ROLE_ARN` = `arn:aws:iam::990597228737:role/GitHubAction-AssumeRole` (not a secret value itself); GitHub Environment variables `AWS_ROLE_ARN`, `AWS_REGION`, `KX_REGISTRY`, `DEPLOY_BUCKET`, `SSM_DOCUMENT`, secret `INFRA_REPO_TOKEN` planned per RUNBOOK §11; `WORKSPACE_READ_TOKEN` for architecture workflow. Payment secrets module (`modules/payment_secrets`) exists (plan/unverified). | workflow env, `GITHUB_ACTIONS_KX_TEST_DEPLOY.md`, RUNBOOK §11 |
| Payment/app keys | Pay uses `secretStore` engine over env/store; real mode refused for pilot/prod when no store bound (`PAY_SCENARIO_J_EVIDENCE.md`); PSP secrets per `PAY_SECRET_ROTATION_RUNBOOK.md` (no value here). | pay docs |

### 1.9 Backups, restore, rollback (evidence + what is not known)

| Item | Evidence | State |
|---|---|---|
| kx-test DB dumps | Daily `kx-backup.service` 01:30 UTC: `pg_dump` every DB → `s3://<backup bucket>/dumps/<env>/<db>/<date>.sql.gz`; `BackupOk` alarm if a day missed; dumps expire after `backup_retention_days` (30 test / 60 pilot) | OBSERVED-CONFIG (`RUNBOOK` §7, tfvars) |
| kx-test volume snapshots | Daily 02:15 UTC snapshot policy of the data volume; retention 7 days test / 14 pilot | OBSERVED-CONFIG (RUNBOOK §7, tfvars) |
| Restore drill | `deploy/host/kx-restore-drill.md` (quarterly, throw-away DB); README risk 9: "Backups are untested until the restore drill is done". `kxtest-restore-drill-2026-12-03.txt`, `rollback-drill.txt`, `product-restore-drills.txt` in `platform/ops/results/`. 12 Dec local drill: 6/6 products restored identical from dumps (local, 200k rows) — but "**backup configuration and restore capability of the live Clinic and of kx-test … not verified**" and no approved RPO/RTO. | DOCUMENTED partial; hosted restore drill **not evidenced** (`OPS_EVIDENCE.md` §10: "No restore was run"; workflow missing) |
| Pay DR drill | 4 Dec kx-test synthetic volume-snapshot drill: restore usable DB in 37 s, RPO about 24 h as configured (15-min payment target not met) — "RPO and RTO are not approved (D26)" | DOCUMENTED (human-run); `PAY_FINAL_STATUS_REPORT.md` line 43, `PAY_DR_DRILL_2026-12-04.md` |
| Live Clinic RDS backups | 35-day automated backups, deletion protection ON, removal policy SNAPSHOT, encrypted; pre-deploy backup Lambda → S3 + SES mail | OBSERVED-CONFIG (Clinic stack); restore never evidenced (`OPS_EVIDENCE.md` §10) |
| App release rollback | `deploy.sh test --rollback` promotes `releases/previous` → `releases/current` (images still in ECR); migrations are **not reversed** (restore from dump for bad migration) | OBSERVED-CONFIG (`RUNBOOK` §5, README risk 12, `GITHUB_ACTIONS_KX_TEST_DEPLOY.md`) |
| Clinic app rollback | Keep previous image/rollback record; App Runner keeps previous revision; DB migrations forward only | DOCUMENTED (`ENVIRONMENTS.md` §7, handoff rules) |
| Backup cost source | None. No backup cost line in any invoice-backed source. | UNKNOWN (§5) |

### 1.10 Repositories, shared packages, and ownership

Recorded heads are from `CLOSURE32_STATE_SNAPSHOT_2026-12-17.md` ("via git/gh on 2026-12-17 ~04:00Z") — **not re-verified here**.

| Repo | Role | Snapshot head | Deployable? |
|---|---|---|---|
| `kiorly-workspace` (this repo) | docs, platform governance/engines, e2e, infra/tofu, workflows | `ae7d0b8b` | Tools/IaC only; reusable release workflow. No app runtime. |
| `clinics-management` (kiorly-clinic) | Clinic + Nurse API/web; live pilot | `8d5c2d2c` | Yes — CDK stack (App Runner/RDS/S3/CF). Also `kiorex` branch deploys live per PLATFORM_MAP. |
| `kiorex-platform` (kiorly-marketplace) | marketplace API, patient web, ops console, widget, public site, mobile app; Pay orchestration/ledger in its API | `d5869d93` | Yes — `platform-api`+`platform-jobs` images, static sites. |
| `kiorex-account` | Passport + Kiorly Home + Business site + dev IdP | `cc69e38` | Yes — `passport` image, Home & business static. |
| `kiorly-pharmacy` | Pharmacy API/web | `3698d4f` | Yes — `pharmacy-api` image + static web. |
| `kiorly-lab` | Lab API/web | `65e2c67` | Yes — `lab-api` image + static web. |
| `kiorly-radiology` | Radiology API/web; KVF (`packages/vertical-framework`), Orthanc image | `93c5d95` | Yes — `radiology-api`/`radiology-web` images (profile `radiology`), optional `orthanc`. |
| `kiorly-dental` | Dental API/web (own repo since ADR-107) | `bee6a68` | Yes — `dental-api`/`dental-web` images (profile `dental`). |
| `kiorex-contracts` | events/OpenAPI/flags catalogue, `@kiorly/contracts` (vendored tarballs) | `6217418` | No runtime; package only. |
| `kiorex-erx-core` | `@kiorly/erx-core` prescription lifecycle/machines | `ec91496` | Package only. |
| `kiorex-patient-identity` | `@kiorly/patient-identity` (EMPI engine) | `58615f2` | Package only. |
| `kiorex-pay-contract` | `@kiorly/pay-contract` PSP-neutral ports/state machines/SDK/testkit | not in snapshot table; sibling head `050dca2` | Package only; pay flags off. |
| `kiorex-health-twin` | Health Twin engine/library | not in snapshot table; sibling head `d2cbd2f` | Package only (flags off per handoff). |
| `kiorly` (`kiorly-business-mobile`) | staff/Business mobile app | `8269fb3` | No AWS host image (CI only). |
| `kiorly-migration-hub` | independent Migration Hub service | separate repo (README/handoff; local checkout head `506cd46` on a wave branch) | Apps exist, profiles SCAFFOLD; **not deployed**. |
| Workspace packages `kiorex-engines/`, `kiorly-commerce-kernel/` | built tarballs of `platform/engines` (`@kiorex/engines`) and commerce kernel | n/a | Libraries, no runtime. |

Ownership per engine: `platform/traceability/engine-registry.json` is the declared single source of ownership (E01–E50) per `LLM_HANDOFF.md` §4; 50 logical engines, none marked complete in Phase 0. Note the manifest rows' `owner` field is the programme placeholder `lead`; real accountable owners are **UNKNOWN** for most rows.

### 1.11 Shared capabilities, contracts boundary (logical, no runtime hop)

- **Three-layer logical model (ADR-074, Proposed):** (1) Vertical domain engines (Clinic, Pharmacy, Lab, Radiology; Dental added later per ADR-107); (2) **KVF** (`kiorly-radiology/packages/vertical-framework`: manifests, capabilities, ports — libraries, no service, no runtime hop); (3) shared platform engines, one authoritative implementation per capability. Dependency direction enforced partly by fitness tests (radiology/dental today; extending to Clinic/Lab/Pharmacy/Kiorex is backlog A-P0-3).
- **Shared packages:** `@kiorex/engines` (pure, dependency-free; built from `platform/engines`; vendored tarballs; ADR-099 Accepted 1 Dec 2026), `@kiorly/contracts` (events/flags/OpenAPI/HMAC helpers), `@kiorly/pay-contract`, `@kiorly/erx-core`, `@kiorly/patient-identity`, health twin. `platform/README.md`: reference engines are "BUILT and TESTED, NOT ADOPTED" in general; Phase 0 found 21/50 test-backed.
- **Pay boundary:** products call a unified product payment API (HMAC, Idempotency-Key); products never call a PSP directly; Pay core in `kiorex-platform/apps/api/src/pay` behind flags; money flows only through `@kiorly/pay-contract` state machines. **No PSP was ever called; Gate D open; no real charges.** All pay flags off (`clinic.kiorly_pay_gateway`, `pharmacy.kiorly_pay`, `radiology.kiorly_pay`, `dental.kiorly_pay`, `KX_PAY_ORCHESTRATION`, `KX_PAY_WEBHOOK_INBOX` etc. per PAY_ARCHITECTURE).
- **Messaging boundary:** single Kiorex MessagingHub (ADR-101) — products keep `comms_outbox`, call hub via `commsClient`; provider modes mock by default.
- **Architecture governance:** `.github/workflows/architecture.yml` runs `platform` registry/fitness/conformance/traceability tests plus KPI baseline against fresh clones of product repos (static analysis; needs `WORKSPACE_READ_TOKEN`). `platform/README.md`: `cd platform && npm test` fails on cross-product imports, cross-product DB access, `@aws-sdk` outside adapters, tax-authority code, clinical AI default-on, manifest drift, duplicate ADR numbers. Known violations are enumerated in ADR-096 gaps; a new one fails.

### 1.12 Reference architecture at runtime (what is actually wired today)

```mermaid
flowchart LR
  subgraph Entry["Entry surfaces (today)"]
    PW["Patient web<br/>test.kiorex.com / test.kiorly.com<br/>S3 + CloudFront"]
    HOME["Kiorly Home<br/>app.test.kiorly.com"]
    BIZ["Business site<br/>business.test.kiorly.com"]
    PRODWEB["Product webs<br/>pharmacies / labs / radiology / dental"]
    ADMIN["Ops / Control Center<br/>admin.test.kiorly.com + legacy kiorex.admin"]
    CLWEB["Clinic web<br/>clinics.test.kiorly.com"]
    MOB["Mobile clients<br/>staff expo + patient expo<br/>CI only, not deployed"]
  end

  subgraph Edge["AWS account 990597228737 eu-central-1"]
    CF["CloudFront distributions<br/>TLS, origin secret header"]
    subgraph Host["kx-test EC2 t4g.medium (single host)"]
      CADDY["caddy :80<br/>routes by X-Kx-Service"]
      PAPI["platform-api :4000"]
      PJ["platform-jobs :4001<br/>single replica, timers"]
      PASS["passport (dev IdP) :4400"]
      PHARM["pharmacy-api :3100"]
      LAB["lab-api :3200"]
      RAD["radiology-api/web :4600"]
      DEN["dental-api/web :4700"]
      PG[("PostgreSQL 16 container<br/>platform, passport, pharmacy, lab, radiology, dental")]
      VAULT[("local vault /srv/kx/vault")]
    end
    ECR["ECR kx-test/*"]
    SM["Secrets Manager /kx/test/*"]
    S3["S3 site buckets + backups + deploy"]
  end

  subgraph Clinic["Live Clinic pilot stack (CDK, same account)"]
    CF2["CloudFront E1DE0H2K3M17YL + clinic_link distribution"]
    AR["App Runner kiorly-api-*<br/>min 1 max 25"]
    RDS[("RDS PostgreSQL 16<br/>db.t4g.micro, private")]
    CLS3["S3 web + api uploads"]
    LAM["Lambdas: seed, backup, origin-host"]
    NAT["NAT instance (t4g.nano)<br/>egress"]
  end

  PW --> CF
  HOME --> CF
  BIZ --> CF
  PRODWEB --> CF
  ADMIN --> CF
  CF -->|api, web, admin| CADDY
  CADDY --> PAPI
  CADDY --> PASS
  CADDY --> PHARM
  CADDY --> LAB
  CADDY --> RAD
  CADDY --> DEN
  PAPI --> PG
  PASS --> PG
  PHARM --> PG
  LAB --> PG
  RAD --> PG
  DEN --> PG
  PAPI --> VAULT
  PJ --> PG
  PJ -->|HMAC webhooks| CADDY
  PAPI -.->|HMAC vertical v1, hypothesis: live usage unverified| AR
  CLWEB --> CF2
  CF2 -->|api paths| AR
  CF2 --> CLS3
  AR --> RDS
  AR --> NAT
  LAM --> RDS
```

### 1.13 What is UNKNOWN after this pass (explicit)

- Live AWS inventory (actual running container image tags, host id, instance type, volumes, distribution list, alarm state, budget value, live secrets names). Everything above is config/docs, not an API read.
- Live RDS Multi-AZ state for the Clinic (C4 conflict).
- Whether the budget / monitoring alarms module is applied and whether `EnvTag` cost allocation is activated (C3).
- Actual cost / invoice for any resource or environment (§5).
- Whether any in-memory cache holds authoritative or tenant-scoped state.
- Actual call counts/latency for any cross-product call path (no trace/metric source read).
- Real on-call rota / named accountable owner per item (only role names and the programme placeholder `lead` exist).
- Migration Hub runtime state (nothing deployed; Hub code not in the assigned sibling snapshot — a read-only local checkout was used only for README/profile facts).
- Exact event/contract counts (C7); deployed mobile builds; production/Huawei anything.
- The number of CloudFront distributions and S3 buckets actually present (declared modules vs applied).

---

## 2. Current architecture: entry surfaces → shared APIs → domains → persistence (S20-R003..R014 evidence)

| Layer | What the evidence shows | Evidence / gaps |
|---|---|---|
| **Marketplace entry** | Patient web (S3+CF) at `test.kiorex.com` and `test.kiorly.com` from the same `kiorex-platform` build; patient mobile app source in `kiorex-platform/mobile`; widget `book.test.kiorex.com` planned (no deployed widget evidence). | `kiorex-platform/.github/workflows/deploy-kx-test.yml`; tfvars comment; `ENVIRONMENTS.md` §11. No mobile deployment. |
| **Business entry** | Product webs: Clinic (`clinics.test.kiorly.com` via Clinic App Runner behind CF), Pharmacy/Lab (S3+CF), Radiology/Dental (host containers), Business site (`business.test.kiorly.com` static), Kiorly Home (`app.test.kiorly.com`). | workflows above; tfvars services map |
| **Mobile entry** | Staff/Business app `kiorly` (Expo) and patient app (`kiorex-platform/mobile`, Expo, `com.kiorex.app`). CI only; no store build evidenced; universal-link host is a known pre-store gap (`ENVIRONMENTS.md` §11, §8 C8). | `GITHUB_ACTIONS_KX_TEST_DEPLOY.md` §Live surfaces; handoff §7 |
| **Admin entry** | One Control Center ops build deployed to canonical `admin.test.kiorly.com` (`kiorly.admin`) and legacy `kiorex.admin` (302 to canonical entry routes); three workspace entry routes `/global`, `/marketplace`, `/business`. | tfvars services map comments; `deploy-kx-test.yml` ops sync. Authz for admin APIs not audited here (S16/S22/S18). |
| **Shared APIs layer** | `api.test.kiorex.com` (`kiorex.api`, alias `kiorly.api`) + `webhooks.test.kiorex.com` go through CloudFront → Caddy → `platform-api`; product APIs each keep `/api/v1` (pharmacy, lab, radiology, dental) and are routed by host; a planned `api.<env>.kiorex.com` gateway with path prefix rewriting (`/clinics`, `/pharmacies`, `/labs`) is marked `planned` in `ENVIRONMENTS.md` §6/§3. | `ENVIRONMENTS.md` §6; tfvars; compose Caddyfile |
| **Identity / access** | Passport at `passport.test.kiorex.com` (dev IdP container, NODE_ENV=development; OTPs in logs on test only, guarded by otp-guard for pilot/prod). Docs say Cognito is the default production IdP; Keycloak is TEST only with cutover OFF; no production IdP chosen (gap G-IDP). Clinic also has its own staff sign-in/password path ("password email/password remains for Clinic" in DEPLOY_LOG 5 Dec). EMPI (`@kiorly/patient-identity` 0.2.0) FIXTURE_TESTED, enablement NO-GO. | compose; `PLATFORM_MAP.md` §4; `ENVIRONMENTS.md` §Pilot gaps; handoff §7; `DEPLOY_LOG.md` |
| **Business modules** | Clinic (`clinics-management` — App Runner, own RDS), Pharmacy (`pharmacy-api`), Lab (`lab-api`), Radiology (`radiology-api`), Dental (`dental-api`); Nurse = Clinic alias (`nurse.test.kiorly.com`). Each has own DB role/DB, own migrations on boot (platform-api does platform migrations; radiology/dental each "runs its own additive migrations on boot"; pharmacy/lab per compose/comments). | compose; tfvars; `E_INTEGRITY_AND_RELIABILITY.md` §5 migration counts per repo |
| **Marketplace domain** | `kiorex-platform` monolith: booking state machine (`booking-state.ts`), holds with 5-min expiry + 30s sweeper + circuit breaker per clinic (`E_INTEGRITY_AND_RELIABILITY.md` §1), verticals HTTP adapter to product APIs, growth/referrals/commissions/finance-documents modules, Pay orchestration. Clinic is the only system of record for appointments (ADR-005); marketplace holds projection. | `E_INTEGRITY_AND_RELIABILITY.md`, `verticals-http.adapter.ts`, `E_ENTITY_STATE_OWNERSHIP.md` |
| **Financial domains** | Kiorly Pay core inside `kiorex-platform` API (`src/pay`, `pay/orchestration`): intents/attempts/refunds/disputes/payouts/saved methods, control plane, routing, webhook inbox+DLQ, append-only ledger (E31), reconciliation/settlement import (E32), commissions, finance-documents (E29), subscriptions (E33, product-side SoR). Products are clients via product API; vendor wire code lives only in `@kiorly/pay-contract/psp-vendors`. Flags default off; no provider called; Gate D open. | `PAY_ARCHITECTURE.md` §§1–3 |
| **Shared capabilities** | Shared packages (§1.11), engines E01–E50 logical registry, KVF, MessagingHub, outbox/inbox engines, flags/contracts — libraries/modules rather than separately deployed services. | ADR-074, ADR-099, handoff §3–§4 |
| **Persistence / events** | 6 kx-test DBs in one Postgres container + Clinic RDS; S3 object storage; Postgres transactional outbox/inbox; in-process timer jobs; HMAC REST webhooks; no broker; no dedicated cache. | §1.4–§1.7 |
| **Regional deployment** | Single region `eu-central-1` (Frankfurt "cell"), one AWS account shared by live Clinic and kx-test. Production Egypt planned on Huawei Cairo (not provisioned); UAE/Saudi scaffolds only. No multi-region failover designed ("not needed for a first launch", `ENVIRONMENTS.md` §DNS/DR §10). DNS Route 53 child zones in kx-test account; registrar NS delegation done for `test.*` per `ENVIRONMENTS.md` cost section. | tfvars; `ENVIRONMENTS.md`; `infra/tofu/README.md`; snapshot |

---

## 3. Proposed-state architecture (S20-R002, R029–R036, R037–R045)

> **Labels:** everything in this section is **PROPOSED** unless marked OBSERVED. It is derived from §§1–2 and existing ADRs; no new service is proposed without a measurable criterion, and no number is invented.

### 3.1 Target shape (proposed): keep the modular monoliths, fix the seams

```mermaid
flowchart TB
  subgraph Clients["Channels"]
    M["Marketplace web + patient mobile"]
    B["Business webs: Clinic, Pharmacy, Lab, Radiology, Dental, Nurse"]
    S["Staff / Business mobile"]
    A["Admin / Control Center"]
  end

  subgraph Edge["Edge + regional deployment (per-market cell)"]
    CDN["CDN/WAF per cell<br/>TLS, host routing, noindex on non-prod"]
  end

  subgraph SharedAPI["Shared API layer (versioned contracts)"]
    GW["Host/path routing"]
    PASS["Passport / identity<br/>one IdP per plane"]
    HUB["MessagingHub (ADR-101)"]
  end

  subgraph Domains["Vertical domain engines (existing deployables; no new ones)"]
    CL["Clinic (App Runner + RDS)"]
    PH["Pharmacy API"]
    LB["Lab API"]
    RD["Radiology API + optional Orthanc data plane"]
    DN["Dental API"]
    MP["Marketplace / platform API + Pay orchestration modules"]
  end

  subgraph Shared["Shared capabilities (libraries, no runtime hop)"]
    ENG["@kiorex/engines, @kiorly/contracts, pay-contract, erx-core, patient-identity, health-twin, KVF"]
  end

  subgraph Data["Persistence + events"]
    PG["Per-product Postgres DB and role"]
    OB["Transactional outbox/inbox + in-process jobs (single owner per job) + DLQ recovery"]
    S3["Encrypted object storage + versioned backups"]
    BILL["Billing/cost source (read-only export -> cost table)"]
  end

  MH["Migration Hub (independent: own API/worker/audit/connectors/monitoring)"]
  PAY["Kiorly Pay boundary (PSP-neutral; products call product API only)"]

  Clients --> CDN --> GW
  GW --> CL
  GW --> PH
  GW --> LB
  GW --> RD
  GW --> DN
  GW --> MP
  GW --> PASS
  MP --> PAY
  Domains --> SHARED
  Shared --> Data
  MH -.->|versioned interfaces| Domains
  BILL -.->|allocation and unit cost| Data
```

Mermaid note: the `GW` node string above is intentionally minimal; the *evidence-backed* current diagram in §1.12 is the authoritative one. This target sketch is **proposed**, not observed.

### 3.2 Proposed decisions (why no new deployable appears)

| S20 row | Proposal | Rationale / measurement criterion |
|---|---|---|
| R029 | Keep one deployable per product + one platform API (+ one jobs container); keep shared engines as vendored libraries (no runtime hop); keep KVF as library. | ADR-074 accepted logical model; ADR-099 rejected a shared runtime service. Fewest practical deployables already holds. |
| R030 Isolation | Only candidate evidenced today: **Orthanc imaging archive** (already a separate container behind the `pacs` profile) and AI inference (not built). Extract only with a measured isolation need (e.g. PHI imaging data plane, independent scaling). No baseline measurement exists → **do not extract now**. | compose `orthanc` comments; ADR-074 extraction criteria |
| R031 Scaling | Candidates: imaging ingest, AI inference (ADR-074). kx-test sizing `t4g.medium` 4 GB with per-container `mem_limit`; no measured saturation on the hosted TEST (only local load results: API 100 VU P95 84 ms 0% failed, 1,000 on one process 31% connection errors, handbook 08). Need hosted measurement before vertical resize or splitting. | `envs/test/terraform.tfvars`, handbook 08, `platform/ops/results/api-load-*.json` |
| R032 Reliability | Current single host is an accepted SPOF for **test only** (`infra/tofu/README.md` risk 3). Proposed reliability path is the already-documented `database.mode = managed` + multi-AZ + host replacement drill (README "High availability (honest scope)"), and adding an ALB/second host only when measured RTO justifies it. No new microservice. | README HA section, RUNBOOK §8 |
| R033 Ownership | Engine ownership registry (`engine-registry.json`) exists; real accountable owner per deployable is **UNKNOWN**. Proposal: record one named owner/on-call per deployable and cost category before any extraction. | §1.10, §5 |
| R034 Migration Hub boundary | Preserve independent repo/service boundary; Hub owns its own API/worker/audit/connectors/monitoring and Prisma schema; products consume versioned interfaces; Clinic façade remains temporary. Not collapsed. | migration-hub README/ADR-211; handoff §11 |
| R035 Pay boundary | Preserve PSP-neutral `@kiorly/pay-contract` ports and one orchestration boundary; no PSP-specific logic in products/core; new PSP = adapter only. | PAY_ARCHITECTURE §§2–3 |
| R036 No blanket rewrite | Incremental only: additive schema expansions, flags default OFF, contracts additive-only, no rename of live identifiers (founder decisions). This baseline changes nothing. | standing rules/handoff §9, `PLATFORM_MAP.md` |

### 3.3 Reliability pattern: evidence vs gap (R037–R045)

| Pattern | Evidence today | Gap / status |
|---|---|---|
| R037 Versioned contracts | `kiorex-contracts` (events/OpenAPI/flags/HMAC helpers; additive-only rule); `platform/test/contracts-compat.test.ts` compares HEAD vs prior release tag; `kiorex-pay-contract` versioned ports; `platform/compat/*` tools. | Contracts exist & tested (FIXTURE_TESTED per docs); **contract boundary is HTTP/HMAC + webhooks**, no runtime service mesh. |
| R038 Compatible migrations | Standing rule: additive/expand-contract only; 12 Dec local restore drill applied 6/6 products' migrations from scratch (266/149/79/77/47/19 files) then restored identical content. | Evidence is **local synthetic**, not deployed; no "previous-version compatibility" test found for all products. |
| R039 Transactional outbox where needed | Outbox/inbox engines in `platform/engines`; tests `outbox-runner.test.ts`, `event-inbox.test.ts`; fault-injection 3,000 events FIXTURE_TESTED (0 duplicated effects etc., harness-written adapter, NO-GO verdict). | Outbox copied in **four repos** (G-02); real product inbox adapters not proven for out-of-order/missing events; failed-partner-delivery owner unnamed (`E_INTEGRITY_AND_RELIABILITY.md` §2). |
| R040 Idempotent consumers | Inbox dedupes by event id; Pay webhook inbox/DLQ/replay; idempotency keys with unique indexes; booking projection ignores stale/out-of-order sub-state events; restore drill counts idempotency keys. | Proven in fixtures/harness; not proven on deployed environment; product-specific adapters unverified. |
| R041 Bounded retries with jitter | Outbox retry budget exists (docs mention "outbox rows older than the retry budget"); Pay orchestration bounded retries; `outbound-http` helper used by verticals adapter. Exact backoff/jitter config **not verified in this pass**. | Need to read code/config for per-runner retry caps, jitter, attempt history. |
| R042 Dead-letter recovery | Pay webhook DLQ + authorised replay; outbox dead rows concept; runbook (E_INTEGRITY §4.1) says replay only through inbox. | Generic DLQ across all outbox runners not evidenced; owner for failed-delivery queue unnamed. |
| R043 Backpressure | Postgres `max_connections=120`; Postgres rate limiter (ADR-041); per-container `mem_limit`; no queue-depth limit in code evidenced; 7 Dec disk-full incident showed host capacity boundary. | **No** measured backpressure/queue-saturation test on hosted TEST; need bounded-retry + queue-limit evidence. |
| R044 Stateless replicas | API containers take config/env from rendered files; PostgreSQL is single instance; `platform-jobs` pinned single replica; App Runner Clinic can scale 1→25 (stateless assumption). Secrets rendered into `/opt/kx/env` on host (file), local vault `/srv/kx/vault` is **host-local state**. | Product APIs make no required local session state per evidence; but `platform-api` stores local vault files on the host's data volume (not shared across replicas) → statelessness limited for file-vault mode. No replica test. |
| R045 Graceful degradation | Outbox webhooks retry; unknown-state payments never failed over; product flags/models fail closed (mock by default); rate limiter in Postgres. | No synthetic dependency-outage test on hosted TEST evidenced (R046–R050 open). |

### 3.4 Resilience scenarios (R046–R050) — baseline: not executed on hosted TEST

- Evidence of *local* fault-injection (FIXTURE_TESTED): 3,000 events, 10% aborted txns, 10% receiver failures, 10% sender crashes, 8 parallel deliverers → 0 duplicated effects, 0 cross-org, 0 committed events without outbox row, 300 duplicates absorbed, 0 dead rows (`_docs/depth-master/E_INTEGRITY_AND_RELIABILITY.md` §2; `_docs/final-closure-2026-12-09/DISASTER_RECOVERY_RESULTS.json`; NO-GO verdict for production).
- Pay scenario F / xp-26: timeout is UNKNOWN and never failed over; webhook inbox/DLQ replay tested in fixtures (`PAY_FINAL_STATUS_REPORT.md`).
- **No hosted TEST run** of delayed/duplicate/saturation/outage/recovery scenarios was found in the sources read. → R046–R050 remain NOT_STARTED; next step is a synthetic, isolated TEST harness (S27 procedures) with stop thresholds and no live load.

---

## 4. Architecture risk analysis from config/docs (S20-R024..R028)

All items below are **OBSERVED-CONFIG / DOCUMENTED** facts with a **HYPOTHESIS** disposition where impact is inferred. None is a measured finding.

### 4.1 Duplicated infrastructure / duplicated capability (R024)

| ID | Observed | Evidence | Proposed disposition |
|---|---|---|---|
| D1 | **Two deployment toolchains** in one AWS account: Clinic = CDK (App Runner + RDS + S3/CF/Lambda/VPC endpoints/NAT instance); kx-test = OpenTofu EC2 host + docker compose; per-product `infra/tofu` staging stacks exist too (manual, often disabled). | Clinic stack; `infra/tofu/README.md`; `GITHUB_ACTIONS_KX_TEST_DEPLOY.md`; sibling `infra/tofu/README.md` | Keep for now (Clinic is live pilot, its stack is not managed by kx-test tofu by design). Record as known split; no blanket migration. Revisit before pilot: either Clinic moves onto the tofu-managed host/stack or tofu stops managing parallel paths. |
| D2 | **Two CloudFront distributions in front of the same live Clinic App Runner**: legacy `E1DE0H2K3M17YL` and the workspace `clinic_link` distribution for `clinics.test.kiorly.com`. | `envs/test/clinic_link.tf` comment ("second distribution in front of the LIVE Clinic"); tfvars `clinic_distribution_id`/`clinic_apprunner_domain` | Intentional transitional (legacy host kept). Disposition: retire legacy only by founder decision (hosts are founder-owned); document as duplication with zero-cost-ish CF aliasing but double cache/waf config. |
| D3 | **Eight static buckets + eight CloudFront distributions** in kx-test; the patient web build is synced to **two** buckets (`kiorex.marketplace` for `test.kiorex.com`, `kiorly.marketing` for `test.kiorly.com`) from one workflow; two ops buckets hold one Control Center build (legacy + canonical). | deploy-kx-test workflows (account/platform/pharmacy/lab); tfvars comments | Consolidation candidate: one bucket+distribution per build (with host aliases) would cut per-distribution config/alarms/invalidations; requires DNS/ACM/alias change (founder DNS step). **Model cost delta is unknown** (no price list/invoice). |
| D4 | **Duplicated outbox implementation** in four product repos (G-02) — code duplication, not infra. | `LLM_HANDOFF.md` §4 | Shared engine adoption candidate (`@kiorex/engines` inbox exists); incremental product-by-product (ADR-099 consequences). |
| D5 | **Historical payment duplication** (four payment stacks; three Paymob wire copies; contract drift) — recorded as consolidated by 3–4 Dec behind off flags via one product API + one pay-contract vendor home. | `PAY_ARCHITECTURE.md` §1, G1/G2/G7 | Already remediated in code (flags off, Gate D open). Keep single boundary (R035). |
| D6 | **Two identity paths**: Passport dev IdP container; docs state Cognito default + Keycloak TEST-only cutover off; Clinic has own login. | compose; `PLATFORM_MAP.md` §4; `ENVIRONMENTS.md` §4/§9; handoff §7 | Decision owed (G-IDP) before pilot; not a microservice duplication to "fix" in closure scope. |
| D7 | **Two alarm definitions**: `modules/monitoring_alarms` (in stack) + separate `payment_alarms` module (`envs/test/payment_alarms.tf`, applied targeted per its comment) + payment alert topic with 0 subscribers. | `modules/stack/main.tf`, `envs/test/payment_alarms.tf`, `PAY_FINAL_STATUS_REPORT.md` | Keep; but subscribe an owner to the topic and reconcile the "budget module not applied" doc conflict (C3). |
| D8 | **Two environments share one AWS account** (live Clinic + kx-test): budget is tag-scoped; IAM role `GitHubAction-AssumeRole` is shared for all repos (AdministratorAccess accepted for kx-test only). | `ENVIRONMENTS.md` §6/§7; `GITHUB_ACTIONS_KX_TEST_DEPLOY.md`; tfvars | Not duplication but shared blast radius; pilot/prod require separate production account (HB05) and least-privilege roles. |

### 4.2 Chatty synchronous calls and synchronous chains (R025, R026)

| ID | Observed chain | Evidence | Label |
|---|---|---|---|
| S1 | Browser/app → CloudFront → Caddy on the single host → product container → Postgres container. Every API call crosses the CDN origin leg (TLS terminates at CDN; HTTP to origin protected by prefix list + origin secret, "not encrypted in transit"). | `infra/tofu/README.md` risk 2, architecture diagram; compose; `ENVIRONMENTS.md` §6 | OBSERVED-CONFIG (path); **HYPOTHESIS** that latency is acceptable (Cairo→Frankfurt edge, single hop) — not measured here. |
| S2 | Marketplace API → product `/vertical/v1` over HMAC-signed HTTP (`HttpVerticalAdapter`, `VERTICALS_MODE=real`) — to Clinic (Nurse/Physio via `KIORLY_BASE_URL`) and to registered Dental/Radiology partners. Adapter comment: "**Tested against a stub server only; not verified against a live product**", and routes marked PROPOSED answer 404 until served. | `kiorex-platform/apps/api/src/verticals/verticals-http.adapter.ts` header + `call()`; `common/config.ts` `kiorlyBaseUrl` | OBSERVED-CONFIG (code exists); **HYPOTHESIS** of chatty/synchronous chain for booking/slot/hold flows (each flow may issue multiple serial HMAC calls; counts unknown). |
| S3 | Marketplace → Clinic slot hold / confirm + Clinic → marketplace signed webhook (`KIORLY_OUTBOX_WEBHOOK_URL`) + projection reconciliation (GET-by-ref). Two systems with async event + sync read/write mixed. | `E_INTEGRITY_AND_RELIABILITY.md` §1 (Hold row, appointment SoT), `infra/config/kx-test.json` (outbox webhook + `KIORLY_API_BASE_URL`) | OBSERVED-CONFIG / DOCUMENTED design; chatty risk **HYPOTHESIS** — needs tracing. |
| S4 | Product → Kiorex Pay product API → (when enabled) PSP; product never calls PSP. Product → MessagingHub (`commsClient`) for SMS/WA/email/push. Clinic commission-charge scheduler → platform API (`commission-charge.scheduler.ts`). | `PAY_ARCHITECTURE.md` §2; standing rule 10; sibling source filenames | OBSERVED-CONFIG design; no live traffic (flags off / mock). |
| S5 | Clinic ↔ platform: Clinic uses `KIORLY_API_BASE_URL` (`https://api.test.kiorex.com/api/v1`) and `KIORLY_OUTBOX_WEBHOOK_URL`; platform calls Clinic App Runner via `KIORLY_BASE_URL`. Bidirectional synchronous HTTP between two deployables in the same account/region. | `infra/config/kx-test.json`; `verticals-http.adapter.ts` | OBSERVED-CONFIG; **HYPOTHESIS** of coupling/latency chain for booking. |
| S6 | All kx-test containers share one host CPU/2 vCPU/4 GB with `mem_limit` caps; no per-service resource isolation beyond cgroup limits. | `envs/test/terraform.tfvars`, compose override | OBSERVED-CONFIG; contention **HYPOTHESIS**. |

**No measured call counts or traces exist** in the read sources (no OTel/tracing deployable in compose). R025/R026 need instrumentation (e.g. OpenTelemetry or proxy logs) before counts can be cited.

### 4.3 Single points of failure / failure domains (R027)

| ID | SPOF / failure domain | Evidence | Impact if it fails |
|---|---|---|---|
| F1 | **One EC2 host for all kx-test** (APIs, jobs, passport, Postgres, vault, Caddy) — README risk 3: "One host is a single point of failure for the application tier (recovery by replacement). Test accepts this." | `infra/tofu/README.md:163`; tfvars `host_count=1` (README: capped at 1 by a check); compose | All kx-test products, sign-in, jobs and DB unavailable until host replaced; recovery relies on data volume/snapshots; RTO not approved. |
| F2 | **Host root disk full** — 7 Dec incident: root ~29G, ECR images filled it, deploy failed mid-pull; manual SSM prune fixed; preflight guard added. | `GITHUB_ACTIONS_KX_TEST_DEPLOY.md` §Disk guard | Deploy/API failure; recurrence risk mitigated by guard (not eliminated — no disk-space alarm, README risk 5). |
| F3 | **`platform-jobs` single replica, fixed container name** ("exactly ONE instance, ever"). | compose comments; `deploy.replicas: 1` | All platform timer jobs/outbox/webhook scheduling stop if this container stops; no HA standby by design (would duplicate timers). |
| F4 | **Live Clinic NAT instance** for API egress (t4g.nano + EIP, EC2 auto-recovery only; "no managed multi-AZ failover"). | `COSTS.md` Clinic API egress paragraph; `envs/test/terraform.tfvars` | Clinic API cannot reach Passport/outbound webhooks if NAT instance fails (auto-recovery in minutes). |
| F5 | **Live Clinic RDS single-AZ** per CDK line 185 comment (out-of-band change) — if true, an AZ failure means restore-from-backup downtime. | Clinic stack lines 185–193; rightsizing plan Step A | Clinic data unavailable during AZ event; no standby. **Verify live state first.** |
| F6 | **App Runner service min 1 / RDS instance** — single managed service per service, but AWS-managed multi-AZ only if RDS Multi-AZ on. | Clinic stack lines 362–367 | App Runner is managed; RDS as F5. |
| F7 | **Single shared AWS account** `990597228737` holds live Clinic + kx-test; one GitHub OIDC role `GitHubAction-AssumeRole` (AdministratorAccess accepted for kx-test only). | `ENVIRONMENTS.md` §6/§7; `GITHUB_ACTIONS_KX_TEST_DEPLOY.md` OIDC trust | Account-level IAM/billing/quota incident affects both; a compromised kx-test role could reach live resources → must be replaced by least-privilege roles before pilot. |
| F8 | **Single region `eu-central-1`**; DNS Route 53 in same account; no multi-region failover ("not designed and not needed for a first launch"). | `ENVIRONMENTS.md` §DNS/DR §10 | Regional AWS outage = all planes down; status page to be hosted outside our account (planned). |
| F9 | **Passport is a single container per plane and the only IdP** (`depends_on: otp-guard`); sign-in for all products stops if passport stops. | compose; `ENVIRONMENTS.md` §8.4 (single IdP per plane) | No sign-in across products on kx-test; Clinic own login unaffected. |
| F10 | **MessagingHub is the single communication layer** (ADR-101) — by design; all SMS/WhatsApp/e-mail/push pass through it. | handoff rule 10 | Notifications stop if Hub is down; products keep `comms_outbox` (durable) so retry after recovery, but no fallback provider path. |
| F11 | **Backups share account/region with primary** (S3 backup bucket, snapshots); restore never practised on hosted environment. | `RUNBOOK` §7; README risk 9; `OPS_EVIDENCE.md` §10 | If a restore is needed it is unproven; a same-account incident could affect both primary and backups. |
| F12 | **GitHub Actions is the only verified runner/deployer**; no scheduler for queued prompts. | snapshot; `GITHUB_ACTIONS_KX_TEST_DEPLOY.md` | GitHub outage blocks deploys/releases/CI; kx-test runtime continues to serve. |

### 4.4 Duplicate sources of truth for key entities (R028)

| Entity | Declared owner / machine | Other copies / gaps | Evidence |
|---|---|---|---|
| Appointment | Clinic (system of record); marketplace projection driven by outbox events + GET-by-ref reconciliation; marketplace state machine is **stricter** than the Clinic's enforcement (Clinic has no transition table; e.g. CANCELLED→CONFIRMED accepted by Clinic, ignored by projection). | Duplicate truth risk; recommendation to add enforced table behind flag is filed (not implemented). | `E_INTEGRITY_AND_RELIABILITY.md` §1; `E_ENTITY_STATE_OWNERSHIP.md` §2 |
| Prescription | Issuing Clinic until issued; `@kiorly/erx-core` lifecycle is one machine; pharmacy holds its own `RxStatus` (wider set: TRANSFERRED_OUT, RECEIVED/VALIDATING) mapped onto shared machine; mapping not covered by cross-repo test. | Mapping gap. | `E_INTEGRITY_AND_RELIABILITY.md` §1; ADR-099 |
| Payment | PSP authoritative for money; Kiorly Pay canonical state (`PayPaymentState`); product row is reflection; **each product also keeps local ledgers as business records written from signed callbacks** (radiology/dental; clinic deposits; marketplace deposits). | Multiple ledgers by design → reconciliation must prove agreement (Pay E31/E32 + per-product ledgers). No PSP ever called. | `E_INTEGRITY_AND_RELIABILITY.md` §1; `PAY_ARCHITECTURE.md` |
| Result | Lab owns `ResultStatus`; Clinic imported result (`LabResultImportStatus`), patient view. | Correction/delayed-notification propagation not proven (T10). | `E_INTEGRITY_AND_RELIABILITY.md` §1 |
| Consent | Owning product records locally + mirrors consent registry (`CONSENT_MODE=mock` or `real`); pharmacy `ConsentStatus` ACTIVE/REVOKED/EXPIRED. | Registry is mock; cross-product revocation denial on next protected request not proven (T07). | `E_INTEGRITY_AND_RELIABILITY.md` §1 |
| Order (pharmacy) | Pharmacy `KiorexOrderStatus`; enum only, allowed pairs in service code (CAS); marketplace holds reference. | No single exported transition table; needs code-level table + test. | `E_ENTITY_STATE_OWNERSHIP.md` §1 |
| Membership / subscription | Not a single owner: Clinic SaaS subscription (`SubscriptionStatus`, `platform-admin.service.ts`); Marketplace has corporate member / insurance membership / reward household / travel agency members; no cross-product patient membership exists. | Subscription state appears in multiple product billing stores; no reconciled single truth for "which plan is this org on" beyond product SoR. | `E_ENTITY_STATE_OWNERSHIP.md` §3 |
| Patient identity | EMPI engine (`@kiorly/patient-identity` 0.2.0, FIXTURE_TESTED, enablement NO-GO) plus each product's own patient records and Clinic's own login. | No single identity truth live; multiple patient records by product design with consent boundaries. | handoff §7/§11; ADR-097 |
| Features/flags | Catalogue in `kiorex-contracts/flags/catalogue.json`; effective values per global/market/org scope in products; flag snapshots. | Known stale/drift checks exist (fitness); effective live values not read by audit. | handoff §8 |
| Events | `kiorex-contracts/events/index.json` + `event-producer-registry.json` / `event-consumer-registry.json`; discrepancies file lists 17 registered events with no emission site, `WAITLIST_OFFER` without Kiorex handler, `LabReportCorrected` without consumer. | Event count conflicting across docs (C7). | handoff §6 |

---

## 5. Cost and unit economics (S20-R022, R051–R070)

### 5.1 Is there an actual cost source? **No verified cost data exists in the repository.**

- **No code reads AWS Cost Explorer, AWS CUR, or Huawei billing** (recorded by a 16 Dec grep in `_docs/control-center/STRATEGIC_REUSE_MATRIX_2026-12-16.md` §2.8; "I did not use any cloud access"). This baseline re-read the same sources and found no billing export, invoice, CUR or cost-dashboard artifact in the workspace/docs/platform/infra read.
- **No invoice-backed figure** of any kind was found. No cost table by service, environment, tenant, institution, booking, transaction or migration exists.
- The only cost-like artifacts are: (a) **modelled estimates** written by an author; (b) a **synthetic formula fixture** with invented inputs; (c) a **founder decision budget cap** for AI spend only; (d) a **manual PLAN-ONLY** rightsizing note whose observations are dated (30 Nov) and partly contradicted (C4). All are catalogued below with their labels.

### 5.2 Cost artifact inventory (what exists, with source, period and label)

| Artifact | What it says | Label (never invoice) | Source |
|---|---|---|---|
| `infra/tofu/docs/COSTS.md` | "eu-central-1 list prices recalled by the author and rounded, 730 h, on-demand, no savings plans, low traffic, USD … NOT taken from a live price list". Totals: kx-test **about 45 (range 42–52)**; kx-pilot **about 95 (90–115)**; kx-pro AWS fallback **about 320 (300–360)**; kx-pro Huawei **not priced**. | **MODELED** (undated memory-based list prices, 27 Nov-era) | `infra/tofu/docs/COSTS.md` |
| `infra/tofu/README.md` §Cost + `_docs/handbook/08_Operations_Runbooks_and_Cost.md` | Same numbers reproduced; "verify in AWS Pricing Calculator and Billing console"; `EnvTag` cost allocation tag must be activated (founder step) or budget shows zero. | **MODELED** | README, handbook 08 |
| kx-test line items (COSTS.md) | EC2 t4g.medium ~28; root 30GB ~2.9; data 20GB ~1.9; snapshots ~1; public IPv4 ~3.7; CloudFront 0–2; S3 ~1; ECR 1–2; Route 53 ~1; Secrets 6×0.40=2.4; alarms 0–1. Not included: internet data transfer beyond free tier, AI provider calls, SMS/e-mail providers, domain renewals. | **MODELED** | COSTS.md |
| `infra/tofu/envs/test/terraform.tfvars` | `monthly_budget_usd = 60`, `budget_scope = "tag"`, `alert_emails = ["admin@kiorex.com"]` (role address). A **budget threshold**, not actual spend. | **CONFIGURED BUDGET** (not cost data) | tfvars |
| `_docs/environments/KX_TEST_COST_RIGHTSIZING_PLAN.md` (30 Nov, "PLAN ONLY") | "Facts found (read-only, account 990597228737)" — kx-test host one t4g.medium, Postgres container on own encrypted volume, no WAF, PriceClass_100, $60 budget, "already minimal"; Clinic RDS db.t4g.micro Multi-AZ ON (as of 30 Nov), 20GB encrypted, deletion protection ON, 35-day backups; 3 interface endpoints "about $44 a month by estimate"; NAT gateway formerly ~38 + EIP 3.65 + 0.052/GB; savings: Multi-AZ off ~13, endpoints to one subnet ~22 saved; 2 EIPs ~3.6 each. | **DOCUMENTED manual observation + MODELED savings** (some statements stale/contradicted — C4) | rightsizing plan |
| `infra/tofu/docs/COSTS.md` Clinic egress paragraph | NAT instance ~8.6 USD/month modelled (t4g.nano ~3.9 + EIP 3.65 + 8GB gp3 ~0.8 + alarms ~0.2) vs NAT gateway ~38 + EIP + 0.052/GB; "about 50 for three interface endpoints". | **MODELED** (conflicts with "$44" above — C8) | COSTS.md:23 |
| `_docs/onboarding/COST_MODEL.md` (5 Dec, "DRAFT/BUILT docs") | "What is already paid (kx-test): Host + Postgres container, CloudFront static sites, pay-alert CloudWatch (~USD 0.80/mo for pay metrics). No onboarding-specific vendor invoices yet (mocks/fixtures)." Cost drivers qualitative until quotes exist. | **DOCUMENTED statement, no invoice attached** (~0.80 is author figure) | COST_MODEL.md |
| `_docs/risk-mitigation-2026-12-07/UNIT_ECONOMICS_AND_FINOPS.md` + `unit-economics-fixture.json` | Formulas only (SaaS MRR, marketplace net, contribution, CAC, payback, support min/workflow). Status: "Live FinOps dashboard PARTIAL/OFF; Budget alerts live MISSING (do not provision)". Fixture: invented inputs (12 paid orgs, EGP 2,500 MRR, variable hosting 1,800, support 3,500 …) and expected contribution EGP 26,500 — explicitly "**assumptions for formula validation on synthetic fixtures. Not claimed vendor rates or LTV.**" | **SYNTHETIC FIXTURE / MODELED** | `_docs/risk-mitigation-2026-12-07/` |
| `_docs/growth/DAILY_COST_CAP.md` (7 Dec, founder) | Cap **10,000 EGP / market / day** for **assistant/AI gateway spend** recorded in `AssistantUsageDaily` only ("SaaS hosting is not included"). Storage `costPerMarketDayMinor = 1_000_000`, warn 80%. | **FOUNDER POLICY / CONFIG** (AI spend only, not hosting/unit cost) | DAILY_COST_CAP.md |
| `_docs/control-center/STRATEGIC_REUSE_MATRIX_2026-12-16.md` §2.8 | FinOps: `BLOCKED_EXTERNAL`, P1. Exists: budget module (claimed unapplied — C3), plan doc, formulas doc, `automation-finops.ts` (automation cost reservation only, not cloud billing), manual `GrowthSpendEntry`. Missing: cost ingestion; allocation rule; parser; tests. | **DOCUMENTED gap** | matrix line 93–98 |
| Payment alerts live on kx-test | 8 CloudWatch alarms, dashboard, publisher reading `/api/v1/pay/metrics.prom`; SNS topic **0 subscribers** — "no one is paged yet". This is operational, not cost. | **DOCUMENTED** | `PAY_FINAL_STATUS_REPORT.md` lines 46, 73 |
| `_docs/payments/PAY_FINAL_STATUS_REPORT.md` line 43 | kx-test RPO about 24 h vs 15-min payment target; RPO/RTO not approved; DR drill 4 Dec restore 37 s. | **DOCUMENTED (human-run drill)** | pay final status |

**What is conspicuously absent:** actual AWS invoice / Cost Explorer month, actual Huawei bill (no account), actual third-party invoices (SMS/WhatsApp/e-mail/AI — providers mock; "no invoices yet"), support-cost actuals, backup/egress actuals, per-tenant metering, any allocation formula applied to real inputs, any tolerance/reconciliation.

### 5.3 What would be needed to satisfy S20 cost allocation and unit-cost rows

1. **Cost source (founder-authorized, read-only):** a billing-read role per cloud, or a periodic manual export (AWS Cost Explorer/CUR CSV, Huawei bill CSV), with period, currency, account and service-level granularity. Until then every cost row stays `BLOCKED_EXTERNAL` / `UNKNOWN`.
2. **Cost data model:** additive table per cost line (provider, account, environment, service, product, tag, period, amount minor units, currency, source, imported_at, imported_by, `label = INVOICE | CONSOLE_EXPORT | MODELED | ESTIMATE`), maker-checked; ingestion from the export; never mix invoice and model in one total.
3. **Tag activation & hygiene:** founder activates `EnvTag` cost allocation tag in Billing (rightsizing plan); verify `Env`, `EnvTag`, `Product`, `ManagedBy`, `CostCenter` tags on every resource (mandatory tag list in `ENVIRONMENTS.md` §6). Shared-account split: kx-test tag-scoped budget vs Clinic CDK stack (has `KiorlyDataClass`/`KiorlyHostCell` tags).
4. **Allocation drivers (must be real counters, not guesses):** active institutions and paying institutions per period (from billing/subscription SoR, not from logins); bookings (appointments completed); transactions (payments/invoices); migrations (Migration Hub jobs); storage bytes per tenant (S3 object sizes/DB size attribution); message counts per channel (MessagingHub logs); support minutes/tickets (support system — not found in sources read); backup volume per DB (dump sizes/snapshot size).
5. **Allocation rule & reconciliation:** decide direct vs shared split (e.g. per-tenant DB and bucket usage direct; single host/EC2, CDN, ECS/EIP, secrets, alarms, Route 53, backup bucket, monitoring as shared overhead allocated by an explicit driver such as active paying institutions or usage-weighted); define tolerance and show unallocated remainder; show idle/unattributed amounts; reconcile sum of allocated to source total.
6. **Unit-cost formulas:** per-booking = allocated compute+DB+storage+backup+overhead attributable to bookings ÷ eligible bookings in period; per-transaction = allocated payment-domain cost ÷ settled/captured transactions (no live payments exist yet → denominator zero → `INSUFFICIENT_DATA`, not zero cost); per-migration = Migration Hub compute/worker/connector + target-institution incremental cost ÷ completed migrations (no deployed Hub → no data). Document each formula and denominator with the source query.
7. **Sources of truth for denominators:** S24/S23 definitions (active/paying institution, completed encounter/sale/visit etc.) must be frozen first; otherwise the denominator is unstable. These are not yet evidenced.
8. **Model label discipline:** any pre-source estimate (COSTS.md etc.) may be shown only as `MODELED`, with date, method and what it excludes (egress, AI, messaging, domain renewals), never as invoiced totals or used in margin claims.
9. **Baseline/after measurement (R051–R053):** captured through S27 performance procedure, with stated device/geo/network/cache/workload/period/sample; latency/error-rate baselines exist only as local lab results (e.g. API 100 VU P95 84 ms; 1,000 on one process 31% connection errors; pay load 219 payments/s in-process SIMULATED) — not hosted TEST and not after any change. Cost baseline: absent.

### 5.4 Allocation & unit-cost status by row (R054–R063)

| Row | Category | Current evidence | Status / next action |
|---|---|---|---|
| R054 | Compute | None actual. Modelled: EC2 line ~28 of ~45 kx-test; App Runner/Clinic compute unpriced. | BLOCKED — need invoice/export + per-institution activity counts |
| R055 | Database | None actual. kx-test DB is a container on the host (no separate invoice line); Clinic RDS modelled only. | BLOCKED |
| R056 | Storage | None actual. S3/EC2 disk volumes modelled (`~1` S3 etc.); no per-tenant bytes measured. | BLOCKED |
| R057 | Messages | No live messaging (mock); no invoices; DAILY_COST_CAP covers AI only. | BLOCKED — vendor invoices absent (mock mode) |
| R058 | Support | No support system cost data found; formula only ("support minutes × fully loaded rate" in UNIT_ECONOMICS). | BLOCKED |
| R059 | Backups | No backup cost actual; snapshots/dumps modelled only. | BLOCKED |
| R060 | Shared overhead | No allocation rule defined; no source total. | BLOCKED |
| R061 | Per-booking cost | No cost source; no denominator SoT frozen. | BLOCKED |
| R062 | Per-transaction cost | No live payments (Gate D); no cost source. | BLOCKED |
| R063 | Per-migration cost | Migration Hub not deployed; no cost source. | BLOCKED |

### 5.5 Options comparison — qualitative only, no invented numbers (R066–R070)

> Each cell is an option with its **documented** benefit/cost basis and its **unknowns**. No cost delta is asserted; where the docs contain a modelled figure it is marked MODELED.

| Option | Cost view | Benefit / capacity | Failure impact | Migration / transition cost |
|---|---|---|---|---|
| **Consolidation A — keep kx-test as one EC2 host + compose (current)** | Lowest fixed modelled footprint (`COSTS.md` kx-test ~45 USD/month MODELED; already minimal per rightsizing note). | Sufficient for test-level traffic; simple ops (one host, one compose). | Single host/DB SPOF (F1); disk-full incident already occurred (F2). | Zero. |
| **Consolidation B — move kx-test onto managed App Runner/RDS or merge into Clinic-style CDK** | Not priced for kx-test; requires estimate; managed DB could add fixed cost like the modelled kx-pro managed DB line (125–150 USD/month MODELED for AWS fallback). | Host replacement/HA possible (managed multi-AZ), but duplicates toolchains (D1). | Failure isolation improves only where multi-AZ is actually enabled; new vendor-managed dependencies. | Dump/restore + DNS + Identity data movement + rewrite of deploy path; not estimated. |
| **Consolidation C — reduce duplicated static sites (D3)** | Unknown delta; CloudFront/S3 lines are small in the model (0–2 USD/mo each). | Fewer buckets/distributions/invalidations/alarms; one build per surface. | Low; host aliases keep URLs. | DNS/ACM alias changes; founder DNS decision. |
| **Scaling — vertical resize of the shared host** (`t4g.medium` → larger; or down to `t4g.small` with swap) | MODELED in `COSTS.md`: t4g.small saves ~14 USD/month; t4g.large ~+28 (from table deltas 28→56); not a quote. | More/less memory for the five+ Node processes and Postgres; per-container mem limits in test override. | Resize is an in-place stop/start (RUNBOOK §8); no spare capacity if host fails. | No data move; downsize risks OOM/swap. |
| **Scaling — managed DB mode + second host/ALB** | Unpriced for test; README HA section: "second host with a load balancer is NOT built (`host_count` capped at 1)". | Multi-AZ DB failover + replaceable host; required for pilot/prod grade. | Removes application-tier SPOF only when built; ALB module is "next step". | Data volume → managed DB migration; rollback path documented only conceptually. |
| **Retention — backups/snapshots/logs** | Unknown actual; modelled snapshot line ~1 USD; longer retention cost not computed; RDS 35-day backups included in Clinic RDS line. | Retention supports clinical/legal obligations; longer = more restore points. | Deleting protected data for cost is prohibited; too-short retention = compliance/recovery failure. | Changing retention is config; no destructive change in closure scope. |
| **Retention — data lifecycle/object tiering** | No data lifecycle cost source; S3 versioning/lifecycle exist for Clinic buckets; test buckets small. | Cost control as volume grows. | Legal holds / medical retention must not be dropped for savings (prompt §9, §22). | Retention policy decisions need founder/counsel; unknown. |
| **Migration cost (any move to managed/Huawei/prod)** | Not estimated. README: Huawei switch is "a migration, not a rename" (dump/restore each DB, move object data, repoint DNS, keep old stack for rollback). | Portability design exists (provider switch variable, portable interfaces). | Cutover risk; dual-running period; data residency approvals unverified. | Unknown effort/cost; needs estimation before comparing options. |
| **Failure impact per option** | n/a | n/a | A: single host outage takes all kx-test down (recovery by snapshot/replacement, RTO unapproved). B: managed multi-AZ where enabled removes AZ SPOF but adds config/toolchain duplication. Scaling up reduces disk/OOM risk, not host failure. Retention longer reduces data-loss exposure; shorter increases it. | n/a |

---

## 6. S20 gap register — all 70 atomic rows (baseline evidence only; rows stay NOT_STARTED)

Legend: **E** = evidence exists in this baseline; **P** = partial; **N** = none / not started; every row remains `NOT_STARTED` in the manifest (this document proposes evidence, it does not modify the manifest).

| Row(s) | Requirement (short) | Baseline finding | Next action to close |
|---|---|---|---|
| R001 | Current-state diagram | **P/E** — §1.12 + §2 from config/docs; not verified live | Confirm live AWS resource list read-only when authorised; then re-draw with citation to runtime output |
| R002 | Proposed-state diagram | **P/E** — §3.1; differences marked | Review as proposal with owners; no new deployable without R030–R033 |
| R003 | Diagram entry: Marketplace | **E** config (S3+CF patient web; same build two hosts; mobile source) | Add patient mobile deployment status (not deployed) |
| R004 | Entry: Business | **E** config (webs per product) | — |
| R005 | Entry: Mobile | **P** — apps exist, CI only, no deployed surface | Record as not deployed; S20-R005 needs runtime "as runtime shows" |
| R006 | Entry: Admin | **E** config (Control Center canonical+legacy) | — |
| R007 | Layer: shared APIs | **P/E** — platform-api + product APIs via CDN/Caddy; gateway path-prefix plan is `planned` | Verify route inventory at runtime (no code route list read) |
| R008 | Layer: identity/access | **P/E** — Passport dev IdP; Cognito default/Keycloak cutover OFF documented; G-IDP open | Decision owed (founder); not S20's to decide |
| R009 | Layer: business modules | **E** — Clinic/Pharmacy/Lab/Radiology/Dental APIs; Nurse alias | — |
| R010 | Layer: marketplace | **E** docs/source pointers (booking state, verticals adapter, growth, pay orchestration) | — |
| R011 | Layer: financial domains | **E** docs (Pay core flags off, ledger, reconciliation, commissions, billing) | — |
| R012 | Layer: shared capabilities | **E** — shared packages libs; KVF lib; MessagingHub | — |
| R013 | Layer: persistence/events | **E** — Postgres per-product DBs, outbox/inbox, timers, no broker | — |
| R014 | Layer: regional deployment | **E** — one region eu-central-1; prod Huawei plan-only | Needs S21 region contract; label plan-only |
| R015 | Inventory: deployables | **P/E** — §1.2–1.3 (containers + static sites + Clinic stack + lambdas); live counts unknown | Confirm against AWS once read-only access exists |
| R016 | Inventory: repositories | **E** — §1.10 (owners: engine-registry declared; named owners UNKNOWN) | Add named accountable owner per repo/deployable |
| R017 | Inventory: databases | **E** — §1.4–1.5 (engines, purposes, declared owners) | — |
| R018 | Inventory: caches | **E (absence)** — no dedicated cache/Redis; CDN static cache only; app caches not inventoried | Inventory in-memory caches in product code if any |
| R019 | Inventory: queues | **E (absence of broker)** — Postgres outbox/inbox, in-process timers, Pay webhook DLQ; owners per queue not named | Name owner for failed-delivery/DLQ; verify retry configs |
| R020 | Inventory: secrets | **E** — names/locations in §1.8; no values exposed; convention discrepancy noted | No secret values ever in evidence; verify live secret names read-only |
| R021 | Inventory: backups | **P/E** — §1.9 (schedules/retention declared); hosted restore drill not evidenced; Clinic restore never evidenced | Schedule/execute restore drill under S22/S27 authority; record RPO/RTO approved targets |
| R022 | Inventory: cost | **N/UNKNOWN** — no actual cost source; modelled estimates only (§5.2) | Founder-authorised billing read/export; manual CSV import as first slice |
| R023 | Inventory: on-call owners | **N** — no on-call rota in repo; only role names + programme placeholder `lead`; payment alert topic 0 subscribers | Name owner/on-call per item; subscribe alarm topic |
| R024 | Detect duplicated infrastructure | **P** — §4.1 D1–D8 observed from config/docs | Confirm with live inventory; decide each disposition (retire/keep) |
| R025 | Detect chatty calls | **N (no measurements)** — §4.2 paths observed; call counts/traces absent | Instrument (OTel or proxy logs) + measure before citing counts |
| R026 | Detect synchronous chains | **P** — §4.2 S1–S6 (some code-observed, some hypothesis) | Verify per-route call chains (esp. marketplace→Clinic `/vertical/v1`) |
| R027 | Detect SPOFs | **P/E** — §4.3 F1–F12 | Confirm live RDS multi-AZ (C4) and alarms; assign impact owner |
| R028 | Detect duplicate SoT | **P/E** — §4.4 | Close gaps via owning slices (S05/S08/S14/S15/S16); no new store |
| R029 | Modular boundaries / fewest deployables | **P (proposal §3.2)** — current is product-per-deployable + platform; no new deployable justified | Adopt proposal; record ADR if changed |
| R030 | Extraction: isolation | **N** — no measured isolation baseline; Orthanc is the only existing separate data-plane container (dormant) | Measure only if an isolation need arises (imaging/AI) |
| R031 | Extraction: scaling | **N** — no hosted scaling measurement; only local lab results | Hosted synthetic load within safe capacity; then decide |
| R032 | Extraction: reliability | **P** — README HA scope honest; managed DB mode + ALB not built | Replacement drill / managed DB decision with measurements |
| R033 | Extraction: ownership value | **N** — named owners unknown | Ownership register first |
| R034 | Preserve Migration Hub boundary | **E (docs/README)** — independent repo, own API/worker/audit/connectors; not deployed; profiles SCAFFOLD | Keep; diagram shows boundary; no collapse |
| R035 | Preserve PSP-neutral Pay boundary | **E (docs)** — pay-contract ports; products never call PSP; flags off; Gate D open | Keep; no real PSP calls |
| R036 | Avoid blanket rewrites | **E** — no change made; additive-only rules documented | Apply incremental only |
| R037 | Versioned contracts | **P/E** — contracts repo + compat test + additive rule | Cite current test pass evidence; add if missing per-boundary policy |
| R038 | Compatible migrations | **P** — additive rule + local restore drill evidence; no previous-version compatibility test found | Add/point to expand-contract compatibility test per product |
| R039 | Transactional outbox where needed | **P** — engines + fault-injection FIXTURE_TESTED; outbox copied in 4 repos; real adapters not proven | Reuse shared runner/inbox; test real adapters |
| R040 | Idempotent consumers | **P** — inbox dedupe, idempotency keys, Pay inbox/replay tested in fixtures | Hosted synthetic duplicate test |
| R041 | Bounded retries with jitter | **N/P** — retry budget referenced in docs; jitter/attempt history not verified in this pass | Read/configure per runner; test failure loop respects bound + attempt history |
| R042 | Dead-letter recovery | **P** — Pay DLQ + replay; generic DLQ/owner for other outboxes not evidenced | Define DLQ ownership + recovery tooling for each runner; poison-message test |
| R043 | Backpressure | **N** — only DB max_connections, Postgres limiter, mem limits, disk incident | Add bounded queue/retry limits; synthetic saturation test |
| R044 | Stateless replicas | **P** — APIs stateless per design; local vault on host data volume is host-local; jobs pinned single replica | Decide vault storage mode for replicas; test restart/replica |
| R045 | Graceful degradation | **P** — flags fail closed/mock default; unknown PSP outcome never failed over | Synthetic dependency-outage test on isolated TEST |
| R046 | Scenario: delayed events | **N** hosted | Build synthetic harness; independent oracle |
| R047 | Scenario: duplicate events | **N** hosted (fixture precedent exists) | Same |
| R048 | Scenario: queue saturation | **N** | Same; no live load |
| R049 | Scenario: dependency outage | **N** hosted | Same |
| R050 | Scenario: recovery | **N** hosted | Same |
| R051 | Measure latency baseline/after | **N** (only local lab/Gate F numbers; no deployed baseline or "after") | Procedure with stated conditions; measure baseline first |
| R052 | Measure error-rate baseline/after | **N** same | Same |
| R053 | Measure cost baseline/after | **N** — no cost source; modelled only | Requires §5.3 items 1–8 |
| R054–R060 | Allocate compute/database/storage/messages/support/backups/shared overhead per active & paying institution | **N/BLOCKED** — no cost source, no allocation rule, no drivers (§5.4) | Billing export first; define drivers & rule; reconcile to total |
| R061–R063 | Per-booking / per-transaction / per-migration unit cost | **N/BLOCKED** — no cost source; denominators not frozen; no live payments; Hub not deployed | After R054–R060 and S23/S24 definitions |
| R064 | Reconcile cost totals to sources | **N** — nothing to reconcile | With real source: tolerance + unallocated remainder |
| R065 | Label modelled vs invoices | **P** — this baseline labels every figure; no systematic field/table exists yet | Cost table with `label` column; forbid mixing |
| R066 | Options: consolidation | **P** — §5.5 qualitative only | Add measured/estimated cost figures once source exists; labels |
| R067 | Options: scaling | **P** — §5.5 qualitative + modelled hints | Same |
| R068 | Options: retention | **P** — §5.5 qualitative; compliance constraints | Same + counsel/retention decisions |
| R069 | Include migration costs in comparison | **N** — not estimated anywhere read | Produce estimate with assumptions labelled |
| R070 | Include failure impact in comparison | **P** — qualitative F1–F12, §5.5 | Tie each option to measured RTO/RPO and impact |

**Summary count:** among 70 S20 rows, this pass found: **E/P evidence** for the architecture/inventory/diagram/pattern rows (~R001–R045 partially), **no verified cost data** for every cost row (R022, R051–R070 except qualitative options), **0 hosted resilience scenario runs**, and **no named on-call owners**. No row is claimed closed.

---

## 7. Prioritised gaps and next actions (no unapproved spend or live changes)

| # | Gap | Why it matters | Minimal next action | Dependency / owner |
|---|---|---|---|---|
| 1 | **No cost source** (R022, R053–R064) | Every unit-cost and allocation row is BLOCKED without it | Founder-authorised read-only billing role per cloud **or** manual monthly CSV export (AWS Cost Explorer/CUR; Huawei later); import into additive cost-line table with `label`; activate `EnvTag` allocation tag | Founder (billing access; tag activation); finance analyst owner (unnamed) |
| 2 | **On-call/ownership missing** (R023, R033) | Alerts go nowhere: payment SNS topic has 0 subscribers; no rota in repo | Name owner and on-call for each deployable, DB, queue, backup, cost category; subscribe alarm topic | Founder / lead |
| 3 | **Hosted restore drill not evidenced** (R021, R024) | "Backups untested until restore drill"; RPO 24 h configured vs 15-min payment target; RPO/RTO not approved | Approve RPO/RTO targets; run restore into isolated destination under S22/S27 authority; record recovered timestamp, missing records, integrity | Founder authorisation; infrastructure owner |
| 4 | **Single host / single DB / single jobs SPOF** (R027) | Test accepted; pilot/prod cannot | Confirm live state (C4); rehearse host replacement; measure; decide managed DB + second host/ALB with cost estimate before pilot | Founder decision; infra owner |
| 5 | **No chatty/sync measurement** (R025, R026) | Architecture change decisions need counts, not impressions | Add tracing/metrics to the marketplace→Clinic `/vertical/v1` and webhook paths; measure p50/p95 call counts; verify whether VERTICALS_MODE is real in test | Engineering owner |
| 6 | **Dormant/undocumented runtime state** (deployable list, Orthanc, radiology/dental profiles, budget module, registry statuses, README/RUNBOOK stale headers — C1–C9) | Evidence conflicts erode trust in docs | Fix doc headers/status; one read-only inventory refresh from AWS when authorised; reconcile budget module claim | Workspace docs owner |
| 7 | **Resilience patterns not proven on hosted TEST** (R041–R050) | Prompt requires delayed/duplicate/saturation/outage/recovery tests and bounded retry/jitter/DLQ evidence | Read retry configs; write synthetic tests with independent oracle; run only within isolated TEST capacity and stop thresholds | Engineering + S27 |
| 8 | **Duplicate sources of truth** (R028): appointment transition table, pharmacy Rx mapping, per-product ledgers, membership ownership | Cross-product reconciliation risk | Close via owning slices (S05/S08/S14/S15/S16) — not by S20 edits | Domain owners |
| 9 | **Duplicated static sites / toolchains** (R024 D1, D3) | Cost/config toil; cache/alias inconsistency | Decide after cost source: consolidate build→bucket mapping, retire legacy hosts only by founder decision | Founder DNS/host decisions |
| 10 | **Unit-cost denominators undefined** | Cannot compute per-booking/transaction/migration cost reproducibly | Freeze definitions in S23/S24/S31 first; then compute with source data | S23/S24/S31 owners |

**What can be done now without cloud access or spend:** fix doc conflicts (C1–C9); record owners; add tracing design; read retry/jitter configs; build synthetic resilience test plan; prepare the cost-line table schema and CSV parser fixtures (no billing data yet); label all modelled figures; keep this baseline current.

---

## 8. Verdict for S20 at discovery time

- **Architecture evidence is rich but runtime-unverified.** The current architecture is a small, sensible modular-monolith estate: one EC2/Docker-Compose host for kx-test (platform API + jobs + Passport + Pharmacy/Lab/Radiology/Dental APIs + PostgreSQL), a separate CDK-managed App Runner + RDS stack for the live Clinic pilot, S3+CloudFront static sites, Secrets Manager, Route 53, and GitHub Actions as the only deployer — in **one AWS account and one region**. Migration Hub is an independent, not-yet-deployed boundary; Pay is a PSP-neutral, flag-off module inside the platform API; shared engines are libraries (no runtime hop).
- **Duplication, chatty/synchronous chains, SPOFs and duplicate sources of truth exist as candidates and are catalogued with evidence and hypotheses**; nothing was measured at runtime.
- **Cost/unit economics: there is no actual cost source.** No code reads Cost Explorer/CUR/Huawei billing; no invoice exists in the repo. Only **modelled estimates** (e.g. kx-test ~USD 45/month range 42–52 as a 27 Nov-era modelled estimate; kx-pilot ~95; kx-pro AWS fallback ~320; rightsizing savings estimates; Clinic interface endpoints ~44 vs ~50 inconsistent), a synthetic unit-economics fixture, and a founder AI-spend daily cap exist. **No figure in this document is invoice-backed.** S20 cost rows are BLOCKED until a founder-authorised billing export + allocation rule + frozen denominators exist.
- **Next step:** use §6/§7 as the S20 work queue; first unblocked items are documentation/ownership hygiene, retry/DLQ verification and synthetic resilience test design; cost rows await founder-authorised billing read-only access.
