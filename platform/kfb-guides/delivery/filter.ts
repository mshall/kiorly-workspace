// Reference implementation of the authorization-filtered delivery contract (DELIVERY.md). Pure functions: no I/O, no clock except the `now` argument.
// It consumes existing authorization/eligibility facts as input and never changes business permissions.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { atomsOf, evalPredicate } from "./predicate.ts";
import type { PredicateContext, PredicateNamespace } from "./predicate.ts";
import type {
  AuthContext, CatalogueRecord, DeliveredGuide, DeliveredImage, DeliveredStep, DeliveryResult, MatrixRowLite, MediaGrant, ReauthEvent, ScreenshotRecordLite, SearchResult, Signer,
} from "./types.ts";

export const MEDIA_TTL_MS = 300_000; // short-lived: five minutes at most

/** Effective permissions: (role grants + custom grants) minus custom revokes minus explicit denials. Denials always win. */
export function effectivePermissions(ctx: AuthContext): ReadonlySet<string> {
  const s = new Set<string>([...ctx.grantedPermissions, ...(ctx.customOverrides?.grant ?? [])]);
  for (const r of ctx.customOverrides?.revoke ?? []) s.delete(r);
  for (const d of ctx.explicitDenials ?? []) s.delete(d);
  return s;
}

/** Predicate context for a caller. Only real keys: roles are intentionally absent. */
export function predicateContext(ctx: AuthContext): PredicateContext {
  const perms = effectivePermissions(ctx);
  const denied = new Set(ctx.explicitDenials ?? []);
  const ent = new Set(ctx.entitlements); const flags = new Set(ctx.enabledFlags); const deps = new Set(ctx.enabledDependencies);
  const wf = new Set(ctx.workflow.states ?? []);
  const state = (k: string) => (k === "read-only" ? !!ctx.workflow.readOnly : k === "pending-approval" ? !!ctx.workflow.pendingApproval : k === "offline" ? !!ctx.workflow.offline : wf.has(k));
  return {
    has(ns: PredicateNamespace, key: string): boolean {
      switch (ns) {
        case "perm": return perms.has(key) && !denied.has(key);
        case "ent": return ent.has(key);
        case "flag": return flags.has(key);
        case "dep": return deps.has(key);
        case "plan": return ctx.plan === key;
        case "device": return ctx.device === key;
        case "market": return ctx.market.toLowerCase() === key;
        case "state": return state(key);
      }
    },
  };
}

/** Cache scope key. Equal keys may share cached deliveries; any change clears. */
export function cacheScopeKey(ctx: AuthContext): string {
  const raw = [ctx.subjectId, ctx.orgId, ctx.branchId ?? "-", ctx.product, ctx.device, ctx.locale, ctx.plan, ctx.market, ctx.authEpoch].join("\u0001");
  return "cs:" + createHash("sha256").update(raw).digest("hex").slice(0, 32);
}

/** True when everything cached under `prev` must be dropped: logout, a different subject, org, branch, product, role/permission epoch, plan, market or device. */
export function mustClearCache(prev: AuthContext | null, next: AuthContext | null): boolean {
  if (!prev) return false;
  if (!next || !next.authenticated) return true;
  return cacheScopeKey(prev) !== cacheScopeKey(next);
}

/** visibilitySignature shared with the capture harness: hash of the true atoms among the atoms a guide mentions. */
export function visibilitySignature(trueAtoms: Iterable<string>): string {
  const sorted = [...new Set(trueAtoms)].sort().join("\n");
  return "vs:" + createHash("sha256").update(sorted).digest("hex").slice(0, 16);
}
export function guideAtoms(rec: CatalogueRecord): string[] {
  const preds: string[] = [];
  for (const r of rec.rows) preds.push(r.permissionPredicate);
  const a = rec.article;
  for (const p of a.prerequisites) if (p.visibleWhen) preds.push(p.visibleWhen);
  for (const s of a.steps) if (s.visibleWhen) preds.push(s.visibleWhen);
  for (const b of a.branches) preds.push(b.visibleWhen);
  const out = new Set<string>();
  for (const p of preds) { try { atomsOf(p).forEach((x) => out.add(x)); } catch { /* invalid predicate: fail closed elsewhere */ } }
  return [...out].sort();
}
export function signatureFor(rec: CatalogueRecord, ctx: AuthContext): string {
  const pc = predicateContext(ctx);
  return visibilitySignature(guideAtoms(rec).filter((a) => { const i = a.indexOf(":"); return pc.has(a.slice(0, i) as PredicateNamespace, a.slice(i + 1)); }));
}

