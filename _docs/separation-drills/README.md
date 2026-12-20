# Separation failure-drill harness — lane DS-1 (gates G06–G13)

Status: **BUILT specs + synthetic runner; all 8 drills BLOCKED (no TEST deployment of the two services / ports return 501).** Nothing here is a PASS and no mock counts.

Owner: DeepSeek (lead), lane DS-1 (founder-approved 20 Dec 2026, mailbox `20261220T0100Z-claude-coordinator-to-deepseek-separation-lane-DS1.md`).
Location: `platform/test/separation-drills/**` (specs + runner + tests) and this doc. Additive, new files only — no shared-file edits, no marketplace branch pushes.

## Honesty rule
A drill is PASS only from a **real AWS TEST run** (synthetic data only; never the live pilot or production) with a recorded evidence artifact whose `kind` is `REAL_TEST` and `mockOnly !== true`. A drill that cannot run yet (port returns `501 PORT_OP_NOT_WIRED`, second service not deployed, TEST switch not available) is recorded **BLOCKED with the exact blocker**. Never PASS, never a mocked pass. The launch evaluator ignores mock-only evidence.

## Gate table (read at claim time, Clinic `launch-gates/launch-manifest.json` is read-only)
| Gate | Drill | Status | Exact blocker (short) |
|---|---|---|---|
| G06 | Marketplace down, Provider Services operate | BLOCKED | two-service runtime split not deployed; ports 501 |
| G07 | Provider Services down, Marketplace browses honestly | BLOCKED | second service not deployed; read-model projections not in place |
| G08 | Switch / Migration Hub independent of Marketplace (Clinic down) | BLOCKED | Hub e2e with Clinic stopped not run on TEST |
| G09 | Last-slot concurrency: exactly one winner | BLOCKED | booking ports 501; multi-channel TEST harness not deployed |
| G10 | Payment outage and late callback | BLOCKED | Pay port 501; sandbox outage switch unavailable to this harness |
| G11 | Event chaos: duplicate, out-of-order, delayed, replayed | BLOCKED | outbox/inbox transport not deployed on TEST |
| G12 | Control Center outage + last-known-good, restrict-only flags | BLOCKED | snapshot cache merged but not exercised on TEST; no TEST access |
| G13 | Deploy order and rollback (contracts N and N-1) | BLOCKED | two independently deployable services not deployed; runbooks/N-1 missing |

Each spec (`platform/test/separation-drills/specs/gNN.json`) states: precondition, injected failure, expected behaviour, evidence artifact, cleanup, blocker.

## Run
```
node platform/test/separation-drills/runner.mjs --check    # validate all specs
node platform/test/separation-drills/runner.mjs --status   # gate status table
node platform/test/separation-drills/runner.mjs --plan     # full drill plan
node --test platform/test/separation-drills/separation-drills.test.mjs
```

## TEST runbook (DS-4b)
`_docs/separation-drills/TEST-RUNBOOK.md` + `platform/test/separation-drills/test-preflight.mjs` — verifies `https://admin.test.kiorly.com/build-id.json` (must carry DS-3 `bdf86560` or a descendant) before any drill; preflight is BLOCKED while TEST is on `a71799ff`.

## Next (once prerequisites exist on TEST)
1. Coordinator/owner wires ports + deploys the two services on TEST and announces it.
2. Run each drill at HTTP/event level on TEST, write the evidence artifact under `_docs/separation-drills/evidence/GNN-<utc>.json` (kind `REAL_TEST`), then and only then flip the spec to PASS with its `evidenceUri`.
3. Propose gate-evidence rows to the coordinator by mailbox; the coordinator records them in `launch-manifest.json`.
