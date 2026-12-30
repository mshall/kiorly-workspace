#!/usr/bin/env bash
# Offline mock renderer for gha-kx-test-host-refresh.test.mjs. Writes synthetic env files into $KX_ENV_OUT with sentinel values and a
# multi-line value whose continuation line looks like NAME=value, so the tests prove the workflow prints variable NAMES only and never a
# value or a value fragment. Not the real renderer; not installed on any host.
set -eu
out="${KX_ENV_OUT:?KX_ENV_OUT required}"
printf 'PROVIDER_TOKEN=PROVIDER_SECRET_SENTINEL_000\nPUBLIC_URL=https://provider.test\n' > "$out/provider.env"
printf 'MARKETPLACE_TOKEN=MARKETPLACE_SECRET_SENTINEL_111\n' > "$out/marketplace.env"
printf 'KX_ORIGIN_SECRET=EDGE_SECRET_SENTINEL_222\n' > "$out/edge.env"
printf 'POSTGRES_PASSWORD=PG_SECRET_SENTINEL_333\n' > "$out/postgres.env"
printf 'SECRET_A=LIVE_SECRET_SENTINEL_444\nMULTI=line-one\nSyntheticFragment0000=FRAGMENT_SENTINEL_555\n' > "$out/platform.env"
