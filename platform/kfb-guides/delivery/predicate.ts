// Visibility / permission predicate language shared by the validator, the delivery filter and the capture harness. Pure, no dependencies.
// Grammar:  expr := or ; or := and ('||' and)* ; and := not ('&&' not)* ; not := '!' not | '(' expr ')' | atom | '*'
//           atom := ns ':' key ; ns in perm | ent | flag | plan | device | state | market | dep
// Role names are never valid inputs: authorization is decided from permission/entitlement keys, not from titles.

export const PREDICATE_NAMESPACES = ["perm", "ent", "flag", "plan", "device", "state", "market", "dep"] as const;
export type PredicateNamespace = (typeof PREDICATE_NAMESPACES)[number];

export type PredNode =
  | { t: "true" }
  | { t: "atom"; ns: PredicateNamespace; key: string }
  | { t: "not"; a: PredNode }
  | { t: "and"; a: PredNode; b: PredNode }
  | { t: "or"; a: PredNode; b: PredNode };

// Words that are role/title names, rejected as the whole key or as a leading segment (e.g. perm:role.admin, perm:doctor).
const ROLE_WORDS = new Set([
  "role", "roles", "admin", "administrator", "owner", "manager", "doctor", "physician", "nurse", "receptionist", "pharmacist", "technician",
  "dentist", "radiologist", "cashier", "accountant", "superadmin", "staff", "clerk",
]);

export class PredicateError extends Error {}

const ATOM_RE = /^([a-z]+):([a-z0-9][a-z0-9_.-]*)$/;

function tokenize(src: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i]!;
    if (/\s/.test(c)) { i++; continue; }
    if (c === "(" || c === ")" || c === "!" || c === "*") { out.push(c); i++; continue; }
    if (src.startsWith("&&", i) || src.startsWith("||", i)) { out.push(src.slice(i, i + 2)); i += 2; continue; }
    const m = /^[A-Za-z0-9_.:\-]+/.exec(src.slice(i));
    if (!m) throw new PredicateError(`unexpected character '${c}' at ${i}`);
    out.push(m[0]); i += m[0].length;
  }
  return out;
}

export function parsePredicate(src: string): PredNode {
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p];
  const next = () => toks[p++];
  function parseOr(): PredNode {
    let n = parseAnd();
    while (peek() === "||") { next(); n = { t: "or", a: n, b: parseAnd() }; }
    return n;
  }
  function parseAnd(): PredNode {
    let n = parseNot();
    while (peek() === "&&") { next(); n = { t: "and", a: n, b: parseNot() }; }
    return n;
  }
  function parseNot(): PredNode {
    const t = next();
    if (t === undefined) throw new PredicateError("unexpected end");
    if (t === "!") return { t: "not", a: parseNot() };
    if (t === "(") { const n = parseOr(); if (next() !== ")") throw new PredicateError("missing )"); return n; }
    if (t === "*") return { t: "true" };
    const m = ATOM_RE.exec(t);
    if (!m) throw new PredicateError(`bad atom '${t}'`);
    const ns = m[1] as PredicateNamespace;
    const key = m[2]!;
    if (!(PREDICATE_NAMESPACES as readonly string[]).includes(ns)) throw new PredicateError(`unknown namespace '${ns}' (role names and titles are not allowed)`);
    const lead = key.split(/[._-]/)[0]!;
    if (ROLE_WORDS.has(key) || ROLE_WORDS.has(lead)) throw new PredicateError(`'${t}' looks like a role name; use a permission, entitlement or flag key`);
    return { t: "atom", ns, key };
  }
  const n = parseOr();
  if (p !== toks.length) throw new PredicateError(`unexpected '${toks[p]}'`);
  return n;
}

export interface PredicateContext {
  has(ns: PredicateNamespace, key: string): boolean;
}

/** Fail closed: an unparsable predicate is false. */
export function evalPredicate(src: string | undefined, ctx: PredicateContext): boolean {
  if (src === undefined) return true;
  let n: PredNode;
  try { n = parsePredicate(src); } catch { return false; }
  const ev = (x: PredNode): boolean => {
    switch (x.t) {
      case "true": return true;
      case "atom": return ctx.has(x.ns, x.key);
      case "not": return !ev(x.a);
      case "and": return ev(x.a) && ev(x.b);
      case "or": return ev(x.a) || ev(x.b);
    }
  };
  return ev(n);
}

/** All atoms in an expression (for visibilitySignature and drift detection). */
export function atomsOf(src: string): string[] {
  const out = new Set<string>();
  const walk = (x: PredNode): void => {
    if (x.t === "atom") out.add(`${x.ns}:${x.key}`);
    else if (x.t === "not") walk(x.a);
    else if (x.t === "and" || x.t === "or") { walk(x.a); walk(x.b); }
  };
  walk(parsePredicate(src));
  return [...out].sort();
}

export function contextFromSet(atoms: Iterable<string>): PredicateContext {
  const s = new Set(atoms);
  return { has: (ns, key) => s.has(`${ns}:${key}`) };
}
