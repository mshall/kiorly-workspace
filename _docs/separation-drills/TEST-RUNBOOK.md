# Separation drills G06–G13 — TEST runbook (DS-4b)

REAL_TEST evidence only. AWS TEST + synthetic data only — never the live pilot or production.
Readiness of the deployment is checked **before** any drill: `https://admin.test.kiorly.com/build-id.json`.

## State at 2026-12-20 11:06Z
- `build-id.json` → `buildId a71799ffd71665ab3fc18c7f56b3bc0d642ff056` (builtAt 09:44:25Z) — **older than DS-3**.
- DS-3 (#439, booking/pay/notify ports wired) is marketplace main **bdf86560**; main CI on bdf86560 was still pending.
- Preflight therefore reports **BLOCKED** (`TEST build a71799ff is older than bdf86560 (DS-3 not deployed yet)`). No drill has PASS evidence.

## Step 0 — preflight (must be READY before any drill)
```
curl -s https://admin.test.kiorly.com/build-id.json
node platform/test/separation-drills/test-preflight.mjs --gate G06 --expect bdf86560 --json
```
- Exit 0 = **READY** (TEST build id starts with `bdf86560` or the descendant the coordinator announced).
- Exit 2 = **BLOCKED** with the reason. Do not run a drill while BLOCKED.
- The script refuses any URL that is not `https://admin.test.kiorly.com/...` (no production/pilot).
- Re-run the preflight if the TEST build changes mid-run; record the buildId in the artifact.

## Step 0b — deploy-overlap guard (mandatory before any injection)

An injection must **never** run while the shared TEST host may be mid-release (IR `20261230T0232Z` on workspace PR 658). The preflight now runs a fail-closed deploy-overlap guard by default:

- **Deploy lock held** — the cross-repo S3 lock `locks/gha-deploy.lock` in bucket `kx-test-deploy-990597228737` (taken by `gha-kx-test-release.sh` for every product release) is present -> `BLOCKED: deploy overlap guard: deploy lock is held ...`.
- **Deploy run active** — any queued or in-progress run of `mshall/kiorly-marketplace` workflow `deploy-kx-test.yml` or `deploy-kx-test-services.yml` (build/push/CDN steps run before the host release) -> `BLOCKED: deploy overlap guard: active deploy run <id> ...`.
- **Unreadable state** — if the S3 lock or the GitHub runs cannot be read, the guard is `BLOCKED` (it cannot prove the host is quiet); it never assumes quiet.

Rules for a drill record:
1. Wait until the deploy run **completed with green smoke** and the deploy lock is released (the guard reports READY); cite the **run id, head SHA and completion time** in the rerun doc and evidence (`deployRun`).
2. Store the preflight READY JSON output as evidence (`evidence/GNN-preflight-<utc>.json`) and include per-check `at` timestamps in the evidence JSON.
3. `--no-deploy-guard` is only for an offline/dry-run check, never for an injection. If a new deploy starts after the guard passes, stop and rerun the guard before the second injection.

## Step 1 — drill plan (one gate per run; synthetic data only)
| Gate | Probe at HTTP/event level (TEST) | Expected | Cleanup |
|---|---|---|---|
| G06 | stop the Marketplace runtime; caller exercises Provider site / CLINIC_LINK booking / widget / onboarding | provider flows succeed, 0 requests to Marketplace, attribution queued in outbox | restore Marketplace, drain outbox |
| G07 | stop Provider Services; browse Marketplace | honest "unavailable" states, no fake data, no 500 loops | restore Provider Services |
| G08 | stop Marketplace; run a Switch/Migration Hub flow | Hub flow completes without Marketplace | restore |
| G09 | last-slot race: two concurrent hold/confirm on one slot via two channels | exactly one winner, the other gets a definitive conflict (never two holds) | release/cancel the winner, reconcile |
| G10 | Pay outage then late PSP callback (sandbox switch) | no double capture; late callback reconciles to one outcome | restore sandbox switch, reconcile |
| G11 | duplicate, out-of-order, delayed, replayed events | idempotent: one effect per event, order-independent final state | restore, verify outbox/inbox empty |
| G12 | Control Center outage; flip nothing | flags stay at last-known-good, protected keys fail closed, changes restricted to restrict-only | restore Control Center |
| G13 | deploy order N then N-1 (contracts) and rollback | deploy order + rollback per runbook; one service may lag by one contract | restore N |

Each spec (`platform/test/separation-drills/specs/gNN.json`) holds the full precondition / injectedFailure /
expectedBehaviour / cleanup / evidenceArtifact.

## Step 2 — evidence artifact (only from a real run)
Write `_docs/separation-drills/evidence/GNN-<utc>.json`:
```json
{
  "gate": "G06", "kind": "REAL_TEST", "mockOnly": false,
  "environment": "AWS TEST", "buildId": "<40-hex from build-id.json>",
  "startedAt": "<utc>", "finishedAt": "<utc>",
  "artifact": "_docs/separation-drills/evidence/G06-<utc>.json",
  "checks": [{ "name": "<probe>", "request": "<method path>", "observed": "<status/body>", "expected": "<...>", "ok": true }],
  "verdict": "PASS", "cleanup": ["<what was restored>"]
}
```
`mayReportPass` (runner.mjs) accepts only `kind === "REAL_TEST"`, `mockOnly !== true`, non-empty `artifact`.
Mock, local, or partial observations never count; if the probe fails, `verdict: "FAIL"` and the gate stays not-PASS.

## Step 3 — only after the artifact exists
1. Flip the spec `status` to `PASS` and set `evidenceUri` to the artifact — nothing else.
2. Propose the gate-evidence row to the coordinator by mailbox; the coordinator records it in
   `launch-manifest.json` (gate rows are the coordinator's).
3. Restore every injected failure and record the cleanup in the artifact.

## Hard limits
AWS TEST only, synthetic data only; no production/pilot, no real patients/payments/messages; no flag flips,
no MFA-gate or LAUNCH_LOCKED evidence; stop on any unexpected production host.
