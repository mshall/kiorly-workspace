#!/usr/bin/env node
// kx-test host status (W306): pure parsing, masking and report logic for the READ-ONLY `kx-test-host-status` workflow. No cloud SDK, no write of any kind.
//
//   node kx-test-host-status.mjs queries --dir D                 prints "<repository>\t<tag>" lines whose existence in the build registry must be checked (read-only)
//   node kx-test-host-status.mjs report  --dir D [--min-free-gib 8]   prints the masked markdown report; exit 1 only when a section could not be READ (fail closed)
//
// Inputs in D (written by kx-test-host-status.sh): host.txt (probe output), s3-current.env, s3-current.id, s3-previous.env, s3-previous.id, applied.txt, lock.txt,
// ecr.tsv (repository, tag, FOUND|MISSING|ERROR:<code>), release-repo.json, health.tsv (name, url path, http code), errors.tsv (section, reason: read failures recorded by the shell).
// Nothing is printed that did not pass through `mask`: account ids, instance ids and IP addresses never reach the log. Only tag-like keys of a release.env are ever parsed.
import { readFileSync, existsSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// compose service (container name without the project prefix and the replica suffix) -> release.env variable and build repository
export const SERVICES = {
  'platform-api': { env: 'PLATFORM_TAG', repo: 'platform' },
  'platform-jobs': { env: 'PLATFORM_TAG', repo: 'platform' },
  'platform-provider': { env: 'PLATFORM_PROVIDER_TAG', repo: 'provider' },
  'platform-sites': { env: 'PLATFORM_SITES_TAG', repo: 'platform' },
  passport: { env: 'PASSPORT_TAG', repo: 'passport' },
  'pharmacy-api': { env: 'PHARMACY_API_TAG', repo: 'pharmacy-api' },
  'lab-api': { env: 'LAB_API_TAG', repo: 'lab-api' },
  'radiology-api': { env: 'RADIOLOGY_API_TAG', repo: 'radiology-api' },
  'radiology-web': { env: 'RADIOLOGY_WEB_TAG', repo: 'radiology-web' },
  orthanc: { env: 'ORTHANC_TAG', repo: 'orthanc' },
  'dental-api': { env: 'DENTAL_API_TAG', repo: 'dental-api' },
  'dental-web': { env: 'DENTAL_WEB_TAG', repo: 'dental-web' },
};
const TAG_RE = /^[A-Za-z0-9._-]{1,128}$/;

/** Masks everything that must not reach a log: 12-digit account ids, EC2 instance ids, IPv4 addresses. */
export function mask(text) {
  return String(text ?? '')
    .replace(/\b\d{12}\b/g, '<acct>')
    .replace(/\bi-[0-9a-f]{8,17}\b/g, 'i-<masked>')
    .replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, '<ip>');
}

/** Only `<NAME>_TAG` keys and KX_MARKETPLACE_SCALE are ever read from a release.env; every other line is dropped, values that are not tag-like are replaced. */
export function parseTags(text) {
  const out = {};
  for (const line of String(text ?? '').split('\n')) {
    const m = /^([A-Z0-9_]+_TAG|KX_MARKETPLACE_SCALE)=(.*)$/.exec(line.trim());
    if (m) out[m[1]] = TAG_RE.test(m[2]) ? m[2] : '(invalid)';
  }
  return out;
}

/** Splits the host probe output into its "@@name" sections. */
export function parseSections(text) {
  const out = {}; let cur = null;
  for (const line of String(text ?? '').split('\n')) {
    const m = /^@@([a-z0-9-]+)$/.exec(line.trim());
    if (m) { cur = m[1]; out[cur] = []; continue; }
    if (cur && line.trim() !== '') out[cur].push(line.trim());
  }
  return out;
}

/** `<registry>/<repo path>:<tag>` -> { path, tag }. The registry host is dropped (it carries the account id). */
export function splitImage(ref) {
  const noDigest = ref.split('@')[0];
  const i = noDigest.lastIndexOf(':');
  const hasTag = i > noDigest.lastIndexOf('/');
  const name = hasTag ? noDigest.slice(0, i) : noDigest; const tag = hasTag ? noDigest.slice(i + 1) : 'latest';
  const parts = name.split('/'); if (parts.length > 1 && /[.:]/.test(parts[0])) parts.shift();
  return { path: parts.join('/'), tag };
}

