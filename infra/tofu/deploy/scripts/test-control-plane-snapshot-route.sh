#!/usr/bin/env bash
# Q-794 slice 2 (Q-440 Option 1): config test for the control-plane snapshot route and its TEST-only compose service.
# Run: bash infra/tofu/deploy/scripts/test-control-plane-snapshot-route.sh   (no cloud, no secret, synthetic values only)
#
# Proves against the REAL infra/tofu/deploy/compose/Caddyfile and compose files:
#   Caddyfile (static, always): @control_plane_snapshot is nested inside the existing handle @platform (same block as the platform-api upstream),
#     placed after @provider_split_unresolved/@kernel_owner_route/@platform matcher and ahead of the platform-api upstream, so the service-id scoping is
#     exactly @platform's header_regexp and NO duplicate legacy-id list is added (the workspace naming ceiling is unchanged; the dedicated top-level
#     matcher from the design draft tripped the naming gate by 3 legacy-name hits). The flag expression is default-off; the method is GET only; the path
#     is the exact snapshot path (no wildcard, no regexp); the nested handle forwards to platform-control-plane:4030 with the same viewer-address
#     handling as the (upstream) snippet (inlined under a distinct matcher name: a second @viewer in the same block would be refused by caddy); no other
#     block mentions the snapshot path. @provider_split, @provider_split_unresolved and @kernel_owner_route block+handle and the @platform matcher line
#     are byte-identical to main (embedded SHA-256); with a base ref that predates the block, the whole file diff must be one pure insertion of 26 lines
#     inside handle @platform, adding no legacy service-id token.
#   Caddy (Docker + caddy:2-alpine, else UNVERIFIED): caddy validate (split off/on x flag off/on); caddy adapt shows exactly one snapshot route in the
#     adapted config, nested under the @platform route ahead of its platform-api upstream routes, upstream platform-control-plane:4030 only, no own
#     header matcher, and the adapted config minus that one nested route equals the base ref's adapted config (no other route changed); a live Caddy
#     container on a private network in front of platform-api/platform-control-plane/platform-provider stubs proves: flag on -> platform-control-plane
#     for GET on the snapshot path with the @platform service ids (kiorly.api, kiorly.marketing, kiorly.admin), flag off -> platform-api, POST and
#     near-miss paths -> platform-api, unknown service id -> 404, kernel-owner/provider paths unchanged.
#   Compose (docker compose config, else UNVERIFIED; text checks always): the TEST override adds platform-control-plane with the platform image tag
#     (moves with PLATFORM_TAG), container_name kx-test-platform-control-plane, platform.env, PORT=4030, KIORLY_SERVICE_ROLE=control-plane,
#     JOBS_ENABLED=false, PRISMA_MIGRATE_ON_BOOT=false, NODE_ENV=production, TRUSTED_PROXY_HOPS=1, CMS_DAM_CLAMD_HOST=clamd, CMS_DAM_CLAMD_PORT=3310
#     (shared TEST clamd, no local clamd in the 256m container), no published ports, no depends_on, healthcheck on
#     /api/v1/health/live, mem_limit 256m, inline logging; caddy gets KX_CONTROL_PLANE_SNAPSHOT=on on TEST only; base compose and the pilot/prod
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

