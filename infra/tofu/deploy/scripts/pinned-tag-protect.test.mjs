// node --test infra/tofu/deploy/scripts/pinned-tag-protect.test.mjs   (offline, synthetic digests; no AWS, no docker)
// Q-1098: pins are protected digests in the release repository; Q-1106 follow-up: rotation survival, compose *_IMAGE pins, preflight digest pins, --tag/--pin precedence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, symlinkSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { simulate } from './ecr-lifecycle-sim.mjs';
import { protectedPinRefs, buildTagExposure, protectedCopyExposure, pinSurvival } from './pinned-protection.mjs';
import { parseComposeImages, pinnedRefs, buildManifest, planRotation, applyImageOverrides } from './release-manifest.mjs';
import { buildPreflightResult, manifestEntryFor, probeRef } from './deploy-preflight.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const moduleDir = join(here, '../../modules/container_registry/aws');
const releasePolicy = JSON.parse(readFileSync(join(moduleDir, 'release-lifecycle-policy.json'), 'utf8'));
const NOW = Date.UTC(2027, 0, 1);
const DAY = 86_400_000;
const d = (n) => 'sha256:' + n.toString(16).padStart(64, '0');
const reg = '000000000000.dkr.ecr.eu-central-1.amazonaws.com/kx-test';
const base = { appVersion: 'abc', dbSchema: 'none', apiContract: 'v1' };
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

// The compose form from design 4.2: full-ref override with the build tag as the backwards-compatible default.
const COMPOSE = [
  'services:',
  '  platform:',
  '    image: ${PLATFORM_IMAGE:-${KX_REGISTRY}/platform:${PLATFORM_TAG:-unset}}',
  '  platform-sites:',
  '    image: ${PLATFORM_SITES_IMAGE:-${KX_REGISTRY}/platform:${PLATFORM_SITES_TAG:-unset}}',
  '  passport:',
  '    image: ${PASSPORT_IMAGE:-${KX_REGISTRY}/passport:${PASSPORT_TAG:-unset}}',
  '',
].join('\n');

test('NEGATIVE CONTROL (Q-448 F5 incident): without any pin rule the build keep-newest-15 rule expires the pinned build tag once 15 newer images exist', () => {
  for (const svc of Object.keys(buildTags)) {
    assert.equal(buildTagExposure({ buildPolicy, digest: manifest.services[svc].digest, buildTag: buildTags[svc], pushedAt: NOW - 30 * DAY, now: NOW, newerImages: 15 }), true, `${svc}: the build tag is still expirable`);
  }
});

test('AWS SHIELDING (Q-1106 M4): a higher-priority tagged pin rule with a huge count shields the pinned image from the lower-priority keep-15 rule', () => {
  const shieldPolicy = { rules: [
    { rulePriority: 1, selection: { tagStatus: 'tagged', tagPrefixList: ['pinned-'], countType: 'imageCountMoreThan', countNumber: 1_000_000 }, action: { type: 'expire' } },
    { rulePriority: 2, selection: { tagStatus: 'any', countType: 'imageCountMoreThan', countNumber: 15 }, action: { type: 'expire' } },
  ] };
  // 14 unpinned images newer than the pin, one unpinned image older than it: the pin is within the lower rule's newest 15 (counted) but must not be expired by it.
  const images = [{ digest: d(1), tags: ['pinned-platform', 'aaaa1111'], pushedAt: NOW - 15 * DAY }, { digest: d(200), tags: ['old-unpinned'], pushedAt: NOW - 30 * DAY }];
  for (let i = 1; i <= 14; i++) images.push({ digest: d(100 + i), tags: [`newer-${i}`], pushedAt: NOW - 15 * DAY + i * DAY });
  const expired = simulate(shieldPolicy, images, NOW);
  assert.equal(expired.has(d(1)), false, 'the image selected by the higher-priority pin rule must not be expired by the lower keep-15 rule (it is counted in the 15 but shielded)');
  assert.equal(expired.has(d(200)), true, 'the unpinned older image is still expired by the lower rule');
});

test('CHOSEN DESIGN: the same pinned digest is NOT expired when the pin is the protected copy in the release repository', () => {
  for (const svc of Object.keys(buildTags)) {
    assert.equal(protectedCopyExposure({ releasePolicy, service: svc, digest: manifest.services[svc].digest, pushedAt: NOW - 900 * DAY, now: NOW }), false, `${svc}: protected copy would expire`);
    assert.equal(protectedCopyExposure({ releasePolicy, service: svc, digest: manifest.services[svc].digest, pushedAt: NOW - 3000 * DAY, now: NOW + 900 * DAY, extraTags: ['rollback-' + svc + '-1'] }), false, `${svc}: old protected copy would expire`);
  }
});

