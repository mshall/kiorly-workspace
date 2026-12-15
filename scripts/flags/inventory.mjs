#!/usr/bin/env node
// Flag inventory (V5.1). Reads the contracts catalogue (the registry of record) and scans sibling repos for environment-variable flags.
// Usage: REPOS_ROOT=/path/with/sibling/repos node scripts/flags/inventory.mjs   (writes _docs/flags/FLAG_INVENTORY.{md,json})
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const here = path.dirname(new URL(import.meta.url).pathname);
const ws = path.resolve(here, '../..');
const root = process.env.REPOS_ROOT ?? path.resolve(ws, '..');
const cat = JSON.parse(fs.readFileSync(process.env.CATALOGUE ?? path.join(root, 'kiorex-contracts/flags/catalogue.json'), 'utf8'));
// Flag-key rename (founder rule 12 Dec 2026, name map N10): every kiorex.<name> key is stored and served as kiorly.<name>; the contracts catalogue still lists the
// legacy names until its versioned release, so the inventory maps them here (platform/naming/flag-key-renames.json) and keeps the old name as `legacyKey`.
const RENAMES = JSON.parse(fs.readFileSync(path.join(ws, 'platform/naming/flag-key-renames.json'), 'utf8')).renames;
const renamed = (k) => RENAMES[k] ?? k;
for (const f of cat.flags) { if (RENAMES[f.key]) f.legacyKey = f.key; f.key = renamed(f.key); if (Array.isArray(f.dependsOn)) f.dependsOn = f.dependsOn.map(renamed); else if (typeof f.dependsOn === 'string') f.dependsOn = f.dependsOn.split(',').map((x) => renamed(x.trim())).join(','); }

const OWNER = { 'kiorly-clinic': 'Clinic team', 'kiorly-nurse': 'Clinic team (Nurse edition)', kiorex: 'Platform / marketplace team', 'kiorex-account': 'Account team', 'kiorly-pharmacy': 'Pharmacy team', 'kiorly-lab': 'Lab team', 'kiorly-dental': 'Dental team', 'kiorly-radiology': 'Radiology team', all: 'Platform team' };
// Console that owns a flag (founder request 12 Dec 2026, mirrors flagOwner() in kiorex-platform apps/api/src/auth/internal-roles.ts): Kiorly provider products belong to Kiorly for Business, everything else to the Kiorex marketplace.
const BUSINESS_PRODUCTS = ['kiorly-clinic', 'kiorly-nurse', 'kiorly-pharmacy', 'kiorly-lab', 'kiorly-dental', 'kiorly-radiology'];
const consoleOf = (product) => (BUSINESS_PRODUCTS.includes(product) ? 'business' : 'marketplace');
const envConsole = (repo) => (/^(kiorly-(clinic|nurse|pharmacy|lab|dental|radiology)|clinics-management)$/.test(repo) ? 'business' : 'marketplace');
const CONSOLE_LABEL = { business: 'Kiorly for Business (business_super_admin, admin.<env>.kiorly.com)', marketplace: 'Kiorex marketplace (super_admin, admin.<env>.kiorex.com)' };
const SURFACE = (f) => /growth|marketing|landing|sponsored|loyalty|referral|promotion|seo|experiment|site\./i.test(f.key) ? 'Marketing area of the Ops console (Flags page, same service)'
  : f.scopes.includes('org') && !f.launchLocked ? 'Super Admin / Ops Flags page (global, market, org); org admin sees org-scope flags' : 'Super Admin / Ops Flags page (global, market, org)';
