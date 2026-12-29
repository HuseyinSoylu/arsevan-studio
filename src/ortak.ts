/** Taslağın biçimi. Tarayıcı ve sunucu aynı tanımı okur; dosyadan veya istekten gelen bilinmeyen değer varsayılana döner. */
import type { HaritaParcasi } from './ses/harita.ts';
import type { Kelime } from './ses/kelime.ts';
import { DOGAL, type KuklaAyari } from './kukla/tur.ts';
import { BEN, bosMalzeme, bosOlan, DUYGULAR, ESYA_ISLERI, GUNLER, KADRAJLAR as SAHNE_KADRAJLARI, type Olan, SAHNE_SINIRI, type SahneMalzemesi, YAPILANLAR } from './cekim/sahne-tur.ts';
import { bosCekim, type CekimAyari, ISARETLER, KAMERALAR, type Kamera, NASILLAR, SEKILLER, type SetResmi } from './cekim/tur.ts';
export const EN = 720, BOY = 1280, HZ = 48_000;
export const FPS_LER = [24, 30] as const;
export type Fps = (typeof FPS_LER)[number];

export const CIZGILER = { ince: 'İnce', kalin: 'Kalın', titrek: 'Titrek' } as const;
export const RENKLER = { canli: 'Canlı', pastel: 'Soluk', mavi: 'Mavi', siyahBeyaz: 'Siyah beyaz' } as const;
export const ZEMINLER = { studyo: 'Stüdyo', oda: 'Oda', sokak: 'Sokak', gece: 'Gece', col: 'Çöl', dukkan: 'Dükkân', duz: 'Düz renk' } as const;
export const FONLAR = { hardal: 'Hardal', krem: 'Krem', mavi: 'Mavi', kirmizi: 'Kırmızı' } as const;
export const MIZACLAR = { sakin: 'Sakin', dogal: 'Doğal', coskulu: 'Coşkulu' } as const;
export const KADRAJLAR = { uzak: 'Boydan', orta: 'Belden yukarı', yakin: 'Yüze yakın' } as const;
export const HAREKETLER = { anlat: 'Anlatır', selam: 'El sallar', dusun: 'Düşünür', bekle: 'Elleri yanda durur' } as const;
/** Kurgunun havası. yok: kurgusuz, sade video. */
export const STILLER = { sakin: 'Sakin', hizli: 'Hızlı', komik: 'Komik' } as const;
export const GECISLER = { kesme: 'Düz', kagit: 'Kâğıt çevrilir', murekkep: 'Mürekkep siler', kay: 'Hızla kayar' } as const;
export const EFEKTLER = ['yok', 'tik', 'pat', 'zil', 'yay', 'sayfa', 'firca', 'ruzgar'] as const;
export type Efekt = (typeof EFEKTLER)[number];
export const YERLESIMLER = { yan: 'Yanında dursun', tam: 'Ekranı kaplasın' } as const;
/** Bir videodaki sahne sayısının üst sınırı. */
export const EN_COK_SAHNE = 5;
/** Karakterin bastığı yerin, motorun 1000 birimlik alanındaki yüksekliği. */
export const AYAK = 950;
/** Akıştaki ekran sayısı. */
export const EKRAN_SAYISI = 4;
/** Kullanıcının PNG katmanlarının karşılığı olan parçalar. Sıra, arkadan öne çizim sırasıdır. */
export const PARCALAR = {
  body: { ad: 'Gövde', gerek: true }, upperArmR: { ad: 'Sağ üst kol', gerek: false }, forearmR: { ad: 'Sağ ön kol ve el', gerek: false },
  upperArmL: { ad: 'Sol üst kol', gerek: false }, forearmL: { ad: 'Sol ön kol ve el', gerek: false }, head: { ad: 'Kafa', gerek: true },
  mouth: { ad: 'Açık ağız', gerek: true }, browR: { ad: 'Sağ kaş', gerek: false }, browL: { ad: 'Sol kaş', gerek: false },
} as const;
export type ParcaAdi = keyof typeof PARCALAR;
export const PARCA_SIRASI = Object.keys(PARCALAR) as ParcaAdi[];

