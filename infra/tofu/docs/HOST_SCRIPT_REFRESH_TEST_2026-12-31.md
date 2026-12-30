# TEST host-script refresh (stale `/usr/local/lib/kx`) — governed runbook, PREPARED NOT EXECUTED

Author: `deepseek` (Q-533 / Q-794 follow-up; coordinator REQUEST `20261230T1609Z`). **Status: PREPARED, NOT RUN.** No AWS call, no SSM
command, no host change, no secret read, no LIVE touch, launch guard untouched. Evidence labels: CODE-READ (workspace `origin/main`
`4ccea5df`), FIXTURE_TESTED (offline tests), UNVERIFIED (host state — read with `--plan` first).

## 1. Cause and scope

The TEST host (`kx-test`, `i-0823d9ef0bcda4a52`, container `kx-test-postgres-1`) runs host scripts installed by cloud-init at first boot.
`user_data` has `ignore_changes`, so `deploy/host/*` and `deploy/env/*.template` never reach a running host by `tofu apply` or by a release
(RUNBOOK section 8 item 5). Measured by the coordinator (SSM invocation `94479f3c-aa97-485c-943c-ceb1687c4ffb`, run `52776361946`):
`/usr/local/lib/kx/kx-render-env.sh` is dated 3 Dec and does not derive `provider.env` / `marketplace.env` (Q-533), and the allowlist
templates are absent. The workspace `main` compose now expects `provider.env`; `kx-deploy.sh` stopped with
`env file /opt/kx/env/provider.env not found` and logged `release unhealthy`. Every TEST release from current workspace `main` fails the same
way until the host is refreshed.

This runbook refreshes **only** the host-side files installed into `/usr/local/lib/kx` (17 files) and their systemd unit copies in
`/etc/systemd/system` (5 units), from a pinned workspace SHA, with a backup first, a read-only plan, an idempotent apply, a dry-run names
comparison and a tested rollback. It changes no container, no image, no release pointer, no secret, no AWS resource, no cloud-init/tfvars.
TEST only: the script sources `/etc/kx/host.env` and refuses any `KX_ENV` other than `test`.

## 2. What is installed (from `infra/tofu/deploy/scripts/host-refresh-manifest.json`)

The manifest is generated from the pinned commit by `infra/tofu/deploy/scripts/kx-host-refresh-manifest.mjs` and lists the exact set
cloud-init installs (`infra/tofu/modules/stack/main.tf` `local.host_files`): 13 files from `deploy/host/` (all except
`cloud-init.yaml.tftpl` and `*.md`) plus 4 `deploy/env/*.template` allowlists. As prepared the manifest pins
**`4ccea5df98c1d3538923cb2ae3d73753ec5be712`** (17 files; sha256 per file in the manifest).

- Scripts (0755): `kx-backup.sh`, `kx-deploy.sh`, `kx-init-secrets.sh`, `kx-lib.sh`, `kx-mount-data.sh`, `kx-pg-reconcile.sh`,
  `kx-provider-split-env.sh`, `kx-render-env.sh`.
- Systemd units (0644, also copied to `/etc/systemd/system/`): `kx.service`, `kx-backup.service`, `kx-backup.timer`,
  `kx-deploy-poll.service`, `kx-deploy-poll.timer`.
- Env allowlists (0644, names only, never values): `provider.env.template`, `provider.per-domain.template`,
  `marketplace.env.template`, `marketplace.per-domain.template`.

Any other file found in `/usr/local/lib/kx` is reported as `LIVE_EXTRA` and **left untouched**. Files the host already has with different content
show as `DIFF`; the actual list depends on the host and is produced by `--plan` (names only). The expected minimum is `DIFF kx-render-env.sh` and
`MISSING` for the four templates / changed scripts; unit copies from 3 Dec show `UNIT_DIFF` / `UNIT_MISSING` by name.

## 3. Preconditions (coordinator)

1. Written window grant for this refresh (TEST only; one operation at a time). No deploy running: check `pgrep -af kx-deploy.sh` on the host
   (read-only) and that `/var/lock/kx-deploy.lock` is not held; the script does not stop or restart any service or container.
2. The pinned SHA is chosen and its manifest matches: `node infra/tofu/deploy/scripts/kx-host-refresh-manifest.mjs --ref <PIN> --out
   infra/tofu/deploy/scripts/host-refresh-manifest.json` must produce a diff-free file for the reviewed PR's pin (if `deploy/host` or
   `deploy/env` changed since `4ccea5df`, regenerate the manifest in a reviewed PR and use the new commit as `<PIN>`).
