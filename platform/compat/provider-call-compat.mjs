// AH-D2 (report-only until Decision 12 Phase C): "previous vs current provider" check for the marketplace-to-provider direction.
// Given what the marketplace CALLS (gateway route rules from boundaries/service-route-map.json, optional per-call expectations, and the signed-port handle
// table SERVICE_HANDLE_EXPOSURE) it compares the provider's OpenAPI and port exposure at two provider pins (previous and current) and reports every call
// that worked against the previous pin but no longer works against the current one. Pure functions, no network, no checkout needed.
// Evidence: CODE-READ of marketplace route map, provider OpenAPI, backend-components owner-port-catalogue.ts. Nothing here gates a build.
import { readFileSync } from "node:fs";

const METHODS = ["get", "post", "put", "patch", "delete"];
/** `/api/v1/orders/{id}` and `orders/:id` both become `orders/:`; the global prefix is dropped. */
export function normalisePath(p, prefix = "/api/v1") {
  let s = String(p).startsWith(prefix) ? String(p).slice(prefix.length) : String(p);
  s = s.replace(/^\/+|\/+$/g, "");
  return s.split("/").map((seg) => (seg.startsWith("{") || seg.startsWith(":") ? ":" : seg)).join("/");
}
const segs = (p) => (p === "" ? [] : p.split("/"));

/** Resolves a local $ref chain and returns a schema object (or null). */
function deref(spec, s, depth = 0) {
  if (!s || typeof s !== "object" || depth > 8) return s ?? null;
  if (typeof s.$ref === "string" && s.$ref.startsWith("#/")) return deref(spec, s.$ref.slice(2).split("/").reduce((o, k) => o?.[k], spec), depth + 1);
  return s;
}
/** All properties and required names of a schema, following allOf. */
function shape(spec, schema) {
  const s = deref(spec, schema); const props = new Set(); const required = new Set(); let open = false;
  if (!s) return { props, required, known: false, open };
  for (const part of [s, ...(s.allOf ?? []).map((x) => deref(spec, x))]) {
    if (!part) continue;
    for (const k of Object.keys(part.properties ?? {})) props.add(k);
    for (const k of part.required ?? []) required.add(k);
    if (part.additionalProperties === true) open = true;
  }
  return { props, required, known: props.size > 0 || required.size > 0, open };
}
const jsonSchema = (c) => c?.content?.["application/json"]?.schema;

/** Index of a provider OpenAPI: `GET orders/:` -> operation. */
export function indexOperations(spec) {
  const out = new Map();
  for (const [p, item] of Object.entries(spec?.paths ?? {})) for (const m of METHODS) if (item[m]) out.set(`${m.toUpperCase()} ${normalisePath(p)}`, { path: p, op: item[m] });
  return out;
}

/** Parses the SERVICE_HANDLE_EXPOSURE table (one entry per line: `key: { zone: 'PROVIDER', read: [...], command: [...] ...`). */
export function parseHandleExposure(source) {
  const out = {};
  const list = (s) => [...s.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  for (const m of source.matchAll(/^\s*(\w+):\s*\{\s*zone:\s*'(\w+)',\s*(?:token:\s*[^,]+,\s*)?read:\s*\[([^\]]*)\],\s*command:\s*\[([^\]]*)\]/gm)) out[m[1]] = { zone: m[2], read: list(m[3]), command: list(m[4]) };
  return out;
}

