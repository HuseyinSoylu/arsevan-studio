/** SVG çizimini PNG yapar. SVG yalnız resim olarak açılır: içindeki komut dosyası çalışmaz, dışarıdan dosya yüklenmez. */
import { dur } from './alan.ts';
import { BOY, EN, YESIL } from './sablon.ts';

/** İki kat büyük çizilir, küçülünce kenarlar yumuşar. */
const KAT = 2;
const basi = (en: number, boy: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${en} ${boy}">`, BASI = basi(EN, BOY);
/** Boş mekân videonun oranındadır; kamera yaklaşınca yumuşamasın diye bir buçuk kat büyük çıkar. */
const MEKAN = { en: 1080, boy: 1920, cikti: 1.5 };
const oran = (en: number, boy: number, w: number, h: number) => Math.abs(en / boy - w / h) <= 0.01;
/** SVG'yi okur; açılmıyorsa ne yazılacağını söyler. */
export function svgOku(metin: string, ad: string): SVGSVGElement {
  const b = new DOMParser().parseFromString(metin.replace(/^\uFEFF/, ''), 'image/svg+xml'), hata = b.querySelector('parsererror'), k = b.documentElement as unknown as SVGSVGElement; if (hata || k.localName !== 'svg') dur(`${ad} açılamadı: ${(hata?.textContent ?? 'SVG değil').replace(/\s+/g, ' ').trim().slice(0, 220)}`);
  if (k.namespaceURI !== 'http://www.w3.org/2000/svg') dur(`${ad} şöyle başlasın: ${BASI}`);
  const kutu = (k.getAttribute('viewBox') ?? `0 0 ${parseFloat(k.getAttribute('width') ?? '') || EN} ${parseFloat(k.getAttribute('height') ?? '') || BOY}`).trim(), [, , en, boy] = kutu.split(/[\s,]+/).map(Number), mekan = en! > 0 && boy! > 0 && oran(en!, boy!, MEKAN.en, MEKAN.boy); if (!mekan && !(en! > 0 && boy! > 0 && oran(en!, boy!, EN, BOY))) dur(`${ad} dikey değil. Mekân şöyle başlasın: ${basi(MEKAN.en, MEKAN.boy)} Kağıt şöyle: ${BASI}`);
  // Yan kişinin kağıdı data-kat="2" ister: yakın çekimde ana karakter kadar keskin dursun
  const kat = k.getAttribute('data-kat') === '2' ? 2 : 1, w = mekan ? MEKAN.en * MEKAN.cikti : EN * kat, h = mekan ? MEKAN.boy * MEKAN.cikti : BOY * kat;
  if ([...k.querySelectorAll('image')].some((x) => !/^data:/.test(x.getAttribute('href') ?? x.getAttribute('xlink:href') ?? ''))) dur(`${ad} içinde başka bir resim dosyası var. SVG'de yalnız çizim olsun.`);
  k.setAttribute('viewBox', kutu); k.setAttribute('width', String(w * KAT)); k.setAttribute('height', String(h * KAT)); return k;
}
/** Kağıtta boş kalan yer yeşil olur. */
export async function svgCiz(metin: string, ad: string): Promise<HTMLCanvasElement> {
  const k = svgOku(metin, ad), W = Number(k.getAttribute('width')), H = Number(k.getAttribute('height')), u = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(k)], { type: 'image/svg+xml' })); try {
    const r = new Image(); r.src = u; await r.decode().catch(() => dur(`${ad} çizilemedi.`)); const buyuk = document.createElement('canvas'); buyuk.width = W; buyuk.height = H; buyuk.getContext('2d')!.drawImage(r, 0, 0, W, H);
    const t = document.createElement('canvas'), c = t.getContext('2d')!; t.width = W / KAT; t.height = H / KAT; c.fillStyle = YESIL; c.fillRect(0, 0, t.width, t.height); c.imageSmoothingQuality = 'high'; c.drawImage(buyuk, 0, 0, t.width, t.height); buyuk.width = 0; return t;
  } finally { URL.revokeObjectURL(u); }
}
