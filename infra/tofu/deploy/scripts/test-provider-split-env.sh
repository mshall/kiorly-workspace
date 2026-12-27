#!/usr/bin/env bash
# W543 (AH-C2), updated W554 (runtime credential, explicit --pay-owner): offline test of host/kx-provider-split-env.sh (synthetic values, no cloud, no docker). Run: bash infra/tofu/deploy/scripts/test-provider-split-env.sh
# Proves: all snapshot variables + own-database URL are rendered with the right fixed values; fail closed (no file) without credentials; fallback bag order; values never printed;
# file mode 0600; --check writes nothing; the helper is NOT called by any deploy path (dormant) and compose is unchanged by it. Negative controls (mutated copies of the script) must FAIL.
set -uo pipefail
command -v jq >/dev/null || { echo "SKIP: jq missing"; exit 0; }
here="$(cd "$(dirname "$0")" && pwd)"; script="${SCRIPT_UNDER_TEST:-$here/../host/kx-provider-split-env.sh}"; host="$here/../host"; fails=0
ok() { echo "ok   $1"; }; bad() { echo "FAIL $1"; fails=$((fails+1)); }
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/lib"
cat > "$tmp/lib/kx-lib.sh" <<'LIB'
kx_log() { echo "kx $*" >&2; }
kx_secret_get() { local f="$FIXTURE_DIR/$1.json"; [ -f "$f" ] && cat "$f" || return 1; }
LIB
SECRET='s3cr3t-fixture-value'; PKEY='pk-fixture-value'; PW='pw-fixture-value'
OLDPW='old-login-fixture-value'; PSECRET='0123456789abcdef0123456789abcdef-pair'
fx() { rm -rf "$tmp/fx"; mkdir -p "$tmp/fx"; printf '{"kiorly_provider_password":"%s","kiorly_provider_runtime_password":"%s","platform_password":"x"}' "$OLDPW" "$PW" > "$tmp/fx/postgres.json"; printf 'FOO=bar\nSEPARATION_PORT_SECRET=%s\n' "$PSECRET" > "$tmp/platform.env"; }
run() { # script, extra args...  (env: FIXTURE_DIR, KX_LIB); the Pay owner mode is explicit, default deferred in the suite, PAYMODE overrides
  local s="$1"; shift; FIXTURE_DIR="$tmp/fx" KX_LIB="$tmp/lib/kx-lib.sh" KX_DB_MODE=host KX_PLATFORM_ENV="$tmp/platform.env" bash "$s" --out "$tmp/out.env" ${PAYMODE---pay-owner deferred} "$@" 2>"$tmp/err" >"$tmp/stdout"; }
mk_bag() { printf '{"KIORLY_FLAGS_SECRET":"%s","KIORLY_FLAGS_PRODUCT_KEY":"%s"%s}' "$SECRET" "$PKEY" "${2:-}" > "$tmp/fx/$1.json"; }

