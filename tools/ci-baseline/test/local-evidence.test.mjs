import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkRepo } from '../check.mjs';
import { LOCAL_CI_BY_DECISION, NON_EXEMPTIBLE, PRIVATE_BY_DECISION } from '../requirements.mjs';
import { LOCAL_STEP_MAP, LOCAL_REPLACES, INVALID_EVIDENCE, LOCAL_CI_BANNER } from '../local-evidence.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const tpl = path.join(root, '_templates/kiorly-repo-template');
const HEAD = 'a'.repeat(40); const OTHER = 'b'.repeat(40);
const NOW = Date.parse('2026-12-26T12:00:00Z');
const REPO = 'kiorly-erx-core'; // a slug that is already private by decision; the shipped local registry stays empty, tests inject their own
const decision = (o = {}) => ({ reason: 'fixture decision for the checker tests', owner: 'agent-x', approvedBy: 'coordinator', expires: '2027-02-01', ...o });
const REG = { [REPO]: decision() };
const good = () => JSON.parse(fs.readFileSync(path.join(here, '../fixtures/local-evidence/good-evidence.json'), 'utf8').replaceAll('LOCAL_CI_SHA', HEAD));
const read = (p) => fs.readFileSync(p, 'utf8').replaceAll('KIORLY_CI_SHA', '0123456789abcdef0123456789abcdef01234567');
const baseFiles = () => ({
  '.github/workflows/ci.yml': read(path.join(tpl, '.github/workflows/ci.yml')),
  '.github/workflows/security-scan.yml': read(path.join(tpl, '.github/workflows/security-scan.yml')),
  '.github/dependabot.yml': read(path.join(tpl, '.github/dependabot.yml')),
  '.gitleaks.toml': 'x', '.kiorly-naming-ceiling.json': '{"ceiling":0}', '.dup-watch.baseline.json': '{}',
  '.kiorly-ci-baseline.json': read(path.join(tpl, '.kiorly-ci-baseline.json')), 'package.json': '{"scripts":{"test":"x"}}', 'AGENTS.md': read(path.join(tpl, 'AGENTS.md')),
});
// local-mode run: registered repo, flag given, clean tree at HEAD
const run = ({ mutate, ev = good(), files = baseFiles, ...o } = {}) => {
  const f = files(); mutate?.(f);
  if (typeof ev === 'function') ev = ev(good());
  return checkRepo({ files: f, tree: Object.keys(f), repo: REPO, visibility: 'PRIVATE', now: NOW, localEvidence: ev, headSha: HEAD, treeDirty: false, localRegistry: REG, ...o });
};
const plain = (o = {}) => { const f = baseFiles(); return checkRepo({ files: f, tree: Object.keys(f), repo: REPO, visibility: 'PRIVATE', now: NOW, ...o }); };
const st = (r, id) => r.results.find((x) => x.id === id);
const step = (ev, cid) => ev.steps.find((s) => s.checkId === cid);
const noWorkflows = () => { const f = baseFiles(); for (const k of Object.keys(f)) if (k.startsWith('.github/workflows/')) delete f[k]; return f; };

test('the shipped registry is empty and the mapping table never touches non-exemptible ids', () => {
  assert.deepEqual(LOCAL_CI_BY_DECISION, {});
  assert.deepEqual(LOCAL_REPLACES, ['CB-02', 'CB-03', 'CB-09', 'CB-10', 'CB-11', 'CB-12']);
  for (const id of NON_EXEMPTIBLE) assert.ok(!(id in LOCAL_STEP_MAP), id);
  assert.deepEqual(NON_EXEMPTIBLE, ['CB-08', 'CB-14', 'CB-20', 'CB-21']);
});

test('1 unregistered repo without the flag: result is unchanged (same shape, no local keys)', () => {
  const a = plain({ repo: 'kiorly-demo', visibility: 'PUBLIC' }); const b = plain({ repo: 'kiorly-demo', visibility: 'PUBLIC', localRegistry: REG });
  assert.deepEqual(a, b); assert.deepEqual(Object.keys(a), ['repo', 'results', 'exemptionErrors', 'failures']);
});

