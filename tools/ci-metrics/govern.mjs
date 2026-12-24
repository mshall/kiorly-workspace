// CI governance checks for the daily review (V47 D-E). Pure functions over data the collector already reads
// (snapshot rows from collect.mjs, a live read of active runs/jobs, audit findings). Report-only: nothing here
// cancels, reruns or blocks anything, and no scheduled workflow is needed (the daily review job runs it).
export const T = {
  limit: 20,                    // GitHub Free concurrent jobs per account
  headroomWarnRunning: 18,      // warn when 18 or more jobs run at once
  queueMinutes: 10,             // M: a queued job older than this counts as waiting
  queueCount: 5,                // N: alert when more than this many jobs wait longer than M
  stuckMultiple: 3,             // in_progress longer than 3x the P95 of the workflow
  stuckFallbackMin: 60,         // no baseline: in_progress longer than this
  supersededShare: 0.25, flakyRate: 0.005, flakyMinRuns: 20,
  budgetP50Pct: 0.10, budgetP50FloorMin: 1, budgetP95Pct: 0.25, budgetP95FloorMin: 2,
  repeatedFailures: 3,
};
const min = (ms) => Math.round((ms / 60000) * 10) / 10;
const round2 = (x) => Math.round(x * 100) / 100;

/** Live read: active runs and their jobs. api(path) -> JSON. Read-only GETs. */
export async function readLive(api, repos) {
  const runs = [], jobs = [];
  let errors = 0;
  for (const repo of repos) {
    try {
      const seen = new Map();
      for (const st of ['in_progress', 'queued']) for (const x of (await api(`/repos/${repo}/actions/runs?status=${st}&per_page=100`)).workflow_runs ?? []) seen.set(x.id, x);
      for (const x of seen.values()) {
        runs.push({ repo, run_id: x.id, workflow: x.name, workflow_id: x.workflow_id, status: x.status, event: x.event, branch: x.head_branch, created_at: x.created_at, run_started_at: x.run_started_at ?? x.created_at });
        for (const j of (await api(`/repos/${repo}/actions/runs/${x.id}/jobs?per_page=100`)).jobs ?? []) jobs.push({ repo, run_id: x.id, workflow: x.name, name: j.name, status: j.status, created_at: j.created_at, started_at: j.started_at });
      }
    } catch { errors++; }
  }
  return { runs, jobs, errors };
}

/** 1. Account-wide concurrency headroom. */
export function headroom(live) {
  const running = live.jobs.filter((j) => j.status === 'in_progress').length;
  const queued = live.jobs.filter((j) => j.status === 'queued' || j.status === 'waiting').length;
  const byRepo = {};
  for (const j of live.jobs) if (j.status === 'in_progress') byRepo[j.repo] = (byRepo[j.repo] ?? 0) + 1;
  const level = running >= T.limit && queued > 0 ? 'ALERT' : running >= T.headroomWarnRunning ? 'WARN' : 'OK';
  return { running, queued, headroom: T.limit - running, level, top: Object.entries(byRepo).sort((a, b) => b[1] - a[1]).slice(0, 3), partial: live.errors > 0 };
}

/** 2. Queue saturation: more than N jobs queued longer than M minutes. */
export function queueSaturation(live, nowMs) {
  const old = live.jobs.filter((j) => (j.status === 'queued' || j.status === 'waiting') && nowMs - Date.parse(j.created_at) > T.queueMinutes * 60000);
  const oldest = old.length ? Math.max(...old.map((j) => nowMs - Date.parse(j.created_at))) : 0;
  const byRepo = {};
  for (const j of old) byRepo[j.repo] = (byRepo[j.repo] ?? 0) + 1;
  return { waiting_over_m: old.length, oldest_min: min(oldest), level: old.length > T.queueCount ? 'ALERT' : old.length > 0 ? 'WARN' : 'OK', by_repo: Object.entries(byRepo).sort((a, b) => b[1] - a[1]) };
}

