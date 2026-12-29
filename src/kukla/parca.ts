/** Parça kağıdını okur: zemini silinmiş kağıttaki parçaları şablondaki yerlerinden tanır, eklem yerlerini çizimin kendisinden ölçer. Saf hesaptır, DOM kullanmaz. */
import { KOL_SIRASI } from './kaynak.ts';
import { type El, ELLER, type Nokta, type UzakEl, type Yan, type YakinEl } from './tur.ts';

export type Ham = { data: Uint8ClampedArray; en: number; boy: number };
export interface Kutu { x: number; y: number; en: number; boy: number }
export type ParcaAdi = 'govde' | El | 'yakinBacak' | 'uzakBacak';
/** Parçaların şablondaki ortası, kağıdın bindesi. Çizim aracı parçayı biraz kaydırabilir; en yakın parça alınır. */
export const YERLER: Record<ParcaAdi, Nokta> = { govde: [185, 198], rahat: [418, 236], acik: [585, 240], avuc: [748, 240], isaret: [908, 245], yakinBacak: [160, 730], uzakBacak: [485, 730], yumruk: [780, 722] };
/** Eklemler kağıdın pikselidir. */
export interface UzuvOlcusu { kutu: Kutu; kok: Nokta; orta: Nokta; uc: Nokta }
export interface BacakOlcusu extends UzuvOlcusu { topuk: number; burun: number; taban: number }
export interface GovdeOlcusu { kutu: Kutu; boyun: Nokta; omuzYakin: Nokta; omuzUzak: Nokta; kalcaYakin: Nokta; kalcaUzak: Nokta }
export interface KagitOlcusu { govde: GovdeOlcusu; kollar: Partial<Record<El, UzuvOlcusu>>; yakinBacak: BacakOlcusu; uzakBacak: BacakOlcusu }

const DOLU = 60;
/** Birbirine değen dolu piksellerin kümeleri; küçük lekeler alınmaz. etiket: pikselin kümesi (1'den başlar). */
export function kumeler({ data: d, en, boy }: Ham, enAz = en * boy * 0.004): { etiket: Uint16Array; l: { no: number; kutu: Kutu; sayi: number }[] } {
  const etiket = new Uint16Array(en * boy), l: { no: number; kutu: Kutu; sayi: number }[] = []; let no = 0;
  for (let b = 0; b < etiket.length; b++) {
    if (etiket[b] || d[b * 4 + 3]! < DOLU) continue; no++; const s = [b]; etiket[b] = no; let x0 = en, y0 = boy, x1 = 0, y1 = 0;
    for (let i = 0; i < s.length; i++) { const p = s[i]!, x = p % en, y = (p / en) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (const k of [x ? p - 1 : -1, x < en - 1 ? p + 1 : -1, p - en, p + en]) if (k >= 0 && k < etiket.length && !etiket[k] && d[k * 4 + 3]! >= DOLU) { etiket[k] = no; s.push(k); } }
    if (s.length >= enAz) l.push({ no, kutu: { x: x0, y: y0, en: x1 - x0 + 1, boy: y1 - y0 + 1 }, sayi: s.length });
  } return { etiket, l };
}
/** Satır satır sol ve sağ kenar. */
type Kenarlar = { ust: number; sol: Int32Array; sag: Int32Array };
function kenarlar({ en }: Ham, etiket: Uint16Array, no: number, k: Kutu): Kenarlar {
  const sol = new Int32Array(k.boy).fill(-1), sag = new Int32Array(k.boy).fill(-1); for (let j = 0; j < k.boy; j++) for (let x = k.x; x < k.x + k.en; x++) if (etiket[(k.y + j) * en + x] === no) { if (sol[j]! < 0) sol[j] = x; sag[j] = x; } return { ust: k.y, sol, sag };
}
export const ortanca = (l: number[]) => l.sort((a, b) => a - b)[l.length >> 1] ?? 0;
/** Tüy ve kıvrım satırdan satıra oynar; komşu satırların ortancası alınır. */
const orta = (k: Kenarlar, j: number, p = 8) => { const l: number[] = []; for (let i = Math.max(0, j - p); i <= Math.min(k.sol.length - 1, j + p); i++) if (k.sol[i]! >= 0) l.push((k.sol[i]! + k.sag[i]!) / 2); return ortanca(l); };
const genis = (k: Kenarlar, j: number, p = 4) => { const l: number[] = []; for (let i = Math.max(0, j - p); i <= Math.min(k.sol.length - 1, j + p); i++) if (k.sol[i]! >= 0) l.push(k.sag[i]! - k.sol[i]! + 1); return ortanca(l); };
const enGenis = (k: Kenarlar, a: number, b: number) => { let m = 0; for (let j = a | 0; j < b; j++) m = Math.max(m, genis(k, j)); return m; };

