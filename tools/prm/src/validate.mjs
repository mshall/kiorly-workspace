// PRM v1 checker. Pure functions plus a registry loader. No dependencies.
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

export const STATUSES = ["SCAFFOLD", "BUILD", "BETA", "GA"];
export const LANGS = ["ar", "en", "fr", "es"];
const OLD_BRAND = ["kio", "rex"].join(""); // naming gate, built so this file does not contain the retired word
// Id convention = what existing CI enforces: product keys are "kiorly-<slug>" (kiorly-contracts scripts/comms-defs.mjs:16 COMMS_PRODUCTS, flag catalogue `product`);
// flag keys use the slug in snake_case as prefix and only [a-z0-9_.<>] (kiorly-contracts test/flags-catalogue.test.ts:25); service ids are "kiorly.<slug>" (compose and Caddyfile, e.g. kiorly.dental).
const ID_RE = /^kiorly-[a-z][a-z0-9-]{1,30}$/;
const APP_ROLE_RE = /^[a-z][a-z0-9_]{1,30}_app$/;
// Exempt flag classes: same list as the CI action .github/actions/flags-default-enabled (security and readiness controls may default off).
export const EXEMPT_FLAG_CLASSES = ["Security", "Readiness", "CircuitBreaker", "KillSwitch", "Safety"];
// Optional `ports` (PRM v1.1, additive minor): which Pay handles the product's caller may use. Names must exist in the backend-components owner-port catalogue
// (SERVICE_HANDLE_EXPOSURE keys); the generator test there re-checks this list against the real catalogue so it cannot drift silently.
export const PAY_PORTS = ["payOrder", "payReads"];
const SECRET_KEY_RE = /(secret|password|passwd|token|api[-_]?key|private[-_]?key)/i;
const SECRET_VALUE_RE = /(AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*KEY|eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}|^[A-Za-z0-9+/]{40,}={0,2}$)/;
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function walk(v, path, fn) {
  fn(v, path);
  if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`, fn));
  else if (isObj(v)) for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`, fn);
}

