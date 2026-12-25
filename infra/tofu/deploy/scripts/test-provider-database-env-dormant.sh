#!/usr/bin/env bash
# W536 (AH-C2 Phase A): offline proof that the optional Provider database env file is DORMANT. Run: bash infra/tofu/deploy/scripts/test-provider-database-env-dormant.sh
# 1. the Provider lists platform.env first and the override second, with required: false  2. nothing in the host scripts or deploy.sh writes the override file name
# 3. the override name is not a <product>.env that kx-render-env.sh renders  4. negative control: required: true (or the file rendered) must make this test fail.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; compose="${COMPOSE_FILE_UNDER_TEST:-$here/../compose/docker-compose.yml}"; host="${HOST_DIR_UNDER_TEST:-$here/../host}"; fails=0
ok() { echo "ok   $1"; }; bad() { echo "FAIL $1"; fails=$((fails+1)); }
block="$(awk '/^  platform-provider:/{f=1;next} f&&/^  [a-z]/{exit} f' "$compose")"
echo "$block" | grep -q 'env_file:' || bad "platform-provider has an env_file list"
first="$(echo "$block" | awk '/env_file:/{f=1;next} f&&/^      - /{print;exit}')"
echo "$first" | grep -q '/opt/kx/env/platform.env' && ok "platform.env is listed first (today's database stays the default)" || bad "platform.env must be first"
echo "$block" | awk '/path: \/opt\/kx\/env\/provider-database.env/{f=1;next} f{print;exit}' | grep -q 'required: false' && ok "override env file is optional (required: false)" || bad "override env file must be required: false"
[ "$(grep -c 'provider-database.env' "$compose" | tr -d ' ')" -ge 1 ] || bad "override file is referenced"
# W543: the ONLY host file allowed to name the override is the explicit cutover helper kx-provider-split-env.sh (nothing calls it; test-provider-split-env.sh proves that).
if grep -rn 'provider-database' "$host" "$here/deploy.sh" "$here/gha-kx-test-release.sh" 2>/dev/null | grep -v 'kx-provider-split-env.sh:' | grep -v '^\s*#' | grep -q .; then bad "a deploy or host script mentions the override file (it must be created only by the explicit cutover step)"; else ok "no host script or deploy script writes the override file"; fi
grep -q 'for product in \$KX_PRODUCTS' "$host/kx-render-env.sh" && ok "kx-render-env.sh renders only <product>.env names (override name is not one)" || bad "kx-render-env.sh shape changed: re-check"
[ "$fails" = 0 ] && echo "PASS dormant" || echo "FAIL dormant ($fails)"; exit "$fails"
