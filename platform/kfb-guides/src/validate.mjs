// KFB validator: JSON Schema + semantic rules for matrix, guide articles, screenshot manifests, inventories, coverage reports and whole bundles.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validate } from "./jsonschema.mjs";
import { parsePredicate, atomsOf, evalPredicate, contextFromSet } from "../delivery/predicate.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
export const PRODUCTS = JSON.parse(readFileSync(join(HERE, "..", "products.json"), "utf8")).products;
export const LOCALES = ["ar", "en", "fr", "es"];

const PLACEHOLDER = /\b(todo|tbd|fixme|lorem ipsum|placeholder|coming soon|xxx+|to be written|n\/a)\b|\{\{.*?\}\}|\[\s*\.\.\.\s*\]|^\s*(undefined|null|nan|-+|\.+)\s*$/i;
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

export function schemaHooks() {
  return {
    "x-kfb-predicate": (v) => {
      if (v === "*") return null;
      try { parsePredicate(v); return null; } catch (e) { return `invalid predicate: ${e.message}`; }
    },
    "x-kfb-no-placeholder": (v) => (typeof v === "string" && PLACEHOLDER.test(v) ? "placeholder or empty text is not allowed" : null),
    "x-kfb-deeplink": (v) => {
      if (typeof v !== "string") return null;
      if (UUID.test(v) || /[0-9]{5,}/.test(v) || /@|token|secret|session|password|email|phone/i.test(v)) return "deepLink must not contain identifiers, tokens or contact data";
      const q = v.split("?")[1];
      if (q) for (const kv of q.split("&")) { const val = kv.split("=")[1] ?? ""; if (!/^(\{[a-zA-Z]+\}|[a-z-]{1,30})$/.test(val)) return "deepLink query values must be {placeholders} or short lowercase words"; }
      return null;
    },
  };
}

const mk = (file, errs) => errs.map((e) => ({ file, ...e }));
const issue = (file, path, code, message) => ({ file, path, code, message });

function schemaCheck(obj, schema, file) { return mk(file, validate(obj, schema, schemaHooks())); }

// ---- satisfiability of a predicate (atoms <= 14), optionally with fixed atoms --------------------------------------------------------------------
export function satisfiable(pred, fixed = {}) {
  if (!pred || pred === "*") return true;
  let all;
  try { all = atomsOf(pred); } catch { return true; } // invalid predicates are reported by the schema hook
  const atoms = all.filter((a) => !(a in fixed));
  if (atoms.length > 14) return true; // too wide to enumerate; assume satisfiable
  for (let m = 0; m < 1 << atoms.length; m++) {
    const on = new Set(Object.entries(fixed).filter(([, v]) => v).map(([k]) => k));
    atoms.forEach((a, i) => { if (m & (1 << i)) on.add(a); });
    if (evalPredicate(pred, contextFromSet(on))) return true;
  }
  return false;
}
const deviceFix = (d) => ({ "device:web": d === "web", "device:ios": d === "ios", "device:android": d === "android" });

