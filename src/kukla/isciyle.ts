/** Sayfanın kukla kapısı: kuklayı işçide kurdurur, sayfa donmaz. İşçi yoksa veya açılamıyorsa kukla burada kurulur. */
import { kuklaYukle, type Oku } from './ac.ts';
import type { KuklaIstegi, KuklaYaniti } from './kuklaIsci.ts';
import type { Kukla } from './tur.ts';

/** Kare işçisi zaten sayfadan ayrıdır, kukla onun içinde kurulur. */
const sayfada = () => typeof window !== 'undefined' && typeof Worker !== 'undefined';
const suren = new WeakMap<Kukla, Promise<void>>();
/** Kukla oynamaya hazır olunca döner. İfadeli yüzlerin konuşan hâlleri hemen ardından gelir; gelene kadar yüz kendi ağzıyla durur. */
export function kuklaKur(oku: Oku): Promise<Kukla | null> {
  if (!sayfada()) return kuklaYukle(oku);
  return new Promise<Kukla | null>((al, kir) => {
    const w = new Worker(new URL('./kuklaIsci.ts', import.meta.url), { type: 'module' }); let k: Kukla | null = null, tamam = () => {}; const bitir = () => { w.terminate(); tamam(); }, burada = (neden: string) => { bitir(); console.warn(`Kukla işçisi durdu: ${neden}`); if (!k) kuklaYukle(oku).then(al, kir); };
    w.onmessage = ({ data: y }: MessageEvent<KuklaYaniti>) => {
      if ('iste' in y) oku(y.iste).then((blob) => w.postMessage({ ad: y.iste, blob } satisfies KuklaIstegi), (h: unknown) => { bitir(); kir(h); });
      else if ('kukla' in y) { k = y.kukla; if (k) suren.set(k, new Promise((r) => { tamam = r; })); al(k); }
      else if ('sonra' in y) { let v: unknown = k; for (const ad of y.sonra.slice(0, -1)) v = v instanceof Map ? v.get(ad) : (v as Record<string, unknown>)[ad]; (v as Record<string, unknown>)[y.sonra.at(-1)!] = y.resim; }
      else { bitir(); if ('hata' in y) { console.warn(y.hata); kir(new Error(y.hata)); } }
    };
    w.onerror = (e) => { e.preventDefault(); burada(e.message || 'yüklenemedi'); }; w.onmessageerror = () => burada('yanıtı okunamadı');
  });
}
/** Bütün yüzleri gelmiş kukla. Kare kaydeden iş bunu bekler; sonuç kuklanın ne zaman istendiğine bağlı kalmaz. */
export const tamKukla = async (k: Kukla | null): Promise<Kukla | null> => { if (k) await suren.get(k); return k; };
