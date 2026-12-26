// Workspace architecture fitness functions (ADR-074 R1-R14, backlog A-P0-3, ADR-096). Read-only static analysis of every
// product repo next to this workspace: it changes no product code. Known violations are listed by name with a gap id, so a
// NEW violation fails while the existing ones stay visible until fixed.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { WORKSPACE } from "../registry/facts.ts";
import { PHASE0_MANIFESTS } from "../registry/index.ts";

/** Product repos and the database each one owns (KX-08: products never share a DB). */
export const PRODUCTS: Record<string, { db: string | null; kind: "vertical" | "platform" | "identity" | "app" | "library" }> = {
  "clinics-management": { db: "cms", kind: "vertical" },
  "kiorly-pharmacy": { db: "kiorly_pharmacy", kind: "vertical" },
  "kiorly-lab": { db: "kiorly_lab", kind: "vertical" },
  "kiorly-radiology": { db: "kiorly_radiology", kind: "vertical" },
  "kiorly-dental": { db: "kiorly_dental", kind: "vertical" },
  "kiorex-platform": { db: "kiorex_platform", kind: "platform" },
  "kiorex-account": { db: "kiorex_account", kind: "identity" },
  "kiorly": { db: null, kind: "app" },
  "kiorex-patient-identity": { db: null, kind: "library" },
  "kiorex-erx-core": { db: null, kind: "library" },
};
const present = Object.keys(PRODUCTS).filter((p) => existsSync(join(WORKSPACE, p)));
const skip = present.length < 4 ? `only ${present.length} product repos next to the workspace` : false;