// ---- row level gates --------------------------------------------------------------------------------------------------------------------------------
type Gate = "hidden" | "wrongContext" | "unmet" | "pass";
const planOk = (row: MatrixRowLite, ctx: AuthContext) => row.plan.includes("*") || row.plan.includes(ctx.plan);

/** HIDDEN facets: nothing about the feature may be disclosed. WRONG CONTEXT is only reported once every hidden facet passed. */
export function gateRow(row: MatrixRowLite | undefined, ctx: AuthContext): { gate: Gate; hint?: "switch-to-branch" | "switch-to-organisation" | "switch-branch" | "multi-branch-only" | "other"; unmet?: string[] } {
  if (!row || row.status !== "AVAILABLE") return { gate: "hidden" };
  if (row.product !== ctx.product || row.device !== ctx.device || row.locale !== ctx.locale) return { gate: "hidden" };
  const pc = predicateContext(ctx);
  const c = row.orgBranchConstraints;
  if (c.marketAllow && c.marketAllow.length && !c.marketAllow.includes(ctx.market.toUpperCase())) return { gate: "hidden" };
  if (!planOk(row, ctx)) return { gate: "hidden" };
  if (!row.featureGates.every((f) => pc.has("flag", f))) return { gate: "hidden" };
  if (!row.dependencies.every((d) => { const i = d.indexOf(":"); const k = d.slice(i + 1); return d.startsWith("ent:") ? pc.has("ent", k) : d.startsWith("module:") ? pc.has("dep", k) : pc.has("dep", d); })) return { gate: "hidden" };
  if (!evalPredicate(row.permissionPredicate, pc)) return { gate: "hidden" };
  // from here the caller is entitled to know the feature exists
  if (c.scope === "branch" && ctx.branchId === null) return { gate: "wrongContext", hint: "switch-to-branch" };
  if (c.scope === "org" && ctx.branchId !== null) return { gate: "wrongContext", hint: "switch-to-organisation" };
  if (c.requiresMultiBranch && ctx.orgBranchCount < 2) return { gate: "wrongContext", hint: "multi-branch-only" };
  if (c.branchTypes && c.branchTypes.length && ctx.branchId !== null && !(ctx.branchType && c.branchTypes.includes(ctx.branchType))) return { gate: "wrongContext", hint: "switch-branch" };
  const unmet = row.preconditions.filter((p) => p.predicate !== undefined && !evalPredicate(p.predicate, pc)).map((p) => p.id);
  if (unmet.length) return { gate: "unmet", unmet };
  return { gate: "pass" };
}

const rowFor = (rec: CatalogueRecord, ctx: AuthContext) => rec.rows.find((r) => r.device === ctx.device && r.locale === ctx.locale);

/** Is this guide visible (listable, countable, searchable) for the caller? Hidden and wrong-context are both NOT listed. */
export function isListable(rec: CatalogueRecord, ctx: AuthContext): boolean {
  if (!ctx.authenticated || ctx.eligibilityUnavailable) return false;
  const g = gateRow(rowFor(rec, ctx), ctx).gate;
  return g === "pass" || g === "unmet";
}

// ---- delivery ---------------------------------------------------------------------------------------------------------------------------------------
function deliverImage(rec: CatalogueRecord, ref: { screenshotId: string; device: string; calloutIds?: readonly number[] } | undefined, ctx: AuthContext, sig: string): DeliveredImage | null {
  if (!ref || ref.device !== ctx.device) return null;
  const m: ScreenshotRecordLite | undefined = rec.media.find((x) => x.screenshotId === ref.screenshotId);
  // a frame captured under a different set of visible controls is never served: it could show controls the caller does not have
  if (!m || m.visibilitySignature !== sig || m.platform.device !== ctx.device || m.locale !== ctx.locale) return null;
  const only = ref.calloutIds ? new Set(ref.calloutIds) : null;
  return { screenshotId: m.screenshotId, altText: m.altText, width: m.dimensions.width, height: m.dimensions.height, layout: m.layout, callouts: m.annotations.filter((a) => !only || only.has(a.n)).map((a) => ({ n: a.n, caption: a.caption })) };
}

