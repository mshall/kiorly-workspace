#!/usr/bin/env node
// Report (default) or fix (--apply) the flag state of the TEST control plane against _docs/flags/FLAG_INVENTORY.json.
//   CP_URL=https://<test control plane host> TOKEN=<super-admin bearer WITH fresh MFA step-up> node scripts/flags/test-env-flags.mjs [--apply] [--ticket=OPS-123]
// Rules: refuses any host that is not a test host; never touches Clinic or Nurse flags (shared with the live pilot); never touches a flag the inventory
// keeps OFF; never records gate evidence. --apply only clears an explicit OFF on flags the inventory marks ON. Every change is audited by the control plane.
import fs from 'node:fs'; import path from 'node:path';
const ws = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const inv = JSON.parse(fs.readFileSync(path.join(ws, '_docs/flags/FLAG_INVENTORY.json'), 'utf8')).flags.filter((f) => f.kind === 'registry');
const url = process.env.CP_URL, token = process.env.TOKEN, apply = process.argv.includes('--apply');
const ticket = (process.argv.find((a) => a.startsWith('--ticket=')) ?? '--ticket=FLAGS-TEST-ENV').split('=')[1];
if (!url || !token) { console.error('CP_URL and TOKEN are required'); process.exit(2); }
const host = new URL(url).hostname;
if (!/(^|\.)test\./.test(host) && !/^(localhost|127\.0\.0\.1)$/.test(host)) { console.error(`Refusing ${host}: not a test host`); process.exit(2); }
const H = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
const live = await (await fetch(`${url}/api/v1/admin/flags`, { headers: H })).json();
if (!Array.isArray(live)) { console.error('Unexpected response', live); process.exit(1); }
const byKey = new Map(live.map((f) => [f.key, f])); const report = { ok: 0, missing: [], shouldBeOnButOff: [], keepOffButOn: [], skippedPilot: [], applied: [], failed: [] };
for (const f of inv) {
  const l = byKey.get(f.flag); if (!l) { report.missing.push(f.flag); continue; }
  const on = l.state === 'ON';
  if (f.testEnv === 'ON' && !on && l.state === 'OFF') {
    if (/^(kiorly-clinic|kiorly-nurse)$/.test(f.repo)) { report.skippedPilot.push(f.flag); continue; }
    report.shouldBeOnButOff.push(f.flag);
    if (apply) { const r = await fetch(`${url}/api/v1/admin/flags/${encodeURIComponent(f.flag)}/values`, { method: 'PUT', headers: H, body: JSON.stringify({ scope: 'GLOBAL', value: 'ON', reason: 'V5.1 test environment: clear explicit OFF on a safe flag', ticket }) }); (r.ok ? report.applied : report.failed).push(`${f.flag} ${r.status}`); }
  } else if (f.testEnv !== 'ON' && on) report.keepOffButOn.push(f.flag); else report.ok++;
}
console.log(JSON.stringify(report, null, 1));
if (report.keepOffButOn.length) { console.error('ATTENTION: flags the inventory keeps OFF are ON in this environment. Review each; this script never turns them off by itself.'); process.exitCode = 3; }
