# PostgreSQL major upgrade 16 to 18: TEST runbook (W216, 24 Dec 2026)

Status: PREPARED, NOT EXECUTED. Nothing in this document has run. Evidence labels: MEASURED (read-only AWS CLI, 24 Dec 2026), CODE-READ (this repo), FIXTURE_TESTED (local containers, synthetic data), UNVERIFIED (must be proven in the TEST rehearsal).

Founder decision (24 Dec 2026): upgrade every dependency including real Postgres; verify on TEST first (snapshot, rollback), then live. Execution waits for the coordinator's written go. The live upgrade needs a second written go after TEST is proven (section 9).

## 1. Target version: 18, not 19 (MEASURED)
- `aws rds describe-db-engine-versions --engine postgres --include-all` and `--engine aurora-postgresql --include-all` in eu-central-1: highest offered is **18.7** (RDS default version 18.3). No 19.x entry exists for either engine. Parameter-group families offered: postgres11 to postgres18.
- Docker Hub already has `postgres:19-alpine`; that is not a reason to run 19 anywhere that must match RDS. Rule: CI, dev and TEST run the same major as the highest RDS offers (18) until RDS lists 19; then repeat this exercise (one more major, same method).
- Direct upgrade path from 16.13: valid targets include 17.9 to 17.12 and 18.3, 18.4, 18.6, 18.7 (`ValidUpgradeTarget`, all `IsMajorVersionUpgrade=true`), so 16 to 18 is one step on RDS.
- Extensions the apps create (CODE-READ, `CREATE EXTENSION` in migrations): `pg_trgm` (Clinic, marketplace, lab, pharmacy) and `btree_gist` (marketplace, dental, radiology). Both are bundled contrib modules offered by RDS 18. No PostGIS, pgvector, pgcrypto, uuid-ossp. No Prisma `postgresqlExtensions` preview feature in any `schema.prisma`. Orthanc (DICOM index) uses its own database on the TEST host cluster.
- Migrations apply cleanly on 18.7 for Clinic (307), marketplace (231), lab (80) (FIXTURE_TESTED, raw psql replay). Account replay fails identically on 16 and 18 (tables created outside the migrations folder), so it says nothing about the version.

## 2. What actually runs where (MEASURED / CODE-READ)
| Place | Engine | Notes |
|---|---|---|
| kx-test databases (platform, passport, pharmacy, lab, radiology, dental, split_*, orthanc, hub) | **Container `postgres:16-alpine` on the kx-test host**, compose project `kx-test`, data on the encrypted data volume at `/srv/kx/pgdata` (20 GB), profile `localdb` | Not RDS. Dumps daily 01:30 UTC to the backup bucket; volume snapshot daily 02:15 UTC (7 days) |
| Clinic pilot (CDK stack) | RDS PostgreSQL 16.13, db.t4g.micro, single-AZ, gp2 20 GB, encrypted, custom parameter group (`timezone` only), 35-day backups, deletion protection on | Second CDK instance is a demo stack (1-day backups). Both in the same AWS account as kx-test. Nothing was modified |
| OpenTofu `product-stack` module | `db.engine_version` default `"16"` (clinic prod and staging tfvars `"16"`), parameter-group family derived from the major | Only used if a product runs on RDS (managed mode); kx-test uses host mode |
| CI and dev compose | `postgres:16` or `16-alpine`, one `postgres:17` | Moved to 18 by the W216 PRs, one per repo |

Cost delta: **zero for the engine**. Same instance class and storage. Temporary: one manual volume snapshot and one throw-away rehearsal container on the existing host (no new instance, no new RDS). For live RDS the rehearsal restore instance is one db.t4g.micro for a few hours (estimate, well under USD 1) and a blue/green deployment would double instance hours for its life (not used, section 8).

## 3. Method for TEST (host container): dump and restore into a new data directory
Chosen over `pg_upgrade --link` and over in-place image bump:
- The old data directory is never modified, so rollback is "start the old container on the old directory" (seconds, no restore).
- `pg_upgrade` needs both major-version binaries in one image (no official image), custom build.
- An in-place image bump simply fails: PostgreSQL refuses to start a 16 data directory with 18 binaries. **Never change only the image tag in `docker-compose.yml` of the deploy compose**: the next release would crash-loop the database. The deploy compose therefore stays on 16 until the cutover step.
- The data set is small (20 GB volume, daily dumps already run), so downtime is minutes (estimate 5 to 15 minutes, UNVERIFIED, measured in the rehearsal).
- Keep the Alpine variant (musl). A Debian-based image has different collation behaviour and would silently change index ordering for text indexes.
- PG 18 images keep data in a versioned subdirectory: mount the parent (`/srv/kx/pgdata18:/var/lib/postgresql`), not `.../data`.

