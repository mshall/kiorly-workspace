import { test } from "node:test";
import assert from "node:assert/strict";
import { guide, row, manifest, TASK } from "../test/fixtures.mjs";
import {
  deliverGuide, effectivePermissions, cacheScopeKey, mustClearCache, listGuides, searchGuides, normalizeQuery, filterRecent, filterTour, reauthorize, renderForExport,
  issueMediaGrant, verifyMediaGrant, hmacSigner, signatureFor, isListable, MEDIA_TTL_MS,
} from "./filter.ts";
import type { AuthContext, CatalogueRecord } from "./types.ts";

const baseCtx = (over: Partial<AuthContext> = {}): AuthContext => ({
  authenticated: true, subjectId: "sub-a", orgId: "org-1", branchId: "br-1", orgBranchCount: 2, product: "clinic", device: "web", locale: "en", market: "EG", plan: "pro",
  roleKeys: ["front-desk"], grantedPermissions: ["appointments.write", "appointments.bulk"], entitlements: [], enabledFlags: ["appointments.reschedule"], enabledDependencies: ["appointments"],
  workflow: { states: ["appointment-scheduled"] }, authEpoch: 1, ...over,
});

function record(locale: "en" | "ar" = "en", mutate?: (r: CatalogueRecord) => void): CatalogueRecord {
  const rows = ["web", "ios"].map((d) => row(d, locale)) as unknown as CatalogueRecord["rows"];
  const media = manifest().records.filter((r: { locale: string }) => r.locale === locale) as unknown as CatalogueRecord["media"];
  const rec = structuredClone({ rows, article: guide(locale), media }) as unknown as CatalogueRecord;
  mutate?.(rec);
  return rec;
}
/** Make the media signature agree with what the caller would see (what the capture harness does). */
function withSig(rec: CatalogueRecord, ctx: AuthContext): CatalogueRecord {
  const sig = signatureFor(rec, ctx);
  return { ...rec, media: rec.media.map((m) => ({ ...m, visibilitySignature: sig })) };
}
const cancelRec = (): CatalogueRecord => {
  const r = record("en"); const rows = r.rows.map((x) => ({ ...x, taskId: "CLN.APPOINTMENT-BOOKING:cancel", guideId: "g.clinic.appointment-booking.cancel", permissionPredicate: "perm:appointments.cancel", featureGates: [] }));
  return { ...r, rows, article: { ...r.article, guideId: "g.clinic.appointment-booking.cancel", taskId: "CLN.APPOINTMENT-BOOKING:cancel" } } as CatalogueRecord;
};
const deps = (extra: CatalogueRecord[] = []) => ({ resolve: (id: string) => extra.find((e) => e.article.guideId === id), resolveByTask: (t: string) => extra.filter((e) => e.rows.some((r) => r.taskId === t)) });

test("ok delivery: numbered 1..n, no predicates or permission keys leave the server", () => {
  const ctx = baseCtx(); const rec = withSig(record(), ctx);
  const r = deliverGuide(rec, ctx, deps());
  assert.equal(r.state, "ok");
  if (r.state !== "ok") return;
  assert.deepEqual(r.guide.steps.map((s) => s.displayNumber), [1, 2, 3]);
  const wire = JSON.stringify(r);
  for (const leak of ["perm:", "flag:", "appointments.write", "visibleWhen", "permissionPredicate", "front-desk"]) assert.ok(!wire.includes(leak), leak);
});

test("inapplicable steps are removed and the rest renumber without gaps", () => {
  const ctx = baseCtx({ grantedPermissions: ["appointments.write"] }); // no bulk permission: s03 disappears
  const rec = withSig(record("en", (r) => { (r.article.steps as any)[0].visibleWhen = "!state:read-only && perm:appointments.write"; }), ctx);
  let r = deliverGuide(rec, ctx, deps()); assert.equal(r.state, "ok");
  if (r.state === "ok") assert.deepEqual(r.guide.steps.map((s) => [s.stepId, s.displayNumber]), [["s01", 1], ["s02", 2]]);
  const ctx2 = baseCtx({ workflow: { states: ["appointment-scheduled"] } });
  const rec2 = withSig(record("en", (x) => { (x.article.steps as any)[0].visibleWhen = "perm:appointments.bulk && state:offline"; }), ctx2);
  r = deliverGuide(rec2, ctx2, deps());
  if (r.state === "ok") assert.deepEqual(r.guide.steps.map((s) => [s.stepId, s.displayNumber]), [["s02", 1], ["s03", 2]]);
  else assert.fail("expected ok");
});

