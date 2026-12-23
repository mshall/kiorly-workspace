// Minimal JSON Schema subset validator (type, enum, required, properties, additionalProperties, items, minItems,
// minLength, minimum, pattern, $ref to #/$defs). Enough to drive artifact-manifest.schema.json without dependencies.
export function validateSchema(schema, value) {
  const errs = [];
  const root = schema;
  const resolve = (s) => {
    if (s.$ref) { const name = s.$ref.replace("#/$defs/", ""); return root.$defs[name]; }
    return s;
  };
  const kind = (v) => (v === null ? "null" : Array.isArray(v) ? "array" : Number.isInteger(v) ? "integer" : typeof v);
  const walk = (s0, v, path) => {
    const s = resolve(s0);
    const k = kind(v);
    if (s.enum && !s.enum.includes(v)) return errs.push({ path, message: `must be one of ${JSON.stringify(s.enum)}` });
    if (s.type) {
      const ok = s.type === k || (s.type === "number" && k === "integer");
      if (!ok) return errs.push({ path, message: `must be ${s.type}, got ${k}` });
    }
    if (k === "string") {
      if (s.minLength !== undefined && v.length < s.minLength) errs.push({ path, message: "too short" });
      if (s.pattern && !new RegExp(s.pattern).test(v)) errs.push({ path, message: `does not match ${s.pattern}` });
    }
    if (k === "integer" && s.minimum !== undefined && v < s.minimum) errs.push({ path, message: `below ${s.minimum}` });
    if (k === "array") {
      if (s.minItems !== undefined && v.length < s.minItems) errs.push({ path, message: `needs at least ${s.minItems} item(s)` });
      if (s.items) v.forEach((x, i) => walk(s.items, x, `${path}[${i}]`));
    }
    if (k === "object") {
      for (const r of s.required ?? []) if (!(r in v)) errs.push({ path: `${path}.${r}`, message: "required" });
      for (const [key, x] of Object.entries(v)) {
        if (s.properties?.[key]) walk(s.properties[key], x, `${path}.${key}`);
        else if (s.additionalProperties === false) errs.push({ path: `${path}.${key}`, message: "unknown property" });
      }
    }
  };
  walk(schema, value, "$");
  return errs;
}
