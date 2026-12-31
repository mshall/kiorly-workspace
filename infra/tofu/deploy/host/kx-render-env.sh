#!/usr/bin/env bash
# Builds /opt/kx/env/<product>.env (0600) from release registry URLs + the product secret bag + DATABASE_URL; after the product loop it derives
# provider.env and marketplace.env from the SAME rendered platform union, filtered by infra/tofu/deploy/env/{provider,marketplace}.env.template
# (installed to /usr/local/lib/kx/). Logs carry names only, never values; absent/empty values are omitted.
# Q-524: names in {provider,marketplace}.per-domain.template may be overridden from the optional per-domain bag (stem = provider|marketplace) for that
# service file only; shared-group names are never listed there. Fail closed (exit 65, nothing new written): missing/empty/invalid/duplicate allowlist,
# a per-domain name outside the main allowlist, a non-object bag, a newline in a string value, an EXISTING bag that cannot be read or is empty, or a
# failed `mv`. All four allowlists and both bags are validated before either per-service file is written (provider.env first, marketplace.env second);
# partial-failure rule: only provider.env may have been written, no later env file is. The renderer never writes a secret store or creates a value.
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
  if ! mv "$f" "$OUT/$product.env"; then rm -f "$f"; echo "kx-render-env: could not write $OUT/$product.env (rename failed)" >&2; exit 65; fi
  # Q-533: keep the platform union of this very run in memory for the two per-service files derived below (same lines, same order).
  if [ "$product" = platform ]; then platform_union="$(cat "$OUT/$product.env")"; platform_rendered=1; fi