test('H1 compose override: parseComposeImages reads the ${X_IMAGE:-...} form and keeps the tag/repository for the legacy path', () => {
  const parsed = parseComposeImages(COMPOSE);
  assert.deepEqual(parsed.map((x) => [x.envVar, x.repository, x.imageEnvVar]), [
    ['PLATFORM_TAG', 'platform', 'PLATFORM_IMAGE'],
    ['PLATFORM_SITES_TAG', 'platform', 'PLATFORM_SITES_IMAGE'],
    ['PASSPORT_TAG', 'passport', 'PASSPORT_IMAGE'],
  ]);
  // the legacy plain form is still parsed (existing compose files and tests)
  assert.deepEqual(parseComposeImages('    image: ${KX_REGISTRY}/platform:${PLATFORM_TAG}\n').map((x) => [x.envVar, x.repository, x.imageEnvVar]), [['PLATFORM_TAG', 'platform', undefined]]);
});

test('H1 pinnedRefs: a non-empty *_IMAGE pin is a digest pin in the release repository; absent falls back to the tag pin; unset/malformed/non-release is refused', () => {
  const env = `KX_REGISTRY=${reg}\nPLATFORM_TAG=aaaa1111\nPLATFORM_IMAGE=${reg}/release@${d(1)}\nPLATFORM_SITES_TAG=bbbb2222-sites\nPASSPORT_TAG=dddd4444\n`;
  const refs = pinnedRefs(env, COMPOSE, reg);
  const by = Object.fromEntries(refs.map((r) => [r.service, r]));
  assert.equal(by.platform.kind, 'digest'); assert.equal(by.platform.envVar, 'PLATFORM_IMAGE'); assert.equal(by.platform.repository, 'kx-test/release', 'Q-1112/13: ECR repository name is <prefix>/release, not "release"'); assert.equal(by.platform.digest, d(1)); assert.equal(by.platform.sourceRef, `${reg}/release@${d(1)}`);
  assert.equal(by['platform-sites'].kind, 'tag'); assert.equal(by['platform-sites'].sourceRef, `${reg}/platform:bbbb2222-sites`);
  assert.equal(by.passport.kind, 'tag', 'an absent *_IMAGE falls back to the tag pin');
  const bad = (pin) => pinnedRefs(`KX_REGISTRY=${reg}\nPLATFORM_TAG=a\nPLATFORM_IMAGE=${pin}\n`, COMPOSE, reg);
  assert.throws(() => bad('unset'), /must be <registry>\/release@sha256/, 'Q-1113 M6: *_IMAGE=unset is refused (compose would use the literal "unset")');
  assert.throws(() => bad(`${reg}/platform:aaaa1111`), /must be <registry>\/release@sha256/);
  assert.throws(() => bad(`${reg}/platform@${d(1)}`), /must be <registry>\/release@sha256/, 'only the release repository is a valid pin');
  assert.throws(() => bad(`sha256:${'a'.repeat(64)}`), /must be <registry>\/release@sha256/);
  assert.throws(() => bad(`evil.example/x/y@${d(1)}`), /must be <registry>\/release@sha256/);
});

test('H2 precedence (applyImageOverrides): --tag supersedes the carried *_IMAGE pin; --pin sets the new protected ref; both together pin the new digest', () => {
  const carried = `KX_REGISTRY=${reg}\nPLATFORM_TAG=old1111\nPLATFORM_IMAGE=${reg}/release@${d(1)}\nPASSPORT_TAG=pppp0001\nPASSPORT_IMAGE=${reg}/release@${d(4)}\n`;
  const tagOnly = applyImageOverrides(carried, { tags: ['platform=aaaa1111'] });
  assert.match(tagOnly, /^PLATFORM_TAG=aaaa1111$/m); assert.doesNotMatch(tagOnly, /^PLATFORM_IMAGE=/m, 'a new tag must drop the old pin so compose uses the new tag');
  assert.match(tagOnly, /^PASSPORT_IMAGE=.*release@sha256:/m, 'an untouched product keeps its carried pin');
  const tagAndPin = applyImageOverrides(carried, { tags: ['platform=aaaa1111'], pins: [`platform=${reg}/release@${d(9)}`] });
  assert.match(tagAndPin, /^PLATFORM_TAG=aaaa1111$/m); assert.match(tagAndPin, new RegExp(`^PLATFORM_IMAGE=${reg.replace(/[.]/g, '\\.')}/release@${d(9)}$`, 'm'));
  const pinOnly = applyImageOverrides(carried, { pins: [`passport=${reg}/release@${d(8)}`] });
  assert.match(pinOnly, new RegExp(`^PASSPORT_IMAGE=.*release@${d(8)}$`, 'm')); assert.match(pinOnly, /^PASSPORT_TAG=pppp0001$/m);
  assert.throws(() => applyImageOverrides(carried, { pins: ['platform=registry/release@sha256:bad'] }), (e) => e.code === 64);
  assert.throws(() => applyImageOverrides(carried, { pins: [`platform=${reg}/platform@${d(9)}`] }), (e) => e.code === 64, 'a non-release repository pin is refused');
  assert.throws(() => applyImageOverrides(carried, { tags: ['nope=x'] }), (e) => e.code === 64);
});

