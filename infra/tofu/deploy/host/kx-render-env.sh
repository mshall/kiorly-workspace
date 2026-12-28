#!/usr/bin/env bash
# Builds /opt/kx/env/<product>.env (0600) from: registry URLs shipped in the release + the product secret bag + DATABASE_URL.
# Q-370/Q-533: after the product loop this also derives /opt/kx/env/provider.env and /opt/kx/env/marketplace.env from the SAME
# rendered platform union, filtered by the names-only allowlists infra/tofu/deploy/env/{provider,marketplace}.env.template
# (installed to /usr/local/lib/kx/ by the host bootstrap). Values only ever go into 0600 files: logs carry a file name and a
# count of names, never a value. A name whose value is absent or empty is omitted; an allowlist that is missing, empty,
# invalid or has a duplicate name fails closed (exit 65) and nothing new is written for that run.
# Test-only path overrides (never set on the host): KX_LIB, KX_RELEASE_DIR, KX_ENV_OUT, KX_ENV_ALLOWLIST_DIR.
. "${KX_LIB:-/usr/local/lib/kx/kx-lib.sh}"
REL="${KX_RELEASE_DIR:-/opt/kx/releases/current}"; OUT="${KX_ENV_OUT:-/opt/kx/env}"; ALLOWLIST_DIR="${KX_ENV_ALLOWLIST_DIR:-/usr/local/lib/kx}"; umask 077; mkdir -p "$OUT"
pg="$(kx_secret_get postgres)"
platform_union=""; platform_rendered=0
for product in $KX_PRODUCTS; do
  f="$OUT/$product.env.new"; : > "$f"
  [ -f "$REL/urls/$product.env" ] && cat "$REL/urls/$product.env" >> "$f"
  bag="$(kx_secret_get "$product" 2>/dev/null || echo '{}')"; [ -n "$bag" ] || bag='{}'
  jq -r 'to_entries[] | select(.value|type=="string") | "\(.key)=\(.value)"' <<<"$bag" >> "$f"
  if [ "$KX_DB_MODE" = "host" ]; then host=postgres; port=5432; else c="$(kx_secret_get dbconn)"; host="$(jq -r .host <<<"$c")"; port="$(jq -r .port <<<"$c")"; fi
  pw="$(jq -r --arg k "${product}_password" '.[$k] // empty' <<<"$pg")"
  if [ "$product" = orthanc ]; then
    # the managed DICOM archive (ADR-105) keeps its index in PostgreSQL (so kx-backup dumps it); Orthanc reads discrete settings, not a URL
    [ -n "$pw" ] && printf 'ORTHANC__POSTGRESQL__HOST=%s\nORTHANC__POSTGRESQL__PORT=%s\nORTHANC__POSTGRESQL__DATABASE=orthanc\nORTHANC__POSTGRESQL__USERNAME=orthanc\nORTHANC__POSTGRESQL__PASSWORD=%s\n' "$host" "$port" "$pw" >> "$f"
  else
    [ -n "$pw" ] && printf 'DATABASE_URL=postgresql://%s:%s@%s:%s/%s?schema=public\n' "$product" "$pw" "$host" "$port" "$product" >> "$f"
  fi
  mv "$f" "$OUT/$product.env"
  # Q-533: keep the platform union of this very run in memory for the two per-service files derived below (same lines, same order).
  if [ "$product" = platform ]; then platform_union="$(cat "$OUT/$product.env")"; platform_rendered=1; fi
