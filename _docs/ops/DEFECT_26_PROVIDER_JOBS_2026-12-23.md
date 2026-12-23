# DEFECT-26 — provider-owned scheduled jobs run on no service (TEST) — 23 Dec 2026

Owner: deepseek (workspace compose). Reviewer: ab6e41e2 (provider registers its job set at boot; no job runs twice).

## Finding (MEASURED, SSM docker inspect 23 Dec 2026 ~01:05Z)
- `platform-api` (marketplace) JOBS_ENABLED=false, `platform-jobs` JOBS_ENABLED=true **KIORLY_SERVICE_ROLE=marketplace**,
  `platform-provider` JOBS_ENABLED=false **KIORLY_SERVICE_ROLE=provider** → no process ran the provider-owned scheduled jobs.
- After #465 the marketplace image is marketplace-only; the provider service is the only place that contains the provider job set.

## Decision (coordinator 20260140Z)
Provider jobs run inside the provider service (same rule as the marketplace: the scheduler runs inside each service via `JOBS_ENABLED`).
Single provider instance on TEST → set `platform-provider` `JOBS_ENABLED=true` (TEST override only); `platform-jobs` stays marketplace-only.

## Change
- `infra/tofu/deploy/compose/test/docker-compose.override.yml`: `platform-provider.environment.JOBS_ENABLED: "true"` (TEST only; base default stays false).
- `platform/test/compose-boot-config.test.ts`: asserts the TEST override sets provider JOBS_ENABLED true and platform-jobs is the marketplace role.

## Multi-instance guard (before more than one provider instance exists)
A scheduler that runs inside each service runs N times with N instances. Today there is exactly ONE provider instance on TEST (compose service,
no `deploy.replicas`), so one runner is correct. Before scaling the provider service (or adding another host), add a **leader lock** (e.g. a Postgres
advisory lock / a `kx-provider-jobs-leader` row) so only one provider instance runs the provider job set; a plain `JOBS_ENABLED=true` on several
replicas would double-run every provider cron. Not implemented here — note only.

## Follow-up verification after deploy (normal workflow)
Confirm from container logs that the provider logs its job registration at boot and that the marketplace jobs set contains no provider-owned jobs.
