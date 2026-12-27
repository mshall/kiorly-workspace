# Image retention and rollback safety (W277, D-AG; 26 Dec 2026)

Labels: FIXTURE_TESTED (offline simulation, private local registry), MEASURED (read-only AWS preview, from W210), CODE-READ, UNVERIFIED (anything on real ECR/TEST not yet run), PENDING.
Coordination: workspace PR 566 (W210, D-T) gives the Provider image its own repository with newest-30 retention. This design is **additive and independent of it** (new files only; no line of PR 566 is touched) and covers every service, including the provider-site snapshot server.

## Problem
Build repositories expire images by count (`keep the newest 15`, any tag). A deployed image, or the image a rollback needs, expires once 15 newer images exist: the TEST release failed once on an expired Provider pin. A fixed count (15, or 30) only moves the cliff.

## Why tags inside the build repository cannot protect (MEASURED in W210, reproduced by the simulation negative control)
ECR lifecycle rules have no "keep" action and no tag negation; `tagPatternList` entries are ANDed; a count rule counts every image it selects again. So an image that also carries `deployed-x` is still expired by `keep the newest 15`. **Protection must be structural: a repository whose policy has no tag-based or count-based rule.**

## Design
| Piece | What | Where |
|---|---|---|
| Release repository | `<prefix>/release`; lifecycle policy expires ONLY untagged images after 14 days; `prevent_destroy`; CI role may add and move tags, explicit Deny on delete and on lifecycle changes | `modules/container_registry/aws/protected.tf`, `release-lifecycle-policy.json` (tofu; **not applied by agents**) |
| Protected tags | `deployed-<service>`, `rollback-<service>-<n>` (n = 1..3, `KX_ROLLBACK_DEPTH`), `candidate-<service>` | `release-manifest.mjs` (`planRotation`) |
| Promotion | copy the image by digest into the release repository (carbon copy, digest must be identical or the step refuses), then rotate tags in an order that never leaves an old digest untagged | `ecr-protect.sh promote` |
| Release manifest | `kiorly.release-manifest/1`: per service source ref, digest, protected ref and tags, **compatibility metadata** (`appVersion`, `dbSchema`, `apiContract`; sites: `rendererVersion`, `snapshotSchemaMax`, `snapshotFeatures`; provider: `snapshotSchemaEmits`, `snapshotFeaturesEmits` (both feature keys required since W311, `[]` when none); optional `rollbackSafe=false`), written to `s3://<deploy bucket>/releases/manifests/<env>/<release id>.json` and `latest.json` | `release-manifest.mjs build`, `kx-release-protect.sh post` |
| Gate | `ecr-protect.sh ensure [--current]` and `release-manifest.mjs verify` FAIL when a manifest references a missing or unprotected image | release step and CI selftest |
| Rollback | `rollback-check` (closed snapshot schema: a renderer older than the running publisher is refused; `rollbackSafe=false` refused), `ecr-protect.sh restore --manifest <previous>` re-creates the build tag from the protected copy, then the existing `deploy.sh <env> --rollback` | `ecr-protect.sh restore`, `deploy.sh` unchanged |
| Real-service check | `ecr-policy-preview.sh` runs the read-only ECR lifecycle preview on the release repository and fails if a protected tag would expire | after apply |

Everything registry-facing uses only the OCI distribution API (`docker buildx imagetools`, HTTP tags/manifests), so the same scripts run on ECR, SWR and the test registry. Compose, `deploy.sh` and the pins are unchanged: rollback pulls the same tag from the same repository, which `restore` has refilled.

## Opt-in and activation order (default off)
1. Founder applies the tofu change (plan below); optionally together with PR 566.
2. `ecr-policy-preview.sh kx-test/release` (read only).
3. First TEST window: `protect: true` input of `kx-test-release.yml` with `protect_bootstrap: true` (sets `KX_PROTECT_BOOTSTRAP=1`; W415) once (adopts surviving images, lists expired ones), then `protect: true` always for TEST, then the same for LIVE through the governed workflow.
4. TEST rollback drill (below).

## Evidence
| Claim | Label | Evidence |
|---|---|---|
| The policy file never expires a protected tag, of any age; only untagged images after 14 days | FIXTURE_TESTED | `release-protect.test.mjs` (policy simulation with the file tofu applies; a structural test forbids any tagged/any rule) |
| The build rule expires a deployed tagged image (the incident) | FIXTURE_TESTED | negative control in the same file |
| 8 releases: deployed + 3 rollbacks stay tagged and survive a 400-day cleanup; mutation (dropping the rollback shift) is caught | FIXTURE_TESTED | same file |
| Digest preserved by the copy; single-source copy without `--prefer-index=false` changes the digest | MEASURED (local registry) | `test-ecr-protect.sh` (the guard caught it first) |
| Build copies deleted, rollback target restored with the identical digest and pullable; missing protected image fails `ensure` and `restore` | FIXTURE_TESTED | `test-ecr-protect.sh` 17 checks |
| tofu plan | MEASURED (read only) | TEST: 6 add 4 change 0 destroy before; **9 add 4 change 0 destroy** with this change (+ repository, lifecycle policy, role policy) |
| Same behaviour on real ECR (cross-repo copy, tags API, IAM) | UNVERIFIED | needs apply and a TEST window |
| Rollback to the previous digest on TEST | PENDING | TEST window requested from the coordinator (steps in the mailbox request) |

