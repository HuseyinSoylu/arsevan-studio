/** Videonun neresindeyiz, sıradaki iş kimde? Saf hesaptır: resim ve dosya açmaz. Sayfadaki "Sıradaki adım" kutusu da komutlar da bu işlevi kullanır. */
import type { AdimDurumu } from '../adim.ts';
import { DOSYALAR, KOL_KAGIDI } from '../kukla/kaynak.ts';
import { nesne, type Proje } from '../ortak.ts';
import { adYap } from './alan.ts';

/** Kişinin "dosyalar" klasöründeki bir dosya. yol: "dosyalar/cem/boy.png". boyut: bayt. an: son yazıldığı an (ms). */
export interface Dosya { yol: string; boyut: number; an: number }
/** Bir çizimin denetim sonucu. Dosya sonradan değiştiyse (boyut veya an tutmuyorsa) sonuç geçersizdir. */
export interface CizimDenetimi { boyut: number; an: number; /** kişiye söylenecek cümle; çizim tuttuysa boş */ neden: string; /** yardımcıya: ne tutmadı, nasıl düzelir */ ayrinti: string }
/** Karakterin klasöründeki denetim.json. Komutlar yazar, sayfa okur. */
export interface Denetim { surum: 1; cizimler: Record<string, CizimDenetimi>; /** kollar gövde kağıdında çizilmiş (eski düzen); ayrı kol kağıdı istenmez */ kollarGovdede: boolean; /** kodla çizilen kağıdın SVG'sinin izi; değişmeyen kağıt yeniden çizilmez */ kaynak?: Record<string, string> }
export const DENETIM_DOSYASI = 'denetim.json';
/** Kodla çizilen karakterin tarifi. Kağıtları "karakter-ciz" komutu bundan çıkarır. */
export const KARAKTER_DOSYASI = 'karakter.mjs';
/** Klasörde bu şablon varsa kağıtlar resim aracıyla çizilir; yoksa kodla. */
export const RESIMLE = 'kol-sablon.png';

/** Resim aracına yan duruşu çizdirmek için gereken iki resim; videoya girmezler. */
export const ILKLER = ['kapali.png', 'boy.png'] as const;
/** Yan duruştan sonra çizilen kağıtlar. */
export const KAGITLAR: readonly string[] = [DOSYALAR.govde, KOL_KAGIDI, DOSYALAR.agiz, DOSYALAR.ifade];
/** Karakterin bütün çizimleri, çizilme sırasıyla. */
export const CIZIMLER: readonly string[] = [...ILKLER, DOSYALAR.referans, ...KAGITLAR];

export const bosDenetim = (): Denetim => ({ surum: 1, cizimler: {}, kollarGovdede: false });
export function denetimCoz(ham: unknown): Denetim {
  const x = nesne(ham), d = bosDenetim(); if (x.surum !== 1) return d; d.kollarGovdede = x.kollarGovdede === true; const k = Object.entries(nesne(x.kaynak)).filter((y): y is [string, string] => typeof y[1] === 'string'); if (k.length) d.kaynak = Object.fromEntries(k);
  for (const [ad, v] of Object.entries(nesne(x.cizimler))) { const { boyut, an, neden, ayrinti } = nesne(v); if (typeof boyut === 'number' && typeof an === 'number' && typeof neden === 'string') d.cizimler[ad] = { boyut, an, neden, ayrinti: typeof ayrinti === 'string' ? ayrinti : '' }; } return d;
}

/** Çizimi süren karakterin adı. Komut veya sayfa karaktere ad verince "kendi" alanına yazılır, çizimler bitince boşalır. */
const surenAd = (p: Proje): string => (p.cizim.tur === 'hazir' && p.kendi && !p.kendi.cizim ? p.kendi.ad.trim() : '');
/** Karakterin çizimlerinin durduğu klasör, "dosyalar/cem" gibi. Çizimi başlatan komut adını kayda yazar; karakterin adı sonradan değişse de klasör değişmez. Kendi karakteri yoksa boş. */
export function karakterKlasoru(p: Proje): string { const ad = adYap(surenAd(p) || (p.cizim.tur === 'hazir' ? '' : p.karakter.ad)); return p.karakter.klasor || (ad && `dosyalar/${ad}`); }
/** Yeni karakterin klasörü. Aynı adda dolu klasör varsa o başka bir karakterindir, sonuna sayı eklenir. */
export function bosKlasor(ad: string, dosyalar: readonly Dosya[]): string { const kok = adYap(ad) || 'karakter', dolu = new Set(dosyalar.map((d) => d.yol.replaceAll('\\', '/').split('/')).filter((x) => x.length > 2).map((x) => x[1]!.toLowerCase())); let y = kok; for (let n = 2; dolu.has(y); n++) y = `${kok}-${n}`; return `dosyalar/${y}`; }

/** Yardımcının her videoda yazdığı dosyalar. */
export const VIDEO_DOSYALARI = { mekan: 'mjs', esya: 'mjs', yan: 'mjs', kurgu: 'json', senaryo: 'txt' } as const;
export type VideoDosyalari = Record<keyof typeof VIDEO_DOSYALARI, string>;
/** Bu videonun dosya adları, uzantısız. Önceki videonun dosyasının üzerine yazılmaz: "mekan" ondan kaldıysa "mekan-2" gelir. an: bu videonun açıldığı an.
 * Çizimde resmin yazıldığı ana bakılır; kopyalanan .mjs dosyası örneğin eski tarihini taşır. */