done
# Q-533 per-service env rendering (owner: Q-370 design section 3). NAMES ONLY from the allowlist templates; values come from
# platform_union (same effective value platform.env gave the service before), overridden only for the per-domain names by the
# optional per-domain bag (Q-524).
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
load_domain_bag() { # $1 = service stem (provider|marketplace); prints the bag JSON ('{}' when absent); fails closed (65) on a non-object or a newline in a string value
  local svc="$1" bag
  if kx_secret_exists "$svc"; then
    # An EXISTING bag that cannot be read or comes back empty must never look like "no overrides": that would silently hand the
    # service the platform-union FIELD_ENCRYPTION_KEY/client credentials (wrong-key start once per-domain keys differ). Fail closed.
    if ! bag="$(kx_secret_get "$svc" 2>/dev/null)" || [ -z "$bag" ]; then
      echo "kx-render-env: per-domain secret bag $svc exists but could not be read (nothing written)" >&2; return 65
    fi
  else
    bag='{}'
  fi
  if ! jq -e 'type == "object"' >/dev/null 2>&1 <<<"$bag"; then
    echo "kx-render-env: per-domain secret bag $svc is not a JSON object (nothing written)" >&2; return 65
  fi
  if ! jq -e 'all(.[]; (type != "string") or (test("[\n\r]") | not))' >/dev/null 2>&1 <<<"$bag"; then
    echo "kx-render-env: per-domain secret bag $svc has a newline or carriage return in a value (nothing written)" >&2; return 65
  fi
  printf '%s' "$bag"
}
render_service_env() { # $1 = service stem, $2 = main allowlist names, $3 = per-domain allowlist names, $4 = per-domain bag JSON
  local svc="$1" names="$2" dnames="$3" dbag="$4" target="$OUT/$1.env" new="$OUT/$1.env.new" allow_tmp="$OUT/.$1-allow.$$" dallow_tmp="$OUT/.$1-dallow.$$" count effective domain_entries domain_filtered=""
  : > "$new"
  printf '%s\n' "$names" > "$allow_tmp"   # names only, never a value; 0600 via umask 077, removed below
  printf '%s\n' "$dnames" > "$dallow_tmp" # names only, never a value; 0600 via umask 077, removed below
  # Q-524: non-empty string entries of the per-domain bag are considered only for names in the per-domain allowlist; they are
  # appended to the platform union so the existing filter below gives them last-occurrence-wins precedence for those names only.
  # Empty and non-string entries are ignored (no override: platform-union fallback), and unknown keys are dropped here.
  domain_entries="$(jq -r 'to_entries[] | select((.value | type) == "string" and .value != "") | "\(.key)=\(.value)"' <<<"$dbag" 2>/dev/null)" || domain_entries=""
  if [ -n "$domain_entries" ]; then
    domain_filtered="$(awk 'NR == FNR { dallow[$0] = 1; next } { line = $0; sub(/\r$/, "", line); i = index(line, "="); if (i <= 1) next; k = substr(line, 1, i - 1); if (k in dallow) print line }' "$dallow_tmp" - <<<"$domain_entries")" || domain_filtered=""
  fi
  effective="$platform_union"; [ -z "$domain_filtered" ] || effective="$platform_union"$'\n'"$domain_filtered"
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
  ' "$allow_tmp" - <<<"$effective" > "$new"; then
    rm -f "$new" "$allow_tmp" "$dallow_tmp"; echo "kx-render-env: could not filter the platform union for $svc (nothing written for $svc)" >&2; return 65
  fi
  rm -f "$allow_tmp" "$dallow_tmp"
  count="$(wc -l < "$new" | tr -d ' ')"
  if [ "$count" = 0 ]; then
    # No allowlisted value at all: fail closed by absence, and drop a stale rendered copy so old values cannot drift.
    rm -f "$new" "$target"
    kx_log "per-service env $target not written (no allowlisted name has a value)"
    return 0
  fi
  if ! mv "$new" "$target"; then rm -f "$new"; echo "kx-render-env: could not write $target (rename failed)" >&2; return 65; fi
  kx_log "wrote $target ($count names)"
}
if [ "$platform_rendered" != 1 ]; then echo "kx-render-env: platform is not in KX_PRODUCTS; cannot derive the per-service env files" >&2; exit 65; fi
# Validate all four allowlists and both per-domain bags BEFORE writing either file: a broken bootstrap, template or bag fails the whole render.
provider_names="$(load_allowlist "$ALLOWLIST_DIR/provider.env.template")" || exit $?
marketplace_names="$(load_allowlist "$ALLOWLIST_DIR/marketplace.env.template")" || exit $?
provider_domain_names="$(load_allowlist "$ALLOWLIST_DIR/provider.per-domain.template")" || exit $?
marketplace_domain_names="$(load_allowlist "$ALLOWLIST_DIR/marketplace.per-domain.template")" || exit $?
for n in $provider_domain_names; do
  printf '%s\n' "$provider_names" | grep -Fxq "$n" || { echo "kx-render-env: per-domain allowlist provider.per-domain.template names $n which is not in provider.env.template (nothing written)" >&2; exit 65; }
done
for n in $marketplace_domain_names; do
  printf '%s\n' "$marketplace_names" | grep -Fxq "$n" || { echo "kx-render-env: per-domain allowlist marketplace.per-domain.template names $n which is not in marketplace.env.template (nothing written)" >&2; exit 65; }
