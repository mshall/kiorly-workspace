// Synthetic training-organisation fixture: format, validation and the seed manifest. Everything is fictional, fixed-date and resettable.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validate } from "../../src/jsonschema.mjs";
import { schemaHooks } from "../../src/validate.mjs";
import { scanText } from "./privacy.mjs";

export const CAPTURE_SCHEMA_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..", "schema");
export const schemaPath = (n) => join(CAPTURE_SCHEMA_DIR, n);
const SYNTHETIC_NAME = /\b(demo|test|training|تجريبي|démo|prueba)\b/i;
// Synthetic login state (storageState) rules: local/.test domains only and explicit synthetic-* values; real tokens never pass validation.
const SYNTHETIC_COOKIE_DOMAIN = /^\.?(localhost|127\.0\.0\.1|.*\.test)$/i;
const SYNTHETIC_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.test)(:\d{1,5})?$/i;
const SYNTHETIC_SESSION_VALUE = /^synthetic[-a-z0-9_.]*$/i;

export function validateFixture(fx) {
  const issues = validate(fx, schemaPath("training-org.schema.json"), schemaHooks()).map((e) => ({ path: e.path, code: e.code, message: e.message }));
  const add = (path, code, message) => issues.push({ path, code, message });
  if (issues.length) return issues;
  if (!SYNTHETIC_NAME.test(fx.organisation.name)) add("$.organisation.name", "notSynthetic", "organisation name must carry a Demo/Test/Training marker");
  const branchIds = new Set(fx.organisation.branches.map((b) => b.branchId));
  if (branchIds.size !== fx.organisation.branches.length) add("$.organisation.branches", "duplicate", "duplicate branchId");
  const keys = new Set();
  fx.users.forEach((u, i) => {
    const p = `$.users[${i}]`;
    if (keys.has(u.userKey)) add(p, "duplicate", u.userKey); keys.add(u.userKey);
    if (!SYNTHETIC_NAME.test(u.displayName)) add(p + ".displayName", "notSynthetic", "person names carry a Demo/Test/Training marker (visible to learners)");
    if (!/\.(invalid|example|test)$/i.test(u.email.split("@")[1] ?? "")) add(p + ".email", "routableEmail", "emails use .invalid, .example or .test");
    if (!/^\+999 /.test(u.phone)) add(p + ".phone", "routablePhone", "phones use the reserved +999 prefix");
    for (const b of u.branchIds) if (!branchIds.has(b)) add(p + ".branchIds", "unknownBranch", b);
    const denied = new Set(u.explicitDenials ?? []);
    for (const g of u.permissions) if (denied.has(g)) add(p + ".permissions", "grantedAndDenied", `${g} is both granted and denied (the denial wins; remove one)`);
    // Synthetic login state: never a real credential or token. Cookie domains must be local/.test; values must be synthetic-* placeholders.
    const s = u.session;
    if (s) {
      for (const [j, c] of (s.cookies ?? []).entries()) {
        const cp = `${p}.session.cookies[${j}]`;
        if (!SYNTHETIC_COOKIE_DOMAIN.test(c.domain)) add(cp + ".domain", "nonSyntheticDomain", "session cookies are only allowed on localhost, 127.0.0.1 or *.test domains");
        if (!SYNTHETIC_SESSION_VALUE.test(c.value)) add(cp + ".value", "nonSyntheticSession", "session cookie values must be explicit synthetic-* placeholders, never real tokens");
      }
      for (const [j, o] of (s.origins ?? []).entries()) {
        const op = `${p}.session.origins[${j}]`;
        if (!SYNTHETIC_ORIGIN.test(o.origin)) add(op + ".origin", "nonSyntheticOrigin", "storageState origins must be local or *.test origins");
        for (const [k, item] of o.localStorage.entries()) if (!SYNTHETIC_SESSION_VALUE.test(item.value)) add(`${op}.localStorage[${k}].value`, "nonSyntheticSession", "localStorage session values must be explicit synthetic-* placeholders, never real tokens");
      }
    }
  });
  for (const x of scanText(JSON.stringify(fx))) add("$", "privacy", `${x.kind}: ${x.sample}`);
  const fixed = Date.parse(fx.fixedNow);
  if (Number.isNaN(fixed)) add("$.fixedNow", "date", "fixedNow must be an ISO instant");
  return issues;
}

