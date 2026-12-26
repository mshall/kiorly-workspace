#!/usr/bin/env node
// Kiorly CI baseline checker (AH-V14). Pure functions over {path: text}; no dependencies, no network.
//   node tools/ci-baseline/check.mjs <checkout> --repo NAME [--visibility PUBLIC|PRIVATE] [--evidence summary.json] [--budget-file F] [--now ISO] [--json] [--enforce]
//   node tools/ci-baseline/check.mjs <checkout> --repo NAME --visibility PRIVATE --local-evidence preflight.json   (explicit LOCAL_CI_BY_DECISION mode, registered repos only; see README)
//   node tools/ci-baseline/check.mjs --print-checklist      (markdown table generated from requirements.mjs)
// Status per requirement: PASS | FAIL | N-A | EXEMPT | UNVERIFIED. Shadow exits 0; --enforce exits 1 on any FAIL; usage errors exit 2.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { REQUIREMENTS, IDS, NON_EXEMPTIBLE, EXEMPT_APPROVERS, MAX_EXEMPTION_DAYS, PRIVATE_BY_DECISION, LOCAL_CI_BY_DECISION, SHARD_WALL_MIN } from './requirements.mjs';
import { evaluateLocalMode, LOCAL_CI_BANNER, INVALID_EVIDENCE, PASS_LOCAL, loadEvidenceFile, buildVerdict, buildFailVerdict, checkerSummary, verifyVerdict, defaultEvidenceRoot, sha256 } from './local-evidence.mjs';

const LIB = 'mshall/kiorly-workspace';
const WF = /^\.github\/workflows\/[^/]+\.ya?ml$/;

