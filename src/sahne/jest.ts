/**
 * Konuşma jestlerinin planı. Sesten söz öbekleri bulunur; her öbekte değil, bazılarında bir el gövdenin önüne kalkar, öbek boyunca orada tutulur ve bırakılır.
 * Plan sesin tamamından bir kez kurulur ve yalnız sese, harekete ve mizaca bağlıdır: aynı kayıt hep aynı hareketi verir.
 */
import type { Proje, Sahne } from '../ortak.ts';
import type { Zarf } from '../ses/zarf.ts';
import { kis, rasgele } from './zaman.ts';

export type Yan = 'R' | 'L';
/** Kolun duruşu (derece). Dirsekte ve bilekte eksi değer eli gövdenin önüne getirir. kisa ve on: öne uzanınca kısalmış görünen üst kol ve ön kol boyu. */
export interface Durus { kol: number; dirsek: number; el: number; kisa: number; on: number }
/** Karakterin oynayan kolları ve kolunun boyuna göre ayarı. iki: iki elin üst üste binmeden birlikte kalktığı duruş; yoksa iki el birden kalkmaz. cene: düşünürken elin çeneye en çok yaklaştığı duruş. */
export interface Beden { R: boolean; L: boolean; yasak: JestAdi[]; iki: Durus | null; cene: Partial<Record<Yan, Durus>> }
/** t0 anında başlayıp sure kadar süren geçiş; sonunda kol d duruşundadır. */
export interface Anahtar { t0: number; sure: number; d: Durus }
export interface Obek { bas: number; son: number }
/** Kısa vurgu: tutulan elde, başta ve gövdede küçük hareket. */
export interface Vurgu { ms: number; guc: number }
export interface Plan { kol: Record<Yan, Anahtar[]>; vurgular: Vurgu[]; obekler: Obek[]; /** el sallama aralıkları */ salla: (Obek & { yan: Yan })[]; /** jestin sürdüğü aralıklar */ jestler: (Obek & { ad: string; yan: Yan | 'iki' })[] }

export const DINLENME: Durus = { kol: 8, dirsek: 6, el: 0, kisa: 1, on: 1 };
const durus = (kol: number, dirsek: number, el = 0, kisa = 1, on = 1): Durus => ({ kol, dirsek, el, kisa, on });
/** Konuşma jestleri. avuc: el karnın önünde açık. gogus: el göğse yakın. dik: ön kol yukarı, el omuz önünde. alcak: el kemer hizasında. iki: iki el birden. */
export const JESTLER = { alcak: durus(9, -74, 4, 1, 0.92), avuc: durus(11, -102, -6, 1, 0.92), gogus: durus(12, -126, -8, 0.95), dik: durus(15, -150, 6, 0.95), iki: durus(20, -100, -4, 1, 0.92) } as const;
export type JestAdi = keyof typeof JESTLER;
export const IKI_KOL: Beden = { R: true, L: true, yasak: [], iki: JESTLER.iki, cene: {} };
export const SELAM = durus(34, 126, 10), DUSUN = durus(4, -146, -6, 0.9, 1.1), DESTEK = durus(6, -84, 0, 1, 0.92);

interface Huy { /** iki jest arasında elin aşağıda kaldığı en az süre */ ara: [number, number]; tut: [number, number]; /** öbeği jestsiz geçme olasılığı */ atla: number; pay: Record<JestAdi, number>; /** kalkış ve iniş süresi */ kalk: number; in: number }
export const HUY: Record<Proje['mizac'], Huy> = {
  sakin: { ara: [2800, 4800], tut: [1300, 2300], atla: 0.25, pay: { alcak: 4, avuc: 3, gogus: 1, dik: 0, iki: 0 }, kalk: 900, in: 1150 },
  dogal: { ara: [1300, 2700], tut: [1300, 2500], atla: 0.12, pay: { alcak: 1.6, avuc: 3, gogus: 2, dik: 1.3, iki: 2 }, kalk: 780, in: 1000 },
  coskulu: { ara: [250, 900], tut: [1200, 2300], atla: 0, pay: { alcak: 0.6, avuc: 2.4, gogus: 2, dik: 2.2, iki: 2.8 }, kalk: 720, in: 920 },
};