/** Validate one manifest. `files` = Set of relative paths present in the product folder. Returns [{rule, path, message}]. */
export function validateManifest(prm, files = new Set()) {
  const errs = [];
  const err = (rule, path, message) => errs.push({ rule, path, message });
  if (!isObj(prm)) return [{ rule: "shape", path: "$", message: "manifest must be an object" }];
  if (prm.schema !== "prm/1") err("schema", "schema", 'must be "prm/1"');
  const id = prm.id;
  if (typeof id !== "string" || !ID_RE.test(id)) { err("id", "id", "must match /^kiorly-[a-z][a-z0-9-]{1,30}$/"); return errs; }
  const slug = id.slice("kiorly-".length);
  const idSnake = slug.replace(/-/g, "_");
  if (!STATUSES.includes(prm.status)) err("status", "status", `must be one of ${STATUSES.join(", ")}`);
  if (typeof prm.owner !== "string" || !prm.owner) err("owner", "owner", "required");

  const flags = prm.contracts?.flags;
  if (!Array.isArray(flags) || flags.length === 0) err("flags", "contracts.flags", "at least one flag required");
  else flags.forEach((f, i) => {
    const p = `contracts.flags[${i}]`;
    if (typeof f?.key !== "string" || !f.key.startsWith(`${idSnake}.`)) err("prefix", `${p}.key`, `must start with "${idSnake}."`);
    else if (!/^[a-z0-9_.]+$/.test(f.key)) err("flag-key", `${p}.key`, "only [a-z0-9_.] allowed (contracts flag catalogue rule)");
    for (const l of LANGS) if (typeof f?.labels?.[l] !== "string" || !f.labels[l]) err("labels", `${p}.labels.${l}`, "label required in ar, en, fr, es");
    if ("default" in (f ?? {})) err("flag-default", `${p}.default`, 'renamed: use "defaultEnabled" (founder policy: flags are enabled by default)');
    if (typeof f?.class !== "string" || !f.class) err("flag-class", `${p}.class`, "class required (Module, Commercial, Integration, AI, Launch-locked or an exempt class)");
    if (typeof f?.defaultEnabled !== "boolean") err("flag-default", `${p}.defaultEnabled`, "boolean required (true unless exempt)");
    else if (f.defaultEnabled === false) {
      const exempt = EXEMPT_FLAG_CLASSES.includes(f.class) || (f.launchLocked === true && typeof f.gate === "string" && f.gate.length > 0);
      if (!exempt) err("flag-default-off", `${p}.defaultEnabled`, `non-exempt flag defaults OFF; set true, or use class in [${EXEMPT_FLAG_CLASSES.join(", ")}], or launchLocked:true with a non-empty "gate"`);
    }
  });
  for (const [i, e] of (prm.contracts?.events ?? []).entries()) {
    const p = `contracts.events[${i}]`;
    const m = /^events\/([a-z0-9-]+)\.schema\.json$/.exec(e);
    if (!m) err("event-path", p, "must be events/<name>.schema.json");
    else {
      if (!m[1].startsWith(id)) err("prefix", p, `event name must start with "${id}"`);
      if (!files.has(e)) err("file-missing", p, `${e} not found in product folder`);
    }
  }
  const comms = prm.comms;
  if (comms) {
    if (typeof comms.productKey !== "string" || !comms.productKey.startsWith(id)) err("prefix", "comms.productKey", `must start with "${id}"`);
    for (const [i, t] of (comms.templates ?? []).entries()) if (!/^templates\/[\w.-]+\.json$/.test(t) || !files.has(t)) err("file-missing", `comms.templates[${i}]`, `${t} missing or not under templates/`);
  }
  if (prm.auth && (typeof prm.auth.audience !== "string" || !prm.auth.audience.startsWith(id))) err("prefix", "auth.audience", `must start with "${id}"`);

  const ports = prm.ports;
  if (ports !== undefined) {
    if (!isObj(ports)) err("ports", "ports", "must be an object");
    else {
      for (const k of Object.keys(ports)) if (!["pay", "messaging"].includes(k)) err("ports", `ports.${k}`, "unknown key (allowed: pay, messaging)");
      if (ports.pay !== undefined) {
        if (!Array.isArray(ports.pay) || ports.pay.length === 0) err("ports", "ports.pay", "must be a non-empty array of pay handle names");
        else {
          if (new Set(ports.pay).size !== ports.pay.length) err("ports", "ports.pay", "duplicate handle name");
          ports.pay.forEach((n, i) => { if (!PAY_PORTS.includes(n)) err("ports-pay", `ports.pay[${i}]`, `unknown pay handle "${n}" (allowed: ${PAY_PORTS.join(", ")})`); });
        }
      }
      if (ports.messaging !== undefined) {
        const declared = new Set(comms?.templates ?? []);
        if (!comms) err("ports-messaging", "ports.messaging", "requires a comms block");
        if (!Array.isArray(ports.messaging) || ports.messaging.length === 0) err("ports", "ports.messaging", "must be a non-empty array of comms template paths");
        else {
          if (new Set(ports.messaging).size !== ports.messaging.length) err("ports", "ports.messaging", "duplicate template");
          ports.messaging.forEach((t, i) => { if (comms && !declared.has(t)) err("ports-messaging", `ports.messaging[${i}]`, `${t} must also be listed in comms.templates`); });
        }
      }
    }
  }

  const d = prm.deploy;
  if (!isObj(d)) err("deploy", "deploy", "required");
  else {
    if (d.serviceId !== `kiorly.${slug}`) err("serviceId", "deploy.serviceId", `must be "kiorly.${slug}"`);
    if (!Number.isInteger(d.port) || d.port < 1024 || d.port > 65535) err("port", "deploy.port", "integer 1024..65535");
    if (typeof d.healthPath !== "string" || !d.healthPath.startsWith("/")) err("health", "deploy.healthPath", 'must start with "/"');
    if (!isObj(d.route) || typeof d.route.host !== "string" || !d.route.host) err("route", "deploy.route.host", "required");
    // Optional `deploy.stateless` (PRM v1.2, additive minor): a product that keeps no database of its own sets `stateless: true`, and `deploy.db` becomes optional
    // (still fully checked when present). Absent or false = unchanged: `deploy.db` is required.
    if (d.stateless !== undefined && typeof d.stateless !== "boolean") err("stateless", "deploy.stateless", "must be a boolean");
    const stateless = d.stateless === true;
    if (!(stateless && d.db === undefined) && (!isObj(d.db) || d.db.name !== idSnake || typeof d.db.appRole !== "string" || !APP_ROLE_RE.test(d.db.appRole))) err("db", "deploy.db", `name must be "${idSnake}" and appRole like "<abbr>_app"${stateless ? "" : '; required unless deploy.stateless is true'}`);
    if (typeof d.memLimit !== "string" || !/^\d+[mg]$/.test(d.memLimit)) err("memLimit", "deploy.memLimit", 'like "256m"');
    if (!Array.isArray(d.images) || d.images.length === 0) err("images", "deploy.images", "at least one image");
    if (!isObj(d.rollback) || !d.rollback.previousTagsFrom) err("rollback", "deploy.rollback.previousTagsFrom", "required");
  }
  const obs = prm.observability;
  if (obs !== undefined) {
    if (!isObj(obs)) err("observability", "observability", "must be an object");
    else for (const k of ["alerts", "slos"]) {
      if (obs[k] === undefined) continue;
      if (typeof obs[k] !== "string" || !/^ops\/[\w.-]+\.ya?ml$/.test(obs[k]) || !files.has(obs[k])) err("file-missing", `observability.${k}`, `${obs[k]} missing or not an ops/*.yml file in the product folder`);
    }
  }
  const gates = prm.launch?.gates;
  if (!Array.isArray(gates) || gates.length === 0) err("launch", "launch.gates", "at least one gate required");
  const consumers = prm.consumers ?? {};
  if (!isObj(consumers)) err("consumers", "consumers", "must be an object");
  else if (Object.keys(consumers).length && !["BETA", "GA"].includes(prm.status)) err("status-gating", "consumers", "consumers.* only allowed at status BETA or GA (absent means off)");

  walk(prm, "$", (v, path) => {
    if (typeof v === "string") {
      if (v.toLowerCase().includes(OLD_BRAND)) err("naming", path, "contains the retired brand word");
      if (!v.startsWith("ref:") && SECRET_VALUE_RE.test(v)) err("secret", path, "secret-shaped value (use a ref: reference)");
    }
    if (isObj(v)) for (const [k, x] of Object.entries(v)) if (SECRET_KEY_RE.test(k) && typeof x === "string" && !x.startsWith("ref:")) err("secret", `${path}.${k}`, "secret-named key must hold a ref: reference");
  });
  return errs;
}

