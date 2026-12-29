/** Hazır kuklaların ilk ekrandaki kart resmini üretir: node araclar/kart.mjs. Kart boy-yan kağıdından kesilir, zemini programın kendi silicisi siler. */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { zeminSil } from '../src/ice-al/zeminSil.ts';

const EN = 360, BOY = 612, klasor = join(import.meta.dirname, '..', 'kahramanlar');
function ffmpeg(args, input) { const s = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], { input, maxBuffer: 1 << 28 }); if (s.status !== 0) throw new Error(`Kart üretilemedi: ${s.error?.message ?? s.stderr}`); return s; }
/** Dosyadaki resmin eni ve boyu; ham piksel bunlarla okunur. */
const olcu = (yol) => { const m = /, (\d{2,5})x(\d{2,5})/.exec(spawnSync('ffmpeg', ['-hide_banner', '-i', yol], { encoding: 'utf8' }).stderr ?? ''); if (!m) throw new Error(`Kart üretilemedi, ölçü okunamadı: ${yol}`); return [Number(m[1]), Number(m[2])]; };

export function kartlariYaz() {
  const yazilan = [];
  for (const ad of readdirSync(klasor)) {
    const yer = join(klasor, ad, 'kukla'), kagit = ['webp', 'png'].map((u) => join(yer, `boy-yan.${u}`)).find(existsSync); if (!kagit) continue;
    const [en, boy] = olcu(kagit), data = new Uint8ClampedArray(ffmpeg(['-i', kagit, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']).stdout), { bas } = JSON.parse(readFileSync(join(yer, 'kukla.json'), 'utf8')); zeminSil({ data, en, boy });
    // Baş ve omuzlar. Kağıdın dışında kalan yer boştur
    const w = Math.round(Math.max(bas.en * 1.12, bas.boy * 1.15)), h = Math.round((w * BOY) / EN), x0 = Math.round(bas.x + bas.en / 2 - w / 2), y0 = Math.round(bas.y - w * 0.08), kesik = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x0 + x, Y = y0 + y; if (X < 0 || Y < 0 || X >= en || Y >= boy) continue; const p = (Y * en + X) * 4; kesik.set(data.subarray(p, p + 4), (y * w + x) * 4); }
    const hedef = join(klasor, ad, 'kart.png'); ffmpeg(['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-vf', `premultiply=inplace=1,scale=${EN}:${BOY}:flags=lanczos,unpremultiply=inplace=1`, '-frames:v', '1', hedef], kesik); yazilan.push(hedef);
  }
  return yazilan;
}
if (process.argv[1] === import.meta.filename) console.log(kartlariYaz().join('\n'));