/** Kalça, gövdenin alt kenarından bu orandan çok yukarıdaysa kıyafet uzundur; bacaklar kenara değil kalçaya bağlanır. */
const UZUN = 0.08;
/** boy: rahat kolun omuzdan bileğe uzunluğu. El değişince kol uzayıp kısalmasın diye öbür kolların bileği buna göre aranır. */
function kolOlc(kutu: Kutu, k: Kenarlar, bilekBoyu = 0): UzuvOlcusu {
  const w = enGenis(k, 0, kutu.boy * 0.22), kj = Math.round(w * 0.5), [a, b] = bilekBoyu ? [kj + bilekBoyu * 0.95, kj + bilekBoyu * 1.05] : [kutu.boy * 0.62, kutu.boy * 0.86]; let uj = Math.round((a + b) / 2), dar = Infinity;
  for (let j = Math.round(a); j <= Math.min(b, kutu.boy - 1); j++) { const g = genis(k, j, 3); if (g > 0 && g <= dar) { dar = g; uj = j; } }
  const kok: Nokta = [orta(k, kj, 14), kutu.y + kj], uc: Nokta = [orta(k, uj), kutu.y + uj]; return { kutu, kok, uc, orta: [kok[0] + (uc[0] - kok[0]) * 0.51, kok[1] + (uc[1] - kok[1]) * 0.51] };
}
function bacakOlc(kutu: Kutu, k: Kenarlar): BacakOlcusu {
  const w = enGenis(k, 0, kutu.boy * 0.2), kj = Math.round(w * 0.42), B = kutu.boy; let alt = B - 1; while (alt > 0 && k.sol[alt]! < 0) alt--;
  // Bilek: ayağın öne uzamaya başladığı satır. Konç, ayağın üstündeki en dar yerdir
  let konc = Math.round(B * 0.8); for (let j = konc; j < B * 0.95; j++) if (genis(k, j) < genis(k, konc)) konc = j;
  const sagi = ortanca(Array.from({ length: 11 }, (_, i) => k.sag[Math.min(B - 1, konc - 5 + i)]!)), burunX = Math.max(...Array.from(k.sag.subarray(konc))), esik = sagi + (burunX - sagi) * 0.16; let bj = konc; while (bj < alt - 6 && k.sag[bj]! < esik) bj++;
  let solX = Infinity; for (let j = Math.round(alt - B * 0.05); j <= alt; j++) if (k.sol[j]! >= 0) solX = Math.min(solX, k.sol[j]!);
  const kok: Nokta = [orta(k, kj, 14), kutu.y + kj], uc: Nokta = [orta(k, konc), kutu.y + bj];
  return { kutu, kok, uc, orta: [kok[0] + (uc[0] - kok[0]) * 0.5, kok[1] + (uc[1] - kok[1]) * 0.5], topuk: solX - uc[0], burun: burunX - uc[0], taban: kutu.y + alt + 1 - uc[1] };
}
/** Gövdenin omuzdan bu kadar çok taşması eteği veya karnı gösterir, gövdenin enine oranla. */
const ETEK = 0.06;
/** kalcaPayi: tam boy çizimde boyunla kalçanın arası; bilinmiyorsa sonsuz. */
function govdeOlc(kutu: Kutu, k: Kenarlar, kolEni: number, bacakEni: number, kalcaPayi: number): GovdeOlcusu {
  const boyunEni = genis(k, 6), B = kutu.boy; let oj = 0; while (oj < B * 0.4 && genis(k, oj, 2) < boyunEni * 1.32) oj++;
  const { x, en } = kutu, sag = x + en, ustu = (px: number) => { let j = 0; while (j < B - 1 && !(k.sol[j]! >= 0 && k.sol[j]! <= px && k.sag[j]! >= px)) j++; return kutu.y + j; }, alti = (px: number) => { let j = B - 1; while (j > 0 && !(k.sol[j]! >= 0 && k.sol[j]! <= px && k.sag[j]! >= px)) j--; return kutu.y + j; };
  // Geniş etek ve karın gövde kutusunu omuzdan taşırır; o zaman omzun kenarı boynun altındaki satırlardan alınır
  let os = Infinity, oe = -1; for (let j = oj; j < Math.min(B, oj + kolEni * 1.2); j++) if (k.sol[j]! >= 0) { os = Math.min(os, k.sol[j]!); oe = Math.max(oe, k.sag[j]!); } const sol0 = oe > 0 && os - x > en * ETEK ? os : x, sag0 = oe > 0 && sag - 1 - oe > en * ETEK ? oe + 1 : sag;
  const oy = sol0 + Math.min(kolEni * 0.5, en * 0.3), ou = sag0 - Math.min(kolEni * 0.38, en * 0.22), kj = oj + kalcaPayi, uzun = kj < B * (0.98 - UZUN) && kj > B * 0.3, ej = Math.round(uzun ? kj : B * 0.93), e0 = ortanca(Array.from(k.sol.subarray(ej - 6, ej + 6))), e1 = ortanca(Array.from(k.sag.subarray(ej - 6, ej + 6))), ey = e1 - e0, ky = e0 + Math.max(ey * 0.27, bacakEni * 0.5 + 2), ku = Math.max(ky + ey * 0.12, e1 - Math.max(ey * 0.24, bacakEni * 0.5 + 2)), hy = uzun ? kutu.y + kj : Math.min(alti(ky), alti(ku)) - 6;
  return { kutu, boyun: [orta(k, Math.max(0, oj - 4), 4), kutu.y + oj], omuzYakin: [oy, ustu(oy) + kolEni * 0.7], omuzUzak: [ou, ustu(ou) + kolEni * 0.68], kalcaYakin: [ky, hy], kalcaUzak: [ku, hy] };
}

