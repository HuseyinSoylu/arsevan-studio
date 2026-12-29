/** "sahneler" klasöründeki özel sahneyi sayfaya verir. Sahne yalnız kendisine verilenle çizer; saat, ağ ve sayfa adları kapalıdır, bu yüzden önizleme ve video aynı kareyi gösterir. */
import { readdir, readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';

const AD = /^[a-z0-9-]{1,40}$/, EN_BUYUK = 200_000;
const KAPALI = ['window', 'document', 'globalThis', 'self', 'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'Worker', 'SharedWorker', 'BroadcastChannel', 'localStorage', 'sessionStorage', 'indexedDB', 'caches', 'navigator', 'location', 'history', 'crypto', 'performance', 'Date', 'setTimeout', 'setInterval', 'requestAnimationFrame', 'queueMicrotask'];
/** Yorumlar ve yazılar atılmış kod; içlerindeki söz kural bozmaz. */
const kodu = (m: string) => m.replace(/\/\*[\s\S]*?\*\/|(?<![:\\])\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, ' ');
/** Sahnenin çalışmasına engel olan kural; yoksa boş. */
export function sahneSorunu(ad: string, metin: string): string {
  const k = kodu(metin), yer = `sahneler/${ad}.js`; if (metin.length > EN_BUYUK) return `${yer} çok büyük, en çok 200 KB olabilir.`;
  if (/\bimport\b/.test(k)) return `${yer} içinde import kullanılamaz. Gereken her şey "ciz" işlevine verilir.`; if (/\beval\b|\bFunction\b|\.constructor\b/.test(k)) return `${yer} içinde eval ve Function kullanılamaz.`; if (/Math\s*\.\s*random/.test(k)) return `${yer} içinde Math.random kullanılamaz, her karede farklı sonuç verir. Yerine rasgele(sayı) kullan.`;
  const ayri = KAPALI.find((x) => new RegExp(`(?<![\\w$.])${x}\\b(?!\\s*:)`).test(k)); if (ayri) return `${yer} içinde ${ayri} kullanılamaz. Zaman için "t" değerini kullan.`; if (!/\bexport\s+(?:function|const)\s+ciz\b/.test(k)) return `${yer} dosyasında "export function ciz" yok.`;
  const uyar = process.emitWarning; try { process.emitWarning = () => undefined; stripTypeScriptTypes(metin); } catch (h) { return `${yer} dosyasında yazım hatası var: ${(h as Error).message.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 3).join(' ')}`; } finally { process.emitWarning = uyar; } return '';
}
/** Sayfanın çalıştıracağı kod. Sorun varsa çalışınca nedenini söyleyen kod döner. */
export async function sahneKodu(klasor: string, ad: string): Promise<string> {
  const dur = (neden: string) => `throw new Error(${JSON.stringify(neden)});`; if (!AD.test(ad)) return dur('Sahne adında yalnız küçük harf, rakam ve tire olur.'); const metin = await readFile(join(klasor, `${ad}.js`), 'utf8').catch(() => null); if (metin === null) return dur(`sahneler/${ad}.js dosyası yok.`);
  const sorun = sahneSorunu(ad, metin); return sorun ? dur(sorun) : `const ${KAPALI.map((k) => `${k}=undefined`).join(',')};${metin}`;   // ek aynı satırdadır, hatadaki satır numarası dosyayla aynı kalır
}
export const sahneAdlari = async (klasor: string): Promise<string[]> => (await readdir(klasor).catch(() => [])).filter((a) => a.endsWith('.js') && AD.test(a.slice(0, -3))).map((a) => a.slice(0, -3)).sort();
