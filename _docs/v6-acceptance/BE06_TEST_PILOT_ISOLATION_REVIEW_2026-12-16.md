# BE-06 Clinic TEST vs Pilot isolation review (16 Dec 2026)

**Status: REVIEW ONLY — gate NOT MET.** No workflow was dispatched, re-run or triggered. No GitHub,
AWS, DNS or other hosted service was called, and no credential was used. Only this new workspace
document was written; the Clinic checkout was read-only.

**Snapshots reviewed (16 Dec 2026, ~23:20 +04):**

- Clinic checkout `kx-depth/v6-clinic-entitlement-limits`, detached HEAD `e2e3d6ba`
  (`main` tip recorded in register checkpoint 36, `CLOSURE_REGISTER_V6.md:112`).
- Workspace branch `swarm/be06-isolation-review`, base `0735722c`.

**Citation convention.** Clinic-repo paths (`.github/...`, `infra/...`, `scripts/...`, `Docs/...`,
Clinic `_docs/...`) are relative to the Clinic checkout. Workspace paths (`infra/...`, `_docs/...`,
`.github/...`) are relative to this workspace. `CLOSURE_REGISTER_V6.md` means
`_docs/v6-acceptance/CLOSURE_REGISTER_V6.md`.

**Register rows reviewed (no register edit made):**

- **BE-06** — `CLOSURE_REGISTER_V6.md:141`: "TEST vs Pilot isolation proof | Clinic main push
  deploys Pilot unless `[skip ci]` | clinic + workspace | Critical | workflow permissions | auditable
  dry-run proving TEST promotion cannot touch Pilot | dry-run evidence + workflow review | ...
  NOT_STARTED | write dry-run check; hold unsafe merges". This document is the workflow-review
  evidence only; the dry-run was not executed (see §8) and the row stays open.
- **BE-05** — `CLOSURE_REGISTER_V6.md:140`: deploy run `49692360015` SUCCESS on `d65e1e59` is recorded
  as `DEPLOYED_TEST` "founder-triggered", while checkpoints 3, 4 and 6 call the same run the Clinic
  Pilot / live-Clinic deploy (`CLOSURE_REGISTER_V6.md:48-54`). The same pipeline is both "TEST" and
  "Pilot" in the records.
- **S08** — `CLOSURE_REGISTER_V6.md:162`: hosted E01 browser evidence (synthetic bookable tenant,
  strict drivers), `BLOCKED`. It is not an isolation control and is unaffected by this review; its
  `BLOCKED` status is unchanged and it neither helps nor hurts BE-06.

---

## 1. Bottom line

1. **Yes — a Clinic `main` merge/deploy can reach the live Pilot.** A push to `main` whose final
   head commit message does **not** carry a GitHub skip keyword runs `Deploy to AWS`
   (`.github/workflows/deploy-aws.yml:26-29`), which assumes `secrets.AWS_DEPLOY_ROLE_ARN`
   (`:182-193`) and runs `cdk deploy --require-approval never` against the single Clinic CDK stack
   `kiorly-clinics-management` (`scripts/cicd-deploy.sh:94-107`, `platform/data-cells.json:11-21`).
   That stack is the live Clinic serving the real organisation — what the register calls the Clinic
   Pilot (`CLOSURE_REGISTER_V6.md:20`, `_docs/depth-master/E_LIVE_RENAME_RUNBOOK.md:12-14`).
2. **`[skip ci]` does suppress the automatic push run** when it is in the final commit message of the
   push to `main` (GitHub-native skip; the workflow does not parse it). But it is a commit-message
   convention, not an access control: it does nothing for `workflow_dispatch`, for a re-run of an
   older run, or for a merge/squash commit whose new message omits the token.
3. **There is no separate TEST Clinic deployment to promote.** `clinics.test.kiorly.com` is a second
   CloudFront front door onto the same live Clinic App Runner and legacy distribution
   (`infra/tofu/modules/clinic_link/main.tf:1-7,58-115`), and the live stack is itself wired with
   `infra/config/kx-test.json` (test Passport, test platform API, test webhook sink, `/kx/test/clinic`
   secrets). So "TEST promotion cannot touch Pilot" is not merely unproven: with the current
   topology it is **false** — there is one backend and it is the live one.
4. **BE-06 remains open.** Suggested label: `BLOCKED` (no isolation boundary exists to test; trigger
   hardening not in place). It must not be marked `DONE`.

---

## 2. What "Pilot" means in these records

The word "Pilot" is used for the live Clinic, while the separately provisioned `kx-pilot`
environment does not exist yet:

- The register calls the deployed Clinic "Clinic Pilot" (`CLOSURE_REGISTER_V6.md:20`). The
  workspace runbook calls the live-pilot database Dr Ahmed's data and says never touch it
  (`_docs/depth-master/E_LIVE_RENAME_RUNBOOK.md:12-14`).
- `_docs/environments/ENVIRONMENTS.md:28-35` — `test` (kx-test): "the live Clinic already exists",
  data class "synthetic, plus one designated real organisation (Dr Ahmed Shall, Clinic only)";
  `pilot` (kx-pilot): "Not yet" provisioned. `:100-110` repeats that kx-test is **not** purely
  synthetic and holds the real organisation; pilot and prod belong in a separate, not-yet-decided
  production account (`REPLACE_WITH_PROD_ACCOUNT_ID`).
- `_docs/environments/ENVIRONMENTS.md:194-206` — the design is "pilot is a hostname set plus a tenant
  cohort on the production plane, not a second stack", sharing the production DB/IdP/KMS.
- Registry (`_docs/environments/SERVICE_URL_REGISTRY.md:64,83`): `clinics.pilot.kiorly.com` is
  `planned`; the only **live** Clinic host is the legacy `d92iz83i79c05.cloudfront.net` with the real
  organisation, distribution `E1DE0H2K3M17YL`, account `990597228737`, `eu-central-1`. The registry
  also shows the custom host `clinics.test.kiorly.com` was added to that same distribution
  (`:83`, "the custom name is added to the same distribution").
- Workspace `infra/tofu/envs/pilot/terraform.tfvars`: `aws_account_id =
  "REPLACE_WITH_PILOT_AWS_ACCOUNT_ID"` (`:5`), the service map has **no** `kiorly.clinics` entry
  (`:10-18`), and `clinic_distribution_id = ""` (`:63`). The Clinic repo has no pilot workflow at
  all (§3).

**Definition used below:** "live Pilot" = the only live Clinic deployment, CDK stack
`kiorly-clinics-management` in AWS account `990597228737` (`eu-central-1`), reached via the legacy
CloudFront host and `clinics.test.kiorly.com`. No evidence in these checkouts shows a
`clinics.pilot.kiorly.com` deployment.

---

## 3. Workflow trigger and target inventory (Clinic `.github/workflows/`)

Every workflow in the Clinic repo was read. Only `deploy-aws.yml` has an automatic (`push`) trigger;
all other `push:` blocks are commented out. There is no `workflow_run`, tag or scheduled deploy.

| Workflow | Trigger (file:lines) | Environment / target | Can deploy the live Clinic? |
|---|---|---|---|
| `deploy-aws.yml` ("Deploy to AWS") | `push` branches `[main]`; `workflow_dispatch` with `deploy_scope` input (`:26-37`); **no `paths` filter**, **no `environment:`** | CDK stack `kiorly-clinics-management`, `eu-central-1`; OIDC `secrets.AWS_DEPLOY_ROLE_ARN`, documented as `arn:aws:iam::990597228737:role/GitHubAction-AssumeRole` (`:14-16,182-193`) | **YES — automatic on push, and manual** |
| `deploy-aws-kiorex.yml` ("Deploy to AWS (Kiorex)") | `workflow_dispatch` only; `push: kiorex` commented out (`:15-19`) | Second CDK pipeline in the "Kiorly" account using `AWS_KIOREX_*` secrets; refuses account `990597228737` (`:86-93`) | No (manual only, other account, explicit refusal of the production account) |
| `deploy.yml` ("Deploy (OpenTofu - staging)") | `workflow_dispatch` only; push commented (`:9-16`) | `environment: staging` (`:33`), OpenTofu stack `infra/tofu/live/staging/frankfurt/kiorly-clinic` (`:28`); account `599243104052`, `domain = ""` → CloudFront default host (`infra/tofu/live/staging/frankfurt/kiorly-clinic/terraform.tfvars:1,36,50`) | No — a different (staging) OpenTofu stack, manual only |
| `release.yml` ("Release (OpenTofu - production)") | `workflow_dispatch` only (tag input); push commented (`:9-16`) | `environment: production` (`:33`), OpenTofu stack `infra/tofu/live/prod/frankfurt/kiorly-clinic` (`:28`); `domain = "app.kiorly.com"`, `nurse.kiorly.com` (`infra/tofu/live/prod/frankfurt/kiorly-clinic/terraform.tfvars:37,53-54`); account placeholder intentionally invalid (`:1`) | No — the OpenTofu production stack is unapplied/unprovisioned (fails validation until the account is decided, `infra/tofu/README.md:49-50`) and is not the live CDK stack. Manual + approval-gated. |
| `drift.yml` | `workflow_dispatch` only; nightly `schedule` commented (`:6-9`) | `tofu plan -detailed-exitcode` with read-only `tofu-plan` role; matrix env default `["staging"]` (`:23,32-45`) | No — plan only, no apply |
| `infra-plan.yml` | `pull_request` on paths `infra/tofu/**`, `platform/**`, itself (`:7-12`) | `tofu plan` with read-only `tofu-plan` role; matrix env default `["staging"]`; comments the plan on the PR (`:65-94,96-107`) | No — plan only, no apply, PR-triggered |
| `ci-test.yml` | `pull_request` → `main` (`:4-8`) | Calls reusable CI (`:17-20`) | No |
| `ci-test-reusable.yml` | `workflow_call` (`:4-5`) | Ephemeral `postgres:16-alpine` service container, synthetic secrets, `NODE_ENV: test` (`:34-56,136-150`); no AWS credentials | No |
| `pr-synth-build.yml` | `pull_request` → `main`, path-filtered (`:4-15`) | CDK synth + web build; `contents: read` only, "no AWS credentials" (`:1,17-18,29-54`) | No |
| `security-scan.yml` | weekly `schedule` + `workflow_dispatch` (`:9-12`) | gitleaks / semgrep / npm audit; `contents: read` only (`:14-15`) | No |

