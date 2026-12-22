// Deterministic web capture harness (Playwright). One isolated browser context per (scenario, locale, layout) run; no shared storage; all non-local requests are blocked.
// A frame is accepted only when every check passes; failed frames are written to rejected/ with their record so a reviewer sees why.
import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { decode, regionStats } from "./png.mjs";
import { scanSnapshot, scanPng, SENSITIVE_SELECTORS } from "./privacy.mjs";
import { authContextFromFixture, storageStateFor, schemaPath } from "./fixture.mjs";
import { signatureFor, visibilitySignature } from "../../delivery/filter.ts";
import { validate } from "../../src/jsonschema.mjs";
import { schemaHooks } from "../../src/validate.mjs";
import { checkScenarioInputs, checkFixtureAgainstRegistry } from "./inputs.mjs";

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost|.*\.test)$/i;
export const LAYOUTS = { desktop: { width: 1280, height: 800 }, tablet: { width: 820, height: 1180 }, phone: { width: 390, height: 844 }, "text-200": { width: 1280, height: 800 } };
const LOCALE_TAG = { ar: "ar-EG", en: "en-GB", fr: "fr-FR", es: "es-ES" };

export function assertAllowedHost(baseUrl, allowedHosts = []) {
  const h = new URL(baseUrl).hostname.toLowerCase();
  const host = h.includes(":") ? `[${h}]` : h;
  if (!LOCAL.test(host) && !allowedHosts.map((x) => x.toLowerCase()).includes(host)) throw new Error(`capture refuses host '${host}': only local hosts or hosts named in config.allowedHosts (a training environment) are allowed`);
}

export const layoutName = (layout, locale) => (layout === "text-200" ? "text-200" : layout + (locale === "ar" ? "-rtl" : ""));
export const taskSlug = (taskId) => { const [f, v] = taskId.split(":"); return `${f.split(".").slice(1).join("-").toLowerCase()}.${v}`; };
export const shotId = (product, taskId, stepId, device, locale, layout) => `ss.${product}.${taskSlug(taskId)}.${stepId}.${device}.${locale}.${layout}`;
export const sel = (id) => `[data-kfb-id="${id}"]`;

const FREEZE_CSS = "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}::-webkit-scrollbar{display:none}html{scrollbar-width:none}";
const DEFAULT_OVERLAYS = ["[data-kfb-overlay]", "[role=dialog]", "[role=alertdialog]", ".toast", "[role=alert]", "[aria-busy=true]", ".skeleton", ".spinner", ".loading"];

async function loadPlaywright() {
  try { return await import("@playwright/test"); } catch (e) { throw new Error("capture needs @playwright/test (workspace devDependency): run `npm ci` at the workspace root and `npx playwright install chromium`. " + e.message); }
}

async function snapshotPage(page) {
  return page.evaluate((sensitive) => {
    const texts = [], attrs = [];
    const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none"; };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
    for (let n = walker.currentNode; n; n = walker.nextNode()) {
      if (!(n instanceof HTMLElement) || !vis(n)) continue;
      if (n.childNodes.length) for (const c of n.childNodes) if (c.nodeType === 3 && c.textContent.trim()) texts.push(c.textContent.trim());
      for (const a of ["value", "placeholder", "title", "alt", "aria-label", "href", "src", "data-kfb-id"]) { const v = n.getAttribute(a); if (v && !v.startsWith("data:image")) attrs.push(v); }
      if (n instanceof HTMLInputElement && n.value) attrs.push(n.value);
    }
    return { url: location.href, title: document.title, texts, attrs, sensitiveCount: document.querySelectorAll(sensitive.join(",")).length };
  }, SENSITIVE_SELECTORS);
}

async function settle(page, waitFor = []) {
  await page.waitForLoadState("domcontentloaded");
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  for (const id of waitFor) await page.locator(sel(id)).first().waitFor({ state: "visible", timeout: 8000 });
  const fonts = await page.evaluate(async () => { await document.fonts.ready; const imgs = [...document.images].every((i) => i.complete); await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return { fontsLoaded: document.fonts.status === "loaded", imgs }; });
  return fonts;
}

