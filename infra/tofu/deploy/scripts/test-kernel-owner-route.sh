#!/usr/bin/env bash
# Local contract test for the kernel-owner route (P12-08; needs Docker + the caddy:2-alpine image; no cloud, no secret, synthetic data).
# The REAL Caddyfile is run in front of stub upstreams on a private network (platform-api:4000, platform-provider:4020; each stub answers its own name).
# Proves, for KX_PROVIDER_SPLIT off/on x KX_KERNEL_OWNER_ROUTE off/on:
#   - `caddy validate` accepts the file;
#   - the 12 kernel-owner prefixes reach platform-api, never the provider, whatever the flags (so the flag changes no destination today);
#   - provider paths reach the provider only when the split is on; both-zone paths follow the provider split;
#   - a probe copy of the file (kernel block pointed at a separate stub) proves the block is gated by the flag, matches exactly the 12 prefixes
#     (and their sub-paths), only for the three API service ids, and sits before @platform and after @provider_split_unresolved.
#   OLD_API=<legacy api service id> bash infra/tofu/deploy/scripts/test-kernel-owner-route.sh [path-to-Caddyfile.services.snippet]
# The kernel block accepts only the new ids (kiorly.api, kiorly.marketing, kiorly.admin); the legacy api id is supplied by the caller in OLD_API
# (never written in this file) and must still reach platform-api through @platform.
# With a snippet path (kiorly-marketplace infra/kx-test-services/Caddyfile.services.snippet) the 12 prefixes are also compared with the generated list.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; caddyfile="$here/../compose/Caddyfile"; snippet="${1:-}"
OLD_API="${OLD_API:-}"; [ -n "$OLD_API" ] || { echo "usage: OLD_API=<legacy api service id> $0 [snippet]"; exit 2; }
id="kxko$$"; net="$id-net"; work="$(mktemp -d)"; fails=0; IMG=caddy:2-alpine
ORIGIN=synthetic-origin-secret
PREFIXES="admin/internal/help|admin/policy|admin/provider-adapters|admin/qualification|admin/reference-catalogues|admin/status|admin/support|reference/v1|status|support/guest-tickets|support/policy|webhooks/inbox"
cleanup() { docker rm -f $(docker ps -aq --filter "name=^$id-") >/dev/null 2>&1; docker network rm "$net" >/dev/null 2>&1; rm -rf "$work"; }
trap cleanup EXIT
ok() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1 (got $2, wanted $3)"; fails=$((fails+1)); fi; }
command -v docker >/dev/null && docker info >/dev/null 2>&1 || { echo "UNVERIFIED: docker is not available"; exit 2; }

# static checks (no Docker needed for these, but cheap)
ok "flag defaults to off in the Caddyfile" "$(grep -c 'KX_KERNEL_OWNER_ROUTE:off' "$caddyfile")" 1
ln_unres=$(grep -n '@provider_split_unresolved {' "$caddyfile" | head -1 | cut -d: -f1); ln_k=$(grep -n '@kernel_owner_route {' "$caddyfile" | head -1 | cut -d: -f1); ln_p=$(grep -n '^	@platform header_regexp' "$caddyfile" | head -1 | cut -d: -f1)
ok "order: @provider_split_unresolved < @kernel_owner_route < @platform" "$([ "$ln_unres" -lt "$ln_k" ] && [ "$ln_k" -lt "$ln_p" ] && echo yes || echo no)" yes
ok "the block lists exactly the 12 prefixes" "$(grep -c "path_regexp kernel_owner ^/api/v1/($PREFIXES)(/.\*)?\\$" "$caddyfile")" 1
if [ -n "$snippet" ]; then
  # Generated-map diff check: every prefix here must appear in the generated list, in the generated order (additive subset, no hand-made entry).
  gen=$(sed -n 's#.*path_regexp kernel_owner ^/api/v1/(\(.*\))(/\.\*)?\$.*#\1#p' "$snippet" | head -1 | tr '|' '\n')
  here_list=$(printf '%s' "$PREFIXES" | tr '|' '\n')
  [ -n "$gen" ] || { echo "FAIL generated snippet has no @kernel_owner_paths list"; fails=$((fails+1)); }
  ok "every prefix in the Caddyfile is in the generated map" "$(printf '%s\n' "$here_list" | grep -vxFf <(printf '%s\n' "$gen") | wc -l | tr -d ' ')" 0
  ok "the Caddyfile prefixes keep the generated order" "$(diff <(printf '%s\n' "$gen" | grep -xFf <(printf '%s\n' "$here_list")) <(printf '%s\n' "$here_list") >/dev/null && echo yes || echo no)" yes
  echo "info generated map has $(printf '%s\n' "$gen" | wc -l | tr -d ' ') prefixes; not yet adopted here: $(printf '%s\n' "$gen" | grep -vxFf <(printf '%s\n' "$here_list") | paste -sd, -)"
