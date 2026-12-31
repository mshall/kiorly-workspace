# TEST host-script refresh (stale `/usr/local/lib/kx`) — governed runbook, PREPARED NOT EXECUTED

Author: `deepseek` (Q-533 / Q-794 follow-up; coordinator REQUEST `20261230T1609Z`). **Status: PREPARED, NOT RUN.** No AWS call, no SSM
command, no host change, no secret read, no LIVE touch, launch guard untouched. Evidence labels: CODE-READ (workspace `origin/main`
`11b69d43`), FIXTURE_TESTED (offline tests), UNVERIFIED (host state — read with `--plan` first).

**Rev 2** (after independent review `claude-review-worker-ws661` at `24c851b54`): one S3 staging prefix (`host-refresh/11b69d43/`)
everywhere; tooling comes from the reviewed PR 661 head/merge commit (`TOOLING_SHA`), payload from the pinned commit (`PIN`); literal SSM
`send-command` blocks with a `run_ssm` helper and `D` defined inside every remote command; rollback restores the exact env tree (subdirs +
dotfiles); `--verify-render` prints only names matching `^[A-Z][A-Z0-9_]*=`; `--apply`/`--rollback` take the deploy lock via `flock(1)`;
failed apply restores the pre-refresh state exactly.

**Workflow route (Q-861 follow-up, see `HOST_SCRIPT_REFRESH_WORKFLOW_ROUTE_2026-12-31.md`).** When the coordinator cannot run SSM/S3
directly, the manual `kiorly-marketplace/.github/workflows/kx-test-host-refresh.yml` workflow runs this runbook's Steps 0-5 through the
existing GitHub OIDC deploy role (`mode=plan` read-only, then `mode=apply` with `plan_run_id`). Because that role can write S3 objects only
under `releases/*` and `locks/gha-deploy.lock`, that route stages the payload under **`releases/host-refresh/11b69d43/stage/`** (not
`host-refresh/11b69d43/`) and stores its plan marker under `releases/host-refresh/11b69d43/`; all host-side commands, `D`, the backup dir
and rollback are unchanged. The literal commands below remain the direct-SSM route.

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
TEST only: the script sources `/etc/kx/host.env` and refuses any `KX_ENV` other than `test`. `/etc/kx/host.env` itself is also
cloud-init-only and is **not** refreshed here (see sections 3 and 5).

## 2. What is installed (from `infra/tofu/deploy/scripts/host-refresh-manifest.json`)

The manifest is generated from the pinned commit by `infra/tofu/deploy/scripts/kx-host-refresh-manifest.mjs` and lists the exact set
cloud-init installs (`infra/tofu/modules/stack/main.tf` `local.host_files`): 13 files from `deploy/host/` (all except
`cloud-init.yaml.tftpl` and `*.md`) plus 4 `deploy/env/*.template` allowlists. As prepared the manifest pins
**`11b69d431fe5210b226e641b3248c0f4d082e1b7`** (17 files; sha256 per file in the manifest).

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
   (read-only). `--apply` and `--rollback` themselves take `/var/lock/kx-deploy.lock` with `flock -n` and exit 3 if a deploy holds it
   (`lock: acquired /var/lock/kx-deploy.lock` on success); the script does not stop or restart any service or container.
2. The pinned SHA is chosen and its manifest matches: `node infra/tofu/deploy/scripts/kx-host-refresh-manifest.mjs --ref <PIN> --out
   infra/tofu/deploy/scripts/host-refresh-manifest.json` must produce a diff-free file for the reviewed PR's pin (if `deploy/host` or
   `deploy/env` changed since `11b69d43`, regenerate the manifest in a reviewed PR and use the new commit as `<PIN>`).
3. Tools on the coordinator side: `aws` (deploy-bucket upload + SSM), `git`, `jq`, `sha256sum`/`shasum`, bash. On the host: `jq`,
   `sha256sum`, `flock` (util-linux), `ssm-agent` run-as-root (all present by cloud-init packages).
4. Rollback is prepared in section 6 before anything is applied.
5. `/etc/kx/host.env` facts are reviewed from the `--plan` output (`HOST_ENV_FILE` / `HOST_ENV_FACTS`: `KX_ENV`, `KX_DB_MODE`, count of
   `KX_PRODUCTS`, count of `KX_DATABASES`). That file is cloud-init-only too and is **not** updated by this refresh; if it is stale or wrong
   (for example a missing product/database), STOP and handle it as a separate reviewed action.

## 4. Steps (coordinator executes after one independent review; all names/hashes only)

