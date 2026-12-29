/** Baş resminde boynu başın geri kalanından ayırır. Karakter sağa bakar: boyun sol yandadır, uzun yüzün çenesi boynun sağında kesim satırının altına inebilir. */

/** ust: çenenin altındaki ilk satır, cene: boynun büküldüğü ilk satır, alt: boynun gövdeye oturduğu satır, kenar: satırdaki sol ve sağ kenarı, tavan: sütunda boynun göründüğü ilk satır; üstünde çenenin çizgisi veya yele durur. */
export interface Boyun { ust: number; cene: number; alt: number; kenar: (y: number) => readonly [sol: number, sag: number]; tavan: (x: number) => number }
type Veri = Uint8ClampedArray;
const DOLU = 90;
/** Satırdaki dolu aralıklar. */
function araliklar(d: Veri, W: number, y: number): [number, number][] { const l: [number, number][] = []; for (let x = 0, a = -1; x <= W; x++) { const var_ = x < W && d[(y * W + x) * 4 + 3]! > DOLU; if (var_ && a < 0) a = x; if (!var_ && a >= 0) { l.push([a, x - 1]); a = -1; } } return l; }
/** Boynu kesim satırından yukarı izler. Satırda birkaç parça varsa boyun, soldan ilk geniş parçadır; saç ucu dardır, çene sağdadır. enAz: boynun en az boyu. */
export function boyunBul(d: Veri, W: number, alt: number, enAz: number): Boyun {
  const son = alt - 6, hepsi = araliklar(d, W, son), ilk = hepsi.find(([a, b]) => b - a > W * 0.07) ?? hepsi[0] ?? [0, W - 1], en = ilk[1] - ilk[0], kenarlar: (readonly [number, number])[] = []; let once: readonly [number, number] = ilk;
  kenarlar[son] = ilk; let y = son; for (; y > W * 0.3; y--) { const r = araliklar(d, W, y - 1).map((p) => [p, Math.min(p[1], once[1]) - Math.max(p[0], once[0])] as const).sort((p, q) => q[1] - p[1])[0]; if (!r || r[1] <= 0 || r[0][1] - r[0][0] > en * 1.3) break; once = r[0]; kenarlar[y - 1] = once; }
  // Boynun üstü çenenin altında başlar; ölçülen satırın yukarısında son kenar sürer
  const ust = y;
  const kenar = (s: number) => kenarlar[Math.max(ust, Math.min(son, Math.floor(s)))]!, sinir = Math.max(1, Math.round(ust - W * 0.25)), koyu = (p: number) => d[p * 4]! + d[p * 4 + 1]! + d[p * 4 + 2]! < 200, cizgi = (p: number) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!koyu(p + j * W + i)) return false; return true; };
  // Boynun içi alttan yukarı dolar ve kalın dış çizgide durur: kısa boyunda çene boynun sütunlarına iner
  const ic = new Uint8Array(W * (son + 1)), sira: number[] = [], tepe = new Float64Array(W).fill(Infinity), ekle = (x: number, s: number) => { const p = s * W + x; if (s < sinir || s > son || ic[p] || d[p * 4 + 3]! < 128 || cizgi(p)) return; const [a, b] = kenar(s); if (x < a - 1 || x > b + 1) return; ic[p] = 1; tepe[x] = Math.min(tepe[x]!, s); sira.push(p); };
  for (let x = Math.max(1, ilk[0]); x <= Math.min(W - 2, ilk[1]); x++) ekle(x, son); while (sira.length) { const p = sira.pop()!, x = p % W, s = (p - x) / W; ekle(x - 1, s); ekle(x + 1, s); ekle(x, s - 1); ekle(x, s + 1); }
  // Boynun kendi dış çizgisine değen sütun ölçü vermez, en yakın iç sütuna uyar
  const gecerli = Array.from(tepe, (t, x) => t < Infinity && x > kenar(t)[0] + YAN + 5 && x < kenar(t)[1] - YAN - 5), tavanlar = Array.from(tepe, (_, x) => { for (let i = 0; i < W; i++) for (const n of [x - i, x + i]) if (gecerli[n]) return tepe[n]!; return -Infinity; });
  return { alt, ust, tavan: (x) => tavanlar[x] ?? -Infinity, kenar, cene: Math.min(alt - enAz, alt - (alt - ust) * 0.62) };
}
/** Boynun kenarının dışında kalan ve boynun başka türlü çizilmiş kenarı sayılan pay. */
const YAN = 9, INCE = 24;
/** Baş eğilince boynun baştaki ucu yakanın üstüne binmesin diye bırakılan boşluk. */
const DONME = 16;
/** Yüzden boynu siler, d değişir. sakin: aynı düzendeki sakin baş. Boynun sütunlarında çenenin altı yavaşça saydamlaşır, aşağısı boyun katmanından gelir; tavanın üstü başındır, kalır; ağzı açılan yüzün boynun önüne düşen çenesi kalır. yaka: sütunda kumaşın başladığı satır; baştaki boyun kumaşın üstüne taşmaz. cenede: çenenin veya sakalın kesin bilinen yeri, 0-1; boynun önünde de silinmez. */
export function boynuSil(d: Veri, sakin: Veri, W: number, { ust, cene, alt, kenar, tavan }: Boyun, yaka: (x: number) => number = () => Infinity, cenede: Float32Array | null = null): void {
  const y0 = Math.floor(Math.min(ust - 12, cene)), H = d.length / 4 / W - y0, T = W + 1, gecis = (alt - cene) * 0.45, say = (dolu: (p: number) => boolean) => { const top = new Int32Array(T * (H + 1)); for (let y = 0; y < H; y++) for (let x = 0, n = 0; x < W; x++) { if (dolu(y * W + x)) n++; top[(y + 1) * T + x + 1] = top[y * T + x + 1]! + n; } return (x: number, y: number, R: number) => { const a = Math.max(0, x - R), b = Math.min(W, x + R + 1), u = Math.max(0, y - R), n = Math.min(H, y + R + 1); return (top[n * T + b]! - top[u * T + b]! - top[n * T + a]! + top[u * T + a]!) / ((b - a) * (n - u)); }; };
  // Sakin yüzden farklı ve geniş yer çenedir; ince çizgi, boynun başka türlü çizilmiş kenarıdır ve atılır
  const kaynak = d.slice(y0 * W * 4), alti = sakin.subarray(y0 * W * 4), fark = say((p) => { let n = 0; for (let j = 0; j < 4; j++) n += Math.abs(kaynak[p * 4 + j]! - alti[p * 4 + j]!); return kaynak[p * 4 + 3]! > 128 && n > 170; }), govde = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (kaynak[(y * W + x) * 4 + 3]! > 128 && fark(x, y, 6) > 0.6) govde[y * W + x] = 1; const genis = say((p) => !!govde[p]);
  // Boynun kesildiği satırlarda yalnız yandaki çeneye bağlı yer kalır
  const bagli = new Uint8Array(W * H), sira: number[] = []; for (let y = 0; y < H; y++) { const b = kenar(y + y0)[1]; for (let x = b + INCE; x < W; x++) if (kaynak[(y * W + x) * 4 + 3]! > 128) { bagli[y * W + x] = 1; sira.push(y * W + x); } } while (sira.length) { const p = sira.pop()!, x = p % W; for (const q of [x ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) if (q >= 0 && q < bagli.length && !bagli[q] && govde[q]) { bagli[q] = 1; sira.push(q); } } const yakin = say((p) => !!bagli[p]);
  for (let y = 0; y < H; y++) {
    const Y = y + y0, [a, b] = kenar(Y), sonlar = (x: number) => Math.min(cene + gecis, Math.max(ust - 6, yaka(x) - DONME)); for (let x = 0; x < W; x++) {
      const p = y * W + x, i = (Y * W + x) * 4 + 3; if (!d[i]) continue; const acik = Math.max(cenede?.[Y * W + x] ?? 0, Math.min(1, genis(x, y, 8) * 8)); if (x >= a - YAN && x <= b + YAN) { if (Y < tavan(x)) continue; const son = sonlar(x), bas = Math.max(y0, son - gecis), solma = Math.max(0, Math.min(1, 1 - (Y - bas) / Math.max(1, son - bas))); d[i] = d[i]! * Math.max(solma, Y < alt - 16 ? acik : Math.min(acik, Math.max(cenede?.[Y * W + x] ?? 0, yakin(x, y, 4) * 4))); continue; }
      // Boynun yanı: sakin başta da olan veya geniş olan yer başındır
      if (x < a - INCE || x > b + INCE || alti[p * 4 + 3]! > 20 || Y < cene + gecis) continue; d[i] = d[i]! * acik;
    }
  }
}
