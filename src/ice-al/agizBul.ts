/**
 * Dokunulan yer esastır. Ağız, hemen yakındaki resmin kendi ağzına oturur: açık ağız, bıyığın alt kenarı veya ağız çizgisi. Yakında bunlardan biri yoksa ağız dokunulan yerde açılır.
 */
import type { Ham } from './zeminSil.ts';
export interface Agiz { x: number; y: number; /** ağzın önerilen eni */ en: number; /** üst dudağın geçtiği yer: ağız çizgisi, bıyığın alt kenarı veya açık ağzın üst kenarı; yoksa boş */ cizgi: [number, number][]; /** ağız bıyığın altından açılır */ biyik?: boolean; /** ağız kılın içindedir: dudak çizilmez */ kil?: boolean; /** ağzın yüze göre en geniş hâli */ enCok: number; /** resimde açık duran ağzın pikselleri; kapanabilmesi için silinir */ acik?: number[] }
const YARI_EN = 96, YARI_BOY = 52, /** ağız çizgisi bundan kalın olmaz */ R = 7, /** dokunuşun kayma payı: 1500 piksellik resimde yaklaşık 18 piksel */ UZAK = 11.5, /** çene aşağıdadır, bu yüzden yukarıya biraz daha uzağa bakılır */ YUKARI = 14.5, /** gaganın içinde ağızdan başka uzun çizgi olmaz, bu yüzden daha uzağa bakılır */ GAGA_UZAK = 21, BOSLUK = 6, KIL = 0.2;
const isikli = (d: Uint8ClampedArray, q: number) => (d[q + 3]! < 128 ? 255 : d[q]! * 0.3 + d[q + 1]! * 0.59 + d[q + 2]! * 0.11);

/** Noktanın bulunduğu satırda yüz ne kadar geniş? */
function yuzEni({ data: d, en }: Ham, x: number, y: number): number { const X = Math.round(x), Y = Math.round(y), dolu = (i: number) => i >= 0 && i < en && (d[(Y * en + i) * 4 + 3] ?? 0) > 40; let a = X, b = X; while (dolu(a - 1) && X - a < 200) a--; while (dolu(b + 1) && b - X < 200) b++; return b - a + 1; }

type Renk = readonly [number, number, number]; const ortanca = (l: number[]) => l.sort((a, b) => a - b)[l.length >> 1] ?? 0;
/** Bir yerin çevresindeki en yaygın renk: yüzün, sakalın veya gaganın rengi. */
export function tenBul({ data: d, en, boy }: Ham, x: number, y: number, yari = 30): Renk { const l = new Map<number, number[]>(); for (let j = Math.max(0, Math.round(y - yari * 0.7)); j < Math.min(boy, y + yari * 0.7); j++) for (let i = Math.max(0, Math.round(x - yari)); i < Math.min(en, x + yari); i++) { const q = (j * en + i) * 4; if (d[q + 3]! < 200) continue; const k = ((d[q]! >> 5) << 6) | ((d[q + 1]! >> 5) << 3) | (d[q + 2]! >> 5), v = l.get(k); if (v) v.push(q); else l.set(k, [q]); } let c: number[] = []; for (const v of l.values()) if (v.length > c.length) c = v; return [0, 1, 2].map((k) => ortanca(c.map((q) => d[q + k]!))) as unknown as Renk; }
const fark = (d: Uint8ClampedArray, q: number, r: Renk) => (d[q + 3]! < 128 ? 999 : Math.hypot(d[q]! - r[0], d[q + 1]! - r[1], d[q + 2]! - r[2]));
/** Noktanın iki yanında ve altında tel tel kıl var mı? Döner: ışığı komşusundan hızlı değişen piksellerin payı. */
export function kilPayi({ data: d, en, boy }: Ham, x: number, y: number): number { let n = 0, t = 0; for (let j = Math.round(y) - 22; j <= y + 24; j++) { if (Math.abs(j - y) < 6 || j < 0 || j >= boy) continue; for (let i = Math.round(x) - 34; i <= x + 34; i++) { if (i < 0 || i + 4 >= en) continue; const q = (j * en + i) * 4; if (d[q + 3]! < 128 || d[q + 19]! < 128) continue; t++; if (Math.abs(isikli(d, q) - isikli(d, q + 16)) > 26) n++; } } return t ? n / t : 0; }

