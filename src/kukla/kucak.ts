/** Büyük eşyayı iki kolla taşıma. Eller kutunun alt kenarını alttan tutar; kutu gövdenin önünde ve hep yataydır. Ölçüler kukla birimindedir: x karakterin baktığı yöne artı, y yukarı eksidir, (0,0) kökün yerdeki noktasıdır. */
import { ara } from '../sahne/zaman.ts';
import { type EldekiEsya, iskelet } from './ciz.ts';
import { BILEK } from './el.ts';
import { kalcaYuksekligi, kuklaPozu } from './poz.ts';
import type { KolPozu, Kukla, Nokta, Poz, Yan } from './tur.ts';
import { avuc, coz, git, kemik } from './uzuv.ts';

export interface BuyukEsya { en: number; boy: number }
/** taban: kutunun taban ortası, köke göre. */
export interface Kucak { z: Poz; taban: Nokta }
/** Bu enden geniş eşya tek elle tutulmaz, bu boydan yüksek eşya kaldırılmaz; karakterin boyuna oranla. */
const GENIS = 0.22, YUKSEK = 0.45;
/** Kutunun arka kenarı üst kolun önünde, yakın el o kenarın biraz önünde durur. Karakterin boyuna oranla. */
const KENAR = 0.046, TUTMA = 0.05, CENE_PAYI = 0.012;
/** Kolun açılabildiği en çok uzunluk, dirsek hep biraz kırıktır. */
const GERGIN = 0.975;
/** Taşırken ve yere inerken gövdenin eğimi, kalçanın inişi (ayaktaki kalça yüksekliğine oranla) ve geri kayması (boyuna oranla). Yere dizlerle inilir: gövde bundan çok eğilmez, giysisi katlanmaz. */
const TASI = { govde: -5, cok: 0.03, geri: -0.01 }, YER = { govde: 42, cok: 0.88, geri: -0.12 };
/** Elin yerdeki yönü: 0 aşağı, 90 öne. Parmaklar alt kenarın altından öne uzanır. */
const EL_YONU: Record<Yan, number> = { yakin: 62, uzak: 72 };

/** Kalça yere değmeden en çok ne kadar iner. */
const enAlt = (k: Kukla): number => Math.min(YER.cok, 1 - (k.yakinBacak.uyluk?.[2] ?? 0) / kalcaYuksekligi(k));
/** Gövdeyi taşıma duruşundan (0) yere inişe (1) götürür. İnerken önce dizler bükülür, sonra gövde eğilir; kalkarken önce gövde doğrulur. Baş ileri bakar. */
function egilt(k: Kukla, z: Poz, t: number, w = 1): Poz {
  const govde = ara(TASI.govde, YER.govde, t * t), cok = ara(TASI.cok, enAlt(k), 1 - (1 - t) ** 2), g = z.govde * 0.4 * Math.max(0, 1 - t) + govde; return { ...z, govde: ara(z.govde, g, w), bas: ara(z.bas, z.bas * 0.5 + (govde > 0 ? -1.12 : -0.5) * govde, w), kalcaY: z.kalcaY + cok * kalcaYuksekligi(k) * w, kalcaX: z.kalcaX + ara(TASI.geri, YER.geri, t) * k.boy * w, omuzKalk: ara(z.omuzKalk, -0.7, w), uzakOnde: false };
}
const EL = { yakin: 'sun', uzak: 'sun' } as const;
/** Açık elin avuçtan elin sırtına kalınlığı, boya oranı. Kutu yere değerken uzak el bu kadar yukarıda, kutunun arkasında kalır, kutu yükselince alt kenara iner; yerin altına girmez. */
const AVUC = 0.036, avucYeri = (k: Kukla, y: number): number => { const a = AVUC * k.boy; return y - a * Math.exp(y / (2 * a)); };
/** Tutan elin çizimi; yeni kol kağıdı yoksa gevşek el kullanılır. */
const elCizimi = (k: Kukla, yan: Yan) => (yan === 'yakin' ? (k.kollar[EL.yakin] ?? k.kollar.rahat) : (k.uzakKollar[EL.uzak] ?? k.uzakKollar.rahat));
/** Bileği sonuna kadar bükülü ön kol: dirsekten avuca uzaklık ve o doğrunun ön kolla açısı. */
function onKol(u: Parameters<typeof kemik>[0]): Nokta { const l2 = kemik(u)[1], q = avuc(u), b = (BILEK * Math.PI) / 180, x = q * Math.sin(b), y = l2 + q * Math.cos(b); return [Math.hypot(x, y), (Math.atan2(x, y) * 180) / Math.PI]; }
/** Kolun yetişmediği noktayı kolun ucuna çeker. */
const yetis = (kok: Nokta, h: Nokta, boy: number): Nokta => { const x = h[0] - kok[0], y = h[1] - kok[1], o = Math.min(1, (0.998 * boy) / (Math.hypot(x, y) || 1)); return [kok[0] + x * o, kok[1] + y * o]; };
/** Avucu kutunun alt kenarındaki noktanın altına getiren kol. */
function eleVer(k: Kukla, z: Poz, yan: Yan, hedef: Nokta): KolPozu<'sun'> {
  const ad = `${yan}Kol` as const, u = elCizimi(k, yan), [l1, l2] = kemik(u), kok = iskelet(k, { ...z, [ad]: { ...z[ad], el: EL[yan] } })[ad].kok; let el = EL_YONU[yan], s = coz(kok, yetis(kok, git(hedef, el, -avuc(u)), l1 + l2), l1, l2, -1);
  // Bilek sınırına gelince ön kol ile el tek parça gibi döner; avuç yine kenarda kalır
  if (Math.abs(el - s.alt) > BILEK) { const yon = Math.sign(el - s.alt), [boy, pay] = onKol(u); s = coz(kok, yetis(kok, hedef, l1 + boy), l1, boy, -1); s = { ...s, alt: s.alt - yon * pay }; el = s.alt + yon * BILEK; }
  return { omuz: s.ust + z.govde, dirsek: s.alt - s.ust, bilek: el - s.alt, el: EL[yan], ayna: false };
}
/** Kol kendi pozundan (0) kutuyu tutan poza (1) düz geçer. */
const uzat = <E extends string>(a: KolPozu<E>, b: KolPozu<E>, w: number): KolPozu<E> => ({ ...(w > 0.45 ? b : a), omuz: ara(a.omuz, b.omuz, w), dirsek: ara(a.dirsek, b.dirsek, w), bilek: ara(a.bilek, b.bilek, w) });
const omuzlar = (k: Kukla, z: Poz) => { const i = iskelet(k, z); return { yakin: i.yakinKol.kok, uzak: i.uzakKol.kok }; };
/** Yakın kolun omuzdan avuca en uzun hâli. */
const uzunluk = (k: Kukla): number => { const u = elCizimi(k, 'yakin'); return GERGIN * (kemik(u)[0] + onKol(u)[0]); };
/** Yüzün en alt yerinin yüksekliği, başın eğimiyle. Geniş yanakta veya bıyıkta çenenin ucu yukarıda kalır, bu yüzden boynun başladığı satıra da bakılır. */
function cene(k: Kukla, z: Poz): number { const { boyun } = iskelet(k, z), b = k.baslar.get('sakin'), a = ((z.govde + z.bas) * Math.PI) / 180, yer = ([p, q]: Nokta) => boyun[1] + k.basOlcek * (p * Math.sin(a) + q * Math.cos(a)); return Math.max(yer(b.ceneUcu), yer(b.onu), yer([0, b.cene - b.boyun[1]])); }

