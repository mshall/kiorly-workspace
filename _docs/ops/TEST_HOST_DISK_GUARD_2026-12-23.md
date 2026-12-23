# TEST host disk guard — kx-test — 23 Dec 2026

Status: NOTE only (no script, IAM or workflow change). Owner of the host: coordinator / host owner.

## Measured
- 23 Dec 2026 ~00:45Z coordinator host check (read-only SSM) during the ae689c65 rollback: **3.1 GiB free on `/` (90 % used)**.
- Provider deploy run 51179624068 (22 Dec 21:59Z) log: `LOW DISK: 3.26 GiB free on / (min 8 GiB); pruning unused docker images/containers...` then
  `ok disk after prune: 8.43 GiB free on / (min 8 GiB)` — the release script's own disk preflight prunes unused docker images/containers before applying.
- The space is consumed by docker image layers from repeated platform / provider / product builds and the deployed releases on the 4 GB single host.

## Why it matters
- The release preflight prunes when free < 8 GiB; if pruning cannot free enough the release stops. A crash-looping container (`restart: unless-stopped`) adds
  churn (container logs are capped: json-file max-size 10m, max-file 3 — see the compose `x-logging` anchor).
- Low disk is a release risk independent of the code being deployed; the ae689c65 release also applied on the low-disk host.

## Guard (proposed, not automated here)
- Before every dispatch: read-only `df -h /` on the host (SSM). If **< 5 GiB free**, stop and prune unused docker images/containers first.
- Do **not** dispatch a release with **< 2 GiB free** (the preflight may not recover enough).
- After each release: record free disk in the deploy note; watch the trend (images accumulate per build).
- The preflight remains the backstop (min 8 GiB threshold, prune); no threshold was changed by this note.