# Protected blocks as they are on main: SHA-256 of the extracted matcher + handle (or the @platform matcher line).
H_PROVIDER_SPLIT=93940d0f0a4be60d742f4fa0a939ac6bace9f3bdf885d5137ba61b65c6ba815e
H_PROVIDER_SPLIT_UNRESOLVED=38db2d44555ac735bee882b06944ebd570dea02ed9abd0ef6088a7fed89d0f00
H_KERNEL_OWNER_ROUTE=00f14e2e3d0b2d306cfa2f7e2b4981213a4bd08ae2fed1adc0ec7e41b9d17144
H_PLATFORM_MATCHER=a2f39e143ac0ff5ff97c6d4faa9be412ed63fe4d2b868d6d8e4bbc586ea46569
block() { awk -v n="$2" '
    state==0 && $0 == "\t@" n " {" { state=1 }
    state==1 { print; if ($0 == "\t}") state=2; next }
    state==2 && $0 == "\thandle @" n " {" { state=3 }
    state==3 { print; if ($0 == "\t}") exit }
  ' "$1"; }
cp_matcher() { awk 'state==0 && $0 == "\t\t@control_plane_snapshot {" { state=1 } state==1 { print; if ($0 == "\t\t}") exit }' "$1"; }
cp_handle() { awk 'state==0 && $0 == "\t\thandle @control_plane_snapshot {" { state=1 } state==1 { print; if ($0 == "\t\t}") exit }' "$1"; }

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
ok "exactly one @control_plane_snapshot matcher and one handle, both nested one level inside handle @platform" "$(cnt '^\t\t@control_plane_snapshot \{$' "$caddyfile")/$(cnt '^\t\thandle @control_plane_snapshot \{$' "$caddyfile")" "1/1"
ok "no top-level @control_plane_snapshot matcher or handle (the nested placement is the only one)" "$(cnt '^\t@control_plane_snapshot|^\thandle @control_plane_snapshot' "$caddyfile")" 0
ln_unres="$(line_of "$caddyfile" $'\t@provider_split_unresolved {')"; ln_k="$(line_of "$caddyfile" $'\t@kernel_owner_route {')"
ln_p="$(line_of "$caddyfile" $'\t@platform header_regexp')"; ln_hp="$(line_of "$caddyfile" $'\thandle @platform {')"
ln_cp="$(line_of "$caddyfile" $'\t\t@control_plane_snapshot {')"; ln_cph="$(line_of "$caddyfile" $'\t\thandle @control_plane_snapshot {')"
ln_cpend="$(awk -v s="$ln_cph" 'NR>s && $0 == "\t\t}" {print NR; exit}' "$caddyfile")"
ln_pend="$(awk -v s="$ln_hp" 'NR>s && $0 == "\t}" {print NR; exit}' "$caddyfile")"
ln_api="$(awk -v s="$ln_hp" 'NR>s && $0 == "\t\timport upstream platform-api:4000" {print NR; exit}' "$caddyfile")"
order=no
if [ -n "$ln_unres" ] && [ -n "$ln_k" ] && [ -n "$ln_p" ] && [ -n "$ln_hp" ] && [ -n "$ln_cp" ] && [ -n "$ln_cph" ] && [ -n "$ln_api" ] && [ -n "$ln_cpend" ] && [ -n "$ln_pend" ] \
   && [ "$ln_unres" -lt "$ln_k" ] && [ "$ln_k" -lt "$ln_p" ] && [ "$ln_p" -lt "$ln_hp" ] && [ "$ln_hp" -lt "$ln_cp" ] && [ "$ln_cp" -lt "$ln_cph" ] && [ "$ln_cph" -lt "$ln_cpend" ] && [ "$ln_cpend" -lt "$ln_api" ] && [ "$ln_api" -lt "$ln_pend" ]; then order=yes; fi
ok "placement: @provider_split_unresolved < @kernel_owner_route < @platform matcher < handle @platform < snapshot matcher/handle < platform-api upstream" "$order" yes
cat > "$work/cp-matcher.expected" <<'CADDY'
		@control_plane_snapshot {
			expression `"{$KX_CONTROL_PLANE_SNAPSHOT:off}" == "on"`
			method GET
			path /api/v1/control/v1/flags/snapshot
		}
CADDY
cp_matcher "$caddyfile" > "$work/cp-matcher.actual"
ok "matcher block is exactly the default-off flag, method GET and the exact snapshot path" "$(cmp -s "$work/cp-matcher.expected" "$work/cp-matcher.actual" && echo same || echo different)" same
ok "matcher has no header_regexp of its own (scoped by handle @platform; no duplicated legacy id list)" "$(cnt 'header_regexp' "$work/cp-matcher.actual")" 0
ok "matcher routes exactly the one exact path (no path_regexp, no wildcard, no second path)" "$(cp_matcher "$caddyfile" | cnt 'path_regexp|\*|^[[:space:]]+path ' /dev/stdin)" 1
ok "the snapshot path appears in exactly one line of the whole Caddyfile (no other block names it)" "$(cnt 'control/v1/flags/snapshot' "$caddyfile")" 1
cat > "$work/cp-handle.expected" <<'CADDY'
		handle @control_plane_snapshot {
			# Same viewer-address handling as the (upstream) snippet (exactly the last X-Forwarded-For entry, else the peer), inlined under a
			# distinct matcher name because this handle sits in the same block as the platform-api upstream import below (a second @viewer
			# definition would be refused by caddy). Upstream and headers are otherwise identical to every other origin route.
			@cp_viewer header_regexp viewer X-Forwarded-For (?:^|[,\s])([0-9A-Fa-f.:]+)\s*$
			reverse_proxy @cp_viewer platform-control-plane:4030 {
				header_up X-Forwarded-For {re.viewer.1}
				header_up X-Forwarded-Proto https
			}
			reverse_proxy platform-control-plane:4030 {
				header_up X-Forwarded-Proto https
			}
		}
