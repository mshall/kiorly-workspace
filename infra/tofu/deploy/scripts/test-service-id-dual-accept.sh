#!/usr/bin/env bash
# W918 (design companion, see infra/tofu/deploy/docs/SERVICE_ID_DUAL_ACCEPT_DESIGN.md): offline proof that a Caddy X-Kx-Service matcher written in the
# DUAL-ACCEPT form accepts both the legacy and the new service ids and rejects everything else. Needs Docker + the caddy:2-alpine image. No cloud, no secret,
# synthetic data, touches NO real Caddyfile (it generates three tiny ones in a temp dir).
#
# The legacy ids are NOT written in this file (the naming gate counts every legacy token in tracked code); the caller passes them:
#   OLD_API=<id> OLD_MARKETPLACE=<id> OLD_ADMIN=<id> OLD_WEBHOOKS=<id> OLD_PASSPORT=<id> bash infra/tofu/deploy/scripts/test-service-id-dual-accept.sh
# New ids default to the proposal in the design note (override with NEW_API, NEW_MARKETPLACE, NEW_ADMIN, NEW_WEBHOOKS, NEW_PASSPORT).
# Three variants are run against the same probes:
#   dual     (step 1 state)  old + new accepted            -> the safe state while the CDN still sends the old ids and while it switches
#   old-only (today)         new ids rejected              -> proves why the CDN header must NOT change before step 1 (every API request would answer 404)
#   new-only (step 4 state)  old ids rejected              -> proves what step 4 removes
# Exit code = number of failed assertions (2 = Docker unavailable, UNVERIFIED).
set -uo pipefail
: "${OLD_API:?set OLD_API}" "${OLD_MARKETPLACE:?set OLD_MARKETPLACE}" "${OLD_ADMIN:?set OLD_ADMIN}" "${OLD_WEBHOOKS:?set OLD_WEBHOOKS}" "${OLD_PASSPORT:?set OLD_PASSPORT}"
NEW_API="${NEW_API:-kiorly.api}"; NEW_MARKETPLACE="${NEW_MARKETPLACE:-kiorly.marketing}"; NEW_ADMIN="${NEW_ADMIN:-kiorly.admin}"
NEW_WEBHOOKS="${NEW_WEBHOOKS:-kiorly.webhooks}"; NEW_PASSPORT="${NEW_PASSPORT:-kiorly.passport}"
IMG=caddy:2-alpine; id="kxdual$$"; work="$(mktemp -d)"; fails=0; total=0
cleanup() { docker rm -f $(docker ps -aq --filter "name=^$id-") >/dev/null 2>&1; rm -rf "$work"; }
trap cleanup EXIT
ok() { total=$((total+1)); if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1 (got '$2', wanted '$3')"; fails=$((fails+1)); fi; }
command -v docker >/dev/null && docker info >/dev/null 2>&1 || { echo "UNVERIFIED: docker is not available"; exit 2; }

# one matcher per handler, the same shapes the origin Caddyfile uses: header_regexp everywhere (the plain `header` matcher takes one value, so the exact-match webhooks and passport matchers become anchored regexps)
build() { # name, api-ids (space list), marketplace ids, admin ids, webhooks ids, passport ids
  local f="$work/Caddyfile.$1" rx rw rp
  rxf() { printf '%s\n' "$@" | sed 's/\./\\./g' | paste -sd'|' -; }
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

for v in dual oldonly newonly; do
  ok "caddy validate: $v" "$(docker run --rm -v "$work/Caddyfile.$v:/etc/caddy/Caddyfile:ro" $IMG caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 && echo valid || echo invalid)" valid
  docker run -d --name "$id-$v" -p 127.0.0.1::80 -v "$work/Caddyfile.$v:/etc/caddy/Caddyfile:ro" $IMG >/dev/null
done
sleep 3
port() { docker port "$id-$1" 80/tcp | head -1 | sed 's/.*://'; }
probe() { curl -s --max-time 5 "http://127.0.0.1:$(port "$1")/" ${2:+-H "X-Kx-Service: $2"}; }   # variant, header value ("" = no header)
# expect <variant> <header value> <wanted body> <label>
expect() { ok "$1: $4" "$(probe "$1" "$2")" "$3"; }

# --- dual: every old id and every new id reaches the same handler as before; nothing else does
for v in dual; do
  expect $v "$OLD_API" platform "legacy API id"; expect $v "$NEW_API" platform "new API id"
  expect $v "$OLD_MARKETPLACE" platform "legacy patient-web id"; expect $v "$NEW_MARKETPLACE" platform "new patient-web id"
  expect $v "$OLD_ADMIN" platform "legacy admin id"; expect $v "$NEW_ADMIN" platform "new admin id"
  expect $v "$OLD_WEBHOOKS" webhooks "legacy webhooks id"; expect $v "$NEW_WEBHOOKS" webhooks "new webhooks id"
  expect $v "$OLD_PASSPORT" passport "legacy passport id"; expect $v "$NEW_PASSPORT" passport "new passport id"
  expect $v "$OLD_WEBHOOKS" webhooks "webhooks id never lands on the platform handler"
  # rejections (all must be the catch-all 404 body)
  expect $v "${NEW_API}x" "not found" "suffix on the new id is rejected"
  expect $v "x${NEW_API}" "not found" "prefix on the new id is rejected"
  expect $v "${OLD_API}x" "not found" "suffix on the legacy id is rejected"
  expect $v "${NEW_API}.evil" "not found" "sub-id of the new id is rejected"
  expect $v "$(printf '%s' "$NEW_API" | tr 'a-z' 'A-Z')" "not found" "upper-case spelling is rejected (match is case-sensitive)"
  expect $v "$(printf '%s' "$NEW_API" | tr '.' '_')" "not found" "dot is literal: underscore spelling is rejected"
  expect $v "$(printf '%s' "$NEW_API" | tr '.' 'X')" "not found" "dot is literal: any-char spelling is rejected"
  expect $v "kiorly.pharmacies" "not found" "another registered service id is rejected here"
  expect $v "kiorly.sites" "not found" "the provider-sites id never lands on an API handler"
  expect $v "$NEW_PASSPORT $NEW_API" "not found" "a two-id value is rejected"
  expect $v "" "not found" "no service header is rejected"
done
# --- old-only (today): the new ids all fall to the catch-all => this is the full-host outage a header-first change would cause
for pair in "$NEW_API:API" "$NEW_MARKETPLACE:patient-web" "$NEW_ADMIN:admin" "$NEW_WEBHOOKS:webhooks" "$NEW_PASSPORT:passport"; do
  expect oldonly "${pair%%:*}" "not found" "TODAY'S matchers reject the new ${pair##*:} id (why the header must not change before step 1)"
done
expect oldonly "$OLD_API" platform "today's matchers accept the legacy API id (control)"
# --- new-only (after step 4): old ids all rejected, new ids accepted
for pair in "$OLD_API:API" "$OLD_MARKETPLACE:patient-web" "$OLD_ADMIN:admin" "$OLD_WEBHOOKS:webhooks" "$OLD_PASSPORT:passport"; do
  expect newonly "${pair%%:*}" "not found" "after step 4 the legacy ${pair##*:} id is rejected"
done
expect newonly "$NEW_API" platform "after step 4 the new API id is accepted (control)"
expect newonly "$NEW_PASSPORT" passport "after step 4 the new passport id is accepted (control)"
echo "assertions: $total, failures: $fails"
exit $fails
