# Protecting pinned image digests from the build-repository keep-newest-15 lifecycle rule (Q-1098, 2027-01-01)

Labels: **DESIGN + FIXTURE_TESTED** (offline lifecycle simulation, synthetic digests; no AWS, no ECR, no docker, no apply) · **CODE-READ** (`infra/tofu/deploy`, `infra/tofu/modules/container_registry`) · anything on live ECR/TEST is **UNVERIFIED**. No agent applies anything. This is a design + offline tooling PR (workspace PR 667); live ECR/TEST work is a separate implementation row.

Revision 2 (Q-1106 review follow-up): corrects the AWS lifecycle-policy rule-priority statement and the simulator, defines who writes the `*_IMAGE` pins and in what order, defines `--tag` vs `--pin` precedence, strengthens the tests with a rotation survival test, and wires the test into CI.

## 1. Problem (from the 2027-01-01 TEST deploy failure)

Deploy run `53065614982` (`mshall/kiorly-marketplace`, head `c0dbb4823`) failed at `release / release` (exit 67) because the pinned tag `kx-test/platform:3cb372dc-sites` was **MISSING from its build repository** (`ImageNotFoundException`); the digest is present in `kx-test/release` (`kx-test/release@sha256:80631e8e1438963a19268d7bd5dfaa52865c91483d1c083013bbf58b9acd4bc1`, pushed 2026-12-25, tags `candidate-platform-sites`, `deployed-platform-sites`). Cause (coordinator FYI `20270101T0137Z`, INFERRED from the lifecycle policy): the build repositories' **keep the newest 15** rule expired the build tag, same as Q-448 F5. The Q-614 deploy preflight refused correctly and named `ecr-protect.sh restore --manifest <manifest>`. Restoring is a fix for the incident, not the recurrence: as long as `release.env` pins build-repository tags, the keep-15 rule can expire them again.

## 2. What the ECR lifecycle rules actually allow (corrected, Q-1106 M4)

Per the AWS userguide (`LifecyclePolicies.html`, evaluation rules): **"An image that matches the tagging requirements of a rule cannot be expired or archived by a rule with a lower priority."** Images selected by a higher-priority rule are still **counted** by lower-priority rules, but a lower-priority rule cannot expire them; the `any` rule must be evaluated last (`lifecycle_policy_parameters.html`). So a priority-1 `tagged` pin rule with a very large count is **documented to shield** a pinned image from a lower-priority `tagStatus: any` keep-newest-15 rule.

`ecr-lifecycle-sim.mjs` previously did not model this shielding (it expired an image selected by a higher-priority rule). The simulator now models it (added in this PR); the W210 preview measurements it was based on concerned counting and ANDed tag patterns. A pre-existing statement of the old claim in `infra/tofu/docs/IMAGE_RETENTION_ROLLBACK.md` is left for a separate follow-up (flagged by the review; not edited by this PR).

Consequences for a **build-repository-only** pin (option C): it is not impossible per the documentation, but it is still rejected here because it (a) needs a lifecycle-policy apply on **every** build repository, (b) needs a managed pin tag written to every image at every release (and kept in sync with the release manifest), (c) keeps the pinned images inside the lower keep-15 rule's count window, so the build cache keeps fewer ordinary tags, and (d) needs a read-only `start-lifecycle-policy-preview` verification before relying on shielding. Option A uses the existing `kx-test/release` repository and its already-applied policy, with no lifecycle or IAM change.

The `kx-test/release` repository already exists (W277) with a lifecycle policy that **only expires images that lost every protected tag for 14 days**; a protected copy carries `deployed-<service>` (plus `rollback-<service>-<n>` and `candidate-<service>`), so it is never expired by count or age while it carries a protected tag.

## 3. Options