// Never ON, by founder policy or because a real key/provider is needed. Order matters: first match wins.
const RULES = [
  [/tax|fiscal|e-?invoice|e-?receipt|eta\b|zatca/i, 'PROHIBITED', 'Tax boundary: PROHIBITED_BY_FOUNDER_POLICY (ADR-011). No tax, fiscal, e-invoice or e-receipt flag may ever be ON.'],
  [/erx.*sign|signing|digital_sign|trust_sign/i, 'KEEP_OFF', 'Needs a real signing key and trust-service provider; none exists in test.'],
  [/psp|card_payments|fawry|instapay|kiorly_pay|pay_collect|payout|wallet|settlement|commission_settlement|deposit/i, 'KEEP_OFF', 'Money path: needs a real PSP or provider credentials; providers stay mock in test.'],
  [/sms|email|whatsapp|push|messag|vapid/i, 'KEEP_OFF', 'Needs a real SMS, email, WhatsApp or push provider account and approved templates; providers stay mock.'],
];
const rows = cat.flags.map((f) => {
  let disp = 'ON', reason = 'Default ON (not launch-locked); no gate, key or provider needed. Verify the live value in the control plane.';
  const hit = RULES.find(([re]) => re.test(f.key));
  if (hit && !(f.launchLocked === false && hit[1] === 'KEEP_OFF' && f.class === 'Module')) { disp = hit[1]; reason = hit[2]; }
  if (f.launchLocked) {
    if (disp === 'ON') { disp = 'KEEP_OFF'; reason = `Launch-locked, gate: ${f.gate}. Recorded human evidence is required; none may be invented (Gates D/F/G stay closed).`; }
    else reason += ` Also launch-locked (gate: ${f.gate}).`;
  }
  if (/^(clinic|kiorly-clinic)/.test(f.product) && disp === 'ON') reason += ' Clinic flags are shared with the live pilot (Dr Ahmed): never change pilot values.';
  const risk = disp === 'PROHIBITED' ? 'critical' : f.launchLocked || f.class === 'Commercial' || f.class === 'AI' ? 'high' : f.class === 'Integration' ? 'medium' : 'low';
  return { flag: f.key, repo: f.product, kind: 'registry', class: f.class, scopes: f.scopes.join('/'), default: f.launchLocked ? 'OFF (launch-locked)' : 'ON', owner: OWNER[f.product] ?? f.product, console: consoleOf(f.product), risk, testEnv: disp, reason, toggle: `${CONSOLE_LABEL[consoleOf(f.product)]}: ${SURFACE(f)}`, dependsOn: f.dependsOn.join(', ') };
});

