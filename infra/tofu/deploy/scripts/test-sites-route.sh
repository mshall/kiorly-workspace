#!/usr/bin/env bash
# Local routing test for the provider-site route (needs Docker; no cloud, no secret, synthetic data): the REAL Caddyfile in front of the REAL snapshot-server image
# on a private network. Proves: no origin secret -> 403; route OFF (default) -> the final 404 and the service is never reached; route ON -> a signed edge request is
# reaches the snapshot server, which refuses an unsigned one (421) and answers a validly signed one for an unknown host with an empty 404 (serving a published page is proven by the
# provider-sites `npm run e2e:local`); the container runs with the same hardening as the compose service. Needs an image that has the fixture store (provider-sites PR 22 or later).
# Q-612 (D-AG): the journey sub-route behind KX_SITES_ROUTE is covered too with a tiny platform-provider:4020 stub (the real Provider journey service is exercised by its own
# unit/integration specs; here only Caddy's routing, the visitor X-Forwarded-For hop and the exact path match are proven).
#   bash infra/tofu/deploy/scripts/test-sites-route.sh <snapshot-server image>      (build it with `docker build -f apps/snapshot-server/Dockerfile .` in kiorly-provider-sites)
set -uo pipefail
img="${1:?usage: test-sites-route.sh <snapshot-server image>}"
here="$(cd "$(dirname "$0")" && pwd)"; caddyfile="$here/../compose/Caddyfile"
id="kxsr$$"; net="$id-net"; work="$(mktemp -d)"; fails=0
cleanup() { docker rm -f "$id-sites" "$id-prov" "$id-on" "$id-off" >/dev/null 2>&1; docker network rm "$net" >/dev/null 2>&1; rm -rf "$work"; }
trap cleanup EXIT
SECRET=synthetic-ingress-secret ORIGIN=synthetic-origin-secret NOW="$(date +%s)" HOST=route-test.example.test
mkdir -p "$work/hosts" "$work/sites" # an empty read-only store: every host is unknown
ok() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1 (got $2, wanted $3)"; fails=$((fails+1)); fi; }
docker network create "$net" >/dev/null
# the service as compose runs it (read-only root, no capabilities, no privilege escalation); the empty fixture store only lets a signed request get past the not-configured 503
docker run -d --name "$id-sites" --network "$net" --network-alias platform-sites --read-only --cap-drop ALL --security-opt no-new-privileges:true \
  -v "$work:/data:ro" -e SNAPSHOT_FIXTURE_DIR=/data -e KX_ENV=test -e PROVIDER_SITE_INGRESS_SECRETS="$SECRET" "$img" >/dev/null
# Q-612 (D-AG): a stub for platform-provider:4020 that echoes the request line and the headers Caddy hands over, so the journey sub-route can be told apart from the snapshot
# server and the visitor hop can be checked without building the provider image.
cat > "$work/provider.Caddyfile" <<'CADDY'
:4020 {
	respond "provider {http.request.method} {http.request.uri.path} xff={http.request.header.X-Forwarded-For} svc={http.request.header.X-Kx-Service} proto={http.request.header.X-Forwarded-Proto} host={http.request.header.X-Kiorly-Edge-Host}" 200
}
CADDY
docker run -d --name "$id-prov" --network "$net" --network-alias platform-provider -v "$work/provider.Caddyfile:/etc/caddy/Caddyfile:ro" caddy:2-alpine >/dev/null
sig() { printf 'v1|%s|e1|%s' "$HOST" "$NOW" | openssl dgst -sha256 -hmac "$SECRET" -binary | openssl base64 -A | tr '+/' '-_' | tr -d '='; }
caddy() { # name route-value port
  docker run -d --name "$1" --network "$net" -p "127.0.0.1:$3:80" -v "$caddyfile:/etc/caddy/Caddyfile:ro" -e KX_ORIGIN_SECRET="$ORIGIN" -e KX_ENV=test -e KX_SITES_ROUTE="$2" caddy:2-alpine >/dev/null
}
caddy "$id-off" off 43981; caddy "$id-on" on 43982
sleep 3
code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
common=(-H "X-Kx-Service: kiorly.sites" -H "X-Forwarded-For: 203.0.113.9, 198.51.100.7")
ok "no origin secret is refused by Caddy" "$(code http://127.0.0.1:43982/ "${common[@]}")" 403
ok "route OFF: an authorised request falls through to the final 404" "$(code http://127.0.0.1:43981/ -H "X-Origin-Secret: $ORIGIN" "${common[@]}")" 404
ok "route ON: an unsigned request reaches the snapshot server, which refuses it (421)" "$(code http://127.0.0.1:43982/ -H "X-Origin-Secret: $ORIGIN" "${common[@]}")" 421
ok "route ON: an unknown service id is not routed to the sites service" "$(code http://127.0.0.1:43982/ -H "X-Origin-Secret: $ORIGIN" -H 'X-Kx-Service: kiorly.nothing')" 404
ok "route ON: a validly signed request for a host with no site is an empty 404 from the snapshot server" "$(code http://127.0.0.1:43982/ -H "X-Origin-Secret: $ORIGIN" "${common[@]}" -H "x-kiorly-edge-host: $HOST" -H "x-kiorly-edge-id: e1" -H "x-kiorly-edge-ts: $NOW" -H "x-kiorly-edge-sig: $(sig)")" 404
# Q-612 (D-AG) journey sub-route: behind KX_SITES_ROUTE, the public provider-site journey paths go to platform-provider:4020 (which reads the optional `sites` bag for
# PROVIDER_SITE_INGRESS_SECRETS and verifies the same signed edge host); every other path keeps going to the snapshot server. Visitor hop = same rule as the snapshot
# path (with two CDNs in front, the visitor is the entry before the last: 203.0.113.9 in the synthetic chain 203.0.113.9, 198.51.100.7).
jsig=(-H "x-kiorly-edge-host: $HOST" -H "x-kiorly-edge-id: e1" -H "x-kiorly-edge-ts: $NOW" -H "x-kiorly-edge-sig: $(sig)")
ok "no origin secret is refused on the journey path" "$(code http://127.0.0.1:43982/api/v1/public/provider-sites/journey "${common[@]}")" 403
ok "route OFF: a journey path falls through to the final 404 and never reaches the provider stub" "$(code http://127.0.0.1:43981/api/v1/public/provider-sites/journey -H "X-Origin-Secret: $ORIGIN" "${common[@]}")" 404
ok "route ON: GET /api/v1/public/provider-sites/journey goes to platform-provider:4020 with the visitor hop, service id, HTTPS proto and signed edge host" "$(curl -s http://127.0.0.1:43982/api/v1/public/provider-sites/journey -H "X-Origin-Secret: $ORIGIN" "${common[@]}" "${jsig[@]}")" "provider GET /api/v1/public/provider-sites/journey xff=203.0.113.9 svc=kiorly.sites proto=https host=$HOST"
ok "route ON: POST /api/v1/public/provider-sites/journey/session goes to platform-provider:4020, not the snapshot server" "$(curl -s -X POST http://127.0.0.1:43982/api/v1/public/provider-sites/journey/session -H "X-Origin-Secret: $ORIGIN" "${common[@]}" "${jsig[@]}" | cut -d' ' -f1-3)" "provider POST /api/v1/public/provider-sites/journey/session"
ok "route ON: a sibling path that is not the journey API stays on the snapshot server (signed unknown host -> 404, not the provider stub)" "$(code http://127.0.0.1:43982/api/v1/public/provider-sites/journeys -H "X-Origin-Secret: $ORIGIN" "${common[@]}" "${jsig[@]}")" 404
ok "route ON: an API service id never reaches the journey route (502 here: no API container on the test network)" "$(code http://127.0.0.1:43982/api/v1/public/provider-sites/journey -H "X-Origin-Secret: $ORIGIN" -H 'X-Kx-Service: kiorly.api' -H 'X-Forwarded-For: 203.0.113.9, 198.51.100.7')" 502

