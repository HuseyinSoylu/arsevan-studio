/** Açılmayan veya uymayan çizimleri kişiye tek satırda söyler: hangi resim, yerine ne göründü. */
import type { Proje } from '../ortak.ts';
import type { Sorun } from './ac.ts';
import { SEKILLER } from './tur.ts';

function biri({ ad, neden }: Sorun, p: Pick<Proje, 'cekimler' | 'cizim'>): string {
  const fiil = /açılamadı/.test(neden) ? 'açılmadı' : 'uymadı', iki = p.cekimler.find((x) => x.ikinci?.resim === ad), goz = ad === 'goz' || (p.cizim.tur === 'set' && p.cizim.resimler.some((x) => x.tur === 'goz' && x.dosya === ad));
  if (goz) return `Göz kırpma çizimi ${fiil}, karakter göz kırpmıyor`; if (ad.startsWith('yuz-')) return `Karakterinin "${ad.slice(4)}" yüzü ${fiil}, yerine düz yüzü göründü`; if (iki) return `"${iki.soz}" sözünün ikinci resmi ${fiil}, sahne tek resimle göründü`;
  const c = p.cekimler.find((x) => x.resim === ad || x.arka === ad || Object.values(x.agizlar).includes(ad)); if (c) return c.resim === ad ? `"${c.soz}" sözünün resmi ${fiil}, yerine karakterin göründü` : c.arka === ad ? `"${c.soz}" sözünün arka resmi ${fiil}, yerine boş yer göründü` : `"${c.soz}" sözünün bir ağız resmi ${fiil}, ağız öbürleriyle oynadı`;
  return (SEKILLER as readonly string[]).includes(ad) ? `Karakterinin "${ad}" ağzı ${fiil}, yerine en yakın ağız göründü` : `Karakterinin "${ad}" pozu ${fiil}, yerine düz duruşu göründü`;
}
export function cizimUyarisi(l: readonly Sorun[], p: Pick<Proje, 'cekimler' | 'cizim'>): string { const tek = [...new Map(l.map((x) => [x.ad, x])).values()]; return tek.length ? `${biri(tek[0]!, p)}.${tek.length > 1 ? ` ${tek.length - 1} resim daha kullanılamadı.` : ''}` : ''; }