test("hidden feature: unavailable is identical for missing permission and for a guide that does not exist; no count, no preview", () => {
  const ctx = baseCtx({ grantedPermissions: [] });
  const rec = record();
  assert.deepEqual(deliverGuide(rec, ctx, deps()), { state: "unavailable" });
  assert.deepEqual(deliverGuide(undefined, ctx, deps()), { state: "unavailable" });
  assert.deepEqual(listGuides([rec], ctx), { items: [], count: 0, byModule: {} });
  assert.deepEqual(searchGuides([rec], ctx, "appointment", deps([rec])), { hits: [], total: 0 });
  assert.equal(isListable(rec, ctx), false);
});

test("explicit denial beats any grant; custom revoke removes; custom grant adds; roles are never read", () => {
  const ctx = baseCtx({ explicitDenials: ["appointments.write"], customOverrides: { grant: ["appointments.write"] } });
  assert.equal(effectivePermissions(ctx).has("appointments.write"), false);
  assert.deepEqual(deliverGuide(record(), ctx, deps()), { state: "unavailable" });
  assert.equal(effectivePermissions(baseCtx({ customOverrides: { revoke: ["appointments.bulk"] } })).has("appointments.bulk"), false);
  assert.equal(effectivePermissions(baseCtx({ grantedPermissions: [], customOverrides: { grant: ["x.y"] } })).has("x.y"), true);
  // a caller that merely carries a role key named like the feature gets nothing
  assert.deepEqual(deliverGuide(record(), baseCtx({ grantedPermissions: [], roleKeys: ["appointments.write", "admin", "doctor"] }), deps()), { state: "unavailable" });
});

test("plan, market, flag, dependency, product, device and locale each hide the guide", () => {
  const rec = (m: (r: CatalogueRecord) => void) => record("en", m);
  const hidden = (ctx: AuthContext, r = record()) => assert.deepEqual(deliverGuide(r, ctx, deps()), { state: "unavailable" });
  hidden(baseCtx({ enabledFlags: [] }));
  hidden(baseCtx({ enabledDependencies: [] }));
  hidden(baseCtx({ plan: "free" }), rec((r) => { (r.rows as any[]).forEach((x) => (x.plan = ["pro"])); }));
  hidden(baseCtx({ market: "AE" }), rec((r) => { (r.rows as any[]).forEach((x) => (x.orgBranchConstraints.marketAllow = ["EG"])); }));
  hidden(baseCtx({ product: "dental" }));
  hidden(baseCtx({ device: "android" }));
  hidden(baseCtx({ locale: "fr" }));
  hidden(baseCtx(), rec((r) => { (r.rows as any[]).forEach((x) => (x.status = "PLANNED_PRIVATE")); }));
  hidden(baseCtx(), rec((r) => { (r.rows as any[]).forEach((x) => (x.status = "DISABLED")); }));
});

test("wrong context is only reported to callers who may see the feature", () => {
  const rec = record();
  const r = deliverGuide(rec, baseCtx({ branchId: null }), deps());
  assert.equal(r.state, "wrongContext"); if (r.state === "wrongContext") assert.equal(r.hint, "switch-to-branch");
  assert.deepEqual(deliverGuide(rec, baseCtx({ branchId: null, grantedPermissions: [] }), deps()), { state: "unavailable" });
  const multi = record("en", (x) => { (x.rows as any[]).forEach((y) => (y.orgBranchConstraints = { scope: "either", requiresMultiBranch: true })); });
  const m = deliverGuide(multi, baseCtx({ orgBranchCount: 1 }), deps());
  assert.equal(m.state, "wrongContext");
  assert.equal(isListable(rec, baseCtx({ branchId: null })), false);
});

test("unmet prerequisite is its own state and carries only the unmet items", () => {
  const ctx = baseCtx({ workflow: { states: [] } });
  const r = deliverGuide(record(), ctx, deps());
  assert.equal(r.state, "unmetPrerequisite");
  if (r.state === "unmetPrerequisite") { assert.equal(r.unmet.length, 1); assert.equal(r.unmet[0]!.id, "pc-appointment-open"); assert.ok(!("guide" in r)); }
});