/** Sesteki duraklardan söz öbekleri. Kısa nefes ve kapalı hece öbeği bölmez. */
export function obekBul(z: Zarf, ara = 280): Obek[] {
  const l: Obek[] = []; z.acik.forEach((a, i) => { if (a < 0.07) return; const ms = i * 10, o = l.at(-1); if (o && ms - o.son < ara) o.son = ms; else l.push({ bas: ms, son: ms }); }); return l.filter((o) => o.son - o.bas > 180);
}
/** Vuruşların yakınındaki en açık ağza göre gücü; yalnız çevresinden belirgin olanlar vurgudur. */
export function vurguBul(z: Zarf): Vurgu[] {
  const g = z.vuruslar.map((ms) => { let t = 0; for (let i = Math.floor(ms / 10); i < Math.min(z.acik.length, ms / 10 + 16); i++) t = Math.max(t, z.acik[i]!); return { ms, guc: t }; }), l: Vurgu[] = [];
  g.forEach((v, i) => { const c = g.slice(Math.max(0, i - 3), i + 4), ort = c.reduce((s, x) => s + x.guc, 0) / c.length, son = l.at(-1); if (v.guc < ort * 0.97) return; if (son && v.ms - son.ms < 480) return; l.push({ ms: v.ms, guc: kis(0.55 + 1.2 * (v.guc - ort)) }); }); return l;
}

