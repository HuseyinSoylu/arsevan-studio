/** "Sıradaki adım" kutusuna bilgi verir. Adımı src/ajan/sirada.ts hesaplar; burada klasör okunur ve izlenir. Resim açılmaz: çizimin tutup tutmadığını komutlar denetim.json dosyasına yazar. */
import { type FSWatcher, mkdirSync, watch } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { AdimDurumu } from '../src/adim.ts';
import { DENETIM_DOSYASI, type Dosya, karakterKlasoru, siradakiAdim } from '../src/ajan/sirada.ts';
import { icerikIzi, nesne, projeCoz, type Proje } from '../src/ortak.ts';
import { KLASOR } from './klasor.ts';
import type { Taslaklar } from './taslak.ts';
import type { VideoIsleri } from './video.ts';

/** Klasördeki hareketten sonra beklenen süre (ms). Kopyalanan dosya parça parça büyür; boyu bu süre boyunca aynı kalan dosya gelmiş sayılır. */
const ARA = 400;

export const SECENEK_DOSYASI = 'karakter-secenek.png';
export class Adimlar {
  private taslaklar: Taslaklar; private video: Pick<VideoIsleri, 'sonVideo'>; private haber: () => void; private kok: string; private saat: () => number; private hafiza: () => Promise<Record<string, unknown>>;
  private izleyen: FSWatcher | null = null; private sayac: ReturnType<typeof setTimeout> | undefined; /** dosyaların son görülen boyu */ private boylar = new Map<string, number>();
  /** haber: klasörde bir şey değişti, sayfa adımı yeniden sorsun. kok: içinde "dosyalar" bulunan klasör. hafiza: komutların sakladığı bilgi. */
  constructor(o: { taslaklar: Taslaklar; video: Pick<VideoIsleri, 'sonVideo'>; haber: () => void; kok?: string; saat?: () => number; hafiza?: () => Promise<Record<string, unknown>> }) { this.taslaklar = o.taslaklar; this.video = o.video; this.haber = o.haber; this.kok = o.kok ?? KLASOR; this.saat = o.saat ?? Date.now; this.hafiza = o.hafiza ?? (async () => ({})); }

  /** Üç karakter taslağının yan yana resmi; komut her çizimde üstüne yazar. */
  get secenekYolu(): string { return join(this.kok, 'calisma', SECENEK_DOSYASI); }
  /** Resmin yazıldığı an. Önceki videodan kalan resim bu videonun seçeneği değildir, sayılmaz. */
  private async secenek(taslak: string): Promise<number | null> { const s = await stat(this.secenekYolu).catch(() => null), an = Math.round(s?.mtimeMs ?? 0); return s?.isFile() && an >= (await this.taslaklar.dogum(taslak)) ? an : null; }
  /** İlk soruda başlar. Klasör silinirse veya izlenemezse sonraki soruda yeniden denenir. */
  private izle() {
    if (this.izleyen) return; const birak = () => { this.izleyen?.close(); this.izleyen = null; }; try { const y = join(this.kok, 'dosyalar'); mkdirSync(y, { recursive: true }); this.izleyen = watch(y, { recursive: true, persistent: false }, () => this.kipirdadi()); this.izleyen.on('error', birak); } catch { birak(); }
  }
  /** Art arda gelen olaylar tek haberde birleşir. */
  private kipirdadi() { if (this.sayac) return; this.sayac = setTimeout(() => { this.sayac = undefined; this.haber(); }, ARA); this.sayac.unref(); }
  kapat(): void { clearTimeout(this.sayac); this.sayac = undefined; this.izleyen?.close(); this.izleyen = null; }

  /** "dosyalar" klasörü ve bir alt düzeyi. Yazılması süren dosya listeye girmez; boyu bir sonraki bakışta aynıysa girer. */
  async dosyalar(): Promise<Dosya[]> {
    const l: string[] = []; for (const x of await readdir(join(this.kok, 'dosyalar'), { withFileTypes: true }).catch(() => [])) { if (x.isFile()) l.push(`dosyalar/${x.name}`); else if (x.isDirectory()) for (const y of await readdir(join(this.kok, 'dosyalar', x.name), { withFileTypes: true }).catch(() => [])) if (y.isFile()) l.push(`dosyalar/${x.name}/${y.name}`); }
    const boylar = new Map<string, number>(), d: Dosya[] = []; let suren = false;
    for (const yol of l) { const s = await stat(join(this.kok, yol)).catch(() => null); if (!s) continue; boylar.set(yol, s.size); if (s.size > 0 && (this.boylar.get(yol) === s.size || this.saat() - s.mtimeMs > ARA)) d.push({ yol, boyut: s.size, an: Math.round(s.mtimeMs) }); else if (s.size > 0) suren = true; }
    this.boylar = boylar; if (suren) this.kipirdadi(); return d;
  }

  /** Komut bu seslerin tekrarlarına baktı mı? Baktıysa sesi yazıya dökülemeyen video da ilerler. */
  private async ayiklandi(p: Proje): Promise<boolean> { const x = nesne((await this.hafiza()).ayikla), l = p.sahneler.flatMap((s) => (s.ses ? [s.ses.dosya] : [])); return !!l.length && x.taslak === p.id && x.sesler === l.join(' '); }
  /** taslak: açık videonun adı; daha kaydedilmemiş yeni videoda boş. kukla: karakter parça kağıtlarından oynuyor. */
  async al(taslak: string, kukla?: boolean): Promise<AdimDurumu> {
    this.izle(); const p = taslak ? await this.taslaklar.ac(taslak) : projeCoz({}, ''), klasor = karakterKlasoru(p), [dosyalar, son, ayiklandi, denetim] = await Promise.all([this.dosyalar(), taslak ? this.video.sonVideo(taslak) : null, this.ayiklandi(p), klasor ? readFile(join(this.kok, klasor, DENETIM_DOSYASI), 'utf8').then((x) => JSON.parse(x) as unknown).catch(() => null) : null]);
    const a = siradakiAdim(p, dosyalar, denetim, { video: !son ? 'yok' : son.iz === icerikIzi(p) ? 'yeni' : 'eski', ayiklandi, ...(kukla === undefined ? {} : { kukla }) });
    if (a.adim === 'karakter' && taslak) { const secenek = await this.secenek(taslak); if (secenek !== null) return { ...a, secenek }; }
    return a.adim === 'sahne' && son ? { ...a, adim: 'video' } : a;   // sahnesiz video yapan kişi sahne istemiyor; yalnız videosunu yeniler
  }
}
