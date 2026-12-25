#!/usr/bin/env bash
# AH-C2 cutover helper (W543, DORMANT): writes /opt/kx/env/provider-database.env, the optional second env file of `platform-provider` (compose, W536 PR 622).
# NOTHING calls this script: not kx-deploy.sh, not kx-render-env.sh, not deploy.sh, not the release workflow. It runs only in the explicit, founder-gated cutover step
# (plan docs `_docs/separation/AH_C2_TEST_DATABASE_SPLIT_PLAN_2026-12-25.md` section 5/6), and deleting the file plus a release is the rollback.
# The file carries what the Provider needs on its OWN database, and nothing it did not already have:
#   DATABASE_URL (own database `kiorly_provider`, RUNTIME role `kiorly_provider_runtime`: DML only, no DDL, no ledger, SELECT only on the 14 guarded money tables; AH-C2 N6, W553; W554 switched the
#   helper from the old login `kiorly_provider`, which stays a member of the migrator and is only the documented rollback and tooling login), and the signed flag snapshot consumer variables (provider-services F3, platform 0.30.0):
#   KIORLY_CONTROL_PLANE_URL, KIORLY_FLAGS_SECRET, KIORLY_FLAGS_PRODUCT, KIORLY_FLAGS_PRODUCT_KEY, KIORLY_FLAGS_SNAPSHOT_MODE=and, KIORLY_FLAGS_CACHE_FILE (persistent path).
# Why the snapshot variables must travel with the database switch: on the own database the local flag rows (FlagValue, ...) are no longer the operator's, so the Provider must
# read the operator state from the signed control-plane snapshot, restriction only (mode `and`). Without credentials mode `and` would close flags, so this script FAILS CLOSED:
# no credentials, no file (exit 65), the Provider stays on the shared database.
# Pay owner (W554, explicit, no default): `--pay-owner remote` also writes PAY_OWNER_PORT_REMOTE=true and SEPARATION_PEER_SHARED_URL (default: the in-network Marketplace peer, the Pay owner) and refuses unless the pair
# secret SEPARATION_PORT_SECRET (32+ characters) is already in $KX_PLATFORM_ENV (default /opt/kx/env/platform.env; value never printed); SEPARATION_PORT_CALLER is set by compose. `--pay-owner deferred` writes none of them:
# the guarded money paths then answer 503 PAY_LEDGER_NOT_OWNED_HERE (the database guard stays `deny`). A missing or other word is a usage error (exit 64), so the choice can never be made by accident.
# Secret sources (NAMES only, values never printed): bag `postgres` key kiorly_provider_runtime_password (created by the role split, W553); bags in $KX_PROVIDER_FLAGS_BAGS (default "kiorly_provider platform", first bag that
# holds the key wins) keys KIORLY_FLAGS_SECRET, KIORLY_FLAGS_PRODUCT_KEY, optional KIORLY_CONTROL_PLANE_URL (default: the in-network Marketplace peer, the control plane host).
# Usage:  kx-provider-split-env.sh --pay-owner remote|deferred [--out FILE] [--check]      --check = validate sources and print variable NAMES only, write nothing.
. "${KX_LIB:-/usr/local/lib/kx/kx-lib.sh}"
out=/opt/kx/env/provider-database.env; check=0; payowner=""
while [ $# -gt 0 ]; do case "$1" in --out) out="$2"; shift 2;; --check) check=1; shift;; --pay-owner) payowner="${2:-}"; shift 2;; *) echo "unknown argument $1" >&2; exit 64;; esac; done
case "$payowner" in remote|deferred) ;; *) echo "kx-provider-split-env: --pay-owner remote|deferred is required (nothing written)" >&2; exit 64;; esac
PAY_PEER_DEFAULT="${KX_PROVIDER_PAY_PEER_DEFAULT:-http://platform-api:4000}"
PLATFORM_ENV="${KX_PLATFORM_ENV:-/opt/kx/env/platform.env}"
CP_DEFAULT="${KX_PROVIDER_CONTROL_PLANE_DEFAULT:-http://platform-api:4000}"
CACHE_FILE="${KX_PROVIDER_FLAGS_CACHE_FILE:-/data/vault/.flags/provider-flag-snapshot.json}"
bags="${KX_PROVIDER_FLAGS_BAGS:-kiorly_provider platform}"
fail() { echo "kx-provider-split-env: $1 (nothing written)" >&2; exit 65; }
pg="$(kx_secret_get postgres)"; pw="$(jq -r '.kiorly_provider_runtime_password // empty' <<<"$pg")"
[ -n "$pw" ] || fail "postgres bag has no kiorly_provider_runtime_password"
if [ "${KX_DB_MODE:-host}" = "host" ]; then host=postgres; port=5432; else c="$(kx_secret_get dbconn)"; host="$(jq -r .host <<<"$c")"; port="$(jq -r .port <<<"$c")"; fi
secret=""; pkey=""; cp=""
for b in $bags; do
  bag="$(kx_secret_get "$b" 2>/dev/null || true)"; [ -n "$bag" ] || continue
  [ -n "$secret" ] || secret="$(jq -r '.KIORLY_FLAGS_SECRET // empty' <<<"$bag" 2>/dev/null)"
  [ -n "$pkey" ] || pkey="$(jq -r '.KIORLY_FLAGS_PRODUCT_KEY // empty' <<<"$bag" 2>/dev/null)"
  [ -n "$cp" ] || cp="$(jq -r '.KIORLY_CONTROL_PLANE_URL // empty' <<<"$bag" 2>/dev/null)"