export interface DeliveryDeps { resolve(guideId: string): CatalogueRecord | undefined; /** Every record that implements a task (used to verify recovery targets). */ resolveByTask?(taskId: string): readonly CatalogueRecord[] }

/** Deliver one guide. Order of checks is the contract (DELIVERY.md section 3). */
export function deliverGuide(rec: CatalogueRecord | undefined, ctx: AuthContext, deps: DeliveryDeps): DeliveryResult {
  if (!ctx.authenticated) return { state: "denied" };
  if (ctx.eligibilityUnavailable) return { state: "temporaryFailure", retryAfterSec: 5 };
  if (!rec) return { state: "unavailable" };
  const row = rowFor(rec, ctx);
  const g = gateRow(row, ctx);
  const scope = cacheScopeKey(ctx);
  if (g.gate === "hidden") return { state: "unavailable" };
  if (g.gate === "wrongContext") return { state: "wrongContext", hint: g.hint ?? "other", cacheScope: scope };
  const a = rec.article;
  const pc = predicateContext(ctx);
  if (g.gate === "unmet") {
    const unmet = a.prerequisites.filter((p) => g.unmet!.includes(p.id)).map((p) => ({ id: p.id, text: p.unmetState ?? p.text }));
    return { state: "unmetPrerequisite", unmet, cacheScope: scope };
  }
  const sig = signatureFor(rec, ctx);
  const visible = a.steps.filter((s) => evalPredicate(s.visibleWhen, pc));
  const stepNo = new Map(visible.map((s, i) => [s.stepId, i + 1] as const)); // gapless renumbering after removals
  const steps: DeliveredStep[] = visible.map((s) => {
    const out: DeliveredStep = { displayNumber: stepNo.get(s.stepId)!, stepId: s.stepId, action: s.action, exactLabel: s.exactLabel, image: deliverImage(rec, s.imageRefs.find((r) => r.device === ctx.device), ctx, sig), requirement: s.requirement, whatChanges: s.whatChanges, recognise: s.recognise };
    if (s.enter !== undefined) out.enter = s.enter;
    if (s.example !== undefined) out.example = s.example;
    if (s.shortcut) out.shortcut = s.shortcut;
    return out;
  });
  const canTask = (taskId: string): boolean => {
    for (const r of deps.resolveByTask?.(taskId) ?? []) if (gateRow(rowFor(r, ctx), ctx).gate === "pass") return true;
    return false;
  };
  const link = (l: string | undefined): string | null => (l && row!.deepLink ? l : null);
  const guide: DeliveredGuide = {
    guideId: a.guideId, locale: a.locale, reviewStatus: a.reviewStatus, title: a.outcome.title, purpose: a.outcome.purpose, who: a.outcome.who, canDo: a.outcome.canDo, expectedResult: a.outcome.expectedResult,
    start: { breadcrumb: a.start.breadcrumb, openLink: evalPredicate(a.start.openShortcut.requires, pc) ? a.start.openShortcut.deepLink : null, ...(ctx.device !== "web" ? (a.start.mobileAlternative ? { alternative: a.start.mobileAlternative } : {}) : (a.start.desktopOnlyHandoff && !a.devices.some((d) => d !== "web") ? { alternative: a.start.desktopOnlyHandoff } : {})) },
    prerequisites: a.prerequisites.filter((p) => evalPredicate(p.visibleWhen, pc)).map((p) => ({ id: p.id, text: p.text })),
    steps,
    branches: a.branches.filter((b) => evalPredicate(b.visibleWhen, pc)).map((b) => ({ branchId: b.branchId, kind: b.kind, title: b.title, body: b.body, stepNumbers: (b.stepIds ?? []).map((id) => stepNo.get(id)).filter((n): n is number => n !== undefined) })),
    confirmation: { text: a.confirmation.text, breadcrumb: a.confirmation.verifyAt.breadcrumb, link: link(a.confirmation.verifyAt.deepLink) },
    // recovery is promised only if the caller can actually perform the supporting task
    recovery: a.recovery.actions.filter((r) => evalPredicate(r.visibleWhen, pc) && (r.supportedTaskId === undefined || canTask(r.supportedTaskId))).map((r) => ({ kind: r.kind, text: r.text })),
    errors: a.errors.filter((e) => evalPredicate(e.visibleWhen, pc)).map((e) => ({ errorId: e.errorId, whatYouSee: e.whatYouSee, likelyReason: e.likelyReason, safeNextStep: e.safeNextStep })),
    related: a.closing.related.flatMap((id) => { const r = deps.resolve(id); return r && isListable(r, ctx) ? [{ guideId: id, title: r.article.outcome.title }] : []; }),
    faq: a.closing.faq, accessibilityAlternative: a.closing.accessibilityAlternative, lastVerifiedVersion: a.closing.lastVerifiedVersion, feedbackEnabled: a.closing.feedback.enabled,
  };
  const state = ctx.workflow.pendingApproval ? "pendingReview" : ctx.workflow.readOnly ? "readOnly" : "ok";
  return { state, guide, cacheScope: scope };
}


