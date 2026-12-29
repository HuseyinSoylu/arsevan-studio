/** Resmin düz renkli zeminini siler. Yalnız sayı dizisiyle çalışır; aynı resim hep aynı sonucu verir. */
export type Ham = { data: Uint8ClampedArray; en: number; boy: number };
const uzak = (d: ArrayLike<number>, i: number, r: readonly number[]) => Math.hypot(d[i]! - r[0]!, d[i + 1]! - r[1]!, d[i + 2]! - r[2]!);
/** Rengi zemine paydan yakın pikseller 1 olur. Renkler tam sayıdır; karelerin karşılaştırması uzaklığınkiyle aynı sonucu verir ve çok daha hızlıdır. */
function yakinlar({ data: d, en, boy }: Ham, r: readonly number[], pay: number): Uint8Array { const g = new Uint8Array(en * boy), r0 = r[0]!, r1 = r[1]!, r2 = r[2]!, k = pay * pay; for (let p = 0, i = 0; p < g.length; p++, i += 4) { const a = d[i]! - r0, b = d[i + 1]! - r1, c = d[i + 2]! - r2; if (a * a + b * b + c * c < k) g[p] = 1; } return g; }
/** Zeminden bu kadar uzak olmayan piksel zemindir. Kâğıt dokusu ve JPG lekesi bu payın içinde kalır. */
const PAY = 44;

/** Kenar boyunca en çok görülen renk; kenarın çoğu bu renkte değilse zemin düz sayılmaz. */
function zeminRengi({ data: d, en, boy }: Ham): number[] | null {
  const kenar: number[] = []; for (let x = 0; x < en; x += 2) kenar.push(x * 4, ((boy - 1) * en + x) * 4); for (let y = 0; y < boy; y += 2) kenar.push(y * en * 4, (y * en + en - 1) * 4);
  const orta = [0, 1, 2].map((k) => kenar.map((i) => d[i + k]!).sort((a, b) => a - b)[kenar.length >> 1]!); return kenar.filter((i) => uzak(d, i, orta) < PAY).length >= kenar.length * 0.8 ? orta : null;
}
/** Zemin rengindeki her pikselin en yakın çizgiye uzaklığı. */
function genislikler(acik: Uint8Array, en: number, boy: number): Float32Array {
  const g = Float32Array.from(acik, (x) => (x ? 1e9 : 0)); for (let y = 0; y < boy; y++) for (let x = 0; x < en; x++) { const q = y * en + x; if (g[q]) g[q] = Math.min(g[q]!, x ? g[q - 1]! + 1 : 1e9, y ? g[q - en]! + 1 : 1e9, x && y ? g[q - en - 1]! + 1.4 : 1e9, y && x < en - 1 ? g[q - en + 1]! + 1.4 : 1e9); }
  for (let y = boy - 1; y >= 0; y--) for (let x = en - 1; x >= 0; x--) { const q = y * en + x; if (g[q]) g[q] = Math.min(g[q]!, x < en - 1 ? g[q + 1]! + 1 : 1e9, y < boy - 1 ? g[q + en]! + 1 : 1e9, x < en - 1 && y < boy - 1 ? g[q + en + 1]! + 1.4 : 1e9, y < boy - 1 && x ? g[q + en - 1]! + 1.4 : 1e9); } return g;
}
/** Başlangıç piksellerinden, maskede değeri tutan komşulara yayılır. enCok: en çok kaç piksel uzağa gider. */
function yay(en: number, boy: number, bas: Iterable<number>, maske: Uint8Array, deger: 0 | 1, enCok = Infinity): Uint8Array {
  const n = en * boy, g = new Uint8Array(n), l = new Int32Array(n); let son = 0; for (const p of bas) if (!g[p] && maske[p] === deger) { g[p] = 1; l[son++] = p; }
  const ekle = (k: number) => { if (!g[k] && maske[k] === deger) { g[k] = 1; l[son++] = k; } };
  for (let tur = 0, i = 0; i < son && tur < enCok; tur++) for (const dur = son; i < dur; i++) { const p = l[i]!, x = p % en; if (x) ekle(p - 1); if (x < en - 1) ekle(p + 1); if (p >= en) ekle(p - en); if (p < n - en) ekle(p + en); } return g;
}
function* cerceve(en: number, boy: number) { for (let x = 0; x < en; x++) { yield x; yield (boy - 1) * en + x; } for (let y = 0; y < boy; y++) { yield y * en; yield y * en + en - 1; } }

