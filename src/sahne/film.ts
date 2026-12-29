/** Sesi olan sahneleri tek zaman çizgisine dizer: hangi karede hangi sahne var ve birleşik ses nedir. */
import { type Engel, type Kutu, YAZI, type Yazi, yaziCiz, yaziYeri } from '../kurgu/altyazi.ts';
import { GECIS_MS, gecisCiz } from '../kurgu/gecis.ts';
import { tamCiz, tamKutusu, yanCiz, yanKutusu } from '../kurgu/gorsel.ts';
import { zamanla } from '../kurgu/cumle.ts';
import { type Cekim, type FilmKurgusu, kurguKur } from '../kurgu/plan.ts';
import { ayarOku, ozelCiz, type OzelSahne, ozelTuval } from '../kurgu/ozel.ts';
import { miksle } from '../kurgu/ses.ts';
import { agizPlani } from '../cekim/agiz.ts';
import type { Oku, Sorun } from '../cekim/ac.ts';
import { agizDizisi, type CekimAraclari, cekimCiz as cekimliCiz, type CekimHazir, cekimHazirla } from '../cekim/ciz.ts';
import { kuklaAc } from '../cekim/kukla-ac.ts';
import { BAKIS, cekimPlani } from '../cekim/plan.ts';
import { oyunCiz, type OyunHazir, oyunHazirla, oyunYaziY } from '../cekim/sahne-ciz.ts';
import { esyaSesleri, sahnePlani, type SahnePlani } from '../cekim/sahne-plan.ts';
import type { Zarf } from '../ses/zarf.ts';
import { type CekimPlani, type PlanliCekim, SEKILLER } from '../cekim/tur.ts';
import { cekimleKurulur, hazirKukla, kuklaMi, setPozlari } from '../kahramanlar.ts';
import { BOY, EN, HZ, type Fps, type Kurgu, type Proje, type Sahne } from '../ortak.ts';
import type { Oyuncu } from '../rig/index.ts';
import { type Cizer, elKutulari, kafaKutusu, karakterYeri, ONCE, renkVer, sahneKaresi, type SahneSesi, SONRA } from './ciz.ts';
import { bolumPlani, pozKur } from './poz.ts';
import { kis, yumusak } from './zaman.ts';
import { sahneYeri, zeminCiz } from './zemin.ts';

export interface FilmSahnesi { sahne: Sahne; ses: SahneSesi; resim: CanvasImageSource | null; /** cümlelerde giren görseller, dosya adıyla */ gorseller?: ReadonlyMap<string, CanvasImageSource>; /** cümlelerdeki özel sahneler, adıyla */ ozeller?: ReadonlyMap<string, OzelSahne> }
export interface Film { fps: Fps; kareler: number; /** her sahnenin ilk karesi */ ilk: number[]; pcm: Float32Array; sahneler: FilmSahnesi[]; kurgu: FilmKurgusu | null;
  /** çekimli filmin planı; öbür filmlerde boş */ cekim: CekimPlani | null; /** kare başına ağız şekli (SEKILLER sırası) */ agiz: Uint8Array | null; /** filmHazirla açar */ hazir: CekimHazir | null; /** açılamayan veya uymayan çizimler */ sorunlar: Sorun[];
  /** kuklalı filmde sahnenin planı ve kare başına ses gücü (0-1) */ sahne: { plan: SahnePlani; guc: Float32Array } | null; /** filmHazirla açar */ oyun: OyunHazir | null }
