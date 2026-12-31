// Q-533 per-service env rendering and Q-524 per-domain key env delivery: offline fixture test. Synthetic sentinel values
// only: no cloud, no SSM, no docker, no real secret is read or written. Run: node --test infra/tofu/deploy/scripts/per-service-env-render.test.mjs
//
// What it proves (Q-370 design section 3, PR 646 review notes N4/N6):
//   - the two names-only allowlists agree with the owner map (secret-like names) and the compose switch is clean under the guard;
//   - provider.env and marketplace.env carry exactly the allowlisted names that have a non-empty value (template order, last value wins),
//     0600, same effective values as platform.env, platform.env byte-identical to the pre-Q-533 render;
//   - unknown bag keys and platform-only secret names never reach the two new files;
//   - a name with a missing or empty value is absent, and with no allowlisted value at all the file is absent (a stale copy removed);
//   - missing/empty/invalid/duplicate allowlists fail closed and write neither new file; logs never contain a value.
// Q-524 additions (rulings R1/R2/R6 and Q-531 section 4.1): the names that intentionally carry distinct per-domain values
// under one env name (FIELD_ENCRYPTION_KEY, FIELD_ENCRYPTION_KEY_PREVIOUS, the per-caller KIORLY_CLIENT_KEY/SECRET) may be
// overridden from the optional per-domain secret bag (provider|marketplace); shared-group names may not. No value here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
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
  // Q-1062 R2 L2: `failget-<name>` simulates a failing get-secret-value after a successful describe.
  'kx_secret_get() { [ -f "$FIXTURE_DIR/failget-$1" ] && return 1; local f="$FIXTURE_DIR/$1.json"; [ -f "$f" ] && cat "$f" || return 1; }',
  // Q-1062 R2 H1: `deny-<name>` simulates a describe call that is throttled or denied (kx_secret_exists returns false even though the bag exists).
  'kx_secret_exists() { [ -f "$FIXTURE_DIR/deny-$1" ] && return 1; [ -f "$FIXTURE_DIR/$1.json" ]; }',
].join('\n');

