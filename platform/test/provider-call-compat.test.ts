// AH-D2 report-only previous/current provider compatibility check (compat/provider-call-compat.mjs): synthetic fixtures, no checkout needed.
import test from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error plain ESM script
import { providerCallCompat, callsFromMarketplace, normalisePath, parseHandleExposure } from "../compat/provider-call-compat.mjs";

const booking = (extra: object = {}, required = ["slotId"]) => ({ type: "object", required, properties: { slotId: { type: "string" }, note: { type: "string" }, ...extra } });
const spec = (over: { path?: string; opId?: string; req?: object; res?: object; drop?: string[] } = {}) => {
  const paths: Record<string, any> = {
    [over.path ?? "/api/v1/bookings/{id}"]: { post: { operationId: over.opId ?? "createBooking", requestBody: { content: { "application/json": { schema: over.req ?? booking() } } }, responses: { "201": { content: { "application/json": { schema: over.res ?? { type: "object", properties: { id: { type: "string" }, status: { type: "string" } } } } } } } } },
    "/api/v1/admin/lab/bookings": { get: { operationId: "labList", responses: { "200": {} } } },
  };
  for (const d of over.drop ?? []) delete paths[d];
  return { paths };
};
const EXPOSURE = (read: string, command = "'track'") => `  catalog: { zone: 'PROVIDER', read: [${read}], command: [${command}], bestEffort: ['track'] },\n  surveys: { zone: 'MARKETPLACE', read: ['x'], command: [] },`;
const calls = callsFromMarketplace({
  routeMap: { providerRules: [{ pattern: "admin/lab/bookings" }, { pattern: "bookings" }] },
  expectations: [{ method: "post", path: "/api/v1/bookings/:id", operationId: "createBooking", sends: ["slotId", "note"], reads: ["id", "status"] }],
  exposureSource: EXPOSURE("'getRow', 'slots'"),
});
const run = (cur: any, curExposure = EXPOSURE("'getRow', 'slots'")) =>
  providerCallCompat(calls, { openapi: spec(), exposure: parseHandleExposure(EXPOSURE("'getRow', 'slots'")) }, { openapi: cur, exposure: parseHandleExposure(curExposure) });
const kinds = (r: any) => r.regressions.map((x: any) => x.kind).sort();

test("path normalisation and exposure parsing", () => {
  assert.equal(normalisePath("/api/v1/bookings/{id}/pay"), "bookings/:/pay");
  assert.equal(normalisePath("bookings/:id"), "bookings/:");
  assert.deepEqual(Object.keys(parseHandleExposure("  recordsRelay: { zone: 'PROVIDER', token: RECORDS_RELAY, read: ['a'], command: ['b'],\n")), ["recordsRelay"], "an entry with a token member is parsed");
  assert.deepEqual(Object.keys(calls.portHandles), ["catalog"], "only PROVIDER-owned handles are calls");
});

test("identical provider pins: no regression", () => assert.deepEqual(run(spec()).regressions, []));

test("negative: a removed operation and its route rules are reported", () => {
  const r = run(spec({ drop: ["/api/v1/bookings/{id}", "/api/v1/admin/lab/bookings"] }));
  assert.deepEqual(kinds(r), ["operation-removed", "route-removed", "route-removed"]);
});

test("negative: a renamed path is reported as renamed (same operationId, new path)", () => {
  const r = run(spec({ path: "/api/v1/appointments/{id}" }));
  assert.ok(r.regressions.some((x: any) => x.kind === "path-renamed" && /appointments/.test(x.message)), JSON.stringify(r.regressions));
});

test("negative: a newly required request field, a removed request field and a removed response field are reported", () => {
  const r = run(spec({ req: booking({ channel: { type: "string" } }, ["slotId", "channel"]), res: { type: "object", properties: { id: { type: "string" } } } }));
  assert.ok(kinds(r).includes("request-field-newly-required"));
  assert.ok(kinds(r).includes("response-field-removed"));
  const gone = run(spec({ req: { type: "object", required: ["slotId"], properties: { slotId: { type: "string" } } } }));
  assert.ok(kinds(gone).includes("request-field-unknown"), "provider no longer declares the `note` field the marketplace sends");
});

test("negative: a changed operationId is reported", () => assert.ok(kinds(run(spec({ opId: "makeBooking" }))).includes("operation-id-changed")));

test("negative: a removed port method and a read to command move are reported", () => {
  assert.deepEqual(kinds(run(spec(), EXPOSURE("'getRow'"))), ["port-op-removed"]);
  assert.deepEqual(kinds(run(spec(), EXPOSURE("'getRow'", "'track', 'slots'"))), ["port-op-kind-changed"]);
});

test("additive provider changes are clean; a problem present at both pins is preexisting, not a regression", () => {
  assert.deepEqual(run(spec({ req: booking({ channel: { type: "string" } }) }), EXPOSURE("'getRow', 'slots', 'extra'")).regressions, []);
  const both = providerCallCompat(calls, { openapi: spec({ drop: ["/api/v1/bookings/{id}"] }) }, { openapi: spec({ drop: ["/api/v1/bookings/{id}"] }) });
  assert.deepEqual(both.regressions, []); assert.ok(both.preexisting.some((x: any) => x.kind === "operation-removed"));
});

test("a provider that fixes a missing operation is reported as fixed", () => {
  const r = providerCallCompat(calls, { openapi: spec({ drop: ["/api/v1/bookings/{id}"] }) }, { openapi: spec() });
  assert.ok(r.fixed.length > 0 && r.regressions.length === 0);
});
