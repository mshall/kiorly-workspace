// Q-533 per-service env rendering: offline fixture test. Synthetic sentinel values only: no cloud, no SSM, no docker,
// no real secret is read or written. Run: node --test infra/tofu/deploy/scripts/per-service-env-render.test.mjs
//
// What it proves (Q-370 design section 3, PR 646 review notes N4/N6):
//   - the two names-only allowlists agree with the owner map (secret-like names) and the compose switch is clean under the guard;
//   - provider.env and marketplace.env carry exactly the allowlisted names that have a non-empty value (template order, last value wins),
//     0600, same effective values as platform.env, platform.env byte-identical to the pre-Q-533 render;
//   - unknown bag keys and platform-only secret names never reach the two new files;
//   - a name with a missing or empty value is absent, and with no allowlisted value at all the file is absent (a stale copy removed);
//   - missing/empty/invalid/duplicate allowlists fail closed and write neither new file; logs never contain a value.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, statSync, rmSync, readdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { checkPerServiceEnv, parseComposeServiceEnvFiles, secretLike } from './per-service-env-guard.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const deployDir = join(here, '..');
const renderer = join(deployDir, 'host/kx-render-env.sh');
const envDir = join(deployDir, 'env');
const manifest = JSON.parse(readFileSync(join(envDir, 'per-service-secret-owners.json'), 'utf8'));
const compose = readFileSync(join(deployDir, 'compose/docker-compose.yml'), 'utf8');

const STUB_LIB = [
  'kx_log() { echo "kx $*" >&2; }',
  'kx_secret_get() { local f="$FIXTURE_DIR/$1.json"; [ -f "$f" ] && cat "$f" || return 1; }',
  'kx_secret_exists() { [ -f "$FIXTURE_DIR/$1.json" ]; }',
].join('\n');