// ---- matrix --------------------------------------------------------------------------------------------------------------------------------------
export function validateMatrix(doc, file = "matrix.json") {
  const out = [];
  if (!doc || doc.schemaVersion !== 1 || !Array.isArray(doc.rows) || typeof doc.product !== "string") return [issue(file, "$", "envelope", "expected {schemaVersion:1, product, rows:[]}")];
  const prod = PRODUCTS.find((p) => p.product === doc.product);
  if (!prod) out.push(issue(file, "$.product", "unknownProduct", `'${doc.product}' is not in products.json`));
  const seen = new Set();
  doc.rows.forEach((r, i) => {
    const p = `$.rows[${i}]`;
    out.push(...mk(file, validate(r, "matrix-row.schema.json", schemaHooks()).map((e) => ({ ...e, path: p + e.path.slice(1) }))));
    if (!r || typeof r !== "object") return;
    if (r.product !== doc.product) out.push(issue(file, p, "productMismatch", "row product differs from file product"));
    if (r.rowId !== `${r.taskId}|${r.device}|${r.locale}`) out.push(issue(file, p + ".rowId", "rowId", "rowId must be taskId|device|locale"));
    if (seen.has(r.rowId)) out.push(issue(file, p, "duplicate", `duplicate rowId ${r.rowId}`)); seen.add(r.rowId);
    if (typeof r.taskId === "string" && typeof r.featureId === "string" && !r.taskId.startsWith(r.featureId + ":")) out.push(issue(file, p + ".taskId", "taskFeature", "taskId must start with featureId + ':'"));
    if (prod && !prod.devices.includes(r.device)) out.push(issue(file, p + ".device", "deviceNotShipped", `${doc.product} does not ship on ${r.device}`));
    if (typeof r.guideId === "string" && r.guideId.split(".")[1] !== doc.product) out.push(issue(file, p + ".guideId", "guideProduct", "guideId product segment must equal product"));
    for (const sid of r.screenshotIds ?? []) {
      const m = /\.(web|ios|android)\.(ar|en|fr|es)\./.exec(sid ?? "");
      if (m && (m[1] !== r.device || m[2] !== r.locale)) out.push(issue(file, p + ".screenshotIds", "screenshotMismatch", `${sid} does not match row device/locale`));
    }
    const l = r.lastVerifiedResult ?? {};
    if (r.status === "AVAILABLE") {
      if (l.result === "PASS" && (!l.verifiedAt || !l.runId)) out.push(issue(file, p + ".lastVerifiedResult", "passNeedsEvidence", "PASS needs verifiedAt and runId"));
      if (l.result === "PASS" && ["UNVERIFIED", "BLOCKED", "NEEDS_FOUNDER", "MACHINE_DRAFT", "NEEDS_NATIVE_REVIEW"].includes(l.evidenceLabel)) out.push(issue(file, p + ".lastVerifiedResult", "passLabel", `PASS cannot carry label ${l.evidenceLabel}`));
      if (l.result === "PASS" && !(r.screenshotIds?.length)) out.push(issue(file, p + ".screenshotIds", "noScreenshots", "an AVAILABLE PASS row needs at least one screenshot (no empty screenshots)"));
    }
    if (l.result === "BLOCKED" && !l.blockedReason) out.push(issue(file, p + ".lastVerifiedResult", "blockedReason", "BLOCKED needs blockedReason"));
    if (r.device !== "web" && r.route?.kind === "route") out.push(issue(file, p + ".route", "nativeRoute", "native rows use kind screen|sheet|state"));
    if (r.reviewStatus === "NATIVE_REVIEWED") out.push(issue(file, p, "reviewInRow", "NATIVE_REVIEWED is recorded on the article with approvalRef"));
  });
  return out;
}

// ---- guide article -------------------------------------------------------------------------------------------------------------------------------
const PAY_AGAIN = [/pay (it )?again|(repeat|retry|redo|resubmit) the payment|make the payment again/i, /pay(er|ez)\s+[àa]\s+nouveau|repay(er|ez)|renouvel\w+ (le|votre) paiement|refaites le paiement/i, /pa(gar|gue)\s+de nuevo|vuelva a pagar|volver a pagar|repet(ir|a) el pago/i, /ادفع (مرة|مره|تاني)|كرر الدفع|أعد الدفع|إعادة الدفع/];
const UNDO = [/\bundo\b/i, /\bd[ée]faire\b/i, /\bdeshacer\b/i, /تراجع عن/];