const readTemplate = (file) =>
  readFileSync(join(envDir, file), 'utf8')
    .split('\n')
    .map((l) => l.replace(/#.*$/, '').trim())
    .filter(Boolean);
const readAllowlist = (svc) => readTemplate(`${svc}.env.template`);
const readPerDomain = (svc) => readTemplate(`${svc}.per-domain.template`);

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
    ...(opts.env ?? {}),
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
  assert.equal(provider.length, 43, 'provider.env.template: 31 provider .env.example names + 5 shared-config secrets + 3 registry URL names (OIDC_ISSUER already in the 31) + FIELD_ENCRYPTION_KEY_PREVIOUS (Q-531 section 4.1) + 3 Q-861 temporary names (PSP_FAKE_WEBHOOK_SECRET, RX_VERIFY_HMAC_SECRET, WHATSAPP_WEBHOOK_SECRET)');
  assert.equal(marketplace.length, 97, 'marketplace.env.template: 99 names - 4 platform-only + SEPARATION_PORT_SECRET + FIELD_ENCRYPTION_KEY_PREVIOUS (Q-531 section 4.1)');
  assert.equal(new Set(provider).size, provider.length);
  assert.equal(new Set(marketplace).size, marketplace.length);
  for (const n of [...provider, ...marketplace]) assert.match(n, /^[A-Za-z_][A-Za-z0-9_]*$/);

  // PR 646 review N4: the hand-declared manifest secretNames must equal the secret-like names of the shipped allowlist.
  for (const [svc, names] of [['provider', provider], ['marketplace', marketplace]]) {
    const declared = [...manifest.envFiles[`/opt/kx/env/${svc}.env`].secretNames].sort();
    assert.deepEqual(names.filter(secretLike).sort(), declared, `${svc}: allowlist secret-like names and owner map secretNames diverged`);
  }
  // Q-861 temporary: the three names below are deliberately allowlisted for the Provider until the ownedSecrets Provider image is deployed
  // (TEST payment mode is non-real, so PSP_FAKE_WEBHOOK_SECRET is required even by that image); the other 6 names stay removed (Q-370 red list).
  for (const n of ['PSP_FAKE_WEBHOOK_SECRET', 'RX_VERIFY_HMAC_SECRET', 'WHATSAPP_WEBHOOK_SECRET']) assert.ok(provider.includes(n), `Q-861 temporary: provider allowlist must contain ${n} until the ownedSecrets Provider image is deployed`);
  for (const n of ['DB_SECRET_ARN', 'GROWTH_LINK_TOKEN_SECRET', 'LINK_TOUCH_SIGNING_SECRET', 'PARTNER_LEAD_SIGNING_SECRET', 'PAYMENT_FINGERPRINT_PEPPER', 'PAY_LINK_SECRET']) {
    assert.ok(!provider.includes(n), `provider allowlist must not contain ${n}`);
  }
  // Marketplace must not carry the kernel DATABASE_URL/DB_SECRET_ARN or the platform-only Pay names.
  for (const n of ['DATABASE_URL', 'DB_SECRET_ARN', 'PAYMENT_FINGERPRINT_PEPPER', 'PAY_LINK_SECRET', 'PSP_FAKE_WEBHOOK_SECRET']) {
    assert.ok(!marketplace.includes(n), `marketplace allowlist must not contain ${n}`);
  }
  // Every secret-like name of platform.env is accounted for by one of the new allowlists, or is deliberately platform-only.
  const platformOnly = new Set(['DB_SECRET_ARN', 'PAYMENT_FINGERPRINT_PEPPER', 'PAY_LINK_SECRET']);
  for (const n of manifest.envFiles['/opt/kx/env/platform.env'].secretNames) {
    assert.ok(provider.includes(n) || marketplace.includes(n) || platformOnly.has(n), `platform.env secret-like name ${n} is in no allowlist and not declared platform-only`);
  }

  // Q-524 (rulings R1/R2/R6, Q-531 section 4.1): per-domain override allowlists mirror the owner map per-domain
  // annotations, name only the ruled per-domain/per-caller names, and never list a shared-group name.
  assert.deepEqual(manifest.domainSecretBags, { provider: 'provider', marketplace: 'marketplace' });
  const sharedGroups = ['KIORLY_WEBHOOK_SECRET', 'KIORLY_RECORD_SHARE_HMAC_SECRET', 'LINK_TOUCH_SIGNING_SECRET', 'SEPARATION_PORT_SECRET'];
  for (const [svc, allow] of [['provider', provider], ['marketplace', marketplace]]) {
    const perDomain = readPerDomain(svc);
    assert.deepEqual([...perDomain].sort(), ['FIELD_ENCRYPTION_KEY', 'FIELD_ENCRYPTION_KEY_PREVIOUS', 'KIORLY_CLIENT_KEY', 'KIORLY_CLIENT_SECRET'], `${svc}.per-domain.template must list exactly the ruled per-domain/per-caller names`);
    const fileOwner = manifest.envFiles[`/opt/kx/env/${svc}.env`].owner;
    for (const n of perDomain) {
      assert.ok(allow.includes(n), `${svc}: per-domain name ${n} must also be in the main allowlist`);
      assert.equal(manifest.secretNames[n].perDomain[svc].owner, fileOwner, `${svc}: ${n} per-domain owner must match the env-file owner`);
      assert.equal(manifest.secretNames[n].perDomain[svc].source, `${svc} domain secret bag override`, `${svc}: ${n} source annotation`);
    }
    for (const n of sharedGroups) assert.ok(!perDomain.includes(n), `${svc}: shared-group name ${n} must not be a per-domain override`);
  }
  for (const n of ['FIELD_ENCRYPTION_KEY', 'FIELD_ENCRYPTION_KEY_PREVIOUS', 'KIORLY_CLIENT_KEY', 'KIORLY_CLIENT_SECRET']) {
    assert.ok(manifest.envFiles['/opt/kx/env/platform.env'].secretNames.includes(n), `platform.env secretNames must declare ${n}`);
    assert.deepEqual(Object.keys(manifest.secretNames[n].perDomain).sort(), ['marketplace', 'platform', 'provider'], `${n}: per-domain annotations for the three processes`);
    assert.equal(manifest.secretNames[n].perDomain.platform.owner, 'platform');
    assert.equal(manifest.secretNames[n].perDomain.platform.source, 'platform bag (platform.env)');
  }
  for (const n of ['FIELD_ENCRYPTION_KEY', 'FIELD_ENCRYPTION_KEY_PREVIOUS']) {
    assert.equal(manifest.secretNames[n].owner, 'per-domain', `${n}: R2 target is per-domain distinct keys, no sharedSecrets`);
  }
  assert.equal(manifest.secretNames.KIORLY_CLIENT_KEY.owner, 'clinic', 'R6: clinic is the issuer');
  assert.equal(manifest.secretNames.KIORLY_CLIENT_SECRET.owner, 'clinic', 'R6: clinic is the issuer');

  // Compose switch: both services load their own owner file and never platform.env; the Q-370 guard is clean.
  // Q-1062 (H1 batch): platform-provider reads its own provider-sites.env (PROVIDER_SITE_INGRESS_SECRETS only) instead of the sites-owned
  // sites.env; platform-sites keeps sites.env. No service reads another owner's env file.
  const parsed = parseComposeServiceEnvFiles(compose);
  assert.deepEqual(parsed['platform-marketplace'], ['/opt/kx/env/marketplace.env', '/opt/kx/env/marketplace-split.env']);
  assert.deepEqual(parsed['platform-provider'], ['/opt/kx/env/provider.env', '/opt/kx/env/provider-database.env', '/opt/kx/env/provider-sites.env']);
  assert.deepEqual(parsed['platform-sites'], ['/opt/kx/env/sites.env']);
  assert.deepEqual(checkPerServiceEnv({ composeText: compose, manifest }).violations, []);
});

