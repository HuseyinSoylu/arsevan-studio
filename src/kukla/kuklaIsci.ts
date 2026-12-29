/** Kuklayı sayfadan ayrı kurar; kağıtlar işlenirken sayfa donmaz. Kağıtları sayfadan adıyla ister. */
import '../uretim/ortam.ts';
import { kuklaYukle } from './ac.ts';
import type { Kukla } from './tur.ts';

export type KuklaIstegi = { ad: string; blob: Blob | null };
/** sonra: ilk istendiğinde kurulan bir yüz hazır oldu. yol: kukladaki yeri. */
export type KuklaYaniti = { iste: string } | { kukla: Kukla | null } | { sonra: string[]; resim: ImageBitmap } | { bitti: true } | { hata: string };
const yaz = postMessage as (y: KuklaYaniti, d?: Transferable[]) => void, bekleyen = new Map<string, (b: Blob | null) => void>();
onmessage = ({ data: { ad, blob } }: MessageEvent<KuklaIstegi>) => { bekleyen.get(ad)?.(blob); bekleyen.delete(ad); };

/** Tuvaller taşınabilir resme çevrilir; birden çok yerde duran resim tek kalır. Okununca kurulan alanlar boş gider, sonra listesinden tek tek tamamlanır. */
async function tasinir(k: Kukla): Promise<{ kukla: Kukla; resimler: ImageBitmap[]; sonra: { yol: string[]; al: () => OffscreenCanvas }[] }> {
  const gorulen = new Map<object, unknown>(), tuvaller = new Map<object, Promise<ImageBitmap>>(), resimler: ImageBitmap[] = [], sonra: { yol: string[]; al: () => OffscreenCanvas }[] = [], isler: Promise<void>[] = [];
  const cevir = (v: unknown, yol: string[], koy: (y: unknown) => void): void => {
    if (typeof v !== 'object' || !v) { koy(v); return; } if (v instanceof OffscreenCanvas) { const s = tuvaller.get(v) ?? createImageBitmap(v).then((r) => { resimler.push(r); return r; }); tuvaller.set(v, s); isler.push(s.then(koy)); return; }
    const eski = gorulen.get(v); if (eski) { koy(eski); return; }
    if (v instanceof Map) { const y = new Map<string, unknown>(); gorulen.set(v, y); koy(y); for (const [ad, x] of v as Map<string, unknown>) { y.set(ad, null); cevir(x, [...yol, ad], (z) => y.set(ad, z)); } return; }
    const y = (Array.isArray(v) ? [] : {}) as Record<string, unknown>; gorulen.set(v, y); koy(y); for (const [ad, o] of Object.entries(Object.getOwnPropertyDescriptors(v))) { if (!o.enumerable) continue; y[ad] = null; if (o.get) sonra.push({ yol: [...yol, ad], al: () => (v as Record<string, OffscreenCanvas>)[ad]! }); else cevir(o.value, [...yol, ad], (z) => { y[ad] = z; }); }
  };
  let kukla: unknown = null; cevir(k, [], (z) => { kukla = z; }); await Promise.all(isler); return { kukla: kukla as Kukla, resimler, sonra };
}
async function kur(): Promise<void> {
  const k = await kuklaYukle((ad) => new Promise((al) => { bekleyen.set(ad, al); yaz({ iste: ad }); })); if (!k) { yaz({ kukla: null }); yaz({ bitti: true }); return; }
  const { kukla, resimler, sonra } = await tasinir(k); yaz({ kukla }, resimler); for (const { yol, al } of sonra) { const resim = await createImageBitmap(al()); yaz({ sonra: yol, resim }, [resim]); } yaz({ bitti: true });
}
kur().catch((h: unknown) => yaz({ hata: h instanceof Error ? h.message : String(h) }));
