/** Çizim setini filme hazırlar: zemin silinir, ağızlar yama olur, uymayan çizim söylenir. Saf hesaptır: DOM yok, dış paket yok. */

/** RGBA, satır satır, alfa çarpılmamış (canvas ImageData ile aynı). */
export interface Resim { en: number; boy: number; veri: Uint8ClampedArray }
/** ifade: yalnız yüzü değişmiş çizim; ağız ve göz yaması konmaz. */
export interface Cizim { ad: string; tur: 'agiz' | 'poz' | 'goz' | 'ifade'; resim: Resim }

/** Bir ağzın bir poza oturan yaması. x, y: yamanın sol üst köşesi, o pozun kendi resminde piksel (tam sayı).
 *  resim: alfası yumuşak maskedir, poz resminin üstüne drawImage ile konur. Rengi o pozun tenine eşitlenmiştir.
 *  maske: yalnız ağız zemine taşıyorsa doludur (yandan yüz). O zaman drawImage yerine yamaKoy gerekir. */
export interface Yama { ad: string; x: number; y: number; resim: Resim; maske: Uint8Array | null }

/** Ağzın pozdaki yeri, o pozun kendi resminde piksel. x, y: orta nokta. en, boy: bütün ağızları kapsayan kutu. */
export interface AgizYeri { x: number; y: number; en: number; boy: number }

export interface HazirPoz {
  /** Verilen çizim adı. Kapalı resmin adı 'kapali'dır. */
  ad: string;
  /** Arkası silinmiş resim, verilen resimle aynı boyda. zemin 'yok' ise resmin kendisidir. Ağzı kapalıdır. */
  resim: Resim;
  /** Resmin dolu yerinin kutusu (saç üstü, el ucu). Yerleştirme için. */
  dolu: { x: number; y: number; en: number; boy: number };
  /** Başın kapalı resme göre yeri: bu pozdaki nokta = kapalı resimdeki nokta * oran + (dx, dy). Kapalı resimde 0, 0, 1. */
  dx: number; dy: number; oran: number;
  /** Hiç uyan ağız çizimi yoksa null. */
  agiz: AgizYeri | null;
  /** Bu poza oturan yamalar. Yalnız uyan ağızlar vardır. 'kapali' yaması yoktur: kapalıda yama konmaz. */
  yamalar: Yama[];
  /** İki gözün kapalı hâli. Gözleri kapalı çizim yoksa veya bu poza oturmadıysa null. */
  goz: Yama | null;
}

export interface HazirSet {
  /** İlk öğe her zaman 'kapali'dır, sonra uyan pozlar verilen sırayla gelir. */
  pozlar: HazirPoz[];
  /** Silinen zeminin rengi. Zemin silinmediyse null. */
  zemin: [number, number, number] | null;
  /** Uymayan çizimler. ad verilen çizim adıdır. Bu çizimler pozlar ve yamalar içinde yoktur. Kapalı resmin zemini düz değilse ad 'kapali' olur, resim silinmeden döner. */
  sorunlar: { ad: string; neden: string }[];
}

// ---- Eşikler: deneme-1 çizimlerinde ölçüldü (OKU.md) ----
const HUCRE_FARKI = 30;    // 4x4 piksellik hücrede bu kadar renk farkı "değişmiş" demektir
const PIKSEL_FARKI = 26;   // yama maskesinin eşiği
const UYAN_NOKTA = 0.5;    // baştaki noktaların en az yarısı aynı kaymayla oturmalı
const ILK_UYAN = 0.35;     // bütün resimde aynı yerde duran noktalar, kol değişmiş olabilir diye daha gevşek
const BAS_FARKI = 0.12;    // ağız dışında başın en çok %12'si değişebilir
const KENAR_FARKI = 45;    // yamanın kenarında kalan renk farkı
const GORUNUR = 0.005;     // ağzın kapalıdan görünür farkı, ağız eninin karesine oranla: kapalı sanılan "az" çizimlerinde 0,000-0,002, görünen en küçük ağızda 0,011
const SAHNE_UYAN = 0.3;    // ikinci çizimde karakter hareket eder, noktaların en az %30'u yerinde kalmalı
const SAHNE_FARKI = 0.45;  // ikinci çizimde resmin en çok %45'i değişebilir
const ORTULU = 0.12;       // pozda ağız yerinin %12'sinden çoğu değişmişse el veya eşya ağzı kapatıyordur

const sinir = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const ortanca = (l: number[]) => (l.length ? l.sort((a, b) => a - b)[l.length >> 1]! : 0);

/** Karşılaştırma kopyaları: tam boy gri, 4x4 hücre ortalaması renk ve gri, 8x8 gri. */
interface Olcu { r: Resim; gri: Uint8Array; e4: number; b4: number; renk4: Float32Array; gri4: Float32Array; e8: number; b8: number; gri8: Float32Array }
function olc(r: Resim): Olcu {
  const { en, boy, veri } = r, gri = new Uint8Array(en * boy), e4 = en >> 2, b4 = boy >> 2, renk4 = new Float32Array(e4 * b4 * 3), gri4 = new Float32Array(e4 * b4);
  for (let y = 0; y < boy; y++) {
    const c = (y >> 2) * e4, icinde = y >> 2 < b4;
    for (let x = 0, i = y * en, p = i * 4; x < en; x++, i++, p += 4) {
      const R = veri[p]!, G = veri[p + 1]!, B = veri[p + 2]!; gri[i] = (R * 77 + G * 150 + B * 29) >> 8;
      if (icinde && x >> 2 < e4) { const h = (c + (x >> 2)) * 3; renk4[h]! += R; renk4[h + 1]! += G; renk4[h + 2]! += B; }
    }
  }
  for (let i = 0; i < gri4.length; i++) { const h = i * 3; renk4[h]! /= 16; renk4[h + 1]! /= 16; renk4[h + 2]! /= 16; gri4[i] = renk4[h]! * 0.3 + renk4[h + 1]! * 0.59 + renk4[h + 2]! * 0.11; }
  const e8 = e4 >> 1, b8 = b4 >> 1, gri8 = new Float32Array(e8 * b8);
  for (let y = 0; y < b8; y++) for (let x = 0; x < e8; x++) { const i = y * 2 * e4 + x * 2; gri8[y * e8 + x] = (gri4[i]! + gri4[i + 1]! + gri4[i + e4]! + gri4[i + e4 + 1]!) / 4; }
  return { r, gri, e4, b4, renk4, gri4, e8, b8, gri8 };
}

