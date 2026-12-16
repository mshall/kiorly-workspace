// CloudFront Function (cloudfront-js-2.0), viewer-request. Single source: rendered by main.tf (placeholders below) and loaded by alias-redirect.test.mjs.
// Never trusts the Host header for a destination: it is only a key into a fixed table. No cookies, no query forwarding, GET and HEAD only.
var ALIASES = __ALIAS_TABLE__;
var CANONICAL_ORIGIN = '__CANONICAL_ORIGIN__';
var DEEP_LINK = /^\/control-center(\/[a-z0-9][a-z0-9-]{0,63}){0,6}\/?$/;

function plain(status, description, extra) {
  var headers = { 'cache-control': { value: 'no-store' }, 'x-robots-tag': { value: 'noindex, nofollow' } };
  for (var k in extra) { headers[k] = { value: extra[k] }; }
  return { statusCode: status, statusDescription: description, headers: headers };
}

function handler(event) {
  var r = event.request;
  if (r.method !== 'GET' && r.method !== 'HEAD') { return plain(405, 'Method Not Allowed', { allow: 'GET, HEAD' }); }
  var host = (r.headers.host && r.headers.host.value ? r.headers.host.value : '').toLowerCase().replace(/:443$/, '');
  if (!Object.prototype.hasOwnProperty.call(ALIASES, host)) { return plain(421, 'Misdirected Request', {}); }
  var target = ALIASES[host];
  if (r.uri !== '/' && DEEP_LINK.test(r.uri)) { target = CANONICAL_ORIGIN + r.uri; }
  return plain(302, 'Found', { location: target });
}
