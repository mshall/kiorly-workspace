#!/usr/bin/env node
// Q-533/Q-794 follow-up: regenerate the pinned manifest for kx-host-refresh.sh from a git ref of THIS repository.
// The manifest lists exactly the files cloud-init installs into /usr/local/lib/kx from a fresh host:
//   infra/tofu/deploy/host/*            except cloud-init.yaml.tftpl and *.md
//   infra/tofu/deploy/env/*.template
// (same selection as infra/tofu/modules/stack/main.tf local.host_files). sha256 is over the raw file bytes; mode 0755 for *.sh,
// 0644 otherwise. Deterministic output for a ref (no timestamp of "now"; pinnedAt is the commit date).
//
// Usage: node infra/tofu/deploy/scripts/kx-host-refresh-manifest.mjs [--ref <git-ref>] [--out <file>]
// Default ref: origin/main (falls back to HEAD when origin/main is absent). Exit 0 ok, 2 bad ref/usage.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..', '..', '..', '..');

function git(args, opts = {}) {
  return execFileSync('git', ['-C', repo, ...args], { encoding: opts.encoding ?? 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
}

export function buildManifest(ref) {
  let sha;
  try { sha = git(['rev-parse', '--verify', `${ref}^{commit}`]).trim(); } catch { throw new Error(`git ref not found: ${ref}`); }
  const pinnedAt = git(['show', '-s', '--format=%cI', sha]).trim();
  const listing = git(['ls-tree', '-r', sha, '--', 'infra/tofu/deploy/host', 'infra/tofu/deploy/env']).split('\n').filter(Boolean);
  const files = [];
  for (const line of listing) {
    const tab = line.indexOf('\t');
    const path = line.slice(tab + 1);
    const name = path.split('/').pop();
    let kind;
    if (path.startsWith('infra/tofu/deploy/host/')) {
      if (name === 'cloud-init.yaml.tftpl' || name.endsWith('.md')) continue;
      kind = 'host';
    } else if (path.startsWith('infra/tofu/deploy/env/')) {
      if (!name.endsWith('.template')) continue;
      kind = 'template';
    } else continue;
    const bytes = execFileSync('git', ['-C', repo, 'show', `${sha}:${path}`], { maxBuffer: 64 * 1024 * 1024 });
    files.push({ name, kind, mode: kind === 'host' && name.endsWith('.sh') ? '0755' : '0644', sha256: createHash('sha256').update(bytes).digest('hex'), path });
  }
  files.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  if (files.length === 0) throw new Error(`no host files found at ${sha}`);
  return { schemaVersion: 1, pinnedCommit: sha, pinnedAt, files };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('kx-host-refresh-manifest.mjs')) {
  try {
    const args = process.argv.slice(2);
    let ref = 'origin/main'; let out = null;
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--ref') ref = args[++i];
      else if (args[i] === '--out') out = args[++i];
      else throw new Error(`unknown argument: ${args[i]}`);
    }
    if (!ref) throw new Error('--ref needs a value');
    let m;
    try { m = buildManifest(ref); } catch (e) { if (ref === 'origin/main') m = buildManifest('HEAD'); else throw e; }
    const text = `${JSON.stringify(m, null, 2)}\n`;
    if (out) { writeFileSync(out, text); console.log(`manifest written: ${out} (${m.files.length} files, pinned ${m.pinnedCommit})`); }
    else process.stdout.write(text);
  } catch (e) { console.error(`kx-host-refresh-manifest: ${e.message}`); process.exit(2); }
}
