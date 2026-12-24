// Deterministic discrete-event model of the GitHub Free account-wide concurrency cap (20 jobs) shared by all
// Kiorly repos. Pure logic, no network, no dependencies. See README.md and the AH-V5 doc in the Clinic repo.
// Time unit: minutes. Same seed and parameters always give the same result.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function percentile(xs, q) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const i = (s.length - 1) * q;
  const lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
}

class Heap {
  constructor() { this.a = []; this.seq = 0; }
  get size() { return this.a.length; }
  push(t, ev) {
    const n = { t, s: this.seq++, ev }; const a = this.a; a.push(n);
    let i = a.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (this.lt(a[i], a[p])) { [a[i], a[p]] = [a[p], a[i]]; i = p; } else break; }
  }
  lt(x, y) { return x.t < y.t || (x.t === y.t && x.s < y.s); }
  pop() {
    const a = this.a; const top = a[0]; const last = a.pop();
    if (a.length) {
      a[0] = last; let i = 0;
      for (;;) {
        let l = 2 * i + 1, r = l + 1, m = i;
        if (l < a.length && this.lt(a[l], a[m])) m = l;
        if (r < a.length && this.lt(a[r], a[m])) m = r;
        if (m === i) break; [a[i], a[m]] = [a[m], a[i]]; i = m;
      }
    }
    return top;
  }
}

export const DEFAULTS = {
  agents: 8, everyMin: 30, hours: 8, warmMin: 30, seed: 1, cap: 20,
  opt: false, draftShare: 0, cancelPr: true, followupProb: 0.25, fixDelayMin: 6, maxPushesPerPr: 4,
  maxPrInFlight: null, maxPerRepo: null, repoCaps: null, // repoCaps: {repo: max PR runs in flight}
  priority: 'fifo',
  burst: null, // {atMin, stagger: bool, spreadMin}
  shardRescale: null, // {repo, n}: planned shard count change for groups of 20 shards (work conserved)
  closed: false, // closed loop: next PR starts everyMin after the previous one is green (think time)
  mixScale: {}, // e.g. {marketplace: 2} multiplies a repo weight
};

/** estimated runner minutes of one PR run of a repo (for priority ordering) */
export function estCost(profiles, repo, opt) {
  const r = profiles.repos[repo];
  const stages = (opt && r.opt?.pr) || r.pr;
  return stages.flat().reduce((s, g) => s + g.n * g.mean, 0);
}

