#!/usr/bin/env bash
# Q-794 slice 2 (Q-440 Option 1): config test for the control-plane snapshot route and its TEST-only compose service.
# Run: bash infra/tofu/deploy/scripts/test-control-plane-snapshot-route.sh   (no cloud, no secret, synthetic values only)
#
# Proves against the REAL infra/tofu/deploy/compose/Caddyfile and compose files:
#   Caddyfile (static, always): @control_plane_snapshot is placed after @provider_split_unresolved and before @kernel_owner_route/@platform; the flag
#     expression is default-off; the header_regexp X-Kx-Service ids are byte-identical to @platform's; the method is GET only; the path is the exact
#     snapshot path (no wildcard, no regexp); the handle imports upstream platform-control-plane:4030; no other block mentions the snapshot path.
#     @provider_split, @provider_split_unresolved, @kernel_owner_route and @platform blocks are byte-identical to main (embedded SHA-256 of the
#     extracted matcher+handle; with a base ref that does not yet carry the block, the whole file diff must be one pure insertion).
#   Caddy (Docker + caddy:2-alpine, else UNVERIFIED): caddy validate (split off/on x flag off/on); caddy adapt shows exactly one route matching the
#     snapshot path, upstream platform-control-plane:4030 only, ordered after @provider_split_unresolved and before @kernel_owner_route/@platform,
#     and the adapted config minus that one route equals the base ref's adapted config; a live Caddy container on a private network in front of
#     platform-api/platform-control-plane/platform-provider stubs proves: flag on -> platform-control-plane for GET on the snapshot path (new API
#     service ids), flag off -> platform-api, POST and near-miss paths -> platform-api, unknown service id -> 404, kernel-owner/provider paths unchanged.
#   Compose (docker compose config, else UNVERIFIED; text checks always): the TEST override adds platform-control-plane with the platform image tag
#     (moves with PLATFORM_TAG), container_name kx-test-platform-control-plane, platform.env, PORT=4030, KIORLY_SERVICE_ROLE=control-plane,
#     JOBS_ENABLED=false, PRISMA_MIGRATE_ON_BOOT=false, NODE_ENV=production, TRUSTED_PROXY_HOPS=1, no published ports, no depends_on, healthcheck on
#     /api/v1/health/ready, mem_limit 256m, inline logging; caddy gets KX_CONTROL_PLANE_SNAPSHOT=on on TEST only; base compose and the pilot/prod
#     overrides are unchanged and render without the service and with the flag unset (default off).
# Exit code = number of failed assertions (0 = pass). Docker-dependent blocks print UNVERIFIED when their prerequisite is absent.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; compose="$here/../compose"; repo="$(cd "$here/../../../.." && pwd)"
caddyfile="$compose/Caddyfile"; base_compose="$compose/docker-compose.yml"; test_override="$compose/test/docker-compose.override.yml"
work="$(mktemp -d)"; fails=0; total=0; id="kxcp$$"; net="$id-net"; ORIGIN=synthetic-origin-secret
cleanup() { if command -v docker >/dev/null 2>&1; then docker rm -f $(docker ps -aq --filter "name=^$id-") >/dev/null 2>&1; docker network rm "$net" >/dev/null 2>&1; fi; rm -rf "$work"; }
trap cleanup EXIT
ok() { total=$((total+1)); if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1 (got '$2', wanted '$3')"; fails=$((fails+1)); fi; }
cnt() { grep -cE "$1" "$2" 2>/dev/null || true; }
sha() { if command -v shasum >/dev/null 2>&1; then shasum -a 256 | awk '{print $1}'; elif command -v sha256sum >/dev/null 2>&1; then sha256sum | awk '{print $1}'; else openssl dgst -sha256 | awk '{print $NF}'; fi; }
line_of() { grep -nF "$2" "$1" | head -1 | cut -d: -f1; }

# Protected blocks as they are on main: SHA-256 of the extracted matcher + handle (or line + handle for @platform).
H_PROVIDER_SPLIT=93940d0f0a4be60d742f4fa0a939ac6bace9f3bdf885d5137ba61b65c6ba815e
H_PROVIDER_SPLIT_UNRESOLVED=38db2d44555ac735bee882b06944ebd570dea02ed9abd0ef6088a7fed89d0f00
H_KERNEL_OWNER_ROUTE=00f14e2e3d0b2d306cfa2f7e2b4981213a4bd08ae2fed1adc0ec7e41b9d17144
H_PLATFORM=6d7a69986876d9cbec7c9aef99ad0fe930337bb7e92420b7477fbe9ac132a4e9
block() { awk -v n="$2" '
    state==0 && $0 == "\t@" n " {" { state=1 }
    state==1 { print; if ($0 == "\t}") state=2; next }
    state==2 && $0 == "\thandle @" n " {" { state=3 }
    state==3 { print; if ($0 == "\t}") exit }
  ' "$1"; }
platform_block() { awk 'state==0 && index($0, "\t@platform header_regexp X-Kx-Service ") == 1 { state=1 } state==1 { print; if ($0 == "\t}") exit }' "$1"; }
cp_matcher() { awk 'state==0 && $0 == "\t@control_plane_snapshot {" { state=1 } state==1 { print; if ($0 == "\t}") exit }' "$1"; }
cp_handle() { awk 'state==0 && $0 == "\thandle @control_plane_snapshot {" { state=1 } state==1 { print; if ($0 == "\t}") exit }' "$1"; }

# Base ref: a main-like ref that predates this change (so the diff is the insertion only). origin/main or main; skip when neither exists.
base_ref="${KX_BASE_REF:-}"
if [ -z "$base_ref" ]; then
  for r in origin/main main; do
    if git -C "$repo" rev-parse --verify -q "$r" >/dev/null 2>&1 && ! git -C "$repo" show "$r:infra/tofu/deploy/compose/Caddyfile" 2>/dev/null | grep -q '@control_plane_snapshot'; then base_ref="$r"; break; fi
  done
fi
base_caddy="$work/Caddyfile.base"
if [ -n "$base_ref" ]; then git -C "$repo" show "$base_ref:infra/tofu/deploy/compose/Caddyfile" > "$base_caddy" 2>/dev/null || base_ref=""; fi

echo "== Caddyfile (static)"
ok "flag default is off and appears once (KX_CONTROL_PLANE_SNAPSHOT:off)" "$(cnt 'KX_CONTROL_PLANE_SNAPSHOT:off' "$caddyfile")" 1
ok "exactly one @control_plane_snapshot matcher and one handle" "$(cnt '^\t@control_plane_snapshot \{$' "$caddyfile")/$(cnt '^\thandle @control_plane_snapshot \{$' "$caddyfile")" "1/1"
ln_unres="$(line_of "$caddyfile" $'\t@provider_split_unresolved {')"; ln_cp="$(line_of "$caddyfile" $'\t@control_plane_snapshot {')"
ln_k="$(line_of "$caddyfile" $'\t@kernel_owner_route {')"; ln_p="$(line_of "$caddyfile" $'\t@platform header_regexp')"
order=no
if [ -n "$ln_unres" ] && [ -n "$ln_cp" ] && [ -n "$ln_k" ] && [ -n "$ln_p" ] && [ "$ln_unres" -lt "$ln_cp" ] && [ "$ln_cp" -lt "$ln_k" ] && [ "$ln_k" -lt "$ln_p" ]; then order=yes; fi
ok "order: @provider_split_unresolved < @control_plane_snapshot < @kernel_owner_route < @platform" "$order" yes
cat > "$work/cp-matcher.expected" <<'CADDY'
	@control_plane_snapshot {
		expression `"{$KX_CONTROL_PLANE_SNAPSHOT:off}" == "on"`
		method GET
		path /api/v1/control/v1/flags/snapshot
	}
CADDY
cp_matcher "$caddyfile" | grep -vE '^[[:space:]]+header_regexp X-Kx-Service ' > "$work/cp-matcher.actual" 2>/dev/null || true
ok "matcher block is exactly the default-off flag, method GET and the exact snapshot path" "$(cmp -s "$work/cp-matcher.expected" "$work/cp-matcher.actual" && echo same || echo different)" same
ok "matcher has exactly one header_regexp X-Kx-Service line" "$(cp_matcher "$caddyfile" | cnt '^[[:space:]]+header_regexp X-Kx-Service ' /dev/stdin)" 1
cp_re="$(cp_matcher "$caddyfile" | sed -n 's/^[[:space:]]*header_regexp X-Kx-Service //p')"
plat_re="$(grep -E '^[[:space:]]*@platform header_regexp X-Kx-Service ' "$caddyfile" | sed -n 's/^[[:space:]]*@platform header_regexp X-Kx-Service //p')"
ok "matcher header_regexp X-Kx-Service ids are byte-identical to @platform's" "$cp_re" "$plat_re"
ok "matcher routes exactly the one exact path (no path_regexp, no wildcard, no second path)" "$(cp_matcher "$caddyfile" | cnt 'path_regexp|\*|^[[:space:]]+path ' /dev/stdin)" 1
ok "the snapshot path appears in exactly one line of the whole Caddyfile (no other block names it)" "$(cnt 'control/v1/flags/snapshot' "$caddyfile")" 1
cat > "$work/cp-handle.expected" <<'CADDY'
	handle @control_plane_snapshot {
		import upstream platform-control-plane:4030
	}
CADDY
ok "handle @control_plane_snapshot imports upstream platform-control-plane:4030" "$(cp_handle "$caddyfile" | cmp -s - "$work/cp-handle.expected" && echo same || echo different)" same
ok "platform-control-plane is the upstream of exactly one import upstream line in the whole Caddyfile" "$(cnt '^[[:space:]]*import upstream platform-control-plane:4030$' "$caddyfile")" 1
ok "@provider_split block + handle byte-identical to main" "$(block "$caddyfile" provider_split | sha)" "$H_PROVIDER_SPLIT"
ok "@provider_split_unresolved block + handle byte-identical to main" "$(block "$caddyfile" provider_split_unresolved | sha)" "$H_PROVIDER_SPLIT_UNRESOLVED"
ok "@kernel_owner_route block + handle byte-identical to main" "$(block "$caddyfile" kernel_owner_route | sha)" "$H_KERNEL_OWNER_ROUTE"
ok "@platform line + handle byte-identical to main" "$(platform_block "$caddyfile" | sha)" "$H_PLATFORM"
if [ -n "$base_ref" ]; then
  git -C "$repo" diff --unified=0 "$base_ref" -- infra/tofu/deploy/compose/Caddyfile > "$work/caddy.diff" 2>/dev/null || true
  ok "Caddyfile diff vs $base_ref removes nothing" "$(grep -cE '^-[^-]' "$work/caddy.diff" 2>/dev/null || true)" 0
  ok "Caddyfile diff vs $base_ref is one hunk" "$(grep -cE '^@@' "$work/caddy.diff" 2>/dev/null || true)" 1
  ok "Caddyfile diff vs $base_ref inserts lines only (hunk header has an empty old range)" "$(grep -cE '^@@ -[0-9]+,0 \+[0-9]+,[0-9]+ @@' "$work/caddy.diff" 2>/dev/null || true)" 1
else
  echo "UNVERIFIED: no base ref without @control_plane_snapshot (set KX_BASE_REF); diff-vs-main checks skipped (embedded block hashes still checked)"
fi

echo "== compose files (static)"
ok "base docker-compose.yml does not name platform-control-plane" "$(cnt 'platform-control-plane' "$base_compose")" 0
ok "pilot override does not name platform-control-plane" "$(cnt 'platform-control-plane' "$compose/pilot/docker-compose.override.yml")" 0
ok "prod override does not name platform-control-plane" "$(cnt 'platform-control-plane' "$compose/prod/docker-compose.override.yml")" 0
ok "TEST override defines exactly one platform-control-plane service" "$(cnt '^  platform-control-plane:$' "$test_override")" 1
ok "TEST override sets KX_CONTROL_PLANE_SNAPSHOT on caddy and on no other non-comment line" "$(grep -vE '^[[:space:]]*#' "$test_override" | grep -c 'KX_CONTROL_PLANE_SNAPSHOT' || true)" 1
if [ -n "$base_ref" ]; then
  for f in docker-compose.yml pilot/docker-compose.override.yml prod/docker-compose.override.yml; do
    ok "$f is unchanged vs $base_ref" "$(git -C "$repo" diff --quiet "$base_ref" -- "infra/tofu/deploy/compose/$f" >/dev/null 2>&1 && echo unchanged || echo changed)" unchanged
  done
else
  echo "UNVERIFIED: base ref unavailable; base/pilot/prod unchanged-vs-main checks skipped"
fi

# ---- docker prerequisites (compose CLI needs no daemon; caddy checks need the daemon and the caddy:2-alpine image) ----
have_compose=0; have_caddy=0
if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then have_compose=1; fi
if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1 && docker image inspect caddy:2-alpine >/dev/null 2>&1; then have_caddy=1; fi

echo "== compose render (docker compose config)"
if [ "$have_compose" = 1 ]; then
  render_to() { # outfile env override-rel [platform-tag]
    local out="$1" e="$2" ov="$3" tag="${4:-synthetic-platform-tag}"; local -a args=(-f docker-compose.yml); [ -n "$ov" ] && args+=(-f "$ov")
    ( cd "$compose" && KX_ENV="$e" KX_REGISTRY=registry.local/kx PLATFORM_TAG="$tag" PASSPORT_TAG=p LAB_API_TAG=l PHARMACY_API_TAG=h \
        docker compose "${args[@]}" --profile jobs --profile services config --no-env-resolution --format json > "$out" 2>/dev/null )
  }
  render_to "$work/test.json" test test/docker-compose.override.yml
  render_to "$work/test-rb.json" test test/docker-compose.override.yml rollback-platform-tag
  render_to "$work/base.json" test ""
  render_to "$work/pilot.json" pilot pilot/docker-compose.override.yml
  render_to "$work/prod.json" prod prod/docker-compose.override.yml
  if jq -e . "$work/test.json" >/dev/null 2>&1 && jq -e . "$work/pilot.json" >/dev/null 2>&1 && jq -e . "$work/prod.json" >/dev/null 2>&1 && jq -e . "$work/base.json" >/dev/null 2>&1; then
    jv() { local got; got="$(jq -r "$3" "$2" 2>/dev/null)"; ok "$1" "$got" "$4"; }
    jv "TEST render includes platform-control-plane" "$work/test.json" '.services | has("platform-control-plane")' true
    jv "image is \${KX_REGISTRY}/platform:\${PLATFORM_TAG}" "$work/test.json" '.services["platform-control-plane"].image' "registry.local/kx/platform:synthetic-platform-tag"
    jv "image follows PLATFORM_TAG on a rollback tag, like platform-api" "$work/test-rb.json" '[.services["platform-control-plane"].image, .services["platform-api"].image] | join(" ")' "registry.local/kx/platform:rollback-platform-tag registry.local/kx/platform:rollback-platform-tag"
    jv "container_name is kx-test-platform-control-plane" "$work/test.json" '.services["platform-control-plane"].container_name' "kx-test-platform-control-plane"
    jv "restart is unless-stopped" "$work/test.json" '.services["platform-control-plane"].restart' "unless-stopped"
    jv "env_file is /opt/kx/env/platform.env only" "$work/test.json" '.services["platform-control-plane"].env_file | map(.path) | join(",")' "/opt/kx/env/platform.env"
    jv "NODE_ENV is production" "$work/test.json" '.services["platform-control-plane"].environment.NODE_ENV' "production"
    jv "PORT is 4030" "$work/test.json" '.services["platform-control-plane"].environment.PORT' "4030"
    jv "KIORLY_SERVICE_ROLE is control-plane" "$work/test.json" '.services["platform-control-plane"].environment.KIORLY_SERVICE_ROLE' "control-plane"
    jv "JOBS_ENABLED is false" "$work/test.json" '.services["platform-control-plane"].environment.JOBS_ENABLED' "false"
    jv "PRISMA_MIGRATE_ON_BOOT is false" "$work/test.json" '.services["platform-control-plane"].environment.PRISMA_MIGRATE_ON_BOOT' "false"
    jv "TRUSTED_PROXY_HOPS is 1" "$work/test.json" '.services["platform-control-plane"].environment.TRUSTED_PROXY_HOPS' "1"
    jv "no published host ports" "$work/test.json" '(.services["platform-control-plane"].ports // []) | length' 0
    jv "no depends_on (not on platform-api or platform-provider)" "$work/test.json" '(.services["platform-control-plane"].depends_on // {}) | length' 0
    jv "no compose profile (starts on every TEST release)" "$work/test.json" '(.services["platform-control-plane"].profiles // []) | length' 0
    jv "healthcheck probes http://127.0.0.1:4030/api/v1/health/ready" "$work/test.json" '.services["platform-control-plane"].healthcheck.test | join(" ") | contains("http://127.0.0.1:4030/api/v1/health/ready")' true
    jv "healthcheck timing matches platform-provider's style (30s/5s/90s/3)" "$work/test.json" '[.services["platform-control-plane"].healthcheck.interval, .services["platform-control-plane"].healthcheck.timeout, .services["platform-control-plane"].healthcheck.start_period, (.services["platform-control-plane"].healthcheck.retries | tostring)] | join(",")' "30s,5s,1m30s,3"
    jv "mem_limit is 256m" "$work/test.json" '.services["platform-control-plane"].mem_limit' "268435456"
    jv "logging is inline json-file, 10m x 3" "$work/test.json" '.services["platform-control-plane"].logging | .driver + " " + .options["max-size"] + " " + .options["max-file"]' "json-file 10m 3"
    jv "TEST caddy gets KX_CONTROL_PLANE_SNAPSHOT=on" "$work/test.json" '.services.caddy.environment.KX_CONTROL_PLANE_SNAPSHOT' "on"
    jv "TEST caddy keeps KX_PROVIDER_SPLIT=on" "$work/test.json" '.services.caddy.environment.KX_PROVIDER_SPLIT' "on"
    jv "base compose render has no platform-control-plane" "$work/base.json" '.services | has("platform-control-plane")' false
    jv "base compose render leaves KX_CONTROL_PLANE_SNAPSHOT unset (default off)" "$work/base.json" '.services.caddy.environment.KX_CONTROL_PLANE_SNAPSHOT // "absent"' "absent"
    jv "pilot render has no platform-control-plane" "$work/pilot.json" '.services | has("platform-control-plane")' false
    jv "pilot render leaves KX_CONTROL_PLANE_SNAPSHOT unset (default off)" "$work/pilot.json" '.services.caddy.environment.KX_CONTROL_PLANE_SNAPSHOT // "absent"' "absent"
    jv "prod render has no platform-control-plane" "$work/prod.json" '.services | has("platform-control-plane")' false
    jv "prod render leaves KX_CONTROL_PLANE_SNAPSHOT unset (default off)" "$work/prod.json" '.services.caddy.environment.KX_CONTROL_PLANE_SNAPSHOT // "absent"' "absent"
  else
    echo "FAIL docker compose config produced no JSON for one of test/base/pilot/prod"; fails=$((fails+1))
  fi
else
  echo "UNVERIFIED: docker compose is not available; compose render checks skipped (static compose checks above still ran)"
fi

echo "== Caddy validate/adapt and live routing (docker, caddy:2-alpine)"
if [ "$have_caddy" = 1 ]; then
  val() { docker run --rm -v "$caddyfile:/etc/caddy/Caddyfile:ro" -e KX_ORIGIN_SECRET="$ORIGIN" -e KX_ENV=test -e KX_PROVIDER_SPLIT="$2" -e KX_KERNEL_OWNER_ROUTE=off -e KX_CONTROL_PLANE_SNAPSHOT="$3" caddy:2-alpine caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 && echo valid || echo invalid; }
  for s in off on; do for c in off on; do ok "caddy validate: provider_split=$s control_plane_snapshot=$c" "$(val "$caddyfile" $s $c)" valid; done; done
  adapt() { docker run --rm -v "$1:/etc/caddy/Caddyfile:ro" -e KX_ORIGIN_SECRET="$ORIGIN" -e KX_ENV=test -e KX_PROVIDER_SPLIT=off -e KX_KERNEL_OWNER_ROUTE=off -e KX_CONTROL_PLANE_SNAPSHOT="$2" caddy:2-alpine caddy adapt --config /etc/caddy/Caddyfile --adapter caddyfile 2>/dev/null > "$3"; }
  adapt "$caddyfile" on "$work/adapt-on.json"; adapt "$caddyfile" off "$work/adapt-off.json"
  if jq -e . "$work/adapt-on.json" >/dev/null 2>&1 && jq -e . "$work/adapt-off.json" >/dev/null 2>&1; then
    snap_idx() { jq -r '.apps.http.servers.srv0.routes | to_entries[] | select((.value.match // []) | any(.path? // [] | index("/api/v1/control/v1/flags/snapshot"))) | .key' "$1" | head -1; }
    name_idx() { jq -r --arg n "$2" '.apps.http.servers.srv0.routes | to_entries[] | select((.value.match // []) | any(.header_regexp?["X-Kx-Service"].name == $n)) | .key' "$1" | head -1; }
    ok "adapt (flag on): exactly one route matches the snapshot path" "$(jq -r '[.apps.http.servers.srv0.routes | to_entries[] | select((.value.match // []) | any(.path? // [] | index("/api/v1/control/v1/flags/snapshot")))] | length' "$work/adapt-on.json")" 1
    ok "adapt (flag off): exactly one route matches the snapshot path" "$(jq -r '[.apps.http.servers.srv0.routes | to_entries[] | select((.value.match // []) | any(.path? // [] | index("/api/v1/control/v1/flags/snapshot")))] | length' "$work/adapt-off.json")" 1
    si="$(snap_idx "$work/adapt-on.json")"; sio="$(snap_idx "$work/adapt-off.json")"
    ui="$(name_idx "$work/adapt-on.json" provider_split_unresolved)"; ki="$(name_idx "$work/adapt-on.json" kernel_owner_route)"; pi="$(name_idx "$work/adapt-on.json" platform)"
    ok "adapt: snapshot route upstream is platform-control-plane:4030 only" "$(jq -r --argjson i "${si:-0}" '[.apps.http.servers.srv0.routes[$i].handle[]? | .. | objects | select(has("upstreams")) | .upstreams[].dial] | unique | join(",")' "$work/adapt-on.json")" "platform-control-plane:4030"
    order=no
    if [ -n "$ui" ] && [ -n "$si" ] && [ -n "$ki" ] && [ -n "$pi" ] && [ "$ui" -lt "$si" ] && [ "$si" -lt "$ki" ] && [ "$ki" -lt "$pi" ]; then order=yes; fi
    ok "adapt order: @provider_split_unresolved < @control_plane_snapshot < @kernel_owner_route < @platform" "$order" yes
    ok "adapt: snapshot route method is GET only" "$(jq -r --argjson i "${si:-0}" '.apps.http.servers.srv0.routes[$i].match[] | (.method // []) | join(",")' "$work/adapt-on.json")" "GET"
    ok "adapt: snapshot route path is the exact path only (no wildcard)" "$(jq -r --argjson i "${si:-0}" '.apps.http.servers.srv0.routes[$i].match[] | (.path // []) | join(",")' "$work/adapt-on.json")" "/api/v1/control/v1/flags/snapshot"
    ok "adapt: snapshot route expression is on-on with the flag on" "$(jq -r --argjson i "${si:-0}" '.apps.http.servers.srv0.routes[$i].match[] | .expression.expr // empty' "$work/adapt-on.json")" '"on" == "on"'
    ok "adapt: snapshot route expression is off-on with the flag off (default)" "$(jq -r --argjson i "${sio:-0}" '.apps.http.servers.srv0.routes[$i].match[] | .expression.expr // empty' "$work/adapt-off.json")" '"off" == "on"'
    ok "adapt: snapshot header_regexp pattern equals @platform's" "$(jq -r --argjson i "${si:-0}" '.apps.http.servers.srv0.routes[$i].match[] | .header_regexp["X-Kx-Service"].pattern // empty' "$work/adapt-on.json")" "$(jq -r --argjson i "${pi:-0}" '.apps.http.servers.srv0.routes[$i].match[] | .header_regexp["X-Kx-Service"].pattern // empty' "$work/adapt-on.json")"
    if [ -s "$base_caddy" ]; then
      adapt "$base_caddy" on "$work/adapt-base.json"
      norm() { jq -S '.apps.http.servers.srv0.routes |= (map(del(.group)) | map(select(((.match // []) | any(.path? // [] | index("/api/v1/control/v1/flags/snapshot"))) | not)))' "$1" > "$2"; }
      norm "$work/adapt-on.json" "$work/adapt-on-minus.json"; norm "$work/adapt-base.json" "$work/adapt-base-norm.json"
      ok "adapt: config minus the one snapshot route equals $base_ref's adapted config (no other route changed)" "$(cmp -s "$work/adapt-on-minus.json" "$work/adapt-base-norm.json" && echo same || echo different)" same
    else
      echo "UNVERIFIED: base ref Caddyfile unavailable; adapted-config-minus-insertion comparison skipped"
    fi
  else
    echo "FAIL caddy adapt produced no JSON"; fails=$((fails+1))
  fi

  # Live routing: the real Caddyfile in front of stubs that answer their own name, on a private network. Split on so the provider routes stay exercised.
  docker network create "$net" >/dev/null
  stub() { docker run -d --name "$id-stub-$1" --network "$net" --network-alias "$1" caddy:2-alpine caddy respond --listen ":$2" --body "$1" >/dev/null; }
  stub platform-api 4000; stub platform-control-plane 4030; stub platform-provider 4020
  for c in off on; do
    docker run -d --name "$id-c-$c" --network "$net" -p "127.0.0.1::80" -v "$caddyfile:/etc/caddy/Caddyfile:ro" -e KX_ORIGIN_SECRET="$ORIGIN" -e KX_ENV=test -e KX_PROVIDER_SPLIT=on -e KX_KERNEL_OWNER_ROUTE=off -e KX_CONTROL_PLANE_SNAPSHOT="$c" caddy:2-alpine >/dev/null || { echo "FAIL could not start the caddy container ($c)"; fails=$((fails+1)); }
    printf '%s %s\n' "$c" "$(docker port "$id-c-$c" 80/tcp 2>/dev/null | head -1 | sed 's/.*://')" >> "$work/ports"
  done
  while read -r _c p; do for _i in $(seq 1 60); do [ "$(curl -s -o /dev/null -w '%{http_code}' --max-time 2 "http://127.0.0.1:$p/__health")" = 200 ] && break; sleep 0.5; done; done < "$work/ports"
  body() { curl -s --max-time 5 "$@"; }
  SNAP=/api/v1/control/v1/flags/snapshot; Q='?product=kiorly-clinic'
  while read -r c p; do
    [ -n "$p" ] || continue
    base="http://127.0.0.1:$p"
    want=platform-api; [ "$c" = on ] && want=platform-control-plane
    api=(-H "X-Origin-Secret: $ORIGIN" -H "X-Kx-Service: kiorly.api")
    ok "flag=$c: GET snapshot (kiorly.api) -> $want" "$(body "$base$SNAP" "${api[@]}")" "$want"
    ok "flag=$c: GET snapshot?product=... (kiorly.api) -> $want" "$(body "$base$SNAP$Q" "${api[@]}")" "$want"
    for sid in kiorly.marketing kiorly.admin; do ok "flag=$c: GET snapshot ($sid, same ids as @platform) -> $want" "$(body "$base$SNAP" -H "X-Origin-Secret: $ORIGIN" -H "X-Kx-Service: $sid")" "$want"; done
    ok "flag=$c: POST snapshot -> platform-api (method GET only)" "$(body -X POST "$base$SNAP" "${api[@]}")" platform-api
    ok "flag=$c: PUT snapshot -> platform-api (method GET only)" "$(body -X PUT "$base$SNAP" "${api[@]}")" platform-api
    ok "flag=$c: near-miss sub-path /snapshot/extra -> platform-api (exact path)" "$(body "$base$SNAP/extra" "${api[@]}")" platform-api
    ok "flag=$c: near-miss /snapshotx -> platform-api (exact path)" "$(body "$base${SNAP}x" "${api[@]}")" platform-api
    ok "flag=$c: other control path /api/v1/control/v1/flags -> platform-api (no wildcard)" "$(body "$base/api/v1/control/v1/flags" "${api[@]}")" platform-api
    ok "flag=$c: unknown service id on the snapshot path -> not found (never the control-plane stub)" "$(body "$base$SNAP" -H "X-Origin-Secret: $ORIGIN" -H "X-Kx-Service: kiorly.nothing")" "not found"
    ok "flag=$c: no origin secret is refused on the snapshot path" "$(body "$base$SNAP" -H "X-Kx-Service: kiorly.api")" forbidden
    ok "flag=$c: kernel-owner path /api/v1/admin/policy stays on platform-api" "$(body "$base/api/v1/admin/policy" "${api[@]}")" platform-api
    ok "flag=$c: provider path /api/v1/search stays on platform-provider (split on)" "$(body "$base/api/v1/search" "${api[@]}")" platform-provider
    ok "flag=$c: both-zone path /api/v1/bookings stays on platform-provider (split on)" "$(body "$base/api/v1/bookings" "${api[@]}")" platform-provider
  done < "$work/ports"
else
  echo "UNVERIFIED: docker daemon or the caddy:2-alpine image is unavailable; caddy validate/adapt and live routing checks skipped (static checks above still ran)"
fi

echo "assertions: $total, failures: $fails"
[ "$fails" = 0 ] && echo "PASS control-plane-snapshot-route" || echo "FAIL control-plane-snapshot-route ($fails)"
exit $fails
