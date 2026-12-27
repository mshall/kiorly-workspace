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

Active only when both hold: the repo has an entry in `LOCAL_CI_BY_DECISION` (`requirements.mjs`, ships empty; an entry is a coordinator- or founder-approved PR, same fields and 90-day limit as exemptions) **and** the run passes `--local-evidence <file>`. The flag alone for an unregistered repo is refused and fails the run; a registered repo without the flag behaves exactly as before. With the flag, `--now` is ignored (real clock only).

`node tools/ci-baseline/check.mjs <checkout> --repo NAME --visibility PRIVATE --local-evidence <file> --enforce`

### What it replaces
- Only CB-02, CB-03, CB-09, CB-10, CB-11, CB-12, through the table `LOCAL_STEP_MAP` in `local-evidence.mjs`. CB-02/CB-03 are structural CI-speed rules; the mode only checks that every required local step passed for the exact commit and that the record covers the full step list. That is a weak equivalence and says so in the output.
- A local pass is reported as **`PASS-LOCAL`** (never `PASS`), every replaced result carries `source: "local"` in text (`[source:local]`) and JSON, and `localCi.hostedCi` is `false`. **exit 0 never implies hosted CI**; read the status words, not only the exit code.
- Never mapped: CB-08, CB-14, CB-20, CB-21 (non-exemptible, evaluated exactly as without the mode). For a repo with no hosted workflows CB-08, CB-14 and CB-20 therefore keep the checker red by design (CB-21 stays UNVERIFIED).
- CB-01 stays governed by `PRIVATE_BY_DECISION` (own-property lookup): the repo must be listed there **and** run with `--visibility PRIVATE`. A `PUBLIC` repo has free hosted CI, so the mode fails CB-01 for it.

### Acceptance rule for a repo with no hosted workflows
Statuses and the exit code never change. The expected residue is a founder decision recorded in the registry entry as `expectedResidue` (a list restricted to CB-08, CB-14, CB-20 and CB-09; every other id, including CB-21 and CB-01, is refused). Phase 2 writes a verdict file: `LOCAL_ONLY_PASS` (no failures), `LOCAL_ONLY_ACCEPTED_RESIDUE` (every failure is in `expectedResidue`, no errors) or `FAIL`. Consumers gate on the verdict file, never on the exit code or on a bare `PASS-LOCAL`. The decision template is `LOCAL_CI_DECISION_TEMPLATE.md`.

### Two-phase protocol (no self-reference)
- **phase 1**: the local preflight writes `PREFLIGHT_<sha>.json` (schema 2) into `<evidence root>/<repo>/` with every step except the checker step, seals it with `evidenceSha256`, and never modifies it afterwards.
- **phase 2**: this checker reads that file. It refuses a record that contains a `ci-baseline-checker` step (FAILED or not), whose `evidenceSha256` does not match its content (altered after writing), with unknown top-level fields, older than 7 days or dated in the future. It then writes `CHECKER_<sha>.json` (exit code, SHA-256 of the printed output, arguments, checker workspace commit, evidence file SHA-256) and `VERDICT_<sha>.json` (references both by SHA-256) next to it. Only a run where the mode applied writes files; the phase-1 file is never touched.
- Evidence input is constrained: the file must be a regular, non-symlink `PREFLIGHT_<sha>.json` directly inside `<evidence root>/<repo>/` (real path), at most 5 MB. The root is the account's own `.kiorly-evidence` directory and can be changed in code and tests only, never by environment variable or CLI flag.
- Every mapped step needs status PASS, exit code 0, `sha` equal to the checkout HEAD, `treeClean` true, `outputSha256`, `command`, `toolVersion`, `startedAt`; the checkout must be clean. Missing, duplicate, malformed or mismatched evidence is a FAIL. The step slugs come from the real step names (`fixtures/local-evidence/step-names.json`; a test recomputes them and fails on drift).
- ### Verifying a verdict
`node tools/ci-baseline/check.mjs <checkout> --repo NAME --verify-verdict <VERDICT file>` is what a gate calls instead of parsing the verdict file. It recomputes the verdict hash, re-reads the CHECKER and phase-1 files and compares their hashes with the ones inside the verdict, re-derives the verdict from the per-requirement statuses stored in the CHECKER file, checks that the verdict commit equals the checkout HEAD (clean tree), the verdict and phase-1 record are not older than 7 days, and that `expectedResidue` and the decision still match the registry. Exit codes: 0 verified and not FAIL, exit 3 verified but the verdict is FAIL, 1 anything that does not verify. The verdict lists `failingIds` and `unverifiedIds` (UNVERIFIED items never count as failures, so a `LOCAL_ONLY_PASS` can coexist with them). If the mode applies but the evidence cannot be loaded, an older verdict for that commit is overwritten with a FAIL verdict.

**Limit, stated plainly:** these hashes are unkeyed. Anyone who can write the evidence directory and recompute every hash by hand (phase-1 record, CHECKER file and verdict) can forge a consistent set. The verifier protects against accidents, stale or partly edited artefacts and a verdict that claims more than its CHECKER file supports; it does not protect against a malicious local writer. The independent re-run on the exact commit remains the control for that.

Local evidence is only as trustworthy as the machine that produced it; an independent re-run on the exact commit is expected before relying on it.