done
provider_domain_bag="$(load_domain_bag provider)" || exit $?
marketplace_domain_bag="$(load_domain_bag marketplace)" || exit $?
render_service_env provider "$provider_names" "$provider_domain_names" "$provider_domain_bag" || exit $?
render_service_env marketplace "$marketplace_names" "$marketplace_domain_names" "$marketplace_domain_bag" || exit $?
# Provider-site snapshot data plane (compose service platform-sites): no database, so it is not a KX_PRODUCTS entry. Its env file holds only what the optional `sites` secret bag
# carries (PROVIDER_SITE_INGRESS_SECRETS). No bag, no file: the service starts with no ingress secret and refuses every request (fail closed). Created by the founder, never by an agent.
# Q-1062 (H1 batch): the provider read of the sites-owned sites.env is split. platform-provider gets its own provider-owned provider-sites.env holding only
# PROVIDER_SITE_INGRESS_SECRETS (Q-612 journey route); platform-sites keeps sites.env (owner sites).
# Revocation (Q-1062 R2 H1): provider-sites.env exists ONLY while the `sites` bag exists and carries a string PROVIDER_SITE_INGRESS_SECRETS. When the key is removed
# or is not a string, or the bag does not exist (deleted, or describe throttled/denied: kx_secret_exists treats any failure as absent), a stale copy is REMOVED so the
# revoked secret is no longer accepted (before the split platform-provider read sites.env, which the render empties when the key is removed). The journey route then refuses
# every request until a later render succeeds (fail closed). The bag-deleted case for sites.env itself predates the split and is unchanged.
if kx_secret_exists sites 2>/dev/null; then
  # Q-1062 R2 L2: a successful describe followed by a failing or empty get must never look like "no overrides" (it emptied sites.env and logged the
  # wrong cause); fail closed (65) like load_domain_bag, and remove any stale provider-sites.env.
  if ! sites_bag="$(kx_secret_get sites 2>/dev/null)" || [ -z "$sites_bag" ]; then
    rm -f "$OUT/provider-sites.env.new" "$OUT/provider-sites.env"
    echo "kx-render-env: sites secret bag exists but could not be read (sites.env and provider-sites.env not written; stale provider-sites.env removed)" >&2
    exit 65
  fi
  # Q-1062 R2 L1: a non-object bag, or a newline/carriage return in a string value, could add lines/variables to sites.env or provider-sites.env;
  # fail closed (65) as load_domain_bag does. Any stale provider-sites.env is removed; sites.env is left as the previous render wrote it.
  if ! jq -e 'type == "object" and all(.[]; (type != "string") or (test("[\n\r]") | not))' >/dev/null 2>&1 <<<"$sites_bag"; then
    rm -f "$OUT/provider-sites.env.new" "$OUT/provider-sites.env"
    echo "kx-render-env: sites secret bag is not a JSON object or has a newline or carriage return in a value (sites.env and provider-sites.env not written; stale provider-sites.env removed)" >&2
    exit 65
  fi
  f="$OUT/sites.env.new"; : > "$f"
  jq -r 'to_entries[] | select(.value|type=="string") | "\(.key)=\(.value)"' <<<"$sites_bag" >> "$f"
  mv "$f" "$OUT/sites.env"
  if jq -e '.PROVIDER_SITE_INGRESS_SECRETS|type=="string"' >/dev/null 2>&1 <<<"$sites_bag"; then
    printf 'PROVIDER_SITE_INGRESS_SECRETS=%s\n' "$(jq -r .PROVIDER_SITE_INGRESS_SECRETS <<<"$sites_bag")" > "$OUT/provider-sites.env.new"
    mv "$OUT/provider-sites.env.new" "$OUT/provider-sites.env"
  else
    rm -f "$OUT/provider-sites.env.new" "$OUT/provider-sites.env"
    kx_log "provider-sites.env removed: the sites bag carries no string PROVIDER_SITE_INGRESS_SECRETS"
  fi
else
  rm -f "$OUT/provider-sites.env.new" "$OUT/provider-sites.env"
  kx_log "provider-sites.env removed: no sites bag (absent, deleted, or describe throttled/denied)"
fi
# Edge gate for Caddy: reject any request that did not come through our CDN.
printf 'KX_ORIGIN_SECRET=%s\n' "$(kx_secret_get edge | jq -r .origin_secret)" > "$OUT/edge.env"
printf 'POSTGRES_PASSWORD=%s\n' "$(jq -r .superuser_password <<<"$pg")" > "$OUT/postgres.env"
for product in $KX_DATABASES; do printf '%s_PASSWORD=%s\n' "$(tr a-z A-Z <<<"$product")" "$(jq -r --arg k "${product}_password" '.[$k]' <<<"$pg")" >> "$OUT/postgres.env"; done
