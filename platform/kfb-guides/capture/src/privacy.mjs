// Privacy scan for guide frames. Two layers: (1) everything the browser/app exposes as text at capture time (visible text, attributes, title, URL, alt text, captions, manifest strings)
// and (2) the PNG file itself (chunk allow-list, metadata strings). Pixel-level OCR is NOT performed here (UNVERIFIED): a product that renders sensitive text into a canvas or image
// must tag it with data-kfb-qr / data-kfb-sensitive so the DOM layer sees it, or add an OCR hook (see README).
import { chunks } from "./png.mjs";

const OK_TLDS = new Set(["invalid", "example", "test", "localhost"]);
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost|.*\.test)$/i;
const PRIVATE_IP = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|127\.)/;

const SECRETS = [
  ["jwt", /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}\b/],
  ["aws-key", /\bAKIA[0-9A-Z]{16}\b/],
  ["stripe-key", /\b(sk|rk|pk)_(live|test)_[A-Za-z0-9]{10,}\b/],
  ["private-key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["bearer", /\bBearer\s+[A-Za-z0-9._~+/-]{20,}/],
  ["github-token", /\bgh[pousr]_[A-Za-z0-9]{20,}\b/],
  ["slack-token", /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ["assignment", /\b(password|passwd|secret|api[_-]?key|access[_-]?token|client[_-]?secret)\s*[:=]\s*["']?[^\s"']{6,}/i],
];
const luhn = (d) => { let s = 0, alt = false; for (let i = d.length - 1; i >= 0; i--) { let n = +d[i]; if (alt) { n *= 2; if (n > 9) n -= 9; } s += n; alt = !alt; } return s % 10 === 0; };

/** @returns {{kind:string, sample:string}[]} findings; sample is truncated and masked so reports do not repeat the secret. */
export function scanText(text, { allowedHosts = [], allowText = [] } = {}) {
  const f = []; const add = (kind, s) => f.push({ kind, sample: s.length > 40 ? s.slice(0, 18) + "..." : s.replace(/[A-Za-z0-9]/g, (c, i) => (i > 3 ? "*" : c)) });
  let t = text;
  for (const re of allowText) t = t.replace(new RegExp(re, "gu"), " ");
  for (const [kind, re] of SECRETS) { const m = re.exec(t); if (m) add(`secret:${kind}`, m[0]); }
  for (const m of t.matchAll(/[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/g)) { const tld = m[1].split(".").pop().toLowerCase(); if (!OK_TLDS.has(tld)) add("email", m[0]); }
  const noDates = t.replace(/\b\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?(\.\d+)?Z?)?\b/g, " ").replace(/\b\d{1,2}[:.]\d{2}\b/g, " ").replace(/\b\d{1,2}[/.]\d{1,2}[/.]\d{2,4}\b/g, " ");
  for (const m of noDates.matchAll(/\+?\d[\d\s().-]{7,}\d/g)) {
    const digits = m[0].replace(/\D/g, "");
    if (digits.length < 9) continue;
    if (/^\s*\+999\b/.test(m[0]) || /555[\s.-]?01\d\d/.test(m[0])) continue; // reserved fictional ranges
    if (digits.length >= 13 && digits.length <= 19 && luhn(digits)) { add("card-number", m[0]); continue; }
    if (/^[23]\d{13}$/.test(digits)) { add("national-id", m[0]); continue; }
    add("phone-or-number", m[0]);
  }
  for (const m of t.matchAll(/\b\d{3}-\d{2}-\d{4}\b/g)) add("ssn", m[0]);
  for (const m of t.matchAll(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g)) if (/\d/.test(m[0].slice(4))) add("iban", m[0]);
  for (const m of t.matchAll(/https?:\/\/([^\s/"'<>:)]+)(?::\d+)?[^\s"'<>]*/gi)) {
    const host = m[1].toLowerCase();
    if (LOCAL_HOST.test(host) || allowedHosts.includes(host)) continue;
    add(PRIVATE_IP.test(host) || /\.(internal|corp|lan|local|intranet)$/.test(host) ? "private-url" : "external-url", m[0]);
  }
  for (const m of t.matchAll(/(\/Users\/[A-Za-z0-9._-]+|\/home\/[A-Za-z0-9._-]+|[A-Za-z]:\\Users\\[A-Za-z0-9._-]+)/g)) add("local-path", m[0]);
  return f;
}

const PNG_ALLOWED = new Set(["IHDR", "PLTE", "IDAT", "IEND", "sRGB", "gAMA", "pHYs", "cHRM", "tRNS", "sBIT"]);
/** Image file scan: metadata chunks are rejected (text, exif, time, profile) and any text-like content in a non-IDAT chunk is scanned. */
export function scanPng(buf, opts = {}) {
  const f = [];
  for (const c of chunks(buf)) {
    if (!PNG_ALLOWED.has(c.type)) f.push({ kind: `png-chunk:${c.type}`, sample: c.type });
    if (c.type !== "IDAT" && c.len > 0) for (const x of scanText(buf.toString("latin1", c.start, c.start + c.len), opts)) f.push({ kind: `png-meta:${x.kind}`, sample: x.sample });
  }
  return f;
}

/** Selectors for things that must not appear in a guide frame. */
export const SENSITIVE_SELECTORS = ["canvas[data-qr]", "[data-kfb-qr]", "[data-kfb-sensitive]", "img[alt*='QR' i]", "svg[aria-label*='QR' i]", "[data-qr]"];

/** Scan a snapshot taken in the page: {url, title, texts[], attrs[], sensitiveCount}. */
export function scanSnapshot(snap, opts = {}) {
  const f = [];
  for (const [src, text] of [["url", snap.url], ["title", snap.title], ["text", snap.texts.join("\n")], ["attr", snap.attrs.join("\n")]]) for (const x of scanText(text, opts)) f.push({ ...x, source: src });
  if (snap.sensitiveCount > 0) f.push({ kind: "qr-or-sensitive-element", sample: `${snap.sensitiveCount} element(s)`, source: "dom" });
  return f;
}
