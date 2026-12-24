# Provider Applicant Portal upload scanner on kx-test (W367, 26 Dec 2026)

Evidence labels: MEASURED (run on a local arm64 Docker 29.9 with the same image digest and the same 1280m limit, or read from the registry), FIXTURE_TESTED (unit tests and a local container run), CODE-READ, ESTIMATE, UNVERIFIED (not yet seen on the host). TEST only: LIVE, pilot and every other environment are untouched.

## What changed
- The Provider Applicant Portal (kiorly-provider-services `apps/api/src/applicant-portal/clamd-scanner.ts`, W345) scans every upload with a local clamd and fails closed: no clamd means `503 SCAN_UNAVAILABLE` and nothing stored. Its environment: `APPLICANT_MALWARE_SCANNER` (`clamd|mock`), `APPLICANT_CLAMD_HOST`, `APPLICANT_CLAMD_PORT` (default 3310), `APPLICANT_CLAMD_TIMEOUT_MS` (default 10000, 500 to 60000). In a production-like `KIORLY_ENV` (prod, pilot) the mock is refused and the host defaults to `127.0.0.1`, so a host without a scanner answers 503 for every upload.
- kx-test already runs ONE dedicated `clamd` service (PR 519) that the DAM scans use. **No second scanner container is added**: a second clamd would cost about 0.9 GiB resident on a 4 GB host for nothing. `platform-provider` is pointed at the same service on the compose network (`clamd:3310`, no published port). The mock is no longer used on TEST for applicant uploads.
- `platform-provider` has no `depends_on` on `clamd`: `/health/ready` reads only the Provider database and flag definitions, so a clamd that is still loading signatures (up to the 240 s start period) cannot hold or fail a Provider release. Until it is ready uploads fail closed.
- The shared clamd is hardened for a small host (all through `CLAMD_CONF_<Key>` / `FRESHCLAM_CONF_<Key>` environment variables that the image entrypoint applies on every start, so there is no file to ship in the release bundle):

| Setting | Value | Why |
|---|---|---|
| image | `clamav/clamav-debian:1.4@sha256:81a6fd83...3b97` | pinned by digest (multi-arch index, arm64 manifest `6a6bfba0...`); supply-chain pin; tag kept for readability |
| `MaxThreads` / `MaxQueue` | 4 / 50 | bound parallel scans; an upload or a DAM scan is one thread |
| `ConcurrentDatabaseReload` | `no` | default `yes` keeps the old and the new signature set in memory at once |
| freshclam daemon | ON, one check a day | signatures were frozen at the volume's first image before (freshclam was off) |
| freshclam `TestDatabases` | `no` | skips the extra load test (about 0.5 GiB); cvd files are signed and clamd verifies them on load |
| clamd log | capped at 5 MB in the container (`LogRotate no`); docker logs `10m x 3` | log growth bounded |
| healthcheck | `clamdcheck.sh` (PING), start period 240 s | unchanged |
| signature volume | named volume `clamav-db` | unchanged, persists across releases |
| limit | `mem_limit: 1280m` | unchanged |

Rollback of the clamd change: set `CLAMAV_NO_FRESHCLAMD: "true"` again (signatures freeze, no reload risk). Rollback of the Provider wiring: remove the four `APPLICANT_*` lines (the portal then uses the mock on TEST because `KIORLY_ENV` is not production-like).