/**
 * Run one scenario. cfg: { baseUrl, outDir, build:{appVersion,gitSha,sourceHashes?}, fixture, bundle?:{rowsForTask, articleFor}, allowedHosts?, deviceScaleFactor?, evidenceLabel?, hooks?:{resetPath?}, browser?,
 *   registry?, selectorRegistry?, routes? }  (input preflight: selector ids, startPath route, fixture keys against the permission registry)
 * Returns { records, rejected, results }.
 */
export async function runScenario(scenario, cfg) {
  const sErr = validate(scenario, schemaPath("scenario.schema.json"), schemaHooks());
  if (sErr.length) throw new Error("scenario invalid: " + sErr.map((e) => `${e.path} ${e.message}`).join("; "));
  assertAllowedHost(cfg.baseUrl, cfg.allowedHosts);
  const fx = cfg.fixture;
  if (fx.fixtureId !== scenario.fixtureId) throw new Error(`scenario ${scenario.scenarioId} needs fixture ${scenario.fixtureId}, got ${fx.fixtureId}`);
  const user = fx.users.find((u) => u.userKey === scenario.userKey); if (!user) throw new Error(`unknown user ${scenario.userKey}`);
  // Preflight the inputs the CLI passes through (registry, selector registry, routes) before any browser is launched.
  const inputIssues = checkScenarioInputs(scenario, { selectorRegistry: cfg.selectorRegistry, routes: cfg.routes });
  if (cfg.registry) inputIssues.push(...checkFixtureAgainstRegistry(fx, cfg.registry));
  if (inputIssues.length) throw new Error("scenario input preflight failed: " + inputIssues.join("; "));
  // Synthetic login state (fixture-level): each isolated context gets its own copy of this user's synthetic storageState, if the fixture defines one.
  const storageState = storageStateFor(fx, user.userKey);
  const dsf = cfg.deviceScaleFactor ?? 2;
  const pw = await loadPlaywright();
  const browser = cfg.browser ?? (await pw.chromium.launch());
  const own = !cfg.browser;
  const records = [], rejected = [], results = [];
  try {
    for (const locale of scenario.locales) for (const base of scenario.layouts) {
      if (scenario.resetBefore !== false && cfg.hooks?.resetPath) { const r = await fetch(new URL(cfg.hooks.resetPath, cfg.baseUrl), { method: "POST" }); if (!r.ok) throw new Error(`reset hook failed: ${r.status}`); }
      const layout = layoutName(base, locale); const vp = LAYOUTS[base];
      // selective regeneration: skip a locale x layout run when none of its frames is in the stale set
      if (cfg.only && !scenario.steps.some((st) => cfg.only.has(shotId(scenario.product, scenario.taskId, st.stepId, "web", locale, layout)))) continue;
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: dsf, locale: LOCALE_TAG[locale], timezoneId: fx.timezone, reducedMotion: "reduce", colorScheme: "light", serviceWorkers: "block", acceptDownloads: false, permissions: [], bypassCSP: false, ...(storageState ? { storageState } : {}) });
      const page = await ctx.newPage();
      const stepErrors = [];
      await ctx.route("**/*", (route) => { const u = new URL(route.request().url()); if (u.protocol === "data:" || u.protocol === "about:" || u.protocol === "blob:") return route.continue(); const h = u.hostname.toLowerCase(); if (LOCAL.test(h) || (cfg.allowedHosts ?? []).includes(h)) return route.continue(); stepErrors.push(`blocked external request ${u.origin}`); return route.abort(); });
      page.on("console", (m) => { if (m.type() === "error") stepErrors.push(`console.error: ${m.text().slice(0, 160)}`); });
      page.on("pageerror", (e) => stepErrors.push(`pageerror: ${String(e.message).slice(0, 160)}`));
      page.on("requestfailed", (r) => { if (!/blocked external/.test(stepErrors.at(-1) ?? "")) stepErrors.push(`requestfailed: ${r.url().replace(/\?.*$/, "")} ${r.failure()?.errorText ?? ""}`); });
      page.on("response", (r) => { if (r.status() >= 400) stepErrors.push(`http ${r.status()}: ${new URL(r.url()).pathname}`); });
      await page.addInitScript((css) => { const add = () => { const s = document.createElement("style"); s.textContent = css; (document.head || document.documentElement).appendChild(s); }; if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add); else add(); }, FREEZE_CSS + (base === "text-200" ? "html{font-size:200%!important}" : ""));
      await page.clock.setFixedTime(new Date(fx.fixedNow));
      const url = new URL(scenario.startPath, cfg.baseUrl); url.searchParams.set("kfbUser", user.userKey); url.searchParams.set("kfbLocale", locale); url.searchParams.set("kfbNow", fx.fixedNow);
      await page.goto(url.toString());
      const authCtx = authContextFromFixture(fx, user, { device: "web", locale, product: scenario.product, enabledDependencies: cfg.enabledDependencies ?? [] });
      for (const step of scenario.steps) {
        for (const a of step.actions ?? []) {
          const loc = a.target ? page.locator(sel(a.target)).first() : null;
          if (a.type === "click") await loc.click(); else if (a.type === "fill") await loc.fill(a.value ?? ""); else if (a.type === "select") await loc.selectOption(a.value ?? ""); else if (a.type === "press") await (loc ?? page.keyboard).press(a.value ?? "Enter"); else if (a.type === "waitFor") await loc.waitFor({ state: "visible", timeout: 8000 });
        }
        if (cfg.only && !cfg.only.has(shotId(scenario.product, scenario.taskId, step.stepId, "web", locale, layout))) continue; // actions ran (state), frame not stale
        const cap = step.capture; const checks = {};
        let settled; try { settled = await settle(page, cap.waitFor ?? []); checks.waitFor = "pass"; } catch (e) { settled = { fontsLoaded: false, imgs: false }; checks.waitFor = "fail"; stepErrors.push(`wait: ${String(e.message).split("\n")[0]}`); }
        checks.fontsReady = settled.fontsLoaded && settled.imgs ? "pass" : "fail";
        checks.noConsoleErrors = stepErrors.some((e) => e.startsWith("console.error") || e.startsWith("pageerror")) ? "fail" : "pass";
        checks.noRequestErrors = stepErrors.some((e) => /^(requestfailed|http |blocked external)/.test(e)) ? "fail" : "pass";
        checks.localeAndDirection = await page.evaluate(([l]) => document.documentElement.lang.startsWith(l) && document.documentElement.dir === (l === "ar" ? "rtl" : "ltr"), [locale]) ? "pass" : "fail";
        // target + annotation targets
        const ids = [cap.targetElementId, ...cap.annotations.map((a) => a.elementId)];
        const boxes = {};
        for (const id of new Set(ids)) { const l = page.locator(sel(id)); if ((await l.count()) < 1 || !(await l.first().isVisible())) continue; boxes[id] = await l.first().boundingBox(); }
        const inView = (b) => b && b.x >= 0 && b.y >= 0 && b.x + b.width <= vp.width + 1 && b.y + b.height <= vp.height + 1;
        checks.targetPresent = ids.every((id) => inView(boxes[id])) ? "pass" : "fail";
        // controls
        const visibleIds = await page.evaluate(() => [...document.querySelectorAll("[data-kfb-id]")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; }).map((e) => e.getAttribute("data-kfb-id")));
        const unexpected = (cap.allowedControls ? visibleIds.filter((i) => !cap.allowedControls.includes(i)) : []).concat(visibleIds.filter((i) => (cap.forbiddenControls ?? []).includes(i)));
        const missing = (cap.expectedControls ?? []).filter((i) => !visibleIds.includes(i));
        checks.noUnexpectedControls = unexpected.length ? "fail" : "pass";
        checks.expectedControlsPresent = missing.length ? "fail" : "pass";
        // overlays
        const expectedOv = new Set(cap.expectedOverlays ?? []);
        const stale = [];
        for (const s of DEFAULT_OVERLAYS.filter((x) => !expectedOv.has(x))) { const n = await page.locator(s).evaluateAll((els) => els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden" && !e.hasAttribute("data-kfb-allow"); }).length); if (n) stale.push(s); }
        checks.noStaleOverlay = stale.length ? "fail" : "pass";
        // privacy: DOM layer
        const snap = await snapshotPage(page);
        const domFind = scanSnapshot(snap, { allowedHosts: cfg.allowedHosts, allowText: cap.allowText });
        // image
        const png = await page.screenshot({ animations: "disabled", caret: "hide", scale: "device", type: "png" });
        const img = decode(png);
        const whole = regionStats(img);
        const tb = boxes[cap.targetElementId];
        const tstat = tb ? regionStats(img, [tb.x * dsf, tb.y * dsf, tb.width * dsf, tb.height * dsf]) : null;
        checks.noBlankRegion = whole.distinct >= 4 && whole.dominantShare < 0.995 && (!tstat || (tstat.total > 0 && tstat.distinct >= 2)) ? "pass" : "fail";
        checks.dimensions = img.width === vp.width * dsf && img.height === vp.height * dsf ? "pass" : "fail";
        const pngFind = scanPng(png, { allowedHosts: cfg.allowedHosts });
        checks.privacyScan = domFind.length || pngFind.length ? "fail" : "pass";
        const id = shotId(scenario.product, scenario.taskId, step.stepId, "web", locale, layout);
        const sig = cfg.bundle ? signatureFor(cfg.bundle.recordFor(scenario.taskId, locale, authCtx), authCtx) : visibilitySignature(cfg.visibleAtoms ?? scenario.visibleAtoms ?? []);
        const pass = Object.values(checks).every((v) => v !== "fail");
        const rel = `screenshots/${locale}/${taskSlug(scenario.taskId)}/${step.stepId}.web.${layout}.png`;
        const record = {
          screenshotId: id, product: scenario.product, taskId: scenario.taskId, stepId: step.stepId, locale, platform: { device: "web", captureKind: "web-browser" }, layout, visibilitySignature: sig,
          build: { appVersion: cfg.build.appVersion, gitSha: cfg.build.gitSha, ...((cfg.sourceHashesFor ? cfg.sourceHashesFor({ locale, sourceView: step.sourceView }) : cfg.build.sourceHashes) ? { sourceHashes: cfg.sourceHashesFor ? cfg.sourceHashesFor({ locale, sourceView: step.sourceView }) : cfg.build.sourceHashes } : {}) }, scenario: scenario.scenarioId, sourceView: step.sourceView,
          targetLocator: { elementId: cap.targetElementId }, dimensions: { width: vp.width, height: vp.height, deviceScaleFactor: dsf }, altText: cap.altText[locale] ?? "",
          annotations: cap.annotations.map((a) => { const b = boxes[a.elementId] ?? { x: 0, y: 0, width: 0, height: 0 }; return { n: a.n, elementId: a.elementId, caption: a.caption[locale] ?? "", bbox: [b.x * dsf, b.y * dsf, b.width * dsf, b.height * dsf].map((n) => Math.round(n)) }; }),
          file: rel, checksum: createHash("sha256").update(png).digest("hex"),
          lastVerification: { result: pass ? "PASS" : "FAIL", evidenceLabel: cfg.evidenceLabel ?? "LOCAL_VERIFIED", verifiedAt: fx.fixedNow.slice(0, 10), checks },
        };
        const detail = { unexpected, missing, stale, errors: [...stepErrors], privacy: [...domFind, ...pngFind].map((f) => `${f.kind}@${f.source ?? "png"}`) };
        if (!cap.altText[locale] || !cap.annotations.every((a) => a.caption[locale])) { checks.localizedText = "fail"; record.lastVerification.result = "FAIL"; } else checks.localizedText = "pass";
        stepErrors.length = 0; // errors raised after this frame belong to the next step
        const target = record.lastVerification.result === "PASS" ? records : rejected;
        const dest = join(cfg.outDir, record.lastVerification.result === "PASS" ? "" : "rejected", rel);
        mkdirSync(dirname(dest), { recursive: true }); writeFileSync(dest, png);
        target.push(record); results.push({ screenshotId: id, result: record.lastVerification.result, detail });
      }
      await ctx.close();
    }
  } finally { if (own) await browser.close(); }
  return { records, rejected, results };
}
