#!/usr/bin/env bash
# Local end-to-end test of image protection and rollback restore (W277). Needs Docker; no cloud, no secret, synthetic images. A private registry container on a random
# loopback port plays ECR: the scripts only use the OCI distribution API, which ECR, SWR and this registry share (ECR-specific parts, the lifecycle policy and IAM, are
# covered by release-protect.test.mjs and the tofu plan). Proves: promote keeps deployed + rollback digests tagged; a build-repository cleanup (simulated by deleting the
# build copies, which is what the `keep 15` rule does) cannot make a release unrestorable; restore brings back the SAME digest; ensure/verify fail on a missing image.
#   bash infra/tofu/deploy/scripts/test-ecr-protect.sh
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; compose="$here/../compose/docker-compose.yml"
IMG="${KX_TEST_REGISTRY_IMAGE:-ghcr.io/distribution/distribution:3}"
id="kxep$$"; port=$((40000 + RANDOM % 20000)); work="$(mktemp -d)"; fails=0
cleanup() { docker rm -f "$id" >/dev/null 2>&1; rm -rf "$work"; }; trap cleanup EXIT
ok() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1 (got '$2', wanted '$3')"; fails=$((fails+1)); fi; }
docker run -d --name "$id" -p "127.0.0.1:$port:5000" -e REGISTRY_STORAGE_DELETE_ENABLED=true "$IMG" >/dev/null || { echo "cannot start the test registry"; exit 2; }
export KX_REGISTRY_SCHEME=http
reg="localhost:$port/kx-test"; rel="localhost:$port/kx-test/release"; P="bash $here/ecr-protect.sh"; M="node $here/release-manifest.mjs"
for i in $(seq 1 30); do curl -fs "http://127.0.0.1:$port/v2/" >/dev/null && break; sleep 1; done
dig() { docker buildx imagetools inspect "$1" --format '{{.Manifest.Digest}}' 2>/dev/null; }
mkimg() { # tag payload : build a one-layer image from scratch (no base pull) and push it to the build repository
  mkdir -p "$work/ctx$2"; echo "release payload $2" >"$work/ctx$2/f"; printf 'FROM scratch\nCOPY f /f\n' >"$work/ctx$2/Dockerfile"
  docker build -q --provenance=false -t "$reg/platform:$1" "$work/ctx$2" >/dev/null && docker push -q "$reg/platform:$1" >/dev/null \
    && docker tag "$reg/platform:$1" "$reg/provider:$1" && docker push -q "$reg/provider:$1" >/dev/null; }  # W445: the Provider has its own build repository (same digest)
compat='{"platform-sites":{"appVersion":"a","dbSchema":"none","apiContract":"v1","rendererVersion":"1","snapshotSchemaMax":2,"snapshotFeatures":[]},"platform-provider":{"appVersion":"a","dbSchema":"none","apiContract":"v1","snapshotSchemaEmits":2,"snapshotFeaturesEmits":[]},"platform":{"appVersion":"a","dbSchema":"none","apiContract":"v1"},"passport":{"appVersion":"a","dbSchema":"none","apiContract":"v1"},"pharmacy-api":{"appVersion":"a","dbSchema":"none","apiContract":"v1"},"lab-api":{"appVersion":"a","dbSchema":"none","apiContract":"v1"}}'
echo "$compat" >"$work/compat.json"
declare -a D=()
for n in 1 2 3 4; do
  mkimg "r$n-sites" "$n" || { echo "image build/push failed"; exit 2; }
  D[$n]="$(dig "$reg/platform:r$n-sites")"
  printf 'KX_REGISTRY=%s\nPLATFORM_TAG=r%s-sites\nPLATFORM_SITES_TAG=r%s-sites\nPLATFORM_PROVIDER_TAG=r%s-sites\nPASSPORT_TAG=unset\n' "$reg" "$n" "$n" "$n" >"$work/release$n.env"
