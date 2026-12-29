/** Sohbetten yapıştırılan cevabı okur. JSON da olur, kopyalanırken bozulmuş JSON da, başlıklı, numaralı, tablolu veya dümdüz yazı da.
 *  İçerik yalnız yazı olarak alınır, hiçbir yerde kod gibi çalıştırılmaz. */
import { ArsHata } from '../hatalar.ts';
import { EN_COK_SAHNE, nesne, SINIR } from '../ortak.ts';
import { ayikla, EN_COK, type Senaryo } from './senaryoJson.ts';
import { BIZIM_SOZLER, SABLON_SONLARI } from './sohbet.ts';

type Bolum = Senaryo['scenes'][number];
/** Bir kayıt en çok 60 saniyedir; bu kadar harf rahat okunur. Uzun bölüm cümle sınırından ikiye ayrılır. */
const OKUNAN = 800;
/** Başlığı olmayan yazıdan en çok bu kadar bölüm çıkar; her bölüm ayrı kaydedilir. */
const PARAGRAF_BOLUMU = 3;

// ---- Temizlik ----
const HARF: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
/** Etiket ve başlık karşılaştırması için: küçük harf, Türkçe işaretler yok. Harf sayısı değişmez. */
export const yalin = (x: string) => x.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, (k) => HARF[k]!);
const VARLIK: Record<string, string> = { nbsp: ' ', quot: '"', amp: '&', apos: "'", lt: '<', gt: '>', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', hellip: '…', ndash: '–', mdash: '—' };
const kodu = (n: number) => (n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '');
/** Kopyalarken yazıya karışan işaretleri çözer: satır sonundaki "\", "&#x20;" gibi kodlar, "\_" gibi kaçışlar, satır başındaki ">".
 *  Kaçışlar yalnız yazının tamamı kaçışlı gelmişse çözülür; kişinin kendi ters eğik çizgisi yerinde kalır. Tırnakların çoğu \" ise onlar da çözülür. */
export function kacisCoz(m: string): string {
  let y = m.replace(/\r\n?/g, '\n').replace(/[\u200B-\u200D\u2060\uFEFF]/g, '').replace(/\u00A0/g, ' ');
  const say = (r: RegExp) => (y.match(r) ?? []).length, tirnakli = say(/\\"/g) > say(/(?<!\\)"/g), kacisli = (y.match(/\\[ \t]*(?=\n|$)/g) ?? []).length + (y.match(/&#x?[0-9a-f]+;/gi) ?? []).length + (y.match(/\\[_*[\]{}#`~]/g) ?? []).length + (tirnakli ? say(/\\"/g) : 0) >= 2;
  if (kacisli) y = y.replace(/\\[ \t]*(?=\n|$)/g, '').replace(/\\([\\"n])/g, (t, k: string) => (!tirnakli ? t : k === 'n' ? '\n' : k)).replace(/\\([_*[\](){}#`~>+\-.!|])/g, '$1');
  return y.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]{2,6}));/gi, (t, on6, on, ad) => (on6 ? kodu(parseInt(on6, 16)) : on ? kodu(Number(on)) : VARLIK[ad.toLowerCase()] ?? t)).replace(/\u00A0/g, ' ').replace(/^[ \t]*(?:>[ \t]?)+/gm, '');
}
/** Bizim kopyalattığımız metin yapıştırıldıysa cevabı ondan ayırır; altında cevap yoksa kişiye söyler. */
export function sorudanAyir(m: string): string {
  if (!BIZIM_SOZLER.some((x) => m.includes(x))) return m; const son = Math.max(...SABLON_SONLARI.map((x) => { const i = m.lastIndexOf(x); return i < 0 ? -1 : i + x.length; })), kalan = son < 0 ? '' : m.slice(son);
  if (!anlamli(kalan)) throw new ArsHata('ARS-407'); return kalan;
}
const anlamli = (x: string) => (x.replace(/https?:\/\/\S+/g, '').match(/\p{L}{2,}/gu) ?? []).length >= 2;

// ---- JSON ----
const dene = (m: string): unknown => { try { const v: unknown = JSON.parse(m); return typeof v === 'object' && v !== null ? v : undefined; } catch { return undefined; } };
/** İlk açılan ayraçtan son kapanana kadar; liste de olabilir. */
const kesit = (m: string) => { const cit = /```[a-z0-9]*[ \t]*\n([\s\S]*?)```/i.exec(m), g = cit?.[1] ?? m, a = g.search(/[[{]/), b = Math.max(g.lastIndexOf('}'), g.lastIndexOf(']')); return a >= 0 && b > a ? g.slice(a, b + 1) : g; };
/** Kıvrık tırnağı, sondaki virgülü, unutulan virgülü ve yazının içinde kalan satır sonunu düzeltir. */
function onar(m: string): string {
  let y = '', icinde = false; const d = m.replace(/[“”„‟]/g, '"');
  for (let i = 0; i < d.length; i++) { const k = d[i]!; if (icinde && k === '\\') { y += k + (d[++i] ?? ''); continue; } if (k === '"') icinde = !icinde; y += icinde && k === '\n' ? '\\n' : k; }
  return y.replace(/,(\s*[}\]])/g, '$1').replace(/(["}\]])(\s*\n\s*)(?=["{])/g, '$1,$2');
}
/** Cevaptaki JSON. Bozukluğu düzeltilemiyorsa undefined döner. */
export function jsonBul(m: string): unknown { const t = kacisCoz(m); for (const x of [ayikla(m), kesit(m), ayikla(t), kesit(t), onar(ayikla(t)), onar(kesit(t))]) { const v = dene(x); if (v !== undefined) return v; } return undefined; }

const SOZ = new Set(['soz', 'sozu', 'sozler', 'konusma', 'konusma metni', 'anlatici', 'anlatim', 'anlati', 'ses', 'dis ses', 'seslendirme', 'seslendirme metni', 'metin', 'sahne metni', 'replik', 'diyalog', 'karakterin sozu', 'karakter konusur', 'okunacak metin', 'narration', 'narrator', 'voiceover', 'voice over', 'voice', 'dialogue', 'text']);
const GORSEL = new Set(['gorsel', 'gorseller', 'goruntu', 'gorsel tarif', 'gorsel tarifi', 'sahne gorseli', 'sahne tarifi', 'mekan', 'arka plan', 'arkaplan', 'ortam', 'dekor', 'yer', 'visual', 'visuals', 'background', 'image']);
/** Söylenmeyen bilgi; videoya girmez. */
const ATLANAN = new Set(['sure', 'toplam sure', 'video suresi', 'zaman', 'muzik', 'efekt', 'efektler', 'ses efekti', 'ses efektleri', 'kamera', 'kamera hareketi', 'cekim', 'hareket', 'aksiyon', 'mizansen', 'altyazi', 'ekran yazisi', 'ekranda yazan', 'baslik', 'video basligi', 'gecis', 'not', 'notlar', 'duygu', 'ton', 'konu', 'format', 'isim', 'hashtag', 'hashtagler', 'etiketler', 'aciklama', 'duration', 'music', 'sfx', 'camera', 'title']);
const TARZ = new Set(['cizim tarzi', 'cizim stili', 'tarz', 'stil', 'style']), KARAKTER = new Set(['karakter', 'karakter tarifi', 'gorunus', 'character']);
type Etiket = 'soz' | 'gorsel' | 'atla' | 'tarz' | 'karakter';
const etiketi = (ad: string, isim: string): Etiket | null => { const a = yalin(ad).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); return !a ? null : SOZ.has(a) || (isim && a === yalin(isim).trim()) ? 'soz' : GORSEL.has(a) ? 'gorsel' : TARZ.has(a) ? 'tarz' : KARAKTER.has(a) ? 'karakter' : ATLANAN.has(a) ? 'atla' : null; };

/** JSON'daki sahneler. Alan adları Türkçe veya İngilizce olabilir, sahne sayısı serbesttir. */
function jsondan(v: unknown): Senaryo | null {
  const o = nesne(v), al = (x: Record<string, unknown>, tur: Etiket) => { const k = Object.keys(x).find((a) => typeof x[a] === 'string' && etiketi(a, '') === tur); return k ? (x[k] as string) : ''; }, icerik = Object.values(o), liste = Array.isArray(v) ? v : (icerik.find((x) => Array.isArray(x)) as unknown[] | undefined) ?? icerik.filter((x) => Object.keys(nesne(x)).length || (typeof x === 'string' && icerik.every((y) => typeof y === 'string') && !Object.keys(o).some((a) => etiketi(a, ''))));
  const scenes = liste.map((x): Bolum => { if (typeof x === 'string') return { narration: x, visual: '' }; const s = nesne(x); return { narration: al(s, 'soz'), visual: al(s, 'gorsel') }; }).filter((x) => x.narration.trim()), tek = scenes.length ? '' : al(o, 'soz'); if (tek.trim()) scenes.push({ narration: tek, visual: al(o, 'gorsel') });
  return scenes.length ? { character: al(o, 'karakter'), style: al(o, 'tarz'), scenes } : null;
}
/** Sohbet her bölümü ayrı "{ }" içinde yazdıysa hepsi sırayla alınır. Bölümler tek bir JSON'un içindeyse karışmaz. */
function ayriBolumler(t: string): Senaryo | null {
  const AYRI = /\{[^{}]*\}/g, l = (t.match(AYRI) ?? []).map((x) => jsondan(dene(x) ?? dene(onar(x)))); if (l.length < 2 || t.replace(AYRI, '').includes('{') || l.some((x) => x?.scenes.length !== 1)) return null;
  return { character: l[0]!.character, style: l[0]!.style, scenes: l.flatMap((x) => x!.scenes) };
}
/** Düzeltilemeyen veya yarım kalan JSON'dan alanları tek tek toplar. */
function alanTara(m: string): Senaryo | null {
  const l = [...m.matchAll(/["“”]([\p{L}_]{2,20})["“”]\s*:\s*["“”]([\s\S]*?)["“”]\s*(?=,?\s*(?:["“”][\p{L}_]{2,20}["“”]\s*:|[}\]]|$))/gu)], y: Senaryo = { character: '', style: '', scenes: [] };
  for (const [, ad, deger] of l) { const tur = etiketi(ad!, ''), x = deger!.replace(/\\n|\n/g, ' ').replace(/\\(["\\/])/g, '$1'); if (tur === 'karakter') y.character ||= x; else if (tur === 'tarz') y.style ||= x; else if (tur === 'soz') y.scenes.push({ narration: x, visual: '' }); else if (tur === 'gorsel') { const son = y.scenes.at(-1); if (son && !son.visual) son.visual = x; } }
  return y.scenes.length ? y : null;
}

// ---- Düz yazı ----
interface Satir { yazi: string; /** 1-6: "#" başlığı, 7: tamamı kalın satır */ baslik: number }
const COP = /^(?:(?:chatgpt|gemini|claude|copilot)(?: şunu dedi| said)?:?|(?:sen şunu dedin|you said):?|kodu kopyala|copy code|copy|kopyala|düzenle|json|metin|\d+\s*\/\s*\d+)$/i;
const susSil = (x: string) => x.replace(/\*\*|__|~~|`/g, '').replace(/(^|[\s("“])[*_](?=\S)(.+?)[*_](?=$|[\s).,!?:;"”])/g, '$1$2').replace(/\p{Extended_Pictographic}[\uFE0F\u20E3]*/gu, '').replace(/\uFE0F|\u20E3/g, '').replace(/\s+/g, ' ').trim();
function satirla(m: string): Satir[] {
  // Satır sonları kaybolmuş cevapta "Sahne 2:" ve "Görsel:" yeni satır açar
  const a = m.replace(/(?<=[.!?…"”)*]\s+)(?=\**(?:sahne|bölüm|scene)\s*\d{1,2}\**\s*[:.)–—(-])/giu, '\n').replace(/(?<=[.!?…"”)|;]\s*)(?=\**(?:görsel|görüntü|mekân|mekan|arka plan|söz|konuşma|anlatıcı|dış ses|seslendirme|visual|narration)\**\s*:)/giu, '\n');
  return a.split('\n').map((ham) => {
    let x = ham.trim(); if (!x || /^```/.test(x) || /^(?:[-*_=–—]\s*){3,}$/.test(x) || COP.test(x)) return { yazi: '', baslik: 0 }; const d = /^(#{1,6})\s+/.exec(x); if (d) x = x.slice(d[0].length); x = x.replace(/^(?:[-*•·–—]\s+)+/, '');
    const kalin = /^\*\*[^*]+\*\*:?$/.test(x); return { yazi: susSil(x), baslik: d ? d[1]!.length : kalin ? 7 : 0 };
  });
}
// Yalın yazıda aranır; "İ" büyük küçük harf eşlemesinde "i" sayılmaz
const SIRA = '(?:birinci|ikinci|ucuncu|dorduncu|besinci|altinci|yedinci|sekizinci|ilk|son)', AD = '(?:sahne|bolum|scene|kisim|part|sekans)', BASLIK = new RegExp(`^(?:${AD}\\s*[#:.-]?\\s*(?:\\d{1,2}|bir|iki|uc|dort|bes|alti|i{1,3}|iv|v)|(?:\\d{1,2}\\s*[.)-]?|${SIRA})\\s*${AD})(?![a-z0-9])(.*)$`), ADLI = /^(?:giris|acilis|kanca|hook|intro|gelisme|sonuc|kapanis|bitis|final|outro)(?![a-z0-9])((?:\s*\([^)]*\))?\s*(?:[:–—-].*)?)$/;
/** Başlığın kalanından süreyi ve ayraçları atar. */
const kalani = (x: string) => x.replace(/[([][^)\]]*\d[^)\]]*[)\]]/g, ' ').replace(/\d{1,2}:\d{2}\s*[-–—]\s*\d{1,2}:\d{2}|\d{1,3}\s*(?:[-–—]\s*\d{1,3}\s*)?(?:sn|saniye)(?![\p{L}])\.?/giu, ' ').replace(/^[\s:.)\]|–—-]+/, '').trim();
interface Baslik { no: number; /** başlık satırında kalan söz */ kalan: string }
function basliklar(l: readonly Satir[]): Baslik[] {
  const bul = (f: (s: Satir) => string | null) => l.flatMap((s, no) => { const k = s.yazi ? f(s) : null; return k === null ? [] : [{ no, kalan: k }]; });
  const sahne = bul((s) => { const b = BASLIK.exec(yalin(s.yazi)), k = b && s.yazi.slice(s.yazi.length - b[1]!.length); return k !== null && (s.baslik || !k.trim() || /^\s*[:.)\](|–—-]/.test(k)) ? kalani(k) : null; }), adli = bul((s) => { const k = ADLI.exec(yalin(s.yazi)); return k ? kalani(s.yazi.slice(s.yazi.length - k[1]!.length)) : null; });
  if (sahne.length) return [...sahne, ...adli].sort((a, b) => a.no - b.no); if (adli.length > 1) return adli;
  let n = 0; const sayili = bul((s) => { const k = /^(\d{1,2})\s*[.)]\s+(.+)$/.exec(s.yazi); if (!k || Number(k[1]) !== n + 1) return null; n++; return kalani(k[2]!); }); if (sayili.length > 1) return sayili;
  for (let d = 7; d; d--) { const x = bul((s) => (s.baslik === d && !/[.!?…]["”]?$/.test(s.yazi) && !etiketAl(s.yazi, '') ? '' : null)); if (x.length > 1) return x; } return [];
}
function etiketAl(x: string, isim: string): { tur: Etiket; deger: string } | null { const e = /^([\p{L}][\p{L}\p{N} /’'.-]{0,40}?)\s*(?:\([^)]*\))?\s*(?:[:：]|\s[–—-]\s)\s*(.*)$/u.exec(x), tur = e && etiketi(e[1]!, isim); return tur ? { tur, deger: e[2]!.trim() } : null; }
const tirnakSil = (x: string) => { const y = x.trim(), t = /^["“”«„'‘]([\s\S]*)["“”»'’]$/.exec(y); return t && !/["“”«»„]/.test(t[1]!) ? t[1]!.trim() : y; };
/** Yalnız ayraç içindeki yönerge ("(kameraya bakar)") söylenmez. */
const sozTemizle = (x: string) => tirnakSil(x.replace(/^\s*[([][^)\]]*[)\]]\s*/, '').replace(/\s*[([][^)\]]*[)\]]\s*$/, ''));

interface Govde { /** ayrı paragraf ve etiketli söz ayrı durur */ sozler: string[]; gorseller: string[]; karakter: string; tarz: string }
/** Etiketleri ayırır. Etiketin yanı boşsa altındaki satırlar onundur; etiketsiz satır konuşmadır. */
function govdeOku(l: readonly Satir[], isim: string, sahnede: boolean): Govde {
  const g: Govde = { sozler: [], gorseller: [], karakter: '', tarz: '' }; let tur: Etiket = 'soz', acik = false, bekliyor = false;
  const koy = (x: string) => { const t = tur === 'karakter' && sahnede ? 'soz' : tur, y = t === 'soz' ? sozTemizle(x) : x; if (!y) return; if (t === 'karakter') g.karakter = `${g.karakter} ${y}`.trim(); else if (t === 'tarz') g.tarz = `${g.tarz} ${y}`.trim(); else if (t !== 'atla') { const d = t === 'soz' ? g.sozler : g.gorseller; if (acik && d.length) d.push(`${d.pop()} ${y}`); else d.push(y); } acik = true; bekliyor = false; };
  for (const s of l) { if (!s.yazi) { acik = false; if (!bekliyor) tur = 'soz'; continue; } const e = etiketAl(s.yazi, isim); if (e) { tur = e.tur; acik = false; bekliyor = !e.deger; if (e.deger) koy(e.deger); } else koy(s.yazi); }
  return g;
}
const SELAM = /^(?:tabii|elbette|iste|harika|buyur|memnuniyetle|hazir|super)/, VEDA = /^(?:istersen|dilersen|begen|umarim|ister misin|baska bir|bunu |hangi)/, METIN_SOZU = /metn|metin|senaryo|sahne|video|hazir|asagida|versiyon|surum|uyarla|yazabilirim|yapabilirim|cevir|degistir|kisalt/;
/** Sohbetin başa ve sona koyduğu söz konuşmaya girmez. */
function sohbetSozuAt(l: string[]): string[] {
  let y = l; const bas = y[0]; if (bas && y.length > 1 && bas.length < 220 && (/:$/.test(bas) || (SELAM.test(yalin(bas)) && METIN_SOZU.test(yalin(bas))))) y = y.slice(1);
  const son = y.at(-1); if (son && y.length > 1 && son.length < 320 && VEDA.test(yalin(son)) && METIN_SOZU.test(yalin(son))) y = y.slice(0, -1); return y;
}

/** Tablo: "|" ile veya sayfadan kopyalanınca sekmeyle ayrılır. */
export function tabloOku(m: string): string[][] | null {
  const satir = m.split('\n').map((x) => x.trim()), boru = satir.filter((x) => (x.match(/\|/g) ?? []).length >= 2), sekme = m.split('\n').filter((x) => x.includes('\t'));
  const l = boru.length > 2 ? boru.map((x) => x.replace(/^\||\|$/g, '').split('|')) : sekme.length > 2 ? sekme.map((x) => x.split('\t')) : null; if (!l) return null;
  const t = l.map((x) => x.map((y) => susSil(y.replace(/<br\s*\/?>/gi, ' ')))).filter((x) => !x.every((y) => /^:?-{2,}:?$/.test(y) || !y)), en = t[0]?.length ?? 0; return en > 1 && t.length > 1 ? t.filter((x) => x.length >= en - 1) : null;
}
function tablodan(m: string, isim: string): Bolum[] {
  const t = tabloOku(m); if (!t) return []; const [bas, ...l] = t, tur = bas!.map((x) => etiketi(x, isim)), uzunluk = (i: number) => l.reduce((n, x) => n + (x[i]?.length ?? 0), 0); let soz = tur.indexOf('soz');
  if (soz < 0) soz = bas!.map((_, i) => i).filter((i) => !tur[i]).sort((a, b) => uzunluk(b) - uzunluk(a))[0] ?? -1; const gorsel = tur.indexOf('gorsel'); return l.map((x) => ({ narration: sozTemizle(x[soz] ?? ''), visual: x[gorsel] ?? '' })).filter((x) => x.narration);
}
/** Paragrafları sırasını bozmadan, boyları birbirine yakın bölümlere toplar. */
function topla(l: readonly string[]): string[] {
  const toplam = l.reduce((n, x) => n + x.length, 0), n = Math.max(Math.min(l.length, PARAGRAF_BOLUMU), Math.ceil(toplam / OKUNAN)), y: string[] = []; let gecen = 0;
  for (const x of l) { const yeni = !y.length || (y.length < n && gecen + x.length / 2 >= (toplam * y.length) / n); if (yeni) y.push(x); else y.push(`${y.pop()} ${x}`); gecen += x.length; } return y;
}
function duzYazi(m: string, isim: string): Senaryo {
  const y: Senaryo = { character: '', style: '', scenes: tablodan(m, isim) }; if (y.scenes.length) return y; const l = satirla(m), b = basliklar(l);
  if (b.length) {
    const on = govdeOku(l.slice(0, b[0]!.no), isim, false); y.character = on.karakter; y.style = on.tarz;
    b.forEach(({ no, kalan }, i) => { const son = i === b.length - 1, g = govdeOku(l.slice(no + 1, b[i + 1]?.no), isim, true), e = kalan ? etiketAl(kalan, isim) : null, l2 = son && g.sozler.length > 1 ? sohbetSozuAt(['', ...g.sozler]).filter(Boolean) : g.sozler, bas = e ? (e.tur === 'soz' ? e.deger : '') : /* başlıkta kalan söz, altında konuşma yoksa konuşmanın kendisidir; cümleyse yine söylenir */ kalan && (!l2.length || /[.!?…]["”]?$/.test(kalan)) ? kalan : ''; y.scenes.push({ narration: [sozTemizle(bas), ...l2].filter(Boolean).join(' '), visual: [e?.tur === 'gorsel' ? e.deger : '', ...g.gorseller].filter(Boolean).join(' ') }); y.style ||= g.tarz; });
    y.scenes = y.scenes.filter((x) => x.narration); if (y.scenes.length) return y;
  }
  const g = govdeOku(l, isim, false); y.character = g.karakter; y.style = g.tarz; const sozler = sohbetSozuAt(g.sozler);
  y.scenes = g.gorseller.length > 1 && g.gorseller.length === sozler.length ? sozler.map((x, i) => ({ narration: x, visual: g.gorseller[i]! })) : topla(sozler).map((x, i) => ({ narration: x, visual: i ? '' : g.gorseller.join(' ') })); return y;
}

// ---- Bölümlere sığdırma ----
/** Cümle sınırından, o da yoksa boşluktan böler. */
function bol(x: string, enCok: number): string[] {
  if (x.length <= enCok) return [x]; const cumleler = (x.match(/[^.!?…]+(?:[.!?…]+["”’)]*|$)\s*/g) ?? [x]).flatMap((c) => { const y: string[] = []; let k = c; while (k.length > enCok) { const i = k.lastIndexOf(' ', enCok), n = i > 0 ? i : enCok; y.push(k.slice(0, n)); k = k.slice(n); } y.push(k); return y; }), parca = Math.ceil(x.length / enCok), hedef = Math.min(enCok, x.length / parca), y: string[] = [];
  for (const c of cumleler) { const son = y.at(-1); if (son !== undefined && son.length + c.length <= enCok && son.length + c.length / 2 <= hedef) y[y.length - 1] = son + c; else y.push(c); } return y.map((z) => z.trim()).filter(Boolean);
}
const kisalt = (x: string, enCok: number) => { const y = susSil(x); return y.length <= enCok ? y : bol(y, enCok)[0]!; };
function sigdir(s: Senaryo): Senaryo {
  const l = s.scenes.flatMap((x) => bol(tirnakSil(susSil(x.narration)), OKUNAN).map((narration, i): Bolum => ({ narration, visual: i ? '' : kisalt(x.visual, SINIR.metin) }))).filter((x) => x.narration);
  while (l.length > EN_COK_SAHNE) { let k = 0; for (let i = 1; i < l.length - 1; i++) if (l[i]!.narration.length + l[i + 1]!.narration.length < l[k]!.narration.length + l[k + 1]!.narration.length) k = i; const [a, b] = l.splice(k, 2) as [Bolum, Bolum], narration = `${a.narration} ${b.narration}`; if (narration.length > SINIR.anlati) throw new ArsHata('ARS-403'); l.splice(k, 0, { narration, visual: a.visual || b.visual }); }
  return { character: kisalt(s.character, SINIR.metin), style: kisalt(s.style, SINIR.metin), scenes: l };
}

/** Karakterin söyleyeceği yazıda koddan kalan işaret. Böyle bir cevap videoya girmez. */
const KOD_KALANI = /[{}]|\\["[\]]|["“”][\p{L}_]{2,20}["“”]\s*:|&#x?[0-9a-f]+;|```/iu;

/** Yapıştırılan cevabı bölümlere ayırır. isim: kahramanın adı, "Pamuk: Merhaba" satırındaki konuşan. */
export function cevapOku(metin: string, isim = ''): Senaryo {
  if (new TextEncoder().encode(metin).length > EN_COK) throw new ArsHata('ARS-403'); const m = sorudanAyir(metin), v = jsonBul(m), t = kacisCoz(m), kod = /[{[]\s*["“”{]/.test(t);
  const s = ayriBolumler(t) ?? (v !== undefined ? jsondan(v) : null) ?? (kod ? alanTara(t) : null) ?? (kod ? null : duzYazi(t.replace(/https?:\/\/\S+/g, ''), isim)), y = s && sigdir(s); if (!y || !anlamli(y.scenes.map((x) => x.narration).join(' ')) || y.scenes.some((x) => KOD_KALANI.test(x.narration) || KOD_KALANI.test(x.visual))) throw new ArsHata('ARS-401'); return y;
}