test('Q-1062 (H1): the sites bag renders sites.env for platform-sites and a provider-owned provider-sites.env carrying only PROVIDER_SITE_INGRESS_SECRETS', () => {
  const fx = makeFixture({ urls: 'OIDC_ISSUER=fixture-url-issuer-value\n', platformBag: { FIELD_ENCRYPTION_KEY: 'fixture-platform-field-key-value', KIORLY_CLIENT_KEY: 'fixture-platform-client-key-value', KIORLY_CLIENT_SECRET: 'fixture-platform-client-secret-value' }, extraBags: { sites: { PROVIDER_SITE_INGRESS_SECRETS: 'fixture-site-ingress-value', OTHER_SITE_KEY: 'fixture-other-site-value' } } });
  try {
    const r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual([...readEnvMap(join(fx.dirs.out, 'provider-sites.env'))], [['PROVIDER_SITE_INGRESS_SECRETS', 'fixture-site-ingress-value']], 'provider-sites.env carries only the ingress secret');
    assert.equal(readEnvMap(join(fx.dirs.out, 'sites.env')).get('PROVIDER_SITE_INGRESS_SECRETS'), 'fixture-site-ingress-value');
    assert.equal(readEnvMap(join(fx.dirs.out, 'sites.env')).get('OTHER_SITE_KEY'), 'fixture-other-site-value', 'sites.env keeps its existing content');
    assert.ok(mode600(join(fx.dirs.out, 'provider-sites.env')), 'provider-sites.env is mode 0600, same as sites.env');
    assert.ok(mode600(join(fx.dirs.out, 'sites.env')), 'sites.env is mode 0600');
    assert.doesNotMatch(r.stderr, /fixture-site-ingress-value|fixture-other-site-value/, 'no value in logs');
  } finally { rmSync(fx.root, { recursive: true, force: true }); }
});

test('Q-1062 (H1): without the sites bag no provider-sites.env (and no sites.env) is written', () => {
  const fx = makeFixture({ urls: 'OIDC_ISSUER=fixture-url-issuer-value\n', platformBag: { FIELD_ENCRYPTION_KEY: 'fixture-platform-field-key-value', KIORLY_CLIENT_KEY: 'fixture-platform-client-key-value', KIORLY_CLIENT_SECRET: 'fixture-platform-client-secret-value' } });
  try {
    const r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(!existsSync(join(fx.dirs.out, 'provider-sites.env')), 'no sites bag -> no provider-sites.env');
    assert.ok(!existsSync(join(fx.dirs.out, 'sites.env')), 'no sites bag -> no sites.env');
  } finally { rmSync(fx.root, { recursive: true, force: true }); }
});

test('Q-1062 (H1) R2 H1: removing the ingress key or deleting the sites bag removes a stale provider-sites.env (revocation)', () => {
  const fx = makeFixture({ urls: 'OIDC_ISSUER=fixture-url-issuer-value\n', platformBag: { FIELD_ENCRYPTION_KEY: 'fixture-platform-field-key-value', KIORLY_CLIENT_KEY: 'fixture-platform-client-key-value', KIORLY_CLIENT_SECRET: 'fixture-platform-client-secret-value' }, extraBags: { sites: { PROVIDER_SITE_INGRESS_SECRETS: 'fixture-site-ingress-value', OTHER_SITE_KEY: 'fixture-other-site-value' } } });
  const sitesBag = join(fx.dirs.fx, 'sites.json');
  const providerSites = join(fx.dirs.out, 'provider-sites.env');
  const sitesEnv = join(fx.dirs.out, 'sites.env');
  try {
    let r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(existsSync(providerSites), 'bag with the key -> provider-sites.env written');

    // 1. Bag still exists, key removed: the stale provider-sites.env is removed; sites.env is rewritten without the ingress secret.
    writeFileSync(sitesBag, JSON.stringify({ OTHER_SITE_KEY: 'fixture-other-site-value' }));
    r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(!existsSync(providerSites), 'key removed from the bag -> stale provider-sites.env removed');
    assert.equal(readEnvMap(sitesEnv).has('PROVIDER_SITE_INGRESS_SECRETS'), false, 'sites.env no longer carries the ingress secret');
    assert.equal(readEnvMap(sitesEnv).get('OTHER_SITE_KEY'), 'fixture-other-site-value');
    assert.doesNotMatch(r.stderr, /fixture-site-ingress-value|fixture-other-site-value/, 'no value in logs');

    // 2. Key present but not a string: no provider-sites.env, and no stale copy.
    writeFileSync(sitesBag, JSON.stringify({ PROVIDER_SITE_INGRESS_SECRETS: 12345 }));
    r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(!existsSync(providerSites), 'non-string key -> no provider-sites.env');
    assert.equal(readEnvMap(sitesEnv).has('PROVIDER_SITE_INGRESS_SECRETS'), false, 'a non-string value is not rendered into sites.env either');
    assert.doesNotMatch(r.stderr, /12345/, 'no value in logs');

    // 3. Stale copy from a good render, then the bag deleted: provider-sites.env is removed; sites.env is not rewritten (predates the split).
    writeFileSync(sitesBag, JSON.stringify({ PROVIDER_SITE_INGRESS_SECRETS: 'fixture-site-ingress-value' }));
    r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(existsSync(providerSites), 'bag back with the key -> provider-sites.env written again');
    const sitesBefore = readFileSync(sitesEnv, 'utf8');
    rmSync(sitesBag);
    r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(!existsSync(providerSites), 'bag deleted -> stale provider-sites.env removed');
    assert.equal(readFileSync(sitesEnv, 'utf8'), sitesBefore, 'the bag-deleted case for sites.env itself predates the split and is not rewritten');
    assert.doesNotMatch(r.stderr, /fixture-site-ingress-value/, 'no value in logs');
    noTempFiles(fx);
  } finally { rmSync(fx.root, { recursive: true, force: true }); }
});