export function simulate(profiles, userParams = {}) {
  const P = { ...DEFAULTS, ...userParams };
  const rng = mulberry32(P.seed * 7919 + P.agents * 104729 + Math.round(P.everyMin * 31));
  const H = P.hours * 60;
  const repoNames = Object.keys(profiles.repos);
  const weights = repoNames.map((n) => profiles.repos[n].weight * (P.mixScale[n] ?? 1));
  const wsum = weights.reduce((a, b) => a + b, 0);
  const pickRepo = () => { let u = rng() * wsum; for (let i = 0; i < repoNames.length; i++) { u -= weights[i]; if (u <= 0) return repoNames[i]; } return repoNames[repoNames.length - 1]; };

  const heap = new Heap();
  let now = 0;
  let running = 0;
  const queue = []; let qHead = 0;
  let queuedLive = 0;
  let prInFlight = 0; const perRepoInFlight = {};
  const held = [];
  let nextId = 1;

  // time-weighted utilisation inside [0, H]
  let lastT = 0; const hist = new Array(P.cap + 1).fill(0); let satTime = 0;
  const tick = (t) => {
    const a = Math.min(lastT, H), b = Math.min(t, H);
    if (b > a) { hist[running] += b - a; if (running >= P.cap && queuedLive > 0) satTime += b - a; }
    lastT = t;
  };

  const waits = []; const waitByRepo = {}; const usedByRepo = {}; let wastedMin = 0; let usedMin = 0;
  const readiness = []; const holdWaits = []; let prsMerged = 0; let lastEnd = 0;
  let runsCreated = 0, runsCancelled = 0, runsFailed = 0;

  const sampleDur = (g) => {
    const spread = (g.imb - 1) * (2 * rng() - 1);
    const noise = 0.08 * (2 * rng() - 1);
    return Math.max(0.05, g.mean * (1 + spread + noise));
  };
  const inWindow = (t) => t >= P.warmMin && t <= H;

  function stagesFor(run) {
    const r = profiles.repos[run.repo];
    if (run.kind === 'bg') return [[{ n: 1, mean: run.mean, imb: 1.3 }]];
    const st = stagesForRepo(run, r);
    if (P.opt && P.shardRescale && P.shardRescale.repo === run.repo) return st.map((stage) => stage.map((g) => (g.n === 20 ? { ...g, n: P.shardRescale.n, mean: (g.mean * 20) / P.shardRescale.n } : g)));
    return st;
  }
  function stagesForRepo(run, r) {
    if (run.light) return (P.opt && r?.opt?.light) || profiles.light;
    if (run.kind === 'main') return (P.opt && r.opt?.main) || r.main || r.pr;
    return (P.opt && r.opt?.pr) || r.pr;
  }
  function startStage(run) {
    const groups = run.stages[run.stage]; run.open = 0;
    for (const g of groups) for (let i = 0; i < g.n; i++) {
      const job = { id: nextId++, run, dur: sampleDur(g), createT: now, state: 'queued' };
      queue.push(job); queuedLive++; run.open++; run.jobs.push(job);
    }
  }
  function createRun(o) {
    const run = { id: nextId++, createT: now, stage: 0, open: 0, jobs: [], done: false, cancelled: false, ...o };
    run.stages = stagesFor(run); runsCreated++;
    if (run.kind === 'pr') { prInFlight++; perRepoInFlight[run.repo] = (perRepoInFlight[run.repo] ?? 0) + 1; }
    startStage(run); dispatch(); return run;
  }
  function releasePr(run) {
    if (run.kind !== 'pr' || run.released) return;
    run.released = true; prInFlight--; perRepoInFlight[run.repo]--; admit();
  }
  function cancelRun(run) {
    if (run.done || run.cancelled) return;
    run.cancelled = true; runsCancelled++;
    for (const j of run.jobs) {
      if (j.state === 'queued') { j.state = 'cancelled'; queuedLive--; }
      else if (j.state === 'running') { j.state = 'cancelled'; running--; const m = now - j.startT; wastedMin += m; usedMin += m; if (inWindow(run.createT)) usedByRepo[run.repo] = (usedByRepo[run.repo] ?? 0) + m; }
    }
    releasePr(run); dispatch();
  }
  function dispatch() {
    while (running < P.cap && qHead < queue.length) {
      const j = queue[qHead++];
      if (j.state !== 'queued') continue;
      queuedLive--; j.state = 'running'; j.startT = now; running++;
      if (j.run.kind !== 'bg' && inWindow(j.run.createT)) {
        const w = now - j.createT; waits.push(w); waitByRepo[j.run.repo] = (waitByRepo[j.run.repo] ?? 0) + w;
      }
      heap.push(now + j.dur, { type: 'jobDone', job: j });
    }
    if (qHead > 5000 && qHead * 2 > queue.length) { queue.splice(0, qHead); qHead = 0; }
  }

  function onJobDone(j) {
    if (j.state !== 'running') return;
    j.state = 'done'; running--; lastEnd = now;
    const run = j.run; usedMin += j.dur;
    if (inWindow(run.createT)) usedByRepo[run.repo] = (usedByRepo[run.repo] ?? 0) + j.dur;
    run.open--;
    if (run.open === 0) {
      run.stage++;
      if (run.stage < run.stages.length) startStage(run); else finishRun(run);
    }
    dispatch();
  }
  function finishRun(run) {
    run.done = true;
    if (run.kind === 'pr') {
      releasePr(run);
      const pr = run.pr;
      if (pr.latest === run) {
        if (rng() < pr.failP) { runsFailed++; pr.failP *= 0.5; heap.push(now + P.fixDelayMin, { type: 'push', pr, fix: true }); }
        else {
          if (inWindow(pr.intentT)) readiness.push(now - pr.intentT);
          prsMerged++;
          if (P.closed && pr.agent != null && now <= H) heap.push(now + P.everyMin * (0.5 + rng()), { type: 'arrive', agent: pr.agent });
          const r = profiles.repos[pr.repo];
          if (rng() < (r.mainRunProb ?? 0.5)) heap.push(now + 2, { type: 'main', repo: pr.repo });
        }
      }
    }
  }

  // admission policy (agent side, never applied to main runs or fixes older than the cap logic)
  const canAdmit = (repo) => (P.maxPrInFlight == null || prInFlight < P.maxPrInFlight) && ((P.repoCaps?.[repo] ?? P.maxPerRepo) == null || (perRepoInFlight[repo] ?? 0) < (P.repoCaps?.[repo] ?? P.maxPerRepo));
  const admissionOn = () => P.maxPrInFlight != null || P.maxPerRepo != null || P.repoCaps != null;
  function admit() {
    if (!held.length) return;
    const order = [...held];
    if (P.priority === 'cheapest') order.sort((a, b) => (b.fix - a.fix) || (a.cost - b.cost) || (a.t - b.t));
    else order.sort((a, b) => a.t - b.t);
    for (const h of order) {
      if (!canAdmit(h.pr.repo)) continue;
      held.splice(held.indexOf(h), 1); h.pr.held = null;
      holdWaits.push(now - h.t); startPrRun(h.pr, h.fix);
    }
  }
  function startPrRun(pr, fix) {
    pr.pushes++;
    const r = profiles.repos[pr.repo];
    let light = false;
    if (!fix && P.opt && rng() < P.draftShare) light = true;               // draft-skip (planned)
    else if (rng() < (r.docsOnlyShare ?? 0)) light = true;                  // docs-only skip (exists today in Clinic)
    else if (!fix && P.opt && rng() < (r.opt?.impactSkipShare ?? 0)) light = true; // impact classifier (planned)
    pr.latest = createRun({ kind: 'pr', repo: pr.repo, pr, light });
    if (!fix && pr.pushes < P.maxPushesPerPr && rng() < P.followupProb) heap.push(now + 2 + 10 * rng(), { type: 'push', pr, fix: false });
  }
  function pushPr(pr, fix) {
    if (pr.held) { if (fix) pr.held.fix = true; return; } // batched into the pending push
    if (pr.latest && !pr.latest.done && !pr.latest.cancelled && P.cancelPr) cancelRun(pr.latest);
    if (!admissionOn() || canAdmit(pr.repo)) { startPrRun(pr, fix); return; }
    const h = { pr, t: now, fix, cost: estCost(profiles, pr.repo, P.opt) }; pr.held = h; held.push(h);
  }
  function newPr(agent) {
    const repo = pickRepo();
    const pr = { id: nextId++, repo, agent, intentT: now, pushes: 0, failP: profiles.repos[repo].failRate, latest: null, held: null };
    pushPr(pr, false);
  }

  // seed arrivals
  for (let a = 0; a < P.agents; a++) heap.push(rng() * P.everyMin, { type: 'arrive', agent: a });
  if (profiles.background?.jobsPerHour) heap.push(-Math.log(1 - rng()) * 60 / profiles.background.jobsPerHour, { type: 'bg' });
  if (P.burst) {
    const k = profiles.burstScans.jobs;
    for (let i = 0; i < k; i++) heap.push(P.burst.atMin + (P.burst.stagger ? (i * (P.burst.spreadMin ?? 40)) / k : 0), { type: 'burstJob' });
  }

  let guard = 0;
  while (heap.size) {
    const { t, ev } = heap.pop(); tick(t); now = t;
    if (++guard > 5_000_000) throw new Error('event guard');
    switch (ev.type) {
      case 'arrive':
        if (now <= H) { newPr(ev.agent); if (!P.closed) heap.push(now + P.everyMin * (0.5 + rng()), { type: 'arrive', agent: ev.agent }); }
        break;
      case 'push': {
        const pr = ev.pr; if (ev.fix || (pr.latest && !pr.latest.done) || pr.held) pushPr(pr, ev.fix);
        break; }
      case 'main': createRun({ kind: 'main', repo: ev.repo }); break;
      case 'bg':
        if (now <= H) { createRun({ kind: 'bg', repo: 'background', mean: profiles.background.meanMin }); heap.push(now - Math.log(1 - rng()) * 60 / profiles.background.jobsPerHour, { type: 'bg' }); }
        break;
      case 'burstJob': createRun({ kind: 'bg', repo: 'background', mean: profiles.burstScans.meanMin }); break;
      case 'jobDone': onJobDone(ev.job); break;
    }
  }
  tick(H);

  const total = hist.reduce((a, b) => a + b, 0) || 1;
  let meanRun = 0; hist.forEach((v, k) => { meanRun += k * v; }); meanRun /= total;
  let acc = 0, p95Run = 0; for (let k = 0; k <= P.cap; k++) { acc += hist[k]; if (acc / total >= 0.95) { p95Run = k; break; } }
  return {
    params: P, waits, readiness, holdWaits, waitByRepo, usedByRepo,
    meanRunning: meanRun, p95Running: p95Run, atCapShare: hist[P.cap] / total, saturatedShare: satTime / total,
    drainMin: Math.max(0, lastEnd - H), wastedMin, usedMin, prsMerged, runsCreated, runsCancelled, runsFailed,
  };
}

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0) || 1;
const r1 = (x) => (x == null ? null : Math.round(x * 10) / 10);