suite() { # script
  local s="$1"; local r=0
  # 1 full render from the platform bag
  fx; mk_bag platform; rm -f "$tmp/out.env"; run "$s"; rc=$?
  [ "$rc" = 0 ] && [ -f "$tmp/out.env" ] || { bad "render exits 0 and writes the file (rc=$rc)"; return; }
  for want in "DATABASE_URL=postgresql://kiorly_provider_runtime:$PW@postgres:5432/kiorly_provider?schema=public" "KIORLY_CONTROL_PLANE_URL=http://platform-api:4000" "KIORLY_FLAGS_SECRET=$SECRET" "KIORLY_FLAGS_PRODUCT=kiorly" "KIORLY_FLAGS_PRODUCT_KEY=$PKEY" "KIORLY_FLAGS_SNAPSHOT_MODE=and"; do
    grep -qxF "$want" "$tmp/out.env" || { bad "rendered line missing: ${want%%=*}"; r=1; }
  done
  grep -q '^KIORLY_FLAGS_CACHE_FILE=/data/vault/.flags/' "$tmp/out.env" || { bad "cache file is on the persistent vault mount"; r=1; }
  [ "$(wc -l < "$tmp/out.env" | tr -d ' ')" = 7 ] || { bad "exactly 7 lines (no stray variable)"; r=1; }
  [ "$(stat -f %Lp "$tmp/out.env" 2>/dev/null || stat -c %a "$tmp/out.env")" = 600 ] || { bad "file mode 0600"; r=1; }
  # 2 values never printed
  if grep -qF -e "$SECRET" -e "$PKEY" -e "$PW" -e "$OLDPW" -e "$PSECRET" "$tmp/err" "$tmp/stdout"; then bad "a secret value was printed"; r=1; fi
  # 2b the old login is never written, deferred mode writes no Pay owner variable
  if grep -qF -e "$OLDPW" -e "kiorly_provider:" "$tmp/out.env"; then bad "the old login credential or role is in the file"; r=1; fi
  if grep -q -e '^PAY_OWNER_PORT_REMOTE' -e '^SEPARATION_PEER_SHARED_URL' "$tmp/out.env"; then bad "deferred mode wrote a Pay owner variable"; r=1; fi
  # 3 fail closed: no secret
  fx; printf '{"KIORLY_FLAGS_PRODUCT_KEY":"%s"}' "$PKEY" > "$tmp/fx/platform.json"; rm -f "$tmp/out.env"; run "$s"; rc=$?
  { [ "$rc" != 0 ] && [ ! -f "$tmp/out.env" ] && [ ! -f "$tmp/out.env.new" ]; } || { bad "no KIORLY_FLAGS_SECRET => non-zero and no file (rc=$rc)"; r=1; }
  # 4 fail closed: no product key; no database password; no bags at all
  fx; printf '{"KIORLY_FLAGS_SECRET":"%s"}' "$SECRET" > "$tmp/fx/platform.json"; rm -f "$tmp/out.env"; run "$s"; rc=$?
  { [ "$rc" != 0 ] && [ ! -f "$tmp/out.env" ]; } || { bad "no product key => no file"; r=1; }
  fx; mk_bag platform; printf '{"platform_password":"x"}' > "$tmp/fx/postgres.json"; rm -f "$tmp/out.env"; run "$s"; rc=$?
  { [ "$rc" != 0 ] && [ ! -f "$tmp/out.env" ]; } || { bad "no database password => no file"; r=1; }
  fx; mk_bag platform; printf '{"kiorly_provider_password":"%s","platform_password":"x"}' "$OLDPW" > "$tmp/fx/postgres.json"; rm -f "$tmp/out.env"; run "$s"; rc=$?
  { [ "$rc" != 0 ] && [ ! -f "$tmp/out.env" ]; } || { bad "only the OLD login password present => no file (never falls back)"; r=1; }
  fx; rm -f "$tmp/out.env"; run "$s"; rc=$?
  { [ "$rc" != 0 ] && [ ! -f "$tmp/out.env" ]; } || { bad "no bag => no file"; r=1; }
  # 5 bag order: the own bag wins over platform; URL override honoured; non-http URL refused
  fx; mk_bag platform; printf '{"KIORLY_FLAGS_SECRET":"own-secret","KIORLY_FLAGS_PRODUCT_KEY":"own-key","KIORLY_CONTROL_PLANE_URL":"https://cp.example.test"}' > "$tmp/fx/kiorly_provider.json"; rm -f "$tmp/out.env"; run "$s"
  { grep -qxF 'KIORLY_FLAGS_SECRET=own-secret' "$tmp/out.env" && grep -qxF 'KIORLY_CONTROL_PLANE_URL=https://cp.example.test' "$tmp/out.env"; } || { bad "own bag wins, URL override honoured"; r=1; }
  fx; mk_bag platform ',"KIORLY_CONTROL_PLANE_URL":"ftp://x"'; rm -f "$tmp/out.env"; run "$s"; rc=$?
  { [ "$rc" != 0 ] && [ ! -f "$tmp/out.env" ]; } || { bad "non-http control plane URL refused"; r=1; }
  # 6 --check writes nothing, prints names only
  fx; mk_bag platform; rm -f "$tmp/out.env"; run "$s" --check; rc=$?
  { [ "$rc" = 0 ] && [ ! -f "$tmp/out.env" ] && grep -qx KIORLY_FLAGS_SNAPSHOT_MODE "$tmp/stdout" && ! grep -qF -e "$SECRET" -e "$PW" "$tmp/stdout"; } || { bad "--check: names only, no file"; r=1; }
  # 7 Pay owner mode is explicit: none or another word is a usage error and writes nothing; remote adds exactly two variables and needs the pair secret
  fx; mk_bag platform; rm -f "$tmp/out.env"; PAYMODE=" " run "$s"; rc=$?
  { [ "$rc" = 64 ] && [ ! -f "$tmp/out.env" ]; } || { bad "no --pay-owner => exit 64, no file (rc=$rc)"; r=1; }
  fx; mk_bag platform; rm -f "$tmp/out.env"; PAYMODE="--pay-owner maybe" run "$s"; rc=$?
  { [ "$rc" = 64 ] && [ ! -f "$tmp/out.env" ]; } || { bad "other --pay-owner word => exit 64, no file (rc=$rc)"; r=1; }
  fx; mk_bag platform; rm -f "$tmp/out.env"; PAYMODE="--pay-owner remote" run "$s"; rc=$?
  { [ "$rc" = 0 ] && grep -qxF 'PAY_OWNER_PORT_REMOTE=true' "$tmp/out.env" && grep -qxF 'SEPARATION_PEER_SHARED_URL=http://platform-api:4000' "$tmp/out.env" && [ "$(wc -l < "$tmp/out.env" | tr -d ' ')" = 9 ]; } || { bad "remote writes exactly the two Pay owner variables (9 lines)"; r=1; }
  grep -qF "$PSECRET" "$tmp/out.env" && { bad "the pair secret was copied into the file (it stays in platform.env)"; r=1; }
  grep -qF -e "$PSECRET" -e "$PW" "$tmp/err" "$tmp/stdout" && { bad "remote printed a secret"; r=1; }
  fx; mk_bag platform; printf 'SEPARATION_PORT_SECRET=short\n' > "$tmp/platform.env"; rm -f "$tmp/out.env"; PAYMODE="--pay-owner remote" run "$s"; rc=$?
  { [ "$rc" != 0 ] && [ ! -f "$tmp/out.env" ]; } || { bad "remote with a short pair secret => no file"; r=1; }
  fx; mk_bag platform; rm -f "$tmp/platform.env" "$tmp/out.env"; PAYMODE="--pay-owner remote" run "$s"; rc=$?
  { [ "$rc" != 0 ] && [ ! -f "$tmp/out.env" ]; } || { bad "remote without a platform env file => no file"; r=1; }
  fx; mk_bag platform; rm -f "$tmp/out.env"; PAYMODE="--pay-owner remote" run "$s" --check; rc=$?
  { [ "$rc" = 0 ] && [ ! -f "$tmp/out.env" ] && grep -qx PAY_OWNER_PORT_REMOTE "$tmp/stdout" && grep -qx SEPARATION_PEER_SHARED_URL "$tmp/stdout"; } || { bad "remote --check lists the two extra names, writes nothing"; r=1; }
  return $r
}
echo "== real script"; suite "$script"; real=$?
[ "$real" = 0 ] && [ "$fails" = 0 ] && ok "real script passes the whole suite"

