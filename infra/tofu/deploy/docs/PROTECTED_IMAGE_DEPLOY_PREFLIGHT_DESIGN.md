# Protected-image deploy/rollback preflight (Q-614, D-AG; 29 Dec 2026)

Labels: **BUILT**, **FIXTURE_TESTED** (offline fake AWS CLI + fake object store; no cloud, no registry, no Docker), **CODE-READ**; anything on real ECR/TEST is **UNVERIFIED**. Nothing here is deployed, dispatched, applied or written to a registry: this row changes scripts, tests and runbooks only.

## 1. Problem

The image-protection scheme (W277, `infra/tofu/docs/IMAGE_RETENTION_ROLLBACK.md`) keeps a protected copy of every released image in `kx-test/release` (tags `deployed-<service>`, `rollback-<service>-<n>`, `candidate-<service>`). The build repositories still expire by count (`keep the newest 15`, any tag), so a **pinned tag in `release.env` can expire** while its protected copy survives.

Live state measured by Q-448 (F5), not re-measured here: the host `release.env` carries `PLATFORM_SITES_TAG=3cb372dc-sites`; that build tag is gone from `kx-test/platform`; the protected copy is `kx-test/release@sha256:80631e8e1438…`; the release manifest is `releases/manifests/test/latest.json`.

Both deploy paths used to write first and fail later:

- A normal release starts from the running `release.env` and keeps every carried pin (`PLATFORM_SITES_TAG` included), uploads the bundle and triggers the host; the host's `docker compose pull` then fails on the expired tag. `kx-release-protect.sh pre` refuses a missing running image only when `protect=on`, without naming the restore command, and the rollback path does not use it at all.
- `deploy.sh <env> --rollback` promotes `releases/previous` to `releases/current` before anything is checked, so a rollback target with an expired pin leaves `releases/current` pointing at a release the host cannot pull.

## 2. Options considered

| Option | What it would do | Verdict |
|---|---|---|
| A. Protected-reference path in compose | Have the host pull `platform-sites` from `kx-test/release@sha256:…` when the build tag is gone (per-service image-ref override, compose/render changes, host pull semantics) | **Deferred.** It changes what every host pulls and decouples the running image from the `release.env` tag/manifest model; a later design can add it as a per-service override. Not needed to stop the failure. |
| B. Deploy preflight that refuses an unpullable pinned tag (chosen) | Before any upload or rollback promotion, resolve every image the target `release.env` pins, compare its digest with the release manifest, and on failure exit 67 with the exact manifest and `ecr-protect.sh restore --manifest` command | **Chosen.** Small, fail-closed, no registry writes, reuses the existing restore tool, and protects both a normal release and a rollback before the host is touched. |
| C. Automatic restore inside `deploy.sh` | Download the manifest and run `ecr-protect.sh restore --manifest` without an operator step | **Not in this row.** A release would then write to the build repository before applying; keep the registry write explicit and operator-driven. The refusal prints the exact commands; an opt-in auto-restore can be a follow-up. |

## 3. Contract

New script `infra/tofu/deploy/scripts/deploy-preflight.mjs` (pure report logic exported for tests; thin CLI) plus calls from `deploy.sh` and from `kx-release-protect.sh pre`. `release-manifest.mjs` gains `pinnedRefs(releaseEnvText, composeText, registry)` and the `pinned-refs` CLI, so the compose image lines are still the single source of which `*_TAG` variable belongs to which repository. Absent and `unset` tags are not pins.

Three call sites, because the protect=on release path would otherwise fail first with a less actionable message:

| Call site | When | Pins checked |
|---|---|---|
| `kx-release-protect.sh pre` (reached from `gha-kx-test-release.sh` and `kx-test-release.yml` when `protect: true`, the provider-sites default) | after the registry login and the running `release.env`/`RELEASE_ID` read, **before** any image is promoted or protected | the **running** release pins |
| `deploy.sh` normal release | after the guards and target `release.env` build, **before** the dry-run exit and any upload/trigger | the **target** release pins (running values + `--tag`) |
| `deploy.sh --rollback` | after `releases/previous` is downloaded (read-only), **before** `sync_up` promotes it | the **previous** release pins |

