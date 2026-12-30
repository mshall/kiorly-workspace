// node --test infra/tofu/deploy/scripts/deploy-preflight.test.mjs   (offline, synthetic digests; Q-614, D-AG)
import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyAwsProbe, classifyBuildxProbe, manifestEntryFor, manifestKeysFor, buildPreflightResult, EXIT_REFUSED } from './deploy-preflight.mjs';

const d = (n) => 'sha256:' + n.toString(16).padStart(64, '0');
const reg = 'r.example/kx-test';
const ref = (service, tag) => ({ service, envVar: service.toUpperCase().replace(/-/g, '_') + '_TAG', repository: 'platform', tag, sourceRef: `${reg}/platform:${tag}` });
const entry = (r, digest) => ({ sourceRef: r.sourceRef, digest, protectedRef: `${reg}/release@${digest}`, protectedTags: [`deployed-${r.service}`] });
const latestKey = 'releases/manifests/test/latest.json';
const prevKey = 'releases/manifests/test/prev-rid.json';

test('classifyAwsProbe: a digest is present, ImageNotFoundException is missing, anything else is an error (never present)', () => {
  assert.deepEqual(classifyAwsProbe({ ok: true, stdout: d(1) + '\n' }), { state: 'present', digest: d(1) });
  const missing = classifyAwsProbe({ ok: false, stderr: 'An error occurred (ImageNotFoundException) when calling the DescribeImages operation: ...' });
  assert.equal(missing.state, 'missing');
  assert.match(missing.detail, /ImageNotFoundException/);
  assert.equal(classifyAwsProbe({ ok: false, stderr: 'An error occurred (AccessDeniedException) when calling ...' }).state, 'error');
  assert.equal(classifyAwsProbe({ ok: true, stdout: '' }).state, 'error', 'empty output is not a pullable image');
  assert.equal(classifyAwsProbe({ ok: true, stdout: 'not-a-digest' }).state, 'error', 'a non-digest answer is not a pullable image');
});

test('classifyBuildxProbe: a digest is present; manifest-not-found is missing; auth or other errors are errors', () => {
  assert.deepEqual(classifyBuildxProbe({ ok: true, stdout: d(2) + '\n' }), { state: 'present', digest: d(2) });
  assert.equal(classifyBuildxProbe({ ok: false, stderr: 'ERROR: r.example/kx-test/platform:x: not found' }).state, 'missing');
  assert.equal(classifyBuildxProbe({ ok: false, stderr: 'ERROR: unauthorized: authentication required' }).state, 'error');
  assert.equal(classifyBuildxProbe({ ok: true, stdout: 'garbage' }).state, 'error');
});

test('manifestEntryFor finds the entry by sourceRef across candidates in priority order and never guesses', () => {
  const target = { key: prevKey, manifest: { services: { 'platform-sites': entry(ref('platform-sites', '3cb372dc-sites'), d(7)) } } };
  const latest = { key: latestKey, manifest: { services: { 'platform-sites': entry(ref('platform-sites', 'other-sites'), d(8)) } } };
  const hit = manifestEntryFor(ref('platform-sites', '3cb372dc-sites'), [target, latest]);
  assert.equal(hit.key, prevKey);
  assert.equal(hit.entry.digest, d(7));
  assert.equal(manifestEntryFor(ref('platform-sites', 'deadbeef-sites'), [target, latest]), null, 'a different tag is not matched');
  assert.equal(manifestEntryFor(ref('platform-sites', '3cb372dc-sites'), [{ key: 'x', manifest: null }]), null, 'an unreadable manifest is not a match');
});

test('manifestKeysFor: rollback uses the previous release manifest then latest; a normal release uses the running release manifest then latest', () => {
  assert.deepEqual(manifestKeysFor({ env: 'test', rollback: true, previousId: 'prev-rid', currentId: 'cur-rid' }), [prevKey, latestKey]);
  assert.deepEqual(manifestKeysFor({ env: 'test', rollback: false, previousId: 'prev-rid', currentId: 'cur-rid' }), ['releases/manifests/test/cur-rid.json', latestKey]);
  assert.deepEqual(manifestKeysFor({ env: 'test', rollback: false, currentId: '' }), [latestKey]);
  assert.deepEqual(manifestKeysFor({ env: 'test', rollback: true, previousId: 'latest' }), [latestKey]);
  assert.deepEqual(manifestKeysFor({ env: '', rollback: false }), []);
});

test('buildPreflightResult: a missing pinned image is refused; the text names it, the manifest and ecr-protect.sh restore --manifest', () => {
  const r = ref('platform-sites', '3cb372dc-sites');
  const manifest = { releaseId: 'cur-rid', services: { 'platform-sites': entry(r, d(7)) } };
  const res = buildPreflightResult({ refs: [r], probes: { 'platform-sites': { state: 'missing', detail: 'ImageNotFoundException ...' } }, candidates: [{ key: latestKey, manifest }], checkedKeys: [latestKey], env: 'test', bucket: 'kx-test-deploy', rollback: false });
  assert.equal(res.ok, false);
  assert.equal(res.exitCode, EXIT_REFUSED);
  assert.match(res.text, /PREFLIGHT REFUSED/);
  assert.match(res.text, /platform-sites/);
  assert.match(res.text, /3cb372dc-sites/);
  assert.match(res.text, /ecr-protect\.sh restore --manifest/);
  assert.match(res.text, /releases\/manifests\/test\/latest\.json/);
  assert.match(res.text, /s3:\/\/kx-test-deploy\/releases\/manifests\/test\/latest\.json/);
  assert.match(res.text, new RegExp(d(7)));
  assert.match(res.text, /protectedRef/);
});