export interface Ses { dosya: string; ad: string; sureMs: number; /** kaydedildiği andaki sahne metni; metin sonradan değişirse kullanıcı uyarılır */ metin: string;
  /** dosya, temizlenmiş ses mi */ temiz: boolean; /** sesin öbür hâli: temiz seçiliyse ham kayıt, ham seçiliyse temizlenmişi; temizlenmediyse boş */ oteki: { dosya: string; sureMs: number } | null; /** ham kayıttaki anların temiz sesteki yeri */ harita: HaritaParcasi[]; /** Programın seste duyduğu sözler, ham kaydın zamanıyla. Ekrandaki yazı değişince değişmez. Zamanlı söz için sahneKelimeleri kullanılır */ duyulan: Kelime[] }
/** Kullanıcının veya sohbetin bir cümlede değiştirdiği kurgu. Boş alanı program seçer. */
export interface Duzen { /** cümlenin bölümdeki sırası ve yazısı; yazı değişince ayar yine doğru cümlede kalır */ sira: number; metin: string; kadraj: Sahne['kadraj'] | ''; hareket: Sahne['hareket'] | ''; gecis: keyof typeof GECISLER | ''; efekt: Efekt | ''; vurgu: string; /** cümlede giren görsel */ resim: string; yer: keyof typeof YERLESIMLER; /** sohbetin istediği, henüz konmamış görselin tarifi */ tarif: string; /** "sahneler" klasöründeki özel sahnenin adı; doluysa görselin yerine o çizilir */ sahne: string; /** özel sahnenin ayarı, JSON */ ayar: string }
export interface Kurgu { stil: keyof typeof STILLER | 'yok'; /** kullanıcının seçtiği müzik; yoksa boş */ muzik: string; muzikAdi: string }
export interface Sahne { anlati: string; /** anlati'yi kişi yazmadı, program seste duydu */ sesten: boolean; gorsel: string; kadraj: keyof typeof KADRAJLAR; hareket: keyof typeof HAREKETLER; /** sahneye özel arka plan resmi */ resim: string; ses: Ses | null; duzen: Duzen[] }
export interface Katman { parca: ParcaAdi; dosya: string; ad: string; en: number; boy: number; /** eklem noktası, resim ölçüsüne oranla 0-1 */ x: number; y: number }
/** Tek resme çizilen ağız: ortası ve eni, resmin ölçüsüne oranla 0-1. */
export interface Agiz { x: number; y: number; en: number }
export type Cizim = { tur: 'hazir'; /** kahraman listesindeki ad; listede yoksa ilk kahraman gelir */ kim: string } | { tur: 'tek'; dosya: string; ad: string; en: number; boy: number; agiz: Agiz | null; /** resmin öbür hâli: arkası silinmişse silinmemişi, silinmemişse silinmişi; yoksa boş */ oteki: string; /** dosya, arkası silinmiş hâl mi */ silik: boolean } | { tur: 'katman'; katmanlar: Katman[] } | { /** aynı karakterin ağız ve poz çizimleri; hepsi aynı ölçüdedir */ tur: 'set'; resimler: SetResmi[]; en: number; boy: number } | { /** parçalı kukla; anahtar dosyanın işi, değer taslak klasöründeki adıdır */ tur: 'kukla'; dosyalar: KuklaDosyalari };
/** Kuklanın kağıtları ve kayıt dosyası. Ağız (parca-2) ve ifade (parca-3) kağıdı yoksa kukla ağzı kapalı ve sakin yüzle oynar; kol kağıdı (parca-4) yoksa kollar parca-1'den alınır. */
export const KUKLA_GEREKLI = ['boy-yan.png', 'parca-1.png', 'kukla.json'] as const, KUKLA_ISTEGE_BAGLI = ['parca-2.png', 'parca-3.png', 'parca-4.png'] as const;
export type KuklaDosyalari = Record<(typeof KUKLA_GEREKLI)[number], string> & Partial<Record<(typeof KUKLA_ISTEGE_BAGLI)[number], string>>;
/** Setteki çizimin ve çekimdeki pozun adı. */
export const POZ_ADI = /^[a-z0-9-]{1,40}$/;
/** Bir setteki poz ve bir videodaki çekim sayısının üst sınırı. */
export const EN_COK_POZ = 30, EN_COK_IFADE = 12, EN_COK_CEKIM = 80;
export interface Proje {
  surum: 2; id: string; guncel: string; adim: number; konu: string;
  karakter: { ad: string; gorunus: string; huy: string; /** "Karakterim" kaydırıcıları, 0-100; 50 doğal hâli */ ayar: KuklaAyari; /** çizimlerin kişinin klasöründeki yeri, "dosyalar/cem" gibi; bilinmiyorsa boş. Ad değişince değişmez */ klasor: string };
  tarz: { cizgi: keyof typeof CIZGILER; renk: keyof typeof RENKLER; zemin: keyof typeof ZEMINLER; fon: keyof typeof FONLAR; /** bütün sahnelerin arkasındaki kendi resmi; boşsa zemin çizilir */ resim: string; /** çizim için serbest not */ not: string };
  mizac: keyof typeof MIZACLAR; cizim: Cizim; /** 1 ile EN_COK_SAHNE arası */ sahneler: Sahne[]; fps: Fps; kurgu: Kurgu;
  /** Hazır kahraman seçiliyken kullanıcının kendi kahramanı burada durur; kartına basınca geri gelir. */ kendi: { ad: string; /** resmi henüz yoksa boş */ cizim: Cizim | null } | null; /** kullanıcının koyduğu son arka plan resmi; hazır yer seçilince de durur */ arka: string;
  /** Sahnenin mekânları, eşyaları ve yan karakterleri; yalnız kuklalı karakterde kullanılır. */ malzeme: SahneMalzemesi;
  /** Çekim listesi. Doluysa veya çizim set ya da kukla ise video çekim çekim kurulur. */ cekimler: CekimAyari[];
}
export const SINIR = { ad: 60, metin: 600, konu: 500, anlati: 1200, wav: 50e6, png: 15e6, sesMs: 60_000 };
/** Taslak klasöründeki dosya. json yalnız kukla ile başlar; proje.json bu yoldan okunup yazılamaz. */
export const DOSYA_ADI = /^(?:[a-z0-9-]{1,60}\.(?:wav|png)|kukla[a-z0-9-]{0,55}\.json)$/;
export const TASLAK_ID = /^[a-z0-9]{10,32}$/;

