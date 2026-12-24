# ci-capacity-sim

Deterministic model of the GitHub Free account-wide cap of 20 concurrent jobs shared by all Kiorly repos. Runs locally in about a second, no network, no dependencies, **no CI cost**. It answers: for N agents each starting a PR every X minutes, how long do jobs queue, how long until a PR is merge-ready, how full are the 20 slots, and what do the planned optimisations and agent-side policies change.

```
node tools/ci-capacity-sim/run.mjs --every 15,30,60 --seeds 8 --json out.json   # sweep N = 1,2,4,8,12,16,20
node tools/ci-capacity-sim/run.mjs --study policy                                # admission, priority, per-repo caps
node tools/ci-capacity-sim/run.mjs --study sensitivity                           # mix, draft share, shards, scan burst
node --test tools/ci-capacity-sim/test/sim.test.mjs
```

## Inputs (`profiles.json`)
Per repo: weight (completed primary-workflow runs in 7 days, MEASURED), failure rate (MEASURED, capped where a stall distorted it), PR and main job graphs (stages of parallel job groups: count, mean minutes, max/mean imbalance) and an `opt` block for the planned optimisations. Run-minute totals and critical jobs come from the `tools/ci-metrics` snapshot and the W68 marketplace plan (MEASURED); how a run splits into jobs is an ESTIMATE constrained to those totals. Refresh the file from a new `tools/ci-metrics` snapshot, do not tune it to fit.

## Model
- One global FIFO queue of jobs, 20 slots, jobs of a stage start when the previous stage is done.
- A PR cycle: push, run, on failure a fix push after 6 minutes (failure chance halves each time), on green a main push run with the repo's probability (main runs are never cancelled and never held). 25% of pushes get a follow-up push 2 to 12 minutes later that cancels the in-flight PR run (PR runs only).
- Open loop: every agent starts a PR every X minutes (jittered), even when blocked (stress and knee). Closed loop: X minutes of think time after the previous PR is green (what real agents do).
- Planned optimisations (`opt`): marketplace shard rebalance, artifact reuse and cache, impact classifier skip, draft-skip share, Clinic build once.
- Policies (agent side, applied by the coordinator, not by GitHub): `maxPrInFlight` (global), `repoCaps`/`maxPerRepo`, `priority` fifo or cheapest-first (fixes first), held pushes of the same PR are batched into one.
- Statistics are taken for runs created after a 30 minute warm-up inside the 8 hour window; the model then drains. 8 seeds are pooled; expect about plus or minus 10% noise between neighbouring cases.

## Limits (read before quoting a number)
Single global FIFO (GitHub's real scheduler is not documented as FIFO, UNVERIFIED), no runner start latency, no retries by hand, no per-job failures inside a run, background load is a flat ESTIMATE of 20 small jobs per hour. GitHub `concurrency` groups cannot express "at most K runs": one running plus one pending per group, and a newer pending run cancels the older pending one. Per-repo limits therefore have to be applied by the agents or the coordinator, not by the workflow.