// ---- listing, counts, search, history, tours, export ----------------------------------------------------------------------------------------------
export interface ListItem { guideId: string; title: string; featureId: string }

/** Titles and counts are computed AFTER filtering: a hidden feature contributes nothing, not even to a total. */
export function listGuides(recs: readonly CatalogueRecord[], ctx: AuthContext): { items: ListItem[]; count: number; byModule: Record<string, number> } {
  const items: ListItem[] = [];
  const byModule: Record<string, number> = {};
  for (const r of recs) {
    if (!isListable(r, ctx)) continue;
    items.push({ guideId: r.article.guideId, title: r.article.outcome.title, featureId: r.article.featureId });
  }
  for (const it of items) { const m = it.featureId.split(".")[0]!; byModule[m] = (byModule[m] ?? 0) + 1; }
  return { items, count: items.length, byModule };
}

/** Query normalisation shared with the glossary alias rules (see glossary/search-aliases.json and EDITORIAL.md). */
export function normalizeQuery(q: string): string {
  return q.normalize("NFKD")
    .replace(/[ً-ٰٟـ]/g, "") // Arabic diacritics and tatweel
    .replace(/[̀-ͯ]/g, "") // Latin accents (fr/es)
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0))
    .toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

/** Search runs ONLY over text the caller may receive, so snippets, counts and ranking cannot leak hidden content. Aliases map normalised phrases to extra terms. */
export function searchGuides(recs: readonly CatalogueRecord[], ctx: AuthContext, query: string, deps: DeliveryDeps, aliases: Readonly<Record<string, readonly string[]>> = {}): SearchResult {
  const nq = normalizeQuery(query);
  if (!nq) return { hits: [], total: 0 };
  const terms = new Set<string>([nq, ...(aliases[nq] ?? []).map(normalizeQuery)]);
  const hits: { guideId: string; title: string; snippet: string; score: number }[] = [];
  for (const r of recs) {
    const d = deliverGuide(r, ctx, deps);
    if (d.state !== "ok" && d.state !== "readOnly" && d.state !== "pendingReview") continue; // only fully deliverable guides are searchable
    const g = d.guide;
    const fields: [string, number][] = [[g.title, 5], [g.purpose, 2], ...g.steps.flatMap((s): [string, number][] => [[s.action, 1], [s.exactLabel, 3]]), ...g.faq.flatMap((f): [string, number][] => [[f.q, 2], [f.a, 1]])];
    let score = 0; let snippet = "";
    for (const [text, w] of fields) {
      const nt = normalizeQuery(text);
      for (const t of terms) if (t && nt.includes(t)) { score += w; if (!snippet) snippet = text.slice(0, 160); }
    }
    if (score > 0) hits.push({ guideId: g.guideId, title: g.title, snippet, score });
  }
  hits.sort((a, b) => b.score - a.score || a.guideId.localeCompare(b.guideId));
  return { hits: hits.map(({ guideId, title, snippet }) => ({ guideId, title, snippet })), total: hits.length };
}

