/** Sözden ağız planı: kelime zamanı ve ses gücünden kare başına bir ağız şekli. Saf hesaptır, aynı girdi hep aynı planı verir. */

export interface Kelime { soz: string; bas: number; son: number }
/** Planın sayıları: SEKILLER[plan[kare]] çizimin adıdır. */
export const SEKILLER = ['kapali', 'a', 'e', 'o', 'f', 'az'] as const;
const KAPALI = 0, A = 1, E = 2, O = 3, F = 4, AZ = 5;

const ADIM = 5;            // harf yerleştirmenin adımı (ms)
const EN_KISA = 4;         // bir harf en az 20 ms sürer
const EN_UZUN = 50;        // bir harf en çok 250 ms sürer
const SESSIZ = 0.04;       // kaydın gür yerinin %4'ünden kısık ses sessizdir
const GUR = 0.1;           // tepenin %10'undan (-20 dB) gür ses konuşma düzeyindedir
const BOSLUK = 150;        // cümle parçaları bu kadar ms aradan bölünür
const UNLU = new Set('aeıioöuü'), PATLAR = new Set('ptkçbdgcq'), HISIR = new Set('sşzfjhx');

function sekil(h: string): number { return h === 'a' ? A : 'eiı'.includes(h) ? E : 'oöuüw'.includes(h) ? O : 'mbp'.includes(h) ? KAPALI : 'fv'.includes(h) ? F : AZ; }
function sure(h: string): number { return UNLU.has(h) ? 95 : HISIR.has(h) ? 85 : PATLAR.has(h) ? 60 : 50; }

const BIR = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], ON = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
function sayiOku(n: number): string {
  if (n >= 1e6) return `${sayiOku(Math.floor(n / 1e6))}milyon${sayiOku(n % 1e6)}`;
  if (n >= 1000) return `${n < 2000 ? '' : sayiOku(Math.floor(n / 1000))}bin${sayiOku(n % 1000)}`;
  if (n >= 100) return `${n < 200 ? '' : BIR[Math.floor(n / 100)]!}yüz${sayiOku(n % 100)}`;
  return ON[Math.floor(n / 10)]! + BIR[n % 10]!;
}
const DUZ: Record<string, string> = { â: 'a', à: 'a', á: 'a', ä: 'e', î: 'i', í: 'i', û: 'ü', ú: 'u', é: 'e', è: 'e', ê: 'e', ô: 'o', ó: 'o', ñ: 'n' };
/** Kelimenin ağızda okunan harfleri. Rakam okunuşuna çevrilir: "15" → onbeş. */
export function harfler(soz: string): string[] {
  const d = soz.replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase().replace(/%/g, 'yüzde').replace(/(\d)[.](?=\d{3})/g, '$1').replace(/\d+/g, (s) => (s.length > 9 ? '' : Number(s) === 0 ? 'sıfır' : sayiOku(Number(s))));
  return [...d].map((h) => DUZ[h] ?? h).filter((h) => /[a-zçğıöşü]/.test(h));
}

interface Harf { h: string; bas: number; son: number }