3. Tools on the coordinator side: `aws` (deploy-bucket upload + SSM), `git`, `jq`, `sha256sum`/`shasum`, bash. On the host: `jq`,
   `sha256sum`, `ssm-agent` run-as-root (all present by cloud-init packages).
4. Rollback is prepared in section 6 before anything is applied.

## 4. Steps (coordinator executes after one independent review; all names/hashes only)

All commands run from a **fresh workspace checkout at `<PIN>`** unless marked "runner". `<deploy-bucket>` is the deploy bucket from
`tofu output`/`release.env` (not written in this file); `<TEST-HOST-INSTANCE-ID>` is the existing TEST host id. Never paste env file contents
or values into chat, mailbox or logs.

### Step 0 — stage the pinned files and verify them (runner, read-only)

```bash
PIN=4ccea5df98c1d3538923cb2ae3d73753ec5be712
STAGE=$(mktemp -d)
for p in $(jq -r '.files[].path' infra/tofu/deploy/scripts/host-refresh-manifest.json); do git show "$PIN:$p" > "$STAGE/$(basename "$p")"; done
cp infra/tofu/deploy/scripts/kx-host-refresh.sh infra/tofu/deploy/scripts/kx-host-refresh-manifest.mjs infra/tofu/deploy/scripts/host-refresh-manifest.json "$STAGE"/
printf 'KX_ENV=test\n' > "$STAGE/.host.env.test"   # test-only stand-in so --verify-source can run off-host; never uploaded as a managed file
KX_REFRESH_HOST_ENV="$STAGE/.host.env.test" bash "$STAGE/kx-host-refresh.sh" --verify-source --source-dir "$STAGE" --manifest "$STAGE/host-refresh-manifest.json"
```
Expected: `SOURCE_SAME` for the 17 managed files, `SOURCE_IGNORED` for the four tooling/test files, final line
`source: expected=17 missing=0 mismatch=0 pinned=4ccea5df…`. Any `SOURCE_DIFF`/`SOURCE_MISSING`: STOP, nothing uploaded.

### Step 1 — upload the staged set to the deploy bucket (runner; host role can read the whole bucket)

```bash
aws s3 cp "$STAGE/" "s3://<deploy-bucket>/host-refresh/$PIN/" --recursive --only-show-errors
aws s3 ls "s3://<deploy-bucket>/host-refresh/$PIN/" | wc -l    # 21 objects expected (17 + 3 tooling + .host.env.test)
```
The `.host.env.test` is a non-secret file with one line; it is not a manifest name (`SOURCE_IGNORED` on the host too). No secret is uploaded.

### Step 2 — on the host: sync to a root-only dir and verify the source (read-only)

Send this via SSM RunCommand (`AWS-RunShellScript`, instance `<TEST-HOST-INSTANCE-ID>`, region `eu-central-1`) and wait with
`aws ssm wait command-executed`; read `[Status,StandardOutputContent,StandardErrorContent]`:
```bash
set -eu
D=/root/kx-host-refresh-4ccea5df
install -d -m 0700 "$D"
aws s3 sync "s3://<deploy-bucket>/host-refresh/4ccea5df/" "$D/" --only-show-errors
bash "$D/kx-host-refresh.sh" --verify-source --source-dir "$D" --manifest "$D/host-refresh-manifest.json"
```
Expected: `Status=Success`, `source: expected=17 missing=0 mismatch=0 pinned=4ccea5df…`. Any `SOURCE_DIFF`/`SOURCE_MISSING`: STOP.

### Step 3 — read-only plan of the host (before any change); review the names

Same SSM call with:
```bash
bash "$D/kx-host-refresh.sh" --plan --source-dir "$D" --manifest "$D/host-refresh-manifest.json"; echo rc=$?
```
Expected: `rc=1`; lines `DIFF <name> live=<12hex> pinned=<12hex>`, `MISSING <name> pinned=<12hex>`, `SAME <name> <12hex>`,
`UNIT_DIFF|UNIT_MISSING <unit>`, `LIVE_EXTRA <name> (not managed…)`, `ENVFILE <file> names=<n> (names only…)`, `RELEASE_LINK …`,
`RELEASE_ID …`, and the summary `plan: changes=<n> (file=<n> unit=<n|1>) same=<n> expected=17`. Review the names:
- expected to include `DIFF kx-render-env.sh` and `MISSING`/`DIFF` on the four templates and any script changed since the host's 3 Dec install;
- `changes` includes exactly the manifest files whose content/mode differs; `UNIT_MISSING`/`UNIT_DIFF` lists the unit copies to refresh;
- `LIVE_EXTRA` files are left untouched. A file you did not expect, or `ENVFILE` counts that look wrong: STOP and report names only.

