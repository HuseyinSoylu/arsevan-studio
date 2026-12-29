/** Sayfanın yazı tipleri işçide yoktur. Sayfa listeyi çıkarır, işçi aynı dosyaları açar; tuvale yazılan yazı iki yerde aynı görünür. */
export interface YaziTipi { ad: string; kaynak: string; ayar: { weight?: string; style?: string; unicodeRange?: string } }

/** Sayfada tanımlı yazı tipleri. Dosya adresleri işçinin de açabileceği tam adrese çevrilir. */
export function yaziTipleri(): YaziTipi[] {
  return [...document.styleSheets].flatMap((s) => { let l: CSSRule[] = []; try { l = [...s.cssRules]; } catch { /* başka adresten gelen stil okunamaz */ } return l.filter((k) => k instanceof CSSFontFaceRule).map((k) => { const { style: y } = k, a = (n: string) => y.getPropertyValue(n), kok = s.href ?? location.href; return { ad: a('font-family').replace(/^["']|["']$/g, ''), kaynak: a('src').replace(/url\((["']?)(.*?)\1\)/g, (_, _t: string, u: string) => `url("${new URL(u, kok).href}")`), ayar: { ...(a('font-weight') && { weight: a('font-weight') }), ...(a('font-style') && { style: a('font-style') }), ...(a('unicode-range') && { unicodeRange: a('unicode-range') }) } }; }); });
}
/** İşçide yazı tiplerini açar. Açılamazsa hata verir: video yanlış yazıyla çıkmaz, sıradaki yola geçilir. */
export async function yaziTipleriniAc(l: readonly YaziTipi[]): Promise<void> {
  const { fonts } = globalThis as unknown as { fonts: FontFaceSet }; for (const x of l) fonts.add(new FontFace(x.ad, x.kaynak, x.ayar));
  for (const ad of new Set(l.map((x) => x.ad))) await fonts.load(`800 50px "${ad}"`, 'aAğĞüÜşŞıİöÖçÇ?!');
}
