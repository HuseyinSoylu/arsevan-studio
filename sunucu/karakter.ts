/**
 * "Karakterim" listesi. Karakterler videolardan ayrı saklanır: her karakterin bir klasörü, içinde karakter.json, çizimleri ve kuklanın parça kağıtları vardır.
 * Eski videolardaki karakterler listeye ilk bakışta kopyalanır; videoların kendi dosyalarına dokunulmaz.
 * Hazır karakterin dosyası programdadır; kişi onunla ses kaydettiyse listede yalnız adı ve ayarı durur.
 */
import { createHash, randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { klasorAc } from '../acilis/tarayici.mjs';
import { ArsHata } from '../src/hatalar.ts';
import type { KuklaAyari } from '../src/kukla/tur.ts';
import { type Cizim, cizimCoz, DOSYA_ADI, KUKLA_GEREKLI, KUKLA_ISTEGE_BAGLI, nesne, PARCALAR, type Proje, projeCoz, SINIR, TASLAK_ID } from '../src/ortak.ts';
import { klasorde, KLASOR } from './klasor.ts';
import type { Taslaklar } from './taslak.ts';

/** klasor: çizimlerin kişinin klasöründeki yeri, "dosyalar/cem" gibi; bilinmiyorsa boş. kukla: parça kağıtları var, karakter oynar. taslaklar: bu karakterin oynadığı videolar. */
export interface KarakterOzeti { id: string; ad: string; guncel: string; cizim: Cizim; ayar: KuklaAyari; klasor: string; kukla: boolean; taslaklar: string[] }
interface Kayit { surum: 1; id: string; ad: string; /** adı kişi "Karakterim"de verdi; videodaki ad onu değiştirmez */ adElle: boolean; guncel: string; /** çizimin alındığı videonun kayıt anı */ alinan: string; cizim: Cizim; ayar: KuklaAyari; klasor: string; /** çizimlerin içeriğinden çıkan kimlikler; aynı klasörün eski çizimleri de aynı karakterdir */ izler: string[] }
const KUKLA_DOSYALARI: readonly string[] = [...KUKLA_GEREKLI, ...KUKLA_ISTEGE_BAGLI], var_ = (y: string) => stat(y).then((s) => s.isFile(), () => false), oz = (b: Buffer | string) => createHash('sha256').update(b).digest('hex').slice(0, 24);
/** Çizimin kullandığı dosyalar. "ad", kişinin yüklediği resmin kendi adıdır; "sincap.png" bile olsa klasörde o adla durmaz. */
const dosyalari = (c: Cizim): string[] => { const l = new Set<string>(); JSON.stringify(c, (ad, v: unknown) => { if (ad !== 'ad' && typeof v === 'string' && DOSYA_ADI.test(v)) l.add(v); return v; }); return [...l]; };
/** Çizimin klasörde duran hâli. Eksik yedek dosya çizimden düşer; asıl çizimi eksikse hata verir. */
async function duran(c: Cizim, yol: (d: string) => string): Promise<Cizim> {
  const yok = new Set<unknown>(); for (const d of dosyalari(c)) if (!(await var_(yol(d)))) yok.add(d); if (!yok.size) return c;
  const y = cizimCoz(JSON.parse(JSON.stringify(c, (ad, v: unknown) => (ad !== 'ad' && yok.has(v) ? '' : v)))); if (y.tur !== c.tur || (c.tur === 'katman' && c.katmanlar.some((k) => PARCALAR[k.parca].gerek && yok.has(k.dosya)))) throw new Error(`missing ${[...yok].join(', ')}`); return y;
}
/** Hazır karakter programda duruyor mu? Kaldırılmış olanın videosu açılınca sayfa yerine başkasını koyar. */
const hazirVar = (kim: string) => existsSync(join(import.meta.dirname, '..', 'kahramanlar', kim, 'kahraman.json'));

export class Karakterler {
  private kok: string; private taslaklar: Taslaklar; private klasor: string; private sira: Promise<unknown> = Promise.resolve(); /** videodaki çizimin kimliği; dosyalar bir kez okunur */ private izler: Record<string, string> | null = null; /** günlüğe yazılmış atlamalar; liste sık istenir, aynı satır yinelenmez */ private atlanan = new Set<string>();
  constructor(veri: string, taslaklar: Taslaklar, klasor = KLASOR) { this.kok = join(veri, 'karakterler'); this.taslaklar = taslaklar; this.klasor = klasor; }
  /** Yazan işler sıraya girer; liste ile yeni karakter aynı anda iki kayıt açmaz. */
  private sirayla<T>(is: () => Promise<T>): Promise<T> { const y = this.sira.catch(() => undefined).then(is); this.sira = y; return y; }
  private yeri(id: string) { if (!TASLAK_ID.test(id)) throw new ArsHata('ARS-201'); return join(this.kok, id); }
  private async oku(id: string): Promise<Kayit> { const x = nesne(JSON.parse(await readFile(join(this.yeri(id), 'karakter.json'), 'utf8').catch(() => { throw new ArsHata('ARS-201'); }))), p = projeCoz({ karakter: { ad: x.ad, ayar: x.ayar }, cizim: x.cizim }, id); return { surum: 1, id, ad: p.karakter.ad, adElle: x.adElle === true, guncel: String(x.guncel), alinan: String(x.alinan), cizim: p.cizim, ayar: p.karakter.ayar, klasor: typeof x.klasor === 'string' ? x.klasor : '', izler: Array.isArray(x.izler) ? x.izler.map(String) : [] }; }
  private async yaz(k: Kayit) { const y = join(this.yeri(k.id), 'karakter.json'); await mkdir(this.yeri(k.id), { recursive: true }); await writeFile(`${y}.yeni`, JSON.stringify(k, null, 2), { flush: true }); await this.taslaklar.koy(`${y}.yeni`, y); }
  private async hepsi(): Promise<Kayit[]> { const l = await Promise.all((await readdir(this.kok).catch(() => [])).filter((a) => TASLAK_ID.test(a)).map((id) => this.oku(id).catch(() => null))); return l.filter((k) => k !== null).sort((a, b) => b.guncel.localeCompare(a.guncel)); }

  private async izi(taslak: string, c: Cizim): Promise<string> {
    const yol = join(this.kok, 'izler.json'); this.izler ??= nesne(await readFile(yol, 'utf8').then(JSON.parse).catch(() => ({}))) as Record<string, string>; const ad = `${taslak}/${oz(JSON.stringify(c))}`, eski = this.izler[ad]; if (eski) return eski;
    const l = await Promise.all(dosyalari(await duran(c, (d) => this.taslaklar.dosyaYolu(taslak, d))).map(async (d) => oz(await readFile(this.taslaklar.dosyaYolu(taslak, d))))); this.izler[ad] = oz(l.sort().join()); await mkdir(this.kok, { recursive: true }); await writeFile(yol, JSON.stringify(this.izler)); return this.izler[ad];
  }
  private async cizimAl(k: Kayit, taslak: string, ham: Cizim) { const c = await duran(ham, (d) => this.taslaklar.dosyaYolu(taslak, d)); await mkdir(this.yeri(k.id), { recursive: true }); for (const d of dosyalari(c)) await copyFile(this.taslaklar.dosyaYolu(taslak, d), join(this.yeri(k.id), d)); k.cizim = c; }
  /** Karakterin çizimlerini videonun klasörüne kopyalar. */
  private async cikar(id: string, c: Cizim, taslak: string) { for (const d of dosyalari(c)) await copyFile(join(this.yeri(id), d), this.taslaklar.dosyaYolu(taslak, d)); }
  private async cizimi(k: Kayit): Promise<Cizim> { return duran(k.cizim, (d) => join(this.yeri(k.id), d)).catch(() => { throw new ArsHata('ARS-201'); }); }
  private atla(taslak: string, h: Error) { const m = `Character skipped, draft ${taslak}: ${(h as NodeJS.ErrnoException).code ?? h.message}`; if (!this.atlanan.has(m)) console.error(m); this.atlanan.add(m); }   // ENOENT'in sözünde klasör yolu geçer, yalnız kodu yazılır
  private yeni = (ad: string, ayar: KuklaAyari): Kayit => ({ surum: 1, id: randomBytes(8).toString('hex'), ad, adElle: false, guncel: new Date().toISOString(), alinan: '', cizim: { tur: 'hazir', kim: '' }, ayar, klasor: '', izler: [] });

  /** Videolardaki karakterleri listeye alır. Hazır karakter, kişi onunla ses kaydettiyse girer; adını da yalnız öyle bir videodan alır. */
  async liste(): Promise<KarakterOzeti[]> {
    return this.sirayla(async () => {
      const l = await this.hepsi(), kim = new Map<string, string[]>();
      for (const t of (await this.taslaklar.liste()).reverse()) {
        const p = await this.taslaklar.ac(t.id).catch(() => null); if (!p) continue;
        for (const [ad, c] of [[p.karakter.ad, p.cizim], [p.kendi?.ad ?? '', p.kendi?.cizim]] as const) {
          const hazir = c?.tur === 'hazir'; if (!c || (hazir && !hazirVar(c.kim))) continue; const alinir = !hazir || p.sahneler.some((s) => s.ses);
          try {
            const iz = hazir ? `hazir/${c.kim}` : await this.izi(p.id, c); let k = l.find((x) => x.izler.includes(iz));
            if (!k) { if (!alinir) continue; k = this.yeni(ad, p.karakter.ayar); k.izler = [iz]; if (c === p.cizim && !hazir) k.klasor = p.karakter.klasor; await this.cizimAl(k, p.id, c); k.guncel = k.alinan = p.guncel; await this.yaz(k); l.unshift(k); }
            else if (alinir && p.guncel > k.alinan && k.izler.at(-1) === iz && (JSON.stringify(k.cizim) !== JSON.stringify(c) || (!k.adElle && ad && k.ad !== ad))) { await this.cizimAl(k, p.id, c); k.alinan = p.guncel; if (!k.adElle && ad) k.ad = ad; await this.yaz(k); }
            if (p.cizim === c) kim.set(k.id, [...(kim.get(k.id) ?? []), p.id]);
          } catch (h) { this.atla(p.id, h as Error); }
        }
      }
      return Promise.all(l.sort((a, b) => b.guncel.localeCompare(a.guncel)).map((k) => this.ozet(k, kim.get(k.id) ?? [])));
    });
  }
  private async ozet(k: Kayit, taslaklar: string[]): Promise<KarakterOzeti> { const { id, ad, guncel, cizim, ayar, klasor } = k; return { id, ad: ad.trim() || 'Adsız', guncel, cizim, ayar, klasor, kukla: cizim.tur === 'hazir' || (await Promise.all(KUKLA_GEREKLI.map((d) => this.kuklaDosyasi(k, d)))).every(Boolean), taslaklar }; }

  /** Kuklanın dosyası; adı set klasöründeki adıdır. Karakter kukla olarak konduysa çizimin kendi dosyasıdır. Set olarak konduysa kişinin klasörüne bakılır.
   * Oradaki kağıt yenidir: yardımcı onu sonradan çizmiş olabilir. Klasör silindiyse saklanan kopya kullanılır. */
  private async kuklaDosyasi(k: Kayit, ad: string): Promise<string> {
    if (k.cizim.tur === 'kukla') { const d = k.cizim.dosyalar[ad as (typeof KUKLA_GEREKLI)[number]]; return d ? join(this.yeri(k.id), d) : ''; }
    const kopya = join(this.yeri(k.id), ad), asil = k.klasor ? klasorde(join(k.klasor, ad), this.klasor) : ''; if (!asil || !(await var_(asil))) return (await var_(kopya)) ? kopya : '';
    const a = await stat(asil), b = await stat(kopya).catch(() => null); if (!b || b.mtimeMs < a.mtimeMs || b.size !== a.size) await copyFile(asil, kopya).catch(() => undefined); return asil;
  }
  /** Çizimin veya kuklanın dosyası; yoksa boş. */
  async dosya(id: string, ad: string): Promise<string> { if (KUKLA_DOSYALARI.includes(ad)) return this.kuklaDosyasi(await this.oku(id), ad); if (!DOSYA_ADI.test(ad)) throw new ArsHata('ARS-204'); return join(this.yeri(id), ad); }
  /** Yardımcı bir klasördeki karakteri videoya koydu. Aynı klasör aynı karakterdir, yeni çizimleri eskisinin yerine geçer. */
  async setten(taslak: string, klasor: string): Promise<void> {
    await this.sirayla(async () => {
      const p = await this.taslaklar.ac(taslak); if (p.cizim.tur === 'hazir') return; const iz = await this.izi(p.id, p.cizim), l = await this.hepsi(), k = l.find((x) => x.klasor.toLowerCase() === klasor.toLowerCase()) ?? l.find((x) => !x.klasor && x.izler.includes(iz)) ?? this.yeni(p.karakter.ad, p.karakter.ayar);
      await this.cizimAl(k, p.id, p.cizim); k.izler = [...k.izler.filter((x) => x !== iz), iz]; k.klasor = klasor; if (!k.adElle && p.karakter.ad) k.ad = p.karakter.ad; k.guncel = new Date().toISOString(); k.alinan = p.guncel; await this.yaz(k); for (const d of KUKLA_DOSYALARI) await this.kuklaDosyasi(k, d);
    });
  }
  /** Adı ve kaydırıcıları değiştirir. */
  async degistir(id: string, g: Record<string, unknown>): Promise<void> { await this.sirayla(async () => { const k = await this.oku(id); if (typeof g.ad === 'string') { k.ad = g.ad.slice(0, SINIR.ad); k.adElle = true; } if (g.ayar !== undefined) k.ayar = projeCoz({ karakter: { ayar: g.ayar } }, id).karakter.ayar; await this.yaz(k); }); }
  /** Bu karakterle boş bir video açar. */
  async video(id: string): Promise<Proje> { const k = await this.oku(id), cizim = await this.cizimi(k), t = await this.taslaklar.yarat(); await this.cikar(id, cizim, t.id); return this.taslaklar.yaz(t.id, { ...t, karakter: { ...t.karakter, ad: k.ad, ayar: k.ayar, klasor: k.klasor }, cizim }); }
  /** Karakteri açık videoya koyar: çizimleri videonun klasörüne kopyalanır, kaydı sayfa yazar. */
  async koy(id: string, taslak: string): Promise<Pick<KarakterOzeti, 'ad' | 'ayar' | 'klasor' | 'cizim'>> { const k = await this.oku(id), { ad, ayar, klasor } = k, cizim = await this.cizimi(k); await this.taslaklar.ac(taslak); await this.cikar(id, cizim, taslak); return { ad, ayar, klasor, cizim }; }
  /** Karakterin klasörünü dosya gezgininde açar. */
  async klasorAc(id: string): Promise<void> {
    const k = await this.oku(id), asil = k.klasor ? klasorde(k.klasor, this.klasor) : '', var_ = !!asil && (await stat(asil).then((s) => s.isDirectory(), () => false)); klasorAc(var_ ? asil : this.yeri(id));
  }
}
