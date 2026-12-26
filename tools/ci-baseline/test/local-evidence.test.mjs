import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkRepo } from '../check.mjs';
import { LOCAL_CI_BY_DECISION, NON_EXEMPTIBLE, PRIVATE_BY_DECISION } from '../requirements.mjs';
import { LOCAL_STEP_MAP, LOCAL_REPLACES, INVALID_EVIDENCE, LOCAL_CI_BANNER, LOCAL_REQUIRED_STEPS, recordDigest, slugOf, PASS_LOCAL, loadEvidenceFile, defaultEvidenceRoot } from '../local-evidence.mjs';
const PL = PASS_LOCAL;

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const tpl = path.join(root, '_templates/kiorly-repo-template');
const HEAD = 'a'.repeat(40); const OTHER = 'b'.repeat(40);
const NOW = Date.parse('2026-12-26T12:00:00Z');
const REPO = 'kiorly-erx-core'; // a slug that is already private by decision; the shipped local registry stays empty, tests inject their own
const decision = (o = {}) => ({ reason: 'fixture decision for the checker tests', owner: 'agent-x', approvedBy: 'coordinator', expires: '2027-02-01', ...o });
const REG = { [REPO]: decision() };
const seal = (e) => ({ ...e, evidenceSha256: recordDigest(e) });
const good = () => seal(JSON.parse(fs.readFileSync(path.join(here, '../fixtures/local-evidence/good-evidence.json'), 'utf8').replaceAll('LOCAL_CI_SHA', HEAD)));
const read = (p) => fs.readFileSync(p, 'utf8').replaceAll('KIORLY_CI_SHA', '0123456789abcdef0123456789abcdef01234567');
const baseFiles = () => ({
  '.github/workflows/ci.yml': read(path.join(tpl, '.github/workflows/ci.yml')),
  '.github/workflows/security-scan.yml': read(path.join(tpl, '.github/workflows/security-scan.yml')),
  '.github/dependabot.yml': read(path.join(tpl, '.github/dependabot.yml')),
  '.gitleaks.toml': 'x', '.kiorly-naming-ceiling.json': '{"ceiling":0}', '.dup-watch.baseline.json': '{}',
  '.kiorly-ci-baseline.json': read(path.join(tpl, '.kiorly-ci-baseline.json')), 'package.json': '{"scripts":{"test":"x"}}', 'AGENTS.md': read(path.join(tpl, 'AGENTS.md')),
});
// local-mode run: registered repo, flag given, clean tree at HEAD
const run = ({ mutate, ev = good(), files = baseFiles, raw = false, ...o } = {}) => {
  const f = files(); mutate?.(f);
  if (typeof ev === 'function') { ev = ev(good()); if (!raw) ev = seal(ev); } // mutations are re-sealed unless a test is about the digest itself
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
  for (const id of LOCAL_REPLACES) { assert.equal(st(r, id).status, PL, JSON.stringify(st(r, id))); assert.match(st(r, id).detail, /LOCAL_CI_BY_DECISION \(not hosted CI\)/); }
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
  assert.equal(st(r, 'CB-12').status, 'FAIL'); assert.equal(st(r, 'CB-11').status, PL);
});

test('8 a missing mapped step fails exactly the requirements that need it; duplicates fail too', () => {
  const full = (cid) => (LOCAL_REQUIRED_STEPS.includes(cid) ? ['CB-02', 'CB-03'] : []);
  const need = { 'unit-tests': ['CB-10', 'CB-12'], 'dependency-licenses': ['CB-10'], 'dependency-audit': ['CB-10'], 'forbidden-words': ['CB-11'], 'dup-watch': ['CB-12'], 'no-package-imports-under-src': ['CB-12'], 'scheduled-local-scan': ['CB-09'] };
  for (const cid of Object.keys(need)) need[cid] = [...need[cid], ...full(cid)];
  for (const [cid, ids] of Object.entries(need)) {
    const r = run({ ev: (e) => { e.steps = e.steps.filter((s) => s.checkId !== cid); return e; } });
    for (const id of LOCAL_REPLACES) assert.equal(st(r, id).status, ids.includes(id) ? 'FAIL' : PL, `${cid} -> ${id}`);
  }
  const d = run({ ev: (e) => { e.steps.push({ ...step(e, 'forbidden-words') }); return e; } });
  assert.equal(st(d, 'CB-11').status, 'FAIL'); assert.match(st(d, 'CB-11').detail, /duplicate/);
  for (const bad of [{}, { steps: 'x' }, INVALID_EVIDENCE, null, [], 'text']) assert.equal(st(run({ ev: bad }), 'CB-02').status, 'FAIL', JSON.stringify(bad));
});