test('H1 preflight: a protected digest pin is verified in the release repository by digest and matched by manifest.protectedRef; missing/mismatch is refused with 67', () => {
  const env = `KX_REGISTRY=${reg}\nPLATFORM_TAG=aaaa1111\nPLATFORM_IMAGE=${reg}/release@${d(1)}\nPLATFORM_SITES_TAG=bbbb2222-sites\nPLATFORM_SITES_IMAGE=${reg}/release@${d(2)}\nPASSPORT_TAG=dddd4444\nPASSPORT_IMAGE=${reg}/release@${d(4)}\n`;
  const refs = pinnedRefs(env, COMPOSE, reg);
  const cand = [{ key: 'releases/manifests/test/latest.json', manifest }];
  assert.equal(manifestEntryFor(refs[0], cand).entry.protectedRef, `${reg}/release@${d(1)}`);
  const probes = Object.fromEntries(refs.map((r) => [r.service, { state: 'present', digest: r.digest }]));
  const ok = buildPreflightResult({ refs, probes, candidates: cand, env: 'test', bucket: 'b' });
  assert.equal(ok.ok, true, ok.text);
  const missing = buildPreflightResult({ refs, probes: { ...probes, platform: { state: 'missing', detail: 'ImageNotFoundException' } }, candidates: cand, env: 'test', bucket: 'b' });
  assert.equal(missing.exitCode, 67); assert.match(missing.text, /protected pin .*release@sha256:.*MISSING from the release repository/);
  const wrong = buildPreflightResult({ refs, probes: { ...probes, platform: { state: 'present', digest: d(77) } }, candidates: cand, env: 'test', bucket: 'b' });
  assert.equal(wrong.exitCode, 67);
  const noManifest = buildPreflightResult({ refs, probes, candidates: [], env: 'test', bucket: 'b' });
  assert.equal(noManifest.exitCode, 67, 'a protected pin must match a release manifest entry');
  assert.match(noManifest.text, /no release manifest records its protectedRef/);
  // Q-1112/13 H2: the pre-deploy candidate manifest names the NEW pins (deploy-preflight --candidate-manifest prepends it to the candidates)
  const withCandidate = buildPreflightResult({ refs, probes, candidates: [{ key: 'candidate manifest (/tmp/cand.json)', manifest, candidate: true }, ...cand], env: 'test', bucket: 'b' });
  assert.equal(withCandidate.ok, true, withCandidate.text);
  const newPinRef = { service: 'platform', kind: 'digest', repository: 'kx-test/release', digest: d(33), sourceRef: `${reg}/release@${d(33)}` };
  const freshManifest = { ...manifest, services: { ...manifest.services, platform: { ...manifest.services.platform, digest: d(33), protectedRef: `${reg}/release@${d(33)}` } } };
  assert.equal(buildPreflightResult({ refs: [newPinRef], probes: { platform: { state: 'present', digest: d(33) } }, candidates: [{ key: 'candidate manifest (/tmp/cand.json)', manifest: freshManifest, candidate: true }], env: 'test', bucket: 'b' }).ok, true, 'a new pin passes with its candidate manifest');
  assert.equal(buildPreflightResult({ refs: [newPinRef], probes: { platform: { state: 'present', digest: d(33) } }, candidates: cand, env: 'test', bucket: 'b' }).exitCode, 67, 'without the candidate manifest a new pin is refused');
  // Q-1112 H1: the ECR repository name handed to describe-images is <prefix>/release for a digest pin and <prefix>/<repo> for a legacy tag pin
  const captured = [];
  const fakeExec = (cmd, args) => { captured.push([cmd, ...args]); return { ok: true, stdout: refs[0].digest + '\n', stderr: '' }; };
  probeRef(refs[0], { provider: 'aws', exec: fakeExec });
  assert.equal(captured[0][captured[0].indexOf('--repository-name') + 1], 'kx-test/release');
  assert.ok(captured[0].includes(`imageDigest=${refs[0].digest}`));
  const tagEnv = `KX_REGISTRY=${reg}\nPLATFORM_TAG=aaaa1111\n`;
  const tagRef = pinnedRefs(tagEnv, COMPOSE, reg)[0];
  captured.length = 0;
  probeRef(tagRef, { provider: 'aws', exec: (cmd, args) => { captured.push([cmd, ...args]); return { ok: true, stdout: d(1) + '\n', stderr: '' }; } });
  assert.equal(captured[0][captured[0].indexOf('--repository-name') + 1], 'kx-test/platform');
});

