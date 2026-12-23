#!/usr/bin/env node
// Daily CI data collector (AH-V12/V11b). Report-only: always exits 0.
// Reads workflow runs/jobs metadata from the GitHub API with the default token; nothing is sent anywhere else.
//   node collect.mjs [--config repos.json] [--days 7] [--repo owner/name]... [--append out.jsonl] [--date YYYY-MM-DD] [--no-jobs] [--max-job-runs 300] [--job-sample newest|spread [--job-cap-per-workflow 25]]
//        [--series series.jsonl [--no-health]]   counts-only daily row per repo (idempotent; today's line is replaced, earlier lines kept)
//        [--sample-concurrency --minutes 60 --interval 120 [--series series.jsonl]]   read-only sample of running/queued jobs, prints one summary line
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { sampleActiveJobs, concurrencySummary, mergeFlow, repoHealth, seriesRow, upsertSeries } from './series.mjs';
import { spreadSample } from './compute.mjs';
import { summarize, dailyRow, appendRow, splitRange, dedupeById } from './metrics.mjs';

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

// GitHub caps one filtered listing at 1000 runs (newest first), so a busy repo would silently lose its
// oldest runs. When total_count > 1000 the time range is split in halves until every slice fits.
async function runsFor(repo, fromMs, toMs, tok, state) {
  const iso = (ms) => new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');
  const q = `created=${encodeURIComponent(`${iso(fromMs)}..${iso(toMs)}`)}`;
  const first = await api(`/repos/${repo}/actions/runs?${q}&per_page=100&page=1`, tok);
  if (first.total_count > 1000) {
    const halves = splitRange(fromMs, toMs);
    if (halves) return [...(await runsFor(repo, ...halves[0], tok, state)), ...(await runsFor(repo, ...halves[1], tok, state))];
    state.truncated = true;
  }
  const runs = [...first.workflow_runs];
  for (let page = 2; page <= 10 && runs.length < first.total_count; page++) {
    runs.push(...(await api(`/repos/${repo}/actions/runs?${q}&per_page=100&page=${page}`, tok)).workflow_runs);
  }
  return runs;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function sampleConcurrency(repos, date, tok) {
  const minutes = Number(opt('minutes', 60)), intervalS = Number(opt('interval', 120));
  const n = Math.max(1, Math.floor((minutes * 60) / intervalS));
  const samples = [];
  for (let i = 0; i < n; i++) {
    if (i) await sleep(intervalS * 1000);
    samples.push(await sampleActiveJobs((p) => api(p, tok), repos));
  }
  const sum = { date, repo: '_all', ...concurrencySummary(samples, { intervalS }), source: 'MEASURED' };
  console.log(JSON.stringify(sum));
  const out = opt('series');
  if (out) {
    const prev = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
    fs.writeFileSync(out, upsertSeries(prev, sum, new Date().toISOString().slice(0, 10)).text);
  }
}

async function main() {
  const cfg = JSON.parse(fs.readFileSync(opt('config', new URL('./repos.json', import.meta.url)), 'utf8'));
  const repos = multi('repo').length ? multi('repo') : cfg.repos;
  const days = Number(opt('days', cfg.windowDays ?? 7));
  const date = opt('date', new Date().toISOString().slice(0, 10));
  const toMs = Date.parse(`${date}T23:59:59Z`);
  const fromMs = toMs - days * 86400000;
  const tok = token();
  const out = opt('append');
  const seriesFile = opt('series');
  if (args.includes('--sample-concurrency')) { await sampleConcurrency(repos, date, tok); return; }
  const today = new Date().toISOString().slice(0, 10);
  for (const repo of repos) {
    try {
      if (!tok) throw new Error('no token (set GITHUB_TOKEN)');
      const state = { truncated: false };
      const runs = dedupeById(await runsFor(repo, fromMs, toMs, tok, state));
      const jobsByRun = new Map();
      if (!args.includes('--no-jobs')) {
        const cap = Number(opt('max-job-runs', 300));
        const doneRuns = runs.filter((x) => x.status === 'completed');
        // --job-sample spread: evenly spaced over the window (better for totals); default stays newest-first (queue series method)
        let pick = doneRuns.slice(0, cap);
        if (opt('job-sample', 'newest') === 'spread') {
          // per workflow, evenly spaced over the window, so each workflow total is not biased to its newest runs
          const per = Number(opt('job-cap-per-workflow', 25));
          const byWf = new Map();
          for (const r of doneRuns) { const k = r.workflow_id ?? r.name; (byWf.get(k) ?? byWf.set(k, []).get(k)).push(r); }
          pick = [...byWf.values()].flatMap((rs) => spreadSample(rs, per));
        }
        for (const r of pick) {
          try { jobsByRun.set(r.id, (await api(`/repos/${repo}/actions/runs/${r.id}/jobs?per_page=100`, tok)).jobs); } catch { /* partial jobs are fine */ }
        }
      }
      const jobsFlat = [...jobsByRun.values()].flat();
      const wfs = summarize(runs, jobsByRun, { defaultBranch: cfg.defaultBranch ?? 'main' });
      let visibility = 'unknown';
      try { visibility = (await api(`/repos/${repo}`, tok)).private ? 'private' : 'public'; } catch { /* keep unknown */ }
      for (const w of wfs) console.log(JSON.stringify({ date, repo, visibility, window_days: days, ...w, ...(state.truncated ? { truncated: true } : {}) }));
      if (seriesFile) {
        const nowMs = Math.min(Date.now(), toMs);
        let merge = null, health = null;
        if (!args.includes('--no-health')) {
          try { merge = mergeFlow((await api(`/repos/${repo}/pulls?state=all&sort=updated&direction=desc&per_page=100`, tok)), nowMs, days * 86400000); } catch { /* optional */ }
          try { health = repoHealth(await api(`/repos/${repo}/git/trees/${cfg.defaultBranch ?? 'main'}?recursive=1`, tok)); } catch { /* optional */ }
        }
        const row = seriesRow({ repo, date, windowDays: days, snapshotUtc: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), wfs, jobs: jobsFlat, merge, health, limits: state });
        const prev = fs.existsSync(seriesFile) ? fs.readFileSync(seriesFile, 'utf8') : '';
        fs.writeFileSync(seriesFile, upsertSeries(prev, row, today).text);
      }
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