test('2 registered but no --local-evidence flag: hosted checks stay in force, result identical to no registry', () => {
  const noFlag = plain({ localRegistry: REG, headSha: HEAD, treeDirty: false });
  assert.deepEqual(noFlag, plain()); assert.equal(noFlag.localCi, undefined);
  const f = baseFiles(); delete f['.github/workflows/security-scan.yml'];
  assert.equal(st(checkRepo({ files: f, tree: Object.keys(f), repo: REPO, visibility: 'PRIVATE', now: NOW, localRegistry: REG }), 'CB-09').status, 'FAIL');
});

test('3 flag but repo not registered: refused loudly, hosted results untouched, run fails', () => {
  const r = run({ localRegistry: {} });
  assert.equal(r.localCi.active, false); assert.match(r.localCi.errors[0], /not in LOCAL_CI_BY_DECISION/); assert.equal(r.localCi.banner, LOCAL_CI_BANNER);
  const base = plain({ localRegistry: {} });
  assert.deepEqual(r.results, base.results); assert.equal(r.failures, base.failures + 1);
  const shipped = checkRepo({ files: baseFiles(), repo: REPO, visibility: 'PRIVATE', now: NOW, localEvidence: good(), headSha: HEAD, treeDirty: false }); // real (empty) registry
  assert.equal(shipped.localCi.active, false);
});

test('4 happy path: replaces exactly CB-02/03/09/10/11/12, says so loudly, details carry the not-hosted-CI label', () => {
  const r = run({ files: noWorkflows });
  assert.equal(r.localCi.active, true); assert.equal(r.localCi.banner, 'LOCAL_CI_BY_DECISION: not a hosted-CI equivalent');
  for (const id of LOCAL_REPLACES) { assert.equal(st(r, id).status, 'PASS', JSON.stringify(st(r, id))); assert.match(st(r, id).detail, /LOCAL_CI_BY_DECISION \(not hosted CI\)/); }
});

test('5 happy path does not change any requirement outside the six (compared with the same repo without the mode)', () => {
  const f = noWorkflows(); const mk = (o) => checkRepo({ files: f, tree: Object.keys(f), repo: REPO, visibility: 'PRIVATE', now: NOW, ...o });
  const withMode = mk({ localEvidence: good(), headSha: HEAD, treeDirty: false, localRegistry: REG }); const without = mk({});
  for (const x of withMode.results) if (!LOCAL_REPLACES.includes(x.id)) assert.deepEqual(x, st(without, x.id), x.id);
});

test('6 wrong sha (record for another commit) fails all six', () => {
  const r = run({ ev: (e) => { e.sha = OTHER; return e; } });
  for (const id of LOCAL_REPLACES) { assert.equal(st(r, id).status, 'FAIL'); assert.match(st(r, id).detail, /repository HEAD/); }
  const r2 = run({ ev: (e) => { step(e, 'forbidden-words').sha = OTHER; return e; } });
  assert.equal(st(r2, 'CB-11').status, 'FAIL'); assert.match(st(r2, 'CB-11').detail, /sha does not equal/);
  assert.equal(st(run({ headSha: null }), 'CB-11').status, 'FAIL');
});

test('7 dirty tree fails all six (checkout dirty, record treeClean false, or step treeClean false)', () => {
  for (const r of [run({ treeDirty: true }), run({ treeDirty: null }), run({ ev: (e) => { e.treeClean = false; return e; } })]) for (const id of LOCAL_REPLACES) assert.equal(st(r, id).status, 'FAIL');
  const r = run({ ev: (e) => { step(e, 'dup-watch').treeClean = false; return e; } });
  assert.equal(st(r, 'CB-12').status, 'FAIL'); assert.equal(st(r, 'CB-11').status, 'PASS');
});

test('8 a missing mapped step fails exactly the requirements that need it; duplicates fail too', () => {
  const need = { 'unit-tests': ['CB-02', 'CB-03', 'CB-10', 'CB-12'], 'dependency-licenses': ['CB-10'], 'dependency-audit': ['CB-10'], 'forbidden-words': ['CB-11'], 'dup-watch': ['CB-12'], 'scheduled-local-scan': ['CB-09'] };
  for (const [cid, ids] of Object.entries(need)) {
    const r = run({ ev: (e) => { e.steps = e.steps.filter((s) => s.checkId !== cid); return e; } });
    for (const id of LOCAL_REPLACES) assert.equal(st(r, id).status, ids.includes(id) ? 'FAIL' : 'PASS', `${cid} -> ${id}`);
  }
  const d = run({ ev: (e) => { e.steps.push({ ...step(e, 'forbidden-words') }); return e; } });
  assert.equal(st(d, 'CB-11').status, 'FAIL'); assert.match(st(d, 'CB-11').detail, /duplicate/);
  for (const bad of [{}, { steps: 'x' }, INVALID_EVIDENCE, null, [], 'text']) assert.equal(st(run({ ev: bad }), 'CB-02').status, 'FAIL', JSON.stringify(bad));
});

