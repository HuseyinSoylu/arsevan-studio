/** Kelime zamanı ve ses gücünden kuklanın konuşması: ağız, güç, vurgulu anlar ve konuşulan aralıklar. Saf hesaptır, aynı girdi hep aynı sonucu verir. */
import { agizPlani, harfler, type Kelime, SEKILLER } from '../cekim/agiz.ts';
import type { KuklaSesi } from './tur.ts';

const FPS = 30, ADIM = 20;
/** Bu kadar ms susulursa konuşma bölünür. */
const ARA = 220;
/** İki vurgu arasındaki en kısa süre. */
const VURGU_ARASI = 620;

/** guc: o andaki ses gücü, 0 ve üstü herhangi bir ölçek; kaydın kendi tepesine göre okunur. */
export function kuklaSesi(sozler: readonly Kelime[], guc: (ms: number) => number, sureMs: number): KuklaSesi {
  const l = sozler.filter((s) => s.son > s.bas).sort((a, b) => a.bas - b.bas), agiz = agizPlani(l, guc, sureMs, FPS), n = Math.max(1, Math.ceil(sureMs / ADIM));
  const ham = Float32Array.from({ length: n }, (_, i) => { const x = guc((i + 0.5) * ADIM); return Number.isFinite(x) && x > 0 ? x : 0; }), tepe = Float32Array.from(ham).sort()[Math.floor(n * 0.95)]! || 1;
  // Beden sesin her titremesini izlemez: güç iki yandan 100 ms yumuşatılır
  const yumusak = ham.map((_, i) => { let t = 0, p = 0; for (let j = -5; j <= 5; j++) { const x = ham[i + j]; if (x === undefined) continue; const w = 6 - Math.abs(j); t += x * w; p += w; } return Math.min(1, t / p / tepe); });
  const oku = (ms: number): number => { const u = Math.max(0, Math.min(n - 1, ms / ADIM - 0.5)), i = Math.floor(u); return yumusak[i]! + ((yumusak[i + 1] ?? yumusak[i]!) - yumusak[i]!) * (u - i); };
  const parcalar: [number, number][] = [], kume: Kelime[][] = []; for (const s of l) { const p = parcalar.at(-1); if (p && s.bas - p[1] <= ARA) { p[1] = Math.max(p[1], s.son); kume.at(-1)!.push(s); } else { parcalar.push([s.bas, s.son]); kume.push([s]); } }
  // Her parçanın en gür ve en uzun sözü vurguludur; uzun parçada yenileri araya sığdıkça eklenir
  const vurgular: number[] = []; for (const p of kume) for (const { an } of p.map((s) => { let an = s.bas, en = -1; for (let t = s.bas; t < s.son; t += ADIM) if (oku(t) > en) { en = oku(t); an = t; } return { an, puan: en * (1 + Math.min(8, harfler(s.soz).length) * 0.06) }; }).sort((a, b) => b.puan - a.puan)) if (vurgular.every((v) => Math.abs(v - an) >= VURGU_ARASI)) vurgular.push(an);
  return { sekil: (ms) => SEKILLER[agiz[Math.floor((ms * FPS) / 1000 + 1e-6)] ?? 0]!, guc: oku, vurgular: vurgular.sort((a, b) => a - b), parcalar };
}
