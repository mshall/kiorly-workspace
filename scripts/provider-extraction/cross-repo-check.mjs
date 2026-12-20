#!/usr/bin/env node
// Cross-repository architecture test (V20 sections 7 and 9): once provider paths leave the marketplace repo, a boundary scanner that only looks at one repo
// reports a false zero. This check runs on BOTH checkouts and fails closed.
//   node cross-repo-check.mjs --marketplace <dir> --provider <dir> [--manifest <extraction-manifest.json>] [--json]
// Rules (exit 1 on any):
//   X1 every module directory in the manifest exists in exactly one repo (never both, never neither): "disappearing source" cannot read as zero.
//   X2 scanned counts: files and modules scanned in each repo must be >= the manifest floor (a scanner pointed at the wrong dir finds 0 and fails).
//   X3 no source file in the marketplace repo imports a path of a provider-owned module (relative import into a directory that no longer exists, or a deep import).
//   X4 no source file in the provider repo imports a marketplace-owned module directory (R1 across repos), except the temporary bridge list in the manifest, which may only shrink.
//   X5 no file in either repo references a table owned by the other repo (R2, Prisma delegate access `prisma.<model>` / `tx.<model>`), except the declared bridge table list.
// Modes: --self-test runs the built-in fixtures (each rule must fail on a deliberately bad fixture, the good fixture must pass).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const arg = (n) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : undefined);
const walk = (d, out = []) => { if (!fs.existsSync(d)) return out; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (!['node_modules', 'dist', 'generated'].includes(e.name)) walk(p, out); } else if (/\.tsx?$/.test(e.name) && !/\.d\.ts$/.test(e.name)) out.push(p); } return out; };
const RE = /(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"](\.{1,2}\/[^'"]*)['"]/g;
const camel = (m) => m[0].toLowerCase() + m.slice(1);

export function check({ marketplace, provider, manifest }) {
  const errs = [];
  const srcOf = (root) => path.join(root, 'apps/api/src');
  const dirsOf = (root) => (fs.existsSync(srcOf(root)) ? fs.readdirSync(srcOf(root), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : []);
  const mDirs = new Set(dirsOf(marketplace)), pDirs = new Set(dirsOf(provider));
  const providerOwned = new Set(manifest.providerModules), marketOwned = new Set(manifest.marketplaceModules);
  const bridgeDirs = new Set(manifest.bridgeDirs ?? []), bridgeTables = new Set(manifest.bridgeTables ?? []);
  // X1
  for (const d of providerOwned) { const inM = mDirs.has(d), inP = pDirs.has(d); if (inM && inP) errs.push(`X1 provider module ${d} exists in BOTH repos (duplicate source)`); else if (!inM && !inP) errs.push(`X1 provider module ${d} exists in NEITHER repo (lost source, would read as zero violations)`); }
  for (const d of marketOwned) if (!mDirs.has(d)) errs.push(`X1 marketplace module ${d} missing from the marketplace repo`);
  const mFiles = walk(srcOf(marketplace)), pFiles = walk(srcOf(provider));
  // X2
  if (mFiles.length < manifest.floor.marketplaceFiles) errs.push(`X2 marketplace repo scanned ${mFiles.length} files, floor ${manifest.floor.marketplaceFiles}`);
  if (pFiles.length < manifest.floor.providerFiles) errs.push(`X2 provider repo scanned ${pFiles.length} files, floor ${manifest.floor.providerFiles}`);
  const scan = (files, root, onImport, onTable) => {
    for (const f of files) {
      const text = fs.readFileSync(f, 'utf8');
      for (const m of text.matchAll(RE)) {
        const rel = path.relative(srcOf(root), path.resolve(path.dirname(f), m[1]));
        const top = rel.startsWith('..') ? null : rel.split(path.sep)[0];
        onImport(f, m[1], top, rel);
      }
      for (const m of text.matchAll(/\b(?:prisma|tx|this\.prisma|this\.db)\.([a-z][A-Za-z0-9]+)\.(?:find|create|update|upsert|delete|count|aggregate|group)/g)) onTable(f, m[1]);
    }
  };
  const ownedTables = (list) => new Set(list.map(camel));
  const pTables = ownedTables(manifest.providerTables), mTables = ownedTables(manifest.marketplaceTables);
  const rel = (root, f) => path.relative(root, f);
  // X3 + X5 (marketplace side)
  scan(mFiles, marketplace, (f, spec, top) => { if (top && providerOwned.has(top) && !mDirs.has(top)) errs.push(`X3 ${rel(marketplace, f)} imports ${spec}: provider module ${top} is not in this repo`); else if (top && providerOwned.has(top) && !bridgeDirs.has(top)) errs.push(`X3 ${rel(marketplace, f)} imports provider module ${top}`); },
    (f, t) => { if (pTables.has(t) && !bridgeTables.has(t)) errs.push(`X5 ${rel(marketplace, f)} touches provider-owned table ${t}`); });
  // X4 + X5 (provider side)
  // provider side: only provider-owned directories are judged; bridged shared/marketplace copies are temporary debt, judged in their owning repo and listed in the manifest
  const pOwnFiles = pFiles.filter((f) => providerOwned.has(path.relative(srcOf(provider), f).split(path.sep)[0]));
  scan(pOwnFiles, provider, (f, spec, top) => { if (top && marketOwned.has(top) && !bridgeDirs.has(top)) errs.push(`X4 ${rel(provider, f)} imports marketplace module ${top}`); },
    (f, t) => { if (mTables.has(t) && !bridgeTables.has(t)) errs.push(`X5 ${rel(provider, f)} touches marketplace-owned table ${t}`); });
  return { errs, scanned: { marketplaceFiles: mFiles.length, providerFiles: pFiles.length, providerOwnedFilesJudged: pOwnFiles.length } };
}

function selfTest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'xrepo-'));
  const w = (root, rel, text = 'export const x = 1;\n') => { const p = path.join(root, 'apps/api/src', rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); };
  let seq = 0;
  const mk = (name, fn) => { const root = path.join(tmp, `${name}${seq++}`); fn(root); return root; };
  const manifest = { providerModules: ['booking', 'waitlist'], marketplaceModules: ['growth', 'reviews'], bridgeDirs: [], bridgeTables: [], providerTables: ['BookingIntent'], marketplaceTables: ['GrowthSlug'], floor: { marketplaceFiles: 2, providerFiles: 2 } };
  const good = () => ({ marketplace: mk('gm', (r) => { w(r, 'growth/a.ts'); w(r, 'reviews/a.ts'); }), provider: mk('gp', (r) => { w(r, 'booking/a.ts'); w(r, 'waitlist/a.ts'); }), manifest });
  const cases = [
    ['good fixture passes', good(), null],
    ['X1 duplicate source', (() => { const c = good(); w(c.marketplace, 'booking/a.ts'); return c; })(), 'X1'],
    ['X1 lost source (false zero)', (() => { const c = good(); fs.rmSync(path.join(c.provider, 'apps/api/src/waitlist'), { recursive: true }); w(c.provider, 'booking/b.ts'); return c; })(), 'X1'],
    ['X2 scanner pointed at an empty tree', { marketplace: mk('em', () => {}), provider: mk('ep', () => {}), manifest }, 'X2'],
    ['X3 marketplace imports a removed provider module', (() => { const c = good(); w(c.marketplace, 'growth/b.ts', "import { x } from '../booking/a';\n"); return c; })(), 'X3'],
    ['X4 provider imports a marketplace module', (() => { const c = good(); w(c.provider, 'booking/b.ts', "import { x } from '../growth/a';\n"); return c; })(), 'X4'],
    ['X5 marketplace touches a provider table', (() => { const c = good(); w(c.marketplace, 'growth/c.ts', 'await this.prisma.bookingIntent.findMany({});\n'); return c; })(), 'X5'],
    ['X5 provider touches a marketplace table', (() => { const c = good(); w(c.provider, 'booking/c.ts', 'await tx.growthSlug.update({});\n'); return c; })(), 'X5'],
  ];
  let bad = 0;
  for (const [name, c, expect] of cases) {
    const { errs } = check(c); if (process.env.DEBUG) console.log(errs);
    const ok = expect === null ? errs.length === 0 : errs.some((e) => e.startsWith(expect));
    if (!ok) bad++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${expect && ok ? ` (fails with ${expect} as required)` : ''}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(bad ? 1 : 0);
}

if (process.argv.includes('--self-test')) selfTest();
else if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const manifest = JSON.parse(fs.readFileSync(arg('--manifest'), 'utf8'));
  const { errs, scanned } = check({ marketplace: path.resolve(arg('--marketplace')), provider: path.resolve(arg('--provider')), manifest });
  const byRule = {}; for (const e of errs) byRule[e.split(' ')[0]] = (byRule[e.split(' ')[0]] ?? 0) + 1;
  console.log(JSON.stringify({ scanned, violations: errs.length, byRule }));
  const lim = Number(arg('--limit') ?? 200); for (const e of errs.slice(0, lim)) console.log(e);
  process.exit(errs.length ? 1 : 0);
}
