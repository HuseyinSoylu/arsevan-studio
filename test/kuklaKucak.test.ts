/** Büyük eşya iki kolla taşınır: kutu yatay durur, üstü çenenin altında kalır, iki el alt kenarı tutar, yol düzdür. */
import { describe, expect, it } from 'vitest';
import { iskelet } from '../src/kukla/ciz.ts';
import { kucakEsyasi, kucakla, kucakSiniri, kucakX, tasimaTuru } from '../src/kukla/kucak.ts';
import { kalcaYuksekligi, kuklaPozu } from '../src/kukla/poz.ts';
import type { Kukla, Poz } from '../src/kukla/tur.ts';
import { yurumeSuresi } from '../src/kukla/yuru.ts';

const resim = {} as CanvasImageSource, kol = { resim, en: 100, boy: 610, kok: [50, 50], orta: [50, 235], uc: [50, 410] } as const, bacak = { resim, en: 110, boy: 740, kok: [55, 50], orta: [55, 340], uc: [55, 630], topuk: -30, burun: 90, taban: 40 } as const;
/** kol: kolun uzaması, burun: yüzün önü. */
const kur = (uzama: number, burun: number): Kukla => { const u = { ...kol, orta: [50, 235 + uzama] as const, uc: [50, 410 + 2 * uzama] as const }; return { govde: { resim, on: null, en: 260, boy: 500, boyun: [130, 10], omuzYakin: [60, 70], omuzUzak: [190, 70], kalcaYakin: [110, 440], kalcaUzak: [150, 440] }, kollar: { rahat: u, sun: u }, uzakKollar: { rahat: u, sun: u }, yakinBacak: bacak, uzakBacak: bacak, baslar: new Map([['sakin', { resim, en: 512, boy: 512, boyun: [250, 480], cene: 400, ceneUcu: [60, -90], onu: [burun, -100], agizlar: {}, goz: null, kas: null }]]), basOlcek: 0.8, boy: 1400 } as unknown as Kukla; };
const KISILER = [['kısa burun', kur(0, 110)], ['uzun burun', kur(0, 300)], ['uzun kol', kur(30, 110)]] as const, duran = (k: Kukla): Poz => ({ ...kuklaPozu(k, [{ ms: 0 }], null, 300), x: 0 });
/** 590 piksel boyunda çizilen karakterde piksel. */
const PX = 590 / 1400;
const cene = (k: Kukla, z: Poz) => { const { boyun } = iskelet(k, z), b = k.baslar.get('sakin'), a = ((z.govde + z.bas) * Math.PI) / 180; return Math.max(...[b.ceneUcu, b.onu, [0, b.cene - b.boyun[1]]].map(([x, y]) => boyun[1] + k.basOlcek * (x * Math.sin(a) + y * Math.cos(a)))); };

