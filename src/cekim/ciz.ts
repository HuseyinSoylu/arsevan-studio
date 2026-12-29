/** Çekimli kurgunun karesi: sahne resminde kamera gezer, karakter çekiminde setin pozu arka resmin önünde durur. Ağız çizilmiş yamalarla oynar. Aynı kare hep aynı sonucu verir. */
import { type Engel, type Kutu, YAZI, type Yazi, yaziCiz, yaziYeri } from '../kurgu/altyazi.ts';
import { GECIS_MS, gecisCiz } from '../kurgu/gecis.ts';
import { BOY, EN } from '../ortak.ts';
import { kis, rasgele, yumusak } from '../sahne/zaman.ts';
import { type CekimHazir, ifadeAdi, type KarakterSeti, type YamaliResim } from './ac.ts';
import type { CekimPlani, Isaret, Kamera, PlanliCekim, Sekil } from './tur.ts';
export { type CekimHazir, cekimHazirla, type KarakterSeti } from './ac.ts';
export { ikinciAni } from './plan.ts';
import { ikinciMi, KIRPMA, kirpmalar } from './plan.ts';

type C = CanvasRenderingContext2D;
/** Resmin (x, y) pikseli karenin ortasındadır; z: resmin bir pikselinin karedeki boyu. */
interface Bakis { x: number; y: number; z: number }
type Olculu = { en: number; boy: number };
/** Resim, kareyi doldurduğu ölçüden en çok bu kadar büyür. */
export const EN_COK_BUYUME = 1.6;
/** Bir sinema karesi (ms): poz geçişi ve kamera atlayışı videonun hızı değişince değişmez. */
const KARE = 1000 / 24;
const ara = (a: number, b: number, t: number) => a + (b - a) * t, araBak = (a: Bakis, b: Bakis, t: number): Bakis => ({ x: ara(a.x, b.x, t), y: ara(a.y, b.y, t), z: a.z * (b.z / a.z) ** t });
const kapla = (r: Olculu) => Math.max(EN / r.en, BOY / r.boy);
/** Kamera resmin dışını göstermez. */
export function sinirla({ x, y, z }: Bakis, r: Olculu): Bakis { const s = Math.min(Math.max(z, kapla(r)), kapla(r) * EN_COK_BUYUME), yx = EN / 2 / s, yy = BOY / 2 / s; return { x: Math.min(Math.max(x, yx), r.en - yx), y: Math.min(Math.max(y, yy), r.boy - yy), z: s }; }
/** Odak karenin ortasının biraz üstünde durur; altyazıya yer kalır. */
const odakla = ([x, y]: readonly [number, number], z: number): Bakis => ({ x, y: y + (0.08 * BOY) / z, z });
/** Kamera üç karede yeni yerine atlar, varınca bir kez hafifçe yaylanır. n: atlayıştan beri geçen sinema karesi. */
const atla = (a: Bakis, b: Bakis, n: number): Bakis => { if (n <= 0) return a; if (n < 3) return araBak(a, b, yumusak(0, 3, n)); return { ...b, z: b.z * (1 + 0.055 * Math.exp(-(n - 3) * 0.8) * Math.cos((n - 3) * 1.4)) }; };

