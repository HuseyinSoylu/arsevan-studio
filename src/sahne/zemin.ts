/** Sahnenin arkası: hazır yerler src/cizim'den gelir. */
import { yerCiz, YERLER } from '../cizim/index.ts';
import { BOY, EN, type Proje } from '../ortak.ts';

const FON: Record<Proje['tarz']['fon'], string> = { hardal: '#e0a32e', krem: '#f3dfc0', mavi: '#8fabb8', kirmizi: '#c25a42' };
/** Karakterin bastığı yer (piksel). Kişinin kendi resminde zeminin nerede başladığı bilinmez; alttan %15 yukarısı çoğu resimde yerdir. */
export const ayakYeri = (t: Proje['tarz'], resimMi: boolean) => (resimMi ? 0.85 : YERLER[t.zemin].ayakY) * BOY;
/** Yürüyen kahramanın bastığı yer, arka resmin yüksekliğinin yüzdesi. */
export const sahneYeri = (t: Proje['tarz'], resimMi: boolean) => (resimMi ? 0.82 : YERLER[t.zemin].sahneY) * 100;
export const zeminCiz = (c: CanvasRenderingContext2D, t: Proje['tarz']) => yerCiz(c, t.zemin, EN, BOY, FON[t.fon]);