const SKIP_DIRS = new Set(["node_modules", "dist", "build", "generated", "cdk.out", "coverage", ".expo", ".next", "test-results", "playwright-report", "vendor", ".turbo"]);
function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir)) {
    if (SKIP_DIRS.has(f) || f.startsWith(".")) continue;
    const p = join(dir, f); const st = statSync(p);
    if (st.isDirectory()) walk(p, out); else if (/\.(ts|tsx|mts|js|mjs)$/.test(f) && !f.endsWith(".d.ts")) out.push(p);
  }
  return out;
}
/** Runtime source of a product: apps/<x>/src and packages/<x>/src (not tests, infra or scripts). */
function runtimeSources(repo: string): string[] {
  const root = join(WORKSPACE, repo); const files: string[] = [];
  for (const group of ["apps", "packages"]) {
    const g = join(root, group); if (!existsSync(g)) continue;
    for (const a of readdirSync(g)) walk(join(g, a, "src"), files);
  }
  return files.filter((f) => !/\.(spec|test)\.[cm]?[jt]sx?$/.test(f) && !f.includes(`${sep}__tests__${sep}`) && !f.includes(`${sep}test${sep}`));
}
const allTests = (repo: string) => walk(join(WORKSPACE, repo)).filter((f) => /\.(spec|test|e2e-spec)\.[cm]?[jt]sx?$/.test(f) || f.includes(`${sep}test${sep}`) || f.includes(`${sep}e2e${sep}`));
const importsOf = (src: string) => [...src.matchAll(/(?:from\s+|import\s*\(\s*|require\(\s*)["']([^"']+)["']/g)].map((m) => m[1] as string);

const cache = new Map<string, string[]>();
const sourcesOf = (repo: string) => { if (!cache.has(repo)) cache.set(repo, runtimeSources(repo)); return cache.get(repo) as string[]; };

test("R2: no product imports another product's source (relative path escaping its repo)", { skip }, () => {
  const bad: string[] = [];
  for (const repo of present) {
    const root = join(WORKSPACE, repo);
    for (const f of sourcesOf(repo)) for (const i of importsOf(readFileSync(f, "utf8"))) {
      if (!i.startsWith(".")) continue;
      const target = resolve(dirname(f), i);
      if (!target.startsWith(root + sep)) bad.push(`${relative(WORKSPACE, f)} -> ${i}`);
    }
  }
  assert.deepEqual(bad, []);
});

/** Products that may name another product's npm package: only published contract/kernel packages, never internals.
 *  @kiorex/health-twin is a shared engine (E51, ADR-111), reached through its package exports only.
 *  @kiorly/mobile-foundation is the two mobile apps' shared kernel (identifiers, build variants, environment isolation: pure rules, no I/O at runtime), vendored as a tarball. */
const ALLOWED_CROSS_PACKAGES = [
  /^@kiorex\/contracts(\/|$)/, /^@kiorly\/contracts(\/|$)/,
  /^@kiorex\/pay-contract(\/|$)/, /^@kiorly\/pay-contract(\/|$)/,
  /^@kiorly\/commerce-kernel(\/|$)/, /^@kiorly\/field-visit(\/|$)/,
  /^@kiorex\/patient-identity(\/|$)/, /^@kiorly\/patient-identity(\/|$)/,
  /^@kiorex\/erx-core(\/|$)/, /^@kiorly\/erx-core(\/|$)/,
  /^@kiorex\/engines$/, /^@kiorly\/engines$/,
  /^@kiorly\/vertical-framework$/, /^@kior(ex|ly)\/health-twin(\/|$)/, /^@kiorly\/mobile-foundation$/,
  // @kiorly/flag-snapshot: slim pack of the shared signed flag snapshot consumer, built from kiorly-backend-components src/flag-snapshot/** (same source files as
  // @kiorly/platform/flag-snapshot), consumed as a pinned vendored tarball. Runtime imports: node:* and the @kiorly/contracts peer only; no product code. Exact name plus /testkit.
  /^@kiorly\/flag-snapshot(\/testkit)?$/,
  // shared backend platform package (kiorly-backend-components, 20 Dec 2026 founder rule): consumed by pinned version, subpaths /core /pay /comms /identity /test-kit
  /^@kiorly\/platform(\/|$)/, /^@kiorex\/platform(\/|$)/,
  // generated shared Prisma client package (split-database data access used by the shared backend package)
  /^@kiorly\/prisma-client(\/|$)/,
];

/** @kiorly/ui-components is the shared UI library (founder shared-components rule, 20 Dec 2026): UI is written once there and consumed by pinned version.
 *  It is a library, not another product's source, so R2 allows it, but only (a) inside a web app and (b) through an entry its package.json `exports`
 *  publishes (exact list below, no wildcard). Everywhere else, for unpublished subpaths such as `/internal`, and for every product-to-product import, the ban stays. */
export const UI_COMPONENTS_ENTRIES: readonly string[] = [
  "", "/core", "/i18n", "/headless", "/react", "/patterns", "/cards", "/shell", "/dashboard", "/charts", "/brand", "/brand/preact", "/guides", "/deploy",
  "/strings", "/extensions", "/tokens", "/tokens.css", "/styles.css", "/tailwind-preset", "/shadcn-bridge.css", "/cards.css", "/paper.css", "/shell.css",
  "/review-status.json", "/package.json",
];
/** Web apps (browser UI): apps/web, apps/dental-web, the Passport web app apps/passport-ui and the admin web app apps/ops (Vite, W581). Mobile (Expo) and API apps are not web apps.
 *  apps/ops entry (reviewed, W581): it declares the package itself in its package.json, `file:../../vendor/kiorly-ui-components-0.11.0.tgz` (marketplace PR 588), the same
 *  vendored tarball as the repository root, sha256 cbf8237911c02f1068d34cb6a3ba89a892533992056e42edd69372e017b58b37 (recorded in that repository's libs.lock.json). Only `src/` counts: ops e2e and config files stay outside the rule. */
const WEB_APP_SOURCE = /^[^/]+\/apps\/(web|dental-web|passport-ui|ops)\/src\//;
export function isPublishedUiComponentsEntry(spec: string): boolean {
  const m = /^@kiorly\/ui-components(\/[^?#]*)?(?:[?#].*)?$/.exec(spec);
  return m !== null && UI_COMPONENTS_ENTRIES.includes(m[1] ?? "");
}
/** Published shared capabilities consumed as pinned vendored tarballs (founder shared-components rule, 20 Dec 2026; KUXF packages, W390).
 *  A package is "published" here only when ALL of these hold: (1) its exact name is listed below (no scope wildcard), (2) the import names one of its
 *  declared `exports` entries (exact list, no wildcard, so /src, /dist and look-alikes fail), (3) the importing package.json pins it to the exact tarball
 *  `file:<relative>/vendor/kiorly-<name>-<version>.tgz` (no range, tag or git ref), and (4) the SHA-256 of the tarball bytes at that path equals the value recorded
 *  here, which is the package's own `vendor/*.tgz.sha256` in mshall/kiorly-business-mobile (source `packages/<name>`, built by its `pack:vendor`).
 *  A different version or hash needs a new reviewed entry here: it never passes silently. Copied source, relative paths into another product and
 *  unpinned or tampered tarballs keep failing. */
export const PUBLISHED_VENDORED_PACKAGES: Readonly<Record<string, { readonly version: string; readonly sha256: string; readonly entries: readonly string[]; readonly alsoPinned?: readonly { readonly version: string; readonly sha256: string }[] }>> = {
  "@kiorly/accessibility": { version: "0.1.0", sha256: "93b6b97be0f3593b2b85a346c831e7820e02c1f2d9be3031d157a32ed1d06dbb", entries: ["", "/contrast", "/target", "/text-scale", "/announce", "/focus", "/prefs", "/images", "/i18n", "/flag", "/package.json"] },
  "@kiorly/deep-links": { version: "0.1.1", sha256: "702358f586da25f96bac2eb9efbe31a9bc22f6a222ca1c6ce8ae0a5ab35071ac", entries: ["", "/presets", "/package.json"] },
  // W410: the nine other KUXF packages got the same native Node ESM fix as barcode 0.2.1 (patch bumps). W429: marketplace mobile, the business-mobile app and pharmacy bumped, so the 0.1.0 pins of deep-links and offline were removed from `alsoPinned`.
  // 0.2.1 (W394) fixes the native Node ESM entries; 0.2.0 was removed from `alsoPinned` (W410) after clinic, pharmacy, lab and marketplace mobile bumped.
  "@kiorly/barcode": { version: "0.2.1", sha256: "bb814638d8ec4c21f67948b1549d37dc72894c419ad4b8a5205ea39f1bf22ed6", entries: ["", "/gs1", "/classify", "/router", "/scan", "/qr", "/i18n", "/flag", "/package.json"] },
  "@kiorly/biometrics": { version: "0.1.1", sha256: "b20553c48904139ec8fce281f4f71a57ed50675be116bbb89990d0027ea336ed", entries: ["", "/lock", "/step-up", "/expo", "/strings", "/testing", "/package.json"] },
  // 0.3.1 (W410) fixes the native Node ESM entries of 0.3.0 (W409: web live camera, error strings, ocr-handoff entry); Clinic bumped to 0.3.1 (PR 632), so 0.3.0 was removed from `alsoPinned` (W429).
  "@kiorly/document-capture": { version: "0.3.1", sha256: "5bd035c13e67fbe990614e3fd41db8ecb0bc0288dc7e0b45548f31caf78d787c", entries: ["", "/runtime", "/session", "/upload", "/web", "/react", "/ocr-handoff", "/package.json"] },
  "@kiorly/network-adaptation": { version: "0.1.1", sha256: "18a46603e6b97ea8e69ac544662276bbf605526fc06f40e796e739e8c1899cc8", entries: ["", "/classify", "/backoff", "/budgets", "/ports", "/controller", "/strings", "/flag", "/package.json"] },
  // 0.2.0 (KUXF-OFFLINE-CASH-1, W580) adds the `/cash` entry (physical cash receipt capability); pharmacy pins it. Source of the hash: `vendor/kiorly-offline-0.2.0.tgz.sha256` in mshall/kiorly-business-mobile, equal to the bytes of the tarball pharmacy vendors. 0.1.1 stays pinned by the products that have not bumped yet.
  "@kiorly/offline": { version: "0.2.0", sha256: "c7b53b92cf7955dc66d0fe3c593028433d094fbb11008dc42260b2bebf73cd28", entries: ["", "/testing", "/cash", "/package.json"], alsoPinned: [{ version: "0.1.1", sha256: "04be569ca4666646856b0c823a4053b8661732ebb85f3d117b822c8cab724b98" }] },
  "@kiorly/printing": { version: "0.1.1", sha256: "25a79c151575b969b7a454975ecacb8e6a636974ad3d34961a0ca355f017add0", entries: ["", "/testing", "/web", "/node", "/package.json"] },
  "@kiorly/search": { version: "0.1.0", sha256: "4e7aa6fccdc959500d6e2b3fb67b7b19ff91d386b92fe4ffbab43c9881f2f37d", entries: ["", "/normalize", "/rank", "/federation", "/package.json"] },
  "@kiorly/secure-sharing": { version: "0.1.1", sha256: "d2010d3ee1d1e9959fe2bb30831faedcc7a3066f024d9f7fc87d90355cf50e02", entries: ["", "/package.json"] },
  "@kiorly/signature": { version: "0.1.1", sha256: "74d15a68b90f3cdb5bde762e3a165025aef19894f9d209107da4f1cea3876cde", entries: ["", "/testing", "/package.json"] },
  "@kiorly/sync": { version: "0.1.1", sha256: "9f72681bfcc579d4661a7da7875821aa59e472dc8ae04a99e935d6261e950511", entries: ["", "/testing", "/package.json"] },
  "@kiorly/wallet": { version: "0.1.0", sha256: "269f972b1e57bf254a2d325520c45772dd6cb0b8b09b95ac746ce277f0f6111d", entries: ["", "/package.json"] },
  "@kiorly/nfc": { version: "0.1.0", sha256: "cea68242a289343c318cf71c0f47acd467179d870e53faa888ab72668d40af92", entries: ["", "/package.json"] },
  "@kiorly/media-optimization": { version: "0.1.0", sha256: "8afa7fcad7a45060f5bc24d58fcee722431a617cf09590345b8f29da8efdd172", entries: ["", "/package.json"] },
  "@kiorly/adaptive-layout": { version: "0.1.0", sha256: "831fb242a7b8a7329c341131dd7d11d2997c2e35fe72c95d8dbaa3a71b9c52b7", entries: ["", "/breakpoints", "/window", "/grid", "/rtl", "/fold", "/layout", "/i18n", "/flag", "/package.json"] },
};
/** What the importing package.json pins and what the tarball at that path hashes to (undefined = not declared or not readable). */
export interface ConsumerPin { readonly dep: string | undefined; readonly sha256: string | undefined }
export function isPublishedVendoredImport(spec: string, pin: ConsumerPin): boolean {
  const m = /^(@kiorly\/[a-z][a-z0-9-]*)(\/[^?#]*)?$/.exec(spec);
  if (!m || !Object.hasOwn(PUBLISHED_VENDORED_PACKAGES, m[1] as string)) return false;
  const p = PUBLISHED_VENDORED_PACKAGES[m[1] as string] as { version: string; sha256: string; entries: readonly string[]; alsoPinned?: readonly { version: string; sha256: string }[] };
  if (!p.entries.includes(m[2] ?? "")) return false;
  const slug = (m[1] as string).split("/")[1] as string;
  return [{ version: p.version, sha256: p.sha256 }, ...(p.alsoPinned ?? [])].some((v) => {
    const dep = `kiorly-${slug}-${v.version}.tgz`;
    return typeof pin.dep === "string" && pin.dep.replace(/^file:(?:\.\.\/)*vendor\//, "") === dep && pin.dep.startsWith("file:") && pin.sha256 === v.sha256;
  });
}
/** Reads the pin from the nearest package.json above `file` (inside `repoRoot`) that declares `name`, and hashes the tarball it points to (never outside the repository). */
export function consumerPin(name: string, file: string, repoRoot: string): ConsumerPin {
  for (let d = dirname(file); d.startsWith(repoRoot) && d.length >= repoRoot.length; d = dirname(d)) {
    const pj = join(d, "package.json");
    if (existsSync(pj)) {
      let j: { dependencies?: Record<string, string>; devDependencies?: Record<string, string> } = {};
      try { j = JSON.parse(readFileSync(pj, "utf8")); } catch { /* unreadable package.json: no pin */ }
      const dep = j.dependencies?.[name] ?? j.devDependencies?.[name];
      if (dep !== undefined) {
        const target = dep.startsWith("file:") ? resolve(d, dep.slice(5)) : undefined;
        const inside = target !== undefined && target.startsWith(repoRoot + sep) && existsSync(target) && statSync(target).isFile();
        return { dep, sha256: inside ? createHash("sha256").update(readFileSync(target)).digest("hex") : undefined };
      }
    }
    if (d === repoRoot) break;
  }
  return { dep: undefined, sha256: undefined };
}
export function isAllowedCrossImport(spec: string, fileRelToWorkspace: string): boolean {
  if (ALLOWED_CROSS_PACKAGES.some((r) => r.test(spec))) return true;
  return isPublishedUiComponentsEntry(spec) && WEB_APP_SOURCE.test(fileRelToWorkspace.split(sep).join("/"));
}
test("R2: cross-product package imports are limited to published contract and kernel packages", { skip }, () => {
  const own: Record<string, RegExp> = { "kiorly-radiology": /^@kiorly\/(radiology|vertical-framework|edge-gateway|interop-fhir)/, "kiorly-dental": /^@kiorly\/(dental|vertical-framework)/ };
  const bad: string[] = [];
  for (const repo of present) for (const f of sourcesOf(repo)) for (const i of importsOf(readFileSync(f, "utf8"))) {
    if (!/^@(kiorex|kiorly)\//.test(i)) continue;
    if (isAllowedCrossImport(i, relative(WORKSPACE, f)) || own[repo]?.test(i)) continue;
    if (isPublishedVendoredImport(i, consumerPin(i.split("/").slice(0, 2).join("/"), f, join(WORKSPACE, repo)))) continue;
    // a product's own workspace packages (for example @kiorly/lab-shared inside kiorly-lab) are fine
    const pkgName = i.split("/").slice(0, 2).join("/");
    const ownPkgs = ["apps", "packages"].flatMap((g) => { const d = join(WORKSPACE, repo, g); return existsSync(d) ? readdirSync(d).map((a) => { try { return JSON.parse(readFileSync(join(d, a, "package.json"), "utf8")).name as string; } catch { return ""; } }) : []; });
    if (!ownPkgs.includes(pkgName)) bad.push(`${relative(WORKSPACE, f)} -> ${i}`);
  }
  assert.deepEqual(bad, []);
});

test("R2 rule itself: ui-components only in a web app, product-to-product imports still fail", () => {
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/react", "kiorex-platform/apps/web/src/provider-site/ProviderSitePage.tsx"), true);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/tokens.css?inline", "kiorex-platform/apps/web/src/provider-site/document.tsx"), true);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/react", "kiorex-platform/apps/api/src/x.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components-evil", "kiorex-platform/apps/web/src/x.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/lab-shared", "kiorly-pharmacy/apps/web/src/x.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/pharmacy-core", "kiorly-lab/apps/api/src/x.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/contracts", "kiorly-lab/apps/api/src/x.ts"), true);
});

test("R2 rule itself: apps/ops (admin web app, W581) may use published ui-components entries in src/ only; look-alike apps, its e2e, unpublished subpaths and the API still fail", () => {
  const ops = "kiorex-platform/apps/ops/src/pages/pay-recovery/PayRecoveryAdminPage.tsx";
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/react", ops), true);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/tokens.css", ops), true);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/styles.css", ops), true);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/internal", ops), false);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/src/react", ops), false);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/react", "kiorex-platform/apps/ops/e2e/x.spec.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/react", "kiorex-platform/apps/ops-api/src/x.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/react", "kiorex-platform/apps/opsx/src/x.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/react", "kiorex-platform/apps/api/src/ops/x.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/lab-shared", ops), false);
  assert.equal(isAllowedCrossImport("@kiorly/pharmacy-core", ops), false);
});