// Environment-variable flags (not in the registry): list them so none is invisible.
const REPOS = ['kiorex-platform', 'kiorly-pharmacy', 'kiorly-lab', 'kiorly-radiology', 'kiorly-dental', 'kiorex-account', 'kiorly', 'kiorex-engines', 'kiorex-health-twin', 'kiorex-erx-core', 'clinics-management'];
const RE = '(process\\.env\\.|VITE_)[A-Z0-9_]*(ENABLED|ENABLE|FLAG|FEATURE|_ON|_MODE|_LIVE)[A-Z0-9_]*';
const env = [];
for (const r of REPOS) {
  const dir = path.join(root, r); if (!fs.existsSync(dir)) continue;
  let out = ''; try { out = execFileSync('grep', ['-rnoE', RE, dir, '--include=*.ts', '--include=*.tsx', '--exclude-dir=node_modules', '--exclude-dir=dist', '--exclude-dir=_wt', '--exclude-dir=.claude', '--exclude=*test*', '--exclude=*spec*'], { encoding: 'utf8', maxBuffer: 1 << 26 }); } catch (e) { out = e.stdout ?? ''; }
  const seen = new Map();
  for (const line of out.split('\n').filter(Boolean)) { const m = line.match(/^(.*?):\d+:(.*)$/); if (!m) continue; const name = m[2].replace(/^process\.env\./, ''); if (!seen.has(name)) seen.set(name, path.relative(dir, m[1])); }
  for (const [name, file] of seen) env.push({ flag: name, repo: r, kind: 'env-var', default: 'see code', owner: OWNER[r] ?? 'Platform team', console: envConsole(r), risk: /MOCK|LIVE|MODE/.test(name) ? 'medium' : 'low', testEnv: 'KEEP_AS_IS', reason: 'Deploy-time setting, not a runtime flag. Changing it needs a redeploy; it has no admin toggle by design.', toggle: 'Infrastructure config (per-environment), not runtime', where: file });
}
const all = [...rows, ...env];
const out = path.join(ws, '_docs/flags'); fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'FLAG_INVENTORY.json'), JSON.stringify({ generatedFrom: `kiorex-contracts catalogue (${cat.flags.length} flags) + env-var scan`, counts: { registry: rows.length, envVar: env.length }, flags: all }, null, 1));
const by = (k) => rows.reduce((a, r) => ((a[r[k]] = (a[r[k]] ?? 0) + 1), a), {});
const md = [`# Feature flag inventory`, '', `Generated by \`scripts/flags/inventory.mjs\` from the contracts flag catalogue (${rows.length} registry flags) and a scan of ${REPOS.length} repos for environment-variable flags (${env.length}). Evidence label: **BUILT** (inventory) / **UNVERIFIED** (live values in the test control plane were not read; see "Verify" below).`, '',
  '## Summary', '', `| Test-environment disposition | Count |`, '|---|---|', ...Object.entries(by('testEnv')).map(([k, v]) => `| ${k} | ${v} |`), '', `By console: ${Object.entries(by('console')).map(([k, v]) => `${k} ${v}`).join(', ')}. By repo: ${Object.entries(by('repo')).map(([k, v]) => `${k} ${v}`).join(', ')}.`, '',
  '## How a flag is switched', '', '- Registry flags: Kiorly control plane (kiorex-platform) is the authority. Super Admin changes values at global, market or org scope in Ops → Flags. Every change needs a reason and a ticket, writes an audit row, and (after this change) a fresh MFA step-up. OFF is the one-click kill switch (money-path flags use the two-person rule, or an audited emergency OFF).',
  '- Products (Clinic, Pharmacy, Lab, Radiology, Dental) read a signed snapshot. In managed mode their local switch is read-only except org-scope switches for the org admin (Clinic: group admin, audited by the HTTP audit interceptor, privileged MFA enforced on AWS).',
  '- Env-var flags are deploy-time settings; they are listed so nothing is hidden but are not runtime toggles.', '',
  '## Rules applied for the test environment', '', '1. Tax and fiscal flags: never ON (PROHIBITED_BY_FOUNDER_POLICY).', '2. Real key or provider needed (signing, PSP, SMS, email, WhatsApp, push): OFF; providers stay mock.', '3. Launch-locked flags: OFF; the gate evidence is human (counsel, founder, clinical). No gate is recorded by tooling and no DEV-ONLY gate row is used to flip them.', '4. Clinic flags are shared with the live pilot org: none is changed.', '5. Everything else is ON by default; the script `scripts/flags/test-env-flags.mjs` reports and (with `--apply`) clears any explicit OFF in test.', '',
  '## Registry flags', '', '| Flag | Repo | Console | Default | Class | Scopes | Owner | Risk | Test env | Reason | Toggle lives in |', '|---|---|---|---|---|---|---|---|---|---|---|',
  ...rows.map((r) => `| \`${r.flag}\` | ${r.repo} | ${r.console} | ${r.default} | ${r.class} | ${r.scopes} | ${r.owner} | ${r.risk} | **${r.testEnv}** | ${r.reason.replace(/\|/g, '/')} | ${r.toggle} |`), '',
  '## Environment-variable flags (deploy-time)', '', '| Name | Repo | Console | File | Owner | Risk |', '|---|---|---|---|---|---|', ...env.map((r) => `| \`${r.flag}\` | ${r.repo} | ${r.console} | ${r.where} | ${r.owner} | ${r.risk} |`), ''];
fs.writeFileSync(path.join(out, 'FLAG_INVENTORY.md'), md.join('\n'));
console.log(JSON.stringify({ registry: rows.length, env: env.length, byDisposition: by('testEnv'), byRepo: by('repo'), byConsole: by('console') }, null, 1));