test('buildPreflightResult: rollback guidance names deploy.sh <env> --rollback; a normal release names no rollback', () => {
  const r = ref('platform-sites', '3cb372dc-sites');
  const manifest = { services: { 'platform-sites': entry(r, d(7)) } };
  const base = { refs: [r], probes: { 'platform-sites': { state: 'missing', detail: 'ImageNotFoundException' } }, candidates: [{ key: prevKey, manifest }], checkedKeys: [prevKey], env: 'test', bucket: 'b' };
  const rb = buildPreflightResult({ ...base, rollback: true });
  assert.match(rb.text, /deploy\.sh test --rollback/);
  assert.match(rb.text, /releases\/manifests\/test\/prev-rid\.json/);
  const rel = buildPreflightResult({ ...base, rollback: false, checkedKeys: ['releases/manifests/test/cur-rid.json', latestKey] });
  assert.doesNotMatch(rel.text, /--rollback/);
  assert.match(rel.text, /aws s3 cp s3:\/\/b\/releases\/manifests\/test\/prev-rid\.json/);
});

test('buildPreflightResult: a moved digest is refused with both digests, and a probe error is refused as unverifiable', () => {
  const r = ref('platform-sites', '3cb372dc-sites');
  const manifest = { services: { 'platform-sites': entry(r, d(7)) } };
  const moved = buildPreflightResult({ refs: [r], probes: { 'platform-sites': { state: 'present', digest: d(9) } }, candidates: [{ key: latestKey, manifest }], checkedKeys: [latestKey], env: 'test', bucket: 'b', rollback: false });
  assert.equal(moved.ok, false);
  assert.equal(moved.exitCode, EXIT_REFUSED);
  assert.match(moved.text, /the tag moved/);
  assert.match(moved.text, new RegExp(d(9)));
  assert.match(moved.text, new RegExp(d(7)));
  assert.match(moved.text, /ecr-protect\.sh restore --manifest/);
  const unverifiable = buildPreflightResult({ refs: [r], probes: { 'platform-sites': { state: 'error', detail: 'AccessDeniedException: nope' } }, candidates: [], checkedKeys: [], env: 'test', bucket: 'b', rollback: false });
  assert.equal(unverifiable.ok, false);
  assert.equal(unverifiable.exitCode, EXIT_REFUSED);
  assert.match(unverifiable.text, /could not be verified/);
  assert.match(unverifiable.text, /AccessDeniedException/);
});

test('buildPreflightResult: a missing tag no manifest records is refused, explained and still names the restore command', () => {
  const r = ref('platform-sites', 'deadbeef-sites');
  const res = buildPreflightResult({ refs: [r], probes: { 'platform-sites': { state: 'missing', detail: 'ImageNotFoundException' } }, candidates: [], checkedKeys: [latestKey], env: 'test', bucket: 'b', rollback: false });
  assert.equal(res.ok, false);
  assert.match(res.text, /no release manifest records this source reference/);
  assert.match(res.text, /Rebuild and push the tag/);
  assert.match(res.text, /ecr-protect\.sh restore --manifest/);
});

test('buildPreflightResult: all pins present and matching is ok; a present new tag without a manifest entry is ok; no pins is ok', () => {
  const r = ref('platform-sites', '3cb372dc-sites');
  const manifest = { services: { 'platform-sites': entry(r, d(7)) } };
  const ok = buildPreflightResult({ refs: [r], probes: { 'platform-sites': { state: 'present', digest: d(7) } }, candidates: [{ key: latestKey, manifest }], checkedKeys: [latestKey], env: 'test', bucket: 'b', rollback: false });
  assert.equal(ok.ok, true);
  assert.equal(ok.exitCode, 0);
  assert.match(ok.text, /preflight ok: 1 pinned image\(s\) resolve \(platform-sites\)/);
  const fresh = ref('platform-sites', 'fresh-sites');
  const okNew = buildPreflightResult({ refs: [fresh], probes: { 'platform-sites': { state: 'present', digest: d(9) } }, candidates: [{ key: latestKey, manifest }], checkedKeys: [latestKey], env: 'test', bucket: 'b', rollback: false });
  assert.equal(okNew.ok, true, 'a present new tag has no manifest entry yet and is not a failure');
  const none = buildPreflightResult({ refs: [], probes: {}, env: 'test', bucket: 'b' });
  assert.equal(none.ok, true);
  assert.match(none.text, /preflight ok: no pinned images/);
});
