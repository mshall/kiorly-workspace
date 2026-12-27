#!/usr/bin/env bash
# Offline test of the Admin image platform pass-through (Admin runtime design rev 19, section 5.2 row 17, order step 1):
#   bash infra/tofu/deploy/scripts/test-admin-image-platform-input.sh
# 1. kx-test-release.yml declares the optional workflow_call input admin_image_platform (string, not required, default empty) and maps it into the release step env KX_ADMIN_IMAGE_PLATFORM.
# 2. The REAL gha-kx-test-release.sh hands KX_ADMIN_IMAGE_PLATFORM to deploy.sh unchanged (empty when unset) and changes no other argument or variable.
# No cloud, no credentials: deploy.sh is replaced by a recorder and the aws CLI by a local stand-in, in a temp directory.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; wf="$here/../../../../.github/workflows/kx-test-release.yml"; fails=0
ok()  { echo "ok   $1"; }
bad() { echo "FAIL $1"; fails=$((fails+1)); }
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT

# --- 1. workflow wiring (text checks on the real file)
[ -f "$wf" ] || { bad "workflow file not found: $wf"; exit 1; }
block="$(awk '/^      admin_image_platform:/{f=1;print;next} f&&/^      [a-z_]+:/{exit} f{print}' "$wf")"
[ -n "$block" ] && ok "workflow_call input admin_image_platform is declared" || bad "input admin_image_platform missing"
printf '%s\n' "$block" | grep -qx '        type: string' && ok "input type is string" || bad "input type is not string"
printf '%s\n' "$block" | grep -qx '        required: false' && ok "input is optional (existing callers pinned to an older ref keep working)" || bad "input is not optional"
printf '%s\n' "$block" | grep -qx '        default: ""' && ok "input default is empty (no second copy of the platform literal here)" || bad "input default is not empty"
grep -qx '          KX_ADMIN_IMAGE_PLATFORM: \${{ inputs.admin_image_platform }}' "$wf" && ok "release step env maps the input to KX_ADMIN_IMAGE_PLATFORM" || bad "step env mapping missing"
[ "$(grep -c 'KX_ADMIN_IMAGE_PLATFORM: ' "$wf")" = 1 ] && ok "mapped exactly once" || bad "mapping count is not 1"
! grep -n 'linux/arm64\|linux/amd64' "$wf" | grep -v 'description:' | grep -q . && ok "no platform literal outside the description" || bad "platform literal in workflow logic"
! grep -n 'inputs.admin_image_platform' "$wf" | grep -v '^[0-9]*:          KX_ADMIN_IMAGE_PLATFORM: ' | grep -q . && ok "the input is read only through the step env (no direct use inside run:)" || bad "input interpolated outside the env map"
if python3 -c 'import yaml' 2>/dev/null; then
  python3 - "$wf" <<'PY' && ok "parsed YAML: input shape and release step env agree" || bad "parsed YAML check failed"
import sys, yaml
d = yaml.safe_load(open(sys.argv[1]))
i = d[True]["workflow_call"]["inputs"]["admin_image_platform"]  # PyYAML reads the key `on` as True
assert i["type"] == "string" and i["required"] is False and i["default"] == "", i
envs = [s.get("env", {}) for s in d["jobs"]["release"]["steps"]]
assert sum(e.get("KX_ADMIN_IMAGE_PLATFORM") == "${{ inputs.admin_image_platform }}" for e in envs) == 1
PY
elif ruby -e 'require "yaml"; YAML.load_file(ARGV[0])' "$wf" 2>/dev/null; then ok "workflow file parses as YAML (ruby)"
else echo "skip parsed-YAML cross-check (no python yaml and no ruby here); the text checks above still ran"; fi

