/** Kaydın ölçümü: konuşma, ara gürültüsü, uğultu, tını, S sesleri ve mikrofona çarpan hava. Tek kanallı 48 kHz sesle çalışır, sesi değiştirmez. */
import { dB, dBGuc, gucOrtalama, ortalama, rmsler, suz, suzgec, tayfci, yuzdelik } from './dsp.ts';

/** Bir metreden kaydedilmiş ortalama konuşmanın üçte bir oktav tayfı (dB, göreli). Kaynak: Byrne vd. 1994, kadın ve erkek ortalaması, yaklaşık değer. Hedef değildir, sapmanın yönünü gösteren cetveldir. */
const KONUSMA: readonly (readonly [number, number])[] = [[100, 54.4], [125, 57.7], [160, 56.8], [200, 60.2], [250, 60.3], [315, 59], [400, 62.1], [500, 62.1], [630, 60.5], [800, 56.8], [1000, 53.7], [1250, 53], [1600, 52], [2000, 48.7], [2500, 48.1], [3150, 46.8], [4000, 45.6], [5000, 44.5], [6300, 44.3], [8000, 43.7], [10000, 43.4], [12500, 41.3]];
const BANTLAR = { kalin: [100, 160], boguk: [200, 400], varlik: [2500, 5000], hava: [6300, 12500] } as const;
const N = 4096, UZUN = 16384;

export interface Cozumleme {
  /** konuşma olan bölümlerin oranı (0-1) */ konusmaOrani: number; /** konuşmanın ortalama düzeyi (dBFS, RMS) */ konusma: number; /** konuşma ile ara arasındaki fark (dB); ara yoksa null */ araFarki: number | null;
  /** şebeke uğultusunun çevresinden farkı (dB); ara kısaysa null */ ugultu: { hz: 50 | 60; belirginlik: number } | null; /** 75 Hz altındaki sarsıntının konuşmaya göre düzeyi (dB) */ sarsinti: number;
  /** konuşma cetvelinden sapma (dB): artısı fazlalık, eksisi eksiklik */ tini: Record<keyof typeof BANTLAR, number>; /** S, Ş, Ç, Z seslerinin konuşmaya göre düzeyi (dB) */ islik: number; /** mikrofona çarpan hava sayısı */ patlama: number;
}
/** Hangi parçanın konuşma olduğu, sesin kendi yüksek ve alçak düzeyine göre belirlenir. */
function konusmaEsigi(db: Float64Array): number { const ust = yuzdelik(db, 0.95), alt = yuzdelik(db, 0.1); return Math.max(ust - 30, Math.min(alt + 6, ust - 12), -70); }

