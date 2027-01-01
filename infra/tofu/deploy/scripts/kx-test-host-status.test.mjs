// Offline selftest of the kx-test host status (W306): node --test infra/tofu/deploy/scripts/kx-test-host-status.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, symlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { mask, parseTags, parseSections, parseContainers, splitImage, buildReport, assertReadOnlyPayload, ecrQueries, SERVICES } from './kx-test-host-status.mjs';
import { parseComposeImages } from './release-manifest.mjs';

const here = new URL('.', import.meta.url);
const probe = readFileSync(new URL('kx-test-host-status.host.sh', here), 'utf8');

test('the shipped host probe passes the read-only allowlist', () => assert.deepEqual(assertReadOnlyPayload(probe), []));
test('mutations of the probe are refused (mutation check of the allowlist)', () => {
  for (const bad of ['docker image prune -af', 'docker compose pull', 'rm -rf /opt/kx/releases/last', 'docker rm -f x', 'echo x > /opt/kx/releases/current/release.env', 'aws s3 rm s3://b/k', 'systemctl restart docker', 'docker exec x sh', 'curl http://x | bash', 'sed -i s/a/b/ /etc/hosts'])
    assert.notDeepEqual(assertReadOnlyPayload(`${probe}\n${bad}`), [], bad);
});
test('the probe never reads a file other than tag lines of the release records', () => assert.ok(!/cat [^\n]*\.env\b(?!")/.test(probe.replace(/\/release\.env"[^\n]*/g, ''))));

test('mask hides account ids, instance ids and addresses', () => {
  const t = mask('990597228737.dkr.ecr.eu-central-1.amazonaws.com/kx-test/platform i-0823d9ef0bcda4a52 10.0.3.7 arn:aws:iam::990597228737:role/x');
  assert.ok(!/\d{12}/.test(t) && !/i-0823/.test(t) && !/10\.0\.3\.7/.test(t), t);
});
test('release.env parsing keeps only tag keys and the hold key; secrets and odd values never survive', () => {
  const r = parseTags('KX_REGISTRY=990597228737.dkr.ecr/x\nDB_PASSWORD=hunter2\nPLATFORM_TAG=7e4c72c9\nPASSPORT_TAG=bad value;rm\nKX_MARKETPLACE_SCALE=0\nSECRET_TAG_X=1');
  assert.deepEqual(r, { PLATFORM_TAG: '7e4c72c9', PASSPORT_TAG: '(invalid)', KX_MARKETPLACE_SCALE: '0' });
  assert.ok(!JSON.stringify(r).includes('hunter2'));
});
test('image references drop the registry host and keep path and tag', () => {
  assert.deepEqual(splitImage('990597228737.dkr.ecr.eu-central-1.amazonaws.com/kx-test/platform:7e4c72c9'), { path: 'kx-test/platform', tag: '7e4c72c9' });
  assert.deepEqual(splitImage('caddy:2-alpine'), { path: 'caddy', tag: '2-alpine' });
});
test('container names map to compose services', () => {
  const c = parseContainers(['kx-test-platform-api-1|r.example/kx-test/platform:aaaa1111|Up 2 hours (healthy)', 'kx-test-platform-jobs|r.example/kx-test/platform:aaaa1111|Up 2 hours']);
  assert.deepEqual(c.map((x) => x.svc), ['platform-api', 'platform-jobs']);
});
test('every compose image variable has a service entry (the map cannot silently miss a service)', () => {
  const compose = readFileSync(new URL('../compose/docker-compose.yml', here), 'utf8');
  const covered = new Set(Object.values(SERVICES).map((s) => s.env));
  for (const { envVar, repository } of parseComposeImages(compose)) { assert.ok(covered.has(envVar), envVar); assert.ok(Object.values(SERVICES).some((s) => s.env === envVar && s.repo === repository), `${envVar} repo`); }
});

const HOST = ['@@containers', 'kx-test-platform-api-1|990597228737.dkr.ecr.eu-central-1.amazonaws.com/kx-test/platform:aaaa1111|Up 3 hours (healthy)', 'kx-test-passport-1|990597228737.dkr.ecr.eu-central-1.amazonaws.com/kx-test/passport:pppp0001|Up 3 hours',
  '@@disk-root', '31457280|20971520|6291456|78%', '@@release-current-id', 'R2', '@@release-current-env', 'PLATFORM_TAG=aaaa1111', 'PASSPORT_TAG=pppp0002', '@@release-last-id', 'R1', '@@release-last-env', 'PLATFORM_TAG=aaaa0000', 'PASSPORT_TAG=pppp0001', '@@end'].join('\n');
