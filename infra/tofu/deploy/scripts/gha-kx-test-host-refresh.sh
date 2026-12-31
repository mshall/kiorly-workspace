#!/usr/bin/env bash
# GitHub Actions driver for the TEST host-script refresh (Q-861 / Q-533 / Q-794 follow-up).
#
# Why this exists: WS PR 661 merged the governed host-script refresh (infra/tofu/deploy/scripts/kx-host-refresh.sh + runbook
# infra/tofu/docs/HOST_SCRIPT_REFRESH_TEST_2026-12-31.md), but the coordinator shell may only hold a long-lived IAM user key that the
# standing TEST approval does not cover. The manual workflow lives in kiorly-marketplace (.github/workflows/kx-test-host-refresh.yml;
# that repo holds the OIDC deploy role secret, the same one its TEST deploy uses). It checks out mshall/kiorly-workspace at a pinned
# merged SHA (WORKSPACE_SHA) and runs this script, which executes the same runbook Steps 0-5 through the EXISTING GitHub OIDC deploy
# role and the existing SSM AWS-RunShellScript path. TEST only; no IAM change; no cloud call is made when the workflow is not dispatched.
#
# Modes (workflow_dispatch input `mode`):
#   plan  (default) read-only on the host: stage + upload the pinned payload, sync + verify it on the host, run `--plan` (runbook
#                   Steps 0-3 only). It writes a plan marker object under releases/host-refresh/. NO renderer is executed by plan:
#                   the pre-refresh host renderer hard-codes /opt/kx/env and would overwrite the live env files (the pinned renderer
#                   is only installed by --apply; `--verify-render` runs after apply, runbook Step 5). The only host writes are a
#                   root-only staging dir /root/kx-host-refresh-<short>/.
#   rollback        requires `rollback_stamp`: the backup stamp printed in APPLY_OK. Runs runbook section 6 first bullet
#                   (`--rollback <stamp> --manifest ...`) with the same ref guard, deploy lock, staged tooling and host-side digest
#                   checks: restores the pre-refresh lib/units/env tree exactly (subdirs + dotfiles), removes files/units the refresh
#                   added and keeps the pre-rollback env dir root-only. Prints ROLLBACK_OK with names/counts only.
#   apply           requires `plan_run_id`: the run id of the successful plan run for the SAME tooling. Apply reads and verifies that
#                   run's plan marker, re-runs `--plan` and requires the names-only plan digest to be IDENTICAL to the reviewed plan
#                   (host state unchanged since the plan), then runs `--apply` (backup first, idempotent; takes
#                   /var/lock/kx-deploy.lock on the host), the post-apply no-change plan, the idempotent second apply and the dry-run
#                   `--verify-render`. It holds the deploy lock locks/gha-deploy.lock for the whole run, so a release cannot start
#                   between the plan digest check and the apply. No container, release pointer, env file or secret is changed by
#                   this route; the host scripts take effect on the next kx-deploy release (runbook Step 6, separate action).
#
# S3 prefix: the OIDC deploy role can write s3 objects only under releases/* and locks/gha-deploy.lock (CODE-READ:
# infra/tofu/modules/container_registry/aws/main.tf, ReleaseUpload), so the pinned payload is staged under
# releases/host-refresh/<short>/stage/ instead of the runbook's host-refresh/<short>/ prefix. The host role can read the whole deploy
# bucket. A denied permission stops and is NAMED; IAM is never widened here.
#
# Requires env: MODE, AWS_REGION (eu-central-1), DEPLOY_BUCKET (kx-test-*), GITHUB_REPOSITORY (mshall/kiorly-marketplace or
#               mshall/kiorly-workspace - the repo whose Actions run this is), GITHUB_REF=refs/heads/main, GITHUB_RUN_ID, GITHUB_SHA;
#               for apply: PLAN_RUN_ID (numeric) and GH_TOKEN (plan-run metadata check via gh api); for rollback: ROLLBACK_STAMP
#               (YYYYMMDDTHHMMSSZ from the APPLY_OK line; validated by whole-value case match).
# Optional: KX_HOST_REFRESH_PIN (default 6dcf906ec3c4d0f481b0706528c5e4b881f5c4fe), PLAN_MAX_AGE_MINUTES (default 240),
#           LOCK_WAIT_MINUTES (default 15), LOCK_STALE_MINUTES (default 40), KX_HOST_REFRESH_WAIT_SECONDS (SSM completion bound,
#           default 600; every SSM command is polled to a terminal status - a non-terminal command at the bound is reported as
#           "still running", never as failed/restored).
# Provenance: every SSM command carries the runner-computed sha256 of the three staged tooling files (kx-host-refresh.sh, manifest,
# generator) and the host verifies them before running anything as root; payload files are verified against the pinned manifest.
# DEPLOY_BUCKET is validated by a strict character allowlist because it is interpolated into the remote script text.
# Output: names, sha256 digests, counts, statuses and run ids only - never an env file content, a secret value, an instance id or an
# account id. Exit 0 success; 1 refused/failed (the message says what); 64 usage.
set -u

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../../.." && pwd)"
WORKFLOW_PATH=".github/workflows/kx-test-host-refresh.yml"   # in the repo that runs this workflow (kiorly-marketplace)

PIN="${KX_HOST_REFRESH_PIN:-6dcf906ec3c4d0f481b0706528c5e4b881f5c4fe}"
SHORT="$(printf '%.8s' "$PIN")"
D_REMOTE="/root/kx-host-refresh-$SHORT"
S3_HOST_PREFIX="releases/host-refresh/$SHORT"      # role allows object RW only under releases/* (not host-refresh/*)
LOCK_KEY="locks/gha-deploy.lock"
LOCK_WAIT_MINUTES="${LOCK_WAIT_MINUTES:-15}"
LOCK_STALE_MINUTES="${LOCK_STALE_MINUTES:-40}"
PLAN_MAX_AGE_MINUTES="${PLAN_MAX_AGE_MINUTES:-240}"
WAIT_SECONDS="${KX_HOST_REFRESH_WAIT_SECONDS:-600}"

MODE="${MODE:-}"
AWS_REGION="${AWS_REGION:-}"
DEPLOY_BUCKET="${DEPLOY_BUCKET:-}"
GITHUB_REPOSITORY="${GITHUB_REPOSITORY:-}"
GITHUB_RUN_ID="${GITHUB_RUN_ID:-}"
GITHUB_RUN_ATTEMPT="${GITHUB_RUN_ATTEMPT:-1}"
GITHUB_SHA="${GITHUB_SHA:-}"
PLAN_RUN_ID="${PLAN_RUN_ID:-}"
ROLLBACK_STAMP="${ROLLBACK_STAMP:-}"

