/** Kişinin alıp götüreceği karakter resimleri: arkası boş duruşlar ve tek sayfalık özet. */
import { kuklaCiz } from '../kukla/ciz.ts';
import { type Esya, tutulan } from '../kukla/esya.ts';
import { kuklaPozu } from '../kukla/poz.ts';
import type { Duygu, Eylem, Kukla } from '../kukla/tur.ts';
import { BOY, EN } from '../ortak.ts';
import type { PaftaKaresi } from './kukla.ts';

interface Durus { dosya: string; etiket: string; eylem: Eylem; duygu?: Duygu; ms?: number; esya?: boolean }
export const DURUSLAR: readonly Durus[] = [
  { dosya: 'duruyor', etiket: 'duruyor', eylem: 'dur' }, { dosya: 'yuruyor-1', etiket: 'yürüyor', eylem: 'yuru', ms: 900 }, { dosya: 'yuruyor-2', etiket: 'yürüyor', eylem: 'yuru', ms: 1150 }, { dosya: 'el-salliyor', etiket: 'el sallıyor', eylem: 'elSalla', duygu: 'gulumse' },
  { dosya: 'gosteriyor', etiket: 'gösteriyor', eylem: 'goster' }, { dosya: 'esya-tutuyor', etiket: 'eşya tutuyor', eylem: 'tut', esya: true }, { dosya: 'gulumsuyor', etiket: 'gülümsüyor', eylem: 'dur', duygu: 'gulumse' }, { dosya: 'guluyor', etiket: 'gülüyor', eylem: 'dur', duygu: 'kahkaha' },
  { dosya: 'sasiriyor', etiket: 'şaşırıyor', eylem: 'omuzSilk', duygu: 'saskin' }, { dosya: 'kiziyor', etiket: 'kızıyor', eylem: 'kolBagla', duygu: 'kizgin' }, { dosya: 'uzuluyor', etiket: 'üzülüyor', eylem: 'dur', duygu: 'uzgun' }, { dosya: 'dusunuyor', etiket: 'düşünüyor', eylem: 'dusun' },
];
/** Elinde duracak düz bir bardak. */
function bardak(): Esya {
  const t = document.createElement('canvas'), c = t.getContext('2d')!; t.width = 120; t.height = 130; c.lineWidth = 7; c.strokeStyle = '#17110f'; c.lineJoin = 'round'; c.fillStyle = '#d9574a';
  c.beginPath(); c.arc(88, 62, 22, -Math.PI / 2, Math.PI / 2); c.stroke(); c.beginPath(); c.moveTo(12, 12); c.lineTo(90, 12); c.lineTo(84, 122); c.lineTo(18, 122); c.closePath(); c.fill(); c.stroke(); return { resim: t, en: 120, boy: 130, tutma: [0.42, 0.55] };
}
function durusCiz(c: CanvasRenderingContext2D, k: Kukla, d: Durus, x: number, y: number, olcek: number) {
  const z = kuklaPozu(k, [{ ms: 0, eylem: 'dur', x: 0 }, { ms: 300, eylem: d.eylem, ...(d.eylem === 'yuru' ? { x: 60 } : {}) }, ...(d.eylem === 'yuru' ? [{ ms: 2600, eylem: 'dur' as const }] : [])], null, d.ms ?? 1300), duygu = d.duygu && k.baslar.has(d.duygu) ? d.duygu : 'sakin';
  kuklaCiz(c, k, { ...z, x: 0, duygu, kirpik: false, konus: false, sekil: 'kapali' }, { x, y, olcek }, d.esya ? tutulan(bardak(), k.boy * 0.12, 'yakin', 1, 1, 0.7) : []);
}
/** Arkası boş duruşlar; her biri karakterin kapladığı yere kesilir. Kağıtta çizildiği büyüklüktedir. */
export function* durusResimleri(k: Kukla, kes: (t: HTMLCanvasElement) => { x: number; y: number; w: number; h: number }): Generator<{ dosya: string; t: HTMLCanvasElement }> {
  const H = 1440, o = H / k.boy; for (const d of DURUSLAR) {
    const t = document.createElement('canvas'), c = t.getContext('2d', { willReadFrequently: true })!; t.width = 1800; t.height = H + 320; durusCiz(c, k, d, 900, t.height - 60, o);
    const a = kes(t), y = document.createElement('canvas'), B = 24; y.width = a.w + B * 2; y.height = a.h + B * 2; y.getContext('2d')!.drawImage(t, a.x, a.y, a.w, a.h, B, B, a.w, a.h); t.width = 0; yield { dosya: d.dosya, t: y };
  }
}
export const sayfaKareleri = (k: Kukla): PaftaKaresi[] => DURUSLAR.map((d) => ({ etiket: d.etiket, ciz: (c) => { c.fillStyle = '#dfe6e8'; c.fillRect(0, 0, EN, BOY); durusCiz(c, k, d, EN / 2, BOY - 170, 930 / k.boy); } }));