/** 3. Stuck runs: in_progress longer than 3x the P95 of the workflow (snapshot), or the fallback when unknown. */
export function stuckRuns(live, snapshotRows, nowMs, timeoutGaps = new Set()) {
  const p95 = new Map(snapshotRows.filter((r) => r.duration_s?.p95).map((r) => [`${r.repo}|${r.workflow}`, r.duration_s.p95]));
  const out = [];
  for (const r of live.runs.filter((x) => x.status === 'in_progress')) {
    const base = p95.get(`${r.repo}|${r.workflow}`);
    const limitMin = base ? (T.stuckMultiple * base) / 60 : T.stuckFallbackMin;
    const elapsed = min(nowMs - Date.parse(r.run_started_at));
    if (elapsed > Math.max(limitMin, 1)) out.push({ repo: r.repo, workflow: r.workflow, run_id: r.run_id, elapsed_min: elapsed, limit_min: Math.round(limitMin * 10) / 10, baseline: base ? '3x P95' : `fallback ${T.stuckFallbackMin} min`, no_timeout: timeoutGaps.has(`${r.repo}|${r.workflow}`) });
  }
  return out.sort((a, b) => b.elapsed_min - a.elapsed_min);
}

/** 4. Timeout coverage from audit.mjs rows. */
export function timeoutCoverage(auditRows) {
  const rows = auditRows.filter((r) => !r.error);
  const gaps = rows.filter((r) => r.no_timeout.length);
  return { workflows: rows.length, jobs_without_timeout: gaps.reduce((a, r) => a + r.no_timeout.length, 0), workflows_with_gap: gaps.length,
    unattended_no_concurrency: rows.filter((r) => /no-concurrency|timeout-gap\+no-concurrency/.test(r.risk)).length,
    list: gaps.map((r) => ({ repo: r.repo, file: r.file, jobs: r.no_timeout, risk: r.risk })), errors: auditRows.filter((r) => r.error).length };
}

/** 5 and 6 and 8 from snapshot rows (collect.mjs output, one row per repo and workflow). */
export function supersededAndFlaky(rows) {
  const by = new Map();
  for (const w of rows) { if (!w.repo || !w.workflow) continue; const a = by.get(w.repo) ?? { completed: 0, sup: 0, flaky: 0, ran: 0 }; a.completed += w.completed ?? 0; a.sup += w.superseded_cancel ?? 0; a.flaky += w.flaky_suspect ?? 0; a.ran += Math.max(0, (w.completed ?? 0) - (w.cancelled ?? 0) - (w.skipped ?? 0)); by.set(w.repo, a); }
  const out = [];
  for (const [repo, a] of by) out.push({ repo, superseded_share: round2(a.sup / Math.max(1, a.completed)), flaky_rate: round2(a.flaky / Math.max(1, a.ran) * 100) / 100, completed: a.completed,
    superseded_alert: a.sup / Math.max(1, a.completed) > T.supersededShare, flaky_alert: a.completed >= T.flakyMinRuns && a.flaky / Math.max(1, a.ran) > T.flakyRate });
  return out.sort((a, b) => b.superseded_share - a.superseded_share);
}

export function repeatedFailures(rows) {
  return rows.filter((w) => (w.main_fail_streak ?? 0) >= T.repeatedFailures).map((w) => ({ repo: w.repo, workflow: w.workflow, streak: w.main_fail_streak })).sort((a, b) => b.streak - a.streak);
}

/** 7. Performance regression budgets: budgets = { "<repo>": { workflow, pr_p50_min, pr_p95_min } } (baseline, never auto-loosened). */
export function budgetCheck(rows, budgets) {
  const out = [];
  for (const [repo, b] of Object.entries(budgets)) {
    const w = rows.find((r) => r.repo?.endsWith(`/${repo}`) && r.workflow === b.workflow);
    if (!w) { out.push({ repo, status: 'no-data' }); continue; }
    const p50 = (w.split?.pr?.p50 ?? null) === null ? null : w.split.pr.p50 / 60, p95 = (w.split?.pr?.p95 ?? null) === null ? null : w.split.pr.p95 / 60;
    const n = w.split?.pr?.n ?? 0;
    const a50 = p50 !== null && n >= 5 && p50 > b.pr_p50_min * (1 + T.budgetP50Pct) && p50 - b.pr_p50_min >= T.budgetP50FloorMin;
    const a95 = p95 !== null && n >= 5 && p95 > b.pr_p95_min * (1 + T.budgetP95Pct) && p95 - b.pr_p95_min >= T.budgetP95FloorMin;
    out.push({ repo, status: a50 || a95 ? 'REGRESSION' : n < 5 ? 'low-sample' : 'ok', n, pr_p50_min: p50 === null ? null : Math.round(p50 * 10) / 10, budget_p50: b.pr_p50_min, pr_p95_min: p95 === null ? null : Math.round(p95 * 10) / 10, budget_p95: b.pr_p95_min });
  }
  return out;
}

