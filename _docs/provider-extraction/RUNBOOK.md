# Provider services extraction: rehearsal runbook (V20 sections 6, 7, 9, 10)

Status: REHEARSAL, 19 Dec 2026. Evidence labels only: FIXTURE_TESTED (ran against the isolated local copy), MEASURED (read from code), DESIGN (not built), UNVERIFIED (not observed). Public repo: architecture only, no findings, no secret values.
Nothing here is deployed, pushed to a new remote, or merged into marketplace. The target remote `mshall/kiorly-provider-services` is NOT created.

## 0. Access status (read-only `gh`, 19 Dec 2026)

| Question | Answer | Evidence |
|---|---|---|
| Does `mshall/kiorly-provider-services` exist? | No | `gh repo view` GraphQL "Could not resolve", REST 404, `gh repo list mshall` has no match. Reuse nothing; name is free. |
| Can the personal account create a private repo? | Yes, by evidence, not tested by creating | Account `mshall` (type User, no organization) already owns 8 private repos; token scopes `gist, read:org, repo` (`repo` covers creation). Free plan allows unlimited private repos. UNVERIFIED: plan name itself (the `plan` field is hidden without the `user` scope; not requested). |
| Remaining Actions minutes / storage | UNVERIFIED | Billing endpoints return 404/need the `user` scope. No scope escalation was done. Published Free limits are used below as the planning ceiling. |
| Source repos | `mshall/kiorly-marketplace` and `mshall/kiorly-workspace` are PUBLIC | The extracted repo is private; extraction copies provider code OUT of a public repo, so history already seen publicly stays public. A private repo does not un-publish it. |

Action needed to unblock the remote (not done): founder or coordinator says "create"; then `gh repo create mshall/kiorly-provider-services --private --disable-wiki` (no org, no template, no paid feature).

## 1. Path mapping

The generated, per-module table (30 PROVIDER modules plus `provider-ports`, LOC, files, specs, import edges in and out, hybrid split, models, migrations, tests, web/ops/mobile/widget, workflows) is `PATH_MAP.generated.md` next to this file. Regenerate: `node scripts/provider-extraction/analyze.mjs <marketplace checkout> --json a.json && node scripts/provider-extraction/render-pathmap.mjs a.json`.

Ownership rules used:
- Provider repo owns: the 31 PROVIDER-zone directories of `apps/api/src`, the 37 migrations that touch only provider models, `prisma/split/provider/**`, provider-named integration suites, `apps/widget`, web features my-website / website-domains / provider-application, the provider contract docs.
- Marketplace keeps: discovery, search, ranking, reviews, growth/attribution, patient products, Control Center (ops) as the shared admin console calling owner APIs, the patient web and mobile apps, 17 mixed migrations (referenced by the provider baseline, not copied).
- Shared package (not copied into provider history; temporary bridge only): the 43 SHARED directories (auth, passport, pay, comms, messaging, webhooks, control-plane, outbox, prisma kernel, common...). Each must become a pinned versioned package or a signed API before cutover. See section 2 blockers.
- Specialist repos (Clinic, Pharmacy, Lab, Radiology, Dental, Nurse) keep clinical and operational records. Provider repo gets orchestration only (order intent, partner client, booking coordination). `hybrid-domains.json` states the proposed split for telemedicine, homecare, imaging, pharmacy, lab, dental, verticals, professional, catalog, booking, kiorly. These are PROPOSALS for sign-off.

## 2. History-preserving extraction (FIXTURE_TESTED on the rehearsal tree)

Method: `git filter-repo` is not installed (and installing it was not authorised), so the script uses the built-in `git filter-branch --index-filter` with the keep list produced from `classification.json`. `git subtree split` cannot take 112 disjoint prefixes, so it was rejected. Provenance: every rewritten commit gets trailers `Original-Commit: <sha>` and `Original-Repo: mshall/kiorly-marketplace`; `.extract-meta/provenance.tsv` maps new sha, original sha, author, date, subject. The clone has no remote and push disabled; published history is untouched.

