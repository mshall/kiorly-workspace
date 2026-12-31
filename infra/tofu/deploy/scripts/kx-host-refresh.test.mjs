// Q-533/Q-794 follow-up: offline tests for kx-host-refresh.sh + kx-host-refresh-manifest.mjs.
// Runs the real bash script against temporary fixture directories (no AWS, no secret, no root, no host change): plan, apply,
// idempotency, backup, rollback (exact env tree incl. subdirs/dotfiles), refusal for a non-test environment, manifest/source drift,
// unit copies, the flock guard, automatic exact restore on a failed apply, temp-dir safety/signal cleanup and the dry-run render
// names-only comparison (multi-line value fragments are never printed). Synthetic secret sentinels prove values never appear in logs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, cpSync, readFileSync, writeFileSync, rmSync, existsSync, readdirSync, statSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync, spawn } from 'node:child_process';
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
  const bin = join(root, 'bin');
  mkdirSync(lib); mkdirSync(env); mkdirSync(units); mkdirSync(backups); mkdirSync(bin);
  // offline flock stand-in: macOS has no flock(1); the script only needs the exit status of "flock -n 9".
  writeFileSync(join(bin, 'flock'), '#!/usr/bin/env bash\nif [ "${FAKE_FLOCK_FAIL:-0}" = "1" ]; then echo "flock: lock held (fake)" >&2; exit 1; fi\nexit 0\n');
  chmodSync(join(bin, 'flock'), 0o755);
  // live host: all files identical except a stale renderer and two missing templates; one manual extra file must be untouched.
  for (const f of manifest.files) if (!f.name.startsWith('provider.') && f.name !== 'kx-render-env.sh') { cpSync(join(src, f.name), join(lib, f.name)); chmodSync(join(lib, f.name), f.mode === '0755' ? 0o755 : 0o644); }
  writeFileSync(join(lib, 'kx-render-env.sh'), '# stale host renderer (3 Dec)\n', { mode: 0o755 });
  writeFileSync(join(lib, 'manual-extra.sh'), 'echo keep\n', { mode: 0o755 });
  writeFileSync(join(env, 'provider.env'), 'SECRET_A=TOPSECRET_SENTINEL_123\nOTHER=2\n', { mode: 0o600 });
  writeFileSync(join(env, 'edge.env'), 'KX_ORIGIN_SECRET=SECOND_SENTINEL_456\n', { mode: 0o600 });
  // nested dir (a mounted secret file) and a dotfile must survive backup + rollback exactly.
  mkdirSync(join(env, 'orthanc-keys'));
  writeFileSync(join(env, 'orthanc-keys', 'master.key'), 'MASTERKEY_SENTINEL_789\n', { mode: 0o600 });
  writeFileSync(join(env, '.envstate'), 'DOTFILE_SENTINEL_111\n', { mode: 0o600 });
  const rel = join(root, 'releases', 'current'); mkdirSync(rel, { recursive: true }); writeFileSync(join(rel, 'RELEASE_ID'), '20261230T150025Z-4ed534a8\n');
  writeFileSync(join(root, 'host.env'), 'KX_ENV=test\nKX_PROVIDER=aws\nKX_REGION=eu-central-1\nKX_DB_MODE=split\nKX_PRODUCTS="alpha beta"\nKX_DATABASES="db_one db_two"\n');
  const envs = { KX_REFRESH_HOST_ENV: join(root, 'host.env'), KX_REFRESH_LIB_DIR: lib, KX_REFRESH_ENV_DIR: env, KX_REFRESH_UNITS_DIR: units, KX_REFRESH_BACKUP_ROOT: backups, KX_REFRESH_RELEASE_LINK: rel, KX_REFRESH_SYSTEMCTL: 'none', KX_REFRESH_LOCK: join(root, 'kx-deploy.lock'), PATH: `${bin}:${process.env.PATH}` };
  return { root, src, lib, env, units, backups, rel, bin, envs };
}
function run(args, envs, extra = {}) {
  const r = spawnSync('bash', [SCRIPT, ...args], { encoding: 'utf8', env: { ...process.env, ...envs, ...extra } });
  return { code: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}
const SENTINELS = ['TOPSECRET_SENTINEL_123', 'SECOND_SENTINEL_456', 'THIRD_SENTINEL_789', 'MASTERKEY_SENTINEL_789', 'DOTFILE_SENTINEL_111', 'FRAGMENT_VALUE_XYZ'];
const assertNoSecrets = (out) => { for (const s of SENTINELS) assert.ok(!out.includes(s), `output leaked a secret value: ${s}`); };
const waitFor = async (pred, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (pred()) return true; await new Promise((r) => setTimeout(r, 25)); } return pred(); };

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