## Cost
An empty repository costs nothing. Stored data: at most 1 deployed + 3 rollback + 1 candidate image per service (about 11 services at most; fewer on TEST), minus layers ECR already stores for the build repositories (layer sharing across repositories is UNVERIFIED). ECR storage is about USD 0.10 per GB-month, so the upper bound is a few dollars per month only if every service had five distinct multi-hundred-MB images; expected cents. This is storage of images already kept today, not a new service; the founder is told the bound, not asked.

## Not covered
Docker Hub / base images (not ours); images on the EC2 host (`docker image prune` is a separate guard); Huawei SWR (see `PROVIDER_SITES_CLOUD_PORTABILITY.md`); non-additive DB migrations (a manifest flags them `rollbackSafe=false`).

## Compatibility descriptor checks (W307, D-T; additive, off unless called)
`infra/tofu/deploy/scripts/release-compat.mjs` compares release manifests with the Provider Sites compat descriptor (`packages/compat/compat.json` in `kiorly-provider-sites`, asserted against that repo's code by its CI; see its `docs/COMPAT.md`). Commands: `validate --descriptor d.json <manifest>` (the manifest of the release being built carries exactly the descriptor values, fails closed on a missing key), `upgrade-check --descriptor d.json --current m --candidate m` (renderer first: the candidate publisher may not outrun the deployed renderer), `rollback-check --descriptor d.json --target m --current m` (the existing rollback-check plus: the target renderer must read every schema and optional feature the running publisher already emitted, even if the publisher is rolled back too). Manifest compat keys added for the pair: `snapshotFeatures` (platform-sites), `snapshotFeaturesEmits` (platform-provider). A missing `--descriptor` is a usage error, never a silent skip. 
**Release-time gate (W311, D-T; opt-in, default off).** `kx-test-release.yml` takes `compat_descriptor` (the `compat.json` content of the release SHA; the provider-sites caller passes it). It is used only with `protect: true`; with an empty value nothing changes, with `protect: false` a notice says it is ignored. With both set: (1) the workflow runs `release-compat.mjs derive` so the manifest values of `platform-sites` and `platform-provider` come from the descriptor (a disagreeing `compat_json` value refuses the release); (2) `kx-release-protect.sh pre` runs `release-compat.mjs gate` FIRST, before any registry login, image copy or `deploy.sh`: it compares the descriptor values of the services in this release (`KX_DEPLOY_SERVICES`, the `--tag` products; a service not in the release keeps what the running manifest `releases/manifests/<env>/latest.json` recorded) with the running state and refuses (a) a publisher that would emit a schema or feature the DEPLOYED renderer cannot read (renderer first, publisher in the next release), (b) a renderer that moves behind the schema or features the running publisher already emitted (stored snapshots stay readable), (c) an unknown feature name, (d) a running manifest that does not record the four keys (fail closed; the first adoption needs `KX_PROTECT_BOOTSTRAP=1`, which only turns that one finding into an UNVERIFIED warning and still checks the candidate); (3) `post` validates the built manifest against the descriptor before it is stored. A rollback is a release of older tags with the older SHA's descriptor, so (b) is the rollback gate. `release-compat.test.mjs` runs the real `pre` phase against fixture manifests with a stubbed cloud CLI and asserts that a refusal happens before any registry call.

## Manifest compat values for unchanged services (W415, D-T; MEASURED on the first real protected TEST release)
The manifest needs `appVersion`, `dbSchema`, `apiContract` for EVERY service in `release.env`, but a caller only knows its own product. Run 51699564262 (provider) copied and deployed correctly and then failed in `post` for all services. Now `kx-release-protect.sh post` passes the running `latest.json` to `release-manifest.mjs build --previous-manifest`: a service whose image digest is unchanged keeps the values recorded there (`compat.provenance = carried-forward`). With `KX_PROTECT_BOOTSTRAP=1` (first adoption only) the remaining base keys are filled honestly (`appVersion` = image tag, `dbSchema` and `apiContract` = `unasserted`, `provenance = bootstrap-unasserted`). The product-owned snapshot keys (`REQUIRED_COMPAT`) are never invented: the caller's `compat_json` or the compat descriptor must carry them. A changed digest never inherits.