done
# Q-533 per-service env rendering (owner: Q-370 design section 3). NAMES ONLY from the allowlist templates; values come only
# from platform_union, so provider.env and marketplace.env carry the same effective value platform.env gave the service before.
load_allowlist() { # $1 = allowlist path; prints the sanitized names one per line (comments/blank lines dropped); fails closed.
  local allow="$1" line n=0 s seen=()
  [ -r "$allow" ] || { echo "kx-render-env: allowlist missing or unreadable: $allow" >&2; return 65; }
  while IFS= read -r line || [ -n "$line" ]; do
    n=$((n+1))
    line="${line%%#*}"
    line="${line//$'\r'/}"
    line="${line#"${line%%[![:space:]]*}"}"
    line="${line%"${line##*[![:space:]]}"}"
    [ -z "$line" ] && continue
    case "$line" in
      *[!A-Za-z0-9_]*|[0-9]*) echo "kx-render-env: invalid name in allowlist $allow line $n" >&2; return 65 ;;
    esac
    for s in ${seen[@]+"${seen[@]}"}; do [ "$s" = "$line" ] && { echo "kx-render-env: duplicate name in allowlist $allow line $n: $line" >&2; return 65; }; done
    seen+=("$line"); printf '%s\n' "$line"
  done < "$allow"
  [ "${#seen[@]}" -gt 0 ] || { echo "kx-render-env: allowlist $allow has no names" >&2; return 65; }
}
render_service_env() { # $1 = service stem (provider|marketplace), $2 = sanitized allowlist names (newline-separated)
  local svc="$1" names="$2" target="$OUT/$1.env" new="$OUT/$1.env.new" allow_tmp="$OUT/.$1-allow.$$" count
  : > "$new"
  printf '%s\n' "$names" > "$allow_tmp"   # names only, never a value; 0600 via umask 077, removed below
  if ! awk '
    FILENAME == ARGV[1] { allow[$0] = 1; order[++n] = $0; next }
    {
      line = $0
      sub(/\r$/, "", line)
      i = index(line, "=")
      if (i <= 1) next
      k = substr(line, 1, i - 1)
      if (!(k in allow)) next
      if (substr(line, i + 1) == "") { delete value[k]; next }   # a later empty value clears the name: absent, matching the effective platform.env value
      value[k] = line
    }
    END { for (i = 1; i <= n; i++) { k = order[i]; if (k in value) print value[k] } }
  ' "$allow_tmp" - <<<"$platform_union" > "$new"; then
    rm -f "$new" "$allow_tmp"; echo "kx-render-env: could not filter the platform union for $svc (nothing written for $svc)" >&2; return 65
  fi
  rm -f "$allow_tmp"
  count="$(wc -l < "$new" | tr -d ' ')"
  if [ "$count" = 0 ]; then
    # No allowlisted value at all: fail closed by absence, and drop a stale rendered copy so old values cannot drift.
    rm -f "$new" "$target"
    kx_log "per-service env $target not written (no allowlisted name has a value)"
    return 0
  fi
  mv "$new" "$target"
  kx_log "wrote $target ($count names)"
}
if [ "$platform_rendered" != 1 ]; then echo "kx-render-env: platform is not in KX_PRODUCTS; cannot derive the per-service env files" >&2; exit 65; fi
# Validate both allowlists BEFORE writing either file: a broken bootstrap or template fails the whole render.
provider_names="$(load_allowlist "$ALLOWLIST_DIR/provider.env.template")" || exit $?
marketplace_names="$(load_allowlist "$ALLOWLIST_DIR/marketplace.env.template")" || exit $?
render_service_env provider "$provider_names" || exit $?
render_service_env marketplace "$marketplace_names" || exit $?
# Provider-site snapshot data plane (compose service platform-sites): no database, so it is not a KX_PRODUCTS entry. Its env file holds only what the optional `sites` secret bag
# carries (PROVIDER_SITE_INGRESS_SECRETS). No bag, no file: the service starts with no ingress secret and refuses every request (fail closed). Created by the founder, never by an agent.
if kx_secret_exists sites 2>/dev/null; then
  f="$OUT/sites.env.new"; : > "$f"
  jq -r 'to_entries[] | select(.value|type=="string") | "\(.key)=\(.value)"' <<<"$(kx_secret_get sites 2>/dev/null || echo '{}')" >> "$f"
  mv "$f" "$OUT/sites.env"
fi
# Edge gate for Caddy: reject any request that did not come through our CDN.
printf 'KX_ORIGIN_SECRET=%s\n' "$(kx_secret_get edge | jq -r .origin_secret)" > "$OUT/edge.env"
printf 'POSTGRES_PASSWORD=%s\n' "$(jq -r .superuser_password <<<"$pg")" > "$OUT/postgres.env"
for product in $KX_DATABASES; do printf '%s_PASSWORD=%s\n' "$(tr a-z A-Z <<<"$product")" "$(jq -r --arg k "${product}_password" '.[$k]' <<<"$pg")" >> "$OUT/postgres.env"; done