// ---- minimal workflow reader (line based, indentation aware; enough for the constructs the baseline inspects) ----
const strip = (t) => t.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n');
export function parseWorkflow(file, raw) {
  const text = strip(raw);
  const lines = text.split('\n');
  const sections = {}; let cur = null;
  for (const l of lines) {
    const m = /^(["']?[A-Za-z_][\w-]*["']?):(.*)$/.exec(l);
    if (m) { cur = m[1].replace(/["']/g, ''); sections[cur] = { head: m[2].trim(), body: [] }; } else if (cur) sections[cur].body.push(l);
  }
  const sec = (k) => (sections[k] ? `${sections[k].head}\n${sections[k].body.join('\n')}` : '');
  const jobs = {}; let j = null;
  for (const l of sections.jobs?.body ?? []) {
    const m = /^  ([\w.-]+):\s*$/.exec(l);
    if (m) { j = m[1]; jobs[j] = []; } else if (j) jobs[j].push(l);
  }
  const jobInfo = {};
  for (const [id, ls] of Object.entries(jobs)) {
    const body = ls.join('\n');
    const prop = (k) => new RegExp(`^ {4}${k}:[ \\t]*(.*)$`, 'm').exec(body)?.[1]?.replace(/\s+#.*$/, '').trim(); // trailing YAML comment is not part of the value
    let needs = [];
    const nv = prop('needs');
    if (nv !== undefined) {
      if (nv.startsWith('[')) needs = nv.replace(/[[\]]/g, '').split(',').map((s) => s.trim()).filter(Boolean);
      else if (nv) needs = [nv];
      else needs = [...body.matchAll(/^ {6}- ([\w.-]+)\s*$/gm)].map((m) => m[1]);
    }
    jobInfo[id] = { id, body, uses: prop('uses'), timeout: prop('timeout-minutes'), needs, ifExpr: prop('if'), hasMatrix: /^ {4}strategy:/m.test(body) && /matrix:/.test(body) };
  }
  const on = sec('on') || sec('true');
  const trig = (k) => new RegExp(`(^|[\\s,[{])${k}(?=[\\s:,\\]}]|$)`, 'm').test(on);
  return { file, name: sections.name?.head ?? path.basename(file), raw: text, on, sections, sec, jobs: jobInfo, trig,
    isCI: trig('pull_request') || trig('pull_request_target') };
}
function pushFiltered(wf) { // is `push` restricted by branches/tags/paths?
  if (!wf.trig('push')) return true;
  const m = /(^|\n)\s*push:\s*(.*)\n?((?:[ \t]+.*\n?)*)/.exec(`${wf.on}\n`);
  if (!m) return false; // flow form `on: [push, pull_request]`
  return /branches|tags|paths/.test(`${m[2]}\n${m[3].split('\n').slice(0, 4).join('\n')}`);
}
const libUses = (t) => [...t.matchAll(new RegExp(`uses:\\s*${LIB.replace('/', '\\/')}/(\\.github/(?:actions|workflows)/[\\w.\\-/]+)@([\\w.\\-/]+)`, 'g'))].map((m) => ({ target: m[1], ref: m[2] }));
const PIN = /^([0-9a-f]{40}|v\d+(\.\d+){0,2})$/;
const res = (status, detail) => ({ status, detail });

export function loadExemptions(files, now) {
  const out = { items: {}, errors: [] };
  const raw = files['.kiorly-ci-baseline.json'];
  if (raw === undefined) return out;
  let doc; try { doc = JSON.parse(raw); } catch { out.errors.push('.kiorly-ci-baseline.json is not valid JSON'); return out; }
  for (const e of doc.exemptions ?? []) {
    const bad = (m) => out.errors.push(`exemption ${e?.id ?? '?'}: ${m}`);
    if (!IDS.includes(e?.id)) { bad('unknown id'); continue; }
    if (NON_EXEMPTIBLE.includes(e.id)) { bad('not exemptible'); continue; }
    if (e.id === 'CB-01') { bad('CB-01 only via PRIVATE_BY_DECISION'); continue; }
    if (typeof e.reason !== 'string' || e.reason.trim().length < 20) { bad('reason needs at least 20 characters'); continue; }
    if (!e.owner) { bad('owner missing'); continue; }
    if (!EXEMPT_APPROVERS.includes(e.approvedBy)) { bad(`approvedBy must be ${EXEMPT_APPROVERS.join(' or ')}`); continue; }
    const exp = Date.parse(e.expires);
    if (Number.isNaN(exp)) { bad('expires must be an ISO date'); continue; }
    if (exp < now) { bad('expired'); continue; }
    if (exp - now > MAX_EXEMPTION_DAYS * 86400000) { bad(`expires more than ${MAX_EXEMPTION_DAYS} days ahead`); continue; }
    out.items[e.id] = e;
  }
  return out;
}

export function checkRepo({ files, tree = [], repo = '(repo)', visibility = 'PUBLIC', evidence = null, budgetMin = 20, now = Date.now(), isLibraryRepo = false, localEvidence, localEvidenceError = null, headSha = null, treeDirty = null, localRegistry = LOCAL_CI_BY_DECISION, privateRegistry = PRIVATE_BY_DECISION }) {
  const wfs = Object.entries(files).filter(([p]) => WF.test(p)).map(([p, t]) => parseWorkflow(p, t));
  const ci = wfs.filter((w) => w.isCI);
  const allText = wfs.map((w) => w.raw).join('\n');
  const ciText = ci.map((w) => w.raw).join('\n');
  const hasPkg = tree.some((p) => /(^|\/)package\.json$/.test(p)) || 'package.json' in files;
  const hasLock = tree.some((p) => /(^|\/)package-lock\.json$/.test(p));
  const out = {};
  const uses = wfs.flatMap((w) => libUses(w.raw).map((u) => ({ ...u, file: w.file })));
  const hasUse = (name, set = uses) => set.some((u) => u.target.includes(name));

  // LOCAL_CI_BY_DECISION: only with an explicit --local-evidence AND a registry entry; otherwise nothing below changes
  const local = localEvidence === undefined ? null : evaluateLocalMode({ repo, registry: localRegistry, evidence: localEvidence, evidenceError: localEvidenceError, headSha, treeDirty, now });
  // CB-01
  out['CB-01'] = visibility === 'PUBLIC' ? res('PASS', 'public') : Object.hasOwn(privateRegistry, repo) ? res('N-A', privateRegistry[repo]) : res('FAIL', `visibility ${visibility} and not in PRIVATE_BY_DECISION`);
  if (local?.applies && (!Object.hasOwn(privateRegistry, repo) || visibility === 'PUBLIC')) out['CB-01'] = res('FAIL', `LOCAL_CI_BY_DECISION requires a repo that is both in PRIVATE_BY_DECISION and run with visibility PRIVATE (visibility ${visibility}, ${Object.hasOwn(privateRegistry, repo) ? 'listed' : 'not in PRIVATE_BY_DECISION'})`);

  // CB-24: GAOP reference line in AGENTS.md (local grep only)
  { const a = files['AGENTS.md'];
    const line = a?.split('\n').find((l) => /GLOBAL_AGENT_OPERATING_POLICY\.md/.test(l)); // one line naming the canonical file and its version
    out['CB-24'] = a === undefined ? res('FAIL', 'no AGENTS.md') : line && /(version |v)1\.0\b/i.test(line) ? res('PASS', 'AGENTS.md references GAOP v1.0') : res('FAIL', 'AGENTS.md lacks a line naming GLOBAL_AGENT_OPERATING_POLICY.md with version 1.0'); }
  if (local?.applies) Object.assign(out, local.results); // only CB-02/03/09/10/11/12 (LOCAL_STEP_MAP); never the non-exemptible ids
  if (wfs.length === 0) { // no workflows at all: every YAML-derived rule fails closed
    for (const r of REQUIREMENTS) if (!out[r.id] && !/^CB-2[123]$/.test(r.id)) out[r.id] = res('FAIL', 'no .github/workflows in the repository');
  }
  // CB-02
  if (!out['CB-02']) {
    const detectors = ci.filter((w) => Object.values(w.jobs).some((j) => /actions\/changes@|\.\/\.github\/actions\/changes|paths-filter|git diff --name-only/.test(j.body) || /^(changes|detect|impact|paths)$/.test(j.id)));
    const gated = detectors.some((w) => Object.values(w.jobs).some((j) => j.needs.length && /needs\.[\w-]+\.outputs/.test(j.ifExpr ?? '')));
    const paths = ci.some((w) => /(^|\n)\s*pull_request:[\s\S]{0,200}?\n\s+paths(-ignore)?:/.test(`${w.on}\n`));
    out['CB-02'] = gated ? res('PASS', 'changes job gates downstream jobs') : paths ? res('PASS', 'on.pull_request.paths filter') : res('FAIL', 'no changes job gating other jobs and no paths filter');
  }
  // CB-03
  if (!out['CB-03']) {
    const bad = [];
    for (const w of ci) {
      const c = w.sec('concurrency');
      const group = /group:\s*(.+)/.exec(c)?.[1] ?? (/^\s*([^{\s].*)/.exec(w.sections.concurrency?.head ?? '')?.[1] ?? '');
      const cancel = /cancel-in-progress:\s*(.+)/.exec(c)?.[1]?.trim();
      if (!c.trim()) bad.push(`${w.file}: no concurrency`);
      else if (!/github\.(ref|head_ref)|pull_request\.number|github\.event\.number/.test(group)) bad.push(`${w.file}: group lacks ref/PR number`);
      else if (cancel === undefined) bad.push(`${w.file}: no cancel-in-progress`);
      else if (cancel === 'true' && w.trig('push')) bad.push(`${w.file}: cancel-in-progress true would cancel main runs (workflow also triggers on push)`);
      else if (cancel === 'true') { /* PR-only workflow: plain true cancels superseded PR runs only */ }
      else if (cancel !== 'false' && !/pull_request|!=\s*'refs\/heads\/main'|!=\s*"refs\/heads\/main"/.test(cancel)) bad.push(`${w.file}: cancel expression not PR-only`);
      else if (cancel === 'false') bad.push(`${w.file}: cancel-in-progress false (superseded runs not cancelled)`);
    }
    out['CB-03'] = ci.length === 0 ? res('FAIL', 'no PR workflow') : bad.length ? res('FAIL', bad.join('; ')) : res('PASS', `${ci.length} PR workflow(s) with PR-only same-ref cancel`);
  }
  // CB-04
  if (!out['CB-04']) {
    if (!hasPkg) out['CB-04'] = res('N-A', 'no package.json');
    else {
      const local = Object.entries(files).filter(([p]) => /^\.github\/actions\/[^/]+\/action\.ya?ml$/.test(p)).map(([, t]) => strip(t)).join('\n');
      const hay = `${allText}\n${local}`;
      const setupNodeCache = /actions\/setup-node@[^\n]*\n(?:[ \t]+[^\n]*\n){0,6}?[ \t]+(with:\s*)?[^\n]*cache:\s*['"]?(npm|pnpm|yarn)/.test(hay);
      out['CB-04'] = /setup-node-cached@|actions\/cache@|\.\/\.github\/actions\/setup-node-cached/.test(hay) || setupNodeCache ? res('PASS', 'cached install') : res('FAIL', 'no setup-node-cached, actions/cache or setup-node cache:');
    }
  }
  // CB-05
  if (!out['CB-05']) {
    const testJobs = ci.flatMap((w) => Object.values(w.jobs)).filter((j) => /npm (run )?test|npm run (lint|typecheck)|vitest|jest|playwright|pytest|node --test|go test|cargo test/.test(j.body));
    const sharded = /--shard|matrix:[\s\S]{0,200}shard/.test(ciText) || ci.some((w) => Object.values(w.jobs).some((j) => j.hasMatrix));
    const wall = evidence?.prMedianWallMin;
    if (!hasPkg && testJobs.length === 0) out['CB-05'] = res('N-A', 'no tests detected');
    else if (sharded || testJobs.length >= 2) out['CB-05'] = res('PASS', sharded ? 'matrix/shard present' : `${testJobs.length} independent test jobs`);
    else if (typeof wall === 'number') out['CB-05'] = wall < SHARD_WALL_MIN ? res('N-A', `primary PR median ${wall} min < ${SHARD_WALL_MIN} min threshold`) : res('FAIL', `primary PR median ${wall} min >= ${SHARD_WALL_MIN} and no matrix/shard/parallel test jobs`);
    else out['CB-05'] = res('UNVERIFIED', 'single test job and no wall-time evidence');
  }
  // CB-06
  if (!out['CB-06']) {
    const bad = uses.filter((u) => !PIN.test(u.ref));
    const selfRef = /uses:\s*\.\/\.github\/(actions|workflows)\//.test(allText);
    if (bad.length) out['CB-06'] = res('FAIL', `unpinned library ref: ${bad.slice(0, 3).map((u) => `${u.target}@${u.ref}`).join(', ')}`);
    else if (uses.length) out['CB-06'] = res('PASS', `${uses.length} pinned library use(s); pins ${[...new Set(uses.map((u) => u.ref.slice(0, 8)))].join(', ')}`);
    else if (isLibraryRepo && selfRef) out['CB-06'] = res('PASS', 'library repo uses its own ./.github library');
    else out['CB-06'] = res('FAIL', 'no pinned library use (no reusable workflow or composite from the Kiorly CI library)');
  }
  // CB-07
  if (!out['CB-07']) {
    const d = files['.github/dependabot.yml'] ?? files['.github/dependabot.yaml'];
    if (d === undefined) out['CB-07'] = res('FAIL', 'no .github/dependabot.yml');
    else {
      const blocks = d.split(/\n\s*-\s+package-ecosystem:/).slice(1).map((b) => ({ eco: /^\s*["']?([\w-]+)/.exec(b)?.[1], grouped: /\n\s+groups:/.test(`\n${b}`) }));
      const eco = new Set(blocks.map((b) => b.eco));
      const miss = [];
      if (!eco.has('github-actions')) miss.push('github-actions');
      if ((hasPkg || hasLock) && !eco.has('npm')) miss.push('npm');
      if (tree.some((p) => /(^|\/)Dockerfile[^/]*$/.test(p)) && !eco.has('docker')) miss.push('docker');
      const ungrouped = blocks.filter((b) => !b.grouped).map((b) => b.eco);
      out['CB-07'] = !blocks.length ? res('FAIL', 'dependabot.yml has no updates') : ungrouped.length || miss.length ? res('FAIL', `${ungrouped.length ? `ungrouped: ${ungrouped.join(',')}; ` : ''}${miss.length ? `missing ecosystem: ${miss.join(',')}` : ''}`.trim()) : res('PASS', `grouped: ${[...eco].join(',')}`);
    }
  }
  // CB-08
  if (!out['CB-08']) {
    const scan = wfs.filter((w) => w.isCI || w.trig('push')).some((w) => /gitleaks/i.test(w.raw) && !(w.trig('schedule') && !w.isCI && !w.trig('push'))); // library workflow or an in-repo job (the latter also fails CB-13)
    const cfg = '.gitleaks.toml' in files || tree.includes('.gitleaks.toml');
    out['CB-08'] = scan && cfg ? res('PASS', 'gitleaks on PR + .gitleaks.toml') : res('FAIL', `${scan ? '' : 'no gitleaks job in a PR workflow; '}${cfg ? '' : 'no .gitleaks.toml'}`.trim());
  }
  // CB-09
  if (!out['CB-09']) {
    const sched = wfs.some((w) => w.trig('schedule') && /kiorly-security-scan\.yml@|\.\/\.github\/workflows\/kiorly-security-scan\.yml/.test(w.raw));
    out['CB-09'] = sched ? res('PASS', 'scheduled kiorly-security-scan') : res('FAIL', 'no scheduled call of kiorly-security-scan.yml');
  }
  // CB-10
  if (!out['CB-10']) {
    if (!hasPkg && !hasLock) out['CB-10'] = res('N-A', 'no package manifest');
    else out['CB-10'] = ci.some((w) => /actions\/dependency-review-action@/.test(w.raw)) ? res('PASS', 'dependency-review on PR') : res('FAIL', 'no actions/dependency-review-action in a PR workflow');
  }
  // CB-11
  if (!out['CB-11']) {
    const lib = /actions\/naming-gate/.test(ciText) || /\.\/\.github\/actions\/naming-gate/.test(ciText);
    const own = ci.some((w) => Object.keys(w.jobs).some((k) => /naming/i.test(k)) || /naming[-_ ]?(gate|check|guard)|check-naming|npm run [\w:-]*naming/i.test(w.raw)); // in-repo equivalent
    const c = '.kiorly-naming-ceiling.json' in files || tree.includes('.kiorly-naming-ceiling.json');
    out['CB-11'] = lib && c ? res('PASS', 'naming-gate + ceiling file') : own && !lib ? res('PASS', 'in-repo naming check (move to the library naming-gate when touched)') : res('FAIL', `${lib ? '' : 'no naming-gate or naming check in PR CI; '}${c ? '' : 'no .kiorly-naming-ceiling.json'}`.trim());
  }
  // CB-12
  if (!out['CB-12']) {
    const hit = /boundary-checks\.mjs|actions\/dup-watch@|\.\/\.github\/actions\/dup-watch|lint-boundaries|cycle-gate|check-boundaries|dependency-cruiser|madge/.test(ciText) || wfs.some((w) => /architecture|boundar|fitness/i.test(path.basename(w.file)) && w.isCI);
    out['CB-12'] = hit ? res('PASS', 'boundary/fitness check present') : res('FAIL', 'no boundary, fitness, cycle or dup-watch check in PR CI');
  }
  // CB-13
  if (!out['CB-13']) {
    const dw = /actions\/dup-watch/.test(allText) || '.dup-watch.baseline.json' in files || tree.includes('.dup-watch.baseline.json');
    const scanText = wfs.filter((w) => !(isLibraryRepo && /kiorly-(gitleaks|security-scan)\.ya?ml$/.test(w.file))).map((w) => w.raw).join('\n');
    const inline = /(curl|wget)[^\n]*(gitleaks|semgrep)|pip install[^\n]*semgrep|docker run[^\n]*gitleaks/.test(scanText);
    out['CB-13'] = dw && !inline ? res('PASS', 'dup-watch present, no inline scanner copy') : res('FAIL', `${dw ? '' : 'no dup-watch; '}${inline ? 'inline gitleaks/semgrep install duplicates the library' : ''}`.trim());
  }
  // CB-14
  if (!out['CB-14']) {
    const bad = []; let found = 0;
    for (const w of ci) {
      const a = w.jobs['ci-required'];
      if (!a) continue; found++;
      if (!/^always\(\)$|always\(\)/.test(a.ifExpr ?? '')) bad.push(`${w.file}: ci-required lacks if: always()`);
      const others = Object.keys(w.jobs).filter((k) => k !== 'ci-required');
      const miss = others.filter((k) => !a.needs.includes(k));
      if (miss.length) bad.push(`${w.file}: ci-required needs misses ${miss.join(',')}`);
      if (!/aggregate@|\.\/\.github\/actions\/aggregate|needs\.[\w-]+\.result|toJSON\(needs\)/.test(a.body)) bad.push(`${w.file}: ci-required does not evaluate needs results`);
    }
    out['CB-14'] = !found ? res('FAIL', 'no PR workflow has a ci-required job') : bad.length ? res('FAIL', bad.join('; ')) : res('PASS', `ci-required aggregates all jobs in ${found} workflow(s)`);
  }
  // CB-15
  if (!out['CB-15']) {
    const bad = [];
    for (const w of wfs) for (const j of Object.values(w.jobs)) {
      if (j.uses) continue;
      let t = Number(j.timeout);
      const ex = /^\$\{\{\s*inputs\.([\w-]+)\s*\}\}$/.exec(j.timeout ?? ''); // reusable workflow: timeout from a declared numeric input default
      if (ex) { const m = new RegExp(`(^|\\n)\\s+${ex[1]}:\\s*\\n(?:\\s+[\\w-]+:[^\\n]*\\n)*?\\s+default:\\s*(\\d+)`).exec(w.sec('on')); t = m ? Number(m[2]) : NaN; }
      if (!j.timeout || !(t >= 1 && t <= 60)) bad.push(`${path.basename(w.file)}:${j.id}`);
    }
    out['CB-15'] = !wfs.length ? res('FAIL', 'no workflows') : bad.length ? res('FAIL', `no valid timeout-minutes: ${bad.slice(0, 6).join(', ')}${bad.length > 6 ? ` (+${bad.length - 6})` : ''}`) : res('PASS', 'every job has timeout-minutes <= 60');
  }
  // CB-16
  if (!out['CB-16']) {
    const bad = wfs.filter((w) => !w.sections.permissions || /write-all/.test(w.raw)).map((w) => path.basename(w.file));
    out['CB-16'] = bad.length ? res('FAIL', `missing top-level permissions or write-all: ${bad.slice(0, 6).join(', ')}${bad.length > 6 ? ` (+${bad.length - 6})` : ''}`) : res('PASS', 'top-level permissions on every workflow');
  }
  // CB-17
  if (!out['CB-17']) {
    const bad = ci.filter((w) => w.trig('push') && !pushFiltered(w)).map((w) => path.basename(w.file));
    const dup = evidence?.duplicateShaRate;
    if (bad.length) out['CB-17'] = res('FAIL', `unfiltered push next to pull_request: ${bad.join(', ')}`);
    else if (typeof dup === 'number' && dup > 0) out['CB-17'] = res('FAIL', `${(dup * 100).toFixed(0)}% of sampled head SHAs ran the primary workflow twice (push and pull_request)`);
    else out['CB-17'] = res('PASS', typeof dup === 'number' ? 'triggers filtered; no duplicate-SHA runs in sample' : 'triggers filtered (run evidence not sampled)');
  }
  // CB-18
  if (!out['CB-18']) {
    const bad = wfs.filter((w) => w.trig('repository_dispatch') || /gh workflow run[^\n]*(-R|--repo)\s|\/dispatches|gh api[^\n]*actions\/workflows\/[^\n]*dispatches/.test(w.raw)).map((w) => path.basename(w.file));
    out['CB-18'] = bad.length ? res('FAIL', `cross-repository trigger in: ${bad.join(', ')}`) : res('PASS', 'no repository_dispatch or cross-repo dispatch');
  }
  // CB-19
  if (!out['CB-19']) {
    const dep = wfs.filter((w) => /deploy|release/i.test(path.basename(w.file)) || /^["']?[^\n]*(deploy|release)/i.test(w.sections.name?.head ?? ''));
    if (!dep.length) out['CB-19'] = res('N-A', 'no deploy workflow');
    else {
      const bad = [];
      for (const w of dep) {
        const b = path.basename(w.file);
        const wd = /workflow_dispatch:[\s\S]*$/.exec(w.on)?.[0] ?? '';
        const inputs = /(^|\n)\s+(ref|sha|version|build[_-]?id|rollback|tag|release)[\w-]*:\s*$/im.test(wd);
        const tagRelease = /(^|\n)\s*tags:/.test(w.on) && !/environment:|aws-actions\/configure-aws-credentials|kx-test-release/.test(w.raw); // consumers pin a tag: rollback = re-pin the previous tag
        if (w.isCI && /^ci\.ya?ml$/.test(b)) bad.push(`${b}: deploy inside the CI workflow`);
        else if (!inputs && !tagRelease && !/rollback/i.test(w.raw)) bad.push(`${b}: no rollback path (workflow_dispatch input ref/sha/version/build_id or rollback job)`);
        if (/uses:\s*mshall\/(?!kiorly-workspace)[\w.-]+\/\.github\/workflows\//.test(w.raw)) bad.push(`${b}: deploy depends on another repository's workflow`);
      }
      out['CB-19'] = bad.length ? res('FAIL', bad.join('; ')) : res('PASS', `${dep.length} separate deploy workflow(s) with a rollback path`);
    }
  }
  // CB-20
  if (!out['CB-20']) {
    const bad = [];
    for (const w of ci) {
      if (/^ {4}continue-on-error:\s*true\b/m.test(w.raw)) bad.push(`${path.basename(w.file)}: job-level continue-on-error`); // a job that may fail silently is a reduced gate
      for (const rawChunk of w.raw.split(/\n(?=\s*- (?:name|uses|id|run|if|env|with):)/)) {
        const cl = rawChunk.split('\n'); const ind = /^ */.exec(cl[0])[0].length;
        const cut = cl.findIndex((l, i) => i > 0 && l.trim() && /^ */.exec(l)[0].length < ind); // the step ends where indentation drops (next job or section)
        const chunk = (cut < 0 ? cl : cl.slice(0, cut)).join('\n');
        if (!/^\s*(?:- )?continue-on-error:\s*true\b/m.test(chunk)) continue; // a YAML key, not text inside a script
        const id = /(^|\n)\s*(?:- )?id:\s*([\w-]+)/.exec(chunk)?.[2];
        const selftest = id && new RegExp(`steps\.${id}\.(outcome|conclusion)`).test(w.raw); // negative-path self-test: outcome is asserted
        const summaryOnly = /tee -a\s+"?\$GITHUB_STEP_SUMMARY/.test(chunk) && !/\b(test|lint|typecheck|audit|gitleaks|semgrep|vitest|jest|tsc)\b/i.test(chunk.replace(/^\s*- name:.*$/m, '')); // a job-summary writer is not a gate
        const optional = /uses:\s*actions\/(download-artifact|cache(\/restore)?)@/.test(chunk) || summaryOnly; // a cache or artifact miss is not a gate
        if (!selftest && !optional) { bad.push(`${path.basename(w.file)}: continue-on-error`); break; }
      }
      if (/(npm (run )?(test|lint|typecheck|audit)|gitleaks|semgrep|vitest|jest|tsc)[^\n]*\|\|\s*(true|:)\s*$/m.test(w.raw)) bad.push(`${path.basename(w.file)}: || true after a gate command`);
      if (/^\s*if:\s*(false|\$\{\{\s*false\s*\}\})\s*$/m.test(w.raw)) bad.push(`${path.basename(w.file)}: if: false`);
      if (w.jobs['ci-required'] && /paths-ignore/.test(w.on)) bad.push(`${path.basename(w.file)}: paths-ignore on the workflow that provides ci-required`);
    }
    let req = []; try { req = JSON.parse(files['.kiorly-ci-baseline.json'] ?? '{}').requiredJobs ?? []; } catch { /* reported by exemptions */ }
    const have = new Set(ci.flatMap((w) => Object.keys(w.jobs)));
    for (const r of req) if (!have.has(r)) bad.push(`required job ${r} no longer exists`);
    out['CB-20'] = !ci.length ? res('FAIL', 'no PR workflow') : bad.length ? res('FAIL', bad.join('; ')) : res('PASS', 'no continue-on-error, || true, if: false or paths-ignore on the aggregate workflow');
  }
  // evidence rules
  const ev = evidence;
  const none = res('UNVERIFIED', 'no run evidence supplied');
  out['CB-21'] = !ev?.main ? none : !(ev.main.completed >= 1) ? res('UNVERIFIED', 'no completed main runs in sample')
    : ev.main.latestConclusion === 'success' && ev.main.success / ev.main.completed >= 0.8 ? res('PASS', `${ev.main.success}/${ev.main.completed} main runs success, newest success`)
    : res('FAIL', `${ev.main.success}/${ev.main.completed} main runs success, newest ${ev.main.latestConclusion}`);
  out['CB-22'] = typeof ev?.prMedianWallMin !== 'number' ? none : (ev.prMedianWallMin <= budgetMin * 1.1 || ev.prMedianWallMin - budgetMin <= 1) ? res('PASS', `PR median ${ev.prMedianWallMin} min <= ${(budgetMin * 1.1).toFixed(1)} min`) : res('FAIL', `PR median ${ev.prMedianWallMin} min over budget ${budgetMin} x 1.10 and +1 min`);
  out['CB-23'] = typeof ev?.overlapNotCancelledRate !== 'number' ? none : ev.overlapNotCancelledRate <= 0.1 ? res('PASS', `${(ev.overlapNotCancelledRate * 100).toFixed(0)}% overlap-not-cancelled (n=${ev.pr?.n ?? '?'})`) : res('FAIL', `${(ev.overlapNotCancelledRate * 100).toFixed(0)}% of PR runs completed while a newer run of the same branch existed`);

  // exemptions: FAIL -> EXEMPT only; invalid exemption entries are reported and never help
  const ex = loadExemptions(files, now);
  const results = IDS.map((id) => {
    let r = out[id] ?? res('UNVERIFIED', 'not evaluated');
    const e = ex.items[id];
    if (e && r.status === 'FAIL') r = { status: 'EXEMPT', detail: `${r.detail} | exempt until ${e.expires}: ${e.reason} (owner ${e.owner}, approved ${e.approvedBy})` };
    else if (e && r.status === 'PASS') r = { ...r, detail: `${r.detail} | stale exemption (requirement passes, remove it)` };
    return { id, ...r };
  });
  const base = { repo, results, exemptionErrors: ex.errors, failures: results.filter((r) => r.status === 'FAIL').length + ex.errors.length };
  if (!local) return base; // unchanged shape and values for every run without --local-evidence
  return { ...base, localCi: { banner: LOCAL_CI_BANNER, active: local.applies, errors: local.errors, hostedCi: false }, failures: base.failures + local.errors.length };
}

// ---- on-disk loader ----
export function collect(dir) {
  const files = {}; let tree = [];
  try { tree = execFileSync('git', ['-C', dir, 'ls-tree', '-r', '--name-only', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean); } catch { /* not a git checkout */ }
  const rd = (p) => { const f = path.join(dir, p); if (fs.existsSync(f) && fs.statSync(f).isFile()) files[p] = fs.readFileSync(f, 'utf8'); };
  const wd = path.join(dir, '.github/workflows');
  if (fs.existsSync(wd)) for (const f of fs.readdirSync(wd)) if (/\.ya?ml$/.test(f)) rd(`.github/workflows/${f}`);
  const ad = path.join(dir, '.github/actions');
  if (fs.existsSync(ad)) for (const d of fs.readdirSync(ad)) for (const n of ['action.yml', 'action.yaml']) rd(`.github/actions/${d}/${n}`);
  for (const p of ['.github/dependabot.yml', '.github/dependabot.yaml', '.gitleaks.toml', '.kiorly-naming-ceiling.json', '.dup-watch.baseline.json', '.kiorly-ci-baseline.json', 'package.json', 'AGENTS.md', 'CLAUDE.md']) rd(p);
  if (!tree.length) tree = Object.keys(files);
  return { files, tree };
}

export function gitState(dir) {
  const git = (a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  try { return { headSha: git(['rev-parse', 'HEAD']).trim(), treeDirty: git(['status', '--porcelain', '--untracked-files=all']).trim().length > 0 }; } catch { return { headSha: null, treeDirty: null }; }
}

// Fitness-registry adapter (F-13): case = { repo, visibility?, dir | template, evidence? }. `dir` (relative to the case file's registry root) or `template` (bootstrap template, pin substituted).
export function evaluateCase(data, rootDir) {
  const base = data.template ? path.resolve(rootDir, data.template) : data.dir ? path.resolve(rootDir, data.dir) : null;
  if (!base || !fs.existsSync(base)) return ['ci-baseline: case has no readable dir/template (fails closed)'];
  const { files, tree } = collect(base);
  for (const k of Object.keys(files)) files[k] = files[k].replaceAll('KIORLY_CI_SHA', '0123456789abcdef0123456789abcdef01234567');
  if (data.template) Object.assign(files, { 'package.json': '{"scripts":{"test":"x"}}' });
  const r = checkRepo({ files, tree: [...tree, ...Object.keys(files)], repo: data.repo ?? 'kiorly-fixture', visibility: data.visibility ?? 'PUBLIC', evidence: data.evidence ?? null, now: Date.parse(data.now ?? '2026-12-24T12:00:00Z') });
  return [...r.results.filter((x) => x.status === 'FAIL').map((x) => `${x.id}: ${x.detail}`), ...r.exemptionErrors];
}

export function renderChecklist() {
  const e = (s) => s.replace(/\|/g, '\\|');
  return ['| ID | Title | Requirement | Verify in workflow YAML | Verify from run evidence | Exemption |', '|---|---|---|---|---|---|',
    ...REQUIREMENTS.map((r) => `| ${r.id} | ${e(r.title)} | ${e(r.requirement)} | ${e(r.yaml)} | ${e(r.evidence)} | ${e(r.exemption)} |`)].join('\n');
}

/** Clock: `--now` is honoured only for plain runs. With `--local-evidence` the real clock is always used (an untrusted flag must not move decision expiry or evidence age). */
export function resolveNow(argv) {
  const i = argv.indexOf('--now');
  if (argv.includes('--local-evidence') || argv.includes('--verify-verdict') || i < 0) return Date.now();
  return Date.parse(argv[i + 1]);
}
function checkerWorkspace() {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  try { const g = (a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); return { commit: g(['rev-parse', 'HEAD']), dirty: g(['status', '--porcelain', '--', '.']).length > 0 }; } catch { return { commit: null, dirty: null }; }
}

/** Testable entry: returns { code, out }. `inject` (code and tests only; never env or CLI): evidenceRoot, localRegistry, privateRegistry, checkerWorkspace. */
export function run(argv, inject = {}) {
  const L = []; const log = (t) => L.push(t);
  if (argv.includes('--print-checklist')) { log(renderChecklist()); return { code: 0, out: L.join('\n') + '\n' }; }
  const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
  const dir = argv.find((a) => !a.startsWith('--') && a !== opt('--repo') && a !== opt('--visibility') && a !== opt('--evidence') && a !== opt('--budget-file') && a !== opt('--now') && a !== opt('--local-evidence') && a !== opt('--verify-verdict'));
  const repo = opt('--repo');
  if (!dir || !repo || !fs.existsSync(dir)) return { code: 2, err: 'usage: check.mjs <checkout> --repo NAME [--visibility PUBLIC|PRIVATE] [--evidence F] [--budget-file F] [--now ISO] [--local-evidence F] [--verify-verdict F] [--json] [--enforce]\n', out: '' };
  if (argv.includes('--verify-verdict')) { // consumers call this instead of parsing the verdict file; exit 0 only for a verified, non-FAIL verdict
    const g = gitState(dir); const v = verifyVerdict({ file: opt('--verify-verdict'), repo, headSha: g.headSha, treeDirty: g.treeDirty, now: Date.now(), root: inject.evidenceRoot ?? defaultEvidenceRoot(), registry: inject.localRegistry ?? LOCAL_CI_BY_DECISION });
    log(`!! ${LOCAL_CI_BANNER} !!`);
    for (const m of v.problems) log(`VERDICT-PROBLEM ${m}`);
    log(`verdict-check ${repo}: ${v.ok ? 'VERIFIED' : 'NOT VERIFIED'}${v.verdict ? ` verdict ${v.verdict}` : ''}`);
    const code = !v.ok ? 1 : v.verdict === 'FAIL' ? 3 : 0;
    return { code, out: L.join('\n') + '\n' };
  }
  const { files, tree } = collect(dir);
  let evidence = null; if (opt('--evidence')) evidence = JSON.parse(fs.readFileSync(opt('--evidence'), 'utf8'));
  let budgetMin = 20; if (opt('--budget-file')) budgetMin = JSON.parse(fs.readFileSync(opt('--budget-file'), 'utf8')).budgets?.[repo]?.pr_p50_min ?? 20;
  const localMode = argv.includes('--local-evidence');
  let localEvidence; let localEvidenceError = null; let loaded = null; // undefined = mode not requested (default); never inferred from the registry alone
  if (localMode) {
    loaded = loadEvidenceFile(opt('--local-evidence'), { repo, ...(inject.evidenceRoot ? { root: inject.evidenceRoot } : {}) });
    localEvidence = loaded.ok ? loaded.evidence : INVALID_EVIDENCE; localEvidenceError = loaded.ok ? null : loaded.reason;
  }
  const now = resolveNow(argv);
  const r = checkRepo({ files, tree, repo, visibility: opt('--visibility') ?? 'PUBLIC', evidence, budgetMin, now, isLibraryRepo: repo === 'kiorly-workspace', localEvidence, localEvidenceError, ...(localMode ? gitState(dir) : {}), ...(inject.localRegistry ? { localRegistry: inject.localRegistry } : {}), ...(inject.privateRegistry ? { privateRegistry: inject.privateRegistry } : {}) });
  if (argv.includes('--json')) log(JSON.stringify(r, null, 1));
  else {
    if (r.localCi) log(`!! ${LOCAL_CI_BANNER} (${r.localCi.active ? 'mode active' : 'mode NOT applied'}) !!`);
    if (localMode && argv.includes('--now')) log('NOTE --now is ignored with --local-evidence (real clock only)');
    for (const x of r.results) log(`${x.id} ${x.status.padEnd(10)} ${x.source ? `[source:${x.source}] ` : ''}${x.detail}`);
    for (const e of r.exemptionErrors) log(`EXEMPTION-ERROR ${e}`);
    for (const e of r.localCi?.errors ?? []) log(`LOCAL-CI-ERROR ${e}`);
    log(`ci-baseline ${repo}: ${r.failures} failure(s)`);
    if (r.localCi) { log(`!! ${LOCAL_CI_BANNER}; exit 0 never implies hosted CI; ${PASS_LOCAL} is not PASS !!`); }
  }
  const code = argv.includes('--enforce') && r.failures ? 1 : 0;
  const text = L.join('\n') + '\n';
  // phase 2 outputs: only when the mode applied to a validated evidence file; the phase-1 record is never modified
  if (r.localCi?.active && loaded?.ok) {
    const ws = inject.checkerWorkspace ?? checkerWorkspace(); const at = Date.now();
    const checker = { schema: 1, kind: 'ci-baseline-local-checker-run', notice: LOCAL_CI_BANNER, repo, sha: loaded.sha, exitCode: code, outputSha256: sha256(text),
      args: argv.map((a) => (a === opt('--local-evidence') ? path.basename(a) : a)), checkerWorkspace: ws, ...checkerSummary(r, (inject.localRegistry ?? LOCAL_CI_BY_DECISION)[repo]), evidenceFileSha256: loaded.fileSha256, evidenceSha256: loaded.evidence.evidenceSha256, createdAt: new Date(at).toISOString() };
    const checkerName = `CHECKER_${loaded.sha}.json`;
    const checkerText = JSON.stringify(checker, null, 2) + '\n';
    try {
      fs.writeFileSync(path.join(loaded.dir, checkerName), checkerText, { mode: 0o600 });
      const entry = (inject.localRegistry ?? LOCAL_CI_BY_DECISION)[repo];
      const verdict = buildVerdict({ repo, headSha: loaded.sha, result: r, entry, loaded, checkerFileSha256: sha256(checkerText), checkerFileName: checkerName, now: at });
      fs.writeFileSync(path.join(loaded.dir, `VERDICT_${loaded.sha}.json`), JSON.stringify(verdict, null, 2) + '\n', { mode: 0o600 });
      if (!argv.includes('--json')) L.push(`wrote ${checkerName} and VERDICT_${loaded.sha}.json (verdict ${verdict.verdict})`);
    } catch (e) { L.push(`LOCAL-CI-ERROR could not write phase-2 files (${e.code ?? 'error'})`); return { code: 1, out: L.join('\n') + '\n' }; }
  }
  else if (r.localCi?.active && loaded && !loaded.ok) { // mode applies but evidence could not be loaded: overwrite any older verdict for this commit with FAIL
    const g = gitState(dir);
    try {
      const edir = fs.realpathSync(path.join(inject.evidenceRoot ?? defaultEvidenceRoot(), repo));
      if (/^[\w.-]+$/.test(repo) && /^[0-9a-f]{40}$/.test(g.headSha ?? '')) {
        fs.writeFileSync(path.join(edir, `VERDICT_${g.headSha}.json`), JSON.stringify(buildFailVerdict({ repo, headSha: g.headSha, reason: loaded.reason, now: Date.now() }), null, 2) + '\n', { mode: 0o600 });
        if (!argv.includes('--json')) L.push(`wrote FAIL VERDICT_${g.headSha}.json (evidence not loadable)`);
      }
    } catch { /* no evidence directory: there is no verdict to overwrite */ }
  }
  return { code, out: L.join('\n') + '\n' };
}
function main(argv) { const r = run(argv); if (r.err) console.error(r.err.trimEnd()); process.stdout.write(r.out); return r.code; }
if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