Blue/green and RDS in-place are RDS-only mechanisms and do not apply to the host container.

## 4. Pre-checks (read-only, run first)
1. Written go from the coordinator for the TEST upgrade window (nothing is executed without it). Check `gh run list` for any running deploy; one deploy at a time; hold `kx-deploy-poll.timer` for the window.
2. Latest backup exists and is restorable: newest `dumps/test/<db>/<date>.sql.gz` for every database in `KX_DATABASES`, `BackupOk` metric = 1, and the section 7 drill of `RUNBOOK.md` was done within the quarter.
3. Disk: `df -h /srv/kx` must show free space of at least 2.5 times the sum of `pg_database_size` (old directory stays, new directory plus dump staging are added). If not, extend the data volume first (separate change).
4. Inventory: `docker exec kx-test-postgres-1 psql -U postgres -Atc "select datname from pg_database"`, `select extname, extversion from pg_extension` in every database, `select rolname from pg_roles` (includes `rm_app`, `kd_app`), `show data_checksums`, `show server_encoding`, `show lc_collate`. Save the output in the change record.
5. Record row-count baseline per database (section 7 query) and the `/api/v1/health/ready` result of every service.
6. Application compatibility: every product CI is green on `postgres:18` (W216 PRs merged). Prisma 7.10 support for 18 is proven only by those CI runs (UNVERIFIED until merged).

## 5. Fresh manual snapshot (rollback anchor, TEST only, done at go time)
1. Volume snapshot of the kx-test data volume (`aws ec2 create-snapshot`, tag `purpose=pg18-upgrade`, `env=test`); wait for `completed`. Record the snapshot id.
2. Logical dumps: run `systemctl start kx-backup.service` once and confirm `BackupOk=1`; additionally `pg_dumpall --globals-only` to the staging directory (roles and password hashes are not in the per-database dumps).
3. Never delete the snapshot until the cutover has soaked for 7 days.

## 6. Cutover (maintenance window, off-hours Cairo time)
All commands run on the host through SSM, container name `kx-test-postgres-1`.
1. Stop `kx-deploy-poll.timer` and `kx-backup.timer`. Stop the application containers (`docker compose stop` for every service except `postgres`, plus `platform-jobs`) so no write happens. Note the start time.
2. Final dump from the old server into `/srv/kx/upgrade-staging`: globals (`pg_dumpall -U postgres --globals-only`) and per database `pg_dump -U postgres -Fc <db>` (custom format, restorable in parallel). Copy to the backup bucket too.
3. `docker compose stop postgres` (old container, 16). The directory `/srv/kx/pgdata` is now frozen and stays untouched until the soak ends.
4. Create `/srv/kx/pgdata18` (mode 700). Start a one-off `postgres:18-alpine` on it with the same `postgres.env`, `command` flags as the deploy compose, mounted at `/var/lib/postgresql`. Wait for `pg_isready`.
5. Restore: globals first (`psql -U postgres -f globals.sql`), then per database `createdb -O <db> <db>` and `pg_restore -U postgres -d <db> --no-owner --role=<db> -j 2 <dump>`. Extensions come from the dump (`pg_trgm`, `btree_gist` are contrib in the alpine image: confirm with `select * from pg_available_extensions`).
6. Statistics are not carried by a dump: `vacuumdb -U postgres --all --analyze-in-stages`.
7. Validate (section 7) while the new server is still isolated. Any mismatch: stop, go to section 10.
8. Stop the one-off container. Ship the cutover release: a normal release through `deploy.sh test` / `gha-kx-test-release.sh` with the workspace PR that changes `infra/tofu/deploy/compose/docker-compose.yml` postgres to `image: postgres:18-alpine` and `volumes: ["/srv/kx/pgdata18:/var/lib/postgresql"]` (that PR is prepared at go time, not before; `kx-pg-reconcile.sh` re-asserts roles and passwords on the first deploy).
9. Smoke (section 7), restart `kx-backup.timer` and `kx-deploy-poll.timer`, run one manual backup and confirm `BackupOk=1` (proves `pg_dump 18` against the new server through the existing script).