export function parseContainers(lines) {
  return (lines ?? []).map((l) => { const [name, image, ...st] = l.split('|'); const svc = String(name).replace(/^kx-[a-z]+-/, '').replace(/-\d+$/, ''); return { name, svc, ...splitImage(image ?? ''), status: st.join('|') }; });
}

const gib = (kib) => Math.round((Number(kib) / 1048576) * 100) / 100;
export function parseDisk(line) { const [size, used, avail, pct] = String(line ?? '').split('|'); return line ? { sizeGiB: gib(size), usedGiB: gib(used), freeGiB: gib(avail), usedPct: pct } : null; }

/** Which (repository, tag) pairs the shell must look up in the build registry: every tag any of the four release records or a running container names. */
export function ecrQueries({ hostCurrent = {}, hostLast = {}, s3Current = {}, s3Previous = {}, containers = [] }) {
  const q = new Set();
  const byEnv = Object.fromEntries(Object.values(SERVICES).map((s) => [s.env, s.repo]));
  for (const rec of [hostCurrent, hostLast, s3Current, s3Previous]) for (const [k, v] of Object.entries(rec)) if (byEnv[k] && v && v !== 'unset' && v !== '(invalid)') q.add(`${byEnv[k]}\t${v}`);
  for (const c of containers) { const s = SERVICES[c.svc]; if (s && c.tag && TAG_RE.test(c.tag) && c.tag !== 'unset') q.add(`${s.repo}\t${c.tag}`); }
  return [...q].sort();
}

const read = (dir, f) => (existsSync(`${dir}/${f}`) ? readFileSync(`${dir}/${f}`, 'utf8') : null);

