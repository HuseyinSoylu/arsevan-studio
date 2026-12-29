/**
 * Filmi kare kare çizip yerel sunucuya yollar. İptal ve hata, sunucudaki yarım işi de temizler.
 * Kareleri sayfadan ayrı işçiler çizer ve sıkıştırmadan paket paket yollar. Bir yol bu bilgisayarda olmazsa program sormadan sıradakine geçer:
 * kart (ekran kartında çizer) → islemci (aynı iş, ekran kartı olmadan) → sayfa (kareyi sayfa çizer, JPEG olarak tek tek yollar). Üçü de aynı ölçüde, aynı karelerden video çıkarır.
 */
import { api, dosyaAdresi, type Rapor } from './api.ts';
import { ArsHata, type HataKodu } from './hatalar.ts';
import { BOY, EN, HZ, type Proje } from './ortak.ts';
import type { Oyuncu } from './rig/index.ts';
import type { Cizer } from './sahne/ciz.ts';
import { type Film, filmCiz, filmHazirla, filmKur, type FilmSahnesi } from './sahne/film.ts';
import { wavYaz } from './ses/wav.ts';
import { iscileriAc } from './uretim/isciler.ts';
import { kalanSure } from './uretim/kalan.ts';
import { type Olcek, olcuKur, PAKET } from './uretim/kare.ts';

export const YOLLAR = ['kart', 'islemci', 'sayfa'] as const;
export type Yol = (typeof YOLLAR)[number];
export interface Sonuc { id: string; ad: string; rapor: Rapor; /** videoyu bitiren yol */ yol: Yol }
/** kalanSn: bitmesine kalan tahmini saniye; ilk saniyelerde bilinmez ve boş kalır. */
export type Asama = { ad: 'ciziliyor'; kare: number; toplam: number; kalanSn: number | null } | { ad: 'kontrol'; kalanSn: number | null };
export interface UretimIstegi { olcek: Olcek; proje: Proje; cizer: Cizer; oyuncu: Oyuncu; sahneler: FilmSahnesi[]; muzik: Float32Array | null; dur: AbortSignal; basladi: (id: string) => void; ilerleme: (a: Asama) => void; goster: (kare: CanvasImageSource) => void }
/** Bu hatalar yolu değiştirmekle geçmez: program kapalı, FFmpeg yok, disk dolu veya video başka sekmede yapılıyor. */
const YOLDAN_DEGIL: readonly HataKodu[] = ['ARS-102', 'ARS-103', 'ARS-104', 'ARS-105', 'ARS-106', 'ARS-201', 'ARS-202', 'ARS-502', 'ARS-503', 'ARS-506'];
/** Yavaş bilgisayarda bile bir paket bundan kısa sürer; geçerse işçi takılmış sayılır. */
const TAKILDI = 60_000;

/**
 * Tarayıcı arkada kalan sekmenin sürecini en düşük önceliğe indirir; başka program çalışıyorsa video iki kattan çok uzar. Ses çalan sekme önceliğini korur.
 * Bu yüzden iş boyunca kulağın duymadığı çok kısık ve çok kalın bir ses çalınır (20 Hz, -60 dB). Daha kısığını tarayıcı sessizlik sayar. Açılamazsa video yine yapılır.
 */
function onceligiKoru(): () => void {
  try { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 20; g.gain.value = 1e-3; o.connect(g).connect(c.destination); o.start(); void c.resume().catch(() => undefined); return () => { void c.close().catch(() => undefined); }; } catch { return () => undefined; }
}

