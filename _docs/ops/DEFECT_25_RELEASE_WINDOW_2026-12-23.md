# DEFECT-25 — the release step can end red though the host finishes (23 Dec 2026)

Owner: deepseek (proposal). Docs only; no apply. Reviewer: coordinator / ab6e41e2.

## Evidence (MEASURED, 23 Dec 2026)
- Run 51211959064 (ref ae689c65, after ws #488): build-push success; "Release to kx-test host" failed ~00:59Z; coordinator re-applied the same
  release with the standard SSM document (mode=apply) and the host reported `applied 20261223T005720Z-56d2d8b3`; containers healthy.
- Run 51216683699 (after ws #489 / DEFECT-26): build-push success; release job red; afterwards the host had `platform-provider JOBS_ENABLED=true`
  (the new compose), containers healthy, `/api/v1/health/ready` 200, `/api/v1/search/providers` 200. So the host DID finish.
- SSM document `kx-test-deploy` = `infra/tofu/modules/compute_host/aws/main.tf:226-241`, `timeoutSeconds = "900"` (15 min). Its runCommand is
  `KX_FORCE=1 /usr/local/lib/kx/kx-deploy.sh`.
- `infra/tofu/deploy/host/kx-deploy.sh`: `docker compose pull` (slow when images must be pulled; host had ~2.75-3.2 GiB free before its prune to
  ~8.1 GiB) then `up -d --wait --wait-timeout 300` + caddy recreate. On a slow pull the whole script exceeds the 900 s SSM window.
- `infra/tofu/deploy/scripts/deploy.sh` `trigger()`: polls 90 x 10 s for the SSM invocation; on `TimedOut` it prints the invocation output and
  returns 1 at once; it does not look at `state/<env>/applied` again after the window. So the workflow goes red while the host keeps going.

## Why it matters
- A false red blocks the release verdict and wastes a second dispatch/apply round (the coordinator had to re-apply manually both times).
- Low disk (2.75-3.2 GiB, see `_docs/ops/TEST_HOST_DISK_GUARD_2026-12-23.md`) makes the pull slower -> the window is hit more often.

## Proposed fix (layered; pick per owner)
1. Script, no AWS apply — `deploy.sh trigger()` (workspace):
   - Treat SSM `TimedOut` as "still running on the host", not as failure: after the invoke window, poll `state/<env>/applied` (already read in the
     Success branch) for equality with `want` for a bounded grace (e.g. 15 min, every 10 s). If it matches, continue as success.
   - Then wait for health with a bounded loop: poll the smoke URL(s) until 2xx (e.g. 30 x 10 s) before declaring the release applied.
   - Only if neither `applied` nor health arrives within the grace: return 1 (with the last SSM output).
2. Tofu (needs the AWS owner apply) — `infra/tofu/modules/compute_host/aws/main.tf:241`: raise `timeoutSeconds` 900 -> 1800 (or 2400) for the
   `kx-test-deploy` document; optionally add a `pull`-only mode.
3. Split pull and up — run `docker compose pull` as its own short SSM command (or a pre-step after the deploy lock) before the apply command, so the
   apply window only covers `up`.
4. Disk: reuse the guard note (`<5 GiB free: stop and prune; <2 GiB: never dispatch`), the release preflight already prunes below 8 GiB.

Acceptance: a release where images must be pulled ends green without a manual re-apply; a genuinely failed apply still ends red within the same
bounded grace; no gate weakened.