/** run several seeds and pool the samples */
export function replicate(profiles, params, seeds = 8) {
  const rs = []; for (let s = 1; s <= seeds; s++) rs.push(simulate(profiles, { ...params, seed: s }));
  const waits = rs.flatMap((r) => r.waits), ready = rs.flatMap((r) => r.readiness), hold = rs.flatMap((r) => r.holdWaits);
  const avg = (k) => rs.reduce((a, r) => a + r[k], 0) / rs.length;
  const used = {}, wt = {};
  for (const r of rs) { for (const [k, v] of Object.entries(r.usedByRepo)) used[k] = (used[k] ?? 0) + v; for (const [k, v] of Object.entries(r.waitByRepo)) wt[k] = (wt[k] ?? 0) + v; }
  const H = (params.hours ?? DEFAULTS.hours) * 60;
  return {
    agents: params.agents, everyMin: params.everyMin,
    queueWaitSec: { p50: r1(percentile(waits, 0.5) * 60), p95: r1(percentile(waits, 0.95) * 60), mean: r1(waits.reduce((a, b) => a + b, 0) / (waits.length || 1) * 60), jobs: Math.round(waits.length / rs.length) },
    readinessMin: { p50: r1(percentile(ready, 0.5)), p95: r1(percentile(ready, 0.95)), prs: Math.round(ready.length / rs.length) },
    holdMin: hold.length ? { p50: r1(percentile(hold, 0.5)), p95: r1(percentile(hold, 0.95)), held: Math.round(hold.length / rs.length) } : null,
    meanRunning: r1(avg('meanRunning')), utilPct: r1(avg('meanRunning') / (params.cap ?? DEFAULTS.cap) * 100), p95Running: avg('p95Running'),
    atCapPct: r1(avg('atCapShare') * 100), saturatedPct: r1(avg('saturatedShare') * 100), drainMin: r1(avg('drainMin')),
    runnerMinPerHour: r1(avg('usedMin') / (H / 60 + avg('drainMin') / 60)), wastedCancelPct: r1(avg('wastedMin') / (avg('usedMin') || 1) * 100),
    offeredSlots: r1(avg('usedMin') / H), prsPerHour: r1(avg('prsMerged') / (H / 60)), runnerMinPerPr: r1(avg('usedMin') / (avg('prsMerged') || 1)),
    byRepo: Object.keys({ ...used, ...wt }).map((k) => ({ repo: k, runnerMinSharePct: r1((used[k] ?? 0) / sum(used) * 100), waitShareSharePct: r1((wt[k] ?? 0) / sum(wt) * 100) })).sort((a, b) => b.runnerMinSharePct - a.runnerMinSharePct),
  };
}