**Runner checkout (tooling) vs payload (pinned).** Run all runner commands from a workspace checkout at the reviewed PR 661 head or its
merge commit (`TOOLING_SHA`); the tooling files (`kx-host-refresh.sh`, `kx-host-refresh-manifest.mjs`, `host-refresh-manifest.json`) do
**not** exist at `PIN`. Payload files are read from the pinned commit with `git show "$PIN:<path>"`; the manifest's `pinnedCommit` stays
`11b69d431fe5210b226e641b3248c0f4d082e1b7`. Check both before staging:
`git cat-file -e "$TOOLING_SHA:infra/tofu/deploy/scripts/kx-host-refresh.sh"` and `git cat-file -e "$PIN:infra/tofu/deploy/host/kx-render-env.sh"`.
Variables do not persist between runner shells: re-paste the block that defines them in every new shell. `<deploy-bucket>` is the deploy
bucket from `tofu output`/`release.env` (not written in this file); `<TEST-HOST-INSTANCE-ID>` is the existing TEST host id. Never paste env
file contents or values into chat, mailbox or logs.

### Step 0 — stage the pinned files and the reviewed tooling; verify them (runner, read-only)

```bash
cd <workspace checkout at TOOLING_SHA>
PIN=11b69d431fe5210b226e641b3248c0f4d082e1b7
SHORT=11b69d43
TOOLING_SHA=$(git rev-parse HEAD)
git cat-file -e "$TOOLING_SHA:infra/tofu/deploy/scripts/kx-host-refresh.sh" || echo "STOP: TOOLING_SHA lacks the refresh tooling"
git cat-file -e "$PIN:infra/tofu/deploy/host/kx-render-env.sh" || echo "STOP: PIN lacks the payload"
STAGE="${TMPDIR:-/tmp}/kx-host-refresh-stage-$SHORT"
rm -rf "$STAGE" && mkdir -m 700 "$STAGE"
for p in $(jq -r '.files[].path' infra/tofu/deploy/scripts/host-refresh-manifest.json); do git show "$PIN:$p" > "$STAGE/$(basename "$p")"; done
cp infra/tofu/deploy/scripts/kx-host-refresh.sh infra/tofu/deploy/scripts/kx-host-refresh-manifest.mjs infra/tofu/deploy/scripts/host-refresh-manifest.json "$STAGE"/
printf 'KX_ENV=test\n' > "$STAGE/.host.env.test"   # test-only stand-in so --verify-source can run off-host; never uploaded as a managed file
KX_REFRESH_HOST_ENV="$STAGE/.host.env.test" bash "$STAGE/kx-host-refresh.sh" --verify-source --source-dir "$STAGE" --manifest "$STAGE/host-refresh-manifest.json"
```

Expected: `SOURCE_SAME` for the 17 managed files, `SOURCE_IGNORED` for the 3 copied tooling files in the staging dir (`kx-host-refresh.sh`,
`kx-host-refresh-manifest.mjs`, `host-refresh-manifest.json`; the `.host.env.test` dotfile is ignored too, but the shell glob does not list
dotfiles so it produces no line), final line
`source: expected=17 missing=0 mismatch=0 pinned=11b69d43…`. Any `SOURCE_DIFF`/`SOURCE_MISSING`: STOP, nothing uploaded.

### Step 1 — upload the staged set to the deploy bucket (runner; same prefix as every later step)

```bash
PIN=11b69d431fe5210b226e641b3248c0f4d082e1b7
SHORT=11b69d43
STAGE="${TMPDIR:-/tmp}/kx-host-refresh-stage-$SHORT"
BUCKET=<deploy-bucket>
aws s3 cp "$STAGE/" "s3://$BUCKET/host-refresh/$SHORT/" --recursive --only-show-errors
aws s3 ls "s3://$BUCKET/host-refresh/$SHORT/" | wc -l    # 21 objects expected (17 managed + 3 tooling + .host.env.test)
```

The staging prefix is `host-refresh/11b69d43/` (`SHORT=11b69d43`), the same prefix Steps 2–5 sync from and Step 7 removes. The
`.host.env.test` is a non-secret file with one line; it is not a manifest name (ignored by the manifest check; as a dotfile it is not listed by the shell glob, so it produces no `SOURCE_IGNORED` line). No secret is uploaded.

### SSM runner preamble (paste at the top of the runner shell for Steps 2–5 and for the rollback command)

