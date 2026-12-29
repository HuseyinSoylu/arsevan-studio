/** Örnek projenin seslerini üretir: metnin ünlülerini söyleyen basit bir formant sesi. Gerçek konuşma değildir; ağız hareketini denemek içindir. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const HZ = 24_000, kok = join(import.meta.dirname, '../ornek');
const UNLU = { a: [760, 1250, 2550], e: [520, 1850, 2550], ı: [420, 1350, 2400], i: [300, 2200, 2900], o: [500, 900, 2450], ö: [430, 1500, 2350], u: [330, 800, 2300], ü: [300, 1700, 2250] };
let tohum = 7; const zar = () => { tohum = (Math.imul(tohum, 1664525) + 1013904223) | 0; return (tohum >>> 0) / 2 ** 32; };
class Suzgec { constructor() { this.y1 = this.y2 = 0; } adim(x, f, bant) { const r = Math.exp((-Math.PI * bant) / HZ), b = 2 * r * Math.cos((2 * Math.PI * f) / HZ), c = -r * r, y = (1 - b - c) * x + b * this.y1 + c * this.y2; this.y2 = this.y1; this.y1 = y; return y; } }

function soyle(metin, temel) {
  const cikti = [], s = [new Suzgec(), new Suzgec(), new Suzgec()], harfler = [...metin.toLocaleLowerCase('tr')], unluler = harfler.filter((h) => h in UNLU).length; let faz = 0, no = 0, f = [500, 1500, 2500];
  const yaz = (sure, ses, guc, hedef) => { const n = Math.round(sure * HZ); for (let i = 0; i < n; i++) {
    f = f.map((x, k) => x + (hedef[k] - x) * 0.0035); const perde = temel * (1.12 - 0.22 * (no / Math.max(1, unluler)) + 0.05 * Math.sin(no * 1.9)) * (1 + 0.008 * Math.sin(cikti.length / 700)); faz = (faz + perde / HZ) % 1;
    const kaynak = ses ? (faz < 0.6 ? Math.sin((faz / 0.6) * Math.PI) ** 2 : 0) - 0.3 + 0.03 * (zar() - 0.5) : zar() - 0.5, z = Math.min(1, i / (0.018 * HZ), (n - i) / (0.03 * HZ)) * guc; cikti.push((s[0].adim(kaynak, f[0], 90) + 0.7 * s[1].adim(kaynak, f[1], 120) + 0.4 * s[2].adim(kaynak, f[2], 180)) * z);
  } };
  for (const h of harfler) { if (h in UNLU) { no++; yaz(0.105 + 0.05 * zar(), true, 0.8 + 0.4 * zar(), UNLU[h]); } else if (/[.!?]/.test(h)) yaz(0.3, true, 0, f); else if (h === ',') yaz(0.17, true, 0, f); else if (h === ' ') yaz(0.025, true, 0, f); else if (/[sşzçfh]/.test(h)) yaz(0.05, false, 0.16, [2500, 4200, 6000]); else if (/[mnlrvyğj]/.test(h)) yaz(0.035, true, 0.3, [300, 1200, 2300]); else if (/\p{L}/u.test(h)) yaz(0.028, true, 0.02, f); }
  const tepe = cikti.reduce((a, x) => Math.max(a, Math.abs(x)), 0); return cikti.map((x) => (x / tepe) * 0.62);
}
function wav(o) { const b = Buffer.alloc(44 + o.length * 2); b.write('RIFF'); b.writeUInt32LE(36 + o.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(HZ, 24); b.writeUInt32LE(HZ * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(o.length * 2, 40); o.forEach((x, i) => b.writeInt16LE(Math.round(x * 32767), 44 + i * 2)); return b; }

const yol = join(kok, 'proje.json'), proje = JSON.parse(readFileSync(yol, 'utf8'));
proje.sahneler.forEach((s, i) => { const o = soyle(s.anlati, 178), ad = `ornek-${i + 1}.wav`; writeFileSync(join(kok, ad), wav(o)); s.ses = { dosya: ad, ad: 'Örnek ses', sureMs: Math.round((o.length / HZ) * 1000), metin: s.anlati }; console.log(ad, s.ses.sureMs, 'ms'); });
writeFileSync(yol, `${JSON.stringify(proje, null, 2)}\n`);