test("read-only and pending review are delivered with the matching state; pending review wins", () => {
  const rec = record("en", (r) => { (r.article.steps as any)[1].visibleWhen = "!state:read-only"; });
  const ro = baseCtx({ workflow: { states: ["appointment-scheduled"], readOnly: true } });
  const r1 = deliverGuide(withSig(rec, ro), ro, deps()); assert.equal(r1.state, "readOnly");
  if (r1.state === "readOnly") assert.ok(!r1.guide.steps.some((s) => s.stepId === "s02"));
  const pr = baseCtx({ workflow: { states: ["appointment-scheduled"], readOnly: true, pendingApproval: true } });
  assert.equal(deliverGuide(withSig(rec, pr), pr, deps()).state, "pendingReview");
});

test("temporary failure fails closed; unauthenticated is denied; neither leaks content", () => {
  const rec = record();
  const t = deliverGuide(rec, baseCtx({ eligibilityUnavailable: true }), deps());
  assert.equal(t.state, "temporaryFailure"); assert.ok(!JSON.stringify(t).includes("appointment"));
  assert.deepEqual(deliverGuide(rec, baseCtx({ authenticated: false }), deps()), { state: "denied" });
  assert.equal(listGuides([rec], baseCtx({ eligibilityUnavailable: true })).count, 0);
});

test("images: a frame captured under a different visibility signature is never served; images follow the caller's device", () => {
  const ctx = baseCtx(); const rec = record(); // fixture signature is a constant that does not match
  const r = deliverGuide(rec, ctx, deps()); assert.equal(r.state, "ok");
  if (r.state === "ok") assert.ok(r.guide.steps.every((s) => s.image === null));
  const ok = deliverGuide(withSig(rec, ctx), ctx, deps());
  if (ok.state === "ok") { assert.ok(ok.guide.steps[0]!.image!.altText.length > 0); assert.ok(ok.guide.steps[0]!.image!.screenshotId.includes(".web.")); }
  const ios = baseCtx({ device: "ios" }); const ri = deliverGuide(withSig(rec, ios), ios, deps());
  if (ri.state === "ok") assert.ok(ri.guide.steps.every((s) => s.image === null || s.image.screenshotId.includes(".ios.")));
  assert.equal(signatureFor(rec, baseCtx({ grantedPermissions: ["appointments.write"] })) === signatureFor(rec, ctx), false);
});

test("recovery actions are promised only when the caller can perform the supporting task", () => {
  const ctx = baseCtx(); const rec = withSig(record(), ctx);
  const without = deliverGuide(rec, ctx, deps([rec])); if (without.state === "ok") assert.ok(!without.guide.recovery.some((r) => r.kind === "cancel"));
  const cr = cancelRec();
  const noPerm = deliverGuide(rec, ctx, deps([rec, cr])); if (noPerm.state === "ok") assert.ok(!noPerm.guide.recovery.some((r) => r.kind === "cancel"));
  const can = baseCtx({ grantedPermissions: ["appointments.write", "appointments.bulk", "appointments.cancel"] });
  const yes = deliverGuide(withSig(rec, can), can, deps([rec, cr])); if (yes.state === "ok") assert.ok(yes.guide.recovery.some((r) => r.kind === "cancel"));
});

test("related guides, recent history and tours are filtered against the caller", () => {
  const ctx = baseCtx(); const a = withSig(record(), ctx); const cr = cancelRec();
  a.article = { ...a.article, closing: { ...a.article.closing, related: [cr.article.guideId] } };
  const d = deliverGuide(a, ctx, deps([a, cr])); if (d.state === "ok") assert.deepEqual(d.guide.related, []);
  assert.deepEqual(filterRecent([a.article.guideId, cr.article.guideId, "g.none"], ctx, deps([a, cr])).map((x) => x.guideId), [a.article.guideId]);
  assert.equal(filterTour({ tourId: "t", title: "Tour", stops: [cr.article.guideId] }, ctx, deps([a, cr])), null);
  assert.deepEqual(filterTour({ tourId: "t", title: "Tour", stops: [cr.article.guideId, a.article.guideId] }, ctx, deps([a, cr]))?.stops, [a.article.guideId]);
});

test("search: Arabic spelling variants and aliases match; snippets come only from delivered text", () => {
  const ctx = baseCtx({ locale: "ar" }); const rec = withSig(record("ar"), ctx);
  assert.equal(normalizeQuery("أغيّر معاد"), normalizeQuery("اغير معاد"));
  assert.equal(normalizeQuery("Réservé à l’équipe"), "reserve a l equipe");
  const r = searchGuides([rec], ctx, "الموعد", deps([rec])); assert.equal(r.total, 1);
  const alias = searchGuides([rec], ctx, "اغير معاد", deps([rec]), { [normalizeQuery("اغير معاد")]: ["نقل", "الموعد"] }); assert.equal(alias.total, 1);
  assert.equal(searchGuides([rec], ctx, "zzzz", deps([rec])).total, 0);
});

