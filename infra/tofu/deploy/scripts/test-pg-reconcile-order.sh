#!/usr/bin/env bash
# Offline test (no cloud, no docker daemon): bash infra/tofu/deploy/scripts/test-pg-reconcile-order.sh
# kx-pg-reconcile.sh must exit 0 whatever database comes LAST in KX_DATABASES (regression of 25 Dec 2026: a trailing database without an app role made it exit 1 and aborted every deploy).
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; script="$here/../host/kx-pg-reconcile.sh"; fails=0
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT; mkdir -p "$tmp/lib" "$tmp/bin"
cat > "$tmp/lib/kx-lib.sh" <<'LIB'
set -euo pipefail
kx_secret_get() { echo '{"platform_password":"p","radiology_password":"p","dental_password":"p","kiorly_provider_password":"p"}'; }
LIB
printf '#!/bin/sh\ncat >/dev/null\nexit 0\n' > "$tmp/bin/docker"; chmod +x "$tmp/bin/docker"; printf '#!/bin/sh\ncat\n' > "$tmp/bin/jq"
command -v jq >/dev/null || { echo "SKIP: jq missing"; exit 0; }; rm -f "$tmp/bin/jq"
sed "s#/usr/local/lib/kx/kx-lib.sh#$tmp/lib/kx-lib.sh#" "$script" > "$tmp/run.sh"
t() { # name, databases
  out="$(KX_DB_MODE=host KX_ENV=test KX_DATABASES="$2" PATH="$tmp/bin:$PATH" bash "$tmp/run.sh" 2>&1)"; rc=$?
  if [ "$rc" = 0 ]; then echo "ok   $1"; else echo "FAIL $1 (exit $rc): $out"; fails=$((fails+1)); fi
}
t "app-role database last"          "platform radiology dental"
t "database without app role last"  "platform radiology dental kiorly_provider"
t "only a database without app role" "platform"
[ "$fails" = 0 ] || exit 1
