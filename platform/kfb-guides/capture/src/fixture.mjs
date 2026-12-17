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