## 7. Validation queries and smoke
Per database, on source (before) and target (after), compare:
```sql
-- exact row counts of all user tables
select schemaname||'.'||relname as t,
       (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', schemaname, relname), false, true, '')))[1]::text::bigint as rows
from pg_stat_user_tables order by 1;
-- schema parity
select count(*) from information_schema.columns where table_schema not in ('pg_catalog','information_schema');
select count(*) from pg_indexes where schemaname not in ('pg_catalog','information_schema');
select extname, extversion from pg_extension order by 1;
select count(*) from pg_constraint;
select version();
```
Prisma state: `select count(*), max(finished_at) from _prisma_migrations where finished_at is not null` equal on both sides, and `prisma migrate status` (or the product's migrate dry run) reports no pending migration.
Smoke: section 6 of `RUNBOOK.md` for every product (`/api/v1/health/live` and `/ready` must report database ok), then the product synthetic journeys the release workflow already runs, plus one write and read per product, and a RLS check for radiology and dental (`set local role rm_app` / `kd_app` works).

## 8. RDS (Clinic pilot, live): method decision and parameter changes (prepared, not executed)
- Method: **in-place major upgrade with a manual snapshot first** (`aws rds modify-db-instance --engine-version 18.7 --allow-major-version-upgrade --db-parameter-group-name <new postgres18-family group> --apply-immediately` in the window). Reasons (evidence): direct 16.13 to 18.7 is a valid upgrade target; single-AZ db.t4g.micro with 20 GB means a few minutes of downtime; blue/green would double instance hours and still cut over with a short outage; dump/restore adds hours of data movement for no benefit at this size.
- Parameter group: the current custom group has family postgres16 and only `timezone=Europe/Berlin`. A new group in family `postgres18` with the same `timezone` must exist before the modify call (family cannot change in place). In IaC: CDK `PostgresEngineVersion.VER_16` appears twice in `infra/src/kiorly-clinics-management-stack.ts` (instance and parameter group); whether the pinned `aws-cdk-lib` already has `VER_18` is UNVERIFIED. OpenTofu `engine_version = "18"` derives the family.
- Extensions after the engine upgrade: `ALTER EXTENSION pg_trgm UPDATE; ALTER EXTENSION btree_gist UPDATE;` then `ANALYZE` (RDS runs the upgrade with `pg_upgrade`: statistics are kept in 18 but always analyze).
- Pre-upgrade check: RDS runs its own prechecks and writes `PrePgUpgrade` logs; reg data types, unsupported extensions or prepared transactions fail it before any change. Read the log before the window.
- Deletion protection stays on. Do not touch the demo instance in the same change.
- Pending maintenance (an OS update and a 16.13.R2 patch are already queued, MEASURED): not applied by this work; the coordinator decides whether they ride along.
- Expected downtime: a few minutes (estimate, UNVERIFIED; measured by restoring the latest automated snapshot to a throw-away instance and upgrading that copy first).

## 9. Founder and coordinator gates
- Pre-approved by the founder (24 Dec 2026, recorded in memory and the register): upgrade all dependencies including Postgres, verify on TEST first, then live.
- TEST: the coordinator's written go starts section 5 and 6. Agents never start them on their own.
- Live (Clinic pilot RDS, Dr Ahmed's data): a second written go from the coordinator after TEST has soaked and the rehearsal restore of a live snapshot has been upgraded successfully; off-hours Cairo time; fresh manual snapshot right before; roll back on the first failed check. No agent works on live data: the modify call is made by a human or by the deploy path with MFA-gated credentials, never by an agent with a standing key. Deploy-guard and launch-gate files are not weakened for this.

## 10. Rollback
TEST host container:
1. Stop the new server and the application containers. Revert the compose PR (image `postgres:16-alpine`, volume `/srv/kx/pgdata:/var/lib/postgresql/data`) and release it, or start the old container by hand on the untouched `/srv/kx/pgdata`. Data written after the cutover is lost; if that matters, dump it from 18 first and replay it by hand.
2. If the old directory was damaged: restore the volume snapshot to a new volume in the same AZ (section 7 of `RUNBOOK.md`: stop stack, detach, attach at `/dev/sdf`, start) or restore the per-database dumps into a fresh 16 cluster.
3. Validate with section 7 and file the result.
RDS (live, later): a major upgrade cannot be reversed in place. Restore the pre-upgrade manual snapshot to a **new** instance (same class, subnet group, security groups, parameter group of the old family), run the validation queries, then repoint the application (CDK/OpenTofu endpoint, secret or DNS), keep the upgraded instance until the check is done. Rehearse this once on a throw-away copy before the live window.

## 11. Go / no-go questions for the coordinator
1. Go to execute the TEST rehearsal now (restore latest dumps into a throw-away `postgres:18-alpine` container on the kx-test host, no change to the live containers)?
2. Go to execute the TEST cutover in a named off-hours window, with the snapshot and dump steps of section 5?
3. Confirm target 18 (19 is not offered by RDS) and that CI/dev/TEST follow RDS, not Docker Hub?
4. Is `pharmacy`, `radiology` and the isolated Keycloak dev compose in the CI switch too (still on 16 after W216, not in the assigned list)?
5. After TEST soak: second written go for the live RDS upgrade, and who performs the MFA-gated modify call?