fi

# probe copy: the kernel block's upstream is replaced by a distinct stub so the block's own matching is observable
awk '/@kernel_owner_route \{/{k=1} k&&/import upstream platform-api:4000/{sub(/platform-api:4000/,"kernel-probe:4001");k=0} {print}' "$caddyfile" > "$work/Caddyfile.probe"
ok "probe copy differs from the real file in exactly one line" "$(diff "$caddyfile" "$work/Caddyfile.probe" | grep -c '^>')" 1

val() { docker run --rm -v "$1:/etc/caddy/Caddyfile:ro" -e KX_ORIGIN_SECRET="$ORIGIN" -e KX_PROVIDER_SPLIT="$2" -e KX_KERNEL_OWNER_ROUTE="$3" $IMG caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 && echo valid || echo invalid; }
for s in off on; do for k in off on; do ok "caddy validate: split=$s kernel=$k" "$(val "$caddyfile" $s $k)" valid; done; done

docker network create "$net" >/dev/null
stub() { docker run -d --name "$id-$1" --network "$net" --network-alias "$1" $IMG caddy respond --listen ":$2" --body "$1" >/dev/null; }
stub platform-api 4000; stub platform-provider 4020; stub kernel-probe 4001
port=$((30000 + (RANDOM % 150) * 200))   # random base per run so concurrent runs (other reviewers) do not share host ports
for s in off on; do for k in off on; do
  port=$((port+1)); n="$id-c-$s-$k"
  docker run -d --name "$n" --network "$net" -p "127.0.0.1:$port:80" -v "$caddyfile:/etc/caddy/Caddyfile:ro" -e KX_ORIGIN_SECRET="$ORIGIN" -e KX_ENV=test -e KX_PROVIDER_SPLIT=$s -e KX_KERNEL_OWNER_ROUTE=$k $IMG >/dev/null || { echo "FAIL could not start the real container on port $port"; fails=$((fails+1)); }
  echo "$s $k $port" >> "$work/real.ports"
  p2=$((port+100)); docker run -d --name "$n-probe" --network "$net" -p "127.0.0.1:$p2:80" -v "$work/Caddyfile.probe:/etc/caddy/Caddyfile:ro" -e KX_ORIGIN_SECRET="$ORIGIN" -e KX_ENV=test -e KX_PROVIDER_SPLIT=$s -e KX_KERNEL_OWNER_ROUTE=$k $IMG >/dev/null
  echo "$s $k $p2" >> "$work/probe.ports"