test('9 a mapped step with status FAIL or NOT_RUN fails', () => {
  for (const status of ['FAIL', 'NOT_RUN', 'pass', undefined]) {
    const r = run({ ev: (e) => { step(e, 'forbidden-words').status = status; return e; } });
    assert.equal(st(r, 'CB-11').status, 'FAIL', String(status)); assert.equal(st(r, 'CB-10').status, 'PASS');
  }
});

test('10 non-zero or missing exitCode fails even when the status string says PASS', () => {
  for (const code of [1, 2, '0', null, undefined]) {
    const r = run({ ev: (e) => { const s = step(e, 'unit-tests'); if (code === undefined) delete s.exitCode; else s.exitCode = code; return e; } });
    for (const id of ['CB-02', 'CB-03', 'CB-10', 'CB-12']) assert.equal(st(r, id).status, 'FAIL', `${code} ${id}`);
  }
});

test('11 forged record: outputSha256 absent or malformed, command, toolVersion, startedAt missing all fail', () => {
  const kill = (k, v) => run({ ev: (e) => { const s = step(e, 'forbidden-words'); if (v === undefined) delete s[k]; else s[k] = v; return e; } });
  for (const [k, v] of [['outputSha256', undefined], ['outputSha256', 'abc'], ['outputSha256', 'G'.repeat(64)], ['command', undefined], ['command', '  '], ['toolVersion', undefined], ['startedAt', undefined], ['startedAt', 'not a date']]) assert.equal(st(kill(k, v), 'CB-11').status, 'FAIL', `${k}=${v}`);
  const g = run({ ev: (e) => { step(e, 'gitleaks-tree').toolVersion = null; return e; } }); // gitleaks steps need a tool version, but they are not mapped to the six: no effect here
  assert.equal(st(g, 'CB-11').status, 'PASS');
});

test('12 non-exemptible CB-08/14/20/21 cannot be satisfied through the mode, even with perfect evidence', () => {
  const f = noWorkflows(); const mk = (o) => checkRepo({ files: f, tree: Object.keys(f), repo: REPO, visibility: 'PRIVATE', now: NOW, ...o });
  const r = mk({ localEvidence: good(), headSha: HEAD, treeDirty: false, localRegistry: REG }); const h = mk({});
  for (const id of ['CB-08', 'CB-14', 'CB-20']) { assert.equal(st(r, id).status, 'FAIL', id); assert.deepEqual(st(r, id), st(h, id)); }
  assert.equal(st(r, 'CB-21').status, 'UNVERIFIED'); assert.deepEqual(st(r, 'CB-21'), st(h, 'CB-21'));
  assert.ok(r.failures > 0);
  // an exemption file cannot launder them either
  f['.kiorly-ci-baseline.json'] = JSON.stringify({ requiredJobs: [], exemptions: ['CB-08', 'CB-14', 'CB-20', 'CB-21'].map((id) => ({ id, reason: 'twenty plus characters of reason', owner: 'o', approvedBy: 'founder', expires: '2027-01-30' })) });
  const e = mk({ localEvidence: good(), headSha: HEAD, treeDirty: false, localRegistry: REG });
  for (const id of ['CB-08', 'CB-14', 'CB-20']) assert.equal(st(e, id).status, 'FAIL'); assert.equal(e.exemptionErrors.length, 4);
});

test('13 CB-01: a registered repo outside PRIVATE_BY_DECISION fails; so does PUBLIC visibility in the mode', () => {
  const r = run({ repo: 'kiorly-demo', localRegistry: { 'kiorly-demo': decision() } });
  assert.equal(st(r, 'CB-01').status, 'FAIL'); assert.match(st(r, 'CB-01').detail, /PRIVATE_BY_DECISION/); assert.equal(r.localCi.active, true);
  assert.equal(st(run({ visibility: 'PUBLIC' }), 'CB-01').status, 'FAIL');
  assert.equal(st(run(), 'CB-01').status, 'N-A'); assert.ok(PRIVATE_BY_DECISION[REPO]);
});

