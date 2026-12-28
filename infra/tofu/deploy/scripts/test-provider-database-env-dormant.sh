#!/usr/bin/env bash
# W536 (AH-C2 Phase A), updated Q-533: offline proof that the optional Provider database env file is DORMANT. Run: bash infra/tofu/deploy/scripts/test-provider-database-env-dormant.sh
# 1. the Provider lists its own provider.env first (Q-533: owner provider; platform.env is never loaded) and the override second, with required: false
# 2. nothing in the host scripts or deploy.sh writes the override file name (except the explicit cutover helper)
# 3. the override name is not a <product>.env that kx-render-env.sh renders; the only fixed per-service env files are provider.env and marketplace.env (Q-533)
# 4. negative control: required: true (or the file rendered) must make this test fail.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; compose="${COMPOSE_FILE_UNDER_TEST:-$here/../compose/docker-compose.yml}"; host="${HOST_DIR_UNDER_TEST:-$here/../host}"; fails=0
ok() { echo "ok   $1"; }; bad() { echo "FAIL $1"; fails=$((fails+1)); }
block="$(awk '/^  platform-provider:/{f=1;next} f&&/^  [a-z]/{exit} f' "$compose")"
echo "$block" | grep -q 'env_file:' || bad "platform-provider has an env_file list"
first="$(echo "$block" | awk '/env_file:/{f=1;next} f&&/^      - /{print;exit}')"
echo "$first" | grep -q '/opt/kx/env/provider.env' && ok "provider.env is listed first (owner provider; the shared database stays the default)" || bad "provider.env must be first"
echo "$block" | grep -v '^[[:space:]]*#' | grep -q 'platform.env' && bad "platform-provider must not load platform.env (Q-533)" || ok "platform-provider never loads platform.env (effective config; comments excluded)"
echo "$block" | awk '/path: \/opt\/kx\/env\/provider-database.env/{f=1;next} f{print;exit}' | grep -q 'required: false' && ok "override env file is optional (required: false)" || bad "override env file must be required: false"
[ "$(grep -c 'provider-database.env' "$compose" | tr -d ' ')" -ge 1 ] || bad "override file is referenced"
# W543: the ONLY host file allowed to name the override is the explicit cutover helper kx-provider-split-env.sh (nothing calls it; test-provider-split-env.sh proves that).
if grep -rn 'provider-database' "$host" "$here/deploy.sh" "$here/gha-kx-test-release.sh" 2>/dev/null | grep -v 'kx-provider-split-env.sh:' | grep -v '^\s*#' | grep -q .; then bad "a deploy or host script mentions the override file (it must be created only by the explicit cutover step)"; else ok "no host script or deploy script writes the override file"; fi
grep -q 'for product in \$KX_PRODUCTS' "$host/kx-render-env.sh" && ok "kx-render-env.sh keeps the <product>.env loop (override name is not one)" || bad "kx-render-env.sh shape changed: re-check"
fixed="$(grep -oE 'render_service_env [a-z]+' "$host/kx-render-env.sh" | awk '{print $2}' | sort | tr '\n' ' ')"
[ "$fixed" = "marketplace provider " ] && ok "the only fixed per-service env files are provider.env and marketplace.env (Q-533)" || bad "fixed per-service env names must be exactly marketplace and provider (got: $fixed)"
grep -q 'KX_PRODUCTS="${databases}"' "$host/cloud-init.yaml.tftpl" && ok "KX_PRODUCTS stays the databases list (provider/marketplace are not products)" || bad "KX_PRODUCTS source changed: re-check"
[ "$fails" = 0 ] && echo "PASS dormant" || echo "FAIL dormant ($fails)"; exit "$fails"