/** Koyu saç tellerinin arasında kapalı kalan küçük zemin parçaları. Göz akı, diş ve gömlek de zemin renginde olabilir; onların çevresi koyu saç değildir veya kenardan uzaktır. */
function sacBoslugu({ data: d, en, boy }: Ham, zemin: Uint8Array, acik: Uint8Array, renk: number[]) {
  const kutu = [boy, 0]; for (let p = 0; p < zemin.length; p++) if (!zemin[p]) { const y = (p / en) | 0; kutu[0] = Math.min(kutu[0]!, y); kutu[1] = Math.max(kutu[1]!, y); }
  const uz = Math.max(en, boy) * 0.024, altSinir = kutu[0]! + (kutu[1]! - kutu[0]!) * 0.4, disa = genislikler(zemin.map((x) => (x ? 0 : 1)), en, boy);
  for (const l of adalar(en, boy, acik.map((x, p) => (x && !zemin[p] ? 1 : 0)))) {
    if (l.length < 5 || l.length > en * boy * 0.0012 || l[0]! / en > altSinir || !l.some((p) => disa[p]! < uz) || uzak([0, 1, 2].map((k) => l.map((p) => d[p * 4 + k]!).sort()[l.length >> 1]!), 0, renk) > 16) continue;
    const ada = new Set(l), cevre = yay(en, boy, l, zemin, 0, 9); let koyu = 0, n = 0; for (let j = Math.max(0, ((l[0]! / en) | 0) - 10); j < boy && n < 1e6; j++) { let var_ = false; for (let i = 0; i < en; i++) { const p = j * en + i; if (!cevre[p]) continue; var_ = true; if (ada.has(p) || acik[p]) continue; n++; if (d[p * 4]! * 0.3 + d[p * 4 + 1]! * 0.59 + d[p * 4 + 2]! * 0.11 < 115) koyu++; } if (!var_ && j > l[0]! / en) break; }
    if (n && koyu / n > 0.8) for (const p of l) zemin[p] = 1;
  }
}
/** Resmi yerinde değiştirir. Döner: zemin bulunup silindi mi. */
export function zeminSil(h: Ham): boolean {
  const { data: d, en, boy } = h; for (let i = 3; i < d.length; i += 4) if (d[i]! < 250) return false;   // resim zaten saydam
  const renk = zeminRengi(h); if (!renk) return false;
  const acik = yakinlar(h, renk, PAY), zemin = yay(en, boy, cerceve(en, boy), acik, 1);
  const canlilik = Math.max(...renk) - Math.min(...renk), canli = canlilik > 140;
  if (canlilik > 50) { const ic = yakinlar(h, renk, PAY * (canli ? 1.4 : 0.75)); for (let p = 0; p < ic.length; p++) if (zemin[p]) ic[p] = 0; for (const l of adalar(en, boy, ic)) if (l.length > en * boy * (canli ? 0.000008 : 0.0004) || (canli && l.some((p) => acik[p]))) for (const p of l) zemin[p] = 1; }   // kolla gövde arasında kapalı kalan zemin; belirgin renk karakterde bulunmaz, zeminin kendisiyse bir piksel de silinir
  else {
    // Beyaz ve soluk zeminde gömlek de aynı renktedir. Konturdaki küçük boşluktan geçilen geniş yer gömlektir, geri konur; dar uzun aralık zemindir
    const r = Math.round(Math.max(en, boy) * 0.0115), g = genislikler(acik, en, boy), genis = yay(en, boy, cerceve(en, boy), acik.map((_, p) => (g[p]! > r ? 1 : 0)), 1), dis = yay(en, boy, (function* () { for (let p = 0; p < genis.length; p++) if (genis[p]) yield p; })(), acik, 1, Math.ceil(r * 1.5) + 2);
    sacBoslugu(h, zemin, acik, renk);
    if (genis.some((x) => x)) for (const l of adalar(en, boy, zemin.map((x, p) => (x && !dis[p] ? 1 : 0)))) if (l.some((p) => g[p]! > r)) for (const p of l) zemin[p] = 0;
  }
  // Karakterden ayrı duran küçük leke ve köşe işareti zemindir
  const govdeler = [...adalar(en, boy, zemin.map((x) => (x ? 0 : 1)))], enBuyuk = Math.max(0, ...govdeler.map((l) => l.length)); for (const l of govdeler) if (l.length < enBuyuk * 0.015) for (const p of l) zemin[p] = 1;
  kes(d, zemin, renk, en, boy); if (canli) renkAyikla(d, zemin, renk, en, boy); return true;
}
/**
 * Canlı zeminin saça ve bıyığa vuran rengini çıkarır. Ten ve kumral saç da zeminle aynı tonda olabilir; bu yüzden yalnız karakterin biraz içerideki kendi renginden fazla olan pay çıkarılır.
 */