| Option | What it does | Verdict |
|---|---|---|
| **A. Pins are the protected digest in `kx-test/release`** | `release.env` pins become full refs `<registry>/release@sha256:<digest>` (from the manifest's `protectedRef`); compose accepts a per-service full-ref override; `deploy.sh` writes the `*_IMAGE` pin from a candidate manifest; preflight verifies the protected digest | **CHOSEN.** The keep-15 rule only governs build repositories; the pin is no longer there. Uses the existing W277 release repository and its policy, which the rotation test proves never expires a pinned digest. |
| B. Build-repository tag scheme + pattern-restricted keep-15 | New build prefix, pinned image carries only a non-matching protected tag, rule selects `tagged` + prefix | Rejected: every build workflow changes, old tags keep matching, and the rule is fragile to any additional tag. |
| C. Higher-priority "pin" rule in the build repository | Add a priority-1 `tagged` pin rule with a huge count (documented to shield pinned images; simulator now models shielding) | Rejected for now: needs a lifecycle-policy apply on every build repository, a managed pin tag on every image, the `any` rule kept last, pinned images still counted in the keep-15 window, and a read-only preview to confirm shielding; no lifecycle/IAM change is wanted in this row. |
| D. Automatic restore inside `deploy.sh` | Deploy restores from the protected copy before pulling | Rejected (Q-614 option C): a release would write to the build repository; restore stays an explicit operator step. |
| E. Do nothing (Q-614 preflight + manual restore) | Refuse early and restore by hand | Not sufficient: the pin can expire again; this row is the follow-up. |

## 4. Chosen design (A) — writer, ordering, compose, preflight, fallback

**What is already implemented and tested in this PR (offline):** the compose `*_IMAGE` parsing and `pinnedRefs` digest pins, `deploy.sh` `--pin` / `--tag` precedence through the pure `applyImageOverrides` helper, preflight digest-pin support, the rotation-survival test, the corrected simulator, and the CI wiring. **What remains implementation (follow-up row, owner: deploy/release tooling lane, deepseek; queue row to be opened by the coordinator):** the `kx-release-protect.sh` `pre-target`/`post` wiring in the release workflow and any TEST adoption — NOT in this PR.

1. **Who writes the `*_IMAGE` pins, and when.** `deploy.sh` is the **single writer** of image keys in `release.env`; it calls `release-manifest.mjs apply-overrides --tag … --pin …` (pure, tested). Pins are supplied with `--pin <product>=<protectedRef>` from the **candidate manifest** that the release workflow's protection step produced **before** deploy.
2. **Ordering (implementation, `kx-test-release.yml` / `gha-kx-test-release.sh` / `kx-release-protect.sh`).** With `protect: true`:
   1. `kx-release-protect.sh pre-target` copies the release's target digests into `kx-test/release` under `candidate-<service>` and writes a **candidate manifest** (not `latest`) to the runner temp path, verifying each `protectedRef`;
   2. `deploy.sh --pin <product>=<protectedRef> …` writes the pins into the target `release.env` (which also keeps the `*_TAG` values for older frames and unchanged services' pins carried from the running release);
   3. `deploy.sh` preflight verifies every `*_IMAGE` pin (release repository, by digest, equal to the manifest `protectedRef`) and every legacy `*_TAG` pin (build repository, as today);
   4. `deploy.sh` uploads the target release directory to `releases/current/` (the previous release moves to `releases/previous/` **with its own pins**, so a rollback pulls protected digests, not build tags); the host pulls by digest;
   5. after the smoke suite passes, `kx-release-protect.sh post --candidate-manifest …` promotes `candidate-<service>` → `deployed-<service>`, shifts `rollback-<service>-n`, verifies, and stores `<rid>.json` + `latest.json`.
   The pin thus reaches `releases/current` and the host **exactly as part of the target `release.env`** written by `deploy.sh`; nothing rewrites `releases/current/release.env` after upload.
3. **`--tag` vs `--pin` precedence (H2, implemented + tested).** A `--tag product=<tag>` for a product **drops that product's carried `*_IMAGE` pin** (otherwise the old typed pin would win over the new tag in compose `${X_IMAGE:-…}` and a release would run the old digest while reporting success); a `--pin product=<protectedRef>` writes the fresh pin. Both together pin the new digest (the manifest supplies that protectedRef); `--tag` alone falls back to the legacy build-tag pin. Untouched products keep their carried pins. Tested in `pinned-tag-protect.test.mjs` (`applyImageOverrides`) and in `test-deploy-guards.sh` (`--pin` dry-run output, malformed pin / unknown product refused with 64).
4. **Compose / render (implemented parser + tested).** Each image line gets the full-ref override with a backwards-compatible default, e.g. `image: ${PLATFORM_SITES_IMAGE:-${KX_REGISTRY}/platform:${PLATFORM_SITES_TAG:-unset}}`. `parseComposeImages` now parses both the plain form and this override form (returning `imageEnvVar`); `pinnedRefs` resolves a non-empty `*_IMAGE` as a digest pin (`<registry>/repo@sha256:<digest>`, release repository) and falls back to `*_TAG` when absent/empty/`unset`; a malformed `*_IMAGE` is refused. The committed compose file is switched to the override form in the implementation row (one line per service; older frames keep working through the default).
5. **Preflight (Q-614, implemented digest-pin support + tested).** A `*_IMAGE` digest pin is probed in the release repository by digest (`ecr:DescribeImages imageDigest=…` / `buildx imagetools inspect <ref>`) and must equal the release manifest's `protectedRef`/`digest`; a missing/moved protected copy, a missing manifest entry or an unverifiable probe exits 67 with guidance. Legacy `*_TAG` pins keep today's build-repository behaviour. A missing/expired **build** tag is tolerated only when the service's pin is a protected digest.
6. **Rollback.** `releases/previous` carries its protected-ref pins; rollback no longer depends on build tags. `rollbackCheck` is unchanged.
7. **Lifecycle policies / IAM.** No ECR change: `release-lifecycle-policy.json` stays as is; the build-repository keep-15 rule stays as is. No new IAM action: the release role already reads the release repository and has `ecr:DescribeImages` (implementation checks the deploy probe role's `ecr:DescribeImages` on the release repository).
8. **What a release with `protect: false` (or `KX_PROTECT_BOOTSTRAP`) does.** No candidate manifest/pins are produced: `deploy.sh` writes no new `*_IMAGE` pin; a `--tag` for a product drops that product's carried pin (precedence rule above), and unchanged products keep any carried pin from the running release (still verified by preflight). New/changed services therefore fall back to legacy `*_TAG` pins with keep-15 exposure; `KX_PROTECT_BOOTSTRAP=1` remains the one-off first-adoption path that skips the target preflight but never the rollback one.
9. **Bootstrap / fallback.** One protected release with `--pin` values plus kept `_TAG`s; then `ecr-policy-preview.sh kx-test/release` (read only), a TEST deploy run with the pins, and the Q-614 rollback drill. `ecr-protect.sh restore --manifest` remains the explicit operator restore.

The ECR/deploy tooling lives in **kiorly-workspace** (`infra/tofu/deploy`, `infra/tofu/modules/container_registry`), so this design and its offline tooling are in workspace PR 667 (branch `deepseek/q1098-pin-protect`); the queue row's repository column said marketplace or clinic, but the tooling is not in those repos. Merge waits for the coordinator / H2 / SEPARATION_CLOSED; no apply.

## 5. Offline tests (FIXTURE_TESTED)

`infra/tofu/deploy/scripts/pinned-tag-protect.test.mjs` (10 tests; now run by `release-protect-selftest.yml`, path filters extended) with `pinned-protection.mjs`, `release-manifest.mjs`, `deploy-preflight.mjs`, `ecr-lifecycle-sim.mjs`; synthetic digests; no AWS/docker:

| Test | Result |
|---|---|
| **Negative control** (the incident, no pin rule): build keep-15 (`tagStatus: any`) expires the pinned build tag for every service once 15 newer images exist | PASS |
| **AWS shielding** (M4): a priority-1 `tagged` pin rule with a huge count shields the pinned image from the lower keep-15 rule; an older unpinned image still expires | PASS |
| **Chosen design**: the protected copy in the release repository (`deployed-<service>`) is **not** expired at 900/3000 days, with 15 newer build images irrelevant | PASS |
| **H1 compose override**: `parseComposeImages` reads `${X_IMAGE:-…}` and keeps the plain form; `pinnedRefs` resolves a `*_IMAGE` pin as a digest pin in the release repository, falls back to `*_TAG`, refuses a malformed pin | PASS |
| **H2 precedence**: `applyImageOverrides` — `--tag` supersedes the carried `*_IMAGE`; `--pin` sets the new protected ref; both pin the new digest; invalid pin/unknown product refused (64); deploy.sh guard tests cover `--pin` | PASS |
| **H1 preflight**: a protected digest pin is verified in the release repository by digest and matched by `manifest.protectedRef`; missing/mismatch/no manifest exits 67 | PASS |
| **M5 rotation survival**: over 5 releases (`planRotation`, depth 3), every digest pinned in the **current and previous** manifests keeps a protected tag and does not expire; the release-0 digest rotated past `rollback-3` is untagged, 80 days old, and expires by the untagged>14-day rule | PASS |
| `pinSurvival` reads pins from `release.env` + compose (not hand-added tags), proves `pinMatchesManifest`, build tag expired = true, protected copy expired = false | PASS |
| `protectedPinRefs` refuses a manifest whose `protectedRef` is a build tag (no silent fallback) | PASS |

Commands: `node --test infra/tofu/deploy/scripts/pinned-tag-protect.test.mjs` -> 10/10; `release-protect.test.mjs` -> 20/20; `deploy-preflight.test.mjs` -> 9/9; `bash test-deploy-guards.sh` -> 17 ok; `release-compat.test.mjs` -> 16/16; `kx-test-host-status.test.mjs` -> 12/12.

## 6. Not covered / UNVERIFIED

- Live ECR behaviour: host `docker compose` pull by `release@sha256:…` digest, ECR `describe-images` by digest on the release repository, the deploy/CI role's read permission on the release repository, the release.env writer order in the workflow (`pre-target`/`post` wiring), and the compose override switch — need implementation + a TEST window; UNVERIFIED until then.
- The release workflow's `pre-target` phase, compose file switch and TEST bootstrap are **not** in this PR (follow-up implementation row; owner deploy/release tooling lane, deepseek; queue row to be opened by the coordinator).
- The protected copy must still exist for every pinned release: if a release predates W277 protection (no manifest entry), this design does not retroactively protect it; the first protected release must be after W277 adoption.
- A tag mutation on the release repository (`deployed-<service>` moved) is covered by the existing manifest digest check; this design does not change tag rotation.
- Live lifecycle-rule shielding and `IMAGE_RETENTION_ROLLBACK.md` wording correction are separate follow-ups; no lifecycle policy, IAM, workflow or application code is changed by this row beyond the offline tooling and its tests.
