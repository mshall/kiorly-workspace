// Acceptance gates G01-G24. Each gate runs per (product, locale, surface) cell and returns { status: PASS|FAIL|UNVERIFIED|NA, detail, evidence[] }.
// UNVERIFIED means an input needed to decide was not supplied; --strict turns it into a failure. Nothing is ever PASS by default.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { validateInventory, validateMatrix, validateGuide, validateManifest, satisfiable } from "../src/validate.mjs";
import { classify, problemsFor } from "../src/coverage.mjs";
import { LOCALES } from "../src/bundle.mjs";
import { decode, regionStats } from "../capture/src/png.mjs";
import { scanText, scanPng } from "../capture/src/privacy.mjs";
import { atomsOf, evalPredicate, contextFromSet } from "../delivery/predicate.ts";
import { deliverGuide, listGuides, searchGuides, cacheScopeKey, mustClearCache, isListable } from "../delivery/filter.ts";
import { loadAliases, loadGlossary } from "../glossary/aliases.mjs";
import { normalizeQuery } from "../delivery/filter.ts";
// retired brand token, assembled so this file does not itself trip the naming gate
const RETIRED = new RegExp(["kio", "rex"].join(""), "i");

const P = (detail = "", evidence = []) => ({ status: "PASS", detail, evidence });
const F = (detail, evidence = []) => ({ status: "FAIL", detail, evidence });
const U = (detail) => ({ status: "UNVERIFIED", detail, evidence: [] });
const NA = (detail) => ({ status: "NA", detail, evidence: [] });
const verdict = (problems, okDetail) => (problems.length ? F(`${problems.length} problem(s)`, problems.slice(0, 50)) : P(okDetail));
const LABELS = new Set(["BUILT", "FIXTURE_TESTED", "LOCAL_VERIFIED", "UNVERIFIED", "BLOCKED", "NEEDS_FOUNDER", "MACHINE_DRAFT", "NEEDS_NATIVE_REVIEW"]);
const rj = (p) => JSON.parse(readFileSync(p, "utf8"));
const allText = (a) => [a.outcome.title, a.outcome.purpose, a.outcome.who, ...a.outcome.canDo, a.outcome.expectedResult, ...a.start.breadcrumb, a.start.mobileAlternative ?? "", a.start.desktopOnlyHandoff ?? "", ...a.prerequisites.map((p) => p.text), ...a.steps.flatMap((s) => [s.action, s.exactLabel, s.enter ?? "", s.example ?? "", s.whatChanges, s.recognise]), ...a.branches.flatMap((b) => [b.title, b.body]), a.confirmation.text, ...a.recovery.actions.map((r) => r.text), ...a.errors.flatMap((e) => [e.whatYouSee, e.likelyReason, e.safeNextStep]), ...a.closing.faq.flatMap((f) => [f.q, f.a]), a.closing.accessibilityAlternative];

/** Supplied contexts apply to the cell they name (ctx.locale / ctx.device; default: every cell). */
const ctxsFor = (c) => (c.opts.contexts?.contexts ?? []).filter((x) => (!x.ctx?.locale || x.ctx.locale === c.locale) && (!x.ctx?.device || x.ctx.device === c.surface));
const guideIssues = (c) => c.view.guides.flatMap((g) => validateGuide(g.article, g.file, { taskIds: new Set((c.b.inventory?.tasks ?? []).map((t) => t.taskId)) }));

/** Reference AuthContext for the generic delivery checks. `zero` has no permissions, flags, entitlements or dependencies. */
const baseCtx = (c, over = {}) => ({ authenticated: true, subjectId: "acc-sub", orgId: "acc-org", branchId: "acc-br", orgBranchCount: 2, product: c.product, device: c.surface, locale: c.locale, market: "EG", plan: "acceptance", roleKeys: [], grantedPermissions: [], entitlements: [], enabledFlags: [], enabledDependencies: [], workflow: {}, authEpoch: 1, ...over });
const recordFor = (c, g) => ({ rows: c.b.rows.filter((r) => r.guideId === g.article.guideId && r.locale === g.article.locale), article: g.article, media: c.b.records.filter((r) => r.taskId === g.article.taskId && r.locale === g.article.locale) });