```bash
HOST=<TEST-HOST-INSTANCE-ID>
REGION=eu-central-1
run_ssm() {
  local cid json
  json=$(jq -cn --args '$ARGS.positional' -- "$@") || return 1
  cid=$(aws ssm send-command --region "$REGION" --instance-ids "$HOST" --document-name AWS-RunShellScript \
        --parameters "{\"commands\":$json}" --query 'Command.CommandId' --output text) || return 1
  echo "command-id=$cid"
  aws ssm wait command-executed --region "$REGION" --command-id "$cid" --instance-id "$HOST" >/dev/null 2>&1 || true
  aws ssm get-command-invocation --region "$REGION" --command-id "$cid" --instance-id "$HOST" \
        --query '[Status,StandardOutputContent,StandardErrorContent]' --output text
}
```

`run_ssm` builds the AWS `--parameters '{"commands":[...]}'` JSON from its arguments (one argument = one remote shell line) and prints
`[Status, StandardOutputContent, StandardErrorContent]`. Each `run_ssm` call is a **new remote shell**: every remote block below defines
`D=/root/kx-host-refresh-$SHORT` (`/root/kx-host-refresh-11b69d43`) itself.

### Step 2 — on the host: sync to a root-only dir and verify the source (read-only)

```bash
run_ssm 'set -eu' 'D=/root/kx-host-refresh-11b69d43' 'install -d -m 0700 "$D"' \
  'aws s3 sync "s3://<deploy-bucket>/host-refresh/11b69d43/" "$D/" --only-show-errors' \
  'bash "$D/kx-host-refresh.sh" --verify-source --source-dir "$D" --manifest "$D/host-refresh-manifest.json"'
```

Expected: `Status=Success`, `source: expected=17 missing=0 mismatch=0 pinned=11b69d43…`, and `SOURCE_IGNORED` for the 3 copied tooling files.
Any `SOURCE_DIFF`/`SOURCE_MISSING`: STOP.

### Step 3 — read-only plan of the host (before any change); review the names

```bash
run_ssm 'D=/root/kx-host-refresh-11b69d43' \
  'bash "$D/kx-host-refresh.sh" --plan --source-dir "$D" --manifest "$D/host-refresh-manifest.json"; echo rc=$?'
```

Expected: `rc=1`; lines `DIFF <name> live=<12hex> pinned=<12hex>`, `MISSING <name> pinned=<12hex>`, `SAME <name> <12hex>`,
`UNIT_DIFF|UNIT_MISSING <unit>`, `LIVE_EXTRA <name> (not managed…)`, `ENVFILE <file> names=<n> (names only…)`,
`HOST_ENV_FILE <path> (cloud-init only; NOT refreshed by this script)`,
`HOST_ENV_FACTS KX_ENV=test KX_DB_MODE=<mode> KX_PRODUCTS=<n> KX_DATABASES=<n>`, `RELEASE_LINK …`, `RELEASE_ID …`, and the summary
`plan: changes=<n> (file=<n> unit=<n|1>) same=<n> expected=17`. Review the names:
- expected to include `DIFF kx-render-env.sh` and `MISSING`/`DIFF` on the four templates and any script changed since the host's 3 Dec install;
- `changes` includes exactly the manifest files whose content/mode differs; `UNIT_MISSING`/`UNIT_DIFF` lists the unit copies to refresh;
- `HOST_ENV_FACTS` must show `KX_ENV=test` and plausible counts for `KX_PRODUCTS`/`KX_DATABASES` (if it is stale, STOP — see section 3 item 5;
  this refresh cannot fix `/etc/kx/host.env`);
- `LIVE_EXTRA` files are left untouched. A file you did not expect, or `ENVFILE` counts that look wrong: STOP and report names only.

### Step 4 — apply (lock, backup first, idempotent, verified); then prove idempotency

```bash
run_ssm 'D=/root/kx-host-refresh-11b69d43' \
  'bash "$D/kx-host-refresh.sh" --apply --source-dir "$D" --manifest "$D/host-refresh-manifest.json"; echo rc=$?'
```

