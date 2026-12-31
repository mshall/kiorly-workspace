// Q-370 per-service env rendering: RED-FIRST guard test. Run: node --test infra/tofu/deploy/scripts/per-service-env-guard.test.mjs
//
// Names only: this test reads the checked-in compose files and the checked-in owner map; it never opens a rendered env file.
// The fixture tests below are green and prove the guard detects a leak. The two tests marked RED (Q-370) were red on the
// Q-370 design head because platform-marketplace and platform-provider still loaded /opt/kx/env/platform.env (owner
// platform); Q-533 rendered provider.env / marketplace.env and switched the two compose env_file entries, so both now
// pass with the owner map unchanged. The target-state test keeps a negative control: putting the two old env_file blocks
// back into an in-memory copy reproduces the exact red state (2 foreign env files, 13 foreign secret-name pairs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkPerServiceEnv, formatViolations, parseComposeServiceEnvFiles } from './per-service-env-guard.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const composeDir = `${here}../compose/`;
const manifest = JSON.parse(readFileSync(new URL('../env/per-service-secret-owners.json', import.meta.url), 'utf8'));
const baseCompose = readFileSync(`${composeDir}docker-compose.yml`, 'utf8');

// ---------------------------------------------------------------------------------------------------------------
// Fixtures: the guard must be able to fail (negative controls), not only be able to pass.
// ---------------------------------------------------------------------------------------------------------------
const fxManifest = {
  serviceOwners: { 'svc-a': 'a', 'svc-b': 'b' },
  envFiles: {
    '/e/a.env': { owner: 'a', secretNames: ['A_SECRET', 'PAIR_SECRET'] },
    '/e/b.env': { owner: 'b', secretNames: ['B_SECRET', 'PAIR_SECRET'] },
    '/e/leak.env': { owner: 'a', secretNames: ['A_SECRET', 'B_SECRET'] },
    '/e/unknown.env': { owner: 'a', secretNames: ['A_SECRET', 'MYSTERY_TOKEN'] },
    '/e/nonames.env': { owner: 'b' },
  },
  secretNames: {
    A_SECRET: { owner: 'a', allowedIn: ['a'] },
    B_SECRET: { owner: 'b', allowedIn: ['b'] },
    PAIR_SECRET: { owner: 'a', allowedIn: ['a', 'b'] },
  },
};
const fx = (aFile, bFile = '/e/b.env') => `name: fx\nservices:\n  svc-a:\n    env_file: [${aFile}]\n  svc-b:\n    env_file:\n      - ${bFile}\nvolumes:\n  v: {}\n`;
const codes = (r, code) => r.violations.filter((v) => v.code === code);

test('fixture: clean compose (own env files, shared allowlisted name) has no violations', () => {
  const r = checkPerServiceEnv({ composeText: fx('/e/a.env'), manifest: fxManifest });
  assert.deepEqual(r.violations, [], formatViolations(r.violations));
});

test('fixture: a foreign env file is a FOREIGN_ENV_FILE violation', () => {
  const r = checkPerServiceEnv({ composeText: fx('/e/b.env'), manifest: fxManifest });
  const v = codes(r, 'FOREIGN_ENV_FILE');
  assert.equal(v.length, 1);
  assert.equal(v[0].service, 'svc-a');
  assert.equal(v[0].file, '/e/b.env');
  assert.equal(v[0].fileOwner, 'b');
  assert.match(formatViolations(v), /FOREIGN_ENV_FILE svc-a \(owner a\) loads \/e\/b\.env owned by b/);
});

test('fixture: a service env containing another service\'s secret name is a FOREIGN_SECRET_NAME violation', () => {
  // (1) through a foreign-owned file: svc-a (owner a) loads /e/b.env, which carries B_SECRET owned by b.
  const foreign = codes(checkPerServiceEnv({ composeText: fx('/e/b.env'), manifest: fxManifest }), 'FOREIGN_SECRET_NAME');
  assert.deepEqual(foreign.map((v) => [v.service, v.name, v.nameOwner]), [['svc-a', 'B_SECRET', 'b']]);
  assert.match(formatViolations(foreign), /FOREIGN_SECRET_NAME svc-a \(owner a\) env \/e\/b\.env contains B_SECRET owned by b/);
  // (2) even inside an OWN file: /e/leak.env belongs to a but lists B_SECRET (owner b, not allowlisted for a).
  const own = codes(checkPerServiceEnv({ composeText: fx('/e/leak.env'), manifest: fxManifest }), 'FOREIGN_SECRET_NAME');
  assert.deepEqual(own.map((v) => [v.service, v.file, v.name, v.nameOwner]), [['svc-a', '/e/leak.env', 'B_SECRET', 'b']]);
  // PAIR_SECRET is allowlisted for both owners and must not be reported.
  assert.ok(![...foreign, ...own].some((v) => v.name === 'PAIR_SECRET'));
});

