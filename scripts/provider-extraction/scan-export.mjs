#!/usr/bin/env node
// Pre-publication scan of an extracted repo (every blob reachable from the given refs, not only the tip).
//   node scan-export.mjs <repo> [--refs provider-history,main-rehearsal] [--keep-regex-file <file>] [--details <private-file>]
// Reports COUNTS to stdout (safe for a public repo). Per-finding detail (path, line, rule, never the secret value) goes to --details, which must be outside any repo.
// Checks: S1 credential patterns, S2 private-key / keystore / env / dump files, S3 large blobs (>1 MiB), S4 real-looking e-mail addresses (non-example domains),
//         S5 paths in history outside the keep list (unrelated data), S6 data-like files (csv/xlsx/sql dumps/sqlite).
// Limits (UNVERIFIED claims avoided): a regex scan is not gitleaks; run gitleaks in CI on the new repo as the authoritative gate.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';

const repo = process.argv[2];
const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const refs = arg('--refs', 'provider-history').split(',');
const keepFile = arg('--keep-regex-file');
const detailsFile = arg('--details');
const git = (args, opts = {}) => execFileSync('git', ['-C', repo, ...args], { maxBuffer: 1 << 30, ...opts });

const RULES = [
  ['aws-access-key', /\bA(?:KIA|SIA)[0-9A-Z]{16}\b/],
  ['private-key-block', /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/],
  ['github-token', /\bgh[pousr]_[A-Za-z0-9]{30,}\b/],
  ['slack-token', /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/],
  ['stripe-live-key', /\b[sr]k_live_[A-Za-z0-9]{16,}\b/],
  ['google-api-key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['jwt-literal', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/],
  ['quoted-secret-assignment', /\b(?:secret|password|passwd|api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret)\b["']?\s*[:=]\s*["'](?!process\.env|\$\{|<|x{3,}|\*{3,}|test|dummy|example|changeme|placeholder|secret|password|your|fixture|mock|fake)[A-Za-z0-9/+_=.-]{20,}["']/i],
  ['db-url-with-password', /\bpostgres(?:ql)?:\/\/[^:\s/]+:(?!x\b|password\b|postgres\b|test\b|\$\{|<)[^@\s/]{6,}@(?!localhost|127\.0\.0\.1|127\.0\.0\.1:1|db\b|postgres\b)[A-Za-z0-9.-]+/i],
];
const FILE_RULES = [
  ['key-or-keystore-file', /\.(pem|p12|pfx|jks|keystore|key|crt|cer|der)$/i],
  ['env-file', /(^|\/)\.env(\.|$)(?!example|template)/i],
  ['data-dump-file', /\.(sqlite|sqlite3|db|dump|bak|csv|xlsx|xls|parquet|ndjson)$/i],
];
const EMAIL = /\b[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g;
const SAFE_EMAIL_DOMAINS = /^(example\.(com|org|net)|test\.(com|invalid)|localhost|kiorly\.(com|test)|[a-z0-9-]*\.?kiorly\.(com|test|dev)|users\.noreply\.github\.com|noreply\.github\.com|anthropic\.com|invalid|local\.invalid|[a-z]+\.test|[a-z]+\.example)$/i;

const findings = [];
const add = (rule, where, extra = '') => findings.push({ rule, where, extra });

// objects reachable from refs, with their paths
const list = git(['rev-list', '--objects', ...refs]).toString().split('\n').filter(Boolean);
const blobs = new Map(); // sha -> first path
for (const l of list) { const i = l.indexOf(' '); if (i < 0) continue; blobs.set(l.slice(0, i), l.slice(i + 1)); }
const typeOf = spawnSync('git', ['-C', repo, 'cat-file', '--batch-check=%(objectname) %(objecttype) %(objectsize)'], { input: [...blobs.keys()].join('\n') + '\n', maxBuffer: 1 << 30 }).stdout.toString().split('\n').filter(Boolean);
let scanned = 0, bytes = 0, skippedBinary = 0;
for (const row of typeOf) {
  const [sha, type, sizeS] = row.split(' '); if (type !== 'blob') continue;
  const size = Number(sizeS), p = blobs.get(sha);
  for (const [rule, re] of FILE_RULES) if (re.test(p)) add(rule, p);
  if (size > 1 << 20 && !/\.tgz$|\.png$|\.jpe?g$|\.webp$|\.svg$|package-lock\.json$|\.woff2?$|\.ttf$|\.otf$|\.ico$|\.mp4$|\.pdf$/i.test(p)) add('large-blob', p, `${size}`);
  if (/\.(tgz|png|jpe?g|webp|woff2?|ttf|otf|ico|mp4|pdf|gif|zip)$/i.test(p)) { skippedBinary++; continue; }
  const buf = git(['cat-file', 'blob', sha]); if (buf.includes(0)) { skippedBinary++; continue; }
  scanned++; bytes += size;
  const text = buf.toString('utf8');
  text.split('\n').forEach((line, i) => {
    if (line.length > 4000) return;
    for (const [rule, re] of RULES) if (re.test(line)) add(rule, `${p}:${i + 1}`);
    for (const m of line.matchAll(EMAIL)) if (!SAFE_EMAIL_DOMAINS.test(m[1])) add('real-looking-email', `${p}:${i + 1}`, m[1]);
  });
}
// S5: any path ever present in history outside the keep list
let outside = [];
if (keepFile) {
  const re = new RegExp(fs.readFileSync(keepFile, 'utf8').trim());
  const names = new Set(git(['log', '--name-only', '--format=', ...refs]).toString().split('\n').filter(Boolean));
  outside = [...names].filter((n) => !re.test(n));
  outside.forEach((n) => add('path-outside-keep-list', n));
}
const byRule = {};
for (const f of findings) byRule[f.rule] = (byRule[f.rule] ?? 0) + 1;
console.log(JSON.stringify({ refs, blobsScanned: scanned, bytesScanned: bytes, binarySkipped: skippedBinary, findingsTotal: findings.length, byRule }, null, 2));
if (detailsFile) fs.writeFileSync(detailsFile, findings.map((f) => `${f.rule}\t${f.where}\t${f.extra}`).join('\n') + '\n');
process.exit(findings.length ? 1 : 0);
