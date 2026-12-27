#!/usr/bin/env node
// prisma-pin fitness check (W223). Fails when a tracked file runs the Prisma CLI through a package runner without an explicit
// version of the repo's pinned major: the npm `latest` tag of `prisma` is Prisma 8 (no generate/migrate, telemetry on by default),
// so an unpinned runner call installs a different engine than the one the repo is built for.
//   node tools/fitness/prisma-pin.mjs <checkout> [--major 7] [--json]
// Exit: 0 clean, 1 violations, 2 usage / IO / fail-closed (no file scanned). Read-only, no network, no dependencies, no baseline, no allow-list.
// Flagged: `npx|bunx|pnpm dlx|pnpm exec|yarn dlx|npm exec|bun x prisma` (also with flags such as --yes, -p, -w x, --) and the array form
//   ("npx", ["--yes", "prisma", ...]) used by spawn/exec code, YAML `command:` lists and Dockerfile CMD lists, plus any `prisma@latest|next|beta|dev|<other major>`.
// Accepted: an explicit spec whose first number is the pinned major (prisma@7, prisma@7.10.1, prisma@^7, prisma@7.x); `--no-install` / `--no`
//   (the runner never downloads); an unpinned call when the repo declares `prisma` as a local dependency of the pinned major in ANY tracked
//   package.json (resolved from node_modules/.bin; docs and scripts of that repo run inside its checkout); an unpinned call after a same-line
//   `cd <dir> &&` / `;`, or on a `docker|podman exec|run` / `kubectl exec` command (runs inside another tree or an image that carries its own
//   install; same logical line, backslash and `&&` continuations included: heuristic, documented in the README).
// Scanned: package.json, Dockerfile*, *.dockerfile, Containerfile, compose and workflow YAML (any *.yml/*.yaml), shell, js/ts, Makefile, markdown.
// Not scanned: lockfiles, other JSON, node_modules, vendored/build output, and this tool's own two files (their examples are deliberately bad).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const DEFAULT_MAJOR = 7;
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.next', '.turbo', 'vendor', '.angular', 'out']);
const SELF = new Set(['prisma-pin.mjs', 'prisma-pin.test.mjs']);
const SCAN_EXT = /\.(?:ya?ml|sh|bash|zsh|[cm]?[jt]sx?|mk|mdx?|mdc|dockerfile)$/i;
const SCAN_NAME = /^(?:package\.json|Dockerfile(?:\.[\w.-]+)?|Containerfile|Makefile|justfile)$/;
const MAX_BYTES = 2 * 1024 * 1024;

export function isScanned(rel) {
  const base = rel.split('/').pop();
  if (SELF.has(base) && rel.includes('tools/fitness/')) return false;
  if (rel.split('/').some((p) => SKIP_DIRS.has(p))) return false;
  return SCAN_NAME.test(base) || SCAN_EXT.test(base);
}

