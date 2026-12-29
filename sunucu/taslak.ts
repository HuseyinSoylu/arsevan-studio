/** Taslakları bu bilgisayarda saklar: her taslağın bir klasörü, içinde proje.json, WAV ve PNG dosyaları vardır. */
import { randomBytes } from 'node:crypto';
import { mkdir, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { ArsHata } from '../src/hatalar.ts';
import { type Cizim, DOSYA_ADI, nesne, type Proje, projeCoz, SINIR, TASLAK_ID } from '../src/ortak.ts';

type Tasi = (yeni: string, eski: string) => Promise<void>;
/** Windows, o anda okunan dosyanın yerine yenisini koymaz; virüs tarayıcısı veya yedekleme programı dosyayı kısa süre tutabilir. Bu durumda aralığı ikiye katlayarak dokuz kez dener, toplam 1,3 saniye bekler. */
export async function yerineKoy(yeni: string, eski: string, degistir: Tasi = rename, bekle: (ms: number) => Promise<unknown> = setTimeout): Promise<void> {
  for (let ms = 5; ; ms *= 2) try { await degistir(yeni, eski); return; } catch (h) { if (ms > 1000 || !['EPERM', 'EACCES', 'EBUSY'].includes((h as NodeJS.ErrnoException).code ?? '')) throw h; await bekle(ms); }
}

export interface TaslakOzeti { id: string; ad: string; guncel: string; adim: number; cizim: Cizim; /** videosu yapılmış mı */ bitti: boolean; /** ses kaydı, yazı veya kendi resmi var mı */ dolu: boolean }
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
/** Kuklanın kayıt dosyası birkaç sayıdır. */
const EN_COK_JSON = 16_000;
/** Dosyanın içeriği adındaki uzantıyla aynı türde mi. */
function turDenetle(ad: string, b: Buffer) { if (ad.endsWith('.json')) { if (b.length > EN_COK_JSON) throw new ArsHata('ARS-203'); try { nesne(JSON.parse(b.toString('utf8'))); } catch { throw new ArsHata('ARS-204', 'Kukla kaydı okunamadı.'); } return; } if (ad.endsWith('.png')) { if (b.length > SINIR.png) throw new ArsHata('ARS-203'); if (!b.subarray(0, 8).equals(PNG)) throw new ArsHata('ARS-404'); } else { if (b.length > SINIR.wav) throw new ArsHata('ARS-203'); if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WAVE') throw new ArsHata('ARS-301'); } }

export class Taslaklar {
  private kok: string; private sira = new Map<string, Promise<unknown>>(); /** taslağı en son yazan sekme */ private sonYazan = new Map<string, string>(); private saat: () => number; /** dosyayı yerine koyar, meşgulse bekler; testte sahte saatle ilerler */ readonly koy: typeof yerineKoy;
  constructor(kok: string, saat: () => number = Date.now, koy: typeof yerineKoy = yerineKoy) { this.kok = join(kok, 'taslaklar'); this.saat = saat; this.koy = koy; }
  private klasor(id: string) { if (!TASLAK_ID.test(id)) throw new ArsHata('ARS-201'); return join(this.kok, id); }
  dosyaYolu(id: string, ad: string) { if (!DOSYA_ADI.test(ad)) throw new ArsHata('ARS-204'); return join(this.klasor(id), ad); }

  /** Videonun açıldığı an (ms). */
  async dogum(id: string): Promise<number> { return Math.round((await stat(this.klasor(id))).birthtimeMs); }
  async liste(): Promise<TaslakOzeti[]> {
    const adlar = await readdir(this.kok).catch(() => []), l = await Promise.all(adlar.filter((a) => TASLAK_ID.test(a)).map(async (id) => { try { const p = await this.json(id); return { id, ad: p.karakter.ad.trim() || 'Adsız', guncel: p.guncel, adim: p.adim, cizim: p.cizim, bitti: !!(await stat(join(this.klasor(id), 'videolar', 'son.json')).catch(() => null)), dolu: p.sahneler.some((s) => s.ses || s.anlati.trim()) || p.cizim.tur !== 'hazir' || !!p.kendi }; } catch { return null; } }));
    return l.filter((x) => x !== null).sort((a, b) => b.guncel.localeCompare(a.guncel));
  }
  private metin(id: string): Promise<string> { return readFile(join(this.klasor(id), 'proje.json'), 'utf8').catch(() => { throw new ArsHata('ARS-201'); }); }
  private async json(id: string): Promise<Proje> { const m = await this.metin(id); try { return projeCoz(JSON.parse(m), id); } catch { throw new ArsHata('ARS-201', 'Taslak dosyası bozulmuş.'); } }
  /** Taslağı açar. Program kullanıcının ses ve resim dosyalarını hiçbir zaman kendiliğinden silmez. */
  ac(id: string): Promise<Proje> { return this.json(id); }
  async yarat(): Promise<Proje> { const id = randomBytes(8).toString('hex'); try { await mkdir(this.klasor(id), { recursive: true }); } catch { throw new ArsHata('ARS-202'); } return this.yaz(id, {}); }
  /** sekme: yazan sekmenin adı. Taslağı arada başka bir sekme değiştirdiyse eski sayfanın kaydı onun üstüne yazılmaz.
   * Aynı taslağın yazmaları sıraya girer. Dosya önce yanına yazılır, sonra adı değişir; yarım taslak kalmaz. */
  yaz(id: string, ham: unknown, sekme = ''): Promise<Proje> {
    const k = this.klasor(id), gelen = projeCoz(nesne(ham), id), p = { ...gelen, guncel: new Date(this.saat()).toISOString() }, once = this.sira.get(id) ?? Promise.resolve();
    const is = once.catch(() => undefined).then(async () => { await stat(k).catch(() => { throw new ArsHata('ARS-201'); }); if (sekme && gelen.guncel && this.sonYazan.get(id) !== sekme) { const eski = await this.json(id).catch(() => null); if (eski && eski.guncel !== gelen.guncel) throw new ArsHata('ARS-205'); } try { const y = join(k, 'proje.json'), g = `${y}.yeni`; await writeFile(g, JSON.stringify(p, null, 2), { flush: true }); await this.koy(g, y); this.sonYazan.set(id, sekme); } catch { throw new ArsHata('ARS-202'); } return p; }); this.sira.set(id, is); return is;
  }
  async dosyaYaz(id: string, ad: string, b: Buffer) { const y = this.dosyaYolu(id, ad); turDenetle(ad, b); await stat(this.klasor(id)).catch(() => { throw new ArsHata('ARS-201'); }); try { await writeFile(y, b); } catch { throw new ArsHata('ARS-202'); } }
}
