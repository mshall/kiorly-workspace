#!/usr/bin/env bash
# READ-ONLY measurement of what a lifecycle policy WOULD expire (W277). Runs the real ECR lifecycle preview (it never expires anything) for a repository and fails when the
# preview lists an image that carries a protected tag (deployed-*, rollback-*-N, candidate-*). Run it once after the release repository exists (post tofu apply) and before
# enabling `protect`; the offline simulation (release-protect.test.mjs) is the CI gate, this is the final check against the real service.
#   ecr-policy-preview.sh <repository name, e.g. kx-test/release> [policy file]     (AWS credentials of the account; region AWS_REGION, default eu-central-1)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; repo="${1:?repository name}"; policy="${2:-$here/../../modules/container_registry/aws/release-lifecycle-policy.json}"
region="${AWS_REGION:-eu-central-1}"
aws ecr start-lifecycle-policy-preview --region "$region" --repository-name "$repo" --lifecycle-policy-text "file://$policy" >/dev/null
for _ in $(seq 1 30); do
  st="$(aws ecr get-lifecycle-policy-preview --region "$region" --repository-name "$repo" --query status --output text)"
  [ "$st" = COMPLETE ] && break; [ "$st" = FAILED ] && { echo "preview failed" >&2; exit 1; }; sleep 2
done
[ "$st" = COMPLETE ] || { echo "preview did not complete" >&2; exit 1; }
res="$(aws ecr get-lifecycle-policy-preview --region "$region" --repository-name "$repo" --query 'previewResults[].{d:imageDigest,t:imageTags}' --output json)"
total="$(aws ecr describe-images --region "$region" --repository-name "$repo" --query 'length(imageDetails)' --output text)"
n="$(jq length <<<"$res")"; bad="$(jq '[.[] | select((.t // []) | map(test("^(deployed|candidate)-|^rollback-.*-[0-9]+$")) | any)] | length' <<<"$res")"
echo "preview: $n of $total image(s) would expire; $bad of them carry a protected tag"
[ "$bad" = 0 ] || { jq -r '.[] | select((.t // []) | map(test("^(deployed|candidate)-|^rollback-.*-[0-9]+$")) | any) | .d' <<<"$res" >&2; exit 1; }