Notes on the two non-live OpenTofu apply workflows (`deploy.yml`, `release.yml`):

- Both are `workflow_dispatch` only and use `environment:` (`staging` / `production`); whether the
  GitHub environments actually have required reviewers is a repository setting not visible offline.
- Their "is this stack enabled?" gate (`deploy.yml:50-55`, `release.yml:50-55`) greps for
  `^enabled_never_matches\s*=\s*false`, a variable that does not exist in the tfvars, so the gate
  always resolves to `enabled=true`. It is not a safety-off switch. Since both are manual-only this
  does not create an automatic path to the live Clinic, but an operator dispatching them should not
  rely on the gate.
- Neither workflow targets a "pilot" host or the live CDK stack. `infra/tofu/README.md:64-67`
  confirms all OpenTofu apply workflows are `workflow_dispatch`-only "until the founder approves the
  first deploy".

---

## 4. The one automatic deploy: `deploy-aws.yml` end to end

1. **Trigger.** `on: push: branches: [main]` and `workflow_dispatch` (`:26-37`). There is no path
   filter at the workflow level, no `environment:` on any job, and no actor/association condition.
2. **Scope classification.** Job `changes` always runs and calls
   `scripts/detect-deploy-scope.sh` (`:52-123`). That script:
   - defaults to **full** when there is no usable base SHA (first push / rewritten history)
     (`scripts/detect-deploy-scope.sh:25-31`);
   - maps `apps/api/*|packages/*|platform/*` → API (`:43-46`), `apps/web/*` → web (`:47-49`),
     `infra/*|scripts/cicd-*|Dockerfile*` → infra (`:50-52`), lockfiles/manifests → all (`:53-58`),
     `.github/workflows/deploy-aws.yml|ci-test-reusable.yml|.github/actions/*` → full gate (`:59-64`);
   - treats only `Docs/*|.cursor/*|*.md|apps/docs/*` as no-deploy (`:65-67`) and **any unknown path**
     as `OTHER=true` → full (`:68-71,78-81`);
   - sets `deploy=true` whenever scope is not `skip` (`:91-94`).
   So every non-doc change, and any change to workflows, infra, scripts or an unrecognised path,
   sets `deploy=true`. A docs-only push still starts the workflow, but the `deploy` job is then
   skipped.
3. **CI gate.** `ci_test` (reusable, ephemeral Postgres, no AWS) runs for scope `api|full`
   (`:126-135`); `ci_web` runs for web-only (`:138-155`). `deploy` requires at least one succeeded
   and neither relevant failure, and `needs.changes.outputs.deploy == 'true'` (`:157-164`). Failing
   CI prevents deploy; passing CI is the only condition.
4. **Credentials / account.** `deploy` job (`:157-169`) has `id-token: write`, `contents: read`, and
   no GitHub Environment. It checks `secrets.AWS_DEPLOY_ROLE_ARN` is present and assumes it via
   OIDC (`:182-193`). The workflow header documents that role as
   `arn:aws:iam::990597228737:role/GitHubAction-AssumeRole` (`:14-16`). Workspace records confirm
   that ARN is the Clinic OIDC role and is shared with the other products' kx-test deploys
   (`_docs/environments/GITHUB_ACTIONS_KX_TEST_DEPLOY.md:37,47-48`). Unlike
   `deploy-aws-kiorex.yml:86-93`, `deploy-aws.yml` has **no** account check.