### Step 4 — apply (backup first, idempotent, verified); then prove idempotency

Same SSM call with:
```bash
bash "$D/kx-host-refresh.sh" --apply --source-dir "$D" --manifest "$D/host-refresh-manifest.json"; echo rc=$?
```
Expected: `rc=0`; `backup: /var/backups/kx-host-refresh/<UTCstamp> (lib, units, env, release.txt) - root-only`;
`INSTALLED <name> mode=<0xxx> sha256=<12hex>` lines; `unit_daemon_reload=ok` (or `skipped` only when the override dir is used);
`applied: updated=<n> installed=<n> units_changed=1 backup=…`; note that no container/env/release was changed and no service restarted.
Then re-plan and re-apply:
```bash
bash "$D/kx-host-refresh.sh" --plan --source-dir "$D" --manifest "$D/host-refresh-manifest.json"; echo plan_rc=$?   # 0; changes=0 … same=17
bash "$D/kx-host-refresh.sh" --apply --source-dir "$D" --manifest "$D/host-refresh-manifest.json"; echo apply_rc=$?  # 0; "already in sync: nothing to do"
```
Expected: `plan_rc=0` with `plan: changes=0 (file=0 unit=0) same=17 expected=17`; second apply prints `already in sync: nothing to do` and
creates no second backup. The backup contains the previous `lib/` (all files, including any `LIVE_EXTRA`), `units/` (the old unit copies),
`env/` (the previous `/opt/kx/env`, root-only) and `release.txt` (release link/id, manifest sha256, pinned commit — names only).

### Step 5 — dry-run render into a root-only temp dir; compare variable NAMES only

Same SSM call with:
```bash
TS=$(date -u +%Y%m%dT%H%M%SZ)
bash "$D/kx-host-refresh.sh" --verify-render --tmp-dir "/root/kx-env-dryrun-$TS"; echo rc=$?
```
Expected: `rc=0`; `render_names <file> live=<n> dry=<m> added=[names] removed=[names]` for every rendered file, then
`verify_render: done (names only; temp dir removed)`. Names only — the temp dir is removed before exit (also on renderer failure). Expected
minimum: `provider.env` and `marketplace.env` were never rendered by the old host script, so they show `live=0` and `added=[…]` (the
allowlist names present in the platform union); `edge.env`, `postgres.env` and the product env files should show `added=[] removed=[]`. Any
`removed=[…]` or unexpected `added` names on the existing product files: STOP and report the names only (no values). If the renderer fails
(`render_dry_run=failed rc=<n>`), STOP; nothing live was written.

### Step 6 — first release after the refresh (separate action; not part of `--apply`)

Run the normal MP `Deploy to kx-test` on `main` (platform image built from MP `531602fa`+ containing `main-control-plane.js`) and confirm
`ci-required` green / release success; `https://admin.test.kiorly.com/build-id.json` and `/api/v1/health/ready` must be green. Only after a
successful release may WS PR 660 be undrafted/merged with its first release `--tag platform=<tag>` (hold per ruling `1137Z`). The refresh
itself does not deploy and changes no flag.

### Step 7 — evidence and cleanup

Record (names/hashes only): `--verify-source` line; pre-apply `--plan` output; backup stamp/path; `--apply` summary; post-apply `--plan`
(`changes=0`); second `--apply` (`already in sync`); `--verify-render` lines; first-release verdict. Remove the root-only staging dirs
`/root/kx-host-refresh-4ccea5df` and any `/root/kx-env-dryrun-*` after the window (none holds a secret except transient rendered env files,
which the script removes; the S3 staging prefix contains no secret and may be deleted by the coordinator:
`aws s3 rm --recursive s3://<deploy-bucket>/host-refresh/4ccea5df/`). Never paste env values; never write account or instance ids in public files.

## 5. What this does not change