function listFiles(dir, base = dir, out = new Set()) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) listFiles(p, base, out);
    else out.add(p.slice(base.length + 1).split("\\").join("/"));
  }
  return out;
}

/** Load registry/products/<id>/prm.json for every product. Returns [{id, dir, prm, files, loadError}] */
export function loadRegistry(registryDir) {
  const root = join(registryDir, "products");
  if (!existsSync(root)) return [];
  return readdirSync(root).filter((n) => statSync(join(root, n)).isDirectory()).sort().map((id) => {
    const dir = join(root, id);
    const f = join(dir, "prm.json");
    const files = listFiles(dir);
    if (!existsSync(f)) return { id, dir, files, loadError: "prm.json missing" };
    try { return { id, dir, files, prm: JSON.parse(readFileSync(f, "utf8")) }; }
    catch (e) { return { id, dir, files, loadError: `invalid JSON: ${e.message}` }; }
  });
}

/** Per-product rules plus registry-wide uniqueness. */
export function validateRegistry(products) {
  const errs = [];
  const seen = new Map();
  const claim = (kind, value, id) => {
    if (value === undefined || value === null) return;
    const k = `${kind}:${value}`;
    if (seen.has(k) && seen.get(k) !== id) errs.push({ product: id, rule: "unique", path: kind, message: `"${value}" is claimed by both ${seen.get(k)} and ${id}; the product added in this change must pick another value` });
    else seen.set(k, id);
  };
  for (const p of products) {
    if (p.loadError) { errs.push({ product: p.id, rule: "load", path: "prm.json", message: p.loadError }); continue; }
    if (p.prm?.id !== p.id) errs.push({ product: p.id, rule: "id", path: "id", message: `folder "${p.id}" must equal manifest id "${p.prm?.id}"` });
    for (const e of validateManifest(p.prm, p.files)) errs.push({ product: p.id, ...e });
    const m = p.prm;
    claim("id", m.id, p.id); claim("serviceId", m.deploy?.serviceId, p.id); claim("port", m.deploy?.port, p.id);
    claim("db.name", m.deploy?.db?.name, p.id); claim("db.appRole", m.deploy?.db?.appRole, p.id); claim("route.host", m.deploy?.route?.host, p.id);
    claim("comms.productKey", m.comms?.productKey, p.id); claim("auth.audience", m.auth?.audience, p.id);
    for (const f of m.contracts?.flags ?? []) claim("flag", f.key, p.id);
    for (const e of m.contracts?.events ?? []) claim("event", e, p.id);
  }
  return errs;
}