STAGE=""; TMP=""; INSTANCE_ID=""; LOCK_HELD=0; LOCK_BODY=""; PINNED_FROM_WORKTREE=0
SH_SHA=""; MF_SHA=""; GEN_SHA=""; HOST_BACKUP_NOTE=""
PLAN_OUT=""; PLAN_RC=""; PLAN_DIGEST=""; PLAN_CHANGES=""
MARKER_FILE=""; MARKER_PLAN_DIGEST=""; MARKER_PLAN_RC=""; MARKER_HEAD_SHA=""
BACKUP_STAMP=""
TOOLING_FILES="infra/tofu/deploy/scripts/gha-kx-test-host-refresh.sh infra/tofu/deploy/scripts/kx-host-refresh.sh infra/tofu/deploy/scripts/host-refresh-manifest.json infra/tofu/deploy/scripts/kx-host-refresh-manifest.mjs"

fail() { echo "STOP: $*" >&2; exit 1; }
usage() { echo "usage: MODE=plan|apply|rollback gha-kx-test-host-refresh.sh (see header)" >&2; exit 64; }

sha256_stdin() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then shasum -a 256 | awk '{print $1}'
  else openssl dgst -sha256 | awk '{print $NF}'; fi
}
sha256_file() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then shasum -a 256 "$1" | awk '{print $1}'
  else openssl dgst -sha256 "$1" | awk '{print $NF}'; fi
}

# A denied AWS call: name the missing permission and stop. Never widen IAM here.
aws_fail() { # action resource error-file
  local action="$1" resource="$2" ef="$3" raw code
  raw="$(cat "$ef" 2>/dev/null || true)"
  code="$(printf '%s' "$raw" | grep -oE '\(([A-Za-z0-9]+)\)' | head -1 | tr -d '()')"
  if printf '%s' "$raw" | grep -qE 'AccessDenied|AccessDeniedException|Forbidden'; then
    echo "STOP: the existing GitHub OIDC deploy role was denied a permission this route needs." >&2
    echo "STOP: missing permission: ${action} on ${resource} (AWS code: ${code:-unknown}). IAM is NOT widened here." >&2
    echo "STOP: report this permission name + error code to the coordinator; do not add IAM permissions in this route." >&2
  else
    echo "STOP: AWS call failed: ${action} on ${resource} (AWS code: ${code:-unknown})." >&2
    echo "STOP: raw AWS error output suppressed (it may contain identifiers); record only the operation label and the code token." >&2
  fi
  exit 1
}

summary() { [ -z "${GITHUB_STEP_SUMMARY:-}" ] || printf '%s\n' "$1" >> "$GITHUB_STEP_SUMMARY"; }

validate_env() {
  case "$MODE" in plan|apply|rollback) ;; *) echo "STOP: MODE must be plan, apply or rollback (got '${MODE}')" >&2; usage ;; esac
  [ "$AWS_REGION" = "eu-central-1" ] || fail "refusing: AWS_REGION must be eu-central-1 (kx-test); got '${AWS_REGION}'"
  # DEPLOY_BUCKET is interpolated into remote script text: whole-value character allowlist (case patterns match the entire value, so
  # an embedded newline or any shell metacharacter is refused; a line-wise regex would accept "kx-test-a\n$(cmd)").
  case "$DEPLOY_BUCKET" in kx-test-*) ;; *) fail "refusing: DEPLOY_BUCKET must match ^kx-test-[a-z0-9][a-z0-9-]*$ (got '${DEPLOY_BUCKET}')" ;; esac
  case "${DEPLOY_BUCKET#kx-test-}" in ''|[!a-z0-9]*) fail "refusing: DEPLOY_BUCKET must match ^kx-test-[a-z0-9][a-z0-9-]*$ (got '${DEPLOY_BUCKET}')" ;; esac
  case "${DEPLOY_BUCKET#kx-test-}" in *[!a-z0-9-]*) fail "refusing: DEPLOY_BUCKET must match ^kx-test-[a-z0-9][a-z0-9-]*$ (got '${DEPLOY_BUCKET}')" ;; esac
  [ "${#DEPLOY_BUCKET}" -le 71 ] || fail "refusing: DEPLOY_BUCKET is longer than the allowed 71 characters"
  case "$DEPLOY_BUCKET" in
    *prod*|*live*|*pilot*|*public*) fail "refusing: DEPLOY_BUCKET looks like production/live/pilot" ;;
  esac
  case "$GITHUB_REPOSITORY" in mshall/kiorly-marketplace|mshall/kiorly-workspace) ;; *) fail "refusing: this route is for mshall/kiorly-marketplace or mshall/kiorly-workspace only (got '${GITHUB_REPOSITORY}')" ;; esac
  [ "${GITHUB_REF:-}" = "refs/heads/main" ] || fail "refusing: GITHUB_REF must be refs/heads/main (got '${GITHUB_REF:-unset}'); this route runs only from main"
  printf '%s' "$PIN" | grep -Eq '^[0-9a-f]{40}$' || fail "refusing: KX_HOST_REFRESH_PIN must be a 40-hex commit sha"
  case "$GITHUB_RUN_ID" in ''|*[!0-9]*) fail "GITHUB_RUN_ID must be numeric (set by GitHub Actions)" ;; esac
  case "$WAIT_SECONDS" in ''|*[!0-9]*) fail "KX_HOST_REFRESH_WAIT_SECONDS must be a whole number" ;; esac
  [ -n "$GITHUB_SHA" ] || fail "GITHUB_SHA is required"
  command -v jq >/dev/null 2>&1 || fail "jq is required"
  command -v git >/dev/null 2>&1 || fail "git is required"
  command -v aws >/dev/null 2>&1 || fail "aws CLI is required"
  [ -f "$here/kx-host-refresh.sh" ] || fail "refresher missing: infra/tofu/deploy/scripts/kx-host-refresh.sh"
  if [ -n "$PLAN_RUN_ID" ]; then
    case "$PLAN_RUN_ID" in *[!0-9]*) fail "PLAN_RUN_ID must be numeric" ;; esac
  fi
  if [ "$MODE" = "apply" ]; then
    [ -n "$PLAN_RUN_ID" ] || fail "apply requires plan_run_id (the run id of a successful mode=plan run); nothing was changed"
    [ "$PLAN_RUN_ID" != "$GITHUB_RUN_ID" ] || fail "apply requires the PLAN run id, not this run's id"
    [ -n "${GH_TOKEN:-}" ] || fail "GH_TOKEN is required for the plan-run metadata check (workflow sets it from github.token)"
  fi
  if [ "$MODE" = "rollback" ]; then
    # Whole-value match (case patterns): only the backup stamp format YYYYMMDDTHHMMSSZ; no newline/metachar can pass.
    case "$ROLLBACK_STAMP" in
      [0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]T[0-9][0-9][0-9][0-9][0-9][0-9]Z) ;;
      *) fail "refusing: rollback requires rollback_stamp in the form YYYYMMDDTHHMMSSZ from the APPLY_OK line (got '${ROLLBACK_STAMP}')" ;;
    esac
  fi
}