/** Sahne çekiminin kamerası. sira: kamerası ve odağı seçilmemiş çekimlerde yaklaşma ile uzaklaşma sırayla gelir. */
export function sahneBakisi(x: PlanliCekim, r: Olculu & { agiz: Kutu | null }, ms: number, sira = 0): Bakis {
  const z0 = kapla(r), sn = (x.son - x.bas) / 1000, { sonra } = x.ayar, bit = sonra ? Math.min(x.sozBit, x.son) : x.son, yuzde = (o: readonly [number, number]) => [(o[0] / 100) * r.en, (o[1] / 100) * r.boy] as const, yakin = x.kadraj === 'yakin';
  const odak = x.ayar.odak ? yuzde(x.ayar.odak) : r.agiz ? ([r.agiz[0] + r.agiz[2] / 2, r.agiz[1] + r.agiz[3] / 2] as const) : ([r.en / 2, r.boy * 0.36] as const) /* yer söylenmediyse üst yarı: yaklaşırken baş kesilmesin */, kamera: Kamera = x.ayar.kamera || (sira % 2 && !x.ayar.odak && !r.agiz ? 'uzaklas' : 'yaklas');
  // Sahnede konuşan kişinin ağzı küçükse kamera ona yakın başlar. Sona saklanan yer, söz bitene kadar elden geldiğince karenin dışında kalır
  const sakli = sonra?.odak && Math.abs(sonra.odak[0] - (odak[0] / r.en) * 100) > 10 ? Math.sign(sonra.odak[0] - (odak[0] / r.en) * 100) : 0, bas = z0 * (sakli ? 1.36 : yakin ? 1.24 : r.agiz && !x.ayar.odak && r.agiz[2] * z0 < 72 ? 1.3 : 1.04);
  /** Odak yana en çok karenin beşte biri kadar kayık durur; çevresindeki kişi kareden daha az taşar. */
  const cerceve = (z: number): Bakis => { const b = odakla(odak, z), p = (0.2 * EN) / z; return { ...b, x: sakli ? odak[0] - sakli * p : Math.min(odak[0] + p, Math.max(odak[0] - p, r.en / 2)) }; };
  const B = cerceve(Math.min(z0 * (sakli ? 1.46 : 1.54), bas * (1 + Math.min(yakin && x.ayar.odak ? 0.12 : 0.24, 0.1 + 0.08 * sn)))), genis = { ...araBak({ x: r.en / 2, y: r.boy / 2, z: bas }, cerceve(bas), sakli ? 1 : yakin ? 0.8 : 0.45), z: bas };
  const oyna = (t: number): Bakis => {
    const u = kis((t - x.bas) / Math.max(400, bit - x.bas)), e = 0.75 * yumusak(0, 1, u) + 0.25 * u;
    if (kamera === 'yaklas') return araBak(genis, B, e); if (kamera === 'uzaklas') return araBak(B, genis, e);
    if (kamera === 'yukari' || kamera === 'asagi') { const v = cerceve(z0 * (yakin ? 1.42 : 1.28)), yol = Math.min(0.24, 0.12 + 0.05 * sn) * r.boy * (kamera === 'yukari' ? 1 : -1); return araBak(sinirla({ ...v, y: v.y + yol }, r), sinirla(v, r), e); }
    if (kamera === 'atla') { const an = x.pozAni > x.bas + 200 && x.pozAni < bit - 200 ? x.pozAni : ara(x.bas, bit, 0.4); return atla({ ...genis, z: genis.z * (1 + 0.02 * u) }, sinirla(odakla(odak, z0 * 1.5), r), (t - an) / KARE); }
    return cerceve(z0 * (yakin ? 1.42 : sakli ? 1.36 : 1.12) * (1 + Math.min(0.05, 0.015 * sn) * u));   // sabit: gözle seçilmeyen çok yavaş yaklaşma, resim donmuş görünmez
  };
  if (!sonra || ms < bit) return sinirla(oyna(ms), r);
  const A = sinirla(oyna(bit), r), k = sonra.kamera, n = (ms - bit) / KARE, hedef = sinirla(odakla(sonra.odak ? yuzde(sonra.odak) : odak, k === 'uzaklas' ? z0 * 1.04 : k === 'atla' || k === 'yaklas' ? z0 * 1.5 : A.z), r);
  if (k === 'sabit') return A; if (k === 'atla') { const b = atla(A, hedef, n); return sinirla({ ...b, z: b.z * (1 + 0.0016 * Math.max(0, n - 5)) }, r); } return sinirla(araBak(A, hedef, yumusak(0, 1, (ms - bit) / Math.max(300, (x.son - bit) * 0.8))), r);
}

/** Çizilmemiş ağzın yerine geçen açık ağızlar, en yakından uzağa. Konuşurken eksik ağız kapalıya düşmez. */
const YERINE: Record<Sekil, Sekil[]> = { kapali: [], a: ['e', 'o', 'f', 'az'], e: ['a', 'o', 'f', 'az'], o: ['e', 'a', 'f', 'az'], f: ['az', 'e', 'a', 'o'], az: ['e', 'f', 'a', 'o'] };
type Agizlar = Partial<Record<Sekil, unknown>>;
/** Çizilen ağzın adı; hiç açık ağız yoksa kapalı. */
export const agizSec = (l: Agizlar, s: Sekil): Sekil => (s === 'kapali' ? s : [s, ...YERINE[s]].find((k) => l[k]) ?? 'kapali');
/** Çekimin bütün kareleri için çizilen ağız. "az" yoksa iki açık ağız arasındaki kısa ünsüzde ağız kapanır, konuşma hareketi böyle görünür; öbür ünsüzlerde en yakın açık ağız durur.
 *  Her ağız en az `en` kare kalır. Söz sürerken art arda `en` kareden çok kapalı ağız olmaz (b, p, m kapanışı kadar). */
