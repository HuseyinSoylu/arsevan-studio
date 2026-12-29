/** Cümle başlangıçları bilinen, kodla üretilmiş konuşma. Hece süreleri ve duraklar düzensizdir; hizalama kolaya kaçamaz. */
import { rasgele } from '../src/sahne/zaman.ts';
export const HZ = 48_000;
export const ALTI = ['Geçen hafta kendime çalışan bir robot yaptım.', 'Adı yok, çünkü adını koyacak vaktim olmadı.', 'İlk gün masamı topladı, ikinci gün kahvemi döktü.', 'Üçüncü gün mü?', 'Benim yerime toplantıya girdi ve kimse fark etmedi!', 'Şimdi oturup düşünüyorum, acaba bu yazıyı kim yazıyor.'];
export interface Uretilen { pcm: Float32Array; baslar: number[]; sonlar: number[] }
/** sn verilirse cümle araları toplam süreyi dolduracak kadar uzar. nefes: cümlenin ortasında, virgülsüz yerde verilen ara. */
export function konus(cumleler: readonly string[], o: { sn?: number; tohum?: number; ara?: readonly [number, number]; virgul?: number; nefes?: number; hiz?: number; gurultu?: number } = {}): Uretilen {
  const { tohum = 1, ara = [420, 700], virgul = 230, nefes = 0, hiz = 1, gurultu = 0.0006 } = o; let n = tohum * 131; const r = () => rasgele(n++), parca: { ms: number; g: number }[][] = cumleler.map((m) => { const l: { ms: number; g: number }[] = [], k = m.split(' '), orta = Math.floor(k.length / 2); k.forEach((x, i) => { const u = x.match(/[aeıioöuü]/giu)?.length ?? 1; for (let j = 0; j < u; j++) l.push({ ms: (135 + 95 * r()) / hiz, g: 0.16 + 0.2 * r() }, { ms: 26 + 22 * r(), g: 0 }); if (i < k.length - 1) l.push({ ms: x.endsWith(',') ? virgul : nefes && i === orta ? nefes : 12, g: 0 }); }); return l; });
  const sure = parca.map((l) => l.reduce((t, x) => t + x.ms, 0)), aralar = cumleler.map(() => ara[0] + (ara[1] - ara[0]) * r()), bas = 400; if (o.sn) { const bos = o.sn * 1000 - bas - 400 - sure.reduce((a, b) => a + b, 0), kat = bos / aralar.slice(1).reduce((a, b) => a + b, 0); for (let i = 1; i < aralar.length; i++) aralar[i]! *= kat; }
  const baslar: number[] = [], sonlar: number[] = []; let t = bas; parca.forEach((_, i) => { if (i) t += aralar[i]!; baslar.push(t); t += sure[i]!; sonlar.push(t); });
  const pcm = new Float32Array(Math.round(((o.sn ? o.sn * 1000 : t + 400) / 1000) * HZ)); for (let i = 0; i < pcm.length; i++) pcm[i] = gurultu * Math.sin(i * 1.7 + 3 * Math.sin(i * 0.013));
  parca.forEach((l, c) => { let ms = baslar[c]!; for (const h of l) { if (h.g) { const a = Math.round((ms / 1000) * HZ), u = Math.round((h.ms / 1000) * HZ); for (let i = 0; i < u && a + i < pcm.length; i++) pcm[a + i]! += h.g * Math.min(1, i / 500, (u - i) / 900) * (Math.sin((2 * Math.PI * 170 * i) / HZ) + 0.4 * Math.sin((2 * Math.PI * 510 * i) / HZ)); } ms += h.ms; } });
  return { pcm, baslar, sonlar };
}
