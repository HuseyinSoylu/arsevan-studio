/** Sesin yüksekliği (EBU R128). FFmpeg'in ebur128 süzgeciyle aynı hesaptır; ham kaydı ölçmek için ayrıca FFmpeg açılmaz. Saf hesaptır. */
import { dB, dBGuc, ortalama, suz, type Suzgec } from './dsp.ts';

/** lufs: ortalama yükseklik. tepe: en yüksek örnek (dBFS). lra: bölümler arasındaki yükseklik farkı (LU). */
export interface Yukseklik { lufs: number; tepe: number; lra: number }
/** Kulağın duyuşuna göre ağırlık veren iki süzgeç (ITU-R BS.1770, 48 kHz). */
const KULAK: Suzgec[] = [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]];
export function yukseklikOlc(x: Float32Array, hiz: number): Yukseklik {
  const y = suz(x, ...KULAK), adim = hiz / 10, n = Math.floor(y.length / adim), g = new Float64Array(n); for (let i = 0; i < n; i++) { let t = 0; for (let k = i * adim; k < (i + 1) * adim; k++) t += y[k]! * y[k]!; g[i] = t / adim; }
  /** 100 ms arayla, boy x 100 ms uzunluğundaki pencerelerden duyulanlar; sessiz pencere sayılmaz. */
  const pencere = (boy: number, esik: number) => { const l: number[] = []; let t = 0; for (let i = 0; i < n; i++) { t += g[i]! - (i >= boy ? g[i - boy]! : 0); if (i >= boy - 1 && dBGuc(t / boy) - 0.691 > -70) l.push(t / boy); } const alt = dBGuc(ortalama(l)) - esik; return l.filter((v) => dBGuc(v) > alt); };
  const l = pencere(4, 10), u = pencere(30, 20).map(dBGuc).sort((a, b) => a - b), sira = (p: number) => u[Math.max(0, Math.floor(p * u.length + 0.5) - 1)]!; let tepe = 0; for (const v of x) tepe = Math.max(tepe, Math.abs(v)); return { lufs: l.length ? dBGuc(ortalama(l)) - 0.691 : -Infinity, tepe: dB(tepe), lra: u.length ? sira(0.95) - sira(0.1) : 0 };
}
