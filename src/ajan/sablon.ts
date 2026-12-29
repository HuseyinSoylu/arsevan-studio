/** Kuklanın çizim şablonları: gövde ve bacaklar, kollar, yan çizimden kesilen başın altı kopyası. Başın yerini program bulur, emin değilse söyler. */
import { zeminSil } from '../ice-al/zeminSil.ts';
import { type BasKesimi, GOZ, type KuklaKaydi } from '../kukla/kaynak.ts';
import { type Ham, kumeler, type ParcaAdi, YERLER } from '../kukla/parca.ts';
import { KOL_SABLONU } from './kolSablonu.ts';

export const EN = 1024, BOY = 1536;
export const YESIL = '#00ff00';
/** Şablonların karakterin klasöründeki adları. */
export const SABLONLAR = { govde: 'govde-sablon.png', kol: 'kol-sablon.png', bas: 'bas-sablon.png' } as const;
/** Kavrayan elin tuttuğu borunun ortası ve yarı kalınlığı, gözün boyuna oranla. */
export const BORU_YERI = { y: 598 / 768, yari: 20 / 768 };
const BACAK = ['M-46 520 L-46 590 C-52 600 -56 612 -56 628 L-54 640 L128 640 C134 614 112 596 76 584 C56 576 46 560 46 520Z', 'M-80 0 C-80 -50 80 -50 80 0 C88 120 74 220 70 280 C74 380 62 460 54 530 L-54 530 C-62 460 -76 380 -70 280 C-76 220 -90 120 -80 0Z'];
/** Mankenin parçaları. orta: çizginin kendi içindeki ortası; parça, YERLER'deki noktaya bu ortadan oturur. */
const MANKEN: Partial<Record<ParcaAdi, { yollar: readonly string[]; orta: readonly [number, number] }>> = {
  govde: { yollar: ['M-52 0 L-50 70 C-90 84 -118 100 -124 150 C-130 260 -112 330 -116 470 C-60 492 60 492 116 470 C112 330 130 260 118 150 C112 104 90 88 54 72 L52 0Z'], orta: [-1.5, 243.3] },
  yakinBacak: { yollar: BACAK, orta: [22.7, 301.3] }, uzakBacak: { yollar: BACAK, orta: [22.7, 301.3] },
};
const tuval = () => { const t = document.createElement('canvas'); t.width = EN; t.height = BOY; return t; };
/** Gövde kağıdının şablonu: gövde ve iki bacak. zemin: karakterin kendi zemin rengi; yeşil giyen karakterde başka bir canlı renk olabilir. */
export function govdeSablonu(zemin: string = YESIL): HTMLCanvasElement {
  const t = tuval(), c = t.getContext('2d')!; c.fillStyle = zemin; c.fillRect(0, 0, EN, BOY); c.fillStyle = '#c9c9c9'; c.strokeStyle = '#222'; c.lineWidth = 5; c.lineJoin = 'round';
  for (const [ad, m] of Object.entries(MANKEN)) { const { yollar, orta } = m, [x, y] = YERLER[ad as ParcaAdi]; c.save(); c.translate((x * EN) / 1000 - orta[0], (y * BOY) / 1000 - orta[1]); for (const d of yollar) { const p = new Path2D(d); c.fill(p); c.stroke(p); } c.restore(); }
  return t;
}
export async function kolSablonu(zemin: string = YESIL): Promise<HTMLCanvasElement> {
  const r = new Image(EN, BOY); r.src = `data:image/svg+xml,${encodeURIComponent(KOL_SABLONU.replaceAll(YESIL, zemin))}`; await r.decode(); const t = tuval(); t.getContext('2d')!.drawImage(r, 0, 0, EN, BOY); return t;
}

export type BasSonucu = { bas: BasKesimi; /** baş ile omuz arasında belirgin bir daralma var; yoksa kesim yeri tahmindir, şablona bakılır */ emin: boolean } | { sorun: string };
/** Başın altındaki daralma en az bu kat ise boyun bellidir; en az ikincisi kadarsa kesim yeri tahmindir, daha azında baş kesilmez. */
const BELLI = 1.6, TAHMIN = 1.2;
/** Yüz kağıdının gözünde başın boş kalan yanı ve alt satırı. */
const YAN = 37, ALT = 492;
/**
 * Zemini silinmiş yan çizimde başı ve boynu bulur: siluetin baş altındaki en dar satırı boyundur, genişliğin bunun 1,25 katını geçtiği satır omuzdur.
 */
