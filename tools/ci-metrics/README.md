# ci-metrics: daily CI data collector (AH-V12 / V11b)

Report-only, no dependencies (Node 22+). Reads workflow run and job metadata (no code, no logs) via the
GitHub API using `GITHUB_TOKEN` / `GH_TOKEN` (or `gh auth token` locally). Always exits 0; a failing repo
prints `{"repo":..., "error":...}` instead.

```
node tools/ci-metrics/collect.mjs                       # repos from repos.json, 7 days, one JSON line per repo per workflow
node tools/ci-metrics/collect.mjs --days 14 --repo mshall/kiorly-clinic
node tools/ci-metrics/collect.mjs --append ci-metrics.jsonl   # + one dated row per repo per day (idempotent on date+repo)
```

Fields per line: `sample`, `duration_s` (p50/p75/p90/p95/max, completed success+failure runs only),
`queue_s` (job created to started, completed non-skipped jobs of up to `--max-job-runs` runs), `failure`, `cancelled`,
`skipped` (runs), `skipped_jobs`, `retries` (run_attempt > 1), `superseded_cancel` and `_share` (cancelled runs that have a
newer run of the same workflow on the same branch, share of cancelled), `split.{pr,main,other}` (n, failure, p50, p95).
Segments: `pr` = pull_request events, `main` = other events on the default branch, `other` = the rest.
Test: `node --test tools/ci-metrics/test/*.test.mjs` (recorded fixtures, no network).

## Daily series, dashboard, concurrency sample (AH-V11b / AH-V1a / AH-V10a)

Job-level queue: every workflow line has `queue_s` (all jobs) and `queue_by_job` (per job name, matrix suffix folded, top 15 by P95). Run-level queue is not used (it is always about 0 and reruns inflate it).
`flaky_suspect` = runs that succeeded on attempt 2 or later (proxy; no job logs are read).

```
# counts-only daily series: one JSON line per repo per UTC day (today's line is replaced on re-run, earlier lines are kept)
node tools/ci-metrics/collect.mjs --days 1 --max-job-runs 40 --series <clinic>/_docs/architecture-hardening/metrics/ci-series.jsonl
# static dashboard (one HTML file, inline SVG, no scripts, no network); open it locally
node tools/ci-metrics/dashboard.mjs <series.jsonl> <out.html>
# one-hour concurrent-jobs sample, read-only (running and queued jobs across the repos every 120 s), adds a kind:"concurrency" row
node tools/ci-metrics/collect.mjs --sample-concurrency --minutes 60 --interval 120 --series <series.jsonl>
```

Series row (`series.mjs`): runs, failure, cancelled, superseded_cancel, retries, flaky_suspect, `primary` (P50/P95 of the largest workflow, `sample_ok` false when n < 10), `queue_s`, `queue_by_job`, top workflows,
`merge_flow` (merged, created-to-merged P50/P95, open, stale > 3 d, closed unmerged), `health` (tracked files, bytes, blobs over 1 MB, largest sizes with extension only, no paths), `method`. No names of people, paths, log text or secrets
(`assertCountsOnly` rejects token-like or email-like text). Add `--no-health` to skip the PR and tree calls (2 extra API calls per repo).

## Growth budget (N23)

`repo-budget.json` holds per-repo ceilings for tracked files, bytes and blobs over 1 MB (measured 23 Dec 2026 plus about 10 percent). `budget.mjs` compares the newest `health` row of a counts-only series with it (no network, counts only, report-only unless `--strict`):

```
node tools/ci-metrics/budget.mjs <series.jsonl> [--budget tools/ci-metrics/repo-budget.json] [--strict]
```

Results per repo: `ok`, `over` (with the metric, value and ceiling), `no-data`, `no-budget`. Test: `node --test tools/ci-metrics/test/*.test.mjs`.

## Unified metrics report and workflow audit (V47 / D-E)

```
# compute consumption, critical path and parallel efficiency need job timings: sample evenly per workflow (15 jobs reads per workflow here)
node tools/ci-metrics/collect.mjs --days 7 --job-sample spread --job-cap-per-workflow 15 > snap.jsonl
node tools/ci-metrics/report.mjs snap.jsonl --md report.md --json report.json      # one row per repo
node tools/ci-metrics/audit.mjs --repo mshall/<name> --repo ...                    # jobs without timeout-minutes, workflows without concurrency
node tools/ci-metrics/audit.mjs --files <repo>.<workflow>.yml ...                  # same, local files
```

Each workflow row now also carries `visibility` (`public`/`private`) and a `compute` block (additive; older consumers ignore it):
`sampled_runs`, `completed_runs`, `sample_share`, `runner_min_per_run` (p50/p95/mean), `billable_min_per_run_mean`, `est_runner_min_total`, `est_billable_min_total`, `critical_job_s_p50`, `critical_share_p50`, `span_s_p50`, `peak_parallel`, `fan_out_p50`, `efficiency_p50`, `label`.

Definitions (all from the jobs API, no logs): runner seconds = sum of started-to-completed of jobs that ran; billable minutes = each job rounded up to a whole minute (minimum 1), relevant to private repos only; span = first job start to last job end; critical job = longest single job; critical share = critical job / span (near 1 means one job is the run); peak parallel = most jobs running at once; fan-out = runner seconds / span; parallel efficiency = runner seconds / (span x peak parallel). The critical path is the longest job, not the `needs` chain (the jobs API has no dependency graph), so it is a lower bound of the true critical path.

Labels: per-run figures are MEASURED over the sampled runs. Totals (`est_*`) are ESTIMATE = sampled mean x completed runs; the label is MEASURED only when `sample_share` is 1. Cost: public repo = 0 billable minutes; private repo = estimated billable minutes scaled to 30 days against the allowance (2,000 on Free, UNVERIFIED for this account).

### Daily review output (spec, D-E)
The daily review appends, after the existing sections: (1) the `report.mjs` table; (2) account load line (runner-min/day, average concurrent jobs against the cap of 20); (3) `kind:"concurrency"` row from `--sample-concurrency` with headroom = 20 minus peak running and the count of queued jobs while running = 20; (4) stuck-job list: any job still running longer than 2x the P95 of its workflow, or longer than 60 minutes without a `timeout-minutes` (treat as an incident: cancel after owner check, never cancel a deploy, apply or migration); (5) `audit.mjs` findings that are new since the previous day. Thresholds are in `report.mjs` `THRESHOLDS` and are report-only.
