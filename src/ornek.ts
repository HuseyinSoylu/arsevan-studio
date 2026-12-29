/** İlk ekrandaki örnek video: hazır at, salon, kutu ve komşu. Çizimler ve ses düğmeye basılınca indirilir, açılışı bekletmez. */
import tarif from '../ornek/kutu/proje.json';
import esya from '../ornek/kutu/esya.webp?url';
import mekan from '../ornek/kutu/mekan.webp?url';
import ses from '../ornek/kutu/ses.wav?url';
import yan from '../ornek/kutu/yan.webp?url';
import { hazirOyuncu } from './kahramanlar.ts';
import { type Proje, projeCoz } from './ortak.ts';
import type { Oyuncu } from './rig/index.ts';
import { sesHazirla } from './sahne/ciz.ts';
import type { FilmSahnesi } from './sahne/film.ts';
import { sesAc } from './ses/kayit.ts';
import { sahneKelimeleri } from './ses/kelime.ts';

export interface Ornek { proje: Proje; sahneler: FilmSahnesi[]; oyuncu: Oyuncu; oku: (ad: string) => Promise<Blob> }
const DOSYALAR: Record<string, string> = { 'esya.png': esya, 'mekan.png': mekan, 'yan.png': yan, 'ses.wav': ses };
const oku = async (ad: string): Promise<Blob> => { const y = await fetch(DOSYALAR[ad] ?? ''); if (!y.ok) throw new Error(`Örnek açılamadı: ${ad}`); return y.blob(); };
let acik: Promise<Ornek> | null = null;
/** Bir kez açılır; açılamazsa sonraki basışta yeniden denenir. */
export const ornekAc = (): Promise<Ornek> => (acik ??= (async () => {
  const proje = projeCoz(tarif, ''), sahne = proje.sahneler[0]!, [oyuncu, s] = await Promise.all([hazirOyuncu('at'), oku('ses.wav').then(sesAc).then(sesHazirla)]);
  return { proje, oyuncu, oku, sahneler: [{ sahne, ses: { ...s, kelimeler: sahneKelimeleri(sahne).map((k) => ({ kelime: k.soz, basMs: k.bas, bitMs: k.son })) }, resim: null }] };
})().catch((h: unknown) => { acik = null; throw h; }));