/**
 * Additive-only gate. `lines` = `git diff --name-status --no-renames` lines (status TAB path).
 * Only added files under registry/products/<one id>/ are allowed (registry root given as `prefix`).
 */
export function checkAdditiveOnly(lines, prefix = "registry/products/") {
  const errs = [];
  const ids = new Set();
  for (const raw of lines.map((l) => l.trim()).filter(Boolean)) {
    const [status, path] = raw.split(/\s+/);
    if (!path) { errs.push({ rule: "additive-only", path: raw, message: "unparseable diff line" }); continue; }
    if (status !== "A") { errs.push({ rule: "additive-only", path, message: `status ${status}: only added files are allowed` }); continue; }
    if (!path.startsWith(prefix)) { errs.push({ rule: "additive-only", path, message: `outside ${prefix}` }); continue; }
    const id = path.slice(prefix.length).split("/")[0];
    if (!path.slice(prefix.length).includes("/")) errs.push({ rule: "additive-only", path, message: "file must be inside a product folder" });
    else ids.add(id);
  }
  if (ids.size > 1) errs.push({ rule: "additive-only", path: [...ids].join(","), message: "one new product per PR" });
  return errs;
}

/** Ids of products that have at least one added file in the diff lines (same parsing as checkAdditiveOnly). */
export function addedProductIds(lines, prefix = "registry/products/") {
  const ids = new Set();
  for (const raw of lines.map((l) => l.trim()).filter(Boolean)) {
    const [status, path] = raw.split(/\s+/);
    if (status === "A" && path?.startsWith(prefix) && path.slice(prefix.length).includes("/")) ids.add(path.slice(prefix.length).split("/")[0]);
  }
  return [...ids];
}

/** A PR may only create a product folder that does not exist at the base. `existsAtBase(id)` is injected (git in the CLI). */
export function checkNewProducts(ids, existsAtBase) {
  return ids.filter((id) => existsAtBase(id)).map((id) => ({ rule: "additive-only", product: id, path: id, message: "product folder already exists at the base; adding a file to an existing product is not additive (open a new product or change it through its owner)" }));
}