describe('kucak', () => {
  it.each(KISILER)('%s: kutunun üstü çenenin altında, iki el alt kenardadır', (_ad, k) => {
    expect(kucakSiniri(k)).toBeGreaterThan(0.22 * k.boy); expect(kucakSiniri(k)).toBeLessThanOrEqual(0.45 * k.boy);
    for (const oran of [0.4, 0.8, 1]) for (let i = 0; i <= 20; i++) {
      const e = { boy: kucakSiniri(k) * oran, en: 420 }, { z, taban } = kucakla(k, duran(k), e, { yer: [kucakX(k, e), 0], egil: 1, kaldir: i / 20 }), s = iskelet(k, z), ad = `boy ${oran}, kaldır ${i / 20}`; expect(taban[1] - e.boy, ad).toBeGreaterThan(cene(k, z));
      for (const kolu of [s.yakinKol, s.uzakKol]) { const [x, y] = kolu.el.yer, uzak = kolu === s.uzakKol; expect((y - taban[1]) * PX, ad).toBeLessThan(6); expect((taban[1] - y) * PX, ad).toBeLessThan(uzak ? 28 : 6); if (uzak) expect(y * PX, `${ad}, uzak el yerin altına girmez`).toBeLessThan(-15); expect(x, ad).toBeGreaterThan(taban[0] - e.en / 2); expect(x, ad).toBeLessThan(taban[0] + e.en / 2); }
    }
  });
  it('kutu yatay kalır, düz bir yol izler; duruş hiçbir anda sıçramaz', () => {
    const k = KISILER[0][1], e = { boy: 0.25 * k.boy, en: 420 }, yer = [kucakX(k, e), 0] as const, an = (t: number) => kucakla(k, duran(k), e, { yer, egil: Math.min(1, t), kaldir: Math.max(0, t - 1) }), son = an(2).taban; let once = an(0); expect(once.z).toEqual(duran(k));
    for (let t = 0.02; t <= 2; t += 0.02) { const s = an(t), [x, y] = s.taban; expect(Math.abs((x - yer[0]) * son[1] - y * (son[0] - yer[0])) / Math.hypot(son[0] - yer[0], son[1])).toBeLessThan(0.01); for (const [a, b] of [[s.z.govde, once.z.govde], [s.z.yakinKol.omuz, once.z.yakinKol.omuz], [s.z.yakinKol.dirsek, once.z.yakinKol.dirsek], [s.z.uzakKol.omuz, once.z.uzakKol.omuz], [s.z.uzakKol.dirsek, once.z.uzakKol.dirsek]] as const) expect(Math.abs(a - b), `${t}`).toBeLessThan(7); once = s; }
    const cagri: string[] = [], c = new Proxy({}, { get: (_, ad: string) => () => void cagri.push(ad) }) as CanvasRenderingContext2D; kucakEsyasi(once, () => void cagri.push('resim')).ciz(c, {} as never); expect(cagri).toEqual(['save', 'translate', 'scale', 'resim', 'restore']);
  });
  it.each(KISILER)('%s: yere koyarken gövde en çok 45 derece eğilir, kalça ayağın altına inmez', (_ad, k) => {
    const e = { boy: kucakSiniri(k) * 0.8, en: 420 }; let enCok = 0; for (let i = 0; i <= 20; i++) for (const egil of [0.5, 1]) { const { z } = kucakla(k, duran(k), e, { yer: [kucakX(k, e), 0], egil, kaldir: i / 20 }); enCok = Math.max(enCok, z.govde); expect(z.kalcaY).toBeLessThan(kalcaYuksekligi(k)); } expect(enCok).toBeGreaterThan(15); expect(enCok).toBeLessThanOrEqual(45);
  });
  it('küçük eşya elde, geniş eşya kucakta taşınır, yüksek kutu kaldırılmaz', () => {
    const k = KISILER[0][1]; expect(tasimaTuru(k, { en: 90, boy: 170 })).toBe('el'); expect(tasimaTuru(k, { en: 60, boy: 800 })).toBe('el'); expect(tasimaTuru(k, { en: 420, boy: 380 })).toBe('kucak'); expect(tasimaTuru(k, { en: 420, boy: 0.46 * k.boy })).toBe('agir');
  });
  it('yüklü karakter kısa adım atar, yük bitince adımı eskisine döner', () => {
    expect(yurumeSuresi(2400, 580, 50, true)).toBeGreaterThan(yurumeSuresi(2400, 580, 50) * 1.3); const k = KISILER[0][1], ayak = (yuk: boolean) => { const l: number[] = []; for (let ms = 0; ms <= 4000; ms += 50) { const z = kuklaPozu(k, [{ ms: 0, eylem: 'yuru', x: 160, ...(yuk && { yuk }) }, { ms: 4000, eylem: 'dur' }], null, ms); l.push(Math.abs(z.yakin.x - z.uzak.x)); } return Math.max(...l); }; expect(ayak(true)).toBeLessThan(ayak(false) * 0.8);
  });
});