type N = Record<string, unknown>;
export const nesne = (v: unknown): N => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as N) : {});
const yazi = (v: unknown, enCok: number) => (typeof v === 'string' ? v.slice(0, enCok) : '');
const sec = <T extends object>(tablo: T, v: unknown, yedek: keyof T): keyof T => (typeof v === 'string' && Object.hasOwn(tablo, v) ? (v as keyof T) : yedek);
const sayi = (v: unknown, a: number, b: number, yedek: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : yedek);
/** Eksik, sayı olmayan veya 0-100 dışındaki değer doğal hâle döner. */
const ayarCoz = (v: unknown): KuklaAyari => { const x = nesne(v), al = (ad: keyof KuklaAyari) => { const n = x[ad]; return typeof n === 'number' && n >= 0 && n <= 100 ? Math.round(n) : DOGAL[ad]; }; return { hiz: al('hiz'), canlilik: al('canlilik'), elHareketi: al('elHareketi'), basHareketi: al('basHareketi') }; };
const dosya = (v: unknown, uzanti: 'wav' | 'png' | 'json') => (typeof v === 'string' && DOSYA_ADI.test(v) && v.endsWith(uzanti) ? v : '');

const haritaCoz = (v: unknown): HaritaParcasi[] => (Array.isArray(v) ? v : []).slice(0, 200).flatMap((p): HaritaParcasi[] => (Array.isArray(p) && p.length === 3 && p.every((n) => typeof n === 'number' && n >= 0 && n <= SINIR.sesMs + 1000) ? [p as HaritaParcasi] : []));
const duyulanCoz = (v: unknown): Kelime[] => (Array.isArray(v) ? v : []).slice(0, 600).flatMap((k): Kelime[] => { const x = nesne(k), soz = yazi(x.soz, 60).trim(), bas = sayi(x.bas, 0, SINIR.sesMs + 1000, -1); return soz && bas >= 0 ? [{ soz, bas, son: Math.max(bas, sayi(x.son, 0, SINIR.sesMs + 1000, bas)) }] : []; });
const sesSuresi = (v: unknown) => sayi(v, 0, SINIR.sesMs + 1000, 0);
/** Temizleme gelmeden önce saklanan seslerde yeni alanlar boştur; ses olduğu gibi açılır. */
function sesCoz(v: unknown): Ses | null {
  const x = nesne(v), d = dosya(x.dosya, 'wav'), sureMs = sesSuresi(x.sureMs), o = nesne(x.oteki), od = dosya(o.dosya, 'wav'), os = sesSuresi(o.sureMs), oteki = od && os > 0 ? { dosya: od, sureMs: os } : null;
  return d && sureMs > 0 ? { dosya: d, ad: yazi(x.ad, 200), sureMs, metin: yazi(x.metin, SINIR.anlati), temiz: !!oteki && x.temiz === true, oteki, harita: oteki ? haritaCoz(x.harita) : [], duyulan: duyulanCoz(x.duyulan) } : null;
}
export const bosDuzen = (sira: number, metin: string): Duzen => ({ sira, metin, kadraj: '', hareket: '', gecis: '', efekt: '', vurgu: '', resim: '', yer: 'yan', tarif: '', sahne: '', ayar: '' });
const secBos = <T extends object>(tablo: T, v: unknown): keyof T | '' => (typeof v === 'string' && Object.hasOwn(tablo, v) ? (v as keyof T) : '');
export function duzenCoz(v: unknown): Duzen { const x = nesne(v); return { sira: Math.round(sayi(x.sira, 0, 400, 0)), metin: yazi(x.metin, SINIR.anlati), kadraj: secBos(KADRAJLAR, x.kadraj), hareket: secBos(HAREKETLER, x.hareket), gecis: secBos(GECISLER, x.gecis), efekt: EFEKTLER.find((e) => e === x.efekt) ?? '', vurgu: yazi(x.vurgu, 60), resim: dosya(x.resim, 'png'), yer: sec(YERLESIMLER, x.yer, 'yan'), tarif: yazi(x.tarif, SINIR.metin), sahne: typeof x.sahne === 'string' && /^[a-z0-9-]{1,40}$/.test(x.sahne) ? x.sahne : '', ayar: yazi(x.ayar, 4000) }; }
function sahneCoz(v: unknown): Sahne {
  const x = nesne(v); return { duzen: (Array.isArray(x.duzen) ? x.duzen : []).slice(0, 400).map(duzenCoz), anlati: yazi(x.anlati, SINIR.anlati), sesten: x.sesten === true, gorsel: yazi(x.gorsel, SINIR.metin), kadraj: sec(KADRAJLAR, x.kadraj, 'uzak'), hareket: sec(HAREKETLER, x.hareket, 'anlat'), resim: dosya(x.resim, 'png'), ses: sesCoz(x.ses) };
}
export function cizimCoz(v: unknown): Cizim {
  const x = nesne(v), olcu = (k: N) => ({ en: sayi(k.en, 16, 4096, 1000), boy: sayi(k.boy, 16, 4096, 1000) }), d = dosya(x.dosya, 'png');
  if (x.tur === 'tek' && d) { const a = nesne(x.agiz); return { tur: 'tek', dosya: d, ad: yazi(x.ad, 200), ...olcu(x), agiz: x.agiz ? { x: sayi(a.x, 0, 1, 0.5), y: sayi(a.y, 0, 1, 0.3), en: sayi(a.en, 0.02, 0.6, 0.15) } : null, oteki: dosya(x.oteki, 'png'), silik: x.silik === true }; }
  if (x.tur === 'set' && Array.isArray(x.resimler)) {
    const gorulen = new Set<string>(); let poz = 0, ifade = 0; const resimler = x.resimler.slice(0, 7 + EN_COK_POZ + EN_COK_IFADE).flatMap((h): SetResmi[] => {
      const k = nesne(h), kd = dosya(k.dosya, 'png'), ad = typeof k.ad === 'string' && POZ_ADI.test(k.ad) ? k.ad : '', sekil = (SEKILLER as readonly string[]).indexOf(ad), tur = k.tur === 'poz' ? 'poz' : k.tur === 'agiz' ? 'agiz' : k.tur === 'goz' ? 'goz' : k.tur === 'ifade' ? 'ifade' : 'kapali', iz = `${tur}/${ad}`;
      if (!kd || !ad || gorulen.has(iz) || (tur === 'kapali' && sekil !== 0) || (tur === 'agiz' && sekil < 1) || (tur === 'goz' && ad !== 'goz') || (tur === 'poz' && (sekil >= 0 || ad === 'goz' || ++poz > EN_COK_POZ)) || (tur === 'ifade' && ++ifade > EN_COK_IFADE)) return []; gorulen.add(iz); return [{ ad, tur, dosya: kd }];
    });
    if (gorulen.has('kapali/kapali')) return { tur: 'set', resimler, ...olcu(x) };
  }
  if (x.tur === 'kukla') {
    const l = nesne(x.dosyalar), al = (ad: string) => dosya(l[ad], ad.endsWith('.json') ? 'json' : 'png'); const dosyalar = Object.fromEntries([...KUKLA_GEREKLI, ...KUKLA_ISTEGE_BAGLI].flatMap((ad) => (al(ad) ? [[ad, al(ad)]] : []))) as KuklaDosyalari;
    if (KUKLA_GEREKLI.every((ad) => dosyalar[ad])) return { tur: 'kukla', dosyalar };
  }
  if (x.tur === 'katman' && Array.isArray(x.katmanlar)) {
    const gorulen = new Set<string>(), katmanlar = x.katmanlar.slice(0, 20).flatMap((h): Katman[] => {
      const k = nesne(h), kd = dosya(k.dosya, 'png'); if (!kd || typeof k.parca !== 'string' || !Object.hasOwn(PARCALAR, k.parca) || gorulen.has(k.parca)) return [];
      gorulen.add(k.parca); return [{ parca: k.parca as ParcaAdi, dosya: kd, ad: yazi(k.ad, 200), ...olcu(k), x: sayi(k.x, 0, 1, 0.5), y: sayi(k.y, 0, 1, 0.5) }];
    });
    if (katmanlar.length) return { tur: 'katman', katmanlar };
  }
  return { tur: 'hazir', kim: typeof x.kim === 'string' && /^[a-z0-9-]{1,40}$/.test(x.kim) ? x.kim : 'sevket' };
}
const kameraCoz = (v: unknown): Kamera | '' => KAMERALAR.find((k) => k === v) ?? '';
const odakCoz = (v: unknown): [number, number] | null => (Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && Number.isFinite(n)) ? [sayi(v[0], 0, 100, 50), sayi(v[1], 0, 100, 50)] : null);
/** Sözü olmayan çekim atılır. */
export function cekimCoz(v: unknown): CekimAyari | null {
  const x = nesne(v), soz = yazi(x.soz, 200).trim(), a = nesne(x.agizlar), s = nesne(x.sonra), n = nesne(x.ikinci), ikinciResim = dosya(n.resim, 'png'), nasil = NASILLAR.find((k) => k === n.nasil), sk = kameraCoz(s.kamera), so = odakCoz(s.odak); if (!soz) return null; const agizlar: CekimAyari['agizlar'] = {};
  for (const k of SEKILLER) if (k !== 'kapali') { const d = dosya(a[k], 'png'); if (d) agizlar[k] = d; }
  return { ...bosCekim(soz), resim: dosya(x.resim, 'png'), agizlar, poz: typeof x.poz === 'string' && POZ_ADI.test(x.poz) ? x.poz : '', arka: dosya(x.arka, 'png'), kamera: kameraCoz(x.kamera), odak: odakCoz(x.odak), vurgu: yazi(x.vurgu, 60), efekt: EFEKTLER.find((e) => e === x.efekt) ?? '', gecis: secBos(GECISLER, x.gecis), sonra: sk || so ? { kamera: sk || 'atla', odak: so } : null, ikinci: ikinciResim && nasil ? { resim: ikinciResim, nasil } : null, isaret: ISARETLER.find((k) => k === x.isaret) ?? '', ifade: typeof x.ifade === 'string' && POZ_ADI.test(x.ifade) ? x.ifade : '',
    mekan: adi(x.mekan), kadraj: birinden(SAHNE_KADRAJLARI, x.kadraj), bak: adi(x.bak), gun: birinden(GUNLER, x.gun), soyleyen: adi(x.soyleyen), olanlar: (Array.isArray(x.olanlar) ? x.olanlar : []).slice(0, SAHNE_SINIRI.olan).flatMap(olanCoz) };
}
const adi = (v: unknown) => (typeof v === 'string' && POZ_ADI.test(v) ? v : ''), birinden = <T extends string>(l: readonly T[], v: unknown): T | '' => l.find((k) => k === v) ?? '';
/** Kişisi de eşyası da olmayan iş atılır. */
function olanCoz(v: unknown): Olan[] {
  const x = nesne(v), kim = adi(x.kim), esya = adi(x.esya); return kim || esya ? [{ ...bosOlan(), an: yazi(x.an, 60).trim(), kim, yap: birinden(YAPILANLAR, x.yap), duygu: birinden(DUYGULAR, x.duygu), bak: adi(x.bak), esya, nasil: birinden(ESYA_ISLERI, x.nasil), nereden: adi(x.nereden), yer: typeof x.yer === 'number' && Number.isFinite(x.yer) ? sayi(x.yer, -30, 130, 50) : adi(x.yer) || null }] : [];
}
/** Dosyası veya adı bozuk malzeme atılır. */
function malzemeCoz(v: unknown): SahneMalzemesi {
  const x = nesne(v), m = bosMalzeme(), al = <T>(k: unknown, enCok: number, coz: (y: N) => T | null): Record<string, T> => Object.fromEntries(Object.entries(nesne(k)).filter(([ad]) => adi(ad) && ad !== BEN).flatMap(([ad, y]): [string, T][] => { const s = coz(nesne(y)); return s ? [[ad, s]] : []; }).slice(0, enCok)), goz = (n: unknown, en: number) => Math.round(sayi(n, 0, en, 0));
  m.mekanlar = al(x.mekanlar, SAHNE_SINIRI.mekan, (y) => { const resim = dosya(y.resim, 'png'); return resim ? { resim, yer: sayi(y.yer, 50, 90, 66), on: dosya(y.on, 'png') } : null; });
  m.esyalar = al(x.esyalar, SAHNE_SINIRI.esya, (y) => { const kagit = dosya(y.kagit, 'png'), sira = goz(y.sira, 4); return kagit && sira ? { kagit, sira, acik: goz(y.acik, 4), boy: sayi(y.boy, 3, 120, 20), buhar: y.buhar === true } : null; });
  m.yanlar = al(x.yanlar, SAHNE_SINIRI.yan, (y) => { const kagit = dosya(y.kagit, 'png'), sira = goz(y.sira, 2); return kagit && sira ? { kagit, sira, boy: sayi(y.boy, 30, 150, 90) } : null; }); return m;
}
/** Bu taslağın videosu çekim çekim mi kuruluyor? */
export const cekimliMi = (p: Pick<Proje, 'cekimler' | 'cizim'>) => p.cekimler.length > 0 || p.cizim.tur === 'set' || p.cizim.tur === 'kukla';
/** İlk sürümün altı adımının dört ekrandaki karşılığı. */
const ESKI_ADIM = [0, 1, 2, 2, 2, 3];
const bosMu = (s: Sahne) => !s.anlati.trim() && !s.gorsel.trim() && !s.resim && !s.ses;
export function projeCoz(v: unknown, id: string): Proje {
  const x = nesne(v), k = nesne(x.karakter), t = nesne(x.tarz), eski = x.surum === 1, adim = Math.round(sayi(x.adim, 0, eski ? 5 : EKRAN_SAYISI - 1, 0)), cizim = cizimCoz(x.cizim), ke = nesne(x.kendi), kendi = cizimCoz(ke.cizim), ku = nesne(x.kurgu), muzik = dosya(ku.muzik, 'wav');
  const sahneler = (Array.isArray(x.sahneler) ? x.sahneler : []).slice(0, EN_COK_SAHNE).map(sahneCoz); if (eski) while (sahneler.length && bosMu(sahneler.at(-1)!)) sahneler.pop();   // ilk sürüm hep üç sahne açardı
  // Kurgudan önce kaydedilmiş, sesi olan taslak sade kalır: kullanıcının bildiği video kendiliğinden değişmez
  const cekimler = (Array.isArray(x.cekimler) ? x.cekimler : []).slice(0, EN_COK_CEKIM).flatMap((c) => cekimCoz(c) ?? []), kurgu: Kurgu = { stil: !x.kurgu && cekimliMi({ cekimler, cizim }) ? 'komik' : ku.stil === 'yok' || (!x.kurgu && sahneler.some((s) => s.ses)) ? 'yok' : sec(STILLER, ku.stil, 'sakin'), muzik, muzikAdi: muzik ? yazi(ku.muzikAdi, 200) : '' };
  return {
    surum: 2, id, guncel: yazi(x.guncel, 40), adim: eski ? ESKI_ADIM[adim]! : adim, konu: yazi(x.konu, SINIR.konu),
    karakter: { ad: yazi(k.ad, SINIR.ad), gorunus: yazi(k.gorunus, SINIR.metin), huy: yazi(k.huy, SINIR.metin), ayar: ayarCoz(k.ayar), klasor: typeof k.klasor === 'string' && /^dosyalar\/[a-z0-9-]{1,50}$/.test(k.klasor) ? k.klasor : '' },
    tarz: { cizgi: sec(CIZGILER, t.cizgi, 'ince'), renk: sec(RENKLER, t.renk, 'canli'), zemin: sec(ZEMINLER, t.zemin, eski ? 'oda' : 'studyo'), fon: sec(FONLAR, t.fon, 'hardal'), resim: dosya(t.resim, 'png'), not: yazi(t.not, SINIR.metin) },
    mizac: sec(MIZACLAR, x.mizac, 'dogal'), cizim, sahneler: sahneler.length ? sahneler : [bosSahne()], fps: x.fps === 30 ? 30 : 24, kurgu,
    kendi: cizim.tur === 'hazir' && (kendi.tur !== 'hazir' || yazi(ke.ad, 1)) ? { ad: yazi(ke.ad, SINIR.ad), cizim: kendi.tur === 'hazir' ? null : kendi } : null, arka: dosya(x.arka, 'png') || dosya(t.resim, 'png'),
    cekimler, malzeme: malzemeCoz(x.malzeme),
  };
}
/** Çizimi değiştirir. Kullanıcının kendi kahramanı hazır olana geçince saklanır, adıyla birlikte geri gelir. */
export function kahramanSec(p: Proje, cizim: Cizim, ad: string) {
  if (cizim.tur === 'hazir' && p.cizim.tur !== 'hazir') p.kendi = { ad: p.karakter.ad, cizim: p.cizim }; if (cizim.tur !== 'hazir') p.kendi = null; p.cizim = cizim; p.karakter.ad = ad;
}
/** Yeni bölüm belden yukarı başlar: telefonda yüz ve eller görünür. Var olan taslağın kamerası değişmez. */
export const bosSahne = (): Sahne => ({ ...sahneCoz({}), kadraj: 'orta' });
/** Parça kağıtlı hazır kahramanda da mekân, eşya ve "Karakterim" ayarı videoyu değiştirir. Hiçbiri yoksa eski taslağın izi aynı kalır. */
const sahneliMi = ({ malzeme: m, karakter: { ayar } }: Proje) => [m.mekanlar, m.esyalar, m.yanlar].some((x) => Object.keys(x).length) || Object.values(ayar).some((x) => x !== 50);
/** Videonun içeriğini değiştiren her şeyin izi. Hangi ekranda durulduğu ve kayıt saati izi değiştirmez. */
export const icerikIzi = (p: Proje): string => { const l = p.sahneler.filter((s) => s.ses); return JSON.stringify([p.tarz, p.mizac, p.cizim, p.fps, ...(p.cekimler.length ? [p.cekimler] : []), ...(p.cizim.tur === 'kukla' || sahneliMi(p) ? [p.malzeme, p.karakter.ayar] : []), l.map((s) => [s.kadraj, s.hareket, s.resim, s.ses!.dosya]), ...(p.kurgu.stil === 'yok' ? [] : [p.kurgu.stil, p.kurgu.muzik, l.map((s) => [s.anlati.trim(), s.ses!.duyulan, s.duzen.map((d) => ({ ...d, tarif: '' }))])])]); };
