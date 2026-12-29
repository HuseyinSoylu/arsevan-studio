/** "Karakterim" sayfasında tek resimden kurulan karakterin oynayışı. Kolları ayrı çizilmediği için bedeniyle oynar: sallanarak yürür, zıplar, esner. Ağzını program çizer. Aynı düğme sırası ve aynı an hep aynı pozu verir. */
import { MUREKKEP } from '../cizim/murekkep.ts';
import { gagaBul } from '../ice-al/agizBul.ts';
import { DENEME, denemeAgzi } from '../ice-al/agizCiz.ts';
import { type Nokta, tekOyuncu, type TekSonuc } from '../ice-al/tekResim.ts';
import { AYAK, type Cizim } from '../ortak.ts';
import { type Pose, YEREL } from '../rig/index.ts';
import { yumusak } from '../sahne/zaman.ts';

type C = CanvasRenderingContext2D;
/** Hareketin ekranda kaldığı süre (ms). */
export const TEK_SURESI = { gulumse: 2600, anlat: DENEME, saskin: 1700, zipla: 1050 } as const; export type TekEylemi = keyof typeof TEK_SURESI;
const /** bir adımın süresi (ms) ve boyu (karakterin 1000 birimlik alanında) */ ADIM = 400, BOYU = 105, /** dönerken kâğıt gibi inceldiği süre */ DONUS = 200, EN_AZ = 2;
/** egim: ayağın çevresinde, derece. boy: dikey esneme, 1 rahat. yon: 1 resimdeki yön, -1 aynası; dönerken ikisinin arasıdır. agiz, gulus, saskin: 0-1. */
export interface TekPoz { x: number; yon: number; zipla: number; egim: number; boy: number; agiz: number; gulus: number; saskin: number }
interface Yol { bas: number; x0: number; yon: 1 | -1; /** bırakılınca belli olan adım sayısı */ son: number | null }

export class TekOyunu {
  private yollar: Yol[] = []; private eylem: { ad: TekEylemi; bas: number } | null = null; private bakis: -1 | 0 | 1;
  /** bakis: resimdeki karakterin baktığı yan; tam karşıya bakıyorsa 0, o zaman hiç aynalanmaz. */
  constructor(bakis: -1 | 0 | 1) { this.bakis = bakis; }
  /** Düğme basılı kaldıkça yürür. */
  yuru(yon: 1 | -1, ms: number): void { const y = this.yollar.at(-1); if (y?.son === null && y.yon === yon) return; const bas = Math.max(ms, this.birak(ms)), x0 = this.yer(bas).x; this.eylem = null; this.yollar = [...this.yollar.slice(-3), { bas, x0, yon, son: null }]; }
  /** Başladığı adımı bitirip durur. Döner: durduğu an. */
  birak(ms: number): number { const y = this.yollar.at(-1); if (!y) return ms; y.son ??= Math.max(EN_AZ, Math.ceil((ms - y.bas) / ADIM)); return y.bas + y.son * ADIM; }
  yap(ad: TekEylemi, ms: number): void { this.eylem = { ad, bas: Math.max(ms, this.birak(ms)) }; }
  private yer(ms: number): { x: number; n: number; w: number; yon: number } {
    const i = this.yollar.findLastIndex((y) => y.bas <= ms), y = this.yollar[i]; if (!y) return { x: 0, n: 0, w: 0, yon: 1 }; const son = y.son ?? Infinity, n = Math.min((ms - y.bas) / ADIM, son), yan = (v: Yol | undefined) => (v && this.bakis ? v.yon * this.bakis : 1), once = yan(this.yollar[i - 1]), simdi = yan(y);
    return { x: y.x0 + y.yon * n * BOYU, n, w: y.yon * yumusak(0, 1, n * 2) * yumusak(0, 1, (son - n) * 2), yon: once + (simdi - once) * yumusak(0, 1, (ms - y.bas) / DONUS) };
  }
  poz(ms: number): TekPoz {
    const { x, n, w, yon } = this.yer(ms), sal = Math.sin(n * Math.PI), p: TekPoz = { x, yon, zipla: Math.abs(sal) * 20, egim: sal * 5.5 + w * 2.5, boy: 1 + 0.007 * Math.sin(ms / 620) - 0.018 * Math.cos(n * 2 * Math.PI) * Math.abs(w), agiz: 0, gulus: 0, saskin: 0 }, e = this.eylem, t = e ? ms - e.bas : -1; if (!e || t < 0 || t >= TEK_SURESI[e.ad]) return p;
    const son = TEK_SURESI[e.ad], pay = yumusak(0, 1, t / 160) * yumusak(0, 1, (son - t) / 240);
    if (e.ad === 'gulumse') { p.gulus = pay; p.egim += 3.5 * pay * Math.sin(t / 210); p.zipla += 14 * pay * Math.abs(Math.sin(t / 210)); }
    else if (e.ad === 'anlat') { p.agiz = denemeAgzi(t); p.egim += 1.6 * pay * Math.sin(t / 330); p.boy += 0.012 * p.agiz; }
    else if (e.ad === 'saskin') { p.saskin = pay; p.agiz = 0.85 * pay; p.zipla += t < 260 ? 60 * Math.sin((t / 260) * Math.PI) : 0; p.boy += 0.045 * pay; p.egim -= 2 * pay * (yon < 0 ? -1 : 1); }
    else { const u = (t - 190) / 560, comel = (a: number, b: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, (t - a) / (b - a)))); if (u > 0 && u < 1) { p.zipla += 190 * 4 * u * (1 - u); p.boy += 0.05; } else p.boy -= 0.085 * (u <= 0 ? comel(0, 380) : comel(740, 1040)); }
    return p;
  }
}

