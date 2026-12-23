// Minimal JS/TS tokenizer plus import extraction. Zero dependencies. Not a full parser: anything it cannot scan
// throws ScanError and the caller records the file as `unresolved` (never silently dropped).
export class ScanError extends Error {}
const REGEX_AFTER_KW = new Set(["return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw", "case", "do", "else", "yield", "await"]);
const IDENT_START = /[A-Za-z_$\u0080-\uffff]/;
const IDENT_PART = /[\w$\u0080-\uffff]/;

/** jsx=true enables recovery for JSX text (stray apostrophes, closing tags like </div>). */
export function tokenize(src, { jsx = false } = {}) {
  const toks = []; const n = src.length; let i = 0;
  if (src.startsWith("#!")) while (i < n && src[i] !== "\n") i++;
  const push = (t, v, extra) => toks.push({ t, v, ...extra });
  const fail = (msg, at) => { throw new ScanError(`${msg} (line ${src.slice(0, at).split("\n").length})`); };
  function regexAllowed(prev) {
    if (!prev) return true;
    if (jsx && prev.t === "p" && prev.v === "<") return false; // JSX closing tag </div>
    if (prev.t === "p" && prev.v === "!") { const b = toks[toks.length - 2]; return !(b && (b.t === "id" || b.t === "n" || b.t === "s" || (b.t === "p" && (b.v === ")" || b.v === "]")))); } // x! / y is a non-null assertion
    if (prev.t === "p") return !(prev.v === ")" || prev.v === "]" || prev.v === "}");
    if (prev.t === "id") return REGEX_AFTER_KW.has(prev.v);
    return false;
  }
  function scanString(q) {
    let j = i + 1;
    while (j < n) {
      const ch = src[j];
      if (ch === "\\") { j += 2; continue; }
      if (ch === q) { push("s", src.slice(i + 1, j)); i = j + 1; return; }
      if (ch === "\n") break;
      j++;
    }
    if (jsx) { push("p", q); i++; return; }
    fail("unterminated string", i);
  }
  function scanRegex() {
    let j = i + 1; let inClass = false;
    while (j < n) {
      const ch = src[j];
      if (ch === "\\") { j += 2; continue; }
      if (ch === "\n") break;
      if (ch === "[") inClass = true; else if (ch === "]") inClass = false;
      else if (ch === "/" && !inClass) { j++; while (j < n && IDENT_PART.test(src[j])) j++; push("re", ""); i = j; return; }
      j++;
    }
    if (jsx) { push("p", "/"); i++; return; }
    fail("unterminated regex", i);
  }
  function scanTemplate() {
    const tok = { t: "tpl", v: "", subst: false }; toks.push(tok);
    const start = i + 1; i++;
    for (;;) {
      if (i >= n) fail("unterminated template", start - 1);
      const ch = src[i];
      if (ch === "\\") { i += 2; continue; }
      if (ch === "`") { if (!tok.subst) tok.v = src.slice(start, i); i++; return; }
      if (ch === "$" && src[i + 1] === "{") { tok.subst = true; i += 2; lex(true); continue; }
      i++;
    }
  }
  function lex(stopAtBrace) {
    let depth = 0;
    while (i < n) {
      const c = src[i];
      if (/\s/.test(c) || c === "\ufeff") { i++; continue; }
      if (c === "/") {
        const d = src[i + 1];
        if (d === "/") { while (i < n && src[i] !== "\n") i++; continue; }
        if (d === "*") { const e = src.indexOf("*/", i + 2); if (e < 0) fail("unterminated comment", i); i = e + 2; continue; }
        if (regexAllowed(toks[toks.length - 1])) { scanRegex(); continue; }
        push("p", "/"); i++; continue;
      }
      if (c === '"' || c === "'") { scanString(c); continue; }
      if (c === "`") { scanTemplate(); continue; }
      if (IDENT_START.test(c)) { let j = i + 1; while (j < n && IDENT_PART.test(src[j])) j++; push("id", src.slice(i, j)); i = j; continue; }
      if (c >= "0" && c <= "9") { let j = i + 1; while (j < n && /[0-9a-zA-Z_.]/.test(src[j])) j++; push("n", src.slice(i, j)); i = j; continue; }
      if (c === "{") depth++;
      else if (c === "}") { if (depth === 0 && stopAtBrace) { i++; return; } depth--; }
      push("p", c); i++;
    }
    if (stopAtBrace) fail("unterminated template substitution", i);
  }
  lex(false);
  return toks;
}