test("R2 rule itself: ui-components published entries (for example /guides) in a web app only; unpublished subpaths, mobile and API apps stay banned", () => {
  const web = "kiorex-account/apps/passport-ui/src/pages/Help.tsx";
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/guides", web), true);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/guides", "kiorly-lab/apps/web/src/features/help/kfb-guides.ts"), true);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/guides", "kiorly-dental/apps/dental-web/src/x.tsx"), true);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/guides", "kiorex-platform/apps/web/src/x.tsx"), true);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components", web), true);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/styles.css?inline", web), true);
  // not a web app: same ban as every other ui-components entry (the Expo apps use their own pure model, not this package)
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/guides", "kiorly-business-mobile/apps/mobile/src/help/model.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/guides", "kiorly/apps/mobile/src/x.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/guides", "kiorly-lab/apps/api/src/x.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/guides", "kiorly-account/packages/locale/src/x.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/ui-components/guides", "kiorly-account/apps/kiorly-site/src/x.ts"), false);
  // undeclared subpaths and look-alikes
  for (const bad of ["@kiorly/ui-components/internal", "@kiorly/ui-components/src/guides", "@kiorly/ui-components/dist/guides.js", "@kiorly/ui-components/guides/internal",
    "@kiorly/ui-components/guides/../internal", "@kiorly/ui-components/static/x.svg", "@kiorly/ui-components-evil/guides", "@kiorly/ui-components/"]) {
    assert.equal(isAllowedCrossImport(bad, web), false, bad);
  }
  // product-to-product imports still fail, from a web app too
  assert.equal(isAllowedCrossImport("@kiorly/lab-shared", web), false);
  assert.equal(isAllowedCrossImport("@kiorly/pharmacy-core/guides", "kiorly-lab/apps/web/src/x.ts"), false);
});

