/** Cümlede giren görsel: karakterin yanında raptiyeli kâğıt veya bütün ekran. */
import { raptiye } from '../cizim/paket/esya.ts';
import { dortgen, sekil } from '../cizim/murekkep.ts';
import { BOY, EN } from '../ortak.ts';
import { kis } from '../sahne/zaman.ts';
import type { Kutu } from './altyazi.ts';

const PAY = 16, KUTU = { en: 430, boy: 390, y: 322 } as const;
const olcu = (r: CanvasImageSource) => { const { width: w, height: h } = r as HTMLCanvasElement; return { w, h }; };
/** Resim, oranı bozulmadan kutuya sığar. */
const sigdir = (r: CanvasImageSource, en: number, boy: number) => { const { w, h } = olcu(r), z = Math.min(en / w, boy / h); return { en: w * z, boy: h * z }; };
export function yanKutusu(r: CanvasImageSource, yon: -1 | 1): Kutu { const { en, boy } = sigdir(r, KUTU.en, KUTU.boy), x = EN / 2 + yon * Math.min(120, EN / 2 - en / 2 - PAY - 34); return [x - en / 2 - PAY, KUTU.y - boy / 2 - PAY, en + 2 * PAY, boy + 2 * PAY]; }
/** Kâğıt duvara vurulur, raptiyenin çevresinde kısa süre sallanır. ms: cümle başladığından beri. */
export function yanCiz(c: CanvasRenderingContext2D, r: CanvasImageSource, yon: -1 | 1, ms: number) {
  const [x, y, en, boy] = yanKutusu(r, yon), t = kis(ms / 170), g = 1 - (1 - t) ** 3, b = 1.35 - 0.35 * g, son = Math.max(0, ms - 170), aci = (yon * 2.2 + 5 * Math.exp(-son / 330) * Math.cos(son / 105) * g) * (Math.PI / 180), s = sekil(dortgen(-en / 2, 0, en, boy), 5, 5); if (ms < 0) return;
  c.save(); c.globalAlpha = g; c.translate(x + en / 2, y); c.rotate(aci); c.scale(b, b); c.save(); c.shadowColor = 'rgba(30,31,38,.38)'; c.shadowBlur = 22; c.shadowOffsetY = 12; c.fillStyle = '#1e1f26'; c.fill(new Path2D(s.dis)); c.restore(); c.fillStyle = '#fff3e0'; c.fill(new Path2D(s.ic)); c.imageSmoothingQuality = 'high'; c.drawImage(r, -en / 2 + PAY, PAY, en - 2 * PAY, boy - 2 * PAY); c.lineWidth = 2.5; c.strokeStyle = '#1e1f26'; c.strokeRect(-en / 2 + PAY, PAY, en - 2 * PAY, boy - 2 * PAY); raptiye(c, 0, 9, 1.5); c.restore();
}
/** Dikey resim ekranı kaplar; yatay resim kesilmesin diye kâğıdın üst yarısına oturur. */
export function tamKutusu(r: CanvasImageSource): Kutu { const { w, h } = olcu(r), z = Math.max(EN / w, BOY / h), gorunen = (EN * BOY) / (w * z * h * z); if (gorunen > 0.72) return [0, 0, EN, BOY]; const s = sigdir(r, EN - 76, 620); return [(EN - s.en) / 2, 150 + (560 - s.boy) / 2 * (s.boy < 560 ? 1 : 0), s.en, s.boy]; }
export function tamCiz(c: CanvasRenderingContext2D, r: CanvasImageSource, ms: number) {
  const [x, y, en, boy] = tamKutusu(r), { w, h } = olcu(r); c.save(); c.imageSmoothingQuality = 'high'; if (en === EN && boy === BOY) { const z = Math.max(EN / w, BOY / h); c.drawImage(r, (EN - w * z) / 2, (BOY - h * z) / 2, w * z, h * z); c.restore(); return; }
  c.fillStyle = '#f3dfc0'; c.fillRect(-60, -60, EN + 120, BOY + 120); c.fillStyle = 'rgba(30,31,38,.1)'; for (let i = 0; i < 46; i++) c.fillRect(-60, 60 + i * 46, EN + 120, 2); const g = 1 - (1 - kis(ms / 200)) ** 3, s = sekil(dortgen(-en / 2 - 12, -boy / 2 - 12, en + 24, boy + 24), 6, 9); c.translate(x + en / 2, y + boy / 2); c.rotate(-0.014); c.scale(0.9 + 0.1 * g, 0.9 + 0.1 * g); c.fillStyle = '#1e1f26'; c.fill(new Path2D(s.dis)); c.fillStyle = '#fff3e0'; c.fill(new Path2D(s.ic)); c.drawImage(r, -en / 2, -boy / 2, en, boy); raptiye(c, 0, -boy / 2 - 2, 1.7); c.restore();
}