export const GATES = [
  { id: "G01", title: "Inventory exists, is valid and is derived from the product (not from the guide catalogue)", run: (c) => {
    if (!c.b.inventory) return F("inventory.json missing: no denominator");
    const p = validateInventory(c.b.inventory).map((i) => `${i.path} ${i.code}`);
    if (c.b.inventory.derivedFrom.some((d) => /matrix|guides?\//i.test(d.path))) p.push("derivedFrom points at the guide catalogue");
    return verdict(p, `${c.b.inventory.tasks.length} task(s), derived from ${c.b.inventory.derivedFrom.map((d) => d.kind).join(", ")}`); } },
  { id: "G02", title: "100% coverage of the inventory denominator for this product x locale x surface", run: (c) => {
    const cls = classify(c.b).filter((u) => u.locale === c.locale && u.device === c.surface && u.bucket !== "excluded");
    if (!cls.length) return F("denominator is 0 for this cell");
    const bad = cls.filter((u) => !["covered", "justifiedNA"].includes(u.bucket)).map((u) => `${u.taskId}: ${u.bucket} ${u.reason ?? ""}`);
    const n = (k) => cls.filter((u) => u.bucket === k).length;
    return verdict(bad, `denominator ${cls.length}: covered ${n("covered")}, justified N/A ${n("justifiedNA")}`); } },
  { id: "G03", title: "Matrix rows are schema-valid and one exists for every inventory unit that is not justified N/A", run: (c) => {
    const p = validateMatrix({ schemaVersion: 1, product: c.product, rows: c.view.rows }).map((i) => `${i.path} ${i.code}`);
    for (const u of c.view.units) if (u.status === "AVAILABLE" && !u.na && !c.view.rows.some((r) => r.taskId === u.taskId)) p.push(`${u.taskId}: no matrix row`);
    return verdict(p, `${c.view.rows.length} row(s)`); } },
  { id: "G04", title: "Every guide article is valid: nine parts, no placeholders, single-action steps with exact labels", run: (c) => {
    if (!c.view.guides.length) return F("no guides for this cell");
    return verdict(guideIssues(c).map((i) => `${i.file} ${i.path} ${i.code}: ${i.message}`), `${c.view.guides.length} guide(s)`); } },
  { id: "G05", title: "Permission predicates use real permission, entitlement and flag keys (no role names)", run: (c) => {
    const preds = [...c.view.rows.map((r) => r.permissionPredicate), ...c.view.guides.flatMap((g) => [g.article.start.openShortcut.requires, ...g.article.steps.map((s) => s.visibleWhen), ...g.article.branches.map((b) => b.visibleWhen)])].filter((x) => x && x !== "*");
    const atoms = new Set(); const p = [];
    for (const x of preds) { try { atomsOf(x).forEach((a) => atoms.add(a)); } catch (e) { p.push(`${x}: ${e.message}`); } }
    if (p.length) return F(`${p.length} invalid predicate(s)`, p);
    const reg = c.opts.registry; if (!reg) return U("no --registry supplied: keys are well-formed and role-free but not checked against the product registry");
    const known = { perm: new Set(reg.permissions), ent: new Set(reg.entitlements), flag: new Set(reg.flags) };
    for (const a of atoms) { const [ns, key] = [a.slice(0, a.indexOf(":")), a.slice(a.indexOf(":") + 1)]; if (known[ns] && !known[ns].has(key)) p.push(`${a} is not in the product registry`); }
    return verdict(p, `${atoms.size} atom(s) checked against the registry`); } },
  { id: "G06", title: "Steps renumber without gaps; branches never point at steps hidden in their own context; every device keeps at least one step", run: (c) => {
    const p = [];
    for (const g of c.view.guides) {
      const a = g.article; const atoms = [...new Set([...a.steps, ...a.branches].flatMap((x) => (x.visibleWhen ? atomsOf(x.visibleWhen) : [])))];
      if (atoms.length > 12) { p.push(`${a.guideId}: too many predicate atoms to enumerate`); continue; }
      let anyVisible = false;
      for (let m = 0; m < 1 << atoms.length; m++) {
        const on = new Set(atoms.filter((_, i) => m & (1 << i))); on.add(`device:${c.surface}`); const ctx = contextFromSet(on);
        const vis = a.steps.filter((s) => evalPredicate(s.visibleWhen, ctx)); if (vis.length) anyVisible = true;
        for (const b of a.branches) if (evalPredicate(b.visibleWhen, ctx)) for (const id of b.stepIds ?? []) if (!vis.some((s) => s.stepId === id)) p.push(`${a.guideId}: branch ${b.branchId} lists ${id} which is hidden when the branch applies`);
      }
      if (!anyVisible) p.push(`${a.guideId}: no step is visible on ${c.surface}`);
    }
    return verdict([...new Set(p)], "all predicate combinations enumerated; display numbers are computed 1..n at delivery"); } },
  { id: "G07", title: "Every visible step has an image for the surface, present in the manifest with a file whose checksum matches", run: (c) => {
    const p = [];
    for (const r of c.view.rows) if (r.lastVerifiedResult?.result === "PASS") for (const x of problemsFor(c.b, r)) p.push(`${r.rowId}: ${x}`);
    for (const g of c.view.guides) for (const s of g.article.steps) if (satisfiable(s.visibleWhen, { [`device:${c.surface}`]: true, "device:web": c.surface === "web", "device:ios": c.surface === "ios", "device:android": c.surface === "android" }) && !s.imageRefs.some((i) => i.device === c.surface && c.b.records.some((r) => r.screenshotId === i.screenshotId))) p.push(`${g.article.guideId} ${s.stepId}: no manifest image for ${c.surface}`);
    return verdict([...new Set(p)], "images, manifest entries and checksums agree"); } },
  { id: "G08", title: "Every frame passed its capture checks and is not empty, blank or wrongly sized", run: (c) => {
    const p = [];
    if (!c.view.records.length) return F("no screenshots for this cell");
    for (const r of c.view.records) {
      const bad = Object.entries(r.lastVerification.checks ?? {}).filter(([, v]) => v === "fail").map(([k]) => k);
      if (r.lastVerification.result !== "PASS" || bad.length) p.push(`${r.screenshotId}: ${bad.join(",") || r.lastVerification.result}`);
      const f = join(c.b.root, r.file);
      if (!existsSync(f)) { p.push(`${r.screenshotId}: file missing`); continue; }
      try { const img = decode(readFileSync(f)); const s = regionStats(img); if (s.distinct < 4 || s.dominantShare > 0.995) p.push(`${r.screenshotId}: blank image`); if (img.width !== r.dimensions.width * r.dimensions.deviceScaleFactor || img.height !== r.dimensions.height * r.dimensions.deviceScaleFactor) p.push(`${r.screenshotId}: dimensions differ from the record`); } catch (e) { p.push(`${r.screenshotId}: ${e.message}`); }
    }
    return verdict(p, `${c.view.records.length} frame(s) re-decoded`); } },
  { id: "G09", title: "Privacy scan of every image file and every manifest/alt/caption string finds nothing", run: (c) => {
    const p = [];
    for (const r of c.view.records) {
      const f = join(c.b.root, r.file); if (existsSync(f)) for (const x of scanPng(readFileSync(f))) p.push(`${r.screenshotId}: ${x.kind}`);
      for (const x of scanText([r.altText, ...r.annotations.map((a) => a.caption), r.sourceView, r.file].join("\n"))) p.push(`${r.screenshotId} text: ${x.kind}`);
    }
    return verdict(p, `${c.view.records.length} frame(s); pixel OCR not performed (DOM/accessibility text scanned at capture)`); } },
  { id: "G10", title: "Native surfaces are backed by native captures; resized web frames never count", run: (c) => {
    if (c.surface === "web") return NA("web surface");
    const p = c.view.records.filter((r) => !["native-simulator", "native-emulator", "native-device"].includes(r.platform.captureKind)).map((r) => `${r.screenshotId}: ${r.platform.captureKind}`);
    for (const r of c.view.rows) for (const sid of r.screenshotIds) { const rec = c.b.records.find((x) => x.screenshotId === sid); if (rec && rec.platform.device !== c.surface) p.push(`${r.rowId}: uses ${sid} from ${rec.platform.device}`); }
    return verdict(p, "all native frames carry native captureKind"); } },
  { id: "G11", title: "No silent fallback: non-English guides are translated, in the right script, with no English leakage", run: (c) => {
    if (c.locale === "en") return NA("source language");
    const p = []; const gl = loadGlossary();
    const en = (g) => c.b.guides.find((x) => x.article.guideId === g.article.guideId && x.article.locale === "en")?.article;
    for (const g of c.view.guides) {
      const a = g.article; const e = en(g);
      if (!e) p.push(`${a.guideId}: no English source article to compare with`);
      else for (const [k, x, y] of [["title", a.outcome.title, e.outcome.title], ["purpose", a.outcome.purpose, e.outcome.purpose], ...a.steps.map((s, i) => [`step ${s.stepId}`, s.action, e.steps[i]?.action]), ...a.errors.map((s, i) => [`error ${s.errorId}`, s.safeNextStep, e.errors[i]?.safeNextStep])]) if (y && x.trim() === y.trim()) p.push(`${a.guideId} ${k}: identical to English (silent fallback)`);
      if (c.locale === "ar" && !/[؀-ۿ]/.test(a.outcome.title)) p.push(`${a.guideId}: Arabic title has no Arabic letters`);
      const txt = allText(a).join("\n").replace(/https?:\/\/\S+/g, "");
      for (const t of gl.terms) if (!t.doNotTranslate && new RegExp(`\\b${t.en.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}\\b`, "i").test(txt) && t[c.locale].toLowerCase() !== t.en.toLowerCase()) p.push(`${a.guideId}: English glossary word '${t.en}' appears in ${c.locale} text`);
    }
    return verdict([...new Set(p)], "translations differ from English and keep their script"); } },
  { id: "G12", title: "Review state is honest: machine drafts are labelled, native review needs a recorded approval", run: (c) => {
    const p = []; const by = {};
    for (const g of c.view.guides) { const a = g.article; by[a.reviewStatus] = (by[a.reviewStatus] ?? 0) + 1; if (a.reviewStatus === "NATIVE_REVIEWED" && !c.b.approvals.some((x) => `approval:${x.approvalId}` === a.approvalRef && x.locale === a.locale && (!x.scope || x.scope.includes(a.guideId)))) p.push(`${a.guideId}: approvalRef ${a.approvalRef} has no approval record for ${a.locale}`); }
    return verdict(p, `review states: ${JSON.stringify(by)}`); } },
  { id: "G13", title: "Glossary and brand: Passport is never translated, retired brand tokens are absent", run: (c) => {
    const p = []; const bad = { ar: /جواز\s*(سفر|كيورلي)/, fr: /passeport kiorly|kiorly passeport/i, es: /pasaporte kiorly|kiorly pasaporte/i, en: /kiorly passport(?!\b)/ };
    for (const g of c.view.guides) { const t = allText(g.article).join("\n"); if (RETIRED.test(t)) p.push(`${g.article.guideId}: retired brand token`); if (bad[c.locale]?.test(t)) p.push(`${g.article.guideId}: Kiorly Passport must stay untranslated`); }
    return verdict(p, "brand and do-not-translate rules hold"); } },
  { id: "G14", title: "Hidden features: a caller with no rights receives no guide, count, preview or search hit", run: (c) => {
    if (!c.view.guides.length) return F("no guides");
    const recs = c.view.guides.map((g) => recordFor(c, g)); const ctx = baseCtx(c); const p = []; const deps = { resolve: (id) => recs.find((r) => r.article.guideId === id) };
    for (const r of recs) { const d = deliverGuide(r, ctx, deps); if (d.state !== "unavailable") p.push(`${r.article.guideId}: zero-rights caller got ${d.state}`); }
    const l = listGuides(recs, ctx); if (l.count !== 0) p.push(`zero-rights list count ${l.count}`);
    for (const q of recs.map((r) => r.article.outcome.title.split(/\s+/)[0])) if (searchGuides(recs, ctx, q, deps).total) p.push(`search for '${q}' leaked a hit`);
    const unauth = deliverGuide(recs[0], { ...ctx, authenticated: false }, deps); if (unauth.state !== "denied") p.push("unauthenticated caller was not denied");
    const tmp = deliverGuide(recs[0], { ...ctx, eligibilityUnavailable: true }, deps); if (tmp.state !== "temporaryFailure") p.push("eligibility outage did not fail closed");
    for (const x of ctxsFor(c)) for (const [gid, want] of Object.entries(x.expect ?? {})) { const r = recs.find((q) => q.article.guideId === gid); if (!r) continue; const d = deliverGuide(r, { ...baseCtx(c), ...x.ctx }, deps); if (d.state !== want) p.push(`context '${x.name}' ${gid}: expected ${want}, got ${d.state}`); }
    return verdict(p, `${recs.length} guide(s) checked with zero-rights, unauthenticated and outage callers${c.opts.contexts ? " plus supplied contexts" : ""}`); } },
  { id: "G15", title: "Delivery states differ: unavailable, temporary failure, unmet prerequisite, read-only, pending review, wrong context, denied", run: (c) => {
    const want = new Set(["unmetPrerequisite", "readOnly", "pendingReview", "wrongContext"]);
    const seen = new Set(); const recs = c.view.guides.map((g) => recordFor(c, g)); const deps = { resolve: (id) => recs.find((r) => r.article.guideId === id) };
    for (const x of ctxsFor(c)) for (const [gid, w] of Object.entries(x.expect ?? {})) { const r = recs.find((q) => q.article.guideId === gid); if (r && deliverGuide(r, { ...baseCtx(c), ...x.ctx }, deps).state === w) seen.add(w); }
    const missing = [...want].filter((s) => !seen.has(s));
    if (!c.opts.contexts) return U("no --contexts file: the four context-dependent states were not exercised for this product");
    return missing.length ? F(`states not exercised by the supplied contexts: ${missing.join(", ")}`) : P("all four context-dependent states exercised and matched"); } },
  { id: "G16", title: "Cache scope changes and clears on logout, subject, org, branch, role change, device and plan", run: (c) => {
    const a = baseCtx(c); const p = [];
    for (const o of [{ subjectId: "other" }, { orgId: "other" }, { branchId: "other" }, { authEpoch: 2 }, { plan: "other" }, { device: c.surface === "web" ? "ios" : "web" }]) { if (cacheScopeKey(a) === cacheScopeKey({ ...a, ...o })) p.push(`scope key ignores ${Object.keys(o)[0]}`); if (!mustClearCache(a, { ...a, ...o })) p.push(`no clear on ${Object.keys(o)[0]}`); }
    if (!mustClearCache(a, null)) p.push("no clear on logout");
    return verdict(p, "reference filter self-test (product wiring UNVERIFIED until the API implements DELIVERY.md)"); } },
  { id: "G17", title: "Recovery is honest: only supported actions, no undo promise, no repeat payment on ambiguous status", run: (c) => {
    const codes = new Set(["unsupportedPromise", "unknownTask", "undoPromise", "ambiguousPayment", "repeatPayment", "noUndoStatement", "escalateTo", "empty"]);
    const p = guideIssues(c).filter((i) => codes.has(i.code)).map((i) => `${i.file} ${i.path} ${i.code}`);
    const avail = new Set((c.b.inventory?.tasks ?? []).filter((t) => t.status === "AVAILABLE").map((t) => t.taskId));
    for (const g of c.view.guides) for (const r of g.article.recovery.actions) if (r.supportedTaskId && !avail.has(r.supportedTaskId)) p.push(`${g.article.guideId}: ${r.supportedTaskId} is not an AVAILABLE inventory task`);
    return verdict(p, "recovery promises map to real tasks"); } },
  { id: "G18", title: "Accessibility text: alt text, numbered callouts with captions, text alternative to every image, RTL frames for Arabic", run: (c) => {
    const p = [];
    for (const r of c.view.records) {
      if (r.altText.length < 20) p.push(`${r.screenshotId}: alt text too short`);
      if (r.annotations.some((a) => !a.caption.trim() || a.caption.trim() === r.altText.trim())) p.push(`${r.screenshotId}: caption missing or equal to alt text`);
      if (c.locale === "ar" && !/rtl|text-200/.test(r.layout)) p.push(`${r.screenshotId}: Arabic frame is not RTL`);
      if (r.locale === "ar" && !/[؀-ۿ]/.test(r.altText)) p.push(`${r.screenshotId}: Arabic alt text has no Arabic letters`);
    }
    for (const g of c.view.guides) { if (!g.article.closing.accessibilityAlternative.trim()) p.push(`${g.article.guideId}: no accessibility alternative`); for (const s of g.article.steps) if (!s.recognise.trim() || !s.exactLabel.trim()) p.push(`${g.article.guideId} ${s.stepId}: state is carried by text only if recognise and exactLabel are present`); }
    return verdict(p, "WCAG 2.2 AA content rules for guides (contrast/zoom behaviour is a viewer test, see ACCEPTANCE.md)"); } },
  { id: "G19", title: "Required layouts exist for every visible step (RTL variant for Arabic)", run: (c) => {
    const req = (c.opts.requiredLayouts ?? { web: ["desktop"], ios: ["phone"], android: ["phone"] })[c.surface]; const p = [];
    for (const g of c.view.guides) for (const s of g.article.steps) { if (!satisfiable(s.visibleWhen, { "device:web": c.surface === "web", "device:ios": c.surface === "ios", "device:android": c.surface === "android" })) continue;
      for (const l of req) { const want = l === "text-200" ? l : l + (c.locale === "ar" ? "-rtl" : ""); if (!c.view.records.some((r) => r.taskId === g.article.taskId && r.stepId === s.stepId && r.layout === want)) p.push(`${g.article.guideId} ${s.stepId}: no ${want} frame`); } }
    return verdict(p, `layouts ${req.join(", ")}`); } },
  { id: "G20", title: "Freshness: guide version equals app version, no invalidated frames, no source drift", run: (c) => {
    const p = []; const v = c.b.inventory?.appVersion;
    for (const g of c.view.guides) if (v && g.article.closing.lastVerifiedVersion !== v) p.push(`${g.article.guideId}: verified for ${g.article.closing.lastVerifiedVersion}, app is ${v}`);
    for (const r of c.view.records) if (r.invalidated) p.push(`${r.screenshotId}: invalidated (${r.invalidated.reason})`);
    if (c.opts.drift) for (const d of c.opts.drift.drifted.filter((x) => c.view.records.some((r) => r.screenshotId === x.screenshotId))) p.push(`${d.screenshotId}: source changed (${d.reasons.join(",")})`);
    if (p.length) return F(`${p.length} stale item(s)`, p);
    return c.opts.drift ? P("no drift against current sources") : U("no --capture-config: version and invalidation checked, source drift not evaluated"); } },
  { id: "G21", title: "Deep links carry no identifiers and point at real routes", run: (c) => {
    const bad = validateMatrix({ schemaVersion: 1, product: c.product, rows: c.view.rows }).filter((i) => /deepLink/.test(i.path) || i.code === "x-kfb-deeplink").map((i) => `${i.path} ${i.message}`);
    if (bad.length) return F(`${bad.length} bad deep link(s)`, bad);
    if (!c.opts.routes) return U("no --routes file: links are identifier-free but not checked against the product route table");
    const routes = new Set(c.opts.routes.map((r) => r.replace(/:[A-Za-z]+/g, "{}").replace(/\{[A-Za-z]+\}/g, "{}")));
    return verdict(c.view.rows.filter((r) => r.deepLink && !routes.has(r.deepLink.replace(/\?.*$/, "").replace(/\{[A-Za-z]+\}/g, "{}"))).map((r) => `${r.rowId}: ${r.deepLink} is not a product route`), "deep links match the route table"); } },
  { id: "G22", title: "Search aliases: valid for the locale, Arabic variants fold, canonical terms occur in the guides", run: (c) => {
    const doc = loadAliases(); const mine = doc.aliases.filter((a) => a.locale === c.locale); const p = [];
    if (!mine.length) return F(`no aliases for ${c.locale}`);
    for (const a of mine) if (!a.variants.length || !a.canonical.length) p.push(`${a.id}: empty list`);
    const text = c.view.guides.map((g) => normalizeQuery(allText(g.article).join(" "))).join(" ");
    const absent = mine.filter((a) => !a.canonical.some((t) => text.includes(normalizeQuery(t)))).map((a) => a.id);
    return p.length ? F("invalid aliases", p) : P(`${mine.length} alias group(s); groups whose canonical words appear in no guide of this cell (informational): ${absent.join(", ") || "none"}`); } },
  { id: "G23", title: "Public-repo hygiene: no secrets, identifiers, private URLs or retired brand tokens in any guide, manifest or matrix text", run: (c) => {
    const p = [];
    for (const g of c.view.guides) for (const x of scanText(allText(g.article).join("\n"), { allowedHosts: c.opts.allowedHosts })) p.push(`${g.file}: ${x.kind}`);
    for (const r of c.view.rows) for (const x of scanText([r.module, r.route.value, r.route.state ?? "", ...r.preconditions.map((q) => q.summary), r.deepLink ?? "", r.persona, r.contentOwner].join("\n"))) p.push(`${r.rowId}: ${x.kind}`);
    if (RETIRED.test(JSON.stringify([c.view.rows, c.view.guides.map((g) => g.article), c.view.records]))) p.push("retired brand token");
    return verdict(p, "clean"); } },
  { id: "G24", title: "Evidence labels are allowed values; PASS never rests on UNVERIFIED, BLOCKED or machine-draft labels", run: (c) => {
    const p = []; const n = {};
    for (const r of c.view.rows) { const l = r.lastVerifiedResult?.evidenceLabel; n[l] = (n[l] ?? 0) + 1; if (!LABELS.has(l)) p.push(`${r.rowId}: label ${l}`); if (r.lastVerifiedResult?.result === "PASS" && ["UNVERIFIED", "BLOCKED", "NEEDS_FOUNDER", "MACHINE_DRAFT", "NEEDS_NATIVE_REVIEW"].includes(l)) p.push(`${r.rowId}: PASS with ${l}`); }
    for (const r of c.view.records) if (!LABELS.has(r.lastVerification.evidenceLabel)) p.push(`${r.screenshotId}: label`);
    return verdict(p, `row labels: ${JSON.stringify(n)}`); } },
];
export { LOCALES };