test("R2 rule itself: the published-entry list only names entries the sibling ui-components package.json exports (stale-entry guard, skipped when it is not checked out)", () => {
  const pj = join(WORKSPACE, "kiorly-ui-components", "package.json");
  if (!existsSync(pj)) return;
  const exportsMap = Object.keys((JSON.parse(readFileSync(pj, "utf8")) as { exports: Record<string, unknown> }).exports).map((k) => (k === "." ? "" : k.slice(1)));
  assert.deepEqual(UI_COMPONENTS_ENTRIES.filter((e) => !exportsMap.includes(e)), []);
});

test("R2 rule itself: @kiorly/flag-snapshot is allowed for any product, look-alikes and product cores are not", () => {
  for (const repo of ["kiorly-radiology", "kiorly-dental", "kiorly-lab", "kiorly-pharmacy", "kiorly-clinic"]) {
    assert.equal(isAllowedCrossImport("@kiorly/flag-snapshot", `${repo}/apps/api/src/flag-snapshot-cache.ts`), true);
    assert.equal(isAllowedCrossImport("@kiorly/flag-snapshot/testkit", `${repo}/apps/api/src/x.spec.ts`), true);
  }
  assert.equal(isAllowedCrossImport("@kiorly/flag-snapshot-evil", "kiorly-lab/apps/api/src/x.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/flag-snapshotx", "kiorly-lab/apps/api/src/x.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/flag-snapshot/internal/store", "kiorly-lab/apps/api/src/x.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/flag-snapshot/../pharmacy-core", "kiorly-lab/apps/api/src/x.ts"), false);
  assert.equal(isAllowedCrossImport("@evil/flag-snapshot", "kiorly-lab/apps/api/src/x.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/pharmacy-core", "kiorly-lab/apps/api/src/x.ts"), false);
  assert.equal(isAllowedCrossImport("@kiorly/lab-shared", "kiorly-pharmacy/apps/api/src/x.ts"), false);
});

