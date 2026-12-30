#!/usr/bin/env bash
# Offline test of the deploy pinned-image preflight (Q-614, D-AG): bash infra/tofu/deploy/scripts/test-deploy-preflight.sh
# Runs the REAL deploy.sh against a fake AWS CLI and a fake object store (no cloud, no credentials, no registry, no Docker):
#  1. the incident: PLATFORM_SITES_TAG=3cb372dc-sites carries a tag expired from kx-test/platform (protected copy in kx-test/release); a normal release is REFUSED (exit 67)
#     before anything is uploaded, and the output names the release manifest and `ecr-protect.sh restore --manifest`;
#  2. once the tag resolves (the restore effect), the same release proceeds and keeps the carried pin;
#  3. a rollback to a release with an expired pin is REFUSED (exit 67) BEFORE releases/current is promoted, naming the previous manifest;
#  4. once the previous pins resolve, the rollback proceeds;
#  5. a tag that resolves but moved to another digest than the manifest recorded is refused;
#  6. a registry probe error (credentials/API) fails closed;
#  7. a missing new tag that no manifest records (never protected / failed push) is refused and says so;
#  8. an absent pin is not checked; 9. KX_OFFLINE=1 skips the preflight (no cloud contact; existing dry-run guards unchanged);
# 10. when the running release manifest is absent the preflight falls back to releases/manifests/<env>/latest.json; 11. rollback digest mismatch uses the previous manifest.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; fails=0
T="$(mktemp -d)"; S3="$T/s3"; export PF_FAKE_S3="$S3"; trap 'rm -rf "$T"' EXIT
mkdir -p "$T/bin"
zero52="$(printf '0%.0s' $(seq 1 52))"; a52="$(printf 'a%.0s' $(seq 1 52))"
DIG_SITES="sha256:80631e8e1438$zero52"
DIG_MOVED="sha256:999999999999$a52"
[ "${#DIG_SITES}" = 71 ] && [ "${#DIG_MOVED}" = 71 ] || { echo "fixture digest length bug"; exit 2; }
export PF_SITES_DIGEST="$DIG_SITES"
cat >"$T/bin/aws" <<'SHIM'
#!/usr/bin/env bash
# Local stand-in for the AWS CLI for test-deploy-preflight.sh ONLY: maps s3://<bucket>/<key> to $PF_FAKE_S3/<key>, answers ssm and the one ecr call the preflight uses,
# and "applies" a release by recording its RELEASE_ID. Never contacts a network, never reads credentials; refuses to run outside the test.
set -euo pipefail
: "${PF_FAKE_S3:?PF_FAKE_S3 is required (this shim refuses to run outside test-deploy-preflight.sh)}"
loc() { case "$1" in s3://*) local r="${1#s3://}"; echo "$PF_FAKE_S3/${r#*/}";; *) echo "$1";; esac; }
mirror() { local src dst; src="$(loc "$1")"; dst="$(loc "$2")"; rm -rf "$dst"; mkdir -p "$dst"; if [ -d "$src" ]; then cp -R "$src/." "$dst/"; else return 1; fi; }
is_missing() { case ",${PF_MISSING_TAGS:-}," in *",$1,"*) return 0;; esac; return 1; }
case "${1:-} ${2:-}" in
  "s3 sync") mirror "$3" "$4" ;;
  "s3 cp")
    if [ "$4" = "-" ]; then f="$(loc "$3")"; [ -f "$f" ] && cat "$f" || exit 1
    elif [ "${5:-}" = "--recursive" ]; then mirror "$3" "$4"
    else mkdir -p "$(dirname "$(loc "$4")")"; cp "$(loc "$3")" "$(loc "$4")"; fi ;;
  "s3 rm") rm -f "$(loc "$3")" ;;
  "ssm send-command") mkdir -p "$PF_FAKE_S3/state/test"; cp "$PF_FAKE_S3/releases/current/RELEASE_ID" "$PF_FAKE_S3/state/test/applied"; echo fake-command-id ;;
  "ssm list-command-invocations") echo Success ;;
  "ecr get-login-password") echo fake-password ;;
  "ecr describe-images")
    repo=""; tag=""; prev=""
    for a in "$@"; do
      case "$prev" in --repository-name) repo="$a";; --image-ids) tag="${a#imageTag=}";; esac
      prev="$a"
    done
    if [ -n "${PF_PROBE_ERROR:-}" ]; then echo "An error occurred (AccessDeniedException) when calling the DescribeImages operation: ${PF_PROBE_ERROR}" >&2; exit 255; fi
    if is_missing "$tag"; then echo "An error occurred (ImageNotFoundException) when calling the DescribeImages operation: The image with imageId {imageTag: $tag} does not exist in the repository ${repo}" >&2; exit 254; fi
    for pair in ${PF_SWAP_DIGEST:-}; do
      if [ "${pair%%=*}" = "$tag" ]; then printf '%s\n' "${pair#*=}"; exit 0; fi
    done
    if [ "$tag" = "3cb372dc-sites" ] && [ -n "${PF_SITES_DIGEST:-}" ]; then printf '%s\n' "$PF_SITES_DIGEST"; exit 0; fi
    printf 'sha256:%064d\n' 1 ;;
  *) echo "deploy shim: unsupported aws call: $*" >&2; exit 90 ;;