/** Bir cümle parçasının harflerini ses gücüne yerleştirir: ünlü gür yere, patlayan harf çukura oturur, kelime başı verilen zamandan uzaklaşmaz. */
function yerlestir(parca: Kelime[], db: Float32Array): Harf[] {
  const l: { h: string; k: Kelime; ilk: boolean }[] = [];
  for (const k of parca) harfler(k.soz).forEach((h, i) => l.push({ h, k, ilk: i === 0 }));
  let b0 = Math.max(0, Math.floor((parca[0]!.bas - 40) / ADIM)), s0 = Math.min(db.length, Math.ceil((parca.at(-1)!.son + 60) / ADIM));
  while (b0 < s0 - 1 && db[b0]! < -30) b0++;
  while (s0 > b0 + 1 && db[s0 - 1]! < -30) s0--;
  const N = Math.max(0, s0 - b0), en = N + 1, D = new Float64Array((l.length + 1) * en).fill(-1e9), G = new Int32Array((l.length + 1) * en), top = new Float64Array(en);
  D[0] = 0;
  for (let i = 0; i < l.length; i++) {
    const { h, k, ilk } = l[i]!, unlu = UNLU.has(h), patlar = PATLAR.has(h), hisir = HISIR.has(h), orta = sure(h);
    for (let j = 0; j < N; j++) {
      const v = db[b0 + j]!;
      top[j + 1] = top[j]! + (unlu ? -Math.min(30, Math.max(0, -5 - v)) / 5 : patlar ? -Math.min(30, Math.max(0, v + 14)) / 6 : hisir ? -Math.min(20, Math.max(0, v + 5)) / 6 : -Math.abs(v + 8) / 9);
    }
    // Arama kelimenin çevresinde kalır, uzun cümlede de hızlıdır
    const w0 = Math.max(EN_KISA, Math.floor((k.bas - 150) / ADIM) - b0), w1 = Math.min(N, Math.ceil((k.son + 150) / ADIM) - b0);
    for (let son = w0; son <= w1; son++) {
      let iyi = -1e9, yer = 0;
      for (let d = EN_KISA; d <= EN_UZUN && d <= son; d++) {
        const bas = son - d, onceki = D[i * en + bas]!; if (onceki < -1e8) continue;
        const u = Math.log((d * ADIM) / orta), kay = ilk ? ((bas + b0) * ADIM - k.bas) / 30 : 0, p = onceki + top[son]! - top[bas]! - 6 * u * u - 1.5 * kay * kay;
        if (p > iyi) { iyi = p; yer = bas; }
      }
      D[(i + 1) * en + son] = iyi; G[(i + 1) * en + son] = yer;
    }
  }
  if (D[l.length * en + N]! > -1e8) {
    const c: Harf[] = []; let son = N;
    for (let i = l.length; i > 0; i--) { const bas = G[i * en + son]!; c.push({ h: l[i - 1]!.h, bas: (bas + b0) * ADIM, son: (son + b0) * ADIM }); son = bas; }
    return c.reverse();
  }
  // Söz sığmıyorsa (çok hızlı konuşma veya bozuk zaman) kelimenin süresi harflere ağırlıkla bölünür
  return parca.flatMap((k) => { const hs = harfler(k.soz), t = hs.reduce((a, h) => a + sure(h), 0); let x = k.bas; return hs.map((h) => { const bas = x; x += ((k.son - k.bas) * sure(h)) / t; return { h, bas, son: x }; }); });
}

/** Ardışık aynı şekiller: [ilk kare, son kare + 1] */
function kosular(p: Uint8Array): [number, number][] { const r: [number, number][] = []; for (let i = 0, b = 0; i < p.length; i++) if (i + 1 === p.length || p[i + 1] !== p[i]) { r.push([b, i + 1]); b = i + 1; } return r; }

/** Bir şekil en az 2 kare kalır. Yalnız m, b, p kapanışı ve sessizlik tek kare olabilir. */
function tekleriTopla(p: Uint8Array, kilit: Uint8Array): void {
  const uzun = (i: number, yon: number) => { let n = 0; for (let j = i; j >= 0 && j < p.length && p[j] === p[i]; j += yon) n++; return n; };
  for (let tur = 0; tur < 4; tur++) {
    let degisti = false;
    for (const [b, s] of kosular(p)) {
      if (s - b !== 1 || kilit[b] === 2 || (b > 0 && p[b - 1] === p[b]) || (s < p.length && p[s] === p[b])) continue;
      const x = p[b]!, alinir = (i: number, yon: number) => i >= 0 && i < p.length && !kilit[i] && uzun(i, yon) >= (p[i] === AZ && x !== AZ ? 1 : 3);
      if (x !== AZ && alinir(s, 1)) p[s] = x;
      else if (x !== AZ && alinir(b - 1, -1)) p[b - 1] = x;
      else if (!kilit[b]) { const ar = p[s], on = p[b - 1]; p[b] = ar !== undefined && ar !== KAPALI ? ar : on ?? ar ?? KAPALI; }
      else continue;
      degisti = true;
    }
    if (!degisti) return;
  }
}

/** Kelime yokken: hece tepesinde a, aralarda az, sessizde kapalı. */
function gucPlani(v: Float32Array, kilit: Uint8Array, fps: number): Uint8Array {
  const n = v.length, p = new Uint8Array(n), y = Math.max(2, Math.round(fps * 0.16));
  for (let i = 0; i < n; i++) {
    if (kilit[i]) continue;
    let t = 0, k = 0; for (let j = Math.max(0, i - y); j <= Math.min(n - 1, i + y); j++) if (!kilit[j]) { t += v[j]!; k++; }
    const orta = t / k; p[i] = v[i]! > 0.3 && v[i]! >= orta ? A : v[i]! < orta * 0.35 ? KAPALI : AZ;
  }
  return p;
}

/** Kare başına ağız şekli (SEKILLER sırası): 0 kapalı, 1 a, 2 e, 3 o, 4 f, 5 az. Uzunluk round(sureMs / 1000 * fps).
 *  kelimeler ve sureMs temiz sesin ms'idir. guc: o andaki ses gücü, 0 ve üstü herhangi bir ölçek (RMS veya acikOku); kaydın kendi tepesine göre okunur. */
