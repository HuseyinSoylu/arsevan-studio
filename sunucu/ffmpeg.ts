/** FFmpeg ve ffprobe'u bulur, çalıştırır. */
import { type ChildProcess, spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { delimiter, dirname, join } from 'node:path';
import { ArsHata } from '../src/hatalar.ts';
import { HZ } from '../src/ortak.ts';
import { wavOku } from '../src/ses/wav.ts';

const winget = () => {
  const kok = join(process.env.LOCALAPPDATA ?? '', 'Microsoft/WinGet/Packages'); if (!existsSync(kok)) return [];
  return readdirSync(kok).filter((p) => p.startsWith('Gyan.FFmpeg')).flatMap((p) => readdirSync(join(kok, p)).map((s) => join(kok, p, s, 'bin')));
};
/** İki programın da bulunduğu klasör; yoksa boş. */
export function ffmpegKlasoru(): string {
  const uz = process.platform === 'win32' ? '.exe' : '';
  return [process.env.FFMPEG ? dirname(process.env.FFMPEG) : '', ...(process.env.PATH ?? '').split(delimiter), ...winget()].find((k) => k && existsSync(join(k, `ffmpeg${uz}`)) && existsSync(join(k, `ffprobe${uz}`))) ?? '';
}
/** Hata, diskte yer kalmadığı için mi? FFmpeg bunu yalnız yazıyla söyler. */
export const diskDoldu = (h: unknown): boolean => (h as NodeJS.ErrnoException | null)?.code === 'ENOSPC' || /ENOSPC|no space left on device/i.test((h as Error | null)?.message ?? '');
const program = (ad: string) => { const k = ffmpegKlasoru(); if (!k) throw new ArsHata('ARS-102'); return join(k, ad); };

export function ffmpeg(args: string[]): { surec: ChildProcess; bitis: Promise<void> } {
  const surec = spawn(program('ffmpeg'), ['-y', '-hide_banner', '-loglevel', 'error', ...args], { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true }); let yazi = '';
  surec.stderr!.on('data', (d: Buffer) => { yazi = (yazi + d).slice(-2000); }); surec.stdin!.on('error', () => undefined);   // boru kapanınca neden, çıkış kodunda görülür
  const bitis = new Promise<void>((tamam, hata) => { surec.on('error', hata); surec.on('close', (kod) => (kod === 0 ? tamam() : hata(new Error(`FFmpeg ${kod}: ${yazi.trim()}`)))); }); bitis.catch(() => undefined);
  return { surec, bitis };
}
/** Programı bitene kadar çalıştırır, iki çıktısını birlikte verir. */
export function oku(ad: 'ffmpeg' | 'ffprobe', args: string[], sure = 60_000): Promise<string> {
  return new Promise((tamam, hata) => { const s = spawn(program(ad), args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, timeout: sure }); let y = ''; const al = (d: Buffer) => { y = (y + d).slice(-200_000); }; s.stdout.on('data', al); s.stderr.on('data', al); s.on('error', hata); s.on('close', (kod) => (kod === 0 ? tamam(y) : hata(new Error(`${ad} ${kod}: ${y.slice(-500)}`)))); });
}
/** Sesi FFmpeg'den geçirir ve tek kanallı örnek olarak alır; ara dosya yazmaz. yazi: FFmpeg'in ölçüm çıktısı. */
async function sesBorusu(giris: string[], hz: number, x: Float32Array | null, sinyal?: AbortSignal): Promise<{ ses: Float32Array; yazi: string }> {
  sinyal?.throwIfAborted(); const s = spawn(program('ffmpeg'), ['-hide_banner', '-nostats', ...giris, '-ar', String(hz), '-ac', '1', '-f', 'f32le', 'pipe:1'], { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, timeout: 120_000, ...(sinyal && { signal: sinyal }) }), p: Buffer[] = []; let yazi = '';
  s.stdout.on('data', (d: Buffer) => p.push(d)); s.stderr.on('data', (d: Buffer) => { yazi = (yazi + d).slice(-4000); }); s.stdin.on('error', () => undefined); s.stdin.end(x ? Buffer.from(x.buffer, x.byteOffset, x.byteLength) : undefined);
  await new Promise<void>((tamam, hata) => { s.on('error', hata); s.on('close', (kod) => (kod === 0 ? tamam() : hata(new Error(`FFmpeg ${kod}: ${yazi.trim().slice(-500)}`)))); }); const b = Buffer.concat(p), ses = new Float32Array(b.length >> 2); new Uint8Array(ses.buffer).set(b.subarray(0, ses.byteLength)); return { ses, yazi };
}
/** Tek kanallı 48 kHz sesi süzgeçten geçirir. */
export const ffmpegSes = (x: Float32Array, suzgec: string, sinyal?: AbortSignal, hz = HZ) => sesBorusu(['-f', 'f32le', '-ar', String(HZ), '-ac', '1', '-i', 'pipe:0', '-af', suzgec], hz, x, sinyal);
/** Ses dosyasını tek kanallı 48 kHz örneğe çözer. Programın kendi yazdığı ses doğrudan okunur; dolu bilgisayarda her FFmpeg açılışı 1-4 saniye sürer. */
export const sesCoz = async (yol: string, sinyal?: AbortSignal) => wavOku(await readFile(yol), HZ) ?? (await sesBorusu(['-i', yol, '-map', '0:a:0'], HZ, null, sinyal)).ses;
