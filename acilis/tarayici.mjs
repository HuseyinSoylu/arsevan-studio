/** Sayfayı kişinin tarayıcısında yeni bir sekmede açar. Program Chrome ve Edge ile denendi; varsayılan başka bir tarayıcıysa bilgisayardaki Chrome veya Edge kullanılır. İkisi de yoksa varsayılan tarayıcı açılır. */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { gunluk } from './ekran.mjs';

const windows = process.platform === 'win32', SISTEM = process.env.SystemRoot ?? 'C:\\Windows';
const TARAYICILAR = { Chrome: ['Google', 'Chrome', 'Application', 'chrome.exe'], Edge: ['Microsoft', 'Edge', 'Application', 'msedge.exe'] };
const yolu = (ad) => ['ProgramW6432', 'ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA'].map((k) => process.env[k]).filter(Boolean).map((k) => join(k, ...TARAYICILAR[ad])).find(existsSync) ?? '';
/** Varsayılan tarayıcı bu ikisinden biriyse o seçilir, çünkü kişinin sohbet hesabı büyük olasılıkla orada açıktır. */
const varsayilan = () => spawnSync(join(SISTEM, 'System32', 'reg.exe'), ['query', 'HKCU\\Software\\Microsoft\\Windows\\Shell\\Associations\\UrlAssociations\\https\\UserChoice', '/v', 'ProgId'], { encoding: 'utf8', windowsHide: true }).stdout ?? '';

/** Döner: { ad, yol }. Chrome ve Edge yoksa null. */
export function tarayiciBul() {
  if (!windows) return null; const sira = /MSEdge/i.test(varsayilan()) ? ['Edge', 'Chrome'] : ['Chrome', 'Edge'];
  for (const ad of sira) { const yol = yolu(ad); if (yol) return { ad, yol }; } return null;
}
/** Görünmeyen sayfa için: Windows'ta hazır gelen Edge, sonra Chrome. */
export const edgeOnce = () => (windows ? ['Edge', 'Chrome'].map((ad) => ({ ad, yol: yolu(ad) })).filter((t) => t.yol) : []);
/** Program birden kapanınca geride kalan görünmeyen tarayıcıyı kapatır. Yalnız programı kapanmış, aynı numarayla ve bu profille duran tarayıcı kapatılır. Döner: kapandı mı. */
export function kalaniKapat(tarayici, program, profil) {
  if (!windows || !Number.isInteger(tarayici) || tarayici <= 4 || !Number.isInteger(program)) return false; try { process.kill(program, 0); return false; } catch (h) { if (h.code !== 'ESRCH') return false; }
  const satir = spawnSync(join(SISTEM, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-Command', `(Get-CimInstance Win32_Process -Filter 'ProcessId=${tarayici}').CommandLine`], { encoding: 'utf8', windowsHide: true, timeout: 10_000 }).stdout ?? '';
  if (!satir.toLowerCase().includes(`--user-data-dir=${profil}`.toLowerCase())) return false; try { process.kill(tarayici); return true; } catch { return false; }
}
/** Kurulu sürüm, programın yanındaki klasörün adıdır. */
export const surumu = (yol) => readdirSync(dirname(yol)).filter((a) => /^\d+(\.\d+)+$/.test(a)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1) ?? '';

/** Her çağrı yeni bir sekme açar; çağıran önce açık sekme var mı diye sunucuya sorar (sunucu/canli.ts). ARSEVAN_TARAYICI=0 sayfayı açmaz, yalnız günlüğe yazar. ARSEVAN_TARAYICI_EK paket denemesi içindir: tarayıcıya "|" ile ayrılmış ek seçenekler verir. */
export function sayfaAc(adres) {
  if (process.env.ARSEVAN_TARAYICI === '0') { gunluk('Sekme açılacaktı'); return; }
  const ac = (yol, args, olmazsa) => { const c = spawn(yol, args, { detached: true, stdio: 'ignore', cwd: windows ? SISTEM : undefined }); c.on('error', (h) => { gunluk(`Tarayıcı açılamadı: ${h.message}`); olmazsa?.(); }); c.unref(); };
  const genel = () => ac(windows ? join(SISTEM, 'explorer.exe') : process.platform === 'darwin' ? 'open' : 'xdg-open', [adres]), t = tarayiciBul(); gunluk(`Yeni sekme: ${t ? `${t.ad} ${surumu(t.yol)}` : 'varsayılan tarayıcı'}`); if (!t) { genel(); return; }
  ac(t.yol, ['--no-first-run', '--no-default-browser-check', ...(process.env.ARSEVAN_TARAYICI_EK ?? '').split('|').filter(Boolean), adres], genel);
}
/** Klasörü dosya gezgininde açar. ARSEVAN_TARAYICI=0 açmaz, yalnız günlüğe yazar. */
export function klasorAc(yol) { gezgin([yol]); }
/** Dosyanın klasörünü açar, dosyayı seçili gösterir. Gezgin tırnağı yalnız yolun çevresinde anlar, bu yüzden satır olduğu gibi verilir; Windows'ta dosya adında tırnak olamaz. */
export function dosyaGoster(yol) { if (windows) gezgin([`/select,"${yol}"`], true); else gezgin(process.platform === 'darwin' ? ['-R', yol] : [dirname(yol)]); }
function gezgin(args, aynen = false) {
  if (process.env.ARSEVAN_TARAYICI === '0') { gunluk('Klasör açılacaktı'); return; }
  const c = spawn(windows ? join(SISTEM, 'explorer.exe') : process.platform === 'darwin' ? 'open' : 'xdg-open', args, { detached: true, stdio: 'ignore', cwd: windows ? SISTEM : undefined, windowsVerbatimArguments: aynen }); c.on('error', (h) => gunluk(`Klasör açılamadı: ${h.message}`)); c.unref();
}
