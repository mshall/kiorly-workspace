// Minimal JSON Schema (2020-12 subset) validator with no dependencies. Supports: type, enum, const, required, properties, additionalProperties(false|schema),
// items, minItems/maxItems, uniqueItems, minLength/maxLength, pattern, minimum/maximum, oneOf, $ref (file#/pointer), and custom x-kfb-* hooks.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const SCHEMA_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..", "schema");
const cache = new Map();
export function loadSchema(file) {
  const p = resolve(SCHEMA_DIR, file);
  if (!cache.has(p)) cache.set(p, JSON.parse(readFileSync(p, "utf8")));
  return cache.get(p);
}

const typeOf = (v) => (v === null ? "null" : Array.isArray(v) ? "array" : Number.isInteger(v) ? "integer" : typeof v);
const isType = (v, t) => (t === "number" ? typeof v === "number" : t === "integer" ? Number.isInteger(v) : typeOf(v) === t);

function resolveRef(ref, baseFile) {
  const [file, pointer = ""] = ref.split("#");
  const f = file || baseFile;
  let node = loadSchema(f);
  for (const part of pointer.split("/").filter(Boolean)) node = node[part];
  if (node === undefined) throw new Error(`unresolved $ref ${ref}`);
  return { node, file: f };
}

/** hooks: { "x-kfb-predicate": (value, path) => string|null, ... } return an error message or null. */
export function validate(value, schemaFile, hooks = {}) {
  const errors = [];
  const root = loadSchema(schemaFile);
  walk(value, root, schemaFile, "$", errors, hooks);
  return errors;
}

function walk(v, s, file, path, errors, hooks) {
  if (s.$ref) { const r = resolveRef(s.$ref, file); walk(v, { ...r.node, ...Object.fromEntries(Object.entries(s).filter(([k]) => k !== "$ref")) }, r.file, path, errors, hooks); return; }
  const err = (code, msg) => errors.push({ path, code, message: msg });
  if (s.const !== undefined && v !== s.const) return err("const", `must equal ${JSON.stringify(s.const)}`);
  if (s.enum && !s.enum.includes(v)) return err("enum", `must be one of ${s.enum.join(", ")}`);
  if (s.type) { const ts = Array.isArray(s.type) ? s.type : [s.type]; if (!ts.some((t) => isType(v, t))) return err("type", `must be ${ts.join("|")}, got ${typeOf(v)}`); }
  if (s.oneOf) {
    const ok = s.oneOf.filter((sub) => { const e = []; walk(v, sub, file, path, e, hooks); return e.length === 0; });
    if (ok.length !== 1) return err("oneOf", `must match exactly one alternative (matched ${ok.length})`);
  }
  if (typeof v === "string") {
    if (s.minLength !== undefined && v.length < s.minLength) err("minLength", `shorter than ${s.minLength}`);
    if (s.maxLength !== undefined && v.length > s.maxLength) err("maxLength", `longer than ${s.maxLength}`);
    if (s.pattern && !new RegExp(s.pattern, "u").test(v)) err("pattern", `does not match ${s.pattern}`);
  }
  if (typeof v === "number") {
    if (s.minimum !== undefined && v < s.minimum) err("minimum", `below ${s.minimum}`);
    if (s.maximum !== undefined && v > s.maximum) err("maximum", `above ${s.maximum}`);
  }
  if (Array.isArray(v)) {
    if (s.minItems !== undefined && v.length < s.minItems) err("minItems", `needs at least ${s.minItems} items`);
    if (s.maxItems !== undefined && v.length > s.maxItems) err("maxItems", `at most ${s.maxItems} items`);
    if (s.uniqueItems && new Set(v.map((x) => JSON.stringify(x))).size !== v.length) err("uniqueItems", "items must be unique");
    if (s.items) v.forEach((x, i) => walk(x, s.items, file, `${path}[${i}]`, errors, hooks));
  } else if (v && typeof v === "object") {
    for (const k of s.required ?? []) if (!(k in v)) errors.push({ path: `${path}.${k}`, code: "required", message: "is required" });
    const props = s.properties ?? {};
    for (const [k, x] of Object.entries(v)) {
      if (props[k]) walk(x, props[k], file, `${path}.${k}`, errors, hooks);
      else if (s.additionalProperties === false) errors.push({ path: `${path}.${k}`, code: "additionalProperties", message: "unknown property" });
      else if (s.additionalProperties && typeof s.additionalProperties === "object") walk(x, s.additionalProperties, file, `${path}.${k}`, errors, hooks);
    }
  }
  for (const [k, fn] of Object.entries(hooks)) if (s[k]) { const m = fn(v, path); if (m) errors.push({ path, code: k, message: m }); }
}
