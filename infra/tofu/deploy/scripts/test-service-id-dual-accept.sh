#!/usr/bin/env bash
# Offline proof for step 1 of infra/tofu/deploy/docs/SERVICE_ID_DUAL_ACCEPT_DESIGN.md: the X-Kx-Service matchers accept both the legacy and the new
# service ids and reject everything else. Needs Docker + the caddy:2-alpine image. No cloud, no real secret, synthetic data only.
#
# Two targets are probed with the SAME probe set:
#   synthetic  three tiny Caddyfiles (dual = step 1 state, oldonly = before step 1, newonly = step 4 state) generated here (matcher shape, in isolation)
#   real       the SHIPPED infra/tofu/deploy/compose/Caddyfile (override: CADDYFILE=path), run with stub upstreams on a private docker network, once with
#              KX_PROVIDER_SPLIT=off and once with =on; the handler that fired is read from the stub's body (platform-api / passport / provider)
# The legacy ids are NOT written in this file (the naming gate counts every legacy token in tracked code); the caller passes them:
#   OLD_API=<id> OLD_MARKETPLACE=<id> OLD_ADMIN=<id> OLD_WEBHOOKS=<id> OLD_PASSPORT=<id> bash infra/tofu/deploy/scripts/test-service-id-dual-accept.sh
# New ids default to the decided values (D1, D2); override with NEW_API, NEW_MARKETPLACE, NEW_ADMIN, NEW_WEBHOOKS, NEW_PASSPORT.
# MUTATION=M3|M5|M7|M8|M9|M10|M11|M12|M14|M15 applies one deliberate defect to the dual synthetic file AND to a copy of the real file; the run must then FAIL (proof the
# probes can fail). M3 webhooks accepts a whitespace tail, M5 platform accepts a whitespace tail, M7 webhooks without `$`, M8 webhooks without `^`,
# M9 passport without `^`, M10 passport without `$`, M11 provider-split matchers without `$`, M12 passport also takes the five downstream ids, M14 platform also takes them, M15 platform takes any kiorly.<word>.
# Exit code = number of failed assertions (2 = Docker unavailable, UNVERIFIED; 64 = bad input).
set -uo pipefail
: "${OLD_API:?set OLD_API}" "${OLD_MARKETPLACE:?set OLD_MARKETPLACE}" "${OLD_ADMIN:?set OLD_ADMIN}" "${OLD_WEBHOOKS:?set OLD_WEBHOOKS}" "${OLD_PASSPORT:?set OLD_PASSPORT}"
NEW_API="${NEW_API:-kiorly.api}"; NEW_MARKETPLACE="${NEW_MARKETPLACE:-kiorly.marketing}"; NEW_ADMIN="${NEW_ADMIN:-kiorly.admin}"
NEW_WEBHOOKS="${NEW_WEBHOOKS:-kiorly.webhooks}"; NEW_PASSPORT="${NEW_PASSPORT:-kiorly.passport}"
MUTATION="${MUTATION:-}"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CADDYFILE="${CADDYFILE:-$here/../compose/Caddyfile}"
[ -f "$CADDYFILE" ] || { echo "no Caddyfile at $CADDYFILE"; exit 64; }
IMG=caddy:2-alpine; id="kxdual$$"; work="$(mktemp -d)"; fails=0; total=0; SECRET="synthetic-test-origin-secret"
cleanup() { docker rm -f $(docker ps -aq --filter "name=^$id-") >/dev/null 2>&1; docker network rm "$id-net" >/dev/null 2>&1; rm -rf "$work"; }
trap cleanup EXIT
ok() { total=$((total+1)); if [ "$2" = "$3" ]; then [ -n "${VERBOSE:-}" ] && echo "ok   $1"; else echo "FAIL $1 (got '$2', wanted '$3')"; fails=$((fails+1)); fi; }
command -v docker >/dev/null && docker info >/dev/null 2>&1 || { echo "UNVERIFIED: docker is not available"; exit 2; }

