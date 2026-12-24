#!/usr/bin/env node
// Post-cutover kx-test smoke suite (workspace CLI, read-only: no writes, no flags changed, synthetic/public endpoints only).
// Checks: build ids of every host that publishes one, health/ready, flags effective has no legacy keys, public site routes,
// provider onboarding read over the public API, and a simulated payment intent on the mock PSP (UNVERIFIED until a synthetic flow exists).
// Usage: node scripts/kx-test-smoke.mjs [--json] [--out smoke.json] [--release-env <applied release.env>]
// S0 (W189): with --release-env pointing at the APPLIED release.env, a recorded Marketplace hold (KX_MARKETPLACE_SCALE=0) turns the Marketplace-served rows into EXPECTED_DOWN
// (they must NOT answer 200: a 200 is a FAIL, the hold is not in effect). Without the flag or without the key nothing is remapped and every failure stays a FAIL.
// Exit 1 on any FAIL. UNVERIFIED / SKIP are reported with the missing prerequisite and do not fail.
import { writeFileSync } from 'node:fs';

export const HOSTS = [
  { name: 'admin', base: 'https://admin.test.kiorly.com', health: '/api/v1/health/ready', buildId: '/build-id.json' },
  { name: 'clinics', base: 'https://clinics.test.kiorly.com', health: '/api/v1/health/ready', buildId: '/build-id.json' },
  { name: 'pharmacies', base: 'https://pharmacies.test.kiorly.com', health: '/api/v1/health/ready', buildId: '/build-id.json' },
  { name: 'labs', base: 'https://labs.test.kiorly.com', health: '/api/v1/health/ready', buildId: '/build-id.json' },
  { name: 'app', base: 'https://app.test.kiorly.com', health: '/api/v1/health/ready', buildId: null },
  { name: 'api', base: 'https://api.test.kiorly.com', health: '/api/v1/health/ready', buildId: null },
  { name: 'book', base: 'https://book.test.kiorly.com', health: '/api/v1/health/ready', buildId: null },
  { name: 'dental', base: 'https://dental.test.kiorly.com', health: '/healthz', buildId: null },
  { name: 'radiology', base: 'https://radiology.test.kiorly.com', health: '/healthz', buildId: null },
  { name: 'passport', base: 'https://passport.test.kiorly.com', health: '/.well-known/openid-configuration', buildId: null },
];
export const SITE_ROUTES = ['https://test.kiorly.com/', 'https://app.test.kiorly.com/', 'https://clinics.test.kiorly.com/', 'https://business.test.kiorly.com/'];
export const FLAGS_URL = 'https://test.kiorly.com/api/v1/flags/effective?market=EG';
export const ONBOARDING_CANDIDATES = [
  'https://api.test.kiorly.com/api/v1/provider-onboarding/status',
  'https://api.test.kiorly.com/api/v1/provider-onboarding',
  'https://api.test.kiorly.com/api/v1/provider-onboarding/applications',
  'https://api.test.kiorly.com/api/v1/onboarding',
];
const TIMEOUT_MS = 20000;

/** Flag keys that still carry the retired brand word (legacy alias rows included). */
export function legacyFlagKeys(flags) {
  return Object.keys(flags ?? {}).filter((k) => /kiorex/i.test(k));
}

export function summarize(rows) {
  const s = { PASS: 0, FAIL: 0, UNVERIFIED: 0, SKIP: 0 };
  for (const r of rows) s[r.status] = (s[r.status] ?? 0) + 1;
  return s;
}

/** Hosts served by the Marketplace service (platform-api): the ones that must be down while the S0 hold is recorded. */
export const MARKETPLACE_HOSTS = ['admin', 'app', 'api', 'book'];

/** True only when the applied release.env records the hold (a line exactly KX_MARKETPLACE_SCALE=0). */
export function holdRecorded(releaseEnvText) { return /^KX_MARKETPLACE_SCALE=0\s*$/m.test(String(releaseEnvText ?? '')); }

/**
 * S0 remap (pure). Only Marketplace-served rows change: FAIL -> EXPECTED_DOWN (the hold works), PASS -> FAIL (the Marketplace answers while held).
 * 'flags effective' is Marketplace control plane: FAIL -> EXPECTED_DOWN, PASS -> UNVERIFIED (answered by something else or the hold is not in effect). All other rows are untouched.
 */
export function applyMarketplaceHold(rows) {
  const mp = (r) => (r.check === 'health/ready' || r.check === 'build-id') && MARKETPLACE_HOSTS.includes(r.target);
  return rows.map((r) => {
    if (mp(r)) {
      if (r.status === 'FAIL') return { ...r, status: 'EXPECTED_DOWN', detail: `${r.detail}; Marketplace held (S0), expected not to answer` };
      if (r.status === 'PASS') return { ...r, status: 'FAIL', detail: `${r.detail}; answers while the Marketplace is held (S0): the hold is not in effect or this host is not Marketplace-served` };
    }
    if (r.check === 'flags effective') {
      if (r.status === 'FAIL') return { ...r, status: 'EXPECTED_DOWN', detail: `${r.detail}; Marketplace held (S0)` };
      if (r.status === 'PASS') return { ...r, status: 'UNVERIFIED', detail: `${r.detail}; answered while the Marketplace is held (S0): confirm which service serves it` };
    }
    return r;
  });
}