export function cozumle(x: Float32Array, hiz: number): Cozumleme {
  const boy = Math.round(hiz * 0.05), db = rmsler(x, boy).map(dB), esik = konusmaEsigi(db), soz = Array.from(db, (d) => d > esik), ara = soz.map((_, i) => !soz.slice(Math.max(0, i - 2), i + 3).includes(true)), sozDb = Array.from(db).filter((_, i) => soz[i]);
  const konusma = gucOrtalama(sozDb), araDb = Array.from(db).filter((d, i) => ara[i] && d > -120);

  // Tını ve S sesleri: konuşma pencerelerinin tayfı
  const tayf = tayfci(N), g = new Float64Array(N / 2 + 1), toplam = new Float64Array(N / 2 + 1), hz = hiz / N, bant = (t: Float64Array, a: number, b: number) => { let s = 0; for (let i = Math.max(1, Math.ceil(a / hz)); i < b / hz && i < t.length; i++) s += t[i]!; return s; };
  const islik: number[] = []; let pencere = 0; for (let i = 0; i + N <= x.length; i += N / 2) { if (!soz[Math.floor((i + N / 2) / boy)]) continue; tayf(x, i, g); for (let k = 0; k < g.length; k++) toplam[k]! += g[k]!; pencere++; const tiz = bant(g, 5000, 11000); if (tiz > 0.5 * bant(g, 300, 3000)) islik.push(dBGuc(tiz)); }
  const kat = 2 ** (1 / 6), sapma = (a: number, b: number) => ortalama(KONUSMA.filter(([f]) => f >= a && f <= b).map(([f, d]) => dBGuc(bant(toplam, f / kat, f * kat)) - d)), taban = sapma(500, 2000), butun = dBGuc(bant(toplam, 60, 16000) / Math.max(1, pencere));
  const tini = Object.fromEntries(Object.entries(BANTLAR).map(([ad, [a, b]]) => [ad, pencere ? sapma(a, b) - taban : 0])) as Cozumleme['tini'];

  // Patlayan harfler: 20-75 Hz bandında konuşma düzeyine yaklaşan kısa sıçrama
  const alcak = rmsler(suz(x, suzgec('alcak', 75, 0.54, hiz), suzgec('alcak', 75, 1.31, hiz), suzgec('yuksek', 20, 0.71, hiz)), Math.round(hiz * 0.01)).map(dB); let patlama = 0, son = -99;
  for (let i = 8; i < alcak.length - 1; i++) { const d = alcak[i]!; if (d < konusma - 8 || d < alcak[i - 1]! || d < alcak[i + 1]! || d - yuzdelik(alcak.subarray(i - 8, i - 3), 0.5) < 15) continue; if (i - son >= 12) patlama++; son = i; }
  return { konusmaOrani: sozDb.length / Math.max(1, soz.length), konusma, araFarki: araDb.length >= 6 ? konusma - yuzdelik(araDb, 0.5) : null, ugultu: ugultuBul(x, ara, boy, hiz), sarsinti: gucOrtalama(Array.from(alcak)) - konusma, tini, islik: islik.length ? yuzdelik(islik, 0.9) - butun : -99, patlama };
}
/** Uğultu yalnız yeterince uzun aralarda ölçülür; konuşmanın kalın sesi 50 Hz katlarıyla karışır. */
function ugultuBul(x: Float32Array, ara: boolean[], boy: number, hiz: number): Cozumleme['ugultu'] {
  const t = new Float64Array(UZUN / 2 + 1), g = new Float64Array(UZUN / 2 + 1), tayf = tayfci(UZUN), h = hiz / UZUN; let n = 0;
  for (let i = 0; i < ara.length;) { let j = i; while (ara[j]) j++; for (let k = i * boy; k + UZUN <= j * boy; k += UZUN / 2) { tayf(x, k, g); for (let q = 0; q < t.length; q++) t[q]! += g[q]!; n++; } i = Math.max(j, i) + 1; }
  if (!n) return null; const en = (f: number, d: number) => { let m = 0; for (let i = Math.round((f - d) / h); i <= Math.round((f + d) / h); i++) m = Math.max(m, t[i]!); return m; };
  const puan = (f: number) => ortalama([1, 2, 3].map((k) => dBGuc(en(f * k, 2) / n) - dBGuc((en(f * k - 13, 3) + en(f * k + 13, 3)) / (2 * n)))), a = puan(50), b = puan(60); return a >= b ? { hz: 50, belirginlik: a } : { hz: 60, belirginlik: b };
}
/** b sesinin a sesine göre kayması (örnek): en yüksek sesli bir saniyede 500-4000 Hz bandı karşılaştırılır. Neredeyse eşit tepeler içinden en küçük kayma seçilir; düz perdeli ses kendini her titreşimde tekrarlar. */
export function hizaKaymasi(a: Float32Array, b: Float32Array, hiz: number, enCok = Math.round(hiz / 20)): number {
  const n = Math.min(a.length, b.length), boy = Math.min(hiz, n - 2 * enCok); if (boy < hiz / 10) return 0; const r = rmsler(a.subarray(0, n), hiz), en = r.length ? r.indexOf(Math.max(...r)) * hiz : 0, bas = Math.min(Math.max(enCok, en), n - enCok - boy);
  const bant = (x: Float32Array, i: number, j: number) => suz(x.slice(i, j), suzgec('yuksek', 500, 0.71, hiz), suzgec('alcak', 4000, 0.71, hiz)), p = bant(a, bas, bas + boy), q = bant(b, bas - enCok, bas + boy + enCok), puan = (k: number, adim: number) => { let t = 0; for (let i = 0; i < boy; i += adim) t += p[i]! * q[i + k]!; return t; };
  const kaba = Array.from({ length: 2 * enCok + 1 }, (_, k) => puan(k, 5)), ust = Math.max(...kaba); let yer = kaba.indexOf(ust); kaba.forEach((x, k) => { if (x > 0.97 * ust && x >= (kaba[k - 1] ?? -Infinity) && x >= (kaba[k + 1] ?? -Infinity) && Math.abs(k - enCok) < Math.abs(yer - enCok)) yer = k; });
  let iyi = yer, t = -Infinity; for (let k = Math.max(0, yer - 8); k <= Math.min(2 * enCok, yer + 8); k++) { const x = puan(k, 1); if (x > t) { t = x; iyi = k; } } return iyi - enCok;
}
