import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Flag-key rename kiorex.<name> -> kiorly.<name> (name map N10). Keeps the workspace registry, the inventory and the control plane's pinned list in step.
const root = path.resolve(import.meta.dirname, '../..');
const read = (p: string) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const renames = read('platform/naming/flag-key-renames.json').renames as Record<string, string>;
const inventory = read('_docs/flags/FLAG_INVENTORY.json') as { flags: Array<{ flag: string; kind: string; legacyKey?: string; testEnv?: string; dependsOn?: string }> };
const registry = inventory.flags.filter((f) => f.kind === 'registry');

test('every old key maps to exactly one new key, one to one, by the prefix only', () => {
  const olds = Object.keys(renames);
  assert.equal(olds.length, 60);
  assert.equal(new Set(Object.values(renames)).size, olds.length);
  for (const [o, n] of Object.entries(renames)) { assert.match(o, /^kiorex\.[a-z0-9_.]+$/); assert.equal(n, o.replace(/^kiorex\./, 'kiorly.')); }
});

test('the inventory lists the new keys only; the old key survives as legacyKey; no kiorex.* flag key or dependency remains', () => {
  const stale = registry.filter((f) => f.flag in renames || /^kiorex\.[a-z_]+$/.test(f.flag) && f.flag in renames);
  assert.deepEqual(stale.map((f) => f.flag), []);
  const renamedRows = registry.filter((f) => f.legacyKey);
  assert.ok(renamedRows.length > 0);
  for (const f of renamedRows) assert.equal(renames[f.legacyKey!], f.flag);
  for (const f of registry) for (const d of (f.dependsOn ?? '').split(',').filter(Boolean)) assert.ok(!(d in renames), `${f.flag} still depends on legacy ${d}`);
});

test('the rename moved no flag between ON and KEEP_OFF (V5.1 baseline: 163 ON / 112 KEEP_OFF)', () => {
  const by = (v: string) => registry.filter((f) => f.testEnv === v).length;
  assert.equal(by('ON'), 163);
  assert.equal(by('KEEP_OFF'), 112);
  assert.equal(registry.length, 275);
});

test('the inventory generator applies the same rename map', () => {
  const src = fs.readFileSync(path.join(root, 'scripts/flags/inventory.mjs'), 'utf8');
  assert.match(src, /flag-key-renames\.json/);
});
