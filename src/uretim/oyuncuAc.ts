/** Taslaktaki çizimden oynayan karakteri kurar. Sayfa ve kare işçisi aynı işlevi kullanır; önizleme ile video ayrı düşmez. */
import { BOS_PARCA, manifestKur } from '../ice-al/katman.ts';
import { alanaSigdir, pngAc, saydamTuval } from '../ice-al/png.ts';
import { tekOyuncu, type TekSonuc } from '../ice-al/tekResim.ts';
import { ArsHata } from '../hatalar.ts';
import { hazirOyuncu, kuklaOyuncu, setOyuncu } from '../kahramanlar.ts';
import { kuklaCanli } from '../cekim/kukla-ac.ts';
import type { Cizim } from '../ortak.ts';
import { createRig, type Oyuncu, YEREL } from '../rig/index.ts';
import { yogunlukBul } from '../ice-al/keskin.ts';
import { setAc } from '../cekim/ac.ts';

export async function oyuncuAc(c: Cizim, oku: (ad: string) => Promise<Blob>): Promise<{ oyuncu: Oyuncu; tek: TekSonuc | null }> {
  if (c.tur === 'hazir') return { oyuncu: await hazirOyuncu(c.kim), tek: null };
  if (c.tur === 'tek') { const tek = await tekOyuncu((await pngAc(await oku(c.dosya))).resim, c); return { oyuncu: tek.oyuncu, tek }; }
  if (c.tur === 'set') return { oyuncu: await setOyuncu(await setAc(c, oku)), tek: null };
  if (c.tur === 'kukla') { const k = await kuklaCanli(c, oku); if (!k) throw new ArsHata('ARS-404'); return { oyuncu: await kuklaOyuncu(k), tek: null }; }
  const net = new Map<string, HTMLCanvasElement>(), kenar = Math.max(...c.katmanlar.map((k) => Math.max(k.en, k.boy))), yogunluk = yogunlukBul(kenar, YEREL / kenar), N = Math.round(YEREL * yogunluk);
  const acik = await createRig(manifestKur(c.katmanlar), async (y) => { if (y === BOS_PARCA) return saydamTuval(); const p = await pngAc(await oku(y)); if (yogunluk > 1) net.set(y, alanaSigdir(p, N)); return alanaSigdir(p); });
  return { oyuncu: { acik, kapali: null, yuz: 330, ...(yogunluk > 1 && { keskin: { yogunluk: N / YEREL, x: 0, y: 0, acik: { ...acik, parts: acik.parts.map((p) => ({ ...p, image: net.get(p.src) ?? p.image })) } } }) }, tek: null };
}
