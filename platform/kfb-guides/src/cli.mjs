#!/usr/bin/env node
// kfb-validate <matrix|guide|manifest|inventory|coverage> <file...>   |   kfb-validate bundle <dir>
import { validateByKind } from "./validate.mjs";
const [kind, ...files] = process.argv.slice(2);
if (!kind || !files.length) { console.error("usage: kfb-validate <matrix|guide|manifest|inventory|coverage|bundle> <path...>"); process.exit(2); }
let bad = 0;
for (const f of files) {
  let issues;
  try { issues = validateByKind(kind, f); } catch (e) { issues = [{ file: f, path: "$", code: "unreadable", message: e.message }]; }
  for (const i of issues) console.log(`${i.file}\t${i.path}\t${i.code}\t${i.message}`);
  bad += issues.length;
  console.log(`${f}: ${issues.length ? `${issues.length} issue(s)` : "OK"}`);
}
process.exit(bad ? 1 : 0);
