/** Videonun ölçüsü ve sıkıştırılmamış kare biçimi. Tarayıcı, işçi ve sunucu aynı tanımı okur. */
import { BOY, EN } from '../ortak.ts';

/** Sahne 720x1280 birime çizilir, video bunun katı ölçüde çıkar. 1.5: 1080x1920. 1: 720x1280, yavaş bilgisayar için. İlki varsayılandır. */
export const OLCEKLER = [1.5, 1] as const;
export type Olcek = (typeof OLCEKLER)[number];
export const olcekMi = (x: unknown): x is Olcek => OLCEKLER.includes(x as Olcek);
/** bayt: bir karenin I420 (yuv420p) bayt sayısı. */
export interface Olcu { olcek: Olcek; en: number; boy: number; bayt: number }
export const olcuKur = (olcek: Olcek): Olcu => ({ olcek, en: EN * olcek, boy: BOY * olcek, bayt: (EN * olcek * BOY * olcek * 3) / 2 });
/** En büyük karenin bayt sayısı; istek sınırı buna göredir. */
export const EN_COK_BAYT = Math.max(...OLCEKLER.map((o) => olcuKur(o).bayt));
/** Tek istekte yollanan en çok kare. Az istek, az bekleme; ilerleme yine de saniyede birkaç kez yenilenir. */
export const PAKET = 4;
/**
 * Kodlayıcıya da çekirdek kalmalı: az çekirdekte tek işçi çalışır. Az bellekte de işçi azalır; görüntü değişmez, video daha uzun sürer.
 * bellek: tarayıcının söylediği yuvarlanmış GB; söylemiyorsa boş. Tarayıcı 8 GB ve üstünü ayırt etmeyebilir.
 */
export const isciSayisi = (cekirdek: number, bellek: number | undefined, olcek: Olcek) => Math.min(cekirdek >= 12 ? 3 : cekirdek >= 4 ? 2 : 1, bellek === undefined || bellek >= 8 ? 3 : bellek > 4 || olcek === 1 ? 2 : 1);
/** Karelerin sunucuya gidiş biçimi. ham: sıkıştırılmamış I420. jpeg: yedek yol. */
export type KareTuru = 'ham' | 'jpeg';

/**
 * Karenin bir şeridini (RGBA; ust: ilk satırı, çift sayı) BT.709 sınırlı aralıkta I420'ye çevirir.
 * Renk örneği H.264'ün beklediği yerde, soldaki parlaklık pikselinin hizasındadır: yatayda 1-2-1, düşeyde iki satırın ortalaması.
 */
export function i420Yaz(k: Uint8ClampedArray, en: number, boy: number, c: Uint8Array, bas = 0, ust = 0): void {
  const p = new Uint32Array(k.buffer, k.byteOffset, k.length >> 2), yari = en >> 1, satir = p.length / en; let u = bas + en * boy + (ust >> 1) * yari, v = u + yari * (boy >> 1);
  for (let y = 0; y < satir; y += 2) {
    let a = y * en, b = a + en, ya = bas + ust * en + a, yb = ya + en, s1 = p[a]!, s3 = p[b]!;
    for (let x = 0; x < yari; x++) {
      const p1 = p[a++]!, p2 = p[a++]!, p3 = p[b++]!, p4 = p[b++]!, r1 = p1 & 255, g1 = (p1 >> 8) & 255, b1 = (p1 >> 16) & 255, l = (11966 * r1 + 40254 * g1 + 4064 * b1 + 1081344) >> 16; c[ya++] = l;
      // Düz renkli yerde altı piksel de aynıdır, bir kez hesaplanır
      if (p1 === p2 && p1 === p3 && p1 === p4 && p1 === s1 && p1 === s3) { c[ya++] = l; c[yb++] = l; c[yb++] = l; c[u++] = (-6596 * r1 - 22189 * g1 + 28784 * b1 + 8421376) >> 16; c[v++] = (28784 * r1 - 26145 * g1 - 2639 * b1 + 8421376) >> 16; continue; }
      const r2 = p2 & 255, g2 = (p2 >> 8) & 255, b2 = (p2 >> 16) & 255, r3 = p3 & 255, g3 = (p3 >> 8) & 255, b3 = (p3 >> 16) & 255, r4 = p4 & 255, g4 = (p4 >> 8) & 255, b4 = (p4 >> 16) & 255;
      const r = (s1 & 255) + (s3 & 255) + 2 * (r1 + r3) + r2 + r4, g = ((s1 >> 8) & 255) + ((s3 >> 8) & 255) + 2 * (g1 + g3) + g2 + g4, m = ((s1 >> 16) & 255) + ((s3 >> 16) & 255) + 2 * (b1 + b3) + b2 + b4;
      c[ya++] = (11966 * r2 + 40254 * g2 + 4064 * b2 + 1081344) >> 16; c[yb++] = (11966 * r3 + 40254 * g3 + 4064 * b3 + 1081344) >> 16; c[yb++] = (11966 * r4 + 40254 * g4 + 4064 * b4 + 1081344) >> 16;
      c[u++] = (-6596 * r - 22189 * g + 28784 * m + 67371008) >> 19; c[v++] = (28784 * r - 26145 * g - 2639 * m + 67371008) >> 19; s1 = p2; s3 = p4;
    }
  }
}
