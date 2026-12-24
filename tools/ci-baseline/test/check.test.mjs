import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkRepo, parseWorkflow, collect, renderChecklist, loadExemptions } from '../check.mjs';
import { IDS, REQUIREMENTS, NON_EXEMPTIBLE } from '../requirements.mjs';
import { summarize, primaryWorkflow } from '../evidence.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const SHA = '0123456789abcdef0123456789abcdef01234567';
const NOW = Date.parse('2026-12-24T12:00:00Z');
const tpl = path.join(root, '_templates/kiorly-repo-template');
const read = (p) => fs.readFileSync(p, 'utf8').replaceAll('KIORLY_CI_SHA', SHA);
const baseFiles = () => ({
  '.github/workflows/ci.yml': read(path.join(tpl, '.github/workflows/ci.yml')),
  '.github/workflows/security-scan.yml': read(path.join(tpl, '.github/workflows/security-scan.yml')),
  '.github/dependabot.yml': read(path.join(tpl, '.github/dependabot.yml')),
  '.gitleaks.toml': 'x', '.kiorly-naming-ceiling.json': '{"ceiling":0}', '.dup-watch.baseline.json': '{}',
  '.kiorly-ci-baseline.json': read(path.join(tpl, '.kiorly-ci-baseline.json')),
  'package.json': '{"scripts":{"test":"x"}}',
  'AGENTS.md': read(path.join(tpl, 'AGENTS.md')),
});
const run = (mutate, extra = {}) => { const files = baseFiles(); mutate?.(files); return checkRepo({ files, tree: Object.keys(files), repo: 'kiorly-demo', now: NOW, ...extra }); };
const st = (r, id) => r.results.find((x) => x.id === id);
const ci = (f, fn) => { f['.github/workflows/ci.yml'] = fn(f['.github/workflows/ci.yml']); };

test('the bootstrap template is fully compliant (no FAIL; evidence rules UNVERIFIED)', () => {
  const r = run();
  assert.deepEqual(r.results.filter((x) => x.status === 'FAIL'), []);
  assert.equal(r.failures, 0);
  for (const id of ['CB-21', 'CB-22', 'CB-23']) assert.equal(st(r, id).status, 'UNVERIFIED');
});

test('requirement ids are unique, ordered CB-01.., each has verify text and exemption rule', () => {
  assert.deepEqual(IDS, IDS.map((_, i) => `CB-${String(i + 1).padStart(2, '0')}`));
  for (const r of REQUIREMENTS) for (const k of ['title', 'requirement', 'yaml', 'evidence', 'exemption']) assert.ok(r[k], `${r.id} lacks ${k}`);
  for (const id of NON_EXEMPTIBLE) assert.match(REQUIREMENTS.find((r) => r.id === id).exemption, /NOT exemptible/);
});

test('ci-template/BASELINE.md carries the generated checklist verbatim', () => {
  const md = fs.readFileSync(path.join(root, 'ci-template/BASELINE.md'), 'utf8');
  assert.ok(md.includes(renderChecklist()), 'regenerate: node tools/ci-baseline/check.mjs --print-checklist');
});

