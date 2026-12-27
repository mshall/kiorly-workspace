#!/usr/bin/env bash
# kx-test host status (W306). READ-ONLY: reads the running containers, free disk, the release records in S3, image existence in ECR and public health URLs; writes NOTHING
# (no S3 put, no lock, no ECR tag, no SSM command other than the fixed read-only probe kx-test-host-status.host.sh, no docker prune/pull). Called by the workflow
# `kx-test-host-status` (OIDC deploy role); the report goes to stdout and $GITHUB_STEP_SUMMARY after masking (account ids, instance ids, IPs).
# Caller: kiorly-marketplace `.github/workflows/kx-test-host-status.yml` (the OIDC deploy role secret lives in the product repos, not here).
# Env: DEPLOY_BUCKET, AWS_REGION, KX_REGISTRY (<registry>/kx-test), MIN_FREE_GIB (default 8). Exit 1 when any section could not be read (fail closed); findings do not fail the job.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; root="$(cd "$here/../../../.." && pwd)"
: "${DEPLOY_BUCKET:?}" "${AWS_REGION:?}" "${KX_REGISTRY:?}"
MIN_FREE_GIB="${MIN_FREE_GIB:-8}"
OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
ERRF="$OUT/errors.tsv"; : > "$ERRF"
fail() { printf '%s\t%s\n' "$1" "$2" >> "$ERRF"; }
code_of() { grep -oE '\((ImageNotFoundException|RepositoryNotFoundException|AccessDeniedException|ThrottlingException|[A-Za-z]+Exception)\)' <<<"$1" | head -1 | tr -d '()'; }
# the payload may only contain commands of the read-only allowlist (same check as the selftest)
bad="$(node -e 'import("'"$here"'/kx-test-host-status.mjs").then(m=>{const t=require("fs").readFileSync(process.argv[1],"utf8");const b=m.assertReadOnlyPayload(t);if(b.length){console.log(b.join("\n"));process.exit(1)}})' "$here/kx-test-host-status.host.sh")" || { echo "::error::host probe contains a command outside the read-only allowlist: $bad" >&2; exit 2; }

# 1. host probe through the same SSM path as the release disk preflight (AWS-RunShellScript, base64 payload, bash)
instance_id="$(aws ec2 describe-instances --region "$AWS_REGION" --filters "Name=tag:KxEnv,Values=test" "Name=instance-state-name,Values=running" --query 'Reservations[0].Instances[0].InstanceId' --output text 2>/dev/null || true)"
if [ -z "$instance_id" ] || [ "$instance_id" = None ]; then fail host "kx-test instance not found or not readable"; else
  b64="$(base64 < "$here/kx-test-host-status.host.sh" | tr -d '\n')"
  cid="$(aws ssm send-command --region "$AWS_REGION" --instance-ids "$instance_id" --document-name AWS-RunShellScript --comment "kx-test host status (read-only)" \
    --parameters "$(jq -n --arg c "echo ${b64} | base64 -d | bash" '{commands:[$c]}')" --query Command.CommandId --output text 2>"$OUT/ssm.err")" || { fail host "ssm send-command refused ($(code_of "$(cat "$OUT/ssm.err")"))"; cid=""; }
  if [ -n "$cid" ]; then
    aws ssm wait command-executed --region "$AWS_REGION" --command-id "$cid" --instance-id "$instance_id" >/dev/null 2>&1 || true
    st="$(aws ssm get-command-invocation --region "$AWS_REGION" --command-id "$cid" --instance-id "$instance_id" --query Status --output text 2>/dev/null || echo unknown)"
    aws ssm get-command-invocation --region "$AWS_REGION" --command-id "$cid" --instance-id "$instance_id" --query StandardOutputContent --output text > "$OUT/host.txt" 2>/dev/null || true
    [ "$st" = Success ] || fail host "ssm probe status $st"
  fi
fi

# 2. release records in S3 (read only; the deploy lock is only read, never taken)
s3get() { aws s3 cp "s3://$DEPLOY_BUCKET/$1" "$OUT/$2" --only-show-errors 2>"$OUT/s3.err" || { [ "${3:-required}" = optional ] || fail "s3:$1" "not readable ($(code_of "$(cat "$OUT/s3.err")"))"; : > "$OUT/$2"; }; }
s3get releases/current/release.env s3-current.env; s3get releases/current/RELEASE_ID s3-current.id
s3get releases/previous/release.env s3-previous.env optional; s3get releases/previous/RELEASE_ID s3-previous.id optional
s3get state/test/applied applied.txt
s3get locks/gha-deploy.lock lock.txt optional

# 3. which image tags exist in the BUILD repositories (describe-images by tag: read only)
reg_prefix="${KX_REGISTRY#*/}"   # e.g. kx-test
node "$here/kx-test-host-status.mjs" queries --dir "$OUT" > "$OUT/queries.txt" 2>/dev/null || fail queries "could not derive the tag list"
: > "$OUT/ecr.tsv"
while IFS=$'\t' read -r repo tag; do
  [ -n "$repo" ] || continue
  if res="$(aws ecr describe-images --region "$AWS_REGION" --repository-name "$reg_prefix/$repo" --image-ids "imageTag=$tag" --query 'imageDetails[0].imageTags[0]' --output text 2>&1)"; then state=FOUND
  else case "$res" in *ImageNotFoundException*) state=MISSING;; *) state="ERROR:$(code_of "$res")";; esac; fi
  printf '%s\t%s\t%s\n' "$repo" "$tag" "$state" >> "$OUT/ecr.tsv"
done < "$OUT/queries.txt"
# the protected release repository (W277) may not be applied yet: absent is a finding, not a failure
if res="$(aws ecr describe-repositories --region "$AWS_REGION" --repository-names "$reg_prefix/release" --query 'repositories[0].repositoryName' --output text 2>&1)"; then
  tags="$(aws ecr list-images --region "$AWS_REGION" --repository-name "$reg_prefix/release" --query 'imageIds[?imageTag!=`null`].imageTag' --output json 2>/dev/null | jq -c '[.[] | select(test("^(deployed|rollback|candidate)-"))] | sort' 2>/dev/null || echo '[]')"
  jq -n --argjson t "${tags:-[]}" '{exists:true,tags:$t}' > "$OUT/release-repo.json"
else case "$res" in *RepositoryNotFoundException*) echo '{"exists":false,"tags":[]}' > "$OUT/release-repo.json";; *) fail ecr-release-repo "not readable ($(code_of "$res"))";; esac; fi

# 4. public health endpoints (the same list the smoke suite uses)
node --input-type=module -e 'import {HOSTS} from "'"$root"'/scripts/kx-test-smoke.mjs"; for (const h of HOSTS) console.log([h.name, h.base, h.health].join("\t"))' > "$OUT/hosts.tsv" 2>/dev/null || fail health "host list not readable"
: > "$OUT/health.tsv"
while IFS=$'\t' read -r name base path; do
  c="$(curl -sS -o /dev/null -w '%{http_code}' -m 20 "$base$path" 2>/dev/null || echo 000)"
  printf '%s\t%s\t%s\n' "$name" "$path" "$c" >> "$OUT/health.tsv"
done < "$OUT/hosts.tsv"

node "$here/kx-test-host-status.mjs" report --dir "$OUT" --min-free-gib "$MIN_FREE_GIB" | tee "$OUT/report.md"
rc=${PIPESTATUS[0]}
[ -z "${GITHUB_STEP_SUMMARY:-}" ] || cat "$OUT/report.md" >> "$GITHUB_STEP_SUMMARY"
exit "$rc"
