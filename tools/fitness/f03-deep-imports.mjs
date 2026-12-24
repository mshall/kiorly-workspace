#!/usr/bin/env node
// F-03 deep-import ratchet checker (AH-E2). Counts imports of `@kiorly/platform/<subpath>` in a consumer checkout and compares to the committed baseline.
//   node tools/fitness/f03-deep-imports.mjs <checkout> --consumer marketplace|provider [--baseline file] [--enforce] [--json]
// Shadow (default): prints, always exits 0 (except usage/IO errors, exit 2). --enforce: exit 1 when the total exceeds the baseline. Read-only, no network.
// Counted: `from '...'`, bare `import '...'`, `import('...')`, `require('...')` whose specifier is `@kiorly/platform/<subpath>`.
// Entry points (core, pay, comms, identity: baseline.entryPoints) are not deep and are not counted. Spec files are counted (AH-B5 convention).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_BASELINE = path.join(here, 'baselines', 'f03-deep-imports.json');
const EXT = /\.(?:[cm]?[jt]sx?)$/;
const SKIP = new Set(['node_modules', 'dist', '.git', 'coverage', '.next', 'build']);
const SPEC = /(?:from\s*|import\s*\(?\s*|require\s*\(\s*)(['"])@kiorly\/platform\/([^'"\s]+)\1/g;

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP.has(e.name)) yield* walk(path.join(dir, e.name)); }
    else if (e.isFile() && EXT.test(e.name) && !e.name.endsWith('.d.ts')) yield path.join(dir, e.name);
  }
}

export function countDeepImports(root, entryPoints = ['core', 'pay', 'comms', 'identity']) {
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) throw new Error(`not a directory: ${root}`);
  const entries = new Set(entryPoints); const bySub = new Map(); let total = 0; let files = 0;
  for (const f of walk(root)) {
    files++;
    for (const m of fs.readFileSync(f, 'utf8').matchAll(SPEC)) {
      const sub = m[2].replace(/\.(?:js|json)$/, '');
      if (entries.has(sub)) continue;
      total++; bySub.set(sub, (bySub.get(sub) ?? 0) + 1);
    }
  }
  const top = [...bySub.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 20).map(([subpath, count]) => ({ subpath, count }));
  return { total, distinctSubpaths: bySub.size, filesScanned: files, top20: top };
}

export function compare(result, baselineEntry) {
  const base = baselineEntry?.total;
  if (typeof base !== 'number') return { status: 'error', message: 'no numeric baseline for consumer' };
  const delta = result.total - base;
  return { status: delta > 0 ? 'growth' : delta < 0 ? 'shrunk' : 'same', baseline: base, delta, verified: baselineEntry.verified === true };
}

function main(argv) {
  const args = argv.slice(2); const opt = { enforce: false, json: false }; const pos = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--enforce') opt.enforce = true; else if (a === '--json') opt.json = true;
    else if (a === '--consumer') opt.consumer = args[++i]; else if (a === '--baseline') opt.baseline = args[++i]; else pos.push(a);
  }
  if (pos.length !== 1 || !opt.consumer) { console.error('usage: f03-deep-imports.mjs <checkout> --consumer <name> [--baseline file] [--enforce] [--json]'); return 2; }
  let base; try { base = JSON.parse(fs.readFileSync(opt.baseline ?? DEFAULT_BASELINE, 'utf8')); } catch (e) { console.error(`baseline unreadable: ${e.message}`); return 2; }
  let res; try { res = countDeepImports(pos[0], base.entryPoints); } catch (e) { console.error(e.message); return 2; }
  const cmp = compare(res, base.consumers?.[opt.consumer]);
  if (cmp.status === 'error') { console.error(`F-03 ${opt.consumer}: ${cmp.message}`); return 2; }
  if (opt.json) console.log(JSON.stringify({ consumer: opt.consumer, mode: opt.enforce ? 'enforce' : 'shadow', ...res, ...cmp }, null, 2));
  else {
    console.log(`F-03 deep imports (${opt.consumer}, ${opt.enforce ? 'enforce' : 'shadow'}): total ${res.total}, distinct subpaths ${res.distinctSubpaths}, files scanned ${res.filesScanned}`);
    console.log(`baseline ${cmp.baseline}${cmp.verified ? '' : ' (UNVERIFIED, from AH-B5)'}: ${cmp.status} (${cmp.delta >= 0 ? '+' : ''}${cmp.delta})`);
    console.log('top 20 subpaths:'); for (const t of res.top20) console.log(`  ${String(t.count).padStart(5)}  ${t.subpath}`);
    if (res.filesScanned === 0) console.log('WARNING: no source files scanned; check the checkout path');
  }
  return opt.enforce && cmp.status === 'growth' ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv));