test('14 expired decision: mode is not applied, error reported, hosted results stay, run fails', () => {
  const r = run({ localRegistry: { [REPO]: decision({ expires: '2026-12-01' }) } });
  assert.equal(r.localCi.active, false); assert.match(r.localCi.errors[0], /expired/);
  assert.deepEqual(r.results, plain().results); assert.ok(r.failures > plain().failures);
});

test('15 approver must be coordinator or founder; owner, reason and the 90 day cap are enforced', () => {
  for (const [bad, why] of [[{ approvedBy: 'me' }, 'approvedBy'], [{ approvedBy: undefined }, 'approvedBy'], [{ owner: '' }, 'owner'], [{ reason: 'short' }, 'reason'], [{ expires: '2027-12-01' }, '90 days'], [{ expires: 'soon' }, 'ISO date']]) {
    const r = run({ localRegistry: { [REPO]: decision(bad) } });
    assert.equal(r.localCi.active, false, why); assert.match(r.localCi.errors[0], new RegExp(why)); assert.equal(st(r, 'CB-11').status, plain().results.find((x) => x.id === 'CB-11').status);
  }
  for (const who of ['coordinator', 'founder']) assert.equal(run({ localRegistry: { [REPO]: decision({ approvedBy: who }) } }).localCi.active, true);
});

test('16 registry lookup is own-property only (no prototype keys)', () => {
  const r = run({ repo: 'constructor', localRegistry: {} });
  assert.equal(r.localCi.active, false);
});

// ---- CLI ----
const cli = (args, cwd) => spawnSync(process.execPath, [path.join(root, 'tools/ci-baseline/check.mjs'), ...args], { encoding: 'utf8', cwd });
const git = (dir, ...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...a], { encoding: 'utf8' }).trim();
function repoDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lci-')); git(dir, 'init', '-q'); fs.writeFileSync(path.join(dir, 'a.txt'), 'x'); git(dir, 'add', '.'); git(dir, 'commit', '-qm', 'init', '--no-gpg-sign'); return dir;
}

test('17 CLI: with the shipped (empty) registry the flag is refused loudly and --enforce exits 1; without the flag no banner', () => {
  const dir = repoDir(); const head = git(dir, 'rev-parse', 'HEAD');
  const evp = path.join(dir, '..', `lci-ev-${head.slice(0, 8)}.json`); fs.writeFileSync(evp, JSON.stringify(good()).replaceAll(HEAD, head));
  const a = cli([dir, '--repo', REPO, '--visibility', 'PRIVATE', '--local-evidence', evp, '--enforce']);
  assert.equal(a.status, 1, a.stdout); assert.match(a.stdout, /LOCAL_CI_BY_DECISION: not a hosted-CI equivalent/); assert.match(a.stdout, /mode NOT applied/); assert.match(a.stdout, /LOCAL-CI-ERROR .*not in LOCAL_CI_BY_DECISION/);
  const b = cli([dir, '--repo', REPO, '--visibility', 'PRIVATE']);
  assert.doesNotMatch(b.stdout, /LOCAL_CI_BY_DECISION/); assert.equal(b.status, 0);
  const c = cli([dir, '--repo', REPO, '--local-evidence', path.join(dir, 'missing.json'), '--json']);
  assert.equal(JSON.parse(c.stdout).localCi.active, false);
  fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(evp, { force: true });
});

test('18 CLI: git state is read from the checkout (HEAD sha, dirty tree)', async () => {
  const { gitState } = await import('../check.mjs');
  const dir = repoDir(); const head = git(dir, 'rev-parse', 'HEAD');
  assert.deepEqual(gitState(dir), { headSha: head, treeDirty: false });
  fs.writeFileSync(path.join(dir, 'new.txt'), 'u'); assert.equal(gitState(dir).treeDirty, true); // untracked counts
  assert.deepEqual(gitState(path.join(dir, 'nope')), { headSha: null, treeDirty: null });
  fs.rmSync(dir, { recursive: true, force: true });
});