export function agizPlani(kelimeler: Kelime[], guc: (ms: number) => number, sureMs: number, fps: number): Uint8Array {
  // 48 ve 60 karede plan yarı hızda çıkar, her şekil iki kez yazılır: 2 karelik ağız 33 ms'lik titreme olmaz
  const kat = Math.max(1, Math.round(fps / 27)), hiz = fps / kat, n = Math.max(0, Math.ceil((sureMs / 1000) * hiz)), kare = 1000 / hiz;
  const olc = new Float32Array(Math.max(1, Math.ceil(sureMs / ADIM)));
  for (let i = 0; i < olc.length; i++) { const x = guc((i + 0.5) * ADIM); olc[i] = Number.isFinite(x) && x > 0 ? x : 0; }
  const tepe = Float32Array.from(olc).sort()[Math.floor(olc.length * 0.96)]!, plan = new Uint8Array(n), kilit = new Uint8Array(n), v = new Float32Array(n);   // kilit: 1 m/b/p kapanışı, 2 sessiz
  if (tepe > 0) {
    const db = olc.map((x) => 20 * Math.log10(x / tepe + 1e-5));
    for (let i = 0; i < n; i++) { for (let j = Math.floor((i * kare) / ADIM); j < Math.min(olc.length, ((i + 1) * kare) / ADIM); j++) v[i] = Math.max(v[i]!, olc[j]! / tepe); if (v[i]! < SESSIZ) kilit[i] = 2; }
    const l = kelimeler.filter((k) => k.son > k.bas && k.bas < sureMs && harfler(k.soz).length).sort((a, b) => a.bas - b.bas);
    if (!l.length) { plan.set(gucPlani(v, kilit, hiz)); tekleriTopla(plan, kilit); } else {
      const parcalar: Kelime[][] = []; for (const k of l) { const p = parcalar.at(-1); if (p && k.bas - p.at(-1)!.son <= BOSLUK) p.push(k); else parcalar.push([k]); }
      const hs = parcalar.flatMap((p) => yerlestir(p, db));
      // Karede en çok yer tutan harfin şekli
      const pay = new Float64Array(n * 6);
      for (const { h, bas, son } of hs) for (let i = Math.max(0, Math.floor(bas / kare)); i < n && i * kare < son; i++) pay[i * 6 + sekil(h)]! += Math.max(0, Math.min((i + 1) * kare, son) - Math.max(i * kare, bas)) * (UNLU.has(h) ? 1.25 : 1);
      for (let i = 0; i < n; i++) { if (kilit[i]) continue; let iyi = 0; for (let s = 0; s < 6; s++) if (pay[i * 6 + s]! > iyi) { iyi = pay[i * 6 + s]!; plan[i] = s; } }
      for (const { h, bas, son } of hs) if (sekil(h) === KAPALI) { const i = Math.min(n - 1, Math.floor((bas + son) / 2 / kare)); plan[i] = KAPALI; kilit[i] ||= 1; }
      tekleriTopla(plan, kilit);
      // İki ünlü arasındaki ünsüz: iki yana 2'şer kare kalıyorsa ağız 2 kare "az" olur, uzun "e" dizisinde takılı kalmaz
      for (const { h, bas, son } of hs) {
        if (sekil(h) !== AZ || 'ğyh'.includes(h) || son - bas < 30) continue;
        const i = Math.round((bas + son) / 2 / kare) - 1; if (i < 2 || i + 4 > n || kilit[i] || kilit[i + 1]) continue;
        const cevre = plan.subarray(i - 1, i + 3); if (cevre.includes(AZ) || cevre.includes(KAPALI) || plan[i - 2] !== plan[i - 1] || plan[i + 2] !== plan[i + 3]) continue;
        plan[i] = plan[i + 1] = AZ;
      }
    }
  }
  // Ses konuşma düzeyindeyken ağız art arda en çok iki kare kapalı kalır; b, p, m için iki kare yeter
  for (let i = 0, k = 0; i < n; i++) { k = plan[i] === KAPALI && v[i]! >= GUR ? k + 1 : 0; if (k > 2) { plan[i] = AZ; if (i + 1 < n && plan[i + 1] === KAPALI) plan[++i] = AZ; k = 0; } }
  const cikti = new Uint8Array(Math.max(0, Math.round((sureMs / 1000) * fps))); for (let i = 0; i < cikti.length; i++) cikti[i] = plan[Math.min(n - 1, Math.floor(i / kat))] ?? KAPALI;
  return cikti;
}
