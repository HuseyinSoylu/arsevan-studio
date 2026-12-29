/** Kurgu dosyasındaki alanları okurken kullanılan ortak denetimler. Yanlış yazılan alan sessizce geçilmez, yerine ne yazılacağı söylenir. */
export const dur = (m: string): never => { throw new Error(m); };
/** Yazılmamış sayılan değerler. */
export const BOS = new Set<unknown>([undefined, null, '', 'yok', 'otomatik']);
const TR: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
/** Dosya, poz, eşya ve kişi adını sadeleştirir: "Şaşkın bakış.png" → "saskin-bakis". Kurgu dosyasındaki ad da böyle okunur, yazım farkı sorun olmaz. */
export const adYap = (ad: string): string => ad.split(/[\\/]/).at(-1)!.replace(/\.(png|jpe?g|webp)$/i, '').toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, (h) => TR[h]!).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
export function sec<T extends string>(yer: string, ad: string, v: unknown, l: readonly T[], ek = ''): T | '' { return l.find((x) => x === v) ?? (BOS.has(v) ? '' : dur(`${yer} "${ad}" için "${String(v)}" olmaz. Şunlardan birini yaz: ${l.join(', ')}.${ek}`)); }
export function tani(x: Record<string, unknown>, l: readonly string[], yer: string) { const y = Object.keys(x).find((a) => !l.includes(a)); if (y !== undefined) dur(`${yer} "${y}" diye bir alan yok. Kullanabileceklerin: ${l.join(', ')}.`); }
/** Sayı metin olarak yazılmışsa da okunur. */
export function sayiOku(yer: string, ad: string, v: unknown, a: number, b: number): number | null { if (BOS.has(v)) return null; const n = typeof v === 'string' ? Number(v.replace(',', '.')) : v; return typeof n === 'number' && n >= a && n <= b ? n : dur(`${yer} "${ad}" ${a} ile ${b} arasında bir sayı olmalı.`); }
/** Yardımcı ölçü yazmaz, yerini ve boyunu sözle söyler. Sayı yazılırsa o da okunur. */
export const YER_SOZU = { sol: 22, orta: 50, sag: 78 } as const, DISARI = { 'sol-disari': -25, 'sag-disari': 125 } as const;
/** Eşyanın ve yan karakterin boyu, anlatan karakterin boyunun yüzdesi. */
export const ESYA_BOYU = { kucuk: 10, orta: 22, buyuk: 50, dev: 100 } as const, YAN_BOYU = { kisa: 65, orta: 90, uzun: 110 } as const;
/** Ayağın bastığı yükseklik, resmin yüzdesi. */
export const MEKAN_YERI = { yukari: 60, asagi: 82 } as const;
/** Yerin veya boyun sözü. Söz değilse null döner. */
export const sozdenSayi = (v: unknown, l: Readonly<Record<string, number>>): number | null => (typeof v === 'string' && Object.hasOwn(l, adYap(v)) ? l[adYap(v)]! : null);
/** Sözle veya sayıyla yazılan ölçü. Hatada yalnız sözler söylenir. */
export function olcuOku(yer: string, ad: string, v: unknown, l: Readonly<Record<string, number>>, a: number, b: number): number | null { if (BOS.has(v)) return null; const s = sozdenSayi(v, l); if (s !== null) return s; const n = typeof v === 'string' ? Number(v.replace(',', '.')) : v; return typeof n === 'number' && n >= a && n <= b ? n : dur(`${yer} "${ad}" için "${String(v)}" olmaz. Şunlardan birini yaz: ${Object.keys(l).join(', ')}.`); }