done
# the manifest builder resolves every ref; this test releases the same image for platform, provider and sites (one repository, three services) and skips the other products
mani() { n=$1; node -e '
const fs=require("fs");const [reg,n,d]=process.argv.slice(1);const refs={};for(const t of ["r"+n+"-sites"]){refs[reg+"/platform:"+t]=d;refs[reg+"/provider:"+t]=d}fs.writeFileSync(process.argv[4],JSON.stringify(refs))' "$reg" "$n" "${D[$n]}" "$work/dg$n.json"
  $M build --env test --release-id "R$n" --registry "$reg" --release-env "$work/release$n.env" --compose "$compose" --digests "$work/dg$n.json" --compat "$work/compat.json" --out "$work/m$n.json" >/dev/null; }
for n in 1 2 3 4; do mani "$n" || { echo "manifest build failed for $n"; fails=$((fails+1)); }; done
ok "the manifest names the released services" "$(node -e 'console.log(Object.keys(JSON.parse(require("fs").readFileSync(process.argv[1])).services).sort().join())' "$work/m1.json")" "platform,platform-provider,platform-sites"
for n in 1 2 3 4; do for s in platform platform-provider platform-sites; do r=platform; [ "$s" = platform-provider ] && r=provider; $P promote --service "$s" --source "$reg/$r:r$n-sites" --release-repo "$rel" >/dev/null || fails=$((fails+1)); done; done
ok "deployed-platform-sites is the newest digest" "$(dig "$rel:deployed-platform-sites")" "${D[4]}"
ok "rollback-platform-sites-1 is the previous digest" "$(dig "$rel:rollback-platform-sites-1")" "${D[3]}"
ok "rollback-platform-sites-2 is two releases back" "$(dig "$rel:rollback-platform-sites-2")" "${D[2]}"
ok "rollback-platform-sites-3 is three releases back" "$(dig "$rel:rollback-platform-sites-3")" "${D[1]}"
out="$($P promote --service platform-sites --source "$reg/platform:r4-sites" --release-repo "$rel")"; ok "promote is idempotent" "$(grep -c 'already deployed' <<<"$out")" 1
ok "ensure --current passes for the current manifest (deployed tag still on its digest)" "$($P ensure --current --manifest "$work/m4.json" >/dev/null 2>&1; echo $?)" 0
ok "ensure --current FAILS for an older manifest (its digest moved to a rollback tag)" "$($P ensure --current --manifest "$work/m3.json" >/dev/null 2>&1; echo $?)" 1
ok "ensure passes for the previous manifest (rollback target)" "$($P ensure --manifest "$work/m3.json" >/dev/null 2>&1; echo $?)" 0
# the incident: the build repository loses its copies (lifecycle `keep the newest 15`). Delete the manifests of releases 3 and 4 there.
for n in 3 4; do for r in platform provider; do curl -fs -X DELETE "http://127.0.0.1:$port/v2/kx-test/$r/manifests/${D[$n]}" >/dev/null; done; done
ok "the build copy of the PREVIOUS release is gone (the failure being protected against)" "$(dig "$reg/platform:r3-sites")" ""
ok "the protected copy survived" "$(dig "$rel:rollback-platform-sites-1")" "${D[3]}"
ok "rollback-check passes between compatible manifests" "$($M rollback-check --target "$work/m3.json" --current "$work/m4.json" >/dev/null 2>&1; echo $?)" 0
$P restore --manifest "$work/m3.json" >/dev/null 2>&1; ok "restore recreates the previous release source reference" "$(dig "$reg/platform:r3-sites")" "${D[3]}"
ok "the restored image can be pulled by the rollback path" "$(docker pull -q "$reg/platform:r3-sites" >/dev/null 2>&1; echo $?)" 0
ok "restore is a no-op when the reference is already present" "$($P restore --manifest "$work/m3.json" 2>&1 | grep -c 'already present')" 3
# a manifest that references an image the release repository does not hold must fail the gate
curl -fs -X DELETE "http://127.0.0.1:$port/v2/kx-test/release/manifests/${D[1]}" >/dev/null; for r in platform provider; do curl -fs -X DELETE "http://127.0.0.1:$port/v2/kx-test/$r/manifests/${D[1]}" >/dev/null; done
ok "ensure FAILS when a referenced image is missing from the release repository" "$($P ensure --manifest "$work/m1.json" >/dev/null 2>&1; echo $?)" 1
ok "restore FAILS (rollback impossible) when the protected image is missing" "$($P restore --manifest "$work/m1.json" >/dev/null 2>&1; echo $?)" 1
exit $fails
