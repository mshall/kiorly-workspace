// Contract compatibility gate (ADR-074 R11, ADR-096 A-P0-3b). Compares kiorly-contracts at HEAD with the previous release tag
// (the highest vX.Y.Z tag below the current package version) and fails on breaking changes: a removed path, method,
// operationId, component schema, property, enum value or event; a changed property type; or a property newly marked required.
// Additive changes pass. A deliberate break needs a major version and a founder decision, so it is never allowlisted here.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { WORKSPACE } from "../registry/facts.ts";
// @ts-expect-error plain ESM script
import { findRepo } from "../compat/repo-names.mjs";

// AH-D2: the gate must RUN. A missing checkout, missing release tags or an unreadable baseline is a failure (see "the gate has its inputs"),
// never a skip: a skipped compatibility gate looks green while checking nothing.
const FOUND = findRepo(WORKSPACE, "contracts") as { name: string; dir: string } | null;
const REPO: string = FOUND?.dir ?? join(WORKSPACE, "kiorly-contracts");
const git = (...a: string[]) => execFileSync("git", ["-C", REPO, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const semver = (v: string) => v.replace(/^v/, "").split(".").map(Number) as [number, number, number];
const lt = (a: number[], b: number[]) => a[0]! !== b[0]! ? a[0]! < b[0]! : a[1]! !== b[1]! ? a[1]! < b[1]! : a[2]! < b[2]!;

function baseTag(): string | null {
  if (!existsSync(REPO)) return null;
  let tags: string[] = [];
  try { tags = git("tag", "--list", "v*").split("\n").filter((t) => /^v\d+\.\d+\.\d+$/.test(t)); } catch { return null; }
  const cur = semver(JSON.parse(readFileSync(join(REPO, "package.json"), "utf8")).version);
  const older = tags.filter((t) => lt(semver(t), cur)).sort((a, b) => (lt(semver(a), semver(b)) ? -1 : 1));
  return older.at(-1) ?? null;
}
const BASE = baseTag();
const PKG_VERSION: string = FOUND ? JSON.parse(readFileSync(join(REPO, "package.json"), "utf8")).version : "0.0.0";
/** Throws (fails the test) when the gate cannot compare: it never lets a test pass without a baseline. */
function requireInputs(): string {
  assert.ok(FOUND, "kiorly-contracts is not checked out next to the workspace (the architecture workflow clones it with tags)");
  assert.ok(BASE, `kiorly-contracts has no release tag vX.Y.Z below ${PKG_VERSION} (clone with tags: git fetch --tags --unshallow)`);
  return BASE;
}
/** A deliberate major break is approved by a version-pinned record (platform/compat/approved-breaking/contracts-<version>.json):
 *  exact entries only, the previous-release tag must match, and every entry must still occur (a stale record fails). Nothing else is allowlisted. */
function approvedBreaks(kind: "openapi" | "events"): string[] {
  // A record covers its whole major line (e.g. 2.0.0 record applies to 2.0.1+ while from === BASE).
  const dir = join(WORKSPACE, "platform", "compat", "approved-breaking", "adr");
  if (!existsSync(dir)) return [];
  for (const f of readdirSync(dir).filter((x) => /^contracts-.*\.json$/.test(x)).sort()) {
    const r = JSON.parse(readFileSync(join(dir, f), "utf8"));
    if (r.package === "@kiorly/contracts" && String(r.version).split(".")[0] === PKG_VERSION.split(".")[0] && r.from === BASE) return r.breaks?.[kind] ?? [];
  }
  return [];
}
function assertOnlyApproved(out: string[], kind: "openapi" | "events"): void {
  const approved = approvedBreaks(kind);
  const unapproved = out.filter((x) => !approved.includes(x));
  assert.deepEqual(unapproved, [], `breaking changes against ${BASE} not in an approved-breaking record`);
  const stale = approved.filter((x) => !out.includes(x));
  assert.deepEqual(stale, [], `approved-breaking record contracts-${PKG_VERSION}.json lists breaks that no longer occur - review and update the record`);
}

const atBase = (rel: string): any | null => { try { return JSON.parse(git("show", `${BASE}:${rel}`)); } catch { return null; } };
const now = (rel: string): any | null => (existsSync(join(REPO, rel)) ? JSON.parse(readFileSync(join(REPO, rel), "utf8")) : null);
const listAtBase = (dir: string) => { try { return git("ls-tree", "--name-only", `${BASE}:${dir}`).split("\n").filter(Boolean); } catch { return []; } };

/** Walks two JSON schemas side by side and reports removals, type changes, enum removals and newly required properties. */
function schemaBreaks(path: string, a: any, b: any, out: string[]): void {
  if (!a || typeof a !== "object") return;
  if (!b || typeof b !== "object") { out.push(`${path}: removed`); return; }
  if (a.type !== undefined && b.type !== undefined && JSON.stringify(a.type) !== JSON.stringify(b.type)) out.push(`${path}: type ${JSON.stringify(a.type)} -> ${JSON.stringify(b.type)}`);
  if (a.const !== undefined && b.const !== undefined && a.const !== b.const) out.push(`${path}: const ${a.const} -> ${b.const}`);
  if (Array.isArray(a.enum) && Array.isArray(b.enum)) for (const v of a.enum) if (!b.enum.includes(v)) out.push(`${path}: enum value ${JSON.stringify(v)} removed`);
  const ra = new Set<string>(a.required ?? []);
  // Any property that becomes required (existing-optional or brand new) breaks older senders.
  for (const r of b.required ?? []) if (!ra.has(r)) out.push(`${path}: property ${r} newly required`);
  for (const [k, v] of Object.entries(a.properties ?? {})) schemaBreaks(`${path}.${k}`, v, b.properties?.[k], out);
  if (a.items) schemaBreaks(`${path}[]`, a.items, b.items, out);
}

test(`OpenAPI specs are backward compatible with the previous release`, () => {
  requireInputs();
  const out: string[] = [];
  for (const f of listAtBase("openapi").filter((x) => x.endsWith(".json"))) {
    const a = atBase(`openapi/${f}`); const b = now(`openapi/${f}`);
    if (!b) { out.push(`${f}: spec removed`); continue; }
    for (const [p, item] of Object.entries<any>(a.paths ?? {})) {
      const bi = b.paths?.[p]; if (!bi) { out.push(`${f} ${p}: path removed`); continue; }
      for (const [m, op] of Object.entries<any>(item)) {
        if (!["get", "post", "put", "patch", "delete"].includes(m)) continue;
        const bo = bi[m]; if (!bo) { out.push(`${f} ${m.toUpperCase()} ${p}: method removed`); continue; }
        if (op.operationId && bo.operationId !== op.operationId) out.push(`${f} ${m.toUpperCase()} ${p}: operationId ${op.operationId} -> ${bo.operationId}`);
        const reqA = new Set((op.parameters ?? []).filter((x: any) => x.required).map((x: any) => `${x.in}:${x.name}`));
        for (const x of bo.parameters ?? []) if (x.required && !reqA.has(`${x.in}:${x.name}`)) out.push(`${f} ${m.toUpperCase()} ${p}: parameter ${x.name} newly required`);
      }
    }
    for (const [n, s] of Object.entries<any>(a.components?.schemas ?? {})) schemaBreaks(`${f}#${n}`, s, b.components?.schemas?.[n], out);
  }
  assertOnlyApproved(out, "openapi");
});

test(`event schemas are backward compatible with the previous release`, () => {
  requireInputs();
  const out: string[] = [];
  for (const f of listAtBase("events").filter((x) => x.endsWith(".schema.json"))) {
    const a = atBase(`events/${f}`); const b = now(`events/${f}`);
    if (!b) { out.push(`${f}: event removed`); continue; }
    schemaBreaks(f, a, b, out);
  }
  const ia = atBase("events/index.json"); const ib = now("events/index.json");
  if (ia && ib) { const types = new Set(ib.events.map((e: any) => e.type)); for (const e of ia.events) if (!types.has(e.type)) out.push(`index: event type ${e.type} removed`); }
  assertOnlyApproved(out, "events");
});

test("the gate itself detects a removal, a type change and a newly required property", () => {
  const out: string[] = [];
  schemaBreaks("s", { type: "object", required: ["a"], properties: { a: { type: "string" }, b: { type: "integer" }, c: { type: "string", enum: ["X", "Y"] }, d: { type: "string" } } },
    { type: "object", required: ["a", "d"], properties: { a: { type: "number" }, c: { type: "string", enum: ["X"] }, d: { type: "string" } } }, out);
  assert.deepEqual(out.sort(), ["s.a: type \"string\" -> \"number\"", "s.b: removed", "s.c: enum value \"Y\" removed", "s: property d newly required"].sort());
  const ok: string[] = [];
  schemaBreaks("s", { type: "object", properties: { a: { type: "string" } } }, { type: "object", properties: { a: { type: "string" }, z: { type: "string" } } }, ok);
  assert.deepEqual(ok, [], "an added optional property is not a break");
});

test("the gate has its inputs and compares against a real release", () => {
  requireInputs();
  assert.ok(listAtBase("openapi").length > 0 && listAtBase("events").length > 0, `nothing found at ${BASE}`);
  assert.ok(readdirSync(join(REPO, "events")).length > 0);
});
