// Negative tests for the ci-required aggregate: extracts the real shell step from ci.yml and runs it with crafted `needs` results.
// node --test .github/ci/ci-required.test.mjs   (requires bash and jq)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
const yml = fs.readFileSync(new URL('../workflows/ci.yml', import.meta.url), 'utf8');
const block = yml.slice(yml.indexOf('  ci-required:'));
const script = block.slice(block.indexOf('- run: |') + '- run: |'.length).split('\n').map((l) => l.replace(/^ {10}/, '')).join('\n');
const run = (results, sel, event = 'pull_request') => {
  const needs = Object.fromEntries(Object.entries(results).map(([k, v]) => [k, { result: v }]));
  const r = spawnSync('bash', ['-c', script], { env: { PATH: process.env.PATH, NEEDS: JSON.stringify(needs), SEL_INTEGRATION: sel.integration, SEL_WIDGET: sel.widget, EVENT: event }, encoding: 'utf8' });
  return r.status;
};
const ok = { changes: 'success', static: 'success', api: 'success', integration: 'success', widget: 'skipped' };
test('green PR with integration selected passes', () => assert.equal(run(ok, { integration: 'true', widget: 'false' }), 0));
test('static failed fails', () => assert.notEqual(run({ ...ok, static: 'failure' }, { integration: 'true', widget: 'false' }), 0));
test('always-on api cancelled fails', () => assert.notEqual(run({ ...ok, api: 'cancelled' }, { integration: 'true', widget: 'false' }), 0));
test('always-on job skipped fails', () => assert.notEqual(run({ ...ok, static: 'skipped' }, { integration: 'true', widget: 'false' }), 0));
test('selected integration skipped (wrongly skipped) fails', () => assert.notEqual(run({ ...ok, integration: 'skipped' }, { integration: 'true', widget: 'false' }), 0));
test('selected integration timed out/cancelled fails', () => assert.notEqual(run({ ...ok, integration: 'cancelled' }, { integration: 'true', widget: 'false' }), 0));
test('integration not selected and skipped passes', () => assert.equal(run({ ...ok, integration: 'skipped' }, { integration: 'false', widget: 'false' }), 0));
test('integration not selected but it ran fails (stale selection)', () => assert.notEqual(run(ok, { integration: 'false', widget: 'false' }), 0));
test('missing job entry fails', () => { const r = { ...ok }; delete r.api; assert.notEqual(run(r, { integration: 'true', widget: 'false' }), 0); });
test('main must select everything', () => assert.notEqual(run({ ...ok, integration: 'skipped' }, { integration: 'false', widget: 'false' }, 'push'), 0));