esac
SHIM
cat >"$T/bin/docker" <<'SHIM'
#!/usr/bin/env bash
# Local stand-in for docker for test-deploy-preflight.sh ONLY (kx-release-protect.sh pre wiring): logs every call, never contacts a daemon or a registry.
set -euo pipefail
echo "docker $*" >> "${PF_DOCKER_LOG:?PF_DOCKER_LOG is required}"
case "$1 $2" in
  "login "*) exit 0 ;;
  "buildx imagetools")
    case "$3" in
      inspect)
        ref="$4"; tag="${ref##*:}"
        case ",${PF_MISSING_TAGS:-}," in *",$tag,"*) echo "ERROR: $ref: not found" >&2; exit 1;; esac
        case "$ref" in
          *:3cb372dc-sites|*/release:*platform-sites*) printf '%s\n' "$PF_SITES_DIGEST" ;;
          *) printf 'sha256:%064d\n' 7 ;;
        esac ;;
      create) exit 0 ;;
      *) exit 90 ;;
    esac ;;
  *) exit 90 ;;
esac
SHIM
cat >"$T/bin/sleep" <<'SHIM'
#!/usr/bin/env bash
exit 0
SHIM
chmod +x "$T/bin/aws" "$T/bin/docker" "$T/bin/sleep"
export PATH="$T/bin:$PATH" DEPLOY_BUCKET=fakebucket SSM_DOCUMENT=x AWS_REGION=eu-central-1 KX_REGISTRY=registry.local/kx KX_PROVIDER=aws PF_DOCKER_LOG="$T/docker.log"

ok()  { echo "ok   $1"; }
bad() { echo "FAIL $1"; fails=$((fails+1)); }
has() { grep -qF -- "$2" "$T/out" && ok "$1" || { bad "$1 (missing '$2')"; sed 's/^/    | /' "$T/out" | head -14; }; }
exp() { [ "$2" = "$3" ] && ok "$1" || { bad "$1 (exit $3, wanted $2)"; sed 's/^/    | /' "$T/out" | head -14; }; }
D() { bash "$here/deploy.sh" "$@" >"$T/out" 2>&1; echo $?; }

manifest() { # manifest <file> <sites-tag> <digest> <release-id>
  mkdir -p "$(dirname "$1")"
  cat >"$1" <<EOF
{"schema":"kiorly.release-manifest/1","env":"test","releaseId":"$4","releaseRepository":"registry.local/kx/release","services":{"platform-sites":{"sourceRef":"registry.local/kx/platform:$2","digest":"$3","protectedRef":"registry.local/kx/release@$3","protectedTags":["deployed-platform-sites"]}}}
EOF
}
reset() {
  unset PF_MISSING_TAGS PF_SWAP_DIGEST PF_PROBE_ERROR
  rm -rf "$S3"; mkdir -p "$S3/releases/current" "$S3/releases/previous" "$S3/releases/manifests/test"
  printf 'KX_REGISTRY=registry.local/kx\nPLATFORM_TAG=aaaa1111\nPASSPORT_TAG=p1\nPHARMACY_API_TAG=ph1\nLAB_API_TAG=lb1\nPLATFORM_SITES_TAG=3cb372dc-sites\n' >"$S3/releases/current/release.env"
  echo cur-rid >"$S3/releases/current/RELEASE_ID"
  printf 'KX_REGISTRY=registry.local/kx\nPLATFORM_TAG=aaaa2222\nPASSPORT_TAG=p2\nPHARMACY_API_TAG=ph2\nLAB_API_TAG=lb2\nPLATFORM_SITES_TAG=3cb372dc-sites\n' >"$S3/releases/previous/release.env"
  echo prev-rid >"$S3/releases/previous/RELEASE_ID"
  cp "$here/../compose/docker-compose.yml" "$S3/releases/previous/docker-compose.yml"
  manifest "$S3/releases/manifests/test/cur-rid.json" 3cb372dc-sites "$DIG_SITES" cur-rid
  manifest "$S3/releases/manifests/test/prev-rid.json" 3cb372dc-sites "$DIG_SITES" prev-rid
  cp "$S3/releases/manifests/test/cur-rid.json" "$S3/releases/manifests/test/latest.json"
  rm -f "$S3/state/test/applied"
}