// ---- Zemin ----
interface Zemin { renk: [number, number, number]; ust: number[]; alt: number[]; guc: number }
/** Zemin rengi köşelerden okunur: en az iki köşe aynı canlı renkte olmalı. ust: zeminde yüksek kanallar (yeşilde G, pembede R ve B). */
function zeminBul({ en, boy, veri }: Resim): Zemin | null {
  const k = Math.max(4, Math.round(Math.min(en, boy) * 0.025)), koseler = [[0, 0], [en - k, 0], [0, boy - k], [en - k, boy - k]].map(([x0, y0]) => [0, 1, 2].map((c) => { const l: number[] = []; for (let y = y0!; y < y0! + k; y += 2) for (let x = x0!; x < x0! + k; x += 2) l.push(veri[(y * en + x) * 4 + c]!); return ortanca(l); }));
  for (const a of koseler) {
    const es = koseler.filter((b) => a.every((v, c) => Math.abs(v - b[c]!) < 40)); if (es.length < 2) continue;
    const renk = [0, 1, 2].map((c) => es.reduce((t, b) => t + b[c]!, 0) / es.length) as [number, number, number], orta = (Math.max(...renk) + Math.min(...renk)) / 2;
    const ust = [0, 1, 2].filter((c) => renk[c]! > orta), alt = [0, 1, 2].filter((c) => renk[c]! <= orta), guc = Math.min(...ust.map((c) => renk[c]!)) - Math.max(...alt.map((c) => renk[c]!));
    if (guc > 80) return { renk, ust, alt, guc };
  }
  return null;
}
/** Zemini siler ve kenara yansıyan zemin rengini alır. Karakterin içindeki benzer renk, zemine 10 pikselden uzaksa hiç değişmez. */
function zeminSil({ en, boy, veri }: Resim, z: Zemin): Resim {
  const n = en * boy, cikti = new Uint8ClampedArray(veri), fark = new Int16Array(n), uzak = new Uint8Array(n), u0 = z.ust[0]!, u1 = z.ust.at(-1)!, a0 = z.alt[0]!, a1 = z.alt.at(-1)!, guclu = z.guc * 0.5;
  for (let i = 0, p = 0; i < n; i++, p += 4) { const f = Math.min(veri[p + u0]!, veri[p + u1]!) - Math.max(veri[p + a0]!, veri[p + a1]!); fark[i] = f; uzak[i] = f > guclu ? 0 : 12; }
  for (let y = 0, i = 0; y < boy; y++) for (let x = 0; x < en; x++, i++) { let d = uzak[i]!; if (x && uzak[i - 1]! + 1 < d) d = uzak[i - 1]! + 1; if (y && uzak[i - en]! + 1 < d) d = uzak[i - en]! + 1; uzak[i] = d; }
  for (let y = boy - 1, i = n - 1; y >= 0; y--) for (let x = en - 1; x >= 0; x--, i--) { let d = uzak[i]!; if (x < en - 1 && uzak[i + 1]! + 1 < d) d = uzak[i + 1]! + 1; if (y < boy - 1 && uzak[i + en]! + 1 < d) d = uzak[i + en]! + 1; uzak[i] = d; }
  const tavan = z.guc * 0.8, c = [0, 0, 0];
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const d = uzak[i]!; if (d > 10) { cikti[p + 3] = 255; continue; }
    let al = 1 - sinir((fark[i]! - 12) / (tavan - 12), 0, 1); if (al < 0.06) al = 0;
    if (!al) { cikti[p] = cikti[p + 1] = cikti[p + 2] = cikti[p + 3] = 0; continue; }
    for (let k = 0; k < 3; k++) c[k] = sinir((veri[p + k]! - (1 - al) * z.renk[k]!) / al, 0, 255);
    const fazla = Math.min(c[u0]!, c[u1]!) - Math.max(c[a0]!, c[a1]!); if (fazla > 0) for (const k of z.ust) c[k]! -= fazla;
    // Gri saçta hafif yansıma kalır: tek kanallı zeminde o kanal öbür ikisinin ortasını geçmez
    if (z.ust.length === 1) { const s = Math.max((c[a0]! + c[a1]!) / 2 + 3, Math.min(c[a0]!, c[a1]!)), f = c[u0]! - s; if (f > 0) c[u0]! -= Math.min(24, f) * sinir((10 - d) / 4, 0, 1); }
    cikti[p] = c[0]!; cikti[p + 1] = c[1]!; cikti[p + 2] = c[2]!; cikti[p + 3] = al * 255;
  }
  return { en, boy, veri: cikti };
}

// ---- Hizalama ----
/** b = a * s + (x, y) */
interface Yer { s: number; x: number; y: number }
interface Kutu { x0: number; y0: number; x1: number; y1: number }
const icinde = (k: Kutu, x: number, y: number) => x >= k.x0 && x < k.x1 && y >= k.y0 && y < k.y1;