/** muzik: kullanıcının seçtiği müziğin sesi; kurgusuz videoda çalmaz. proje: çekim listesi ve karakterin seti buradan okunur; verilmezse film çekimsiz kurulur. */
export function filmKur(sahneler: FilmSahnesi[], fps: Fps, kurgu?: Kurgu, muzik: Float32Array | null = null, proje?: Pick<Proje, 'cekimler' | 'cizim'>): Film {
  const kuklali = !!proje && kuklaMi(proje.cizim);
  const ilk: number[] = []; let kareler = 0; for (const { ses } of sahneler) { ilk.push(kareler); kareler += sahneKaresi(ses.pcm, fps); }
  const ms = (kare: number) => (kare * 1000) / fps, sesBas = (i: number) => ms(ilk[i]!) + ONCE, pozlar = proje ? setPozlari(proje.cizim) : null, cekimli = !!proje && !!sahneler.length && cekimleKurulur(proje, sahneler.map((x) => x.sahne), pozlar), sesUzunlugu = ms(kareler);
  const sozler = cekimli ? sahneler.flatMap((x, i) => sozBul(x).map((k) => ({ soz: k.kelime, bas: k.basMs + sesBas(i), son: k.bitMs + sesBas(i) }))) : [], cekim = cekimli ? cekimPlani(sozler, proje.cekimler, pozlar ?? [], sesUzunlugu, kurgu?.stil ?? 'komik') : null; if (cekim) kareler = Math.max(kareler, Math.ceil(((cekim.cekimler.at(-1)?.son ?? 0) * fps) / 1000)); else if (sahneler.length) kareler += Math.ceil(((BAKIS - SONRA) * fps) / 1000);
  const pcm = new Float32Array((kareler / fps) * HZ), zarflar = sahneler.map((x, i) => ({ basMs: sesBas(i), zarf: x.ses.zarf })); sahneler.forEach(({ ses }, i) => pcm.set(ses.pcm, (ilk[i]! / fps) * HZ + (ONCE / 1000) * HZ));
  if (cekim) {
    const guc = sesGucu(pcm), agiz = agizPlani(sozler, guc, ms(kareler), fps), sahne = kuklali ? { plan: sahnePlani(sozler, proje!.cekimler, ms(kareler)), guc: Float32Array.from({ length: kareler }, (_, i) => kis(guc(ms(i)) / 0.16)) } : null; if (sahne) { cekim.efektler = [...cekim.efektler, ...esyaSesleri(sahne.plan)].sort((a, b) => a.ms - b.ms); cekim.bulunamayan.push(...sahne.plan.bulunamayan); }
    sahneler.forEach((x, i) => { if (!sozBul(x).length) sestenKonus(x.ses.zarf, sesBas(i), ilk[i]!, ilk[i + 1] ?? kareler, agiz, sozler.length ? agizPlani([], guc, ms(kareler), fps) : agiz, ms, sahne?.plan); });
    miksle(pcm, cekim.efektler, kurgu?.muzik ? muzik : null, zarflar); return { fps, kareler, ilk, pcm, sahneler, kurgu: null, cekim, agiz, hazir: null, sorunlar: [], sahne, oyun: null };
  }
  const k = kurgu ? kurguKur(sahneler.map((x, i) => ({ sahne: x.sahne, zarf: x.ses.zarf, kelimeler: x.ses.kelimeler ?? null, sesBas: sesBas(i), bas: ms(ilk[i]!), son: ms(ilk[i + 1] ?? kareler), resimVar: (ad) => !!x.gorseller?.has(ad), ozelVar: (ad) => !!x.ozeller?.has(ad) })), kurgu) : null; if (k) miksle(pcm, k.efektler, kurgu!.muzik ? muzik : null, zarflar); return { fps, kareler, ilk, pcm, sahneler, kurgu: k, cekim: null, agiz: null, hazir: null, sorunlar: [], sahne: null, oyun: null };
}
/** Yazıya dökülmemiş kayıtta da karakter konuşur: ağzın şekli ses gücünden, konuşulan aralıklar açık ağızdan, vurgular hece vuruşlarından gelir. ilk ve son: bölümün kareleri. */
function sestenKonus({ vuruslar }: Zarf, sesBas: number, ilk: number, son: number, agiz: Uint8Array, sesten: Uint8Array, ms: (kare: number) => number, plan?: SahnePlani): void {
  if (sesten !== agiz) agiz.set(sesten.subarray(ilk, son), ilk); if (!plan) return; const l: [number, number][] = []; for (let k = ilk; k < son; k++) if (agiz[k]) { const p = l.at(-1); if (p && ms(k) - p[1] < 220) p[1] = ms(k + 1); else l.push([ms(k), ms(k + 1)]); }
  plan.parcalar.push(...l); plan.parcalar.sort((a, b) => a[0] - b[0]); let once = -Infinity; for (const v of vuruslar) if (v - once >= 650) { plan.vurgular.push(v + sesBas); once = v; } plan.vurgular.sort((a, b) => a - b);
}
/** Sahnede söylenen sözler. Kayıt yazıya dökülmediyse yazılan metin sesteki duraklara oturur; metin de yoksa boştur. */
const sozBul = ({ sahne, ses }: FilmSahnesi) => (ses.kelimeler?.length ? ses.kelimeler : zamanla(sahne.anlati, ses.zarf, null).flatMap((c) => c.kelimeler));
/** Sesin o andaki gücü (10 ms). */
const sesGucu = (pcm: Float32Array) => (ms: number): number => { const n = HZ / 100, b = Math.max(0, Math.round((ms / 1000) * HZ - n / 2)), s = Math.min(pcm.length, b + n); let t = 0; for (let i = b; i < s; i++) t += pcm[i]! ** 2; return s > b ? Math.sqrt(t / (s - b)) : 0; };
/** Çekimlerin resimlerini ve ağız yamalarını açar. Açılamayan ve uymayan çizimler film.sorunlar alanındadır. Çekimsiz filmde film olduğu gibi döner. */
export async function filmHazirla(film: Film, proje: Proje, oku: Oku): Promise<Film> {
  if (!film.cekim) return film; let arka = (film.sahneler.find((x) => x.resim)?.resim ?? null) as ImageBitmap | HTMLCanvasElement | null; if (!arka && setPozlari(proje.cizim)) { arka = document.createElement('canvas'); arka.width = 1.5 * EN; arka.height = 1.5 * BOY; const c = arka.getContext('2d')!; c.scale(1.5, 1.5); zeminCiz(c, proje.tarz); }
  film.hazir = await cekimHazirla(film.cekim, proje.cizim, oku, arka); film.sorunlar = film.hazir.sorunlar;
  if (film.sahne) {
    const kukla = proje.cizim.tur === 'kukla' ? await kuklaAc(proje.cizim, oku) : proje.cizim.tur === 'hazir' ? await hazirKukla(proje.cizim.kim) : null; if (!kukla) throw new Error('Kuklanın kağıtları eksik.'); const { plan, guc } = film.sahne, kare = (ms: number) => Math.min(film.kareler - 1, Math.max(0, Math.round((ms * film.fps) / 1000))), dizi = agizDizisi(kukla.baslar.get('sakin').agizlar, Array.from(film.agiz ?? [], (n) => SEKILLER[n] ?? 'kapali'), 2 * Math.max(1, Math.round(film.fps / 27)));
    film.oyun = await oyunHazirla({ kukla, plan, malzeme: proje.malzeme, ayar: proje.karakter.ayar, ikiEl: proje.cizim.tur === 'hazir' || (proje.cizim.tur === 'kukla' && !!proje.cizim.dosyalar['parca-4.png']), ses: { sekil: (ms) => dizi[kare(ms)] ?? 'kapali', guc: (ms) => guc[kare(ms)] ?? 0, vurgular: plan.vurgular, parcalar: plan.parcalar }, oku, yedek: arka!, yedekYer: sahneYeri(proje.tarz, film.sahneler.some((x) => x.resim)) }); film.sorunlar = [...film.sorunlar, ...film.oyun.sorunlar];
  }
  return film;
}
/** Kurgulu filmde eli en az 0,6 saniye kalkan cümlelerin sırası. */
export function elOynayan(f: Film, p: Gorunus, o: Pick<Oyuncu, 'beden'>): number[] {
  const k = f.kurgu; if (!k) return []; return k.cumleler.flatMap((c, i) => { const t = (f.ilk[c.sahne]! * 1000) / f.fps + ONCE, son = k.cumleler[i + 1]?.kes ?? (f.kareler * 1000) / f.fps, l = bolumPlani(f.sahneler[c.sahne]!.ses.zarf, k.bolumler[c.sahne]!, p.mizac, o.beden).jestler; return l.reduce((s, j) => s + Math.max(0, Math.min(son, j.son + t) - Math.max(c.kes, j.bas + t)), 0) >= 600 ? [i] : []; });
}
export const sahneNo = (f: Film, kare: number) => f.ilk.findLastIndex((i) => kare >= i);
type Gorunus = Pick<Proje, 'tarz' | 'mizac'>;
export function filmCiz(c: CanvasRenderingContext2D, z: Cizer, f: Film, kare: number, p: Gorunus, o: Oyuncu) {
  if (f.cekim) { cekimliKare(c, z, f, f.cekim, kare, p, o); return; }
  if (f.kurgu) { kurguCiz(c, z, f, f.kurgu, kare, p, o); return; }
  const i = Math.max(0, sahneNo(f, kare)), { sahne, ses, resim } = f.sahneler[i]!; z.ciz(c, p, sahne, o, { ses, sesMs: ((kare - f.ilk[i]!) * 1000) / f.fps - ONCE, sureMs: (ses.pcm.length / HZ) * 1000, tamMs: (kare * 1000) / f.fps, resim });
}

