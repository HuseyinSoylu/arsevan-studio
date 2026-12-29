/** Ağzın yeri: dokunulan yer esastır, ağız çeneye ve yüzden geniş bir çizgiye oturmaz. Zemin temizliği karakterin kendi rengine dokunmaz. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { agizBul, gagaBul } from '../src/ice-al/agizBul.ts';
import { agizKur, denemeAgzi } from '../src/ice-al/agizCiz.ts';
import { type Ham, zeminSil } from '../src/ice-al/zeminSil.ts';

const TEN = [233, 180, 140], KOYU = [23, 19, 15], N = 400;
type Boya = (ic: (x: number, y: number) => boolean, r: readonly number[]) => void;
/** Ortası (200, 170) olan yuvarlak yüz, altında boyun. Çene çizgisi y = 270 dolayındadır. */
function yuz(ek: (b: Boya) => void, zemin: readonly number[] | null = null): Ham {
  const data = new Uint8ClampedArray(N * N * 4); if (zemin) for (let i = 0; i < data.length; i += 4) data.set([...zemin, 255], i);
  const b: Boya = (ic, r) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (ic(x, y)) { const n = ((x * 7 + y * 13) % 5) - 2; data.set([r[0]! + n, r[1]! + n, r[2]! + n, 255], (y * N + x) * 4); } }, u = (x: number, y: number) => Math.hypot((x - 200) / 90, (y - 170) / 100);
  b((x, y) => Math.abs(x - 200) < 45 && y > 240 && y < 390, TEN); b((x, y) => u(x, y) < 1.04, KOYU); b((x, y) => u(x, y) < 1, TEN); ek(b); return { data, en: N, boy: N };
}
const biyik = (b: Boya) => b((x, y) => { const k = Math.abs(x - 200); return k < 48 && y > 196 + k * 0.25 && y < 214 + (k / 48) ** 2 * 16; }, [90, 84, 76]);
const kaymalar = [[0, 0], [0, -9], [0, 9], [9, 0], [-9, 0], [6, 6], [-6, -6]] as const;