test('Q-1062 (H1) R2 H1: a throttled/denied sites describe (kx_secret_exists false) removes the stale provider-sites.env; sites.env is unchanged', () => {
  const fx = makeFixture({ urls: 'OIDC_ISSUER=fixture-url-issuer-value\n', platformBag: { FIELD_ENCRYPTION_KEY: 'fixture-platform-field-key-value', KIORLY_CLIENT_KEY: 'fixture-platform-client-key-value', KIORLY_CLIENT_SECRET: 'fixture-platform-client-secret-value' }, extraBags: { sites: { PROVIDER_SITE_INGRESS_SECRETS: 'fixture-site-ingress-value' } } });
  const providerSites = join(fx.dirs.out, 'provider-sites.env');
  const sitesEnv = join(fx.dirs.out, 'sites.env');
  try {
    let r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(existsSync(providerSites));
    const sitesBefore = readFileSync(sitesEnv, 'utf8');
    // The bag file still exists; only the describe call fails (throttled/denied) -> kx_secret_exists answers false. Fail closed.
    writeFileSync(join(fx.dirs.fx, 'deny-sites'), '1');
    r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(!existsSync(providerSites), 'describe failure treated as absence -> stale provider-sites.env removed');
    assert.equal(readFileSync(sitesEnv, 'utf8'), sitesBefore, 'the bag-deleted case for sites.env itself predates the split and is unchanged');
    assert.doesNotMatch(r.stderr, /fixture-site-ingress-value/, 'no value in logs');
    noTempFiles(fx);
  } finally { rmSync(fx.root, { recursive: true, force: true }); }
});

test('Q-1062 (H1) R2 L2: a sites bag that exists but cannot be read fails closed (65), removes a stale provider-sites.env and never empties sites.env', () => {
  const fx = makeFixture({ urls: 'OIDC_ISSUER=fixture-url-issuer-value\n', platformBag: { FIELD_ENCRYPTION_KEY: 'fixture-platform-field-key-value', KIORLY_CLIENT_KEY: 'fixture-platform-client-key-value', KIORLY_CLIENT_SECRET: 'fixture-platform-client-secret-value' }, extraBags: { sites: { PROVIDER_SITE_INGRESS_SECRETS: 'fixture-site-ingress-value' } } });
  const providerSites = join(fx.dirs.out, 'provider-sites.env');
  const sitesEnv = join(fx.dirs.out, 'sites.env');
  try {
    let r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(existsSync(providerSites));
    const sitesBefore = readFileSync(sitesEnv, 'utf8');
    // The bag file and the stale provider-sites.env stay; only get-secret-value fails after the describe succeeded.
    writeFileSync(join(fx.dirs.fx, 'failget-sites'), '1');
    r = runRenderer(fx);
    assert.equal(r.status, 65, r.stderr);
    assert.ok(!existsSync(providerSites), 'stale provider-sites.env removed on a failed get');
    assert.equal(readFileSync(sitesEnv, 'utf8'), sitesBefore, 'sites.env is not rewritten empty; the previous render is kept');
    assert.match(r.stderr, /sites secret bag exists but could not be read/, 'the failure names the real cause');
    assert.doesNotMatch(r.stderr, /carries no string/, 'the wrong cause is not logged');
    assert.doesNotMatch(r.stderr, /fixture-site-ingress-value/, 'no value in logs');
    noTempFiles(fx);
  } finally { rmSync(fx.root, { recursive: true, force: true }); }
});