/** Kol en açıkken avucun omuzdan ne kadar aşağıda olduğu; el, kutunun arka kenarından TUTMA kadar öndedir. */
const asagi = (k: Kukla): number => { const L = uzunluk(k); return Math.sqrt(L * L - ((KENAR + TUTMA) * k.boy) ** 2); };
/** duran: ayaktaki poz, sinir: kucakta taşınabilen en yüksek kutu; karakter başına bir kez hesaplanır. */
interface Olcu { sinir: number; duran: Poz }
const olculer = new WeakMap<Kukla, Olcu>();
function olc(k: Kukla): Olcu {
  let o = olculer.get(k); if (o) return o; o = { duran: { ...kuklaPozu(k, [{ ms: 0 }], null, 0), x: 0 }, sinir: YUKSEK * k.boy }; olculer.set(k, o);
  // Kutunun üstü yerden taşıma yerine kadar hiçbir anda çeneyi geçmesin; taşan kadar kısalır
  for (let tur = 0; tur < 4; tur++) { const e = { en: GENIS * k.boy, boy: o.sinir }; let tasan = 0; for (let i = 0; i <= 16; i++) { const { z, taban } = kucakla(k, o.duran, e, { kaldir: i / 16 }); tasan = Math.max(tasan, cene(k, z) + CENE_PAYI * k.boy - (taban[1] - e.boy)); } o.sinir -= tasan; if (tasan < 0.5) break; }
  return o;
}
/** Omuz, kolun y yüksekliğine yetişeceği yere inene kadar gövde ve dizler bükülür. */
function yereIn(k: Kukla, z: Poz, y: number): number {
  const L = asagi(k); let a = 0, b = 1; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (omuzlar(k, egilt(k, z, m)).yakin[1] + L < y) a = m; else b = m; } return b;
}
/** Bu karakterin kucağında taşıyabileceği en yüksek kutu; daha yükseği çenesini kapatır. */
export const kucakSiniri = (k: Kukla): number => olc(k).sinir;
/** 'el': küçük eşya, adlı tutuşlar. 'kucak': iki kolla taşınır. 'agir': kaldırılmaz. */
export const tasimaTuru = (k: Kukla, e: BuyukEsya): 'el' | 'kucak' | 'agir' => (e.en <= GENIS * k.boy ? 'el' : e.boy > kucakSiniri(k) + 0.5 ? 'agir' : 'kucak');
/** Karakterin kökünden kutunun ortasına uzaklık. Karakter, kutu bu uzaklıkta kalacak yere yürür. y: kutunun durduğu yükseklik. */
export function kucakX(k: Kukla, e: BuyukEsya, y = 0): number { const { duran } = olc(k); return omuzlar(k, egilt(k, duran, yereIn(k, duran, y))).yakin[0] + KENAR * k.boy + e.en / 2; }
/** Taşırken yakın omuzdan arka alt köşeye uzaklık. Kutu alçaksa kollar öne açılır, yüksekse iner ki üstü çenenin altında kalsın. */
function tasimaYeri(k: Kukla, e: BuyukEsya): Nokta {
  const { duran } = olc(k), z = egilt(k, duran, 0), om = omuzlar(k, z).yakin, L = uzunluk(k), enCok = cene(k, z) + CENE_PAYI * k.boy + e.boy - om[1]; let a = 24; const enAz = (Math.asin(((KENAR + TUTMA) * k.boy) / L) * 180) / Math.PI; while (a > enAz && L * Math.cos((a * Math.PI) / 180) < enCok) a = Math.max(enAz, a - 0.5); return [L * Math.sin((a * Math.PI) / 180) - TUTMA * k.boy, L * Math.cos((a * Math.PI) / 180)];
}
/**
 * Büyük eşyayı alma, taşıma ve bırakma. yer: kutunun durduğu yerdeki taban ortası; yazılmazsa kökün önünde, yerdedir.
 * egil: 0-1, dizler bükülür ve eller kutunun altına iner. kaldir: 0-1, kutu düz bir yolla taşıma yerine çıkar. Bırakma aynı yolun tersidir.
 */