export function render({ now, live, snapshot, audit, budgets, partial = [] }) {
  const L = [`# CI governance (daily review sections), ${now}`, ''];
  if (live) {
    const h = headroom(live), q = queueSaturation(live, Date.parse(now)), st = stuckRuns(live, snapshot ?? [], Date.parse(now), new Set((audit ?? []).filter((r) => r.no_timeout?.length).map((r) => `${r.repo}|${r.file}`)));
    L.push('## 1. Account concurrency headroom', `${h.level}: ${h.running} running, ${h.queued} queued, headroom ${h.headroom} of ${T.limit}${h.partial ? ' (partial read)' : ''}. Top: ${h.top.map(([r, n]) => `${r} ${n}`).join(', ') || 'none'}.`, '');
    L.push('## 2. Queue saturation', `${q.level}: ${q.waiting_over_m} jobs queued over ${T.queueMinutes} min (alert above ${T.queueCount}); oldest ${q.oldest_min} min. ${q.by_repo.map(([r, n]) => `${r} ${n}`).join(', ')}`, '');
    L.push('## 3. Stuck runs (in progress beyond 3x P95)', st.length ? st.map((s) => `- ${s.repo} ${s.workflow} run ${s.run_id}: ${s.elapsed_min} min, limit ${s.limit_min} (${s.baseline})${s.no_timeout ? ', workflow has a job without timeout-minutes' : ''}`).join('\n') : 'none', '');
  }
  if (audit) {
    const t = timeoutCoverage(audit);
    L.push('## 4. Workflow timeout coverage', `${t.jobs_without_timeout} jobs in ${t.workflows_with_gap} of ${t.workflows} workflows lack job-level timeout-minutes; ${t.unattended_no_concurrency} unattended workflows lack concurrency.`, t.list.map((x) => `- ${x.repo} ${x.file}: ${x.jobs.join(', ')} (${x.risk})`).join('\n'), '');
  }
  if (snapshot) {
    const sf = supersededAndFlaky(snapshot), rf = repeatedFailures(snapshot);
    L.push('## 5. Superseded runs', sf.filter((x) => x.superseded_alert).map((x) => `- ${x.repo}: ${Math.round(x.superseded_share * 100)}% of ${x.completed} runs`).join('\n') || `none over ${T.supersededShare * 100}%`, '');
    L.push('## 6. Flaky proxy (succeeded on attempt 2 or later)', sf.filter((x) => x.flaky_alert).map((x) => `- ${x.repo}: ${Math.round(x.flaky_rate * 1000) / 10}%`).join('\n') || `none over ${T.flakyRate * 100}%`, '');
    if (budgets) L.push('## 7. Performance regression budgets (PR P50 and P95, report-only)', budgetCheck(snapshot, budgets).map((b) => `- ${b.repo}: ${b.status}${b.pr_p50_min !== undefined ? ` P50 ${b.pr_p50_min}/${b.budget_p50}, P95 ${b.pr_p95_min}/${b.budget_p95}, n ${b.n}` : ''}`).join('\n'), '');
    L.push('## 8. Repeated failures on the default branch', rf.map((x) => `- ${x.repo} ${x.workflow}: ${x.streak} in a row`).join('\n') || 'none', '');
  }
  if (partial.length) L.push('Partial sections: ' + partial.join(', '));
  L.push('', 'Thresholds are report-only (see `T` in govern.mjs). Nothing is cancelled or blocked by this report.');
  return L.join('\n') + '\n';
}
