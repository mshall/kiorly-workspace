#!/usr/bin/env bash
# Offline test of the deploy.sh guards (no cloud): bash infra/tofu/deploy/scripts/test-deploy-guards.sh
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; fails=0
t() { # name expected_exit registry [env] [extra --tag args...]
  local name="$1" want="$2" reg="$3" env="${4:-test}"; shift 4 2>/dev/null || shift 3
  KX_OFFLINE=1 DEPLOY_BUCKET=none KX_REGISTRY="$reg" bash "$here/deploy.sh" "$env" --dry-run --tag platform=t --tag passport=t --tag pharmacy-api=t --tag lab-api=t "$@" >/dev/null 2>&1; rc=$?
  set -- "$name" "$want"
  if [ "$rc" = "$2" ]; then echo "ok   $1"; else echo "FAIL $1 (exit $rc, wanted $2)"; fails=$((fails+1)); fi
}
t "display name without dot or slash is refused" 65 "kx-test"
t "full registry URL passes" 0 "123456789012.dkr.ecr.eu-central-1.amazonaws.com/kx-test"
t "local registry with slash passes" 0 "registry.local/kx"
# Radiology and Dental are in the URL registry for test now (the registry emits kiorly.radiology / kiorly.dental), so their tag pairs are accepted there. The refusal "no URL file for a service the
# registry does not list" is still the guard and is proven where the registry has no such service: pilot and prod.
t "radiology tag pair is accepted on test (the registry lists kiorly.radiology)" 0 "registry.local/kx" test --tag radiology-api=t --tag radiology-web=t
t "dental tag pair is accepted on test (the registry lists kiorly.dental)" 0 "registry.local/kx" test --tag dental-api=t --tag dental-web=t
t "radiology on pilot is still refused (the registry has no radiology service there: no URL file)" 65 "registry.local/kx" pilot --tag radiology-api=t --tag radiology-web=t
t "radiology on prod is still refused" 65 "registry.local/kx" prod --tag radiology-api=t --tag radiology-web=t
t "dental on prod is still refused" 65 "registry.local/kx" prod --tag dental-api=t --tag dental-web=t
t "radiology api tag without its web tag is refused" 65 "registry.local/kx" test --tag radiology-api=t
t "dental api tag without its web tag is refused" 65 "registry.local/kx" test --tag dental-api=t
t "dental outside test is allowed now (production mode) but still needs its registry service" 65 "registry.local/kx" pilot --tag dental-api=t --tag dental-web=t
t "provider-sites image tag is accepted on test" 0 "registry.local/kx" test --tag platform-sites=t
t "provider-sites image tag on pilot is refused (TEST only)" 65 "registry.local/kx" pilot --tag platform-sites=t
t "provider-sites image tag on prod is refused (TEST only)" 65 "registry.local/kx" prod --tag platform-sites=t
exit $fails