describe('ağzın yeri', () => {
  it('bıyıklı yüzde ağız bıyığın altından açılır, çeneye inmez; dokunuş kaysa da değişmez', () => { const h = yuz(biyik); for (const [dx, dy] of kaymalar) { const a = agizBul(h, 200 + dx, 226 + dy); expect(a.biyik, `${dx},${dy}`).toBe(true); expect(Math.abs(a.y - 214), `${dx},${dy}`).toBeLessThan(5); expect(Math.abs(a.x - 200)).toBeLessThan(6); expect(a.en).toBeLessThan(75); } });
  it('yakında ağız yoksa dokunulan yerde kalır', () => { const h = yuz(() => {}); for (const y of [205, 220, 240]) expect(agizBul(h, 200, y)).toMatchObject({ x: 200, y, cizgi: [] }); });
  it('çene çizgisini seçmez, üstündeki ağzı seçer', () => { const h = yuz((b) => b((x, y) => Math.abs(x - 200) < 16 && Math.abs(y - 245) < 2, KOYU)); for (const [dx, dy] of kaymalar) expect(Math.abs(agizBul(h, 200 + dx, 245 + dy).y - 245), `${dx},${dy}`).toBeLessThan(4); });
  it('sakalda uzun gölge çizgisi ağzı yüz kadar geniş yapmaz', () => { const h = yuz((b) => { b((x, y) => y > 190 && Math.hypot((x - 200) / 90, (y - 170) / 130) < 1, [226, 222, 212]); b((x, y) => y > 195 && Math.hypot((x - 200) / 88, (y - 170) / 128) < 1 && (x * 3 + y) % 17 < 5, [140, 136, 126]); b((x, y) => Math.abs(x - 200) < 80 && Math.abs(y - 222) < 2, KOYU); }), a = agizBul(h, 200, 224); expect(a.kil).toBe(true); expect(a.en).toBeLessThan(80); });
  it('açık ve dişli ağzı bütün bulur', () => { const h = yuz((b) => { const ic = (k: number) => (x: number, y: number) => y > 210 - k && Math.hypot((x - 200) / (40 + k), (y - 210) / (32 + k)) < 1; b(ic(4), KOYU); b(ic(0), [245, 242, 232]); }); for (const [dx, dy] of [[0, 0], [8, 0], [0, 8]] as const) { const a = agizBul(h, 200 + dx, 222 + dy); expect(a.acik!.length).toBeGreaterThan(1500); expect(Math.abs(a.x - 200)).toBeLessThan(3); } });
});
describe('ağzın açıklığı', () => {
  afterEach(() => vi.unstubAllGlobals());
  /** En yüksek seste ağzın içi, ağız çizgisinin ortasından ne kadar aşağı iner? */
  function aciklik(h: Ham, x: number, y: number): number {
    class Yol { n: number[] = []; moveTo(_x: number, b: number) { this.n.push(b); } lineTo(_x: number, b: number) { this.n.push(b); } closePath() {} rect() {} } vi.stubGlobal('Path2D', Yol);
    const a = agizBul(h, x, y), dip: number[] = [], c = { fillStyle: '', fill(p?: Yol) { if (p && this.fillStyle === '#4c1b1d') dip.push(Math.max(...p.n)); }, stroke() {}, save() {}, restore() {}, clip() {}, beginPath() {}, ellipse() {} }; agizKur(h, a.x, a.y, a.en)(c as unknown as CanvasRenderingContext2D, 1); return Math.max(...dip) - a.y;
  }
  const SARI = [246, 183, 40], TUY = [240, 215, 180];
  /** Beyaz yüzde küçük sarı gaga, hemen altında kırmızı sarkıntı */
  const tavuk = () => yuz((b) => { b((x, y) => Math.hypot((x - 200) / 90, (y - 170) / 100) < 1, TUY); b((x, y) => y > 214 && Math.hypot((x - 200) / 26, (y - 236) / 26) < 1, KOYU); b((x, y) => y > 214 && Math.hypot((x - 200) / 22, (y - 236) / 22) < 1, [220, 50, 40]); const g = (k: number) => (x: number, y: number) => y > 160 - k && y < 217 + k && Math.abs(x - 200) < (y - 158) * 0.62 + k; b(g(4), KOYU); b(g(0), SARI); b((x, y) => Math.abs(x - 200) < 32 && Math.abs(y - 210) < 2, KOYU); });
  it('altında sarkıntı olan ince gaga belirgin açılır', () => { const h = tavuk(); expect(gagaBul(h, 200, 210)).not.toBeNull(); expect(aciklik(h, 200, 210)).toBeGreaterThan(24); });
  it('turuncu tenli yüz gaga sayılmaz, ağız çenenin içinde kalır', () => { const h = yuz((b) => { b((x, y) => Math.hypot((x - 200) / 90, (y - 170) / 100) < 1, [240, 165, 90]); b((x, y) => Math.abs(x - 200) < 30 && Math.abs(y - 232) < 2, KOYU); }); expect(gagaBul(h, 200, 232)).toBeNull(); expect(232 + aciklik(h, 200, 232)).toBeLessThan(270); });
  it('ağzın hemen altında çizgi olsa da açıklık yüz boyunun payından az olmaz', () => { const h = yuz((b) => { b((x, y) => Math.abs(x - 200) < 26 && Math.abs(y - 225) < 2, KOYU); b((x, y) => Math.abs(x - 200) < 40 && Math.abs(y - 239) < 2, KOYU); }); expect(aciklik(h, 200, 225)).toBeGreaterThan(155 * 0.115); });
  it('dokunuş gaga çizgisinin üstüne kaysa da ağız çizgiye oturur', () => { const h = tavuk(); expect(Math.abs(agizBul(h, 200, 192).y - 210)).toBeLessThan(4); });
});
describe('zemin temizliği', () => {
  const oku = (h: Ham, x: number, y: number) => [...h.data.slice((y * N + x) * 4, (y * N + x) * 4 + 4)];
  it('sarı zeminde tenin rengi kenarda da değişmez', () => { const h = yuz(() => {}, [253, 205, 0]); expect(zeminSil(h)).toBe(true); expect(oku(h, 5, 5)[3]).toBe(0); const [r, g, b, a] = oku(h, 200, 74); expect(a).toBe(255); expect(Math.hypot(r! - TEN[0]!, g! - TEN[1]!, b! - TEN[2]!)).toBeLessThan(8); });
  it('bej zeminde koyu saçın içinde kapalı kalan boşluğu siler, göz akı ve diş kalır', () => { const Z = [239, 231, 214], h = yuz((b) => { b((x, y) => y < 120 && Math.hypot((x - 200) / 110, (y - 130) / 110) < 1, [29, 22, 19]); b((x, y) => Math.hypot(x - 200, y - 28) < 3, Z); b((x, y) => Math.hypot(x - 170, y - 160) < 11, KOYU); b((x, y) => Math.hypot(x - 170, y - 160) < 8, Z); b((x, y) => Math.abs(x - 200) < 24 && Math.abs(y - 220) < 9, KOYU); b((x, y) => Math.abs(x - 200) < 20 && Math.abs(y - 220) < 6, Z); }, Z); expect(zeminSil(h)).toBe(true); expect([oku(h, 200, 28)[3], oku(h, 170, 160)[3], oku(h, 200, 220)[3]]).toEqual([0, 255, 255]); });
});

it('ağız denemesi dokunur dokunmaz başlar, 2,5 saniyede en az sekiz kez açılıp kapanır, sonra ara verir', () => {
  const l = Array.from({ length: 320 }, (_, i) => denemeAgzi(i * 10)), acilis = l.slice(0, 250).filter((x, i) => x > 0.2 && (l[i - 1] ?? 0) <= 0.2).length;
  expect(Math.max(...l.slice(0, 15))).toBeGreaterThan(0.6); expect(acilis).toBeGreaterThanOrEqual(8); expect(Math.max(...l)).toBeLessThanOrEqual(1); expect(l.slice(250).every((x) => x === 0)).toBe(true); expect(denemeAgzi(-50)).toBe(0);
});