5. **Deploy steps.** `bash -x scripts/cicd-deploy.sh` (`:200-211`). The script reads the AWS account
   from `sts get-caller-identity` (`scripts/cicd-deploy.sh:20`), builds the web SPA, synthesises and
   runs `cdk deploy --app cdk.out --require-approval never` (`:69-71,94-107`), waits for the App
   Runner update, then runs the post-deploy seed (`:110`; also `deploy-aws.yml:221-230`) and the
   smoke script against the stack's `AppUrl` (`deploy-aws.yml:232-237`;
   `scripts/cicd-post-deploy-smoke.sh:18-30,59-78`, using a real account login from secrets
   `:7-12`).
6. **What is updated.** `infra/src/main.ts:8-21` resolves the stack from
   `platform/data-cells.json:11-21`: `frankfurt` → stack `kiorly-clinics-management`, region
   `eu-central-1`. There is no environment or stack-name input. The stack owns one RDS PostgreSQL
   instance `clinic` (`infra/src/kiorly-clinics-management-stack.ts:179-202`), one App Runner API
   service (`:383-462`), the CloudFront distribution and web bucket (`:466-592`), the retained
   `ApiUploadsBucket` holding tenant uploads (`:85-102`), and a generated JWT secret (`:151-160`).
   App Runner is started with `PRISMA_MIGRATE_ON_BOOT=true` (`:413`), so every deploy runs Prisma
   migrations on boot against that same database. `AppUrl` is the CloudFront distribution domain
   (`:579-582`).
7. **History.** `git log -- .github/workflows/deploy-aws.yml` in the Clinic checkout shows
   `9f80162e` (20 Nov 2026) "make legacy CDK deploy-aws workflow_dispatch-only (no deploy on push)",
   then `d6ba046a` (21 Nov 2026) "Re-enable Deploy to AWS on push to main." and `74e04dfa`
   (24 Nov 2026) adding the path-scoped build. The automatic push deploy is a deliberate current
   state, not an accident.

---

## 5. `[skip ci]`: what it suppresses and what it does not

The workflow does not read or test for `[skip ci]` anywhere; every occurrence found in the reviewed
Clinic workflow, infra, script and doc trees is prose in docs/handoffs (e.g. `AGENTS.md:7`,
`README.md:20`, `Docs/PROJECT_OVERVIEW.md:919`, `_docs/LLM_HANDOFF.md:44,106,238`). It works only
because GitHub Actions itself does not queue `push`/`pull_request` workflow runs when the **head
commit message** contains a skip keyword.

**Evidence it works (recorded, not re-tested here):**

- Clinic #245 `bae481a2` merged with `[skip ci]` → "no deploy run triggered"
  (`CLOSURE_REGISTER_V6.md:52`).
- Checkpoints 7–36 repeatedly record Clinic merges `[skip ci]` with no deploy
  (`CLOSURE_REGISTER_V6.md:56-112`); the reviewed Clinic tip `e2e3d6ba` carries `[skip ci]`.

**Evidence the absence of it deploys (recorded):**

- Founder merge of #242/#243 at 01:10Z → "triggering a Clinic main deploy run 49690283265 on
  `ae221bbf`" (`CLOSURE_REGISTER_V6.md:39`).
- Deploy run `49692360015` on `d65e1e59` succeeded (`CLOSURE_REGISTER_V6.md:48-54,140`).

**Holes that matter for BE-06:**

1. **Merge/squash commit message.** GitHub evaluates the head commit pushed to `main`. A merge
   commit or squash commit created by GitHub is a new commit; if its message (title/body) omits the
   token, the push deploys even when commits on the PR branch carried `[skip ci]`. Under rebase
   merge the original messages are kept, but the last commit landing on `main` still must carry the
   token. Rule: the token belongs in the **final merge/squash title (or head commit) that lands on
   `main`**, not only in earlier branch commits or a PR body.
2. **`workflow_dispatch` is never skipped.** `deploy-aws.yml:30-37` allows anyone with write access
   to run the workflow on a chosen ref, and the `deploy_scope` input (`auto|web|api|full`,
   `:69-116`) can force a deploy even for a docs-only change. No GitHub Environment protection is
   declared in the workflow file.