export function agizDizisi(l: Agizlar, sekiller: readonly Sekil[], en = 2): Sekil[] {
  if (l.az) return sekiller.map((s) => agizSec(l, s)); const kosular = (d: readonly Sekil[]) => { const r: { s: Sekil; n: number }[] = []; for (const s of d) { const son = r.at(-1); if (son?.s === s) son.n++; else r.push({ s, n: 1 }); } return r; }, plan = kosular(sekiller), acik = (k?: { s: Sekil }) => !!k && k.s !== 'kapali';
  const kosu = kosular(plan.flatMap(({ s, n }, i) => Array<Sekil>(n).fill(s === 'az' && n <= en && acik(plan[i - 1]) && acik(plan[i + 1]) ? 'kapali' : agizSec(l, s))));
  for (let i = 0; i < kosu.length;) {
    const k = kosu[i]!, eksik = en - k.n, uzun = [kosu[i + 1], kosu[i - 1]].filter((x) => !!x).sort((a, b) => b.n - a.n)[0]; if (eksik <= 0 || !uzun) { i++; continue; }
    if (uzun.n >= en + eksik) { uzun.n -= eksik; k.n = en; i++; continue; } const y = kosu[i - 1] ?? kosu[i + 1]!; y.n += k.n; kosu.splice(i, 1); const a = kosu[i - 1], b = kosu[i]; if (a && b && a.s === b.s) { a.n += b.n; kosu.splice(i, 1); } i = Math.max(0, i - 1);
  }
  // Birleşme kapalı ağzı uzattıysa fazlası açılır. Planda `en` kareden uzun kapanış sessizliktir, ona dokunulmaz
  const d = kosu.flatMap(({ s, n }) => Array<Sekil>(n).fill(s)), sessiz = plan.flatMap(({ s, n }) => Array<boolean>(n).fill(s === 'kapali' && n > en)); const kapali = (i: number) => d[i] === 'kapali' && !sessiz[i];
  for (let i = 0; i < d.length; i++) {
    if (!kapali(i)) continue; let son = i; while (son < d.length && kapali(son)) son++; const fazla = son - i - en, once = d[i - 1], sonra = d[son]; if (fazla <= 0) { i = son; continue; }
    if (fazla < en && once && once !== 'kapali') { d.fill(once, i, i + fazla); i = son; } else if (fazla < en && sonra && sonra !== 'kapali') { d.fill(sonra, i + en, son); i = son; } else { const bit = son - i - 2 * en < en ? son : i + 2 * en; d.fill(agizSec(l, 'az'), i + en, bit); i = bit - 1; }
  } return d;
}
function resimCiz(c: C, r: YamaliResim, s: Sekil, goz = false): void { const y = r.yamalar[agizSec(r.yamalar, s)]; if (!y?.tam) c.drawImage(r.resim, 0, 0, r.en, r.boy); if (y) c.drawImage(y.resim, y.x, y.y); if (goz && r.goz) c.drawImage(r.goz.resim, r.goz.x, r.goz.y); }
function bakisla(c: C, b: Bakis, ciz: () => void): void { c.save(); c.translate(EN / 2, BOY / 2); c.scale(b.z, b.z); c.translate(-b.x, -b.y); ciz(); c.restore(); }
const ekranda = (b: Bakis, [x, y, en, boy]: Kutu, pay = 0): Kutu => [(x - b.x) * b.z + EN / 2 - pay, (y - b.y) * b.z + BOY / 2 - pay, en * b.z + 2 * pay, boy * b.z + 2 * pay];
/** Hızlı kamera hareketinde kare, perde açıkken geçen yerlerin ortalamasıdır. */
function hareketli(c: C, bak: (ms: number) => Bakis, ms: number, r: YamaliResim, s: Sekil): void {
  const a = bak(ms), b = bak(ms + KARE), yol = Math.hypot((b.x - a.x) * a.z, (b.y - a.y) * a.z, (b.z / a.z - 1) * 700), n = yol < 40 ? 1 : Math.min(24, Math.ceil(yol / 9));
  for (let i = 0; i < n; i++) { c.save(); c.globalAlpha = 1 / (i + 1); bakisla(c, i ? bak(ms + (KARE * i) / n) : a, () => resimCiz(c, r, s)); c.restore(); }
}

