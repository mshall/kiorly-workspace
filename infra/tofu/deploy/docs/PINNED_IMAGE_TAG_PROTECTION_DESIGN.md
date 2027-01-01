# Protecting pinned image digests from the build-repository keep-newest-15 lifecycle rule (Q-1098, 2027-01-01)

Labels: **DESIGN + FIXTURE_TESTED** (offline lifecycle simulation, synthetic digests; no AWS, no ECR, no docker, no apply) · **CODE-READ** (`infra/tofu/deploy`, `infra/tofu/modules/container_registry`) · anything on live ECR/TEST is **UNVERIFIED**. No agent applies anything. Design and reviewed change preparation only.

## 1. Problem (from the 2027-01-01 TEST deploy failure)

Deploy run `53065614982` (`mshall/kiorly-marketplace`, head `c0dbb4823`) failed at `release / release` (exit 67) because the pinned tag `kx-test/platform:3cb372dc-sites` was **MISSING from its build repository** (`ImageNotFoundException`); the digest is present in `kx-test/release` (`kx-test/release@sha256:80631e8e1438963a19268d7bd5dfaa52865c91483d1c083013bbf58b9acd4bc1`, pushed 2026-12-25, tags `candidate-platform-sites`, `deployed-platform-sites`). Cause (coordinator FYI `20270101T0137Z`, INFERRED from the lifecycle policy): the build repositories' **keep the newest 15** rule expired the build tag, same as Q-448 F5. The Q-614 deploy preflight refused correctly and named `ecr-protect.sh restore --manifest <manifest>`. Restoring is a fix for the incident, not the recurrence: as long as `release.env` pins build-repository tags, the keep-15 rule can expire them again.

## 2. Constraint that rules out "add a protected tag in the build repository" (CODE-READ + simulator)

`ecr-lifecycle-sim.mjs` models the ECR rules the W210 preview measured: there is **no "keep" action and no tag negation**; `tagPatternList` entries are ANDed; a count rule counts **every** image it selects; and an image matching an earlier rule that does not expire it is still selected by a lower-priority `tagStatus: any` count rule (`simulate()` expires it). So:

- Adding `deployed-<service>` / `rollback-*` / `pinned-*` tags to an image in the build repository does **not** exempt it from the keep-newest-15 `tagStatus: any` rule (see the negative control in `release-protect.test.mjs` and the new test below).
- A high-priority "pin" rule cannot exempt an image either: there is no keep action, and the lower-priority `any` count rule still selects the image and expires it.
- The only build-repository-only alternative is a new tag scheme in which the keep-15 rule's pattern does not match a pinned image at all (all build tags would have to carry a common prefix, the rule would have to select `tagStatus: tagged` with that prefix, and pinning an image would have to remove the matching build tag from it). That changes every build workflow and stays fragile to any extra tag matching the pattern.

The `kx-test/release` repository already exists (W277) with a lifecycle policy that **only expires images that lost every protected tag for 14 days**; a protected copy carries `deployed-<service>` (plus `rollback-<service>-<n>` and `candidate-<service>`), so it is never expired by count or age.

## 3. Options

