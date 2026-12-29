/** Hikâyedeki öbür kişi: kağıdı takım çizer, program küçük yüzlerin yerini kare koddan okur, konuşurken ağzı oynar. Elle çizilmiş kağıtta yüz parçası yoktur. */
import { afterEach, describe, expect, it, vi } from 'vitest';
// @ts-expect-error çizim takımı düz JavaScript
import { kisi, kisiKagidi } from '../cizim/sahne.mjs';
// @ts-expect-error çizim takımı düz JavaScript
import { hazirla } from '../cizim/takim.mjs';
import { svgOku } from '../src/ajan/svg.ts';
import { kodOku, yanKirpar, yanYuzu, type YanResmi } from '../src/kukla/yanKisi.ts';

const YALIN = { renk: { ten: '#e0a889' }, bas: { tip: 'insan' } }, KUS = { renk: { ten: '#d9cfc0' }, bas: { tip: 'gaga' }, govde: { tip: 'gomlek', renk: '#e3b04b' } };
/** Kağıttaki kare kodu boyar; geri kalanı yeşildir. */
function boya(svg: string, kat: number): Uint8ClampedArray {
  const en = 1024 * kat, d = new Uint8ClampedArray(en * 900 * kat * 4); for (let i = 0; i < d.length; i += 4) { d[i + 1] = 255; d[i + 3] = 255; }
  for (const [, x, y, w, h, renk] of svg.matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" fill="#(000000|ffffff)"\/>/g)) for (let Y = Number(y) * kat; Y < (Number(y) + Number(h)) * kat; Y++) for (let X = Number(x) * kat; X < (Number(x) + Number(w)) * kat; X++) d.fill(renk === 'ffffff' ? 255 : 0, (Y * en + X) * 4, (Y * en + X) * 4 + 3);
  return d;
}

describe('yan kişi', () => {
  it.each([1, 2])('kağıt %i kat büyükken her kişinin yüz yerleri okunur ve başın içindedir', (kat) => {
    const d = boya(kisiKagidi([kisi(YALIN), kisi(KUS)]), kat); for (const satir of [0, 1]) { const l = kodOku(d, 1024 * kat, satir)!; expect(l).toHaveLength(3); for (const p of l) { expect(p.en).toBeGreaterThan(10); expect(p.boy).toBeGreaterThan(10); expect(p.x + p.en).toBeLessThanOrEqual(512); expect(p.y).toBeGreaterThan(138); expect(p.y + p.boy).toBeLessThan(400); expect(p.olcek * p.en).toBeLessThanOrEqual(162); expect(p.olcek * p.boy).toBeLessThanOrEqual(92); } }
  });
  it('tek kişilik kağıtta ikinci sıra boştur, bozuk kod okunmaz', () => {
    const d = boya(kisiKagidi([kisi(YALIN)]), 1); expect(kodOku(d, 1024, 0)).not.toBeNull(); expect(kodOku(d, 1024, 1)).toBeNull(); const i = ((14 + 3) * 1024 + 46 + 7 * 12 + 3) * 4, ters = 255 - d[i]!; d.fill(ters, i, i + 3); expect(kodOku(d, 1024, 0)).toBeNull();
  });
  it('iki kişinin kesme yerleri ayrı adlıdır', () => { const l = [...kisiKagidi([kisi(YALIN), kisi(YALIN)]).matchAll(/<clipPath id="([^"]+)"><path d="([^"]+)"/g)], ad = new Map<string, string>(); for (const [, id, d] of l) { expect(ad.get(id!) ?? d).toBe(d); ad.set(id!, d!); } expect(l.length).toBeGreaterThan(10); });
  it('uzun sakallı yan kişinin boynu, başı ayrı kesilen kahramanınkinden kısadır', () => { const sakalli = { ad: 'Deneme', ...YALIN, bas: { tip: 'insan', sakal: 'uzun' } }, yan = kisi(sakalli).kisi.k.oran.boyunBoy; expect(yan).toBeLessThan(hazirla(sakalli).k.oran.boyunBoy - 0.1); expect(yan).toBeGreaterThanOrEqual(0.6); });
  it('yanlış yazılan kağıt ne yazılacağını söyler', () => { for (const l of [[], [YALIN], kisi(YALIN), [1, 2, 3].map(() => kisi(YALIN))]) expect(() => kisiKagidi(l)).toThrow('kisiKagidi([kisi({ ... })])'); });
  it('konuşurken ağzı sese uyar, susunca kapanır; şaşkınken gözü şaşkın kalır', () => {
    const ad = (s: string) => s as unknown as HTMLCanvasElement, y: YanResmi = { normal: ad('normal'), saskin: ad('saskin'), yuzler: { a: ad('a'), e: ad('e'), o: ad('o'), goz: ad('goz'), 'saskin-kapali': ad('saskin-kapali'), 'saskin-a': ad('saskin-a') } };
    expect((['a', 'e', 'o', 'kapali'] as const).map((s) => yanYuzu(y, false, true, s, false))).toEqual(['a', 'e', 'o', 'normal']); expect(yanYuzu(y, false, false, 'a', false)).toBe('normal'); expect(yanYuzu(y, false, false, 'a', true)).toBe('goz');
    expect((['a', 'o', 'kapali'] as const).map((s) => yanYuzu(y, true, true, s, false))).toEqual(['saskin-a', 'saskin', 'saskin-kapali']); expect(yanYuzu(y, true, false, 'a', true)).toBe('saskin');
    const elle = { ...y, yuzler: null }; expect(yanYuzu(elle, false, true, 'a', true)).toBe('normal'); expect(yanYuzu(elle, true, true, 'a', true)).toBe('saskin');
  });
  it('arada bir göz kırpar, iki kişi birlikte kırpmaz', () => { let bir = 0, birlikte = 0; for (let ms = 0; ms < 30000; ms += 40) { const a = yanKirpar(ms, 1), b = yanKirpar(ms, 2); bir += Number(a); birlikte += Number(a && b); } expect(bir * 40).toBeGreaterThan(700); expect(bir * 40).toBeLessThan(1700); expect(birlikte * 40).toBeLessThan(200); });
});

describe('kağıdın büyüklüğü', () => {
  afterEach(() => vi.unstubAllGlobals());
  /** SVG'nin yalnız kök etiketini okuyan basit belge. */
  const oku = (metin: string) => { vi.stubGlobal('DOMParser', class { parseFromString(m: string) { const a = new Map([...m.slice(0, m.indexOf('>')).matchAll(/([\w-]+)="([^"]*)"/g)].map(([, ad, d]) => [ad!, d!])); return { querySelector: () => null, documentElement: { localName: 'svg', namespaceURI: a.get('xmlns'), getAttribute: (ad: string) => a.get(ad) ?? null, setAttribute: (ad: string, d: string) => void a.set(ad, d), querySelectorAll: () => [] } }; } }); const k = svgOku(metin, 'yan.mjs'); return ['width', 'height', 'viewBox'].map((ad) => k.getAttribute(ad)); };
  const kagit = (ek: string, en = 1024, boy = 1536) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${en} ${boy}"${ek}></svg>`;
  it('data-kat="2" kağıdı iki kat büyütür, mekânı ve öbür kağıtları değiştirmez', () => {
    const [w, h, kutu] = oku(kagit('')); expect(oku(kagit(' data-kat="2"'))).toEqual([String(2 * Number(w)), String(2 * Number(h)), kutu]); expect(oku(kagit(' data-kat="9"'))).toEqual([w, h, kutu]); expect(oku(kagit(' data-kat="2"', 1080, 1920))).toEqual(oku(kagit('', 1080, 1920)));
    expect(oku(kisiKagidi([kisi(YALIN)]))[0]).toBe(String(2 * Number(w)));
  });
});