export async function videoUret(o: UretimIstegi): Promise<Sonuc> {
  // Kilit, tarayıcının enerji tasarrufu için gizli sekmeyi dondurmasını önler; ekran açık kalınca bilgisayar da uyumaz. İkisi de olmazsa video yine yapılır
  const sesiKapat = onceligiKoru(); let birak: () => void = () => undefined; const bitti = new Promise<void>((r) => { birak = r; }), uyanik = navigator.wakeLock?.request('screen').catch(() => null); void navigator.locks?.request('arsevan-video', { mode: 'shared' }, () => bitti).catch(() => undefined);
  try {
    const film = filmKur(o.sahneler, o.proje.fps, o.proje.kurgu, o.muzik, o.proje), ses = wavYaz(film.pcm, HZ);
    for (const [i, yol] of YOLLAR.entries()) try { return await yap(o, film, ses, yol); } catch (h) { if (i === YOLLAR.length - 1 || o.dur.aborted || (h instanceof ArsHata && YOLDAN_DEGIL.includes(h.kod))) throw h; console.warn(`"${yol}" yolu olmadı, sıradaki yolla sürüyor.`, h); }
    throw new ArsHata('ARS-501');
  } finally { sesiKapat(); birak(); void uyanik?.then((u) => u?.release()).catch(() => undefined); }
}

async function yap(o: UretimIstegi, film: Film, ses: Uint8Array, yol: Yol): Promise<Sonuc> {
  const durdu = () => { if (o.dur.aborted) throw new ArsHata('ARS-502'); }, kalan = kalanSure(film.kareler);
  durdu(); const { id } = await api.videoBaslat(o.proje.id, film.fps, film.kareler, yol === 'sayfa' ? 'jpeg' : 'ham', o.olcek); o.basladi(id);
  const yolla: Yolla = async (sira, adet, gonder) => { durdu(); await gonder(id); o.ilerleme({ ad: 'ciziliyor', kare: sira + adet, toplam: film.kareler, kalanSn: kalan(sira + adet, performance.now()) }); };
  try {
    durdu(); await api.videoSes(id, ses); await (yol === 'sayfa' ? sayfadan(o, film, yolla) : iscilerden(o, film, yolla, yol === 'islemci'));
    durdu(); o.ilerleme({ ad: 'kontrol', kalanSn: kalan(film.kareler, performance.now()) }); return { id, ...(await api.videoBitir(id)), yol };
  } catch (h) { await api.videoIptal(id).catch(() => undefined); throw o.dur.aborted ? new ArsHata('ARS-502') : h; }
}
type Yolla = (sira: number, adet: number, gonder: (id: string) => Promise<unknown>) => Promise<void>;

async function iscilerden(o: UretimIstegi, film: Film, yolla: Yolla, islemcide: boolean): Promise<void> {
  const l = iscileriAc({ olcek: o.olcek, film, proje: o.proje, dosyalar: dosyaAdresi(o.proje.id, ''), islemcide, dur: o.dur, takildi: TAKILDI });
  try {
    for (let k = 0; k < film.kareler; k += PAKET) {
      const resim = await l.hazir(k); if (resim) { o.goster(resim); resim.close(); }
      await yolla(k, Math.min(PAKET, film.kareler - k), (id) => l.yolla(k, api.kareIstegi(id, k)));
    }
  } finally { l.kapat(); }
}
async function sayfadan(o: UretimIstegi, film: Film, yolla: Yolla): Promise<void> {
  const { olcek, en: ven, boy: vboy } = olcuKur(o.olcek), [t, e] = [[ven, vboy], [EN, BOY]].map(([en, boy]) => { const x = document.createElement('canvas'); x.width = en!; x.height = boy!; return x; }) as [HTMLCanvasElement, HTMLCanvasElement], c = t.getContext('2d')!, ec = e.getContext('2d')!; c.scale(olcek, olcek); if (!film.hazir) await filmHazirla(film, o.proje, (ad) => api.dosya(o.proje.id, ad));
  for (let k = 0; k < film.kareler; k++) { filmCiz(c, o.cizer, film, k, o.proje, o.oyuncu); const b = await new Promise<Blob | null>((r) => { t.toBlob(r, 'image/jpeg', 0.95); }); if (!b) throw new ArsHata('ARS-501', 'Kare çizilemedi.'); if (k % 8 === 0) { ec.drawImage(t, 0, 0, EN, BOY); o.goster(e); } await yolla(k, 1, (id) => api.videoKare(id, k, b)); }
}
