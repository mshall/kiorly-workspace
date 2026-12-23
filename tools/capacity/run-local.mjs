#!/usr/bin/env node
// Starts a disposable Postgres in Docker on a private localhost-only port,
// seeds synthetic providers (100 / 1,000 / 10,000), prints p50/p95 and rows,
// then removes the container. Or: --url postgres://...@localhost:PORT/capacity_x
// to use your own LOCAL database (e.g. an SSM/SSH tunnel to a replica, see README).
import { spawnSync } from 'node:child_process';
import net from 'node:net';
import os from 'node:os';
import { assertLocalDatabaseUrl } from './guard.mjs';
import { runSizes } from './harness.mjs';

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : dflt; };
const sizes = opt('sizes', '100,1000,10000').split(',').map(Number);
const iterations = Number(opt('iterations', '200'));
const noIndexes = args.includes('--no-indexes');
const IMAGE = 'postgres:16-alpine';
const PASSWORD = 'capacity-' + Math.random().toString(36).slice(2);

const sh = (cmd, a) => spawnSync(cmd, a, { encoding: 'utf8' });
const freePort = () => new Promise((res, rej) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); s.on('error', rej); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const { default: pg } = await import('pg');
  const connect = async (c) => { const cl = new pg.Client(c); await cl.connect(); return cl; };
  let container = null;
  let url = opt('url', process.env.CAPACITY_DATABASE_URL);
  const teardown = () => { if (container) { sh('docker', ['rm', '-f', '-v', container]); container = null; } };
  process.on('SIGINT', () => { teardown(); process.exit(130); });
  process.on('SIGTERM', () => { teardown(); process.exit(143); });
  try {
    if (!url) {
      const port = await freePort();
      container = `kiorly-capacity-pg-${process.pid}`;
      const r = sh('docker', ['run', '-d', '--rm', '--name', container, '-p', `127.0.0.1:${port}:5432`, '-e', `POSTGRES_PASSWORD=${PASSWORD}`, '-e', 'POSTGRES_DB=capacity_harness', IMAGE]);
      if (r.status !== 0) throw new Error('docker run failed: ' + r.stderr);
      url = `postgres://postgres:${PASSWORD}@127.0.0.1:${port}/capacity_harness`;
      for (let i = 0; i < 60; i++) { if (sh('docker', ['exec', container, 'pg_isready', '-U', 'postgres', '-d', 'capacity_harness']).status === 0) { await sleep(1500); break; } await sleep(1000); }
    }
    assertLocalDatabaseUrl(url);
    const info = JSON.parse(sh('docker', ['info', '--format', '{{json .}}']).stdout || '{}');
    const results = await runSizes(connect, url, sizes, { iterations, indexes: !noIndexes });
    console.log(`\nLOCAL synthetic run (NOT TEST, NOT AWS). ${new Date().toISOString()}`);
    console.log(`machine: ${os.cpus()[0].model} x${os.cpus().length}, ${(os.totalmem() / 2 ** 30).toFixed(0)} GiB RAM, ${os.platform()} ${os.release()}, node ${process.version}, docker ${info.ServerVersion ?? '?'} (${info.OperatingSystem ?? '?'}), image ${IMAGE}, indexes=${!noIndexes}, iterations=${iterations}`);
    for (const r of results) {
      console.log(`\n== ${r.size} providers, ${r.slots} slots`);
      console.table(r.measurements.map((m) => ({ query: m.query, 'p50 ms': +m.p50.toFixed(2), 'p95 ms': +m.p95.toFixed(2), 'max ms': +m.max.toFixed(2), 'rows (median)': m.rowsMedian })));
    }
    if (opt('json')) (await import('node:fs')).writeFileSync(opt('json'), JSON.stringify(results, null, 2));
  } finally {
    teardown();
  }
}
main().catch((e) => { console.error(e.message); process.exit(1); });
