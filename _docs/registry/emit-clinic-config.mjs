#!/usr/bin/env node
// Generates the Clinic CDK wiring file (clinics-management infra/config/<name>.json) from the URL registry. No secrets: secrets are
// references (Secrets Manager name + JSON key). Usage:
//   node _docs/registry/emit-clinic-config.mjs --env test --out ../clinics-management/infra/config/kx-test.json
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const env = arg('env', 'test'); const out = arg('out');
const run = (...a) => execFileSync('node', [path.join(here, 'validate-registry.mjs'), ...a], { encoding: 'utf8' });

// Env variable NAMES are KIORLY_* (the Clinic reads those; env-alias mirrors legacy KIOREX_* names). Secret KEY names inside Secrets Manager
// keep their stored spelling (KIOREX_*): renaming them needs a dual-key migration, never a rename in place.
const toKiorly = (n) => n.replace(/^KIOREX_/, 'KIORLY_');
const vars = {};
for (const line of run('--emit', 'env', '--env', env).split('\n')) {
  const [svc, kv] = line.split('\t'); if (svc !== 'kiorly.clinics' || !kv) continue;
  const i = kv.indexOf('='); vars[toKiorly(kv.slice(0, i))] = kv.slice(i + 1);
}
const cors = run('--emit', 'cors', '--env', env).split('\n').find((l) => l.startsWith('kiorly.api: CORS_ORIGINS='));
if (!cors) throw new Error('registry has no kiorly.api CORS list');
vars.CORS_ALLOWED_ORIGINS = cors.slice('kiorly.api: CORS_ORIGINS='.length).trim();
vars.KIORLY_OIDC_CLIENT_ID = 'kiorly-clinic';

const secretName = `/kx/${env}/clinic`;
const ref = (key) => ({ secretName, key });
// Hosts the registry still points at the planned name because the kiorly host has no DNS record yet (checked read-only 18 Dec 2026).
// Remove an entry as soon as the host resolves and the registry value moves to it.
const UNRESOLVED = { test: { KIORLY_WIDGET_BASE_URL: 'book.test.kiorly.com has no DNS record and no CDN distribution yet (needs a tofu apply by the founder, then a platform WIDGET_HOST release); value is still the planned legacy host' } }[env] ?? {};
const cfg = {
  _generated: `node _docs/registry/emit-clinic-config.mjs --env ${env} (do not edit by hand; no secret values, references only)`,
  environment: `kx-${env}`,
  ...(Object.keys(UNRESOLVED).length ? { _unresolved_hosts: UNRESOLVED } : {}),
  env: Object.fromEntries(Object.entries(vars).sort(([a], [b]) => a.localeCompare(b))),
  secrets: {
    KIORLY_OIDC_CLIENT_SECRET: ref('KIOREX_OIDC_CLIENT_SECRET'),
    KIORLY_OUTBOX_WEBHOOK_SECRET: ref('KIOREX_OUTBOX_WEBHOOK_SECRET'),
    KIORLY_MARKETPLACE_CLIENT_KEY: ref('KIOREX_MARKETPLACE_CLIENT_KEY'),
    KIORLY_MARKETPLACE_CLIENT_SECRET: ref('KIOREX_MARKETPLACE_CLIENT_SECRET'),
    PATIENT_REG_LINK_KEYS: ref('PATIENT_REG_LINK_KEYS'),
  },
};
const text = JSON.stringify(cfg, null, 2) + '\n';
if (out) { writeFileSync(out, text); console.log(`wrote ${out}`); } else process.stdout.write(text);