# --- 1. NORMAL RELEASE: carried-forward expired platform-sites pin -> refused before anything is uploaded
reset; export PF_MISSING_TAGS=3cb372dc-sites
exp "normal release with expired platform-sites pin is refused (exit 67)" 67 "$(D test --tag pharmacy-api=ph3)"
has "refusal names the service" "platform-sites"
has "refusal names the expired tag" "3cb372dc-sites"
has "refusal names the restore command" "ecr-protect.sh restore --manifest"
has "refusal names the running release manifest" "releases/manifests/test/cur-rid.json"
grep -q 'PHARMACY_API_TAG=ph3' "$S3/releases/current/release.env" && bad "current release.env was modified although the preflight refused" || ok "current release.env is unchanged (nothing uploaded)"
[ ! -f "$S3/state/test/applied" ] && ok "no deploy was triggered" || bad "a deploy was triggered despite the refusal"

# --- 2. once the pin resolves (the restore effect), the same release proceeds and keeps the carried pin
unset PF_MISSING_TAGS
exp "normal release proceeds when every pinned image resolves" 0 "$(D test --tag pharmacy-api=ph3)"
grep -qx 'PHARMACY_API_TAG=ph3' "$S3/releases/current/release.env" && ok "the requested pharmacy tag is released" || bad "pharmacy tag not applied"
grep -qx 'PLATFORM_SITES_TAG=3cb372dc-sites' "$S3/releases/current/release.env" && ok "the carried platform-sites pin stays in release.env" || bad "platform-sites pin lost"
[ "$(cat "$S3/releases/current/RELEASE_ID")" = "$(cat "$S3/state/test/applied")" ] && ok "the host applied the new release id" || bad "applied id mismatch"

# --- 3. ROLLBACK: expired pinned tag -> refused BEFORE the promotion
reset; export PF_MISSING_TAGS=3cb372dc-sites
exp "rollback to a release with an expired pin is refused (exit 67)" 67 "$(D test --rollback)"
has "rollback refusal names the previous release manifest" "releases/manifests/test/prev-rid.json"
has "rollback refusal names the restore command" "ecr-protect.sh restore --manifest"
has "rollback refusal names the command to re-run" "deploy.sh test --rollback"
[ "$(cat "$S3/releases/current/RELEASE_ID" 2>/dev/null)" = "cur-rid" ] && ok "releases/current still points at the running release (no promotion on refusal)" || bad "releases/current was promoted despite the refusal"
grep -qx 'PHARMACY_API_TAG=ph1' "$S3/releases/current/release.env" && ok "the running release.env was not replaced by the rollback target" || bad "current release.env changed on a refused rollback"
[ ! -f "$S3/state/test/applied" ] && ok "no rollback was triggered" || bad "rollback was triggered despite the refusal"

# --- 4. rollback proceeds when the previous release pins resolve
unset PF_MISSING_TAGS
exp "rollback proceeds when every previous pinned image resolves" 0 "$(D test --rollback)"
[ "$(cat "$S3/releases/current/RELEASE_ID")" = "prev-rid" ] && ok "releases/current promoted to the previous release" || bad "releases/current was not promoted"
grep -qx 'PHARMACY_API_TAG=ph2' "$S3/releases/current/release.env" && ok "the previous release.env is now current" || bad "previous release.env not promoted"
[ "$(cat "$S3/state/test/applied")" = "prev-rid" ] && ok "the host reports the previous release id applied" || bad "applied id mismatch after rollback"

# --- 5. a tag that still resolves but MOVED to another digest than the manifest recorded is refused
reset; export PF_SWAP_DIGEST="3cb372dc-sites=$DIG_MOVED"
exp "tag moved to another digest is refused (exit 67)" 67 "$(D test --tag pharmacy-api=ph3)"
has "digest refusal says the tag moved" "the tag moved"
has "digest refusal names the resolved digest" "$DIG_MOVED"
has "digest refusal names the recorded digest" "$DIG_SITES"
has "digest refusal names the restore command" "ecr-protect.sh restore --manifest"
grep -q 'PHARMACY_API_TAG=ph3' "$S3/releases/current/release.env" && bad "release uploaded despite the digest mismatch" || ok "nothing uploaded on a digest mismatch"

