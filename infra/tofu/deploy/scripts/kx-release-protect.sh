#!/usr/bin/env bash
# Release-time image protection for kx-test (W277). Called by gha-kx-test-release.sh ONLY when KX_RELEASE_PROTECT=on (default off: nothing changes until the release
# repository exists, see docs/IMAGE_RETENTION_ROLLBACK.md). Never deletes anything.
#   kx-release-protect.sh pre     before the deploy: protect what is running now (it becomes the rollback target the moment the new release applies)
#   kx-release-protect.sh post    after the release applied and the smoke passed: write the manifest, move deployed-/rollback- tags, verify, store the manifest
# Env: DEPLOY_BUCKET, AWS_REGION, KX_REGISTRY (<registry>/kx-<env>), KX_ENV (default test), KX_COMPAT_FILE (JSON {service: {appVersion, dbSchema, apiContract, ...}}),
#      KX_COMPAT_DESCRIPTOR_FILE (provider-sites compat.json of the release SHA; D-T gate, default unset = no change), KX_DEPLOY_SERVICES (comma list of the --tag products),
#      KX_PROTECT_BOOTSTRAP=1 (first adoption: images that already expired are listed, not fatal), KX_ROLLBACK_DEPTH.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; compose="$here/../compose/docker-compose.yml"
phase="${1:?usage: kx-release-protect.sh pre|post}"
: "${DEPLOY_BUCKET:?}" "${AWS_REGION:?}" "${KX_REGISTRY:?}"
env_id="${KX_ENV:-test}"; reg="${KX_REGISTRY%/}"; rel="$reg/release"; work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
registry_host="${reg%%/*}"

# D-T compatibility gate (W311). Runs FIRST in the pre phase, before any registry login, copy or deploy step: an unsafe upgrade or rollback is refused here. Off unless a descriptor is
# supplied. The running manifest is the one stored by the last post phase; no manifest or one without the snapshot keys fails closed (KX_PROTECT_BOOTSTRAP=1 adopts the first release).
if [ "$phase" = pre ] && [ -n "${KX_COMPAT_DESCRIPTOR_FILE:-}" ]; then
  gate_args=(gate --descriptor "$KX_COMPAT_DESCRIPTOR_FILE" --deploy "${KX_DEPLOY_SERVICES:-}")
  if aws s3 cp "s3://$DEPLOY_BUCKET/releases/manifests/$env_id/latest.json" "$work/current-manifest.json" --only-show-errors 2>/dev/null; then gate_args+=(--current "$work/current-manifest.json"); fi
  [ "${KX_PROTECT_BOOTSTRAP:-0}" != 1 ] || gate_args+=(--bootstrap)
  node "$here/release-compat.mjs" "${gate_args[@]}" || { echo "::error::compatibility gate refused this release before any deploy step (see FAIL lines above)" >&2; exit 1; }
fi
aws ecr get-login-password --region "$AWS_REGION" | docker login --username AWS --password-stdin "$registry_host" >/dev/null
export KX_REGISTRY_BASIC="AWS:$(aws ecr get-login-password --region "$AWS_REGION")"
aws s3 cp "s3://$DEPLOY_BUCKET/releases/current/release.env" "$work/release.env" --only-show-errors
rid="$(aws s3 cp "s3://$DEPLOY_BUCKET/releases/current/RELEASE_ID" - --only-show-errors 2>/dev/null || echo unknown)"

# Q-614 (D-AG) pinned-image preflight on the RUNNING release: with protect=on this script runs before deploy.sh, so a running pin that already expired from its build repository
# must be refused HERE with the release manifest and `ecr-protect.sh restore --manifest` guidance. (deploy.sh's own preflight then checks the target release.) Read-only.
# Skipped for the one-off first-adoption bootstrap (KX_PROTECT_BOOTSTRAP=1), which lists expired images instead of failing (W415); restore them before the next release.
if [ "$phase" = pre ]; then
  if [ "${KX_PROTECT_BOOTSTRAP:-0}" = 1 ]; then
    echo "preflight skipped: KX_PROTECT_BOOTSTRAP=1 (first adoption lists expired running images; restore them before the next release)"
  else
    node "$here/deploy-preflight.mjs" --release-env "$work/release.env" --compose "$compose" --registry "$reg" --env "$env_id" --bucket "$DEPLOY_BUCKET" \
      --provider aws --region "${AWS_REGION:-eu-central-1}" --current-id "$rid" || exit $?
  fi