/** Ekranda oynayan tek resim. */
export interface TekKarakter { boy: number; en: number; /** ağzı oynuyor mu */ agizli: boolean; oyun: TekOyunu; ciz: (c: C, p: TekPoz, yer: { x: number; y: number; olcek: number }) => void }

/** Yüz hangi yana dönük? Ağız başın ortasından belirgin kaçıksa o yana bakıyordur. */
function bakisi(t: TekSonuc, [x, y]: Nokta): -1 | 0 | 1 { let sol = x, sag = x; while (sol > 0 && t.ustunde([sol - 4, y], 0)) sol -= 4; while (sag < YEREL && t.ustunde([sag + 4, y], 0)) sag += 4; const k = sag > sol ? (x - (sol + sag) / 2) / ((sag - sol) / 2) : 0; return k > 0.2 ? 1 : k < -0.2 ? -1 : 0; }

/** Ağzın üstüne açık bir gülüş çizer. Resimdeki ağız çizgisi gülüşün içinde kalır. */
function gulusCiz(c: C, x: number, ust: number, w: number, k: number): void {
  const h = w * 0.5 * k, y = ust - h * 0.12, yol = new Path2D(); yol.moveTo(x - w / 2, y); yol.quadraticCurveTo(x, y + h * 0.3, x + w / 2, y); yol.bezierCurveTo(x + w * 0.42, y + h * 1.35, x - w * 0.42, y + h * 1.35, x - w / 2, y); yol.closePath();
  c.save(); c.lineJoin = c.lineCap = 'round'; c.fillStyle = '#4c1b1d'; c.fill(yol); c.save(); c.clip(yol); c.fillStyle = '#f4efe2'; c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x, y + h * 0.3, x + w / 2, y); c.lineTo(x + w / 2, y + h * 0.2); c.quadraticCurveTo(x, y + h * 0.62, x - w / 2, y + h * 0.2); c.fill(); c.fillStyle = '#c8625f'; c.beginPath(); c.ellipse(x, y + h * 1.12, w * 0.24, h * 0.32, 0, 0, 7); c.fill(); c.restore();
  c.strokeStyle = MUREKKEP; c.lineWidth = Math.min(5, Math.max(2.4, w * 0.055)); c.stroke(yol); c.restore();
}

export async function tekKarakter(resim: CanvasImageSource, z: Extract<Cizim, { tur: 'tek' }>): Promise<TekKarakter> {
  const t = await tekOyuncu(resim, z), { kutu, oyuncu } = t, orta = kutu.x + kutu.en / 2; let bakis: -1 | 0 | 1 = 0, gulus: ((c: C, k: number) => void) | null = null;
  if (z.agiz) {
    const n = t.alana([z.agiz.x, z.agiz.y]), a = t.agizBul(n), w = Math.min(a.enCok, Math.max(14, z.agiz.en * (t.alana([1, 0])[0] - t.alana([0, 0])[0]))), [mx, my] = a.cizgi.length ? [a.x, a.y] : n, veri = { data: t.resim.getContext('2d')!.getImageData(0, 0, YEREL, YEREL).data, en: YEREL, boy: YEREL }; bakis = bakisi(t, [mx, my]);
    // Bıyığın, sakalın ve gaganın üstüne gülüş çizilmez; onlar ağzını açarak sevinir
    if (!a.biyik && !a.kil && !gagaBul(veri, mx, my)) { const l = a.cizgi.map((q) => q[1]), ust = Math.min(my, ...l), en = Math.min(a.enCok, 1.15 * Math.max(w, ...a.cizgi.map((q) => 2 * Math.abs(q[0] - mx)))); gulus = (c, k) => gulusCiz(c, mx, ust, en, k); }
  }
  const agizCiz = (c: C, acik: number) => oyuncu.ustune?.(c, { mouth: acik } as Pose);
  return {
    boy: kutu.boy, en: kutu.en, agizli: !!z.agiz, oyun: new TekOyunu(bakis),
    ciz(c, p, { x, y, olcek }) {
      const X = x + p.x * olcek, r = Math.max(60, kutu.en * 0.34) * olcek * (1 - Math.min(0.4, p.zipla / 500)); c.save(); c.translate(X, y); c.scale(1, 0.12); c.fillStyle = 'rgba(30,31,38,.2)'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore();
      c.save(); c.translate(X, y - p.zipla * olcek); c.scale(olcek, olcek); c.rotate((p.egim * Math.PI) / 180); c.scale((p.yon || 0.04) * (2 - p.boy), p.boy); c.translate(-orta, -AYAK); c.imageSmoothingQuality = 'high'; c.drawImage(t.resim, 0, 0);
      if (p.gulus > 0.05) { if (gulus) { agizCiz(c, 0); gulus(c, p.gulus); } else agizCiz(c, 0.5 * p.gulus); } else agizCiz(c, p.agiz);
      if (p.saskin > 0.05) { const bx = oyuncu.yuzX ?? orta, by = kutu.y - 14; c.strokeStyle = MUREKKEP; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); for (const a of [-0.6, 0, 0.6]) { c.moveTo(bx + Math.sin(a) * 60, by - Math.cos(a) * 60 + 52); c.lineTo(bx + Math.sin(a) * (60 + 44 * p.saskin), by - Math.cos(a) * (60 + 44 * p.saskin) + 52); } c.stroke(); }
      c.restore();
    },
  };
}
