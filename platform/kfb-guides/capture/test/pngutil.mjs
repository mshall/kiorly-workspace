import { deflateSync, crc32 } from "node:zlib";
/** Encode an RGBA buffer as PNG (test helper). extraChunks: [{type, data}] inserted before IDAT. */
export function encodePng(width, height, rgba, extraChunks = []) {
  const chunk = (type, data) => { const t = Buffer.from(type, "latin1"); const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])) >>> 0); return Buffer.concat([len, t, data, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) { raw[y * (width * 4 + 1)] = 0; rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4); }
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), ...extraChunks.map((c) => chunk(c.type, Buffer.from(c.data, "latin1"))), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
export function solid(width, height, [r, g, b]) { const d = Buffer.alloc(width * height * 4); for (let i = 0; i < width * height; i++) { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; } return d; }
export function patterned(width, height) { const d = solid(width, height, [240, 240, 240]); for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if ((x >> 3) % 2 === (y >> 3) % 2) { const o = (y * width + x) * 4; d[o] = (x * 7) & 255; d[o + 1] = (y * 5) & 255; d[o + 2] = 90; } return d; }