export function basBul(h: Ham): BasSonucu {
  const { en, boy } = h, { etiket, l } = kumeler(h), govde = l.sort((a, b) => b.sayi - a.sayi)[0]; if (!govde) return { sorun: 'resimde karakter bulunamadı' };
  const ham = new Float32Array(boy), dolu = new Float32Array(boy); for (let y = 0; y < boy; y++) { let a = -1, b = -1, n = 0; for (let x = 0; x < en; x++) if (etiket[y * en + x] === govde.no) { if (a < 0) a = x; b = x; n++; } ham[y] = a < 0 ? 0 : b - a + 1; dolu[y] = n; }
  const w = ham.map((_, y) => { const m: number[] = []; for (let j = -4; j <= 4; j++) m.push(ham[Math.min(boy - 1, Math.max(0, y + j))]!); return m.sort((p, q) => p - q)[4]!; }), y0 = govde.kutu.y, H = govde.kutu.boy, y1 = y0 + H - 1, enCok = (a: number, b: number) => { let m = 0; for (let y = Math.round(a); y <= b; y++) m = Math.max(m, w[y] ?? 0); return m; };
  // Anten, tüy ve topuz da darlaşıp genişler: boyundan yukarıda karakterin en az yirmi beşte biri kalmalıdır
  const toplam = dolu.reduce((a, b) => a + b, 0); let alan = 0, p = 0, n = 0; for (let y = y0; y < y0 + H * 0.5; y++) { alan += dolu[y]!; if (alan < toplam * 0.04 || y < y0 + H * 0.06) continue; const k = Math.min(enCok(y0, y - 1), enCok(y + 1, y + H * 0.15)) / w[y]!; if (k > p) { p = k; n = y; } }
  if (p < TAHMIN) return { sorun: 'baş ile omuz arasında boyun görünmüyor, başın nerede bittiği belli değil' };
  let o = n; while (o < y1 && w[o]! <= w[n]! * 1.25) o++; const alt = Math.round(Math.max(n + H * 0.004, o - H * 0.014));
  return { emin: p >= BELLI, bas: basKutusu(h, alt) };
}
/** Başın kesim satırından yukarıda kapladığı yer ve yüz kağıdının gözündeki ölçüsü. */
function basKutusu(h: Ham, alt: number): BasKesimi {
  const { en } = h; let x0 = en, x1 = -1, ust = alt; for (let y = 0; y < alt; y++) for (let x = 0; x < en; x++) if (h.data[(y * en + x) * 4 + 3]! > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); ust = Math.min(ust, y); }
  const pay = Math.round((alt - ust) * 0.07), x = Math.max(0, x0 - pay), y = Math.max(0, ust - Math.round(pay * 0.4)), ben = Math.min(en, x1 + 1 + pay) - x, bboy = alt - y, olcek = Math.floor(Math.min((GOZ - 2 * YAN) / ben, (ALT - 18) / bboy) * 1000) / 1000;
  return { x, y, en: ben, boy: bboy, gx: Math.round((GOZ - ben * olcek) / 2), gy: Math.max(0, Math.round(ALT - bboy * olcek)), olcek };
}
const zeminYaz = (r: ArrayLike<number>) => { const [a, b, c] = [r[0]!, r[1]!, r[2]!]; return b > 200 && a < 90 && c < 90 ? YESIL : `rgb(${a} ${b} ${c})`; };
/** Yüz kağıdının şablonu: yan çizimden kesilen başın altı kopyası, iki sütun üç sıra. */
export function basSablonu(boyYan: ImageBitmap, k: BasKesimi, zemin: string): HTMLCanvasElement {
  const t = tuval(), c = t.getContext('2d')!, g = EN / 2; c.fillStyle = zemin; c.fillRect(0, 0, EN, BOY); c.imageSmoothingQuality = 'high'; for (let n = 0; n < 6; n++) c.drawImage(boyYan, k.x, k.y, k.en, k.boy, (n % 2) * g + k.gx, Math.floor(n / 2) * g + k.gy, k.en * k.olcek, k.boy * k.olcek); return t;
}
/** Resmin zemin rengi; parça ve yüz kağıtları da aynı renkte çizilir. Zemin düz değilse boş döner. Resmin zemini silinmiş olur. */
export function zeminBul(h: Ham): string { const i = (2 * h.en + 2) * 4, z = zeminYaz(h.data.slice(i, i + 3)); return zeminSil(h) ? z : ''; }
/** Yan çizimden başı keser: kukla.json içeriği ve baş şablonu. kesim: çizim takımının bildirdiği kesim satırı; yoksa yer çizimden bulunur. */
export function basKes(boyYan: ImageBitmap, kesim?: number): { kayit: KuklaKaydi; sablon: HTMLCanvasElement; emin: boolean; zemin: string } | { sorun: string; zemin: string } {
  const a = document.createElement('canvas'); a.width = boyYan.width; a.height = boyYan.height; const c = a.getContext('2d', { willReadFrequently: true })!; c.drawImage(boyYan, 0, 0); const h: Ham = { data: c.getImageData(0, 0, a.width, a.height).data, en: a.width, boy: a.height }, zemin = zeminBul(h);
  if (!zemin) return { zemin, sorun: 'zemini düz parlak yeşil değil, arkası silinemedi' }; const s: BasSonucu = kesim ? { emin: true, bas: basKutusu(h, kesim) } : basBul(h); return 'sorun' in s ? { ...s, zemin } : { kayit: { surum: 1, bas: s.bas }, sablon: basSablonu(boyYan, s.bas, zemin), emin: s.emin, zemin };
}