test('fixture: a secret-like name missing from the owner map fails closed (UNCLASSIFIED_SECRET_NAME)', () => {
  const r = checkPerServiceEnv({ composeText: fx('/e/unknown.env'), manifest: fxManifest });
  assert.deepEqual(codes(r, 'UNCLASSIFIED_SECRET_NAME').map((v) => v.name), ['MYSTERY_TOKEN']);
  assert.deepEqual(codes(r, 'FOREIGN_SECRET_NAME'), []);
});

test('fixture: unlisted env file, foreign file without names and unlisted service all fail closed', () => {
  const r1 = checkPerServiceEnv({ composeText: fx('/e/not-in-map.env'), manifest: fxManifest });
  assert.deepEqual(codes(r1, 'UNLISTED_ENV_FILE').map((v) => v.file), ['/e/not-in-map.env']);
  const r2 = checkPerServiceEnv({ composeText: fx('/e/nonames.env'), manifest: fxManifest });
  assert.equal(codes(r2, 'FOREIGN_ENV_FILE').length, 1);
  assert.equal(codes(r2, 'UNKNOWN_FOREIGN_ENV_NAMES').length, 1);
  assert.deepEqual(codes(r2, 'FOREIGN_SECRET_NAME'), []); // never assumed clean: the file itself is unknown
  const r3 = checkPerServiceEnv({ composeText: fx('/e/a.env'), manifest: { ...fxManifest, serviceOwners: { 'svc-b': 'b' } } });
  assert.deepEqual(codes(r3, 'UNLISTED_SERVICE').map((v) => v.service), ['svc-a']);
});

test('fixture: an env-file shared reader is allowed only when the entry lists the reading service; an unlisted reader is still foreign', () => {
  const withReader = { ...fxManifest, envFiles: { ...fxManifest.envFiles, '/e/b.env': { owner: 'b', readers: ['a', 'b'], secretNames: ['A_SECRET'] } }, secretNames: { ...fxManifest.secretNames, A_SECRET: { owner: 'b', allowedIn: ['a', 'b'] } } };
  const ok = checkPerServiceEnv({ composeText: fx('/e/b.env'), manifest: withReader });
  assert.deepEqual(ok.violations, [], formatViolations(ok.violations));
  const noReader = checkPerServiceEnv({ composeText: fx('/e/b.env'), manifest: fxManifest });
  assert.deepEqual(codes(noReader, 'FOREIGN_ENV_FILE').map((v) => v.file), ['/e/b.env']);
});

test('parser: reads the inline list, the block list and the - path:/required: form of env_file', () => {
  const parsed = parseComposeServiceEnvFiles(baseCompose);
  assert.deepEqual(parsed['platform-api'], ['/opt/kx/env/platform.env']);
  assert.deepEqual(parsed['platform-marketplace'], ['/opt/kx/env/marketplace.env', '/opt/kx/env/marketplace-split.env']);
  assert.deepEqual(parsed['platform-provider'], ['/opt/kx/env/provider.env', '/opt/kx/env/provider-database.env', '/opt/kx/env/provider-sites.env']);
  assert.deepEqual(parsed['platform-sites'], ['/opt/kx/env/sites.env']);
  assert.deepEqual(parsed['caddy'], ['/opt/kx/env/edge.env']);
  assert.deepEqual(parsed['otp-guard'], []);
  const fixture = 'services:\n  s1:\n    env_file: ["/x/one.env", /x/two.env]\n  s2:\n    env_file:\n      - path: /x/three.env\n        required: false\n      - /x/four.env\n';
  assert.deepEqual(parseComposeServiceEnvFiles(fixture), { s1: ['/x/one.env', '/x/two.env'], s2: ['/x/three.env', '/x/four.env'] });
});

// ---------------------------------------------------------------------------------------------------------------
// The shipped compose and owner map.
// ---------------------------------------------------------------------------------------------------------------
test('environment overrides add no env_file entries except the documented TEST-only platform-control-plane service', () => {
  for (const env of ['pilot', 'prod']) {
    const override = readFileSync(`${composeDir}${env}/docker-compose.override.yml`, 'utf8');
    assert.ok(!/^\s*env_file:/m.test(override), `${env} override must not add env_file entries outside the guard`);
  }
  // Q-794 slice 2 (Q-440 Option 1): the snapshot-only owner service lives in the TEST override only (base compose, pilot and prod stay untouched). It belongs
  // to owner `platform` and loads the owner `platform` file, so the guard runs on the override itself: the exception is exactly this one service/file pair.
  const testOverride = readFileSync(`${composeDir}test/docker-compose.override.yml`, 'utf8');
  const overrideEnvFiles = Object.fromEntries(Object.entries(parseComposeServiceEnvFiles(testOverride)).filter(([, files]) => files.length));
  assert.deepEqual(overrideEnvFiles, { 'platform-control-plane': ['/opt/kx/env/platform.env'] });
  const overrideGuard = checkPerServiceEnv({ composeText: testOverride, manifest });
  assert.deepEqual(overrideGuard.violations, [], formatViolations(overrideGuard.violations));
  // Negative controls: the override guard is not blind. An unlisted service loading platform.env is still UNLISTED_SERVICE, and the new service loading a
  // foreign file is still FOREIGN_ENV_FILE.
  const otherService = 'services:\n  platform-other:\n    env_file: [/opt/kx/env/platform.env]\n';
  assert.deepEqual(codes(checkPerServiceEnv({ composeText: otherService, manifest }), 'UNLISTED_SERVICE').map((v) => v.service), ['platform-other']);
  const foreignFile = 'services:\n  platform-control-plane:\n    env_file: [/opt/kx/env/provider.env]\n';
  assert.deepEqual(codes(checkPerServiceEnv({ composeText: foreignFile, manifest }), 'FOREIGN_ENV_FILE').map((v) => v.service), ['platform-control-plane']);
});

