// Kiorly mandatory CI baseline: the machine-checkable requirement list (AH-V14, founder directive 24 Dec 2026).
// One source: check.mjs evaluates these ids, ci-template/BASELINE.md is generated from them (test keeps both in sync),
// the fitness registry row F-13 runs the checker. Never remove or weaken a row; a row may only be added or tightened.
export const EXEMPT_APPROVERS = ['coordinator', 'founder'];
export const MAX_EXEMPTION_DAYS = 90;
// Never exemptible: security and gate integrity. A repo that cannot meet them fixes the repo.
export const NON_EXEMPTIBLE = ['CB-08', 'CB-14', 'CB-20', 'CB-21'];
// Repositories that are private by recorded founder decision (public-repo rule CB-01 does not apply). Change = founder-approved PR.
export const PRIVATE_BY_DECISION = {
  'kiorly-erx-core': 'private: signing and prescription code (decision 23 Dec 2026, S3 + OIDC)',
  'kiorly-identity-ml-eval': 'private: identity evaluation data tooling',
  'kiorly-premium-components': 'private: licensed marketing effects (shared components rule)',
  'kiorly-health-twin': 'private: third-party licensed delivery (Health Twin delivery decision)',
};
// Repositories allowed to use the explicit local-evidence mode (see local-evidence.mjs). Ships EMPTY: an entry is a coordinator/founder-approved PR.
// Entry: { 'repo-slug': { reason (>= 20 chars), owner, approvedBy: 'coordinator'|'founder', expires: ISO date (<= 90 days ahead) } }.
// A registered repo must ALSO be in PRIVATE_BY_DECISION, otherwise CB-01 fails. This is not a hosted-CI equivalent and never a default.
export const LOCAL_CI_BY_DECISION = {};
export const SHARD_WALL_MIN = 8; // a repo whose primary PR run is under this needs no sharding (CB-05)