/** Poz değişirken karakter iki karede basılır, uzar ve oturur. Anahtar: poz anından beri geçen sinema karesi. */
const BASIL: Record<number, readonly [number, number]> = { [-2]: [1.012, 0.985], [-1]: [1.03, 0.955], 0: [0.975, 1.035], 1: [0.99, 1.014], 2: [1.004, 0.995] };
/** Kapalı resimdeki ağzın karedeki yeri; z: resmin bir pikselinin boyu. Yüzün büyüklüğü kadraja göredir. Resmin alt kenarı karede görünmez. */
function karakterYeri(s: KarakterSeti, yakin: boolean): Bakis { const ust = yakin ? 236 : 300, H = Math.max(40, s.agiz[1] - s.tepe), z = Math.min(1.12, Math.max((yakin ? 344 : 235) / H, (BOY + 14 - ust) / (s.boy - s.tepe))), orta = s.kutu[0] + s.kutu[2] / 2; return { x: EN / 2 + (yakin ? 0 : (s.agiz[0] - orta) * z * 0.5), y: ust + H * z, z }; }
export interface KarakterAni { ms: number; bas: number; son: number; poz: string; pozAni: number; /** pozdan önce duran poz; yoksa kapalı ana resim */ once?: string; kadraj: 'orta' | 'yakin'; kamera: Kamera | ''; sekil: Sekil; /** gözler kapalı mı */ goz?: boolean }
/** Karakteri ve arkasındaki resmi çizer. arka boşsa yalnız karakter çizilir. */
export function karakterCiz(c: C, s: KarakterSeti, arka: YamaliResim | null, a: KarakterAni): void {
  const yakin = a.kadraj === 'yakin', yer = karakterYeri(s, yakin), u = kis((a.ms - a.bas) / Math.max(1500, a.son - a.bas)), e = 0.7 * yumusak(0, 1, u) + 0.3 * u, degisir = a.pozAni > a.bas + 1, n = Math.floor((a.ms - a.pozAni) / KARE + 0.02);
  const git = a.kamera === 'uzaklas' ? 1 - e : a.kamera === 'sabit' ? 0.25 * e : e, k = a.kamera === 'atla' ? atla({ x: 0, y: 0, z: 1 + 0.02 * e }, { x: 0, y: 0, z: yakin ? 1.12 : 1.3 }, (a.ms - (degisir ? a.pozAni : ara(a.bas, a.son, 0.4))) / KARE).z : 1 + git * (yakin ? 0.07 : 0.045), dy = a.kamera === 'yukari' ? 26 * (1 - 2 * e) : a.kamera === 'asagi' ? -26 * (1 - 2 * e) : 0;
  if (arka) bakisla(c, sinirla({ x: arka.en * (yakin ? 0.55 : 0.49) + 8 * e, y: arka.boy / 2 - dy, z: kapla(arka) * (yakin ? 1.27 : 1.05) * (1 + 0.45 * (k - 1)) }, arka), () => c.drawImage(arka.resim, 0, 0, arka.en, arka.boy));
  const r = s.pozlar.get((!degisir || a.ms >= a.pozAni - 0.5 ? a.poz : a.once) || 'kapali') ?? s.pozlar.get('kapali')!, [sx, sy] = (degisir && a.poz && BASIL[n]) || [1, 1], z = (yer.z * k) / r.kay[2], nefes = 1 + 0.0045 * Math.sin((a.ms / 2600) * 2 * Math.PI), aci = (0.22 * Math.sin((a.ms / 3400) * 2 * Math.PI) * Math.PI) / 180;
  // Bu pozda başın yeri kaymışsa resim o kadar geri kaydırılır; yüz kesmede yerinden oynamaz. Karakter alt ortasından basılır, uzar ve nefes alır
  const ax = s.agiz[0] * r.kay[2] + r.kay[0], ay = s.agiz[1] * r.kay[2] + r.kay[1], tx = s.kutu[0] + s.kutu[2] / 2, ty = r.boy; c.save(); c.translate(yer.x + (tx - ax) * z, yer.y + dy + (ty - ay) * z); c.rotate(aci); c.scale(z * sx, z * sy * nefes); c.translate(-tx, -ty); resimCiz(c, r, a.sekil, a.goz); c.restore();
}
/** Karakterin verilen poz ve ağızla duran tek karesi; arkası boş kalır. poz '' ise kapalı ana resim. goz: gözleri kapalı çizer; goz.png yoksa veya poza oturmadıysa gözler açık kalır. */
export function setCiz(c: C, h: Pick<CekimHazir, 'set'>, poz: string, sekil: Sekil, kadraj: 'orta' | 'yakin' = 'orta', goz = false): void { if (h.set) karakterCiz(c, h.set, null, { ms: 0, bas: 0, son: 1500, poz, pozAni: 0, kadraj, kamera: 'sabit', sekil, goz }); }