function renkAyikla(d: Uint8ClampedArray, zemin: Uint8Array, renk: number[], en: number, boy: number) {
  const oz = (renk[0]! + renk[1]! + renk[2]!) / 3, z0 = renk[0]! - oz, z1 = renk[1]! - oz, z2 = renk[2]! - oz, zb = Math.hypot(z0, z1, z2), kenar = yay(en, boy, sinir(zemin, en, boy), zemin, 0, 9);
  // Karekök hızlıdır ama son basamağı Math.hypot'tan ayrılabilir; sınıra yakın pikselde asıl hesap yapılır
  const pay = (p: number) => { const i = p * 4, o = (d[i]! + d[i + 1]! + d[i + 2]!) / 3, a = d[i]! - o, b = d[i + 1]! - o, c = d[i + 2]! - o, carpim = a * z0 + b * z1 + c * z2; let u = Math.sqrt(a * a + b * b + c * c); if (Math.abs(u - 10) < 1e-6 || Math.abs(carpim / (u * zb) - 0.88) < 1e-6) u = Math.hypot(a, b, c); return u < 10 || carpim / (u * zb) < 0.88 ? 0 : carpim / (zb * zb); };
  // Karakterin kendi payı: yakındaki iç piksellerin ortalaması, çizgiler sayılmaz. Dikey toplam da satır satır gider; sütun sütun gitmek belleği dört kat yavaş okur
  const R = 12, topla = (a: Float32Array): Float32Array => {
    const o = new Float32Array(a.length), son = new Float32Array(a.length), t = new Float64Array(en), s = new Float32Array(en + 2 * R + 1); for (let y = 0; y < boy; y++) { const b = y * en; s.set(a.subarray(b, b + en), R + 1); let t = 0; for (let k = R + 1; k < 2 * R + 1; k++) t += s[k]!; for (let k = 0; k < en; k++) { t += s[k + 2 * R + 1]!; t -= s[k]!; o[b + k] = t; } }
    for (let k = -R; k < boy; k++) { const gir = (k + R) * en, cik = (k - R - 1) * en, b = k * en; if (k + R < boy) for (let x = 0; x < en; x++) t[x] = t[x]! + o[gir + x]!; if (cik >= 0) for (let x = 0; x < en; x++) t[x] = t[x]! - o[cik + x]!; if (k >= 0) for (let x = 0; x < en; x++) son[b + x] = t[x]!; } return son;
  };
  const var_ = new Float32Array(zemin.length), payi = new Float32Array(zemin.length); for (let p = 0; p < var_.length; p++) if (!zemin[p] && !kenar[p] && d[p * 4]! + d[p * 4 + 1]! + d[p * 4 + 2]! > 200) { var_[p] = 1; payi[p] = pay(p); }
  const ic = topla(payi), sayi = topla(var_); for (let p = 0; p < ic.length; p++) ic[p] = sayi[p]! > 12 ? ic[p]! / sayi[p]! : 0;
  for (let p = 0; p < kenar.length; p++) { if (!kenar[p]) continue; const i = p * 4, s = Math.min(0.92, pay(p) - ic[p]! * Math.min(1, (d[i]! + d[i + 1]! + d[i + 2]!) / 480)); if (s < 0.08) continue; for (let k = 0; k < 3; k++) d[i + k] = (d[i + k]! - s * renk[k]!) / (1 - s); const o = (d[i]! + d[i + 1]! + d[i + 2]!) / 3, sol = ic[p]! > 0.04 ? 0 : 0.6; for (let k = 0; k < 3; k++) d[i + k] = d[i + k]! * (1 - sol) + o * sol; d[i + 3] = d[i + 3]! * (1 - s * 0.6); }
}
/** Kullanıcının dokunduğu yerde kalan zemini siler: aynı renkte ve bitişik olan bölge. Döner: silinen piksel sayısı. */
export function kalanZeminSil({ data: d, en, boy }: Ham, x: number, y: number): number {
  const b = Math.round(y) * en + Math.round(x); if (x < 0 || y < 0 || x > en - 1 || y > boy - 1 || d[b * 4 + 3]! < 40) return 0; const renk = [d[b * 4]!, d[b * 4 + 1]!, d[b * 4 + 2]!], yakin = yakinlar({ data: d, en, boy }, renk, PAY); for (let p = 0; p < yakin.length; p++) if (d[p * 4 + 3]! <= 8) yakin[p] = 0; const z = yay(en, boy, [b], yakin, 1); let n = 0; for (const v of z) n += v; kes(d, z, renk, en, boy); return n;
}
/** Zemini saydam yapar. Çizgiyle zeminin karıştığı ince kenar karışım kadar saydam olur, zeminin rengi içinden çıkarılır. */
function kes(d: Uint8ClampedArray, zemin: Uint8Array, renk: number[], en: number, boy: number) {
  // Kenarın karışmamış rengi: hemen içerideki zemine en uzak piksel
  const asil = (p: number) => { let m = 190; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = p + j * en + i; if (q >= 0 && q < zemin.length && !zemin[q]) m = Math.max(m, uzak(d, q * 4, renk)); } return m; };
  const kenar = new Map<number, number>(); let halka = [...sinir(zemin, en, boy)].filter((p) => d[p * 4 + 3]! > 8);
  for (let tur = 0; tur < 2; tur++) { const yeni: number[] = []; for (const p of halka) { const a = Math.min(1, uzak(d, p * 4, renk) / asil(p)); kenar.set(p, a); if (a < 1) for (const k of [p - 1, p + 1, p - en, p + en]) if (k >= 0 && k < zemin.length && !zemin[k] && !kenar.has(k)) yeni.push(k); } halka = [...new Set(yeni)].filter((p) => uzak(d, p * 4, renk) < 120); }
  for (const [p, a] of kenar) { const i = p * 4; if (a >= 1) continue; for (let k = 0; k < 3; k++) d[i + k] = (d[i + k]! - (1 - a) * renk[k]!) / Math.max(a, 0.05); d[i + 3] = a * d[i + 3]!; }
  for (let p = 0; p < zemin.length; p++) if (zemin[p]) d[p * 4 + 3] = 0;
}
/** Resmin videoda kötü duracağını kesin bilinen ölçülerden anlar. Döner: en önemli tek neden. */
export function resimSorunu(h: Ham): 'iki' | 'kesik' | 'kucuk' | null {
  const k = doluKutu(h); if (!k) return null; const { data: d, en, boy } = h, l = [...adalar(en, boy, Uint8Array.from({ length: en * boy }, (_, p) => (d[p * 4 + 3]! > 40 ? 1 : 0)))].map((x) => x.length).sort((a, b) => b - a); if (l.length > 1 && l[1]! > l[0]! * 0.4) return 'iki';
  if (k.y + k.boy >= boy - 1) { let n = 0; for (let x = 0; x < en; x++) if (d[((boy - 2) * en + x) * 4 + 3]! > 40) n++; if (n > k.en * 0.3) return 'kesik'; } return k.boy < 500 ? 'kucuk' : null;
}
/** Maskede 1 olan ve birbirine değen piksel kümeleri. Kümeler ortak bellekte arka arkaya durur. */
function* adalar(en: number, boy: number, maske: Uint8Array): Generator<Int32Array> {
  const n = en * boy, g = new Uint8Array(n), l = new Int32Array(n); let son = 0; const ekle = (k: number) => { if (!g[k] && maske[k]) { g[k] = 1; l[son++] = k; } };
  for (let b = 0; b < n; b++) { if (g[b] || !maske[b]) continue; const bas = son; ekle(b); for (let i = bas; i < son; i++) { const p = l[i]!, x = p % en; if (x) ekle(p - 1); if (x < en - 1) ekle(p + 1); if (p >= en) ekle(p - en); if (p < n - en) ekle(p + en); } yield l.subarray(bas, son); }
}
function* sinir(z: Uint8Array, en: number, boy: number) { for (let p = 0; p < z.length; p++) { if (z[p]) continue; const x = p % en; if ((x && z[p - 1]) || (x < en - 1 && z[p + 1]) || (p >= en && z[p - en]) || (p < en * (boy - 1) && z[p + en])) yield p; } }
/** Karakterin kutusu; resim boşsa null. Karakterden uzakta kalan küçük lekeler silinir ve kutuya girmez, yoksa karakter lekenin üstünde havada durur. Altta yalnız belirgin pikseller sayılır; resimle gelen soluk gölge ayak değildir. */
export function govdeBul(h: Ham): { kutu: { x: number; y: number; en: number; boy: number }; /** silinen leke var mı */ silindi: boolean } | null {
  const { data: d, en, boy } = h, ada = [...adalar(en, boy, Uint8Array.from({ length: en * boy }, (_, p) => (d[p * 4 + 3]! > 40 ? 1 : 0)))].map((l) => { let a = en, b = boy, e = -1, f = -1; for (const p of l) { const x = p % en, y = (p / en) | 0; if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; if (y > f) f = y; } return { l, a, b, e, f }; }).sort((x, y) => y.l.length - x.l.length), [ana, ...oteki] = ada; if (!ana) return null;
  const k = { a: ana.a, b: ana.b, e: ana.e, f: ana.f }, uzakta = (x: typeof ana, pay: number) => Math.max(k.a - x.e, x.a - k.e, k.b - x.f, x.b - k.f) > pay * (ana.f - ana.b), kucuk = (x: typeof ana) => x.l.length < ana.l.length * 0.015;
  for (const x of oteki) if (!kucuk(x) && !uzakta(x, 0.12)) { k.a = Math.min(k.a, x.a); k.b = Math.min(k.b, x.b); k.e = Math.max(k.e, x.e); k.f = Math.max(k.f, x.f); }
  const leke = oteki.filter((x) => kucuk(x) && uzakta(x, 0.04)); for (const { l } of leke) for (const p of l) d[p * 4 + 3] = 0;
  const dolu = (y: number) => { let n = 0; for (let x = k.a; x <= k.e; x++) if (d[(y * en + x) * 4 + 3]! > 128) n++; return n >= Math.max(2, 0.01 * (k.e - k.a)); }; let alt = k.f; while (alt > k.f - 0.1 * (k.f - k.b) && !dolu(alt)) alt--; if (!dolu(alt)) alt = k.f; return { kutu: { x: k.a, y: k.b, en: k.e - k.a + 1, boy: alt - k.b + 1 }, silindi: leke.length > 0 };
}
/** Saydam olmayan bölgenin kutusu; resim boşsa null. */
export function doluKutu({ data: d, en, boy }: Ham): { x: number; y: number; en: number; boy: number } | null {
  let x0 = en, y0 = boy, x1 = -1, y1 = -1; for (let y = 0; y < boy; y++) for (let x = 0; x < en; x++) if (d[(y * en + x) * 4 + 3]! > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return x1 < 0 ? null : { x: x0, y: y0, en: x1 - x0 + 1, boy: y1 - y0 + 1 };
}