3. **Re-run of an older run.** Re-running, e.g., `49692360015` replays the deploy for that old SHA
   against the live stack; the old commit's `[skip ci]` (if any) is irrelevant to a re-run.
4. **Human/format error.** A forgotten token, wrong case/format, or the allowed alternatives
   (`[ci skip]`, `[no ci]`, `[skip actions]`, `[actions skip]`) work too; anything else deploys.
5. **Workflow/infra edits force full scope.** Editing `deploy-aws.yml`,
   `ci-test-reusable.yml`, `.github/actions/*`, `infra/*` or `scripts/cicd-*` is classified `full`
   (`scripts/detect-deploy-scope.sh:50-64,68-71,78-81`). A change to the deploy gate itself merged
   without the token would deploy the live Clinic.
6. **Repository settings are unknown.** Branch protection, rulesets, required checks, environment
   reviewers or org push rules could add another gate, but none is visible in the repo and none was
   queried (§8). The workflow file alone provides no such gate.

`[skip ci]` is written by whoever authors the commit/merge message; it is self-certified, can be
omitted, and cannot be relied on as an isolation proof.

---

## 6. Target hostnames and isolation evidence

### 6.1 Live Clinic: one CDK stack, two hostnames, test-plane wiring

- **Stack / account / region.** `kiorly-clinics-management`, `eu-central-1`, OIDC role documented
  in account `990597228737` (`deploy-aws.yml:14-16`, `platform/data-cells.json:11-21`,
  `SERVICE_URL_REGISTRY.md:83`).
