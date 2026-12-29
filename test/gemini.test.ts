import { afterEach, describe, expect, it, vi } from 'vitest';
import { Gemini } from '../sunucu/gemini/istemci.ts';
import { cevap, hataCevabi, sahteGemini, type Yanit } from './sahteGemini.ts';

const ANAHTAR = 'sahte-anahtar-0123456789abcdef', SAHNE = { narration: 'Merhaba.', visual: 'Oda' }, IYI = JSON.stringify({ character: 'Defne', style: 'Sade', scenes: [SAHNE, SAHNE, SAHNE] }), PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
let kapat: (() => Promise<void>) | undefined; afterEach(async () => { vi.useRealTimers(); await kapat?.(); kapat = undefined; });
async function kur(y: Yanit) { const s = await sahteGemini(() => y); kapat = s.kapat; const g = new Gemini(s.adres, { metin: 1000, gorsel: 1000 }); g.anahtarKoy(ANAHTAR); return { s, g }; }

describe('Gemini bağlantısı (sahte sunucu)', () => {
  it('sahne metnini ister ve belgedeki yanıtı okur', async () => {
    const { s, g } = await kur(cevap([{ type: 'text', text: IYI }])); expect(await g.iste('sahne', 'Konu', true)).toEqual({ metin: IYI }); const [i] = s.istekler; expect(i!.yol).toBe('/v1beta/interactions'); expect(i!.basliklar['x-goog-api-key']).toBe(ANAHTAR); expect(i!.basliklar['api-revision']).toBe('2026-05-20'); expect(i!.govde).toMatchObject({ model: 'gemini-3.8-flash', store: false, response_format: { type: 'text', mime_type: 'application/json' } });
  });
  it('karakter için saydam PNG ister', async () => { const { s, g } = await kur(cevap([{ type: 'image', mime_type: 'image/png', data: PNG.toString('base64') }])); expect((await g.iste('karakter', 'Çiz', true)).png).toEqual(PNG); expect(s.istekler[0]!.govde).toMatchObject({ model: 'gemini-nano-banana-3', store: false, response_format: { background: 'transparent', aspect_ratio: '1:1' } }); });
  it('onay ve anahtar olmadan ağa çıkmaz', async () => { const { s, g } = await kur(cevap([])); await expect(g.iste('sahne', 'x', 'evet')).rejects.toMatchObject({ kod: 'ARS-607' }); g.anahtarSil(); await expect(g.iste('sahne', 'x', true)).rejects.toMatchObject({ kod: 'ARS-601' }); expect(s.istekler).toHaveLength(0); });
  it.each([['yarım JSON', cevap([{ type: 'text', text: '{"character":' }])], ['iki sahne', cevap([{ type: 'text', text: JSON.stringify({ character: 'a', style: 'b', scenes: [SAHNE, SAHNE] }) }])], ['JSON olmayan gövde', { durum: 200, govde: '<html>' }], ['tamamlanmamış istek', cevap([{ type: 'text', text: IYI }], 'incomplete')]])('hatalı cevap: %s', async (_ad, y) => { const { s, g } = await kur(y); await expect(g.iste('sahne', 'x', true)).rejects.toMatchObject({ kod: 'ARS-605' }); expect(s.istekler).toHaveLength(1); });
  it.each([[401, 'authentication', 'ARS-602'], [429, 'rate_limit_exceeded', 'ARS-603'], [402, 'payment_required', 'ARS-606'], [503, 'service_unavailable', 'ARS-606']])('%i yanıtı %s', async (durum, code, kod) => { const { s, g } = await kur(hataCevabi(durum, code, `Hata ${ANAHTAR}`)); const h = await g.iste('sahne', 'x', true).catch((x: Error) => x) as Error; expect(h).toMatchObject({ kod }); expect(h.message).not.toContain(ANAHTAR); expect(s.istekler).toHaveLength(1); });
  it('cevap gelmezse süre sonunda bırakır', async () => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }); const { s, g } = await kur('susar'), i = expect(g.iste('sahne', 'x', true)).rejects.toMatchObject({ kod: 'ARS-604' }); await s.bekle(); await vi.advanceTimersByTimeAsync(1000); await i; });
  it('kullanıcı iptal edebilir', async () => { const { s, g } = await kur('susar'), d = new AbortController(), i = expect(g.iste('sahne', 'x', true, d.signal)).rejects.toMatchObject({ kod: 'ARS-606' }); await s.bekle(); d.abort(); await i; });
  it('yönlendirmeyi izlemez', async () => { const { s, g } = await kur({ durum: 302, govde: '', basliklar: { Location: 'http://127.0.0.1:1/' } }); await expect(g.iste('sahne', 'x', true)).rejects.toMatchObject({ kod: 'ARS-606' }); expect(s.istekler).toHaveLength(1); });
  it('biçimi bozuk anahtarı almaz', () => { const g = new Gemini(); expect(() => g.anahtarKoy('a b\r\nHost: x')).toThrow('ARS-602'); expect(g.hazir).toBe(false); expect(JSON.stringify(g)).not.toContain('anahtar'); });
});