tooling_hash() {
  local rel h out=""
  for rel in $TOOLING_FILES; do
    [ -f "$root/$rel" ] || fail "tooling file missing: $rel"
    h="$(sha256_file "$root/$rel")" || fail "cannot hash $rel"
    out="${out}${h}  ${rel}
"
  done
  printf '%s' "$out" | sha256_stdin
}

# ---------------------------------------------------------------- staging (Step 0)
prepare_stage() {
  local p vo
  STAGE="$(mktemp -d "${TMPDIR:-/tmp}/kx-gha-refresh.XXXXXX")" || fail "cannot create a staging dir"
  jq -e --arg pin "$PIN" '.pinnedCommit == $pin' "$here/host-refresh-manifest.json" >/dev/null 2>&1 \
    || fail "manifest pinnedCommit is not the expected pin $PIN"
  local name want got
  for p in $(jq -r '.files[].path' "$here/host-refresh-manifest.json"); do
    name="$(basename "$p")"
    if git -C "$root" cat-file -e "$PIN:$p" 2>/dev/null; then
      git -C "$root" show "$PIN:$p" > "$STAGE/$name" 2>"$TMP/git.err" || fail "git show $PIN:$p failed"
    else
      # Shallow CI checkout (for example a pull_request selftest with fetch-depth 1): the pinned commit object is absent.
      # The manifest pins every payload file by sha256 (and pinnedCommit must equal PIN); take the working-tree file ONLY if its
      # sha256 equals that pinned value. The production workflow checks out full history (fetch-depth: 0) so it uses git show.
      [ -f "$root/$p" ] || fail "pinned commit $PIN object absent and $p is missing from the working tree"
      want="$(jq -r --arg n "$name" '.files[] | select(.name == $n) | .sha256' "$here/host-refresh-manifest.json")"
      got="$(sha256_file "$root/$p")"
      [ "$want" = "$got" ] || fail "pinned commit $PIN object absent and working-tree $p does not match the manifest sha256; cannot stage"
      cp "$root/$p" "$STAGE/$name" || fail "cannot copy $p into the staging dir"
      PINNED_FROM_WORKTREE=1
    fi
  done
  if [ "${PINNED_FROM_WORKTREE:-0}" = 1 ]; then echo "step0_note: pinned commit object absent in this shallow checkout; payload staged from the working tree with every manifest sha256 matched"; fi
  cp "$here/kx-host-refresh.sh" "$here/kx-host-refresh-manifest.mjs" "$here/host-refresh-manifest.json" "$STAGE/" \
    || fail "cannot copy the refresh tooling into the staging dir"
  printf 'KX_ENV=test\n' > "$STAGE/.host.env.test"   # non-secret stand-in so --verify-source can run off-host
  vo="$(KX_REFRESH_HOST_ENV="$STAGE/.host.env.test" bash "$STAGE/kx-host-refresh.sh" --verify-source --source-dir "$STAGE" --manifest "$STAGE/host-refresh-manifest.json" 2>&1)" \
    || { printf '%s\n' "$vo"; fail "Step 0 --verify-source failed: staged payload does not match the pinned manifest"; }
  printf '%s\n' "$vo" | grep -E '^(SOURCE_IGNORED|source:)' || true
  printf '%s\n' "$vo" | grep -q 'source: expected=17 missing=0 mismatch=0' || { printf '%s\n' "$vo"; fail "Step 0 --verify-source unexpected summary"; }
  echo "step0: source expected=17 missing=0 mismatch=0 pinned=$PIN"
}

# ---------------------------------------------------------------- S3 staging (Step 1)
upload_stage() {
  local out n
  if ! aws s3 cp "$STAGE/" "s3://$DEPLOY_BUCKET/$S3_HOST_PREFIX/stage/" --recursive --only-show-errors 2>"$TMP/aws.err"; then
    aws_fail "s3:PutObject (and s3:ListBucket)" "object prefix $S3_HOST_PREFIX/stage/* in the deploy bucket" "$TMP/aws.err"
  fi
  if ! out="$(aws s3 ls "s3://$DEPLOY_BUCKET/$S3_HOST_PREFIX/stage/" 2>"$TMP/aws.err")"; then
    aws_fail "s3:ListBucket" "bucket listing for prefix $S3_HOST_PREFIX/stage/" "$TMP/aws.err"
  fi
  n="$(printf '%s\n' "$out" | grep -c . || true)"
  [ "$n" = "21" ] || fail "uploaded staging object count is $n, expected 21 (17 managed + 3 tooling + .host.env.test)"
  echo "step1: staged objects=$n prefix=s3://<deploy-bucket>/$S3_HOST_PREFIX/stage/"
}

# ---------------------------------------------------------------- host instance + SSM
resolve_instance() {
  local id tags
  if ! id="$(aws ec2 describe-instances --region "$AWS_REGION" \
      --filters "Name=tag:KxEnv,Values=test" "Name=instance-state-name,Values=running" \
      --query 'Reservations[0].Instances[0].InstanceId' --output text 2>"$TMP/aws.err")"; then
    aws_fail "ec2:DescribeInstances" "the kx-test instance (tag KxEnv=test)" "$TMP/aws.err"
  fi
  id="$(printf '%s' "$id" | tr -d '\r\n')"
  [ -n "$id" ] && [ "$id" != "None" ] || fail "no running kx-test instance found by tag KxEnv=test; refusing"
  if ! tags="$(aws ec2 describe-instances --region "$AWS_REGION" --instance-ids "$id" \
      --query 'Reservations[0].Instances[0].Tags[?Key==`KxEnv`].Value' --output text 2>"$TMP/aws.err")"; then
    aws_fail "ec2:DescribeInstances" "the kx-test instance tag check" "$TMP/aws.err"
  fi
  tags="$(printf '%s' "$tags" | tr -d '\r\n')"
  [ "$tags" = "test" ] || fail "resolved instance is not tagged KxEnv=test; refusing (TEST only)"
  INSTANCE_ID="$id"
  echo "host: resolved kx-test instance by tag KxEnv=test"
}