export function loadFixture(path) {
  const fx = JSON.parse(readFileSync(path, "utf8"));
  const issues = validateFixture(fx);
  if (issues.length) throw Object.assign(new Error(`fixture invalid: ${issues.map((i) => `${i.path} ${i.code} ${i.message}`).join("; ")}`), { issues });
  return fx;
}

export const fixtureHash = (fx) => createHash("sha256").update(JSON.stringify(fx)).digest("hex");

/**
 * Playwright storageState ({ cookies, origins }) for a fixture user's synthetic session, or undefined when the user has none.
 * Only values that passed validateFixture() (local/.test domains, synthetic-* placeholders) are emitted. Each browser context still gets its own copy.
 */
export function storageStateFor(fx, userKey) {
  const user = fx.users.find((u) => u.userKey === userKey);
  if (!user) throw new Error(`unknown user ${userKey}`);
  if (!user.session) return undefined;
  const cookies = (user.session.cookies ?? []).map((c) => ({ name: c.name, value: c.value, domain: c.domain, path: c.path ?? "/", expires: c.expires ?? -1, httpOnly: c.httpOnly ?? true, secure: c.secure ?? false, sameSite: c.sameSite ?? "Lax" }));
  const origins = (user.session.origins ?? []).map((o) => ({ origin: o.origin, localStorage: o.localStorage.map((x) => ({ name: x.name, value: x.value })) }));
  return { cookies, origins };
}

/** seed: validates and writes seed.json next to the capture work dir. The product's local test server reads it on /__kfb/reset (hook) or at start-up. */
export function writeSeed(fx, outDir) {
  mkdirSync(outDir, { recursive: true });
  const seed = { schemaVersion: 1, fixtureId: fx.fixtureId, fixtureHash: fixtureHash(fx), fixedNow: fx.fixedNow, timezone: fx.timezone, fixture: fx };
  writeFileSync(join(outDir, "seed.json"), JSON.stringify(seed, null, 2) + "\n");
  return seed;
}

/** Atoms that are true for a user (used for the visibilitySignature of frames captured as that user). */
export function userAtoms(fx, user) {
  const denied = new Set(user.explicitDenials ?? []);
  const perms = new Set([...user.permissions, ...(user.customOverrides?.grant ?? [])]);
  for (const r of user.customOverrides?.revoke ?? []) perms.delete(r);
  for (const d of denied) perms.delete(d);
  return [...[...perms].map((p) => `perm:${p}`), ...(user.entitlements ?? []).map((e) => `ent:${e}`), ...(user.flags ?? []).map((f) => `flag:${f}`), `plan:${fx.organisation.plan}`, `market:${fx.organisation.market.toLowerCase()}`].sort();
}

/** AuthContext (delivery contract) for a fixture user, so capture and delivery evaluate the same facts and produce the same visibilitySignature. */
export function authContextFromFixture(fx, user, { device = "web", locale = "en", branchId, product, enabledDependencies = [], workflow = {} } = {}) {
  return {
    authenticated: true, subjectId: user.userKey, orgId: fx.organisation.orgId, branchId: branchId ?? user.branchIds[0] ?? null, orgBranchCount: fx.organisation.branches.length,
    branchType: fx.organisation.branches.find((b) => b.branchId === (branchId ?? user.branchIds[0]))?.type, product, device, locale, market: fx.organisation.market, plan: fx.organisation.plan,
    roleKeys: [], grantedPermissions: user.permissions, customOverrides: user.customOverrides, explicitDenials: user.explicitDenials ?? [], entitlements: user.entitlements ?? [],
    enabledFlags: user.flags ?? [], enabledDependencies, workflow, authEpoch: fx.seedVersion,
  };
}
