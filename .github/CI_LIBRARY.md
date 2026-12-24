# Kiorly CI library

Reusable pieces so every Kiorly repo has the same fast, compliant pipeline in a few lines. Public repository: nothing here reads or stores a secret, and the library never relaxes a gate. Standard GitHub-hosted runners only (zero extra spend).

| Piece | Path | What it gives |
|---|---|---|
| setup-node-cached | `.github/actions/setup-node-cached` | Node + npm download cache, optional exact-key `node_modules` cache, install with 3 retries |
| playwright-cache | `.github/actions/playwright-cache` | Playwright browsers cached by version (system deps only on a hit) |
| changes | `.github/actions/changes` | `code=false` only when every changed file is documentation; fail-safe `true` |
| aggregate | `.github/actions/aggregate` | One always-running job = the required check; accepts skips only on docs-only changes |
| flags-default-enabled | `.github/actions/flags-default-enabled` | Founder flag policy fitness check (new product flags enabled by default, owner, unique key) |
| naming-gate | `.github/actions/naming-gate` | Retired brand word cannot rise above the repo ceiling (default 0) |
| kiorly-gitleaks | `.github/workflows/kiorly-gitleaks.yml` | Reusable gitleaks job (PR range or full history), pinned image, redacted |
| ci-baseline | `.github/actions/ci-baseline` | Mandatory baseline checker CB-01..CB-20 (`ci-template/BASELINE.md`), enforce for new repos, shadow while an existing repo is drifting |
| repo template | `_templates/kiorly-repo-template` | Standard `ci.yml`, gitleaks config, PR template, AGENTS pointer, naming ceiling, `bootstrap.sh` |

## Using it

Pin by commit SHA (or a tag once one is cut): `uses: mshall/kiorly-workspace/.github/actions/<name>@<sha>`. Works from private repos too (the library repo is public).

Retrofitting an existing repo (check names must not change):

1. Keep every existing job id and `name:`; add steps or `concurrency` only.
2. Add concurrency: `group: ci-${{ github.ref }}`, `cancel-in-progress: ${{ github.event_name == 'pull_request' }}` (never cancel main).
3. For docs-only skipping add a `changes` job and, if the repo has a required check name, keep it on an always-running aggregate job (`if: always()`), never behind a skipped job. Do not use workflow-level `paths-ignore` for workflows that provide a required check: a skipped workflow reports nothing.
4. Pass a `docs-regex` that excludes any path your tests or generators read (for example generated guidance, OpenAPI exports, doc-hub checks).

New repo (mandatory baseline, `_templates/NEW_REPO_CHECKLIST.md`): `bash _templates/kiorly-repo-template/bootstrap.sh <cloned-empty-repo-dir>` (does not create a GitHub repository; creating repositories needs the founder).

## Notes

- `[skip ci]` in a commit message makes GitHub skip the run entirely (no check is reported, not even a green one). The aggregate job cannot report in that case. Only a problem if branch protection with required checks is turned on.
- Composite actions cannot call `hashFiles()`; digests are computed in shell.
- Self-test: `.github/workflows/ci-library-selftest.yml` runs when the library changes.

## gitleaks pin and guard
The blocking scanner is pinned to 8.21.2. It reads only the legacy `[allowlist]` table; `[[allowlists]]` (8.25+) is silently ignored, so `kiorly-gitleaks.yml` fails a repo whose `.gitleaks.toml` uses it while the pin is below 8.25. The weekly scan also runs a non-blocking `gitleaks-next` job (8.30.1) that writes counts per rule to the job summary only (no artifact, no locations; callers may be public). The pin moves only after every repo is at 0 new findings without any widened allowlist or baseline.