/** Bölgedeki köşeli, ayırt edilir noktalar (tam boy piksel). Hizalama bunlarla ölçülür. */
function noktalar(a: Olcu, bolge: Kutu, haric: Kutu | null, sayi: number): [number, number][] {
  const l: { x: number; y: number; g: number }[] = [], { gri4: g, e4 } = a, Y = 6, adim = bolge.x1 - bolge.x0 < 300 ? 2 : 4;
  for (let y = Math.max(Y + 1, bolge.y0 >> 2); y < Math.min(a.b4 - Y - 1, bolge.y1 >> 2); y += adim) for (let x = Math.max(Y + 1, bolge.x0 >> 2); x < Math.min(e4 - Y - 1, bolge.x1 >> 2); x += adim) {
    if (haric && icinde(haric, x * 4, y * 4)) continue;
    let gx = 0, gy = 0; for (let v = y - Y; v <= y + Y; v += 2) for (let u = x - Y; u <= x + Y; u += 2) { const i = v * e4 + u; gx += Math.abs(g[i + 1]! - g[i - 1]!); gy += Math.abs(g[i + e4]! - g[i - e4]!); }
    l.push({ x, y, g: Math.min(gx, gy) });
  }
  const sec: [number, number][] = [], aralik = Math.min(9, Math.sqrt(((bolge.x1 - bolge.x0) * (bolge.y1 - bolge.y0)) / 16 / sayi));
  for (const p of l.sort((p, q) => q.g - p.g)) { if (sec.length >= sayi || p.g < 60) break; if (sec.every(([x, y]) => Math.abs(x / 4 - p.x) + Math.abs(y / 4 - p.y) >= aralik)) sec.push([p.x * 4 + 2, p.y * 4 + 2]); }
  return sec;
}
/** Bloğun en iyi oturduğu yer. Kenarda yer yoksa null. */
function blokBul(a: ArrayLike<number>, ae: number, ab: number, b: ArrayLike<number>, be: number, bb: number, ax: number, ay: number, bx: number, by: number, yari: number, atla: number, ara: number): [number, number] | null {
  const G = 2 * ara + 1, t = new Float64Array(G * G).fill(Infinity); let iyi = Infinity, yer = -1;
  if (ax < yari || ay < yari || ax + yari >= ae || ay + yari >= ab) return null;
  for (let v = -ara; v <= ara; v++) for (let u = -ara; u <= ara; u++) {
    const X = bx + u, Y = by + v; if (X < yari || Y < yari || X + yari >= be || Y + yari >= bb) continue;
    let k = 0; for (let y = -yari; y <= yari && k < iyi * 1.6; y += atla) { let i = (ay + y) * ae + ax - yari, j = (Y + y) * be + X - yari; for (let x = -yari; x <= yari; x += atla, i += atla, j += atla) k += Math.abs(a[i]! - b[j]!); }
    const h = (v + ara) * G + u + ara; t[h] = k; if (k < iyi) { iyi = k; yer = h; }
  }
  if (yer < 0) return null;
  const u = yer % G, v = Math.floor(yer / G), tepe = (o: number, m: number, s: number) => (Number.isFinite(o) && Number.isFinite(s) && o + s > 2 * m ? (o - s) / (2 * (o + s - 2 * m)) : 0);
  return [bx + u - ara + (u && u < G - 1 ? tepe(t[yer - 1]!, iyi, t[yer + 1]!) : 0), by + v - ara + (v && v < G - 1 ? tepe(t[yer - G]!, iyi, t[yer + G]!) : 0)];
}
/** Noktaları b'de bulur, ortak kayma ve ölçeği çıkarır. uyan: 2 pikselden az sapan noktaların oranı. */
function hizala(a: Olcu, b: Olcu, ns: [number, number][], ilk: Yer, ara4: number): { yer: Yer; uyan: number } {
  const c: [number, number, number, number][] = [];
  for (const [x, y] of ns) {
    const k = blokBul(a.gri4, a.e4, a.b4, b.gri4, b.e4, b.b4, x >> 2, y >> 2, Math.round((x * ilk.s + ilk.x) / 4 - 0.5), Math.round((y * ilk.s + ilk.y) / 4 - 0.5), 7, 1, ara4); if (!k) continue;
    const p = blokBul(a.gri, a.r.en, a.r.boy, b.gri, b.r.en, b.r.boy, x, y, Math.round(k[0] * 4 + 2), Math.round(k[1] * 4 + 2), 18, 2, 4); if (p) c.push([x, y, p[0], p[1]]);
  }
  if (c.length < 4) return { yer: ilk, uyan: 0 };
  let s = ilk.s, dx = ortanca(c.map((p) => p[2] - p[0] * s)), dy = ortanca(c.map((p) => p[3] - p[1] * s));
  const sap = (p: [number, number, number, number]) => Math.hypot(p[2] - p[0] * s - dx, p[3] - p[1] * s - dy);
  for (const pay of [14, 8, 4, 3, 2.5]) {
    const l = c.filter((p) => sap(p) < pay); if (l.length < 4) break;
    const o = [0, 1, 2, 3].map((i) => l.reduce((t, p) => t + p[i]!, 0) / l.length); let ust = 0, alt = 0;
    for (const p of l) { ust += (p[0] - o[0]!) * (p[2] - o[2]!) + (p[1] - o[1]!) * (p[3] - o[3]!); alt += (p[0] - o[0]!) ** 2 + (p[1] - o[1]!) ** 2; }
    s = alt > 1 ? ust / alt : s; dx = o[2]! - o[0]! * s; dy = o[3]! - o[1]! * s;
  }
  const uyan = c.filter((p) => sap(p) < 2).length / c.length;
  // Neredeyse aynı yerdeyse tam piksele oturur: yama bulanıklaşmaz
  if (Math.abs(s - 1) < 0.004) { const l = c.filter((p) => sap(p) < 2.5); s = 1; dx = ortanca(l.map((p) => p[2] - p[0])); dy = ortanca(l.map((p) => p[3] - p[1])); if (Math.abs(dx - Math.round(dx)) < 0.35) dx = Math.round(dx); if (Math.abs(dy - Math.round(dy)) < 0.35) dy = Math.round(dy); }
  return { yer: { s, x: dx, y: dy }, uyan };
}
/** Başın pozdaki kaba yeri: 8x8 gri resimde, yedi ölçekte aranır. */
function basAra(a: Olcu, b: Olcu, bas: Kutu, haric: Kutu | null, s0: number): Yer {
  const l: [number, number, number][] = [], atla = Math.max(1, Math.sqrt(((bas.x1 - bas.x0) * (bas.y1 - bas.y0)) / 64 / 420)); for (let i = bas.y0 / 8; i < Math.min(a.b8, bas.y1 / 8); i += atla) for (let j = bas.x0 / 8; j < Math.min(a.e8, bas.x1 / 8); j += atla) { const x = Math.floor(j), y = Math.floor(i); if (!haric || !icinde(haric, x * 8, y * 8)) l.push([x, y, a.gri8[y * a.e8 + x]!]); }
  let iyi = Infinity, yer: Yer = { s: s0, x: 0, y: 0 }; const X = Math.round(b.e8 * 0.3), Y = Math.round(b.b8 * 0.2), mx = (bas.x0 + bas.x1) / 16, my = (bas.y0 + bas.y1) / 16;
  for (const k of [1, 0.96, 1.04, 0.92, 1.08, 0.88, 1.12]) {
    const s = s0 * k, q = l.map(([x, y, g]) => [Math.round((x - mx) * s), Math.round((y - my) * s), g] as const);
    for (let v = -Y; v <= Y; v++) for (let u = -X; u <= X; u++) {
      const ox = Math.round(mx * s0) + u, oy = Math.round(my * s0) + v; let t = (Math.abs(u) + Math.abs(v)) * 0.02 * q.length, n = 0; const son = iyi * q.length;
      for (const [x, y, g] of q) { const i = oy + y, j = ox + x; if (i < 0 || j < 0 || i >= b.b8 || j >= b.e8) { t += 60; } else t += Math.abs(b.gri8[i * b.e8 + j]! - g); if (++n % 64 === 0 && t > son) break; }
      if (t < son) { iyi = t / q.length; yer = { s, x: (ox - mx * s) * 8, y: (oy - my * s) * 8 }; }
    }
  }
  return yer;
}

// ---- Ağız bölgesi ----
/** Hücre başına renk farkı, istenirse yalnız k kutusunda. Çizgi birkaç piksel oynadıysa fark sayılmaz: komşu sekiz hücrenin en yakını alınır. */
function hucreFarki(a: Olcu, b: Olcu, t: Yer, k?: Kutu): Float32Array {
  const { e4, b4 } = a, f = new Float32Array(e4 * b4), A = a.renk4, B = b.renk4;
  const x0 = k ? Math.max(0, k.x0 >> 2) : 0, y0 = k ? Math.max(0, k.y0 >> 2) : 0, x1 = k ? Math.min(e4, k.x1 >> 2) : e4, y1 = k ? Math.min(b4, k.y1 >> 2) : b4;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * e4 + x) * 3, X = Math.round(((x * 4 + 2) * t.s + t.x - 2) / 4), Y = Math.round(((y * 4 + 2) * t.s + t.y - 2) / 4); let iyi = 255;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const q = X + u, w = Y + v; if (q < 0 || w < 0 || q >= b.e4 || w >= b.b4) continue; const j = (w * b.e4 + q) * 3; iyi = Math.min(iyi, Math.max(Math.abs(A[i]! - B[j]!), Math.abs(A[i + 1]! - B[j + 1]!), Math.abs(A[i + 2]! - B[j + 2]!))); }
    f[y * e4 + x] = iyi === 255 ? 0 : iyi;
  }
  return f;
}
/** Resimlerin değiştiği yerler ada ada, en belirgini başta. Her adanın puanı fark toplamı ile kaç resimde değiştiğinin karesidir. */
function adalar(fs: readonly Float32Array[], e4: number, b4: number): { puan: number; l: number[]; kutu: Kutu }[] {
  const n = e4 * b4, isi = new Float32Array(n), kac = new Uint8Array(n), ada = new Int32Array(n), yigin: number[] = [], sonuc: { puan: number; l: number[]; kutu: Kutu }[] = [];
  for (const f of fs) for (let i = 0; i < n; i++) if (f[i]! > HUCRE_FARKI) { isi[i]! += f[i]!; kac[i]!++; }
  for (let i = 0, no = 0; i < n; i++) {
    if (!kac[i] || ada[i]) continue;
    ada[i] = ++no; yigin.push(i); let puan = 0; const l: number[] = [];
    while (yigin.length) { const j = yigin.pop()!, x = j % e4, y = (j - x) / e4; l.push(j); puan += isi[j]! * kac[j]!; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const q = x + u, w = y + v, h = w * e4 + q; if (q >= 0 && w >= 0 && q < e4 && w < b4 && kac[h] && !ada[h]) { ada[h] = no; yigin.push(h); } } }
    const xs = l.map((j) => j % e4).sort((a, b) => a - b), ys = l.map((j) => Math.floor(j / e4)).sort((a, b) => a - b), p = l.length >= 20 ? Math.floor(l.length * 0.01) : 0; sonuc.push({ puan, l, kutu: { x0: xs[p]! * 4, x1: xs.at(-1 - p)! * 4 + 4, y0: ys[p]! * 4, y1: ys.at(-1 - p)! * 4 + 4 } });
  }
  return sonuc.sort((a, b) => b.puan - a.puan);
}
/** Ağız: ağız resimlerinin ortak değiştiği yer. */
const agizBul = (fs: Float32Array[], e4: number, b4: number): Kutu | null => adalar(fs, e4, b4)[0]?.kutu ?? null;