export const REQUIREMENTS = [
  { id: 'CB-01', title: 'Public repository', requirement: 'Repository is public (GitHub Free strategy) unless listed in PRIVATE_BY_DECISION.',
    yaml: 'n/a (repository metadata)', evidence: '`gh repo view` visibility = PUBLIC', exemption: 'Only via PRIVATE_BY_DECISION (founder PR).' },
  { id: 'CB-02', title: 'Path-based / affected-only filtering', requirement: 'A PR workflow skips work for unaffected changes: a `changes` job (library `changes@<pin>` or in-repo equivalent) gating other jobs via `needs.<id>.outputs`, or `paths`/`paths-ignore` on a non-required workflow. Main and release paths still run everything.',
    yaml: 'job using `actions/changes@` (or paths-filter / git diff detector) and a job with `needs` + `if` on its outputs; or `on.pull_request.paths*`', evidence: 'docs-only PR runs show skipped test jobs (UNVERIFIED unless sampled)', exemption: 'Allowed for repos whose whole CI is < 2 min (reason + owner + expiry).' },
  { id: 'CB-03', title: 'Superseded runs cancelled, same PR only', requirement: 'Every PR-triggered workflow has top-level `concurrency` whose group contains the ref (or PR number) and whose `cancel-in-progress` is conditional on PR events (never plain `true`, never cancelling main).',
    yaml: '`concurrency.group` has `github.ref|head_ref|pull_request.number`; `cancel-in-progress` expression mentions `pull_request` or `!= \'refs/heads/main\'`', evidence: 'no PR run overlaps a newer run of the same branch without being cancelled (CB-23)', exemption: 'Not allowed for plain true on main; otherwise reason + owner + expiry.' },
  { id: 'CB-04', title: 'Dependency and build caching', requirement: 'Node repos install through `setup-node-cached@<pin>` or `actions/setup-node` with `cache:` or `actions/cache`. Repos without a package manifest are N-A.',
    yaml: '`setup-node-cached@`, or `setup-node` + `cache:`, or `actions/cache@`', evidence: 'cache hit logged (UNVERIFIED unless sampled)', exemption: 'reason + owner + expiry' },
  { id: 'CB-05', title: 'Parallel execution and test sharding', requirement: 'Where the primary PR run exceeds the shard threshold, tests run in a matrix or `--shard`, or in at least two independent test jobs. Under the threshold: N-A.',
    yaml: '`matrix` with shard, `--shard`, or >= 2 jobs that run tests', evidence: 'primary PR median wall time (threshold SHARD_WALL_MIN)', exemption: 'reason + owner + expiry + shard plan' },
  { id: 'CB-06', title: 'Reusable versioned workflows', requirement: 'Shared CI comes from `mshall/kiorly-workspace/.github/{actions,workflows}/...@<40-hex SHA or vN tag>`; never `@main`, `@master`, a branch or a copy. Pins must be merged squash SHAs on workspace main (or a release tag), never a branch or PR-head SHA (it can become unreachable and break the pin). The workspace repo itself uses its own `./.github` library.',
    yaml: 'every library `uses:` ends with `@<sha40|v\\d+(\\.\\d+)*>`; at least one library use', evidence: 'n/a', exemption: 'reason + owner + expiry' },
  { id: 'CB-07', title: 'Grouped Dependabot updates', requirement: '`.github/dependabot.yml` exists; every `updates` entry has `groups`; it covers `github-actions`, `npm` for every package-lock directory present, and `docker` when a Dockerfile exists.',
    yaml: 'parse `package-ecosystem` blocks; each has `groups:`', evidence: 'n/a', exemption: 'reason + owner + expiry' },
  { id: 'CB-08', title: 'Secret scanning on every PR', requirement: 'PR workflow calls `kiorly-gitleaks.yml@<pin>` (or an equivalent gitleaks job) and the repo has `.gitleaks.toml`.',
    yaml: '`kiorly-gitleaks.yml@` or `gitleaks` in a PR job; `.gitleaks.toml` present', evidence: 'gitleaks job green in last main run (UNVERIFIED unless sampled)', exemption: 'NOT exemptible' },
  { id: 'CB-09', title: 'Scheduled full-history security scan', requirement: 'A scheduled workflow calls `kiorly-security-scan.yml@<pin>` (gitleaks full history, semgrep OSS, npm audit high/critical).',
    yaml: 'workflow with `schedule` that uses `kiorly-security-scan.yml@`', evidence: 'last scheduled run conclusion (UNVERIFIED unless sampled)', exemption: 'reason + owner + expiry' },
  { id: 'CB-10', title: 'Dependency review', requirement: 'PRs run `actions/dependency-review-action` (fail on high) when the repo has a package manifest.',
    yaml: '`actions/dependency-review-action@` in a PR job', evidence: 'n/a', exemption: 'reason + owner + expiry' },
  { id: 'CB-11', title: 'Naming check', requirement: 'PR CI runs `naming-gate@<pin>` and the repo has `.kiorly-naming-ceiling.json`.',
    yaml: '`actions/naming-gate@` and ceiling file present', evidence: 'n/a', exemption: 'reason + owner + expiry' },
  { id: 'CB-12', title: 'Architectural boundary check', requirement: 'PR CI runs a boundary or fitness check: library `tools/fitness/boundary-checks.mjs`, `dup-watch@`, or an in-repo boundary/cycle gate (`lint-boundaries`, `cycle-gate`, `architecture` workflow).',
    yaml: '`boundary-checks.mjs`, `dup-watch@`, `lint-boundaries`, `cycle-gate`, or an `architecture` workflow', evidence: 'n/a', exemption: 'reason + owner + expiry' },
  { id: 'CB-13', title: 'No duplicated implementations', requirement: 'The repo runs `dup-watch@<pin>` (or carries `.dup-watch.baseline.json`) and has no inline copy of a library job (gitleaks or semgrep installed by hand).',
    yaml: '`dup-watch@` or `.dup-watch.baseline.json`; no `curl|wget ... gitleaks|semgrep` install in a workflow', evidence: 'n/a', exemption: 'reason + owner + expiry' },
  { id: 'CB-14', title: 'ci-required aggregate', requirement: 'A PR workflow has a job `ci-required` with `if: always()` whose `needs` lists every other job of that workflow; it uses `aggregate@<pin>` (skips pass only for docs-only).',
    yaml: 'job id `ci-required`, `if: always()`, needs = all other job ids', evidence: 'check named ci-required appears on a merged PR (UNVERIFIED unless sampled)', exemption: 'NOT exemptible' },
  { id: 'CB-15', title: 'Job timeouts', requirement: 'Every job that runs steps has `timeout-minutes` between 1 and 60.',
    yaml: 'each non-`uses:` job has `timeout-minutes: N`, 1 <= N <= 60', evidence: 'n/a', exemption: 'reason + owner + expiry' },
  { id: 'CB-16', title: 'Least-privilege token', requirement: 'Every workflow declares top-level `permissions` and none grants `write-all`.',
    yaml: 'top-level `permissions:` present; no `write-all`', evidence: 'n/a', exemption: 'reason + owner + expiry' },
  { id: 'CB-17', title: 'No redundant runs', requirement: 'Push triggers on CI workflows are restricted to `main`/release branches or tags; no unfiltered `push` next to `pull_request`.',
    yaml: '`push` has `branches` or `tags` whenever `pull_request` is also a trigger', evidence: 'no head SHA has both a push and a pull_request run of the primary workflow in the sample', exemption: 'reason + owner + expiry' },
  { id: 'CB-18', title: 'No unnecessary cross-repository CI triggers', requirement: 'CI workflows do not use `repository_dispatch`, `gh workflow run -R <other>` or dispatch API calls to other repositories.',
    yaml: 'no `repository_dispatch`, no `gh workflow run ... -R`, no `/dispatches` call', evidence: 'n/a', exemption: 'named workflow + reason + owner + expiry (for example the mailbox event workflow)' },
  { id: 'CB-19', title: 'Independent build, deploy and rollback', requirement: 'If the repo deploys, deploy is a separate workflow from CI, needs no other repository to run, and offers a rollback path (`workflow_dispatch` input naming a ref, sha, version or build id, or a rollback job/workflow). No deploy workflow: N-A.',
    yaml: 'deploy workflow file separate from the PR CI workflow; `workflow_dispatch` input `ref|sha|version|build|rollback` or `rollback` job', evidence: 'n/a', exemption: 'reason + owner + expiry' },
  { id: 'CB-20', title: 'No gate reduction', requirement: 'CI workflows contain no `continue-on-error: true`, no `|| true` after test/lint/typecheck/audit/gitleaks commands, no `if: false`, and no workflow-level `paths-ignore` on the workflow that provides `ci-required`. Listed required jobs in `.kiorly-ci-baseline.json` `requiredJobs` still exist.',
    yaml: 'forbidden patterns absent; `requiredJobs` present in jobs', evidence: 'n/a', exemption: 'NOT exemptible' },
  { id: 'CB-21', title: 'Evidence: main is green', requirement: 'Of the last 10 completed main runs of the primary workflow, the newest is success and at least 8 are success.',
    yaml: 'n/a', evidence: '`gh run list -b main` (evidence.mjs summary)', exemption: 'NOT exemptible' },
  { id: 'CB-22', title: 'Evidence: wall time within budget', requirement: 'Primary PR median wall time <= budget x 1.10 (budget from tools/ci-metrics/ci-budgets.json, default 20 min).',
    yaml: 'n/a', evidence: 'evidence.mjs prMedianWallMin vs budget', exemption: 'reason + owner + expiry + improvement plan' },
  { id: 'CB-23', title: 'Evidence: superseded runs actually cancelled', requirement: 'No more than 10% of sampled PR runs of the primary workflow ran to completion while a newer run of the same branch existed.',
    yaml: 'n/a', evidence: 'evidence.mjs overlapNotCancelledRate', exemption: 'reason + owner + expiry' },
  { id: 'CB-24', title: 'AGENTS.md references GAOP v1.0', requirement: 'The repo `AGENTS.md` contains one line that names the canonical file `GLOBAL_AGENT_OPERATING_POLICY.md` and its version (`v1.0` or `version 1.0`). Local file check only: no cross-repo checkout, no job, no policy service. A repo without `AGENTS.md` fails.',
    yaml: 'one `AGENTS.md` line has `GLOBAL_AGENT_OPERATING_POLICY.md` and `v1.0`/`version 1.0`', evidence: 'n/a (policy section 7; coverage table in the drift report)', exemption: 'reason + owner + expiry' },
];
export const IDS = REQUIREMENTS.map((r) => r.id);
