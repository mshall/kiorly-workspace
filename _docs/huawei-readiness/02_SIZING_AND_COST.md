# 02 Sizing and monthly cost (ESTIMATE)

All prices below are ESTIMATE: order-of-magnitude figures reasoned by the author, NOT read from the Huawei price calculator and NOT a quote. Huawei Cloud was not logged in to. Replace every line with the calculator result for the verified Egypt region before the founder fixes a budget. USD per month, 730 hours, pay-as-you-go unless stated, low traffic, no data transfer beyond the free tier.

## 1. Load assumption for the trial

Trial operation (see 04): a handful of invited clinics, pharmacies and labs (order of 10 to 30 provider organisations), tens to low hundreds of daily patients, synthetic plus consented real data. No marketing traffic. Peak 5 to 20 requests per second. This is the sizing basis; it is an assumption the founder confirms (question Q1 in 06).

## 2. Option A (recommended for the trial): ECS host groups plus three RDS instances

| Item | Sizing | Why | ESTIMATE USD |
|---|---|---|---|
| ECS platform group | 4 vCPU / 16 GB, 1 host | Passport, Pay, Messaging Hub, Control Center API, the single job scheduler, Caddy | 130 to 180 |
| ECS marketplace group | 4 vCPU / 8 GB | marketplace service (`KIORLY_SERVICE_ROLE=marketplace`) | 80 to 120 |
| ECS provider group | 4 vCPU / 8 GB | provider service plus the product APIs (pharmacy, lab, dental, radiology, clinic) | 80 to 120 |
| RDS PostgreSQL MARKETPLACE | 2 vCPU / 8 GB, 100 GB, HA | HA = standby in the second AZ | 220 to 300 |
| RDS PostgreSQL PROVIDER | same | | 220 to 300 |
| RDS PostgreSQL PLATFORM (Pay ledger, identity, audit) | same, 14 to 35 days backup | the money database: keep HA | 220 to 300 |
| ELB dedicated, 1 EIP, bandwidth | small | host routing | 40 to 80 |
| Cloud WAF (standard edition) | 1 domain set | | 100 to 200 |
| CDN, static sites | low | | 10 to 40 |
| OBS (uploads, dumps, deploy bundles, audit) | under 200 GB | | 10 to 25 |
| CBR disk backup, snapshots | | | 15 to 30 |
| KMS, CSMS (about 13 secrets), SWR | | SWR image storage is free of charge in the basic tier (DOC_CLAIM, verify) | 10 to 25 |
| CTS, LTS (90 day retention), CES, SMN | | | 20 to 50 |
| DNS | 2 public zones | | 5 |
| Total Option A, HA databases | | | about 1,160 to 1,755 |

Cost levers: databases without HA for the trial only (about minus 330 to 450 total, loses the failover and breaks the "no data loss in an AZ failure" claim: not recommended for the Pay ledger database; acceptable for MARKETPLACE and PROVIDER during the first weeks), one shared RDS instance holding three databases (about minus 440 to 600, but breaks independent restore, independent resize and the separation story; use only if the budget ceiling forces it), reserved or yearly billing on ECS and RDS (typically 30 to 40 percent off, commit only after the trial exit, ESTIMATE).

## 3. Option B (later): CCE Kubernetes

CCE cluster (3 worker nodes minimum) plus the same RDS: the compute line becomes about 450 to 700 plus the cluster control plane; gives independent rollout per service and autoscaling. Not needed for 10 to 30 organisations. Re-evaluate at the trial exit. Not in the skeleton.

## 4. Option C: minimum viable trial (founder budget floor)

2 ECS (platform plus a combined app host running both services), one RDS HA instance with three databases, no WAF at first (rate limit at the ELB), basic alarms: about 650 to 950. Violates "independent failure" between marketplace and provider at the host level and at the database level. Only if the budget ceiling is below Option A. Records the separation as NOT met for operations even if the code is separated.

## 5. Capacity checks to do on the real account (UNVERIFIED)

1. ECS and RDS flavor names and quotas in the Egypt region (quota requests can take days: ask early, 06 item F-03).
2. Kunpeng (arm) availability: the images are built for arm64 today (`ubuntu-24.04-arm` runners). If only x86 is available, CI must build `linux/amd64` images: change the reusable workflow `platforms`, and re-run the smoke tests (extra 1 to 2 days, 06 item T-07).
3. RDS version: PostgreSQL 16 is what the application is tested on; confirm 16 is offered (DOC_CLAIM: versions 13 to 18 listed).
4. Disk IOPS for the Pay ledger database.
5. Network bandwidth and EIP pricing model (fixed bandwidth vs traffic).

## 6. Database sizing basis

MEASURED on the rehearsal (marketplace PR #429): 2,520 synthetic rows in 583 tables; the real kx-test volume is small. The trial databases will be well under 10 GB each in the first month (ESTIMATE). 100 GB volumes are headroom, not need; the volume cannot be shrunk later, only grown. Start at 50 GB per instance if the budget needs it.

## 7. RPO / RTO proposal (founder decides, question Q2)

| Database | RPO | RTO | Mechanism |
|---|---|---|---|
| PLATFORM (Pay, identity, audit) | near zero within the region | 30 to 60 minutes | RDS HA standby, automated backups with point-in-time recovery, restore drill monthly |
| PROVIDER | near zero | 60 minutes | same |
| MARKETPLACE | minutes | 2 hours | same, or restore from the daily backup |
| Object storage | none (versioned) | 2 hours | OBS versioning plus lifecycle |

Region loss (whole Egypt region): no second Egyptian region is known; a copy in another country conflicts with residency (04). Trial position: accept regional-loss risk, keep encrypted off-platform exports only if counsel allows. Decision Q3.

## 8. Monthly budget alarm

Set the monthly budget in the Huawei cost center manually (no provider resource: NOEQ). Suggested alert thresholds at 50, 80 and 100 percent of the ceiling the founder gives. The old `envs/prod/terraform.tfvars` figure of 400 is below every option except the lowest part of Option C and must not be reused.