# Used when the SSM state is unknown or a command may still be running on the host: leave the deploy lock in place (it goes stale after
# LOCK_STALE_MINUTES) so a release cannot start against a half-finished state, and name the backup stamp when one exists.
keep_lock_and_fail() {
  local msg="$1"
  if [ "$LOCK_HELD" = 1 ]; then
    echo "NOTE: the deploy lock $LOCK_KEY is left in place (stale after ${LOCK_STALE_MINUTES}m) because a command may still be running" >&2
    LOCK_HELD=0
  fi
  local stamp="$HOST_BACKUP_NOTE"
  if [ -z "$stamp" ]; then
    stamp="$(printf '%s\n' "${HOST_LAST_OUT:-}" | sed -n 's/^backup: .*\/\([^/]*\) (lib, units, env, release.txt) - root-only$/\1/p' | tail -1)"
  fi
  if [ -n "$stamp" ]; then
    echo "NOTE: backup stamp $stamp is the rollback point (/var/backups/kx-host-refresh/$stamp); re-run mode=rollback with rollback_stamp=$stamp after checking the host" >&2
  else
    echo "NOTE: the backup stamp is not visible yet (the command may still be running); check /var/backups/kx-host-refresh/ on the host (mode=plan first) before any rollback" >&2
  fi
  fail "$msg"
}

HOST_LAST_OUT=""; HOST_LAST_STATUS=""
host_exec() { # label, remote-script-file; polls the invocation to a terminal status within WAIT_SECONDS
  local label="$1" script="$2" b64 cid params inv st out err tries max_tries code
  max_tries=$((WAIT_SECONDS / 5 + 1)); [ "$max_tries" -lt 1 ] && max_tries=1
  b64="$(base64 < "$script" | tr -d '\n')"
  params="$(jq -n --arg c "echo ${b64} | base64 -d | bash" '{commands:[$c]}')"
  if ! cid="$(aws ssm send-command --region "$AWS_REGION" --instance-ids "$INSTANCE_ID" --document-name AWS-RunShellScript \
      --comment "kx-test host refresh: $label" --parameters "$params" --query Command.CommandId --output text 2>"$TMP/aws.err")"; then
    aws_fail "ssm:SendCommand" "AWS-RunShellScript on the kx-test instance (tag KxEnv=test)" "$TMP/aws.err"
  fi
  cid="$(printf '%s' "$cid" | tr -d '\r\n')"
  [ -n "$cid" ] && [ "$cid" != "None" ] || fail "SSM send-command returned no command id for $label"
  tries=0; st=""; inv=""
  while :; do
    if inv="$(aws ssm get-command-invocation --region "$AWS_REGION" --command-id "$cid" --instance-id "$INSTANCE_ID" --output json 2>"$TMP/aws.err")"; then
      st="$(printf '%s' "$inv" | jq -r '.Status // "Unknown"')"
      case "$st" in Success|Failed|Cancelled|TimedOut) break ;; esac
    else
      if grep -qE 'AccessDenied|AccessDeniedException|Forbidden' "$TMP/aws.err"; then
        aws_fail "ssm:GetCommandInvocation" "the kx-test command for $label" "$TMP/aws.err"
      fi
      if grep -qE 'InvocationDoesNotExist|Throttl|TooManyRequests' "$TMP/aws.err"; then
        st="$(grep -q 'InvocationDoesNotExist' "$TMP/aws.err" && echo InvocationDoesNotExist || echo Throttled)"
        inv=""
      else
        code="$(grep -oE '\(([A-Za-z0-9]+)\)' "$TMP/aws.err" | head -1 | tr -d '()')"
        inv=""
        HOST_LAST_OUT=""
        keep_lock_and_fail "could not read the SSM invocation for $label (AWS code: ${code:-unknown}); state unknown - check the host before any further action"
      fi
    fi
    [ -n "$inv" ] && HOST_LAST_OUT="$(printf '%s' "$inv" | jq -r '.StandardOutputContent // ""')"
    tries=$((tries + 1))
    if [ "$tries" -ge "$max_tries" ]; then
      keep_lock_and_fail "SSM command for $label is still ${st} after ${WAIT_SECONDS}s; it was NOT reported as failed or restored and may still be running on the host - do not retry blindly; check the host (mode=plan) before any further action"
    fi
    sleep 5
  done
  out="$(printf '%s' "$inv" | jq -r '.StandardOutputContent // ""')"
  err="$(printf '%s' "$inv" | jq -r '.StandardErrorContent // ""')"
  echo "--- host $label: status=$st ---"
  [ -z "$out" ] || printf '%s\n' "$out"
  if [ -n "$err" ]; then
    echo "--- host $label stderr (identifier-like lines redacted; names/hashes only) ---"
    printf '%s\n' "$err" | while IFS= read -r _line; do
      if printf '%s' "$_line" | grep -qE 'arn:aws:|s3://|i-[0-9a-f]{8,}|(^|[^0-9])[0-9]{12}([^0-9]|$)'; then
        echo "[redacted host stderr line: identifier-like content]"
      else
        printf '%s\n' "$_line"
      fi
    done
  fi
  HOST_LAST_OUT="$out"; HOST_LAST_STATUS="$st"
  [ "$st" = "Success" ]
}

# Host-side provenance check: the runner-computed sha256 of the three tooling files is carried INSIDE every SSM command and verified
# on the host before any of them is executed as root. (Payload files are pinned by the manifest; --verify-source checks them.)
remote_tooling_check() {
  cat <<EOF
sha_of() { if command -v sha256sum >/dev/null 2>&1; then sha256sum "\$1" | awk '{print \$1}'; else shasum -a 256 "\$1" | awk '{print \$1}'; fi; }
bad=0
_got=\$(sha_of "\$D/kx-host-refresh.sh" 2>/dev/null || true)
[ "\$_got" = "$SH_SHA" ] || { echo "STOP: staged tooling digest mismatch: kx-host-refresh.sh"; bad=1; }
_got=\$(sha_of "\$D/host-refresh-manifest.json" 2>/dev/null || true)
[ "\$_got" = "$MF_SHA" ] || { echo "STOP: staged tooling digest mismatch: host-refresh-manifest.json"; bad=1; }
_got=\$(sha_of "\$D/kx-host-refresh-manifest.mjs" 2>/dev/null || true)
[ "\$_got" = "$GEN_SHA" ] || { echo "STOP: staged tooling digest mismatch: kx-host-refresh-manifest.mjs"; bad=1; }
[ "\$bad" = 0 ] || exit 1
EOF
}
remote_verify_source() {
  cat <<EOF
set -eu
D=$D_REMOTE
install -d -m 0700 "\$D"
aws s3 sync "s3://$DEPLOY_BUCKET/$S3_HOST_PREFIX/stage/" "\$D/" --only-show-errors
$(remote_tooling_check)
bash "\$D/kx-host-refresh.sh" --verify-source --source-dir "\$D" --manifest "\$D/host-refresh-manifest.json"
EOF
}
remote_plan() {
  cat <<EOF
set -u
D=$D_REMOTE
$(remote_tooling_check)
out=\$(bash "\$D/kx-host-refresh.sh" --plan --source-dir "\$D" --manifest "\$D/host-refresh-manifest.json" 2>&1)
rc=\$?
printf '%s\n' "\$out"
printf '@@PLAN_RC=%s\n' "\$rc"
exit 0
EOF
}
remote_apply() {
  cat <<EOF
set -u
D=$D_REMOTE
$(remote_tooling_check)
M="\$D/host-refresh-manifest.json"
bash "\$D/kx-host-refresh.sh" --apply --source-dir "\$D" --manifest "\$M"; rc=\$?
printf '@@APPLY_RC=%s\n' "\$rc"
exit "\$rc"
EOF
}
remote_post() {
  cat <<EOF
set -u
D=$D_REMOTE
$(remote_tooling_check)
M="\$D/host-refresh-manifest.json"
bash "\$D/kx-host-refresh.sh" --plan --source-dir "\$D" --manifest "\$M"; rc=\$?
printf '@@PLAN_AFTER_RC=%s\n' "\$rc"
[ "\$rc" = 0 ] || exit 1
bash "\$D/kx-host-refresh.sh" --apply --source-dir "\$D" --manifest "\$M"; rc=\$?
printf '@@APPLY_AGAIN_RC=%s\n' "\$rc"
[ "\$rc" = 0 ] || exit 1
exit 0
EOF
}
remote_rollback() {
  cat <<EOF
set -u
D=$D_REMOTE
$(remote_tooling_check)
M="\$D/host-refresh-manifest.json"
bash "\$D/kx-host-refresh.sh" --rollback "$ROLLBACK_STAMP" --manifest "\$M"
rc=\$?
printf '@@ROLLBACK_RC=%s\n' "\$rc"
exit "\$rc"
EOF
}
remote_verify_render() {
  cat <<EOF
set -u
D=$D_REMOTE
$(remote_tooling_check)
TS=\$(date -u +%Y%m%dT%H%M%SZ)
bash "\$D/kx-host-refresh.sh" --verify-render --tmp-dir "/root/kx-env-dryrun-\$TS"
rc=\$?
printf '@@VERIFY_RENDER_RC=%s\n' "\$rc"
exit "\$rc"
EOF
}

