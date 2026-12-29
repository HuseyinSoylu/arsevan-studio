/** Komutun verdiği klasör ve kurgu dosyası: içindeki resimleri iş başlamadan bulur. */
import { existsSync, readdirSync, statSync } from 'node:fs';
import { isAbsolute, join, relative } from 'node:path';
import { nesne } from '../src/ortak.ts';
import { MALZEME } from '../src/ajan/sahne.ts';
import { klasorde, KLASOR } from './klasor.ts';

const YOK = new Set(['', 'yok', 'otomatik']);
/** Karakter klasöründeki resimlerin yolları, programın klasörüne göre. Alt klasörlere bakılmaz. Klasör yoksa, dışarıdaysa veya boşsa hata verir. */
export function setYollari(v: string, kok: string = KLASOR): string[] {
  const k = (v ? [v, join('dosyalar', v)] : []).map((y) => klasorde(y, kok)).find((y) => y && statSync(y, { throwIfNoEntry: false })?.isDirectory()); if (!k) throw new Error(`Klasör bulunamadı${v ? `: ${v}` : ''}. Çizimleri "dosyalar" içinde bir klasöre koy, örneğin: karakter --set dosyalar/kemal`);
  const l = readdirSync(k, { withFileTypes: true }).filter((d) => d.isFile() && /\.(png|jpe?g|webp)$/i.test(d.name)).map((d) => relative(kok, join(k, d.name)).replaceAll('\\', '/')).sort(); if (!l.length) throw new Error(`Bu klasörde resim yok: ${v}. kapali.png, a.png ve öbür çizimleri oraya koy.`); return l;
}
/** Kurgu dosyasında adı geçen bütün dosyalar, tekrarsız. */
export function kurguDosyalari(j: unknown): string[] {
  const g = nesne(j), l = (v: unknown) => (Array.isArray(v) ? v : []).map(nesne);
  return [...new Set([g.arka, g.muzik, ...l(g.cumleler).map((x) => x.gorsel), ...MALZEME.flatMap((a) => Object.values(nesne(g[a])).map((x) => (typeof x === 'string' ? x : nesne(x)[a === 'mekanlar' ? 'resim' : 'kagit']))), ...l(g.cekimler).flatMap((x) => [x.resim, x.arka, nesne(x.ikinci).resim, ...Object.values(nesne(x.agizlar))])].filter((v): v is string => typeof v === 'string' && !YOK.has(v)))];
}
/** Kurgu dosyasındaki yollarda sorun varsa hepsini birden söyler; yoksa boş. */
export function kurguSorunu(j: unknown, kok: string = KLASOR): string {
  const l = kurguDosyalari(j), dis = l.filter((y) => !klasorde(y, kok)), yok = l.filter((y) => !dis.includes(y) && !existsSync(isAbsolute(y) ? y : join(kok, y)));
  return [dis.length ? `Kurgu dosyasındaki şunlar bu klasörün dışında: ${dis.join(', ')}. "dosyalar" klasörüne koy.` : '', yok.length ? `Kurgu dosyasındaki şu dosyalar yok: ${yok.join(', ')}. Adlarını düzelt veya eksik resimleri çiz.` : ''].filter(Boolean).join('\n');
}