CADDY
cp_handle "$caddyfile" > "$work/cp-handle.actual"
ok "handle @control_plane_snapshot is the exact nested handle: viewer-address handling like (upstream), upstream platform-control-plane:4030 only" "$(cmp -s "$work/cp-handle.expected" "$work/cp-handle.actual" && echo same || echo different)" same
ok "platform-control-plane appears in three lines of the whole Caddyfile: one comment + the two reverse_proxy lines of the nested snapshot handle" "$(cnt 'platform-control-plane' "$caddyfile")" 3
ok "the nested snapshot handle names platform-control-plane on its two reverse_proxy lines only" "$(cp_handle "$caddyfile" | cnt 'platform-control-plane' /dev/stdin)" 2
ok "@provider_split block + handle byte-identical to main" "$(block "$caddyfile" provider_split | sha)" "$H_PROVIDER_SPLIT"
ok "@provider_split_unresolved block + handle byte-identical to main" "$(block "$caddyfile" provider_split_unresolved | sha)" "$H_PROVIDER_SPLIT_UNRESOLVED"
ok "@kernel_owner_route block + handle byte-identical to main" "$(block "$caddyfile" kernel_owner_route | sha)" "$H_KERNEL_OWNER_ROUTE"
ok "@platform matcher line byte-identical to main (header ids unchanged)" "$(grep -E '^\t@platform header_regexp X-Kx-Service ' "$caddyfile" | sha)" "$H_PLATFORM_MATCHER"
ok "@platform handle keeps its platform-api upstream import after the nested snapshot handle" "$([ -n "$ln_api" ] && [ "$ln_cpend" -lt "$ln_api" ] && [ "$ln_api" -lt "$ln_pend" ] && echo yes || echo no)" yes
if [ -n "$base_ref" ]; then
  git -C "$repo" diff --unified=0 "$base_ref" -- infra/tofu/deploy/compose/Caddyfile > "$work/caddy.diff" 2>/dev/null || true
  ok "Caddyfile diff vs $base_ref removes nothing" "$(grep -cE '^-[^-]' "$work/caddy.diff" 2>/dev/null || true)" 0
  ok "Caddyfile diff vs $base_ref is one hunk" "$(grep -cE '^@@' "$work/caddy.diff" 2>/dev/null || true)" 1
  ok "Caddyfile diff vs $base_ref inserts lines only (hunk header has an empty old range)" "$(grep -cE '^@@ -[0-9]+,0 \+[0-9]+,[0-9]+ @@' "$work/caddy.diff" 2>/dev/null || true)" 1
  ok "Caddyfile diff vs $base_ref adds 26 lines (all inside handle @platform)" "$(grep -cE '^\+[^+]' "$work/caddy.diff" 2>/dev/null || true)" 26
  ok "Caddyfile diff vs $base_ref adds no header_regexp X-Kx-Service line (no duplicate id list; naming ceiling unchanged)" "$(grep -cE '^\+.*header_regexp X-Kx-Service' "$work/caddy.diff" 2>/dev/null || true)" 0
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
    jv "CMS_DAM_CLAMD_HOST is clamd (shared TEST clamd; no local clamd in the 256m container)" "$work/test.json" '.services["platform-control-plane"].environment.CMS_DAM_CLAMD_HOST' "clamd"
    jv "CMS_DAM_CLAMD_PORT is 3310" "$work/test.json" '.services["platform-control-plane"].environment.CMS_DAM_CLAMD_PORT' "3310"
    jv "no published host ports" "$work/test.json" '(.services["platform-control-plane"].ports // []) | length' 0
    jv "no depends_on (not on platform-api or platform-provider)" "$work/test.json" '(.services["platform-control-plane"].depends_on // {}) | length' 0
    jv "no compose profile (starts on every TEST release)" "$work/test.json" '(.services["platform-control-plane"].profiles // []) | length' 0
    jv "healthcheck probes http://127.0.0.1:4030/api/v1/health/live" "$work/test.json" '.services["platform-control-plane"].healthcheck.test | join(" ") | contains("http://127.0.0.1:4030/api/v1/health/live")' true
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
    snap_count() { jq -r '[.. | objects | select((.match? // []) | any(.path? // [] | index("/api/v1/control/v1/flags/snapshot")))] | length' "$1"; }
    name_idx() { jq -r --arg n "$2" '.apps.http.servers.srv0.routes | to_entries[] | select((.value.match // []) | any(.header_regexp?["X-Kx-Service"].name == $n)) | .key' "$1" | head -1; }
    snap_obj() { jq -c --argjson p "${pi:-0}" '.apps.http.servers.srv0.routes[$p].handle[]? | select(.handler=="subroute") | .routes[] | select((.match // []) | any(.path? // [] | index("/api/v1/control/v1/flags/snapshot")))' "$1"; }
    sub_routes() { jq -r --argjson p "${pi:-0}" '.apps.http.servers.srv0.routes[$p].handle[]? | select(.handler=="subroute") | .routes | to_entries[] | "\(.key) \(([.value.handle[]? | .. | objects | select(has("upstreams")) | .upstreams[].dial] | unique | join(",")))"' "$1"; }
    pi="$(name_idx "$work/adapt-on.json" platform)"; ui="$(name_idx "$work/adapt-on.json" provider_split_unresolved)"; ki="$(name_idx "$work/adapt-on.json" kernel_owner_route)"
    ok "adapt (flag on): exactly one snapshot route in the adapted config (nested under @platform)" "$(snap_count "$work/adapt-on.json")" 1
    ok "adapt (flag off): the snapshot route exists once (expression off==on)" "$(snap_count "$work/adapt-off.json")" 1
    ok "adapt: top-level order @provider_split_unresolved < @kernel_owner_route < @platform" "$([ -n "$ui" ] && [ -n "$ki" ] && [ -n "$pi" ] && [ "$ui" -lt "$ki" ] && [ "$ki" -lt "$pi" ] && echo yes || echo no)" yes
    ok "adapt: snapshot route is not a top-level route (nested inside the @platform route)" "$([ "$(jq -r '.apps.http.servers.srv0.routes | to_entries[] | select((.value.match // []) | any(.path? // [] | index("/api/v1/control/v1/flags/snapshot"))) | .key' "$work/adapt-on.json" | wc -l | tr -d ' ')" = 0 ] && echo yes || echo no)" yes
    snap_obj "$work/adapt-on.json" > "$work/snap-on.json"; snap_obj "$work/adapt-off.json" > "$work/snap-off.json"
    ok "adapt: snapshot route upstream is platform-control-plane:4030 only" "$(jq -r '[.handle[]? | .. | objects | select(has("upstreams")) | .upstreams[].dial] | unique | join(",")' "$work/snap-on.json")" "platform-control-plane:4030"
    ok "adapt: snapshot route method is GET only" "$(jq -r '.match[] | (.method // []) | join(",")' "$work/snap-on.json")" "GET"
    ok "adapt: snapshot route path is the exact path only (no wildcard)" "$(jq -r '.match[] | (.path // []) | join(",")' "$work/snap-on.json")" "/api/v1/control/v1/flags/snapshot"
    ok "adapt: snapshot route expression is on-on with the flag on" "$(jq -r '.match[] | .expression.expr // empty' "$work/snap-on.json")" '"on" == "on"'
    ok "adapt: snapshot route expression is off-on with the flag off (default)" "$(jq -r '.match[] | .expression.expr // empty' "$work/snap-off.json")" '"off" == "on"'
    ok "adapt: snapshot route adds no header matcher (scoping inherited from the @platform route)" "$(jq -r '[.match[] | keys[] | select(. == "header_regexp")] | length' "$work/snap-on.json")" 0
    ok "adapt: @platform route carries the X-Kx-Service header matcher with its ids" "$(jq -r --argjson p "${pi:-0}" '.apps.http.servers.srv0.routes[$p].match[] | .header_regexp["X-Kx-Service"].pattern // empty' "$work/adapt-on.json")" "$(grep -E '^\t@platform header_regexp X-Kx-Service ' "$caddyfile" | sed -n 's/^.*X-Kx-Service //p')"
    ok "adapt: inside @platform the snapshot route (index 0) precedes the platform-api upstream routes (1, 2)" "$(sub_routes "$work/adapt-on.json" | tr '\n' ';')" "0 platform-control-plane:4030;1 platform-api:4000;2 platform-api:4000;"
    if [ -s "$base_caddy" ]; then
      adapt "$base_caddy" on "$work/adapt-base.json"
      norm() { jq -S '.apps.http.servers.srv0.routes |= (map(del(.group)) | map(if ((.match // []) | any(.header_regexp?["X-Kx-Service"].name == "platform")) then (.handle[]? | select(.handler=="subroute") | .routes) |= map(select(((.match // []) | any(.path? // [] | index("/api/v1/control/v1/flags/snapshot"))) | not)) else . end))' "$1" > "$2"; }
      norm "$work/adapt-on.json" "$work/adapt-on-minus.json"; norm "$work/adapt-base.json" "$work/adapt-base-norm.json"
      ok "adapt: config minus the one nested snapshot route equals $base_ref's adapted config (no other route changed)" "$(cmp -s "$work/adapt-on-minus.json" "$work/adapt-base-norm.json" && echo same || echo different)" same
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
