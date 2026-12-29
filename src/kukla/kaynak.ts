/** Kuklanın set klasöründeki dosyaları ve kağıtların düzeni. Kağıtları çizdiren ve okuyan aynı sayıları kullanır. */
import type { Sekil } from '../cekim/tur.ts';
import { nesne } from '../ortak.ts';
import type { Duygu } from './tur.ts';

/** referans: karakterin hafif sağa dönük tam boy çizimi. govde: gövde, kollar, bacaklar. agiz ve ifade: aynı başın altışar hâli. */
export const DOSYALAR = { referans: 'boy-yan.png', govde: 'parca-1.png', agiz: 'parca-2.png', ifade: 'parca-3.png' } as const;
/** Kolların kendi kağıdı. Yoksa kollar gövde kağıdından alınır. */
export const KOL_KAGIDI = 'parca-4.png';
/** Kol kağıdının gözleri soldan sağa, dört sütun iki sıra. Üst sıra yakın kol, alt sıra uzak koldur; alt sıranın son gözü boştur, dolu gelirse alınmaz. */
export const KOL_SIRASI = { yakin: ['rahat', 'sun', 'isaret', 'kavra'], uzak: ['rahat', 'acik', 'sun'] } as const;
/** Yüz kağıdı iki sütun üç sıradır, her göz 512 pikseldir. */
export const GOZ = 512;
export const AGIZ_SIRASI: readonly (Exclude<Sekil, 'kapali'> | 'goz')[] = ['a', 'e', 'o', 'f', 'az', 'goz'];
export const IFADE_SIRASI: readonly Exclude<Duygu, 'sakin' | 'bikkin'>[] = ['gulumse', 'kahkaha', 'saskin', 'kizgin', 'uzgun', 'utangac'];
/** Başın referans resminden kesildiği yer ve yüz kağıdındaki göze konduğu yer. */
export interface BasKesimi { x: number; y: number; en: number; boy: number; /** gözün içinde */ gx: number; gy: number; olcek: number }
export interface KuklaKaydi { surum: 1; bas: BasKesimi }
export function kayitCoz(ham: unknown): KuklaKaydi | null { const b = nesne(nesne(ham).bas), s = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : NaN), bas = { x: s(b.x), y: s(b.y), en: s(b.en), boy: s(b.boy), gx: s(b.gx), gy: s(b.gy), olcek: s(b.olcek) }; return nesne(ham).surum === 1 && Object.values(bas).every((v) => v >= 0) && bas.olcek > 0.1 ? { surum: 1, bas } : null; }
