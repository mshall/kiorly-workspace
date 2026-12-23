import { assertLocalDatabaseUrl } from './guard.mjs';
import { generateProviders, generateSlots, slice, mulberry32 } from './generate.mjs';
import { QUERIES } from './queries.mjs';
import { summarize } from './stats.mjs';

const BATCH = 20000;

async function loadColumns(client, table, cols, types) {
  const names = Object.keys(cols);
  const total = cols[names[0]].length;
  for (let from = 0; from < total; from += BATCH) {
    const part = slice(cols, from, from + BATCH);
    const unn = names.map((n, i) => `$${i + 1}::${types[n]}[]`).join(', ');
    await client.query(`INSERT INTO capacity_synth.${table} (${names.map((n) => n).join(',')}) SELECT * FROM unnest(${unn})`, names.map((n) => part[n]));
  }
}

export async function seed(client, providerCount, { indexes = true } = {}) {
  await client.query('DROP SCHEMA IF EXISTS capacity_synth CASCADE; CREATE SCHEMA capacity_synth');
  await client.query(`CREATE TABLE capacity_synth.providers (id int PRIMARY KEY, name text NOT NULL, specialty text NOT NULL, city text NOT NULL, rating numeric(2,1) NOT NULL, accepts_new boolean NOT NULL, created_at_s bigint NOT NULL)`);
  await client.query(`CREATE TABLE capacity_synth.slots_stage (provider_id int, starts_at_s bigint, is_booked boolean)`);
  await loadColumns(client, 'providers', generateProviders(providerCount), { id: 'int', name: 'text', specialty: 'text', city: 'text', rating: 'numeric', accepts_new: 'boolean', created_at_s: 'bigint' });
  await loadColumns(client, 'slots_stage', generateSlots(providerCount), { provider_id: 'int', starts_at_s: 'bigint', is_booked: 'boolean' });
  await client.query(`CREATE TABLE capacity_synth.slots AS SELECT provider_id, to_timestamp(starts_at_s) AS starts_at, is_booked FROM capacity_synth.slots_stage; DROP TABLE capacity_synth.slots_stage`);
  if (indexes) {
    await client.query(`CREATE INDEX ON capacity_synth.providers (specialty, city, rating DESC) WHERE accepts_new;
      CREATE INDEX ON capacity_synth.providers (city, specialty);
      CREATE INDEX ON capacity_synth.providers (name text_pattern_ops);
      CREATE INDEX ON capacity_synth.slots (provider_id, starts_at) WHERE NOT is_booked`);
  }
  await client.query('ANALYZE capacity_synth.providers; ANALYZE capacity_synth.slots');
  const slots = (await client.query('SELECT count(*)::int c FROM capacity_synth.slots')).rows[0].c;
  return { providers: providerCount, slots };
}

export async function measure(client, providerCount, { iterations = 200, warmup = 20, seed = 7 } = {}) {
  const rnd = mulberry32(seed);
  const out = [];
  for (const q of QUERIES) {
    const samples = [];
    const rowCounts = [];
    for (let i = 0; i < warmup + iterations; i++) {
      const params = q.params(rnd, providerCount);
      const t0 = process.hrtime.bigint();
      const res = await client.query(q.sql, params);
      const ms = Number(process.hrtime.bigint() - t0) / 1e6;
      if (i >= warmup) {
        samples.push(ms);
        rowCounts.push(res.rowCount);
      }
    }
    rowCounts.sort((a, b) => a - b);
    out.push({ query: q.name, ...summarize(samples), rowsMedian: rowCounts[Math.floor(rowCounts.length / 2)] });
  }
  return out;
}

export async function runSizes(connect, url, sizes, opts = {}) {
  const conn = assertLocalDatabaseUrl(url); // guard before any connection
  const client = await connect(conn);
  const results = [];
  try {
    for (const size of sizes) {
      const loaded = await seed(client, size, opts);
      results.push({ size, ...loaded, measurements: await measure(client, size, opts) });
    }
  } finally {
    await client.end();
  }
  return results;
}