export function validateGuide(a, file = "guide.json", ctx = {}) {
  const out = schemaCheck(a, "guide-article.schema.json", file);
  if (!a || typeof a !== "object" || !Array.isArray(a.steps)) return out;
  const add = (path, code, msg) => out.push(issue(file, path, code, msg));
  if (a.featureId && a.taskId && !a.taskId.startsWith(a.featureId + ":")) add("$.taskId", "taskFeature", "taskId must start with featureId + ':'");
  if (a.guideId && a.product && a.guideId.split(".")[1] !== a.product) add("$.guideId", "guideProduct", "guideId product segment must equal product");
  if (a.reviewStatus === "NATIVE_REVIEWED" && !a.approvalRef) add("$.approvalRef", "approvalRequired", "NATIVE_REVIEWED needs approvalRef (never fabricate human sign-off)");
  if (a.reviewStatus !== "NATIVE_REVIEWED" && a.approvalRef) add("$.approvalRef", "approvalUnexpected", "approvalRef only with NATIVE_REVIEWED");
  if (a.locale === "ar" && a.outcome?.title && !/[؀-ۿ]/.test(a.outcome.title)) add("$.outcome.title", "scriptMismatch", "Arabic article title has no Arabic letters (silent fallback?)");
  const devices = a.devices ?? [];
  if (!devices.some((d) => d !== "web") && !a.start?.desktopOnlyHandoff) add("$.start.desktopOnlyHandoff", "handoff", "web-only task needs desktopOnlyHandoff");
  if (devices.includes("web") && devices.some((d) => d !== "web") === false && a.start?.mobileAlternative === undefined && !a.start?.desktopOnlyHandoff) add("$.start", "mobileAlt", "provide mobileAlternative or desktopOnlyHandoff");
  const ids = new Set();
  const full = JSON.stringify(a);
  const hasReverse = (a.recovery?.actions ?? []).some((x) => x.kind === "reverse" && x.supportedTaskId);
  a.steps.forEach((s, i) => {
    const p = `$.steps[${i}]`;
    if (ids.has(s.stepId)) add(p + ".stepId", "duplicateStep", `duplicate ${s.stepId}`); ids.add(s.stepId);
    if (s.visibleWhen && !satisfiable(s.visibleWhen)) add(p + ".visibleWhen", "unsatisfiable", "step can never be visible");
    for (const d of devices) {
      if (!satisfiable(s.visibleWhen, deviceFix(d))) continue;
      if (!(s.imageRefs ?? []).some((r) => r.device === d)) add(p + ".imageRefs", "noImage", `step visible on ${d} has no imageRef for ${d}`);
    }
    for (const [j, r] of (s.imageRefs ?? []).entries()) {
      const m = /\.(web|ios|android)\.(ar|en|fr|es)\./.exec(r.screenshotId ?? "");
      if (m && (m[1] !== r.device || m[2] !== a.locale)) add(`${p}.imageRefs[${j}]`, "imageMismatch", "screenshot device/locale does not match step device / article locale");
      if (!devices.includes(r.device)) add(`${p}.imageRefs[${j}]`, "imageDevice", "imageRef device not in article devices");
    }
    if (s.example && /@[a-z0-9-]+\.[a-z]{2,}/i.test(s.example) && !/\.(invalid|example|test)\b/i.test(s.example)) add(p + ".example", "realContact", "examples must use non-routable domains (.invalid/.example/.test)");
  });
  const known = ids;
  (a.branches ?? []).forEach((b, i) => (b.stepIds ?? []).forEach((id) => { if (!known.has(id)) add(`$.branches[${i}].stepIds`, "unknownStep", `unknown ${id}`); }));
  (a.recovery?.actions ?? []).forEach((r, i) => {
    const p = `$.recovery.actions[${i}]`;
    if (["correct", "cancel", "reverse"].includes(r.kind)) {
      if (!r.supportedTaskId) add(p, "unsupportedPromise", `${r.kind} needs supportedTaskId of a task the product really provides`);
      else if (ctx.taskIds && !ctx.taskIds.has(r.supportedTaskId)) add(p + ".supportedTaskId", "unknownTask", `${r.supportedTaskId} is not in the inventory`);
    }
    if (r.kind === "escalate" && !r.escalateTo) add(p, "escalateTo", "escalate needs escalateTo");
    if (r.kind === "none" && !a.recovery.noUndoStatement) add(p, "noUndoStatement", "kind none needs noUndoStatement");
  });
  if (!(a.recovery?.actions ?? []).length) add("$.recovery.actions", "empty", "state a supported action or kind none");
  if (!hasReverse) {
    const body = JSON.stringify({ o: a.outcome, s: a.steps, c: a.confirmation, e: a.errors, f: a.closing?.faq });
    if (UNDO.some((re) => re.test(body))) add("$", "undoPromise", "text mentions undo but no reverse action with supportedTaskId exists");
  }
  (a.errors ?? []).forEach((e, i) => {
    const p = `$.errors[${i}]`;
    if (e.paymentStatusAmbiguous && e.retryAdvice !== "check-status-first") add(p + ".retryAdvice", "ambiguousPayment", "ambiguous payment status must be check-status-first");
    if ((e.paymentStatusAmbiguous || /pay|payment|paiement|pago|دفع/i.test(e.whatYouSee ?? "")) && PAY_AGAIN.some((re) => re.test(e.safeNextStep ?? ""))) add(p + ".safeNextStep", "repeatPayment", "never advise repeating a payment");
  });
  return out;
}