test('M5 rotation survival with a rollback target (previous manifest): every digest pinned in the current and previous release stays protected-tagged; a digest rotated past rollback-3 is untagged and expires', () => {
  const depth = 3;
  const tags = new Map(); // tag -> digest in the release repository
  const pushedAt = new Map();
  const manifests = [];
  let releaseEnvText = '';
  let inv;
  for (let r = 0; r < 5; r++) {
    const at = NOW - (4 - r) * 20 * DAY;
    const platformDigest = d(10 + r);
    pushedAt.set(platformDigest, at);
    if (!pushedAt.has(d(4))) pushedAt.set(d(4), NOW - 80 * DAY);
    const tg = { platform: `t0${r}`, passport: 'ppp0' };
    const digests = { [`${reg}/platform:${tg.platform}`]: platformDigest, [`${reg}/passport:${tg.passport}`]: d(4) };
    releaseEnvText = `KX_REGISTRY=${reg}\nPLATFORM_TAG=${tg.platform}\nPASSPORT_TAG=${tg.passport}\n`;
    const m = buildManifest({ env: 'test', releaseId: `r${r}`, previousReleaseId: r ? `r${r - 1}` : null, registry: reg, releaseEnvText, composeText: COMPOSE, digests, compat: { platform: base, passport: base }, now: new Date(at).toISOString() });
    assert.deepEqual(m.services.platform.digest, platformDigest);
    manifests.push(m);
    inv = { repository: `${reg}/release`, images: [...pushedAt.keys()].map((dg) => ({ digest: dg, tags: [...tags].filter(([, v]) => v === dg).map(([k]) => k), pushedAt: pushedAt.get(dg) })) };
    for (const svc of ['platform', 'passport']) {
      const { ops } = planRotation(inv, svc, m.services[svc].digest, depth);
      for (const [op, tag, dg] of ops) { if (op === 'tag' || op === 'copy-candidate') tags.set(tag, dg); }
    }
  }
  const current = manifests[4], previous = manifests[3]; // rollback target = releases/previous (its release.env carries its pins)
  const pinned = new Set([...Object.values(current.services).map((s) => s.digest), ...Object.values(previous.services).map((s) => s.digest)]);
  // every pinned digest in current/previous has at least one protected tag in the release repository
  for (const dg of pinned) assert.ok([...tags.values()].includes(dg), `pinned digest ${dg.slice(0, 14)} has a protected tag`);
  const images = [...pushedAt.keys()].map((dg) => ({ digest: dg, tags: [...tags].filter(([, v]) => v === dg).map(([k]) => k), pushedAt: pushedAt.get(dg) }));
  const expired = simulate(releasePolicy, images, NOW + DAY);
  for (const dg of pinned) assert.equal(expired.has(dg), false, `pinned digest ${dg.slice(0, 14)} must not expire (tags: ${JSON.stringify(images.find((i) => i.digest === dg).tags)})`);
  // rollback to the previous release uses releases/previous/release.env pins: every previous pinned digest is still tagged and unexpired (asserted in pinned above)
  // negative case: the r0 digest rotated past rollback-3 is untagged, was pushed 80 days ago, and expires by the untagged>14d rule
  const retired = d(10);
  assert.deepEqual(images.find((i) => i.digest === retired).tags, []);
  assert.equal(expired.get(retired), 1, 'untagged digest pushed >14 days ago expires (candidate/deployed/rollback-1..3 only keep the last 4 releases)');
});