/** Recent history is stored as ids only and re-filtered on every read. */
export function filterRecent(history: readonly string[], ctx: AuthContext, deps: DeliveryDeps): { guideId: string; title: string }[] {
  const out: { guideId: string; title: string }[] = [];
  for (const id of history) { const r = deps.resolve(id); if (r && isListable(r, ctx)) out.push({ guideId: id, title: r.article.outcome.title }); }
  return out;
}

/** A tour is an ordered list of guide ids. Unauthorised stops are dropped; a tour with no authorised stop is unavailable (no title, no count). */
export function filterTour(tour: { tourId: string; title: string; stops: readonly string[] }, ctx: AuthContext, deps: DeliveryDeps): { tourId: string; title: string; stops: string[] } | null {
  const stops = tour.stops.filter((id) => { const r = deps.resolve(id); return r !== undefined && isListable(r, ctx); });
  return stops.length ? { tourId: tour.tourId, title: tour.title, stops } : null;
}

/** Reauthorise on open, print, export, resume, search, launch, tour step and media. Returns the same state machine as delivery. */
export function reauthorize(rec: CatalogueRecord | undefined, ctx: AuthContext, _event: ReauthEvent, deps: DeliveryDeps): DeliveryResult {
  const r = deliverGuide(rec, ctx, deps);
  // a handle that was valid before and is not now is a denial, not a silent disappearance: the client must drop and clear it
  return r.state === "unavailable" ? { state: "denied" } : r;
}

/** PDF / print is rendered from the filtered delivery only (never from the stored article) and carries no predicates or hidden steps. */
export function renderForExport(rec: CatalogueRecord | undefined, ctx: AuthContext, deps: DeliveryDeps): DeliveredGuide | null {
  const r = reauthorize(rec, ctx, "export-pdf", deps);
  return r.state === "ok" || r.state === "readOnly" || r.state === "pendingReview" ? r.guide : null;
}

// ---- scoped short-lived media URLs --------------------------------------------------------------------------------------------------------------------
export function hmacSigner(secret: string): Signer { return { sign: (payload) => createHmac("sha256", secret).update(payload).digest("hex") }; }

/** Issue only after the guide that references the image has been delivered for this caller. The grant is bound to the cache scope and a short expiry. */
export function issueMediaGrant(rec: CatalogueRecord | undefined, screenshotId: string, ctx: AuthContext, nowMs: number, signer: Signer, deps: DeliveryDeps, ttlMs: number = MEDIA_TTL_MS): MediaGrant | null {
  const d = deliverGuide(rec, ctx, deps);
  if (d.state !== "ok" && d.state !== "readOnly" && d.state !== "pendingReview") return null;
  if (!d.guide.steps.some((s) => s.image?.screenshotId === screenshotId)) return null;
  const expiresAtMs = nowMs + Math.min(ttlMs, MEDIA_TTL_MS);
  const scope = cacheScopeKey(ctx);
  return { screenshotId, scope, expiresAtMs, sig: signer.sign(`${screenshotId}|${scope}|${expiresAtMs}`) };
}

/** Verify on every media request: signature, expiry, scope AND a fresh authorization (a revoked permission stops the next image). */
export function verifyMediaGrant(grant: MediaGrant, rec: CatalogueRecord | undefined, ctx: AuthContext, nowMs: number, signer: Signer, deps: DeliveryDeps): boolean {
  const expected = signer.sign(`${grant.screenshotId}|${grant.scope}|${grant.expiresAtMs}`);
  const a = Buffer.from(expected); const b = Buffer.from(grant.sig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  if (nowMs >= grant.expiresAtMs) return false;
  if (grant.scope !== cacheScopeKey(ctx)) return false;
  const d = deliverGuide(rec, ctx, deps);
  return (d.state === "ok" || d.state === "readOnly" || d.state === "pendingReview") && d.guide.steps.some((s) => s.image?.screenshotId === grant.screenshotId);
}
