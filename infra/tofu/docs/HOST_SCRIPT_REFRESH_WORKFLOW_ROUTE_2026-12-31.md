# TEST host-script refresh — workflow route through the existing GitHub OIDC deploy role (Q-861 follow-up), PREPARED NOT EXECUTED

Author: `deepseek` (reply to coordinator/claude-kiorly-master REQUEST `20261230T1641Z`). **Status: PREPARED, NOT RUN.** No AWS call, no SSM
command, no host change by this PR. Evidence labels: CODE-READ, FIXTURE_TESTED (offline tests), UNVERIFIED (live AWS behaviour until the
first real run).

## 1. Why this route exists

WS PR 661 (`8d0382f514559f6f199cd399953efbbd65b89f85`, merged) prepared the governed TEST host-script refresh (`kx-host-refresh.sh`,
pinned 17-file manifest, runbook `HOST_SCRIPT_REFRESH_TEST_2026-12-31.md`). The refresh was **not run** because the coordinator shell holds
only a long-lived IAM user key that the standing TEST approval does not cover. This route runs the same runbook **Steps 0-5** through the
**existing GitHub OIDC deploy role** (`secrets.AWS_DEPLOY_ROLE_ARN`, the one `Deploy to kx-test` already uses) and the existing SSM
`AWS-RunShellScript` path. No IAM change; no new role; no new secret.