test('pinSurvival reads the pins from release.env + compose and proves they are the manifest protectedRefs; build tag may expire, protected copy must not', () => {
  const env = `KX_REGISTRY=${reg}\nPLATFORM_TAG=aaaa1111\nPLATFORM_IMAGE=${reg}/release@${d(1)}\nPLATFORM_SITES_TAG=bbbb2222-sites\nPLATFORM_SITES_IMAGE=${reg}/release@${d(2)}\nPASSPORT_TAG=dddd4444\nPASSPORT_IMAGE=${reg}/release@${d(4)}\n`;
  const rows = pinSurvival({ manifest, buildPolicy, releasePolicy, releaseEnvText: env, composeText: COMPOSE, registry: reg, buildTagOf: (s) => buildTags[s], pushedAt: NOW - 30 * DAY, now: NOW + 400 * DAY, newerImages: 15 });
  assert.equal(rows.length, 3);
  for (const r of rows) {
    assert.match(r.manifestRef, /\/release@sha256:[0-9a-f]{64}$/);
    assert.equal(r.pinKind, 'digest'); assert.equal(r.pinMatchesManifest, true, r.service); assert.equal(r.releaseEnvPin, r.manifestRef);
    assert.equal(r.buildTagExpired, true);
    assert.equal(r.protectedCopyExpired, false);
  }
  // L8: nothing is hand-added - the build-policy simulator itself still sees the build-tag image as expired (the rule did not change; the pin moved)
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

test('Q-1118 M1: the release-manifest CLI works when invoked through a symlinked path (realpath main guard)', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'q1098-sym-'));
  try {
    const linkDir = join(tmp, 'link'); mkdirSync(linkDir);
    symlinkSync(join(here, 'release-manifest.mjs'), join(linkDir, 'release-manifest.mjs'));
    writeFileSync(join(tmp, 'env'), 'PLATFORM_TAG=OLD\n');
    const r = spawnSync(process.execPath, [join(linkDir, 'release-manifest.mjs'), 'apply-overrides', '--release-env', join(tmp, 'env'), '--tag', 'platform=NEW', '--out', join(tmp, 'out')], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.match(readFileSync(join(tmp, 'out'), 'utf8'), /^PLATFORM_TAG=NEW$/m, 'a --tag applied through the symlinked CLI must not be silently dropped');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

test('Q-1117 M2: buildManifest records the *_IMAGE pin digest even when the build tag is moved (absent from digests) or absent/unset', () => {
  const envMoved = `KX_REGISTRY=${reg}\nPLATFORM_TAG=moved-tag\nPLATFORM_IMAGE=${reg}/release@${d(9)}\nPASSPORT_TAG=ppp\n`;
  const digests = { [`${reg}/passport:ppp`]: d(4) }; // no digest for the moved platform tag
  const mk = (releaseEnvText) => buildManifest({ env: 'test', releaseId: 'pin', registry: reg, releaseEnvText, composeText: COMPOSE, digests, compat: { platform: base, passport: base }, now: '2027-01-01T00:00:00Z' });
  const moved = mk(envMoved);
  assert.equal(moved.services.platform.digest, d(9), 'the pin digest is the running digest, not the moved tag digest');
  assert.equal(moved.services.platform.sourceRef, `${reg}/platform:moved-tag`);
  assert.equal(moved.services.platform.protectedRef, `${reg}/release@${d(9)}`);
  // Q-1117 L5: a pinned service whose tag is absent/unset is still recorded (was dropped)
  const absent = mk(`KX_REGISTRY=${reg}\nPLATFORM_IMAGE=${reg}/release@${d(9)}\nPASSPORT_TAG=ppp\n`);
  assert.equal(absent.services.platform.digest, d(9)); assert.equal(absent.services.platform.sourceRef, `${reg}/platform:unset`);
});

test('Q-1117 M1 / Q-1118 M3: a candidate manifest never excuses a moved legacy tag pin (candidate consulted only for digest pins); moved digest pin with candidate is still refused', () => {
  const tagRef = { service: 'platform', envVar: 'PLATFORM_TAG', kind: 'tag', repository: 'platform', tag: 't1', sourceRef: `${reg}/platform:t1` };
  const latest = { key: 'releases/manifests/test/latest.json', manifest: { services: { platform: { sourceRef: `${reg}/platform:t1`, digest: d(11), protectedRef: `${reg}/release@${d(11)}` } } } };
  const candNew = { key: 'candidate manifest (/tmp/c.json)', candidate: true, manifest: { services: { platform: { sourceRef: `${reg}/platform:t1`, digest: d(22), protectedRef: `${reg}/release@${d(22)}` } } } };
  const probes = { platform: { state: 'present', digest: d(22) } };
  assert.equal(buildPreflightResult({ refs: [tagRef], probes, candidates: [latest], env: 'test', bucket: 'b' }).exitCode, 67);
  const withCand = buildPreflightResult({ refs: [tagRef], probes, candidates: [candNew, latest], env: 'test', bucket: 'b' });
  assert.equal(withCand.exitCode, 67, 'a candidate manifest must not disable the moved-tag refusal for a legacy tag pin');
  assert.doesNotMatch(withCand.text, /candidate manifest/, 'no restore guidance may name a local candidate file');
  // a moved DIGEST pin is still refused even when its candidate records the new digest
  const pinRef = { service: 'platform', envVar: 'PLATFORM_IMAGE', kind: 'digest', repository: 'kx-test/release', digest: d(11), sourceRef: `${reg}/release@${d(11)}` };
  const r = buildPreflightResult({ refs: [pinRef], probes: { platform: { state: 'present', digest: d(22) } }, candidates: [candNew, latest], env: 'test', bucket: 'b' });
  assert.equal(r.exitCode, 67);
});

test('Q-1117 M2: CLI-level --candidate-manifest test (a new pin fails 67 without the candidate manifest, passes 0 with a valid one, and a wrong-env candidate is refused 64)', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'q1098-cli-'));
  try {
    const bin = join(tmp, 'bin'); mkdirSync(bin);
    const aws = ['#!/usr/bin/env bash', 'if [ "$1" = "ecr" ] && [ "$2" = "describe-images" ]; then echo "' + d(33) + '"; exit 0; fi', 'exit 1', ''].join('\n');
    writeFileSync(join(bin, 'aws'), aws, { mode: 0o755 });
    writeFileSync(join(tmp, 'release.env'), `KX_REGISTRY=${reg}\nPLATFORM_TAG=t1\nPLATFORM_IMAGE=${reg}/release@${d(33)}\n`);
    writeFileSync(join(tmp, 'compose.yml'), 'services:\n  platform:\n    image: ${PLATFORM_IMAGE:-${KX_REGISTRY}/platform:${PLATFORM_TAG:-unset}}\n');
    const candBase = { schema: 'kiorly.release-manifest/1', env: 'test', releaseId: 'r1', releaseRepository: `${reg}/release`, services: { platform: { sourceRef: `${reg}/platform:t1`, digest: d(33), protectedRef: `${reg}/release@${d(33)}`, protectedTags: ['deployed-platform'], compat: { appVersion: 't1', dbSchema: 'none', apiContract: 'v1' } } } };
    writeFileSync(join(tmp, 'cand.json'), JSON.stringify(candBase));
    writeFileSync(join(tmp, 'cand-prod.json'), JSON.stringify({ ...candBase, env: 'prod' }));
    const run = (...extra) => spawnSync(process.execPath, [join(here, 'deploy-preflight.mjs'), '--release-env', join(tmp, 'release.env'), '--compose', join(tmp, 'compose.yml'), '--env', 'test', '--registry', reg, '--bucket', 'b', '--provider', 'aws', ...extra], { encoding: 'utf8', env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } });
    const without = run();
    assert.equal(without.status, 67, without.stdout + without.stderr);
    const withCand = run('--candidate-manifest', join(tmp, 'cand.json'));
    assert.equal(withCand.status, 0, withCand.stdout + withCand.stderr);
    assert.match(withCand.stdout, /preflight ok/);
    const wrongEnv = run('--candidate-manifest', join(tmp, 'cand-prod.json'));
    assert.equal(wrongEnv.status, 64, wrongEnv.stderr);
    assert.match(wrongEnv.stderr, /does not match --env test/);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

test('Q-1117 M2: deploy.sh forwards KX_CANDIDATE_MANIFEST to preflight and refuses --pin unconditionally until the follow-up (source-level mutation guards)', () => {
  const sh = readFileSync(join(here, 'deploy.sh'), 'utf8');
  assert.match(sh, /--candidate-manifest "\$KX_CANDIDATE_MANIFEST"/, 'deploy.sh must forward KX_CANDIDATE_MANIFEST to deploy-preflight');
  assert.match(sh, /--pin \$p refused: the digest-pin path is not implemented yet/);
});