Expected: `rc=0`; `lock: acquired /var/lock/kx-deploy.lock`; `backup: /var/backups/kx-host-refresh/<UTCstamp> (lib, units, env, release.txt) - root-only`;
`INSTALLED <name> mode=<0xxx> sha256=<12hex>` lines; `unit_daemon_reload=ok` (or `skipped` only when the override dir is used);
`applied: updated=<n> installed=<n> units_changed=1 backup=…`; note that no container/env/release was changed and no service restarted.
`rc=3` with `deploy lock … is held`: a deploy owns the lock — STOP, wait, re-run Step 3 and Step 4. Any other `rc=3`: the script restored
the pre-refresh state automatically (existing files restored, newly installed files/units removed); STOP and report names only.
Then re-plan and re-apply:
```bash
run_ssm 'D=/root/kx-host-refresh-11b69d43' \
  'bash "$D/kx-host-refresh.sh" --plan --source-dir "$D" --manifest "$D/host-refresh-manifest.json"; echo plan_rc=$?' \
  'bash "$D/kx-host-refresh.sh" --apply --source-dir "$D" --manifest "$D/host-refresh-manifest.json"; echo apply_rc=$?'
```
Expected: `plan_rc=0` with `plan: changes=0 (file=0 unit=0) same=17 expected=17`; second apply prints `lock: acquired …` and
`already in sync: nothing to do` and creates no second backup. The backup contains the previous `lib/` (all files, including any
`LIVE_EXTRA`), `units/` (the old unit copies), `env/` (the previous `/opt/kx/env` tree, root-only, subdirs and dotfiles included) and
`release.txt` (release link/id, manifest sha256, pinned commit — names only).

### Step 5 — dry-run render into a root-only temp dir; compare variable NAMES only

**Order and renderer safety (after the MP PR 753 review):** run this **after Step 4 `--apply`** (never before it — the pre-refresh host
renderer hard-codes `OUT=/opt/kx/env` and ignores `KX_ENV_OUT`, so an early dry run would overwrite the live env files from the secret bags
with no backup/lock). `--verify-render` now refuses a renderer that does not mention `KX_ENV_OUT` before executing it, fails when the
dry run writes no env files into the temp dir, and fails (names only) if the live env dir fingerprint changed during the run; the workflow
route (`mode=plan`) does not run any renderer.

```bash
run_ssm 'D=/root/kx-host-refresh-11b69d43' \
  'TS=$(date -u +%Y%m%dT%H%M%SZ)' \
  'bash "$D/kx-host-refresh.sh" --verify-render --tmp-dir "/root/kx-env-dryrun-$TS"; echo rc=$?'
```

Expected: `rc=0`; `render_names <file> live=<n> dry=<m> added=[names] removed=[names]` for every rendered file, then
`verify_render: done (names only; temp dir removed)`. Only lines matching `^[A-Z][A-Z0-9_]*=` are treated as variable names, so a
continuation line of a multi-line value is never printed. Names only — the temp dir is removed before exit (also on renderer failure and on
SIGINT/SIGTERM). Expected minimum: `provider.env` and `marketplace.env` were never rendered by the old host script, so they show `live=0`
and `added=[…]` (the allowlist names present in the platform union); `edge.env`, `postgres.env` and the product env files should show
`added=[] removed=[]`. Any `removed=[…]` or unexpected `added` names on the existing product files: STOP and report the names only (no
values). If the renderer fails (`render_dry_run=failed rc=<n>`), STOP; nothing live was written.

### Step 6 — first release after the refresh (separate action; not part of `--apply`)

Run the normal MP `Deploy to kx-test` on `main` (platform image built from MP `531602fa`+ containing `main-control-plane.js`) and confirm
`ci-required` green / release success; `https://admin.test.kiorly.com/build-id.json` and `/api/v1/health/ready` must be green. Only after a
successful release may WS PR 660 be undrafted/merged with its first release `--tag platform=<tag>` (hold per ruling `1137Z`). The refresh
itself does not deploy and changes no flag.

### Step 7 — evidence and cleanup

Record (names/hashes only): `--verify-source` line; pre-apply `--plan` output (including `HOST_ENV_FACTS`); backup stamp/path; `--apply`
summary; post-apply `--plan` (`changes=0`); second `--apply` (`already in sync`); `--verify-render` lines; first-release verdict. Remove the
root-only staging dir `/root/kx-host-refresh-11b69d43` and any leftover `/root/kx-env-dryrun-*` after the window, and delete the S3 staging
prefix (same prefix as Step 1):
```bash
run_ssm 'rm -rf /root/kx-host-refresh-11b69d43' 'ls -d /root/kx-env-dryrun-* 2>/dev/null || true'
aws s3 rm --recursive "s3://<deploy-bucket>/host-refresh/11b69d43/"
rm -rf "${TMPDIR:-/tmp}/kx-host-refresh-stage-11b69d43"
```
Never paste env values; never write account or instance ids in public files.

## 5. What this does not change

