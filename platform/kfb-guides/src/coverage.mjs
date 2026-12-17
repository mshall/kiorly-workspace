// Coverage report: denominators come from the product inventory ONLY. A unit is (inventory task, device, locale).
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { inventoryUnits, LOCALES } from "./bundle.mjs";
import { validateGuide } from "./validate.mjs";

const NATIVE_OK = new Set(["native-simulator", "native-emulator", "native-device"]);

/** Why a PASS row is not truly covered. Empty array means covered. */
export function problemsFor(b, row, { checkFiles = true } = {}) {
  const p = [];
  if (row.status !== "AVAILABLE") p.push("row status is not AVAILABLE");
  const g = b.guides.find((x) => x.article.guideId === row.guideId && x.article.locale === row.locale);
  if (!g) p.push("guide article missing");
  else {
    const issues = validateGuide(g.article, g.file, { taskIds: new Set((b.inventory?.tasks ?? []).map((t) => t.taskId)) });
    if (issues.length) p.push(`guide invalid (${issues[0].code})`);
    if (!g.article.devices.includes(row.device)) p.push("guide does not declare this device");
    if (!g.article.steps.some((s) => s.stepId === row.stepId)) p.push("row stepId not in guide");
  }
  if (!row.screenshotIds?.length) p.push("no screenshots");
  for (const sid of row.screenshotIds ?? []) {
    const r = b.records.find((x) => x.screenshotId === sid);
    if (!r) { p.push(`screenshot ${sid} not in manifest`); continue; }
    if (r.lastVerification.result !== "PASS" || Object.values(r.lastVerification.checks ?? {}).includes("fail")) p.push(`screenshot ${sid} did not pass`);
    if (row.device !== "web" && !NATIVE_OK.has(r.platform.captureKind)) p.push(`screenshot ${sid} is not native evidence`);
    if (r.invalidated) p.push(`screenshot ${sid} invalidated (${r.invalidated.reason})`);
    if (checkFiles) {
      const f = join(b.root, r.file);
      if (!existsSync(f)) p.push(`image file missing for ${sid}`);
      else if (createHash("sha256").update(readFileSync(f)).digest("hex") !== r.checksum) p.push(`checksum mismatch for ${sid}`);
    }
  }
  return p;
}

export function classify(b, opts = {}) {
  const units = inventoryUnits(b); const out = [];
  for (const u of units) {
    if (u.status !== "AVAILABLE") { out.push({ ...u, bucket: "excluded" }); continue; }
    if (u.na) { out.push({ ...u, bucket: "justifiedNA" }); continue; }
    if (u.localeOmitted) { out.push({ ...u, bucket: "missing", reason: "locale omitted from inventory without justification" }); continue; }
    const row = b.rows.find((r) => r.taskId === u.taskId && r.device === u.device && r.locale === u.locale);
    if (!row) { out.push({ ...u, bucket: "missing", reason: "no matrix row" }); continue; }
    const res = row.lastVerifiedResult?.result;
    if (res === "FAIL") { out.push({ ...u, bucket: "failed", reason: "last verification FAIL" }); continue; }
    if (res === "BLOCKED") { out.push({ ...u, bucket: "blocked", reason: row.lastVerifiedResult.blockedReason ?? "blocked" }); continue; }
    if (res !== "PASS") { out.push({ ...u, bucket: "missing", reason: "not run" }); continue; }
    const pr = problemsFor(b, row, opts);
    out.push(pr.length ? { ...u, bucket: "failed", reason: pr.join("; ") } : { ...u, bucket: "covered" });
  }
  return out;
}

export function coverageReport(bundles, { generatedAt, checkFiles = true } = {}) {
  const cells = new Map(); const orphans = []; const reasons = []; const excluded = [];
  for (const b of bundles) {
    const cls = classify(b, { checkFiles });
    for (const c of cls) {
      if (c.bucket === "excluded") { excluded.push(`${b.product}:${c.taskId}:${c.status}`); continue; }
      const key = `${b.product}|${c.locale}|${c.device}`;
      const cell = cells.get(key) ?? { product: b.product, locale: c.locale, surface: c.device, denominator: 0, covered: 0, failed: 0, blocked: 0, justifiedNA: 0, missing: 0, uncoveredTaskIds: [] };
      cell.denominator++; cell[c.bucket]++;
      if (c.bucket !== "covered" && c.bucket !== "justifiedNA") { cell.uncoveredTaskIds.push(c.taskId); reasons.push(`${key} ${c.taskId}: ${c.bucket}${c.reason ? ` (${c.reason})` : ""}`); }
      cells.set(key, cell);
    }
    const known = new Set((b.inventory?.tasks ?? []).map((t) => t.taskId));
    for (const r of b.rows) if (!known.has(r.taskId)) orphans.push(`${b.product}: matrix row ${r.rowId}`);
    for (const g of b.guides) if (!known.has(g.article.taskId)) orphans.push(`${b.product}: guide ${g.article.guideId}.${g.article.locale}`);
    for (const rec of b.records) if (!known.has(rec.taskId)) orphans.push(`${b.product}: screenshot ${rec.screenshotId}`);
    if (!b.inventory) reasons.push(`${b.root}: no inventory (denominator unknown)`);
  }
  const list = [...cells.values()].sort((a, c) => `${a.product}${a.locale}${a.surface}`.localeCompare(`${c.product}${c.locale}${c.surface}`));
  const totals = list.reduce((t, c) => { for (const k of ["denominator", "covered", "failed", "blocked", "justifiedNA", "missing"]) t[k] += c[k]; return t; }, { denominator: 0, covered: 0, failed: 0, blocked: 0, justifiedNA: 0, missing: 0 });
  if (totals.denominator === 0) reasons.push("denominator is 0: an empty inventory cannot pass");
  return { schemaVersion: 1, generatedAt: generatedAt ?? new Date().toISOString().slice(0, 10), gate: { passed: reasons.length === 0, reasons }, cells: list.map(({ uncoveredTaskIds, ...c }) => (uncoveredTaskIds.length ? { ...c, uncoveredTaskIds } : c)), totals, ...(orphans.length ? { orphans } : {}), ...(excluded.length ? { excluded } : {}) };
}
