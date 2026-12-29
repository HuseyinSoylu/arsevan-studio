/** Kuklayı çizer. Arkadan öne: uzak kol, uzak bacak, yakın bacak, gövde, baş, yakın kol. Aynı poz hep aynı kareyi verir. */
import type { Bacak, Bas, Kol, KolPozu, Kukla, Nokta, Poz, Yan } from './tur.ts';
import { kolSinirla } from './el.ts';
import { kalcaYuksekligi } from './poz.ts';
import { avuc, coz, dilimci, DIRSEK, git, kemik, RAD, ucu, uzuvCiz } from './uzuv.ts';

type C = CanvasRenderingContext2D;
export interface KuklaYeri { /** kökün yerdeki noktası */ x: number; y: number; olcek: number }
/** Eşyanın bağlandığı el, kukla biriminde. yer: avucun ortası, eşya kavranmışsa eşyanın ortası. aci: elin açısı. bilek ve on: bileğin yeri ve parmakların kıvrıldığı yere uzaklığı. */
export interface ElYeri { yer: Nokta; aci: number; bilek: Nokta; on: number }
/** en kalınlığındaki eşyanın ortası: eşya elin arkasında durur, ön kenarı parmakların kıvrıldığı yere gelir. */
export const kavrananYer = (el: ElYeri, en: number): Nokta => git(el.bilek, el.aci, el.on - Math.min(en / 2, el.on * 0.95));
/** Bacakların eklemi yuvarlaktır. */
const DIZ = { yaricap: [0.5, 0.16], sivri: 0 } as const;
const don = (m: Nokta, p: Nokta, a: number): Nokta => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD), x = p[0] - m[0], y = p[1] - m[1]; return [m[0] + c * x - s * y, m[1] + s * x + c * y]; };