function checkProvider(side, calls) {
  const bad = new Map(); // call id -> { kind, message }
  const ops = indexOperations(side.openapi);
  const paths = [...ops.keys()].map((k) => segs(k.split(" ")[1]));
  for (const rule of calls.routeRules ?? []) {
    const want = segs(normalisePath(rule));
    const hit = paths.some((p) => want.every((w, i) => p[i] === w || (w === ":" && p[i] === ":")));
    if (!hit) bad.set(`route ${rule}`, { kind: "route-removed", message: `no provider path under ${rule}` });
  }
  for (const e of calls.expectations ?? []) {
    const id = `${e.method.toUpperCase()} ${normalisePath(e.path)}`; const hit = ops.get(id);
    if (!hit) {
      const moved = e.operationId && [...ops.entries()].find(([, v]) => v.op.operationId === e.operationId);
      bad.set(`call ${id}`, moved ? { kind: "path-renamed", message: `operationId ${e.operationId} is now ${moved[0]}` } : { kind: "operation-removed", message: `${id} does not exist` });
      continue;
    }
    if (e.operationId && hit.op.operationId !== e.operationId) bad.set(`call ${id}`, { kind: "operation-id-changed", message: `operationId ${e.operationId} -> ${hit.op.operationId}` });
    const req = shape(side.openapi, jsonSchema(deref(side.openapi, hit.op.requestBody)));
    if (req.known) {
      const sends = new Set(e.sends ?? []);
      for (const r of req.required) if (!sends.has(r)) bad.set(`call ${id} request ${r}`, { kind: "request-field-newly-required", message: `${id}: provider requires ${r}, the marketplace does not send it` });
      if (!req.open) for (const f of sends) if (!req.props.has(f)) bad.set(`call ${id} sends ${f}`, { kind: "request-field-unknown", message: `${id}: provider no longer declares request field ${f}` });
    }
    const okKey = Object.keys(hit.op.responses ?? {}).find((c) => /^2/.test(c));
    const res = shape(side.openapi, jsonSchema(deref(side.openapi, hit.op.responses?.[okKey])));
    if (res.known) for (const f of e.reads ?? []) if (!res.props.has(f)) bad.set(`call ${id} reads ${f}`, { kind: "response-field-removed", message: `${id}: response no longer has ${f}` });
  }
  if (side.exposure) for (const [key, ex] of Object.entries(calls.portHandles ?? {})) {
    const have = side.exposure?.[key];
    for (const kind of ["read", "command"]) for (const m of ex[kind] ?? []) {
      const where = have ? (have[kind].includes(m) ? kind : have[kind === "read" ? "command" : "read"].includes(m) ? "other" : null) : null;
      if (where === null) bad.set(`port ${key}.${m}`, { kind: "port-op-removed", message: `${key}.${m} (${kind}) is not served` });
      else if (where === "other") bad.set(`port ${key}.${m}`, { kind: "port-op-kind-changed", message: `${key}.${m} changed between read and command` });
    }
  }
  return bad;
}

/**
 * calls: { routeRules?: string[], expectations?: [{method, path, operationId?, sends?, reads?}], portHandles?: { key: { read: [], command: [] } } }
 * previous / current: { openapi, exposure? } of the provider at the previous and the current pin.
 * Returns { regressions, preexisting, fixed }: regressions = fine at the previous pin, broken at the current one (the compatibility finding).
 */
export function providerCallCompat(calls, previous, current) {
  const before = checkProvider(previous, calls); const after = checkProvider(current, calls);
  const row = ([id, v]) => ({ call: id, ...v });
  return {
    regressions: [...after].filter(([id]) => !before.has(id)).map(row),
    preexisting: [...after].filter(([id]) => before.has(id)).map(row),
    fixed: [...before].filter(([id]) => !after.has(id)).map(row),
  };
}

/** Builds the `calls` object from the committed marketplace files. `exposureSource` is the text of owner-port-catalogue.ts (only zone PROVIDER entries are calls). */
export function callsFromMarketplace({ routeMap, expectations = [], exposureSource = "" }) {
  const routeRules = (routeMap?.providerRules ?? []).map((r) => r.pattern);
  const portHandles = Object.fromEntries(Object.entries(parseHandleExposure(exposureSource)).filter(([, v]) => v.zone === "PROVIDER"));
  return { routeRules, expectations, portHandles };
}

const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
if (process.argv[1]?.endsWith("provider-call-compat.mjs") && arg("route-map")) {
  const read = (f) => (f ? readFileSync(f, "utf8") : "");
  const json = (f) => (f ? JSON.parse(read(f)) : undefined);
  const calls = callsFromMarketplace({ routeMap: json(arg("route-map")), expectations: json(arg("expect")) ?? [], exposureSource: read(arg("exposure-new") ?? arg("exposure")) });
  const side = (o, e) => ({ openapi: json(o), exposure: e ? parseHandleExposure(read(e)) : undefined });
  const r = providerCallCompat(calls, side(arg("openapi-old"), arg("exposure-old")), side(arg("openapi-new"), arg("exposure-new")));
  console.log(JSON.stringify({ evidence: "CODE-READ report-only; not a gate (Decision 12 Phase C)", counts: { regressions: r.regressions.length, preexisting: r.preexisting.length, fixed: r.fixed.length }, ...r }, null, 2));
}