No container start/stop/restart, no image pull, no release pointer, no `/opt/kx/env` file (the refresh only backs it up), no secret value,
no AWS resource/policy, no cloud-init/user_data, no launch guard, no LIVE/huawei/pilot. The refreshed scripts take effect on the next
`kx-deploy` run; a refresh alone does not make a release succeed until the coordinator runs step 6. **`/etc/kx/host.env` is also written
only by cloud-init and is not refreshed by this script**; the plan reports its facts (`KX_ENV`, `KX_DB_MODE`, counts of `KX_PRODUCTS` /
`KX_DATABASES`), and any stale value there needs a separate reviewed action.

## 6. Rollback (tested offline; run by the coordinator)

- **Undo the refresh before any release:** in the runner shell (re-paste the SSM preamble: `HOST`, `REGION`, `run_ssm`), with `<stamp>` the
  backup name from Step 4 and the staging dir still present from Step 2 (if it was removed, re-run Step 2 first):
  ```bash
  run_ssm 'D=/root/kx-host-refresh-11b69d43' \
    'bash "$D/kx-host-refresh.sh" --rollback <stamp> --manifest "$D/host-refresh-manifest.json"; echo rc=$?'
  ```
  Expected `rc=0`, `lock: acquired …`, and
  `rollback: stamp=<stamp> lib_restored=<n> env_restored=<n> units_restored=<n> mismatches=0` (`env_restored` counts top-level entries of
  the backup env dir, dotfiles and subdirectories included). The env dir is replaced by an exact copy of the backup (`cp -a`; nested files
  such as `orthanc-keys/master.key` and dotfiles are restored, and env files added after the backup are removed); the env dir from before the
  rollback is kept root-only at `/var/backups/kx-host-refresh/pre-rollback-<stamp>-env`; files/units the refresh added are removed by name;
  unit copies are restored and `daemon-reload` runs. The manual backup is never deleted by the script. `rc=3` means a mismatch or a failed
  restore — STOP and use the worst-case commands below.
- **A release after the refresh failed:** first `--rollback <stamp>` as above; then re-apply the previous release bundle with
  `bash /usr/local/lib/kx/kx-deploy.sh --rollback` (previous `releases/previous`; the old scripts expect the old compose shape) or roll the
  release forward with a fixed bundle. Confirm containers healthy and `/api/v1/health/ready` green; record the release pointer before/after.
- **Worst case (script cannot run):** the backup directory `/var/backups/kx-host-refresh/<stamp>` is complete and root-only: `lib/` (every
  previous `/usr/local/lib/kx` file), `units/` (previous unit copies), `env/` (the previous `/opt/kx/env` tree). Send via `run_ssm`:
  ```bash
  run_ssm 'set -eu' 'B=/var/backups/kx-host-refresh/<stamp>' 'STAMP=<stamp>' \
    'cp -a "$B/lib/." /usr/local/lib/kx/' 'cp -a "$B/units/." /etc/systemd/system/' \
    'mv /opt/kx/env "/var/backups/kx-host-refresh/pre-rollback-$STAMP-env"' 'cp -a "$B/env" /opt/kx/env' \
    'systemctl daemon-reload'
  ```
  Do not edit files under `/opt/kx/releases/current` during a window.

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

`node --test infra/tofu/deploy/scripts/kx-host-refresh.test.mjs` — 17 cases (all pass locally on bash 3.2; CI `release-protect-selftest`
runs the suite and `bash -n` on the script; the 3 added cases cover the `--verify-render` renderer guards above):
manifest matches the working tree (17 files from `deploy/host` + `deploy/env` templates); generator rebuilds it from the pinned commit;
`--verify-source` accepts/refuses tampered files; `--plan` is read-only and names-only (DIFF/MISSING/SAME/UNIT_MISSING/LIVE_EXTRA/ENVFILE/
HOST_ENV_FACTS/RELEASE_ID) and does not take the lock; non-test `KX_ENV` refused (exit 2); `--apply` takes the deploy lock, backs up first,
installs atomically with modes and unit copies, verifies, is idempotent (second run: no backup, no changes), never prints synthetic secret
sentinels; a held lock refuses `--apply` and `--rollback` (exit 3) and changes nothing; `--rollback` restores the exact pre-refresh
lib/units/env tree including `env/orthanc-keys/master.key` and `env/.envstate`, removes env files added after the backup and files/units the
refresh added; a failed apply (`daemon-reload` failing) restores the pre-refresh lib/units exactly, removes newly installed files/units and
leaves env untouched; `--verify-render` compares variable NAMES only, ignores a multi-line value's continuation line (`SyntheticFragment…` is
never printed), removes the root-only temp dir on success, renderer failure and SIGTERM, and refuses an unsafe path or one containing `..`;
a failing renderer is reported without values and cleans up.
