/** Biten videoyu FFmpeg ile ölçer: ölçü, codec, kare hızı, süre, ses düzeyi ve siyah kare. */
import { oku } from './ffmpeg.ts';

export interface Rapor { gecti: boolean; sorunlar: string[]; en: number; boy: number; fps: number; goruntu: string; ses: string; sureSn: number; sesSureSn: number; sesTepeDb: number; kareler: number }
/** Yavaş bilgisayarda uzun videonun okunması dakikalar sürebilir. */
/** 720x1280 için; büyük görüntüde piksel kadar uzar. */
const SURE = 300_000;
export async function denetle(dosya: string, beklenen: { fps: number; kareler: number; en: number; boy: number }): Promise<Rapor> {
  const j = JSON.parse(await oku('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', dosya], SURE)) as { streams: Record<string, string | number>[] }, v = j.streams.find((s) => s.codec_type === 'video') ?? {}, a = j.streams.find((s) => s.codec_type === 'audio') ?? {};
  // Video bir kez baştan sona açılır: çözülen kare sayısı, siyah bölüm ve ses düzeyi aynı okumadan çıkar
  const yazi = await oku('ffmpeg', ['-hide_banner', '-nostats', '-progress', 'pipe:1', /* yalnız sayım ve siyah bölüm için açılır; kenar yumuşatması atlanır */ '-skip_loop_filter', 'all', '-i', dosya, '-vf', 'blackdetect=d=0.1:pix_th=0.08', '-af', 'volumedetect', '-fps_mode', 'passthrough', '-f', 'null', '-'], SURE * Math.max(1, (beklenen.en * beklenen.boy) / (720 * 1280))), [pay, payda] = String(v.avg_frame_rate ?? '0/1').split('/').map(Number);
  const r: Rapor = { gecti: false, sorunlar: [], en: Number(v.width ?? 0), boy: Number(v.height ?? 0), fps: (pay ?? 0) / (payda || 1), goruntu: String(v.codec_name ?? ''), ses: String(a.codec_name ?? ''), sureSn: Number(v.duration ?? 0), sesSureSn: Number(a.duration ?? 0), sesTepeDb: Number(/max_volume: (-?[\d.]+) dB/.exec(yazi)?.[1] ?? -99), kareler: Number([...yazi.matchAll(/^frame=\s*(\d+)/gm)].at(-1)?.[1] ?? 0) };
  const say = (kosul: boolean, m: string) => { if (!kosul) r.sorunlar.push(m); }, sure = beklenen.kareler / beklenen.fps;
  say(r.en === beklenen.en && r.boy === beklenen.boy, `Ölçü ${r.en}x${r.boy}.`); say(r.goruntu === 'h264' && v.pix_fmt === 'yuv420p', `Görüntü ${r.goruntu} ${v.pix_fmt ?? ''}.`); say(r.ses === 'aac', `Ses ${r.ses || 'yok'}.`); say(Math.abs(r.fps - beklenen.fps) < 0.01, `Kare hızı ${r.fps}.`); say(r.kareler === beklenen.kareler, `Kare sayısı ${r.kareler}, beklenen ${beklenen.kareler}.`);
  say(Math.abs(r.sureSn - sure) < 0.1 && Math.abs(r.sesSureSn - sure) < 0.1, `Süre ${r.sureSn} sn, ses ${r.sesSureSn} sn, beklenen ${sure.toFixed(2)} sn.`); say(r.sesTepeDb > -45, `Ses duyulmuyor (${r.sesTepeDb} dB).`); say(!/black_start/.test(yazi), 'Videoda siyah bölüm var.'); r.gecti = !r.sorunlar.length; return r;
}