export function videoDosyalari(dosyalar: readonly Dosya[], an: number): VideoDosyalari {
  const eski = new Set(dosyalar.flatMap((x) => { const m = /^dosyalar\/([^/]+)\.(png|jpe?g|webp|json|txt)$/i.exec(x.yol.replaceAll('\\', '/')); return m && x.an < an ? [m[1]!.toLowerCase()] : []; }));
  return Object.fromEntries(Object.keys(VIDEO_DOSYALARI).map((kok) => { let y = kok; for (let n = 2; eski.has(y); n++) y = `${kok}-${n}`; return [kok, `dosyalar/${y}`]; })) as VideoDosyalari;
}

export type CizimHali = 'yok' | 'bakiliyor' | 'tamam' | 'bozuk';
export interface KlasorHali { /** beklenen çizimler, çizilme sırasıyla */ l: { ad: string; hal: CizimHali; dosya: Dosya | null; denetim: CizimDenetimi | null }[] }
/** Karakterin klasöründe hangi çizim var, hangisi tuttu? denetim: denetim.json içeriği, yoksa null. */
export function klasorHali(klasor: string, dosyalar: readonly Dosya[], denetim: unknown): KlasorHali {
  const d = denetimCoz(denetim), ust = `${klasor.toLowerCase()}/`, var_ = new Map(dosyalar.flatMap((x) => { const y = x.yol.replaceAll('\\', '/').toLowerCase(); return y.startsWith(ust) && !y.slice(ust.length).includes('/') ? [[y.slice(ust.length), x] as const] : []; }));
  // Sonraki çizim varsa onun referansı artık gerekmez; kişi karakterini yan duruştan başlatabilir
  const ilk = CIZIMLER.findIndex((ad, i) => i >= ILKLER.length && var_.has(ad)), l = CIZIMLER.filter((ad, i) => var_.has(ad) || !((i < ILKLER.length && (ilk >= 0 || !var_.has(RESIMLE))) || (ad === KOL_KAGIDI && d.kollarGovdede)));
  return { l: l.map((ad) => { const x = var_.get(ad) ?? null, y = d.cizimler[ad], gecerli = x && y && y.boyut === x.boyut && y.an === x.an ? y : null; return { ad, dosya: x, denetim: gecerli, hal: !x ? 'yok' : !gecerli ? 'bakiliyor' : gecerli.neden ? 'bozuk' : 'tamam' }; }) };
}

/** Projenin dışından gelen bilgi. video: son MP4 yok, taslaktan eski veya güncel. ayiklandi: tekrarlara bakıldı; ses yazıya dökülemese de yola devam edilir. */
export interface SiradaEki { video?: 'yok' | 'eski' | 'yeni'; ayiklandi?: boolean; /** karakter parça kağıtlarından oynuyor (kahramanlar.ts, kuklaMi); yazılmazsa hazır kahraman da öyle sayılır */ kukla?: boolean }
/** dosyalar: "dosyalar" klasörü ve alt klasörleri. denetim: karakterKlasoru(proje) içindeki denetim.json, yoksa null. */
export function siradakiAdim(proje: Proje, dosyalar: readonly Dosya[], denetim: unknown, ek: SiradaEki = {}): AdimDurumu {
  const y = (adim: AdimDurumu['adim'], kimde: AdimDurumu['kimde'], x: Partial<AdimDurumu> = {}): AdimDurumu => ({ adim, kimde, gelen: 0, toplam: 0, bozuk: [], yaz: '', ...x }), { cizim, sahneler: l } = proje, yazi = l.some((s) => s.anlati.trim()), sesi = l.some((s) => s.ses);
  if (ek.video === 'yeni') return y('video', 'kisi');
  if (surenAd(proje) && !sesi) {
    const h = klasorHali(karakterKlasoru(proje), dosyalar, denetim).l, bozuk = h.flatMap((x) => (x.hal === 'bozuk' ? [{ cizim: x.ad, neden: x.denetim!.neden }] : []));
    return y('cizim', 'yardimci', { gelen: h.filter((x) => x.hal === 'tamam' || x.hal === 'bakiliyor').length, toplam: h.length, bozuk, ...(h.some((x) => x.hal === 'bakiliyor') ? { bakiliyor: true } : {}) });
  }
  if (cizim.tur === 'tek' && !cizim.agiz) return y('karakter', 'kisi'); if (cizim.tur === 'hazir' && !yazi && !sesi && !proje.adim) return y('karakter', 'yardimci');
  if (!yazi && !sesi) return y('hikaye', 'yardimci'); if (l.some((s) => !s.ses && (s.anlati.trim() || !sesi))) return y('ses', 'kisi');
  // Ağzı oynayan tek resmin kurgusunu program kendisi kurar
  const kurgulu = proje.cekimler.length > 0 || l.some((s) => s.duzen.length > 0); if (!kurgulu && !ek.ayiklandi && l.some((s) => s.ses && !s.ses.duyulan.length)) return y('ses', 'yardimci');
  if (!kurgulu && (cizim.tur === 'set' || (ek.kukla ?? cizim.tur !== 'tek'))) return y('sahne', 'yardimci'); return y('video', 'yardimci');
}