export function kucakla(k: Kukla, z0: Poz, e: BuyukEsya, { yer = [kucakX(k, e), 0], egil = 1, kaldir = 1 }: { yer?: Nokta; egil?: number; kaldir?: number } = {}): Kucak {
  if (egil <= 0) return { z: z0, taban: yer }; const f = tasimaYeri(k, e), dik = egilt(k, z0, 0), om = omuzlar(k, dik).yakin, son: Nokta = [om[0] + f[0] + e.en / 2, om[1] + f[1]], taban: Nokta = [ara(yer[0], son[0], kaldir), ara(yer[1], son[1], kaldir)];
  // Kutu nereye geldiyse gövde ona göre doğrulur; kolun boyu hep yeter
  const arka = taban[0] - e.en / 2, elX = arka + TUTMA * k.boy, inis = kaldir >= 1 ? 0 : yereIn2(k, z0, [elX, taban[1]]), z = egilt(k, z0, inis), oy = omuzlar(k, z), uzakX = Math.min(taban[0] + e.en * 0.42, elX + Math.max(0.09 * k.boy, oy.uzak[0] - oy.yakin[0]));
  return { z: { ...egilt(k, z0, inis, egil), yakinKol: uzat(z0.yakinKol, eleVer(k, z, 'yakin', tutYeri(k, oy.yakin, [elX, taban[1]])), egil), uzakKol: uzat(z0.uzakKol, eleVer(k, z, 'uzak', [uzakX, avucYeri(k, taban[1])]), egil) }, taban };
}
/** Elin tuttuğu yer. Kol, yerdeki kutunun alt kenarına yetişmiyorsa el kenarın biraz üstünde kalır; kutu yerden kalkınca kenara iner. */
const tutYeri = (k: Kukla, omuz: Nokta, [x, y]: Nokta): Nokta => [x, Math.min(y, omuz[1] + Math.sqrt(Math.max(0, uzunluk(k) ** 2 - (x - omuz[0]) ** 2)))];
/** Yakın elin noktaya yetişmesi için gövdenin ineceği yer, 0-1. */
function yereIn2(k: Kukla, z: Poz, h: Nokta): number { const L = uzunluk(k); let a = 0, b = 1; for (let i = 0; i < 14; i++) { const m = (a + b) / 2, o = omuzlar(k, egilt(k, z, m)).yakin; if (Math.hypot(h[0] - o[0], h[1] - o[1]) > L) a = m; else b = m; } return b; }
/** kuklaCiz'e eldeki eşya olarak verilir; uzak kolun ve gövdenin önünde, yakın kolun arkasında durur. resim: (0,0) taban ortası, kukla birimi; kutu dönmez ve ters yüz olmaz. */
export const kucakEsyasi = ({ z, taban }: Kucak, resim: (c: CanvasRenderingContext2D) => void): EldekiEsya => ({ el: 'yakin', ciz: (c) => { c.save(); c.translate(taban[0], taban[1]); c.scale(z.yon, 1); resim(c); c.restore(); } });