- **Hostnames reaching it.**
  - Legacy CDK CloudFront host `https://d92iz83i79c05.cloudfront.net` (distribution
    `E1DE0H2K3M17YL`) — live, holding the real organisation (`_docs/environments/SERVICE_URL_REGISTRY.md:83`;
    Clinic `Docs/AWS_Cloud_Deployment_Guide.md:27`; Clinic `Docs/ENVIRONMENT_CONFIG.md:84`).
  - `https://clinics.test.kiorly.com` — a second CloudFront distribution in the workspace kx-test
    stack that chains to the legacy Clinic distribution for the SPA and sends `/api/*` and
    `/marketplace/*` directly to the live Clinic App Runner
    (`infra/tofu/modules/clinic_link/main.tf:1-7,58-115`; wired in
    `infra/tofu/envs/test/clinic_link.tf:1-2,33-55`; Terraform input
    `clinic_distribution_id = "E1DE0H2K3M17YL"` and
    `clinic_apprunner_domain = "qdmz9f29cb.eu-central-1.awsapprunner.com"` described as the "live
    Clinic App Runner service", `infra/tofu/envs/test/terraform.tfvars:72-74`). Clinic
    `Docs/ENVIRONMENT_CONFIG.md:84`: "Two hosts, one service."
- **The live stack is wired to TEST.** `infra/config/` contains only `kx-test.json`.
  The CDK stack loads it with `loadClinicEnvConfig(path.join(__dirname, "..", "config"))`
  (`infra/src/kiorly-clinics-management-stack.ts:344-351`), whose default file is `kx-test.json`
  (`infra/src/env-wiring.ts:62`), and injects its values and secret references into the App Runner
  service (`infra/src/kiorly-clinics-management-stack.ts:399-428`). That file says
  `"environment": "kx-test"` and sets (`infra/config/kx-test.json:2-15`):
  - `APP_WEB_URL`, `WEB_BASE_URL`, `WEB_PUBLIC_ORIGIN` → `https://clinics.test.kiorly.com` (`:5,14,15`);
  - CORS allow-list of test hosts plus the legacy host (`:6`);
  - `KIORLY_API_BASE_URL` → `https://api.test.kiorex.com/api/v1` (`:7`);
  - `KIORLY_OIDC_ISSUER` → `https://passport.test.kiorex.com` (`:9`);
  - `KIORLY_OUTBOX_WEBHOOK_URL` → `https://webhooks.test.kiorex.com/api/v1/webhooks/kiorly` (`:10`);
  - patient/home/widget hosts `test.kiorex.com`, `book.test.kiorex.com`, `app.test.kiorly.com`
    (`:11-13`);
  - five secret references all named `/kx/test/clinic` (`:17-37`).

  Clinic `Docs/ENVIRONMENT_CONFIG.md:74-84` states this wiring applies to "the live App Runner
  service and its CloudFront distribution", and that the live stack reads `infra/config/kx-test.json`.
  There is no pilot/prod config file in the repo.

### 6.2 Isolation matrix

| Concern | Evidence of isolation? | Finding |
|---|---|---|
| Separate deploy target / stack / account | **No** | One CDK stack `kiorly-clinics-management` in account `990597228737`; `deploy-aws.yml` has no environment/variant input; the only other CDK workflow (`deploy-aws-kiorex.yml`) is manual, other-account and refuses `990597228737`. OpenTofu workflows target staging/prod stacks that are not the live Clinic. |
| Separate database | **No** | The single stack creates one RDS `clinic` instance (`kiorly-clinics-management-stack.ts:179-202`) holding the real organisation's data. The kx-test tofu env excludes Clinic from its `databases` and `images` (`envs/test/terraform.tfvars:34-35`), and the kx-test deploy script's product allow-list has no clinic product (`infra/tofu/deploy/scripts/deploy.sh:69-71`). There is therefore no separate TEST Clinic database. Any live deploy runs on-boot migrations against the same RDS (`kiorly-clinics-management-stack.ts:413`). |
| Separate secrets | **No** | Live App Runner reads `/kx/test/clinic` references (`infra/config/kx-test.json:17-37`). The workspace standard says pilot/prod should read `/{product}/prod/*` and test `/{product}/test/*` (`_docs/environments/ENVIRONMENTS.md:98,113`); the only Clinic secret set in evidence is the test one. |
| Separate IdP / platform / webhook sinks | **No** | Live stack points at test Passport, test platform API, test webhook URL and test patient/book/home hosts (`infra/config/kx-test.json:7-13`). Real organisation activity is wired to test-plane identity and sinks. |
| Separate flags | **No environment boundary** | Flags are application/DB scoped, not a deployment boundary: the same stack, image and DB serve all tenants. BE-05 records the S01 behaviour flag OFF for the `d65e1e59` deploy (`CLOSURE_REGISTER_V6.md:140`), which limits behaviour but does not stop code or on-boot migrations from shipping. Live flag values were not read in this review. |
| Separate TEST front door only | **No** | `clinics.test.kiorly.com` is a second CloudFront that proxies to the live legacy distribution and the live App Runner (`modules/clinic_link/main.tf:1-7,58-115`). The kx-test release path (EC2 host) deploys platform/passport/pharmacy/lab/radiology/dental and does not manage the Clinic (`_docs/environments/GITHUB_ACTIONS_KX_TEST_DEPLOY.md:9,24,70-71`; `infra/tofu/deploy/scripts/deploy.sh:69-71`), so it is neither a Clinic TEST deployment nor a boundary. |
| A `kx-pilot` environment to isolate from | **Not provisioned** | `envs/pilot/terraform.tfvars:5,10-18,63` (placeholder account, no Clinic service, empty distribution id); `ENVIRONMENTS.md:30,194-206`; `SERVICE_URL_REGISTRY.md:64` (`planned`). No Clinic workflow targets pilot. |
| Policy acknowledgement | Exists, but is not isolation | Clinic `AGENTS.md:7`, `README.md:20`, `Docs/PROJECT_OVERVIEW.md:919`, `_docs/LLM_HANDOFF.md:44,106,238`, `Docs/CLINIC_CLOSURE_2026-12-02.md:40` all state the push-to-main rule and that the live pilot is what deploys. `_docs/environments/ENVIRONMENTS.md:100-106` declares kx-test holds the one real organisation as an "honest note" exception, not a separation. |

**The only existing "TEST Clinic" is a front door onto the live Clinic.** `clinics.test.kiorly.com`
and the legacy host share the same App Runner and the same RDS; the live stack's own configuration
speaks to test Passport/API/webhooks with `/kx/test/clinic` secrets. The workspace design documents
acknowledge that test is not synthetic and that pilot hostnames/account are future work. There is no
"TEST promotion" pipeline for the Clinic; the Clinic `main` merge **is** the live deploy.

---

## 7. What is unknown or blocked (offline review limits)

Nothing below was queried or changed (no hosted calls, no credentials used). Each item can change
the practical risk, but none of them creates the missing isolation boundary.

1. **GitHub repository settings (not in git):** branch protection/rulesets on `main`, required
   checks, merge methods allowed, repository/org Environments and their required reviewers, secret
   names/values (only the name `AWS_DEPLOY_ROLE_ARN` is referenced), whether Actions are enabled,
   and org-level push restrictions. `deploy-aws.yml` itself declares no `environment:` and no
   actor/association condition; whether the repo adds a gate is unknown. Reading it needs a
   read-only GitHub token with admin/repo metadata scope; none was provided and none was used.
2. **AWS live state:** the real value/trust policy of `secrets.AWS_DEPLOY_ROLE_ARN` (the account
   `990597228737` is from a workflow comment and workspace docs, not from an STS call); whether
   stack `kiorly-clinics-management` still resolves to the live App Runner/RDS/hostnames and has no
   sibling Clinic stack; the live App Runner image digest/`WEB_BUILD_ID` and applied migrations.
   Needs a read-only AWS role; none was used.
3. **GitHub skip semantics on this repo were not exercised.** No push, dispatch or re-run was made
   (the task forbids it). The claim rests on GitHub's documented skip-keyword behaviour plus the
   recorded clinic history of runs/no-runs (`CLOSURE_REGISTER_V6.md:39,48-54,140`). The precise
   head-commit behaviour for the repo's allowed merge method is not observed.
4. **DNS/HTTP state:** whether `clinics.test.kiorly.com` and the legacy host currently resolve to
   the expected distributions, and whether any `clinics.pilot.kiorly.com` record exists, was not
   queried; registry status is documentation only.
5. **Out-of-band deploys:** manual dispatches/re-runs after the recorded checkpoints are not
   visible offline.
6. **S08** remains `BLOCKED` on its own prerequisites (synthetic bookable tenant, secrets, strict
   driver harness) and does not provide or depend on Clinic workflow isolation.

---

## 8. What a proper dry-run / negative test would need

### 8.1 Offline static audit (done in this review; zero network, repeatable)

- Enumerate every `on:` block in the Clinic `.github/workflows/*.yml` and read job-level
  `environment:`, permissions, secrets and commands (the tables in §3–§4).
- Resolve the deploy target statically: scope classifier `scripts/detect-deploy-scope.sh`, CDK cell
  `platform/data-cells.json` → stack id, `infra/src/main.ts`, `infra/src/env-wiring.ts` default
  config, `scripts/cicd-deploy.sh` deploy command.
- This establishes the *declared* behaviour; it cannot see repository settings or cloud state.

### 8.2 Read-only live verification (needs read-only access; NOT done here)

No writes, no dispatch, no rerun:

- **GitHub read-only API:** list `deploy-aws.yml` runs with `event`, `head_sha`, `conclusion`;
  confirm the recorded push runs (`49690283265` on `ae221bbf`, `49692360015` on `d65e1e59`) exist and
  that `[skip ci]` merges (e.g. `bae481a2`, `120be422`, `64057f82`, … `e2e3d6ba`) have no push run;
  read branch protection/rulesets for `main`, allowed merge methods, repository/org environments and
  their protection rules, and secret names. A read-only token is sufficient; do not call dispatch
  or rerun endpoints.
- **AWS read-only:** with a read-only role (not the deploy role), `sts get-caller-identity` to
  confirm the account behind the documented role ARN; `cloudformation describe-stacks
  --stack-name kiorly-clinics-management --region eu-central-1` and `describe-stack-resources` to
  read `AppUrl`, `DistributionId`, `AppRunnerServiceUrl`; `apprunner list-services`;
  `rds describe-db-instances` to confirm a single `clinic` instance; record the App Runner image
  identifier. No `cdk deploy`, no `lambda invoke`, no write API.
- **Optional DNS/HTTP read-only observation** (only if authorized): resolve both live hostnames and
  compare a readiness response/headers to show they hit the same backend. Not required for the
  workflow conclusion and not done here.
- Output: a dated, read-only evidence bundle. It proves the current topology/reachability; it does
  **not** create isolation.

### 8.3 Sandbox negative control of the trigger gate (never on the real Clinic `main`)

In a disposable fork/scratch repository carrying the same workflow files, with a sandbox-only AWS
OIDC role (or a deliberately invalid role) that has **no** access to account `990597228737`/the
live stack:

1. push to `main` with `[skip ci]` in the head commit → assert **no** workflow run is queued
   (`event=push`);
2. push the same change to a non-`main` branch without the keyword → assert no push run (branch
   filter);
3. push/merge to `main` **without** the keyword → run starts; assert the deploy job reaches only the
   sandbox/invalid credentials and fails closed (no live stack mutation);
4. run `workflow_dispatch` on a `[skip ci]` commit → assert it still starts (documents the manual
   hole);
5. merge with the keyword only in an older branch commit → assert a new run starts (documents the
   head-commit rule).

Record run URLs and SHAs. This proves GitHub semantics and the workflow's declared gate in a
sandbox; it does **not** prove the real repository's protection settings unless repeated read-only
(§8.2) there.

### 8.4 The only test that can prove "TEST promotion cannot touch Pilot" (after separation exists)

Prerequisite: a real TEST Clinic deployment with its own stack/account, RDS, S3, App Runner,
Secrets Manager path, IdP/sinks, and a promotion pipeline (test → pilot via protected environments,
as targeted in `_docs/environments/ENVIRONMENTS.md:117-120`). Then:

- Take **read-only snapshots of Pilot** before and after: CloudFormation stack outputs, App Runner
  service image identifier (and `WEB_BUILD_ID`), RDS endpoint and latest `_prisma_migrations`
  timestamp, a sample of S3 object keys/ETags, secret names (not values), DNS records.
- Trigger a **TEST** promotion (merge/dispatch on the test deploy path) with a canary marker:
  assert only the TEST stack's image/web build changes, the TEST host serves the canary, the TEST RDS
  endpoint differs from Pilot's, no migration is applied to Pilot's DB, and every Pilot snapshot is
  identical.
- **Negative test:** a merge to the branch that used to auto-deploy Pilot, made **without** any
  skip keyword, must produce either no run or a run that cannot obtain Pilot credentials; a
  workflow dispatch aimed at Pilot must stop at the required-reviewer environment (record the
  pending approval and cancel it) with zero AWS mutation.
- Today this test fails at its prerequisite: there is no TEST Clinic stack or promotion path (§6),
  and a merge without the skip token deploys the live stack (§4–§5). BE-06 cannot be closed by
  running an existing dry-run; a design/implementation change is required first.

---

## 9. Minimal next action

1. **Hold unsafe merges now (zero infra change).** Until the gate exists: no Clinic `main` merge
   unless the final merge/squash commit title carries the exact `[skip ci]` token (so the head
   commit on `main` carries it); no `workflow_dispatch` and no re-run of "Deploy to AWS" without
   explicit founder deploy approval. This is the register's "hold unsafe merges" next step
   (`CLOSURE_REGISTER_V6.md:141`). It is procedural only and depends on people.
2. **Make the hold auditable without deploying (read-only).** Capture §8.2 evidence — GitHub run
   history/protection settings and AWS stack identity. Concretely: verify the skip-tagged merges
   produced no push run while `ae221bbf`/`d65e1e59` produced runs `49690283265`/`49692360015`. If a
   read-only GitHub token or AWS read role is unavailable, record that as the blocker (none was
   provided or used for this review).
3. **Smallest technical guard against an accidental push deploy.** Change `deploy-aws.yml` so a
   push to `main` no longer reaches the deploy (remove the `push` trigger as commit `9f80162e` did,
   and/or gate the deploy job behind a GitHub Environment with required reviewers limited to
   `main`), and add an explicit account/stack precondition comparable to
   `deploy-aws-kiorex.yml:86-93`. Merge that workflow change with `[skip ci]` (a workflow edit is
   classified `full` by `scripts/detect-deploy-scope.sh:59-64,78-81`). This reduces accidental risk
   but is **not** TEST/Pilot isolation: the live stack is still wired with `kx-test.json` and
   `clinics.test.kiorly.com` still serves it.
4. **Minimum to make the BE-06 claim true.** Stand up a separate TEST Clinic deployment (new stack
   id/account, own RDS/S3/App Runner, `/kx/test/clinic` secrets under a real test store, test
   IdP/sinks, and its own deploy workflow) and point `clinics.test.kiorly.com` at it; move the
   live/Pilot stack to an explicit production environment config instead of `infra/config/kx-test.json`.
   Then run §8.4. Owners: founder (account/budget, workflow permissions, deploy approval) + Clinic /
   platform maintainers; nothing in this review authorises any of it. Until then BE-06 stays open —
   suggested label `BLOCKED` (or gate `FAILED`), with this document linked as workflow-review
   evidence; do not mark it `DONE`.

---

## 10. Verification and change scope

- One new file only: `_docs/v6-acceptance/BE06_TEST_PILOT_ISOLATION_REVIEW_2026-12-16.md`. No other
  workspace file, register row, workflow, infra file or Clinic file was edited; the Clinic checkout
  was read at detached HEAD `e2e3d6ba` only.
- `node --test platform/test/v6-acceptance-manifest-integrity.test.ts` passes on this branch.
- No workflow was triggered/dispatched/re-run; no GitHub, AWS, DNS or other hosted service was
  called; no credential was used.
- Not performed (blocked on read-only access or on a safe/separate target, by design): §8.2
  read-only live verification, §8.3 sandbox negative control, §8.4 isolated TEST→Pilot promotion
  test. These are the remaining evidence needed after the isolation boundary exists.