/** Kurguda hareketi belli bir aralık. secili: el sallamayı veya düşünmeyi bu cümle için kişi seçti; o jest kısa cümlede de görünür. */
export interface Bolum extends Obek { hareket: Sahne['hareket']; secili?: boolean }
/** Kişinin seçtiği jestin kendi cümlesinin sonu ve elin en az ne zamana kadar kalkık duracağı. */
interface Secim { kendi: number; tut: number }
/** Jestin önceki bölümlerden taşıdığı iz: aynı jest art arda gelmesin, sağ ve sol sırayla değişmesin. */
interface Iz { ad: string; iki: number; oteki: number }
/** Jest kamera kesmesinde yarıda kalmaz, sonraki çekimde sürer. El yalnız hareket değişmeden, eller beklemeye geçmeden ve kamera yüze atılmadan önce iner. */
export function bolumluPlan(z: Zarf, bolumler: readonly Bolum[], mizac: Proje['mizac'], kollar: Beden = IKI_KOL): Plan {
  const p: Plan = { kol: { R: [], L: [] }, vurgular: vurguBul(z), obekler: obekBul(z), salla: [], jestler: [] }, iz: Iz = { ad: '', iki: 2, oteki: 2 }, gruplar: (Bolum & Secim & { /** art arda seçilen aynı hareket sürüyor */ suren: boolean })[] = []; let dusunSonu = -1e9, bitis = -1e9, ayri = true;
  for (const b of bolumler) {
    if (b.hareket === 'bekle') { ayri = true; continue; } const g = ayri ? undefined : gruplar.at(-1); ayri = false;
    if (g && b.secili && g.suren && b.hareket === g.hareket && b.son - g.bas < 9000) { g.son = g.kendi = b.son; g.tut = b.bas + 900; continue; }
    if (g && !b.secili && (b.hareket === g.hareket || (b.hareket === 'anlat' && (g.secili || g.hareket !== 'dusun')))) { g.son = b.son; g.suren = false; if (g.secili && b.hareket === g.hareket) g.kendi = b.son; continue; }
    gruplar.push({ ...b, kendi: b.son, tut: 0, suren: !!b.secili });
  }
  for (const b of gruplar) {
    const hareket = !b.secili && b.hareket === 'dusun' && b.bas < dusunSonu + 9000 ? 'anlat' : b.hareket, acik = z.acik.map((a, i) => (i * 10 >= b.bas && i * 10 < b.son ? a : 0)), x = planKur({ acik, vuruslar: z.vuruslar.filter((ms) => ms >= b.bas && ms < b.son) }, hareket, mizac, kollar, { bas: Math.max(b.bas, bitis), son: b.son - 90 }, b.secili ? b : null, iz);
    p.kol.R.push(...x.kol.R); p.kol.L.push(...x.kol.L); p.jestler.push(...x.jestler); p.salla.push(...x.salla); for (const j of x.jestler) { bitis = j.son + 260; if (j.ad === 'dusun') dusunSonu = j.son; }
  }
  return p;
}
/** Jest ayrılan yere sığsın diye kalkışı ve inişi birlikte kısaltır; el tut kadar yukarıda kalır. */
const sigdir = (yer: number, kalk: number, inis: number, tut: number, [enKalk, enIn]: readonly [number, number]) => { const oran = Math.min(1, (yer - tut) / (kalk + inis)); return [Math.max(enKalk, kalk * oran), Math.max(enIn, inis * oran)] as const; };
/** En kısa kalkış ve iniş (ms). Bundan hızlısında el fırlar. */
const EN_KISA = { anlat: [580, 740], selam: [600, 720], dusun: [640, 760] } as const;
/** Tek kolu ayrılan karakterde bütün jestler o koldadır. sinir: jestlerin dışına çıkamayacağı aralık; yalnız kişinin seçtiği jest, cümlesi çok kısaysa biraz taşar. */
export function planKur(z: Zarf, hareket: Sahne['hareket'], mizac: Proje['mizac'], kollar: Beden = IKI_KOL, sinir: Obek = { bas: -150, son: Infinity }, secim: Secim | null = null, iz: Iz = { ad: '', iki: 2, oteki: 2 }): Plan {
  const bul = (ara?: number) => { const l = obekBul(z, ara); return l.length || !secim ? l : [{ bas: sinir.bas + 250, son: Math.max(sinir.bas + 600, secim.kendi - 200) }]; }, obekler = bul(), vurgular = vurguBul(z), p: Plan = { kol: { R: [], L: [] }, vurgular, obekler, salla: [], jestler: [] }, h = HUY[mizac], ilk = obekler[0]; if (hareket === 'bekle' || !ilk || (!kollar.R && !kollar.L)) return p;
  const son = obekler.at(-1)!.son, bas: Yan = kollar.R ? 'R' : 'L', oteki: Yan = bas === 'R' ? 'L' : 'R', ikisi = kollar.R && kollar.L, ikiEl = kollar.iki, /** kurguda el, sözden sonraki duraktan yararlanıp iner */ kurguda = sinir.son < Infinity, bitecek = Math.min(son + (kurguda ? 1100 : 330), sinir.son), enGec = bitecek - h.in; let bos = -1e9, n = 0; const sayi = () => rasgele(Math.round(ilk.bas / 10) * 31 + n++ * 17 + 7), arasi = ([a, b]: readonly [number, number]) => a + (b - a) * sayi();
  /** Kolu kaldırır, tutar ve indirir. Döner: kolun yeniden aşağıda olduğu an. */
  const koy = (yanlar: Yan[], d: Durus | Durus[], t0: number, kalk: number, tutSonu: number, inis: number, ad: string, gec = 60) => { yanlar.forEach((y, i) => { const g = i * gec; p.kol[y].push({ t0: t0 + g, sure: kalk, d: Array.isArray(d) ? d[i]! : d }, { t0: tutSonu + g, sure: inis, d: DINLENME }); }); p.jestler.push({ bas: t0, son: tutSonu + inis, ad, yan: yanlar.length > 1 ? 'iki' : yanlar[0]! }); bos = tutSonu + inis + (yanlar.length - 1) * gec; };
  if (hareket === 'selam') {
    const t0 = Math.max(sinir.bas, ilk.bas - 250), yer = secim ? Math.max(1980, Math.min(secim.kendi, sinir.son) - t0) : sinir.son - t0, [kalk, inis] = sigdir(yer, 820, 1000, 680, EN_KISA.selam);
    if (yer >= 1980) { const bit = Math.max(t0 + kalk + 650, Math.min(t0 + 2040, Math.max(t0 + 1500, enGec), t0 + yer - inis), secim ? Math.min(secim.tut, t0 + yer - inis) : 0); p.salla.push({ bas: t0 + kalk - 180, son: bit - 50, yan: bas }); koy([bas], SELAM, t0, kalk, bit, inis, 'selam'); if (!secim) bos += 500; }
  }
  let dusunSonra = hareket === 'dusun' ? -1e9 : Infinity, dalgin = false;
  // Kısa nefesle ayrılan öbekler tek sözdür: el arada inmez. Bırakacağı an yine bir öbeğin sonudur
  for (const o of bul(700)) {
    let t = o.bas; while (true) {
      const basla = Math.max(t, bos + (!p.jestler.length ? 0 : secim && p.jestler.length === 1 && p.jestler[0]!.ad === hareket ? 60 : arasi(h.ara))), kalan = o.son - basla;
      if (hareket === 'dusun' && !(secim && dalgin) && o.bas >= dusunSonra && o.bas > bos + 300) {
        const t0 = Math.max(sinir.bas, o.bas - 200), yer = secim ? Math.max(2130, Math.min(secim.kendi + 250, sinir.son) - t0) : sinir.son - t0, gec = yer < 3400 ? 120 : 260, [kalk, inis] = sigdir(yer - gec, 900, 1050, 650, EN_KISA.dusun);
        if (yer >= 2130) { const tut = Math.max(t0 + kalk + 600, Math.min(Math.max(t0 + 2600, Math.min(o.son + 150, t0 + 3700)), Math.max(t0 + 1700, enGec), t0 + yer - inis - gec), secim ? Math.min(secim.tut, t0 + yer - inis - gec) : 0); koy(ikisi ? [bas, oteki] : [bas], [kollar.cene[bas] ?? DUSUN, DESTEK], t0, kalk, tut, inis, 'dusun', gec); dalgin = true; dusunSonra = tut + 11_000 + 3000 * sayi(); t = bos; continue; }
      }
      if (kalan < 600 || son - basla < 900) break; if (basla === o.bas && !(secim && p.jestler.length < 2) && sayi() < h.atla && basla - bos < 6000) break;
      // El, öbeğin başındaki belirgin bir hecede yerine varır; kalkış ondan önce başlar
      const inecek = vurgular.find((v) => v.ms >= basla + (basla === o.bas ? 250 : h.kalk) && v.ms < basla + 1500)?.ms ?? basla + h.kalk;
      let t0 = Math.max(basla === o.bas ? o.bas - 300 : basla, inecek - h.kalk, bos + 200, sinir.bas), kalk = h.kalk, inis = h.in, tutar = 800;
      if (t0 + kalk + tutar > enGec) { t0 = Math.max(basla === o.bas ? o.bas - 300 : basla, bos, sinir.bas); tutar = 700; const yer = bitecek - t0; if (!kurguda || yer < EN_KISA.anlat[0] + EN_KISA.anlat[1] + tutar) break; [kalk, inis] = sigdir(yer, kalk, inis, tutar, EN_KISA.anlat); }   // yer darsa hareket kısalır; kayıt biterken kol havada kalmaz
      const ad = sec(h.pay, sayi(), [iz.ad, ...kollar.yasak, ...(iz.iki < 3 || !ikisi || !ikiEl ? ['iki'] : [])]), iki = ad === 'iki', solda = !iki && ikisi && iz.oteki >= 2 && sayi() < 0.24, enAz = t0 + kalk + tutar, sonra = bitecek - inis;
      let bit = Math.max(enAz, Math.min(t0 + kalk + arasi(h.tut), o.son + 60)); const uc = obekler.find((x) => Math.abs(x.son + 60 - bit) < 650 && x.son + 60 >= enAz); if (uc) bit = uc.son + 60; bit = Math.min(bit, sonra);   // öbek yakında bitiyorsa el onunla birlikte iner
      const d = (iki && ikiEl) || JESTLER[ad], oyna = durus(d.kol + 3 * (sayi() - 0.5), d.dirsek + (iki ? 0 : 9) * (sayi() - 0.5), d.el + 6 * (sayi() - 0.5), d.kisa, d.on), yan = solda ? oteki : bas;
      // Uzun öbekte el inmeden bir kez yer değiştirir
      const uzat = Math.min(o.son, enGec) - bit > 1500 && !iki && sayi() < 0.45 ? sec({ ...h.pay, iki: 0 }, sayi(), [ad, ...kollar.yasak]) : null;
      if (uzat) { const ikinci = bit + 620 + arasi(h.tut) * 0.75; p.kol[yan].push({ t0, sure: kalk, d: oyna }, { t0: bit, sure: 620, d: JESTLER[uzat] }, { t0: Math.min(ikinci, Math.max(bit + 1400, o.son + 60), enGec), sure: h.in, d: DINLENME }); bos = p.kol[yan].at(-1)!.t0 + h.in; p.jestler.push({ bas: t0, son: bos, ad: `${ad}+${uzat}`, yan }); }
      else koy(iki ? [bas, oteki] : [yan], iki ? [oyna, { ...oyna, kol: oyna.kol + 2, dirsek: oyna.dirsek + 7 }] : oyna, t0, kalk, bit, inis, ad);
      iz.ad = uzat ?? ad; iz.iki = iki ? 0 : iz.iki + 1; iz.oteki = solda ? 0 : iz.oteki + 1; t = bos;
    }
  }
  return p;
}
function sec(pay: Record<JestAdi, number>, r: number, olmaz: string[]): JestAdi { const l = (Object.keys(pay) as JestAdi[]).filter((a) => pay[a] > 0 && !olmaz.includes(a)); let z = r * l.reduce((s, a) => s + pay[a], 0); for (const a of l) if ((z -= pay[a]) <= 0) return a; return l.at(-1) ?? 'avuc'; }