// The runner prefix. Value-taking flags are listed so `npm exec -w api -- prisma` and `npx -p pkg prisma` are followed.
const RUNNER = String.raw`(?:\bnpx|\bbunx|\bpnpx|\bpnpm\s+(?:dlx|exec)|\byarn\s+dlx|\bnpm\s+exec|\bbun\s+x)`;
const VALUE_FLAGS = String.raw`(?:-w|--workspace|-p|--package|--prefix|-c|--cache|--registry|--userconfig|--node-options)`;
const FLAG = String.raw`(?:${VALUE_FLAGS}(?:=\S+|\s+[^\s-]\S*)|--?[\w-]+(?:=\S+)?)`;
const SPEC = String.raw`prisma(?:@[^\s'"\x60)\]}|;&<>]*)?`;
const SHELL_RE = new RegExp(String.raw`${RUNNER}((?:\s+${FLAG})*)\s+(${SPEC})(?=[\s'"\x60)\]}|;&<>]|$)`, 'g');
// Array form: "npx", ["--yes", "prisma", ...]  /  ['npx','prisma']  /  "command":["npx","prisma",...]
const ARRAY_RE = /['"](?:npx|bunx|pnpx)['"]\s*,\s*\[?\s*((?:['"]-[^'"]*['"]\s*,\s*)*)['"](prisma(?:@[^'"]*)?)['"]/g;
const LATEST_RE = /\bprisma@(?:latest|next|beta|dev|canary)\b/g;

export function specMajor(spec) {
  const m = /^(?:[\^~>=<v\s]*)(\d+)/.exec(spec ?? '');
  return m ? Number(m[1]) : null;
}

function noInstall(flags) { return /(?:^|[\s'",])(?:--no-install|--no)(?=[\s'",=]|$)/.test(flags); }

// One line -> array of {col, text, why}. `localOk` says the repo declares prisma locally at the pinned major.
export function scanLine(line, { major = DEFAULT_MAJOR, localOk = false, ctx = '' } = {}) {
  const out = []; const seen = new Set();
  const add = (col, text, why) => { const k = col + ':' + why; if (!seen.has(k)) { seen.add(k); out.push({ col: col + 1, text: text.trim(), why }); } };
  const judge = (m, flags, spec, isArray) => {
    const at = spec.indexOf('@'); const ver = at === -1 ? null : spec.slice(at + 1);
    if (ver !== null) {
      if (ver === '') return add(m.index, m[0], 'empty version after prisma@');
      const v = specMajor(ver);
      if (v === major) return;
      return add(m.index, m[0], v === null ? `non-numeric tag \`${spec}\` (pin prisma@${major})` : `prisma@${v} is not the pinned major ${major}`);
    }
    if (noInstall(flags)) return;
    if (localOk) return;
    const before = ctx + line.slice(0, m.index);
    if (!isArray && /\b(?:docker|podman)\s+(?:exec|run)\b|\bkubectl\s+exec\b/.test(before)) return;
    if (!isArray && /\bcd\s+[^&;|]+(?:&&|;)/.test(before)) return;
    add(m.index, m[0], `unpinned: use prisma@${major} (the npm latest tag is Prisma 8)`);
  };
  for (const m of line.matchAll(SHELL_RE)) judge(m, m[1] ?? '', m[2], false);
  for (const m of line.matchAll(ARRAY_RE)) judge(m, m[1] ?? '', m[2], true);
  for (const m of line.matchAll(LATEST_RE)) {
    // already reported with its runner prefix? only add when no runner finding covers this column
    if (!out.some((o) => o.col - 1 <= m.index && m.index <= o.col - 1 + o.text.length + 40)) add(m.index, m[0], `floating tag \`${m[0]}\` (pin prisma@${major})`);
  }
  return out;
}

// package.json texts -> true when any declares prisma (dependencies, devDependencies, optionalDependencies, peerDependencies) with the pinned major.
export function localPrismaOk(packageJsonTexts, major = DEFAULT_MAJOR) {
  const found = { declared: false, majors: [] };
  for (const t of packageJsonTexts) {
    let j; try { j = JSON.parse(t); } catch { continue; }
    for (const k of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
      const v = j?.[k]?.prisma; if (typeof v !== 'string') continue;
      found.declared = true; found.majors.push(specMajor(v));
    }
  }
  return { ...found, ok: found.declared && found.majors.every((x) => x === major) };
}

export function scanFiles(files, opts = {}) {
  const major = opts.major ?? DEFAULT_MAJOR;
  const local = localPrismaOk(Object.entries(files).filter(([p]) => p.split('/').pop() === 'package.json').map(([, t]) => t), major);
  const findings = []; let scanned = 0; let lines = 0;
  for (const [rel, text] of Object.entries(files)) {
    if (!isScanned(rel)) continue;
    scanned++;
    const ls = text.split('\n'); lines += ls.length;
    let ctx = '';
    for (let i = 0; i < ls.length; i++) {
      const cont = /(?:\\|&&|\|\|)\s*$/.test(ls[i]); // a shell command continued on the next line keeps its cd / docker context
      if (ls[i].length <= 4000 && /prisma/.test(ls[i])) {
        for (const f of scanLine(ls[i], { major, localOk: local.ok, ctx })) findings.push({ file: rel, line: i + 1, ...f });
      }
      ctx = cont ? (ctx + ls[i].slice(0, 4000) + ' ') : '';
    }
  }
  return { findings, scanned, lines, local, major };
}

function listFiles(root) {
  const g = spawnSync('git', ['-C', root, 'ls-files', '-z'], { encoding: 'utf8', maxBuffer: 256 << 20 });
  if (g.status === 0 && g.stdout) return g.stdout.split('\0').filter(Boolean);
  const out = [];
  (function walk(dir, rel) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(path.join(dir, e.name), rel ? `${rel}/${e.name}` : e.name); }
      else if (e.isFile()) out.push(rel ? `${rel}/${e.name}` : e.name);
    }
  })(root, '');
  return out;
}

export function loadTree(root) {
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) throw new Error(`not a directory: ${root}`);
  const files = {};
  for (const rel of listFiles(root)) {
    const base = rel.split('/').pop();
    if (!(isScanned(rel) || base === 'package.json')) continue;
    if (rel.split('/').some((p) => SKIP_DIRS.has(p))) continue;
    const abs = path.join(root, rel);
    let st; try { st = fs.statSync(abs); } catch { continue; }
    if (!st.isFile() || st.size > MAX_BYTES) continue;
    files[rel] = fs.readFileSync(abs, 'utf8');
  }
  return files;
}

function main(argv) {
  const args = argv.slice(2); const opt = { json: false, major: DEFAULT_MAJOR }; const pos = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--json') opt.json = true;
    else if (a === '--major') { opt.major = Number(args[++i]); }
    else if (a.startsWith('--')) { console.error(`unknown option ${a}`); return 2; }
    else pos.push(a);
  }
  if (pos.length !== 1 || !Number.isInteger(opt.major) || opt.major < 1) { console.error('usage: prisma-pin.mjs <checkout> [--major N] [--json]'); return 2; }
  let res; try { res = scanFiles(loadTree(pos[0]), { major: opt.major }); } catch (e) { console.error(e.message); return 2; }
  if (res.scanned === 0) { console.error('prisma-pin: no file scanned (empty or wrong checkout path); failing closed'); return 2; }
  if (opt.json) console.log(JSON.stringify({ check: 'prisma-pin', major: res.major, filesScanned: res.scanned, linesScanned: res.lines, localPrisma: res.local, violations: res.findings.length, findings: res.findings }, null, 2));
  else {
    for (const f of res.findings) console.log(`${f.file}:${f.line}:${f.col}: ${f.why}: ${f.text}`);
    console.log(`prisma-pin (major ${res.major}): ${res.findings.length} violation(s), ${res.scanned} files, ${res.lines} lines; local prisma dependency: ${res.local.declared ? (res.local.ok ? 'yes (pinned major)' : 'yes (other major)') : 'no'}`);
  }
  return res.findings.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv));