test('9 a mapped step with status FAIL or NOT_RUN fails', () => {
  for (const status of ['FAIL', 'NOT_RUN', 'pass', undefined]) {
    const r = run({ ev: (e) => { step(e, 'forbidden-words').status = status; return e; } });
    assert.equal(st(r, 'CB-11').status, 'FAIL', String(status)); assert.equal(st(r, 'CB-10').status, PL);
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
  assert.equal(st(g, 'CB-11').status, PL);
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

// ================= follow-up (review fixes) =================
import { run as runCli, resolveNow } from '../check.mjs';
import { buildVerdict, MAX_EVIDENCE_BYTES, RESIDUE_ALLOWED, verifyVerdict } from '../local-evidence.mjs';
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
import crypto from 'node:crypto';

// a throwaway world: git checkout (clean, HEAD known) + injected evidence root with <repo>/PREFLIGHT_<head>.json
function world({ ev = (e) => e, registry = REG, repo = REPO, seal: doSeal = true } = {}) {
  const dir = repoDir(); const head = git(dir, 'rev-parse', 'HEAD');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lci-root-')); const edir = path.join(root, repo); fs.mkdirSync(edir);
  let rec = JSON.parse(JSON.stringify(good()).replaceAll(HEAD, head)); rec = ev(rec); if (doSeal) rec = seal(rec);
  const file = path.join(edir, `PREFLIGHT_${head}.json`); fs.writeFileSync(file, JSON.stringify(rec, null, 2) + '\n');
  const inject = { evidenceRoot: root, localRegistry: registry, checkerWorkspace: { commit: 'c'.repeat(40), dirty: false } };
  const args = [dir, '--repo', repo, '--visibility', 'PRIVATE', '--local-evidence', file];
  return { dir, head, root, edir, file, inject, args, done: () => { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(root, { recursive: true, force: true }); } };
}
const approved = (reg) => ({ [REPO]: decision(reg) });

test('F1 --now is ignored whenever --local-evidence is given (an expired decision stays expired)', () => {
  const w = world({ registry: approved({ expires: '2026-12-01' }) });
  try {
    const r = runCli([...w.args, '--now', '2026-11-20T00:00:00Z'], w.inject);
    assert.match(r.out, /mode NOT applied/); assert.match(r.out, /LOCAL-CI-ERROR .*expired/); assert.match(r.out, /NOTE --now is ignored/);
    const t = Date.now(); assert.ok(Math.abs(resolveNow(['--local-evidence', 'x', '--now', '2000-01-01']) - t) < 5000);
    assert.equal(resolveNow(['--now', '2000-01-01T00:00:00Z']), Date.parse('2000-01-01T00:00:00Z')); // plain runs keep today's behaviour
  } finally { w.done(); }
});

test('F2 passes are PASS-LOCAL with source:"local" in text and JSON; a local pass never shows as plain PASS; exit 0 note is printed', () => {
  const reg = approved({ expires: new Date(Date.now() + 30 * 86400000).toISOString() });
  const w = world({ registry: reg, ev: (e) => { e.createdAt = new Date().toISOString(); return e; } });
  try {
    const text = runCli(w.args, w.inject).out; const json = JSON.parse(runCli([...w.args, '--json'], w.inject).out);
    assert.match(text, /mode active/); assert.match(text, /CB-11 PASS-LOCAL \[source:local\]/); assert.match(text, /exit 0 never implies hosted CI/);
    for (const id of ['CB-02', 'CB-03', 'CB-10', 'CB-11', 'CB-12', 'CB-09']) { const x = json.results.find((q) => q.id === id); assert.equal(x.status, PL); assert.equal(x.source, 'local'); }
    assert.ok(json.results.filter((q) => q.status === 'PASS' && q.source).length === 0);
    assert.equal(json.localCi.hostedCi, false);
    assert.equal(json.results.find((q) => q.id === 'CB-08').source, undefined); // non-exemptible ids never carry the local marker
  } finally { w.done(); }
});

test('F3 record integrity: altered content, missing or wrong digest, unknown top-level fields, wrong schema all fail', () => {
  for (const [name, fn] of [['result altered after writing', (e) => { e.result = 'ALTERED'; return e; }], ['step altered', (e) => { step(e, 'unit-tests').ms = 1; return e; }],
    ['digest removed', (e) => { delete e.evidenceSha256; return e; }], ['digest wrong', (e) => { e.evidenceSha256 = '0'.repeat(64); return e; }],
    ['unknown field', (e) => { e.extra = 1; return seal(e); }], ['forged field', (e) => { e.forged = true; return seal(e); }], ['schema 1', (e) => { e.schema = 1; return seal(e); }]]) {
    const r = run({ ev: fn, raw: true }); for (const id of LOCAL_REPLACES) assert.equal(st(r, id).status, 'FAIL', `${name} ${id}`);
  }
  assert.equal(st(run({ ev: (e) => e, raw: true }), 'CB-11').status, PL);
});

test('F4 the phase-1 record must not contain a checker step (no self-reference); a FAILED one is refused too', () => {
  for (const status of ['FAIL', 'PASS', 'NOT_RUN']) {
    const r = run({ ev: (e) => { e.steps.push({ ...step(e, 'unit-tests'), checkId: 'ci-baseline-checker', name: 'CI baseline checker', status }); return e; } });
    for (const id of LOCAL_REPLACES) { assert.equal(st(r, id).status, 'FAIL'); assert.match(st(r, id).detail, /no self-reference/); }
  }
});

test('F5 phase 2 writes CHECKER_<sha>.json and VERDICT_<sha>.json, never touches the phase-1 file, and references both by hash', () => {
  const reg = approved({ expires: new Date(Date.now() + 30 * 86400000).toISOString(), expectedResidue: ['CB-08', 'CB-14', 'CB-20'] });
  const w = world({ registry: reg, ev: (e) => { e.createdAt = new Date().toISOString(); return e; } });
  try {
    const before = fs.readFileSync(w.file); const mtime = fs.statSync(w.file).mtimeMs;
    const r = runCli([...w.args, '--enforce'], w.inject);
    assert.equal(r.code, 1); assert.match(r.out, /wrote CHECKER_/);
    assert.deepEqual(fs.readFileSync(w.file), before); assert.equal(fs.statSync(w.file).mtimeMs, mtime);
    const c = JSON.parse(fs.readFileSync(path.join(w.edir, `CHECKER_${w.head}.json`), 'utf8')); const v = JSON.parse(fs.readFileSync(path.join(w.edir, `VERDICT_${w.head}.json`), 'utf8'));
    assert.equal(c.exitCode, 1); assert.equal(c.sha, w.head); assert.equal(c.checkerWorkspace.commit, 'c'.repeat(40)); assert.equal(c.evidenceFileSha256, sha(before)); assert.match(c.outputSha256, /^[0-9a-f]{64}$/);
    assert.ok(!c.args.some((a) => a.includes(w.root)), 'evidence directory path not recorded');
    assert.equal(v.phase1.fileSha256, sha(before)); assert.equal(v.checker.fileSha256, sha(fs.readFileSync(path.join(w.edir, `CHECKER_${w.head}.json`))));
    const { verdictSha256, ...body } = v; assert.equal(verdictSha256, sha(JSON.stringify(body))); assert.equal(v.notice, LOCAL_CI_BANNER);
    // the checker output hash matches what was printed before the "wrote" line
    assert.equal(c.outputSha256, sha(r.out.slice(0, r.out.indexOf('wrote CHECKER_'))));
    // re-running on a tampered phase-1 file refuses it and still never rewrites it
    const rec = JSON.parse(before.toString()); rec.result = 'ALTERED'; fs.writeFileSync(w.file, JSON.stringify(rec));
    assert.match(runCli(w.args, w.inject).out, /altered after writing/);
  } finally { w.done(); }
});

test('F6 unregistered or refused runs write no phase-2 files', () => {
  const w = world({ registry: {} });
  try { runCli(w.args, w.inject); assert.deepEqual(fs.readdirSync(w.edir), [`PREFLIGHT_${w.head}.json`]); } finally { w.done(); }
});

test('F7 verdict: expected residue is accepted only as a verdict, never as exit code or status; anything else is FAIL', () => {
  const mk = (failing, residue, errors = []) => buildVerdict({ repo: REPO, headSha: HEAD, entry: { expectedResidue: residue }, loaded: { file: `/x/PREFLIGHT_${HEAD}.json`, fileSha256: '1'.repeat(64), evidence: { evidenceSha256: '2'.repeat(64) } },
    result: { results: failing.map((id) => ({ id, status: 'FAIL' })), exemptionErrors: errors, localCi: { errors: [] } }, checkerFileSha256: '3'.repeat(64), checkerFileName: 'C.json', now: NOW });
  assert.equal(mk([], []).verdict, 'LOCAL_ONLY_PASS');
  assert.equal(mk(['CB-08', 'CB-14', 'CB-20'], ['CB-08', 'CB-14', 'CB-20']).verdict, 'LOCAL_ONLY_ACCEPTED_RESIDUE');
  assert.equal(mk(['CB-08', 'CB-14', 'CB-20', 'CB-11'], ['CB-08', 'CB-14', 'CB-20']).verdict, 'FAIL');
  assert.deepEqual(mk(['CB-08', 'CB-11'], ['CB-08']).unexpectedFailures, ['CB-11']);
  assert.equal(mk(['CB-08'], ['CB-08'], ['bad']).verdict, 'FAIL');
  assert.equal(mk(['CB-08'], []).verdict, 'FAIL');
});

test('F8 expectedResidue / requiredSteps in the decision are validated', () => {
  for (const bad of [['CB-01'], ['CB-02'], ['CB-11'], ['CB-99'], 'CB-08']) assert.equal(run({ localRegistry: approved({ expectedResidue: bad }) }).localCi.active, false, JSON.stringify(bad));
  assert.equal(run({ localRegistry: approved({ expectedResidue: ['CB-08', 'CB-14', 'CB-20', 'CB-09'] }) }).localCi.active, true); // the whole allow-list; CB-21 and everything else is refused (F16)
  assert.equal(run({ localRegistry: approved({ requiredSteps: ['Bad Slug'] }) }).localCi.active, false);
});

test('F9 evidence input is constrained: location, symlink, name, size, age, future date', () => {
  const w = world();
  try {
    const ok = loadEvidenceFile(w.file, { repo: REPO, root: w.root }); assert.equal(ok.ok, true);
    const other = fs.mkdtempSync(path.join(os.tmpdir(), 'lci-out-')); const outside = path.join(other, path.basename(w.file)); fs.copyFileSync(w.file, outside);
    assert.equal(loadEvidenceFile(outside, { repo: REPO, root: w.root }).ok, false); // outside the evidence directory
    const link = path.join(w.edir, `PREFLIGHT_${'d'.repeat(40)}.json`); fs.symlinkSync(outside, link);
    assert.match(loadEvidenceFile(link, { repo: REPO, root: w.root }).reason, /symlink/);
    const dirLink = path.join(w.root, 'linkdir'); fs.symlinkSync(other, dirLink);
    assert.equal(loadEvidenceFile(path.join(dirLink, path.basename(outside)), { repo: REPO, root: w.root }).ok, false); // directory symlink escape
    assert.equal(loadEvidenceFile(path.join(w.edir, '..', REPO, path.basename(w.file)), { repo: REPO, root: w.root }).ok, true); // `..` that resolves inside is the same real file
    assert.equal(loadEvidenceFile(path.join(w.edir, '..', path.basename(other), path.basename(w.file)), { repo: REPO, root: w.root }).ok, false);
    const bad = path.join(w.edir, 'notes.json'); fs.writeFileSync(bad, '{}'); assert.match(loadEvidenceFile(bad, { repo: REPO, root: w.root }).reason, /PREFLIGHT_/);
    const mism = path.join(w.edir, `PREFLIGHT_${'e'.repeat(40)}.json`); fs.copyFileSync(w.file, mism); assert.match(loadEvidenceFile(mism, { repo: REPO, root: w.root }).reason, /name sha/);
    const big = path.join(w.edir, `PREFLIGHT_${'f'.repeat(40)}.json`); fs.writeFileSync(big, Buffer.alloc(MAX_EVIDENCE_BYTES + 1, 32)); assert.match(loadEvidenceFile(big, { repo: REPO, root: w.root }).reason, /larger/);
    for (const r of ['..', '.', 'a/b', '']) assert.equal(loadEvidenceFile(w.file, { repo: r, root: w.root }).ok, false, r);
    assert.equal(loadEvidenceFile(path.join(w.edir, 'missing'), { repo: REPO, root: w.root }).ok, false);
    fs.rmSync(other, { recursive: true, force: true });
  } finally { w.done(); }
  // no env or CLI way to move the root: the default is the account's own directory
  const home = process.env.HOME; process.env.HOME = '/nonexistent-home';
  try { assert.ok(defaultEvidenceRoot().endsWith(`${path.sep}.kiorly-evidence`)); assert.ok(!defaultEvidenceRoot().startsWith('/nonexistent-home')); } finally { process.env.HOME = home; }
});

test('F10 stale or future-dated records fail (max age, createdAt)', () => {
  assert.equal(st(run({ ev: (e) => { e.createdAt = '2026-12-10T00:00:00Z'; return e; } }), 'CB-11').status, 'FAIL');
  assert.equal(st(run({ ev: (e) => { e.createdAt = '2026-12-26T13:00:00Z'; return e; } }), 'CB-11').status, 'FAIL');
  assert.equal(st(run({ ev: (e) => { e.createdAt = 'nope'; return e; } }), 'CB-11').status, 'FAIL');
});

test('F11 CB-02/CB-03 need the whole step list: any failing or missing step fails them, mapped-only ids stay independent', () => {
  for (const cid of LOCAL_REQUIRED_STEPS) {
    const r = run({ ev: (e) => { e.steps = e.steps.filter((s) => s.checkId !== cid); return e; } });
    for (const id of ['CB-02', 'CB-03']) assert.equal(st(r, id).status, 'FAIL', `${cid} ${id}`);
  }
  const extra = run({ ev: (e) => { e.steps.push({ ...step(e, 'forbidden-words'), checkId: 'extra-generic-check', status: 'FAIL', exitCode: 1 }); return e; } });
  assert.equal(st(extra, 'CB-02').status, 'FAIL'); assert.equal(st(extra, 'CB-11').status, PL);
  const req = run({ localRegistry: approved({ requiredSteps: ['extra-generic-check'] }) });
  assert.equal(st(req, 'CB-02').status, 'FAIL'); assert.match(st(req, 'CB-02').detail, /required step extra-generic-check missing/);
  assert.match(LOCAL_STEP_MAP['CB-02'].what, /NOT verified/);
});

test('F12 checkId slugs are derived from real step names and fail on drift', () => {
  const names = JSON.parse(fs.readFileSync(path.join(here, '../fixtures/local-evidence/step-names.json'), 'utf8')).steps;
  for (const n of names) assert.equal(slugOf(n.name), n.checkId, n.name);
  const known = new Set(names.map((n) => n.checkId));
  for (const id of LOCAL_REQUIRED_STEPS) assert.ok(known.has(id), `required step ${id} not in the real step-name list`);
  for (const m of Object.values(LOCAL_STEP_MAP)) for (const g of m.groups) for (const id of g) assert.ok(known.has(id) || id === 'scheduled-local-scan', id);
  // optional: compare with a real local record when one is supplied (never required, never by the checker itself)
  const real = process.env.G1_DRIFT_RECORD;
  if (real && fs.existsSync(real)) {
    const rec = JSON.parse(fs.readFileSync(real, 'utf8')); const have = new Set(rec.steps.map((s) => s.checkId));
    for (const id of LOCAL_REQUIRED_STEPS) assert.ok(have.has(id), `real record lacks ${id}`);
    for (const s of rec.steps) assert.equal(slugOf(s.name), s.checkId); assert.equal(recordDigest(rec), rec.evidenceSha256);
  }
});

test('F13 CB-01 registry lookups are own-property only (constructor / __proto__ are not private by decision)', () => {
  for (const repo of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) {
    const r = checkRepo({ files: baseFiles(), repo, visibility: 'PRIVATE', now: NOW });
    assert.equal(st(r, 'CB-01').status, 'FAIL', repo);
  }
  assert.equal(st(checkRepo({ files: baseFiles(), repo: 'kiorly-erx-core', visibility: 'PRIVATE', now: NOW }), 'CB-01').status, 'N-A');
});

test('F14 CB-01 fails on PUBLIC visibility in the mode (documented), and PRIVATE_BY_DECISION is required', () => {
  const r = run({ visibility: 'PUBLIC' }); assert.equal(st(r, 'CB-01').status, 'FAIL'); assert.match(st(r, 'CB-01').detail, /PRIVATE/);
  const readme = fs.readFileSync(path.join(here, '../README.md'), 'utf8');
  for (const needle of ['PASS-LOCAL', 'exit 0 never implies hosted CI', 'PUBLIC', 'expectedResidue', 'CB-08', 'CB-14', 'CB-20', 'phase 1', 'phase 2']) assert.ok(readme.includes(needle), needle);
});

test('F15 non-exemptible ids stay hosted-only even in the full two-phase flow', () => {
  const reg = approved({ expires: new Date(Date.now() + 30 * 86400000).toISOString() });
  const w = world({ registry: reg, ev: (e) => { e.createdAt = new Date().toISOString(); return e; } });
  try {
    const json = JSON.parse(runCli([...w.args, '--json'], w.inject).out);
    for (const id of ['CB-08', 'CB-14', 'CB-20']) assert.equal(json.results.find((q) => q.id === id).status, 'FAIL');
    assert.equal(json.results.find((q) => q.id === 'CB-21').status, 'UNVERIFIED'); assert.ok(json.failures > 0);
  } finally { w.done(); }
});

// ================= final review fixes: verifier, stale verdict, unverifiedIds, residue allow-list =================
const fresh = () => new Date().toISOString();
const soon = () => new Date(Date.now() + 30 * 86400000).toISOString();
// world with the compliant template committed in the checkout, so only the local mapping decides the outcome
function tworld({ residue = [], mutateFiles, registry } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lci-t-')); git(dir, 'init', '-q');
  const f = baseFiles(); mutateFiles?.(f);
  for (const [k, v] of Object.entries(f)) { fs.mkdirSync(path.dirname(path.join(dir, k)), { recursive: true }); fs.writeFileSync(path.join(dir, k), v); }
  git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'init', '--no-gpg-sign'); const head = git(dir, 'rev-parse', 'HEAD');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lci-root-')); const edir = path.join(root, REPO); fs.mkdirSync(edir);
  const rec = seal({ ...JSON.parse(JSON.stringify(good()).replaceAll(HEAD, head)), createdAt: fresh() });
  const file = path.join(edir, `PREFLIGHT_${head}.json`); fs.writeFileSync(file, JSON.stringify(rec, null, 2) + '\n');
  const reg = registry ?? approved({ expires: soon(), expectedResidue: residue });
  const inject = { evidenceRoot: root, localRegistry: reg, checkerWorkspace: { commit: 'c'.repeat(40), dirty: false } };
  const args = [dir, '--repo', REPO, '--visibility', 'PRIVATE', '--local-evidence', file];
  const vfile = path.join(edir, `VERDICT_${head}.json`);
  const verify = (inj = inject) => runCli([dir, '--repo', REPO, '--verify-verdict', vfile], inj);
  return { dir, head, root, edir, file, vfile, inject, args, reg, verify, rd: (n) => JSON.parse(fs.readFileSync(path.join(edir, n), 'utf8')), done: () => { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(root, { recursive: true, force: true }); } };
}
const rehash = (o) => { const { verdictSha256: _x, ...b } = o; return { ...b, verdictSha256: sha(JSON.stringify(b)) }; };

test('V1 --verify-verdict: a genuine verdict verifies (exit 0 for LOCAL_ONLY_PASS); mode banner printed', () => {
  const w = tworld();
  try {
    const r = runCli([...w.args], w.inject); assert.match(r.out, /wrote CHECKER_/);
    const v = JSON.parse(fs.readFileSync(w.vfile, 'utf8')); assert.equal(v.verdict, 'LOCAL_ONLY_PASS', JSON.stringify(v.failingIds)); assert.ok(Array.isArray(v.unverifiedIds) && v.unverifiedIds.includes('CB-21'));
    const c = w.verify(); assert.equal(c.code, 0, c.out); assert.match(c.out, /VERIFIED verdict LOCAL_ONLY_PASS/); assert.match(c.out, /not a hosted-CI equivalent/);
  } finally { w.done(); }
});

test('V2 a hand-edited verdict with a recomputed self-hash fails verification (the verdict must match what the CHECKER file supports)', () => {
  const w = tworld();
  try {
    // make a genuinely failing run: evidence step FAIL
    const rec = JSON.parse(fs.readFileSync(w.file, 'utf8')); step(rec, 'unit-tests').status = 'FAIL'; step(rec, 'unit-tests').exitCode = 1; fs.writeFileSync(w.file, JSON.stringify(seal(rec), null, 2) + '\n');
    runCli(w.args, w.inject); const v = w.rd(`VERDICT_${w.head}.json`); assert.equal(v.verdict, 'FAIL');
    const forged = rehash({ ...v, verdict: 'LOCAL_ONLY_PASS', failingIds: [], unexpectedFailures: [], errors: 0 });
    fs.writeFileSync(w.vfile, JSON.stringify(forged, null, 2));
    const c = w.verify(); assert.equal(c.code, 1); assert.match(c.out, /not what the CHECKER file supports/); assert.match(c.out, /NOT VERIFIED/);
    // without recomputing the self-hash it is caught too
    fs.writeFileSync(w.vfile, JSON.stringify({ ...v, verdict: 'LOCAL_ONLY_PASS' })); assert.match(w.verify().out, /verdictSha256 does not match/);
  } finally { w.done(); }
});

test('V3 the verdict hash covers the phase-1 and CHECKER file hashes; changing either file or the reference fails', () => {
  const w = tworld();
  try {
    runCli(w.args, w.inject); const orig = fs.readFileSync(w.vfile, 'utf8'); const v = JSON.parse(orig);
    const { verdictSha256, ...body } = v; assert.ok(JSON.stringify(body).includes(v.phase1.fileSha256) && JSON.stringify(body).includes(v.checker.fileSha256));
    // edit the CHECKER file
    const cf = path.join(w.edir, `CHECKER_${w.head}.json`); const ck = fs.readFileSync(cf, 'utf8'); fs.writeFileSync(cf, ck.replace('"exitCode": 0', '"exitCode": 7')); assert.match(w.verify().out, /CHECKER file hash does not match/);
    fs.writeFileSync(cf, ck);
    // edit the phase-1 file after phase 2
    const pf = w.file; const pk = fs.readFileSync(pf, 'utf8'); fs.writeFileSync(pf, pk.replace('"result": "OK"', '"result": "ALTERED"')); assert.match(w.verify().out, /phase-1 file hash no longer matches/);
    fs.writeFileSync(pf, pk);
    // reference changed in the verdict with a recomputed self-hash
    fs.writeFileSync(w.vfile, JSON.stringify(rehash({ ...v, phase1: { ...v.phase1, fileSha256: '0'.repeat(64) } }))); assert.equal(w.verify().code, 1);
    fs.writeFileSync(w.vfile, orig); assert.equal(w.verify().code, 0);
  } finally { w.done(); }
});

test('V4 verification binds the verdict to the checkout: HEAD moved, dirty tree, other repo, old verdict, changed registry', () => {
  const w = tworld();
  try {
    runCli(w.args, w.inject);
    fs.writeFileSync(path.join(w.dir, 'x.txt'), '1'); assert.match(w.verify().out, /dirty/); fs.rmSync(path.join(w.dir, 'x.txt'));
    git(w.dir, 'commit', '-q', '--allow-empty', '-m', 'next', '--no-gpg-sign'); assert.match(w.verify().out, /repository HEAD is/);
    git(w.dir, 'reset', '-q', '--hard', w.head); assert.equal(w.verify().code, 0);
    const v = JSON.parse(fs.readFileSync(w.vfile, 'utf8')); fs.writeFileSync(w.vfile, JSON.stringify(rehash({ ...v, createdAt: '2026-12-01T00:00:00.000Z' }))); assert.match(w.verify().out, /older than/);
    fs.writeFileSync(w.vfile, JSON.stringify(v));
    assert.match(w.verify({ ...w.inject, localRegistry: {} }).out, /not in LOCAL_CI_BY_DECISION/);
    assert.match(w.verify({ ...w.inject, localRegistry: approved({ expires: soon(), expectedResidue: ['CB-08'] }) }).out, /differs from the current registry entry/);
    assert.match(w.verify({ ...w.inject, localRegistry: approved({ expires: '2026-12-01' }) }).out, /decision no longer valid/);
    assert.equal(runCli([w.dir, '--repo', 'other-repo', '--verify-verdict', w.vfile], w.inject).code, 1);
    assert.equal(runCli([w.dir, '--repo', REPO, '--verify-verdict', path.join(w.dir, 'x')], w.inject).code, 1);
  } finally { w.done(); }
});

test('V5 accepted residue verifies, a FAIL verdict verifies as FAIL with exit 3 (never 0)', () => {
  const w = tworld({ residue: ['CB-08', 'CB-14', 'CB-20', 'CB-09'], mutateFiles: (f) => { f['.github/workflows/ci.yml'] = f['.github/workflows/ci.yml'].replace(/ {2}gitleaks:\n {4}uses: .*\n\n/, '').replace('test, guards, gitleaks,', 'test, guards,'); } });
  try {
    runCli(w.args, w.inject); const v = w.rd(`VERDICT_${w.head}.json`);
    assert.equal(v.verdict, 'LOCAL_ONLY_ACCEPTED_RESIDUE', JSON.stringify(v.failingIds)); assert.ok(v.failingIds.includes('CB-08')); assert.equal(w.verify().code, 0);
    const f = tworld(); try { const rec = JSON.parse(fs.readFileSync(f.file, 'utf8')); step(rec, 'forbidden-words').exitCode = 1; step(rec, 'forbidden-words').status = 'FAIL'; fs.writeFileSync(f.file, JSON.stringify(seal(rec))); runCli(f.args, f.inject);
      const c = f.verify(); assert.equal(c.code, 3); assert.match(c.out, /VERIFIED verdict FAIL/); } finally { f.done(); }
  } finally { w.done(); }
});

test('V6 evidence not loadable in phase 2: an older verdict for the same commit is overwritten with FAIL (and verifies as FAIL, exit 3)', () => {
  const w = tworld();
  try {
    runCli(w.args, w.inject); assert.equal(w.rd(`VERDICT_${w.head}.json`).verdict, 'LOCAL_ONLY_PASS');
    const out = path.join(os.tmpdir(), `PREFLIGHT_${w.head}.json`); fs.copyFileSync(w.file, out); // outside the evidence directory
    const r = runCli([w.dir, '--repo', REPO, '--visibility', 'PRIVATE', '--local-evidence', out], w.inject);
    assert.match(r.out, /wrote FAIL VERDICT_/); const v = w.rd(`VERDICT_${w.head}.json`); assert.equal(v.verdict, 'FAIL'); assert.equal(v.phase1, null); assert.equal(v.sha, w.head);
    const c = w.verify(); assert.equal(c.code, 3, c.out);
    // a symlinked path overwrites too, a missing file too
    runCli(w.args, w.inject); assert.equal(w.rd(`VERDICT_${w.head}.json`).verdict, 'LOCAL_ONLY_PASS');
    runCli([w.dir, '--repo', REPO, '--visibility', 'PRIVATE', '--local-evidence', path.join(w.edir, 'missing.json')], w.inject); assert.equal(w.rd(`VERDICT_${w.head}.json`).verdict, 'FAIL');
    fs.rmSync(out, { force: true });
  } finally { w.done(); }
});

test('V7 stale-verdict overwrite happens only when the mode applies (unregistered repo or invalid decision writes nothing)', () => {
  const w = tworld(); const stub = path.join(os.tmpdir(), `PREFLIGHT_${w.head}.json`);
  try {
    runCli(w.args, w.inject); const before = fs.readFileSync(w.vfile, 'utf8'); fs.copyFileSync(w.file, stub);
    for (const reg of [{}, approved({ expires: '2026-12-01' })]) { runCli([w.dir, '--repo', REPO, '--visibility', 'PRIVATE', '--local-evidence', stub], { ...w.inject, localRegistry: reg }); assert.equal(fs.readFileSync(w.vfile, 'utf8'), before); }
  } finally { fs.rmSync(stub, { force: true }); w.done(); }
});

test('V8 verdict lists unverifiedIds and the CHECKER file carries the per-requirement statuses the verdict is derived from', () => {
  const w = tworld();
  try { runCli(w.args, w.inject); const v = w.rd(`VERDICT_${w.head}.json`); const c = w.rd(`CHECKER_${w.head}.json`);
    assert.deepEqual(v.unverifiedIds, c.results.filter((x) => x.status === 'UNVERIFIED').map((x) => x.id)); assert.ok(v.unverifiedIds.includes('CB-21'));
    assert.equal(c.results.length, 24); assert.deepEqual(c.expectedResidue, v.expectedResidue); } finally { w.done(); }
});

test('V9 verdict path is constrained like evidence (outside root and symlink refused, wrong name refused)', () => {
  const w = tworld();
  try {
    runCli(w.args, w.inject); const copy = path.join(os.tmpdir(), `VERDICT_${w.head}.json`); fs.copyFileSync(w.vfile, copy);
    assert.equal(runCli([w.dir, '--repo', REPO, '--verify-verdict', copy], w.inject).code, 1); fs.rmSync(copy);
    const link = path.join(w.edir, `VERDICT_${'9'.repeat(40)}.json`); fs.symlinkSync(w.vfile, link); assert.equal(runCli([w.dir, '--repo', REPO, '--verify-verdict', link], w.inject).code, 1);
    assert.equal(runCli([w.dir, '--repo', REPO, '--verify-verdict', w.file], w.inject).code, 1); // a PREFLIGHT file is not a verdict
  } finally { w.done(); }
});

test('V10 expectedResidue is restricted to CB-08, CB-14, CB-20, CB-09: every other id is refused (CB-21 can never be residue)', () => {
  assert.deepEqual(RESIDUE_ALLOWED, ['CB-08', 'CB-14', 'CB-20', 'CB-09']);
  const ids = Array.from({ length: 24 }, (_, i) => `CB-${String(i + 1).padStart(2, '0')}`);
  for (const id of ids) assert.equal(run({ localRegistry: approved({ expectedResidue: [id] }) }).localCi.active, RESIDUE_ALLOWED.includes(id), id);
  assert.equal(run({ localRegistry: approved({ expectedResidue: ['CB-08', 'CB-21'] }) }).localCi.active, false);
  assert.match(run({ localRegistry: approved({ expectedResidue: ['CB-21'] }) }).localCi.errors[0], /expectedResidue/);
});

test('V11 README states the verifier contract and the limit of an unkeyed hash', () => {
  const readme = fs.readFileSync(path.join(here, '../README.md'), 'utf8');
  for (const needle of ['--verify-verdict', 'malicious local writer', 'unverifiedIds', 'exit 3']) assert.ok(readme.includes(needle), needle);
});