/** Resimde zaten açık duran ağız: dokunulan yerde tenle çevrili, dişi görünen, altı yuvarlak bölge. */
function acikAgiz({ data: d, en, boy }: Ham, x: number, y: number, yuz: number): Agiz | null {
  const X = Math.round(x), Y = Math.round(y), W = 80, H = 52, ten = tenBul({ data: d, en, boy }, x, y + 4, 62), ic = (i: number, j: number) => i >= 0 && j >= 0 && i < en && j < boy && Math.abs(i - X) <= W && Math.abs(j - Y) <= H && fark(d, (j * en + i) * 4, ten) > 48;
  let bas = -1; for (let r = 0; r <= UZAK && bas < 0; r++) for (const [i, j] of [[0, 0], [0, -r], [0, r], [-r, 0], [r, 0]] as const) if (ic(X + i, Y + j)) { bas = (Y + j) * en + X + i; break; } if (bas < 0) return null;
  const g = new Set([bas]), l = [bas]; for (let k = 0; k < l.length; k++) { const p = l[k]!, i = p % en, j = (p / en) | 0; if (Math.abs(i - X) >= W || Math.abs(j - Y) >= H || d[p * 4 + 3]! < 128) return null; for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]] as const) { const q = b * en + a; if (!g.has(q) && ic(a, b)) { g.add(q); l.push(q); } } }
  // Ağzın rengi tenle aynı olan parçası da içeridedir: sütun sütun üst ve alt kenar arası
  const sutun = new Map<number, [number, number]>(); for (const p of l) { const i = p % en, j = (p / en) | 0, s = sutun.get(i); if (!s) sutun.set(i, [j, j]); else { s[0] = Math.min(s[0], j); s[1] = Math.max(s[1], j); } } const xs = [...sutun.keys()].sort((a, b) => a - b), gen = xs.length, orta = xs[gen >> 1]!, boyu = (i: number) => { const s = sutun.get(i); return s ? s[1] - s[0] + 1 : 0; }; if (gen < 18 || gen > yuz * 0.8 || boyu(orta) < 11 || boyu(orta) > gen * 1.2) return null;
  const alt = (t: number) => sutun.get(xs[Math.round(t * (gen - 1))]!)![1]; if (alt(0.5) < Math.max(alt(0.06), alt(0.94)) + 3) return null; let dis = 0; for (const p of l) { const q = p * 4; if (Math.min(d[q]!, d[q + 1]!, d[q + 2]!) > 185) dis++; } if (dis < l.length * 0.12) return null;
  const acik: number[] = []; for (const [i, [a, b]] of sutun) for (let j = a - 1; j <= b + 1; j++) acik.push(j * en + i); return { x: (xs[0]! + xs[gen - 1]!) / 2, y: sutun.get(orta)![0] + 6, en: Math.min(120, gen - 4), enCok: gen, cizgi: xs.slice(2, -2).map((i): [number, number] => [i, sutun.get(i)![0] + 2]), acik };
}

