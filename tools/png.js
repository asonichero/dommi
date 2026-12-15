// Dommi: copied from Subbi (github.com/asonichero/subbi, tools/png.js) unchanged. Only this line is new.
// Subbi: a small PNG writer (RGBA, no filtering), for the icons (tools/icons.js) and for looking at the art headless (tools/sheet.js).
//   Png.encode(rgba, w, h) → Buffer · Png.scale(rgba, w, h, k) → { data, w, h } (nearest neighbour) · Png.blit(dst, dw, src, sw, sh, x, y)
const zlib = require('zlib');
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = buf => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
}
function encode(rgba, w, h) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
function scale(rgba, w, h, k) {
  const W = w * k, H = h * k, out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((Math.floor(y / k) * w) + Math.floor(x / k)) * 4, d = (y * W + x) * 4; out[d] = rgba[s]; out[d + 1] = rgba[s + 1]; out[d + 2] = rgba[s + 2]; out[d + 3] = rgba[s + 3]; }
  return { data: out, w: W, h: H };
}
// (src over dst, at x, y, alpha as on or off)
function blit(dst, dw, src, sw, sh, x, y) {
  const dh = dst.length / 4 / dw;
  for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) {
    const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= dw || Y >= dh) continue;
    const s = (j * sw + i) * 4, d = (Y * dw + X) * 4; if (src[s + 3] < 128) continue;
    dst[d] = src[s]; dst[d + 1] = src[s + 1]; dst[d + 2] = src[s + 2]; dst[d + 3] = 255;
  }
}
module.exports = { encode, scale, blit };