# ---- synthetic Caddyfiles: the same matcher text as the real file (header_regexp everywhere, anchored, escaped dots), distinct handler bodies
rxf() { printf '%s\n' "$@" | sed 's/\./\\./g' | paste -sd'|' -; }
build() { # name, api-ids, marketplace ids, admin ids, webhooks ids, passport ids (space lists)
  local f="$work/Caddyfile.$1" rx rw rp
  rx="$(rxf $2 $3 $4)"; rw="$(rxf $5)"; rp="$(rxf $6)"
  cat > "$f" <<CADDY
{
	auto_https off
}
:80 {
	@platform header_regexp X-Kx-Service ^($rx)\$
	handle @platform {
		respond "platform"
	}
	@webhooks header_regexp X-Kx-Service ^($rw)\$
	handle @webhooks {
		respond "webhooks"
	}
	@passport header_regexp X-Kx-Service ^($rp)\$
	handle @passport {
		respond "passport"
	}
	handle {
		respond "not found" 404
	}
}
CADDY
}
build dual     "$OLD_API $NEW_API" "$OLD_MARKETPLACE $NEW_MARKETPLACE" "$OLD_ADMIN $NEW_ADMIN" "$OLD_WEBHOOKS $NEW_WEBHOOKS" "$OLD_PASSPORT $NEW_PASSPORT"
build oldonly  "$OLD_API" "$OLD_MARKETPLACE" "$OLD_ADMIN" "$OLD_WEBHOOKS" "$OLD_PASSPORT"
build newonly  "$NEW_API" "$NEW_MARKETPLACE" "$NEW_ADMIN" "$NEW_WEBHOOKS" "$NEW_PASSPORT"
cp "$CADDYFILE" "$work/Caddyfile.real"

# ---- optional deliberate defect (must turn the run red); perl edits only the line that starts with the named matcher
mutate() { # file
  local f="$1"
  case "$MUTATION" in
    "") ;;
    M3)  perl -pi -e 's/\)\$\s*$/)(\\s.*)?\$\n/ if /^\s*\@webhooks /' "$f" ;;
    M5)  perl -pi -e 's/\)\$\s*$/)(\\s.*)?\$\n/ if /^\s*\@platform /' "$f" ;;
    M7)  perl -pi -e 's/\)\$\s*$/)\n/ if /^\s*\@webhooks /' "$f" ;;
    M8)  perl -pi -e 's/X-Kx-Service \^\(/X-Kx-Service (/ if /^\s*\@webhooks /' "$f" ;;
    M9)  perl -pi -e 's/X-Kx-Service \^\(/X-Kx-Service (/ if /^\s*\@passport /' "$f" ;;
    M10) perl -pi -e 's/\)\$\s*$/)\n/ if /^\s*\@passport /' "$f" ;;
    M11) perl -pi -e 's/\)\$\s*$/)\n/ if /^\s*header_regexp X-Kx-Service /' "$f" ;;
    M12) perl -pi -e 's/\)\$\s*$/|kiorly\\.sites|kiorly\\.pharmacies|kiorly\\.labs|kiorly\\.radiology|kiorly\\.dental)\$\n/ if /^\s*\@passport /' "$f" ;;
    M14) perl -pi -e 's/\)\$\s*$/|kiorly\\.sites|kiorly\\.pharmacies|kiorly\\.labs|kiorly\\.radiology|kiorly\\.dental)\$\n/ if /^\s*\@platform /' "$f" ;;
    M15) perl -pi -e 's/\)\$\s*$/|kiorly\\.[a-z]+)\$\n/ if /^\s*\@platform /' "$f" ;;
    *) echo "unknown MUTATION $MUTATION"; exit 64 ;;
  esac
}
if [ -n "$MUTATION" ]; then
  mutate "$work/Caddyfile.dual"; mutate "$work/Caddyfile.real"
  cmp -s "$work/Caddyfile.real" "$CADDYFILE" && { echo "MUTATION $MUTATION changed nothing in the real file (bad mutation)"; exit 64; }
  echo "MUTATION $MUTATION applied"
fi

for v in dual oldonly newonly real; do
  ok "caddy validate: $v" "$(docker run --rm -e KX_ORIGIN_SECRET=$SECRET -v "$work/Caddyfile.$v:/etc/caddy/Caddyfile:ro" $IMG caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 && echo valid || echo invalid)" valid
done

# ---- containers. Real file runs on a private network next to one stub that answers as platform-api:4000, passport:4400, platform-provider:4020
docker network create "$id-net" >/dev/null
cat > "$work/Caddyfile.stub" <<'CADDY'
{
	auto_https off
	admin off
}
:4000 {
	respond "platform-api"
}
:4400 {
	respond "passport"
}
:4020 {
	respond "provider"
}
:3100 {
	respond "pharmacy"
}
:3200 {
	respond "lab"
}
:4320 {
	respond "sites"
}
CADDY
for pair in radiology-web:radiology dental-web:dental; do
  printf '{\n\tauto_https off\n\tadmin off\n}\n:8080 {\n\trespond "%s"\n}\n' "${pair##*:}" > "$work/Caddyfile.${pair##*:}"
  docker run -d --name "$id-stub-${pair##*:}" --network "$id-net" --network-alias "${pair%%:*}" -v "$work/Caddyfile.${pair##*:}:/etc/caddy/Caddyfile:ro" $IMG >/dev/null