/** Yumuşak geçiş: hız iki uçta sıfırdır, tepeye ortadan biraz önce varır ve uzun yavaşlar. */
export const gecis = (x: number) => { const t = kis(x) ** 0.86; return t * t * (3 - 2 * t); };
/** Omuz önde gider, dirsek ve bilek arkadan gelir (ms). */
const GEC = { kol: 0, kisa: 40, on: 60, dirsek: 60, el: 150 } as const;
export function kolOku(l: Anahtar[], ms: number): Durus {
  const oku = (ad: keyof Durus): number => { const t = ms - GEC[ad]; let v = DINLENME[ad]; for (const a of l) { if (t <= a.t0) break; v += (a.d[ad] - v) * gecis((t - a.t0) / a.sure); } return v; };
  // Ön kol sarkıktan yataya geçerken izleyiciye doğru uzanır ve kısa görünür: el gövdenin önünden düz yukarı çıkar, yandan dolanmaz
  const dirsek = oku('dirsek'), one = 0.42 * Math.sin(Math.PI * kis((DINLENME.dirsek - dirsek) / 92)) ** 2 + 0.68 * Math.sin(Math.PI * kis((dirsek - DINLENME.dirsek) / 124)) ** 2; return { kol: oku('kol'), dirsek, el: oku('el'), kisa: oku('kisa'), on: oku('on') * (1 - one) };
}
/** Elin ne kadar kalkık olduğu, 0-1. */
export const kalkik = (d: Durus) => kis((DINLENME.dirsek - d.dirsek) / 70);
/** Küçük vuruş: hızlı iner, yavaş döner. */
export const darbe = (gecen: number, cik = 130, don = 380) => (gecen <= 0 || gecen >= cik + don ? 0 : gecen < cik ? gecis(gecen / cik) : 1 - gecis((gecen - cik) / don));