/** Uzanan kolun açılabildiği en çok uzunluk, kolun boyuna oranla; dirsek hep biraz kırık kalır. */
const UZANMA = 0.965;
/** Yakın eli kukla biriminde bir noktaya götürür: kavrayan elin avucu oraya gelir, gövde yerinde kalır. Nokta uzaksa kol uzamaz, el o yönde durur. Kol doğal sınırını aşmaz; eşya göstermek ve taşımak için tutus.ts'deki adlı tutuşlar kullanılır. w: 0 kendi pozunda, 1 noktada. */
export function eliGotur(k: Kukla, z: Poz, hedef: Nokta, w = 1): Poz {
  const a = z.yakinKol, { u, kok } = iskelet(k, { ...z, yakinKol: { ...a, el: 'kavra' } }).yakinKol, [l1, l2] = kemik(u), alt = l2 + avuc(u), dx = hedef[0] - kok[0], dy = hedef[1] - kok[1], o = Math.min(1, (UZANMA * (l1 + alt)) / (Math.hypot(dx, dy) || 1)), s = coz(kok, [kok[0] + dx * o, kok[1] + dy * o], l1, alt, -1), [omuz, dirsek] = kolSinirla(s.ust + z.govde, s.alt - s.ust), ara = (p: number, q: number) => p + (q - p) * w;
  return { ...z, yakinKol: { omuz: ara(a.omuz, omuz), dirsek: ara(a.dirsek, dirsek), bilek: ara(a.bilek, 0), el: w > 0.6 ? 'kavra' : a.el, ayna: w > 0.6 ? false : a.ayna } };
}
/** Bel gövdenin kalçadan yukarı bu oranındadır; kıvrım iki yana bu kadar uzanır. */
const BEL = 0.24, BEL_KIVRIM = 0.16;
/** Eğilirken kalçanın payı. Az eğilince gövdenin altı pantolonun üstünde kalır, eğim belde olur; çok eğilince artanı kalçaya da dağılır, giysi belde katlanıp ayrılmaz. */
const LEGEN = { az: 0.12, sinir: 25, cok: 0.55 }, legenAci = (govde: number): number => govde * LEGEN.az + Math.sign(govde) * Math.max(0, Math.abs(govde) - LEGEN.sinir) * (LEGEN.cok - LEGEN.az);
/** Pozdaki eklemlerin yeri. Birim kukla pikselidir, (0,0) kökün yerdeki noktasıdır, karakter sağa bakar. */
export function iskelet(k: Kukla, z: Poz) {
  const g = k.govde, gm: Nokta = [(g.kalcaYakin[0] + g.kalcaUzak[0]) / 2, (g.kalcaYakin[1] + g.kalcaUzak[1]) / 2]; let ky = -kalcaYuksekligi(k) + z.kalcaY;
  // Yere basan bacak uzamaz: kalça, iki ayağa da erişebileceği yüksekliğe iner
  const kx = (yan: Nokta) => z.kalcaX + yan[0] - gm[0]; for (const [b, yan, a] of [[k.yakinBacak, g.kalcaYakin, z.yakin], [k.uzakBacak, g.kalcaUzak, z.uzak]] as const) { const R = (kemik(b)[0] + kemik(b)[1]) * 0.998, dx = a.x - kx(yan); ky = Math.max(ky, a.y - Math.sqrt(Math.max(0, R * R - dx * dx))); }
  const kalca: Nokta = [z.kalcaX, ky], H = gm[1] - g.boyun[1], belY = gm[1] - BEL * H, kiv = BEL_KIVRIM * H, bel = don(kalca, [kalca[0], kalca[1] - BEL * H], legenAci(z.govde)), yerel = (p: Nokta, dy = 0): Nokta => { const d = belY - p[1]; return don(bel, [bel[0] + p[0] - gm[0], bel[1] - (d < kiv ? d : kiv + (d - kiv) * z.esne) + dy], z.govde); }, kalk = -z.omuzKalk * k.boy * 0.017;
  const bacak = (b: Bacak, yan: Nokta, a: Poz['yakin']) => { const kok: Nokta = [kx(yan), ky + yan[1] - gm[1]], [l1, l2] = kemik(b), { ust, alt } = coz(kok, [a.x, a.y], l1, l2, 1); return { kok, aci: [ust, alt, -a.aci] as const }; };
  const kol = (u: Kol, omuz: Nokta, a: KolPozu) => { const kok = yerel(omuz, kalk), a1 = a.omuz - z.govde, a2 = a1 + a.dirsek, aci = a2 + a.bilek, bilek = ucu(u, kok, a1, a2), on = u.on ?? (u.boy - u.uc[1]) * 0.75; return { kok, aci: [a1, a2, aci] as const, ayna: !!u.ters !== a.ayna, el: { yer: git(bilek, aci, avuc(u)), aci, bilek, on } satisfies ElYeri }; }, yu = k.kollar[z.yakinKol.el] ?? k.kollar.rahat, uu = k.uzakKollar[z.uzakKol.el] ?? k.uzakKollar.rahat;
  return { kalca, gm, bel, belY, kiv, boyun: yerel(g.boyun), yakinBacak: bacak(k.yakinBacak, g.kalcaYakin, z.yakin), uzakBacak: bacak(k.uzakBacak, g.kalcaUzak, z.uzak), yakinKol: { ...kol(yu, g.omuzYakin, z.yakinKol), u: yu }, uzakKol: { ...kol(uu, g.omuzUzak, z.uzakKol), u: uu } };
}
/** Başın kıvrılmayan yeri. Kaş kalkınca kaşın çevresi ince dilimlerle yukarı kayar: göz yerinde kalır, alın toplanır. */
function yuz(c: C, r: CanvasImageSource, b: Bas, ust: number, kas: number): void {
  if (!b.kas || kas < 0.02) return c.drawImage(r, 0, 0, b.en, ust, 0, 0, b.en, ust); const { y, goz } = b.kas, ara = goz - y, t = c.getTransform(), P = Math.max(3, Math.ceil(1.6 / (Math.hypot(t.a, t.b) || 1))), A = Math.max(0, Math.floor(y - ara * 1.6)), B = Math.min(ust, Math.ceil(goz)), kay = (s: number) => { const t = s < y ? (y - s) / (y - A) : (s - y) / (B - y); return t >= 1 ? 0 : kas * ara * 0.24 * (0.5 + 0.5 * Math.cos(Math.PI * t)); };
  if (A > 0) c.drawImage(r, 0, 0, b.en, A + P, 0, 0, b.en, A + P); for (let s = A; s < B; s += 2) { const n = Math.min(2, B - s), m = Math.min(n + P, b.boy - s), d0 = s - kay(s), d1 = s + n - kay(s + n); c.drawImage(r, 0, s, b.en, m, 0, d0, b.en, ((d1 - d0) * m) / n); } c.drawImage(r, 0, B, b.en, ust - B, 0, B, b.en, ust - B);
}
/** yaka: boynun önüne, başın altına çizilen kumaş. */
function basCiz(c: C, k: Kukla, z: Poz, taban: Nokta, yaka: () => void): void {
  const b = k.baslar.get(z.duygu) ?? k.baslar.get('sakin'), s = k.basOlcek, by = b.boyun[1], h = (by - b.cene) / 2, a1 = -(z.govde + z.bas), a2 = -z.govde, yerlestir = () => { c.save(); c.translate(taban[0], taban[1]); c.scale(s, s); }; yerlestir();
  const o: Nokta = [-Math.sin(a2 * RAD) * h, -Math.cos(a2 * RAD) * h], C0: Nokta = [o[0] - Math.sin(a1 * RAD) * h, o[1] - Math.cos(a1 * RAD) * h], ex = z.basEsne;
  const { kivrim, duz } = dilimci(c, { ...b, resim: b.boyunResmi }, () => b.boyun[0]); duz(b.cene - 60, b.cene, git(C0, a1, -60), a1); kivrim(o, by - h, h, a1, a2); duz(by, b.boy, [0, 0], a2, 1, 0); c.restore(); yaka(); yerlestir();
  // Baş boynun üstüne tek parça oturur; açık çene boynun önüne düşer
  c.translate(C0[0], C0[1]); c.rotate(-a1 * RAD); c.scale(2 - ex, ex); c.translate(-b.boyun[0], -b.cene); yuz(c, (z.konus || z.sekil !== 'kapali' ? b.agizlar[z.sekil] : undefined) ?? b.resim, b, b.boy, z.kas);
  if (z.kirpik && b.goz) c.drawImage(b.goz.resim, b.goz.x, b.goz.y); c.restore();
}
/** Bir ele bağlı şey: elde tutulan eşya veya o kolun altındaki çanta. en: tutulan eşyanın tutulduğu yerdeki kalınlığı, kukla biriminde; yazılırsa eşya parmakların kıvrıldığı yere yaslanır. */
export interface EldekiEsya { el: Yan; en?: number; ciz: (c: C, el: ElYeri) => void }
/** esya: kolun hemen altına çizilir, parmaklar önde durur. Aynı eldekiler verildiği sırayla çizilir. */
export function kuklaCiz(c: C, k: Kukla, z: Poz, { x, y, olcek }: KuklaYeri, esya: EldekiEsya | readonly EldekiEsya[] = []): void {
  const i = iskelet(k, z), g = k.govde; c.save(); c.translate(x + z.x * olcek, y); c.scale(olcek * z.yon, olcek); c.imageSmoothingQuality = 'high';
  c.save(); c.translate(0, -z.zipla);
  const eldeki = (el: EldekiEsya['el'], yer: ElYeri) => { for (const e of [esya].flat() as EldekiEsya[]) if (e.el === el) e.ciz(c, e.en ? { ...yer, yer: kavrananYer(yer, e.en) } : yer); }, uzakKol = (altYari: boolean) => { const { u, kok, aci, ayna, el } = i.uzakKol, B = 4 * k.boy; c.save(); /* derin eğilmede uzak dirsek yerin altına iner; zemin onu örter */ if (Math.max(git(kok, aci[0], kemik(u)[0])[1], el.bilek[1]) > -u.en) { c.beginPath(); c.rect(-B, -B, 2 * B, B); c.clip(); } eldeki('uzak', el); uzuvCiz(c, u, kok, aci, ayna, DIRSEK, altYari); c.restore(); };
  uzakKol(false); uzuvCiz(c, k.uzakBacak, i.uzakBacak.kok, i.uzakBacak.aci, false, DIZ); uzuvCiz(c, k.yakinBacak, i.yakinBacak.kok, i.yakinBacak.aci, false, DIZ);
  // Gövde belde kıvrılır; kalçanın altı bacaklarla birlikte durur
  const legen = -legenAci(z.govde), gogus = (r: { resim: CanvasImageSource; en: number; boy: number }, son: number) => dilimci(c, r, () => i.gm[0]).duz(0, son, git(i.bel, -z.govde, -i.kiv - (i.belY - i.kiv) * z.esne), -z.govde, z.esne), { duz, kivrim } = dilimci(c, g, () => i.gm[0]); duz(i.belY + i.kiv, g.boy, git(i.bel, legen, i.kiv), legen, 1, 0); kivrim(i.bel, i.belY, i.kiv, -z.govde, legen); gogus(g, i.belY - i.kiv);
  // Yere oturunca yakın bacak gövdenin önüne geçer; dizden kalçaya doğru açılır, birden belirmez
  if (z.yerde) { const b = i.yakinBacak, R = k.boy, l = kemik(k.yakinBacak)[0]; c.save(); c.translate(b.kok[0], b.kok[1]); c.rotate((90 - b.aci[0]) * RAD); c.beginPath(); c.rect(l - (l + k.yakinBacak.en) * z.yerde, -R, 2 * R, 2 * R); c.rotate((b.aci[0] - 90) * RAD); c.translate(-b.kok[0], -b.kok[1]); c.clip(); uzuvCiz(c, k.yakinBacak, b.kok, b.aci, false, DIZ); c.restore(); }
  basCiz(c, k, z, i.boyun, () => { if (g.on) gogus({ ...g, resim: g.on }, i.belY - i.kiv); }); if (z.uzakOnde) uzakKol(true); eldeki('yakin', i.yakinKol.el); uzuvCiz(c, i.yakinKol.u, i.yakinKol.kok, i.yakinKol.aci, i.yakinKol.ayna);
  c.restore(); c.restore();
}
/** Yerdeki yumuşak gölge. Karakter zıplayınca küçülür. Kukladan önce çizilir. */
export function golgeCiz(c: C, k: Kukla, z: Poz, { x, y, olcek }: KuklaYeri): void { const en = Math.max(k.govde.en * 0.62, (Math.abs(z.yakin.x - z.uzak.x) + k.yakinBacak.burun) * 0.62) * olcek * (1 - Math.min(0.4, z.zipla / k.boy)), m = ((z.yakin.x + z.uzak.x) / 2 + k.yakinBacak.burun * 0.3) * olcek * z.yon; c.save(); c.translate(x + z.x * olcek + m, y - 2 * olcek); c.scale(1, 0.09); c.fillStyle = 'rgba(60,40,25,.2)'; c.beginPath(); c.arc(0, 0, en, 0, 2 * Math.PI); c.fill(); c.restore(); }