# --- 2. the real wrapper against a recorder deploy.sh
cp "$here/gha-kx-test-release.sh" "$T/gha-kx-test-release.sh"
cat >"$T/deploy.sh" <<'STUB'
#!/usr/bin/env bash
{ printf 'PLATFORM_SET=%s\n' "${KX_ADMIN_IMAGE_PLATFORM+yes}"; printf 'PLATFORM=[%s]\n' "${KX_ADMIN_IMAGE_PLATFORM-}"; printf 'REGISTRY=[%s]\n' "$KX_REGISTRY"; printf 'ARGS=[%s]\n' "$*"; } >"$REC"
STUB
mkdir -p "$T/bin"
cat >"$T/bin/aws" <<'SHIM'
#!/usr/bin/env bash
# stand-in: lock put succeeds, no host is found (disk preflight is skipped with a warning); the applied release.env read answers the S0 hold marker, so the wrapper takes its
# existing, printed "clamd smoke SKIPPED (held)" branch instead of needing a host. Nothing is stored.
case "${1:-} ${2:-}" in
  "s3api put-object") exit 0 ;;
  "ec2 describe-instances") echo None ;;
  "s3 cp") echo KX_MARKETPLACE_SCALE=0 ;;
  *) exit 0 ;;
esac
SHIM
chmod +x "$T/bin/aws" "$T/deploy.sh"
run() { # run <platform-assignment-or-NONE> -- wrapper args...; prints the recorder file
  local pl="$1"; shift; rm -f "$T/rec"
  if [ "$pl" = NONE ]; then
    env -u KX_ADMIN_IMAGE_PLATFORM PATH="$T/bin:$PATH" REC="$T/rec" DEPLOY_BUCKET=b SSM_DOCUMENT=s AWS_REGION=eu-central-1 KX_REGISTRY=r.local/kx bash "$T/gha-kx-test-release.sh" "$@" >"$T/out" 2>&1
  else
    env PATH="$T/bin:$PATH" REC="$T/rec" KX_ADMIN_IMAGE_PLATFORM="$pl" DEPLOY_BUCKET=b SSM_DOCUMENT=s AWS_REGION=eu-central-1 KX_REGISTRY=r.local/kx bash "$T/gha-kx-test-release.sh" "$@" >"$T/out" 2>&1
  fi
  echo $?
}
want() { grep -qxF "$2" "$T/rec" && ok "$1" || { bad "$1 (wanted $2)"; sed 's/^/    | /' "$T/rec" "$T/out" 2>/dev/null | head -8; }; }

rc="$(run linux/arm64 --tag platform=aaaa1111 --tag passport=p1)"; [ "$rc" = 0 ] && ok "wrapper completes with the platform set" || { bad "wrapper exit $rc"; sed 's/^/    | /' "$T/out" | head -8; }
want "set value reaches deploy.sh unchanged" "PLATFORM=[linux/arm64]"
want "other deploy.sh arguments are unchanged" "ARGS=[test --tag platform=aaaa1111 --tag passport=p1]"
want "KX_REGISTRY still passed" "REGISTRY=[r.local/kx]"
rc="$(run "" --tag platform=aaaa1111)"; [ "$rc" = 0 ] && ok "wrapper completes with an empty platform" || bad "wrapper exit $rc (empty)"
want "empty value reaches deploy.sh as empty (empty means unset; no default is invented)" "PLATFORM=[]"
rc="$(run NONE --tag platform=aaaa1111)"; [ "$rc" = 0 ] && ok "wrapper completes with the variable unset (existing callers)" || bad "wrapper exit $rc (unset)"
want "unset reaches deploy.sh as empty" "PLATFORM=[]"
want "an existing caller sees the same arguments as before" "ARGS=[test --tag platform=aaaa1111]"
rc="$(run 'linux/arm64; touch '"$T"'/injected' --hold marketplace)"
[ ! -e "$T/injected" ] && ok "a hostile value is passed as data, never executed" || bad "value was executed"
want "hold path also carries the value as plain text" "PLATFORM=[linux/arm64; touch $T/injected]"
sed -n '2,13p' "$here/gha-kx-test-release.sh" | grep -q KX_ADMIN_IMAGE_PLATFORM && ok "header documents the variable (shown by --help)" || bad "header does not document the variable"
bash -n "$here/gha-kx-test-release.sh" && ok "wrapper syntax ok" || bad "wrapper syntax"
exit $fails