## Measurements (24 to 26 Dec 2026, arm64)
| Item | Value | Label |
|---|---|---|
| arm64 image, compressed | 178.5 MiB (7 layers, sum of registry layer sizes) | MEASURED (registry) |
| arm64 image on disk | 526 MiB (551,985,625 bytes) | MEASURED (`docker image inspect`) |
| signatures (image bakes them at build, 21 Dec) | main 85 MiB, daily 22 MiB, bytecode 0.3 MiB = 108 MiB; 167 MiB in the volume after one update (daily.cld is rebuilt, temp files during an update) | MEASURED |
| clamd resident after load | 905 MiB anonymous (cgroup `memory.stat`) | MEASURED |
| peak during a signature reload, `ConcurrentDatabaseReload no` | 1.09 GiB including page cache, no OOM at 1280m | MEASURED |
| same update with the old settings (concurrent reload, freshclam test) | cgroup hit the 1280m limit, `OOMKilled=true` | MEASURED (reproduces the failure behind the earlier `CLAMAV_NO_FRESHCLAMD` workaround) |
| restart of a container with the `CLAMD_CONF_*` variables set | starts and answers PING (the entrypoint appends the keys again; clamd tolerates the duplicates) | MEASURED |
| new RAM on the host | 0 (no new container; the limit is unchanged) | by construction |
| provider container (384m limit) | one 5 MB upload holds roughly 5 MB decoded plus 6.7 MB base64 in memory for the scan; the existing applicant rate limiter bounds concurrency | ESTIMATE |

## Disk budget on the 28 GiB root (about 10.8 GB of running images; about 5 GiB per platform image pull)
- Net steady-state change: about +0.1 GiB (volume growth from 108 to about 170 MiB; clamd log 5 MB; docker logs 30 MB at most). The clamd image is already on the host (PR 519).
- Worst case during the release that introduces the digest pin: if the host's local `clamav-debian:1.4` is a different digest than the pinned one, one more image of 526 MiB (compressed 178.5 MiB downloaded) is pulled and the old one stays until the preflight prune. The tag was built on 21 Dec, before the PR 519 deploy on 23 Dec, so it is probably the same digest (UNVERIFIED: no host access in this task).
- The deploy preflight (`kx-test-disk-guard.sh`, `MIN_FREE_GIB` 8, prunes unused images below it) still reaches 8 GiB: the added worst case is 0.5 GiB of an old image the prune can remove, against about 15 GiB of unused images it removed on 7 Dec. The 8 GiB minimum is not threatened by this change. **No larger root volume, smaller image or deferred sidecar is needed.**
- RAM caveat that already existed and is NOT changed: the sum of the compose `mem_limit` values on kx-test is above 4 GB (limits, not usage). clamd is the largest limit; its steady 0.9 GiB plus the other services is what the host carries today.

## Smoke
- `infra/tofu/deploy/scripts/kx-provider-scan-smoke.mjs` runs INSIDE the `platform-provider` container (stdin script through SSM, from `gha-kx-test-release.sh` after the health smoke, only when the release carries `platform-provider=`). It loads the compiled `applicantScannerFromEnv()` of the image, so it proves the container's own `APPLICANT_*` environment, the real adapter and the shared clamd: a clean synthetic buffer must scan clean via `clamav-clamd` and the EICAR test string must be rejected with a signature. Exit 1 on anything else (mock selected, no scanner, clamd down for 180 s, EICAR approved, clean flagged).
- Why not an HTTP upload to the applicant route: the route needs a verified Passport account JWT, and there is no safe non-production auth path in the release job (no test-only token issuer, and creating accounts or using stored secrets from the job is out of scope). The probe above is the scanner-reachability alternative; it exercises the same scanner object the upload route uses (`ApplicantPortalService.scanner`), not the HTTP, auth, size or MIME checks, which the provider-services integration specs cover.
- A rollback to an image that predates the scanner (module file absent) prints `SKIPPED (UNVERIFIED)` and passes, so a rollback release is never blocked by it.
- Tests: `node --test infra/tofu/deploy/scripts/kx-provider-scan-smoke.test.mjs` (12 cases, no ClamAV needed). The real adapter was also run against the pinned container with the provider-services live spec (`APPLICANT_CLAMD_LIVE_PORT`, 8 tests green).

## Not done here
- LIVE and pilot: not touched (no clamd there from this change; the routine-LIVE policy applies when the Provider Applicant Portal flag is lifted, which is a founder gate).
- Alarm on scanner failures (observability owner).