echo "== negative controls (each mutated copy MUST fail the suite)"
nc() { # name, sed expression
  sed -e "$2" "$script" > "$tmp/mut.sh"; cmp -s "$script" "$tmp/mut.sh" && { bad "mutation '$1' did not change the script"; return; }
  local before="$fails"; suite "$tmp/mut.sh" >/dev/null 2>&1; local after="$fails"; fails="$before"
  [ "$after" -gt "$before" ] && ok "control fails as expected: $1" || bad "control NOT detected: $1"
}
nc "mode and removed"            's/^  printf .KIORLY_FLAGS_SNAPSHOT_MODE.*$/  :/'
nc "writes without a secret"     's/^\[ -n "\$secret" \] || fail.*$/:/'
nc "cache path not persistent"   's#/data/vault/.flags/#/tmp/#'
nc "secret value printed"        's/^mv "\$tmp" "\$out"; /echo "$secret"; mv "$tmp" "$out"; /'
nc "world readable file"         's/^umask 077; /umask 022; /'
nc "old login role written"      's/kiorly_provider_runtime "\$pw"/kiorly_provider "$pw"/'
nc "falls back to the old key"   's/kiorly_provider_runtime_password/kiorly_provider_password/'
nc "pay owner default"           's/^case "\$payowner" in remote|deferred) ;; \*) .*$/payowner="${payowner:-remote}"/'
nc "remote skips the pair secret check" 's/^  \[ "\${#ps}" -ge 32 \].*$/  :/'
nc "remote writes no variable"   's/^  if \[ "\$payowner" = remote \]; then printf .PAY_OWNER.*$/  :/'

echo "== dormancy: nothing in the deploy path calls the helper, compose carries no snapshot variable"
if grep -rn 'kx-provider-split-env' "$host/kx-deploy.sh" "$host/kx-render-env.sh" "$host/kx-init-secrets.sh" "$here/deploy.sh" "$here/gha-kx-test-release.sh" "$here/../compose/docker-compose.yml" 2>/dev/null | grep -v ':[0-9]*:\s*#' | grep -q .; then bad "a deploy or render path references the helper"; else ok "helper is not referenced by the deploy path (only the explicit cutover step runs it)"; fi
if grep -q 'KIORLY_FLAGS_\|KIORLY_CONTROL_PLANE_URL' "$here/../compose/docker-compose.yml"; then bad "compose carries a snapshot variable (render would change)"; else ok "compose carries no snapshot variable (render byte-identical with the file absent)"; fi
[ "$fails" = 0 ] && echo "PASS provider-split-env" || echo "FAIL provider-split-env ($fails)"; exit "$fails"