done; done
# readiness poll (max 30 s per port) instead of a fixed sleep, so a slow runner does not flake
for pf in "$work/real.ports" "$work/probe.ports"; do while read -r _s _k port; do
  for _i in $(seq 1 60); do [ "$(curl -s -o /dev/null -w '%{http_code}' --max-time 2 "http://127.0.0.1:$port/__health")" = 200 ] && break; sleep 0.5; done
done < "$pf"; done
body() { curl -s --max-time 5 "$@"; }
H=(-H "X-Origin-Secret: $ORIGIN" -H "X-Kx-Service: $OLD_API")      # legacy id: @platform / provider matchers
HN=(-H "X-Origin-Secret: $ORIGIN" -H "X-Kx-Service: kiorly.api")   # new id: the kernel block only
IFS='|' read -ra P <<< "$PREFIXES"
while read -r s k port; do
  for p in "${P[@]}"; do ok "real split=$s kernel=$k: /api/v1/$p -> platform-api" "$(body "http://127.0.0.1:$port/api/v1/$p" "${H[@]}")" platform-api; done
  if [ "$k" = on ]; then for p in "${P[@]}"; do ok "real split=$s kernel=on: /api/v1/$p with the new api id -> platform-api" "$(body "http://127.0.0.1:$port/api/v1/$p" "${HN[@]}")" platform-api; done; fi
  ok "real split=$s kernel=$k: kernel sub-path -> platform-api" "$(body "http://127.0.0.1:$port/api/v1/admin/policy/x/y" "${H[@]}")" platform-api
  want=platform-api; [ "$s" = on ] && want=platform-provider
  ok "real split=$s kernel=$k: provider path /api/v1/search -> $want" "$(body "http://127.0.0.1:$port/api/v1/search" "${H[@]}")" "$want"
  ok "real split=$s kernel=$k: both-zone path /api/v1/bookings -> $want" "$(body "http://127.0.0.1:$port/api/v1/bookings" "${H[@]}")" "$want"
done < "$work/real.ports"
while read -r s k port; do
  for p in "${P[@]}"; do
    want=platform-api; HH=("${H[@]}"); [ "$k" = on ] && want=kernel-probe && HH=("${HN[@]}")
    ok "probe split=$s kernel=$k: /api/v1/$p -> $want" "$(body "http://127.0.0.1:$port/api/v1/$p" "${HH[@]}")" "$want"
  done
  want=platform-api; HH=("${H[@]}"); [ "$k" = on ] && want=kernel-probe && HH=("${HN[@]}")
  ok "probe split=$s kernel=$k: sub-path /api/v1/status/x -> $want" "$(body "http://127.0.0.1:$port/api/v1/status/x" "${HH[@]}")" "$want"
  ok "probe split=$s kernel=$k: the legacy api id still reaches platform-api through @platform" "$(body "http://127.0.0.1:$port/api/v1/status" "${H[@]}")" platform-api
  [ "$k" = off ] && ok "probe split=$s kernel=off: the new api id is not taken by the kernel block (flag gating)" "$([ "$(body "http://127.0.0.1:$port/api/v1/status" "${HN[@]}")" = kernel-probe ] && echo kernel-probe || echo other)" other
  ok "probe split=$s kernel=$k: /api/v1/admin/qualification/devices reaches the right upstream" "$(body "http://127.0.0.1:$port/api/v1/admin/qualification/devices" "${HH[@]}")" "$want"
  ok "probe split=$s kernel=$k: /api/v1/admin/provider-adapters/overview reaches the right upstream" "$(body "http://127.0.0.1:$port/api/v1/admin/provider-adapters/overview" "${HH[@]}")" "$want"
  ok "probe split=$s kernel=$k: /api/v1/webhooks/inbox/replay reaches the right upstream" "$(body "http://127.0.0.1:$port/api/v1/webhooks/inbox/replay" "${HH[@]}")" "$want"
  ok "probe split=$s kernel=$k: near-miss /api/v1/statusx is not a kernel path" "$(body "http://127.0.0.1:$port/api/v1/statusx" "${H[@]}")" platform-api
  ok "probe split=$s kernel=$k: /api/v1/admin/policyx is not a kernel path" "$(body "http://127.0.0.1:$port/api/v1/admin/policyx" "${H[@]}")" platform-api
  ok "probe split=$s kernel=$k: a prefix not at the start is not a kernel path" "$(body "http://127.0.0.1:$port/x/api/v1/status" "${H[@]}")" platform-api
  ok "probe split=$s kernel=$k: unknown service id never reaches the kernel stub" "$(body "http://127.0.0.1:$port/api/v1/status" -H "X-Origin-Secret: $ORIGIN" -H "X-Kx-Service: kiorly.nothing")" "not found"
  ok "probe split=$s kernel=$k: no origin secret is refused" "$(body "http://127.0.0.1:$port/api/v1/status" -H "X-Kx-Service: kiorly.api")" forbidden
  want=platform-api; [ "$s" = on ] && want=platform-provider
  ok "probe split=$s kernel=$k: provider path is never taken by the kernel block" "$(body "http://127.0.0.1:$port/api/v1/search" "${H[@]}")" "$want"
done < "$work/probe.ports"
echo "failures: $fails"
exit $fails
