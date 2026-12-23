#!/usr/bin/env node
// Daily CI data collector (AH-V12/V11b). Report-only: always exits 0.
// Reads workflow runs/jobs metadata from the GitHub API with the default token; nothing is sent anywhere else.
//   node collect.mjs [--config repos.json] [--days 7] [--repo owner/name]... [--append out.jsonl] [--date YYYY-MM-DD] [--no-jobs] [--max-job-runs 300]
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { summarize, dailyRow, appendRow } from './metrics.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const multi = (n) => args.flatMap((a, i) => (a === `--${n}` ? [args[i + 1]] : []));

function token() {
  const t = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (t) return t;
  const r = spawnSync('gh', ['auth', 'token'], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : '';
}

async function api(path, tok) {
  const res = await fetch(`https://api.github.com${path}`, { headers: { authorization: `Bearer ${tok}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' } });
  if (!res.ok) throw new Error(`${res.status} ${path.split('?')[0]}`);
  return res.json();
}

async function runsFor(repo, sinceIso, tok) {
  const runs = [];
  for (let page = 1; page <= 30; page++) {
    const d = await api(`/repos/${repo}/actions/runs?created=%3E%3D${sinceIso}&per_page=100&page=${page}`, tok);
    runs.push(...d.workflow_runs);
    if (d.workflow_runs.length < 100) break;
  }
  return runs;
}

async function main() {
  const cfg = JSON.parse(fs.readFileSync(opt('config', new URL('./repos.json', import.meta.url)), 'utf8'));
  const repos = multi('repo').length ? multi('repo') : cfg.repos;
  const days = Number(opt('days', cfg.windowDays ?? 7));
  const date = opt('date', new Date().toISOString().slice(0, 10));
  const since = new Date(Date.parse(`${date}T23:59:59Z`) - days * 86400000).toISOString().slice(0, 10);
  const tok = token();
  const out = opt('append');
  for (const repo of repos) {
    try {
      if (!tok) throw new Error('no token (set GITHUB_TOKEN)');
      const runs = await runsFor(repo, since, tok);
      const jobsByRun = new Map();
      if (!args.includes('--no-jobs')) {
        const cap = Number(opt('max-job-runs', 300));
        for (const r of runs.filter((x) => x.status === 'completed').slice(0, cap)) {
          try { jobsByRun.set(r.id, (await api(`/repos/${repo}/actions/runs/${r.id}/jobs?per_page=100`, tok)).jobs); } catch { /* partial jobs are fine */ }
        }
      }
      const wfs = summarize(runs, jobsByRun, { defaultBranch: cfg.defaultBranch ?? 'main' });
      for (const w of wfs) console.log(JSON.stringify({ date, repo, window_days: days, ...w }));
      if (out) {
        const prev = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
        const { text, added } = appendRow(prev, dailyRow(repo, date, days, wfs));
        if (added) fs.writeFileSync(out, text);
      }
    } catch (e) {
      console.log(JSON.stringify({ date, repo, error: String(e.message ?? e) }));
    }
  }
}
main().catch((e) => console.log(JSON.stringify({ error: String(e.message ?? e) }))).finally(() => { process.exitCode = 0; });