Rehearsal source: there is no single branch carrying the whole stack, so a local integration branch was built from `#432` (design, ports; contains #425 #428 #431) plus merges of `#429` (data split), `#427` (runtime), `#430` (CI) on base `521ad811` (clean merges; merging the same tips onto today's origin/main conflicts in `app.module.ts` and `imaging/*`, a job for the merge agent, not changed here). Integrated tip `0ba9c1be` is local only.

Bridge: a provider tree cannot compile alone because provider modules import 133 shared module pairs. The rehearsal adds ONE separate commit (`chore(bridge)`) with the shared and dependency-only directories plus repo-level folders that specs read, from the same source commit. This is not provider-owned code and must shrink to zero.

Results: see `REHEARSAL_RESULTS.md` (431 of 1,490 commits kept with provenance; clean-clone typecheck and build PASS, unit 451/465 suites pass of which 4 failures equal the baseline; scan clean; cross-repo check 72 X3 and 425 X5 to burn down).

### Blockers found (each is a launch-gate item)
1. Shared code still imported: provider modules import SHARED modules directly (hundreds of imports); SHARED imports provider modules (R3: ai-gateway, enterprise-ops, health, market, ops, pay, relationships). Needs versioned packages (`@kiorly/platform-*`) or signed APIs. 
2. R1-R6: baseline entries on the rehearsal tree: R1 36, R2 147, R3 14, R4 158, R5 0, R6 0 (355 total; differs from the design document's 443 because the ports PRs reduced R1/R3). 17 R1 and 37 R2 entries sit inside provider modules. After removal the simulated marketplace tree has 72 X3 import breaks and 425 X5 table accesses into provider-owned tables (cross-repo check).
3. Prisma schema split: one `schema.prisma` with 572 models; 97 are PROVIDER-owned (95 placed in the provider database, 2 on PLATFORM). Several look misowned (CommsTemplate, MasterOrganization, IdentityRegistration, ReconciliationRun, WhatsappTemplate, SubscriptionCreditLedgerEntry, FamilyShare, SafetyAlertAction, KiorlyPlanPriceProposal): ownership review before the schema moves. The extracted tree still carries the full schema.
4. Contracts packages: vendored tarballs `@kiorly/contracts` 1.91.1, engines 0.26.0, erx-core 0.6.0, patient-identity 0.5.0, pay-contract 1.4.0 are pinned in-repo (`vendor/*.tgz`, `file:` deps). Pinned and clean-checkout safe, but not registry-versioned: the new repo needs the same tarballs copied or published to a private package feed (GitHub Packages storage on Free is small; decide).
5. Hidden sibling paths: `apps/api/tsconfig.json` has `rootDir ../..`; unit specs of SHARED modules import `../../../../tools/synthetic`, `tests/oracle` and `apps/ops/...`; a dozen drift-guard specs read root `scripts/`, `Docs/`, `platform/`, `apps/web`, `apps/ops`. They pass only with those folders bridged, and the web/ops guards cannot pass without those apps.
6. Hidden workspace dependency: `apps/api` uses `qrcode` types that resolved only because `apps/web` declares `@types/qrcode` (hoisting). Fixed in the overlay by declaring it in `apps/api`.
7. `service-bootstrap.ts` imports `marketplace-search` (a root file, invisible to the module scanner); the provider repo needs its own bootstrap. Overlay removes it.
8. `app.module.ts` imports every module; the provider repo needs its own AppModule (overlay filters it: 19 roots dropped). Generated tables (`module-zones.generated.ts`, `service-dependencies.generated.ts`, route map) must be regenerated in the new repo.
9. Naming: bridged tree contains legacy-name artefacts (`kiorex-api.v1.openapi.json`, `KIOREXPAY_*`); the naming gate must pass in the new repo without exceptions. Rename additively before cutover.
10. Gitleaks: no gitleaks binary here; a regex scan was used. The new repo needs its own gitleaks run and baseline (fixture strings in secret-detector specs are known false positives).
11. Dependency-only roots (growth, trust, feedback, medical-travel, rx-relay, diagnostics, seo-settings, availability) are loaded by the provider service only for Nest DI; 11 more marketplace directories are pulled by import. They are the R1/R3 debt in one list.
12. Mixed integration suites (booking with growth etc.) and 15 suites named for another owner need splitting; 176 suites are unlabelled.

## 3. CI for the new repo (DESIGN, templates committed under `scripts/provider-extraction/new-repo/`)

Free-only rules: ubuntu-latest only; no larger runners, no macOS/Windows, no paid actions, no self-hosted runners, no personal devices, no org, no plan change, repo stays private (never made public to buy minutes).

Honest limits (published GitHub Free plan numbers; the account's remaining balance is UNVERIFIED): private repositories on Free draw from one pool of 2,000 Actions minutes per month for the whole personal account (the 8 existing private repos share it), 500 MB of Actions/Packages storage, 10 GB cache per repo. Public repos (marketplace, workspace, clinic) do not consume that pool, so moving provider CI from the public marketplace repo into a private repo CHANGES the cost profile from free-unlimited to a finite shared budget. Impact and controls:
- PR run budget about 8 runner minutes (static 3 + typecheck/unit 5; integration selected only when src/test changed, one shard); main runs full with two shards (about 25 minutes). At that rate the pool supports roughly 150 PRs plus 30 main runs a month before other private repos' use. Measure after the first week; UNVERIFIED until then.
- Superseded PR runs cancel (same PR, same workflow only); main runs never cancel; docs-only PRs run only `static`+`api` skips by selection; `ci-required` always evaluates.
- If the pool is exhausted: checks stay queued or fail closed, work continues locally (`npm run typecheck`, `test:unit`), merges stay blocked, no paid fallback.
- Free private repos cannot enforce branch protection, rulesets, environment protection rules or merge queue (documented plan restriction; UNVERIFIED for this account until the repo exists). So `ci-required` is a coordinator-checked gate, not a server-enforced rule. Residual bypass: the owner can push to main. Mitigations: the release workflow re-checks that `ci-required` succeeded on the exact sha, the OIDC trust accepts only the main ref, and production has no role at all.
- Reusable workflows shared from a private repo are a plan feature to verify; default is pinned synchronized copies from this workspace (`scripts/provider-extraction/new-repo/`), parameterised by owner.

Workflows (templates): `ci.yml` (changes, static, api, integration, widget, `ci-required` aggregate), `release.yml` (manual, disabled until `PROVIDER_RELEASE_ENABLED=true`, immutable release manifest with image digest, lock hash, contracts version; keeps previous manifest for rollback), `changed-areas.mjs` (zone-aware selection; lockfile, vendor, prisma, boundaries, auth, pay, workflows, shared bridge, root files => full), `ci-required.test.mjs` (negative tests of the real aggregate script: 10 cases, FIXTURE_TESTED 10/10).

Affected-only selection: partial scope only when every changed file is under provider src/test or the widget; any doubt is full. Compare against full runs on historical changes before trusting it (not done; UNVERIFIED).

### OIDC role scope for the new repo identity (DESIGN, IAM not changed)
- One role in the existing AWS TEST account: `kiorly-provider-services-test-deploy`, created through the existing `ci-oidc` tofu module (exact `StringEquals`, no wildcards).
- Trust: audience `sts.amazonaws.com`; subject exactly `repo:<owner>/kiorly-provider-services:ref:refs/heads/main` (owner parameterised, today `mshall`). No `pull_request` subject, no environment subject (environments with protection are unavailable on Free private), no tag wildcard. Session max 1 hour.
- Permissions (resource-scoped): ECR push/pull for repository `kiorly-provider-services` only; update the single TEST provider service and task definition; read SSM/Secrets Manager by reference under `/kiorly/test/provider/*`; CloudWatch logs for that service. No `iam:*`, no `*` resources, no production account, no other repos' roles.
- PR jobs get no AWS credentials. Secrets by reference only; none in the repo.
- Review point: the existing marketplace TEST role keeps its own trust; the new repo never assumes it.

## 4. Cutover plan (DESIGN; no date set, founder gives the window)

Preconditions (all must be true, evidence recorded): marketplace stack PRs #418-#432 merged in order; R1, R2, R3, R5, R6 = 0 and R4 = 0 for provider paths (zero grandfathered entries); `cross-repo-check` X1-X5 = 0 against the real marketplace tree; shared dirs replaced by pinned packages or signed ports (bridge list empty); every port REMOTE flag verified in TEST with real callers and receivers; data-split parity and role enforcement observation complete (14-day TEST evidence, not faked); new repo CI green (ci-required) and gitleaks clean; previous marketplace digest recorded.

Timeline (T0 = freeze start, proposed 48 hours; founder picks the date):
1. T-7d: broadcast plan in the mailbox (FYI to all), claim `FREEZE provider paths` row, list the provider keep paths.
2. T-24h: mailbox REQUEST/NOTICE to every active agent and `gh pr comment` on every open PR touching provider paths: freeze starts at T0; finish, or rebase onto the new repo after cutover. Answer window 24 hours minimum.
3. T0: freeze. A `freeze-guard` check in marketplace CI fails PRs touching provider paths while the freeze marker exists (procedural on Free: owner can bypass; claims table is the control).
4. T0+1h: run `extract.sh` at the frozen sha; run `verify.sh`; diff provenance count against the commits touching keep paths; scan; founder/coordinator says create the repo; create it private; ONE initial push of `provider-history` + bridge-free `main`; no force-push ever.
5. T0+4h: new repo CI green; release workflow deploys the immutable image to AWS TEST as an independent service (marketplace not rebuilt or restarted).
6. T0+8h: synthetic canary route (one provider journey: apply, provision, publish site, hold/confirm booking) parity-compared with recorded baseline responses from the monolith provider role; Marketplace absent from the network for the provider journeys.
7. T0+24h: switch the rest of TEST by gateway route; observe; N and N-1 consumer checks in both deployment orders.
8. T0+48h: unfreeze. Provider code stays in marketplace (dead, not routed) until the observation period passes. A separate PR then removes provider paths from marketplace; its CI runs the cross-repo check so a false zero is impossible. Retirement of legacy tables is a separate, separately approved step.
Stragglers: provider changes merged to marketplace after T0 are replayed with `git format-patch <base>..HEAD -- <keep paths> | git am` into the new repo.

Rollback boundary: (a) before the removal PR: flip the gateway route back to the marketplace provider role (minutes, no data move, port REMOTE flags OFF = in-process); (b) after the removal PR: `git revert` it and redeploy the recorded marketplace digest; the new repo release manifest of the previous version stays deployable; data stays single-writer fenced with legacy read-only retained. Never delete original data; never rewrite published history.

## 5. Cross-repo architecture test (prevents false zero)

`scripts/provider-extraction/cross-repo-check.mjs` runs on BOTH checkouts. X1 every manifest module exists in exactly one repo (lost or duplicated source fails); X2 scanned file floors (a scanner pointed at an empty tree fails); X3 marketplace code importing a provider module; X4 provider-owned code importing a marketplace module; X5 either side touching a table owned by the other (Prisma delegate access). The manifest (`extraction-manifest.json`, generated by `analyze.mjs --manifest`) lists bridgeDirs/bridgeTables that may only shrink. `--self-test` fixtures prove each rule fails on a deliberately bad tree and the good tree passes (8/8 FIXTURE_TESTED). **Package-owned modules (V20.2 Finding A):** a module may leave both repos only through an explicit manifest registration (`approvedPackages` + `packageOwnedModules`: package, version range, entry file, exported symbols, consumers). X1 then verifies against the package checkout (`--platform <kiorly-backend-components dir>`): approved package, matching package name, version inside the registered range, entry file present, every registered export present, no duplicate directory or second owner, every consumer's `libs.lock.json` platform version inside the range, and no consumer import of an undeclared symbol. Without `--platform` the registered module FAILS (fail closed); an unregistered module that vanished still reads as "NEITHER repo"; importing a repository-owned module name through `@kiorly/platform` is an unregistered relocation. Regression tests: `scripts/provider-extraction/cross-repo-check.test.mjs`. Scanner limits: static relative imports and Prisma delegate calls; raw SQL, dynamic requires and Nest DI by string token are blind spots (use the data-split raw-SQL pass and the per-role boot test).

## 6. Commands

```
# rehearsal (read-only against the source; output must be under _worktrees/kiorly-provider-services/)
scripts/provider-extraction/extract.sh --src <marketplace checkout> --ref <branch|sha> --out <new dir>
scripts/provider-extraction/verify.sh <extract dir> <marketplace checkout> <log dir>
node scripts/provider-extraction/scan-export.mjs <extract dir> --refs provider-history --keep-regex-file <extract dir>/.extract-meta/keep-regex.txt --details <file outside any repo>
node scripts/provider-extraction/cross-repo-check.mjs --self-test
node --test scripts/provider-extraction/new-repo/.github/ci/ci-required.test.mjs
```
