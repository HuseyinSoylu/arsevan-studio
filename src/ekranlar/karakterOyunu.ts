/** "Karakterim" sayfasında düğmelerle oynatılan karakter. Hareket ve duygu ayrı iki rolden gelir, bu yüzden duygu değişince yürüyüş bölünmez. Aynı düğme sırası ve aynı an hep aynı pozu verir. */
import type { Sekil } from '../cekim/tur.ts';
import { kuklaPozu } from '../kukla/poz.ts';
import type { Duygu, Eylem, KolPozu, Kukla, KuklaAyari, KuklaSesi, Poz, RolDuragi } from '../kukla/tur.ts';
import { kemik } from '../kukla/uzuv.ts';
import { adimBoyu, adimSuresi } from '../kukla/yuru.ts';
import { yumusak } from '../sahne/zaman.ts';

/** Hareketin ekranda kaldığı süre (ms); sonra karakter rahat durur. */
export const EYLEM_SURESI = { elSalla: 2300, anlat: 4200, goster: 2000, omuzSilk: 1300, dusun: 2800, zipla: 1400, kolBagla: 2800 } as const; export type OyunEylemi = keyof typeof EYLEM_SURESI;
const DUYGU_SURESI = 3500, BOS: RolDuragi[] = [{ ms: 0 }], /** basılı tutulan yürüyüşün en çok adımı */ UZUN = 400, /** yürüyüşün kalkış ve duruş payı, duruşa geçiş süresi (sn); src/kukla/yuru.ts ile aynı */ PAY = 0.425, DURUS = 0.5;
/** Ses yokken "anlat" için sessiz konuşma: ağız hece hece açılır. */
function konusma(bas: number, son: number): KuklaSesi {
  const L: readonly Sekil[] = ['a', 'e', 'kapali', 'o', 'e', 'az', 'a', 'f', 'e', 'kapali', 'a', 'o'], hece = (ms: number) => Math.floor((ms - bas) / 135); const vurgular: number[] = []; for (let t = bas + 250; t < son - 300; t += 950) vurgular.push(t);
  return { sekil: (ms) => L[((hece(ms) % L.length) + L.length) % L.length]!, guc: (ms) => (ms < bas || ms >= son ? 0 : 0.35 + 0.35 * Math.abs(Math.sin((ms - bas) / 210))), vurgular, parcalar: [[bas, son]] };
}
/** Duygunun bedene kattığını harekete ekler. n: aynı andaki sade duruş. kol: duygunun kollardaki payı; el hareketi sürerken sıfırdır, iki hareket üst üste binmez. */
function topla(a: Poz, d: Poz, n: Poz, w: number): Poz {
  const f = (k: 'govde' | 'bas' | 'basEsne' | 'esne' | 'kalcaY' | 'omuzKalk') => a[k] + d[k] - n[k], kol = <E extends string>(a: KolPozu<E>, d: KolPozu<E>, n: KolPozu<E>): KolPozu<E> => ({ ...a, omuz: a.omuz + (d.omuz - n.omuz) * w, dirsek: a.dirsek + (d.dirsek - n.dirsek) * w, bilek: a.bilek + (d.bilek - n.bilek) * w, ...(w > 0.5 && a.el === 'rahat' ? { el: d.el, ayna: d.ayna } : {}) });
  return { ...a, govde: f('govde'), bas: f('bas'), basEsne: f('basEsne'), esne: f('esne'), kalcaY: f('kalcaY'), omuzKalk: f('omuzKalk'), zipla: Math.max(a.zipla, d.zipla), yakinKol: kol(a.yakinKol, d.yakinKol, n.yakinKol), uzakKol: kol(a.uzakKol, d.uzakKol, n.uzakKol), duygu: d.duygu, kirpik: d.kirpik };
}

