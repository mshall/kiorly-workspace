#!/usr/bin/env node
// Repo growth budget check (N23). Reads the counts-only series written by collect.mjs --series (health block per repo per day),
// compares the newest row of each repo with repo-budget.json. Report-only (exit 0) unless --strict. No network, no paths, counts only.
//   node budget.mjs <series.jsonl> [--budget repo-budget.json] [--strict]
import fs from 'node:fs';

/** Newest health row per repo from series lines (concurrency rows and rows without health are ignored). */
export function latestHealth(lines) {
  const latest = new Map();
  for (const l of lines) {
    if (!l.trim()) continue;
    let r; try { r = JSON.parse(l); } catch { continue; }
    if (r.kind === 'concurrency' || !r.repo || !r.health || !r.date) continue;
    const cur = latest.get(r.repo);
    if (!cur || r.date >= cur.date) latest.set(r.repo, { date: r.date, health: r.health });
  }
  return latest;
}

/** One result per repo: status ok | over | no-budget | no-data, with the metrics that exceed their ceiling. */
export function checkBudgets(latest, budgets) {
  const out = [];
  for (const [repo, b] of Object.entries(budgets)) {
    const cur = latest.get(repo);
    if (!cur) { out.push({ repo, status: 'no-data', over: [] }); continue; }
    const over = Object.entries(b).filter(([k, max]) => typeof cur.health[k] === 'number' && cur.health[k] > max).map(([k, max]) => ({ metric: k, value: cur.health[k], max }));
    out.push({ repo, date: cur.date, status: over.length ? 'over' : 'ok', over, truncated: Boolean(cur.health.truncated) });
  }
  for (const repo of latest.keys()) if (!(repo in budgets)) out.push({ repo, status: 'no-budget', over: [] });
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--') && a !== args[args.indexOf('--budget') + 1]);
  const bi = args.indexOf('--budget');
  const budgetFile = bi >= 0 ? args[bi + 1] : new URL('./repo-budget.json', import.meta.url).pathname;
  if (!file) { console.error('usage: budget.mjs <series.jsonl> [--budget repo-budget.json] [--strict]'); process.exit(2); }
  const results = checkBudgets(latestHealth(fs.readFileSync(file, 'utf8').split('\n')), JSON.parse(fs.readFileSync(budgetFile, 'utf8')).budgets);
  for (const r of results) console.log(JSON.stringify(r));
  process.exit(args.includes('--strict') && results.some((r) => r.status === 'over') ? 1 : 0);
}
