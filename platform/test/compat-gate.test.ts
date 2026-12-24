// AH-D2: the compatibility gate must detect a renamed or removed contract field, and must fail (never pass or skip) without a baseline.
// Fixtures are synthetic package roots; nothing here needs a sibling checkout, so this file runs everywhere, including partial CI runs.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
// @ts-expect-error plain ESM scripts
import { contractBreaks } from "../compat/contract-diff.mjs";
// @ts-expect-error plain ESM scripts
import { findRepo, REPOS } from "../compat/repo-names.mjs";

type Spec = { paths?: object; schemas?: Record<string, object>; events?: Record<string, object> };
function pkg(spec: Spec): string {
  const root = mkdtempSync(join(tmpdir(), "kx-gate-"));
  mkdirSync(join(root, "openapi")); mkdirSync(join(root, "events"));
  writeFileSync(join(root, "openapi", "svc.v1.openapi.json"), JSON.stringify({ paths: spec.paths ?? {}, components: { schemas: spec.schemas ?? {} } }));
  for (const [n, e] of Object.entries(spec.events ?? { "Ping.schema.json": { type: "object" } })) writeFileSync(join(root, "events", n), JSON.stringify(e));
  return root;
}
const order = { type: "object", required: ["id"], properties: { id: { type: "string" }, patientRef: { type: "string" }, total: { type: "integer" } } };
const base = (schemas: Record<string, object>) => pkg({ paths: { "/orders": { get: { operationId: "listOrders" } } }, schemas });

test("a renamed field is detected (old name reported as removed)", () => {
  const renamed = { ...order, properties: { id: { type: "string" }, patientId: { type: "string" }, total: { type: "integer" } } };
  const out = contractBreaks(base({ Order: order }), base({ Order: renamed })) as string[];
  assert.ok(out.some((o) => o.endsWith("#Order.patientRef: removed")), out.join(" | "));
});

test("a removed field, a changed type and a removed enum value are detected", () => {
  const evolved = { type: "object", required: ["id"], properties: { id: { type: "number" }, status: { type: "string", enum: ["A"] } } };
  const old = { type: "object", required: ["id"], properties: { id: { type: "string" }, gone: { type: "string" }, status: { type: "string", enum: ["A", "B"] } } };
  const out = contractBreaks(base({ S: old }), base({ S: evolved })) as string[];
  for (const want of ["S.gone: removed", "S.id: type \"string\" -> \"number\"", "S.status: enum value \"B\" removed"]) assert.ok(out.some((o) => o.endsWith(want)), `${want} in ${out.join(" | ")}`);
});

test("a renamed operationId and a removed event schema are detected", () => {
  const a = pkg({ paths: { "/orders": { get: { operationId: "listOrders" } } }, events: { "A.schema.json": { type: "object" }, "B.schema.json": { type: "object" } } });
  const b = pkg({ paths: { "/orders": { get: { operationId: "listAllOrders" } } }, events: { "A.schema.json": { type: "object" } } });
  const out = contractBreaks(a, b) as string[];
  assert.ok(out.some((o) => o.includes("operationId listOrders -> listAllOrders")), out.join(" | "));
  assert.ok(out.some((o) => o.includes("B.schema.json: event removed")), out.join(" | "));
});

test("mixed versions: an older pinned consumer against a newer source is clean when the change is additive", () => {
  const next = { ...order, properties: { ...order.properties, note: { type: "string" } } };
  assert.deepEqual(contractBreaks(base({ Order: order }), base({ Order: next })), []);
});

test("the gate fails, not passes, when the baseline is empty or the target is missing", () => {
  const empty = mkdtempSync(join(tmpdir(), "kx-gate-empty-"));
  assert.throws(() => contractBreaks(empty, base({ Order: order })), /no openapi/);
  assert.throws(() => contractBreaks(base({ Order: order }), empty), /no openapi\/ or events/);
});

test("repository names resolve to the canonical Kiorly name and a missing repository is null, never a path", () => {
  assert.ok(Object.values(REPOS as Record<string, string[]>).every(([canonical]) => !/kiorex/.test(canonical)), "the first (canonical) name must not be a retired name");
  const root = mkdtempSync(join(tmpdir(), "kx-repos-"));
  assert.equal(findRepo(root, "contracts"), null);
  mkdirSync(join(root, "kiorex-contracts")); writeFileSync(join(root, "kiorex-contracts", "package.json"), "{}");
  assert.equal(findRepo(root, "contracts").name, "kiorex-contracts", "a pre-rename checkout is still found");
  mkdirSync(join(root, "kiorly-contracts")); writeFileSync(join(root, "kiorly-contracts", "package.json"), "{}");
  assert.equal(findRepo(root, "contracts").name, "kiorly-contracts", "the canonical name wins");
});