test('Q-1062 (H1): platform-provider reading the sites-owned sites.env is FOREIGN_ENV_FILE; its own provider-sites.env passes', () => {
  const old = baseCompose.replace('- path: /opt/kx/env/provider-sites.env', '- path: /opt/kx/env/sites.env');
  assert.notEqual(old, baseCompose, 'the shipped compose names provider-sites.env');
  const foreign = codes(checkPerServiceEnv({ composeText: old, manifest }), 'FOREIGN_ENV_FILE');
  assert.deepEqual(foreign.map((v) => [v.service, v.file]), [['platform-provider', '/opt/kx/env/sites.env']]);
  assert.deepEqual(codes(checkPerServiceEnv({ composeText: baseCompose, manifest }), 'FOREIGN_ENV_FILE'), []);
});

test('RED (Q-370): every compose service loads only env files owned by the service owner', () => {
  const r = checkPerServiceEnv({ composeText: baseCompose, manifest });
  const foreign = codes(r, 'FOREIGN_ENV_FILE');
  // The base env_file list is shared by all three environments (pilot/prod overrides add none; the TEST override adds only
  // the Q-794 platform-control-plane -> platform.env pair, owner platform, checked above): each violation here would be
  // 2 foreign env files in the AH-C2 audit's compose-set count. Q-1062 (H1 batch) split the provider read: platform-provider reads its own
  // provider-sites.env (owner provider) and platform-sites keeps sites.env (owner sites), so no shared reader is needed.
  assert.equal(
    foreign.length,
    0,
    `${foreign.length} service/env_file pairs x 3 compose sets are foreign env files (target 0):\n${formatViolations(foreign)}`,
  );
});

test('RED (Q-370): no service env file contains another service\'s secret name', () => {
  const r = checkPerServiceEnv({ composeText: baseCompose, manifest });
  const names = r.violations.filter((v) => v.code === 'FOREIGN_SECRET_NAME' || v.code === 'UNCLASSIFIED_SECRET_NAME');
  assert.deepEqual(codes(r, 'UNCLASSIFIED_SECRET_NAME'), []);
  assert.equal(
    names.length,
    0,
    `${names.length} service/secret-name pairs (each x 3 compose sets) are not owned by or allowlisted for the service (target 0):\n${formatViolations(names)}`,
  );
});

test('target state: the documented compose switch alone turns the guard green with this owner map', () => {
  // Q-533 applied exactly these two env_file switches (design section 3); the owner map stays as shipped in PR 646.
  const marketplaceBefore = '    env_file:\n      - /opt/kx/env/platform.env\n      - /opt/kx/env/marketplace-split.env\n';
  const marketplaceAfter = '    env_file:\n      - /opt/kx/env/marketplace.env\n      - /opt/kx/env/marketplace-split.env\n';
  const providerBefore = '    env_file:\n      - /opt/kx/env/platform.env\n      - path: /opt/kx/env/provider-database.env\n';
  const providerAfter = '    env_file:\n      - /opt/kx/env/provider.env\n      - path: /opt/kx/env/provider-database.env\n';
  assert.ok(baseCompose.includes(marketplaceAfter), 'platform-marketplace env_file block not found as expected');
  assert.ok(baseCompose.includes(providerAfter), 'platform-provider env_file block not found as expected');
  const r = checkPerServiceEnv({ composeText: baseCompose, manifest });
  assert.deepEqual(r.violations, [], formatViolations(r.violations));
  // Negative control: why the switch matters. Putting the two platform.env blocks back in memory reproduces the Q-370 red state.
  const before = baseCompose.replace(marketplaceAfter, marketplaceBefore).replace(providerAfter, providerBefore);
  const red = checkPerServiceEnv({ composeText: before, manifest });
  assert.equal(codes(red, 'FOREIGN_ENV_FILE').length, 2);
  // Q-861 temporary: 10 (was 13) because PSP_FAKE_WEBHOOK_SECRET, RX_VERIFY_HMAC_SECRET and WHATSAPP_WEBHOOK_SECRET are now allowlisted for provider.
  assert.equal(red.violations.filter((v) => v.code === 'FOREIGN_SECRET_NAME').length, 10);
});
