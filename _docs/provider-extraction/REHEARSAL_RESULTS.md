# Provider extraction rehearsal: results (19 Dec 2026)

Evidence: FIXTURE_TESTED = run on the isolated local copy only. Nothing deployed, pushed to a new remote, or merged. Companion: `RUNBOOK.md`, `PATH_MAP.generated.md`.
Environment: macOS, Node v24.15.0 / npm 11.12.1 (repo `engines` asks for Node >=26 and npm >=12: EBADENGINE warnings, results are UNVERIFIED on Node 26). Prisma client 7.10.1.

## Source
Local integration branch (not published): `#432` + `#429` + `#427` + `#430` merged on base `521ad811`; tip `0ba9c1be`, 1,490 commits. Locations (all under `_worktrees/kiorly-provider-services/`): `claude-v20-rehearsal-src` (pristine clone, push URL disabled), `claude-rehearsal` (integration branch + baseline), `claude-extract` (script output), `claude-extract-clean` (fresh clone used for verification), `claude-extract-run1`/`-run2` (earlier script runs kept for comparison).

## Extraction (script run 3, ~3 minutes)
| item | value |
|---|---|
| history rewritten | 431 of 1,490 commits kept (git filter-branch, `--prune-empty`); 431 provenance rows (new sha, original sha, author, date, subject); every message carries `Original-Commit` and `Original-Repo` trailers |
| provider-owned files at tip | 504 (apps/api src 374, prisma 40, test 26, widget 16, web features 16, ops provider-ops 6) |
| keep paths | 112 (31 PROVIDER dirs, 37 provider-only migrations, split/provider, 26 provider suites, widget, 3 web features, provider-ops page, 11 contract docs) |
| paths in provider-history outside the keep list, any commit | 0 |
| bridge commit | 1 commit, 2,468 files: 62 shared/dependency-only dirs, apps/api non-src files, root scripts/platform/Docs, tools/synthetic, tests/oracle, 5 pinned vendor tarballs; overlay filters AppModule (19 roots dropped), removes marketplace bootstrap, declares `@types/qrcode` |
| authors preserved | yes (history keeps original author and dates); 12+16 bot-authored commits carried |

## Build and tests: baseline (monolith integration tree) versus extracted tree from a clean clone
| check | baseline (claude-rehearsal) | extracted (claude-extract-clean, `npm ci` from pruned lock) |
|---|---|---|
| typecheck (`tsc --noEmit`) | PASS, 0 errors (27 s) | PASS, 0 errors |
| nest build | not run | PASS |
| unit suites | 498 pass / 4 fail of 502 (5,694 tests pass, 5 fail) | 451 pass / 14 fail of 465 (5,101 pass, 18 fail) |
| lock | existing | `npm install --package-lock-only` prunes to the 2 workspaces keeping the pinned resolutions; `npm ci` PASS |

Failures: the 4 baseline failures reproduce identically (module-boundaries, naming-gate, service-profile generated tables stale after merging four stack tips without regeneration, patient-identity-events). They are integration-merge artefacts, not extraction effects; the merge agent regenerates them. 10 additional failures are specs of SHARED modules that read files outside apps/api and outside the bridge (apps/web, apps/ops locales/routes/workspaces), i.e. cross-app drift guards that need a new home in the platform/contract repo. Run 2, before `scripts/platform/Docs` were bridged, had 22 failing suites: the bridge list is itself a measured blocker list. 37 suites (marketplace-only dirs) are intentionally not carried.
Integration suites (need Postgres) were NOT run: UNVERIFIED. The extracted tree's CI workflow runs them.

## Pre-publication scan (regex scanner `scan-export.mjs`; gitleaks not installed; details kept in `_private-findings`, never in repos)
- provider-history (all 431 commits, 1,300 text blobs, 14.6 MB): 0 key files, 0 data files, 0 large blobs, 0 outside-keep paths; 41 pattern hits, all triaged as test fixtures (30 secret-assignment lines in fixture HMAC secrets, 11 fixture e-mails on `.test` / `.invalid` / `.example.test` domains).
- bridge tree (3,451 blobs): additionally secret-detector specs that contain deliberately fake `AKIA...EXAMPLE` and `sk_live_` strings, 12 `TEST-*.csv` fixtures, one 2.7 MB OpenAPI json: all fixtures, no real credential found. UNVERIFIED for entropy-only secrets: run gitleaks on the new repo before the first push (the source `.gitleaksignore` fingerprints do not carry over).
- Verdict: CLEAN for the provider-owned history under this scanner; bridge tree is not for publication (it is a rehearsal artefact and must be empty at cutover).

## Cross-repo check (simulated post-cutover marketplace = source `apps/api/src` minus the 31 provider dirs)
`cross-repo-check.mjs --self-test` 8/8 PASS (good fixture passes; each of X1 duplicate, X1 lost source, X2 empty scanner, X3, X4, X5 marketplace side, X5 provider side fails as designed). On the real simulated pair: 72 X3 (marketplace code importing a removed provider module: leads->site-plans/partner-onboarding, ops->site-plans/onboarding-import, ai-gateway->booking/catalog/waitlist, diagnostics->lab, trust, feedback, channels, public-site, rx-relay, relationships, medical-travel, common, plus app.module/app.setup/service-bootstrap roots), 425 X5 (table accesses by marketplace/shared code to provider-owned tables: ops 79, growth 71, organization-registry 23, passport-v2-g4 22, medical-travel 21, diagnostics 20, ...), 0 X4. This is the work list that must reach zero before the removal PR; today it is non-zero by design (the check would fail the removal PR).

## CI templates
`ci-required.test.mjs` 10/10 PASS (green PR, static failed, api cancelled, always-on skipped, selected-but-skipped, selected-but-cancelled, unselected-and-skipped passes, unselected-but-ran fails, missing job fails, main must select everything). `changed-areas.mjs` spot-checked (docs, provider src, lockfile, widget, app.module). Workflows YAML parse OK; never run on GitHub (UNVERIFIED).

## Not done
Remote repository creation, first push, TEST deploy, canary parity, N/N-1 deployment-order test, integration suites, gitleaks, real minutes measurement, cutover.
