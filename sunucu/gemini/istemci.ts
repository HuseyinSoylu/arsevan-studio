/** Resmî Gemini Interactions API bağlantısı. Anahtar yalnız bu nesnenin belleğinde durur; hedef adres sabittir ve yönlendirme izlenmez. */
import { ArsHata, type HataKodu } from '../../src/hatalar.ts';
import { GEMINI, type GeminiIsi } from '../../src/gemini.ts';
import { senaryoOku } from '../../src/ice-al/senaryoJson.ts';
import { nesne } from '../../src/ortak.ts';

const ADRES = 'https://generativelanguage.googleapis.com', EN_COK_CEVAP = 40e6;
const yazi = { type: 'string' }, SEMA = { type: 'object', properties: { character: yazi, style: yazi, scenes: { type: 'array', minItems: 3, maxItems: 3, items: { type: 'object', properties: { narration: yazi, visual: yazi }, required: ['narration', 'visual'] } } }, required: ['character', 'style', 'scenes'] };
export interface GeminiSonucu { metin?: string; png?: Buffer }

export class Gemini {
  #anahtar = ''; private adres: string; private sure: { metin: number; gorsel: number };
  /** adres yalnız testte değişir; uygulamada dışarıdan verilemez. */
  constructor(adres = ADRES, sure = { metin: 60_000, gorsel: 180_000 }) { this.adres = adres; this.sure = sure; }
  get hazir() { return !!this.#anahtar; }
  anahtarKoy(v: unknown) { if (typeof v !== 'string' || !/^[\x21-\x7e]{20,200}$/.test(v.trim())) throw new ArsHata('ARS-602', 'Biçimi Gemini anahtarına benzemiyor.'); this.#anahtar = v.trim(); }
  anahtarSil() { this.#anahtar = ''; }

  async iste(is: GeminiIsi, istem: string, onay: unknown, dur?: AbortSignal): Promise<GeminiSonucu> {
    if (onay !== true) throw new ArsHata('ARS-607'); if (!this.#anahtar) throw new ArsHata('ARS-601'); const metinMi = is === 'sahne';
    const govde = metinMi
      ? { model: GEMINI.metin.model, input: istem, store: false, generation_config: { max_output_tokens: GEMINI.metin.enCokCikti }, response_format: { type: 'text', mime_type: 'application/json', schema: SEMA } }
      : { model: GEMINI.gorsel.model, input: istem, store: false, response_format: { type: 'image', mime_type: 'image/png', background: is === 'karakter' ? 'transparent' : 'opaque', aspect_ratio: is === 'karakter' ? '1:1' : '9:16', image_size: '1K' } };
    const zaman = new AbortController(), z = setTimeout(() => zaman.abort(), metinMi ? this.sure.metin : this.sure.gorsel);
    try {
      const y = await fetch(`${this.adres}/v1beta/interactions`, { method: 'POST', redirect: 'error', signal: dur ? AbortSignal.any([zaman.signal, dur]) : zaman.signal, headers: { 'x-goog-api-key': this.#anahtar, 'Content-Type': 'application/json', 'Api-Revision': '2026-05-20' }, body: JSON.stringify(govde) }), ham = await govdeOku(y);
      if (!y.ok) throw this.hata(y.status, ham); return metinMi ? { metin: metinAl(ham) } : { png: pngAl(ham) };
    } catch (h) { if (h instanceof ArsHata) throw h; if (zaman.signal.aborted) throw new ArsHata('ARS-604'); if (dur?.aborted) throw new ArsHata('ARS-606', 'İstek iptal edildi. Google bu isteği yine de ücretlendirmiş olabilir.'); throw new ArsHata('ARS-606', 'Google’a bağlanılamadı. İnternetini kontrol et.'); } finally { clearTimeout(z); }
  }
  /** Sağlayıcının açıklamasını kısaltır; içinde anahtar geçerse çıkarır. */
  private hata(durum: number, ham: string): ArsHata {
    let kod = '', m = ''; try { const e = nesne(nesne(JSON.parse(ham)).error); kod = typeof e.code === 'string' ? e.code : ''; m = typeof e.message === 'string' ? e.message : ''; } catch { /* gövde JSON değil */ }
    m = m.replaceAll(this.#anahtar, '***').replace(/AIza[\w-]{10,}/g, '***').slice(0, 240); const k: HataKodu = durum === 401 || /api key not valid/i.test(m) ? 'ARS-602' : durum === 429 ? 'ARS-603' : durum === 504 ? 'ARS-604' : 'ARS-606'; return new ArsHata(k, k === 'ARS-606' ? `Google’ın yanıtı ${durum}${kod ? ` (${kod})` : ''}: ${m || 'açıklama yok'}` : '');
  }
}
async function govdeOku(y: Response): Promise<string> { const p: Uint8Array[] = []; let n = 0; if (y.body) for await (const b of y.body as unknown as AsyncIterable<Uint8Array>) { n += b.length; if (n > EN_COK_CEVAP) throw new ArsHata('ARS-605', 'Cevap çok büyük.'); p.push(b); } return Buffer.concat(p).toString('utf8'); }
/** Tamamlanmış cevaptaki model çıktısının bloklarını verir. */
function bloklar(ham: string): Record<string, unknown>[] {
  let v: Record<string, unknown>; try { v = nesne(JSON.parse(ham)); } catch { throw new ArsHata('ARS-605'); } if (v.status !== undefined && v.status !== 'completed') throw new ArsHata('ARS-605', `İstek tamamlanmadı (${String(v.status).slice(0, 40)}).`);
  return (Array.isArray(v.steps) ? v.steps : []).map(nesne).filter((s) => s.type === 'model_output').flatMap((s) => (Array.isArray(s.content) ? s.content.map(nesne) : []));
}
function metinAl(ham: string): string { const m = bloklar(ham).filter((b) => b.type === 'text' && typeof b.text === 'string').map((b) => b.text as string).join(''); try { senaryoOku(m); } catch (h) { throw new ArsHata('ARS-605', h instanceof ArsHata ? h.ayrinti : ''); } return m; }
function pngAl(ham: string): Buffer { const b = bloklar(ham).findLast((x) => x.type === 'image' && typeof x.data === 'string'); if (!b) throw new ArsHata('ARS-605', 'Cevapta resim yok.'); const d = Buffer.from(b.data as string, 'base64'); if (d.toString('latin1', 1, 4) !== 'PNG') throw new ArsHata('ARS-605', 'Gelen resim PNG değil.'); return d; }