done
[ -n "$secret" ] || fail "no KIORLY_FLAGS_SECRET in bags: $bags"
[ -n "$pkey" ] || fail "no KIORLY_FLAGS_PRODUCT_KEY in bags: $bags"
cp="${cp:-$CP_DEFAULT}"
case "$cp" in http://*|https://*) ;; *) fail "control plane URL is not http(s)";; esac
case "$pw$secret$pkey$cp" in *$'\n'*|*$'\r'*) fail "a value contains a line break";; esac
peer=""
if [ "$payowner" = remote ]; then
  peer="${KX_PROVIDER_PAY_PEER_URL:-$PAY_PEER_DEFAULT}"
  case "$peer" in http://*|https://*) ;; *) fail "pay owner peer URL is not http(s)";; esac
  case "$peer" in *$'\n'*|*$'\r'*) fail "a value contains a line break";; esac
  [ -r "$PLATFORM_ENV" ] || fail "pay owner remote: platform env file not readable"
  ps="$(sed -n 's/^SEPARATION_PORT_SECRET=//p' "$PLATFORM_ENV" | tail -1)"
  [ "${#ps}" -ge 32 ] || fail "pay owner remote: SEPARATION_PORT_SECRET (32+ characters) is not set in the platform env file"
fi
names="DATABASE_URL KIORLY_CONTROL_PLANE_URL KIORLY_FLAGS_SECRET KIORLY_FLAGS_PRODUCT KIORLY_FLAGS_PRODUCT_KEY KIORLY_FLAGS_SNAPSHOT_MODE KIORLY_FLAGS_CACHE_FILE"
[ "$payowner" = remote ] && names="$names PAY_OWNER_PORT_REMOTE SEPARATION_PEER_SHARED_URL"
if [ "$check" = 1 ]; then for n in $names; do printf '%s\n' "$n"; done; echo "pay_owner=$payowner" >&2; exit 0; fi
umask 077; tmp="$out.new"; : > "$tmp"
{
  printf 'DATABASE_URL=postgresql://%s:%s@%s:%s/%s?schema=public\n' kiorly_provider_runtime "$pw" "$host" "$port" kiorly_provider
  printf 'KIORLY_CONTROL_PLANE_URL=%s\n' "$cp"
  printf 'KIORLY_FLAGS_SECRET=%s\n' "$secret"
  printf 'KIORLY_FLAGS_PRODUCT=%s\n' kiorly
  printf 'KIORLY_FLAGS_PRODUCT_KEY=%s\n' "$pkey"
  printf 'KIORLY_FLAGS_SNAPSHOT_MODE=%s\n' and
  printf 'KIORLY_FLAGS_CACHE_FILE=%s\n' "$CACHE_FILE"
  if [ "$payowner" = remote ]; then printf 'PAY_OWNER_PORT_REMOTE=%s\n' true; printf 'SEPARATION_PEER_SHARED_URL=%s\n' "$peer"; fi
} >> "$tmp"
mv "$tmp" "$out"; kx_log "wrote $out (pay_owner=$payowner, names: $names)"