test("R2 rule itself: published vendored KUXF packages need an exact entry, an exact tarball pin and the recorded sha256", () => {
  const DL = PUBLISHED_VENDORED_PACKAGES["@kiorly/deep-links"] as { version: string; sha256: string };
  const ok = { dep: `file:vendor/kiorly-deep-links-${DL.version}.tgz`, sha256: DL.sha256 };
  // accepted: published entries, pinned to the exact vendored tarball with the recorded hash
  assert.equal(isPublishedVendoredImport("@kiorly/deep-links", ok), true);
  assert.equal(isPublishedVendoredImport("@kiorly/deep-links/presets", ok), true);
  assert.equal(isPublishedVendoredImport("@kiorly/deep-links", { dep: `file:../../vendor/kiorly-deep-links-${DL.version}.tgz`, sha256: DL.sha256 }), true);
  // unpinned or loosely pinned version
  for (const dep of [undefined, "^0.1.0", "0.1.0", "latest", "*", "file:vendor/kiorly-deep-links-9.9.9.tgz", `file:vendor/kiorly-deep-links-${DL.version}.tar`, `file:vendor/other-deep-links-${DL.version}.tgz`, `file:vendor/kiorly-deep-links-${DL.version}.tgz/../x.tgz`, `github:mshall/kiorly-business-mobile#main`]) {
    assert.equal(isPublishedVendoredImport("@kiorly/deep-links", { dep, sha256: DL.sha256 }), false, String(dep));
  }
  // a tarball whose hash differs, or that cannot be read
  assert.equal(isPublishedVendoredImport("@kiorly/deep-links", { dep: ok.dep, sha256: "0".repeat(64) }), false);
  assert.equal(isPublishedVendoredImport("@kiorly/deep-links", { dep: ok.dep, sha256: undefined }), false);
  assert.equal(isPublishedVendoredImport("@kiorly/deep-links", { dep: ok.dep, sha256: DL.sha256.toUpperCase() }), false);
  // copied or cross-product source paths and unpublished subpaths
  for (const bad of ["@kiorly/deep-links/src/presets", "@kiorly/deep-links/dist/esm/index.js", "@kiorly/deep-links/presets/internal", "@kiorly/deep-links/", "@kiorly/deep-links/../lab-shared", "@kiorly/deep-links-evil", "@kiorly/deep-linksx/presets", "@evil/deep-links"]) {
    assert.equal(isPublishedVendoredImport(bad, ok), false, bad);
  }
  // no wildcard on the scope: product cores and unlisted packages are never published, even with a matching-looking pin
  for (const bad of ["@kiorly/lab-shared", "@kiorly/pharmacy-core", "@kiorly/unlisted", "@kiorly/constructor", "@kiorly/__proto__", "@kiorly/toString"]) {
    assert.equal(isPublishedVendoredImport(bad, { dep: "file:vendor/kiorly-x-1.0.0.tgz", sha256: DL.sha256 }), false, bad);
  }
  // document-capture (W410): 0.3.1 current with the ocr-handoff entry declared; /src and the replaced 0.3.0 pin fail
  const DC = PUBLISHED_VENDORED_PACKAGES["@kiorly/document-capture"] as { version: string; sha256: string };
  assert.equal(DC.version, "0.3.1");
  assert.equal(isPublishedVendoredImport("@kiorly/document-capture/web", { dep: "file:../../vendor/kiorly-document-capture-0.3.1.tgz", sha256: DC.sha256 }), true);
  assert.equal(isPublishedVendoredImport("@kiorly/document-capture/ocr-handoff", { dep: "file:vendor/kiorly-document-capture-0.3.1.tgz", sha256: DC.sha256 }), true);
  // the replaced 0.3.0 pin fails, with the new hash and with its old hash (W429)
  assert.equal(isPublishedVendoredImport("@kiorly/document-capture/web", { dep: "file:../../vendor/kiorly-document-capture-0.3.0.tgz", sha256: "4f5016e9ef292c4c802d752cd25f4b02cecaf85ec399011b0aa0c3b8d2ef001c" }), false);
  assert.equal(isPublishedVendoredImport("@kiorly/document-capture/web", { dep: "file:vendor/kiorly-document-capture-0.3.0.tgz", sha256: DC.sha256 }), false);
  assert.equal(isPublishedVendoredImport("@kiorly/document-capture/src/web/live-camera", { dep: "file:vendor/kiorly-document-capture-0.3.1.tgz", sha256: DC.sha256 }), false);
  // deep-links and offline (W429): only 0.1.1 passes; the replaced 0.1.0 pins fail even with their old hashes
  const OF = PUBLISHED_VENDORED_PACKAGES["@kiorly/offline"] as { version: string; sha256: string };
  assert.equal(DL.version, "0.1.1");
  assert.equal(OF.version, "0.2.0");
  assert.equal(isPublishedVendoredImport("@kiorly/offline/cash", { dep: "file:../../vendor/kiorly-offline-0.2.0.tgz", sha256: OF.sha256 }), true);
  assert.equal(isPublishedVendoredImport("@kiorly/offline", { dep: "file:../../vendor/kiorly-offline-0.1.1.tgz", sha256: "04be569ca4666646856b0c823a4053b8661732ebb85f3d117b822c8cab724b98" }), true);
  assert.equal(isPublishedVendoredImport("@kiorly/offline/cash", { dep: "file:../../vendor/kiorly-offline-0.2.0.tgz", sha256: "04be569ca4666646856b0c823a4053b8661732ebb85f3d117b822c8cab724b98" }), false);
  assert.equal(isPublishedVendoredImport("@kiorly/offline/src/cash", { dep: "file:../../vendor/kiorly-offline-0.2.0.tgz", sha256: OF.sha256 }), false);
  assert.equal(isPublishedVendoredImport("@kiorly/deep-links/presets", { dep: "file:vendor/kiorly-deep-links-0.1.0.tgz", sha256: "590a527889b1b97a455effc8676a5c342b77d6cd05235af2a0e5548f9de31094" }), false);
  assert.equal(isPublishedVendoredImport("@kiorly/offline", { dep: "file:vendor/kiorly-offline-0.1.0.tgz", sha256: "10b724fb730bfd73bc7614835921e90bff18229a275f81e16d1d463be67b7e98" }), false);
  assert.equal(isPublishedVendoredImport("@kiorly/offline", { dep: "file:vendor/kiorly-offline-0.1.0.tgz", sha256: OF.sha256 }), false);
  // one package's hash never vouches for another
  assert.equal(isPublishedVendoredImport("@kiorly/barcode", { dep: "file:vendor/kiorly-barcode-0.2.0.tgz", sha256: DL.sha256 }), false);
  // barcode: only 0.2.1 passes now; the retired 0.2.0 tarball fails even with its old hash
  const BC = PUBLISHED_VENDORED_PACKAGES["@kiorly/barcode"] as { version: string; sha256: string };
  assert.equal(BC.version, "0.2.1");
  assert.equal(isPublishedVendoredImport("@kiorly/barcode/qr", { dep: "file:../../vendor/kiorly-barcode-0.2.1.tgz", sha256: BC.sha256 }), true);
  assert.equal(isPublishedVendoredImport("@kiorly/barcode/qr", { dep: "file:vendor/kiorly-barcode-0.2.0.tgz", sha256: "2c3f4a1291d7d99117e8bcd8e57cdc6886271c3ffc3a11959a3bf05248e1d6c2" }), false);
  assert.equal(isPublishedVendoredImport("@kiorly/barcode/qr", { dep: "file:vendor/kiorly-barcode-0.2.0.tgz", sha256: BC.sha256 }), false);
  // a relative path into another product's source is still caught by the relative-import rule above
  assert.equal(isPublishedVendoredImport("../../kiorly-business-mobile/packages/deep-links/src/index.ts", ok), false);
});

