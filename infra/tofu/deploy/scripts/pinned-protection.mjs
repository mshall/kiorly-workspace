// Q-1098: protecting pinned image digests from the build repositories' keep-newest-15 ECR lifecycle rule.
// Design: infra/tofu/deploy/docs/PINNED_IMAGE_TAG_PROTECTION_DESIGN.md. Pure functions + the offline lifecycle simulator only (no AWS, no docker).
// A pin that lives in the protected release repository by digest (release@sha256:<digest>) is not selected by any expiry rule:
// the release policy expires only untagged images after 14 days, and the protected copy carries deployed-<service> (and its rollback tags).
import { simulate } from './ecr-lifecycle-sim.mjs';
const DAY = 86_400_000;
const DIGEST = /^sha256:[0-9a-f]{64}$/;

/** One pin per manifest service: the protected digest in the release repository (never a build-repository tag). */
export function protectedPinRefs(manifest) {
  const repo = manifest?.releaseRepository;
  if (typeof repo !== 'string' || !repo) throw new Error('manifest.releaseRepository is required');
  const out = [];
  for (const id of Object.keys(manifest?.services ?? {}).sort()) {
    const s = manifest.services[id];
    if (!s || typeof s.digest !== 'string' || !DIGEST.test(s.digest)) throw new Error(`service ${id}: digest must be sha256:<64 hex>`);
    if (s.protectedRef !== `${repo}@${s.digest}`) throw new Error(`service ${id}: protectedRef must be <releaseRepository>@<digest>`);
    out.push({ service: id, ref: s.protectedRef, digest: s.digest, protectedTag: `deployed-${id}` });
  }
  return out;
}

/** True when a build-repository image carrying `buildTag` is expired by the build policy once `newerImages` newer images exist (the Q-448 F5 incident). */
export function buildTagExposure({ buildPolicy, digest, buildTag, pushedAt, now, newerImages = 15 }) {
  const imgs = [{ digest, tags: [buildTag], pushedAt }];
  for (let i = 1; i <= newerImages; i++) imgs.push({ digest: 'sha256:' + i.toString(16).padStart(64, '0'), tags: [`newer-${i}`], pushedAt: pushedAt + i * DAY });
  return simulate(buildPolicy, imgs, now).has(digest);
}

/** True when the protected copy in the release repository (carrying deployed-<service>) is expired by the release policy. */
export function protectedCopyExposure({ releasePolicy, service, digest, pushedAt, now, extraTags = [] }) {
  return simulate(releasePolicy, [{ digest, tags: [`deployed-${service}`, ...extraTags], pushedAt }], now).has(digest);
}

/** Per-service resolution for an offline check: the build tag may expire, the protected digest must not. */
export function pinSurvival({ manifest, buildPolicy, releasePolicy, buildTagOf, pushedAt, now, newerImages = 15 }) {
  return protectedPinRefs(manifest).map((p) => ({
    service: p.service,
    ref: p.ref,
    digest: p.digest,
    buildTag: buildTagOf ? buildTagOf(p.service) : null,
    buildTagExpired: buildTagOf ? buildTagExposure({ buildPolicy, digest: p.digest, buildTag: buildTagOf(p.service), pushedAt, now, newerImages }) : null,
    protectedCopyExpired: protectedCopyExposure({ releasePolicy, service: p.service, digest: p.digest, pushedAt, now }),
  }));
}
