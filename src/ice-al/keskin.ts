/** Hesaplar 1000 birimlik alanda yapılır; çizilen piksel ise kaynak resimden gelir. yogunluk: bir birime düşen piksel. Karakterin uzun kenarı en çok EN_COK_PIKSEL olur, küçük resim büyütülmez. */
const EN_COK_PIKSEL = 1536;
/** Bu kadar küçük fark gözle görünmez; ayrı katman tutmaya değmez. */
const DEGER = 1.05;
/** boy: karakterin resimdeki uzun kenarı (piksel). olcek: resimden 1000 birimlik alana küçülme. Döner: 1 ise 1000 piksellik katman yeter. */
export function yogunlukBul(boy: number, olcek: number): number { const y = Math.min(1, EN_COK_PIKSEL / boy) / olcek; return y < DEGER ? 1 : y; }

/** Zemini silinen resmin kenarında birden biten pikselleri yumuşatır; kaynak piksel videoda büyüyünce kenar basamaklı görünmez. Renk değişmez, bir piksellik ince tel korunur. */
export function kenarYumusat(d: Uint8ClampedArray, en: number, boy: number): void {
  const yeni: [number, number][] = [], A = (x: number, y: number) => d[(y * en + x) * 4 + 3]!;
  for (let y = 1; y < boy - 1; y++) for (let x = 1; x < en - 1; x++) { const a = A(x, y); if (a < 128) continue; const l = A(x - 1, y), r = A(x + 1, y), u = A(x, y - 1), v = A(x, y + 1); if (!((l < 20 && r > 128) || (r < 20 && l > 128) || (u < 20 && v > 128) || (v < 20 && u > 128))) continue; let t = a + l + r + u + v; for (const i of [-1, 1]) for (const j of [-1, 1]) t += A(x + i, y + j); const m = (t / 9) * 1.15; if (m < a) yeni.push([(y * en + x) * 4 + 3, m]); }
  for (const [q, m] of yeni) d[q] = m;
}