# ---------------------------------------------------------------- S3 deploy lock (same protocol as gha-kx-test-release.sh)
lock_age_minutes() {
  local lm
  lm="$(aws s3api head-object --bucket "$DEPLOY_BUCKET" --key "$LOCK_KEY" --query LastModified --output text 2>/dev/null || true)"
  [ -n "$lm" ] && [ "$lm" != "None" ] || { echo ""; return 0; }
  python3 - "$lm" <<'PY'
import sys
from datetime import datetime, timezone
raw = sys.argv[1].replace("Z", "+00:00")
try:
    dt = datetime.fromisoformat(raw)
except ValueError:
    from email.utils import parsedate_to_datetime
    dt = parsedate_to_datetime(raw)
if dt.tzinfo is None:
    dt = dt.replace(tzinfo=timezone.utc)
print(int((datetime.now(timezone.utc) - dt.astimezone(timezone.utc)).total_seconds() // 60))
PY
}
release_lock() {
  local got
  [ "$LOCK_HELD" = 1 ] || return 0
  got="$(aws s3 cp "s3://$DEPLOY_BUCKET/$LOCK_KEY" - 2>/dev/null || true)"
  if [ "$got" = "$LOCK_BODY" ]; then
    aws s3 rm "s3://$DEPLOY_BUCKET/$LOCK_KEY" --only-show-errors || true
    echo "deploy lock released"
  fi
  LOCK_HELD=0
}
ensure_unlocked_for_plan() {
  local code
  if aws s3api head-object --bucket "$DEPLOY_BUCKET" --key "$LOCK_KEY" >/dev/null 2>"$TMP/aws.err"; then
    fail "deploy lock $LOCK_KEY is held (a release is running); wait for it to finish and re-run mode=plan"
  fi
  if grep -qE 'AccessDenied|AccessDeniedException|Forbidden' "$TMP/aws.err"; then
    aws_fail "s3:GetObject" "object $LOCK_KEY in the deploy bucket" "$TMP/aws.err"
  fi
  if grep -qE '\(404\)|NotFound|NoSuchKey|Not Found' "$TMP/aws.err"; then
    echo "lock: no deploy running ($LOCK_KEY absent)"
    return 0
  fi
  code="$(grep -oE '\(([A-Za-z0-9]+)\)' "$TMP/aws.err" | head -1 | tr -d '()')"
  fail "could not read the deploy lock object $LOCK_KEY (AWS code: ${code:-unknown}); lock state unknown, refusing mode=plan"
}
acquire_lock_for_apply() {
  local i age
  local attempts=$((LOCK_WAIT_MINUTES * 3))
  local lock_file="$TMP/lock.body"
  LOCK_BODY="run=${GITHUB_RUN_ID} repo=${GITHUB_REPOSITORY} at=$(date -u +%Y-%m-%dT%H:%M:%SZ) job=host-refresh"
  printf '%s\n' "$LOCK_BODY" > "$lock_file"
  case "$LOCK_WAIT_MINUTES" in ''|*[!0-9]*) fail "LOCK_WAIT_MINUTES must be a whole number" ;; esac
  case "$LOCK_STALE_MINUTES" in ''|*[!0-9]*) fail "LOCK_STALE_MINUTES must be a whole number" ;; esac
  i=1
  while [ "$i" -le "$attempts" ]; do
    if aws s3api put-object --bucket "$DEPLOY_BUCKET" --key "$LOCK_KEY" --body "$lock_file" --content-type text/plain --if-none-match "*" >/dev/null 2>"$TMP/aws.err"; then
      LOCK_HELD=1
      echo "lock: acquired $LOCK_KEY"
      return 0
    fi
    if grep -qE 'AccessDenied|AccessDeniedException|Forbidden' "$TMP/aws.err"; then
      aws_fail "s3:PutObject" "object $LOCK_KEY in the deploy bucket" "$TMP/aws.err"
    fi
    age="$(lock_age_minutes)"
    if [ -n "$age" ] && [ "$age" -ge "$LOCK_STALE_MINUTES" ]; then
      echo "lock: stale (${age}m >= ${LOCK_STALE_MINUTES}m); clearing"
      aws s3 rm "s3://$DEPLOY_BUCKET/$LOCK_KEY" --only-show-errors 2>"$TMP/aws.err" || aws_fail "s3:DeleteObject" "object $LOCK_KEY in the deploy bucket" "$TMP/aws.err"
      continue
    fi
    echo "lock: held (age=${age:-unknown}m); waiting 20s ($i/$attempts)"
    sleep 20
    i=$((i + 1))
  done
  fail "timed out waiting for the deploy lock $LOCK_KEY; nothing was changed"
}

