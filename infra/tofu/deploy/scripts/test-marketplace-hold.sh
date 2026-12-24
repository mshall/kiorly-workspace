#!/usr/bin/env bash
# Offline test of the S0 Marketplace hold (W189): bash infra/tofu/deploy/scripts/test-marketplace-hold.sh
# Runs the REAL deploy.sh against a fake object store (test/hold-shim); no cloud, no credentials. Needs bash, node; the rendered-compose checks need docker and are skipped (printed) without it.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; compose="$here/../compose"; fails=0
S3="$(mktemp -d)"; export HOLD_FAKE_S3="$S3"; trap 'rm -rf "$S3"' EXIT
export PATH="$here/test/hold-shim:$PATH" DEPLOY_BUCKET=fakebucket SSM_DOCUMENT=x AWS_REGION=eu-central-1 KX_REGISTRY=registry.local/kx KX_PROVIDER=aws
ok()  { echo "ok   $1"; }
bad() { echo "FAIL $1"; fails=$((fails+1)); }
D() { bash "$here/deploy.sh" "$@" >"$S3/.out" 2>&1; echo $?; }   # prints the exit code
cur() { cat "$S3/releases/current/release.env"; }
held() { cur | grep -qx 'KX_MARKETPLACE_SCALE=0'; }
exp() { [ "$2" = "$3" ] && ok "$1" || { bad "$1 (exit $3, wanted $2)"; sed 's/^/    | /' "$S3/.out" | head -5; }; }

BASE=(--tag platform=aaaa1111 --tag passport=p1 --tag pharmacy-api=ph1 --tag lab-api=lb1)
exp "first release (no hold key) works" 0 "$(D test "${BASE[@]}")"; held && bad "default release must not carry the hold key" || ok "default release has no KX_MARKETPLACE_SCALE (behaviour unchanged)"
exp "--hold marketplace is applied" 0 "$(D test --hold marketplace)"; held && ok "release.env carries KX_MARKETPLACE_SCALE=0" || bad "hold key missing"
grep -q "MARKETPLACE HELD" "$S3/.out" && ok "release summary says MARKETPLACE HELD" || bad "no held banner"
exp "a release of ANOTHER product while held keeps the hold (the next release does not restart it)" 0 "$(D test --tag pharmacy-api=ph2)"; held && ok "hold survives the next release" || bad "hold LOST by the next release"
grep -q '^PHARMACY_API_TAG=ph2$' <(cur) && ok "the other product's tag did move" || bad "pharmacy tag not applied"
exp "a Marketplace tag release while held is refused (would not start it)" 65 "$(D test --tag platform=bbbb2222)"
exp "a Marketplace tag release while held IS allowed with --unhold" 0 "$(D test --tag platform=bbbb2222 --unhold marketplace)"; held && bad "unhold left the key" || ok "--unhold removes the key; Marketplace starts at the new pinned tag"
exp "--hold again, then --unhold alone" 0 "$(D test --hold marketplace)"; exp "unhold alone" 0 "$(D test --unhold marketplace)"; held && bad "key after unhold" || ok "unhold alone restores default"
exp "--unhold when not held is a no-op success" 0 "$(D test --unhold marketplace)"
# refusals
exp "hold on pilot is refused" 64 "$(D pilot --hold marketplace)"
exp "hold on prod is refused" 64 "$(D prod --hold marketplace)"
exp "hold + unhold together is refused" 64 "$(D test --hold marketplace --unhold marketplace)"
exp "hold of another product is refused" 64 "$(D test --hold pharmacy)"
exp "hold with --rollback is refused" 64 "$(D test --hold marketplace --rollback)"
# a hand-edited value other than 0 in the carried release.env is refused (the jobs container must never scale above one)
D test --hold marketplace >/dev/null; sed -i.bak 's/^KX_MARKETPLACE_SCALE=0$/KX_MARKETPLACE_SCALE=2/' "$S3/releases/current/release.env"; rm -f "$S3/releases/current/release.env.bak"
exp "a carried KX_MARKETPLACE_SCALE other than 0 is refused" 65 "$(D test --tag pharmacy-api=ph3)"
# the release-workflow helper accepts a hold or unhold on its own (reaches the environment check, exit 1) and still refuses an empty call (64) and a bad value (64)
g() { env -i PATH="$PATH" bash "$here/gha-kx-test-release.sh" "$@" >/dev/null 2>&1; echo $?; }
exp "gha script: no --tag and no hold is refused" 64 "$(g)"
exp "gha script: --hold marketplace alone passes the argument check" 1 "$(g --hold marketplace)"
exp "gha script: --unhold marketplace alone passes the argument check" 1 "$(g --unhold marketplace)"
exp "gha script: --hold with another value is refused" 64 "$(g --hold pharmacy)"

# --- compose: the hold really means zero Marketplace containers, and the default is one
if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  render() { ( cd "$compose" && KX_ENV=test KX_REGISTRY=registry.local/kx PLATFORM_TAG=t PASSPORT_TAG=p LAB_API_TAG=l PHARMACY_API_TAG=h "$@" docker compose -f docker-compose.yml -f test/docker-compose.override.yml --profile jobs --profile services config --no-env-resolution --format json 2>/dev/null ); }
  val() { node -e 'const s=JSON.parse(require("fs").readFileSync(0,"utf8")).services;const a=s["platform-api"],j=s["platform-jobs"];console.log([a.scale??a.deploy?.replicas??1,j.deploy?.replicas??j.scale??1].join(","))'; }
  [ "$(render env | val)" = "1,1" ] && ok "compose default: platform-api 1, platform-jobs 1" || bad "compose default scale"
  [ "$(render env KX_MARKETPLACE_SCALE=0 | val)" = "0,0" ] && ok "compose with KX_MARKETPLACE_SCALE=0: platform-api 0, platform-jobs 0" || bad "compose hold scale"
else echo "skip compose render checks (docker compose not available here)"; fi
exit $fails
