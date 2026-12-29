/** İşçinin içinde sayfa yoktur. Çizim kodunun istediği tek sayfa işlevini, boş tuval açmayı burası karşılar; çizim modüllerinden önce yüklenmelidir. */
let islemcide = false;
/** Açıksa bundan sonra açılan tuvaller ekran kartı yerine işlemcide çizilir. İlk tuvalden önce seçilir. */
export const islemcideCiz = (evet: boolean): void => { islemcide = evet; };
const tuvalAc = (): OffscreenCanvas => {
  const t = new OffscreenCanvas(300, 150), al = t.getContext.bind(t) as (tur: string, ayar?: object) => unknown;
  return Object.assign(t, { getContext: (tur: string, ayar?: object) => al(tur, tur === '2d' && islemcide ? { ...ayar, willReadFrequently: true } : ayar), toBlob: (ver: (b: Blob | null) => void, type?: string, quality?: number) => { t.convertToBlob({ ...(type ? { type } : {}), ...(quality === undefined ? {} : { quality }) }).then(ver, () => ver(null)); } });
};
Object.assign(globalThis, { document: { createElement: (ad: string) => { if (ad !== 'canvas') throw new Error(`İşçide ${ad} açılamaz.`); return tuvalAc(); } } });
