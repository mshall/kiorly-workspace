# CI metrics — 21 Dec 2026 05:50Z (V20.1 s16)

Measured from `gh run list --repo mshall/<repo> --limit 80` (all available runs for the smaller repos) by `scripts/ci-metrics.mjs`.
Duration = updatedAt − createdAt (includes queue time). "duplicate heads" = distinct headShas with more than one run (rerun / flaky signal).

| repo | runs | success | failure | cancelled | median min | p95 min | duplicate heads |
|---|---|---|---|---|---|---|---|
| kiorly-workspace | 80 | 57 | 16 | 4 | 1.4 | 3.6 | 9 |
| kiorly-clinic | 80 | 58 | 13 | 8 | 12.8 | 41.6 | 30 |
| kiorly-contracts | 80 | 65 | 14 | 1 | 0.7 | 7.8 | 0 |
| kiorly-ui-components | 44 | 29 | 6 | 9 | 1.6 | 15.9 | 13 |
| kiorly-pay-contract | 15 | 12 | 2 | 1 | 0.9 | 19.5 | 3 |
| kiorly-patient-identity | 24 | 22 | 1 | 1 | 0.5 | 18.1 | 0 |

Reading: Clinic is the slowest by far (median 12.8 min, p95 41.6) and has 30 head SHAs with more than one run (CI test / PR synth re-runs). Workspace is fast (1.4 / 3.6). Proposals only (no workflow change applied): for Clinic, split the heavy CI test shard by path area (it already has ci-test-reusable.yml) and avoid re-running the whole PR synth job on docs-only edits.
Reproduce: `node scripts/ci-metrics.mjs` (needs `gh` auth).
