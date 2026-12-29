/** "Karakterim": düğmeye basınca geçmiş kareler değişmez, bırakılan karakter adımını bitirip durur. */
import { expect, it } from 'vitest';
import { KarakterOyunu } from '../src/ekranlar/karakterOyunu.ts';
import { type Bas, DOGAL, type Kukla } from '../src/kukla/tur.ts';

const uzuv = { resim: {} as CanvasImageSource, en: 100, boy: 500, kok: [50, 10], orta: [50, 240], uc: [50, 460] } as const, bacak = { ...uzuv, topuk: -30, burun: 90, taban: 40 }, bas: Bas = { resim: uzuv.resim, boyunResmi: uzuv.resim, en: 512, boy: 512, boyun: [250, 480], cene: 400, ceneUcu: [30, -80], onu: [90, -120], agizlar: {}, goz: null, kas: null };
const kukla: Kukla = { govde: { resim: uzuv.resim, on: null, en: 260, boy: 500, boyun: [130, 10], omuzYakin: [90, 60], omuzUzak: [170, 60], kalcaYakin: [110, 470], kalcaUzak: [150, 470] }, kollar: { rahat: uzuv }, uzakKollar: { rahat: uzuv }, yakinBacak: bacak, uzakBacak: bacak, baslar: new Map([['sakin', bas]]) as Kukla['baslar'], basOlcek: 0.8, boy: 1300 };

it.each([0, 50, 100])('basılı tutulan yürüyüş bırakılınca kare atlamaz, karakter durur (hız %i)', (hiz) => {
  for (const sure of [40, 700, 1500, 2900]) {
    const o = new KarakterOyunu(kukla, { ...DOGAL, hiz }); o.yuru(1, 1000); const an = 1000 + sure, once = o.poz(an), son = o.birak(an), sonra = o.poz(an); expect(Math.abs(sonra.x - once.x)).toBeLessThan(2); expect(o.yuruyor).toBe(false); expect(son - an).toBeLessThan(3400);
    let x = once.x; for (let ms = an; ms <= son + 200; ms += 20) { const y = o.poz(ms).x; expect(y - x).toBeGreaterThan(-0.01); expect(y - x).toBeLessThan(25); x = y; } expect(o.poz(son + 5000).x).toBeCloseTo(x, 1); expect(x).toBeGreaterThan(100);
  }
});
it('duygu yürüyüşü bölmez, hareket yürüyüş bitince başlar ve kendisi biter', () => {
  const a = new KarakterOyunu(kukla, DOGAL), b = new KarakterOyunu(kukla, DOGAL); for (const o of [a, b]) o.yuru(-1, 100); b.hisset('kahkaha', 900); expect(b.poz(1500).x).toBe(a.poz(1500).x); expect(b.poz(1500).duygu).toBe('kahkaha'); expect(b.poz(6000).duygu).toBe('sakin'); expect(a.poz(1500).yon).toBe(-1);
  b.yap('elSalla', 1600); const kalkik = (ms: number) => b.poz(ms).uzakKol.dirsek; expect(kalkik(1700)).toBeLessThan(60); let en = 0; for (let ms = 1700; ms < 8000; ms += 50) en = Math.max(en, kalkik(ms)); expect(en).toBeGreaterThan(70); expect(kalkik(9000)).toBeLessThan(40);
});
