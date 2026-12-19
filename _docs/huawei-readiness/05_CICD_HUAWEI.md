# 05 CI/CD for Huawei Cloud: how workflows deploy there

Written 19 Dec 2026. Design only; nothing deployed; no Huawei login. DOC_CLAIM = from public Huawei documentation (read through a web search, not tested). Deploy hold: no production deploy until the founder says go.

## 1. Principles

1. One deploy at a time per environment: GitHub `concurrency` group `kx-deploy-production`, `cancel-in-progress: false` (the reusable workflow already does this per environment; the services workflow of PR #427 shares the group `deploy-kx-test-platform` for TEST: use the same pattern with a separate production group, never one group for both).
2. No long-lived cloud keys in CI. Today `reusable-build-deploy.yml` uses `HUAWEI_AK`/`HUAWEI_SK` secrets (an interim push-only user). Target: GitHub OIDC token exchanged for short-lived Huawei credentials.
3. Production deploys are `workflow_dispatch` only, from `main`, in a GitHub Environment named `production` with required reviewers (the founder). No push-triggered production deploy. A production deploy workflow does NOT exist yet and must not be created until the founder lifts the hold.
4. Hosts pull releases (pull-based `deploy_mode=poll`: the host polls an OBS bucket every minute), so CI needs write access to OBS and SWR only, never access to the hosts or databases.
5. Plans in CI are read-only and show a diff; `tofu apply` is never run from CI for production (RUNBOOK rule): a human applies.

## 2. OIDC to Huawei (DOC_CLAIM, UNVERIFIED)

Public Huawei documentation describes: an IAM identity provider of protocol OpenID Connect (issuer `https://token.actions.githubusercontent.com`), a trust agency with least-privilege permissions, and the API `AssumeAgencyWithOIDC` that returns temporary credentials to a caller presenting a valid OIDC token without any Huawei credential. GitHub's side: request an ID token (`permissions: id-token: write`) with an audience, then call the exchange. Huawei has no official GitHub Action for this that was found, so a small custom step (curl to the exchange endpoint, export the returned AK/SK/security token as masked step outputs) is expected. Trust conditions must pin: repository, branch `refs/heads/main`, GitHub Environment `production`, and the audience, so a fork or another repo cannot assume the agency. The agency permissions: SWR push to the named organisation, OBS put on the deploy bucket, nothing else. Verification steps when the account exists: (a) create the IdP and agency in the console, (b) a throwaway workflow in a private repo exchanges the token, (c) confirm the credentials expire (about one hour), (d) negative test from a non-`main` ref is refused. Until (b) to (d) pass, the interim IAM user keys stay in the GitHub Environment secrets with push-only rights and a 90-day rotation. Public repos must not hold the issuer thumbprint or agency ids: variables go in GitHub Environment variables, not in the repo.

## 3. Pipeline shape

| Stage | Trigger | What | Credentials |
|---|---|---|---|
| CI (PR) | pull request, path-filtered per zone (PR #419) | typecheck, unit, integration against private DB, boundary lint, data-split check | none |
| Build and push | `workflow_dispatch` on `main`, Environment `production` | build the platform image once; thin layers `<sha>-marketplace`, `<sha>-provider` (PR #427 pattern); `docker buildx` for the architecture the hosts need; push to SWR | OIDC short-lived (target) or interim keys |
| Scan | before push | image scan (SWR scan on push is enabled by module), `npm audit` high gate, gitleaks | none |
| Release bundle | same run | compose files, env templates (names only), manifest of tags | OBS put |
| Apply on host | automatic (pull) | host polls OBS, pulls images by tag, `docker compose up` for the profile, runs `kx-guard-otp.sh`, health check, keeps the previous release for rollback | host agency (read OBS, read CSMS, pull SWR) |
| Post-deploy | same run waits | smoke subset (health, `/service`, one read path), then marks the release verified | none |
| Rollback | `workflow_dispatch` input `release_tag` | writes the previous manifest to OBS; the host reverts within a minute | OBS put |

Migrations: additive only; applied by the one service role that owns migrations (`PRISMA_MIGRATE_ON_BOOT` on exactly one container per database); the split databases use `prisma migrate deploy --config prisma/split/<db>.config.ts`. A migration that is not backward compatible with the previous release is refused in review.

## 4. Architecture of images

The hosts are arm64 today (`ubuntu-24.04-arm` runners). If the Cairo region offers only x86 flavors, set the reusable workflow `platforms: linux/amd64` and runner `ubuntu-24.04`; run the full smoke suite on the first amd64 image. This is a one-day task but must be known before the first production build (06 item T-07).

## 5. Environment variables and secrets in GitHub (names, no values)

Environment `production`: `HUAWEI_REGION`, `KX_REGISTRY` (SWR address), `OBS_DEPLOY_BUCKET`, `HUAWEI_OIDC_AGENCY` (variables, not secrets); interim only: `HUAWEI_AK`, `HUAWEI_SK` (secrets, push-only user). Required reviewers: the founder. Branch protection is not used (founder rule: GitHub Actions CI only, merge when green); the environment gate is the control.

## 6. Deploy hold

A repository variable `DEPLOY_HOLD=true` in the `production` environment, checked by the first job (fails fast with a clear message). The founder sets it to `false`. It exists to make "deploy hold until the founder says go" mechanical, not remembered. Not created yet (no production workflow exists); the template belongs to the workflow PR the founder approves.

## 7. What is READY and what is not

READY: design, step list, principles. FIXTURE_TESTED: none (no workflow was added or run). BLOCKED_ON_FOUNDER: account, IdP creation, reviewers, hold lift. BLOCKED_ON_SEPARATION: the services build workflow of PR #427 must merge first.