export function buildReport({ host, s3Current, s3CurrentId, s3Previous, s3PreviousId, applied, lock, ecr = [], releaseRepo = null, health = [], errors = [], minFreeGib = 8 }) {
  const problems = [...errors]; const findings = [];
  const sec = host ? parseSections(host) : {};
  if (!host) problems.push('host: probe output missing');
  for (const need of ['containers', 'disk-root', 'release-current-env', 'release-last-env', 'end']) if (host && !(need in sec)) problems.push(`host: section ${need} missing (probe cut off or failed)`);
  const containers = parseContainers(sec.containers);
  const hostCurrent = parseTags((sec['release-current-env'] ?? []).join('\n'));
  const hostLast = parseTags((sec['release-last-env'] ?? []).join('\n'));
  const cur = parseTags(s3Current); const prev = parseTags(s3Previous);
  const ecrMap = new Map(ecr.map((r) => [`${r.repo}\t${r.tag}`, r.state]));
  const ecrState = (repo, tag) => (!tag || tag === 'unset' ? '-' : (ecrMap.get(`${repo}\t${tag}`) ?? 'NOT CHECKED'));
  for (const r of ecr) if (r.state.startsWith('ERROR')) problems.push(`ecr: ${r.repo}:${r.tag} ${r.state}`);

  const rows = [];
  for (const c of containers) {
    const s = SERVICES[c.svc]; if (!s) continue;
    const applied_ = hostCurrent[s.env]; const attempted = cur[s.env]; const rollback = hostLast[s.env] ?? prev[s.env];
    const row = { service: c.svc, running: c.tag, status: c.status, applied: applied_ ?? '-', attempted: attempted ?? '-', rollbackPin: rollback ?? '-', ecrRunning: ecrState(s.repo, c.tag), ecrRollback: ecrState(s.repo, rollback) };
    rows.push(row);
    if (applied_ && c.tag !== applied_) findings.push(`${c.svc}: running tag ${c.tag} differs from the applied release.env tag ${applied_}`);
    if (!/^Up/.test(c.status)) findings.push(`${c.svc}: container status "${c.status}"`);
    if (row.ecrRunning === 'MISSING') findings.push(`${c.svc}: running image ${s.repo}:${c.tag} is no longer in the build registry (a recreate would fail)`);
    if (rollback && rollback !== 'unset' && row.ecrRollback === 'MISSING') findings.push(`${c.svc}: rollback pin ${s.repo}:${rollback} has expired from the build registry (rollback impossible unless restored)`);
    if (!rollback || rollback === 'unset') findings.push(`${c.svc}: no rollback pin recorded (no previous release carries this service)`);
  }
  const running = new Set(containers.map((c) => c.svc));
  for (const [svc, s] of Object.entries(SERVICES)) { const t = hostCurrent[s.env]; if (t && t !== 'unset' && !running.has(svc) && !(svc.startsWith('platform-') && hostCurrent.KX_MARKETPLACE_SCALE === '0' && ['platform-api', 'platform-jobs'].includes(svc))) findings.push(`${svc}: in the applied release.env (${t}) but no container (profile off, held, or down)`); }
  const held = hostCurrent.KX_MARKETPLACE_SCALE === '0';
  const appliedId = (applied ?? '').trim(); const attemptedId = (s3CurrentId ?? '').trim();
  if (appliedId && attemptedId && appliedId !== attemptedId) findings.push(`last attempted release ${attemptedId} is not the applied release ${appliedId}`);
  const disk = parseDisk((sec['disk-root'] ?? [])[0]); const diskDocker = parseDisk((sec['disk-docker'] ?? [])[0]);
  if (!disk) problems.push('host: disk-root not readable');
  const minDisk = disk ? Math.min(disk.freeGiB, diskDocker?.freeGiB ?? disk.freeGiB) : null;
  if (minDisk != null && minDisk < minFreeGib) findings.push(`free disk ${minDisk} GiB is below the ${minFreeGib} GiB headroom`);
  const hostIdCur = ((sec['release-current-id'] ?? [])[0]) ?? 'none'; const hostIdLast = ((sec['release-last-id'] ?? [])[0]) ?? 'none';
  if (appliedId && hostIdCur !== 'none' && hostIdCur !== appliedId) findings.push(`host current release ${hostIdCur} differs from state/applied ${appliedId}`);

  const L = [];
  L.push('# kx-test host status (READ-ONLY, W306)', '', `Marketplace hold recorded in the applied release.env: **${held ? 'YES (KX_MARKETPLACE_SCALE=0)' : 'no'}**`, '');
  L.push('| Release record | Id |', '|---|---|', `| last attempted (S3 releases/current) | ${attemptedId || 'unreadable'} |`, `| applied (S3 state/test/applied) | ${appliedId || 'unreadable'} |`, `| host current | ${hostIdCur} |`, `| host previous (rollback source) | ${hostIdLast} |`, `| previous (S3 releases/previous) | ${(s3PreviousId ?? '').trim() || 'none'} |`, '');
  L.push('| Service | Running tag (container) | Status | Applied (host release.env) | Last attempted (S3) | Rollback pin | ECR running tag | ECR rollback tag |', '|---|---|---|---|---|---|---|---|');
  for (const r of rows) L.push(`| ${r.service} | ${r.running} | ${r.status} | ${r.applied} | ${r.attempted} | ${r.rollbackPin} | ${r.ecrRunning} | ${r.ecrRollback} |`);
  L.push('');
  L.push('| Disk | Size GiB | Used GiB | Free GiB | Used |', '|---|---|---|---|---|');
  if (disk) L.push(`| / | ${disk.sizeGiB} | ${disk.usedGiB} | ${disk.freeGiB} | ${disk.usedPct} |`);
  if (diskDocker) L.push(`| docker root | ${diskDocker.sizeGiB} | ${diskDocker.usedGiB} | ${diskDocker.freeGiB} | ${diskDocker.usedPct} |`);
  L.push('', `Headroom needed: ${minFreeGib} GiB. Measured minimum: ${minDisk ?? 'unreadable'} GiB. Docker: ${(sec['docker-df'] ?? []).join('; ') || 'n/a'}`, '');
  L.push('Protected release repository: ' + (releaseRepo ? (releaseRepo.exists ? `present; protected tags: ${releaseRepo.tags.length ? releaseRepo.tags.join(', ') : 'none yet'}` : 'ABSENT (not applied; rollback pins live only in the build repositories)') : 'unreadable'), '');
  L.push(`Deploy lock (S3 locks/gha-deploy.lock): ${lock ? mask(lock.trim()) : 'none'}`, '');
  L.push('| Health URL | HTTP |', '|---|---|'); for (const h of health) L.push(`| ${h.name} ${h.path} | ${h.code} |`);
  L.push('', '## Findings', ...(findings.length ? findings.map((f) => `- ${f}`) : ['- none']), '', '## Read failures (job fails when any)', ...(problems.length ? problems.map((p) => `- ${p}`) : ['- none']));
  return { markdown: mask(L.join('\n')), problems, findings, rows, disk, diskDocker };
}