| Option | What it does | Verdict |
|---|---|---|
| **A. Pins are the protected digest in `kx-test/release`** | `release.env` pins become full refs `<registry>/release@sha256:<digest>` (from the release manifest's `protectedRef`); compose/render accepts a per-service full-ref override; preflight verifies the protected digest | **CHOSEN.** The keep-15 rule only governs build repositories; the pin is no longer there. Uses the existing W277 release repository and its policy, which the tests already prove never expires a protected tag. |
| B. Build-repository tag scheme + pattern-restricted keep-15 | New build prefix, pinned image carries only a non-matching protected tag, rule selects `tagged` + prefix | Rejected for now: every build workflow changes, old tags keep matching, and the rule is fragile to any additional tag. |
| C. Higher-priority "pin" rule in the build repository | Add a rule selecting pinned tags with a huge count | Rejected: no keep action; a lower-priority `tagStatus: any` count rule still selects and expires the image (tested negative control). |
| D. Automatic restore inside `deploy.sh` | Deploy restores from the protected copy before pulling | Rejected (Q-614 option C): a release would write to the build repository; restore stays an explicit operator step. |
| E. Do nothing (Q-614 preflight + manual restore) | Refuse early and restore by hand | Not sufficient: the pin can expire again; this row is the follow-up. |

## 4. Chosen design (A) - what changes when implemented

1. **Pins.** The release manifest already records per service `sourceRef`, `digest`, `protectedRef` (`<releaseRepository>@sha256:<digest>`) and `protectedTags` (W277 / Q-614). A release writes `*_IMAGE` pins for every released service into the host `release.env` (and `releases/previous/release.env`), value `protectedRef`. The existing `*_TAG` build-tag pins stay during migration for older frames/compose lines and are no longer the authoritative pin.
2. **Compose/render.** Each image line gets a full-ref override with a backwards-compatible default, e.g.
   `image: ${PLATFORM_SITES_IMAGE:-${KX_REGISTRY}/platform:${PLATFORM_SITES_TAG:-unset}}`
   The override is a digest reference (`release@sha256:...`), which Docker/Compose pull by digest; the host needs no build tag to exist. `IMAGE_RETENTION_ROLLBACK.md` notes compose/render is the one place the host image model changes.
3. **Preflight (Q-614).** `pinnedRefs()` / `deploy-preflight.mjs` learn full-ref pins: a `*_IMAGE` pin is resolved as the protected copy (release repository, by digest) and checked against the manifest (`protectedRef === releaseRepository@digest`; the digest must exist and match the manifest entry); a missing/expired **build** tag is tolerated for a service whose pin is a protected ref. Unverifiable probes, a moved digest, or a protected copy missing still exit 67 with the manifest + restore commands. Legacy `*_TAG` pins keep today's build-repository behaviour until the bootstrap.
4. **Rollback.** `releases/previous` carries the protected-ref pins, so rollback no longer depends on build tags at all; `rollbackCheck` is unchanged.
5. **Lifecycle policies.** No ECR change: `release-lifecycle-policy.json` stays as is (only untagged > 14 days); the build-repository keep-15 rule stays as is (build repositories become caches for pinning; pins live in the release repository). No new IAM action: the release role already has read on the release repository and `ecr:DescribeImages`; the deploy probe needs `ecr:DescribeImages` on the release repository too (check at implementation).
6. **Bootstrap.** One protected release with `*_IMAGE` pins plus keeping the `_TAG` values for older frames; then `ecr-policy-preview.sh kx-test/release` (read only) and a TEST deploy run with the new pins; rollback drill as in the Q-614 runbook. No apply by agents.
7. **Fallback.** `ecr-protect.sh restore --manifest` remains for rebuild/push and for any legacy tag pin that expired before adoption. A service never protected by a release still needs a normal build/push and a first release (Q-614 refusal message covers it).

The ECR/deploy tooling lives in **kiorly-workspace** (`infra/tofu/deploy`, `infra/tofu/modules/container_registry`), so this design and its test are prepared there (the queue row's repository column said marketplace or clinic; the tooling is not in those repos). Local branch `deepseek/q1098-pin-protect` only; no push, no PR, no apply.

## 5. Offline test (FIXTURE_TESTED)

`infra/tofu/deploy/scripts/pinned-tag-protect.test.mjs` (with the additive pure module `pinned-protection.mjs`; the real `release-lifecycle-policy.json` and the same build policy the existing negative control uses; synthetic digests; no AWS/docker):

| Test | Result |
|---|---|
| **Negative control** (the incident): build policy `keep the newest 15` (`tagStatus: any`) expires the pinned build tag for every service once 15 newer images exist | PASS (reproduces the failure: the build tag is expirable) |
| **Chosen design**: the same digest as the protected copy (tag `deployed-<service>` in the release repository) is **not** expired, at 900 days and at 3000 days/+900 days, even with 15 newer build images | PASS |
| `pinSurvival`: every pin resolves to `release@sha256:<digest>`; build tag expired = true, protected digest expired = false | PASS |
| `protectedPinRefs` refuses a manifest whose `protectedRef` is a build tag (no silent fallback) | PASS |

Commands: `node --test infra/tofu/deploy/scripts/pinned-tag-protect.test.mjs` -> 4/4 pass; existing `release-protect.test.mjs` -> 20/20 pass. Red-first was not applicable to new files; the negative control is the failing state the design removes.

## 6. Not covered / UNVERIFIED

- Live ECR behaviour of the protected-ref pin: host `docker compose` pull by `release@sha256:...` digest, ECR `describe-images` by digest on the release repository, the CI/deploy role's read permission on the release repository, the release.env writer and compose override - all need an implementation + TEST window; UNVERIFIED until then.
- The protected copy must still exist for every pinned release: if a release predates W277 protection (no manifest entry), this design does not retroactively protect it; the first protected release must be after W277 adoption.
- A tag mutation on the release repository (`deployed-<service>` moved) is covered by the existing manifest digest check; this design does not change tag rotation.
- No lifecycle policy, IAM, workflow or application code is changed by this row; the change is a design + offline test only, prepared for review.
