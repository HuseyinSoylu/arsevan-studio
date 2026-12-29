/** Taslaktaki kuklayı açar. Son açılan iki kukla bellekte kalır; aynı adla yeni kağıt konursa yeniden açılır. */
import { kuklaKur, tamKukla } from '../kukla/isciyle.ts';
import type { Kukla } from '../kukla/tur.ts';
import type { Cizim } from '../ortak.ts';
import { izi } from './ac.ts';

const acilan = new Map<string, Promise<Kukla | null>>();
/** Gerekli kağıt eksikse null, kağıt okunamıyorsa nedeniyle hata verir. */
export const kuklaAc = async (...x: Parameters<typeof kuklaCanli>): Promise<Kukla | null> => tamKukla(await kuklaCanli(...x));
/** kuklaAc gibidir, bütün yüzleri beklemez; boş sahnedeki karakter bununla erken görünür. */
export async function kuklaCanli(c: Extract<Cizim, { tur: 'kukla' }>, oku: (ad: string) => Promise<Blob>): Promise<Kukla | null> {
  const l = new Map(await Promise.all(Object.entries(c.dosyalar).map(async ([ad, d]) => [ad, await oku(d).catch(() => null)] as const))), iz = JSON.stringify([[...l].map(([ad, b]) => [ad, !!b]), await izi([...l.values()].map((b) => b ?? new Blob()))]);
  let s = acilan.get(iz); acilan.delete(iz); s ??= kuklaKur(async (ad) => l.get(ad) ?? null); acilan.set(iz, s); s.catch(() => acilan.delete(iz)); for (const k of acilan.keys()) if (acilan.size > 2) acilan.delete(k); return s;
}
