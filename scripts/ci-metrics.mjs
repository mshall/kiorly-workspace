#!/usr/bin/env node
// s16 CI metrics (V20.1): per repo — run count, conclusions, median/p95 duration from `gh run list` (duration = updatedAt-createdAt, includes queue).
// Also duplicate runs per headSha (a candidate flaky/rerun signal). Usage: node scripts/ci-metrics.mjs [repo ...]  (default: the six repos DeepSeek babysits)
import { execFileSync } from 'node:child_process';
const repos = process.argv.slice(2).length ? process.argv.slice(2) : ['kiorly-workspace', 'kiorly-clinic', 'kiorly-contracts', 'kiorly-ui-components', 'kiorly-pay-contract', 'kiorly-patient-identity'];
const pct = (a, p) => a.length ? a[Math.max(0, Math.min(a.length - 1, Math.ceil(a.length * p) - 1))] : 0;
for (const repo of repos) {
  let runs = [];
  try { runs = JSON.parse(execFileSync('gh', ['run', 'list', '--repo', `mshall/${repo}`, '--limit', '80', '--json', 'name,conclusion,createdAt,updatedAt,headSha'], { encoding: 'utf8', maxBuffer: 1 << 26 })); } catch { console.log(`| ${repo} | n/a |`); continue; }
  const d = runs.map((r) => (new Date(r.updatedAt) - new Date(r.createdAt)) / 60000).sort((a, b) => a - b);
  const concl = runs.reduce((m, r) => ((m[r.conclusion] = (m[r.conclusion] ?? 0) + 1), m), {});
  const bySha = runs.reduce((m, r) => ((m[r.headSha] = (m[r.headSha] ?? 0) + 1), m), {});
  const dup = Object.values(bySha).filter((n) => n > 1).length;
  console.log(`| ${repo} | ${runs.length} | ${concl.success ?? 0} | ${concl.failure ?? 0} | ${concl.cancelled ?? 0} | ${pct(d, 0.5).toFixed(1)} | ${pct(d, 0.95).toFixed(1)} | ${dup} |`);
}
