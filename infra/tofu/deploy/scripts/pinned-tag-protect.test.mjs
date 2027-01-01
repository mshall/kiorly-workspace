// node --test infra/tofu/deploy/scripts/pinned-tag-protect.test.mjs   (offline, synthetic digests; no AWS, no docker)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { simulate } from './ecr-lifecycle-sim.mjs';
import { protectedPinRefs, buildTagExposure, protectedCopyExposure, pinSurvival } from './pinned-protection.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const moduleDir = join(here, '../../modules/container_registry/aws');
const releasePolicy = JSON.parse(readFileSync(join(moduleDir, 'release-lifecycle-policy.json'), 'utf8'));
const NOW = Date.UTC(2027, 0, 1);
const DAY = 86_400_000;
const d = (n) => 'sha256:' + n.toString(16).padStart(64, '0');
const reg = '000000000000.dkr.ecr.eu-central-1.amazonaws.com/kx-test';
const buildPolicy = { rules: [
  { rulePriority: 1, selection: { tagStatus: 'untagged', countType: 'sinceImagePushed', countUnit: 'days', countNumber: 7 }, action: { type: 'expire' } },
  { rulePriority: 2, selection: { tagStatus: 'any', countType: 'imageCountMoreThan', countNumber: 15 }, action: { type: 'expire' } },
] };
const manifest = { schema: 'kiorly.release-manifest/1', env: 'test', releaseId: '20270101T010000Z-demo', releaseRepository: `${reg}/release`, services: {
  platform: { sourceRef: `${reg}/platform:aaaa1111`, digest: d(1), protectedRef: `${reg}/release@${d(1)}`, protectedTags: ['deployed-platform'] },
  'platform-sites': { sourceRef: `${reg}/platform:bbbb2222-sites`, digest: d(2), protectedRef: `${reg}/release@${d(2)}`, protectedTags: ['deployed-platform-sites'] },
  passport: { sourceRef: `${reg}/passport:dddd4444`, digest: d(4), protectedRef: `${reg}/release@${d(4)}`, protectedTags: ['deployed-passport'] },
} };
const buildTags = { platform: 'aaaa1111', 'platform-sites': 'bbbb2222-sites', passport: 'dddd4444' };

test('NEGATIVE CONTROL (Q-448 F5 incident): the build keep-newest-15 rule expires the pinned build tag once 15 newer images exist', () => {
  for (const svc of Object.keys(buildTags)) {
    assert.equal(buildTagExposure({ buildPolicy, digest: manifest.services[svc].digest, buildTag: buildTags[svc], pushedAt: NOW - 30 * DAY, now: NOW, newerImages: 15 }), true, `${svc}: the build tag is still expirable`);
  }
});

test('CHOSEN DESIGN: the same pinned digest is NOT expired when the pin is the protected copy in the release repository', () => {
  // 15 newer build images are irrelevant to the release repository; the protected copy carries deployed-<service>, so the release policy never selects it.
  for (const svc of Object.keys(buildTags)) {
    assert.equal(protectedCopyExposure({ releasePolicy, service: svc, digest: manifest.services[svc].digest, pushedAt: NOW - 900 * DAY, now: NOW }), false, `${svc}: protected copy would expire`);
    assert.equal(protectedCopyExposure({ releasePolicy, service: svc, digest: manifest.services[svc].digest, pushedAt: NOW - 3000 * DAY, now: NOW + 900 * DAY, extraTags: ['rollback-' + svc + '-1'] }), false, `${svc}: old protected copy would expire`);
  }
});

test('pinSurvival: every pin resolves to release@<digest>; the build tag may expire, the protected digest must not', () => {
  const rows = pinSurvival({ manifest, buildPolicy, releasePolicy, buildTagOf: (s) => buildTags[s], pushedAt: NOW - 30 * DAY, now: NOW + 400 * DAY, newerImages: 15 });
  assert.equal(rows.length, 3);
  for (const r of rows) {
    assert.match(r.ref, /\/release@sha256:[0-9a-f]{64}$/);
    assert.equal(r.buildTagExpired, true);
    assert.equal(r.protectedCopyExpired, false);
  }
  // the build-policy simulator itself still sees the build-tag image as expired (the rule did not change; the pin moved)
  const buildImages = [{ digest: d(2), tags: ['bbbb2222-sites'], pushedAt: NOW - 30 * DAY }];
  for (let i = 1; i <= 15; i++) buildImages.push({ digest: d(100 + i), tags: [`newer-${i}`], pushedAt: NOW - 30 * DAY + i * DAY });
  assert.equal(simulate(buildPolicy, buildImages, NOW).has(d(2)), true);
});

test('protectedPinRefs refuses a manifest whose protectedRef is not <releaseRepository>@<digest> (no silent fallback to a build tag)', () => {
  assert.deepEqual(protectedPinRefs(manifest).map((p) => [p.service, p.ref]), [
    ['passport', `${reg}/release@${d(4)}`], ['platform', `${reg}/release@${d(1)}`], ['platform-sites', `${reg}/release@${d(2)}`],
  ]);
  const bad = structuredClone(manifest); bad.services.platform.protectedRef = `${reg}/platform:aaaa1111`;
  assert.throws(() => protectedPinRefs(bad), /protectedRef must be/);
  assert.throws(() => protectedPinRefs({ services: {} }), /releaseRepository is required/);
});
