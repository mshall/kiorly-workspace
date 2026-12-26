# tools/ci-baseline: mandatory CI baseline checker (AH-V14)

Checklist: `ci-template/BASELINE.md` (generated from `requirements.mjs`; a test keeps them in sync). New repos: `_templates/NEW_REPO_CHECKLIST.md`.

| File | Purpose |
|---|---|
| `requirements.mjs` | CB-01..CB-24: requirement, YAML verification, run-evidence verification, exemption rule; `PRIVATE_BY_DECISION`, non-exemptible ids |
| `check.mjs` | `node tools/ci-baseline/check.mjs <checkout> --repo NAME [--visibility PUBLIC] [--evidence F] [--budget-file tools/ci-metrics/ci-budgets.json] [--json] [--enforce]`; `--print-checklist` |
| `evidence.mjs` | `gh run list` JSON (main + pull_request) to the evidence summary (last-10 conclusions, median wall, queue, cancelled rate, overlap-not-cancelled, duplicate SHA) |
| `audit.mjs` | requirement x repo matrix over a directory of (sparse) checkouts plus evidence summaries |
| `local-evidence.mjs` | `LOCAL_CI_BY_DECISION` mode: decision validation, step mapping table, evidence checks |
| `fixtures/bad` | negative fixture (every classic drift); the good fixture is `_templates/kiorly-repo-template` |
| `test/check.test.mjs` | one negative case per requirement, exemption rules, parser, evidence, CLI |
| `test/local-evidence.test.mjs` | mutation tests for the local-evidence mode (fixtures in `fixtures/local-evidence`) |

Exit codes: 0 ok (or shadow), 1 FAIL with `--enforce`, 2 usage. In CI use `.github/actions/ci-baseline`. Read-only, no network, no dependencies.

## LOCAL_CI_BY_DECISION (explicit local-evidence mode)

**Not a hosted-CI equivalent and never a default.** For a repository that cannot run hosted CI by recorded decision, the checker can verify local preflight evidence instead of the hosted-workflow checks. Output always says `LOCAL_CI_BY_DECISION: not a hosted-CI equivalent`.

Active only when both hold: the repo has an entry in `LOCAL_CI_BY_DECISION` (`requirements.mjs`, ships empty; an entry is a coordinator- or founder-approved PR, same fields and 90-day limit as exemptions) **and** the run passes `--local-evidence <preflight evidence json>`. The flag alone for an unregistered repo is refused and fails the run; a registered repo without the flag behaves exactly as before.

`node tools/ci-baseline/check.mjs <checkout> --repo NAME --visibility PRIVATE --local-evidence <file> --enforce`

- Replaces only CB-02, CB-03, CB-09, CB-10, CB-11, CB-12. Each maps (table `LOCAL_STEP_MAP` in `local-evidence.mjs`) to local steps that must be PASS with `checkId`, `command`, `sha`, `exitCode` 0, `outputSha256`, `toolVersion`, `startedAt`, `treeClean` true; the record `sha` must equal the checkout HEAD and the checkout must be clean.
- Never mapped: CB-08, CB-14, CB-20, CB-21 (non-exemptible, evaluated exactly as without the mode).
- CB-01 stays governed by `PRIVATE_BY_DECISION`: the repo must be listed there and run as PRIVATE, otherwise CB-01 fails.
- Fail closed: missing, unreadable, mismatched, dirty, duplicated or malformed evidence is a FAIL. Local evidence is only as trustworthy as the machine that produced it; an independent re-run on the exact commit is expected before relying on it.