const isP = (t, v) => t && t.t === "p" && t.v === v;
const isId = (t, v) => t && t.t === "id" && t.v === v;
const literal = (t) => (t && (t.t === "s" || (t.t === "tpl" && !t.subst)) ? t.v : null);

/**
 * Returns { specs: [{spec, kind}], opaque: [{kind}] }. Type-only imports/exports are ignored.
 * kind: import | reexport | dynamic | require. opaque: dynamic-non-literal | require-non-literal | import-unparsed.
 */
export function extractImports(toks) {
  const specs = []; const opaque = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.t !== "id") continue;
    const prev = toks[i - 1];
    if (t.v === "import" && !isP(prev, ".")) {
      const nx = toks[i + 1];
      if (isP(nx, "(")) {
        const lit = literal(toks[i + 2]);
        if (lit !== null) specs.push({ spec: lit, kind: "dynamic" }); else opaque.push({ kind: "dynamic-non-literal" });
      } else if (isP(nx, ".")) continue; // import.meta
      else if (nx && nx.t === "s") specs.push({ spec: nx.v, kind: "import" });
      else {
        let j = i + 1; let found = -1;
        for (; j < toks.length && j - i < 5000; j++) {
          if (isP(toks[j], ";") || isP(toks[j], "=")) break;
          if (isId(toks[j], "from") && toks[j + 1] && toks[j + 1].t === "s") { found = j; break; }
        }
        if (found < 0) { if (!isP(toks[j], "=")) opaque.push({ kind: "import-unparsed" }); continue; } // `import x = require()` is picked up by require
        const clause = toks.slice(i + 1, found);
        let typeOnly = isId(clause[0], "type") && clause.length >= 2 && !isP(clause[1], ",") && !isId(clause[1], "from");
        if (!typeOnly && isP(clause[0], "{")) {
          const entries = []; let cur = [];
          for (const c of clause.slice(1)) { if (isP(c, "}")) break; if (isP(c, ",")) { entries.push(cur); cur = []; } else cur.push(c); }
          if (cur.length) entries.push(cur);
          typeOnly = entries.length > 0 && entries.every((e) => isId(e[0], "type") && e.length >= 2 && !isId(e[1], "as"));
        }
        if (!typeOnly) specs.push({ spec: toks[found + 1].v, kind: "import" });
      }
    } else if (t.v === "export") {
      const nx = toks[i + 1];
      if (isP(nx, "*")) {
        let k = i + 2; if (isId(toks[k], "as")) k += 2;
        if (isId(toks[k], "from") && toks[k + 1] && toks[k + 1].t === "s") specs.push({ spec: toks[k + 1].v, kind: "reexport" });
      } else if (isP(nx, "{")) {
        let k = i + 2; let d = 1;
        while (k < toks.length && d > 0) { if (isP(toks[k], "{")) d++; else if (isP(toks[k], "}")) d--; k++; }
        if (isId(toks[k], "from") && toks[k + 1] && toks[k + 1].t === "s") specs.push({ spec: toks[k + 1].v, kind: "reexport" });
      }
    } else if (t.v === "require" && !isP(prev, ".") && isP(toks[i + 1], "(")) {
      const lit = literal(toks[i + 2]);
      if (lit !== null) specs.push({ spec: lit, kind: "require" }); else opaque.push({ kind: "require-non-literal" });
    }
  }
  return { specs, opaque };
}