**Where it lives:** the manual workflow is `kiorly-marketplace/.github/workflows/kx-test-host-refresh.yml` (that repo holds the OIDC deploy
role secret; the workspace repo's `kx-test-marketplace-hold.yml` run `51738363590` on 25 Dec failed at `Configure AWS (OIDC)` with "Could
not load credentials from any providers", so the secret is not assumed to be present in the workspace repo). The workflow checks out
`mshall/kiorly-workspace` at a **pinned merged SHA** (`WORKSPACE_SHA`, same pattern as `kx-test-host-status.yml`) and runs the driver in this
repo: `infra/tofu/deploy/scripts/gha-kx-test-host-refresh.sh` (+ its offline test and shims).

## 2. What the existing OIDC role allows (CODE-READ) and why the S3 prefix differs

`infra/tofu/modules/container_registry/aws/main.tf` (the CI role policy; live role `GitHubAction-AssumeRole` behaves the same for the
operations used by `Deploy to kx-test` / `kx-test-host-status`):

| Statement | Allows | Used here for |
|---|---|---|
| `ReleaseUpload` | `s3:PutObject`, `s3:GetObject`, `s3:ListBucket`, `s3:DeleteObject` on the deploy bucket, `releases/*`, `locks/gha-deploy.lock` | staging payload under `releases/host-refresh/6dcf906e/stage/`, plan markers under `releases/host-refresh/6dcf906e/`, the deploy lock `locks/gha-deploy.lock` |
| `ReleaseStateRead` | `s3:GetObject` on `state/*` | not used |
| `TriggerDeployDocumentOnly` | `ssm:SendCommand` on `AWS-RunShellScript` | host Steps 2-5 via Run Command |
| `TriggerOnTaggedHosts` | `ssm:SendCommand` on `instance/*` with `ssm:resourceTag/KxEnv` = `test` | the kx-test instance only |
| `ReadResult` | `ssm:GetCommandInvocation`, `ssm:ListCommandInvocations`, `ec2:DescribeInstances` | reading the invocation output, resolving the kx-test instance |

**Prefix deviation from runbook section 4:** the role cannot write objects under `host-refresh/*` (that prefix is not in `releases/*`). The
payload is therefore staged under **`releases/host-refresh/6dcf906e/stage/`** (inside `releases/*`, which the role can write), and the plan
marker is `releases/host-refresh/6dcf906e/plan-<run_id>.json`. The host side (`D=/root/kx-host-refresh-6dcf906e`, `--source-dir`,
`--manifest`, host backup dir `/var/backups/kx-host-refresh/`) and every `kx-host-refresh.sh` command are unchanged from the runbook. The
`releases/` prefix is only read as `releases/current/` and `releases/previous/` by the release and status code (CODE-READ: `deploy.sh`,
`kx-deploy.sh`, `kx-test-host-status.sh`); nothing enumerates `releases/*`, so the staging subtree is not treated as a release. The S3
staging objects and the root-only host dir hold only host scripts/templates and names-only markers, no secret; cleanup stays with the
coordinator per runbook section 7 (`aws s3 rm --recursive s3://<deploy-bucket>/releases/host-refresh/6dcf906e/stage/`; the plan markers are
small evidence files).

**If the existing role lacks any permission**, the driver stops and prints the missing action + resource class + AWS error code, and does
not widen IAM (`STOP: missing permission: <action> on <resource>`). The expected permission for a denied first run is reported to the
coordinator; no IAM change is part of this route.

## 3. Workflow contract

*Manual only.* `workflow_dispatch` on `main` (`if: github.ref == 'refs/heads/main'`), `permissions: id-token: write, contents: read,
actions: read`, `concurrency: group: kx-test-release, cancel-in-progress: false` (same group as the TEST release workflow; in addition the
driver holds the cross-repo S3 deploy lock `locks/gha-deploy.lock` for apply and refuses plan while that lock exists). Launch guard runs
before credentials: `--target kx-test:release-host --repo kiorly-workspace --resources "$DEPLOY_BUCKET"` (`DEPLOY_BUCKET` fixed to the kx-test
deploy bucket). The driver fails closed on: `DEPLOY_BUCKET` outside a **whole-value** character allowlist (`kx-test-` + `[a-z0-9]` then
`[a-z0-9-]*`, at most 71 chars; `case` patterns match the entire value, so an embedded newline or any shell metacharacter is refused; it is
interpolated into the remote script text) and names looking like prod/live/pilot/public; `AWS_REGION`
other than `eu-central-1`; repo other than `mshall/kiorly-marketplace`/`mshall/kiorly-workspace`; **`GITHUB_REF` unset or not
`refs/heads/main`**; a non-40-hex pin; an instance not tagged `KxEnv=test` (resolved by tag and re-checked). The refresh script itself
refuses `KX_ENV` other than `test` from `/etc/kx/host.env`. The Marketplace job also has `if: github.ref == 'refs/heads/main'`.

Inputs:

| Input | Values | Meaning |
|---|---|---|
| `mode` | `plan` (default), `apply` or `rollback` | `plan` is read-only on the host; `apply` needs `plan_run_id`; `rollback` needs `rollback_stamp` |
| `plan_run_id` | digits (required for `apply`) | run id of the successful `mode=plan` run whose reviewed plan this apply consumes |
| `rollback_stamp` | `YYYYMMDDTHHMMSSZ` (required for `rollback`) | backup stamp printed in `APPLY_OK … backup_stamp=<stamp>` (also named on a non-terminal apply when visible); validated by whole-value case match |

### 3.1 `mode=plan` (default; read-only on the host)

1. **Step 0** (runner): stage the pinned payload from `git show 6dcf906e:<path>` (workflow checks out the workspace with `fetch-depth: 0`),
   copy the three tooling files (`kx-host-refresh.sh`, manifest, generator), write a non-secret `.host.env.test` stand-in, run
   `--verify-source` (expects `expected=17 missing=0 mismatch=0 pinned=6dcf906e…`). 21 staged objects.
2. **Step 1** (runner): upload to `releases/host-refresh/6dcf906e/stage/`; expects 21 objects listed.
3. **Step 2** (host): `aws s3 sync` the stage into root-only `/root/kx-host-refresh-6dcf906e`; **before anything runs as root the host
   verifies the runner-computed sha256 of the three staged tooling files** (`kx-host-refresh.sh`, `host-refresh-manifest.json`,
   `kx-host-refresh-manifest.mjs`), which the runner carries inside every SSM command (provenance; mismatch → `STOP: staged tooling digest
   mismatch`); then `--verify-source` checks the 17 payload files against the pinned manifest.
4. **Step 3** (host): `--plan` (names/hashes only: `DIFF`/`MISSING`/`SAME`/`UNIT_*`/`LIVE_EXTRA`/`ENVFILE`/`HOST_ENV_FILE`/`HOST_ENV_FACTS`/
   `RELEASE_*`, summary `plan: changes=N (file=N unit=…) same=N expected=17`). Expected baseline: `changes=3` (`DIFF kx-render-env.sh`,
   `MISSING provider.env.template`, `MISSING provider.per-domain.template`); the real list is what the host prints.
   **No renderer is executed by `plan`.** (Fixed after MP PR 753 review: the pre-refresh host renderer hard-codes `OUT=/opt/kx/env` and
   ignores `KX_ENV_OUT`, so running `--verify-render` before the install would have overwritten the live env files from the secret bags
   with no backup or lock. `--verify-render` runs only in `apply`, after the pinned renderer is installed — runbook Step 5.)
5. Writes a **plan marker** object `releases/host-refresh/6dcf906e/plan-<GITHUB_RUN_ID>.json` (via `s3:PutObject` on `releases/*`) with:
   `schemaVersion`, `mode: "plan"`, `repo`, `runId`, `runAttempt`, `headSha`, `ref`, `host: "kx-test"`, `pin`,
   `toolingSha256` (sha256 of the four workspace tooling files), `planDigest` (sha256 of the names-only `--plan` stdout), `planRc`,
   `planChanges`, `createdAt`, `createdAtEpoch`, `expiresAtEpoch` (`PLAN_MAX_AGE_MINUTES`, default 240). Nothing on the host is changed:
   the only host writes are the root-only staging dir `D` and the transient render temp dir; no unit, env file, backup, container or
   release pointer is touched.

### 3.2 `mode=apply` (reviewed apply; requires a prior successful plan run)

1. Validates `PLAN_RUN_ID` (numeric, not this run's id) and `GH_TOKEN`; takes the S3 deploy lock `locks/gha-deploy.lock` (same
   `run=… repo=… at=…` body protocol, wait `LOCK_WAIT_MINUTES` default 15, stale `LOCK_STALE_MINUTES` default 40, released on exit). A
   release cannot start between the plan check and the apply while the lock is held.
2. Fetches the plan marker for `plan_run_id`; verifies `schemaVersion`, `mode=plan`, `repo`, `pin`, `runId`, `toolingSha256` (must equal
   this run's tooling), `planDigest` shape, `planRc`, and expiry (`expiresAtEpoch > now`).
3. Verifies via the GitHub API (`gh api repos/<repo>/actions/runs/<plan_run_id>`, `actions: read`) that the plan run is a **completed,
   successful `workflow_dispatch` run of `.github/workflows/kx-test-host-refresh.yml` on `main`**, with `head_sha` equal to the marker's
   `headSha`.
4. Runs Steps 0-3 again (stage/upload/host sync + `--verify-source` + fresh `--plan`) and requires the fresh plan `rc` and **plan digest to
   equal the reviewed marker** (`planDigest`, `planRc`). If the host state changed since the plan, the digest differs and the apply is
   refused with "host state changed since plan run …; run mode=plan again" — **nothing is applied**.
5. Runs Step 4 on the host as separate SSM commands (each re-verifies the tooling digests): `--apply` (takes the host lock
   `/var/lock/kx-deploy.lock`; backups to `/var/backups/kx-host-refresh/<stamp>`; idempotent; restores exactly on failure); then the
   post-apply `--plan` (must be `rc=0`, `changes=0`) and the second `--apply` (`already in sync: nothing to do`); then Step 5
   `--verify-render` (names only) — now against the **installed pinned renderer**. The refresher refuses a renderer that does not mention
   `KX_ENV_OUT` before running it, fails when a dry run writes no env files into the temp dir, and fails (names only) if the live env
   dir fingerprint changed during the run; it prints only the host renderer's names-only output.
   **SSM completion polling:** every Run Command is polled with `get-command-invocation` to a terminal status within
   `KX_HOST_REFRESH_WAIT_SECONDS` (default 600 s); `InvocationDoesNotExist` and throttling are tolerated as pending (retried inside the
   bound). A command still non-terminal at the bound stops with "still running on the host; not reported as failed or restored — check the
   host (mode=plan)"; the CLI wait limit (~100 s) is not relied on. When the state is unknown or a command may still be running, the S3
   deploy lock is **left in place** (stale after `LOCK_STALE_MINUTES`) so no release starts against a half-finished state, and the backup
   stamp is named when one exists.
   **Stage-honest failures:** a failed first `--apply` says the refresh script restores the pre-refresh lib/units on a failed install/verify
   (or that a lock-held rc=3 changed nothing) and names the backup stamp if one was printed. A failure of the post-apply plan / second
   apply is reported as "the first --apply reported success (backup stamp …) but the post-apply check failed — the host was NOT rolled
   back automatically; the backup at `/var/backups/kx-host-refresh/<stamp>` is the rollback point".
6. Prints `APPLY_OK run=… plan_run=… pin=… tooling_sha256=… plan_digest=… backup_stamp=…` and the rollback pointer; writes a short
   names/hashes-only step summary. No container, release pointer, env file or secret is changed; the refreshed scripts take effect on the
   next `kx-deploy` release (runbook Step 6, separate MP release action). `D` and the backup are kept for the window.

### 3.3 `mode=rollback` (runbook section 6 first bullet; added per coordinator ruling `20261230T1724Z`)

Appleable after a successful `apply` (or to abort one) — a non-reversible apply is not accepted. Same ref guard, same S3 deploy lock
`locks/gha-deploy.lock`, same staging/tooling provenance checks (runner digests verified on the host before anything runs as root), and
`rollback_stamp` validated by whole-value match (`[0-9]{8}T[0-9]{6}Z`; no newline/metachar). Steps:
1. take the deploy lock; stage the pinned payload and verify it locally; resolve the kx-test instance; sync/verify `D` on the host (so a
   rollback still works if `D` was removed);
2. run `--rollback <stamp> --manifest "$D/host-refresh-manifest.json"` on the host (the script's own host lock `/var/lock/kx-deploy.lock`,
   exact lib/units/env tree restore including env subdirs + dotfiles, removes manifest files/units the refresh added, keeps the pre-rollback
   env dir root-only at `/var/backups/kx-host-refresh/pre-rollback-<stamp>-env`);
3. require `@@ROLLBACK_RC=0` and `rollback: stamp=<stamp> lib_restored=… env_restored=… units_restored=… mismatches=0`; print
   `ROLLBACK_OK run=… pin=… tooling_sha256=… stamp=…` and a names/counts-only summary.
A rollback failure stops without touching the host beyond what `--rollback` itself verified; a non-terminal command keeps the deploy lock
and names the stamp (as in §3.2). No IAM/trust/permission change is needed (same S3/SSM/lock permissions as plan/apply). After a rollback
the host runs its pre-refresh scripts again; the coordinator re-assesses before the next release.

### 3.4 Logs and evidence (names and hashes only)

The driver prints file names, sha256 digests, counts, statuses and run ids. It never prints env file contents, secret values, the instance
id or the account id; the bucket is shown as `<deploy-bucket>` in its own lines (the workflow env already names it, as in the existing TEST
workflows). Raw AWS error bodies are suppressed (they may contain identifiers): only the operation label and the error code token are
printed. **Host stdout is the names-only output of `kx-host-refresh.sh`; host stderr is filtered**: lines containing an ARN, `s3://`, an
instance id or 12-digit account-like number are replaced by `[redacted host stderr line: identifier-like content]`, other lines are kept.
Tests assert synthetic sentinels (including a multi-line value fragment) never appear.

## 4. Execution (coordinator; after independent review and merge of both PRs)

1. Merge the workspace PR (driver + tests + docs) first; note its merge commit SHA `<WORKSPACE_SHA>`.
2. Merge the Marketplace PR (`kx-test-host-refresh.yml`) with `WORKSPACE_SHA` set to `<WORKSPACE_SHA>` (pinned checkout; the workflow runs
   `workspace/infra/tofu/deploy/scripts/gha-kx-test-host-refresh.sh`).
3. Actions → **kx-test host refresh** → Run workflow on `main`:
   - `mode=plan` (default). Review the names-only log/summary: plan changes, `diff`/`missing`/`unit` names, `HOST_ENV_FACTS`, dry-run render
     names; record the run id. STOP if `plan` is not the expected `DIFF kx-render-env.sh` + two `MISSING` provider templates, if any
     `LIVE_EXTRA`/render `removed` is unexpected, or if a `STOP: missing permission` line appears.
   - `mode=apply`, `plan_run_id=<plan run id>`. It re-checks the plan digest; success prints `APPLY_OK … backup_stamp=…` and the
     `verify_render: done` line.
   - `mode=rollback`, `rollback_stamp=<stamp from APPLY_OK>` — if the refresh must be undone (runbook section 6 first bullet), through the
     same route (coordinator ruling `20261230T1724Z`; §3.3). A failed first `--apply` install/verify and a lock-held failure already
     restore/leave the host unchanged; a post-apply check failure or a failed first release may be handled at release level first, and
     `mode=rollback` is the route-level undo.
4. Separate action: run the first MP `Deploy to kx-test` (runbook Step 6); then undraft/merge WS PR 660 with its first release
   `--tag platform=<tag>` per the 1137Z hold ruling; verify `build-id.json` and `/api/v1/health/ready`.
5. Cleanup (runbook section 7): remove `/root/kx-host-refresh-6dcf906e` and any `/root/kx-env-dryrun-*` on the host, and
   `releases/host-refresh/6dcf906e/stage/` in the bucket after the window; plan markers may be kept as evidence.

**Rollback (available through the same route; coordinator ruling `20261230T1724Z`):** a failed `--apply` install/verify restores the
pre-refresh lib/units itself, and a failed post-apply check says so explicitly (NOT auto-restored; the backup stamp is the rollback point).
After a successful `apply`, run `mode=rollback` with `rollback_stamp=<stamp from APPLY_OK>` (§3.3): it runs the refresher's
`--rollback <stamp> --manifest …` under the same ref guard, deploy lock and host tooling-digest checks and restores the exact pre-refresh
lib/units/env tree (`mismatches=0` required), keeping the pre-rollback env dir root-only. The backup and `D` are kept for the window. No
IAM/trust/permission change is needed; if the first live rollback is ever denied a permission, the driver stops and names it (never widens
IAM). Nothing in this route changes a container or release, so a failed first release is normally rolled back at the release level (runbook
section 6 second bullet) before considering a refresh rollback.

## 5. Tests (offline, FIXTURE_TESTED)

`node --test infra/tofu/deploy/scripts/gha-kx-test-host-refresh.test.mjs` (22 cases, all pass locally on bash 3.2 and in a real
`git clone --depth 1`; CI `release-protect-selftest` runs it and `bash -n`): the REAL driver runs against `test/host-refresh-shim/aws`
(fake S3 store; SSM `send-command` executes the driver's remote script locally with the fixture refresh env overrides so the real
`kx-host-refresh.sh` runs end to end), `gh` (fake run metadata) and `flock` (no util-linux on macOS). Cases: plan (staging from
`6dcf906e`, 21 objects, names-only plan, marker fields, host unchanged, no lock/backup/env change, no instance id/bucket/secret in logs,
tooling digests printed); plan determinism across runs; apply (plan-run + digest check, real apply, backup, post-apply plan, idempotent
second apply, render, lock released, env incl. nested key + dotfile unchanged, no secret in logs); apply without `plan_run_id`; missing
marker; host changed since plan (digest mismatch, nothing applied); tampered tooling / expired marker; failing or wrong-branch or API-error
plan-run metadata; held deploy lock (plan refused, apply times out, nothing changed); failed host apply (host lock held) stops clearly; a
non-terminal SSM command is reported as still running (honest, no marker); a non-terminal apply is not called failed/restored and keeps the deploy lock; a tampered staged tooling file is refused on the host before it
runs (digest mismatch); a failure after a successful first apply is worded by stage (NOT auto-restored; backup stamp named); rollback mode
(plan → apply → rollback: deploy lock taken/released, exact pre-refresh lib/units/env tree restored, `ROLLBACK_OK stamp=…`, names/counts
only, no instance/bucket/secret in logs; missing/malformed stamp refused before any AWS call; valid-format stamp without a backup fails
closed and changes nothing); **plan never executes the renderer (spy) while apply runs `--verify-render` after the install**; **host stderr
redaction** (identifier-like lines replaced, safe lines kept); denied AWS
permissions (`s3:PutObject`, `ssm:SendCommand`, `ec2:DescribeInstances`, `s3:ListBucket`) stop and NAME the permission without widening IAM;
non-kx-test or metachar or multi-line bucket / non-eu-central-1 region / foreign repo / non-main or unset ref / bad mode / non-numeric plan id refused
before any AWS call; script executable and syntax-checked.

`kx-host-refresh.test.mjs` is 17 cases (the 14 earlier + `--verify-render` refuses a renderer that does not honour `KX_ENV_OUT` before
running it — old host renderer — leaving the live env dir unchanged; detects a sneaky renderer that touches the live env dir at runtime;
fails when a renderer writes no env files). Not tested live: AWS IAM/SSM/S3 behaviour is UNVERIFIED until the first dispatched run; no
cloud call is made by the tests or this PR.