done
docker run -d --name "$id-stub" --network "$id-net" --network-alias platform-api --network-alias passport --network-alias platform-provider \
  --network-alias pharmacy-api --network-alias lab-api --network-alias platform-sites \
  -v "$work/Caddyfile.stub:/etc/caddy/Caddyfile:ro" $IMG >/dev/null
for v in dual oldonly newonly; do docker run -d --name "$id-$v" -p 127.0.0.1::80 -v "$work/Caddyfile.$v:/etc/caddy/Caddyfile:ro" $IMG >/dev/null; done
for s in off on; do
  docker run -d --name "$id-real$s" --network "$id-net" -p 127.0.0.1::80 -e KX_ORIGIN_SECRET=$SECRET -e KX_PROVIDER_SPLIT=$s -e KX_SITES_ROUTE=$s -e KX_ENV=test \
    -v "$work/Caddyfile.real:/etc/caddy/Caddyfile:ro" $IMG >/dev/null
done
sleep 4
port() { docker port "$id-$1" 80/tcp | head -1 | sed 's/.*://'; }

# probe <target> <header value or ""> <path>  -> response body (real targets also send the synthetic origin secret)
probe() {
  local t="$1" val="$2" path="$3" args=(-H "Accept: */*")
  [ -n "$val" ] && args+=(-H "X-Kx-Service: $val")
  case "$t" in real*) args+=(-H "X-Origin-Secret: $SECRET") ;; esac
  curl -s --max-time 5 "${args[@]}" "http://127.0.0.1:$(port "$t")$path"
}
# per-target handler vocabulary: body of the platform / webhooks-path / passport handler, and the path each kind of id is probed on
setup() { # target
  case "$1" in
    real*) B_PLAT=platform-api; B_WH=platform-api; B_PP=passport; PATH_PLAT=/api/v1/other; PATH_WH=/api/v1/webhooks/x; PATH_PP=/ ;;
    *)     B_PLAT=platform;     B_WH=webhooks;     B_PP=passport; PATH_PLAT=/;             PATH_WH=/;                PATH_PP=/ ;;
  esac
}
# accept <target> <label> : every id of a class lands on its own handler
acc() { # target class(plat|wh|pp) id label
  local want path
  case "$2" in plat) want=$B_PLAT; path=$PATH_PLAT ;; wh) want=$B_WH; path=$PATH_WH ;; pp) want=$B_PP; path=$PATH_PP ;; esac
  ok "$1: $4" "$(probe "$1" "$3" "$path")" "$want"
}
# every id of a class must be rejected (catch-all body) under every malformed spelling; $2 = id, $3 = other-class id for two-id values
rej_all() { # target class id otherid label
  local t="$1" cls="$2" i="$3" o="$4" lbl="$5" path
  case "$cls" in plat) path=$PATH_PLAT ;; wh) path=$PATH_WH ;; pp) path=$PATH_PP ;; esac
  local up us an
  up="$(printf '%s' "$i" | tr 'a-z' 'A-Z')"; us="$(printf '%s' "$i" | tr '.' '_')"; an="$(printf '%s' "$i" | tr '.' 'X')"
  ok "$t: $lbl suffix rejected" "$(probe "$t" "${i}x" "$path")" "not found"
  ok "$t: $lbl prefix rejected" "$(probe "$t" "x${i}" "$path")" "not found"
  ok "$t: $lbl sub-id rejected" "$(probe "$t" "${i}.evil" "$path")" "not found"
  ok "$t: $lbl upper-case rejected" "$(probe "$t" "$up" "$path")" "not found"
  ok "$t: $lbl underscore for dot rejected" "$(probe "$t" "$us" "$path")" "not found"
  ok "$t: $lbl any-char for dot rejected" "$(probe "$t" "$an" "$path")" "not found"
  ok "$t: $lbl whitespace tail rejected" "$(probe "$t" "$i x" "$path")" "not found"
  ok "$t: $lbl tab tail rejected" "$(probe "$t" "$(printf '%s\tx' "$i")" "$path")" "not found"
  ok "$t: $lbl comma tail rejected" "$(probe "$t" "$i,$o" "$path")" "not found"
  ok "$t: $lbl two-id value (own id first) rejected" "$(probe "$t" "$i $o" "$path")" "not found"
  ok "$t: $lbl two-id value (own id second) rejected" "$(probe "$t" "$o $i" "$path")" "not found"
}