const readAllowlist = (svc) =>
  readFileSync(join(envDir, `${svc}.env.template`), 'utf8')
    .split('\n')
    .map((l) => l.replace(/#.*$/, '').trim())
    .filter(Boolean);

const fxVal = (name) => `fixture-${name.toLowerCase()}-value`;

function makeFixture({ urls, platformBag, postgresBag, extraBags = {} }) {
  const root = mkdtempSync(join(tmpdir(), 'q533-render-'));
  const dirs = { lib: join(root, 'lib'), rel: join(root, 'rel'), out: join(root, 'out'), fx: join(root, 'fx') };
  for (const d of Object.values(dirs)) mkdirSync(d, { recursive: true });
  writeFileSync(join(dirs.lib, 'kx-lib.sh'), STUB_LIB + '\n');
  if (urls !== undefined) {
    mkdirSync(join(dirs.rel, 'urls'), { recursive: true });
    writeFileSync(join(dirs.rel, 'urls/platform.env'), urls);
  }
  writeFileSync(join(dirs.fx, 'postgres.json'), JSON.stringify(postgresBag ?? {
    platform_password: 'fixture-db-password',
    kiorly_provider_password: 'fixture-provider-db-password',
    superuser_password: 'fixture-superuser-password',
  }));
  writeFileSync(join(dirs.fx, 'platform.json'), JSON.stringify(platformBag));
  writeFileSync(join(dirs.fx, 'edge.json'), JSON.stringify({ origin_secret: 'fixture-edge-origin-value' }));
  for (const [k, v] of Object.entries(extraBags)) writeFileSync(join(dirs.fx, `${k}.json`), JSON.stringify(v));
  return { root, dirs };
}

function runRenderer(fx, opts = {}) {
  const env = {
    ...process.env,
    FIXTURE_DIR: fx.dirs.fx,
    KX_LIB: join(fx.dirs.lib, 'kx-lib.sh'),
    KX_RELEASE_DIR: fx.dirs.rel,
    KX_ENV_OUT: fx.dirs.out,
    KX_ENV_ALLOWLIST_DIR: opts.allowlistDir ?? envDir,
    KX_PRODUCTS: opts.products ?? 'platform kiorly_provider',
    KX_DATABASES: opts.databases ?? 'platform kiorly_provider',
    KX_DB_MODE: opts.dbMode ?? 'host',
  };
  const r = spawnSync('bash', [renderer], { encoding: 'utf8', env });
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

const readEnvLines = (path) => readFileSync(path, 'utf8').split('\n').filter(Boolean);
function readEnvMap(path) {
  const m = new Map();
  for (const line of readEnvLines(path)) {
    const i = line.indexOf('=');
    if (i <= 0) continue;
    m.set(line.slice(0, i), line.slice(i + 1)); // last occurrence wins, as docker compose reads an env_file
  }
  return m;
}
const mode600 = (p) => (statSync(p).mode & 0o777) === 0o600;
const noTempFiles = (fx) => assert.deepEqual(readdirSync(fx.dirs.out).filter((f) => f.includes('.new') || f.includes('-allow')), []);

test('Q-533 parity: allowlists are names only and equal the owner map secret names; compose loads own-owner files', () => {
  const provider = readAllowlist('provider');
  const marketplace = readAllowlist('marketplace');
  assert.equal(provider.length, 39, 'provider.env.template: 31 provider .env.example names + 5 shared-config secrets + 3 registry URL names (OIDC_ISSUER already in the 31)');
  assert.equal(marketplace.length, 96, 'marketplace.env.template: 99 names - 4 platform-only + SEPARATION_PORT_SECRET');
  assert.equal(new Set(provider).size, provider.length);
  assert.equal(new Set(marketplace).size, marketplace.length);
  for (const n of [...provider, ...marketplace]) assert.match(n, /^[A-Za-z_][A-Za-z0-9_]*$/);

  // PR 646 review N4: the hand-declared manifest secretNames must equal the secret-like names of the shipped allowlist.
  for (const [svc, names] of [['provider', provider], ['marketplace', marketplace]]) {
    const declared = [...manifest.envFiles[`/opt/kx/env/${svc}.env`].secretNames].sort();
    assert.deepEqual(names.filter(secretLike).sort(), declared, `${svc}: allowlist secret-like names and owner map secretNames diverged`);
  }
  // The 9 names the owner map removes from the Provider must not be allowlisted there (Q-370 red list).
  for (const n of ['DB_SECRET_ARN', 'GROWTH_LINK_TOKEN_SECRET', 'LINK_TOUCH_SIGNING_SECRET', 'PARTNER_LEAD_SIGNING_SECRET', 'PAYMENT_FINGERPRINT_PEPPER', 'PAY_LINK_SECRET', 'PSP_FAKE_WEBHOOK_SECRET', 'RX_VERIFY_HMAC_SECRET', 'WHATSAPP_WEBHOOK_SECRET']) {
    assert.ok(!provider.includes(n), `provider allowlist must not contain ${n}`);
  }
  // Marketplace must not carry the kernel DATABASE_URL/DB_SECRET_ARN or the platform-only Pay names.
  for (const n of ['DATABASE_URL', 'DB_SECRET_ARN', 'PAYMENT_FINGERPRINT_PEPPER', 'PAY_LINK_SECRET', 'PSP_FAKE_WEBHOOK_SECRET']) {
    assert.ok(!marketplace.includes(n), `marketplace allowlist must not contain ${n}`);
  }
  // Every secret-like name of platform.env is accounted for by one of the new allowlists, or is deliberately platform-only.
  const platformOnly = new Set(['DB_SECRET_ARN', 'PAYMENT_FINGERPRINT_PEPPER', 'PAY_LINK_SECRET', 'PSP_FAKE_WEBHOOK_SECRET']);
  for (const n of manifest.envFiles['/opt/kx/env/platform.env'].secretNames) {
    assert.ok(provider.includes(n) || marketplace.includes(n) || platformOnly.has(n), `platform.env secret-like name ${n} is in no allowlist and not declared platform-only`);
  }

  // Compose switch: both services load their own owner file and never platform.env; the Q-370 guard is clean.
  // platform-provider additionally reads the optional sites.env bag as a documented shared reader (Q-612 journey route;
  // readers:["sites","provider"] on the sites.env entry, PROVIDER_SITE_INGRESS_SECRETS allowedIn includes provider).
  const parsed = parseComposeServiceEnvFiles(compose);
  assert.deepEqual(parsed['platform-marketplace'], ['/opt/kx/env/marketplace.env', '/opt/kx/env/marketplace-split.env']);
  assert.deepEqual(parsed['platform-provider'], ['/opt/kx/env/provider.env', '/opt/kx/env/provider-database.env', '/opt/kx/env/sites.env']);
  assert.deepEqual(checkPerServiceEnv({ composeText: compose, manifest }).violations, []);
});

test('fixture: full allowlisted bag renders exactly the allowlisted names, 0600, values equal platform.env, unknown keys dropped', () => {
  const provider = readAllowlist('provider');
  const marketplace = readAllowlist('marketplace');
  const allowed = new Set([...provider, ...marketplace]);
  const urls = [
    'OIDC_ISSUER=fixture-url-issuer-must-be-overridden',
    'WIDGET_HOST=fixture-url-widget-value',
    'KIORLY_BASE_URL=fixture-url-base-value',
    'LEADS_PUBLIC_ORIGINS=fixture-url-leads-value',
    'PUBLIC_BASE_URL=fixture-url-public-value',
    'CORS_ORIGINS=fixture-url-cors-value',
    'UNUSED_URL_NAME=fixture-url-unused-value',
  ].join('\n') + '\n';
  const platformBag = {};
  for (const n of [...allowed].sort()) {
    if (n === 'DATABASE_URL') continue; // comes from the postgres bag as today
    platformBag[n] = n === 'OIDC_ISSUER' ? 'fixture-bag-issuer-value' : fxVal(n);
  }
  Object.assign(platformBag, {
    PAY_LINK_SECRET: 'fixture-platform-only-pay-link-value',
    DB_SECRET_ARN: 'fixture-platform-only-db-secret-value',
    MYSTERY_TOKEN: 'fixture-unknown-mystery-value',
    UNUSED_FLAG: 'fixture-unknown-flag-value',
    PLATFORM_NUMBER: 42,
  });
  const fx = makeFixture({ urls, platformBag, extraBags: { kiorly_provider: { SOME_PROVIDER_ONLY: 'fixture-provider-product-value' } } });
  try {
    const r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    for (const f of ['platform.env', 'kiorly_provider.env', 'provider.env', 'marketplace.env']) {
      assert.ok(existsSync(join(fx.dirs.out, f)), `${f} should exist`);
      assert.ok(mode600(join(fx.dirs.out, f)), `${f} must be 0600`);
    }
    noTempFiles(fx);

    // platform.env is byte-identical to the pre-Q-533 render: urls file, then the bag's string entries in order, then DATABASE_URL.
    const bagLines = Object.entries(platformBag).filter(([, v]) => typeof v === 'string').map(([k, v]) => `${k}=${v}`).join('\n');
    const expectedPlatform = `${urls}${bagLines}\nDATABASE_URL=postgresql://platform:fixture-db-password@postgres:5432/platform?schema=public\n`;
    assert.equal(readFileSync(join(fx.dirs.out, 'platform.env'), 'utf8'), expectedPlatform);

    const platformLines = new Set(readEnvLines(join(fx.dirs.out, 'platform.env')));
    const platformMap = readEnvMap(join(fx.dirs.out, 'platform.env'));
    const providerMap = readEnvMap(join(fx.dirs.out, 'provider.env'));
    const marketplaceMap = readEnvMap(join(fx.dirs.out, 'marketplace.env'));

    // Exact names in allowlist order (all names present; DATABASE_URL generated; OIDC_ISSUER takes the later bag value).
    assert.deepEqual([...providerMap.keys()], provider);
    assert.deepEqual([...marketplaceMap.keys()], marketplace);
    for (const [name, value] of providerMap) {
      assert.equal(value, name === 'DATABASE_URL' ? platformMap.get('DATABASE_URL') : platformBag[name] ?? (name === 'OIDC_ISSUER' ? 'fixture-bag-issuer-value' : value));
      assert.ok(platformLines.has(`${name}=${value}`), `provider ${name} must carry the exact platform.env line`);
    }
    for (const [name, value] of marketplaceMap) {
      assert.equal(value, platformBag[name]);
      assert.ok(platformLines.has(`${name}=${value}`), `marketplace ${name} must carry the exact platform.env line`);
    }
    assert.equal(providerMap.get('OIDC_ISSUER'), 'fixture-bag-issuer-value', 'the bag override of a registry URL wins, as in platform.env');
    assert.equal(providerMap.get('DATABASE_URL'), 'postgresql://platform:fixture-db-password@postgres:5432/platform?schema=public');
    assert.ok(!marketplaceMap.has('DATABASE_URL'), 'marketplace.env must not carry DATABASE_URL (marketplace-split.env owns it)');
    // Platform-only + unknown names never reach either derived file.
    for (const name of ['PAY_LINK_SECRET', 'DB_SECRET_ARN', 'MYSTERY_TOKEN', 'UNUSED_FLAG', 'PLATFORM_NUMBER', 'UNUSED_URL_NAME']) {
      assert.ok(!providerMap.has(name), `provider.env must not contain ${name}`);
      assert.ok(!marketplaceMap.has(name), `marketplace.env must not contain ${name}`);
    }
    // No value is ever printed (stdout and stderr carry only file names and counts).
    const sentinels = [...Object.values(platformBag).filter((v) => typeof v === 'string'), 'fixture-db-password', 'fixture-provider-db-password', 'fixture-superuser-password', 'fixture-edge-origin-value', 'fixture-provider-product-value'];
    for (const s of sentinels) {
      assert.ok(!r.stdout.includes(s), 'stdout must not contain a value');
      assert.ok(!r.stderr.includes(s), 'stderr must not contain a value');
    }
  } finally {
    rmSync(fx.root, { recursive: true, force: true });
  }
});

test('fixture: missing/empty values are absent, unknown bag keys dropped, bag overrides URL, exact allowlist order', () => {
  const provider = readAllowlist('provider');
  const marketplace = readAllowlist('marketplace');
  const urls = 'OIDC_ISSUER=fixture-url-issuer-value\nWIDGET_HOST=fixture-url-widget-value\nKIORLY_BASE_URL=fixture-url-base-value\n';
  const platformBag = {
    OIDC_ISSUER: 'fixture-bag-issuer-value',
    SEPARATION_PORT_SECRET: 'fixture-port-secret-value',
    FIELD_ENCRYPTION_KEY: 'fixture-field-key-value',
    KIORLY_FLAGS_SECRET: 'fixture-flags-secret-value',
    WIDGET_HOST: '', // empty value: treated as no value, the name must be absent
    PAY_LINK_SECRET: 'fixture-pay-link-value',
    MYSTERY_TOKEN: 'fixture-mystery-value',
    UNKNOWN_FLAG: 'fixture-unknown-flag-value',
  };
  const fx = makeFixture({ urls, platformBag });
  try {
    const r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    const present = new Set(['OIDC_ISSUER', 'WIDGET_HOST', 'KIORLY_BASE_URL', 'SEPARATION_PORT_SECRET', 'FIELD_ENCRYPTION_KEY', 'KIORLY_FLAGS_SECRET']);
    const expectedProvider = provider.filter((n) => n === 'DATABASE_URL' || (present.has(n) && n !== 'WIDGET_HOST'));
    const expectedMarketplace = marketplace.filter((n) => present.has(n) && n !== 'WIDGET_HOST');
    // Order is the template order, independent of bag key order.
    assert.deepEqual([...readEnvMap(join(fx.dirs.out, 'provider.env')).keys()], expectedProvider);
    assert.deepEqual([...readEnvMap(join(fx.dirs.out, 'marketplace.env')).keys()], expectedMarketplace);
    for (const f of ['provider.env', 'marketplace.env']) {
      const m = readEnvMap(join(fx.dirs.out, f));
      const txt = readFileSync(join(fx.dirs.out, f), 'utf8');
      assert.ok(!m.has('WIDGET_HOST'), `${f}: empty value must leave the name absent`);
      assert.ok(!m.has('PAY_LINK_SECRET') && !m.has('MYSTERY_TOKEN') && !m.has('UNKNOWN_FLAG'), `${f}: unknown/platform-only bag keys dropped`);
      assert.ok(!/^[A-Za-z_][A-Za-z0-9_]*=\n/m.test(txt + '\n') && !txt.includes('=\n'), `${f}: no empty-value line`);
      assert.equal(m.get('OIDC_ISSUER'), 'fixture-bag-issuer-value');
      assert.equal(mode600(join(fx.dirs.out, f)), true);
    }
    const pm = readEnvMap(join(fx.dirs.out, 'provider.env'));
    assert.equal(pm.get('DATABASE_URL'), 'postgresql://platform:fixture-db-password@postgres:5432/platform?schema=public');
    assert.ok(!readEnvMap(join(fx.dirs.out, 'marketplace.env')).has('DATABASE_URL'));
    for (const s of Object.values(platformBag).filter(Boolean)) {
      assert.ok(!r.stdout.includes(s) && !r.stderr.includes(s), 'no value on stdout/stderr');
    }
  } finally {
    rmSync(fx.root, { recursive: true, force: true });
  }
});

test('fixture: no allowlisted value means no file, and a stale rendered copy is removed', () => {
  const fx = makeFixture({
    urls: undefined,
    platformBag: {},
    postgresBag: { platform_password: '', kiorly_provider_password: '', superuser_password: '' },
  });
  try {
    // Stale rendered files from an earlier run: they hold values and would drift, so a run with zero allowlisted values removes them.
    writeFileSync(join(fx.dirs.out, 'provider.env'), 'STALE=fixture-stale-value\n');
    writeFileSync(join(fx.dirs.out, 'marketplace.env'), 'STALE=fixture-stale-value\n');
    const r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(existsSync(join(fx.dirs.out, 'platform.env')), 'platform.env is still the product loop output (empty here)');
    assert.equal(readFileSync(join(fx.dirs.out, 'platform.env'), 'utf8'), '');
    assert.ok(!existsSync(join(fx.dirs.out, 'provider.env')), 'provider.env must be absent when no allowlisted name has a value');
    assert.ok(!existsSync(join(fx.dirs.out, 'marketplace.env')), 'marketplace.env must be absent when no allowlisted name has a value');
    assert.ok(!r.stdout.includes('fixture-stale-value') && !r.stderr.includes('fixture-stale-value'));
    noTempFiles(fx);
  } finally {
    rmSync(fx.root, { recursive: true, force: true });
  }
});

test('fail closed: missing, empty, invalid or duplicate allowlist writes neither new file and leaks no value', () => {
  const urls = 'OIDC_ISSUER=fixture-url-issuer-value\n';
  const platformBag = { OIDC_ISSUER: 'fixture-bag-issuer-value', FIELD_ENCRYPTION_KEY: 'fixture-field-key-value' };
  const cases = [
    ['missing', (dir) => rmSync(join(dir, 'provider.env.template'))],
    ['empty', (dir) => writeFileSync(join(dir, 'provider.env.template'), '# only comments\n\n')],
    ['invalid name', (dir) => writeFileSync(join(dir, 'provider.env.template'), `${readFileSync(join(envDir, 'provider.env.template'), 'utf8')}NOT-A-NAME\n`)],
    ['duplicate name', (dir) => writeFileSync(join(dir, 'provider.env.template'), `${readFileSync(join(envDir, 'provider.env.template'), 'utf8')}FIELD_ENCRYPTION_KEY\n`)],
    ['marketplace invalid', (dir) => writeFileSync(join(dir, 'marketplace.env.template'), `${readFileSync(join(envDir, 'marketplace.env.template'), 'utf8')}BAD NAME\n`)],
  ];
  for (const [label, mutate] of cases) {
    const fx = makeFixture({ urls, platformBag });
    const allowDir = join(fx.root, 'allow');
    mkdirSync(allowDir, { recursive: true });
    copyFileSync(join(envDir, 'provider.env.template'), join(allowDir, 'provider.env.template'));
    copyFileSync(join(envDir, 'marketplace.env.template'), join(allowDir, 'marketplace.env.template'));
    mutate(allowDir);
    try {
      const r = runRenderer(fx, { allowlistDir: allowDir });
      assert.equal(r.status, 65, `${label}: must fail closed with exit 65 (got ${r.status}: ${r.stderr})`);
      assert.ok(!existsSync(join(fx.dirs.out, 'provider.env')), `${label}: provider.env must not be written`);
      assert.ok(!existsSync(join(fx.dirs.out, 'marketplace.env')), `${label}: marketplace.env must not be written (both allowlists are validated first)`);
      noTempFiles(fx);
      assert.ok(r.stderr.includes('allowlist'), `${label}: a clear names-only error is printed`);
      for (const s of Object.values(platformBag)) assert.ok(!r.stdout.includes(s) && !r.stderr.includes(s), `${label}: no value leaked`);
    } finally {
      rmSync(fx.root, { recursive: true, force: true });
    }
  }
});

test('platform not rendered: KX_PRODUCTS without platform fails closed instead of deriving from a stale file', () => {
  const fx = makeFixture({ urls: 'OIDC_ISSUER=fixture-url-issuer-value\n', platformBag: { FIELD_ENCRYPTION_KEY: 'fixture-field-key-value' } });
  try {
    writeFileSync(join(fx.dirs.out, 'platform.env'), 'STALE=fixture-stale-value\n'); // a stale platform.env from an earlier run
    const r = runRenderer(fx, { products: 'kiorly_provider', databases: 'kiorly_provider' });
    assert.equal(r.status, 65, r.stderr);
    assert.ok(!existsSync(join(fx.dirs.out, 'provider.env')));
    assert.ok(!existsSync(join(fx.dirs.out, 'marketplace.env')));
    assert.ok(r.stderr.includes('platform is not in KX_PRODUCTS'));
    noTempFiles(fx);
  } finally {
    rmSync(fx.root, { recursive: true, force: true });
  }
});