/** Çekimli filmin karesi. Karakterin seti yoksa onu eski yol çizer: kolları durur, nefes alır ve başı hafifçe oynar. */
function cekimliKare(c: CanvasRenderingContext2D, z: Cizer, f: Film, plan: CekimPlani, kare: number, p: Gorunus, o: Oyuncu) {
  const h = (f.hazir ??= { set: null, sahneler: new Map(), arkalar: new Map(), sorunlar: [] }); h.set ??= o.set ?? null;
  const bicim = (x: PlanliCekim) => ({ kadraj: x.kadraj, hareket: 'bekle' }) as const, arka = (no: number, ms: number) => h.arkalar.get(no)?.resim ?? f.sahneler[Math.max(0, sahneNo(f, (ms * f.fps) / 1000))]!.resim, araclar: CekimAraclari = {
    sekil: (k) => SEKILLER[f.agiz?.[k] ?? 0] ?? 'kapali', sakin: true,
    eskiKarakter: (y, x, no, ms) => { if (f.oyun) { oyunCiz(y, f.oyun, ms); return; } const i = Math.max(0, sahneNo(f, (ms * f.fps) / 1000)); z.ciz(y, p, bicim(x), o, { ses: f.sahneler[i]!.ses, sesMs: ms - (f.ilk[i]! * 1000) / f.fps - ONCE, sureMs: 1, tamMs: ms, resim: arka(no, ms), kurgu: { bolumler: [], yakin: 1 + 0.05 * kis((ms - x.bas) / Math.max(1500, x.son - x.bas)), gorsel: null } }); },
    ...(f.oyun && { yaziY: (a: Yazi) => oyunYaziY(f.oyun!, a) }),
    eskiYuz: (x, no) => { if (f.oyun) return [EN / 2, 300, 1, 1]; const y = karakterYeri(p.tarz, bicim(x), !!arka(no, x.bas), o, null), [a, b, e, g] = kafaKutusu(o); return [y.x + a * y.olcek, y.y + b * y.olcek, e * y.olcek, g * y.olcek]; },
  }; cekimliCiz(c, h, plan, kare, f.fps, araclar); if (h.set || f.oyun || plan.cekimler.some((x) => x.tur === 'sahne')) renkVer(c, p.tarz.renk);
}
/** Yüze atılınca büyütme: belden yukarıdan yüze yakına iner. */
const atilma = (x: Cekim) => (x.atil < 0 ? 1 : x.kadraj === 'orta' ? 1.5 : 1.25);
/** Kameranın o andaki büyütmesi: çekim boyunca yavaş yaklaşır; hızlı kurguda kesmede küçük bir vuruş, komikte yüze atılma vardır. */
function buyutme(k: FilmKurgusu, x: Cekim, ms: number): number {
  const u = kis((ms - x.bas) / Math.max(1500, x.son - x.bas)), vurus = x.gecis === 'kesme' && x.bas > 0 && !x.gorsel ? Math.exp(-(ms - x.bas) / 110) : 0; let y = k.stil === 'sakin' ? 1 + 0.035 * u : k.stil === 'hizli' ? 1 + 0.03 * u + 0.045 * vurus : 1 + 0.02 * u; if (x.atil >= 0 && ms >= x.atil) y *= 1 + (atilma(x) - 1) * yumusak(0, 130, ms - x.atil); return y;
}
interface Yan { eski: HTMLCanvasElement; yeni: HTMLCanvasElement; /** eski karede hangi filmin hangi çekimi duruyor */ film: Film | null; no: number }
const yanlar = new WeakMap<Cizer, Yan>(), yerler = new WeakMap<Film, Map<string, number>>(); /** Geçişte duran kare, videonun kendi ölçüsünde saklanır; küçük saklansa geçiş bulanık olurdu. */ const tuvalAc = ({ width, height }: HTMLCanvasElement) => { const t = document.createElement('canvas'); t.width = width; t.height = height; return t; };
/** Çekimin görseli; özel sahneyse o anın karesi. ms verilmezse yalnız ölçüsü gerekir. */
function gorselAl(f: Film, k: FilmKurgusu, x: Cekim, ms?: number, altyazi: { ust: number; alt: number } | null = null, olcek = 1): CanvasImageSource | null {
  const g = x.gorsel, s = f.sahneler[x.sahne]!; if (!g) return null; if (!g.ozel) return s.gorseller?.get(g.resim) ?? null; const o = s.ozeller?.get(g.ozel.ad); if (!o) return null; if (ms === undefined) return ozelTuval(g.yer);
  return ozelCiz(o, g.yer, ayarOku(o, g.ozel.ayar), ms - x.bas, x.son - x.bas, k.cumleler.flatMap((c) => c.kelimeler).filter((w) => w.basMs >= x.bas - 1 && w.basMs < x.son).map((w) => ({ kelime: w.kelime, bas: (w.basMs - x.bas) / 1000, son: (w.bitMs - x.bas) / 1000 })), g.yer === 'yan' ? '' : g.yon > 0 ? 'sol' : 'sag', altyazi, olcek);
}
function cekimCiz(c: CanvasRenderingContext2D, z: Cizer, f: Film, k: FilmKurgusu, x: Cekim, ms: number, p: Gorunus, o: Oyuncu) {
  const { ses, resim } = f.sahneler[x.sahne]!, g = x.gorsel, yaziY = g?.ozel && g.yer === 'tam' && k.yazilar.some((s) => s.bas < x.son && s.son > x.bas) ? yaziYuksekligi(f, k, k.cekimler.indexOf(x), p, o) : 0, r = gorselAl(f, k, x, ms, yaziY ? { ust: yaziY - YAZI.satir - 14, alt: yaziY + YAZI.satir + 14 } : null, c.canvas.width / EN), gecen = ms - x.bas;
  z.ciz(c, p, x, o, { ses, sesMs: ms - (f.ilk[x.sahne]! * 1000) / f.fps - ONCE, sureMs: 1, tamMs: ms, resim, kurgu: { bolumler: k.bolumler[x.sahne]!, yakin: buyutme(k, x, ms), gorsel: g && r ? { yer: g.yer, yon: g.yon, bakis: yumusak(80, 420, gecen), ciz: (y) => (g.yer === 'yan' ? yanCiz(y, r, g.yon, gecen) : tamCiz(y, r, gecen)) } : null } });
}
/** Çekim boyunca yazının durduğu yer. Yüzün, ellerin ve görselin kutularına bakar; çekim içinde yer değiştirmez. */
function yaziYuksekligi(f: Film, k: FilmKurgusu, no: number, p: Gorunus, o: Oyuncu): number {
  const ad = `${no}/${JSON.stringify([p.tarz, p.mizac])}`; let m = yerler.get(f); if (!m) yerler.set(f, (m = new Map())); const eski = m.get(ad); if (eski !== undefined) return eski;
  const x = k.cekimler[no]!, { ses, resim } = f.sahneler[x.sahne]!, t0 = (f.ilk[x.sahne]! * 1000) / f.fps + ONCE, g = x.gorsel, r = gorselAl(f, k, x), yer = karakterYeri(p.tarz, x, !!resim, o, g && r ? { bolumler: [], yakin: 1, gorsel: { yer: g.yer, yon: g.yon, bakis: 1, ciz: () => undefined } } : null), son = atilma(x) * 1.04, yuzY = yer.y + o.yuz * yer.olcek;
  /** Karakterin alanındaki kutunun ekrandaki yeri; kameranın en yakın hâline göre. */
  const ekranda = ([a, b, e, h]: readonly [number, number, number, number], pay: number): Kutu => { const X = (v: number) => EN / 2 + (yer.x + v * yer.olcek - EN / 2) * son, Y = (v: number) => yuzY + (yer.y + v * yer.olcek - yuzY) * son; return [X(a) - pay, Y(b) - pay, X(a + e) - X(a) + 2 * pay, Y(b + h) - Y(b) + 2 * pay]; };
  const engeller: Engel[] = [{ kutu: ekranda(kafaKutusu(o), 6), agir: 9 }], adim = Math.max(250, (x.son - x.bas) / 14); for (let ms = x.bas + 60; ms < x.son; ms += adim) for (const e of elKutulari(o, pozKur(ms - t0, ms, 1, ses.zarf, x.hareket, p.mizac, o.beden, k.bolumler[x.sahne]!))) engeller.push({ kutu: ekranda(e, 4), agir: 5 }); if (g && r) engeller.push({ kutu: g.yer === 'yan' ? yanKutusu(r, g.yon) : tamKutusu(r), agir: g.yer === 'yan' ? 9 : 1.5 });
  const harf = Math.max(8, ...k.yazilar.filter((s) => s.bas < x.son && s.son > x.bas).flatMap((s) => s.satirlar.map((h) => h.length))), y = yaziYeri(engeller, Math.min(YAZI.en, harf * YAZI.harf + 16)); m.set(ad, y); return y;
}
function kurguCiz(c: CanvasRenderingContext2D, z: Cizer, f: Film, k: FilmKurgusu, kare: number, p: Gorunus, o: Oyuncu) {
  const ms = (kare * 1000) / f.fps, no = Math.max(0, k.cekimler.findLastIndex((x) => ms >= x.bas - 0.5)), x = k.cekimler[no]!, once = k.cekimler[no - 1], sure = Math.min(GECIS_MS[x.gecis], (x.son - x.bas) * 0.7), t = sure ? (ms - x.bas + 1000 / f.fps) / sure : 1; cekimCiz(c, z, f, k, x, ms, p, o);
  if (once && t < 1) { let y = yanlar.get(z); if (!y) { yanlar.set(z, (y = { eski: tuvalAc(c.canvas), yeni: tuvalAc(c.canvas), film: null, no: -1 })); y.eski.getContext('2d')!.scale(c.canvas.width / EN, c.canvas.height / BOY); } if (y.film !== f || y.no !== no) { cekimCiz(y.eski.getContext('2d')!, z, f, k, once, x.bas - 1000 / f.fps, p, o); y.film = f; y.no = no; } const son = y; gecisCiz(c, x.gecis, t, y.eski, () => { const n = son.yeni.getContext('2d')!; n.drawImage(c.canvas, 0, 0); return son.yeni; }); }
  const yazi = k.yazilar.find((s) => ms >= s.bas && ms < s.son); if (yazi) yaziCiz(c, yazi, ms, yaziYuksekligi(f, k, no, p, o), k.stil === 'sakin');
}
