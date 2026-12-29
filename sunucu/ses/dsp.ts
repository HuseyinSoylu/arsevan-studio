/** Ses işlerinin ortak hesapları: desibel, yüzdelik, tayf ve ikinci derece süzgeç. Yan etkisi yoktur. */
export const dB = (oran: number) => 20 * Math.log10(Math.max(oran, 1e-7)), dBGuc = (guc: number) => 10 * Math.log10(Math.max(guc, 1e-14)), orandan = (db: number) => 10 ** (db / 20);
export const sinirla = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Sıralı olmayan dizide p (0-1) yüzdeliği; boş dizide NaN. */
export function yuzdelik(d: ArrayLike<number>, p: number): number { const s = Float64Array.from(d).sort(); return s.length ? s[sinirla(Math.round(p * (s.length - 1)), 0, s.length - 1)]! : NaN; }
export const ortalama = (d: readonly number[]) => (d.length ? d.reduce((t, x) => t + x, 0) / d.length : NaN);
/** Desibel dizisinin güç ortalaması. */
export const gucOrtalama = (l: readonly number[]) => dBGuc(ortalama(l.map((d) => 10 ** (d / 10))));

/** n (ikinin kuvveti) örneklik pencerenin güç tayfını verir: n/2 + 1 değer. */
export function tayfci(n: number): (x: Float32Array, bas: number, cikti: Float64Array) => void {
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2), hann = new Float64Array(n), ters = new Uint32Array(n), a = new Float64Array(n), b = new Float64Array(n), bit = Math.log2(n);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos((2 * Math.PI * i) / n); sin[i] = -Math.sin((2 * Math.PI * i) / n); }
  for (let i = 0; i < n; i++) { hann[i] = 1 - Math.cos((2 * Math.PI * i) / n); let t = 0; for (let k = 0; k < bit; k++) t |= ((i >> k) & 1) << (bit - 1 - k); ters[i] = t; }
  return (x, bas, cikti) => {
    for (let i = 0; i < n; i++) { a[ters[i]!] = (x[bas + i] ?? 0) * hann[i]!; b[i] = 0; }
    for (let boy = 2; boy <= n; boy *= 2) { const yari = boy / 2, adim = n / boy; for (let i = 0; i < n; i += boy) for (let k = 0; k < yari; k++) { const p = i + k, q = p + yari, c = cos[k * adim]!, s = sin[k * adim]!, u = a[q]! * c - b[q]! * s, v = a[q]! * s + b[q]! * c; a[q] = a[p]! - u; b[q] = b[p]! - v; a[p]! += u; b[p]! += v; } }
    for (let i = 0; i <= n / 2; i++) cikti[i] = (a[i]! * a[i]! + b[i]! * b[i]!) / (n * n);
  };
}

/** İkinci derece süzgecin katsayıları (RBJ): b0, b1, b2, a1, a2. */
export type Suzgec = [number, number, number, number, number];
export function suzgec(tur: 'alcak' | 'yuksek', hz: number, q: number, hiz: number): Suzgec {
  const w = (2 * Math.PI * Math.min(hz, hiz * 0.49)) / hiz, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, y = tur === 'alcak' ? (1 - c) / 2 : (1 + c) / 2; return [y / a0, (tur === 'alcak' ? 2 * y : -2 * y) / a0, y / a0, (-2 * c) / a0, (1 - al) / a0];
}
export function suz(x: Float32Array, ...asamalar: Suzgec[]): Float32Array {
  const y = Float32Array.from(x); for (const [b0, b1, b2, a1, a2] of asamalar) { let p = 0, r = 0; for (let i = 0; i < y.length; i++) { const g = y[i]!, c = b0 * g + p; p = b1 * g - a1 * c + r; r = b2 * g - a2 * c; y[i] = c; } } return y;
}
/** Art arda pencerelerin etkin (RMS) değeri. */
export function rmsler(x: Float32Array, boy: number): Float64Array { const n = Math.floor(x.length / boy), c = new Float64Array(n); for (let i = 0; i < n; i++) { let t = 0; for (let k = i * boy; k < (i + 1) * boy; k++) t += x[k]! * x[k]!; c[i] = Math.sqrt(t / boy); } return c; }
