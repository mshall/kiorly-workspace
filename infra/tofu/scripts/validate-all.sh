#!/usr/bin/env bash
# fmt + init -backend=false + validate for every module (both providers), the stack, the bootstrap stack and the three env roots.
# Never touches the cloud (validate does not configure providers). Usage: scripts/validate-all.sh [--fmt-only]
set -uo pipefail
cd "$(dirname "$0")/.."
export TF_PLUGIN_CACHE_DIR="${TF_PLUGIN_CACHE_DIR:-$HOME/.terraform.d/plugin-cache}"; mkdir -p "$TF_PLUGIN_CACHE_DIR"
tofu fmt -recursive . >/dev/null || exit 1
[ "${1:-}" = "--fmt-only" ] && exit 0
fail=0
dirs=$(find modules envs bootstrap -name '*.tf' -not -path '*/.terraform/*' -exec dirname {} \; | sort -u)
for d in $dirs; do
  out=$( (cd "$d" && tofu init -backend=false -input=false >/dev/null 2>&1 && tofu validate -no-color 2>&1) ) && echo "ok    $d" || { echo "FAIL  $d"; echo "$out" | sed 's/^/      /'; fail=1; }
done
(cd envs/prod-huawei-split && tofu init -backend=false -input=false >/dev/null 2>&1 && tofu test -no-color >/dev/null 2>&1) && echo "ok    envs/prod-huawei-split (mock-provider plan test)" || { echo "FAIL  envs/prod-huawei-split tofu test"; fail=1; }
(cd modules/database/aws && tofu init -backend=false -input=false >/dev/null 2>&1 && tofu test -no-color >/dev/null 2>&1) && echo "ok    modules/database/aws (restore role policy tests, mock provider)" || { echo "FAIL  modules/database/aws tofu test"; fail=1; }
(cd modules/compute_host/aws && tofu init -backend=false -input=false >/dev/null 2>&1 && tofu test -no-color >/dev/null 2>&1) && echo "ok    modules/compute_host/aws (user_data size guard at 90% of 16384, bootstrap file roundtrip, mock provider)" || { echo "FAIL  modules/compute_host/aws tofu test (user_data too large? run tofu test there)"; fail=1; }
bash deploy/scripts/test-otp-guard.sh >/dev/null && echo "ok    deploy/compose/kx-guard-otp.sh" || { echo "FAIL  deploy/compose/kx-guard-otp.sh (run deploy/scripts/test-otp-guard.sh)"; fail=1; }
exit $fail
