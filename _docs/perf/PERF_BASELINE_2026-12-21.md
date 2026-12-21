# Performance & resource baseline — TEST, 21 Dec 2026 06:02Z (V20.1 s11)

Read-only samples; no load test. Client wall time around fetch (DNS+TLS included), 20 samples per endpoint, from the operator Mac.
Reproduce: `node scripts/perf-baseline.mjs 20`.

## Latency (ms)
| endpoint | ok | p50 | p95 | p99 | min |
|---|---|---|---|---|---|
| api /api/v1/health/ready | 20/20 | 146 | 397 | 482 | 137 |
| api /api/v1/availability/decision?market=EG | 20/20 | 147 | 165 | 225 | 138 |
| test.kiorly.com /api/v1/flags/effective?market=EG | 20/20 | 151 | 178 | 508 | 149 |
| admin.test.kiorly.com /build-id.json | 20/20 | 124 | 375 | 521 | 120 |

## Resource snapshot (AWS SSM `docker stats --no-stream` / `docker images`, 05:59Z, kx-test-host-0)
Memory: platform-api 255.7MiB, platform-jobs 256MiB, postgres 273.7MiB, lab-api 164.5MiB, pharmacy-api 146.9MiB, passport 114.4MiB, radiology-api 82.3MiB, dental-api 71MiB, caddy 13MiB, dental-web/radiology-web ~3MiB.
Images: platform 5.93GB, lab-api 1.45GB, pharmacy-api 1.43GB, passport 1.01GB, radiology-api 397MB, dental-api 397MB, dental-web 90MB, radiology-web 78MB, postgres 426MB, caddy 88MB.

## Not measured (limitations)
- startup time and readiness time (no instrumented deploy timestamp).
- bundle sizes (web/app chunks) — need the build artifacts.
- TEST build at sample time: f5bd4484 (admin build-id).

## Reading
Latency on health and 3 read routes is fine (p50 ~125-150ms, p99 <0.53s) with zero failures. Platform image 5.93GB and platform memory ~256MiB are the heaviest resource facts; should be watched after the separation.