// ---- manifest ------------------------------------------------------------------------------------------------------------------------------------
export function validateManifest(doc, file = "manifest.json") {
  if (!doc || doc.schemaVersion !== 1 || !Array.isArray(doc.records)) return [issue(file, "$", "envelope", "expected {schemaVersion:1, product, records:[]}")];
  const out = [];
  const seen = new Set();
  doc.records.forEach((r, i) => {
    const p = `$.records[${i}]`;
    out.push(...validate(r, "screenshot-manifest.schema.json", schemaHooks()).map((e) => ({ file, ...e, path: p + e.path.slice(1) })));
    if (!r || typeof r !== "object") return;
    if (seen.has(r.screenshotId)) out.push(issue(file, p, "duplicate", r.screenshotId)); seen.add(r.screenshotId);
    const m = /\.(web|ios|android)\.(ar|en|fr|es)\./.exec(r.screenshotId ?? "");
    if (m && (m[1] !== r.platform?.device || m[2] !== r.locale)) out.push(issue(file, p, "idMismatch", "screenshotId device/locale must match record"));
    if (r.platform?.device !== "web" && r.platform?.captureKind === "web-browser") out.push(issue(file, p + ".platform.captureKind", "notNative", "a browser capture is not native evidence for ios/android"));
    if (r.locale === "ar" && r.layout && !/rtl|text-200/.test(r.layout)) out.push(issue(file, p + ".layout", "rtlLayout", "ar frames use an -rtl layout"));
    const ns = new Set();
    (r.annotations ?? []).forEach((a, j) => { if (ns.has(a.n)) out.push(issue(file, `${p}.annotations[${j}]`, "dupCallout", `callout ${a.n} repeated`)); ns.add(a.n); });
    [...ns].sort((a, b) => a - b).forEach((n, k) => { if (n !== k + 1) out.push(issue(file, p + ".annotations", "calloutGap", "callout numbers must be 1..n without gaps")); });
    if (r.lastVerification?.result === "PASS") for (const [k, v] of Object.entries(r.lastVerification.checks ?? {})) if (v === "fail") out.push(issue(file, p + ".lastVerification", "passWithFailedCheck", `PASS but check ${k} failed`));
    for (const a of r.annotations ?? []) if (/\b(ahmed|dr\.? )/i.test(a.caption)) out.push(issue(file, p, "identity", "captions must not carry personal names"));
  });
  return out;
}

export function validateInventory(doc, file = "inventory.json") {
  const out = schemaCheck(doc, "product-inventory.schema.json", file);
  if (!doc || !Array.isArray(doc.tasks)) return out;
  const prod = PRODUCTS.find((p) => p.product === doc.product);
  if (!prod) out.push(issue(file, "$.product", "unknownProduct", doc.product));
  const seen = new Set();
  doc.tasks.forEach((t, i) => {
    if (seen.has(t.taskId)) out.push(issue(file, `$.tasks[${i}]`, "duplicate", t.taskId)); seen.add(t.taskId);
    if (prod) for (const d of t.devices ?? []) if (!prod.devices.includes(d)) out.push(issue(file, `$.tasks[${i}].devices`, "deviceNotShipped", d));
  });
  return out;
}