/** Bıyığın alt kenarı: üstü kalın ve tenden ayrı, altı ten olan geniş kenar. Ağız onun altından açılır. */
function biyikBul({ data: d, en, boy }: Ham, x: number, y: number, yuz: number): Agiz | null {
  const X = Math.round(x), Y = Math.round(y), ten = tenBul({ data: d, en, boy }, x, y + 14, 26), dolu = (i: number, j: number) => i >= 0 && j >= 0 && i < en && j < boy && fark(d, (j * en + i) * 4, ten) > 52, kenar = (i: number, j0: number, pay: number): number | null => { let iyi: number | null = null; for (let j = Math.round(j0 - pay - (pay > 9 ? 8 : 0)); j <= j0 + Math.min(pay, 7); j++) { if (!dolu(i, j) || dolu(i, j + 1)) continue; let ust = 0, alt = 0; for (let k = 0; k < 9; k++) if (dolu(i, j - k)) ust++; for (let k = 1; k < 6; k++) if (dolu(i, j + k)) alt++; if (ust >= 7 && alt <= 1 && (iyi === null || Math.abs(j - j0) < Math.abs(iyi - j0))) iyi = j; } return iyi; };
  // Bıyığın üstü de altı da aynı yüzdür
  if ([34, 52].every((k) => { const u = tenBul({ data: d, en, boy }, x, y - k, 22); return Math.hypot(u[0] - ten[0], u[1] - ten[1], u[2] - ten[2]) > 45; })) return null;
  let bas: [number, number] | null = null; for (const i of [0, -3, 3, -6, 6, -9, 9]) { const j = kenar(X + i, Y, UZAK + 2); if (j !== null) { bas = [X + i, j]; break; } } if (!bas) return null;
  const yan = (yon: 1 | -1) => { const l: [number, number][] = []; let j = bas![1], kacan = 0; for (let i = bas![0] + yon; Math.abs(i - X) < 60 && kacan < 5; i += yon) { const k = kenar(i, j, 4); if (k === null) { kacan++; continue; } kacan = 0; j = k; l.push([i, k]); } return l; }, sol = yan(-1), sag = yan(1), l = [...sol.reverse(), bas, ...sag]; if (l.length < 24 || X - l[0]![0] < 9 || l.at(-1)![0] - X < 9 || l.filter((n) => Math.abs(n[1] - bas![1]) < 4).length < 16) return null;
  // Sarkan uçlar bıyığındır; ağız ikisinin arasında kalır
  const a = l[0]![0], b = l.at(-1)![0], ortaX = (a + b) / 2, w = Math.min(b - a, Math.max(22, Math.min((b - a) * 0.78, yuz * 0.36))), cizgi = l.filter(([i]) => Math.abs(i - ortaX) <= w / 2), yuksek = ortanca(cizgi.filter(([i]) => Math.abs(i - ortaX) < w * 0.25).map((n) => n[1])); return { x: ortaX, y: yuksek, en: w, enCok: w, cizgi, biyik: true, kil: true };
}

/** Noktadan başın tepesine kadar kaç birim var? Yüzün boyu bununla ölçülür. */
export function tepeyeKadar({ data: d, en }: Ham, x: number, y: number): number { const X = Math.round(x), Y = Math.round(y); let j = Y; while (j > 0 && (d[(j * en + X) * 4 + 3] ?? 0) > 128) j--; return Y - j; }
/** Nokta gaganın içinde mi? Gaga canlı renklidir ve bu renk yüzün üst yarısında yoktur; insanın teni alnında da vardır. Döner: gaganın rengi. */
export function gagaBul(ham: Ham, x: number, y: number): Renk | null {
  const { data: d, en } = ham, r = tenBul(ham, x, y - 9, 11); if (Math.max(...r) - Math.min(...r) <= 130) return null; const boy = tepeyeKadar(ham, x, y); let n = 0, t = 0;
  for (let j = Math.round(y - boy * 0.95); j < y - boy * 0.45; j++) for (let i = Math.max(0, Math.round(x) - 45); i <= Math.min(en - 1, x + 45); i++) { const q = (j * en + i) * 4; if (d[q + 3]! < 128) continue; t++; if (fark(d, q, r) < 60) n++; } return t > 200 && n < t * 0.12 ? r : null;
}

