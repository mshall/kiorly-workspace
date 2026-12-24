# S0 Marketplace hold on kx-test (W189, 24 Dec 2026)

Evidence labels: BUILT, FIXTURE_TESTED (fake object store, real `deploy.sh`, real `docker compose` on stand-in images), CODE-READ, UNVERIFIED. Nothing here has run on TEST.

## Why
Release/rollback matrix case F (upgrade a Business product while the Marketplace is unavailable) and check H-x1 (additive-migration rollback with the Marketplace stopped) need the Marketplace stopped for the whole case, and later releases must not start it again.
A plain `docker stop kx-test-platform-api-1` (the AH-F1 / G06 / G08 drill method) does not survive a release: `kx-deploy.sh` runs `docker compose up -d --wait` on the whole project and starts any stopped service (shown with a stand-in compose: stop, release, running again).

## Mechanism (release.env flag, no host script change)
- The host scripts are installed by cloud-init, so a change to `kx-deploy.sh` would not reach the running host. The hold therefore lives in the release bundle, which is delivered on every release.
- `deploy.sh test --hold marketplace` writes `KX_MARKETPLACE_SCALE=0` to `release.env`. `docker-compose.yml` reads it: `platform-api` `scale`, `platform-jobs` `deploy.replicas` (default 1, unchanged). `up -d --remove-orphans --wait` then removes the two Marketplace containers and waits only for the rest (checked: Provider and edge stay up and healthy, a second release keeps the hold).
- Every release starts from the running `release.env`, so the key persists across releases of any other product. `deploy.sh test --unhold marketplace` removes the key; the next apply starts the Marketplace at its pinned `PLATFORM_TAG`.
- Safety: TEST only (pilot and prod refused, also if a carried `release.env` has the key); only the value 0 is accepted (jobs never scales above one); `--hold` with `--unhold`, `--rollback` or another product is refused; while held, a release that changes `platform` is refused unless it carries `--unhold` (it would not start it). A `--rollback` promotes the previous `release.env` including its hold state (so rolling back past the hold restores the Marketplace; intended and printed in the plan).
- Guard and lock: the helper workflow `kx-test-marketplace-hold.yml` (manual) runs the launch guard (target `kx-test:release-host`) before credentials, then `gha-kx-test-release.sh --hold|--unhold marketplace`, which takes the same S3 deploy lock and disk preflight as every release. It then checks the edge: after `hold` the readiness URL must stop answering 200, after `unhold` it must answer 200.
- During a hold, `gha-kx-test-release.sh` skips ONLY the clamd smoke (it execs into `platform-jobs`, which does not run), prints `SKIPPED (UNVERIFIED)` and does so only when the applied `release.env` records the hold. Run it after `--unhold`.

## How a window uses it (case F, H-x1, Business-only S0, G06 Business level)
1. Coordinator-approved window as in `scripts/failure-isolation/README.md` section 1 (claims row, mailbox, no other deploy). Note `fi-window.sh open --kind s3-lock` holds the deploy lock for its whole window, which blocks the hold and the releases: use the hold workflow BEFORE opening a lock window, or use `--kind deploy-slot`/`none` for the experiment.
2. Run `kx-test marketplace hold` with `action=hold`. Record run URL and `release.env` (key present).
3. Releases of Business products (and the Provider) through their normal `Deploy to kx-test` workflows. Their release step succeeds; the shared smoke suite (`scripts/kx-test-smoke.mjs`) still probes Marketplace hosts and will report FAIL rows for them while held. That is expected, record it; it is not changed here (a "Marketplace expected down" smoke mode needs a coordinator decision).
4. Run the case probes. Business-only journey S0 requires every Marketplace host to REFUSE the connection (`curl` failing); on TEST the CDN and edge still answer (an edge 5xx), so S0 as coded will refuse to start there. W163 owns that script; a status-aware S0 (5xx or no 200 = absent) is the proposed follow-up.
5. `kx-test marketplace hold` with `action=unhold`. Record the 200 on the Marketplace readiness URL.

## Reuse (nothing duplicated)
Lock, disk preflight, SSM apply and applied-state check: existing `gha-kx-test-release.sh` / `deploy.sh`. Launch guard: existing `launch-guard.mjs`. Window protocol, abort and recovery verification: AH-F1 `scripts/failure-isolation/*` (unchanged). Business-only profile and journey: W163 (unchanged).

## R3: who migrates the Provider schema on TEST (CODE-READ, host state UNVERIFIED)
- The Provider image (`kiorly-provider-services` `Dockerfile`, target `run`) has no entrypoint: `CMD node dist/main.js`. It never runs `prisma migrate deploy`. The compose `PRISMA_MIGRATE_ON_BOOT: "false"` on `platform-provider` is therefore inert. The Dockerfile names a `build` target as "the migration job", but `Deploy to kx-test` builds `target: run` only and no workflow, host script or compose service runs it. No Provider migration job was found anywhere in the Clinic, workspace, marketplace or provider-services workflows (provider-services CI migrates its own empty database for tests).
- The Marketplace image migrates on boot (`apps/api/docker-entrypoint.mjs`, `PRISMA_MIGRATE_ON_BOOT=true`, 8 bounded attempts).
- The TEST host renders `/opt/kx/env/platform.env` with `DATABASE_URL` for database `platform` (one database per product in `kx-render-env.sh`); `platform-provider` uses the same `env_file`. No separate Provider database appears in the tofu env or host scripts. So on TEST the Provider most likely shares the `platform` database with the Marketplace (UNVERIFIED: needs a read of the host env), although its own docs say its database must be separate (`docs/TWO_SERVICE_RUNBOOK.md`, `docs/MIGRATION_OWNERSHIP.md`).
- Consequence (CODE-READ): Provider tables arrive on TEST only through the Marketplace's own byte-identical migration copies, applied when the Marketplace container boots. A Provider-only migration that the Marketplace does not carry would not be applied by a Provider release; the Marketplace copy `20271231195800_provider_intake_nonce` exists, so the current set is covered. With the Marketplace held (H-x1) nothing migrates at all: a Provider release carrying a new migration would start on a schema without it and stay unready.
- Needed (decision, not done here): one explicit migration owner for the Provider schema on TEST (a one-shot migrate job from the `build` target in the release, or a Provider database plus job), then H-x1 can be run. Also the two ledgers must not meet in one database (`_prisma_migrations` of two repositories).

## Tests
`infra/tofu/deploy/scripts/test-marketplace-hold.sh` (called by `platform/test/compose-boot-config.test.ts`): 27 checks, 13 fail on the pre-change `deploy.sh`, `gha-kx-test-release.sh` and compose. `test-deploy-guards.sh` still passes except two pre-existing failures on main (radiology and dental "refused" cases now exit 0; not touched).
