#!/usr/bin/env bash
# CI entry for the KFB guides tooling and, optionally, product bundles.
#   platform/kfb-guides/ci.sh                          -> unit and integration tests of the tooling
#   platform/kfb-guides/ci.sh <bundleDir> [more...]    -> also validate each bundle and run the acceptance gates in --strict mode
# Env: KFB_OUT (evidence dir, default ./kfb-acceptance), KFB_ARGS (extra args for run.mjs, e.g. "--registry r.json --routes routes.json --contexts c.json")
# Needs Node >= 24. Capture tests need Chromium: npx playwright install chromium
set -euo pipefail
cd "$(dirname "$0")"
node --test "test/*.test.mjs" "delivery/*.test.ts" "capture/test/*.test.mjs"
status=0
if [ "$#" -gt 0 ]; then
  args=()
  for b in "$@"; do
    node src/cli.mjs bundle "$b" || status=1
    args+=(--bundle "$b")
  done
  # shellcheck disable=SC2086
  node acceptance/run.mjs "${args[@]}" --out "${KFB_OUT:-./kfb-acceptance}" --strict ${KFB_ARGS:-} || status=1
fi
exit $status