export function hasFailures(rows) { return rows.some((r) => r.status === 'FAIL'); }

async function get(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), redirect: 'follow', headers: { accept: 'application/json,text/html;q=0.9,*/*;q=0.8' } });
    const text = await res.text();
    return { status: res.status, text };
  } catch (e) {
    return { status: 0, text: '', error: String(e?.message ?? e) };
  }
}

function row(check, target, status, detail) { return { check, target, status, detail }; }

async function checkBuildIds(rows) {
  const ids = new Map();
  for (const h of HOSTS.filter((x) => x.buildId)) {
    const url = h.base + h.buildId;
    const r = await get(url);
    let id = null;
    try { id = JSON.parse(r.text).buildId ?? null; } catch {}
    if (r.status === 200 && id) { ids.set(h.name, id); rows.push(row('build-id', h.name, 'PASS', id)); }
    else rows.push(row('build-id', h.name, 'FAIL', `HTTP ${r.status}${r.error ? ' ' + r.error : ''}`));
  }
  const distinct = [...new Set(ids.values())];
  // each product host publishes its own repository build — different ids are expected, only the report matters
  if (ids.size) rows.push(row('build-id reported', `${ids.size} hosts`, 'PASS', `${distinct.length} distinct product builds`));
}

async function checkHealth(rows) {
  for (const h of HOSTS) {
    const r = await get(h.base + h.health);
    rows.push(row('health/ready', h.name, r.status === 200 ? 'PASS' : 'FAIL', `HTTP ${r.status} ${h.health}`));
  }
}

async function checkFlags(rows) {
  const r = await get(FLAGS_URL);
  if (r.status !== 200) { rows.push(row('flags effective', 'test.kiorly.com', 'FAIL', `HTTP ${r.status}`)); return; }
  let j; try { j = JSON.parse(r.text); } catch { rows.push(row('flags effective', 'test.kiorly.com', 'FAIL', 'not JSON')); return; }
  const flags = j.flags ?? {};
  const legacy = legacyFlagKeys(flags);
  rows.push(row('flags effective', 'no legacy keys', legacy.length === 0 ? 'PASS' : 'FAIL', legacy.length ? `${legacy.length} legacy keys: ${legacy.slice(0, 5).join(', ')}` : `${Object.keys(flags).length} keys, version ${j.version ?? '?'}`));
}

async function checkSites(rows) {
  for (const u of SITE_ROUTES) {
    const r = await get(u);
    rows.push(row('public site route', new URL(u).host, r.status > 0 && r.status < 400 ? 'PASS' : 'FAIL', `HTTP ${r.status}`));
  }
}

async function checkOnboarding(rows) {
  for (const u of ONBOARDING_CANDIDATES) {
    const r = await get(u);
    if (r.status === 200) { rows.push(row('provider onboarding read', new URL(u).pathname, 'PASS', 'HTTP 200')); return; }
  }
  rows.push(row('provider onboarding read', 'public API', 'UNVERIFIED', 'no public onboarding read endpoint answered 200 (candidates tried)'));
}

/** Simulated payment intent on the mock PSP with a synthetic patient: no synthetic flow is addressable from here. */
async function checkPaymentIntent(rows) {
  rows.push(row('payment intent (mock PSP)', 'synthetic patient', 'UNVERIFIED', 'missing prerequisite: no public synthetic payment-intent flow / mock-PSP test hook on TEST'));
}

export async function run() {
  const rows = [];
  await checkBuildIds(rows);
  await checkHealth(rows);
  await checkFlags(rows);
  await checkSites(rows);
  await checkOnboarding(rows);
  await checkPaymentIntent(rows);
  return rows;
}

export function printTable(rows) {
  const cols = ['check', 'target', 'status', 'detail'];
  const w = Object.fromEntries(cols.map((c) => [c, Math.max(c.length, ...rows.map((r) => String(r[c] ?? '').length))]));
  const line = (vals) => vals.map((v, i) => String(v).padEnd(w[cols[i]])).join('  ');
  console.log(line(cols));
  console.log(cols.map((c) => '-'.repeat(w[c])).join('  '));
  for (const r of rows) console.log(line(cols.map((c) => r[c] ?? '')));
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  let rows = await run();
  const re = process.argv.indexOf('--release-env');
  if (re > 0) {
    const { readFileSync } = await import('node:fs');
    const file = process.argv[re + 1];
    if (!file) { console.error('--release-env needs a file'); process.exit(2); }
    if (holdRecorded(readFileSync(file, 'utf8'))) { rows = applyMarketplaceHold(rows); console.log('S0: the applied release.env records the Marketplace hold; Marketplace-served rows are checked as EXPECTED_DOWN'); }
  }
  const summary = summarize(rows);
  if (process.argv.includes('--json')) console.log(JSON.stringify({ at: new Date().toISOString(), summary, rows }, null, 2));
  else { printTable(rows); console.log(`\n${summary.PASS} pass, ${summary.FAIL} fail, ${summary.UNVERIFIED} unverified, ${summary.SKIP} skip, ${summary.EXPECTED_DOWN ?? 0} expected down`); }
  const out = process.argv.indexOf('--out');
  if (out > 0 && process.argv[out + 1]) writeFileSync(process.argv[out + 1], JSON.stringify({ at: new Date().toISOString(), summary, rows }, null, 2) + '\n');
  process.exitCode = hasFailures(rows) ? 1 : 0;
}