test("R2 rule itself: the consumer pin is read from the importing package.json and the tarball bytes (fixture repo)", () => {
  const dir = mkdtempSync(join(tmpdir(), "r2-pin-"));
  try {
    const DL = PUBLISHED_VENDORED_PACKAGES["@kiorly/deep-links"] as { version: string; sha256: string };
    const app = join(dir, "apps", "mobile"); mkdirSync(join(app, "vendor"), { recursive: true }); mkdirSync(join(app, "src", "lib"), { recursive: true });
    const file = join(app, "src", "lib", "x.ts");
    writeFileSync(join(app, "package.json"), JSON.stringify({ name: "@kiorly/mobile", dependencies: { "@kiorly/deep-links": `file:vendor/kiorly-deep-links-${DL.version}.tgz` } }));
    // tarball bytes that do not hash to the recorded value: rejected even though the name and version look right
    writeFileSync(join(app, "vendor", `kiorly-deep-links-${DL.version}.tgz`), "tampered");
    const pin = consumerPin("@kiorly/deep-links", file, dir);
    assert.equal(pin.dep, `file:vendor/kiorly-deep-links-${DL.version}.tgz`);
    assert.equal(pin.sha256, createHash("sha256").update("tampered").digest("hex"));
    assert.equal(isPublishedVendoredImport("@kiorly/deep-links", pin), false);
    // missing tarball: not verifiable, rejected
    rmSync(join(app, "vendor", `kiorly-deep-links-${DL.version}.tgz`));
    assert.equal(isPublishedVendoredImport("@kiorly/deep-links", consumerPin("@kiorly/deep-links", file, dir)), false);
    // unpinned dependency range: rejected
    writeFileSync(join(app, "package.json"), JSON.stringify({ name: "@kiorly/mobile", dependencies: { "@kiorly/deep-links": "^0.1.0" } }));
    assert.equal(isPublishedVendoredImport("@kiorly/deep-links", consumerPin("@kiorly/deep-links", file, dir)), false);
    // not declared at all (for example a copied source folder): rejected
    writeFileSync(join(app, "package.json"), JSON.stringify({ name: "@kiorly/mobile", dependencies: {} }));
    assert.equal(isPublishedVendoredImport("@kiorly/deep-links", consumerPin("@kiorly/deep-links", file, dir)), false);
    // a dependency path that escapes the repository is never hashed
    writeFileSync(join(app, "package.json"), JSON.stringify({ name: "@kiorly/mobile", dependencies: { "@kiorly/deep-links": `file:../../../../vendor/kiorly-deep-links-${DL.version}.tgz` } }));
    assert.equal(consumerPin("@kiorly/deep-links", file, dir).sha256, undefined);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("R2 rule itself: every published vendored entry matches the package's own .sha256 and exports (stale-entry guard, skipped when business-mobile is not checked out)", () => {
  const root = join(WORKSPACE, "kiorly-business-mobile");
  if (!existsSync(join(root, "vendor"))) return;
  for (const [name, p] of Object.entries(PUBLISHED_VENDORED_PACKAGES)) {
    const slug = name.split("/")[1] as string;
    const recorded = readFileSync(join(root, "vendor", `kiorly-${slug}-${p.version}.tgz.sha256`), "utf8").trim().split(/\s+/)[0];
    assert.equal(p.sha256, recorded, `${name} sha256`);
    const exp = Object.keys((JSON.parse(readFileSync(join(root, "packages", slug, "package.json"), "utf8")) as { exports: Record<string, unknown> }).exports).map((k) => (k === "." ? "" : k.slice(1)));
    assert.deepEqual(p.entries.filter((e) => !exp.includes(e)), [], `${name} entries`);
  }
});

test("R2: no product's runtime code names another product's database", { skip }, () => {
  const dbs = Object.entries(PRODUCTS).filter(([, v]) => v.db).map(([k, v]) => [k, v.db as string] as const);
  const bad: string[] = [];
  for (const repo of present) for (const f of sourcesOf(repo)) {
    const s = readFileSync(f, "utf8");
    for (const [other, db] of dbs) if (other !== repo && new RegExp(`postgres(ql)?://[^"'\\s]*/${db}\\b`).test(s)) bad.push(`${relative(WORKSPACE, f)} names ${db}`);
  }
  assert.deepEqual(bad, []);
});

test("R2: each product's .env.example points at its own database only", { skip }, () => {
  const seen = new Map<string, string>();
  for (const repo of present) {
    const env = join(WORKSPACE, repo, "apps", "api", ".env.example"); if (!existsSync(env)) continue;
    const m = readFileSync(env, "utf8").match(/^DATABASE_URL="?postgres(?:ql)?:\/\/[^/]+\/([a-z_]+)/m); if (!m) continue;
    const db = m[1] as string;
    assert.ok(!seen.has(db), `${repo} and ${seen.get(db)} share the database ${db}`);
    seen.set(db, repo);
  }
});

test("binding rule: @aws-sdk only inside adapters (cloud portability, KX-21)", { skip }, () => {
  const bad: string[] = [];
  for (const repo of present) for (const f of sourcesOf(repo)) {
    // Product Nest adapters: …/src/platform/adapters/…; Passport IdP package adapters: …/idp-provider/src/adapters/…
    if (f.includes(`${sep}adapters${sep}`)) continue;
    if (importsOf(readFileSync(f, "utf8")).some((i) => i.startsWith("@aws-sdk/"))) bad.push(relative(WORKSPACE, f));
  }
  assert.deepEqual(bad, []);
});

test("R10: no tax-authority integration in any product's runtime code (ADR-011)", { skip }, () => {
  const bad: string[] = [];
  for (const repo of present) for (const f of sourcesOf(repo)) {
    if (/\b(ZATCA|fatoora|e-?invoic(e|ing)\s+submi\w*|invoicing\.eta\.gov|ETA\s+portal)\b/i.test(readFileSync(f, "utf8"))) bad.push(relative(WORKSPACE, f));
  }
  assert.deepEqual(bad, []);
});

test("R7: no runtime code turns clinical AI on by default", { skip }, () => {
  const bad: string[] = [];
  for (const repo of present) for (const f of sourcesOf(repo)) if (/clinicalAiDefault\s*:\s*["']ENABLED["']/.test(readFileSync(f, "utf8"))) bad.push(relative(WORKSPACE, f));
  assert.deepEqual(bad, []);
});

test("every scanned product has runtime sources (guards against a silently empty scan)", { skip }, () => {
  for (const repo of present.filter((r) => existsSync(join(WORKSPACE, r, "apps")))) assert.ok(sourcesOf(repo).length > 0, `${repo}: 0 runtime source files scanned`);
});

test("tenant-isolation and authorization tests exist in every product that owns a database", { skip }, () => {
  for (const repo of present.filter((r) => PRODUCTS[r]?.db)) {
    // Passport (kiorex-account) holds person identities, not organisation tenants: tenant isolation does not apply, authorization does.
    const tenantScoped = PRODUCTS[repo]?.kind !== "identity";
    const tests = allTests(repo);
    const text = (re: RegExp) => tests.some((f) => re.test(f) || re.test(readFileSync(f, "utf8").slice(0, 200_000)));
    assert.ok(tests.length > 0, `${repo}: no tests found`);
    if (tenantScoped) assert.ok(text(/cross[-_ ]?tenant|tenant[-_ ]?isolation|\bRLS\b|row level security|other tenant|another tenant/i), `${repo}: no tenant-isolation test`);
    assert.ok(text(/\b403\b|forbidden|permission|unauthori[sz]ed|\brbac\b/i), `${repo}: no authorization test`);
  }
});

test("R4: every vertical product repo has a registered KVF manifest", { skip }, () => {
  const ids = new Set(PHASE0_MANIFESTS.map((m) => m.productKey ?? `kiorly-${m.id}`));
  const repoToProduct: Record<string, string> = { "clinics-management": "kiorly-clinic", "kiorly-pharmacy": "kiorly-pharmacy", "kiorly-lab": "kiorly-lab", "kiorly-radiology": "kiorly-radiology", "kiorly-dental": "kiorly-dental" };
  for (const repo of present.filter((r) => PRODUCTS[r]?.kind === "vertical")) assert.ok(ids.has(repoToProduct[repo] as string), `${repo}: no manifest in platform/registry`);
});

/** The 066 and 069 duplicates found on 30 Nov 2026 were renumbered the same day, so no exception remains. */
const KNOWN_DUPLICATE_ADRS = new Set<string>();
test("R14: ADR numbers are unique", () => {
  const dir = join(WORKSPACE, "_docs", "adr");
  const nums = readdirSync(dir).map((f) => f.match(/^ADR-\d+/)?.[0]).filter(Boolean) as string[];
  const dup = [...new Set(nums.filter((n, i) => nums.indexOf(n) !== i))];
  assert.deepEqual(dup.filter((d) => !KNOWN_DUPLICATE_ADRS.has(d)), [], "new duplicate ADR number: use scripts/adr-new.sh");
});

test("R11: products pin @kiorly/contracts at the current major (additive contract policy)", { skip }, () => {
  // The policy is "same major as the contracts package": after the 2.0.0 Kiorly cutover products pin 2.x.
  const contractsPkg = join(WORKSPACE, "kiorex-contracts", "package.json");
  const currentMajor = existsSync(contractsPkg) ? JSON.parse(readFileSync(contractsPkg, "utf8")).version.match(/^(\d+)\./)?.[1] : undefined;
  for (const repo of present) {
    const files = ["package.json", "apps/api/package.json", "apps/web/package.json"].map((p) => join(WORKSPACE, repo, p)).filter(existsSync);
    for (const f of files) {
      const j = JSON.parse(readFileSync(f, "utf8"));
      const v = { ...j.dependencies, ...j.devDependencies }["@kiorly/contracts"] as string | undefined;
      if (!v) continue;
      const major = v.match(/(\d+)\.\d+\.\d+/)?.[1];
      // Cutover window: a product may still pin the previous major 1 until its own bump PR lands. Drop the "1" allowance when all products are on 2.x.
      assert.ok(major === undefined || currentMajor === undefined || major === currentMajor || major === "1", `${relative(WORKSPACE, f)} pins @kiorly/contracts ${v} (current major ${currentMajor})`);
    }
  }
});

/**
 * Import cycles inside each product's runtime code (ADR-096 A-P0-3b): a ratchet, because the first measurement (30 Nov 2026)
 * found existing cycles. The count of files inside cycles may go down, never up. Lower the number when you break a cycle.
 * Type-only imports are ignored (they vanish at runtime).
 */
const CYCLE_RATCHET: Record<string, number> = { "clinics-management": 4, "kiorex-platform": 81, "kiorex-account": 4, "kiorly-lab": 0, "kiorly-pharmacy": 0 };
function filesInCycles(repo: string): number {
  const files = sourcesOf(repo).filter((f) => /\.tsx?$/.test(f)); const set = new Set(files); const g = new Map<string, string[]>();
  const res = (from: string, i: string) => { const b = resolve(dirname(from), i); for (const c of [b, `${b}.ts`, `${b}.tsx`, join(b, "index.ts"), join(b, "index.tsx")]) if (set.has(c)) return c; return null; };
  for (const f of files) { const s = readFileSync(f, "utf8").replace(/^\s*import\s+type\s[^;]+;/gm, ""); g.set(f, [...s.matchAll(/(?:from|import)\s+["'](\.[^"']+)["']/g)].map((m) => res(f, m[1] as string)).filter((x): x is string => x !== null)); }
  let i = 0; let inCycle = 0; const st: string[] = []; const on = new Set<string>(); const ix = new Map<string, number>(); const lo = new Map<string, number>();
  // iterative Tarjan (recursion overflows on large repos)
  for (const root of files) {
    if (ix.has(root)) continue;
    const work: Array<[string, number]> = [[root, 0]];
    while (work.length) {
      const top = work[work.length - 1] as [string, number]; const [v, k] = top;
      if (k === 0) { ix.set(v, i); lo.set(v, i); i++; st.push(v); on.add(v); }
      const next = (g.get(v) ?? [])[k];
      if (next !== undefined) {
        top[1] = k + 1;
        if (!ix.has(next)) work.push([next, 0]); else if (on.has(next)) lo.set(v, Math.min(lo.get(v) as number, ix.get(next) as number));
        continue;
      }
      work.pop();
      if (work.length) { const p = (work[work.length - 1] as [string, number])[0]; lo.set(p, Math.min(lo.get(p) as number, lo.get(v) as number)); }
      if (lo.get(v) === ix.get(v)) { let n = 0; let w: string; do { w = st.pop() as string; on.delete(w); n++; } while (w !== v); if (n > 1) inCycle += n; }
    }
  }
  return inCycle;
}
test("import cycles inside each product do not grow (ratchet)", { skip }, () => {
  for (const repo of present.filter((r) => r in CYCLE_RATCHET)) {
    const n = filesInCycles(repo); const max = CYCLE_RATCHET[repo] as number;
    assert.ok(n <= max, `${repo}: ${n} files in import cycles, ratchet is ${max}: break the new cycle`);
    if (n < max) console.log(`# ${repo}: ${n} files in cycles, below the ratchet ${max}: lower CYCLE_RATCHET`);
  }
});
