/** Yalnız test için küçük PNG okuyucu ve yazıcı: 8 bit, RGB veya RGBA, geçmesiz. Programda kullanılmaz, orada resmi tarayıcı açar. */
import { readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync, inflateSync } from 'node:zlib';
import type { Resim } from '../src/cekim/set.ts';

export function pngOku(yol: string): Resim {
  const b = readFileSync(yol), parca: Buffer[] = []; let en = 0, boy = 0, kanal = 4;
  for (let i = 8; i < b.length;) { const n = b.readUInt32BE(i), tur = b.toString('latin1', i + 4, i + 8), v = b.subarray(i + 8, i + 8 + n); if (tur === 'IHDR') { en = v.readUInt32BE(0); boy = v.readUInt32BE(4); if (v[8] !== 8 || v[12] || (v[9] !== 2 && v[9] !== 6)) throw new Error(`desteklenmeyen PNG: ${yol}`); kanal = v[9] === 2 ? 3 : 4; } if (tur === 'IDAT') parca.push(v); i += n + 12; }
  const h = inflateSync(Buffer.concat(parca)), s = en * kanal, veri = new Uint8ClampedArray(en * boy * 4).fill(255); let once = new Uint8Array(s);
  for (let y = 0; y < boy; y++) {
    const o = y * (s + 1), f = h[o]!, sat = new Uint8Array(s);
    for (let x = 0; x < s; x++) { const a = x >= kanal ? sat[x - kanal]! : 0, u = once[x]!, c = x >= kanal ? once[x - kanal]! : 0; let t = 0; if (f === 1) t = a; else if (f === 2) t = u; else if (f === 3) t = (a + u) >> 1; else if (f === 4) { const p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c); t = pa <= pb && pa <= pc ? a : pb <= pc ? u : c; } sat[x] = h[o + 1 + x]! + t; }
    for (let x = 0; x < en; x++) for (let k = 0; k < kanal; k++) veri[(y * en + x) * 4 + k] = sat[x * kanal + k]!;
    once = sat;
  }
  return { en, boy, veri };
}
export function pngYaz(yol: string, r: Resim): void {
  const h = Buffer.alloc((r.en * 4 + 1) * r.boy), p = (t: string, v: Buffer) => { const b = Buffer.alloc(v.length + 12); b.writeUInt32BE(v.length, 0); b.write(t, 4, 'latin1'); v.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + v.length)), 8 + v.length); return b; };
  for (let y = 0; y < r.boy; y++) h.set(r.veri.subarray(y * r.en * 4, (y + 1) * r.en * 4), y * (r.en * 4 + 1) + 1);
  const b = Buffer.alloc(13); b.writeUInt32BE(r.en, 0); b.writeUInt32BE(r.boy, 4); b.set([8, 6, 0, 0, 0], 8);
  writeFileSync(yol, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), p('IHDR', b), p('IDAT', deflateSync(h, { level: 1 })), p('IEND', Buffer.alloc(0))]));
}