/** Kutu bulanıklığı, iki geçiş. */
function bulanik(a: Float32Array, en: number, boy: number, kanal: number, r: number): Float32Array {
  let k = a; const w = 2 * r + 1;
  for (let gecis = 0; gecis < 4; gecis++) {
    const yatay = gecis % 2 === 0, c = new Float32Array(a.length), n = yatay ? en : boy, m = yatay ? boy : en, adim = (yatay ? 1 : en) * kanal, sira = (yatay ? en : 1) * kanal;
    for (let q = 0; q < m; q++) for (let h = 0; h < kanal; h++) { const o = q * sira + h; let t = 0; for (let i = -r; i <= r; i++) t += k[o + sinir(i, 0, n - 1) * adim]!; for (let i = 0; i < n; i++) { c[o + i * adim] = t / w; t += k[o + Math.min(n - 1, i + r + 1) * adim]! - k[o + Math.max(0, i - r) * adim]!; } }
    k = c;
  }
  return k;
}
/** Maskeyi büyütür (+) veya küçültür (-), kare pencere. */
function yay(m: Uint8Array, en: number, boy: number, r: number): Uint8Array {
  const buyut = r > 0 ? 1 : 0, R = Math.abs(r); let k = m;
  for (const yatay of [true, false]) { const c = new Uint8Array(m.length), n = yatay ? en : boy, q = yatay ? boy : en, adim = yatay ? 1 : en, sira = yatay ? en : 1; for (let j = 0; j < q; j++) { let son = -1e9; for (let i = 0; i < n + R; i++) { if (i < n && k[j * sira + i * adim] === buyut) son = i; if (i >= R) c[j * sira + (i - R) * adim] = i - son <= 2 * R ? buyut : 1 - buyut; } } k = c; }
  return k;
}

/** Bulanık iki resimde rengi belirgin farklı pikseller. */
function farkli(a: Float32Array, b: Float32Array): Uint8Array { const f = new Uint8Array(a.length / 3); for (let i = 0, j = 0; i < f.length; i++, j += 3) if (Math.max(Math.abs(a[j]! - b[j]!), Math.abs(a[j + 1]! - b[j + 1]!), Math.abs(a[j + 2]! - b[j + 2]!)) > PIKSEL_FARKI) f[i] = 1; return f; }
/** Ağzın değişen pikselleri: çekirdeğe değen farklar ve onlara 14 pikselden yakın olanlar (çene, bıyık ucu). Uzaktaki çizgi titremesi alınmaz. */
function secilenFark(bA: Float32Array, bB: Float32Array, en: number, boy: number, tohum: Kutu): Uint8Array {
  const n = en * boy, sec = new Uint8Array(n), yigin: number[] = [], temiz = yay(farkli(bA, bB), en, boy, -1), kopru = yay(temiz, en, boy, 7);
  for (let y = Math.max(0, Math.floor(tohum.y0)); y < Math.min(boy, tohum.y1); y++) for (let x = Math.max(0, Math.floor(tohum.x0)); x < Math.min(en, tohum.x1); x++) { const i = y * en + x; if (kopru[i] && !sec[i]) { sec[i] = 1; yigin.push(i); } }
  while (yigin.length) { const i = yigin.pop()!, x = i % en; for (const j of [x ? i - 1 : -1, x < en - 1 ? i + 1 : -1, i - en, i + en]) if (j >= 0 && j < n && kopru[j] && !sec[j]) { sec[j] = 1; yigin.push(j); } }
  for (let i = 0; i < n; i++) sec[i]! &= temiz[i]!;
  return sec;
}
/** İki resmin aynı penceresi, bulanık kopyalarıyla. t: taban → var. */
function pencere(taban: Resim, v: Resim, t: Yer, k: Kutu): { x0: number; y0: number; en: number; boy: number; B: Float32Array; bA: Float32Array; bB: Float32Array } | null {
  const x0 = Math.max(0, Math.floor(k.x0)), y0 = Math.max(0, Math.floor(k.y0)), en = Math.min(taban.en, Math.ceil(k.x1)) - x0, boy = Math.min(taban.boy, Math.ceil(k.y1)) - y0; if (en < 16 || boy < 16) return null;
  const A = new Float32Array(en * boy * 3), B = new Float32Array(en * boy * 3);
  for (let y = 0, i = 0; y < boy; y++) for (let x = 0; x < en; x++, i++) {
    const p = ((y + y0) * taban.en + x + x0) * 4, X = sinir((x + x0) * t.s + t.x, 0, v.en - 1.001), Y = sinir((y + y0) * t.s + t.y, 0, v.boy - 1.001), X0 = Math.floor(X), Y0 = Math.floor(Y), fx = X - X0, fy = Y - Y0, q = (Y0 * v.en + X0) * 4, w = v.en * 4;
    for (let c = 0; c < 3; c++) { A[i * 3 + c] = taban.veri[p + c]!; B[i * 3 + c] = fx || fy ? (v.veri[q + c]! * (1 - fx) + v.veri[q + 4 + c]! * fx) * (1 - fy) + (v.veri[q + w + c]! * (1 - fx) + v.veri[q + w + 4 + c]! * fx) * fy : v.veri[q + c]!; }
  }
  return { x0, y0, en, boy, B, bA: bulanik(A, en, boy, 3, 2), bB: bulanik(B, en, boy, 3, 2) };
}

