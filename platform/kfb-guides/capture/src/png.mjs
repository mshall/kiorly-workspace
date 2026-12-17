// Minimal PNG tooling with no dependencies: decode (8-bit, non-interlaced, gray/RGB/RGBA/palette), chunk listing, blankness and diff metrics.
import { inflateSync } from "node:zlib";

export function chunks(buf) {
  if (buf.length < 8 || buf.readUInt32BE(0) !== 0x89504e47) throw new Error("not a PNG");
  const out = []; let p = 8;
  while (p + 8 <= buf.length) { const len = buf.readUInt32BE(p); const type = buf.toString("latin1", p + 4, p + 8); out.push({ type, start: p + 8, len }); p += 12 + len; if (type === "IEND") break; }
  return out;
}

export function decode(buf) {
  const cs = chunks(buf);
  const ihdr = cs.find((c) => c.type === "IHDR"); if (!ihdr) throw new Error("no IHDR");
  const width = buf.readUInt32BE(ihdr.start), height = buf.readUInt32BE(ihdr.start + 4), depth = buf[ihdr.start + 8], ctype = buf[ihdr.start + 9], interlace = buf[ihdr.start + 12];
  if (depth !== 8 || interlace !== 0) throw new Error(`unsupported PNG (depth ${depth}, interlace ${interlace})`);
  const ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ctype]; if (!ch) throw new Error("unsupported colour type");
  const plte = cs.find((c) => c.type === "PLTE");
  const raw = inflateSync(Buffer.concat(cs.filter((c) => c.type === "IDAT").map((c) => buf.subarray(c.start, c.start + c.len))));
  const stride = width * ch; const px = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)]; const row = y * stride; const src = y * (stride + 1) + 1;
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? px[row + x - ch] : 0, b = y > 0 ? px[row - stride + x] : 0, c = x >= ch && y > 0 ? px[row - stride + x - ch] : 0; const v = raw[src + x];
      let r;
      if (f === 0) r = v; else if (f === 1) r = v + a; else if (f === 2) r = v + b; else if (f === 3) r = v + ((a + b) >> 1);
      else { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      px[row + x] = r & 255;
    }
  }
  // normalise to RGBA
  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    let r, g, b, a = 255;
    if (ctype === 6) { r = px[i * 4]; g = px[i * 4 + 1]; b = px[i * 4 + 2]; a = px[i * 4 + 3]; }
    else if (ctype === 2) { r = px[i * 3]; g = px[i * 3 + 1]; b = px[i * 3 + 2]; }
    else if (ctype === 0) r = g = b = px[i];
    else if (ctype === 4) { r = g = b = px[i * 2]; a = px[i * 2 + 1]; }
    else { const k = px[i] * 3; r = buf[plte.start + k]; g = buf[plte.start + k + 1]; b = buf[plte.start + k + 2]; }
    rgba[i * 4] = r; rgba[i * 4 + 1] = g; rgba[i * 4 + 2] = b; rgba[i * 4 + 3] = a;
  }
  return { width, height, data: rgba };
}

/** Fraction of pixels in the region that differ from the region's most common colour, plus the count of distinct colours (capped). */
export function regionStats(img, [x, y, w, h] = [0, 0, img.width, img.height]) {
  const x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y)), x1 = Math.min(img.width, Math.ceil(x + w)), y1 = Math.min(img.height, Math.ceil(y + h));
  const counts = new Map(); let total = 0;
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const o = (j * img.width + i) * 4; const k = (img.data[o] << 16) | (img.data[o + 1] << 8) | img.data[o + 2]; counts.set(k, (counts.get(k) ?? 0) + 1); total++; }
  if (!total) return { total: 0, distinct: 0, dominantShare: 1 };
  let max = 0; for (const c of counts.values()) if (c > max) max = c;
  return { total, distinct: counts.size, dominantShare: max / total };
}

/** Share of pixels that differ by more than `tol` per channel. Images of different size count as fully different. */
export function diffRatio(a, b, tol = 8) {
  if (a.width !== b.width || a.height !== b.height) return 1;
  let d = 0; const n = a.width * a.height;
  for (let i = 0; i < n; i++) { const o = i * 4; if (Math.abs(a.data[o] - b.data[o]) > tol || Math.abs(a.data[o + 1] - b.data[o + 1]) > tol || Math.abs(a.data[o + 2] - b.data[o + 2]) > tol) d++; }
  return d / n;
}