test("cache scope changes (and the cache must clear) on logout, subject, org, branch, role epoch, device and plan", () => {
  const a = baseCtx();
  assert.equal(cacheScopeKey(a), cacheScopeKey(baseCtx()));
  for (const over of [{ subjectId: "sub-b" }, { orgId: "org-2" }, { branchId: "br-2" }, { authEpoch: 2 }, { device: "ios" as const }, { plan: "free" }, { locale: "ar" as const }]) {
    assert.notEqual(cacheScopeKey(a), cacheScopeKey(baseCtx(over)), JSON.stringify(over));
    assert.equal(mustClearCache(a, baseCtx(over)), true);
  }
  assert.equal(mustClearCache(a, null), true);
  assert.equal(mustClearCache(a, baseCtx({ authenticated: false })), true);
  assert.equal(mustClearCache(a, baseCtx()), false);
  assert.equal(mustClearCache(null, a), false);
});

test("reauthorise on every event: a revoked permission turns into denied, and exports are rendered from the filtered view", () => {
  const ctx = baseCtx(); const rec = withSig(record(), ctx);
  for (const ev of ["open", "print", "export-pdf", "resume", "search", "launch", "tour-step", "media"] as const) assert.equal(reauthorize(rec, ctx, ev, deps()).state, "ok");
  const revoked = baseCtx({ grantedPermissions: [], authEpoch: 2 });
  for (const ev of ["open", "print", "resume", "launch"] as const) assert.deepEqual(reauthorize(rec, revoked, ev, deps()), { state: "denied" });
  assert.equal(renderForExport(rec, revoked, deps()), null);
  const exp = renderForExport(rec, ctx, deps()); assert.ok(exp && exp.steps.length === 3);
});

test("media grants are scoped, short-lived, tamper-proof and re-authorised", () => {
  const ctx = baseCtx(); const rec = withSig(record(), ctx); const signer = hmacSigner("test-only-secret"); const now = 1_000_000;
  const id = (deliverGuide(rec, ctx, deps()) as any).guide.steps[0].image.screenshotId as string;
  const g = issueMediaGrant(rec, id, ctx, now, signer, deps())!; assert.ok(g);
  assert.ok(g.expiresAtMs - now <= MEDIA_TTL_MS);
  assert.equal(issueMediaGrant(rec, id, ctx, now, signer, deps(), 10 * MEDIA_TTL_MS)!.expiresAtMs - now, MEDIA_TTL_MS);
  assert.equal(verifyMediaGrant(g, rec, ctx, now + 1000, signer, deps()), true);
  assert.equal(verifyMediaGrant(g, rec, ctx, g.expiresAtMs, signer, deps()), false, "expired");
  assert.equal(verifyMediaGrant({ ...g, screenshotId: id + "x" }, rec, ctx, now, signer, deps()), false, "tampered id");
  assert.equal(verifyMediaGrant(g, rec, baseCtx({ branchId: "br-2" }), now, signer, deps()), false, "other branch scope");
  assert.equal(verifyMediaGrant(g, rec, baseCtx({ subjectId: "sub-b" }), now, signer, deps()), false, "other subject");
  assert.equal(verifyMediaGrant(g, rec, baseCtx({ grantedPermissions: [] }), now, signer, deps()), false, "permission revoked after issue");
  assert.equal(verifyMediaGrant(g, rec, ctx, now, hmacSigner("other"), deps()), false, "wrong key");
  assert.equal(issueMediaGrant(rec, "ss.clinic.not-in-guide.s01.web.en.desktop", ctx, now, signer, deps()), null);
  assert.equal(issueMediaGrant(rec, id, baseCtx({ grantedPermissions: [] }), now, signer, deps()), null);
});

test("localised delivery carries the Arabic article and keeps RTL layout frames", () => {
  const ctx = baseCtx({ locale: "ar" }); const rec = withSig(record("ar"), ctx);
  const r = deliverGuide(rec, ctx, deps()); assert.equal(r.state, "ok");
  if (r.state === "ok") { assert.match(r.guide.title, /[؀-ۿ]/); assert.equal(r.guide.steps[0]!.image!.layout, "desktop-rtl"); }
});

test("TASK constant sanity", () => assert.ok(TASK.includes(":")));