/** v resmindeki ağzı taban pozuna oturan yamaya çevirir. alan: bütün ağızların kutusu, tohum: ağzın çekirdeği, ikisi de tabanın pikselinde. Uymuyorsa neden döner. */
function yamaYap(ad: string, taban: Resim, v: Resim, t: Yer, alan: Kutu, tohum: Kutu, z: Zemin | null, yer = 'ağız'): Yama | string {
  const P = 26, w = pencere(taban, v, t, { x0: alan.x0 - P, y0: alan.y0 - P, x1: alan.x1 + P, y1: alan.y1 + P }); if (!w) return `${yer} resmin kenarına taşıyor`;
  const { x0, y0, en, boy, B, bA, bB } = w, n = en * boy, sec = secilenFark(bA, bB, en, boy, { x0: tohum.x0 - x0, y0: tohum.y0 - y0, x1: tohum.x1 - x0, y1: tohum.y1 - y0 });
  if (!sec.includes(1)) return `${yer} kapalı resimle aynı görünüyor`;
  const m = yay(sec, en, boy, 7), dis = yay(m, en, boy, 10), oran: [number[], number[], number[]] = [[], [], []];
  // Ten rengi maskenin hemen dışındaki halkadan eşitlenir
  for (let i = 0; i < n; i++) if (dis[i] && !m[i]) { const j = i * 3; if (bA[j]! + bA[j + 1]! + bA[j + 2]! > 330 && bB[j]! + bB[j + 1]! + bB[j + 2]! > 330) for (let k = 0; k < 3; k++) oran[k]!.push(bA[j + k]! / Math.max(1, bB[j + k]!)); }
  const kaz = oran.map((l) => (l.length > 40 ? sinir(ortanca(l), 0.85, 1.18) : 1)), yumusak = bulanik(Float32Array.from(m), en, boy, 1, 3), kenar: number[] = [];
  const icerik: Resim = { en, boy, veri: new Uint8ClampedArray(n * 4) };
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) icerik.veri[i * 4 + k] = B[i * 3 + k]!; icerik.veri[i * 4 + 3] = 255; }
  const r = z ? zeminSil(icerik, z) : icerik, maske = new Uint8Array(n); let tasar = false;
  for (let y = 0, i = 0; y < boy; y++) for (let x = 0; x < en; x++, i++) {
    // Pencerenin kenarında maske söner, resmin kendi kenarında sönmez
    const son = Math.min(x0 ? x : 99, y0 ? y : 99, x0 + en < taban.en ? en - 1 - x : 99, y0 + boy < taban.boy ? boy - 1 - y : 99), g = yumusak[i]! * sinir(son / 8, 0, 1), p = i * 4, al = r.veri[p + 3]! / 255;
    maske[i] = Math.round(g * 255); if (g > 0.1 && al < 0.98) tasar = true;
    if (g > 0.2 && g < 0.6) { const j = i * 3; kenar.push(Math.max(Math.abs(bA[j]! - bB[j]! * kaz[0]!), Math.abs(bA[j + 1]! - bB[j + 1]! * kaz[1]!), Math.abs(bA[j + 2]! - bB[j + 2]! * kaz[2]!))); }
    for (let k = 0; k < 3; k++) r.veri[p + k] = r.veri[p + k]! * kaz[k]!; r.veri[p + 3] = g * al * 255;
  }
  kenar.sort((a, b) => a - b); if ((kenar[Math.floor(kenar.length * 0.9)] ?? 0) > KENAR_FARKI) return 'yamanın kenarı yüze oturmuyor';
  return { ad, x: x0, y: y0, resim: r, maske: tasar ? maske : null };
}

/** Yamanın kapalı ağızdan görünür farkı. Resim ağzın boyuna göre bulanıklaşır: karede seçilmeyen ince çizgi sayılmaz. */
function gorunurFark(taban: Resim, { x, y, resim: r }: Yama, agizEn: number): number {
  const f = new Float32Array(r.en * r.boy); for (let v = 0, i = 0; v < r.boy; v++) for (let u = 0; u < r.en; u++, i++) { const p = i * 4, q = ((v + y) * taban.en + u + x) * 4, t = taban.veri, d = r.veri; f[i] = (d[p + 3]! / 255) * (0.3 * (t[q]! - d[p]!) + 0.59 * (t[q + 1]! - d[p + 1]!) + 0.11 * (t[q + 2]! - d[p + 2]!)); }
  let n = 0; for (const d of bulanik(f, r.en, r.boy, 1, Math.max(1, Math.round(agizEn / 42)))) n += +(Math.abs(d) > 45); return n / agizEn ** 2;
}