No container start/stop/restart, no image pull, no release pointer, no `/opt/kx/env` file (the refresh only backs it up), no secret value,
no AWS resource/policy, no cloud-init/user_data, no launch guard, no LIVE/huawei/pilot. The refreshed scripts take effect on the next
`kx-deploy` run; a refresh alone does not make a release succeed until the coordinator runs step 6.

## 6. Rollback (tested offline; run by the coordinator)

- **Undo the refresh before any release:** on the host
  `bash "$D/kx-host-refresh.sh" --rollback <stamp> --manifest "$D/host-refresh-manifest.json"` with `<D>` the root-only staging dir and
  `<stamp>` the backup name from Step 4. Expected `rc=0` and
  `rollback: stamp=<stamp> lib_restored=<n> env_restored=<n> units_restored=<n> mismatches=0`; files the refresh added (templates that
  were missing before) are removed by name; unit copies are restored and `daemon-reload` runs; the env dir from before the rollback is kept
  root-only at `/var/backups/kx-host-refresh/pre-rollback-<stamp>-env` (names only in output). The manual backup is never deleted by the script.
- **A release after the refresh failed:** first `--rollback <stamp>` as above; then re-apply the previous release bundle with
  `bash /usr/local/lib/kx/kx-deploy.sh --rollback` (previous `releases/previous`; the old scripts expect the old compose shape) or roll the
  release forward with a fixed bundle. Confirm containers healthy and `/api/v1/health/ready` green; record the release pointer before/after.
- **Worst case:** the backup directory `/var/backups/kx-host-refresh/<stamp>` is complete and root-only: `lib/` (every previous
  `/usr/local/lib/kx` file), `units/` (previous unit copies), `env/` (previous `/opt/kx/env`). Restoring is `--rollback <stamp>`. Do not edit
  files under `/opt/kx/releases/current` during a window.

## 7. Proposal — keep host scripts in sync from the release path (separate PR, not in this change)

Problem: host scripts only arrive through cloud-init (`user_data`), which is frozen on a running host; every deploy/host or allowlist change
currently needs a manual refresh or host replacement (RUNBOOK section 8). Proposal (one reviewed PR after this refresh proves the path):

1. **Bundle:** `gha-kx-test-release.sh` (already built from a pinned workspace SHA) also uploads `releases/<id>/host/` = the 17 files from the
   same pinned SHA plus `host/manifest.json` (the same schema as `host-refresh-manifest.json`).
2. **Apply in `kx-deploy.sh`:** after syncing the release and before `docker compose up`, verify `host/manifest.json` against the bundle
   files (sha256), copy the current `/usr/local/lib/kx` and `/etc/systemd/system/kx*.{service,timer}` to
   `/opt/kx/releases/current/host-backup/` (root-only), then install changed files atomically with modes and `systemctl daemon-reload` when
   units change. Any manifest/verify failure stops the deploy before any container is touched (fail closed, the old bundle stays live).
3. **Rollback:** `kx-deploy --rollback` restores the previous release's `host/` files (or its `host-backup/`) the same way, so scripts and
   compose always roll back together.
4. **Guardrails/tests:** reuse `kx-host-refresh.sh` code paths (manifest verification, backup, atomic install, names-only output) in a
   `release-protect-selftest` case; release manifest records `host_scripts_sha256`; first boot still uses cloud-init (no change to
   `user_data`).
5. **Why not host replacement:** RUNBOOK section 8 replacement reattaches the data volume and causes downtime for a 17-file script update;
   the bundle approach makes future `deploy/host`/allowlist changes a normal release with atomic rollback.

## 8. Tests (offline, FIXTURE_TESTED)

`node --test infra/tofu/deploy/scripts/kx-host-refresh.test.mjs` — 9 cases: manifest matches the working tree (17 files from
`deploy/host` + `deploy/env` templates); generator rebuilds it from the pinned commit; `--verify-source` accepts/refuses tampered files;
`--plan` is read-only and names-only (DIFF/MISSING/SAME/UNIT_MISSING/LIVE_EXTRA/ENVFILE/RELEASE_ID); non-test `KX_ENV` refused (exit 2);
`--apply` backs up first, installs atomically with modes and unit copies, verifies, is idempotent (second run: no backup, no changes),
never prints synthetic secret sentinels; `--rollback` restores the exact pre-refresh lib/env/units and removes files the refresh added;
`--verify-render` compares variable NAMES only and removes the root-only temp dir (and refuses unsafe temp dirs); a failing renderer is
reported without values and cleans up. CI: `release-protect-selftest` runs the test and `bash -n` on the script.
