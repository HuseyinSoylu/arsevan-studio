/** Bütün karakteri belinden ve boynundan yumuşakça büker. Baş ve gövde kendi içinde bükülmez, yalnız döner; çizgiler bozulmaz. */
/** Aşağıdan yukarı: bel ve boyun bükülmenin yayıldığı yerlerdir [üst, alt], 1000 birimlik alanda. */
export interface Iskelet { x: number; boyun: readonly [number, number]; bel: readonly [number, number] }
/** egim ve bas: derece, artı değer ekranda sağa. yuk: göğsün yükselmesi, basY: başın inmesi (birim). */
export interface Govde { egim: number; yuk: number; bas: number; basY: number }
const R = Math.PI / 180, yumusak = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** payX, payY: kaynak resmin alandan taşan kenarı (birim). yogunluk: kaynakta bir birime düşen piksel. c, 1000 birimlik alana göre ayarlanmış olmalı. */
export function omurgaCiz(c: CanvasRenderingContext2D, kaynak: HTMLCanvasElement, payX: number, payY: number, yogunluk: number, { x, boyun, bel }: Iskelet, g: Govde): void {
  const boy = kaynak.height / yogunluk, en = kaynak.width, alt = boy - payY, dilimler: [ust: number, alt: number, aci: number, olcek: number][] = [], bukul = (u: number, a: number, a0: number, a1: number, olcek: number, adim: number) => { const n = Math.max(1, Math.round((a - u) / adim)), h = (a - u) / n; for (let i = 0; i < n; i++) dilimler.push([a - h * (i + 1), a - h * i, a0 + (a1 - a0) * yumusak((i + 0.5) / n), olcek]); };
  dilimler.push([bel[1], alt, 0, 1]); bukul(bel[0], bel[1], 0, g.egim * R, 1, 9); dilimler.push([boyun[1], bel[0], g.egim * R, 1 + g.yuk / (bel[0] - boyun[1])]); bukul(boyun[0], boyun[1], g.egim * R, (g.egim + g.bas) * R, 1 - g.basY / (boyun[1] - boyun[0]), 4); dilimler.push([-payY, boyun[0], (g.egim + g.bas) * R, 1]);
  let px = x, py = alt; for (const [u, a, aci, olcek] of dilimler) { const h = a - u, tas = a === alt ? 0 : 1.5; c.save(); c.translate(px, py); c.rotate(aci); c.scale(1, olcek); c.drawImage(kaynak, 0, (u + payY) * yogunluk, en, (h + tas) * yogunluk, -x - payX, -h, en / yogunluk, h + tas); c.restore(); px += Math.sin(aci) * h * olcek; py -= Math.cos(aci) * h * olcek; }
}
