/** Kişinin gördüğü klasör ve içindeki yerler. ZIP'te program "program" klasöründedir, kişinin gördüğü klasör onun üstüdür. */
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { basename, dirname, extname, isAbsolute, join, relative } from 'node:path';
import type { Dosya } from '../src/ajan/sirada.ts';

const KOK = join(import.meta.dirname, '..');
export const KLASOR = basename(KOK) === 'program' && existsSync(join(KOK, '..', 'Arsevan-Studio.cmd')) ? join(KOK, '..') : KOK;
/** Komutların bıraktığı işler ve ajanın üstünde çalıştığı taslağın adı. */
export const ISLER = join(KOK, 'parcalar', 'isler');
/** kişinin koyduğu resim ve sesler, kontrol resimleri, biten videolar */
export const YERLER = { dosyalar: join(KLASOR, 'dosyalar'), calisma: join(KLASOR, 'calisma'), videolar: join(KLASOR, 'videolar'), sahneler: join(KLASOR, 'sahneler') } as const;

const icinde = (kok: string, yol: string) => { const r = relative(kok, yol); return !!r && !isAbsolute(r) && r.split(/[\\/]/)[0] !== '..'; };
/** Verilen yolun klasör içindeki gerçek yeri. Dışarı çıkan yol ve dışarıyı gösteren kısayol boş döner. */
export function klasorde(yol: string, kok: string = KLASOR): string {
  const tam = isAbsolute(yol) ? yol : join(kok, yol); if (!icinde(kok, tam)) return ''; let var_ = tam; while (!existsSync(var_)) var_ = dirname(var_); try { const g = realpathSync(var_), k = realpathSync(kok); return g === k || icinde(k, g) ? tam : ''; } catch { return ''; }
}
/** Dosyayı klasöre kopyalar. Aynı adla başka bir dosya varsa üstüne yazmaz, yeni ad verir: Kayıt-2.m4a. Döner: klasördeki adı. */
export function kopyala(yol: string, klasor: string): string {
  mkdirSync(klasor, { recursive: true }); const uz = extname(yol), kok = basename(yol, uz), boy = statSync(yol).size; let ic: Buffer | null = null;
  for (let i = 1; ; i++) { const ad = i === 1 ? `${kok}${uz}` : `${kok}-${i}${uz}`, hedef = join(klasor, ad), s = statSync(hedef, { throwIfNoEntry: false }); if (!s) { copyFileSync(yol, hedef); return ad; } if (s.isFile() && s.size === boy && readFileSync(hedef).equals(ic ??= readFileSync(yol))) return ad; }
}
/** "dosyalar" klasörü ve bir alt düzeyi. */
export async function dosyaListesi(kok: string = KLASOR): Promise<Dosya[]> {
  const ic = (y: string) => readdir(join(kok, y), { withFileTypes: true }).catch(() => []), ust = await ic('dosyalar'), l = ust.filter((x) => x.isFile()).map((x) => `dosyalar/${x.name}`); for (const x of ust) if (x.isDirectory()) for (const y of await ic(`dosyalar/${x.name}`)) if (y.isFile()) l.push(`dosyalar/${x.name}/${y.name}`);
  return (await Promise.all(l.sort().slice(0, 2000).map(async (yol) => { const s = await stat(join(kok, yol)).catch(() => null); return s?.size ? [{ yol, boyut: s.size, an: Math.round(s.mtimeMs) }] : []; }))).flat();
}
