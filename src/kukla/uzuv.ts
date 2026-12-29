/** Bükülen çizim: düz çizilmiş kol, bacak ve boyun eklem yerinde kumaş gibi kıvrılır. Kemik boyu değişmez, eklemde çizgi ve boşluk olmaz. */
import { kis } from '../sahne/zaman.ts';
import type { Kol, Nokta, Resimlik, Uzuv } from './tur.ts';

/** Yere otururken uyluğun yataydan yukarı açısı. */
export const YERDE = 40;
export const RAD = Math.PI / 180;
/** Açının yönü: 0 aşağı, 90 karakterin baktığı yer. */
export const yonu = (aci: number): Nokta => [Math.sin(aci * RAD), Math.cos(aci * RAD)];
export const git = (p: Nokta, aci: number, boy: number): Nokta => { const [x, y] = yonu(aci); return [p[0] + x * boy, p[1] + y * boy]; };
/** İki kemikli uzvun açıları. kir: 1 ise eklem öne, -1 ise arkaya kırılır. Erişemezse uzuv düz uzanır, boyu değişmez. */
export function coz(kok: Nokta, uc: Nokta, l1: number, l2: number, kir: 1 | -1): { ust: number; alt: number } {
  const dx = uc[0] - kok[0], dy = uc[1] - kok[1], d = kis(Math.hypot(dx, dy), Math.abs(l1 - l2) + 1, l1 + l2 - 0.01), yon = Math.atan2(dx, dy) / RAD, a = Math.acos(kis((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) / RAD, b = Math.acos(kis((l2 * l2 + d * d - l1 * l1) / (2 * l2 * d), -1, 1)) / RAD;
  return { ust: yon + kir * a, alt: yon - kir * b };
}
type C = CanvasRenderingContext2D;
/** Resmi eksenine dik ince dilimlerle çizer. Dilim, sonrakinin altına ekranda en az bir buçuk piksel girer; karakter küçük çizilince de aradan arka plan sızmaz. eksen: çizimdeki eksenin y satırındaki yeri. */
export function dilimci(c: C, r: { resim: Resimlik; en: number; boy: number }, eksen: (y: number) => number, ayna = false) {
  const sx = ayna ? -1 : 1, m = c.getTransform(), PIKSEL = 1.6 / (Math.hypot(m.a, m.b) || 1);
  /** Kaynağın [a, b) satırları tek parça çizilir: ilk satırın eksen noktası p'ye gelir, satırlar aci yönünde iner. Eğik çizilmiş uzuvda her satır kendi eksenine kayar; böylece komşu parçaların kenarları birleşir. sivri: artı ise eksenin çizimdeki solu, eksi ise sağı bu oranda genişler. */
  const duz = (a: number, b: number, p: Nokta, aci: number | Nokta, uzat = 1, tasma = 1.5, sivri = 0) => {
    const ust = Math.max(0, a), alt = Math.min(r.boy, b + (tasma && Math.max(tasma, PIKSEL / uzat))); if (alt <= ust) return; const t = typeof aci === 'number' ? yonu(aci) : aci, e = eksen(a), egim = (eksen(b) - e) / (b - a), n = alt - ust; c.save(); c.transform(t[1] * sx, -t[0] * sx, t[0] * uzat, t[1] * uzat, p[0], p[1]); if (egim) c.transform(1, 0, -egim, 1, 0, 0);
    if (!sivri) c.drawImage(r.resim, 0, ust, r.en, n, -e, ust - a, r.en, n); else { const sol = 1 + Math.max(0, sivri), sag = 1 + Math.max(0, -sivri); c.drawImage(r.resim, 0, ust, e + 1, n, -e * sol, ust - a, (e + 1) * sol, n); c.drawImage(r.resim, e, ust, r.en - e, n, 0, ust - a, (r.en - e) * sag, n); } c.restore();
  };
  /** o: eklem, y: eklemin çizimdeki satırı, h: kıvrımın eklemden iki yana uzunluğu, a1 ve a2: üst ve alt kemiğin açısı. sivri: kıvrımın dış yanındaki köşenin çıkıntısı, uzvun yarı enine oranla. */
  const kivrim = (o: Nokta, y: number, h: number, a1: number, a2: number, sivri = 0) => {
    if (h < 0.5) return; const A = git(o, a1, -h), B = git(o, a2, h), fark = Math.abs(a2 - a1), n = Math.max(2, Math.ceil(Math.max(h / 3, fark)));
    const yer = (t: number): Nokta => { const i = 1 - t; return [i * i * A[0] + 2 * i * t * o[0] + t * t * B[0], i * i * A[1] + 2 * i * t * o[1] + t * t * B[1]]; };
    // Dilimler eşit açıyla döner; keskin kıvrımda dış kenar da pürüzsüz kalır. Dış kenar eksenden uzun yol alır, dilim sonrakinin dönüşü kadar taşar ki aralarında boşluk kalmasın
    const D = Math.min(fark, 175) * RAD, t = (k: number): number => (D < 0.01 ? k / n : Math.sin((D * k) / n) / (Math.sin((D * k) / n) + Math.sin(D * (1 - k / n)))), don = Math.sin(D / n) * r.en * 0.5 * (1 + sivri);
    for (let k = 0; k < n; k++) { const t0 = t(k), t1 = t(k + 1), p = yer(t0), q = yer(t1), dx = q[0] - p[0], dy = q[1] - p[1], b = Math.hypot(dx, dy) || 1, boy = 2 * h * (t1 - t0); duz(y - h + 2 * h * t0, y - h + 2 * h * t1, p, [dx / b, dy / b], b / boy, ((1 + don) * boy) / b, sivri * (a2 > a1 !== ayna ? 1 : -1) * Math.sin(D / 2) * (1 - Math.abs((2 * k + 1) / n - 1))); }
  };
  return { duz, kivrim };
}
export const kemik = (u: Uzuv): readonly [number, number] => [u.orta[1] - u.kok[1], u.uc[1] - u.orta[1]];
/** Uzvun ucunun yeri; elde tutulan eşya buraya bağlanır. */
export const ucu = (u: Uzuv, kok: Nokta, a1: number, a2: number): Nokta => { const [l1, l2] = kemik(u); return git(git(kok, a1, l1), a2, l2); };
/** Bilekten avucun ortasına uzaklık. */
export const avuc = (u: Kol): number => (u.on ? u.on * 0.7 : (u.boy - u.uc[1]) * 0.5);
/** Dirseğin kıvrımı kısadır ve dışı köşelidir; kol hortum gibi bükülmez. */
export const DIRSEK = { yaricap: [0.2, 0.25], sivri: 0.34 } as const;
/** aci: üst kemik, alt kemik ve ucun (el, ayak) açıları. yaricap: eklemdeki kıvrımın boyu, uzvun enine oranla. sivri: ortadaki eklemin dışındaki köşe. altYari: yalnız eklemin altı çizilir. */
export function uzuvCiz(c: C, u: Uzuv, kok: Nokta, [a1, a2, a3]: readonly [number, number, number], ayna = false, { yaricap, sivri }: { yaricap: readonly [number, number]; sivri: number } = DIRSEK, altYari = false): void {
  const [l1, l2] = kemik(u), O = git(kok, a1, l1), U = git(O, a2, l2), h1 = Math.min(yaricap[0] * u.en, l1 * 0.8, l2 * 0.6), h2 = Math.min(yaricap[1] * u.en, l2 * 0.35), y1 = u.orta[1], y2 = u.uc[1];
  const { duz, kivrim } = dilimci(c, u, (y) => (y <= y1 ? u.kok[0] + ((u.orta[0] - u.kok[0]) * (y - u.kok[1])) / l1 : u.orta[0] + ((u.uc[0] - u.orta[0]) * (Math.min(y, y2) - y1)) / l2), ayna);
  if (!altYari) { duz(0, y1 - h1, git(kok, a1, -u.kok[1]), a1); kivrim(O, y1, h1, a1, a2, sivri); } duz(y1 + h1, y2 - h2, git(O, a2, h1), a2); kivrim(U, y2, h2, a2, a3); duz(y2 + h2, u.boy, git(U, a3, h2), a3, 1, 0);
}