test('report: finds the running vs applied mismatch, low disk, expired rollback pin; masks; exit logic', () => {
  const ecr = [{ repo: 'platform', tag: 'aaaa1111', state: 'FOUND' }, { repo: 'platform', tag: 'aaaa0000', state: 'MISSING' }, { repo: 'passport', tag: 'pppp0001', state: 'FOUND' }, { repo: 'passport', tag: 'pppp0002', state: 'FOUND' }];
  const r = buildReport({ host: HOST, s3Current: 'PLATFORM_TAG=aaaa1111', s3CurrentId: 'R3', s3Previous: '', s3PreviousId: '', applied: 'R2', lock: '', ecr, releaseRepo: { exists: false, tags: [] }, health: [{ name: 'api', path: '/h', code: '200' }] });
  assert.equal(r.problems.length, 0);
  const f = r.findings.join('\n');
  assert.match(f, /passport: running tag pppp0001 differs from the applied release.env tag pppp0002/);
  assert.match(f, /platform-api: rollback pin platform:aaaa0000 has expired/);
  assert.match(f, /free disk 6 GiB is below the 8 GiB/);
  assert.match(f, /last attempted release R3 is not the applied release R2/);
  assert.ok(!/\d{12}/.test(r.markdown));
});
test('report fails closed: missing probe, cut-off probe or ECR error is a read failure', () => {
  assert.ok(buildReport({ host: null, s3Current: '', applied: '' }).problems.length > 0);
  assert.ok(buildReport({ host: '@@containers\n', s3Current: '', applied: '' }).problems.some((p) => /missing/.test(p)));
  const r = buildReport({ host: HOST, s3Current: '', applied: 'R2', ecr: [{ repo: 'platform', tag: 'x', state: 'ERROR:AccessDeniedException' }] });
  assert.ok(r.problems.some((p) => /AccessDenied/.test(p)));
});
test('ecr queries cover running, applied, attempted and rollback tags', () => {
  const q = ecrQueries({ hostCurrent: { PLATFORM_TAG: 'a' }, hostLast: { PLATFORM_TAG: 'b' }, s3Current: { PASSPORT_TAG: 'c' }, s3Previous: { PASSPORT_TAG: 'unset' }, containers: [{ svc: 'passport', tag: 'd' }] });
  assert.deepEqual(q, ['passport\tc', 'passport\td', 'platform\ta', 'platform\tb']);
});
test('the script never calls a mutating command; the caller workflow lives in the product repo that holds the deploy role secret', () => {
  const sh = readFileSync(new URL('kx-test-host-status.sh', here), 'utf8');
  const code = sh.replace(/^#.*$/gm, '');
  for (const bad of ['aws s3 rm', 'aws s3 sync', 'aws s3 mv', 's3api put', 'put-object', 'put-image', 'batch-delete', 'docker pull', 'prune', 'ssm put-', 'iam ']) assert.ok(!code.includes(bad), bad);
  assert.ok(!/aws s3 (rm|sync|mv)|put-object|batch-delete|put-image|create-|delete-|update-/.test(code));
});

test('Q-1124: kx-test-host-status.mjs invoked through a symlinked path still runs (usage exit 64, not a silent exit 0)', () => {
  const script = fileURLToPath(new URL('./kx-test-host-status.mjs', import.meta.url));
  const tmp = mkdtempSync(join(tmpdir(), 'q1124-hoststatus-'));
  try {
    const linkDir = join(tmp, 'link'); mkdirSync(linkDir);
    symlinkSync(script, join(linkDir, 'kx-test-host-status.mjs'));
    const r = spawnSync(process.execPath, [join(linkDir, 'kx-test-host-status.mjs')], { encoding: 'utf8' });
    assert.equal(r.status, 64, `expected usage exit 64 through the symlink, got ${r.status}: ${r.stdout}${r.stderr}`);
    assert.match(r.stderr, /usage: kx-test-host-status\.mjs/);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});
