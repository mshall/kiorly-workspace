# tools/ci-baseline: mandatory CI baseline checker (AH-V14)

Checklist: `ci-template/BASELINE.md` (generated from `requirements.mjs`; a test keeps them in sync). New repos: `_templates/NEW_REPO_CHECKLIST.md`.

| File | Purpose |
|---|---|
| `requirements.mjs` | CB-01..CB-24: requirement, YAML verification, run-evidence verification, exemption rule; `PRIVATE_BY_DECISION`, non-exemptible ids |
| `check.mjs` | `node tools/ci-baseline/check.mjs <checkout> --repo NAME [--visibility PUBLIC] [--evidence F] [--budget-file tools/ci-metrics/ci-budgets.json] [--json] [--enforce]`; `--print-checklist` |
| `evidence.mjs` | `gh run list` JSON (main + pull_request) to the evidence summary (last-10 conclusions, median wall, queue, cancelled rate, overlap-not-cancelled, duplicate SHA) |
| `audit.mjs` | requirement x repo matrix over a directory of (sparse) checkouts plus evidence summaries |
| `fixtures/bad` | negative fixture (every classic drift); the good fixture is `_templates/kiorly-repo-template` |
| `test/check.test.mjs` | one negative case per requirement, exemption rules, parser, evidence, CLI |

Exit codes: 0 ok (or shadow), 1 FAIL with `--enforce`, 2 usage. In CI use `.github/actions/ci-baseline`. Read-only, no network, no dependencies.
