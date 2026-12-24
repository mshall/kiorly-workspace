#!/usr/bin/env node
// Run-evidence summariser (AH-V14). Input: `gh run list -b main --json workflowName,conclusion,event,createdAt,startedAt,updatedAt,headSha,status`
// and `gh run list -e pull_request --json ...,headBranch`. Output: the summary check.mjs consumes (CB-05, CB-17, CB-21..23) plus
// the drift-report columns: last 10 main conclusions, median wall, queue, cancelled rate. Pure functions; times in minutes.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const min = (a, b) => (Date.parse(b) - Date.parse(a)) / 60000;
const median = (xs) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return +(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2).toFixed(1); };
const done = (r) => r.status === 'completed';

// primary workflow = the one that runs on both main and PRs most often (ties: more runs); `preferred` (budget file name) wins when present.
export function primaryWorkflow(main, pr, preferred) {
  const cnt = (rs) => rs.reduce((m, r) => m.set(r.workflowName, (m.get(r.workflowName) ?? 0) + 1), new Map());
  const a = cnt(main); const b = cnt(pr);
  if (preferred && (a.has(preferred) || b.has(preferred))) return preferred;
  const names = [...new Set([...a.keys(), ...b.keys()])];
  names.sort((x, y) => ((b.get(y) ?? 0) > 0 && (a.get(y) ?? 0) > 0) - ((b.get(x) ?? 0) > 0 && (a.get(x) ?? 0) > 0) || ((a.get(y) ?? 0) + (b.get(y) ?? 0)) - ((a.get(x) ?? 0) + (b.get(x) ?? 0)));
  return names[0] ?? null;
}

export function summarize(main, pr, { preferred } = {}) {
  const wf = primaryWorkflow(main, pr, preferred);
  if (!wf) return { primaryWorkflow: null, main: null, pr: null };
  const m = main.filter((r) => r.workflowName === wf && done(r) && r.event === 'push').slice(0, 10);
  const real = m.filter((r) => r.conclusion !== 'cancelled' && r.conclusion !== 'skipped');
  const p = pr.filter((r) => r.workflowName === wf && done(r));
  const pReal = p.filter((r) => r.conclusion !== 'cancelled');
  const wall = (rs) => rs.map((r) => min(r.startedAt ?? r.createdAt, r.updatedAt)).filter((x) => x >= 0);
  const queue = (rs) => rs.map((r) => min(r.createdAt, r.startedAt ?? r.createdAt)).filter((x) => x >= 0);
  // overlap: a completed, non-cancelled run whose branch had a newer run created before this run finished
  let overlap = 0;
  for (const r of pReal) {
    const newer = p.find((o) => o !== r && o.headBranch === r.headBranch && o.headSha !== r.headSha && Date.parse(o.createdAt) > Date.parse(r.createdAt) && Date.parse(o.createdAt) < Date.parse(r.updatedAt));
    if (newer) overlap++;
  }
  const shaEvents = new Map();
  for (const r of [...main, ...pr].filter((x) => x.workflowName === wf)) { const s = shaEvents.get(r.headSha) ?? new Set(); s.add(r.event); shaEvents.set(r.headSha, s); }
  const shas = [...shaEvents.values()];
  return {
    primaryWorkflow: wf,
    main: { n: m.length, completed: real.length, success: real.filter((r) => r.conclusion === 'success').length, failure: real.filter((r) => r.conclusion === 'failure').length,
      cancelled: m.length - real.length, latestConclusion: real[0]?.conclusion ?? null, conclusions: m.map((r) => r.conclusion), medianWallMin: median(wall(real)), medianQueueMin: median(queue(real)) },
    pr: { n: p.length, cancelled: p.length - pReal.length, cancelledRate: p.length ? +((p.length - pReal.length) / p.length).toFixed(2) : null, medianQueueMin: median(queue(p)) },
    prMedianWallMin: median(wall(pReal)),
    overlapNotCancelledRate: pReal.length ? +(overlap / pReal.length).toFixed(2) : null,
    duplicateShaRate: shas.length ? +(shas.filter((s) => s.has('push') && s.has('pull_request')).length / shas.length).toFixed(2) : null,
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [mainF, prF, pref] = process.argv.slice(2);
  if (!mainF || !prF) { console.error('usage: evidence.mjs main.json pr.json [preferred-workflow-name]'); process.exit(2); }
  console.log(JSON.stringify(summarize(JSON.parse(fs.readFileSync(mainF, 'utf8')), JSON.parse(fs.readFileSync(prF, 'utf8')), { preferred: pref }), null, 1));
}