# ---------------------------------------------------------------- host steps
host_verify_source() {
  remote_verify_source > "$TMP/remote-verify-source.sh"
  if ! host_exec "verify-source" "$TMP/remote-verify-source.sh"; then
    fail "host --verify-source failed (status=$HOST_LAST_STATUS); nothing was changed"
  fi
  printf '%s\n' "$HOST_LAST_OUT" | grep -q 'source: expected=17 missing=0 mismatch=0' || fail "host --verify-source summary is not expected=17 missing=0 mismatch=0"
}

host_plan_capture() {
  remote_plan > "$TMP/remote-plan.sh"
  if ! host_exec "plan" "$TMP/remote-plan.sh"; then
    fail "host --plan failed (status=$HOST_LAST_STATUS); nothing was changed"
  fi
  PLAN_OUT="$(printf '%s\n' "$HOST_LAST_OUT" | sed -n '1,/^@@PLAN_RC=/p' | sed '$d')"
  PLAN_RC="$(printf '%s\n' "$HOST_LAST_OUT" | sed -n 's/^@@PLAN_RC=//p' | tail -1)"
  case "$PLAN_RC" in
    0|1) ;;
    *) fail "host --plan returned an unexpected rc (${PLAN_RC:-missing}); nothing was changed" ;;
  esac
  printf '%s\n' "$PLAN_OUT" | grep -qE '^plan: changes=[0-9]+ \(file=[0-9]+ unit=[0-9]+\) same=[0-9]+ expected=17$' \
    || fail "host --plan output lacks the expected names-only summary line"
  PLAN_CHANGES="$(printf '%s\n' "$PLAN_OUT" | sed -n 's/^plan: changes=\([0-9]*\) .*/\1/p' | tail -1)"
  PLAN_DIGEST="$(printf '%s\n' "$PLAN_OUT" | sha256_stdin)"
  echo "plan: digest=$PLAN_DIGEST rc=$PLAN_RC changes=$PLAN_CHANGES"
}

host_verify_render() {
  remote_verify_render > "$TMP/remote-verify-render.sh"
  if ! host_exec "verify-render" "$TMP/remote-verify-render.sh"; then
    fail "host --verify-render failed or reported an unsafe render (status=$HOST_LAST_STATUS); nothing live on the host was written by it"
  fi
  printf '%s\n' "$HOST_LAST_OUT" | grep -q '^verify_render: done (names only; temp dir removed)$' || fail "host --verify-render did not report completion (names only)"
}

# ---------------------------------------------------------------- plan marker
write_plan_marker() {
  local created created_epoch expires_epoch marker_key
  created="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  created_epoch="$(date +%s)"
  expires_epoch=$((created_epoch + PLAN_MAX_AGE_MINUTES * 60))
  [ -n "$PLAN_CHANGES" ] || fail "internal: plan changes count missing"
  MARKER_FILE="$TMP/plan-marker.json"
  jq -n --arg pin "$PIN" --arg repo "$GITHUB_REPOSITORY" --arg run "$GITHUB_RUN_ID" --arg attempt "$GITHUB_RUN_ATTEMPT" \
        --arg sha "$GITHUB_SHA" --arg tooling "$TOOLING_SHA256" --arg digest "$PLAN_DIGEST" --argjson planRc "$PLAN_RC" \
        --arg changes "$PLAN_CHANGES" --arg created "$created" --argjson ce "$created_epoch" --argjson ee "$expires_epoch" \
    '{schemaVersion: 1, workflow: "kx-test-host-refresh", mode: "plan", repo: $repo, runId: $run, runAttempt: $attempt,
      headSha: $sha, ref: "refs/heads/main", host: "kx-test", pin: $pin, toolingSha256: $tooling,
      planDigest: $digest, planRc: $planRc, planChanges: $changes, createdAt: $created,
      createdAtEpoch: $ce, expiresAtEpoch: $ee}' > "$MARKER_FILE" || fail "cannot build the plan marker"
  marker_key="$S3_HOST_PREFIX/plan-$GITHUB_RUN_ID.json"
  if ! aws s3 cp "$MARKER_FILE" "s3://$DEPLOY_BUCKET/$marker_key" --only-show-errors 2>"$TMP/aws.err"; then
    aws_fail "s3:PutObject" "object $marker_key in the deploy bucket" "$TMP/aws.err"
  fi
  MARKER_KEY="$marker_key"
}

# ---------------------------------------------------------------- apply-side plan verification
fetch_and_validate_marker() {
  local marker_key now_epoch
  marker_key="$S3_HOST_PREFIX/plan-$PLAN_RUN_ID.json"
  MARKER_FILE="$TMP/plan-$PLAN_RUN_ID.json"
  if ! aws s3 cp "s3://$DEPLOY_BUCKET/$marker_key" "$MARKER_FILE" --only-show-errors 2>"$TMP/aws.err"; then
    if grep -qE 'AccessDenied|AccessDeniedException|Forbidden' "$TMP/aws.err"; then
      aws_fail "s3:GetObject" "object $marker_key in the deploy bucket" "$TMP/aws.err"
    fi
    fail "no plan marker for plan_run_id=$PLAN_RUN_ID (object $marker_key is absent); run mode=plan first, then pass its run id"
  fi
  jq -e 'type == "object"' "$MARKER_FILE" >/dev/null 2>&1 || fail "plan marker for run $PLAN_RUN_ID is not valid JSON"
  [ "$(jq -r '.schemaVersion // ""' "$MARKER_FILE")" = "1" ] || fail "plan marker schemaVersion is not 1"
  [ "$(jq -r '.mode // ""' "$MARKER_FILE")" = "plan" ] || fail "plan marker is not from a plan run"
  [ "$(jq -r '.pin // ""' "$MARKER_FILE")" = "$PIN" ] || fail "plan marker pin does not match this tooling pin $PIN; run mode=plan again"
  [ "$(jq -r '.repo // ""' "$MARKER_FILE")" = "$GITHUB_REPOSITORY" ] || fail "plan marker repo does not match $GITHUB_REPOSITORY"
  [ "$(jq -r '.runId // ""' "$MARKER_FILE")" = "$PLAN_RUN_ID" ] || fail "plan marker runId does not match plan_run_id=$PLAN_RUN_ID"
  [ "$(jq -r '.toolingSha256 // ""' "$MARKER_FILE")" = "$TOOLING_SHA256" ] \
    || fail "plan marker was written by different tooling (marker tooling sha256 differs from this run); run mode=plan again on current main"
  MARKER_PLAN_DIGEST="$(jq -r '.planDigest // ""' "$MARKER_FILE")"
  case "$MARKER_PLAN_DIGEST" in ????????????????????????????????????????????????????????????????) ;; *) fail "plan marker has no 64-hex planDigest" ;; esac
  MARKER_PLAN_RC="$(jq -r '.planRc // ""' "$MARKER_FILE")"
  case "$MARKER_PLAN_RC" in 0|1) ;; *) fail "plan marker has an invalid planRc" ;; esac
  MARKER_HEAD_SHA="$(jq -r '.headSha // ""' "$MARKER_FILE")"
  [ -n "$MARKER_HEAD_SHA" ] || fail "plan marker has no headSha"
  now_epoch="$(date +%s)"
  case "$(jq -r '.expiresAtEpoch // ""' "$MARKER_FILE")" in
    ''|*[!0-9]*) fail "plan marker has no expiresAtEpoch" ;;
    *) [ "$(jq -r '.expiresAtEpoch' "$MARKER_FILE")" -gt "$now_epoch" ] || fail "plan marker for run $PLAN_RUN_ID expired (older than ${PLAN_MAX_AGE_MINUTES}m); run mode=plan again" ;;
  esac
  echo "marker: run=$PLAN_RUN_ID pin=$PIN plan_digest=$MARKER_PLAN_DIGEST tooling_ok=yes"
}

