/** Konuşan ağzın yüz kağıdından alınması ve ağzın gerçekten açıldığının denetimi. Diziler RGBA pikselleridir. */
type Piksel = Uint8ClampedArray;
/** Doluluk hesaba katılmış renk farkı, 0-1020. */
const fark = (a: Piksel, b: Piksel, i: number, j = i): number => { const p = a[i + 3]! / 255, q = b[j + 3]! / 255; return Math.abs(a[i]! * p - b[j]! * q) + Math.abs(a[i + 1]! * p - b[j + 1]! * q) + Math.abs(a[i + 2]! * p - b[j + 2]! * q) + Math.abs(a[i + 3]! - b[j + 3]!); };
/** Değişmiş sayılan renk farkı, değişen yerin çevresine eklenen pay ve kenarın yumuşadığı genişlik (piksel). */
const DEGISTI = 60, PAY = 5, YUMUSAK = 3;
/** Kare pencerenin en büyüğü veya ortalaması, önce satırda sonra sütunda. */
function pencere(m: Float32Array, en: number, r: number, topla: boolean): Float32Array {
  const boy = m.length / en, gec = (a: Float32Array, adim: number, n: number, bas: (k: number) => number, say: number) => { const o = new Float32Array(a.length); for (let k = 0; k < say; k++) { const s = bas(k); let t = 0; for (let i = -r; i < n; i++) { if (i + r < n) t += a[s + (i + r) * adim]!; if (i - r - 1 >= 0) t -= a[s + (i - r - 1) * adim]!; if (i >= 0) o[s + i * adim] = topla ? t / (2 * r + 1) : +(t > 0.5); } } return o; };
  return gec(gec(m, 1, en, (k) => k * en, boy), en, boy, (k) => k, en);
}
/** Kağıttaki iki yüzün değişen yeri, 0-1 arası ve kenarı yumuşak. Aynı kağıtta aynı baş çizili olduğu için ağız, çene ve sakaldan başka yer çıkmaz. ust: bakılan ilk satır. pay: çevresine eklenen genişlik. */
export function degisenYer(a: Piksel, b: Piksel, en: number, ust = 0, pay = PAY): Float32Array {
  const n = a.length / 4, f = new Float32Array(n), t = new Float32Array(n); for (let p = Math.max(0, Math.round(ust)) * en; p < n; p++) f[p] = +(fark(a, b, p * 4) > DEGISTI);
  // Tek kalan pikseller çizim gürültüsüdür
  for (let p = en + 1; p < n - en - 1; p++) { if (!f[p]) continue; let k = 0; for (const s of [-en, 0, en]) k += f[p + s - 1]! + f[p + s]! + f[p + s + 1]!; t[p] = +(k >= 5); }
  return pencere(pencere(t, en, pay, false), en, YUMUSAK, true);
}
/** Ağız çizimlerinin birbirinden ayrıldığı ilk satır. Göz hepsinde açık çizildiği için bu satırın üstünde kalır. */
export function agizUstu(l: readonly Piksel[], en: number): number { let ust = l[0]!.length / 4 / en; for (const x of l.slice(1)) { const p = degisenYer(l[0]!, x, en, 0, 0).findIndex((w) => w > 0.5); if (p >= 0) ust = Math.min(ust, Math.floor(p / en)); } return Math.max(0, ust - 2 * PAY); }
/** Sakin yüz, yalnız değişen yerde kağıttaki yüze döner. Başın gerisi konuşurken bir piksel bile oynamaz. */
export function agziKoy(sakin: Piksel, kagit: Piksel, yer: Float32Array): Piksel {
  const o = new Uint8ClampedArray(sakin); for (let p = 0; p < yer.length; p++) { const w = yer[p]!; if (!w) continue; const i = p * 4, a = (sakin[i + 3]! / 255) * (1 - w), b = (kagit[i + 3]! / 255) * w, t = a + b; for (let k = 0; k < 3; k++) o[i + k] = t ? (sakin[i + k]! * a + kagit[i + k]! * b) / t : 0; o[i + 3] = t * 255; } return o;
}
/** Kapalı ağızdan açıkça ayrılan nokta, görünür ağzın en az nokta sayısı ve o noktaların sonuçta bulunması gereken payı. */
const BELIRGIN = 120, GORUNUR = 60, BULUNAN = 0.85;
/** Karakterin ağzı bu sesle gerçekten açılıyor mu: kağıttaki açık ağız ekrandaki yüzde de aynı yerde duruyor mu? Yalnız dolgun yerler sayılır; birkaç piksel kaymış çizgi ağız değildir. kagitYeri: ekrandaki pikselin kağıttaki yeri, dışındaysa eksi. */
export function agizAcildi(sakin: Piksel, sonuc: Piksel, kagit: Piksel, en: number, kagitYeri: (p: number) => number): { n: number; pay: number; acik: boolean } {
  const m = new Float32Array(sakin.length / 4), dolu = 5; for (let p = 0; p < m.length; p++) { const i = p * 4, j = kagitYeri(p) * 4; m[p] = +(j >= 0 && sakin[i + 3]! > 200 && sonuc[i + 3]! > 200 && kagit[j + 3]! > 200 && fark(sakin, kagit, i, j) > BELIRGIN); }
  const ic = pencere(m, en, dolu >> 1, true); let n = 0, k = 0; for (let p = 0; p < m.length; p++) { if (ic[p]! < 0.99) continue; n++; if (fark(sonuc, kagit, p * 4, kagitYeri(p) * 4) < BELIRGIN) k++; }
  const pay = n ? k / n : 0; return { n, pay, acik: n >= GORUNUR && pay >= BULUNAN };
}
