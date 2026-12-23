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