suite_dual() { # synthetic dual or real: both id sets accepted, every id rejected under every malformed spelling
  local t="$1"; setup "$t"
  acc $t plat "$OLD_API" "legacy API id"; acc $t plat "$NEW_API" "new API id"
  acc $t plat "$OLD_MARKETPLACE" "legacy patient-web id"; acc $t plat "$NEW_MARKETPLACE" "new patient-web id"
  acc $t plat "$OLD_ADMIN" "legacy admin id"; acc $t plat "$NEW_ADMIN" "new admin id"
  acc $t wh "$OLD_WEBHOOKS" "legacy webhooks id"; acc $t wh "$NEW_WEBHOOKS" "new webhooks id"
  acc $t pp "$OLD_PASSPORT" "legacy passport id"; acc $t pp "$NEW_PASSPORT" "new passport id"
  # the ids of one class never land on another class's handler
  ok "$t: webhooks id on a non-webhook path never reaches the platform handler" "$(probe "$t" "$NEW_WEBHOOKS" /api/v1/other)" "$([ "$B_PLAT" = platform ] && echo webhooks || echo "")"
  # every one of the ten accepted ids is probed with every malformed spelling; the other-class id used for two-id values is a different handler's id
  rej_all $t plat "$OLD_API" "$NEW_PASSPORT" "legacy API"; rej_all $t plat "$NEW_API" "$NEW_PASSPORT" "new API"
  rej_all $t plat "$OLD_MARKETPLACE" "$NEW_PASSPORT" "legacy patient-web"; rej_all $t plat "$NEW_MARKETPLACE" "$NEW_PASSPORT" "new patient-web"
  rej_all $t plat "$OLD_ADMIN" "$NEW_PASSPORT" "legacy admin"; rej_all $t plat "$NEW_ADMIN" "$NEW_PASSPORT" "new admin"
  rej_all $t wh "$OLD_WEBHOOKS" "$NEW_API" "legacy webhooks"; rej_all $t wh "$NEW_WEBHOOKS" "$NEW_API" "new webhooks"
  rej_all $t pp "$OLD_PASSPORT" "$NEW_API" "legacy passport"; rej_all $t pp "$NEW_PASSPORT" "$NEW_API" "new passport"
  # webhooks-first and passport-first values mixing two classes (the order W928 asked for) and class-crossing pairs
  ok "$t: webhooks-first two-id value (new, then API) rejected" "$(probe "$t" "$NEW_WEBHOOKS $NEW_API" "$PATH_WH")" "not found"
  ok "$t: webhooks-first two-id value (legacy, then legacy API) rejected" "$(probe "$t" "$OLD_WEBHOOKS $OLD_API" "$PATH_WH")" "not found"
  ok "$t: passport-first two-id value rejected" "$(probe "$t" "$NEW_PASSPORT $NEW_API" "$PATH_PP")" "not found"
  ok "$t: API-first two-id value rejected" "$(probe "$t" "$NEW_API $NEW_WEBHOOKS" "$PATH_PLAT")" "not found"
  # ids that must never be taken by an API handler
  # (in the real file the product ids are legitimate handlers of their own, so only the synthetic target probes them)
  local others="kiorly.widget kiorly.nothing"; case "$t" in real*) ;; *) others="$others kiorly.pharmacies kiorly.labs kiorly.radiology kiorly.dental kiorly.sites" ;; esac
  for other in $others; do ok "$t: $other rejected" "$(probe "$t" "$other" "$PATH_PLAT")" "not found"; done
  ok "$t: no service header rejected" "$(probe "$t" "" "$PATH_PLAT")" "not found"
}

