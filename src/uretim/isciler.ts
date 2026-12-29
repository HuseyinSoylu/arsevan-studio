/** Kare işçilerini açar, işi paylaştırır ve paketleri sırayla yollatır. Aynı kare her işçide aynı çıkar; bu yüzden paketler işçilere dağıtılabilir. */
import { sunucuHatasi } from '../api.ts';
import { ArsHata } from '../hatalar.ts';
import type { Proje } from '../ortak.ts';
import type { Film } from '../sahne/film.ts';
import type { Istek, Yanit } from './isci.ts';
import { isciSayisi, type Olcek, PAKET } from './kare.ts';
import { yaziTipleri } from './yaziTipi.ts';

const bellek = () => (navigator as Navigator & { deviceMemory?: number }).deviceMemory;

/** Hazırlanan kare ekranda en çok bu sıklıkta yenilenir (ms). Her gösterim ekran kartında bellek tutar. */
const GOSTER = 1000;
export function iscileriAc(o: { olcek: Olcek; film: Film; proje: Proje; dosyalar: string; islemcide: boolean; dur: AbortSignal; takildi: number }) {
  const toplam = Math.ceil(o.film.kareler / PAKET), adet = Math.min(isciSayisi(navigator.hardwareConcurrency || 2, bellek(), o.olcek), toplam), isciler: { w: Worker; yuk: number }[] = [], resimler = new Map<number, ImageBitmap | null>(), gidenler = new Set<number>(), sahibi: number[] = []; let verilen = 0, gosterildi = -GOSTER, hata: unknown = null, haber: () => void = () => undefined;
  const kir = (h: unknown) => { hata ??= h; haber(); }, durdu = () => kir(new ArsHata('ARS-502')), soyle = (i: number, m: Istek) => isciler[i]!.w.postMessage(m);
  /** Sıradaki paketi en boş işçiye verir. */
  const ver = () => { if (verilen >= toplam) return; const i = isciler.reduce((e, x, n) => (x.yuk < isciler[e]!.yuk ? n : e), 0), k = verilen++; sahibi[k] = i; isciler[i]!.yuk++; const an = performance.now(), goster = !document.hidden && an - gosterildi >= GOSTER; if (goster) gosterildi = an; soyle(i, { tur: 'ciz', ilk: k * PAKET, adet: Math.min(PAKET, o.film.kareler - k * PAKET), goster }); };
  const kapat = () => { o.dur.removeEventListener('abort', durdu); for (const { w } of isciler) w.terminate(); resimler.forEach((r) => r?.close()); resimler.clear(); };
  /** Koşul gerçekleşene kadar bekler; hata, iptal ve takılma beklemeyi bitirir. */
  const bekle = async (oldu: () => boolean) => { let saat = 0; try { await new Promise<void>((tamam, olmadi) => { saat = window.setTimeout(() => olmadi(new Error('Kare işçisi yanıt vermiyor.')), o.takildi); haber = () => { if (hata) olmadi(hata); else if (oldu()) tamam(); }; haber(); }); } finally { clearTimeout(saat); haber = () => undefined; } };
  const al = ({ data }: MessageEvent<Yanit>) => {
    if (data.tur === 'hata') return kir(new Error(data.ileti)); const k = data.ilk / PAKET;
    if (data.tur === 'paket') { resimler.set(k, data.resim); for (const [ad, neden] of data.bozuk) for (const s of o.film.sahneler) { const x = s.ozeller?.get(ad); if (x) x.hata ||= neden; } } else if (data.durum === 200) { gidenler.add(k); isciler[sahibi[k]!]!.yuk--; ver(); } else return kir(sunucuHatasi(data.durum, data.govde)); haber();
  };
  try {
    o.dur.addEventListener('abort', durdu); if (o.dur.aborted) durdu();
    // Birleşik ses kare çizerken okunmaz; her işçiye kopyalanmasın. Özel sahne işlevdir, kopyalanamaz; adı gider. Çekimlerin resimlerini de her işçi kendi açar
    const film: Film = { ...o.film, pcm: new Float32Array(0), hazir: null, oyun: null, sahneler: o.film.sahneler.map(({ ozeller: _, ...x }) => x) }, ozeller = [...new Set(o.film.sahneler.flatMap((x) => [...(x.ozeller?.keys() ?? [])]))], yazilar = yaziTipleri();
    for (let i = 0; i < adet; i++) { const w = new Worker(new URL('./isci.ts', import.meta.url), { type: 'module' }); isciler.push({ w, yuk: 0 }); w.onerror = (e) => { e.preventDefault(); kir(new Error(`Kare işçisi durdu: ${e.message || 'yüklenemedi'}`)); }; w.onmessageerror = () => kir(new Error('Kare işçisinin yanıtı okunamadı.')); w.onmessage = al; soyle(i, { tur: 'kur', olcek: o.olcek, film, proje: o.proje, dosyalar: o.dosyalar, islemcide: o.islemcide, yazilar, ozeller }); }
    for (let i = 0; i < 2 * adet; i++) ver();
  } catch (h) { kapat(); throw h; }
  return {
    /** Paketin çizilmesini bekler; ekranda gösterilecek kare varsa onu verir. */
    async hazir(kare: number): Promise<ImageBitmap | null> { const k = kare / PAKET; await bekle(() => resimler.has(k)); const r = resimler.get(k)!; resimler.delete(k); return r; },
    /** Paketi kendi işçisine yollatır, sunucu alana kadar bekler. */
    async yolla(kare: number, istek: { adres: string; basliklar: Record<string, string> }): Promise<void> { const k = kare / PAKET; soyle(sahibi[k]!, { tur: 'yolla', ilk: kare, ...istek }); await bekle(() => gidenler.delete(k)); },
    kapat,
  };
}
