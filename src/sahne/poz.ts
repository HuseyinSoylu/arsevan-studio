/** Ses zarfını ve hareket seçimini motorun okuduğu Pose değerlerine çevirir. Yalnız zamana bağlıdır. */
import type { Proje, Sahne } from '../ortak.ts';
import type { Pose } from '../rig/paket/index.ts';
import { acikOku, type Zarf } from '../ses/zarf.ts';
import { type Beden, type Bolum, bolumluPlan, darbe, DESTEK, DUSUN, gecis, JESTLER, kalkik, kolOku, type Plan, planKur, SELAM } from './jest.ts';
import type { Govde } from './omurga.ts';
import { kis, rasgele } from './zaman.ts';

/** vur: vurguda elin, baş ve gövdenin payı. Coşkuluda bile bir vuruş birkaç derecedir. */
const GUC: Record<Proje['mizac'], { vur: number; bas: number; agiz: number }> = { sakin: { vur: 0.55, bas: 0.6, agiz: 0.92 }, dogal: { vur: 1, bas: 1, agiz: 0.97 }, coskulu: { vur: 1.45, bas: 1.4, agiz: 1.03 } };
/** Her hareketin kol duruşları: [armR, elbowR, armL, elbowL]. Karakterin kareye sığması bunlara göre hesaplanır. */
export const UC: Record<Exclude<Sahne['hareket'], 'bekle'>, readonly (readonly [number, number, number, number])[]> = { anlat: Object.values(JESTLER).map((d) => [d.kol + 2, d.dirsek, d.kol + 2, d.dirsek] as const), selam: [[SELAM.kol, SELAM.dirsek - 16, 8, 6], [SELAM.kol, SELAM.dirsek, 8, 6]], dusun: [[DUSUN.kol, DUSUN.dirsek, DESTEK.kol, DESTEK.dirsek]] };

const planlar = new WeakMap<Zarf, Map<string, Plan>>();
/** Aynı ses, hareket ve mizaç için plan bir kez kurulur. */
export function planOku(z: Zarf, hareket: Sahne['hareket'], mizac: Proje['mizac'], beden?: Beden): Plan { const ad = hareket + mizac + JSON.stringify(beden); let m = planlar.get(z); if (!m) planlar.set(z, (m = new Map())); let p = m.get(ad); if (!p) m.set(ad, (p = planKur(z, hareket, mizac, beden))); return p; }
const bolumluPlanlar = new WeakMap<readonly Bolum[], Map<string, Plan>>();
/** Kurgulu sahnenin planı; bölüm listesi başına bir kez kurulur. */
export function bolumPlani(z: Zarf, l: readonly Bolum[], mizac: Proje['mizac'], beden?: Beden): Plan { const ad = mizac + JSON.stringify(beden); let m = bolumluPlanlar.get(l); if (!m) bolumluPlanlar.set(l, (m = new Map())); let p = m.get(ad); if (!p) m.set(ad, (p = bolumluPlan(z, l, mizac, beden))); return p; }

/** Birbirinden bağımsız iki yavaş dalganın toplamı: nefesten başka hiçbir şey olmazken de beden tam durmaz. */
const suzul = (n: number, i: number) => 0.6 * Math.sin(n * 0.71 + i * 2.1) + 0.4 * Math.sin(n * 1.13 + i * 4.7);

