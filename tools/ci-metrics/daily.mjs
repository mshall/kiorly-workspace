#!/usr/bin/env node
// Daily review governance sections (V47 D-E). Reuses collect.mjs output; no scheduled workflow, no CI minutes.
//   node collect.mjs --days 7 --job-sample spread --job-cap-per-workflow 15 > snap.jsonl
//   node daily.mjs --snapshot snap.jsonl [--live] [--audit] [--budgets ci-budgets.json] [--config repos.json] [--out sections.md]
// --live reads active runs and their jobs (about 2 GETs per repo + 1 per active run); --audit reads each repo's workflow files.
import fs from 'node:fs';
import { token, api, auditRepo } from './audit.mjs';
import { readLive, render } from './govern.mjs';

const a = process.argv.slice(2);
const opt = (n) => { const i = a.indexOf(`--${n}`); return i >= 0 ? a[i + 1] : undefined; };
const cfg = JSON.parse(fs.readFileSync(opt('config') ?? new URL('./repos.json', import.meta.url), 'utf8'));
const repos = cfg.repos;
const tok = token();
const get = (p) => api(p, tok);
const partial = [];
const snapshot = opt('snapshot') ? fs.readFileSync(opt('snapshot'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((r) => !r.error) : null;
let live = null, audit = null;
if (a.includes('--live')) { live = await readLive(get, repos); if (live.errors) partial.push(`live read had ${live.errors} repo errors`); }
if (a.includes('--audit')) { audit = []; for (const r of repos) audit.push(...await auditRepo(r, tok)); if (audit.some((x) => x.error)) partial.push('audit had repo errors'); }
const budgets = opt('budgets') ? JSON.parse(fs.readFileSync(opt('budgets'), 'utf8')).budgets : null;
const md = render({ now: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), live, snapshot, audit, budgets, partial });
if (opt('out')) fs.writeFileSync(opt('out'), md); else process.stdout.write(md);
process.exitCode = 0;