test('Q-1062 (H1) R2 L1: a newline or carriage return in a sites value fails closed (65) and never adds a variable to either env file', () => {
  const badValues = ['fixture-site-ingress-value\nDATABASE_URL=fixture-injected-url-value', 'fixture-site-cr-value\rINJECTED=fixture-injected-cr-value'];
  for (const bad of badValues) {
    const fx = makeFixture({ urls: 'OIDC_ISSUER=fixture-url-issuer-value\n', platformBag: { FIELD_ENCRYPTION_KEY: 'fixture-platform-field-key-value', KIORLY_CLIENT_KEY: 'fixture-platform-client-key-value', KIORLY_CLIENT_SECRET: 'fixture-platform-client-secret-value' }, extraBags: { sites: { PROVIDER_SITE_INGRESS_SECRETS: bad, OTHER_SITE_KEY: 'fixture-other-site-value' } } });
    try {
      // A stale copy from a previous good render must not survive a malformed bag.
      writeFileSync(join(fx.dirs.out, 'provider-sites.env'), 'PROVIDER_SITE_INGRESS_SECRETS=fixture-stale-ingress-value\n');
      const r = runRenderer(fx);
      assert.equal(r.status, 65, `malformed sites bag fails closed: ${r.stderr}`);
      assert.ok(!existsSync(join(fx.dirs.out, 'provider-sites.env')), 'stale provider-sites.env removed on a malformed bag');
      assert.ok(!existsSync(join(fx.dirs.out, 'sites.env')), 'sites.env not written on a malformed bag');
      assert.match(r.stderr, /sites secret bag is not a JSON object or has a newline or carriage return/, 'failure names the cause');
      assert.doesNotMatch(r.stderr, /fixture-site-ingress-value|fixture-site-cr-value|fixture-injected-url-value|fixture-injected-cr-value|fixture-other-site-value|fixture-stale-ingress-value/, 'no value in logs');
      noTempFiles(fx);
    } finally { rmSync(fx.root, { recursive: true, force: true }); }
  }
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
    for (const f of ['provider.env.template', 'marketplace.env.template', 'provider.per-domain.template', 'marketplace.per-domain.template']) {
      copyFileSync(join(envDir, f), join(allowDir, f));
    }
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
  // Q-524: the per-domain override allowlists fail closed too (missing, empty, invalid, duplicate, or not a subset of the main allowlist).
  const perDomainCases = [
    ['per-domain missing', (dir) => rmSync(join(dir, 'provider.per-domain.template'))],
    ['per-domain empty', (dir) => writeFileSync(join(dir, 'marketplace.per-domain.template'), '# only comments\n')],
    ['per-domain invalid name', (dir) => writeFileSync(join(dir, 'provider.per-domain.template'), `${readFileSync(join(envDir, 'provider.per-domain.template'), 'utf8')}NOT-A-NAME\n`)],
    ['per-domain duplicate name', (dir) => writeFileSync(join(dir, 'marketplace.per-domain.template'), `${readFileSync(join(envDir, 'marketplace.per-domain.template'), 'utf8')}FIELD_ENCRYPTION_KEY\n`)],
    ['per-domain name not in main allowlist', (dir) => writeFileSync(join(dir, 'provider.per-domain.template'), `${readFileSync(join(envDir, 'provider.per-domain.template'), 'utf8')}PAY_LINK_SECRET\n`)],
  ];
  for (const [label, mutate] of perDomainCases) {
    const fx = makeFixture({ urls, platformBag });
    const allowDir = join(fx.root, 'allow');
    mkdirSync(allowDir, { recursive: true });
    for (const f of ['provider.env.template', 'marketplace.env.template', 'provider.per-domain.template', 'marketplace.per-domain.template']) {
      copyFileSync(join(envDir, f), join(allowDir, f));
    }
    mutate(allowDir);
    try {
      const r = runRenderer(fx, { allowlistDir: allowDir });
      assert.equal(r.status, 65, `${label}: must fail closed with exit 65 (got ${r.status}: ${r.stderr})`);
      assert.ok(!existsSync(join(fx.dirs.out, 'provider.env')), `${label}: provider.env must not be written`);
      assert.ok(!existsSync(join(fx.dirs.out, 'marketplace.env')), `${label}: marketplace.env must not be written`);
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

test('Q-524 fixture: per-domain secret bags override only per-domain names; shared groups and platform.env stay unchanged; no value logged', () => {
  const provider = readAllowlist('provider');
  const marketplace = readAllowlist('marketplace');
  const urls = 'OIDC_ISSUER=fixture-url-issuer-value\nWIDGET_HOST=fixture-url-widget-value\nKIORLY_BASE_URL=fixture-url-base-value\n';
  const platformBag = {
    OIDC_ISSUER: 'fixture-bag-issuer-value',
    FIELD_ENCRYPTION_KEY: 'fixture-shared-field-key',
    FIELD_ENCRYPTION_KEY_PREVIOUS: 'fixture-shared-previous-key',
    KIORLY_CLIENT_KEY: 'fixture-shared-client-key',
    KIORLY_CLIENT_SECRET: 'fixture-shared-client-secret',
    KIORLY_WEBHOOK_SECRET: 'fixture-platform-webhook-value',
    KIORLY_RECORD_SHARE_HMAC_SECRET: 'fixture-platform-record-share-value',
    SEPARATION_PORT_SECRET: 'fixture-port-secret-value',
    PAY_LINK_SECRET: 'fixture-pay-link-value',
  };
  const providerBag = {
    FIELD_ENCRYPTION_KEY: 'fixture-provider-field-key',
    FIELD_ENCRYPTION_KEY_PREVIOUS: 'fixture-provider-previous-key',
    KIORLY_CLIENT_KEY: 'fixture-provider-client-key',
    KIORLY_CLIENT_SECRET: 'fixture-provider-client-secret',
    // Shared-group names are never overridable from a domain bag: these two must be ignored.
    KIORLY_WEBHOOK_SECRET: 'fixture-provider-bogus-webhook-must-be-ignored',
    KIORLY_RECORD_SHARE_HMAC_SECRET: 'fixture-provider-bogus-record-share-must-be-ignored',
    UNKNOWN_DOMAIN_NAME: 'fixture-domain-unknown-value',
    PLATFORM_NUMBER: 42,
    EMPTY_DOMAIN_VALUE: '',
  };
  const marketplaceBag = {
    FIELD_ENCRYPTION_KEY: 'fixture-marketplace-field-key',
    FIELD_ENCRYPTION_KEY_PREVIOUS: 'fixture-marketplace-previous-key',
    KIORLY_CLIENT_KEY: 'fixture-marketplace-client-key',
    KIORLY_CLIENT_SECRET: 'fixture-marketplace-client-secret',
    LINK_TOUCH_SIGNING_SECRET: 'fixture-marketplace-bogus-link-touch-must-be-ignored',
  };
  const fx = makeFixture({ urls, platformBag, extraBags: { provider: providerBag, marketplace: marketplaceBag } });
  try {
    const r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    for (const f of ['platform.env', 'provider.env', 'marketplace.env']) {
      assert.ok(existsSync(join(fx.dirs.out, f)), `${f} should exist`);
      assert.ok(mode600(join(fx.dirs.out, f)), `${f} must be 0600`);
    }
    noTempFiles(fx);
    const platformMap = readEnvMap(join(fx.dirs.out, 'platform.env'));
    const providerMap = readEnvMap(join(fx.dirs.out, 'provider.env'));
    const marketplaceMap = readEnvMap(join(fx.dirs.out, 'marketplace.env'));
    // platform.env is unchanged: the platform bag is the platform domain's own source (no domain override for platform).
    assert.equal(platformMap.get('FIELD_ENCRYPTION_KEY'), 'fixture-shared-field-key');
    assert.equal(platformMap.get('FIELD_ENCRYPTION_KEY_PREVIOUS'), 'fixture-shared-previous-key');
    assert.equal(platformMap.get('KIORLY_CLIENT_KEY'), 'fixture-shared-client-key');
    assert.equal(platformMap.get('KIORLY_CLIENT_SECRET'), 'fixture-shared-client-secret');
    // Each derived file carries its own domain's distinct values under the same env names.
    assert.equal(providerMap.get('FIELD_ENCRYPTION_KEY'), 'fixture-provider-field-key');
    assert.equal(providerMap.get('FIELD_ENCRYPTION_KEY_PREVIOUS'), 'fixture-provider-previous-key');
    assert.equal(providerMap.get('KIORLY_CLIENT_KEY'), 'fixture-provider-client-key');
    assert.equal(providerMap.get('KIORLY_CLIENT_SECRET'), 'fixture-provider-client-secret');
    assert.equal(marketplaceMap.get('FIELD_ENCRYPTION_KEY'), 'fixture-marketplace-field-key');
    assert.equal(marketplaceMap.get('FIELD_ENCRYPTION_KEY_PREVIOUS'), 'fixture-marketplace-previous-key');
    assert.equal(marketplaceMap.get('KIORLY_CLIENT_KEY'), 'fixture-marketplace-client-key');
    assert.equal(marketplaceMap.get('KIORLY_CLIENT_SECRET'), 'fixture-marketplace-client-secret');
    assert.notEqual(providerMap.get('FIELD_ENCRYPTION_KEY'), marketplaceMap.get('FIELD_ENCRYPTION_KEY'));
    assert.notEqual(providerMap.get('KIORLY_CLIENT_KEY'), marketplaceMap.get('KIORLY_CLIENT_KEY'));
    // Shared-group names keep the platform-union value: a domain bag can never override them.
    for (const m of [providerMap, marketplaceMap]) {
      assert.equal(m.get('KIORLY_WEBHOOK_SECRET'), 'fixture-platform-webhook-value');
      assert.equal(m.get('KIORLY_RECORD_SHARE_HMAC_SECRET'), 'fixture-platform-record-share-value');
      assert.equal(m.get('SEPARATION_PORT_SECRET'), 'fixture-port-secret-value');
    }
    assert.ok(!marketplaceMap.has('LINK_TOUCH_SIGNING_SECRET'), 'a bogus LINK_TOUCH_SIGNING_SECRET in the marketplace bag must be ignored, not resurrected');
    // Unknown, non-string and empty domain keys never reach either file; platform-only names stay out.
    for (const m of [providerMap, marketplaceMap]) {
      for (const n of ['UNKNOWN_DOMAIN_NAME', 'PLATFORM_NUMBER', 'EMPTY_DOMAIN_VALUE', 'PAY_LINK_SECRET']) assert.ok(!m.has(n), `${n} must not reach a per-service file`);
    }
    // Order stays the main allowlist order (provider: DATABASE_URL is generated, then allowlisted names with a value).
    assert.deepEqual([...providerMap.keys()], provider.filter((n) => n === 'DATABASE_URL' || platformMap.has(n) || (typeof providerBag[n] === 'string' && providerBag[n] !== '')));
    assert.deepEqual([...marketplaceMap.keys()], marketplace.filter((n) => platformMap.has(n)));
    // No value is printed on stdout or stderr.
    const sentinels = [
      ...Object.values(platformBag), ...Object.values(providerBag).filter((v) => typeof v === 'string'), ...Object.values(marketplaceBag),
      'fixture-db-password', 'fixture-provider-db-password', 'fixture-superuser-password', 'fixture-edge-origin-value',
    ];
    for (const s of sentinels) {
      if (!s) continue;
      assert.ok(!r.stdout.includes(s), 'stdout must not contain a value');
      assert.ok(!r.stderr.includes(s), 'stderr must not contain a value');
    }
  } finally {
    rmSync(fx.root, { recursive: true, force: true });
  }
});

test('Q-524 fixture: absent/empty per-domain values fall back to the platform union; bad per-domain bags fail closed', () => {
  const urls = 'OIDC_ISSUER=fixture-url-issuer-value\n';
  const platformBag = {
    FIELD_ENCRYPTION_KEY: 'fixture-shared-field-key',
    FIELD_ENCRYPTION_KEY_PREVIOUS: 'fixture-shared-previous-key',
    KIORLY_CLIENT_KEY: 'fixture-shared-client-key',
    KIORLY_CLIENT_SECRET: 'fixture-shared-client-secret',
  };
  const providerBag = {
    FIELD_ENCRYPTION_KEY: 'fixture-provider-field-key',
    FIELD_ENCRYPTION_KEY_PREVIOUS: '', // empty = no override, the platform-union _PREVIOUS value leaves the provider's file healthy
    KIORLY_CLIENT_KEY: 7, // non-string = ignored
    // KIORLY_CLIENT_SECRET absent = platform-union fallback
  };
  const fx = makeFixture({ urls, platformBag, extraBags: { provider: providerBag } }); // no marketplace bag = no override
  try {
    const r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    const pm = readEnvMap(join(fx.dirs.out, 'provider.env'));
    const mm = readEnvMap(join(fx.dirs.out, 'marketplace.env'));
    assert.equal(pm.get('FIELD_ENCRYPTION_KEY'), 'fixture-provider-field-key', 'non-empty domain value wins');
    assert.equal(pm.get('FIELD_ENCRYPTION_KEY_PREVIOUS'), 'fixture-shared-previous-key', 'an empty domain value must not clear the platform-union fallback');
    assert.equal(pm.get('KIORLY_CLIENT_KEY'), 'fixture-shared-client-key', 'a non-string domain value is ignored');
    assert.equal(pm.get('KIORLY_CLIENT_SECRET'), 'fixture-shared-client-secret', 'an absent domain value falls back');
    for (const n of ['FIELD_ENCRYPTION_KEY', 'FIELD_ENCRYPTION_KEY_PREVIOUS', 'KIORLY_CLIENT_KEY', 'KIORLY_CLIENT_SECRET']) {
      assert.equal(mm.get(n), platformBag[n], `marketplace keeps the platform-union value for ${n} when its domain bag is absent`);
    }
    for (const s of Object.values(platformBag)) assert.ok(!r.stdout.includes(s) && !r.stderr.includes(s), 'no value on stdout/stderr');
  } finally {
    rmSync(fx.root, { recursive: true, force: true });
  }

  const badBags = [
    ['provider bag is not a JSON object', { provider: 'fixture-not-an-object' }],
    ['marketplace bag is not a JSON object', { marketplace: ['fixture-not-an-object'] }],
    ['provider bag holds a newline in a value', { provider: { FIELD_ENCRYPTION_KEY: 'fixture-line-one\nINJECTED=fixture-line-two' } }],
  ];
  for (const [label, extraBags] of badBags) {
    const f = makeFixture({ urls, platformBag, extraBags });
    try {
      const r = runRenderer(f);
      assert.equal(r.status, 65, `${label}: must fail closed with exit 65 (got ${r.status}: ${r.stderr})`);
      assert.ok(!existsSync(join(f.dirs.out, 'provider.env')), `${label}: provider.env must not be written`);
      assert.ok(!existsSync(join(f.dirs.out, 'marketplace.env')), `${label}: marketplace.env must not be written (both bags are validated first)`);
      noTempFiles(f);
      assert.ok(r.stderr.includes('per-domain'), `${label}: a clear names-only error is printed`);
      for (const s of Object.values(platformBag)) assert.ok(!r.stdout.includes(s) && !r.stderr.includes(s), `${label}: no value leaked`);
      assert.ok(!r.stderr.includes('fixture-line-one') && !r.stderr.includes('fixture-line-two'), `${label}: no bag value leaked`);
    } finally {
      rmSync(f.root, { recursive: true, force: true });
    }
  }
});

test('Q-524 item-2 fix: an EXISTING per-domain bag that cannot be read or is empty fails closed 65 (never falls back to platform-union keys)', () => {
  const urls = 'OIDC_ISSUER=fixture-url-issuer-value\n';
  const platformBag = { FIELD_ENCRYPTION_KEY: 'fixture-platform-field-key-value', KIORLY_CLIENT_KEY: 'fixture-platform-client-key-value', KIORLY_CLIENT_SECRET: 'fixture-platform-client-secret-value' };
  const failures = [
    ['read fails (throttled/denied)', 'kx_secret_get() { if [ "$1" = provider ]; then return 1; fi; local f="$FIXTURE_DIR/$1.json"; [ -f "$f" ] && cat "$f" || return 1; }'],
    ['read returns empty', 'kx_secret_get() { if [ "$1" = provider ]; then return 0; fi; local f="$FIXTURE_DIR/$1.json"; [ -f "$f" ] && cat "$f" || return 1; }'],
  ];
  for (const [label, override] of failures) {
    const fx = makeFixture({ urls, platformBag });
    try {
      // The provider secret EXISTS (kx_secret_exists true) but the read fails/returns empty; the other secrets read normally.
      writeFileSync(join(fx.dirs.lib, 'kx-lib.sh'), STUB_LIB + '\n' + 'kx_secret_exists() { [ "$1" = provider ] && return 0; [ -f "$FIXTURE_DIR/$1.json" ]; }\n' + override + '\n');
      const r = runRenderer(fx);
      assert.equal(r.status, 65, `${label}: must fail closed with exit 65 (got ${r.status}: ${r.stderr})`);
      assert.ok(r.stderr.includes('provider') && r.stderr.includes('could not be read'), `${label}: clear names-only error (no value)`);
      assert.ok(!existsSync(join(fx.dirs.out, 'provider.env')), `${label}: provider.env must not be written`);
      assert.ok(!existsSync(join(fx.dirs.out, 'marketplace.env')), `${label}: marketplace.env must not be written (both bags are validated first)`);
      noTempFiles(fx);
      for (const s of Object.values(platformBag)) assert.ok(!r.stdout.includes(s) && !r.stderr.includes(s), `${label}: no value leaked`);
    } finally {
      rmSync(fx.root, { recursive: true, force: true });
    }
  }
});

test('Q-524 item-2 fix: an absent provider bag still means no overrides (the platform-union fallback) while marketplace bag works', () => {
  const fx = makeFixture({ urls: 'OIDC_ISSUER=fixture-url-issuer-value\n', platformBag: { FIELD_ENCRYPTION_KEY: 'fixture-platform-field-key-value', KIORLY_CLIENT_KEY: 'fixture-platform-client-key-value', KIORLY_CLIENT_SECRET: 'fixture-platform-client-secret-value' } });
  try {
    const r = runRenderer(fx);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(readEnvMap(join(fx.dirs.out, 'provider.env')).get('FIELD_ENCRYPTION_KEY'), 'fixture-platform-field-key-value', 'absent bag: platform-union value stays');
    noTempFiles(fx);
  } finally {
    rmSync(fx.root, { recursive: true, force: true });
  }
});

test('Q-524 item-2 fix: a failed mv never logs "wrote" and exits 65 (both the product loop and the per-service rename)', () => {
  const urls = 'OIDC_ISSUER=fixture-url-issuer-value\n';
  const platformBag = { FIELD_ENCRYPTION_KEY: 'fixture-platform-field-key-value' };
  const mkStub = (fx, failTarget) => {
    const bin = join(fx.root, 'bin'); mkdirSync(bin, { recursive: true });
    writeFileSync(join(bin, 'mv'), `#!/usr/bin/env bash\nfor last; do :; done\nif [ "$last" = "${failTarget}" ]; then echo "mv: simulated rename failure" >&2; exit 1; fi\nexec /bin/mv "$@"\n`);
    chmodSync(join(bin, 'mv'), 0o755);
    return bin;
  };
  for (const [label, failName, absentName] of [
    ['per-service provider.env rename', 'provider.env', 'provider.env'],
    ['product platform.env rename', 'platform.env', 'platform.env'],
  ]) {
    const fx = makeFixture({ urls, platformBag });
    try {
      const out = fx.dirs.out;
      const bin = mkStub(fx, join(out, failName));
      const r = runRenderer(fx, { env: { PATH: `${bin}:${process.env.PATH}` } });
      assert.equal(r.status, 65, `${label}: must fail closed with exit 65 (got ${r.status}: ${r.stderr})`);
      assert.ok(r.stderr.includes('could not write'), `${label}: clear names-only error`);
      assert.ok(!r.stderr.includes('wrote '), `${label}: never logs wrote when the rename failed`);
      assert.ok(!existsSync(join(out, absentName)), `${label}: target must not exist after a failed rename`);
      noTempFiles(fx);
    } finally {
      rmSync(fx.root, { recursive: true, force: true });
    }
  }
});

test('Q-772 partial-failure rule: a mid-run failure while rendering marketplace leaves only provider.env written and marketplace.env absent or untouched', () => {
  const urls = 'OIDC_ISSUER=fixture-url-issuer-value\n';
  const platformBag = { FIELD_ENCRYPTION_KEY: 'fixture-platform-field-key-value', KIORLY_CLIENT_KEY: 'fixture-platform-client-key-value', KIORLY_CLIENT_SECRET: 'fixture-platform-client-secret-value' };
  const mkMarketplaceMvStub = (fx) => {
    const bin = join(fx.root, 'bin'); mkdirSync(bin, { recursive: true });
    const target = join(fx.dirs.out, 'marketplace.env');
    writeFileSync(join(bin, 'mv'), `#!/usr/bin/env bash\nfor last; do :; done\nif [ "$last" = "${target}" ]; then echo "mv: simulated rename failure" >&2; exit 1; fi\nexec /bin/mv "$@"\n`);
    chmodSync(join(bin, 'mv'), 0o755);
    return bin;
  };
  {
    const fx = makeFixture({ urls, platformBag });
    try {
      const bin = mkMarketplaceMvStub(fx);
      const r = runRenderer(fx, { env: { PATH: `${bin}:${process.env.PATH}` } });
      assert.equal(r.status, 65, `fresh: exit 65 expected, got ${r.status}: ${r.stderr}`);
      assert.ok(r.stderr.includes('could not write') && r.stderr.includes('marketplace.env'), 'fresh: names-only failure names the marketplace target');
      assert.ok(!/wrote .*marketplace\.env/.test(r.stderr), 'fresh: never logs wrote for the failed marketplace rename');
      assert.ok(existsSync(join(fx.dirs.out, 'provider.env')), 'fresh: provider.env may have been written before the marketplace failure');
      assert.ok(!existsSync(join(fx.dirs.out, 'marketplace.env')), 'fresh: marketplace.env must not exist after a mid-run failure');
      assert.ok(!existsSync(join(fx.dirs.out, 'sites.env')) && !existsSync(join(fx.dirs.out, 'provider-sites.env')) && !existsSync(join(fx.dirs.out, 'edge.env')) && !existsSync(join(fx.dirs.out, 'postgres.env')), 'fresh: no later env file is written after the failure');
      noTempFiles(fx);
    } finally {
      rmSync(fx.root, { recursive: true, force: true });
    }
  }
  {
    const fx = makeFixture({ urls, platformBag });
    try {
      const stale = 'STALE_MARKETPLACE=fixture-stale-value\n';
      writeFileSync(join(fx.dirs.out, 'marketplace.env'), stale);
      const bin = mkMarketplaceMvStub(fx);
      const r = runRenderer(fx, { env: { PATH: `${bin}:${process.env.PATH}` } });
      assert.equal(r.status, 65, `stale: exit 65 expected, got ${r.status}: ${r.stderr}`);
      assert.equal(readFileSync(join(fx.dirs.out, 'marketplace.env'), 'utf8'), stale, 'stale: marketplace.env is left untouched on a mid-run failure');
      assert.ok(existsSync(join(fx.dirs.out, 'provider.env')), 'stale: provider.env may have been written');
      noTempFiles(fx);
    } finally {
      rmSync(fx.root, { recursive: true, force: true });
    }
  }
});
