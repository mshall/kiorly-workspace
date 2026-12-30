// Q-533/Q-794 follow-up: offline tests for kx-host-refresh.sh + kx-host-refresh-manifest.mjs.
// Runs the real bash script against temporary fixture directories (no AWS, no secret, no root, no host change): plan, apply,
// idempotency, backup, rollback, refusal for a non-test environment, manifest/source drift, unit copies and the dry-run render
// names-only comparison. Synthetic secret sentinels are used only to prove they never appear in logs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, cpSync, readFileSync, writeFileSync, rmSync, existsSync, readdirSync, statSync, chmodSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..', '..', '..', '..');
const SCRIPT = join(HERE, 'kx-host-refresh.sh');
const MANIFEST = join(HERE, 'host-refresh-manifest.json');
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const sha = (buf) => createHash('sha256').update(buf).digest('hex');

function stageSource(root) {
  const src = join(root, 'src');
  mkdirSync(src, { recursive: true });
  for (const f of manifest.files) cpSync(join(REPO, f.path), join(src, f.name));
  return src;
}
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'kx-host-refresh-'));
  const src = stageSource(root);
  const lib = join(root, 'lib'); const env = join(root, 'env'); const units = join(root, 'units'); const backups = join(root, 'backups');
  mkdirSync(lib); mkdirSync(env); mkdirSync(units); mkdirSync(backups);
  // live host: all files identical except a stale renderer and two missing templates; one manual extra file must be untouched.
  for (const f of manifest.files) if (!f.name.startsWith('provider.') && f.name !== 'kx-render-env.sh') { cpSync(join(src, f.name), join(lib, f.name)); chmodSync(join(lib, f.name), f.mode === '0755' ? 0o755 : 0o644); }
  writeFileSync(join(lib, 'kx-render-env.sh'), '# stale host renderer (3 Dec)\n', { mode: 0o755 });
  writeFileSync(join(lib, 'manual-extra.sh'), 'echo keep\n', { mode: 0o755 });
  writeFileSync(join(env, 'provider.env'), 'SECRET_A=TOPSECRET_SENTINEL_123\nOTHER=2\n', { mode: 0o600 });
  writeFileSync(join(env, 'edge.env'), 'KX_ORIGIN_SECRET=SECOND_SENTINEL_456\n', { mode: 0o600 });
  const rel = join(root, 'releases', 'current'); mkdirSync(rel, { recursive: true }); writeFileSync(join(rel, 'RELEASE_ID'), '20261230T150025Z-4ed534a8\n');
  writeFileSync(join(root, 'host.env'), 'KX_ENV=test\nKX_PROVIDER=aws\nKX_REGION=eu-central-1\n');
  const envs = { KX_REFRESH_HOST_ENV: join(root, 'host.env'), KX_REFRESH_LIB_DIR: lib, KX_REFRESH_ENV_DIR: env, KX_REFRESH_UNITS_DIR: units, KX_REFRESH_BACKUP_ROOT: backups, KX_REFRESH_RELEASE_LINK: rel, KX_REFRESH_SYSTEMCTL: 'none' };
  return { root, src, lib, env, units, backups, rel, envs };
}
function run(args, envs, extra = {}) {
  const r = spawnSync('bash', [SCRIPT, ...args], { encoding: 'utf8', env: { ...process.env, ...envs, ...extra } });
  return { code: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}
const SENTINELS = ['TOPSECRET_SENTINEL_123', 'SECOND_SENTINEL_456', 'THIRD_SENTINEL_789'];
const assertNoSecrets = (out) => { for (const s of SENTINELS) assert.ok(!out.includes(s), `output leaked a secret value: ${s}`); };

test('manifest: 17 files from deploy/host and deploy/env templates, matching the working tree at this commit', () => {
  assert.equal(manifest.schemaVersion, 1);
  assert.match(manifest.pinnedCommit, /^[0-9a-f]{40}$/);
  assert.equal(manifest.files.length, 17);
  assert.ok(manifest.files.some((f) => f.name === 'kx-render-env.sh' && f.kind === 'host' && f.mode === '0755'));
  for (const t of ['provider.env.template', 'marketplace.env.template', 'provider.per-domain.template', 'marketplace.per-domain.template']) assert.ok(manifest.files.some((f) => f.name === t && f.kind === 'template'), t);
  for (const f of manifest.files) assert.equal(sha(readFileSync(join(REPO, f.path))), f.sha256, `${f.name} drifted from the manifest: regenerate with kx-host-refresh-manifest.mjs`);
  assert.ok(!manifest.files.some((f) => f.name === 'cloud-init.yaml.tftpl' || f.name === 'per-service-secret-owners.json'));
});

test('manifest generator: rebuild from a git ref equals the committed manifest for its pinned commit', () => {
  const r = spawnSync('node', [join(HERE, 'kx-host-refresh-manifest.mjs'), '--ref', manifest.pinnedCommit], { encoding: 'utf8' });
  if (r.status !== 0) { assert.match(r.stderr, /git ref not found/); return; } // shallow CI checkout without that commit object
  assert.equal(r.stdout, `${JSON.stringify(manifest, null, 2)}\n`);
});

test('--verify-source accepts the pinned set and refuses a tampered file (exit 2)', () => {
  const f = fixture();
  try {
    let r = run(['--verify-source', '--source-dir', f.src, '--manifest', MANIFEST], f.envs);
    assert.equal(r.code, 0); assert.match(r.out, /source: expected=17 missing=0 mismatch=0/);
    writeFileSync(join(f.src, 'kx-render-env.sh'), '# tampered\n');
    r = run(['--verify-source', '--source-dir', f.src, '--manifest', MANIFEST], f.envs);
    assert.equal(r.code, 2); assert.match(r.out, /SOURCE_DIFF kx-render-env\.sh/);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('--plan is read-only, names only: DIFF/MISSING/SAME/UNIT_MISSING/EXTRA, env file names, release pointer', () => {
  const f = fixture();
  try {
    const before = readdirSync(f.lib).sort().join(',');
    const r = run(['--plan', '--source-dir', f.src, '--manifest', MANIFEST], f.envs);
    assert.equal(r.code, 1);
    assert.match(r.out, /^DIFF kx-render-env\.sh live=\S+ pinned=4218a23fadfe/m);
    assert.match(r.out, /^MISSING provider\.env\.template/m);
    assert.match(r.out, /^MISSING provider\.per-domain\.template/m);
    assert.match(r.out, /^SAME kx-lib\.sh /m);
    assert.doesNotMatch(r.out, /^UNIT_MISSING kx-deploy\.sh/m, 'kx-deploy.sh is a script, not a unit');
    for (const u of ['kx.service', 'kx-backup.service', 'kx-backup.timer', 'kx-deploy-poll.service', 'kx-deploy-poll.timer']) assert.match(r.out, new RegExp(`^UNIT_MISSING ${u.replace('.', '\\.')}$`, 'm'));
    assert.match(r.out, /^LIVE_EXTRA manual-extra\.sh \(not managed by this manifest; left untouched\)$/m);
    assert.match(r.out, /^ENVFILE provider\.env names=2 \(names only; values never printed\)$/m);
    assert.match(r.out, /^RELEASE_ID 20261230T150025Z-4ed534a8$/m);
    assert.match(r.out, /^plan: changes=3 \(file=3 unit=1\) same=14 expected=17$/m);
    assertNoSecrets(r.out);
    assert.equal(readdirSync(f.lib).sort().join(','), before, 'plan must not modify the live dir');
    assert.equal(readdirSync(f.backups).length, 0, 'plan must not create a backup');
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('any non-test environment is refused (exit 2) and nothing is written', () => {
  const f = fixture();
  try {
    writeFileSync(join(f.root, 'host.env'), 'KX_ENV=prod\nKX_PROVIDER=aws\n');
    for (const args of [['--plan'], ['--apply']]) {
      const r = run([...args, '--source-dir', f.src, '--manifest', MANIFEST], f.envs);
      assert.equal(r.code, 2); assert.match(r.out, /refusing: KX_ENV='prod' - this refresh is TEST only/);
    }
    assert.equal(readdirSync(f.backups).length, 0);
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('--apply: backup first, atomic install with modes + unit copies, verification, idempotent second run, no values printed', () => {
  const f = fixture();
  try {
    let r = run(['--apply', '--source-dir', f.src, '--manifest', MANIFEST], f.envs);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^backup: (\S+) \(lib, units, env, release\.txt\) - root-only$/m);
    const bdir = r.out.match(/^backup: (\S+)/m)[1];
    assert.ok(existsSync(join(bdir, 'lib', 'kx-render-env.sh')), 'old renderer must be in the backup');
    assert.equal(readFileSync(join(bdir, 'lib', 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
    assert.ok(existsSync(join(bdir, 'env', 'provider.env')), 'env dir must be backed up (root-only)');
    assert.ok(existsSync(join(bdir, 'release.txt')));
    assert.match(readFileSync(join(bdir, 'release.txt'), 'utf8'), /release_id=20261230T150025Z-4ed534a8/);
    // installed files: exact content + modes; units copied; manual extra untouched; env files untouched.
    assert.equal(sha(readFileSync(join(f.lib, 'kx-render-env.sh'))), manifest.files.find((x) => x.name === 'kx-render-env.sh').sha256);
    assert.equal(statSync(join(f.lib, 'kx-render-env.sh')).mode & 0o777, 0o755);
    assert.equal(statSync(join(f.lib, 'provider.env.template')).mode & 0o777, 0o644);
    assert.equal(readFileSync(join(f.lib, 'manual-extra.sh'), 'utf8'), 'echo keep\n');
    for (const u of ['kx.service', 'kx-backup.service', 'kx-backup.timer', 'kx-deploy-poll.service', 'kx-deploy-poll.timer']) assert.equal(sha(readFileSync(join(f.units, u))), manifest.files.find((x) => x.name === u).sha256, u);
    assert.equal(readFileSync(join(f.env, 'provider.env'), 'utf8'), 'SECRET_A=TOPSECRET_SENTINEL_123\nOTHER=2\n');
    assert.match(r.out, /^applied: updated=1 installed=2 units_changed=1 backup=/m);
    assert.match(r.out, /unit_daemon_reload=skipped/);
    assertNoSecrets(r.out);
    // plan is now clean and apply is idempotent (no second backup, no changes).
    r = run(['--plan', '--source-dir', f.src, '--manifest', MANIFEST], f.envs);
    assert.equal(r.code, 0, r.out); assert.match(r.out, /^plan: changes=0 \(file=0 unit=0\) same=17 expected=17$/m);
    r = run(['--apply', '--source-dir', f.src, '--manifest', MANIFEST], f.envs);
    assert.equal(r.code, 0, r.out); assert.match(r.out, /^already in sync: nothing to do$/m);
    assert.equal(readdirSync(f.backups).length, 1, 'second apply must not create another backup');
    assertNoSecrets(r.out);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('--rollback restores the exact pre-refresh lib/units/env state (and removes files the refresh added)', () => {
  const f = fixture();
  try {
    let r = run(['--apply', '--source-dir', f.src, '--manifest', MANIFEST], f.envs);
    assert.equal(r.code, 0, r.out);
    const stamp = r.out.match(/backup: \S+\/([^/]+) \(lib/m)[1];
    // simulate later drift: a modified script and a re-rendered env file (with a new sentinel value)
    writeFileSync(join(f.lib, 'kx-render-env.sh'), '# post-refresh modified\n');
    writeFileSync(join(f.env, 'provider.env'), 'SECRET_A=THIRD_SENTINEL_789\n');
    r = run(['--rollback', stamp, '--manifest', MANIFEST], f.envs);
    assert.equal(r.code, 0, r.out);
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n', 'lib restored to pre-refresh');
    assert.equal(readFileSync(join(f.env, 'provider.env'), 'utf8'), 'SECRET_A=TOPSECRET_SENTINEL_123\nOTHER=2\n', 'env restored to pre-refresh');
    assert.ok(!existsSync(join(f.lib, 'provider.env.template')), 'files the refresh added are removed on rollback');
    assert.equal(readdirSync(f.units).length, 0, 'unit copies added by the refresh are removed on rollback');
    assert.equal(readFileSync(join(f.lib, 'manual-extra.sh'), 'utf8'), 'echo keep\n');
    assert.match(r.out, /^rollback: stamp=\S+ lib_restored=16 env_restored=2 units_restored=0 mismatches=0$/m);
    assertNoSecrets(r.out);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('--verify-render compares variable NAMES only against live env files and removes the root-only temp dir', () => {
  const f = fixture();
  try {
    const mock = join(f.root, 'mock-renderer.sh');
    writeFileSync(mock, '#!/usr/bin/env bash\nset -eu\nout="${KX_ENV_OUT:?}"\nprintf "A=1\\nB=2\\n" > "$out/platform.env"\nprintf "NEW=1\\n" > "$out/provider.env"\nprintf "EDGE=1\\n" > "$out/edge.env"\n');
    const live = join(f.root, 'live-env'); mkdirSync(live);
    writeFileSync(join(live, 'platform.env'), 'A=TOPSECRET_SENTINEL_123\nC=3\n', { mode: 0o600 });
    writeFileSync(join(live, 'edge.env'), 'EDGE=SECOND_SENTINEL_456\n', { mode: 0o600 });
    const tmp = join(f.root, 'kx-env-dryrun-test');
    let r = run(['--verify-render', '--tmp-dir', tmp], f.envs, { KX_REFRESH_RENDERER: mock, KX_REFRESH_ENV_DIR: live, TMPDIR: f.root });
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^render_names platform\.env live=2 dry=2 added=\[B\] removed=\[C\]$/m);
    assert.match(r.out, /^render_names provider\.env live=0 dry=1 added=\[NEW\] removed=\[\]$/m);
    assert.match(r.out, /^render_names edge\.env live=1 dry=1 added=\[\] removed=\[\]$/m);
    assert.match(r.out, /^verify_render: done \(names only; temp dir removed\)$/m);
    assert.ok(!existsSync(tmp), 'temp dry-run dir must be removed');
    assertNoSecrets(r.out);
    // an unsafe temp dir is refused and never cleared
    const unsafe = join(f.root, 'plain-dir'); mkdirSync(unsafe); writeFileSync(join(unsafe, 'keep'), 'x');
    r = run(['--verify-render', '--tmp-dir', unsafe], f.envs, { KX_REFRESH_RENDERER: mock, KX_REFRESH_ENV_DIR: live, TMPDIR: f.root });
    assert.equal(r.code, 2); assert.match(r.out, /refusing to clear/);
    assert.ok(existsSync(join(unsafe, 'keep')));
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('a failing renderer is reported without values and the temp dir is removed (exit 1)', () => {
  const f = fixture();
  try {
    const mock = join(f.root, 'bad-renderer.sh');
    writeFileSync(mock, '#!/usr/bin/env bash\necho "renderer: allowlist missing" >&2\nexit 65\n');
    const tmp = join(f.root, 'kx-env-dryrun-bad');
    const r = run(['--verify-render', '--tmp-dir', tmp], f.envs, { KX_REFRESH_RENDERER: mock, TMPDIR: f.root });
    assert.equal(r.code, 1); assert.match(r.out, /render_dry_run=failed rc=65/);
    assert.ok(!existsSync(tmp));
    assertNoSecrets(r.out);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});
