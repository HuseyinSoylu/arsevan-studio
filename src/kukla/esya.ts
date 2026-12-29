/** Elde tutulan eşya. Tutma noktası her karede elin kavradığı yere gelir, bu yüzden eşya elden kaymaz. */
import type { EldekiEsya, ElYeri } from './ciz.ts';
import type { Nokta, Resimlik, Yan } from './tur.ts';

export interface Esya { resim: Resimlik; en: number; boy: number; /** resimdeki tutma noktası, 0-1 */ tutma: Nokta }
/** boy: eşyanın kukla birimindeki boyu. buyu: 0-1, eşya çıkarken büyür. Eşya dik durur, elin eğimini az izler; karakter sola dönünce resmi ters dönmez. */
export const eldeCiz = (e: Esya, boy: number, yon: 1 | -1 = 1, buyu = 1) => (c: CanvasRenderingContext2D, el: ElYeri): void => {
  const o = (boy / e.boy) * buyu; if (o <= 0) return; c.save(); c.translate(el.yer[0], el.yer[1]); c.rotate(((90 - el.aci) * 0.12 * Math.PI) / 180); c.scale(o * yon, o); c.drawImage(e.resim, -e.tutma[0] * e.en, -e.tutma[1] * e.boy, e.en, e.boy); c.restore();
};
/** kuklaCiz'e verilen eşya. kalin: tutulduğu yerin resmin enine oranı; kulplu bardakta kulp sayılmaz. */
export const tutulan = (e: Esya, boy: number, el: Yan, yon: 1 | -1 = 1, buyu = 1, kalin = 1): EldekiEsya => ({ el, en: ((e.en * boy) / e.boy) * kalin * buyu, ciz: eldeCiz(e, boy, yon, buyu) });
/** Uzak elin avucunda duran eşya: tabanı avuca oturur, hep diktir. boy: eşyanın kukla birimindeki boyu. */
export const avucta = (e: Esya, boy: number, yon: 1 | -1 = 1, buyu = 1): EldekiEsya => ({ el: 'uzak', ciz: (c, el) => { const o = (boy / e.boy) * buyu; if (o <= 0) return; c.save(); c.translate(el.yer[0], el.yer[1]); c.scale(o * yon, o); c.drawImage(e.resim, -e.tutma[0] * e.en, -e.boy, e.en, e.boy); c.restore(); } });