fi

# digests of every image the release.env references (services with a tag set and not "unset")
node --input-type=module -e '
import {readFileSync} from "node:fs"; const m=await import(process.argv[1]);
const env=m.parseEnv(readFileSync(process.argv[2],"utf8")); const reg=process.argv[3];
for (const {repository,envVar} of m.parseComposeImages(readFileSync(process.argv[4],"utf8"))) { const t=env[envVar]; if (t && t!=="unset") console.log(`${m.serviceId(envVar)}\t${reg}/${repository}:${t}`); }
' "file://$here/release-manifest.mjs" "$work/release.env" "$reg" "$compose" > "$work/refs.tsv"

missing=0; echo '{}' > "$work/digests.json"
while IFS=$'\t' read -r svc ref; do
  d="$(docker buildx imagetools inspect "$ref" --format '{{.Manifest.Digest}}' 2>/dev/null || true)"
  if [ -z "$d" ]; then echo "MISSING image for $svc: $ref"; missing=$((missing+1)); continue; fi
  node -e 'const f=process.argv[1],fs=require("fs");const j=JSON.parse(fs.readFileSync(f));j[process.argv[2]]=process.argv[3];fs.writeFileSync(f,JSON.stringify(j))' "$work/digests.json" "$ref" "$d"
  bash "$here/ecr-protect.sh" promote --service "$svc" --source "$ref" --release-repo "$rel"
done < "$work/refs.tsv"
if [ "$missing" -gt 0 ] && [ "${KX_PROTECT_BOOTSTRAP:-0}" != 1 ]; then echo "::error::$missing deployed image(s) are already gone from the registry: a rollback to them is impossible. Fix first, or run once with KX_PROTECT_BOOTSTRAP=1 to adopt the surviving ones." >&2; exit 1; fi
[ "$phase" = post ] || exit 0

compat_args=(); [ -z "${KX_COMPAT_FILE:-}" ] || compat_args=(--compat "$KX_COMPAT_FILE")
# W415: unchanged services keep the compat values of the running manifest (same digest); KX_PROTECT_BOOTSTRAP=1 fills what is still missing as `unasserted` (never the snapshot keys)
if aws s3 cp "s3://$DEPLOY_BUCKET/releases/manifests/$env_id/latest.json" "$work/previous-manifest.json" --only-show-errors 2>/dev/null; then compat_args+=(--previous-manifest "$work/previous-manifest.json"); fi
[ "${KX_PROTECT_BOOTSTRAP:-0}" != 1 ] || compat_args+=(--bootstrap)
[ -z "${KX_DEPLOY_SERVICES:-}" ] || compat_args+=(--release-services "$KX_DEPLOY_SERVICES")
node "$here/release-manifest.mjs" build --env "$env_id" --release-id "$rid" --registry "$reg" --release-env "$work/release.env" --compose "$compose" --digests "$work/digests.json" "${compat_args[@]}" --out "$work/manifest.json"
if [ -n "${KX_COMPAT_DESCRIPTOR_FILE:-}" ]; then node "$here/release-compat.mjs" validate --descriptor "$KX_COMPAT_DESCRIPTOR_FILE" "$work/manifest.json" || { echo "::error::the release manifest disagrees with the compat descriptor; not stored" >&2; exit 1; }; fi
bash "$here/ecr-protect.sh" ensure --current --manifest "$work/manifest.json"
aws s3 cp "$work/manifest.json" "s3://$DEPLOY_BUCKET/releases/manifests/$env_id/$rid.json" --only-show-errors --sse AES256
aws s3 cp "$work/manifest.json" "s3://$DEPLOY_BUCKET/releases/manifests/$env_id/latest.json" --only-show-errors --sse AES256
echo "release manifest stored: releases/manifests/$env_id/$rid.json"
