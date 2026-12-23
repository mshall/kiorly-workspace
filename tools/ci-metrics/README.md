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
