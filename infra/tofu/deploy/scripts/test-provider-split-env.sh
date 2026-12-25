#!/usr/bin/env bash
# W543 (AH-C2): offline test of host/kx-provider-split-env.sh (synthetic values, no cloud, no docker). Run: bash infra/tofu/deploy/scripts/test-provider-split-env.sh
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
fx() { rm -rf "$tmp/fx"; mkdir -p "$tmp/fx"; printf '{"kiorly_provider_password":"%s","platform_password":"x"}' "$PW" > "$tmp/fx/postgres.json"; }
run() { # script, extra args...  (env: FIXTURE_DIR, KX_LIB)
  local s="$1"; shift; FIXTURE_DIR="$tmp/fx" KX_LIB="$tmp/lib/kx-lib.sh" KX_DB_MODE=host bash "$s" --out "$tmp/out.env" "$@" 2>"$tmp/err" >"$tmp/stdout"; }
mk_bag() { printf '{"KIORLY_FLAGS_SECRET":"%s","KIORLY_FLAGS_PRODUCT_KEY":"%s"%s}' "$SECRET" "$PKEY" "${2:-}" > "$tmp/fx/$1.json"; }

suite() { # script
  local s="$1"; local r=0
  # 1 full render from the platform bag
  fx; mk_bag platform; rm -f "$tmp/out.env"; run "$s"; rc=$?
  [ "$rc" = 0 ] && [ -f "$tmp/out.env" ] || { bad "render exits 0 and writes the file (rc=$rc)"; return; }
  for want in "DATABASE_URL=postgresql://kiorly_provider:$PW@postgres:5432/kiorly_provider?schema=public" "KIORLY_CONTROL_PLANE_URL=http://platform-api:4000" "KIORLY_FLAGS_SECRET=$SECRET" "KIORLY_FLAGS_PRODUCT=kiorly" "KIORLY_FLAGS_PRODUCT_KEY=$PKEY" "KIORLY_FLAGS_SNAPSHOT_MODE=and"; do
    grep -qxF "$want" "$tmp/out.env" || { bad "rendered line missing: ${want%%=*}"; r=1; }
  done
  grep -q '^KIORLY_FLAGS_CACHE_FILE=/data/vault/.flags/' "$tmp/out.env" || { bad "cache file is on the persistent vault mount"; r=1; }
  [ "$(wc -l < "$tmp/out.env" | tr -d ' ')" = 7 ] || { bad "exactly 7 lines (no stray variable)"; r=1; }
  [ "$(stat -f %Lp "$tmp/out.env" 2>/dev/null || stat -c %a "$tmp/out.env")" = 600 ] || { bad "file mode 0600"; r=1; }
  # 2 values never printed
  if grep -qF -e "$SECRET" -e "$PKEY" -e "$PW" "$tmp/err" "$tmp/stdout"; then bad "a secret value was printed"; r=1; fi
  # 3 fail closed: no secret
  fx; printf '{"KIORLY_FLAGS_PRODUCT_KEY":"%s"}' "$PKEY" > "$tmp/fx/platform.json"; rm -f "$tmp/out.env"; run "$s"; rc=$?
  { [ "$rc" != 0 ] && [ ! -f "$tmp/out.env" ] && [ ! -f "$tmp/out.env.new" ]; } || { bad "no KIORLY_FLAGS_SECRET => non-zero and no file (rc=$rc)"; r=1; }
  # 4 fail closed: no product key; no database password; no bags at all
  fx; printf '{"KIORLY_FLAGS_SECRET":"%s"}' "$SECRET" > "$tmp/fx/platform.json"; rm -f "$tmp/out.env"; run "$s"; rc=$?
  { [ "$rc" != 0 ] && [ ! -f "$tmp/out.env" ]; } || { bad "no product key => no file"; r=1; }
  fx; mk_bag platform; printf '{"platform_password":"x"}' > "$tmp/fx/postgres.json"; rm -f "$tmp/out.env"; run "$s"; rc=$?
  { [ "$rc" != 0 ] && [ ! -f "$tmp/out.env" ]; } || { bad "no database password => no file"; r=1; }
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

echo "== dormancy: nothing in the deploy path calls the helper, compose carries no snapshot variable"
if grep -rn 'kx-provider-split-env' "$host/kx-deploy.sh" "$host/kx-render-env.sh" "$host/kx-init-secrets.sh" "$here/deploy.sh" "$here/gha-kx-test-release.sh" "$here/../compose/docker-compose.yml" 2>/dev/null | grep -v ':[0-9]*:\s*#' | grep -q .; then bad "a deploy or render path references the helper"; else ok "helper is not referenced by the deploy path (only the explicit cutover step runs it)"; fi
if grep -q 'KIORLY_FLAGS_\|KIORLY_CONTROL_PLANE_URL' "$here/../compose/docker-compose.yml"; then bad "compose carries a snapshot variable (render would change)"; else ok "compose carries no snapshot variable (render byte-identical with the file absent)"; fi
[ "$fails" = 0 ] && echo "PASS provider-split-env" || echo "FAIL provider-split-env ($fails)"; exit "$fails"