export function validateCoverage(doc, file = "coverage.json") {
  const out = schemaCheck(doc, "coverage-report.schema.json", file);
  for (const [i, c] of (doc?.cells ?? []).entries()) if (c.covered + c.failed + c.blocked + c.justifiedNA + c.missing !== c.denominator) out.push(issue(file, `$.cells[${i}]`, "arithmetic", "counts must sum to denominator"));
  return out;
}

// ---- bundle --------------------------------------------------------------------------------------------------------------------------------------
export function readJson(p) { return JSON.parse(readFileSync(p, "utf8")); }

export function validateBundle(root) {
  const out = [];
  const f = (n) => join(root, n);
  const inv = existsSync(f("inventory.json")) ? readJson(f("inventory.json")) : null;
  if (!inv) out.push(issue("inventory.json", "$", "missing", "inventory.json is required (denominators)"));
  else out.push(...validateInventory(inv, "inventory.json"));
  const mat = existsSync(f("matrix.json")) ? readJson(f("matrix.json")) : null;
  if (!mat) out.push(issue("matrix.json", "$", "missing", "matrix.json is required")); else out.push(...validateMatrix(mat, "matrix.json"));
  const man = existsSync(f("screenshots/manifest.json")) ? readJson(f("screenshots/manifest.json")) : { schemaVersion: 1, records: [] };
  out.push(...validateManifest(man, "screenshots/manifest.json"));
  const taskIds = new Set((inv?.tasks ?? []).map((t) => t.taskId));
  const shotIds = new Set(man.records.map((r) => r.screenshotId));
  const guides = new Map();
  const gdir = f("guides");
  if (existsSync(gdir)) for (const name of readdirSync(gdir).filter((n) => n.endsWith(".json")).sort()) {
    const g = readJson(join(gdir, name));
    const rel = `guides/${name}`;
    out.push(...validateGuide(g, rel, { taskIds }));
    if (name !== `${g.guideId}.${g.locale}.json`) out.push(issue(rel, "$", "fileName", "file must be <guideId>.<locale>.json"));
    guides.set(`${g.guideId}|${g.locale}`, g);
    for (const s of g.steps ?? []) for (const r of s.imageRefs ?? []) if (!shotIds.has(r.screenshotId)) out.push(issue(rel, "$.steps", "missingScreenshot", `${r.screenshotId} not in manifest`));
  }
  for (const [i, r] of (mat?.rows ?? []).entries()) {
    if (taskIds.size && !taskIds.has(r.taskId)) out.push(issue("matrix.json", `$.rows[${i}]`, "orphanRow", `${r.taskId} not in inventory`));
    if (r.status === "AVAILABLE") {
      const g = guides.get(`${r.guideId}|${r.locale}`);
      if (!g) out.push(issue("matrix.json", `$.rows[${i}]`, "missingGuide", `${r.guideId} (${r.locale}) has no article`));
      else {
        if (!g.steps.some((s) => s.stepId === r.stepId)) out.push(issue("matrix.json", `$.rows[${i}].stepId`, "unknownStep", r.stepId));
        if (g.taskId !== r.taskId) out.push(issue("matrix.json", `$.rows[${i}]`, "guideTask", "guide taskId differs from row"));
      }
      for (const sid of r.screenshotIds ?? []) if (!shotIds.has(sid)) out.push(issue("matrix.json", `$.rows[${i}].screenshotIds`, "missingScreenshot", `${sid} not in manifest`));
    }
  }
  return out;
}

const KINDS = { matrix: validateMatrix, guide: (d, f) => validateGuide(d, f), manifest: validateManifest, inventory: validateInventory, coverage: validateCoverage };
export function validateByKind(kind, file) {
  if (kind === "bundle") return validateBundle(file);
  if (!KINDS[kind]) throw new Error(`unknown kind ${kind}`);
  return KINDS[kind](readJson(file), file);
}
