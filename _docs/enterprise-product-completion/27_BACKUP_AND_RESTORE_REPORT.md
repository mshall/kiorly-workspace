# Backup and restore report — Enterprise programme (AWS TEST)

**Agent:** 10  
**As of:** 2026-12-14  
**Scope:** AWS TEST `eu-central-1` (Clinic App Runner + RDS). **Not** a live restore rehearsal unless explicitly scheduled (NH-018).

## Status summary

| Item | Status | Evidence |
|------|--------|----------|
| SC-08 runbook + script present | **BUILT** | `kiorly-clinic/scripts/backup-restore-drill.sh` |
| Dry-run (artefacts only) | **PASS** | `backup-restore-drill.sh --mode dry-run` 2026-12-14 |
| Isolated TEST RDS restore rehearsal | **UNVERIFIED** | Not executed this session |
| Quarterly Frankfurt drill (production pilot RDS) | **pending** | `Docs/SC08_BACKUP_RESTORE_DRILL_REPORT.md` row Q4 pending NH-018 |
| RPO ≤ 24h / RTO ≤ 8h | **UNVERIFIED** | No timed restore in this programme wave |

## Policy (Dr Ahmed / shared TEST host)

- Post-deploy **DbSeedFn** is incremental only — never wipe patients, documents, or S3 uploads for existing tenants (`aws-deploy-data-safety` rule).
- Restore drills use a **temporary** RDS instance from automated backup or PITR; destroy after `health/ready` smoke; **never** promote restore instance to production or shared TEST writer without founder approval.
- Agent 10 did **not** run `aws` restore commands against live stacks in this session.

## Dry-run output (2026-12-14)

```
PASS: SC-08 dry-run — runbook, report template, and script present (region=eu-central-1)
```

## Intended rehearsal steps (operator)

1. `./scripts/backup-restore-drill.sh --mode aws` (requires AWS creds + approval).
2. On restore instance: `npx prisma@7 migrate deploy` (apps/api) against restore `DATABASE_URL`.
3. Smoke: `curl …/api/v1/health/ready` → `database: ok` (synthetic login optional).
4. Record RPO/RTO in [`Docs/SC08_BACKUP_RESTORE_DRILL_REPORT.md`](../../../kiorly-clinics-management/Docs/SC08_BACKUP_RESTORE_DRILL_REPORT.md) drill log table.
5. Tear down restore instance.

## Matrix linkage

- `24_ENTERPRISE_E2E_MATRIX.json` → **E70** Backup / restore quarterly drill: **NOT_RUN** (dry-run evidence only).

## Open gaps

1. No isolated TEST-only restore proof separate from shared kx-test RDS (if Clinic shares DB with pilot org, rehearse on a cloned snapshot only).
2. S3 uploads bucket (`ApiUploadsBucket`, `RemovalPolicy.RETAIN`) — restore drill must not `aws s3 rm` patient/encounter prefixes.
3. Coordinate with Agent 1 for deploy window if a TEST restore rehearsal is scheduled.