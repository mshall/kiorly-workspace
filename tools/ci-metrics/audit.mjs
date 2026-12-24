#!/usr/bin/env node
// Workflow hygiene audit (V47 D-E): jobs without `timeout-minutes`, workflows without `concurrency`.
// A job without timeout-minutes can hang for the GitHub default of 360 minutes and hold one of the account's
// 20 concurrent job slots (23 Dec 2026: 20 hung Control Center jobs stalled every repo for about 2 hours).
// Report-only, always exits 0. Zero dependencies; line-based reader for the plain block style used in these repos.
//   node audit.mjs --repo owner/name [--repo ...]     read .github/workflows through the API (1 + n calls per repo)
//   node audit.mjs --files a.yml b.yml                audit local files (repo name = text before the first dot of the file name)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const indentOf = (l) => l.match(/^ */)[0].length;
const clean = (l) => l.replace(/\s+#.*$/, '');

/** @returns {{triggers:string[], hasConcurrency:boolean, jobs:{name:string, timeout:boolean, reusableCall:boolean}[]}} */
export function auditWorkflow(text) {
  const lines = text.split(/\r?\n/);
  const triggers = new Set();
  let hasConcurrency = false;
  let section = '';
  const jobs = [];
  let cur = null;
  for (const raw of lines) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    const l = clean(raw);
    const ind = indentOf(l);
    if (ind === 0) {
      const m = l.match(/^"?(on|jobs|concurrency)"?\s*:\s*(.*)$/);
      section = m ? m[1] : '';
      if (m && m[1] === 'concurrency') hasConcurrency = true;
      if (m && m[1] === 'on' && m[2]) for (const k of ['push', 'pull_request', 'schedule', 'workflow_dispatch', 'workflow_run', 'workflow_call', 'release']) if (new RegExp(`\\b${k}\\b`).test(m[2])) triggers.add(k);
      continue;
    }
    if (section === 'on' && ind === 2) { const m = l.match(/^\s{2}([a-z_]+)\s*:/); if (m) triggers.add(m[1]); }
    if (section !== 'jobs') continue;
    if (ind === 2) { const m = l.match(/^\s{2}([A-Za-z0-9_-]+)\s*:/); if (m) { cur = { name: m[1], timeout: false, reusableCall: false }; jobs.push(cur); } continue; }
    if (cur && ind === 4) {
      if (/^\s{4}timeout-minutes\s*:/.test(l)) cur.timeout = true;
      if (/^\s{4}uses\s*:/.test(l)) cur.reusableCall = true;     // a reusable-workflow call cannot carry timeout-minutes itself
      if (/^\s{4}concurrency\s*:/.test(l)) hasConcurrency = true;
    }
  }
  return { triggers: [...triggers].sort(), hasConcurrency, jobs };
}

/** Findings for one workflow file. `risk` = push/schedule/dispatch trigger, a job without timeout and no concurrency. */
export function findings(file, text) {
  const a = auditWorkflow(text);
  const missing = a.jobs.filter((j) => !j.timeout && !j.reusableCall).map((j) => j.name);
  const callsOnly = a.jobs.filter((j) => j.reusableCall).map((j) => j.name);
  const unattended = a.triggers.some((t) => ['push', 'schedule', 'workflow_run', 'release'].includes(t));
  return { file, triggers: a.triggers, jobs: a.jobs.length, no_timeout: missing, reusable_calls: callsOnly, concurrency: a.hasConcurrency,
    risk: missing.length > 0 && unattended ? (a.hasConcurrency ? 'timeout-gap' : 'timeout-gap+no-concurrency') : (!a.hasConcurrency && unattended ? 'no-concurrency' : 'ok') };
}

export function token() {
  const t = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (t) return t;
  const r = spawnSync('gh', ['auth', 'token'], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : '';
}
export async function api(p, tok) {
  const res = await fetch(`https://api.github.com${p}`, { headers: { authorization: `Bearer ${tok}`, accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error(`${res.status} ${p}`);
  return res.json();
}

/** Audit every workflow file of one repo through the API (1 + n calls). */
export async function auditRepo(repo, tok) {
  const out = [];
  try {
    const list = await api(`/repos/${repo}/contents/.github/workflows`, tok);
    for (const f of list.filter((x) => /\.ya?ml$/.test(x.name))) {
      const c = await api(`/repos/${repo}/contents/.github/workflows/${f.name}`, tok);
      out.push({ repo, ...findings(f.name, Buffer.from(c.content, 'base64').toString('utf8')) });
    }
  } catch (e) { out.push({ repo, error: String(e.message ?? e) }); }
  return out;
}

async function main() {
  const args = process.argv.slice(2);
  const out = [];
  if (args[0] === '--files') {
    for (const f of args.slice(1)) out.push({ repo: path.basename(f).split('.')[0], ...findings(path.basename(f).split('.').slice(1).join('.'), fs.readFileSync(f, 'utf8')) });
  } else {
    const tok = token();
    for (let i = 0; i < args.length; i++) {
      if (args[i] !== '--repo') continue;
      out.push(...await auditRepo(args[i + 1], tok));
    }
  }
  for (const o of out) console.log(JSON.stringify(o));
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => console.log(JSON.stringify({ error: String(e.message ?? e) }))).finally(() => { process.exitCode = 0; });
