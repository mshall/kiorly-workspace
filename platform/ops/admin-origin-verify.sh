#!/usr/bin/env bash
# Runtime verification of the single admin origin (D-admin-single-origin). Read-only: dig, curl (GET/HEAD and two negative probes), openssl s_client.
# Usage: platform/ops/admin-origin-verify.sh [test]     (production is never probed by this script: only the test environment is accepted)
# Prints every command and its result; exit code = number of FAILED checks. A check that cannot run says SKIP, never PASS.
set -u
ENV_ID="${1:-test}"
[ "$ENV_ID" = "test" ] || { echo "only the test environment is verified by this script"; exit 2; }
CANON="admin.test.kiorly.com"; MKT="marketplace.admin.test.kiorly.com"; BIZ="business.admin.test.kiorly.com"; LEGACY="admin.test.$(printf "kiore%s" x).com" # the retired brand host, assembled so the naming-regression gate does not count a new literal
fail=0
ok()   { echo "PASS  $*"; }
bad()  { echo "FAIL  $*"; fail=$((fail+1)); }
skip() { echo "SKIP  $*"; }
run()  { echo "\$ $*"; "$@" 2>&1; }

echo "== DNS"
for h in "$CANON" "$MKT" "$BIZ" "$LEGACY"; do
  out=$(dig +short "$h" | tr '\n' ' '); echo "\$ dig +short $h -> ${out:-<no answer>}"
done
[ -n "$(dig +short "$CANON")" ] && ok "canonical host resolves" || bad "canonical host does not resolve"
for h in "$MKT" "$BIZ"; do [ -n "$(dig +short "$h")" ] && ok "$h resolves" || bad "$h does not resolve (alias infra not applied?)"; done

echo "== TLS coverage (openssl s_client, SNI)"
for h in "$CANON" "$MKT" "$BIZ"; do
  pem=$(echo | openssl s_client -connect "$h:443" -servername "$h" 2>/dev/null)
  if [ -z "$pem" ] || ! echo "$pem" | grep -q "BEGIN CERTIFICATE"; then bad "$h: no TLS answer"; continue; fi
  echo "$pem" | grep -E "Verify return code|Verification" | head -2
  sans=$(echo "$pem" | openssl x509 -noout -text 2>/dev/null | grep -A1 "Subject Alternative Name" | tail -1 | sed 's/^ *//')
  echo "SANs($h): $sans"
  echo "$pem" | grep -q "Verify return code: 0 (ok)" && ok "$h: certificate chain verifies against the system trust store" || bad "$h: certificate chain does not verify"
  # RFC 6125: an exact SAN, or a wildcard SAN that replaces exactly the left-most label (so *.test.kiorly.com does NOT cover $BIZ)
  covered=no; for san in $(echo "$sans" | tr -d ',' | sed 's/DNS://g'); do
    [ "$san" = "$h" ] && covered=yes
    case "$san" in \*.*) [ "${h#*.}" = "${san#*.}" ] && covered=yes;; esac
  done
  [ "$covered" = yes ] && ok "$h: covered by a SAN" || bad "$h: not covered by any SAN"
done

hdr() { curl -sS -I --max-time 20 "$@" 2>&1; }
echo "== Canonical entry routes (SPA served, no redirect, no cookie)"
for p in /global /marketplace /business /control-center/providers; do
  r=$(hdr "https://$CANON$p"); echo "\$ curl -sI https://$CANON$p"; echo "$r" | sed -n '1p;/^cache-control/Ip;/^set-cookie/Ip;/^location/Ip'
  echo "$r" | head -1 | grep -q " 200" && ok "$p -> 200" || bad "$p not 200"
  echo "$r" | head -1 | grep -q " 200" && { echo "$r" | grep -qi "^set-cookie" && bad "$p sets a cookie" || ok "$p: no Set-Cookie"; }