First-adoption exception (preserves W415): when `KX_PROTECT_BOOTSTRAP=1` **and** `KX_RELEASE_PROTECT=on` the target preflight is skipped with a printed notice (`preflight skipped: KX_PROTECT_BOOTSTRAP=1`), because that one-off run explicitly lists expired running images instead of failing them and adopts the running manifest. A stray `KX_PROTECT_BOOTSTRAP=1` with protect off does **not** skip the preflight, and a rollback never honours `KX_PROTECT_BOOTSTRAP`. After adoption the next release uses the preflight; expired pins must be restored before it.

| Step | Normal release (`deploy.sh <env> [--tag …]`) | Rollback (`deploy.sh <env> --rollback`) |
|---|---|---|
| When | After all guards, after the target `release.env` is built, **before** the dry-run exit and before any upload/trigger | After `releases/previous` is downloaded (read-only), **before** `sync_up` promotes it to `releases/current` |
| Target pins | Every compose image pinned by the target `release.env` (running values + `--tag`) | Every compose image pinned by `releases/previous/release.env` |
| Manifest read (read-only) | `releases/manifests/<env>/<running RELEASE_ID>.json`, then `releases/manifests/<env>/latest.json` | `releases/manifests/<env>/<previous RELEASE_ID>.json`, then `releases/manifests/<env>/latest.json` |
| Result | exit 0 and `preflight ok: …`; or exit 67 and nothing uploaded / triggered | exit 0 and the promotion proceeds; or exit 67 and `releases/current` is still the running release |
| `KX_OFFLINE=1` | Preflight skipped with a printed notice (`preflight skipped: KX_OFFLINE=1`); existing offline dry-run guards unchanged | Same |
| `KX_PROTECT_BOOTSTRAP=1` **with `KX_RELEASE_PROTECT=on`** | Target preflight skipped with a printed notice (first-adoption listing; W415); alone (protect off) it does not skip; a rollback does not honour bootstrap | Same (rollback always preflights unless `KX_OFFLINE=1`) |

### 3.1 What is checked per pinned image

1. **Pullability in the build repository.** AWS provider: `aws ecr describe-images --region <AWS_REGION> --repository-name <prefix>/<repository> --image-ids imageTag=<tag>` (the CI role already has `ecr:DescribeImages`; no docker login is needed in `deploy.sh`). Other providers: registry-neutral `docker buildx imagetools inspect <ref> --format '{{.Manifest.Digest}}'` (the caller logs in before deploying, as for `ecr-protect.sh`).
2. **Digest agrees with the release manifest**, when a readable manifest has an entry whose `sourceRef` equals the pinned reference. A tag that resolves to a different digest is refused: the tag moved and a rollback would pull another image than the release recorded.
3. **Fail closed.** Only a `sha256:` digest is "present". `ImageNotFoundException` (or a manifest-not-found answer from buildx) is "missing". Any other probe failure (credentials, API, empty/garbled output) is "could not be verified" and is refused. A tag that is present and has no manifest entry (a genuinely new tag) is allowed; the manifest for a new release is written later by `kx-release-protect.sh post` (with `protect=on`), which is unchanged.

### 3.2 Refusal message

`deploy-preflight.mjs` prints `PREFLIGHT REFUSED: <n> of <m> pinned image(s) are not releasable; nothing was uploaded or promoted.` and per failure:

| Failure | What the text names |
|---|---|
| Missing + manifest entry | service, source reference, `ImageNotFoundException`, the manifest URI, recorded digest and `protectedRef`, then `aws s3 cp <manifest-uri> /tmp/kx-release-manifest.json` and `infra/tofu/deploy/scripts/ecr-protect.sh restore --manifest /tmp/kx-release-manifest.json`, then the command to re-run (`deploy.sh <env> --rollback` for a rollback, the deploy command for a release) |
| Missing + no manifest entry (never protected, or the push failed) | service, source reference, the manifest keys checked, that no release manifest records it, rebuild/push guidance, and the generic `ecr-protect.sh restore --manifest <release-manifest.json>` |
| Moved digest | service, source reference, both digests (resolved and recorded), the manifest URI, and the same restore commands |
| Probe error | service, source reference, "could not be verified (fail closed)" and the probe error detail |

The notice also says `ecr-protect.sh` needs docker buildx and a registry login and points to `IMAGE_RETENTION_ROLLBACK.md`. Exit codes: **0** ok, **67** refused, **64** usage. `deploy.sh` exits with the preflight's code.

### 3.3 Live incident walkthrough (nothing is run by this row)

For the F5 state, a rollback would now stop before promotion with the previous release manifest named; for the recorded live release the restore commands are the documented ones:

```
aws s3 cp s3://<deploy bucket>/releases/manifests/test/<release id>.json /tmp/kx-release-manifest.json
infra/tofu/deploy/scripts/ecr-protect.sh restore --manifest /tmp/kx-release-manifest.json
infra/tofu/deploy/scripts/deploy.sh test --rollback
```

`ecr-protect.sh restore` copies the protected digest back to the recorded source reference (same digest, or it refuses with exit 70), after which the re-run preflight resolves the tag, verifies the digest against the manifest, and lets the release/rollback proceed. If the protected image itself is missing, `restore` fails with "rollback impossible" (exit 1); the preflight never claims the copy exists — it only names the manifest that records its expected `protectedRef`.

## 4. Boundaries

- No registry write, image copy, tag move, deployment or workflow dispatch is performed by this row; `deploy-preflight.mjs` is read-only.
- No change to the protection scheme, manifest schema, `ecr-protect.sh` restore semantics, `release-compat.mjs`, the compose service, the Caddy route, the `PLATFORM_SITES_TAG` pin, or any flag. `kx-release-protect.sh` gains only the read-only preflight call (and its bootstrap skip), before its existing protect loop.
- A provider other than AWS gets the pullability probe only (no deploy-bucket manifest lookup); manifest digest comparison is implemented for AWS S3, the only provider with the protected release repository today.
- `KX_OFFLINE=1` deliberately skips the preflight (it means no cloud contact); offline dry-run guard tests stay offline. Online `--dry-run` does run the preflight before printing the would-be release.
- `--rollback --dry-run` keeps its existing early return (it prints "would promote ..." without downloading `releases/previous`); it does not run the preflight. A real `--rollback` always does.
- A release with no `--tag` (for example `--hold marketplace` / `--unhold marketplace`) still builds from the running `release.env` and is therefore preflighted on the running pins too. That matches the host: the apply runs `docker compose pull`, which would fail on the same expired pin; restore the pin first, then hold/unhold.
- Already-running containers on the host are untouched; this prevents a future pull/apply from failing, it does not re-pull anything now.

## 5. Evidence (local, 29 Dec 2026)

Red-first: the new fixture test ran against the old scripts before any implementation — `test-deploy-preflight.sh` exit 34 with **34 FAIL / 14 ok**; `deploy-preflight.test.mjs` failed at import (module absent); `release-protect.test.mjs` failed at import (`pinnedRefs` absent).

Green on the implementation (all offline; fake AWS CLI + fake object store; no cloud, no registry, no Docker):

| Check | Command | Result |
|---|---|---|
| Preflight fixture: incident refusal, restore, rollback, digest move, probe error, unprotected tag, absent pin, offline skip, latest fallback, protect=on path, bootstrap skip (and no skip without protect=on) | `bash infra/tofu/deploy/scripts/test-deploy-preflight.sh` | **63 ok, 0 fail**, exit 0 |
| Preflight report/probe unit tests | `node --test infra/tofu/deploy/scripts/deploy-preflight.test.mjs` | 9/9 pass |
| Manifest/rotation/policy tests (incl. new `pinnedRefs` cases) | `node --test infra/tofu/deploy/scripts/release-protect.test.mjs` | 20/20 pass |
| Compat descriptor tests | `node --test infra/tofu/deploy/scripts/release-compat.test.mjs` | 16/16 pass |
| Existing deploy guards (offline) | `bash infra/tofu/deploy/scripts/test-deploy-guards.sh` | 14 ok, 0 fail |
| Existing S0 hold test (runs the real `deploy.sh`; hold shim answers the new probe) | `bash infra/tofu/deploy/scripts/test-marketplace-hold.sh` | 27 ok, 0 fail |
| Admin image platform input test | `bash infra/tofu/deploy/scripts/test-admin-image-platform-input.sh` | 22 ok, 0 fail |
| Syntax | `bash -n deploy.sh test-deploy-preflight.sh test/hold-shim/aws`; `node --check deploy-preflight.mjs` | all ok |

`test-ecr-protect.sh` (Docker + private local registry) was not re-run by this row; its step in `release-protect-selftest.yml` is unchanged and still runs in CI. CI wiring: `release-protect-selftest.yml` now also triggers on `deploy.sh`, `deploy-preflight.*`, `test-deploy-*.sh`, `test-marketplace-hold.sh` and `test/hold-shim/**`, and runs the preflight unit and fixture tests plus the guard and hold regression tests.
