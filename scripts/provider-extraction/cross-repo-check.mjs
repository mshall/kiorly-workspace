#!/usr/bin/env node
// Cross-repository architecture test (V20 sections 7 and 9): once provider paths leave the marketplace repo, a boundary scanner that only looks at one repo
// reports a false zero. This check runs on BOTH checkouts and fails closed.
//   node cross-repo-check.mjs --marketplace <dir> --provider <dir> [--platform <dir>] [--manifest <extraction-manifest.json>] [--json]
// Rules (exit 1 on any):
//   X1 every module directory in the manifest exists in exactly one repo (never both, never neither): "disappearing source" cannot read as zero.
//      A module may instead be PACKAGE-OWNED, but only through an explicit manifest registration (`packageOwnedModules` + `approvedPackages`): the package must be
//      approved, its checkout (--platform) must carry the entry file and every registered export at a version inside the registered range, the module must not
//      also be repository-owned or exist as a directory in either repo, and every registered consumer must pin a compatible package version. A registered module whose
//      package checkout is not supplied FAILS (fail closed); an unregistered module that vanished still reads as "NEITHER repo", and an import of a repository-owned
//      module name through the package is an unregistered relocation. Package registration never suppresses missing-module detection.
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

// ---- package-owned modules (X1) -----------------------------------------------------------------------------------------------
const parseV = (v) => { const m = /^(\d+)\.(\d+)\.(\d+)/.exec(String(v ?? '')); return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null; };
const cmpV = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
/** Space-separated comparators only (>=, >, <=, <, =): enough for the registry, no new dependency. Unparseable input never satisfies. */
export function satisfies(version, range) {
  const v = parseV(version);
  if (!v || typeof range !== 'string' || !range.trim()) return false;
  for (const c of range.trim().split(/\s+/)) {
    const m = /^(>=|<=|>|<|=)?(\d+\.\d+\.\d+)$/.exec(c);
    if (!m) return false;
    const d = cmpV(v, parseV(m[2])), op = m[1] ?? '=';
    if (!((op === '>=' && d >= 0) || (op === '<=' && d <= 0) || (op === '>' && d > 0) || (op === '<' && d < 0) || (op === '=' && d === 0))) return false;
  }
  return true;
}
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
/** Names a TypeScript entry file exports (re-export lists, `export type {}`, and declarations). */
export function exportedNames(text) {
  const out = new Set();
  for (const m of text.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)) for (const part of m[1].split(',')) { const n = part.trim().split(/\s+as\s+/).pop().trim(); if (n) out.add(n); }
  for (const m of text.matchAll(/export\s+(?:declare\s+)?(?:abstract\s+)?(?:class|const|let|var|function|interface|type|enum)\s+([A-Za-z_$][\w$]*)/g)) out.add(m[1]);
  return out;
}
const escRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function checkPackageOwned({ manifest, platform, marketplace, provider, mDirs, pDirs, mFiles, pFiles, errs }) {
  const approved = manifest.approvedPackages ?? {};
  const registered = manifest.packageOwnedModules ?? [];
  const repoOwned = new Set([...(manifest.providerModules ?? []), ...(manifest.marketplaceModules ?? []), ...(manifest.sharedModules ?? [])]);
  const roots = { marketplace, provider };
  const seen = new Set();
  const platformPkg = platform ? readJson(path.join(platform, 'package.json')) : null;
  for (const m of registered) {
    const tag = `X1 package-owned module ${m.module}`;
    if (seen.has(m.module)) { errs.push(`${tag} is registered twice`); continue; }
    seen.add(m.module);
    const ap = approved[m.package];
    if (!ap) errs.push(`${tag} is registered to unapproved package ${m.package} (incorrect package ownership)`);
    if (repoOwned.has(m.module)) errs.push(`${tag} is also listed as a repository-owned module (incorrect ownership: one owner only)`);
    if (mDirs.has(m.module) || pDirs.has(m.module)) errs.push(`${tag} also exists as a directory in ${mDirs.has(m.module) ? 'the marketplace' : 'the provider'} repo (duplicate source)`);
    for (const f of ['entry', 'importSpecifier', 'versionRange']) if (typeof m[f] !== 'string' || !m[f]) errs.push(`${tag} registration lacks ${f}`);
    if (!Array.isArray(m.exports) || m.exports.length === 0) errs.push(`${tag} registration lists no exported symbols`);
    if (!Array.isArray(m.consumers) || m.consumers.length === 0 || m.consumers.some((c) => !roots[c])) errs.push(`${tag} registration needs consumers from [marketplace, provider]`);
    if (!platform) { errs.push(`${tag} cannot be verified: no package checkout supplied (--platform), fail closed`); continue; }
    if (!platformPkg) { errs.push(`${tag} cannot be verified: ${path.join(platform, 'package.json')} unreadable`); continue; }
    if (platformPkg.name !== m.package) errs.push(`${tag} incorrect package ownership: the supplied checkout is ${platformPkg.name}, the registry says ${m.package}`);
    if (ap?.versionRange && !satisfies(platformPkg.version, ap.versionRange)) errs.push(`${tag} package version ${platformPkg.version} is outside the approved range ${ap.versionRange}`);
    if (!satisfies(platformPkg.version, m.versionRange)) errs.push(`${tag} package version ${platformPkg.version} is outside the registered range ${m.versionRange}`);
    const entryFile = path.join(platform, m.entry);
    if (!fs.existsSync(entryFile)) errs.push(`${tag} package entry ${m.entry} is missing (module deleted or relocated without updating the registry)`);
    else {
      const have = exportedNames(fs.readFileSync(entryFile, 'utf8'));
      for (const n of m.exports ?? []) if (!have.has(n)) errs.push(`${tag} export ${n} was deleted from package entry ${m.entry}`);
    }
    // the marketplace's canonical ownership registry (apps/api/boundaries/ownership-registry.json) must agree with this registration
    const regFile = path.join(marketplace, 'apps/api/boundaries/ownership-registry.json');
    const reg = readJson(regFile);
    if (!reg?.entries) errs.push(`${tag} cannot be reconciled: canonical ownership registry ${path.relative(marketplace, regFile)} is missing or unreadable (fail closed)`);
    else {
      const dir = path.basename(m.packageDir ?? '');
      const e = reg.entries.find((x) => x.dir === dir);
      if (!e) errs.push(`${tag} is not in the canonical ownership registry (no entry for ${dir})`);
      else {
        if (e.zone !== 'SHARED') errs.push(`${tag} canonical registry classifies ${dir} as ${e.zone}, expected SHARED (incorrect ownership)`);
        if (ap?.repo && e.repo !== ap.repo) errs.push(`${tag} canonical registry names repo ${e.repo}, the approved package repo is ${ap.repo} (incorrect ownership)`);
        if (!e.presence?.package || e.presence?.marketplaceSrc) errs.push(`${tag} canonical registry presence is not package-only (${JSON.stringify(e.presence)})`);
        const rp = e.package;
        if (!rp) errs.push(`${tag} canonical registry entry ${dir} carries no package registration`);
        else {
          if (rp.name !== m.package) errs.push(`${tag} canonical registry package ${rp.name} differs from the manifest package ${m.package}`);
          if (rp.versionRange !== m.versionRange) errs.push(`${tag} canonical registry versionRange ${rp.versionRange} differs from the manifest ${m.versionRange}`);
          if (JSON.stringify([...(rp.exports ?? [])].sort()) !== JSON.stringify([...(m.exports ?? [])].sort())) errs.push(`${tag} canonical registry exports differ from the manifest exports`);
        }
      }
    }
    for (const c of m.consumers ?? []) {
      if (!roots[c]) continue;
      const lock = readJson(path.join(roots[c], 'libs.lock.json'));
      const v = lock?.platform?.version;
      if (!v) errs.push(`${tag} consumer ${c} has no libs.lock.json platform.version (cannot prove compatibility)`);
      else if (!satisfies(v, m.versionRange)) errs.push(`${tag} consumer ${c} pins ${m.package} ${v}, outside the registered range ${m.versionRange} (incompatible)`);
    }
    // consumers may only import symbols the registry declares (an import of an undeclared symbol is an unregistered contract)
    const declared = new Set(m.exports ?? []);
    const re = new RegExp(`import\\s+(?:type\\s+)?\\{([^}]*)\\}\\s+from\\s+['"]${escRe(m.importSpecifier ?? '\u0000')}['"]`, 'g');
    for (const [name, files, root] of [['marketplace', mFiles, marketplace], ['provider', pFiles, provider]]) {
      for (const f of files) {
        const text = fs.readFileSync(f, 'utf8');
        if (!text.includes(m.importSpecifier ?? '\u0000')) continue;
        for (const im of text.matchAll(re)) for (const part of im[1].split(',')) { const n = part.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0].trim(); if (n && !declared.has(n)) errs.push(`${tag} ${path.relative(root, f)} (${name}) imports undeclared symbol ${n} from ${m.importSpecifier}`); }
      }
    }
  }
  // unregistered relocation: a repository-owned module name imported through the package
  const segOwned = new Set([...(manifest.providerModules ?? []), ...(manifest.marketplaceModules ?? [])]);
  const regSegs = new Set(registered.map((m) => (m.importSpecifier ?? '').split('/')[2]));
  for (const [name, files, root] of [['marketplace', mFiles, marketplace], ['provider', pFiles, provider]]) {
    for (const f of files) {
      const text = fs.readFileSync(f, 'utf8');
      if (!text.includes('@kiorly/platform/')) continue;
      for (const im of text.matchAll(/['"]@kiorly\/platform\/([^/'"]+)/g)) if (segOwned.has(im[1]) && !regSegs.has(im[1])) errs.push(`X1 ${path.relative(root, f)} (${name}) imports repository-owned module ${im[1]} through @kiorly/platform: unregistered package relocation (register it in packageOwnedModules)`);
    }
  }
}

export function check({ marketplace, provider, manifest, platform }) {
  const errs = [];
  const srcOf = (root) => path.join(root, 'apps/api/src');
  const dirsOf = (root) => (fs.existsSync(srcOf(root)) ? fs.readdirSync(srcOf(root), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : []);
  const mDirs = new Set(dirsOf(marketplace)), pDirs = new Set(dirsOf(provider));
  const providerOwned = new Set(manifest.providerModules), marketOwned = new Set(manifest.marketplaceModules);
  // a module listed as repository-owned is judged by the repository rules below even when it is also registered as package-owned (that conflict is itself an X1 error)
  const bridgeDirs = new Set(manifest.bridgeDirs ?? []), bridgeTables = new Set(manifest.bridgeTables ?? []);
  // X1
  for (const d of providerOwned) { const inM = mDirs.has(d), inP = pDirs.has(d); if (inM && inP) errs.push(`X1 provider module ${d} exists in BOTH repos (duplicate source)`); else if (!inM && !inP) errs.push(`X1 provider module ${d} exists in NEITHER repo (lost source, would read as zero violations; if it moved to an approved package, register it in packageOwnedModules)`); }
  for (const d of marketOwned) if (!mDirs.has(d)) errs.push(`X1 marketplace module ${d} missing from the marketplace repo`);
  const mFiles = walk(srcOf(marketplace)), pFiles = walk(srcOf(provider));
  checkPackageOwned({ manifest, platform, marketplace, provider, mDirs, pDirs, mFiles, pFiles, errs });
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
  const { errs, scanned } = check({ marketplace: path.resolve(arg('--marketplace')), provider: path.resolve(arg('--provider')), manifest, platform: arg('--platform') ? path.resolve(arg('--platform')) : undefined });
  const byRule = {}; for (const e of errs) byRule[e.split(' ')[0]] = (byRule[e.split(' ')[0]] ?? 0) + 1;
  console.log(JSON.stringify({ scanned, violations: errs.length, byRule }));
  const lim = Number(arg('--limit') ?? 200); for (const e of errs.slice(0, lim)) console.log(e);
  process.exit(errs.length ? 1 : 0);
}