verify_plan_run_meta() {
  local run_json
  command -v gh >/dev/null 2>&1 || fail "gh CLI is required for the plan-run metadata check"
  run_json="$(GH_TOKEN="$GH_TOKEN" gh api "repos/$GITHUB_REPOSITORY/actions/runs/$PLAN_RUN_ID" 2>"$TMP/gh.err")" \
    || { cat "$TMP/gh.err" >&2 2>/dev/null || true; fail "cannot read plan run $PLAN_RUN_ID via the GitHub API (needs actions: read); nothing was changed"; }
  printf '%s' "$run_json" | jq -e 'type == "object"' >/dev/null 2>&1 || fail "GitHub API returned an unexpected plan-run object"
  [ "$(printf '%s' "$run_json" | jq -r '.path // ""')" = "$WORKFLOW_PATH" ] || fail "plan run $PLAN_RUN_ID is not a run of $WORKFLOW_PATH"
  [ "$(printf '%s' "$run_json" | jq -r '.event // ""')" = "workflow_dispatch" ] || fail "plan run $PLAN_RUN_ID was not a manual workflow_dispatch run"
  [ "$(printf '%s' "$run_json" | jq -r '.head_branch // ""')" = "main" ] || fail "plan run $PLAN_RUN_ID did not run on main"
  [ "$(printf '%s' "$run_json" | jq -r '.status // ""')" = "completed" ] || fail "plan run $PLAN_RUN_ID is not completed"
  [ "$(printf '%s' "$run_json" | jq -r '.conclusion // ""')" = "success" ] || fail "plan run $PLAN_RUN_ID did not succeed"
  [ "$(printf '%s' "$run_json" | jq -r '.head_sha // ""')" = "$MARKER_HEAD_SHA" ] || fail "plan run $PLAN_RUN_ID head_sha does not match the marker headSha"
  echo "plan_run: run=$PLAN_RUN_ID workflow=$WORKFLOW_PATH event=workflow_dispatch branch=main conclusion=success"
}

# ---------------------------------------------------------------- modes
run_plan() {
  local marker_key
  prepare_stage
  upload_stage
  resolve_instance
  ensure_unlocked_for_plan
  host_verify_source
  host_plan_capture
  write_plan_marker
  marker_key="$MARKER_KEY"
  echo "PLAN_OK run=$GITHUB_RUN_ID pin=$PIN tooling_sha256=$TOOLING_SHA256 plan_digest=$PLAN_DIGEST plan_rc=$PLAN_RC changes=$PLAN_CHANGES marker=s3://<deploy-bucket>/$marker_key"
  summary "### kx-test host-script refresh — plan (read-only)"
  summary ""
  summary "- run: \`$GITHUB_RUN_ID\`; pin: \`$PIN\`; tooling sha256: \`$TOOLING_SHA256\`"
  summary "- host plan: digest \`$PLAN_DIGEST\`, rc=$PLAN_RC, changes=$PLAN_CHANGES; no renderer was executed by this plan (the dry-run render runs only after apply, runbook Step 5)"
  summary "- plan marker: \`s3://<deploy-bucket>/$marker_key\` (valid ${PLAN_MAX_AGE_MINUTES}m; pass run id $GITHUB_RUN_ID as plan_run_id to mode=apply)"
  summary "- Nothing on the host was changed by this plan; the next action is a reviewed mode=apply (separate dispatch)."
  summary "- Runbook Step 6 (first MP release) is a separate action; this route does not deploy."
}

run_rollback() {
  acquire_lock_for_apply
  prepare_stage
  upload_stage
  resolve_instance
  host_verify_source
  remote_rollback > "$TMP/remote-rollback.sh"
  if ! host_exec "rollback" "$TMP/remote-rollback.sh"; then
    echo "STOP: host --rollback did not return rc=0 (SSM status=$HOST_LAST_STATUS; see output above)." >&2
    echo "STOP: a 'backup not found'/lock/precondition error changed nothing; otherwise check the printed ROLLBACK_* lines and mismatches and report names-only output." >&2
    echo "STOP: if the env swap happened, the pre-rollback env dir is kept root-only at /var/backups/kx-host-refresh/pre-rollback-$ROLLBACK_STAMP-env." >&2
    exit 1
  fi
  printf '%s\n' "$HOST_LAST_OUT" | grep -q '^@@ROLLBACK_RC=0$' || fail "rollback output lacks @@ROLLBACK_RC=0"
  printf '%s\n' "$HOST_LAST_OUT" | grep -q "^rollback: stamp=${ROLLBACK_STAMP} lib_restored=[0-9][0-9]* env_restored=[0-9][0-9]* units_restored=[0-9][0-9]* mismatches=0$" \
    || fail "rollback output does not show 'rollback: stamp=${ROLLBACK_STAMP} lib_restored=… env_restored=… units_restored=… mismatches=0'; report the names-only output"
  echo "ROLLBACK_OK run=$GITHUB_RUN_ID pin=$PIN tooling_sha256=$TOOLING_SHA256 stamp=$ROLLBACK_STAMP"
  echo "note: pre-refresh host scripts, unit copies and env tree are restored (the pre-rollback env dir is kept root-only at /var/backups/kx-host-refresh/pre-rollback-$ROLLBACK_STAMP-env; backup /var/backups/kx-host-refresh/$ROLLBACK_STAMP kept); the next release uses the restored scripts."
  summary "### kx-test host-script refresh — rollback"
  summary ""
  summary "- run: \`$GITHUB_RUN_ID\`; pin: \`$PIN\`; tooling sha256: \`$TOOLING_SHA256\`; backup stamp rolled back: \`$ROLLBACK_STAMP\`"
  summary "- host: \`--rollback\` restored lib/units/env exactly (\`mismatches=0\`, names/counts only); pre-rollback env kept root-only; no container or release pointer changed."
  summary "- after a rollback the host runs its pre-refresh scripts again; run the first release only after the coordinator re-assesses."
}