/** ms: sahnenin sesi içindeki zaman, ses başlamadan eksidir. saatMs: motora giden ve hep artı olan zaman. beden: karakterin kollarına göre ayarı. */
export function pozKur(ms: number, saatMs: number, _sureMs: number, z: Zarf, hareket: Sahne['hareket'], mizac: Proje['mizac'], beden?: Beden, bolumler?: readonly Bolum[]): Pose & { govde: Govde } {
  const g = GUC[mizac], n = saatMs / 1000, p = bolumler ? bolumPlani(z, bolumler, mizac, beden) : planOku(z, hareket, mizac, beden), R = kolOku(p.kol.R, ms), L = kolOku(p.kol.L, ms);
  // Ağız: iki komşu ölçümle ortalanır. Pencere iki yana eşit olduğu için sese göre gecikmez
  const mouth = kis((acikOku(z, ms - 24) + 2 * acikOku(z, ms) + acikOku(z, ms + 24)) * 0.25 * g.agiz);
  const govde: Govde = { egim: 0.35 * suzul(n * 0.8, 1), yuk: 5 * (nefes(saatMs) - 1) / 0.007, bas: 0.5 * suzul(n, 2), basY: 0 }; let kas = 0, vurus = 0, vurusEl = 0;
  p.vurgular.forEach((v, i) => { const t = ms - v.ms + 60; if (t <= -100 || t > 900) return; const b = v.guc * (0.7 + 0.5 * rasgele(i * 7 + 3)); vurus += b * darbe(t); vurusEl += b * darbe(t - 70, 150, 420); kas = Math.max(kas, b * darbe(t, 160, 560)); if (rasgele(i * 5 + 1) < 0.62) govde.basY += 4.2 * g.bas * b * darbe(t, 140, 420); });
  // Öbek: söze girerken göğüs dolar ve baş hafifçe yeni yerine gider; öbek bitince beden gevşer
  let bas = 0, egim = 0; p.obekler.forEach((o, i) => { const once = o.bas - (p.obekler[i - 1]?.son ?? -900), sonra = (p.obekler[i + 1]?.bas ?? 1e9) - o.son, r = rasgele(i * 13 + Math.round(o.bas / 10)), yon = i % 3 === 1 ? -1 : 1, t = gecis((ms - o.bas + 180) / 700); bas += (yon * (1.2 + 1.9 * r) * g.bas - bas) * t; egim += (yon * (0.25 + 0.6 * r) * g.bas - egim) * t; if (sonra > 700) { const k = gecis((ms - o.son - 100) / 900); bas -= bas * k; egim -= egim * k; } govde.yuk += 6.5 * Math.min(1, once / 700) * gecis((ms - o.bas + 420) / 420) * (1 - gecis((ms - o.bas - 60) / 620)); if (sonra > 450) { const k = Math.min(1, sonra / 900); govde.yuk -= 4 * k * gecis((ms - o.son - 40) / 460) * (1 - gecis((ms - o.son - 700) / 700)); govde.basY += 2.4 * k * gecis((ms - o.son - 40) / 460) * (1 - gecis((ms - o.son - 700) / 700)); } });
  const kr = kalkik(R), kl = kalkik(L), agir = Math.min(1, kr + kl); govde.bas += bas; govde.egim += egim + 0.7 * (kr - kl) + 0.45 * vurus * g.vur * agir; govde.yuk += 2.5 * agir - 2.5 * vurus * g.vur * agir;
  const dusunur = p.jestler.reduce((w, j) => (j.ad === 'dusun' ? Math.max(w, gecis((ms - j.bas - 150) / 800) * (1 - gecis((ms - j.son + 1000) / 800))) : w), 0);
  // Tutulan el donmaz: çok yavaş süzülür ve vurguda birkaç derece iner. Bilek dirseğin arkasından gelir
  const kolu = (d: typeof R, k: number, i: number) => { const dusun = dusunur > 0 ? 1 - 0.75 * dusunur : 1; return [d.kol + 0.7 * suzul(n, i), d.dirsek + k * dusun * (2.4 * suzul(n * 1.3, i + 3) + 9 * g.vur * vurus), d.el + k * dusun * (3 * suzul(n * 1.7, i + 5) - 13 * g.vur * vurusEl)] as const; };
  let [armR, elbowR, handR] = kolu(R, kr, 0), [armL, elbowL, handL] = kolu(L, kl, 4);
  for (const s of p.salla) { if (ms < s.bas || ms > s.son + 60) continue; const w = gecis((ms - s.bas) / 260) * (1 - gecis((ms - s.son + 260) / 320)), a = ((ms - s.bas) / 520) * 2 * Math.PI, d = w * 8 * Math.sin(a), e = w * 13 * Math.sin(a - 0.8); if (s.yan === 'R') { elbowR += d; handR += e; } else { elbowL += d; handL += e; } govde.bas += 1.6 * w * (s.yan === 'R' ? 1 : -1); }
  if (dusunur > 0) { const w = dusunur; govde.bas = govde.bas * (1 - 0.6 * w) - 2.4 * w; kas = Math.max(kas, 0.5 * w); }
  return { timeMs: saatMs, mouth, browL: kis(kas), browR: kis(kas * (bolumler ? 0.9 - 0.6 * dusunur : hareket === 'dusun' ? 0.3 : 0.9)), armL, armR, elbowL, elbowR, handL, handR, upperL: L.kisa, upperR: R.kisa, foreL: L.on, foreR: R.on, govde };
}

/** Göz kırpma: yaklaşık 3,4 saniyede bir, 130 ms sürer. Aynı ana hep aynı cevabı verir. */
export function gozKapali(ms: number): boolean { const n = Math.floor(ms / 3400), bas = n * 3400 + 500 + rasgele(n * 11 + 5) * 2600; return ms >= bas && ms < bas + 130; }
/** Nefes: göğsün boyuna ölçeği. */
export const nefes = (ms: number): number => 1 + 0.007 * Math.sin(ms / 620);
