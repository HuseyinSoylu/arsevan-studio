/** Telefondaki canlı sahne. Boştayken karakter nefes alır; oynatınca sesle birlikte aynı film karelerini gösterir. */
import type { Durum } from '../durum.ts';
import { BOY, EN, HZ, type Kurgu, type Proje } from '../ortak.ts';
import type { Oyuncu } from '../rig/index.ts';
import { type CekimBicimi, Cizer, type SahneSesi, SESSIZ } from './ciz.ts';
import { filmCiz, filmHazirla, filmKur, type FilmSahnesi } from './film.ts';

type Gorunum = CekimBicimi;
const DURUS: Gorunum = { kadraj: 'uzak', hareket: 'bekle' };
/** Sesi olmayan önizlemede oynanan sessiz konuşma (ms). Hareket ve konuşma havası seçimi videodaki gibi görünür; tur başında ve sonunda kollar aşağıdadır. */
const TUR = 9000, HECE = 260, OBEK = [[500, 3300], [3900, 6600]] as const;
export const JESTLI: SahneSesi = { ...SESSIZ, zarf: { acik: Float32Array.from({ length: TUR / 10 }, (_, i) => (OBEK.some(([a, b]) => i * 10 >= a && i * 10 < b) ? 0.5 + 0.2 * Math.sin(i / 23) : 0)), vuruslar: OBEK.flatMap(([a, b]) => Array.from({ length: Math.floor((b - a) / HECE) }, (_, i) => a + i * HECE)) } };
export class Oynatici extends EventTarget {
  readonly tuval = document.createElement('canvas'); /** boştayken gösterilen sahne; -1 ise genel duruş */ sahne = -1; /** ağzı dışarıdan oynatır: kayıtta mikrofon, ağız yeri seçilirken deneme */ agiz: ((ms: number) => number) | null = null; /** video hazırlanırken canlı sahne durur, telefonda hazırlanan kare görünür */ bekle = false; /** karakter denenirken kullanılan duruş */ deneme: Gorunum | null = null;
  private c: CanvasRenderingContext2D; private cizer = new Cizer(); private ctx: AudioContext | null = null; private kaynak: AudioBufferSourceNode | null = null; private bas = 0; private sure = 0; private kare: ((ms: number) => void) | null = null; private durgun = matchMedia('(prefers-reduced-motion: reduce)'); private d: Durum;
  constructor(d: Durum) { super(); this.d = d; this.tuval.width = EN; this.tuval.height = BOY; this.c = this.tuval.getContext('2d')!; const dongu = (t: number) => { requestAnimationFrame(dongu); this.ilerle(t); }; requestAnimationFrame(dongu); }
  get oynuyor() { return !!this.kare; }
  private ilerle(t: number) { if (this.bekle) return; if (this.kare && this.ctx) { const s = this.ctx.currentTime - this.bas; if (s >= this.sure) this.dur(); else this.kare(Math.max(0, s) * 1000); } else this.bosta(this.durgun.matches && !this.agiz ? 1500 : t); }
  private bosta(t: number) { const { oyuncu: o, proje: p } = this.d; if (!o) return; const i = this.sahne, s = this.deneme ?? (i < 0 ? DURUS : p.sahneler[i]!), jestli = s.hareket !== 'bekle'; this.cizer.ciz(this.c, p, s, o, { ses: jestli ? JESTLI : SESSIZ, sesMs: jestli ? t % TUR : 600, sureMs: 1e9, tamMs: t, resim: this.d.arkaResim(i), agiz: this.agiz?.(t) ?? 0 }); }
  goster(kare: CanvasImageSource) { this.c.drawImage(kare, 0, 0); }
  dur() { if (!this.kare) return; this.kare = null; try { this.kaynak?.stop(); } catch { /* ses zaten bitti */ } this.kaynak = null; this.dispatchEvent(new Event('hal')); }
  /** Verilen sahneleri videodaki gibi oynatır. p ve oku: örnek izlenirken taslağın yerine geçen video ve onun dosyaları. */
  async film(l: FilmSahnesi[], p: Proje = this.d.proje, o: Oyuncu | null = this.d.oyuncu, kurgu?: Kurgu, muzik: Float32Array | null = null, oku = (ad: string): Promise<Blob> => this.d.dosyaOku(ad)) {
    this.dur(); if (!o || !l.length) return; const f = await filmHazirla(filmKur(l, p.fps, kurgu, muzik, p), p, oku); this.ctx ??= new AudioContext({ sampleRate: HZ }); await this.ctx.resume(); this.dur(); const b = this.ctx.createBuffer(1, f.pcm.length, HZ); b.getChannelData(0).set(f.pcm); const k = this.ctx.createBufferSource(); k.buffer = b; k.connect(this.ctx.destination);
    this.bas = this.ctx.currentTime + 0.05; this.sure = f.kareler / f.fps; this.kare = (ms) => filmCiz(this.c, this.cizer, f, Math.min(f.kareler - 1, Math.floor((ms * f.fps) / 1000)), p, o); this.kaynak = k; k.start(this.bas); this.dispatchEvent(new Event('hal'));
  }
}
