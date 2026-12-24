// Structure test for the reusable routine-LIVE release workflow (no network, no cloud). Run: node --test tools/live-release/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const wf = readFileSync(join(ROOT, '.github', 'workflows', 'live-release.yml'), 'utf8');
const code = wf.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n');

test('triggers are workflow_dispatch and workflow_call only (never push, schedule, workflow_run, release)', () => {
  const on = /^on:\n((?:[ \t]+.*\n|\n)*)/m.exec(code + '\n')[1];
  const keys = [...on.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]);
  assert.deepEqual(keys.sort(), ['workflow_call', 'workflow_dispatch']);
});
test('dispatch and call take the same inputs', () => {
  const names = (blk) => [...blk.matchAll(/^ {6}([a-z_]+):/gm)].map((m) => m[1]);
  const d = /workflow_dispatch:\n {4}inputs:\n((?: {6}.*\n)+)/.exec(code)[1], c = /workflow_call:\n {4}inputs:\n((?: {6}.*\n)+)/.exec(code)[1];
  assert.deepEqual(names(d), names(c)); assert.ok(names(d).length >= 15);
});
test('guard runs before credentials, in both phases, and the deploy is after the predeploy guard', () => {
  const idx = (re) => code.search(re);
  const pre = idx(/--phase preflight/), cred = idx(/configure-aws-credentials/), snap = idx(/id: snapshot/), post = idx(/--phase predeploy/), dep = idx(/id: deploy/), sm = idx(/id: smoke/), rb = idx(/id: rollback/);
  assert.ok(pre > 0 && pre < cred && cred < snap && snap < post && post < dep && dep < sm && sm < rb, [pre, cred, snap, post, dep, sm, rb].join());
  assert.equal((code.match(/launch-guard\.mjs/g) ?? []).length, 2);
});
test('the guard bundle comes from the immutable workspace sha input and never from a moving ref', () => {
  assert.match(code, /ref: \$\{\{ inputs\.workspace_sha \}\}/); assert.doesNotMatch(code, /workspace_ref|ref: main/);
});
test('no input is expanded inside a run script (all go through env), scripts are limited to scripts/live/*.sh, no inline commands', () => {
  for (const run of code.split(/\n\s+run:/).slice(1)) assert.doesNotMatch(run.split(/\n\s+- (name|uses|id):/)[0], /\$\{\{\s*inputs\./, 'inputs must not be interpolated into shell');
  assert.match(code, /\^scripts\/live\/\[A-Za-z0-9\._-\]\+\\\.sh\$/);
});
test('the workflow never mentions G20, the launch manifest or founder approval as an input or a check', () => {
  for (const w of ['founderApproval', 'launch-manifest', 'ELIGIBLE', 'G20']) assert.equal(code.includes(w), false, w);
});
test('rollback runs only after a failed deploy or smoke and the run stays red; one release per target, never cancelled', () => {
  assert.match(code, /if: failure\(\) && \(steps\.deploy\.outcome == 'failure' \|\| steps\.smoke\.outcome == 'failure'\)/);
  assert.match(code, /group: live-release-\$\{\{ inputs\.target \}\}\n\s+cancel-in-progress: false/);
});
test('release sha must be merged on main and the deployed base must be its ancestor', () => {
  assert.match(code, /merge-base --is-ancestor "\$SHA" origin\/main/); assert.match(code, /merge-base --is-ancestor "\$BASE_SHA" "\$SHA"/);
});
