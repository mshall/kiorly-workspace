# New Kiorly repository checklist (mandatory, founder directive 24 Dec 2026)

Every new Kiorly repository starts from the standard template and passes the CI baseline (`ci-template/BASELINE.md`, rows CB-01..CB-24) before its first feature PR. Nothing here costs money: GitHub Free, public repository, standard runners, no organisation, no paid features.

## 0. Approval (agents never skip this)
- [ ] The founder approved creating the repository (and its visibility). Agents do not create GitHub repositories on their own. Private only for a reason recorded in `PRIVATE_BY_DECISION` (`tools/ci-baseline/requirements.mjs`, founder PR).
- [ ] The repo is registered: Clinic `_docs/LLM_HANDOFF.md` claims row, `tools/ci-metrics/repos.json` and `ci-budgets.json` (budget set from the first 5 PR runs, only ever lowered), and `scripts/branch-protection/apply.sh` target list.

## 1. Create from the template (two zero-spend ways)
A. **Template folder (works today, no extra repository).** After the founder created the empty repo:
   `git clone git@github.com:mshall/<new-repo>.git && bash _templates/kiorly-repo-template/bootstrap.sh <new-repo-dir> [workspace-sha]` (run from a `kiorly-workspace` checkout). It copies `ci.yml`, `security-scan.yml`, `dependabot.yml`, `.gitleaks.toml`, `.kiorly-naming-ceiling.json`, `.dup-watch.baseline.json`, `.kiorly-ci-baseline.json`, the PR template and the AGENTS pointer, pins every library reference to one commit of `mshall/kiorly-workspace`, and runs the baseline checker on the result.
B. **GitHub template repository (needs one founder OK, still free).** The founder (or an agent with the founder's OK) creates `mshall/kiorly-repo-template` as a public repo whose content is `_templates/kiorly-repo-template/` plus the pinned SHA already substituted, and ticks *Template repository* in its settings. After that: `gh repo create mshall/<new-repo> --public --template mshall/kiorly-repo-template --clone`. A template repository costs nothing; keep it in sync by a workspace PR that re-exports the folder (do not edit it by hand). Until it exists, use A.

## 2. First commit (all of it, in the very first PR)
- [ ] `.github/workflows/ci.yml` with jobs `changes`, `test`, `guards`, `gitleaks`, `dependency-review`, `ci-required` (aggregate, `if: always()`, needs every job). Check names stay exactly these.
- [ ] `.github/workflows/security-scan.yml` (weekly full-history scan, called from the library).
- [ ] `.github/dependabot.yml` grouped (actions, npm per lockfile directory, docker when a Dockerfile exists).
- [ ] `.nvmrc`, `package-lock.json`, npm scripts `lint`, `typecheck`, `test`, `build` (the CI steps use `--if-present`, so add the scripts that exist).
- [ ] Library pins are a 40-character SHA of `mshall/kiorly-workspace` (or a `vN` tag once cut), never `@main`.
- [ ] `AGENTS.md` carries the GAOP reference line (CB-24): "Global Agent Operating Policy v1.0 ... `_docs/governance/GLOBAL_AGENT_OPERATING_POLICY.md` in `mshall/kiorly-clinic`" (the template AGENTS.md has it; link by version, never copy the policy).
- [ ] `.kiorly-ci-baseline.json` lists `requiredJobs`; exemptions only with owner, approver, reason and expiry (never CB-08, CB-14, CB-20, CB-21).
- [ ] Boundary check chosen: library `dup-watch` (default) plus the fitness boundary checks that apply (F-10, F-12 for provider code) or an in-repo gate.
- [ ] Deploy (if any) lives in its own workflow, needs no other repository, and has a rollback input (`ref`, `sha`, `version` or `build_id`) or a rollback job. Tag-pinned library releases roll back by re-pinning.
- [ ] No cross-repository triggers (`repository_dispatch`, `gh workflow run -R`).

## 3. Proof before the repo counts as compliant
- [ ] `node tools/ci-baseline/check.mjs <repo> --repo <name> --enforce` exits 0 (run from a workspace checkout), and the `guards` job is green in CI.
- [ ] A **successful CI run on the head SHA that carries the files** (link it). The first main run is green. Run-evidence rows CB-21..CB-23 are filled from `gh run list` (see `tools/ci-baseline/evidence.mjs`); anything not evidenced stays `UNVERIFIED`.
- [ ] A docs-only PR shows `test` skipped and `ci-required` green; a second push to the same PR cancels the first run (CB-02, CB-03 evidence).
- [ ] The repo appears in the next fleet drift report (`_docs/ci-speed/CI_BASELINE_DRIFT_REPORT_*.md` in Clinic) as PASS on every applicable row.

## 4. Never
No gate removed, skipped or made non-blocking; no copy of a library job or shared component; no secrets, IPs or findings in a public repo; no extra runner, organisation or visibility change to buy minutes; no `[skip ci]` on a code change in a repo whose main push deploys.
