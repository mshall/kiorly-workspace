#!/usr/bin/env node
// CLI. Sweep:  node tools/ci-capacity-sim/run.mjs [--agents 1,2,4,8,12,16,20] [--every 15,30,60] [--hours 8] [--seeds 8] [--json out.json]
//      Studies: node tools/ci-capacity-sim/run.mjs --study policy|sensitivity [--seeds 8]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { replicate } from './sim.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const profiles = JSON.parse(readFileSync(join(here, 'profiles.json'), 'utf8'));
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const agents = arg('agents', '1,2,4,8,12,16,20').split(',').map(Number);
const everys = arg('every', '30').split(',').map(Number);
const hours = Number(arg('hours', '8')); const seeds = Number(arg('seeds', '8'));
const study = arg('study', null);

export const SCENARIOS = {
  current: { opt: false },
  optimised: { opt: true, draftShare: 0.4 },
};
const head = '| case | agents | queue wait P50/P95 (s) | readiness P50/P95 (min) | in flight (util) | time at cap | PRs/h | runner-min per PR | held P50/P95 (min) | drain (min) |\n|---|---:|---|---|---|---:|---:|---:|---|---:|';
const row = (name, r) => `| ${name} | ${r.agents} | ${r.queueWaitSec.p50} / ${r.queueWaitSec.p95} | ${r.readinessMin.p50} / ${r.readinessMin.p95} | ${r.meanRunning} (${r.utilPct}%) | ${r.atCapPct}% | ${r.prsPerHour} | ${r.runnerMinPerPr} | ${r.holdMin ? `${r.holdMin.p50} / ${r.holdMin.p95}` : '-'} | ${r.drainMin} |`;

const out = [];
const go = (name, p) => { const r = replicate(profiles, { hours, ...p }, seeds); out.push({ name, ...r }); return row(name, r); };

if (!study) {
  const lines = [];
  for (const x of everys) for (const closed of [false, true]) {
    lines.push(`\n### push every ${x} min, ${closed ? 'closed loop (think time)' : 'open loop (stress)'}\n${head}`);
    for (const [name, sc] of Object.entries(SCENARIOS)) for (const n of agents) lines.push(go(`${name} X${x}${closed ? ' closed' : ''}`, { agents: n, everyMin: x, closed, ...sc }));
  }
  console.log(lines.join('\n'));
} else if (study === 'policy') {
  const lines = [];
  for (const n of [12, 20]) {
    lines.push(`\n### policies, ${n} agents, closed loop think 30 min, optimised pipelines\n${head}`);
    const base = { agents: n, everyMin: 30, closed: true, opt: true, draftShare: 0.4 };
    lines.push(go('no policy', base));
    for (const m of [4, 6, 8, 10]) for (const pri of ['fifo', 'cheapest']) lines.push(go(`max ${m} PR runs, ${pri}`, { ...base, maxPrInFlight: m, priority: pri }));
    lines.push(go('per-repo max 2, cheapest', { ...base, maxPerRepo: 2, priority: 'cheapest' }));
    lines.push(go('per-repo max 1, cheapest', { ...base, maxPerRepo: 1, priority: 'cheapest' }));
    lines.push(go('max 6 + per-repo 2, cheapest', { ...base, maxPrInFlight: 6, maxPerRepo: 2, priority: 'cheapest' }));
    lines.push(go('marketplace cap 1, cheapest', { ...base, repoCaps: { marketplace: 1 }, priority: 'cheapest' }));
    lines.push(go('marketplace cap 2, cheapest', { ...base, repoCaps: { marketplace: 2 }, priority: 'cheapest' }));
    lines.push(go('max 8 + marketplace cap 1, cheapest', { ...base, maxPrInFlight: 8, repoCaps: { marketplace: 1 }, priority: 'cheapest' }));
    lines.push(go('current pipelines, marketplace cap 1', { agents: n, everyMin: 30, closed: true, opt: false, repoCaps: { marketplace: 1 }, priority: 'cheapest' }));
    lines.push(go('current pipelines, marketplace cap 2', { agents: n, everyMin: 30, closed: true, opt: false, repoCaps: { marketplace: 2 }, priority: 'cheapest' }));
    lines.push(go('current pipelines, max 6 + marketplace cap 2', { agents: n, everyMin: 30, closed: true, opt: false, maxPrInFlight: 6, repoCaps: { marketplace: 2 }, priority: 'cheapest' }));
    lines.push(go('optimised, max 10 + marketplace cap 2', { ...base, maxPrInFlight: 10, repoCaps: { marketplace: 2 }, priority: 'cheapest' }));
    lines.push(go('current pipelines, max 6 cheapest', { agents: n, everyMin: 30, closed: true, opt: false, maxPrInFlight: 6, priority: 'cheapest' }));
    lines.push(go('current pipelines, no policy', { agents: n, everyMin: 30, closed: true, opt: false }));
  }
  console.log(lines.join('\n'));
} else if (study === 'sensitivity') {
  const lines = [`\n### sensitivity, 12 agents, closed loop think 30 min\n${head}`];
  const b = { agents: 12, everyMin: 30, closed: true };
  lines.push(go('current', { ...b, opt: false }));
  lines.push(go('current, no cancel-superseded', { ...b, opt: false, cancelPr: false }));
  lines.push(go('current, marketplace share x2', { ...b, opt: false, mixScale: { marketplace: 2 } }));
  lines.push(go('current, marketplace share x0.5', { ...b, opt: false, mixScale: { marketplace: 0.5 } }));
  lines.push(go('optimised, draft 0%', { ...b, opt: true, draftShare: 0 }));
  lines.push(go('optimised, draft 20%', { ...b, opt: true, draftShare: 0.2 }));
  lines.push(go('optimised, draft 40%', { ...b, opt: true, draftShare: 0.4 }));
  lines.push(go('optimised, draft 60%', { ...b, opt: true, draftShare: 0.6 }));
  lines.push(go('optimised, marketplace shards 16', { ...b, opt: true, draftShare: 0.4, shardRescale: { repo: 'marketplace', n: 16 } }));
  lines.push(go('optimised, marketplace shards 12', { ...b, opt: true, draftShare: 0.4, shardRescale: { repo: 'marketplace', n: 12 } }));
  lines.push(go('scan burst 8 jobs at once (2h)', { ...b, opt: true, draftShare: 0.4, burst: { atMin: 120, stagger: false } }));
  lines.push(go('scan burst staggered over 40 min', { ...b, opt: true, draftShare: 0.4, burst: { atMin: 120, stagger: true, spreadMin: 40 } }));
  lines.push(go('optimised, no burst', { ...b, opt: true, draftShare: 0.4 }));
  console.log(lines.join('\n'));
}
const jp = arg('json'); if (jp) writeFileSync(jp, JSON.stringify(out, null, 1));