/** Allowlist check of the host probe: a change that adds any command outside it is refused (also run by the selftest). Returns the offending lines. */
export function assertReadOnlyPayload(text) {
  const allowed = [
    /^echo\s+('@@[a-z0-9-]+'|"@@(release-\$d-id|release-\$d-env)")$/,
    /^docker (ps -a|image ls --digests|system df) --format '[^']*'( 2>&1)?( \| head -\d+)?$/,
    /^df -Pk "?\$\(docker info --format '\{\{\.DockerRootDir\}\}' 2>\/dev\/null \|\| echo \/\)"? \| awk 'NR==2 \{print \$2 "\|" \$3 "\|" \$4 "\|" \$5\}'$/,
    /^df -Pk \/ \| awk 'NR==2 \{print \$2 "\|" \$3 "\|" \$4 "\|" \$5\}'$/,
    /^for d in current last; do$/, /^done$/,
    /^cat "\/opt\/kx\/releases\/\$d\/RELEASE_ID" 2>\/dev\/null \|\| echo none$/,
    /^grep -E '\^\[A-Z0-9_\]\+_TAG=\|\^KX_MARKETPLACE_SCALE=' "\/opt\/kx\/releases\/\$d\/release\.env" 2>\/dev\/null \|\| true$/,
  ];
  return text.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).filter((l) => !allowed.some((re) => re.test(l)));
}

function tsv(text) { return String(text ?? '').split('\n').filter(Boolean).map((l) => l.split('\t')); }

export function loadDir(dir, minFreeGib = 8) {
  const ecr = tsv(read(dir, 'ecr.tsv')).map(([repo, tag, state]) => ({ repo, tag, state: state ?? 'ERROR:empty' }));
  let releaseRepo = null; try { releaseRepo = JSON.parse(read(dir, 'release-repo.json')); } catch { /* unreadable stays null */ }
  return {
    host: read(dir, 'host.txt'), s3Current: read(dir, 's3-current.env') ?? '', s3CurrentId: read(dir, 's3-current.id') ?? '', s3Previous: read(dir, 's3-previous.env') ?? '', s3PreviousId: read(dir, 's3-previous.id') ?? '',
    applied: read(dir, 'applied.txt') ?? '', lock: read(dir, 'lock.txt') ?? '', ecr, releaseRepo,
    health: tsv(read(dir, 'health.tsv')).map(([name, path, code]) => ({ name, path, code })), errors: tsv(read(dir, 'errors.tsv')).map(([s, r]) => `${s}: ${r}`), minFreeGib,
  };
}

// Q-1124: compare REAL paths on both sides (a symlinked path used to skip main and exit 0 silently).
const isMain = (() => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]); } catch { return false; } })();
if (isMain) {
  const a = process.argv.slice(2); const cmd = a[0]; const di = a.indexOf('--dir'); const dir = di > 0 ? a[di + 1] : null;
  const mi = a.indexOf('--min-free-gib'); const minFree = mi > 0 ? Number(a[mi + 1]) : 8;
  if (!dir || !['queries', 'report'].includes(cmd)) { console.error('usage: kx-test-host-status.mjs queries|report --dir D [--min-free-gib N]'); process.exit(64); }
  const inp = loadDir(dir, minFree);
  if (cmd === 'queries') {
    const sec = inp.host ? parseSections(inp.host) : {};
    console.log(ecrQueries({ hostCurrent: parseTags((sec['release-current-env'] ?? []).join('\n')), hostLast: parseTags((sec['release-last-env'] ?? []).join('\n')), s3Current: parseTags(inp.s3Current), s3Previous: parseTags(inp.s3Previous), containers: parseContainers(sec.containers) }).join('\n'));
  } else {
    const r = buildReport(inp); console.log(r.markdown); process.exit(r.problems.length ? 1 : 0);
  }
}
