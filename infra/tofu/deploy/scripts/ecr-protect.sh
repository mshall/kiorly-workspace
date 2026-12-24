#!/usr/bin/env bash
# Protect deployed and rollback images, and restore one for a rollback (W277). Registry-neutral: uses only the OCI distribution API through `docker buildx imagetools`
# and release-manifest.mjs (`--prefer-index=false` = carbon copy: without it a single-source copy is re-wrapped into an index with ANOTHER digest, MEASURED locally, and the digest check below refuses it), so the same script works on ECR, a local registry (tests) and Huawei SWR. Nothing here deletes an image or a tag.
#
#   ecr-protect.sh promote  --service S --source <registry/repo:tag> --release-repo <registry/release> [--depth 3]
#       copy the image into the release repository as candidate-S, shift rollback-S-n, move deployed-S (order keeps every old digest tagged at every instant); idempotent
#   ecr-protect.sh restore  --manifest manifest.json
#       for every service: if the source reference is missing or points at another digest, copy the protected image back to it (so `deploy.sh <env> --rollback` can pull it)
#   ecr-protect.sh ensure   --manifest manifest.json [--current]
#       fail (exit 1) when any image of the manifest is missing or unprotected in the release repository (read only; the CI/release gate)
#
# Env: KX_ROLLBACK_DEPTH (default 3), KX_REGISTRY_SCHEME (https; http for a local test registry), KX_REGISTRY_BASIC (user:password for the inventory API),
#      KX_PROTECT_DRY=1 (print the operations, change nothing). AWS: run `aws ecr get-login-password | docker login --username AWS --password-stdin <registry>` first.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; rm_="$here/release-manifest.mjs"
cmd="${1:?usage: ecr-protect.sh promote|restore|ensure ...}"; shift
depth="${KX_ROLLBACK_DEPTH:-3}"; dry="${KX_PROTECT_DRY:-0}"
service=""; source_ref=""; release_repo=""; manifest=""; strict=""
while [ $# -gt 0 ]; do case "$1" in --service) service="$2"; shift 2;; --source) source_ref="$2"; shift 2;; --release-repo) release_repo="$2"; shift 2;; --depth) depth="$2"; shift 2;; --manifest) manifest="$2"; shift 2;; --current) strict=--strict-tags; shift;; *) echo "unknown arg $1" >&2; exit 64;; esac; done
run() { if [ "$dry" = 1 ]; then echo "DRY $*"; else "$@"; fi; }
digest_of() { docker buildx imagetools inspect "$1" --format '{{.Manifest.Digest}}' 2>/dev/null || true; }   # empty when the reference does not exist
retag() { run docker buildx imagetools create --prefer-index=false --tag "$1:$2" "$1@$3" >/dev/null; }                            # same repository: a manifest PUT under a new tag, no data moves

case "$cmd" in
promote)
  : "${service:?--service}" "${source_ref:?--source}" "${release_repo:?--release-repo}"
  new="$(digest_of "$source_ref")"; [[ "$new" =~ ^sha256:[0-9a-f]{64}$ ]] || { echo "source image $source_ref not found (never protect a reference that does not resolve)" >&2; exit 1; }
  inv="$(mktemp)"; trap 'rm -f "$inv"' EXIT
  node "$rm_" inventory-oci --repo "$release_repo" >"$inv" 2>/dev/null || echo '{"images":[]}' >"$inv"      # an empty or missing repository is the first release
  ops="$(node "$rm_" plan-rotation --inventory "$inv" --service "$service" --digest "$new" --depth "$depth")"
  [ -n "$ops" ] || { echo "$service: $new is already deployed-$service; nothing to do"; exit 0; }
  while read -r kind tag dig; do
    case "$kind" in
      copy-candidate) run docker buildx imagetools create --prefer-index=false --tag "$release_repo:$tag" "$source_ref@$dig" >/dev/null
                      if [ "$dry" != 1 ]; then got="$(digest_of "$release_repo:$tag")"; [ "$got" = "$dig" ] || { echo "digest changed by the copy ($dig -> $got): refusing, the protected image must be the deployed image" >&2; exit 70; }; fi ;;
      tag) retag "$release_repo" "$tag" "$dig" ;;
    esac
    echo "$service: $kind $tag -> $dig"
  done <<<"$ops" ;;
restore)
  : "${manifest:?--manifest}"
  while IFS=$'\t' read -r id src dig prot; do
    have="$(digest_of "$src")"
    if [ "$have" = "$dig" ]; then echo "$id: $src already present ($dig)"; continue; fi
    [ -z "$have" ] || echo "$id: $src points at $have, restoring $dig" >&2
    [ -n "$(digest_of "$prot")" ] || { echo "$id: protected image $prot is missing: rollback impossible" >&2; exit 1; }
    run docker buildx imagetools create --prefer-index=false --tag "$src" "$prot" >/dev/null
    [ "$dry" = 1 ] || [ "$(digest_of "$src")" = "$dig" ] || { echo "$id: restore produced another digest" >&2; exit 70; }
    echo "$id: restored $src ($dig)"
  done < <(node -e 'const m=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));for(const [i,s] of Object.entries(m.services))console.log([i,s.sourceRef,s.digest,s.protectedRef].join("\t"))' "$manifest") ;;
ensure)
  : "${manifest:?--manifest}"
  repo="$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).releaseRepository)' "$manifest")"
  inv="$(mktemp)"; trap 'rm -f "$inv"' EXIT
  node "$rm_" inventory-oci --repo "$repo" >"$inv"
  node "$rm_" verify --inventory "$inv" $strict "$manifest" ;;
*) echo "unknown command $cmd" >&2; exit 64 ;;
esac