/** Aynı en boy oranındaki resmi istenen boya getirir. */
function boyutla(r: Resim, en: number, boy: number): Resim {
  if (r.en === en && r.boy === boy) return r;
  const veri = new Uint8ClampedArray(en * boy * 4), kx = r.en / en, ky = r.boy / boy;
  for (let y = 0, p = 0; y < boy; y++) for (let x = 0; x < en; x++, p += 4) { const X = sinir((x + 0.5) * kx - 0.5, 0, r.en - 1.001), Y = sinir((y + 0.5) * ky - 0.5, 0, r.boy - 1.001), X0 = Math.floor(X), Y0 = Math.floor(Y), fx = X - X0, fy = Y - Y0, q = (Y0 * r.en + X0) * 4, w = r.en * 4; for (let k = 0; k < 4; k++) veri[p + k] = (r.veri[q + k]! * (1 - fx) + r.veri[q + 4 + k]! * fx) * (1 - fy) + (r.veri[q + w + k]! * (1 - fx) + r.veri[q + w + 4 + k]! * fx) * fy; }
  return { en, boy, veri };
}
function doluKutu({ en, boy, veri }: Resim): { x: number; y: number; en: number; boy: number } {
  let x0 = en, y0 = boy, x1 = 0, y1 = 0; for (let y = 0; y < boy; y += 2) for (let x = 0; x < en; x += 2) if (veri[(y * en + x) * 4 + 3]! > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < x0 ? { x: 0, y: 0, en, boy } : { x: x0, y: y0, en: Math.min(en, x1 + 2) - x0, boy: Math.min(boy, y1 + 2) - y0 };
}

export function setHazirla(kapali: Resim, cizimler: Cizim[], zemin: 'yesil' | 'yok' = 'yesil'): HazirSet {
  const sorunlar: HazirSet['sorunlar'] = [], z = zemin === 'yok' ? null : zeminBul(kapali), K = olc(kapali);
  if (zemin !== 'yok' && !z) sorunlar.push({ ad: 'kapali', neden: 'zemin düz ve canlı bir renk değil, arkası silinemedi' });
  const temiz = z ? zeminSil(kapali, z) : kapali, dolu = doluKutu(temiz), govde: Kutu = { x0: dolu.x, y0: dolu.y, x1: dolu.x + dolu.en, y1: dolu.y + dolu.boy }, bir: Yer = { s: 1, x: 0, y: 0 };

  // Ağızlar önce bütün resimle hizalanır, ortak farktan ağız bulunur, sonra yalnız başla yeniden hizalanır
  const ilkNokta = noktalar(K, govde, null, 24), agizlar: { ad: string; o: Olcu; yer: Yer; fark: Float32Array }[] = [];
  for (const { ad, tur, resim } of cizimler) {
    if (tur !== 'agiz') continue;
    if (Math.abs(resim.en / resim.boy / (kapali.en / kapali.boy) - 1) > 0.02) { sorunlar.push({ ad, neden: 'en boy oranı kapalı resimden farklı' }); continue; }
    const o = olc(boyutla(resim, kapali.en, kapali.boy)), { yer, uyan: u } = hizala(K, o, ilkNokta, bir, 10);
    // Bütünüyle başka duran resim ağız aramasına karışmaz, yoksa iyi ağızları da bozar
    if (u < ILK_UYAN) { sorunlar.push({ ad, neden: 'baş kapalı resme göre kaymış veya dönmüş' }); continue; }
    agizlar.push({ ad, o, yer, fark: hucreFarki(K, o, yer) });
  }
  const cekirdek = agizlar.length ? agizBul(agizlar.map((a) => a.fark), K.e4, K.b4) : null;
  // Ağzın tam kutusu: çekirdekten piksel piksel büyür (geniş açılan ağız, çene). Baş kutusu ağzın boyuna göredir.
  let alan: Kutu | null = null;
  if (cekirdek) {
    const g = Math.max(60, cekirdek.x1 - cekirdek.x0), y = Math.max(60, cekirdek.y1 - cekirdek.y0), k: Kutu = { x0: cekirdek.x0 - g, y0: cekirdek.y0 - y, x1: cekirdek.x1 + g, y1: cekirdek.y1 + y };
    for (const a of agizlar) {
      const p = pencere(kapali, a.o.r, a.yer, k); if (!p) continue; const f = secilenFark(p.bA, p.bB, p.en, p.boy, { x0: cekirdek.x0 - p.x0, y0: cekirdek.y0 - p.y0, x1: cekirdek.x1 - p.x0, y1: cekirdek.y1 - p.y0 });
      for (let i = 0; i < f.length; i++) if (f[i]) { const x = (i % p.en) + p.x0, v = Math.floor(i / p.en) + p.y0; alan ??= { x0: x, y0: v, x1: x + 1, y1: v + 1 }; if (x < alan.x0) alan.x0 = x; if (x >= alan.x1) alan.x1 = x + 1; if (v < alan.y0) alan.y0 = v; if (v >= alan.y1) alan.y1 = v + 1; }
    }
  }
  const agiz: AgizYeri | null = alan ? { x: (alan.x0 + alan.x1) / 2, y: (alan.y0 + alan.y1) / 2, en: alan.x1 - alan.x0, boy: alan.y1 - alan.y0 } : null, b = agiz ? Math.max(agiz.en, agiz.boy * 1.2, 40) : 0;
  const bas: Kutu = agiz ? { x0: Math.max(govde.x0, agiz.x - b * 1.6), x1: Math.min(govde.x1, agiz.x + b * 1.6), y0: Math.max(govde.y0, agiz.y - b * 2.2), y1: Math.min(govde.y1, agiz.y + b * 0.8) } : { ...govde, y1: govde.y0 + dolu.boy * 0.35 };
  const basNokta = noktalar(K, bas, alan, 24);

  const uyan: { ad: string; o: Olcu; yer: Yer }[] = [];
  if (alan) for (const a of agizlar) {
    const { yer, uyan: u } = hizala(K, a.o, basNokta, a.yer, 6); if (u < UYAN_NOKTA) { sorunlar.push({ ad: a.ad, neden: 'baş kapalı resme göre kaymış veya dönmüş' }); continue; }
    const f = hucreFarki(K, a.o, yer, bas); let dis = 0, n = 0;
    for (let y = bas.y0 >> 2; y < bas.y1 >> 2; y++) for (let x = bas.x0 >> 2; x < bas.x1 >> 2; x++) if (!icinde(alan, x * 4 + 2, y * 4 + 2)) { n++; dis += +(f[y * K.e4 + x]! > HUCRE_FARKI); }
    if (dis / Math.max(1, n) > BAS_FARKI) sorunlar.push({ ad: a.ad, neden: 'ağızdan başka yer de değişmiş' });
    else uyan.push({ ad: a.ad, o: a.o, yer });
  } else for (const a of agizlar) sorunlar.push({ ad: a.ad, neden: 'ağız kapalı resimle aynı görünüyor' });

  const goz = gozAc(cizimler.find((x) => x.tur === 'goz'));
  /** Gözleri kapalı çizim: ağız gibi hizalanır, ağzın üstünde değişen en belirgin yerler gözdür. */
  function gozAc(c: Cizim | undefined): { ad: string; o: Olcu; yer: Yer; kutu: Kutu } | null {
    if (!c) return null; const uymadi = (neden: string) => { sorunlar.push({ ad: c.ad, neden }); return null; }; if (Math.abs(c.resim.en / c.resim.boy / (kapali.en / kapali.boy) - 1) > 0.02) return uymadi('en boy oranı kapalı resimden farklı');
    const o = olc(boyutla(c.resim, kapali.en, kapali.boy)), ilk = hizala(K, o, ilkNokta, bir, 10), { yer, uyan: u } = hizala(K, o, basNokta, ilk.yer, 6); if (ilk.uyan < ILK_UYAN || u < UYAN_NOKTA) return uymadi('baş kapalı resme göre kaymış veya dönmüş');
    const f = hucreFarki(K, o, yer, bas), alt = agiz ? agiz.y - agiz.boy * 0.5 : bas.y1, l = adalar([f], K.e4, K.b4).filter((a) => (a.kutu.y0 + a.kutu.y1) / 2 < alt), ikisi = l.filter((a, i) => i < 2 && a.puan >= l[0]!.puan * 0.25); if (!ikisi.length || l[0]!.l.length < 4) return uymadi('gözler açık resimle aynı görünüyor');
    const kutu = ikisi.reduce((k, { kutu: a }) => ({ x0: Math.min(k.x0, a.x0), y0: Math.min(k.y0, a.y0), x1: Math.max(k.x1, a.x1), y1: Math.max(k.y1, a.y1) }), ikisi[0]!.kutu); let dis = 0, n = 0;
    for (let y = bas.y0 >> 2; y < bas.y1 >> 2; y++) for (let x = bas.x0 >> 2; x < bas.x1 >> 2; x++) if (!icinde(kutu, x * 4 + 2, y * 4 + 2)) { n++; dis += +(f[y * K.e4 + x]! > HUCRE_FARKI); }
    return dis / Math.max(1, n) > BAS_FARKI ? uymadi('gözlerden başka yer de değişmiş') : { ad: c.ad, o, yer, kutu };
  }
  const pozYap = (ad: string, ham: Resim, silinmis: Resim, p: Yer, pz: Zemin | null, bildir: boolean): HazirPoz => {
    const tasi = (k: Kutu): Kutu => ({ x0: k.x0 * p.s + p.x, y0: k.y0 * p.s + p.y, x1: k.x1 * p.s + p.x, y1: k.y1 * p.s + p.y }), yeri = agiz ? { x: agiz.x * p.s + p.x, y: agiz.y * p.s + p.y, en: agiz.en * p.s, boy: agiz.boy * p.s } : null, yamalar: Yama[] = [];
    // poz → kapalı → ağız resmi
    if (alan) for (const a of [...uyan]) { const s = a.yer.s / p.s, y = yamaYap(a.ad, ham, a.o.r, { s, x: a.yer.x - p.x * s, y: a.yer.y - p.y * s }, tasi(alan), tasi(cekirdek!), pz); if (bildir && typeof y !== 'string' && gorunurFark(ham, y, agiz!.en) < GORUNUR) { uyan.splice(uyan.indexOf(a), 1); sorunlar.push({ ad: a.ad, neden: 'kapalı ağızdan ayırt edilmiyor, yerine açık ağız kullanılıyor' }); } else if (typeof y !== 'string') yamalar.push(y); else if (bildir) sorunlar.push({ ad: a.ad, neden: y }); }
    let kapaliGoz: Yama | null = null; if (goz) { const s = goz.yer.s / p.s, y = yamaYap(goz.ad, ham, goz.o.r, { s, x: goz.yer.x - p.x * s, y: goz.yer.y - p.y * s }, tasi(goz.kutu), tasi(goz.kutu), pz, 'gözler'); if (typeof y !== 'string' && !y.maske) kapaliGoz = y; else if (bildir) sorunlar.push({ ad: goz.ad, neden: typeof y === 'string' ? y : 'gözler başın kenarına taşıyor' }); }
    return { ad, resim: silinmis, dolu: doluKutu(silinmis), dx: p.x, dy: p.y, oran: p.s, agiz: yamalar.length ? yeri : null, yamalar, goz: kapaliGoz };
  };
  const pozlar = [pozYap('kapali', kapali, temiz, bir, z, true)];
  for (const { ad, tur, resim } of cizimler) {
    if (tur !== 'poz' && tur !== 'ifade') continue;
    const pz = zemin === 'yok' ? null : zeminBul(resim); if (zemin !== 'yok' && z && !pz) { sorunlar.push({ ad, neden: 'zemin düz ve canlı bir renk değil, arkası silinemedi' }); continue; }
    const o = olc(resim), kaba = basAra(K, o, bas, alan, resim.en / kapali.en); let { yer, uyan: u } = hizala(K, o, basNokta, kaba, 4);
    // Gülen, kızan yüzde baştaki noktaların çoğu oynar; o zaman gövde aynı yerdeyse çizim yerindedir
    if (tur === 'ifade') { if (u < UYAN_NOKTA) ({ yer, uyan: u } = hizala(K, o, noktalar(K, govde, bas, 24), { s: resim.en / kapali.en, x: 0, y: 0 }, 10)); if (u < ILK_UYAN) sorunlar.push({ ad, neden: 'baş ve gövde kapalı resme göre kaymış veya boyu değişmiş' }); else { const r = pz ? zeminSil(resim, pz) : resim; pozlar.push({ ad, resim: r, dolu: doluKutu(r), dx: yer.x, dy: yer.y, oran: yer.s, agiz: null, yamalar: [], goz: null }); } continue; }
    if (u < UYAN_NOKTA) { sorunlar.push({ ad, neden: 'baş kapalı resme göre dönmüş veya boyu değişmiş' }); continue; }
    if (alan) {
      const w = pencere(kapali, resim, yer, alan); let d = 0, n = 1;
      if (w) { n = w.en * w.boy; const f = farkli(w.bA, w.bB); for (let i = 0; i < n; i++) d += f[i]!; }
      if (d / n > ORTULU) { sorunlar.push({ ad, neden: 'ağız kapalı değil veya önünde el var' }); continue; }
    }
    pozlar.push(pozYap(ad, resim, pz ? zeminSil(resim, pz) : resim, yer, pz, false));
  }
  return { pozlar, zemin: z ? (z.renk.map(Math.round) as [number, number, number]) : null, sorunlar };
}

/** İki resmin birleştiği sınır, resimlerin en az farklı olduğu yerden geçer; yarım kalan çizgi görünmez. ic: kesin değişen hücreler, bant dışı kesin aynı kalır. Fark en büyük yerden küçüğe doğru iki taraftan dolar. */
function sinirCek(ic: Uint8Array, bant: Uint8Array, w: NonNullable<ReturnType<typeof pencere>>, e4: number, b4: number): Uint8Array {
  const n = e4 * b4, fark = new Float32Array(n), sonuc = new Uint8Array(n), kova: number[][] = Array.from({ length: 256 }, () => []); let en = 0;
  for (let y = 0, i = 0; y < w.boy; y++) for (let x = 0; x < w.en; x++, i++) { const X = (x + w.x0) >> 2, Y = (y + w.y0) >> 2, j = i * 3; if (X < e4 && Y < b4) fark[Y * e4 + X]! += Math.max(Math.abs(w.bA[j]! - w.bB[j]!), Math.abs(w.bA[j + 1]! - w.bB[j + 1]!), Math.abs(w.bA[j + 2]! - w.bB[j + 2]!)) / 16; }
  // taraf: 1 ikinci çizim, 2 birinci çizim. Kovadaki sayı: hücre * 2 + (taraf - 1)
  const taraf = new Uint8Array(n), komsu = (i: number, duzey: number) => { const x = i % e4; for (const j of [x ? i - 1 : -1, x < e4 - 1 ? i + 1 : -1, i - e4, i + e4]) if (j >= 0 && j < n && !taraf[j]) { const d = Math.min(duzey, 255, Math.floor(fark[j]!)); kova[d]!.push(j * 2 + taraf[i]! - 1); if (d > en) en = d; } };
  for (let i = 0; i < n; i++) taraf[i] = ic[i] ? 1 : bant[i] ? 0 : 2; for (let i = 0; i < n; i++) if (taraf[i]) komsu(i, 255);
  for (let d = en; d >= 0; d--) for (let k = 0; k < kova[d]!.length; k++) { const q = kova[d]![k]!, i = q >> 1; if (taraf[i]) continue; taraf[i] = (q & 1) + 1; komsu(i, d); }
  for (let i = 0; i < n; i++) sonuc[i] = +(taraf[i] === 1); return sonuc;
}
/** Aynı sahnenin ikinci çizimi. resim: birinci resim, yalnız değişen yeri ikinciden alınmış; böylece arka plan titremez. */
export interface IkinciCizim { resim: Resim; yer: { x: number; y: number; en: number; boy: number } }
/** İkinci çizimi birinciye hizalar. İki resim aynı sahne değilse nedeni döner. */
export function ikinciKur(ana: Resim, ikinci: Resim): IkinciCizim | string {
  if (Math.abs(ikinci.en / ikinci.boy / (ana.en / ana.boy) - 1) > 0.02) return 'en boy oranı birinci resimden farklı';
  const { en, boy } = ana, A = olc(ana), B = olc(boyutla(ikinci, en, boy)), { e4, b4 } = A, { yer, uyan } = hizala(A, B, noktalar(A, { x0: 0, y0: 0, x1: en, y1: boy }, null, 64), { s: 1, x: 0, y: 0 }, 10); if (uyan < SAHNE_UYAN) return 'birinci resimle üst üste oturmuyor, kadraj veya sahne başka';
  const f = hucreFarki(A, B, yer); let fark = 0; for (const x of f) fark += +(x > HUCRE_FARKI); if (fark / f.length > SAHNE_FARKI) return 'resmin çoğu değişmiş, yalnız hareket eden yer değişmeli';
  // Tek tük çizgi titremesi alınmaz: ada, en belirgin adanın yüzde beşinden küçükse birinci resimdeki gibi kalır
  const l = adalar([f], e4, b4), secili = l.filter((a) => a.l.length >= 12 && a.puan >= l[0]!.puan * 0.05); if (!secili.length) return 'birinci resimle aynı görünüyor';
  const hucre = new Uint8Array(e4 * b4); for (const a of secili) for (const i of a.l) hucre[i] = 1; const R = 26, ic = yay(hucre, e4, b4, 1), bant = yay(ic, e4, b4, R); let x0 = e4, y0 = b4, x1 = 0, y1 = 0;
  for (let y = 0; y < b4; y++) for (let x = 0; x < e4; x++) if (bant[y * e4 + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  const w = pencere(ana, B.r, yer, { x0: x0 * 4, y0: y0 * 4, x1: x1 * 4, y1: y1 * 4 })!, genis = sinirCek(ic, bant, w, e4, b4), maske = new Float32Array(w.en * w.boy), oran: [number[], number[], number[]] = [[], [], []];
  for (let y = 0, i = 0; y < w.boy; y++) for (let x = 0; x < w.en; x++, i++) maske[i] = genis[Math.min(b4 - 1, (y + w.y0) >> 2) * e4 + Math.min(e4 - 1, (x + w.x0) >> 2)]!;
  // İkinci çizimin rengi, değişmeyen yerlerden birinciye eşitlenir
  const halka = yay(genis, e4, b4, 8); for (let y = 0; y < b4; y++) for (let x = 0; x < e4; x++) { const i = y * e4 + x; if (!halka[i] || genis[i] || f[i]! > 12) continue; const X = sinir(Math.round(((x * 4 + 2) * yer.s + yer.x - 2) / 4), 0, B.e4 - 1), Y = sinir(Math.round(((y * 4 + 2) * yer.s + yer.y - 2) / 4), 0, B.b4 - 1), j = (Y * B.e4 + X) * 3; for (let k = 0; k < 3; k++) if (B.renk4[j + k]! > 24) oran[k]!.push(A.renk4[i * 3 + k]! / B.renk4[j + k]!); }
  const kaz = oran.map((o) => (o.length > 40 ? sinir(ortanca(o), 0.85, 1.18) : 1)), veri = new Uint8ClampedArray(ana.veri), m = bulanik(maske, w.en, w.boy, 1, 3);
  for (let y = 0, i = 0; y < w.boy; y++) for (let x = 0; x < w.en; x++, i++) { const g = m[i]!; if (g < 0.004) continue; const p = ((y + w.y0) * en + x + w.x0) * 4; for (let k = 0; k < 3; k++) veri[p + k] = veri[p + k]! * (1 - g) + sinir(w.B[i * 3 + k]! * kaz[k]!, 0, 255) * g; }
  const kutu = secili.reduce((k, { kutu: a }) => ({ x0: Math.min(k.x0, a.x0), y0: Math.min(k.y0, a.y0), x1: Math.max(k.x1, a.x1), y1: Math.max(k.y1, a.y1) }), secili[0]!.kutu); return { resim: { en, boy, veri }, yer: { x: kutu.x0, y: kutu.y0, en: kutu.x1 - kutu.x0, boy: kutu.y1 - kutu.y0 } };
}
export interface HazirSahne extends HazirSet { /** ikinci çizimin kendisi ve ağızları; yoksa veya uymadıysa null */ ikinci: { poz: HazirPoz; yer: IkinciCizim['yer'] } | null }
/** Sahne resmi: konuşan kişinin ağızları ve hareketin ikinci çizimi. İkinci çizim uymazsa sahne tek resimle kalır, nedeni 'ikinci' adıyla sorunlara yazılır. */
export function sahneHazirla(ana: Resim, agizlar: Cizim[], ikinci: Resim | null): HazirSahne {
  const i = ikinci && ikinciKur(ana, ikinci), kur = i && typeof i !== 'string' ? i : null, s = setHazirla(ana, kur && agizlar.length ? [...agizlar, { ad: 'ikinci', tur: 'poz', resim: kur.resim }] : agizlar, 'yok'), sorunlar = s.sorunlar.filter((x) => x.ad !== 'ikinci'); if (typeof i === 'string') sorunlar.push({ ad: 'ikinci', neden: i });
  const { x, y, en, boy } = s.pozlar[0]!.dolu, bos = (r: Resim): HazirPoz => ({ ad: 'ikinci', resim: r, dolu: { x, y, en, boy }, dx: 0, dy: 0, oran: 1, agiz: null, yamalar: [], goz: null });
  return { ...s, sorunlar, pozlar: s.pozlar.slice(0, 1), ikinci: kur && { poz: s.pozlar.find((p) => p.ad === 'ikinci') ?? bos(kur.resim), yer: kur.yer } };   // baş da kaydıysa ikinci çizimde ağız oynamaz
}
/** ikinci verildiyse (yoksa null) resim bir sahnedir, zemini silinmez; verilmediyse karakterin setidir. */
export interface SetGirdisi { kapali: Resim; cizimler: Cizim[]; ikinci?: Resim | null | undefined }
export const setKurSahne = ({ kapali, cizimler, ikinci }: SetGirdisi): HazirSahne => (ikinci === undefined ? { ...setHazirla(kapali, cizimler), ikinci: null } : sahneHazirla(kapali, cizimler, ikinci));
/** Sonuçtaki bütün resimlerin belleği; işçiden sayfaya kopyalanmadan geçer. */
export const resimleri = (s: HazirSahne): ArrayBuffer[] => [...new Set([...s.pozlar, ...(s.ikinci ? [s.ikinci.poz] : [])].flatMap((p) => [p.resim, ...p.yamalar.map((y) => y.resim), ...(p.goz ? [p.goz.resim] : [])].map((r) => r.veri.buffer as ArrayBuffer)))];

/** Yamayı pozun kopyasına koyar. drawImage'dan farkı: ağız zemine taştığında (yandan yüz) saydam yeri de değiştirir. */
export function yamaKoy(taban: Resim, yama: Yama): Resim {
  const veri = new Uint8ClampedArray(taban.veri), { resim: r, maske } = yama;
  for (let y = 0, q = 0, i = 0; y < r.boy; y++) for (let x = 0; x < r.en; x++, q += 4, i++) {
    const X = x + yama.x, Y = y + yama.y, us = r.veri[q + 3]! / 255, m = maske ? maske[i]! / 255 : us; if (!m || X < 0 || Y < 0 || X >= taban.en || Y >= taban.boy) continue;
    const p = (Y * taban.en + X) * 4, al = (veri[p + 3]! / 255) * (1 - m), t = al + us; for (let k = 0; k < 3; k++) veri[p + k] = t ? (veri[p + k]! * al + r.veri[q + k]! * us) / t : 0; veri[p + 3] = t * 255;
  }
  return { en: taban.en, boy: taban.boy, veri };
}