echo "== synthetic dual (step 1 state)"; suite_dual dual
# the five downstream ids (F1): each must reach its own upstream in the real file and never be swallowed by the platform / webhooks / passport matchers
downstream() { # target ; sites route is on only where KX_SITES_ROUTE=on (the "on" container)
  local t="$1" want_sites="not found" p
  [ "$t" = realon ] && want_sites=sites
  ok "$t: kiorly.pharmacies reaches the pharmacy upstream" "$(probe $t kiorly.pharmacies /api/v1/other)" pharmacy
  ok "$t: kiorly.labs reaches the lab upstream" "$(probe $t kiorly.labs /api/v1/other)" lab
  ok "$t: kiorly.radiology reaches the radiology upstream" "$(probe $t kiorly.radiology /api/v1/other)" radiology
  ok "$t: kiorly.dental reaches the dental upstream" "$(probe $t kiorly.dental /api/v1/other)" dental
  ok "$t: kiorly.sites ($want_sites by the sites route flag)" "$(probe $t kiorly.sites /api/v1/other)" "$want_sites"
  for p in /api/v1/other /api/v1/webhooks/x /api/v1/search /api/v1/bookings /; do
    ok "$t: kiorly.pharmacies never takes the platform/provider path $p" "$(probe $t kiorly.pharmacies $p)" pharmacy
    ok "$t: kiorly.sites never reaches platform, passport or provider on $p" "$(probe $t kiorly.sites $p)" "$want_sites"
  done
  for d in kiorly.pharmacies kiorly.labs kiorly.radiology kiorly.dental kiorly.sites; do
    ok "$t: $d suffix rejected" "$(probe $t "${d}x" /api/v1/other)" "not found"
    ok "$t: $d next to an API id rejected" "$(probe $t "$d $NEW_API" /api/v1/other)" "not found"
    ok "$t: $d next to the passport id rejected" "$(probe $t "$NEW_PASSPORT $d" /)" "not found"
  done
}
echo "== real Caddyfile, KX_PROVIDER_SPLIT=off"; suite_dual realoff; downstream realoff
ok "realoff: missing origin secret is forbidden" "$(curl -s --max-time 5 -H "X-Kx-Service: $NEW_API" "http://127.0.0.1:$(port realoff)/api/v1/other")" forbidden
echo "== real Caddyfile, KX_PROVIDER_SPLIT=on"; suite_dual realon; downstream realon
# provider-split matchers (L51/L74 in the shipped file): provider-owned paths go to the provider for every API-class id, old and new; nothing else does
setup realon
for i in "$OLD_API" "$NEW_API" "$OLD_MARKETPLACE" "$NEW_MARKETPLACE" "$OLD_ADMIN" "$NEW_ADMIN"; do
  ok "realon: provider path routed to the provider for $i" "$(probe realon "$i" /api/v1/search)" provider
  ok "realon: owned-by-both path routed to the provider for $i" "$(probe realon "$i" /api/v1/bookings)" provider
  ok "realon: non-provider path stays on the platform for $i" "$(probe realon "$i" /api/v1/other)" platform-api
  for bad in "${i}x" "x${i}" "$i x" "$(printf '%s' "$i" | tr '.' '_')"; do
    ok "realon: provider path with malformed '$bad' is rejected" "$(probe realon "$bad" /api/v1/search)" "not found"
    ok "realon: owned-by-both path with malformed '$bad' is rejected" "$(probe realon "$bad" /api/v1/bookings)" "not found"
  done
done
for i in "$OLD_WEBHOOKS" "$NEW_WEBHOOKS" "$OLD_PASSPORT" "$NEW_PASSPORT"; do
  ok "realon: provider path never reaches the provider for $i" "$(probe realon "$i" /api/v1/search)" "$( [ "$i" = "$OLD_PASSPORT" ] || [ "$i" = "$NEW_PASSPORT" ] && echo passport || echo "")"
done
echo "== synthetic oldonly (before step 1): the new ids all fall to the catch-all, the full-host outage a header-first change would cause"
for pair in "$NEW_API:API" "$NEW_MARKETPLACE:patient-web" "$NEW_ADMIN:admin" "$NEW_WEBHOOKS:webhooks" "$NEW_PASSPORT:passport"; do
  ok "oldonly: today's matchers reject the new ${pair##*:} id" "$(probe oldonly "${pair%%:*}" /)" "not found"
done
ok "oldonly: today's matchers accept the legacy API id (control)" "$(probe oldonly "$OLD_API" /)" platform
echo "== synthetic newonly (step 4 state): legacy ids rejected, new ids accepted"
for pair in "$OLD_API:API" "$OLD_MARKETPLACE:patient-web" "$OLD_ADMIN:admin" "$OLD_WEBHOOKS:webhooks" "$OLD_PASSPORT:passport"; do
  ok "newonly: the legacy ${pair##*:} id is rejected" "$(probe newonly "${pair%%:*}" /)" "not found"
done
ok "newonly: the new API id is accepted (control)" "$(probe newonly "$NEW_API" /)" platform
ok "newonly: the new passport id is accepted (control)" "$(probe newonly "$NEW_PASSPORT" /)" passport
echo "assertions: $total, failures: $fails${MUTATION:+ (MUTATION $MUTATION: expected > 0 failures)}"
exit $fails
