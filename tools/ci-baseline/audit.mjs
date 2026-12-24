#!/usr/bin/env node
// Fleet audit (AH-V14): runs check.mjs over a directory of repo checkouts with run-evidence summaries and prints a requirement x repo matrix.
//   node tools/ci-baseline/audit.mjs <clones-dir> <evidence-dir> <repos.json> [--budget-file F] [--now ISO] [--json]
// <clones-dir>/<repo> = a (sparse) checkout containing .github; <evidence-dir>/<repo>.sum.json = evidence.mjs output (optional);
// repos.json = `gh repo list --json name,visibility`. Read-only; no network.
import fs from 'node:fs';
import path from 'node:path';
import { checkRepo, collect } from './check.mjs';
import { IDS } from './requirements.mjs';

const [clones, evDir, reposFile, ...rest] = process.argv.slice(2);
if (!clones || !evDir || !reposFile) { console.error('usage: audit.mjs <clones-dir> <evidence-dir> <repos.json> [--budget-file F] [--now ISO] [--json]'); process.exit(2); }
const opt = (k) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : undefined; };
const vis = Object.fromEntries(JSON.parse(fs.readFileSync(reposFile, 'utf8')).map((r) => [r.name, r.visibility]));
const budgets = opt('--budget-file') ? JSON.parse(fs.readFileSync(opt('--budget-file'), 'utf8')).budgets ?? {} : {};
const now = opt('--now') ? Date.parse(opt('--now')) : Date.now();
const rows = [];
for (const repo of fs.readdirSync(clones).filter((d) => fs.existsSync(path.join(clones, d, '.git')) || fs.existsSync(path.join(clones, d, '.github'))).sort()) {
  const { files, tree } = collect(path.join(clones, repo));
  const evf = path.join(evDir, `${repo}.sum.json`);
  let evidence = null; try { const e = JSON.parse(fs.readFileSync(evf, 'utf8')); if (e.primaryWorkflow) evidence = e; } catch { /* no evidence */ }
  const r = checkRepo({ files, tree, repo, visibility: vis[repo] ?? 'UNKNOWN', evidence, budgetMin: budgets[repo]?.pr_p50_min ?? 20, now, isLibraryRepo: repo === 'kiorly-workspace' });
  rows.push({ ...r, evidence });
}
if (rest.includes('--json')) { console.log(JSON.stringify(rows, null, 1)); process.exit(0); }
const ico = { PASS: 'PASS', FAIL: 'FAIL', 'N-A': 'N-A', EXEMPT: 'EXEMPT', UNVERIFIED: 'UNVERIFIED' };
console.log(`| Requirement | ${rows.map((r) => r.repo.replace(/^kiorly-/, '')).join(' | ')} |`);
console.log(`|---|${rows.map(() => '---').join('|')}|`);
for (const id of IDS) console.log(`| ${id} | ${rows.map((r) => ico[r.results.find((x) => x.id === id).status]).join(' | ')} |`);
console.log(`| fails | ${rows.map((r) => r.failures).join(' | ')} |`);
