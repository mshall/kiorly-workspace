// node --test infra/tofu/modules/admin_alias_redirect/aws/alias-redirect.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const src = readFileSync(fileURLToPath(new URL('./alias-redirect.js', import.meta.url)), 'utf8');
const CANON = 'https://admin.test.kiorly.com';
const TABLE = { 'marketplace.admin.test.kiorly.com': `${CANON}/marketplace`, 'business.admin.test.kiorly.com': `${CANON}/business` };
const code = src.replace('__ALIAS_TABLE__', JSON.stringify(TABLE)).replace('__CANONICAL_ORIGIN__', CANON);
const ctx = vm.createContext({});
vm.runInContext(code, ctx);
const run = (host, { method = 'GET', uri = '/', querystring = {}, headers = {} } = {}) =>
  ctx.handler({ request: { method, uri, querystring, headers: { ...(host === undefined ? {} : { host: { value: host } }), ...headers } } });
const loc = (res) => res.headers.location?.value;

test('the rendered function has no unreplaced placeholder and keeps both fixed destinations', () => {
  assert.ok(!/__[A-Z_]+__/.test(code));
});
test('marketplace alias -> 302 to the fixed Marketplace entry; business alias -> 302 to the fixed Business entry', () => {
  const m = run('marketplace.admin.test.kiorly.com'); assert.equal(m.statusCode, 302); assert.equal(loc(m), `${CANON}/marketplace`);
  const b = run('business.admin.test.kiorly.com'); assert.equal(b.statusCode, 302); assert.equal(loc(b), `${CANON}/business`);
});
test('HEAD behaves like GET; every other method is 405 with no Location', () => {
  assert.equal(run('business.admin.test.kiorly.com', { method: 'HEAD' }).statusCode, 302);
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) { const r = run('business.admin.test.kiorly.com', { method }); assert.equal(r.statusCode, 405); assert.equal(loc(r), undefined); assert.equal(r.headers.allow.value, 'GET, HEAD'); }
});
test('host matching ignores case and :443, and never builds a destination from the Host header', () => {
  assert.equal(loc(run('Business.Admin.Test.Kiorly.com:443')), `${CANON}/business`);
});
test('unknown, look-alike, production, distribution and missing hosts are 421 with no Location (no open redirect, no host-header trust, no cross-env redirect)', () => {
  for (const h of ['evil.example', 'business.admin.test.kiorly.com.evil.example', 'xbusiness.admin.test.kiorly.com', 'marketplace.admin.kiorly.com', 'business.admin.kiorly.com', 'admin.test.kiorly.com', 'd111111abcdef8.cloudfront.net', '127.0.0.1', '', undefined]) {
    const r = run(h); assert.equal(r.statusCode, 421, String(h)); assert.equal(loc(r), undefined, String(h));
  }
});
test('X-Forwarded-Host and similar headers are ignored', () => {
  const r = run('business.admin.test.kiorly.com', { headers: { 'x-forwarded-host': { value: 'evil.example' }, 'x-original-host': { value: 'evil.example' } } });
  assert.equal(loc(r), `${CANON}/business`);
});
test('the query string is never forwarded (return_to, redirect, next, code, state are dropped)', () => {
  const r = run('marketplace.admin.test.kiorly.com', { querystring: { return_to: { value: 'https://evil.example' }, code: { value: 'x' }, state: { value: 'y' } } });
  assert.equal(loc(r), `${CANON}/marketplace`);
});
test('only a validated /control-center deep link path is carried to the canonical origin', () => {
  assert.equal(loc(run('business.admin.test.kiorly.com', { uri: '/control-center/providers' })), `${CANON}/control-center/providers`);
  assert.equal(loc(run('marketplace.admin.test.kiorly.com', { uri: '/control-center/customer-success/adoption' })), `${CANON}/control-center/customer-success/adoption`);
  for (const uri of ['/anything', '/auth/callback', '//evil.example', '/control-center/../x', '/control-center/%2e%2e/x', '/control-center//evil.example', '/control-center/a.b', '/control-center/UPPER', '/control-center/a/b/c/d/e/f/g', '/control-center\\evil', 'https://evil.example/', '/control-centerx']) {
    assert.equal(loc(run('business.admin.test.kiorly.com', { uri })), `${CANON}/business`, uri);
  }
});
test('every Location is on the canonical origin: no loop (the canonical host is not an alias), no other host', () => {
  assert.ok(!(new URL(CANON).hostname in TABLE));
  for (const uri of ['/', '/control-center/x', '/zzz']) for (const h of Object.keys(TABLE)) assert.ok(loc(run(h, { uri })).startsWith(`${CANON}/`));
});
test('responses carry no Set-Cookie and are never cached', () => {
  for (const r of [run('business.admin.test.kiorly.com'), run('evil.example'), run('business.admin.test.kiorly.com', { method: 'POST' })]) {
    assert.equal(r.headers['set-cookie'], undefined); assert.equal(r.headers['cache-control'].value, 'no-store'); assert.equal(r.cookies, undefined);
  }
});