# --- 6. a probe error (credentials/API) fails closed, naming the error
reset; export PF_PROBE_ERROR="The security token included in the request is invalid"
exp "unverifiable pinned image (probe error) is refused (exit 67)" 67 "$(D test --tag pharmacy-api=ph3)"
has "probe-error refusal says the image could not be verified" "could not be verified"
has "probe-error refusal keeps the error detail" "AccessDeniedException"
grep -q 'PHARMACY_API_TAG=ph3' "$S3/releases/current/release.env" && bad "release uploaded despite a probe error" || ok "nothing uploaded on a probe error"

# --- 7. a missing tag that NO manifest records (never protected, or the push failed) is refused and says so
reset; export PF_MISSING_TAGS="deadbeef-sites"
exp "new tag missing and not in any manifest is refused (exit 67)" 67 "$(D test --tag platform-sites=deadbeef-sites)"
has "unprotected missing tag is named" "deadbeef-sites"
has "unprotected missing tag refusal says no manifest records it" "no release manifest records this source reference"
has "unprotected missing tag refusal still names the restore command" "ecr-protect.sh restore --manifest"
grep -q 'deadbeef-sites' "$S3/releases/current/release.env" && bad "release uploaded despite the missing new tag" || ok "nothing uploaded on a missing unprotected tag"

# --- 8. an absent pin is not checked: a release without PLATFORM_SITES_TAG proceeds even when the sites tag is expired
reset; sed -i.bak '/^PLATFORM_SITES_TAG=/d' "$S3/releases/current/release.env"; rm -f "$S3/releases/current/release.env.bak"; export PF_MISSING_TAGS=3cb372dc-sites
exp "an absent pin is not checked; the unrelated release proceeds" 0 "$(D test --tag pharmacy-api=ph3)"
grep -qx 'PHARMACY_API_TAG=ph3' "$S3/releases/current/release.env" && ok "the unrelated release really applied" || bad "unrelated release did not apply"
! grep -q '^PLATFORM_SITES_TAG=' "$S3/releases/current/release.env" && ok "no platform-sites pin was invented" || bad "platform-sites pin appeared from nowhere"

# --- 9. KX_OFFLINE=1 skips the preflight (no cloud contact; guard dry-run tests stay offline)
reset; export PF_MISSING_TAGS=3cb372dc-sites
KX_OFFLINE=1 DEPLOY_BUCKET=none KX_REGISTRY=registry.local/kx bash "$here/deploy.sh" test --dry-run --tag platform=t --tag passport=t --tag pharmacy-api=t --tag lab-api=t >"$T/out" 2>&1; rc=$?
[ "$rc" = 0 ] && ok "KX_OFFLINE=1 skips the preflight (exit 0)" || { bad "KX_OFFLINE=1 preflight skip (exit $rc)"; sed 's/^/    | /' "$T/out" | head -14; }
has "offline output says the preflight was skipped" "preflight skipped"

# --- 10. when the running release manifest is absent, the preflight falls back to releases/manifests/<env>/latest.json
reset; rm -f "$S3/releases/manifests/test/cur-rid.json"; export PF_MISSING_TAGS=3cb372dc-sites
exp "fallback: missing tag refused when only latest.json exists (exit 67)" 67 "$(D test --tag pharmacy-api=ph3)"
has "fallback names latest.json" "releases/manifests/test/latest.json"
has "fallback names the restore command" "ecr-protect.sh restore --manifest"

# --- 11. ROLLBACK digest mismatch is judged against the PREVIOUS release manifest
reset; export PF_SWAP_DIGEST="3cb372dc-sites=$DIG_MOVED"
exp "rollback refuses a previous pin that moved to another digest (exit 67)" 67 "$(D test --rollback)"
has "rollback digest refusal reads the previous manifest" "releases/manifests/test/prev-rid.json"
[ "$(cat "$S3/releases/current/RELEASE_ID" 2>/dev/null)" = "cur-rid" ] && ok "no promotion on a rollback digest mismatch" || bad "releases/current promoted on a digest mismatch"