// one negative case per requirement: mutate the compliant template and expect exactly that rule to fail
const NEG = {
  'CB-01': [() => {}, { visibility: 'PRIVATE' }],
  'CB-02': [(f) => ci(f, (t) => t.replace(/\n {2}changes:[\s\S]*?\n\n {2}# Cheap/, '\n  # Cheap').replace(/needs: changes\n {4}if: needs.changes.outputs.code == 'true'/, 'needs: []'))],
  'CB-03a': [(f) => ci(f, (t) => t.replace(/cancel-in-progress:.*/, 'cancel-in-progress: true'))],
  'CB-03b': [(f) => ci(f, (t) => t.replace(/group:.*/, 'group: ci'))],
  'CB-03c': [(f) => ci(f, (t) => t.replace(/concurrency:[\s\S]*?\n\njobs:/, 'jobs:'))],
  'CB-04': [(f) => ci(f, (t) => t.replace(/ {6}- uses: mshall\/kiorly-workspace\/.github\/actions\/setup-node-cached@\w+\n {8}with:\n {10}node-version-file: .nvmrc\n/, ''))],
  'CB-05': [(f) => { f['.github/workflows/ci.yml'] = f['.github/workflows/ci.yml']; }, { evidence: { prMedianWallMin: 14 } }],
  'CB-06': [(f) => ci(f, (t) => t.replaceAll(`actions/changes@${SHA}`, 'actions/changes@main'))],
  'CB-07a': [(f) => { delete f['.github/dependabot.yml']; }],
  'CB-07b': [(f) => { f['.github/dependabot.yml'] = f['.github/dependabot.yml'].replace(/\n {4}groups:\n {6}actions:\n {8}patterns: \["\*"\]/, ''); }],
  'CB-08': [(f) => ci(f, (t) => t.replace(/ {2}gitleaks:\n {4}uses: .*\n\n/, '').replace('test, guards, gitleaks,', 'test, guards,'))],
  'CB-09': [(f) => { delete f['.github/workflows/security-scan.yml']; }],
  'CB-10': [(f) => ci(f, (t) => t.replace(/actions\/dependency-review-action@v5/, 'actions/noop@v1'))],
  'CB-11': [(f) => { delete f['.kiorly-naming-ceiling.json']; }],
  'CB-12': [(f) => ci(f, (t) => t.replace(/dup-watch@/, 'noop@'))],
  'CB-13': [(f) => ci(f, (t) => t.replace('npm run build --if-present', 'curl -sSL https://example.invalid/gitleaks.tgz | tar xz'))],
  'CB-14a': [(f) => ci(f, (t) => t.replace('needs: [changes, test, guards, gitleaks, dependency-review]', 'needs: [changes, test, gitleaks]'))],
  'CB-14b': [(f) => ci(f, (t) => t.replace(/ {4}if: always\(\)\n/, ''))],
  'CB-15': [(f) => ci(f, (t) => t.replace(/ {4}timeout-minutes: 20\n/, ''))],
  'CB-16': [(f) => ci(f, (t) => t.replace(/permissions:\n {2}contents: read\n\n# Superseded/, '# Superseded'))],
  'CB-17': [(f) => ci(f, (t) => t.replace('  push:\n    branches: [main]\n', '  push:\n'))],
  'CB-18': [(f) => ci(f, (t) => t.replace('  pull_request:\n', '  pull_request:\n  repository_dispatch:\n'))],
  'CB-19': [(f) => { f['.github/workflows/deploy.yml'] = 'name: deploy\non:\n  push:\n    branches: [main]\npermissions:\n  contents: read\njobs:\n  d:\n    runs-on: ubuntu-latest\n    timeout-minutes: 10\n    steps:\n      - run: echo deploy\n'; }],
  'CB-20a': [(f) => ci(f, (t) => t.replace('  test:\n', '  test:\n    continue-on-error: true\n'))],
  'CB-20b': [(f) => ci(f, (t) => t.replace('npm test --if-present', 'npm test || true'))],
  'CB-20c': [(f) => { f['.kiorly-ci-baseline.json'] = JSON.stringify({ requiredJobs: ['ci-required', 'secret-scan'], exemptions: [] }); }],
  'CB-24': [(f) => { f['AGENTS.md'] = '# Agents\nno policy line here\n'; }],
  'CB-21': [() => {}, { evidence: { main: { completed: 10, success: 6, latestConclusion: 'success' } } }],
  'CB-22': [() => {}, { evidence: { prMedianWallMin: 30 }, budgetMin: 10 }],
  'CB-23': [() => {}, { evidence: { overlapNotCancelledRate: 0.4, pr: { n: 10 } } }],
};
for (const [key, [mutate, extra]] of Object.entries(NEG)) {
  const id = key.slice(0, 5);
  test(`negative ${key}: ${id} fails`, () => assert.equal(st(run(mutate, extra), id).status, 'FAIL', JSON.stringify(st(run(mutate, extra), id))));
}

test('positive edge cases: private by decision, shard threshold, tag release, selftest outcome, cache/artifact miss', () => {
  assert.equal(st(run(null, { repo: 'kiorly-erx-core', visibility: 'PRIVATE' }), 'CB-01').status, 'N-A');
  assert.equal(st(run(null, { evidence: { prMedianWallMin: 4 } }), 'CB-05').status, 'N-A');
  assert.equal(st(run((f) => { f['.github/workflows/release.yml'] = 'name: release\non:\n  push:\n    tags: ["v*.*.*"]\npermissions:\n  contents: write\njobs:\n  r:\n    runs-on: ubuntu-latest\n    timeout-minutes: 5\n    steps:\n      - run: npm pack\n'; }), 'CB-19').status, 'PASS');
  const rb = 'name: deploy\non:\n  workflow_dispatch:\n    inputs:\n      version:\n        required: true\npermissions:\n  contents: read\njobs:\n  d:\n    runs-on: ubuntu-latest\n    timeout-minutes: 5\n    steps:\n      - run: echo\n';
  assert.equal(st(run((f) => { f['.github/workflows/deploy.yml'] = rb; }), 'CB-19').status, 'PASS');
  assert.equal(st(run((f) => ci(f, (t) => t.replace('  test:\n', '  selftest:\n    runs-on: ubuntu-latest\n    timeout-minutes: 5\n    steps:\n      - id: neg\n        continue-on-error: true\n        run: exit 1\n      - run: test "${{ steps.neg.outcome }}" = failure\n  test:\n'))), 'CB-20').status, 'PASS');
  assert.equal(st(run((f) => ci(f, (t) => t.replace('  test:\n', '  dl:\n    runs-on: ubuntu-latest\n    timeout-minutes: 5\n    steps:\n      - uses: actions/download-artifact@v5\n        continue-on-error: true\n  test:\n'))), 'CB-20').status, 'PASS');
  assert.equal(st(run(null, { evidence: { prMedianWallMin: 10.5 }, budgetMin: 10 }), 'CB-22').status, 'PASS'); // within 10% / +1 min
});

test('in-repo equivalents: inline gitleaks job passes CB-08 but is a CB-13 duplicate; in-repo naming job passes CB-11', () => {
  const r = run((f) => ci(f, (t) => t.replace(/ {2}gitleaks:\n {4}uses: .*\n/, '  secrets:\n    runs-on: ubuntu-latest\n    timeout-minutes: 5\n    steps:\n      - run: curl -sSL https://example.invalid/gitleaks.tgz | tar xz\n').replace('test, guards, gitleaks,', 'test, guards, secrets,')
    .replace('      - uses: mshall/kiorly-workspace/.github/actions/naming-gate@' + SHA + '\n', '      - run: npm run naming:check\n')));
  assert.equal(st(r, 'CB-08').status, 'PASS'); assert.equal(st(r, 'CB-13').status, 'FAIL'); assert.equal(st(r, 'CB-11').status, 'PASS');
  assert.match(st(r, 'CB-11').detail, /in-repo naming/);
});

test('CB-24: missing AGENTS.md fails; wrong version fails; template line passes', () => {
  assert.equal(st(run((f) => { delete f['AGENTS.md']; }), 'CB-24').status, 'FAIL');
  assert.equal(st(run((f) => { f['AGENTS.md'] = 'GAOP v0.9 GLOBAL_AGENT_OPERATING_POLICY.md'; }), 'CB-24').status, 'FAIL');
  assert.equal(st(run(), 'CB-24').status, 'PASS');
  assert.equal(st(run((f) => { f['AGENTS.md'] = '- Policy: `_docs/governance/GLOBAL_AGENT_OPERATING_POLICY.md` (version 1.0). Read it.'; }), 'CB-24').status, 'PASS');
  assert.equal(st(run((f) => { f['AGENTS.md'] = 'GAOP v1.0\nsee GLOBAL_AGENT_OPERATING_POLICY.md'; }), 'CB-24').status, 'FAIL'); // version and file on different lines
});

test('precision: script text, summary writer and input-default timeout are not false FAILs; real ones still fail', () => {
  const add = (job) => (f) => ci(f, (t) => t.replace('  test:\n', job + '  test:\n'));
  const j = (body) => `  x:\n    runs-on: ubuntu-latest\n    timeout-minutes: 5\n    steps:\n${body}`;
  assert.equal(st(run(add(j("      - run: echo 'continue-on-error: true is only documented here'\n"))), 'CB-20').status, 'PASS');
  assert.equal(st(run(add(j("      - name: Write the table to the job summary\n        continue-on-error: true\n        run: node report.mjs | tee -a \"$GITHUB_STEP_SUMMARY\"\n"))), 'CB-20').status, 'PASS');
  assert.equal(st(run(add(j("      - name: tests\n        continue-on-error: true\n        run: npm test | tee -a \"$GITHUB_STEP_SUMMARY\"\n"))), 'CB-20').status, 'FAIL');
  const lib = 'name: lib\non:\n  workflow_call:\n    inputs:\n      timeout-minutes:\n        type: number\n        default: %D%\npermissions:\n  contents: read\njobs:\n  g:\n    runs-on: ubuntu-latest\n    timeout-minutes: ${{ inputs.timeout-minutes }}\n    steps:\n      - run: echo\n';
  assert.equal(st(run((f) => { f['.github/workflows/lib.yml'] = lib.replace('%D%', '15'); }), 'CB-15').status, 'PASS');
  assert.equal(st(run((f) => { f['.github/workflows/lib.yml'] = lib.replace('%D%', '90'); }), 'CB-15').status, 'FAIL');
});

test('duplicate-SHA evidence fails CB-17 even when triggers are filtered', () => {
  assert.equal(st(run(null, { evidence: { duplicateShaRate: 0.2 } }), 'CB-17').status, 'FAIL');
});

test('fail closed: no workflows at all fails every YAML-derived rule', () => {
  const r = checkRepo({ files: {}, repo: 'x', now: NOW });
  assert.ok(r.failures >= 18);
  assert.equal(st(r, 'CB-21').status, 'UNVERIFIED');
});

test('exemptions: valid one turns FAIL into EXEMPT; invalid ones are errors and never help', () => {
  const ex = (e) => (f) => { f['.kiorly-ci-baseline.json'] = JSON.stringify({ requiredJobs: [], exemptions: [e] }); f['.github/dependabot.yml'] = 'version: 2\nupdates: []\n'; };
  const good = { id: 'CB-07', reason: 'Dependabot config lands with the next dependency PR', owner: 'agent-x', approvedBy: 'coordinator', expires: '2027-02-01' };
  const r = run(ex(good)); assert.equal(st(r, 'CB-07').status, 'EXEMPT'); assert.equal(r.exemptionErrors.length, 0);
  for (const [bad, why] of [[{ ...good, id: 'CB-08' }, 'not exemptible'], [{ ...good, id: 'CB-01' }, 'PRIVATE_BY_DECISION'], [{ ...good, reason: 'short' }, 'reason'], [{ ...good, approvedBy: 'me' }, 'approvedBy'], [{ ...good, expires: '2026-12-01' }, 'expired'], [{ ...good, expires: '2027-12-01' }, '90 days'], [{ ...good, owner: '' }, 'owner']]) {
    const rr = run(ex(bad)); assert.equal(st(rr, 'CB-07').status, 'FAIL', why); assert.ok(rr.exemptionErrors.some((m) => m.includes(why)), `${why}: ${rr.exemptionErrors}`); assert.ok(rr.failures > 0);
  }
  assert.ok(loadExemptions({ '.kiorly-ci-baseline.json: bad': '' , '.kiorly-ci-baseline.json': '{nope' }, NOW).errors.length > 0);
  const stale = run((f) => { f['.kiorly-ci-baseline.json'] = JSON.stringify({ requiredJobs: [], exemptions: [{ ...good, id: 'CB-06' }] }); });
  assert.match(st(stale, 'CB-06').detail, /stale exemption/);
});

test('trailing comments on timeout-minutes and if are not part of the value (false FAIL fixed)', () => {
  const r = run((f) => ci(f, (t) => t.replace('timeout-minutes: 20', 'timeout-minutes: 20   # P95 about 7 min')));
  assert.equal(st(r, 'CB-15').status, 'PASS');
  assert.equal(st(run((f) => ci(f, (t) => t.replace('timeout-minutes: 20', 'timeout-minutes: 90   # too long'))), 'CB-15').status, 'FAIL');
});

test('parser: block needs, flow needs, inline concurrency, flow-style on', () => {
  const w = parseWorkflow('a.yml', 'name: x\non: [push, pull_request]\nconcurrency: ci-${{ github.ref }}\njobs:\n  a:\n    runs-on: u\n    needs:\n      - b\n      - c\n  b:\n    needs: [c]\n    uses: o/r/.github/workflows/w.yml@v1\n');
  assert.deepEqual(w.jobs.a.needs, ['b', 'c']); assert.deepEqual(w.jobs.b.needs, ['c']); assert.ok(w.trig('push') && w.trig('pull_request') && w.isCI);
});

test('evidence: primary workflow, overlap, duplicate SHA, cancelled counted, medians', () => {
  const t = (m) => `2026-12-20T10:${String(m).padStart(2, '0')}:00Z`;
  const r = (o) => ({ workflowName: 'ci', status: 'completed', conclusion: 'success', event: 'pull_request', headBranch: 'b', headSha: 'a', createdAt: t(0), startedAt: t(0), updatedAt: t(10), ...o });
  const pr = [r({ headSha: 's1', createdAt: t(0), startedAt: t(0), updatedAt: t(20) }), r({ headSha: 's2', createdAt: t(5), startedAt: t(5), updatedAt: t(12) }), r({ headSha: 's3', conclusion: 'cancelled' })];
  const main = [r({ event: 'push', headBranch: 'main', headSha: 's1' }), r({ event: 'push', headBranch: 'main', headSha: 'm2', conclusion: 'failure' }), { ...r({ event: 'push', headBranch: 'main' }), workflowName: 'deploy' }];
  const s = summarize(main, pr);
  assert.equal(s.primaryWorkflow, 'ci');
  assert.equal(s.main.completed, 2); assert.equal(s.main.success, 1); assert.equal(s.main.latestConclusion, 'success');
  assert.equal(s.pr.cancelled, 1); assert.equal(s.overlapNotCancelledRate, 0.5); // s1 finished at 20 while s2 (newer) started at 5
  assert.equal(s.duplicateShaRate, 0.25); // s1 has push and pull_request, 4 distinct shas in sample (s1,s2,s3,m2)
  assert.equal(primaryWorkflow([], [], 'x'), null);
  assert.equal(primaryWorkflow(main, pr, 'deploy'), 'deploy');
});

test('CLI: bad fixture fails with --enforce (exit 1), bootstrap output passes (exit 0), usage error exits 2', () => {
  const node = (args, cwd) => spawnSync(process.execPath, [path.join(root, 'tools/ci-baseline/check.mjs'), ...args], { encoding: 'utf8', cwd });
  const bad = node([path.join(here, '../fixtures/bad'), '--repo', 'bad', '--enforce']);
  assert.equal(bad.status, 1, bad.stdout); assert.match(bad.stdout, /CB-06 FAIL/); assert.match(bad.stdout, /CB-18 FAIL/); assert.match(bad.stdout, /CB-20 FAIL/);
  assert.equal(node([path.join(here, '../fixtures/bad'), '--repo', 'bad']).status, 0); // shadow
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cib-'));
  const boot = spawnSync('bash', [path.join(tpl, 'bootstrap.sh'), path.join(dir, 'repo'), SHA], { encoding: 'utf8' });
  assert.equal(boot.status, 0, boot.stderr);
  fs.writeFileSync(path.join(dir, 'repo/package.json'), '{"scripts":{"test":"x"}}');
  const ok = node([path.join(dir, 'repo'), '--repo', 'repo', '--enforce']);
  assert.equal(ok.status, 0, ok.stdout); fs.rmSync(dir, { recursive: true, force: true });
  assert.equal(node([]).status, 2);
  assert.equal(node(['--print-checklist']).status, 0);
  const c = collect(path.join(here, '../fixtures/bad')); assert.ok('.github/workflows/ci.yml' in c.files);
});