const omzu = (k: Kenarlar) => enGenis(k, 0, k.sol.length * 0.22);

export interface KolKagidi { /** elin numarası etikettedir */ yakin: Partial<Record<YakinEl, UzuvOlcusu & { no: number }>>; uzak: Partial<Record<UzakEl, UzuvOlcusu & { no: number }>>; etiket: Uint16Array; /** omzun genişliği */ omuz: number; /** okunamayan gözler */ eksik: { yan: Yan; el: YakinEl | UzakEl; neden: 'bos' | 'boy' | 'yapisik' }[] }
/**
 * Kol kağıdını okur. Parça, ortasının düştüğü göze aittir; kaymış ve büyümüş çizim de okunur. Bozuk göz yalnız kendi elini düşürür.
 * Hiç kol yoksa null döner.
 */
export function kolKagidiOku(h: Ham): KolKagidi | null {
  const { etiket, l } = kumeler(h), en = h.en / 4, boy = h.boy / 2, gozde = (k: Kutu) => Math.min(3, Math.floor((k.x + k.en / 2) / en)) + 4 * Math.min(1, Math.floor((k.y + k.boy / 2) / boy)), gozler = Array.from({ length: 8 }, (_, i) => l.filter((p) => gozde(p.kutu) === i).sort((a, b) => b.sayi - a.sayi)), boylar = gozler.flatMap((g) => (g[0] && g[0].kutu.boy > boy * 0.3 ? [g[0].kutu.boy] : [])), olagan = ortanca([...boylar]);
  if (!boylar.length) return null; const s: KolKagidi = { yakin: {}, uzak: {}, etiket, omuz: 0, eksik: [] };
  for (const [sira, yan] of (['yakin', 'uzak'] as const).entries()) {
    let bilek = 0; for (const [i, el] of KOL_SIRASI[yan].entries()) {
      const ana = gozler[sira * 4 + i]![0], neden = !ana || ana.kutu.boy < boy * 0.1 ? 'bos' : ana.kutu.en > en * 1.25 || ana.kutu.boy > boy * 1.05 ? 'yapisik' : ana.kutu.boy < olagan * 0.72 || ana.kutu.boy > olagan * 1.3 || ana.kutu.boy < ana.kutu.en * 1.7 ? 'boy' : null; if (neden || !ana) { s.eksik.push({ yan, el, neden: neden ?? 'bos' }); continue; }
      const k = kenarlar(h, etiket, ana.no, ana.kutu), o = kolOlc(ana.kutu, k, bilek); bilek ||= o.uc[1] - o.kok[1]; s.omuz ||= omzu(k); (s[yan] as Record<string, UzuvOlcusu & { no: number }>)[el] = { ...o, no: ana.no };
    }
  } return s;
}
/** Kağıttaki parçaları bulur ve ölçer. Olmazsa kağıtta neyin eksik olduğunu söyler. kolEni: kollar ayrı kağıttaysa omzun genişliği; o zaman bu kağıtta kol aranmaz. boyundanYere: tam boy çizimde boynun yerden yüksekliği. */
export function kagitOku(h: Ham, kolEni = 0, boyundanYere = Infinity): { olcu: KagitOlcusu; etiket: Uint16Array; no: Record<string, number> } | string[] {
  const { etiket, l } = kumeler(h), no: Partial<Record<ParcaAdi, { no: number; kutu: Kutu }>> = {}, adlar = Object.keys(YERLER) as ParcaAdi[];
  const ciftler = adlar.flatMap((ad) => l.map((p) => ({ ad, p, uz: Math.hypot(((p.kutu.x + p.kutu.en / 2) / h.en) * 1000 - YERLER[ad][0], (((p.kutu.y + p.kutu.boy / 2) / h.boy) * 1000 - YERLER[ad][1]) * 1.2) }))).filter((x) => x.uz < 150).sort((a, b) => a.uz - b.uz), alinan = new Set<number>();
  for (const { ad, p } of ciftler) if (!no[ad] && !alinan.has(p.no)) { no[ad] = p; alinan.add(p.no); }
  const AD: Partial<Record<ParcaAdi, string>> = { govde: 'gövde', rahat: 'eli rahat duran kol', yakinBacak: 'yakın bacak' }, eksik = (Object.keys(AD) as ParcaAdi[]).filter((a) => !no[a] && !(kolEni && a === 'rahat')).map((a) => AD[a]!); if (eksik.length) return eksik;
  const k = (ad: ParcaAdi) => kenarlar(h, etiket, no[ad]!.no, no[ad]!.kutu), kollar: Partial<Record<El, UzuvOlcusu>> = {}; let omuzEni = kolEni;
  if (!kolEni) { const kr = k('rahat'), rahat = kolOlc(no.rahat!.kutu, kr), kolBoyu = rahat.uc[1] - rahat.kok[1]; kollar.rahat = rahat; omuzEni = omzu(kr); for (const e of ELLER) if (e !== 'rahat' && no[e]) kollar[e] = kolOlc(no[e]!.kutu, k(e), kolBoyu); }
  const yakinBacak = bacakOlc(no.yakinBacak!.kutu, k('yakinBacak')), uzakBacak = no.uzakBacak ? bacakOlc(no.uzakBacak.kutu, k('uzakBacak')) : yakinBacak, br = k('yakinBacak');
  return { olcu: { govde: govdeOlc(no.govde!.kutu, k('govde'), omuzEni, enGenis(br, 0, br.sol.length * 0.2), boyundanYere - (yakinBacak.uc[1] - yakinBacak.kok[1] + yakinBacak.taban)), kollar, yakinBacak, uzakBacak }, etiket, no: Object.fromEntries(Object.entries(no).map(([a, v]) => [a, v.no])) };
}
