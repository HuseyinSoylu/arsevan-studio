/** Gemini'den JSON olarak istenen üç sahnelik metni denetler. Kişinin yapıştırdığı cevabı cevap.ts okur. İçerik yalnız yazı olarak alınır, hiçbir yerde kod gibi çalıştırılmaz. */
import { ArsHata } from '../hatalar.ts';
import { bosSahne, type Proje, SINIR } from '../ortak.ts';

export interface Senaryo { character: string; style: string; scenes: { narration: string; visual: string }[] }
export const EN_COK = 256 * 1024;
/** Kod çitini ve JSON'un çevresindeki sohbet cümlelerini ayıklar. */
export function ayikla(m: string): string { const cit = /```[a-z0-9]*[ \t]*\r?\n([\s\S]*?)```/i.exec(m), g = (cit?.[1] ?? m).replace(/^\uFEFF/, '').trim(), a = g.indexOf('{'), b = g.lastIndexOf('}'); return a >= 0 && b > a ? g.slice(a, b + 1) : g; }

export function senaryoOku(metin: string): Senaryo {
  if (new TextEncoder().encode(metin).length > EN_COK) throw new ArsHata('ARS-403'); let v: unknown; try { v = JSON.parse(ayikla(metin)); } catch { throw new ArsHata('ARS-401'); }
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new ArsHata('ARS-402', 'En dışta { } olmalı.');
  const x = v as Record<string, unknown>, yazi = (o: Record<string, unknown>, alan: string, yer: string, enCok: number) => {
    const y = o[alan]; if (typeof y !== 'string' || !y.trim()) throw new ArsHata('ARS-402', `${yer} yazı olmalı ve boş kalmamalı.`); const t = y.trim(); if (t.length > enCok) throw new ArsHata('ARS-402', `${yer} en çok ${enCok} karakter olabilir, şu an ${t.length}.`); return t;
  };
  const character = yazi(x, 'character', '"character"', SINIR.metin), style = yazi(x, 'style', '"style"', SINIR.metin); if (!Array.isArray(x.scenes)) throw new ArsHata('ARS-402', '"scenes" bir liste olmalı.'); if (x.scenes.length !== 3) throw new ArsHata('ARS-402', `"scenes" içinde 3 sahne olmalı, şu an ${x.scenes.length}.`);
  return { character, style, scenes: x.scenes.map((s: unknown, i) => { if (typeof s !== 'object' || s === null) throw new ArsHata('ARS-402', `${i + 1}. sahne { } içinde olmalı.`); const o = s as Record<string, unknown>; return { narration: yazi(o, 'narration', `${i + 1}. sahnenin "narration" alanı`, SINIR.anlati), visual: yazi(o, 'visual', `${i + 1}. sahnenin "visual" alanı`, SINIR.metin) }; }) };
}
/** Metni taslağa koyar. Sesler, kadrajlar ve resimler yerinde kalır; kullanıcının yazdığı karakter tarifi ezilmez. */
export function senaryoKoy(p: Proje, s: Senaryo) {
  if (!p.karakter.gorunus.trim()) p.karakter.gorunus = s.character; if (s.style) p.tarz.not = s.style; while (p.sahneler.length < s.scenes.length) p.sahneler.push({ ...bosSahne(), kadraj: 'orta' }); s.scenes.forEach((x, i) => { p.sahneler[i]!.anlati = x.narration; p.sahneler[i]!.sesten = false; if (x.visual) p.sahneler[i]!.gorsel = x.visual; });
}
