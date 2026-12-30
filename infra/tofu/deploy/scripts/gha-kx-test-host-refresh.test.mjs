// Offline tests for gha-kx-test-host-refresh.sh (the workflow driver for the Q-861 TEST host-script refresh route).
// Runs the REAL driver against an offline stand-in AWS CLI (test/host-refresh-shim/aws), a fake S3 store and a fixture host tree:
// the stand-in's SSM send-command executes the driver's remote script locally with the fixture refresh env overrides, so the real
// kx-host-refresh.sh runs end to end (verify-source -> plan -> verify-render -> apply -> idempotency). No AWS call, no credentials,
// no host change outside the temp fixture. Synthetic secret sentinels prove the logs print names/hashes only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, cpSync, copyFileSync, readFileSync, writeFileSync, rmSync, existsSync, readdirSync, chmodSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..', '..', '..', '..');
const SCRIPT = join(HERE, 'gha-kx-test-host-refresh.sh');
const SHIM = join(HERE, 'test', 'host-refresh-shim');
const manifest = JSON.parse(readFileSync(join(HERE, 'host-refresh-manifest.json'), 'utf8'));
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const FAKE_BUCKET = 'kx-test-deploy-000000000000';
const FAKE_INSTANCE = 'i-0fa4e5test0001';
const PLAN_SHA = 'a'.repeat(40);
const APPLY_SHA = 'b'.repeat(40);

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'kx-gha-refresh-'));
  const bin = join(root, 'bin'); const s3 = join(root, 's3'); const hostRoot = join(root, 'host'); const state = join(root, 'aws-state');
  for (const d of [bin, s3, hostRoot, state]) mkdirSync(d, { recursive: true });
  const lib = join(hostRoot, 'lib'); const env = join(hostRoot, 'env'); const units = join(hostRoot, 'units');
  const backups = join(hostRoot, 'backups'); const lockdir = join(hostRoot, 'lock');
  for (const d of [lib, env, units, backups, lockdir]) mkdirSync(d, { recursive: true });
  // fixture live host: all managed files identical except a stale renderer and two missing provider templates; one manual extra file.
  for (const f of manifest.files) {
    if (f.name.startsWith('provider.') || f.name === 'kx-render-env.sh') continue;
    copyFileSync(join(REPO, f.path), join(lib, f.name));
    chmodSync(join(lib, f.name), f.mode === '0755' ? 0o755 : 0o644);
  }
  writeFileSync(join(lib, 'kx-render-env.sh'), '# stale host renderer (3 Dec)\n', { mode: 0o755 });
  writeFileSync(join(lib, 'manual-extra.sh'), 'echo keep\n', { mode: 0o755 });
  writeFileSync(join(env, 'provider.env'), 'SECRET_A=TOPSECRET_SENTINEL_123\nOTHER=2\n', { mode: 0o600 });
  writeFileSync(join(env, 'edge.env'), 'KX_ORIGIN_SECRET=SECOND_SENTINEL_456\n', { mode: 0o600 });
  mkdirSync(join(env, 'orthanc-keys'));
  writeFileSync(join(env, 'orthanc-keys', 'master.key'), 'MASTERKEY_SENTINEL_789\n', { mode: 0o600 });
  writeFileSync(join(env, '.envstate'), 'DOTFILE_SENTINEL_111\n', { mode: 0o600 });
  const rel = join(hostRoot, 'releases', 'current'); mkdirSync(rel, { recursive: true });
  writeFileSync(join(rel, 'RELEASE_ID'), '20261230T150025Z-4ed534a8\n');
  writeFileSync(join(hostRoot, 'host.env'), 'KX_ENV=test\nKX_PROVIDER=aws\nKX_REGION=eu-central-1\nKX_DB_MODE=split\nKX_PRODUCTS="alpha beta"\nKX_DATABASES="db_one db_two"\n');
  for (const name of ['aws', 'gh', 'flock', 'kx-render-env.sh']) {
    copyFileSync(join(SHIM, name), join(bin, name));
    chmodSync(join(bin, name), 0o755);
  }
  const runFile = join(root, 'gh-runs.json');
  const planRun = { id: 9001, path: '.github/workflows/kx-test-host-refresh.yml', event: 'workflow_dispatch', head_branch: 'main', status: 'completed', conclusion: 'success', head_sha: PLAN_SHA };
  writeFileSync(runFile, JSON.stringify([planRun]));
  const envs = {
    PATH: `${bin}:${process.env.PATH}`,
    AWS_REGION: 'eu-central-1', DEPLOY_BUCKET: FAKE_BUCKET,
    GITHUB_REPOSITORY: 'mshall/kiorly-marketplace', GITHUB_REF: 'refs/heads/main', GITHUB_RUN_ID: '9001', GITHUB_RUN_ATTEMPT: '1', GITHUB_SHA: PLAN_SHA, GH_TOKEN: 'fake-token',
    FAKE_S3_ROOT: s3, FAKE_HOST_ROOT: hostRoot, FAKE_AWS_STATE: state, FAKE_GH_RUN_FILE: runFile,
    KX_REFRESH_HOST_ENV: join(hostRoot, 'host.env'), KX_REFRESH_LIB_DIR: lib, KX_REFRESH_ENV_DIR: env, KX_REFRESH_UNITS_DIR: units,
    KX_REFRESH_BACKUP_ROOT: backups, KX_REFRESH_RELEASE_LINK: rel, KX_REFRESH_SYSTEMCTL: 'none', KX_REFRESH_LOCK: join(lockdir, 'kx-deploy.lock'),
    KX_REFRESH_RENDERER: join(bin, 'kx-render-env.sh'), TMPDIR: hostRoot,
  };
  return { root, bin, s3, hostRoot, state, lib, env, units, backups, rel, envs, runFile, planRun };
}
function run(f, extra = {}) {
  const r = spawnSync('bash', [SCRIPT], { cwd: REPO, encoding: 'utf8', env: { ...process.env, ...f.envs, ...extra } });
  return { code: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}
const SENTINELS = ['PROVIDER_SECRET_SENTINEL_000', 'MARKETPLACE_SECRET_SENTINEL_111', 'EDGE_SECRET_SENTINEL_222', 'PG_SECRET_SENTINEL_333',
  'LIVE_SECRET_SENTINEL_444', 'FRAGMENT_SENTINEL_555', 'TOPSECRET_SENTINEL_123', 'SECOND_SENTINEL_456', 'MASTERKEY_SENTINEL_789', 'DOTFILE_SENTINEL_111'];
const assertNoSecrets = (out) => { for (const s of SENTINELS) assert.ok(!out.includes(s), `output leaked a secret value: ${s}`); };
const markerPath = (f, runId) => join(f.s3, FAKE_BUCKET, 'releases', 'host-refresh', '4ccea5df', `plan-${runId}.json`);
const lockPath = (f) => join(f.s3, FAKE_BUCKET, 'locks', 'gha-deploy.lock');
const readMarker = (f, runId) => JSON.parse(readFileSync(markerPath(f, runId), 'utf8'));

test('plan: stages from the pinned commit, uploads under releases/host-refresh, prints names only, writes a plan marker, changes nothing on the host', () => {
  const f = fixture();
  try {
    const r = run(f, { MODE: 'plan' });
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /step0: source expected=17 missing=0 mismatch=0 pinned=4ccea5df98c1d3538923cb2ae3d73753ec5be712/);
    assert.match(r.out, /step1: staged objects=21 prefix=s3:\/\/<deploy-bucket>\/releases\/host-refresh\/4ccea5df\/stage\//);
    assert.match(r.out, /^tooling_digests: kx-host-refresh\.sh=[0-9a-f]{12} host-refresh-manifest\.json=[0-9a-f]{12} kx-host-refresh-manifest\.mjs=[0-9a-f]{12} \(carried into every SSM command\)$/m);
    assert.match(r.out, /^plan: digest=[0-9a-f]{64} rc=1 changes=3$/m);
    assert.doesNotMatch(r.out, /verify_render:/, 'plan must not execute the renderer (pre-refresh renderer ignores KX_ENV_OUT)');
    assert.match(r.out, /^PLAN_OK run=9001 pin=4ccea5df98c1d3538923cb2ae3d73753ec5be712 tooling_sha256=[0-9a-f]{64} plan_digest=[0-9a-f]{64} plan_rc=1 changes=3 marker=s3:\/\/<deploy-bucket>\/releases\/host-refresh\/4ccea5df\/plan-9001\.json$/m);
    // marker is a valid plan record under releases/ (the only object prefix the OIDC role can write)
    const m = readMarker(f, 9001);
    assert.equal(m.schemaVersion, 1); assert.equal(m.mode, 'plan'); assert.equal(m.workflow, 'kx-test-host-refresh');
    assert.equal(m.repo, 'mshall/kiorly-marketplace'); assert.equal(m.runId, '9001'); assert.equal(m.pin, '4ccea5df98c1d3538923cb2ae3d73753ec5be712');
    assert.equal(m.host, 'kx-test'); assert.equal(m.planRc, 1); assert.equal(m.planChanges, '3'); assert.match(m.planDigest, /^[0-9a-f]{64}$/);
    assert.match(m.toolingSha256, /^[0-9a-f]{64}$/); assert.ok(m.expiresAtEpoch > m.createdAtEpoch);
    // read-only on the host: stale renderer and missing templates unchanged; no units, no backup, no lock left, no env change
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
    assert.ok(!existsSync(join(f.lib, 'provider.env.template')));
    assert.equal(readdirSync(f.units).length, 0);
    assert.equal(readdirSync(f.backups).length, 0);
    assert.ok(!existsSync(lockPath(f)), 'plan must not take the deploy lock');
    assert.equal(readFileSync(join(f.env, 'provider.env'), 'utf8'), 'SECRET_A=TOPSECRET_SENTINEL_123\nOTHER=2\n');
    assertNoSecrets(r.out);
    assert.ok(!r.out.includes(FAKE_INSTANCE), 'logs must not print the instance id');
    assert.ok(!r.out.includes(FAKE_BUCKET), 'logs print <deploy-bucket>, not the literal bucket name');
    // the marker object set is exactly the 21 staged objects + the plan marker
    const stageDir = join(f.s3, FAKE_BUCKET, 'releases', 'host-refresh', '4ccea5df', 'stage');
    assert.equal(readdirSync(stageDir).length, 21);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('plan never executes the renderer; apply runs --verify-render only after the pinned renderer is installed', () => {
  const f = fixture();
  try {
    const spy = join(f.root, 'renderer-spy.log');
    const spyScript = join(f.root, 'spy-renderer.sh');
    writeFileSync(spyScript, `#!/usr/bin/env bash\n: "\${KX_ENV_OUT:?}"\necho called >> '${spy}'\nexec '${join(f.bin, 'kx-render-env.sh')}' "$@"\n`);
    chmodSync(spyScript, 0o755);
    const summary = join(f.root, 'step-summary.md');
    const extra = { KX_REFRESH_RENDERER: spyScript, GITHUB_STEP_SUMMARY: summary };
    let r = run(f, { MODE: 'plan', ...extra });
    assert.equal(r.code, 0, r.out);
    assert.ok(!existsSync(spy), 'plan must not run any renderer');
    assert.doesNotMatch(r.out, /verify_render:/);
    assert.match(readFileSync(summary, 'utf8'), /no renderer was executed by this plan/);
    r = run(f, { MODE: 'apply', PLAN_RUN_ID: '9001', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA, ...extra });
    assert.equal(r.code, 0, r.out);
    assert.ok(existsSync(spy), 'apply runs --verify-render after --apply (runbook Step 5)');
    assert.match(r.out, /^verify_render: done \(names only; temp dir removed\)$/m);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('host stderr is printed with identifier-like lines redacted (account/instance/ARN/s3 uri), safe lines kept', () => {
  const f = fixture();
  try {
    const r = run(f, { MODE: 'plan', FAKE_SSM_STDERR_UNSAFE: '1' });
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /\[redacted host stderr line: identifier-like content\]/);
    assert.match(r.out, /^SAFE host note: deploy lock held \(rc=3\)$/m, 'non-identifier host stderr lines are kept');
    assert.ok(!r.out.includes('123456789012'), 'account-id-like digits redacted');
    assert.ok(!r.out.includes('arn:aws:'), 'ARN redacted');
    assert.ok(!r.out.includes(FAKE_INSTANCE), 'instance id redacted');
    assert.ok(!r.out.includes('s3://kx-test-deploy-123456789012'), 'unsafe s3 uri line redacted');
    assert.ok(!r.out.includes('aws failed:'), 'the identifier-bearing stderr line is not printed');
    assertNoSecrets(r.out);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('plan twice: the plan digest and tooling sha256 are deterministic across runs; a second marker does not disturb the first', () => {
  const f = fixture();
  try {
    let r = run(f, { MODE: 'plan' });
    assert.equal(r.code, 0, r.out);
    const m1 = readMarker(f, 9001);
    r = run(f, { MODE: 'plan', GITHUB_RUN_ID: '9002', GITHUB_SHA: 'c'.repeat(40) });
    assert.equal(r.code, 0, r.out);
    const m2 = readMarker(f, 9002);
    assert.equal(m2.planDigest, m1.planDigest);
    assert.equal(m2.toolingSha256, m1.toolingSha256);
    assert.ok(existsSync(markerPath(f, 9001)));
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('apply after a successful plan: verifies the plan run + digest, applies, proves idempotency, keeps the backup and releases the lock', () => {
  const f = fixture();
  try {
    let r = run(f, { MODE: 'plan' });
    assert.equal(r.code, 0, r.out);
    const m1 = readMarker(f, 9001);
    r = run(f, { MODE: 'apply', PLAN_RUN_ID: '9001', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA });
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^lock: acquired locks\/gha-deploy\.lock$/m);
    assert.match(r.out, /^plan_check: host plan digest equals the reviewed plan \([0-9a-f]{64}\); applying$/m);
    assert.match(r.out, /^applied: updated=1 installed=2 units_changed=1 backup=/m);
    assert.match(r.out, /^already in sync: nothing to do$/m);
    assert.match(r.out, /^verify_render: done \(names only; temp dir removed\)$/m);
    assert.match(r.out, /^APPLY_OK run=9100 plan_run=9001 pin=4ccea5df98c1d3538923cb2ae3d73753ec5be712 tooling_sha256=[0-9a-f]{64} plan_digest=[0-9a-f]{64} backup_stamp=\d{8}T\d{6}Z$/m);
    assert.match(r.out, /^deploy lock released$/m);
    // host refreshed exactly: managed files match the manifest; unit copies exist; backup holds the pre-refresh state
    assert.equal(sha(readFileSync(join(f.lib, 'kx-render-env.sh'))), manifest.files.find((x) => x.name === 'kx-render-env.sh').sha256);
    assert.equal(sha(readFileSync(join(f.lib, 'provider.env.template'))), manifest.files.find((x) => x.name === 'provider.env.template').sha256);
    assert.equal(readFileSync(join(f.lib, 'manual-extra.sh'), 'utf8'), 'echo keep\n');
    for (const u of ['kx.service', 'kx-backup.service', 'kx-backup.timer', 'kx-deploy-poll.service', 'kx-deploy-poll.timer']) assert.equal(sha(readFileSync(join(f.units, u))), manifest.files.find((x) => x.name === u).sha256, u);
    assert.equal(readdirSync(f.backups).length, 1);
    const bdir = join(f.backups, readdirSync(f.backups)[0]);
    assert.equal(readFileSync(join(bdir, 'lib', 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
    assert.ok(existsSync(join(bdir, 'env', 'orthanc-keys', 'master.key')));
    assert.ok(existsSync(markerPath(f, 9001)), 'the plan marker is evidence and is kept');
    assert.ok(!existsSync(lockPath(f)), 'deploy lock released');
    // env unchanged incl. nested key + dotfile
    assert.equal(readFileSync(join(f.env, 'provider.env'), 'utf8'), 'SECRET_A=TOPSECRET_SENTINEL_123\nOTHER=2\n');
    assert.equal(readFileSync(join(f.env, 'orthanc-keys', 'master.key'), 'utf8'), 'MASTERKEY_SENTINEL_789\n');
    assert.equal(readFileSync(join(f.env, '.envstate'), 'utf8'), 'DOTFILE_SENTINEL_111\n');
    assertNoSecrets(r.out);
    assert.ok(!r.out.includes(FAKE_INSTANCE));
    assert.ok(!r.out.includes(FAKE_BUCKET));
    // the reviewed digest really was the plan's digest
    assert.match(r.out, new RegExp(`plan_digest=${m1.planDigest}`));
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('apply is refused without plan_run_id, and nothing on the host changes', () => {
  const f = fixture();
  try {
    const r = run(f, { MODE: 'apply', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /apply requires plan_run_id/);
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
    assert.ok(!existsSync(join(f.lib, 'provider.env.template')));
    assert.equal(readdirSync(f.backups).length, 0);
    assert.ok(!existsSync(lockPath(f)));
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('apply is refused when no plan marker exists for plan_run_id', () => {
  const f = fixture();
  try {
    const r = run(f, { MODE: 'apply', PLAN_RUN_ID: '8999', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /no plan marker for plan_run_id=8999/);
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
    assert.equal(readdirSync(f.backups).length, 0);
    assert.ok(!existsSync(lockPath(f)), 'the deploy lock is released on failure');
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('apply is refused when the host changed since the plan (plan digest differs); nothing is applied', () => {
  const f = fixture();
  try {
    let r = run(f, { MODE: 'plan' });
    assert.equal(r.code, 0, r.out);
    // host drift after the plan: the stale renderer changes content (a different DIFF hash -> different plan output/digest)
    writeFileSync(join(f.lib, 'kx-render-env.sh'), '# host changed after the plan\n', { mode: 0o755 });
    r = run(f, { MODE: 'apply', PLAN_RUN_ID: '9001', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /host state changed since plan run 9001 \(plan digest differs/);
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# host changed after the plan\n', 'no apply ran');
    assert.ok(!existsSync(join(f.lib, 'provider.env.template')));
    assert.equal(readdirSync(f.backups).length, 0);
    assert.ok(!existsSync(lockPath(f)));
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('apply is refused when the plan marker was written by different tooling or is expired', () => {
  const f = fixture();
  try {
    let r = run(f, { MODE: 'plan' });
    assert.equal(r.code, 0, r.out);
    // tamper the marker's tooling hash
    const mp = markerPath(f, 9001);
    const m = JSON.parse(readFileSync(mp, 'utf8')); m.toolingSha256 = '0'.repeat(64); writeFileSync(mp, JSON.stringify(m));
    r = run(f, { MODE: 'apply', PLAN_RUN_ID: '9001', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /plan marker was written by different tooling/);
    assert.ok(!existsSync(join(f.lib, 'provider.env.template')));
    // restore a valid marker, then a zero-TTL plan marker (expired immediately)
    r = run(f, { MODE: 'plan', GITHUB_RUN_ID: '9003', PLAN_MAX_AGE_MINUTES: '0' });
    assert.equal(r.code, 0, r.out);
    r = run(f, { MODE: 'apply', PLAN_RUN_ID: '9003', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /plan marker for run 9003 expired/);
    assert.ok(!existsSync(join(f.lib, 'provider.env.template')));
    assert.equal(readdirSync(f.backups).length, 0);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('apply is refused when the plan run metadata is not a successful workflow_dispatch run of this workflow on main', () => {
  const f = fixture();
  try {
    let r = run(f, { MODE: 'plan' });
    assert.equal(r.code, 0, r.out);
    // 1) the plan run ended in failure
    writeFileSync(f.runFile, JSON.stringify([{ ...f.planRun, conclusion: 'failure' }]));
    r = run(f, { MODE: 'apply', PLAN_RUN_ID: '9001', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /plan run 9001 did not succeed/);
    // 2) wrong branch
    writeFileSync(f.runFile, JSON.stringify([{ ...f.planRun, head_branch: 'dev' }]));
    r = run(f, { MODE: 'apply', PLAN_RUN_ID: '9001', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /did not run on main/);
    // 3) GitHub API unavailable
    writeFileSync(f.runFile, JSON.stringify([f.planRun]));
    r = run(f, { MODE: 'apply', PLAN_RUN_ID: '9001', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA, FAKE_GH_FAIL: '1' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /cannot read plan run 9001 via the GitHub API/);
    assert.ok(!existsSync(join(f.lib, 'provider.env.template')));
    assert.equal(readdirSync(f.backups).length, 0);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('a held deploy lock refuses plan (read-only) and apply (times out), and nothing changes', () => {
  const f = fixture();
  try {
    let r = run(f, { MODE: 'plan' });
    assert.equal(r.code, 0, r.out);
    mkdirSync(dirname(lockPath(f)), { recursive: true });
    writeFileSync(lockPath(f), 'run=1 repo=mshall/kiorly-marketplace at=now\n');
    r = run(f, { MODE: 'plan', GITHUB_RUN_ID: '9005' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /deploy lock locks\/gha-deploy\.lock is held/);
    r = run(f, { MODE: 'apply', PLAN_RUN_ID: '9001', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA, LOCK_WAIT_MINUTES: '0' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /timed out waiting for the deploy lock/);
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
    assert.ok(!existsSync(join(f.lib, 'provider.env.template')));
    assert.equal(readdirSync(f.backups).length, 0);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('a failed host apply (host deploy lock held) stops clearly and leaves the pre-refresh state', () => {
  const f = fixture();
  try {
    let r = run(f, { MODE: 'plan' });
    assert.equal(r.code, 0, r.out);
    r = run(f, { MODE: 'apply', PLAN_RUN_ID: '9001', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA, FAKE_FLOCK_FAIL: '1' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /host --apply failed/);
    assert.match(r.out, /deploy lock .* is held/);
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
    assert.ok(!existsSync(join(f.lib, 'provider.env.template')));
    assert.equal(readdirSync(f.units).length, 0);
    assert.equal(readdirSync(f.backups).length, 0);
    assert.ok(!existsSync(lockPath(f)), 'the workflow deploy lock is released on failure');
    assertNoSecrets(r.out);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('a denied AWS permission stops and names the missing permission; IAM is not widened', () => {
  const f = fixture();
  try {
    let r = run(f, { MODE: 'plan', FAKE_AWS_DENY: 's3:PutObject' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /missing permission: s3:PutObject/);
    assert.match(r.out, /IAM is NOT widened here/);
    r = run(f, { MODE: 'plan', FAKE_AWS_DENY: 'ssm:SendCommand' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /missing permission: ssm:SendCommand/);
    r = run(f, { MODE: 'plan', FAKE_AWS_DENY: 'ec2:DescribeInstances' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /missing permission: ec2:DescribeInstances/);
    r = run(f, { MODE: 'plan', FAKE_AWS_DENY: 's3:ListBucket' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /missing permission: s3:ListBucket/);
    assert.equal(readdirSync(f.backups).length, 0);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('refuses non-kx-test targets, a non-main ref and bad inputs before any AWS call', () => {
  const f = fixture();
  try {
    let r = run(f, { MODE: 'plan', DEPLOY_BUCKET: 'prod-deploy-111111111111' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /DEPLOY_BUCKET must match \^kx-test-/);
    r = run(f, { MODE: 'plan', DEPLOY_BUCKET: 'kx-test-x;touch /tmp/pwned' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /DEPLOY_BUCKET must match \^kx-test-/);
    r = run(f, { MODE: 'plan', DEPLOY_BUCKET: 'kx-test-a\n$(id)' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /DEPLOY_BUCKET must match \^kx-test-/);
    r = run(f, { MODE: 'plan', AWS_REGION: 'us-east-1' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /AWS_REGION must be eu-central-1/);
    r = run(f, { MODE: 'plan', GITHUB_REPOSITORY: 'mshall/other-repo' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /this route is for mshall\/kiorly-marketplace or mshall\/kiorly-workspace only/);
    r = run(f, { MODE: 'plan', GITHUB_REF: 'refs/heads/dev' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /GITHUB_REF must be refs\/heads\/main/);
    r = run(f, { MODE: 'plan', GITHUB_REF: '' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /GITHUB_REF must be refs\/heads\/main \(got 'unset'\)/);
    r = run(f, { MODE: 'bogus' });
    assert.equal(r.code, 64, r.out);
    r = run(f, { MODE: 'apply', PLAN_RUN_ID: 'abc', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /PLAN_RUN_ID must be numeric/);
    assert.ok(!existsSync(join(f.s3, FAKE_BUCKET)), 'no object was written for any refused input');
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('a non-terminal SSM command is reported as still running (honest, not failed/restored) and does not write a marker', () => {
  const f = fixture();
  try {
    const r = run(f, { MODE: 'plan', FAKE_SSM_STATUS: 'InProgress', KX_HOST_REFRESH_WAIT_SECONDS: '0' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /SSM command for verify-source is still InProgress after 0s; it was NOT reported as failed or restored/);
    assert.match(r.out, /do not retry blindly; check the host \(mode=plan\)/);
    assert.ok(!existsSync(markerPath(f, 9001)), 'no plan marker on a non-terminal plan');
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
    assert.equal(readdirSync(f.backups).length, 0);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('a non-terminal apply command is not called failed/restored, keeps the deploy lock and names the backup point', () => {
  const f = fixture();
  try {
    let r = run(f, { MODE: 'plan' }); // SSM calls 1-3
    assert.equal(r.code, 0, r.out);
    // plan run uses SSM calls 1-2; apply run: call 3 verify-source, 4 plan, 5 apply -> reported InProgress at the bound
    r = run(f, { MODE: 'apply', PLAN_RUN_ID: '9001', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA, FAKE_SSM_INPROGRESS_CALL: '5', KX_HOST_REFRESH_WAIT_SECONDS: '0' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /SSM command for apply is still InProgress after 0s; it was NOT reported as failed or restored and may still be running on the host/);
    assert.match(r.out, /the deploy lock locks\/gha-deploy\.lock is left in place/);
    assert.match(r.out, /NOTE: backup stamp \d{8}T\d{6}Z is the rollback point \(\/var\/backups\/kx-host-refresh\/\d{8}T\d{6}Z\); re-run mode=rollback with rollback_stamp=\d{8}T\d{6}Z/);
    assert.ok(existsSync(lockPath(f)), 'deploy lock is left in place while the command may still be running');
    assert.ok(!/host --apply failed/.test(r.out), 'a non-terminal status must not be reported as a failed apply');
    assertNoSecrets(r.out);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('a tampered staged tooling file is refused on the host before it runs (runner digests carried in the SSM command)', () => {
  const f = fixture();
  try {
    const r = run(f, { MODE: 'plan', FAKE_AWS_CORRUPT_KEY: 'stage/kx-host-refresh.sh' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /STOP: staged tooling digest mismatch: kx-host-refresh\.sh/);
    assert.match(r.out, /host --verify-source failed/);
    assert.ok(!existsSync(markerPath(f, 9001)), 'no plan marker when the staged tooling does not match the runner digest');
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
    assert.equal(readdirSync(f.backups).length, 0);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('a failure after a successful first apply is worded by stage: the host is NOT rolled back automatically and the backup stamp is named', () => {
  const f = fixture();
  try {
    let r = run(f, { MODE: 'plan' });
    assert.equal(r.code, 0, r.out);
    // plan run uses SSM calls 1-2; apply run: 3 verify-source, 4 plan, 5 apply, 6 post-apply, 7 verify-render
    r = run(f, { MODE: 'apply', PLAN_RUN_ID: '9001', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA, FAKE_SSM_FAIL_CALL: '6' });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /the first --apply reported success \(backup stamp \d{8}T\d{6}Z\), but the post-apply check failed/);
    assert.match(r.out, /the host was NOT rolled back automatically\. Backup \/var\/backups\/kx-host-refresh\/\d{8}T\d{6}Z is the rollback point/);
    // the first apply really did run: files are refreshed and the backup exists
    assert.equal(sha(readFileSync(join(f.lib, 'kx-render-env.sh'))), manifest.files.find((x) => x.name === 'kx-render-env.sh').sha256);
    assert.equal(readdirSync(f.backups).length, 1);
    assert.ok(!existsSync(lockPath(f)), 'the workflow deploy lock is released on failure');
    assertNoSecrets(r.out);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('rollback mode: takes the deploy lock, restores the exact pre-refresh host state via --rollback <stamp>, names/counts only', () => {
  const f = fixture();
  try {
    let r = run(f, { MODE: 'plan' });
    assert.equal(r.code, 0, r.out);
    r = run(f, { MODE: 'apply', PLAN_RUN_ID: '9001', GITHUB_RUN_ID: '9100', GITHUB_SHA: APPLY_SHA });
    assert.equal(r.code, 0, r.out);
    const stamp = r.out.match(/backup_stamp=(\d{8}T\d{6}Z)/)[1];
    assert.equal(sha(readFileSync(join(f.lib, 'kx-render-env.sh'))), manifest.files.find((x) => x.name === 'kx-render-env.sh').sha256);
    // rollback run: SSM calls 9 (verify-source, re-syncs D + checks tooling) and 10 (--rollback <stamp>)
    r = run(f, { MODE: 'rollback', ROLLBACK_STAMP: stamp, GITHUB_RUN_ID: '9200', GITHUB_SHA: APPLY_SHA });
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^lock: acquired locks\/gha-deploy\.lock$/m);
    assert.match(r.out, new RegExp(`^rollback: stamp=${stamp} lib_restored=\\d+ env_restored=\\d+ units_restored=\\d+ mismatches=0$`, 'm'));
    assert.match(r.out, new RegExp(`^ROLLBACK_OK run=9200 pin=4ccea5df98c1d3538923cb2ae3d73753ec5be712 tooling_sha256=[0-9a-f]{64} stamp=${stamp}$`, 'm'));
    assert.match(r.out, /^deploy lock released$/m);
    // exact pre-refresh state: stale renderer back, provider templates removed, units removed, manual extra + env tree intact
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
    assert.ok(!existsSync(join(f.lib, 'provider.env.template')));
    assert.ok(!existsSync(join(f.lib, 'provider.per-domain.template')));
    assert.equal(readdirSync(f.units).length, 0);
    assert.equal(readFileSync(join(f.lib, 'manual-extra.sh'), 'utf8'), 'echo keep\n');
    assert.equal(readFileSync(join(f.env, 'provider.env'), 'utf8'), 'SECRET_A=TOPSECRET_SENTINEL_123\nOTHER=2\n');
    assert.equal(readFileSync(join(f.env, 'orthanc-keys', 'master.key'), 'utf8'), 'MASTERKEY_SENTINEL_789\n');
    assert.equal(readFileSync(join(f.env, '.envstate'), 'utf8'), 'DOTFILE_SENTINEL_111\n');
    assert.ok(!existsSync(lockPath(f)), 'deploy lock released after rollback');
    assertNoSecrets(r.out);
    assert.ok(!r.out.includes(FAKE_INSTANCE));
    assert.ok(!r.out.includes(FAKE_BUCKET));
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('rollback mode refuses a missing or malformed stamp before any AWS call (whole-value match)', () => {
  const f = fixture();
  try {
    let r = run(f, { MODE: 'rollback', GITHUB_RUN_ID: '9200', GITHUB_SHA: APPLY_SHA });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /rollback requires rollback_stamp in the form YYYYMMDDTHHMMSSZ/);
    for (const bad of ['20261230T210000Z\nX', '20261230T210000Z; id', '2026-12-30T21:00:00Z', '20261230T210000Z ']) {
      r = run(f, { MODE: 'rollback', ROLLBACK_STAMP: bad, GITHUB_RUN_ID: '9200', GITHUB_SHA: APPLY_SHA });
      assert.equal(r.code, 1, r.out);
      assert.match(r.out, /rollback requires rollback_stamp in the form YYYYMMDDTHHMMSSZ/);
    }
    assert.ok(!existsSync(join(f.s3, FAKE_BUCKET)), 'no AWS object was touched for a refused rollback');
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('rollback mode with a valid-format stamp but no matching backup on the host fails closed and changes nothing', () => {
  const f = fixture();
  try {
    const r = run(f, { MODE: 'rollback', ROLLBACK_STAMP: '20260101T000000Z', GITHUB_RUN_ID: '9200', GITHUB_SHA: APPLY_SHA });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /backup not found/);
    assert.match(r.out, /host --rollback did not return rc=0/);
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
    assert.ok(!existsSync(join(f.lib, 'provider.env.template')));
    assert.ok(!existsSync(lockPath(f)), 'deploy lock released on failure');
    assertNoSecrets(r.out);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('the driver script is executable, stays bash-3.2 compatible syntax, and the workflow contract names are present', () => {
  const mode = statSync(SCRIPT).mode & 0o777;
  assert.ok((mode & 0o111) !== 0, 'driver must be executable');
  const r = spawnSync('bash', ['-n', SCRIPT], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const src = readFileSync(SCRIPT, 'utf8');
  for (const needle of ['releases/host-refresh/$SHORT', 'mode=plan', 'PLAN_RUN_ID', 'ROLLBACK_STAMP', 'plan-$GITHUB_RUN_ID.json', 'locks/gha-deploy.lock', 'AWS-RunShellScript', 'kx-host-refresh.sh', 'verify-render', 'already in sync', '--rollback']) {
    assert.ok(src.includes(needle), `driver source must contain ${needle}`);
  }
});
