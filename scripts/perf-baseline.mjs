#!/usr/bin/env node
// V20.1 s11 performance baseline (read-only GET samples on TEST). Usage: node scripts/perf-baseline.mjs [samples=20]
// Latency = client wall time around fetch (DNS+TLS included). Prints p50/p95/p99 per endpoint. Not a load test.
const N = Number(process.argv[2] ?? 20);
const ROUTES = [
  ['health', 'https://api.test.kiorly.com/api/v1/health/ready'],
  ['availability', 'https://api.test.kiorly.com/api/v1/availability/decision?market=EG'],
  ['flags', 'https://test.kiorly.com/api/v1/flags/effective?market=EG'],
  ['build-id', 'https://admin.test.kiorly.com/build-id.json'],
];
const pct = (a, p) => a.length ? a[Math.max(0, Math.min(a.length - 1, Math.ceil(a.length * p) - 1))] : 0;
for (const [name, url] of ROUTES) {
  const ts = []; let ok = 0;
  for (let i = 0; i < N; i++) { const t = performance.now(); try { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); await r.text(); if (r.ok) ok++; } catch {} ts.push(performance.now() - t); }
  ts.sort((a, b) => a - b);
  console.log(`${name}\tok=${ok}/${N}\tp50=${pct(ts, .5).toFixed(0)}ms\tp95=${pct(ts, .95).toFixed(0)}ms\tp99=${pct(ts, .99).toFixed(0)}ms\tmin=${ts[0].toFixed(0)}ms`);
}
