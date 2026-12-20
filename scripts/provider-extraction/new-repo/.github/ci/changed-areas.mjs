#!/usr/bin/env node
// Area selection for pull_request CI of kiorly-provider-services. Only ever REMOVES work from PRs; push to main, workflow_dispatch and any doubt select everything.
//   git diff --name-only <base>...<head> | node .github/ci/changed-areas.mjs [--github-output <file>]
// Outputs: scope (full|partial|docs), integration, widget (true|false). Always-on (never selected away): static, api (typecheck + unit), ci-required.
// Conservative full scope: lockfile, vendor/, prisma schema or migrations, boundaries/, auth, pay, workflows, this script, scripts/, shared bridge dirs, > 400 files, empty list.
import fs from 'node:fs';
const files = fs.readFileSync(0, 'utf8').split('\n').map((s) => s.trim()).filter(Boolean);
const FULL = /^(package(-lock)?\.json|vendor\/|apps\/api\/(package\.json|prisma\/|boundaries\/|scripts\/|jest\.config|tsconfig)|\.github\/|scripts\/|apps\/api\/src\/(common|prisma|auth|pay|service-ports|service-profile|outbox|control-plane|webhooks)\/|apps\/api\/src\/[^/]+\.ts$)/;
const DOCS = /^(Docs\/|_docs\/|.*\.md$)/;
let scope = 'partial', integration = true, widget = true; const reasons = [];
if (!files.length || files.length > 400) { scope = 'full'; reasons.push('empty or huge file list'); }
else if (files.every((f) => DOCS.test(f))) { scope = 'docs'; integration = false; widget = false; }
else if (files.some((f) => FULL.test(f))) { scope = 'full'; reasons.push(`full-scope path: ${files.find((f) => FULL.test(f))}`); }
else {
  widget = files.some((f) => f.startsWith('apps/widget/'));
  integration = files.some((f) => /^apps\/api\/(src|test)\//.test(f));
}
if (process.env.GITHUB_EVENT_NAME && process.env.GITHUB_EVENT_NAME !== 'pull_request') { scope = 'full'; integration = true; widget = true; reasons.push('not a pull_request event'); }
const out = `scope=${scope}\nintegration=${integration}\nwidget=${widget}\n`;
const i = process.argv.indexOf('--github-output');
if (i > 0) fs.appendFileSync(process.argv[i + 1], out); else process.stdout.write(out);
console.error(`changed-areas: ${files.length} files -> ${scope} ${reasons.join('; ')}`);
