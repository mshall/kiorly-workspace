import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const doc = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../_docs/identity/placement.json'), 'utf8'),
) as {
  hosted_test: { provider: string; region: string; huaweiForbidden: boolean };
  production: Record<string, { provider: string | null; region: string | null; enabled: boolean; awsForbidden?: boolean }>;
  unknownTarget: string;
};

describe('identity placement (ADR-115)', () => {
  it('pins hosted TEST to AWS eu-central-1 and forbids Huawei TEST', () => {
    assert.equal(doc.hosted_test.provider, 'aws');
    assert.equal(doc.hosted_test.region, 'eu-central-1');
    assert.equal(doc.hosted_test.huaweiForbidden, true);
  });
  it('pins Egypt production to Huawei Cairo, disabled until approval', () => {
    assert.equal(doc.production.EG.provider, 'huawei');
    assert.equal(doc.production.EG.region, 'af-north-1');
    assert.equal(doc.production.EG.enabled, false);
    assert.equal(doc.production.EG.awsForbidden, true);
  });
  it('keeps AE disabled and SA unresolved; unknown markets deny', () => {
    assert.equal(doc.production.AE.enabled, false);
    assert.equal(doc.production.SA.provider, null);
    assert.equal(doc.unknownTarget, 'deny');
  });
});