/** en: ağzın yeri ve eni zaten seçildiyse çizginin yalnız o kadarı alınır. */
export function agizBul(ham: Ham, x: number, y: number, secilenEn = 0): Agiz {
  const { data: d, en, boy } = ham, x0 = Math.max(0, Math.round(x - YARI_EN)), x1 = Math.min(en - 1, Math.round(x + YARI_EN)), y0 = Math.max(0, Math.round(y - YARI_BOY)), y1 = Math.min(boy - 1, Math.round(y + YARI_BOY)), w = x1 - x0 + 1, h = y1 - y0 + 1, yuz = yuzEni(ham, x, y), gaga = gagaBul(ham, x, y), asagi = gaga ? GAGA_UZAK : UZAK, ten = tenBul(ham, x, y), ustTen = tenBul(ham, x, y - 62, 32), kil = !gaga && kilPayi(ham, x, y) > KIL && Math.hypot(ten[0] - ustTen[0], ten[1] - ustTen[1], ten[2] - ustTen[2]) > 40 && Math.max(...ten) - Math.min(...ten) < 130, enCok = Math.max(20, yuz * (kil ? 0.4 : 0.8)), bos: Agiz = { x, y, en: Math.min(110, Math.max(20, yuz * 0.3)), enCok, kil, cizgi: [] }; if (w < 20 || h < 20) return bos;
  const acik = acikAgiz(ham, x, y, yuz); if (acik) return acik; const biyik = biyikBul(ham, x, y, yuz);
  // Üstü ve altı aydınlık olan koyu piksel bir çizgidir. Dik burun çizgisi ve gölgeli geniş yer bu ölçüye girmez
  const ust = new Float32Array(w * h), iz = new Float32Array(w * h), isik = (i: number, j: number) => isikli(d, ((y0 + Math.min(h - 1, Math.max(0, j))) * en + x0 + i) * 4);
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { let m = 0; for (let k = -R; k <= R; k++) m = Math.max(m, isik(i, j + k)); ust[j * w + i] = m; }
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { let m = 255; for (let k = -R; k <= R; k++) m = Math.min(m, ust[Math.min(h - 1, Math.max(0, j + k)) * w + i]!); iz[j * w + i] = m - isik(i, j); }
  const cx = Math.round(x) - x0, cy = Math.round(y) - y0, U = Math.ceil(asagi); let enKoyu = 0, doku = 0, bakilanN = 0; for (let j = Math.max(0, cy - 26); j < Math.min(h, cy + 26); j++) for (let i = Math.max(0, cx - 26); i < Math.min(w, cx + 26); i++) { enKoyu = Math.max(enKoyu, iz[j * w + i]!); doku += iz[j * w + i]!; bakilanN++; } const esik = Math.max(9, enKoyu * 0.35); doku /= bakilanN;
  const izle = (i0: number, j0: number, yon: 1 | -1): [number, number][] => { const l: [number, number][] = []; let j = j0, kacan = 0; for (let i = i0 + yon; i >= 0 && i < w && kacan <= BOSLUK; i += yon) { let iyi = -Infinity, J = j; for (let k = Math.max(0, j - 3); k <= Math.min(h - 1, j + 3); k++) { const p = iz[k * w + i]! - Math.abs(k - j) * 2; if (p > iyi) { iyi = p; J = k; } } if (iz[J * w + i]! < esik) { kacan++; continue; } kacan = 0; j = J; l.push([i, j]); } return l; };
  // Ağzın üstü de altı da yüzdür. Çene çizgisinin altında gölge, boyun veya boşluk vardır
  const ayni = (l: [number, number][], asagida = [8, 11]) => { const o = (k: number) => [0, 1, 2].map((r) => { const v: number[] = []; for (let t = 0; t < l.length; t += 2) for (const m of k > 0 ? asagida : [8, 11]) { const [a, b] = l[t]!, q = ((y0 + Math.min(h - 1, Math.max(0, b + k * m))) * en + x0 + a) * 4; v.push(d[q + 3]! < 128 ? 0 : d[q + r]!); } return v.sort((a, b) => a - b)[v.length >> 1]!; }), u = o(-1), a = o(1); return Math.hypot(u[0]! - a[0]!, u[1]! - a[1]!, u[2]! - a[2]!) < 80; };
  // Ağız yataydır. Eğik giden iz sakalın, bıyığın veya yanağın çizgisidir
  const yatik = (l: [number, number][]) => { const n = Math.max(1, l.length >> 3), y = (k: [number, number][]) => k.reduce((t, v) => t + v[1], 0) / k.length; return Math.abs(y(l.slice(0, n)) - y(l.slice(-n))) < (l.at(-1)![0] - l[0]![0]) * 0.45 + 2; };
  // Çizgi kesintisizdir. Sakal noktalarının üstünden atlayarak uzayan uç kesilir
  const butun = (l: [number, number][]) => { const bas = l.reduce((t, n, i) => (Math.abs(n[0] - cx) < Math.abs(l[t]![0] - cx) ? i : t), 0), uc = (yon: 1 | -1) => { let i = bas; while (l[i + yon]) { const k = l[i + yon * Math.min(9, yon > 0 ? l.length - 1 - i : i)]!; if (Math.abs(k[0] - l[i]![0]) > 13 && Math.abs(l[i + yon]![0] - l[i]![0]) > 1) break; i += yon; } return i; }, a = uc(-1), b = uc(1); l.splice(b + 1); l.splice(0, a); };
  const bakilan = new Set<number>(); const adaylar: { l: [number, number][]; p: number }[] = [];
  for (let i = Math.max(0, cx - 14); i <= Math.min(w - 1, cx + 14); i += 2) for (let j = Math.max(1, cy - Math.ceil(YUKARI)); j < Math.min(h - 1, cy + U); j++) {
    const q = j * w + i, v = iz[q]!; if (v < esik || v < iz[q - w]! || v < iz[q + w]! || bakilan.has(q)) continue; const l: [number, number][] = [...izle(i, j, -1).reverse(), [i, j], ...izle(i, j, 1)]; for (const [a, b] of l) bakilan.add(b * w + a); butun(l);
    // Ağız dokunulan yerin iki yanına benzer uzanır; bir yanda uzayıp giden kuyruk yanağın veya sakalın çizgisidir
    if (secilenEn) { while (l.length > 2 && cx - l[0]![0] > secilenEn / 2 + 1) l.shift(); while (l.length > 2 && l.at(-1)![0] - cx > secilenEn / 2 + 1) l.pop(); } else {
    const sol = cx - l[0]![0], sag = l.at(-1)![0] - cx, pay = Math.max(10, Math.min(sol, sag)) * 1.25 + 8; while (l.length > 2 && cx - l[0]![0] > pay) l.shift(); while (l.length > 2 && l.at(-1)![0] - cx > pay) l.pop();
    const yc = l.reduce((t, n) => (Math.abs(n[0] - cx) < Math.abs(t[0] - cx) ? n : t))[1], sapma = (yan: 1 | -1) => Math.max(0, ...l.filter((n) => (n[0] - cx) * yan > 0).map((n) => Math.abs(n[1] - yc))), dik = Math.min(sapma(1), sapma(-1)) * 1.3 + 6.5; while (l.length > 2 && Math.abs(l[0]![1] - yc) > dik) l.shift(); while (l.length > 2 && Math.abs(l.at(-1)![1] - yc) > dik) l.pop(); }
    const g = l.at(-1)![0] - l[0]![0], orta = l.reduce((t, [a, b]) => t + iz[b * w + a]!, 0) / l.length, uzaklik = Math.min(...l.map(([a, b]) => Math.hypot(a - cx, b - cy))), kemer = Math.abs(l[l.length >> 1]![1] - (l[0]![1] + l.at(-1)![1]) / 2) / Math.max(1, g), /* burun kanadına tırmanan kemer ağız değildir */ yuzde = ayni(l), /* altı çok ince olan gaganın çizgisi ancak başka çizgi yoksa seçilir */ p = ((yuzde ? 1 : 0.2) * Math.min(g, 60) * orta) / (1 + (uzaklik / 6) ** 2) / (1 + 3.5 * kemer); if ((yuzde || (gaga && ayni(l, [4, 6]))) && g >= (kil ? 16 : 12) && l.length >= g * 0.6 && uzaklik <= (l.some((n) => n[1] > cy) ? asagi : YUKARI) && yatik(l) && orta > doku * 2.2 && p > 0) adaylar.push({ l, p }); }
  adaylar.sort((a, b) => b.p - a.p); let secilen = adaylar[0]?.l ?? [];
  // Altta kalan ve uçları yukarı kıvrılan çizgi, üstünde başka bir ağız çizgisi varsa çenedir
  const genis = adaylar.find((x) => x.l.length > secilen.length * 1.5 && x.l[x.l.length >> 1]![1] < secilen[secilen.length >> 1]![1] - 2 && x.p > adaylar[0]!.p * 0.12); if (secilen.length && secilen.length < 26 && genis) secilen = genis.l;   // alt dudağın kısa çizgisi değil, üstündeki ağız
  if (secilen.length) { const n = secilen.length, y = (a: number, b: number) => secilen.slice(a, b).reduce((t, v) => t + v[1], 0) / (b - a), k = Math.max(1, n >> 3), orta = y((n >> 1) - k, (n >> 1) + k + 1), cukur = orta - (y(0, k) + y(n - k, n)) / 2; if (orta > cy + 2 && cukur > n * 0.04) secilen = adaylar.find((x) => x.p > adaylar[0]!.p * 0.12 && x.l.every((v) => v[1] < orta - 6) && x.l.length > n * 0.3)?.l ?? secilen;
    // Üstte kalan kısa çizgi burnun altıdır; altında daha geniş ve kıvrılmayan bir çizgi varsa ağız odur
    else if (orta < cy - 2 && orta + y0 < (biyik?.y ?? Infinity)) secilen = adaylar.find((x) => x.p > adaylar[0]!.p * 0.12 && x.l.length > n * 1.25 && x.l[x.l.length >> 1]![1] > cy && x.l[x.l.length >> 1]![1] <= (x.l[0]![1] + x.l.at(-1)![1]) / 2 + 1)?.l ?? secilen;
  }
  // Bıyığın altındaki kısa çizgi alt dudağın gölgesidir; ağız bıyığın kenarından açılır
  // Bıyık sanılan kenar ile dokunulan yer arasında bir ağız çizgisi varsa o kenar burnun veya tüyün gölgesidir
  const arada = !!biyik && secilen.length >= biyik.en * 0.5 && secilen[secilen.length >> 1]![1] + y0 > biyik.y + 12 && secilen[secilen.length >> 1]![1] <= cy + 2;
  if (biyik && !arada && !(secilen.length >= biyik.en * 0.5 && secilen[secilen.length >> 1]![1] + y0 < biyik.y - 6) && (!secilen.length || secilen.at(-1)![0] - secilen[0]![0] < biyik.en * 1.1 || Math.abs(secilen[secilen.length >> 1]![1] + y0 - biyik.y) < 8)) return biyik;
  if (!secilen.length) return bos; const duz = secilen.map(([a], k): [number, number] => { const c = secilen.slice(Math.max(0, k - 2), k + 3); return [a + x0, c.reduce((t, n) => t + n[1], 0) / c.length + y0]; }), sol = duz[0]![0], sag = duz.at(-1)![0];
  return { x: (sol + sag) / 2, y: duz.reduce((t, n) => t + n[1], 0) / duz.length, en: Math.min(120, enCok, Math.max(sag - sol, yuz * 0.24)), enCok, kil, cizgi: duz };
}
