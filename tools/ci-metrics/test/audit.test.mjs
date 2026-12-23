import test from 'node:test';
import assert from 'node:assert/strict';
import { auditWorkflow, findings } from '../audit.mjs';

const wf = (extra = '', timeout = '') => `name: ci
on:
  push:
    branches: [main]
  pull_request:
${extra}
jobs:
  test:
    runs-on: ubuntu-latest
${timeout}    steps:
      - run: echo hi
  lint:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - run: echo hi
  call:
    uses: ./.github/workflows/x.yml
`;

test('jobs without timeout-minutes are listed; reusable calls are separate', () => {
  const f = findings('ci.yml', wf());
  assert.deepEqual(f.no_timeout, ['test']);
  assert.deepEqual(f.reusable_calls, ['call']);
  assert.equal(f.jobs, 3);
  assert.deepEqual(f.triggers, ['pull_request', 'push']);
});

test('risk: timeout gap on push without concurrency is the hung-job class', () => {
  assert.equal(findings('ci.yml', wf()).risk, 'timeout-gap+no-concurrency');
  assert.equal(findings('ci.yml', wf('concurrency:\n  group: a\n  cancel-in-progress: true')).risk, 'timeout-gap');
});

test('all timeouts and concurrency present is ok; inline on-list and job-level concurrency are read', () => {
  assert.equal(findings('ci.yml', wf('concurrency: { group: a }', '    timeout-minutes: 10\n')).risk, 'ok');
  const a = auditWorkflow('on: [push, workflow_dispatch]\njobs:\n  a:\n    runs-on: x\n    concurrency: g\n    timeout-minutes: 3\n');
  assert.deepEqual(a.triggers, ['push', 'workflow_dispatch']);
  assert.equal(a.hasConcurrency, true);
  assert.equal(a.jobs[0].timeout, true);
});

test('comments and step-level timeouts do not count as job timeout', () => {
  const a = auditWorkflow('on: push\njobs:\n  a:\n    runs-on: x\n    # timeout-minutes: 5\n    steps:\n      - run: x\n        timeout-minutes: 5\n');
  assert.equal(a.jobs[0].timeout, false);
});