# W277 origin trust boundary: the sites origin is told apart from every API origin ONLY by the service id the CDN sets, and a visitor cannot choose it (no secret: 403;
# with the secret the id must match exactly). Spoofed ids, hosts and edge headers never reach the snapshot server as a trusted request.
ok "a spoofed service id without the origin secret is refused (wrong secret value)" "$(code http://127.0.0.1:43982/ -H "X-Origin-Secret: not-the-secret" "${common[@]}")" 403
ok "a service id that only starts with the sites id is not routed to the sites service" "$(code http://127.0.0.1:43982/ -H "X-Origin-Secret: $ORIGIN" -H 'X-Kx-Service: kiorly.sites.evil')" 404
ok "a service id that only contains the sites id is not routed to the sites service" "$(code http://127.0.0.1:43982/ -H "X-Origin-Secret: $ORIGIN" -H 'X-Kx-Service: x-kiorly.sites')" 404
ok "a spoofed Host header never selects the sites service (the service id decides)" "$(code http://127.0.0.1:43982/ -H "Host: sites-origin.test.kiorly.com" -H "X-Origin-Secret: $ORIGIN" -H 'X-Kx-Service: kiorly.nothing')" 404
ok "an API service id with the sites host and signed edge headers is routed to the API, never to the sites service (502 here: no API container on the test network)" "$(code http://127.0.0.1:43982/ -H "Host: sites-origin.test.kiorly.com" -H "X-Origin-Secret: $ORIGIN" -H 'X-Kx-Service: kiorly.pharmacies' -H "x-kiorly-edge-host: $HOST" -H "x-kiorly-edge-id: e1" -H "x-kiorly-edge-ts: $NOW" -H "x-kiorly-edge-sig: $(sig)")" 502
ok "a visitor-chosen edge host that differs from the signed one is refused (421)" "$(code http://127.0.0.1:43982/ -H "X-Origin-Secret: $ORIGIN" "${common[@]}" -H "x-kiorly-edge-host: other-$HOST" -H "x-kiorly-edge-id: e1" -H "x-kiorly-edge-ts: $NOW" -H "x-kiorly-edge-sig: $(sig)")" 421
ok "the origin secret is not accepted as an edge signature (421)" "$(code http://127.0.0.1:43982/ -H "X-Origin-Secret: $ORIGIN" "${common[@]}" -H "x-kiorly-edge-host: $HOST" -H "x-kiorly-edge-id: e1" -H "x-kiorly-edge-ts: $NOW" -H "x-kiorly-edge-sig: $ORIGIN")" 421
ok "a stale signed request is refused (421)" "$(code http://127.0.0.1:43982/ -H "X-Origin-Secret: $ORIGIN" "${common[@]}" -H "x-kiorly-edge-host: $HOST" -H "x-kiorly-edge-id: e1" -H "x-kiorly-edge-ts: $((NOW-86400))" -H "x-kiorly-edge-sig: $(printf 'v1|%s|e1|%s' "$HOST" "$((NOW-86400))" | openssl dgst -sha256 -hmac "$SECRET" -binary | openssl base64 -A | tr '+/' '-_' | tr -d '=')")" 421
ok "the service container is read-only with no capabilities" "$(docker inspect -f '{{.HostConfig.ReadonlyRootfs}} {{len .HostConfig.CapAdd}} {{.HostConfig.CapDrop}}' "$id-sites")" "true 0 [ALL]"
exit $fails