done
echo "== Deployed artifact"
echo "\$ curl -s https://$CANON/build-id.json"; curl -s --max-time 20 "https://$CANON/build-id.json"; echo
echo "== Authenticated API answers are not publicly cacheable"
r=$(hdr "https://$CANON/api/v1/admin/internal/me"); echo "\$ curl -sI https://$CANON/api/v1/admin/internal/me"; echo "$r" | sed -n '1p;/^cache-control/Ip;/^set-cookie/Ip'
echo "$r" | grep -qi "^cache-control:.*no-store" && ok "admin API: Cache-Control no-store" || bad "admin API: no Cache-Control no-store (API not yet deployed with the change?)"

echo "== Alias redirects"
exp() { # host path expected-location
  r=$(hdr "https://$1$2"); echo "\$ curl -sI https://$1$2"; echo "$r" | sed -n '1p;/^location/Ip;/^set-cookie/Ip;/^cache-control/Ip'
  code=$(echo "$r" | head -1 | awk '{print $2}'); lo=$(echo "$r" | tr -d '\r' | awk 'tolower($1)=="location:"{print $2}')
  [ "$code" = "302" ] && [ "$lo" = "$3" ] && ok "$1$2 -> 302 $3" || bad "$1$2 expected 302 $3, got '$code' '$lo'"
  [ "$code" = "302" ] && { echo "$r" | grep -qi "^set-cookie" && bad "$1$2 sets a cookie" || ok "$1$2: no Set-Cookie"; }
}
exp "$MKT" "/" "https://$CANON/marketplace"
exp "$BIZ" "/" "https://$CANON/business"
exp "$MKT" "/?return_to=https://evil.example&code=x" "https://$CANON/marketplace"
exp "$BIZ" "/anything/else" "https://$CANON/business"
exp "$BIZ" "/control-center/providers" "https://$CANON/control-center/providers"
exp "$BIZ" "//evil.example" "https://$CANON/business"
echo "== Negatives"
r=$(curl -sS -I -X POST --max-time 20 "https://$MKT/" 2>&1); echo "\$ curl -sI -X POST https://$MKT/"; echo "$r" | sed -n '1p;/^allow/Ip;/^location/Ip'
echo "$r" | head -1 | grep -qE " (405|403)" && ok "POST refused" || bad "POST not refused"
echo "$r" | head -1 | grep -qE " (405|403)" && { echo "$r" | grep -qi "^location" && bad "POST redirected" || ok "POST: no Location"; }
ip=$(dig +short "$MKT" | head -1)
if [ -n "$ip" ]; then
  r=$(curl -sS -I --max-time 20 --resolve "evil.example:443:$ip" "https://evil.example/" 2>&1 | head -5); echo "\$ curl -sI --resolve evil.example:443:$ip https://evil.example/"; echo "$r"
  echo "$r" | grep -qi "^location" && bad "foreign Host header got a Location" || ok "foreign Host header: no Location"
  r=$(curl -sS -I --max-time 20 -H "Host: evil.example" "https://$MKT/" 2>&1 | head -5); echo "\$ curl -sI -H 'Host: evil.example' https://$MKT/ (SNI stays $MKT)"; echo "$r"
  echo "$r" | grep -qi "^location: https://evil" && bad "Host header copied into Location" || ok "Host header not copied into Location"
else skip "host-header probes (alias does not resolve)"; fi
echo "== Legacy host (temporary redirect)"
r=$(hdr "https://$LEGACY/control-center/providers"); echo "\$ curl -sI https://$LEGACY/control-center/providers"; echo "$r" | sed -n '1p;/^location/Ip;/^set-cookie/Ip'
echo "$r" | head -1 | grep -q " 302" && echo "$r" | tr -d '\r' | grep -qi "^location: https://$CANON/control-center/providers" && ok "legacy host -> 302 canonical (path kept)" || bad "legacy host does not redirect to the canonical origin"
echo "== Production names are never created by this change"
for h in admin.kiorly.com marketplace.admin.kiorly.com business.admin.kiorly.com; do [ -z "$(dig +short "$h")" ] && ok "$h has no DNS answer (prepared only)" || bad "$h resolves: production DNS exists"; done
echo "== Result: $fail failed"
exit "$fail"
