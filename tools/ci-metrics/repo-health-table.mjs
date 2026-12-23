#!/usr/bin/env node
// Repo health table (AH-V11): one markdown table, one row per repo, from `gh` data. Report-only, no dependencies.
//   node tools/ci-metrics/repo-health-table.mjs [--days 7] [--repo owner/name ...] [--job-runs 4] [--max-pages 4]
//        [--max-requests 300] [--cache cache.json] [--json out.json]
// Columns: repo | runs/day | P50 wall min | P95 wall min | failure % | queue P50/P95 s | runner-min/day
// Labels: runs/day = MEASURED (API total_count). Wall, failure = MEASURED over the runs read (n shown).
// Queue = MEASURED over the jobs of the sampled runs. runner-min/day = ESTIMATE (mean of sampled runs x completed runs).
// API budget: hard cap `--max-requests` (default 300); every response is cached in `--cache` so a re-run costs 0.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { percentile, durationOf, queueStats } from './metrics.mjs';
import { runCompute, spreadSample } from './compute.mjs';

const r1 = (x) => (x === null || x === undefined || Number.isNaN(x) ? null : Math.round(x * 10) / 10);

/** Pure: one table row from a repo's runs (latest first, maybe partial), exact total count and sampled jobs. */
export function buildRow({ repo, totalCount, runs, jobsByRun = new Map(), days }) {
  const done = runs.filter((r) => r.status === 'completed');
  const ran = done.filter((r) => r.conclusion === 'success' || r.conclusion === 'failure');
  const wall = ran.map(durationOf).filter((x) => x !== null);
  const failed = ran.filter((r) => r.conclusion === 'failure').length;
  const jobs = [...jobsByRun.values()].flat();
  const q = queueStats(jobs);
  const per = [...jobsByRun.values()].map(runCompute).filter(Boolean);
  const meanMin = per.length ? per.reduce((a, p) => a + p.runner_s / 60, 0) / per.length : null;
  const completedAll = totalCount !== null && runs.length ? Math.round((totalCount * done.length) / runs.length) : done.length;
  return {
    repo: repo.replace(/^.*\//, ''),
    runs_per_day: r1((totalCount ?? runs.length) / days),
    wall_p50_min: wall.length ? r1(percentile(wall, 50) / 60) : null,
    wall_p95_min: wall.length ? r1(percentile(wall, 95) / 60) : null,
    failure_pct: ran.length ? r1((failed / ran.length) * 100) : null,
    queue_p50_s: q.p50, queue_p95_s: q.p95,
    minutes_per_day_est: meanMin === null ? null : r1((meanMin * completedAll) / days),
    runs_read: runs.length, runs_total: totalCount ?? runs.length, jobs_read: q.jobs, job_runs_sampled: per.length,
  };
}

const cell = (x) => (x === null || x === undefined ? 'n/a' : String(x));

/** Pure: markdown table, sorted by minutes/day (largest first) with a total row. */
export function toMarkdown(rows) {
  const sorted = [...rows].sort((a, b) => (b.minutes_per_day_est ?? -1) - (a.minutes_per_day_est ?? -1));
  const head = '| repo | runs/day | P50 wall (min) | P95 wall (min) | failure % | queue P50 / P95 (s) | runner-min/day (est) | runs read / total |\n|---|---:|---:|---:|---:|---:|---:|---:|';
  const body = sorted.map((r) => `| ${r.repo} | ${cell(r.runs_per_day)} | ${cell(r.wall_p50_min)} | ${cell(r.wall_p95_min)} | ${cell(r.failure_pct)} | ${cell(r.queue_p50_s)} / ${cell(r.queue_p95_s)} | ${cell(r.minutes_per_day_est)} | ${r.runs_read} / ${r.runs_total} |`);
  const sum = (k) => r1(rows.reduce((a, r) => a + (r[k] ?? 0), 0));
  body.push(`| **total** | ${sum('runs_per_day')} | | | | | ${sum('minutes_per_day_est')} | |`);
  return `${head}\n${body.join('\n')}\n`;
}

// ---- I/O below (not unit tested; needs `gh`) ----
function parseArgs(argv) {
  const o = { days: 7, repos: [], jobRuns: 4, maxPages: 4, maxRequests: 300, cache: null, json: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], v = () => argv[++i];
    if (a === '--days') o.days = Number(v()); else if (a === '--repo') o.repos.push(v());
    else if (a === '--job-runs') o.jobRuns = Number(v()); else if (a === '--max-pages') o.maxPages = Number(v());
    else if (a === '--max-requests') o.maxRequests = Number(v()); else if (a === '--cache') o.cache = v(); else if (a === '--json') o.json = v();
  }
  return o;
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const here = fileURLToPath(new URL('.', import.meta.url));
  if (!o.repos.length) o.repos = JSON.parse(fs.readFileSync(`${here}repos.json`, 'utf8')).repos;
  const cache = o.cache && fs.existsSync(o.cache) ? JSON.parse(fs.readFileSync(o.cache, 'utf8')) : {};
  let used = 0;
  const get = (path) => {
    if (cache[path]) return cache[path];
    if (used >= o.maxRequests) throw new Error('request budget exhausted');
    used++;
    const r = spawnSync('gh', ['api', path], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    if (r.status !== 0) throw new Error(r.stderr.trim().slice(0, 120));
    return (cache[path] = JSON.parse(r.stdout));
  };
  const since = new Date(Date.now() - o.days * 86400000).toISOString().slice(0, 10);
  const rows = [];
  for (const repo of o.repos) {
    try {
      const runs = []; let total = null;
      for (let p = 1; p <= o.maxPages; p++) {
        const d = get(`/repos/${repo}/actions/runs?per_page=100&created=%3E%3D${since}&page=${p}`);
        total = d.total_count; runs.push(...d.workflow_runs);
        if (runs.length >= total || d.workflow_runs.length < 100) break;
      }
      const pool = runs.filter((r) => r.status === 'completed' && r.conclusion !== 'skipped' && r.conclusion !== 'cancelled');
      const jobsByRun = new Map();
      for (const r of spreadSample(pool, o.jobRuns)) jobsByRun.set(r.id, get(`/repos/${repo}/actions/runs/${r.id}/jobs?per_page=100&filter=latest`).jobs);
      rows.push(buildRow({ repo, totalCount: total, runs, jobsByRun, days: o.days }));
    } catch (e) { process.stderr.write(`${repo}: ${e.message}\n`); rows.push({ repo: repo.replace(/^.*\//, ''), runs_per_day: null, runs_read: 0, runs_total: 0 }); }
  }
  if (o.cache) fs.writeFileSync(o.cache, JSON.stringify(cache));
  if (o.json) fs.writeFileSync(o.json, JSON.stringify({ days: o.days, since, requests_used: used, rows }, null, 1));
  process.stdout.write(toMarkdown(rows));
  process.stderr.write(`API requests used: ${used} (cap ${o.maxRequests})\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