/** Sesli efektin ekrandaki karşılığı odağın çevresinde görünür: vuruşta kısa çizgiler, zilde titreşen yaylar. */
function izCiz(c: C, ad: string, gecen: number, [x, y]: readonly [number, number], z: number): void {
  const n = Math.floor(gecen / KARE), hat = (kal: number, yol: () => void) => { for (const [r, k] of [['#1e1f26', kal + 5], ['#fff0d2', kal]] as const) { c.strokeStyle = r; c.lineWidth = k; c.beginPath(); yol(); c.stroke(); } }; c.save(); c.lineCap = 'round';
  if ((ad === 'tik' || ad === 'pat') && n < 4) hat(6 - n, () => { for (const d of [-104, -74, -40, -8]) { const a = (d * Math.PI) / 180, r0 = (62 + 11 * n) * z, r1 = (88 + 16 * n) * z; c.moveTo(x + r0 * Math.cos(a), y + r0 * Math.sin(a)); c.lineTo(x + r1 * Math.cos(a), y + r1 * Math.sin(a)); } });
  else if (ad === 'zil' && n < 20) [66, 84].forEach((r, j) => { if (((n >> 1) + j) % 2 === 0) for (const [p, q] of [[-52, -16], [196, 232]] as const) hat(5, () => c.arc(x, y, r * z, (p * Math.PI) / 180, (q * Math.PI) / 180)); });
  c.restore();
}
const ISARET_MS = 1100;
/** Elle çizilmiş gibi duran işaret: kalın mürekkep çizgi, içi hardal. Çizgisi dört karede bir hafifçe değişir. boy: işaretin ekrandaki yüksekliği. gecen: belirdiğinden beri geçen süre. */
function isaretCiz(c: C, ad: Isaret, [x, y]: readonly [number, number], boy: number, yon: 1 | -1, gecen: number, sure: number): void {
  const n = Math.floor(gecen / KARE + 0.02), kalan = (sure - gecen) / KARE; if (n < 0 || kalan <= 0) return; const tohum = Math.floor(n / 4) % 3, kay = (i: number) => (rasgele(tohum * 40 + i) - 0.5) * 0.035, buyu = ([0.55, 1.16, 1.06][n] ?? 1) * (kalan < 3 ? 0.4 + 0.2 * kalan : 1);
  c.save(); c.translate(x, y); c.rotate(yon * 0.17 + 0.05 * Math.sin((n >> 1) * 0.9)); c.scale(boy * buyu, boy * buyu); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [renk, pay] of [['#1e1f26', 0.1], ['#ffc23d', 0]] as const) {
    c.strokeStyle = c.fillStyle = renk; c.beginPath();
    if (ad === 'soru') { c.lineWidth = 0.15 + pay; c.moveTo(-0.23 + kay(1), -0.24 + kay(2)); c.bezierCurveTo(-0.2 + kay(3), -0.5, 0.25 + kay(4), -0.52, 0.25 + kay(5), -0.24 + kay(6)); c.bezierCurveTo(0.25, -0.05 + kay(7), 0.02 + kay(8), -0.04, 0.01 + kay(9), 0.15 + kay(10)); c.stroke(); }
    else { c.lineWidth = 0.05 + pay; c.moveTo(-0.09 + kay(1), -0.44 + kay(2)); c.lineTo(0.1 + kay(3), -0.42 + kay(4)); c.lineTo(0.045 + kay(5), 0.13 + kay(6)); c.lineTo(-0.035 + kay(7), 0.13 + kay(8)); c.closePath(); c.fill(); c.stroke(); }
    c.beginPath(); c.arc(0.01 + kay(11), 0.39 + kay(12), 0.085 + pay / 2, 0, 2 * Math.PI); c.fill();
  } c.restore();
}
/** İşaretin yeri: başın yanı, elin ve kare kenarının uzağı. bas: başın karedeki kutusu. */
function isaretYeri([x, y, en, boy]: Kutu, engeller: readonly Kutu[]): { yer: [number, number]; boy: number; yon: 1 | -1 } {
  const h = Math.min(190, Math.max(96, boy * 0.55)), w = h * 0.6, Y = Math.max(150, y + h * 0.35), aday = ([1, -1] as const).map((yon) => { const X = Math.min(EN - 40 - w / 2, Math.max(40 + w / 2, yon > 0 ? x + en + w * 0.55 : x - w * 0.55)), k: Kutu = [X - w / 2, Y - h / 2, w, h], ort = ([a, b, e, f]: Kutu) => Math.max(0, Math.min(a + e, k[0] + k[2]) - Math.max(a, k[0])) * Math.max(0, Math.min(b + f, k[1] + k[3]) - Math.max(b, k[1])); return { yer: [X, Y] as [number, number], boy: h, yon, puan: engeller.reduce((t, e) => t + ort(e), 0) + 2 * ort([x, y, en, boy]) }; });
  return aday[1]!.puan < aday[0]!.puan ? aday[1]! : aday[0]!;
}
export interface CekimAraclari { /** kare başına ağız şekli */ sekil: (kare: number) => Sekil; /** yazı belirirken büyümez */ sakin?: boolean; /** set yoksa karakteri çizen eski yol ve yüzün kutusu */ eskiKarakter?: ((c: C, x: PlanliCekim, no: number, ms: number) => void) | undefined; eskiYuz?: ((x: PlanliCekim, no: number) => Kutu) | undefined; /** yazının yüksekliğini sahne veriyorsa */ yaziY?: ((a: Yazi) => number) | undefined }
const VUR = [1, 0.55, -0.35, 0.2, -0.1];
const kirpmaBellek = new WeakMap<CekimPlani, number[]>();
/** Göz o anda kapalı mı? Gözleri kapalı çizim yoksa çizim zaten değişmez. */
function gozKapali(p: CekimPlani, ms: number): boolean { let l = kirpmaBellek.get(p); if (!l) kirpmaBellek.set(p, (l = kirpmalar(p))); return l.some((t) => ms >= t - 0.5 && ms < t + KIRPMA - 0.5); }
function tekCekim(c: C, h: CekimHazir, p: CekimPlani, no: number, ms: number, s: Sekil, o: CekimAraclari): void {
  const x = p.cekimler[no]!, r = x.tur === 'sahne' ? h.sahneler.get(no) : undefined, od = x.ayar.odak; let bas: Kutu | null = null, engeller: Kutu[] = [];
  if (r) {
    // Vuruşta çizgiler ve sarsıntı, ikinci çizimin değdiği anda gelir; ikinci çizim yoksa sesin anında
    const { ikinci } = r, vur = x.ayar.ikinci?.nasil === 'vur', yer = od ? ([(od[0] / 100) * r.en, (od[1] / 100) * r.boy] as const) : vur && ikinci ? ([ikinci.yer[0] + ikinci.yer[2] / 2, ikinci.yer[1] + ikinci.yer[3] / 2] as const) : null, resim = ikinci && ikinciMi(x, ms) ? ikinci.resim : r;
    const izler: { ms: number; ad: string }[] = vur ? (ikinci ? (x.ikinciAnlari ?? []).filter((_, i) => i % 2 === 0).map((t) => ({ ms: t, ad: 'tik' })) : []) : p.efektler, suren = yer ? izler.filter((e) => e.ms >= x.bas && e.ms < x.son && ms >= e.ms - 0.5 && ms < Math.max(x.sozBit, e.ms + 250) + 1) : [], gecen = (e: { ms: number }) => Math.max(0, ms - e.ms) + 0.5;
    const v = suren.reduce((t, e) => (e.ad === 'tik' || e.ad === 'pat' ? t + (VUR[Math.floor(gecen(e) / KARE)] ?? 0) : t), 0), bak = (t: number) => { const b = sahneBakisi(x, r, t, no); return v ? sinirla({ x: b.x - 5 * v, y: b.y + 6 * v, z: b.z * (1 + 0.018 * v) }, r) : b; }; hareketli(c, bak, ms, resim, s);
    const b = bak(ms); if (yer) for (const e of suren) { const [X, Y] = ekranda(b, [...yer, 0, 0]); izCiz(c, e.ad, gecen(e), [X, Y], b.z); }
    if (r.agiz) { const [ax, ay, ae] = r.agiz, m = ax + ae / 2; bas = ekranda(b, [m - ae * 1.35, ay - ae * 2.1, ae * 2.7, ae * 2.8]); } else { const [X, Y] = yer ? ekranda(b, [...yer, 0, 0]) : [EN / 2, 340]; bas = [X - 60, Y - 190, 120, 190]; }
  } else if (h.set) {
    const yuz = x.ayar.ifade && typeof x.ifadeAni === 'number' && ms >= x.ifadeAni - 2 * KARE && h.set.pozlar.has(ifadeAdi(x.ayar.ifade)) ? { poz: ifadeAdi(x.ayar.ifade), pozAni: x.ifadeAni, once: x.poz } : { poz: x.poz, pozAni: x.pozAni };   // ifade, söz bitince pozun yerine geçer
    karakterCiz(c, h.set, h.arkalar.get(no) ?? null, { ms, bas: x.bas, son: x.son, ...yuz, kadraj: x.kadraj, kamera: x.ayar.kamera, sekil: s, goz: gozKapali(p, ms) });
    const y = karakterYeri(h.set, x.kadraj === 'yakin'), H = (h.set.agiz[1] - h.set.tepe) * y.z, t = h.set; bas = [y.x - H * 0.66, y.y - H, H * 1.32, H * 1.3]; engeller = (t.eller.get(x.poz || 'kapali') ?? []).map(([a, b, e, f]): Kutu => [y.x + (a - t.agiz[0]) * y.z, y.y + (b - t.agiz[1]) * y.z, e * y.z, f * y.z]);
  } else { o.eskiKarakter?.(c, x, no, ms); bas = o.eskiYuz?.(x, no) ?? null; }
  const { isaret } = x.ayar, an = x.isaretAni; if (isaret && bas && an !== undefined && an !== null && ms >= an - 0.5) { const { yer, boy, yon } = isaretYeri(bas, engeller); isaretCiz(c, isaret, yer, boy, yon, ms - an, Math.min(ISARET_MS, x.son - an)); }
}
const yerler = new WeakMap<CekimPlani, Map<number, number>>();
/** Altyazının yüksekliği çekim boyunca değişmez. Yüze, ağza, ellere ve odağa bakar; çekimin başı, ortası ve sonu hesaba girer. */
export function yaziYuksekligi(h: CekimHazir, p: CekimPlani, no: number, eskiYuz?: CekimAraclari['eskiYuz']): number {
  let m = yerler.get(p); if (!m) yerler.set(p, (m = new Map())); const eski = m.get(no); if (eski !== undefined) return eski; const x = p.cekimler[no]!, engeller: Engel[] = [], r = x.tur === 'sahne' ? h.sahneler.get(no) : undefined, od = x.ayar.odak;
  if (r) for (const t of [0, 0.5, 1]) { const b = sahneBakisi(x, r, ara(x.bas, Math.min(x.son, x.sozBit) - 1, t), no); if (r.agiz) { const [ax, ay, ae] = r.agiz, w = ae * 3.2; engeller.push({ kutu: ekranda(b, [ax + ae / 2 - w / 2, ay - w * 0.75, w, w * 1.25], 6), agir: 9 }); } if (od) engeller.push({ kutu: ekranda(b, [(od[0] / 100 - 0.09) * r.en, (od[1] / 100 - 0.06) * r.boy, 0.18 * r.en, 0.12 * r.boy]), agir: 6 }); }
  else if (h.set) { const s = h.set, y = karakterYeri(s, x.kadraj === 'yakin'), z = y.z * 1.03, H = s.agiz[1] - s.tepe, kutu = ([a, b, e, f]: Kutu, pay: number): Kutu => [y.x + (a - s.agiz[0]) * z - pay, y.y + (b - s.agiz[1]) * z - pay, e * z + 2 * pay, f * z + 2 * pay]; engeller.push({ kutu: kutu([s.agiz[0] - H * 0.7, s.tepe, H * 1.4, H * 1.34], 6), agir: 9 }); for (const e of s.eller.get(x.poz || 'kapali') ?? []) engeller.push({ kutu: kutu(e, 2), agir: 5 }); }
  else if (eskiYuz) engeller.push({ kutu: eskiYuz(x, no), agir: 9 });
  const harf = Math.max(8, ...p.yazilar.filter((s) => s.bas < x.son && s.son > x.bas).flatMap((s) => s.satirlar.map((l) => l.length))), y = yaziYeri(engeller, Math.min(YAZI.en, harf * YAZI.harf + 16), 950); m.set(no, y); return y;
}
const diziler = new WeakMap<CekimHazir, Map<string, { ilk: number; l: Sekil[] }>>();
/** Karedeki ağız. Çekimin dizisi bir kez kurulur. */
function agizOku(h: CekimHazir, p: CekimPlani, no: number, kare: number, fps: number, o: CekimAraclari): Sekil {
  const x = p.cekimler[no]!, r = (x.tur === 'sahne' ? h.sahneler.get(no) : undefined) ?? h.set?.pozlar.get('kapali'); if (!r || r.yamalar.az) return o.sekil(kare); let m = diziler.get(h); if (!m) diziler.set(h, (m = new Map())); const iz = `${no}/${x.bas}/${x.son}/${fps}`; let d = m.get(iz);
  if (!d) { const ilk = Math.ceil((x.bas * fps) / 1000 - 0.02), n = Math.max(1, Math.ceil((x.son * fps) / 1000) - ilk + 1); m.set(iz, (d = { ilk, l: agizDizisi(r.yamalar, Array.from({ length: n }, (_, i) => o.sekil(ilk + i)), 2 * Math.max(1, Math.round(fps / 27))) })); } return d.l[kare - d.ilk] ?? o.sekil(kare);
}
const onceler = new WeakMap<CekimHazir, { eski: HTMLCanvasElement; yeni: HTMLCanvasElement; iz: string }>();
export function cekimCiz(c: C, h: CekimHazir, p: CekimPlani, kare: number, fps: number, o: CekimAraclari): void {
  const ms = (kare * 1000) / fps, no = Math.max(0, p.cekimler.findLastIndex((x) => ms >= x.bas - 0.5)), x = p.cekimler[no]; if (!x) return; c.save(); c.imageSmoothingQuality = 'high'; tekCekim(c, h, p, no, ms, agizOku(h, p, no, kare, fps, o), o);
  const g = x.ayar.gecis || 'kesme', sure = no && p.cekimler[no - 1]!.ayar !== x.ayar ? Math.min(GECIS_MS[g], (x.son - x.bas) * 0.6) : 0, t = sure ? (ms - x.bas + 1000 / fps) / sure : 1;
  if (t < 1) {
    const { width, height } = c.canvas; let y = onceler.get(h); if (y?.eski.width !== width) { const ac = () => { const k = document.createElement('canvas'); k.width = width; k.height = height; return k; }; y = { eski: ac(), yeni: ac(), iz: '' }; y.eski.getContext('2d')!.scale(width / EN, height / BOY); onceler.set(h, y); }
    const son = y!, k = Math.max(0, Math.ceil((x.bas * fps) / 1000) - 1), iz = `${no}/${x.bas}`; if (son.iz !== iz) { tekCekim(son.eski.getContext('2d')!, h, p, no - 1, (k * 1000) / fps, agizOku(h, p, no - 1, k, fps, o), o); son.iz = iz; } gecisCiz(c, g, t, son.eski, () => { son.yeni.getContext('2d')!.drawImage(c.canvas, 0, 0); return son.yeni; });
  }
  const yazi = p.yazilar.find((s) => ms >= s.bas && ms < s.son); if (yazi) yaziCiz(c, yazi, ms, (x.tur === 'sahne' ? undefined : o.yaziY?.(yazi)) ?? yaziYuksekligi(h, p, no, o.eskiYuz), !!o.sakin); c.restore();
}