# --- 12. protect=on path: kx-release-protect.sh pre (called by gha-kx-test-release.sh BEFORE deploy.sh) refuses a missing RUNNING pin with the same guidance, before any promote
reset; export PF_MISSING_TAGS=3cb372dc-sites; : >"$PF_DOCKER_LOG"
KX_ENV=test KX_PROTECT_BOOTSTRAP=0 bash "$here/kx-release-protect.sh" pre >"$T/out" 2>&1; rc=$?
[ "$rc" = 67 ] && ok "kx-release-protect pre refuses a missing running pin (exit 67)" || { bad "kx-release-protect pre exit $rc (wanted 67)"; sed 's/^/    | /' "$T/out" | head -14; }
has "protect pre refusal names the running release manifest" "releases/manifests/test/cur-rid.json"
has "protect pre refusal names the restore command" "ecr-protect.sh restore --manifest"
grep -q 'buildx imagetools create' "$PF_DOCKER_LOG" && bad "kx-release-protect pre promoted an image despite the refusal" || ok "no image was promoted after the refusal"

# --- 13. protect=on path, healthy running pins: the preflight passes and the existing protect loop still runs
reset; : >"$PF_DOCKER_LOG"
KX_ENV=test KX_PROTECT_BOOTSTRAP=0 bash "$here/kx-release-protect.sh" pre >"$T/out" 2>&1; rc=$?
[ "$rc" = 0 ] && ok "kx-release-protect pre passes when every running pin resolves (exit 0)" || { bad "kx-release-protect pre healthy exit $rc"; sed 's/^/    | /' "$T/out" | head -14; }
has "protect pre prints the preflight ok line" "preflight ok: 5 pinned image(s) resolve"
grep -q 'buildx imagetools create' "$PF_DOCKER_LOG" && ok "the protect loop still promoted the running images" || bad "the protect loop did not run after a passing preflight"

# --- 14. first-adoption bootstrap (KX_PROTECT_BOOTSTRAP=1) skips the preflight and lists the expired running pin instead of failing (W415 behaviour preserved)
reset; export PF_MISSING_TAGS=3cb372dc-sites; : >"$PF_DOCKER_LOG"
KX_ENV=test KX_PROTECT_BOOTSTRAP=1 bash "$here/kx-release-protect.sh" pre >"$T/out" 2>&1; rc=$?
[ "$rc" = 0 ] && ok "KX_PROTECT_BOOTSTRAP=1 adoption run proceeds (exit 0)" || { bad "bootstrap adoption run exit $rc"; sed 's/^/    | /' "$T/out" | head -14; }
has "bootstrap run says the preflight was skipped" "preflight skipped: KX_PROTECT_BOOTSTRAP=1"
has "bootstrap run lists the missing running image" "MISSING image for platform-sites"

# --- 15. KX_PROTECT_BOOTSTRAP=1 skips the target-release preflight only together with protect=on (first adoption); it never weakens the rollback gate
reset; export PF_MISSING_TAGS=3cb372dc-sites
KX_RELEASE_PROTECT=on KX_PROTECT_BOOTSTRAP=1 bash "$here/deploy.sh" test --tag pharmacy-api=ph3 >"$T/out" 2>&1; rc=$?
[ "$rc" = 0 ] && ok "normal release with protect=on and KX_PROTECT_BOOTSTRAP=1 skips the preflight (adoption run)" || { bad "bootstrap normal release exit $rc"; sed 's/^/    | /' "$T/out" | head -14; }
has "bootstrap normal release says the preflight was skipped" "preflight skipped: KX_PROTECT_BOOTSTRAP=1"
reset; export PF_MISSING_TAGS=3cb372dc-sites
KX_RELEASE_PROTECT=on KX_PROTECT_BOOTSTRAP=1 bash "$here/deploy.sh" test --rollback >"$T/out" 2>&1; rc=$?
[ "$rc" = 67 ] && ok "rollback still refuses an expired pin under protect=on + KX_PROTECT_BOOTSTRAP=1 (exit 67)" || { bad "bootstrap rollback exit $rc (wanted 67)"; sed 's/^/    | /' "$T/out" | head -14; }
[ "$(cat "$S3/releases/current/RELEASE_ID" 2>/dev/null)" = "cur-rid" ] && ok "no rollback promotion under bootstrap with an expired pin" || bad "rollback promoted under bootstrap with an expired pin"
reset; export PF_MISSING_TAGS=3cb372dc-sites
KX_RELEASE_PROTECT=off KX_PROTECT_BOOTSTRAP=1 bash "$here/deploy.sh" test --tag pharmacy-api=ph3 >"$T/out" 2>&1; rc=$?
[ "$rc" = 67 ] && ok "KX_PROTECT_BOOTSTRAP=1 with protect=off does NOT skip the preflight (exit 67)" || { bad "bootstrap without protect exit $rc (wanted 67)"; sed 's/^/    | /' "$T/out" | head -14; }
exit $fails