export class KarakterOyunu {
  private k: Kukla; private ayar: KuklaAyari; private rol: RolDuragi[] = [...BOS]; private duygular: RolDuragi[] = [...BOS]; private ses: KuklaSesi | null = null; private x = 0; private yon: 1 | -1 = 1; /** hareketlerin bittiği an */ private bitis = 0;
  private yol: { bas: number; x0: number; yon: 1 | -1 } | null = null; private eylem = { bas: -1e9, son: -1e9 };
  constructor(k: Kukla, ayar: KuklaAyari) { this.k = k; this.ayar = ayar; }
  private get adim() { const { yakinBacak: a, uzakBacak: b } = this.k; return (adimBoyu(Math.max(...[a, b].map((u) => kemik(u)[0] + kemik(u)[1])), this.ayar.hiz) * 100) / this.k.boy; }
  private get sure() { return adimSuresi(this.ayar.hiz) / 1000; }
  get yuruyor() { return !!this.yol; }
  /** Eski duraklar atılır, karakter olduğu yerden sürer. */
  private kes(ms: number, ...l: RolDuragi[]) { const y = this.rol.filter((r) => r.ms < ms); this.rol = [...(y.length > 40 ? [{ ms: Math.max(1, ms - 2000), x: this.x, yon: this.yon, eylem: 'dur' as const }] : y), ...l]; }
  private yolYaz(adimlar: number): number { const { bas, x0, yon } = this.yol!, x = x0 + yon * adimlar * this.adim, son = bas + (adimlar * this.sure + PAY) * 1000; this.kes(bas, { ms: bas, eylem: 'yuru', x, yon }, { ms: son, eylem: 'dur' }); this.x = x; this.yon = yon; return son; }

  /** Düğme basılı kaldıkça yürür. */
  yuru(yon: 1 | -1, ms: number): void { if (this.yol?.yon === yon) return; const bas = Math.max(ms, this.birak(ms)); this.ses = null; this.eylem.son = Math.min(this.eylem.son, bas); this.yol = { bas, x0: this.x, yon }; this.yolYaz(UZUN); }
  /** Karakter başladığı adımı bitirip durur. Döner: durduğu an. Kalan adım, geçmiş karelerin değişmeyeceği kadardır. */
  birak(ms: number): number {
    const y = this.yol; if (!y) return ms; const enAz = 2 * this.sure + PAY < 1.43 ? 4 : 2, n = Math.max(enAz, 2 * Math.ceil(((ms - y.bas) / 1000 + DURUS + 0.1 - PAY) / this.sure / 2)); this.bitis = this.yolYaz(n); this.yol = null; return this.bitis;
  }
  yap(e: OyunEylemi, ms: number): void { const bas = this.yol ? this.birak(ms) : this.rol.some((r) => r.eylem === 'yuru' && r.ms <= ms) ? Math.max(ms, this.bitis) : ms, son = bas + EYLEM_SURESI[e]; this.eylem = { bas, son }; this.ses = e === 'anlat' ? konusma(bas + 200, son - 350) : null; this.kes(bas, { ms: bas, eylem: e as Eylem }, { ms: son, eylem: 'dur' }); }
  hisset(d: Duygu, ms: number): void { this.duygular = [...this.duygular.filter((r) => r.ms < ms).slice(-6), { ms, duygu: d }, { ms: ms + DUYGU_SURESI, duygu: 'sakin' }]; }
  ayarla(a: KuklaAyari, ms: number): void { const y = a.hiz !== this.ayar.hiz && this.yol ? this.yol.yon : 0; if (y) { this.x = this.poz(ms).x / (this.k.boy / 100); this.yol = null; this.rol = [{ ms: Math.max(1, ms - 1), x: this.x, yon: y }]; } this.ayar = a; if (y) this.yuru(y, ms); }
  poz(ms: number): Poz { const a = kuklaPozu(this.k, this.rol, this.ses, ms, this.ayar); return this.duygular.length < 2 ? a : topla(a, kuklaPozu(this.k, this.duygular, null, ms, this.ayar), kuklaPozu(this.k, BOS, null, ms, this.ayar), 1 - yumusak(0, 1, (ms - this.eylem.bas) / 250) * (1 - yumusak(0, 1, (ms - this.eylem.son) / 350))); }
}