run_apply() {
  acquire_lock_for_apply
  fetch_and_validate_marker
  verify_plan_run_meta
  prepare_stage
  upload_stage
  resolve_instance
  host_verify_source
  host_plan_capture
  [ "$PLAN_RC" = "$MARKER_PLAN_RC" ] || fail "host --plan rc ($PLAN_RC) differs from the reviewed plan rc ($MARKER_PLAN_RC); no apply was run - run mode=plan again"
  [ "$PLAN_DIGEST" = "$MARKER_PLAN_DIGEST" ] || fail "host state changed since plan run $PLAN_RUN_ID (plan digest differs from the reviewed plan); no apply was run - run mode=plan again"
  echo "plan_check: host plan digest equals the reviewed plan ($MARKER_PLAN_DIGEST); applying"
  remote_apply > "$TMP/remote-apply.sh"
  if ! host_exec "apply" "$TMP/remote-apply.sh"; then
    BACKUP_STAMP="$(printf '%s\n' "$HOST_LAST_OUT" | sed -n 's/^backup: .*\/\([^/]*\) (lib, units, env, release.txt) - root-only$/\1/p' | tail -1)"
    echo "STOP: host --apply failed (SSM status=$HOST_LAST_STATUS; see output above)." >&2
    echo "STOP: a failed install/verify restores the pre-refresh lib/units itself (RESTORE_REMOVED lines); a lock-held rc=3 changed nothing." >&2
    if [ -n "$BACKUP_STAMP" ]; then
      echo "STOP: backup stamp $BACKUP_STAMP is the rollback point; do NOT retry blindly - report the names-only output to the coordinator." >&2
    else
      echo "STOP: no backup line was printed before the failure point; report the names-only output to the coordinator (do not retry blindly)." >&2
    fi
    exit 1
  fi
  printf '%s\n' "$HOST_LAST_OUT" | grep -q '^@@APPLY_RC=0$' || fail "host apply output lacks @@APPLY_RC=0"
  BACKUP_STAMP="$(printf '%s\n' "$HOST_LAST_OUT" | sed -n 's/^backup: .*\/\([^/]*\) (lib, units, env, release.txt) - root-only$/\1/p' | tail -1)"
  [ -n "$BACKUP_STAMP" ] || fail "apply output did not name the backup stamp"
  HOST_BACKUP_NOTE="$BACKUP_STAMP"
  remote_post > "$TMP/remote-post.sh"
  if ! host_exec "post-apply plan + idempotency" "$TMP/remote-post.sh"; then
    echo "STOP: the first --apply reported success (backup stamp $BACKUP_STAMP), but the post-apply check failed (SSM status=$HOST_LAST_STATUS)." >&2
    echo "STOP: the host was NOT rolled back automatically. Backup /var/backups/kx-host-refresh/$BACKUP_STAMP is the rollback point; report the names-only output to the coordinator." >&2
    exit 1
  fi
  printf '%s\n' "$HOST_LAST_OUT" | grep -q '^@@PLAN_AFTER_RC=0$' || { echo "STOP: post-apply --plan did not return rc=0; the host was NOT rolled back automatically (backup stamp $BACKUP_STAMP). Report names-only output." >&2; exit 1; }
  printf '%s\n' "$HOST_LAST_OUT" | grep -q '^@@APPLY_AGAIN_RC=0$' || { echo "STOP: second --apply did not return rc=0; the host was NOT rolled back automatically (backup stamp $BACKUP_STAMP). Report names-only output." >&2; exit 1; }
  printf '%s\n' "$HOST_LAST_OUT" | grep -q '^already in sync: nothing to do$' || { echo "STOP: second --apply did not report 'already in sync: nothing to do'; the host was NOT rolled back automatically (backup stamp $BACKUP_STAMP). Report names-only output." >&2; exit 1; }
  host_verify_render
  echo "APPLY_OK run=$GITHUB_RUN_ID plan_run=$PLAN_RUN_ID pin=$PIN tooling_sha256=$TOOLING_SHA256 plan_digest=$PLAN_DIGEST backup_stamp=$BACKUP_STAMP"
  echo "rollback_pointer: bash $D_REMOTE/kx-host-refresh.sh --rollback $BACKUP_STAMP --manifest $D_REMOTE/host-refresh-manifest.json (runbook section 6; needs the SSM route)"
  summary "### kx-test host-script refresh — apply"
  summary ""
  summary "- run: \`$GITHUB_RUN_ID\`; plan run: \`$PLAN_RUN_ID\`; pin: \`$PIN\`; tooling sha256: \`$TOOLING_SHA256\`"
  summary "- reviewed plan digest: \`$PLAN_DIGEST\` (re-checked on the host immediately before apply); backup stamp: \`$BACKUP_STAMP\`"
  summary "- applied: {\`--apply\`, post-apply plan \`changes=0\`, second \`--apply\` already in sync, dry-run \`--verify-render\` names only} all succeeded on the kx-test instance"
  summary "- no container, release pointer, env file or secret was changed; the refreshed scripts take effect on the next release (runbook Step 6, separate action)."
  summary "- rollback (if needed): runbook section 6 with the backup stamp above; keep \`$D_REMOTE\` until the window closes."
}

cleanup() {
  release_lock 2>/dev/null || true
  [ -n "$STAGE" ] && rm -rf "$STAGE" 2>/dev/null || true
  [ -n "$TMP" ] && rm -rf "$TMP" 2>/dev/null || true
}

main() {
  validate_env
  TMP="$(mktemp -d "${TMPDIR:-/tmp}/kx-gha-refresh-work.XXXXXX")" || fail "cannot create a temp dir"
  trap 'exit 130' INT TERM
  trap cleanup EXIT
  TOOLING_SHA256="$(tooling_hash)" || exit 1
  SH_SHA="$(sha256_file "$here/kx-host-refresh.sh")" || fail "cannot hash kx-host-refresh.sh"
  MF_SHA="$(sha256_file "$here/host-refresh-manifest.json")" || fail "cannot hash host-refresh-manifest.json"
  GEN_SHA="$(sha256_file "$here/kx-host-refresh-manifest.mjs")" || fail "cannot hash kx-host-refresh-manifest.mjs"
  echo "route: kx-test host-script refresh; mode=$MODE pin=$PIN tooling_sha256=$TOOLING_SHA256"
  echo "tooling_digests: kx-host-refresh.sh=$(printf '%.12s' "$SH_SHA") host-refresh-manifest.json=$(printf '%.12s' "$MF_SHA") kx-host-refresh-manifest.mjs=$(printf '%.12s' "$GEN_SHA") (carried into every SSM command)"
  case "$MODE" in
    plan) run_plan ;;
    apply) run_apply ;;
    rollback) run_rollback ;;
  esac
}

main "$@"