test('--plan is read-only, names only: DIFF/MISSING/SAME/UNIT_MISSING/EXTRA, env file names, host.env facts, release pointer', () => {
  const f = fixture();
  try {
    const before = readdirSync(f.lib).sort().join(',');
    const r = run(['--plan', '--source-dir', f.src, '--manifest', MANIFEST], f.envs);
    assert.equal(r.code, 1);
    assert.match(r.out, /^DIFF kx-render-env\.sh live=\S+ pinned=6dce01041ba4/m);
    assert.match(r.out, /^MISSING provider\.env\.template/m);
    assert.match(r.out, /^MISSING provider\.per-domain\.template/m);
    assert.match(r.out, /^SAME kx-lib\.sh /m);
    assert.doesNotMatch(r.out, /^UNIT_MISSING kx-deploy\.sh/m, 'kx-deploy.sh is a script, not a unit');
    for (const u of ['kx.service', 'kx-backup.service', 'kx-backup.timer', 'kx-deploy-poll.service', 'kx-deploy-poll.timer']) assert.match(r.out, new RegExp(`^UNIT_MISSING ${u.replace('.', '\\.')}$`, 'm'));
    assert.match(r.out, /^LIVE_EXTRA manual-extra\.sh \(not managed by this manifest; left untouched\)$/m);
    assert.match(r.out, /^ENVFILE provider\.env names=2 \(names only; values never printed\)$/m);
    assert.match(r.out, /^HOST_ENV_FILE \S+host\.env \(cloud-init only; NOT refreshed by this script\)$/m);
    assert.match(r.out, /^HOST_ENV_FACTS KX_ENV=test KX_DB_MODE=split KX_PRODUCTS=2 KX_DATABASES=2$/m);
    assert.match(r.out, /^RELEASE_ID 20261230T150025Z-4ed534a8$/m);
    assert.match(r.out, /^plan: changes=3 \(file=3 unit=1\) same=14 expected=17$/m);
    assertNoSecrets(r.out);
    assert.equal(readdirSync(f.lib).sort().join(','), before, 'plan must not modify the live dir');
    assert.equal(readdirSync(f.backups).length, 0, 'plan must not create a backup');
    assert.ok(!existsSync(f.envs.KX_REFRESH_LOCK), 'plan must not take the deploy lock');
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('any non-test environment is refused (exit 2) and nothing is written', () => {
  const f = fixture();
  try {
    writeFileSync(join(f.root, 'host.env'), 'KX_ENV=prod\nKX_PROVIDER=aws\n');
    for (const args of [['--plan'], ['--apply'], ['--rollback', '20261230T000000Z']]) {
      const r = run([...args, '--source-dir', f.src, '--manifest', MANIFEST], f.envs);
      assert.equal(r.code, 2); assert.match(r.out, /refusing: KX_ENV='prod' - this refresh is TEST only/);
    }
    assert.equal(readdirSync(f.backups).length, 0);
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('--apply: takes the deploy lock, backs up first, installs atomically with modes + unit copies, verifies, idempotent second run, no values printed', () => {
  const f = fixture();
  try {
    let r = run(['--apply', '--source-dir', f.src, '--manifest', MANIFEST], f.envs);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^lock: acquired /m);
    assert.match(r.out, /^backup: (\S+) \(lib, units, env, release\.txt\) - root-only$/m);
    const bdir = r.out.match(/^backup: (\S+)/m)[1];
    assert.ok(existsSync(join(bdir, 'lib', 'kx-render-env.sh')), 'old renderer must be in the backup');
    assert.equal(readFileSync(join(bdir, 'lib', 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
    assert.ok(existsSync(join(bdir, 'env', 'provider.env')), 'env dir must be backed up (root-only)');
    assert.ok(existsSync(join(bdir, 'env', 'orthanc-keys', 'master.key')), 'env subdirectory content must be in the backup');
    assert.ok(existsSync(join(bdir, 'env', '.envstate')), 'env dotfile must be in the backup');
    assert.ok(existsSync(join(bdir, 'release.txt')));
    assert.match(readFileSync(join(bdir, 'release.txt'), 'utf8'), /release_id=20261230T150025Z-4ed534a8/);
    // installed files: exact content + modes; units copied; manual extra untouched; env files untouched.
    assert.equal(sha(readFileSync(join(f.lib, 'kx-render-env.sh'))), manifest.files.find((x) => x.name === 'kx-render-env.sh').sha256);
    assert.equal(statSync(join(f.lib, 'kx-render-env.sh')).mode & 0o777, 0o755);
    assert.equal(statSync(join(f.lib, 'provider.env.template')).mode & 0o777, 0o644);
    assert.equal(readFileSync(join(f.lib, 'manual-extra.sh'), 'utf8'), 'echo keep\n');
    for (const u of ['kx.service', 'kx-backup.service', 'kx-backup.timer', 'kx-deploy-poll.service', 'kx-deploy-poll.timer']) assert.equal(sha(readFileSync(join(f.units, u))), manifest.files.find((x) => x.name === u).sha256, u);
    assert.equal(readFileSync(join(f.env, 'provider.env'), 'utf8'), 'SECRET_A=TOPSECRET_SENTINEL_123\nOTHER=2\n');
    assert.equal(readFileSync(join(f.env, 'orthanc-keys', 'master.key'), 'utf8'), 'MASTERKEY_SENTINEL_789\n');
    assert.equal(readFileSync(join(f.env, '.envstate'), 'utf8'), 'DOTFILE_SENTINEL_111\n');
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

test('a held deploy lock refuses --apply (exit 3) and changes nothing', () => {
  const f = fixture();
  try {
    const r = run(['--apply', '--source-dir', f.src, '--manifest', MANIFEST], f.envs, { FAKE_FLOCK_FAIL: '1' });
    assert.equal(r.code, 3, r.out);
    assert.match(r.out, /deploy lock \S+ is held/);
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
    assert.ok(!existsSync(join(f.lib, 'provider.env.template')), 'nothing installed while the lock is held');
    assert.equal(readdirSync(f.backups).length, 0, 'no backup while the lock is held');
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('a held deploy lock refuses --rollback (exit 3) and leaves the live state untouched', () => {
  const f = fixture();
  try {
    let r = run(['--apply', '--source-dir', f.src, '--manifest', MANIFEST], f.envs);
    assert.equal(r.code, 0, r.out);
    const stamp = r.out.match(/backup: \S+\/([^/]+) \(lib/m)[1];
    writeFileSync(join(f.lib, 'kx-render-env.sh'), '# post-refresh modified\n');
    r = run(['--rollback', stamp, '--manifest', MANIFEST], f.envs, { FAKE_FLOCK_FAIL: '1' });
    assert.equal(r.code, 3, r.out);
    assert.match(r.out, /deploy lock \S+ is held/);
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# post-refresh modified\n', 'rollback must not run without the lock');
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('--rollback restores the exact pre-refresh lib/units/env tree (subdirs + dotfiles, removes files the refresh added)', () => {
  const f = fixture();
  try {
    let r = run(['--apply', '--source-dir', f.src, '--manifest', MANIFEST], f.envs);
    assert.equal(r.code, 0, r.out);
    const stamp = r.out.match(/backup: \S+\/([^/]+) \(lib/m)[1];
    // simulate later drift: modified script, re-rendered env file, changed nested key file, a dotfile change and an extra env file
    writeFileSync(join(f.lib, 'kx-render-env.sh'), '# post-refresh modified\n');
    writeFileSync(join(f.env, 'provider.env'), 'SECRET_A=THIRD_SENTINEL_789\n');
    writeFileSync(join(f.env, 'orthanc-keys', 'master.key'), 'ROTATED_KEY\n');
    writeFileSync(join(f.env, '.envstate'), 'DRIFTED_DOTFILE\n');
    writeFileSync(join(f.env, 'added-later.env'), 'EXTRA=1\n');
    r = run(['--rollback', stamp, '--manifest', MANIFEST], f.envs);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^lock: acquired /m);
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n', 'lib restored to pre-refresh');
    assert.equal(readFileSync(join(f.env, 'provider.env'), 'utf8'), 'SECRET_A=TOPSECRET_SENTINEL_123\nOTHER=2\n', 'env restored to pre-refresh');
    assert.equal(readFileSync(join(f.env, 'orthanc-keys', 'master.key'), 'utf8'), 'MASTERKEY_SENTINEL_789\n', 'env subdirectory content restored');
    assert.equal(readFileSync(join(f.env, '.envstate'), 'utf8'), 'DOTFILE_SENTINEL_111\n', 'env dotfile restored');
    assert.ok(!existsSync(join(f.env, 'added-later.env')), 'env files added after the backup are removed by the exact restore');
    assert.ok(!existsSync(join(f.lib, 'provider.env.template')), 'files the refresh added are removed on rollback');
    assert.equal(readdirSync(f.units).length, 0, 'unit copies added by the refresh are removed on rollback');
    assert.equal(readFileSync(join(f.lib, 'manual-extra.sh'), 'utf8'), 'echo keep\n');
    assert.match(r.out, /^rollback: stamp=\S+ lib_restored=16 env_restored=4 units_restored=0 mismatches=0$/m);
    assert.ok(existsSync(join(f.backups, `pre-rollback-${stamp}-env`)), 'the env dir from before the rollback is kept aside root-only');
    assert.equal(readFileSync(join(f.backups, `pre-rollback-${stamp}-env`, 'provider.env'), 'utf8'), 'SECRET_A=THIRD_SENTINEL_789\n');
    assertNoSecrets(r.out);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('a failed apply (daemon-reload) restores the pre-refresh state exactly, including removing newly installed files/units', () => {
  const f = fixture();
  try {
    const fake = join(f.root, 'fake-systemctl.sh');
    writeFileSync(fake, '#!/usr/bin/env bash\necho "fake systemctl: $*" >&2\nexit 1\n');
    chmodSync(fake, 0o755);
    const r = run(['--apply', '--source-dir', f.src, '--manifest', MANIFEST], f.envs, { KX_REFRESH_SYSTEMCTL: fake });
    assert.equal(r.code, 3, r.out);
    assert.match(r.out, /ERROR post-install|systemctl daemon-reload failed \(backup restored\)|daemon-reload failed/);
    // lib: pre-existing files restored, files that were MISSING before the apply removed again, manual extra untouched
    assert.equal(readFileSync(join(f.lib, 'kx-render-env.sh'), 'utf8'), '# stale host renderer (3 Dec)\n');
    assert.ok(!existsSync(join(f.lib, 'provider.env.template')), 'newly installed template removed on failure');
    assert.ok(!existsSync(join(f.lib, 'provider.per-domain.template')));
    assert.equal(readFileSync(join(f.lib, 'manual-extra.sh'), 'utf8'), 'echo keep\n');
    // units: were all MISSING before the apply, so none may remain
    assert.equal(readdirSync(f.units).length, 0, 'newly installed unit copies removed on failure');
    // env untouched (subdir + dotfile intact); backup kept
    assert.equal(readFileSync(join(f.env, 'orthanc-keys', 'master.key'), 'utf8'), 'MASTERKEY_SENTINEL_789\n');
    assert.equal(readFileSync(join(f.env, '.envstate'), 'utf8'), 'DOTFILE_SENTINEL_111\n');
    assert.equal(readdirSync(f.backups).length, 1);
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
    writeFileSync(join(live, 'provider-sites.env'), 'PROVIDER_SITE_INGRESS_SECRETS=TOPSECRET_SENTINEL_123\n', { mode: 0o600 });
    writeFileSync(join(live, 'sites.env'), 'OTHER_SITE_KEY=TOPSECRET_SENTINEL_123\n', { mode: 0o600 });
    const tmp = join(f.root, 'kx-env-dryrun-test');
    let r = run(['--verify-render', '--tmp-dir', tmp], f.envs, { KX_REFRESH_RENDERER: mock, KX_REFRESH_ENV_DIR: live, TMPDIR: f.root });
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^render_names platform\.env live=2 dry=2 added=\[B\] removed=\[C\]$/m);
    assert.match(r.out, /^render_names provider\.env live=0 dry=1 added=\[NEW\] removed=\[\]$/m);
    assert.match(r.out, /^render_names edge\.env live=1 dry=1 added=\[\] removed=\[\]$/m);
    // Q-1062 R2 L4: a live provider-sites.env that the next render would delete is reported as removed, not "kept live"; sites.env stays live.
    assert.match(r.out, /^render_names provider-sites\.env live=1 dry=absent \(a real render removes it: no sites bag or no string PROVIDER_SITE_INGRESS_SECRETS\)$/m);
    assert.match(r.out, /^render_names sites\.env live=1 dry=absent \(not rendered: kept live\)$/m);
    assert.match(r.out, /^verify_render: done \(names only; temp dir removed\)$/m);
    assert.ok(!existsSync(tmp), 'temp dry-run dir must be removed');
    assertNoSecrets(r.out);
    // a live provider.env that a real render would delete (no allowlisted value) is also reported as removed
    const mock2 = join(f.root, 'mock-renderer2.sh');
    writeFileSync(mock2, '#!/usr/bin/env bash\nset -eu\nout="${KX_ENV_OUT:?}"\nprintf "A=1\\n" > "$out/platform.env"\n');
    const live2 = join(f.root, 'live-env2'); mkdirSync(live2);
    writeFileSync(join(live2, 'platform.env'), 'A=1\n', { mode: 0o600 });
    writeFileSync(join(live2, 'provider.env'), 'SECRET_A=TOPSECRET_SENTINEL_123\n', { mode: 0o600 });
    const tmp2 = join(f.root, 'kx-env-dryrun-test2');
    r = run(['--verify-render', '--tmp-dir', tmp2], f.envs, { KX_REFRESH_RENDERER: mock2, KX_REFRESH_ENV_DIR: live2, TMPDIR: f.root });
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^render_names provider\.env live=1 dry=absent \(a real render removes it: no allowlisted value\)$/m);
    assertNoSecrets(r.out);
    // an unsafe temp dir is refused and never cleared
    const unsafe = join(f.root, 'plain-dir'); mkdirSync(unsafe); writeFileSync(join(unsafe, 'keep'), 'x');
    r = run(['--verify-render', '--tmp-dir', unsafe], f.envs, { KX_REFRESH_RENDERER: mock, KX_REFRESH_ENV_DIR: live, TMPDIR: f.root });
    assert.equal(r.code, 2); assert.match(r.out, /refusing to clear/);
    assert.ok(existsSync(join(unsafe, 'keep')));
    // a temp dir containing '..' is refused and never cleared
    const sneaky = join(f.root, 'keepme');
    writeFileSync(sneaky, 'x');
    r = run(['--verify-render', '--tmp-dir', `${join(f.root, 'kx-env-dryrun-a')}/../keepme`], f.envs, { KX_REFRESH_RENDERER: mock, KX_REFRESH_ENV_DIR: live, TMPDIR: f.root });
    assert.equal(r.code, 2); assert.match(r.out, /must not contain '\.\.'/);
    assert.ok(existsSync(sneaky), 'a refused temp dir must not be cleared');
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('--verify-render never prints a continuation line of a multi-line value as a variable name', () => {
  const f = fixture();
  try {
    const mock = join(f.root, 'multiline-renderer.sh');
    writeFileSync(mock, '#!/usr/bin/env bash\nset -eu\nout="${KX_ENV_OUT:?}"\nprintf "REAL_NAME=1\\nMULTI=line-one\\nSyntheticFragment0000=FRAGMENT_VALUE_XYZ\\nANOTHER=3\\n" > "$out/product.env"\n');
    const live = join(f.root, 'live-env'); mkdirSync(live);
    writeFileSync(join(live, 'product.env'), 'REAL_NAME=x\n', { mode: 0o600 });
    const tmp = join(f.root, 'kx-env-dryrun-multi');
    const r = run(['--verify-render', '--tmp-dir', tmp], f.envs, { KX_REFRESH_RENDERER: mock, KX_REFRESH_ENV_DIR: live, TMPDIR: f.root });
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^render_names product\.env live=1 dry=3 added=\[ANOTHER MULTI\] removed=\[\]$/m);
    assert.ok(!r.out.includes('SyntheticFragment'), 'a continuation line of a multi-line value must not be treated as a name');
    assert.ok(!r.out.includes('FRAGMENT_VALUE_XYZ'), 'no value content may be printed');
    assertNoSecrets(r.out);
    assert.ok(!existsSync(tmp));
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('a failing renderer is reported without values and the temp dir is removed (exit 1)', () => {
  const f = fixture();
  try {
    const mock = join(f.root, 'bad-renderer.sh');
    writeFileSync(mock, '#!/usr/bin/env bash\n: "${KX_ENV_OUT:?}"\necho "renderer: allowlist missing" >&2\nexit 65\n');
    const tmp = join(f.root, 'kx-env-dryrun-bad');
    const r = run(['--verify-render', '--tmp-dir', tmp], f.envs, { KX_REFRESH_RENDERER: mock, TMPDIR: f.root });
    assert.equal(r.code, 1); assert.match(r.out, /render_dry_run=failed rc=65/);
    assert.ok(!existsSync(tmp));
    assertNoSecrets(r.out);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('--verify-render refuses a renderer that does not honour KX_ENV_OUT before running it (pre-refresh host renderer) and leaves the live env dir unchanged', () => {
  const f = fixture();
  try {
    // af533458-style renderer: OUT is a fixed directory, KX_ENV_OUT is never referenced; it would overwrite live env files if run.
    const fixed = join(f.root, 'fixed-out'); mkdirSync(fixed);
    const old = join(f.root, 'old-renderer.sh');
    writeFileSync(old, `#!/usr/bin/env bash\nset -eu\nOUT='${fixed}'\nprintf 'OVERWRITTEN=1\\n' > "$OUT/provider.env"\n`);
    const before = readFileSync(join(f.env, 'provider.env'), 'utf8');
    const tmp = join(f.root, 'kx-env-dryrun-old');
    const r = run(['--verify-render', '--tmp-dir', tmp], f.envs, { KX_REFRESH_RENDERER: old, TMPDIR: f.root });
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /does not honour KX_ENV_OUT/);
    assert.equal(readFileSync(join(f.env, 'provider.env'), 'utf8'), before, 'live env dir unchanged');
    assert.ok(!existsSync(join(fixed, 'provider.env')), 'the old renderer was not executed at all');
    assert.ok(!existsSync(tmp));
    assertNoSecrets(r.out);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('--verify-render stops when a renderer ignores KX_ENV_OUT at runtime (touches the live env dir, writes nothing to the temp dir)', () => {
  const f = fixture();
  try {
    // Mentions KX_ENV_OUT only in a comment, writes into the live env dir and leaves the temp dir empty.
    const sneaky = join(f.root, 'sneaky-renderer.sh');
    writeFileSync(sneaky, `#!/usr/bin/env bash\n# KX_ENV_OUT is mentioned but ignored\nset -eu\nprintf 'OVERWRITTEN=1\\n' > '${f.env}/provider.env'\n`);
    const tmp = join(f.root, 'kx-env-dryrun-sneaky');
    const r = run(['--verify-render', '--tmp-dir', tmp], f.envs, { KX_REFRESH_RENDERER: sneaky, TMPDIR: f.root });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /the renderer modified the live env dir .* during the dry run/);
    assert.notEqual(readFileSync(join(f.env, 'provider.env'), 'utf8'), 'SECRET_A=TOPSECRET_SENTINEL_123\nOTHER=2\n', 'the guard detects the live env change (names only in output)');
    assert.ok(!existsSync(tmp));
    assertNoSecrets(r.out);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('--verify-render fails when a renderer honours KX_ENV_OUT but writes no env files', () => {
  const f = fixture();
  try {
    const empty = join(f.root, 'empty-renderer.sh'); mkdirSync(join(f.root, 'emptyout'));
    writeFileSync(empty, `#!/usr/bin/env bash\nset -eu\n# KX_ENV_OUT honoured: writes only a non-env marker\nprintf 'x\\n' > "$KX_ENV_OUT/NOTES.txt"\n`);
    const tmp = join(f.root, 'kx-env-dryrun-empty');
    const r = run(['--verify-render', '--tmp-dir', tmp], f.envs, { KX_REFRESH_RENDERER: empty, TMPDIR: f.root });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /no env files were written to the temp dir/);
    assert.equal(readFileSync(join(f.env, 'provider.env'), 'utf8'), 'SECRET_A=TOPSECRET_SENTINEL_123\nOTHER=2\n');
    assert.ok(!existsSync(tmp));
    assertNoSecrets(r.out);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('a terminated --verify-render removes the root-only temp dir (signal trap)', async () => {
  const f = fixture();
  try {
    const mock = join(f.root, 'slow-renderer.sh');
    writeFileSync(mock, '#!/usr/bin/env bash\n: "${KX_ENV_OUT:?}"\nsleep 30\n');
    const tmp = join(f.root, 'kx-env-dryrun-term');
    const child = spawn('bash', [SCRIPT, '--verify-render', '--tmp-dir', tmp], { env: { ...process.env, ...f.envs, KX_REFRESH_RENDERER: mock, TMPDIR: f.root }, detached: true, stdio: 'ignore' });
    const exited = new Promise((resolveExit) => child.on('exit', (code, signal) => resolveExit({ code, signal })));
    assert.ok(await waitFor(() => existsSync(join(tmp, '.render.err')), 4000), 'renderer should have started');
    process.kill(-child.pid, 'SIGTERM'); // signal the whole process group (bash + sleep)
    const result = await Promise.race([exited, new Promise((r) => setTimeout(() => r('timeout'), 5000))]);
    if (result === 'timeout') { try { process.kill(-child.pid, 'SIGKILL'); } catch {} }
    assert.notEqual(result, 'timeout', 'the script should exit after SIGTERM');
    assert.ok(!existsSync(tmp), 'the temp dir must be removed on SIGTERM');
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});
