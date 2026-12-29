/** Sohbetten yapıştırılan cevaplar. Metinler uydurmadır. */
import { describe, expect, it } from 'vitest';
import { cevapOku, kacisCoz } from '../src/ice-al/cevap.ts';
import { kurguOku } from '../src/ice-al/kurguJson.ts';
import { senaryoKoy } from '../src/ice-al/senaryoJson.ts';
import { kurguIstemi, senaryoIstemi } from '../src/ice-al/sohbet.ts';
import { EN_COK_SAHNE, projeCoz, SINIR } from '../src/ortak.ts';

const SOZ = ['Şemsiyemi otobüste unuttum. Yağmur da tam o an başladı.', 'Durakta bir amca kendi şemsiyesini uzattı.', 'Meğer o da benim şemsiyemmiş.'], YER = ['Yağmurlu bir durak, solda bank', 'Aynı durak, yerde su birikintisi', 'Boş otobüs, camda damlalar'];
const S = { character: 'Pamuk', style: 'Suluboya', scenes: SOZ.map((narration, i) => ({ narration, visual: YER[i]! })) }, J = JSON.stringify(S, null, 2), sozler = (m: string, isim = 'Pamuk') => cevapOku(m, isim).scenes.map((x) => x.narration), yerler = (m: string) => cevapOku(m).scenes.map((x) => x.visual);
/** Sohbet uygulamasından kopyalanırken bozulan hâl: satır sonunda "\", satır başında "&#x20;". */
const kacisli = (m: string) => m.split('\n').map((x) => x.replace(/^ +/, (b) => `&#x20;${' '.repeat(b.length)}`).replace(/([_*[\]])/g, '\\$1')).join('\\\n');

describe('sohbetin cevabı bölümlere ayrılır', () => {
  it.each([
    ['JSON', J], ['kod kutulu JSON', `İşte metnin:\n\`\`\`json\n${J}\n\`\`\`\nİstersen kısaltabilirim.`], ['kıvrık tırnaklı JSON', J.replace(/"/g, (_t, i: number) => (i % 2 ? '“' : '”'))], ['sonunda virgül kalan JSON', J.replace(/\n(\s*)([}\]])/g, ',\n$1$2')], ['Markdown kaçışlı JSON', kacisli(J)], ['alıntı olarak kopyalanan JSON', J.replace(/^/gm, '> ')], ['yalnız sahne listesi', JSON.stringify(S.scenes)], ['Türkçe alan adları', JSON.stringify({ sahneler: S.scenes.map((x) => ({ söz: x.narration, görsel: x.visual })) })],
    ['istediğimiz biçim', SOZ.map((x, i) => `Sahne ${i + 1}\nSöz: ${x}\nGörsel: ${YER[i]}`).join('\n\n')],
    ['kalın başlık ve süre', `Tabii! İşte üç sahnelik metnin:\n\n${SOZ.map((x, i) => `### 🎬 **Sahne ${i + 1}: Yağmur (${i * 5}–${i * 5 + 5} sn)**\n\n**Görsel:** ${YER[i]}\n\n**Anlatıcı:** "${x}"\n\n**Müzik:** Hafif piyano`).join('\n\n---\n\n')}\n\nİstersen bu metni daha komik hâle çevirebilirim.`],
    ['konuşanın adıyla', SOZ.map((x, i) => `**${i + 1}. Sahne – Durak**\n*Görsel:* ${YER[i]}\n*Pamuk:* “${x}”`).join('\n\n')],
    ['tablo', `| Sahne | Süre | Görsel | Söz |\n|---|---|---|---|\n${SOZ.map((x, i) => `| ${i + 1} | 5 sn | ${YER[i]} | ${x} |`).join('\n')}`],
    ['sayfadan kopyalanan tablo', `Sahne\tGörüntü\tKonuşma\n${SOZ.map((x, i) => `${i + 1}\t${YER[i]}\t${x}`).join('\n')}`],
    ['satır sonları kaybolmuş', SOZ.map((x, i) => `Sahne ${i + 1}: Görsel: ${YER[i]}. Söz: ${x}`).join(' ').replace(/\. Söz/g, '. Söz')],
  ])('%s', (_ad, m) => { expect(sozler(m)).toEqual(SOZ); expect(yerler(m.replace(/Pamuk:/g, 'Söz:')).map((x) => x.replace(/\.$/, ''))).toEqual(YER); });
  it.each([
    ['numaralı', SOZ.map((x, i) => `${i + 1}. ${x}`).join('\n')], ['numaralı ve başlıklı', SOZ.map((x, i) => `${i + 1}. Yağmur\n${x}`).join('\n\n')], ['başlıkta kalan söz', SOZ.map((x, i) => `Bölüm ${i + 1}: ${x}`).join('\n')], ['yönergeli', SOZ.map((x, i) => `Sahne ${i + 1}\n(Kameraya bakar.) ${x}`).join('\n')], ['paragraf', `Tabii, işte videonun metni:\n\n${SOZ.join('\n\n')}\n\nDilersen metni kısaltabilirim.`], ['giriş, gelişme, sonuç', ['Giriş', 'Gelişme', 'Sonuç'].map((x, i) => `**${x}**\n${SOZ[i]}`).join('\n\n')], ['kendi başlıklarıyla', ['Durak', 'Amca', 'Şemsiye'].map((x, i) => `## ${x}\n${SOZ[i]}`).join('\n\n')], ['Markdown kaçışlı yazı', kacisli(SOZ.map((x, i) => `**Sahne ${i + 1}**\n${x}`).join('\n'))],
  ])('%s yazı', (_ad, m) => expect(sozler(m)).toEqual(SOZ));
  it('tek paragraf tek bölüm olur', () => expect(sozler(SOZ.join(' '))).toEqual([SOZ.join(' ')]));
  it('çok paragraf üç bölümde toplanır, sırası bozulmaz', () => { const l = Array.from({ length: 7 }, (_, i) => `Bugün ${i + 1}. kez markete gittim.`), y = sozler(l.join('\n\n')); expect(y).toHaveLength(3); expect(y.join(' ')).toBe(l.join(' ')); });
  it('bir kayda sığmayan bölüm cümle sınırından ayrılır; bölüm sayısı sınırı aşmaz', () => {
    const uzun = Array.from({ length: 40 }, (_, i) => `Bu uzun hikâyenin ${i + 1}. cümlesi burada.`).join(' '), y = sozler(`Sahne 1\n${uzun}\n\nSahne 2\nBitti gitti.`); expect(y.length).toBeGreaterThan(2); expect(y.join(' ')).toBe(`${uzun} Bitti gitti.`); for (const x of y) { expect(x.length).toBeLessThanOrEqual(800); expect(x).toMatch(/\.$/); }
    const cok = sozler(Array.from({ length: 9 }, (_, i) => `Sahne ${i + 1}\nBu da ${i + 1}. söz.`).join('\n')); expect(cok).toHaveLength(EN_COK_SAHNE); expect(cok.join(' ')).toContain('Bu da 9. söz.'); expect(() => cevapOku('Çok uzun bir söz. '.repeat(SINIR.anlati))).toThrow('ARS-403');
  });
  // Sohbet üç bölümü ayrı ayrı kod olarak yazınca ve kopyalarken bütün işaretlerin önüne "\\" gelince
  const AYRI = SOZ.map((soz, i) => JSON.stringify({ sahne: i + 1, soz, gorsel: YER[i] }, null, 2));
  it.each([
    ['ayrı ayrı', AYRI.join('\n')], ['ayrı ayrı ve kaçışlı', AYRI.join('\n').replace(/["{}]/g, '\\$&').replace(/^\\\{$/gm, '\\{&#x20;').replace(/^ {2}/gm, '&#x20; ')], ['yalnız tırnakları kaçışlı', J.replace(/"/g, '\\"')], ['ayrı kod kutularında', AYRI.map((x, i) => `Sahne ${i + 1}:\n\`\`\`json\n${x}\n\`\`\``).join('\n\n')], ['yazı içine alınmış', JSON.stringify(J)], ['arasında başlık olan', AYRI.map((x, i) => `**Sahne ${i + 1}**\n${x}`).join('\n\n')],
  ])('%s JSON üç bölüm olur', (_ad, m) => { expect(sozler(m)).toEqual(SOZ); expect(yerler(m)).toEqual(YER); });
  it.each([['kaçışlı ve tanınmayan kod', '\\{ \\"sahne\\": 1, \\"repligi\\": \\"Şemsiyemi unuttum.\\" \\}'], ['süslü ayraçlı yazı', 'Sahne 1: {Şemsiyemi otobüste unuttum.}\nSahne 2: {Yağmur başladı.}'], ['alan adı kalan yazı', 'Sahne 1\nsoz = "sahne": Şemsiyemi unuttum.\nSahne 2\nYağmur da başladı.'], ['kaçışlı tırnak', 'Şemsiyem \\"nerede\\" diye sordum. Kimse bilmedi.']])('%s kod olarak kalırsa eklenmez', (_ad, m) => { let y: string[] = []; try { y = sozler(m); } catch (x) { expect(String(x)).toContain('ARS-401'); } expect(y.join(' ')).not.toMatch(/[{}]|\\|"\p{L}+"\s*:/u); });
  it('yarım kalan JSON’dan tamamlanan sözler alınır', () => expect(sozler(J.slice(0, J.indexOf('Meğer')))).toEqual(SOZ.slice(0, 2)));
  it('yazıdaki gerçek ters eğik çizgi, "&" ve tırnak yerinde kalır', () => { const m = 'Ali & Veli C:\\Kayıt\\yeni klasörüne baktı. "Yok" dedi.'; expect(sozler(m)).toEqual([m]); expect(sozler(JSON.stringify({ scenes: [{ narration: m }] }))).toEqual([m]); expect(kacisCoz('A \\_ B')).toBe('A \\_ B'); });
  it('cümlenin içindeki "bölüm" sözü başlık sayılmaz', () => { const m = 'Bir bölüm daha izledim. Sonra uyudum.\n\nİkinci bölüm çok kötüydü. Sahne boştu.'; expect(sozler(m).join(' ')).toBe(m.replace('\n\n', ' ')); });
  it.each([['boş', '  \n'], ['tek söz', 'tamam'], ['yalnız adres', 'https://chatgpt.com/c/1234 '], ['yarım JSON', '{"character": yarım'], ['sözsüz JSON', '{"a":1}'], ['sayılar', '1. 2. 3.']])('%s cevap eklenmez, ne yapılacağı söylenir', (_ad, m) => expect(() => cevapOku(m)).toThrow('ARS-401'));
  it('bizim sorumuz yapıştırılınca söylenir; altında cevap varsa cevap alınır', () => { const p = projeCoz({ konu: 'Kayıp şemsiye', karakter: { ad: 'Pamuk' } }, 'x'.repeat(10)); for (const x of [senaryoIstemi(p), senaryoIstemi(p, true), senaryoIstemi(p).slice(60), 'AGENTS.md dosyasını oku. Hikâyemi anlatacağım, konuşma metnini yaz.']) expect(() => cevapOku(x)).toThrow('ARS-407'); expect(sozler(`${senaryoIstemi(p)}\n\n${SOZ.map((x, i) => `Sahne ${i + 1}\nSöz: ${x}`).join('\n')}`)).toEqual(SOZ); });
  it('istenen metin okunur yazıdır; tarif edilmeyen yer eskisini silmez', () => { const p = projeCoz({ sahneler: [{ gorsel: 'Eski yer' }], tarz: { not: 'Eski tarz' } }, 'x'.repeat(10)); expect(senaryoIstemi(p)).not.toMatch(/JSON|[{}]|belirtilmedi/); senaryoKoy(p, cevapOku(SOZ.join('\n\n'))); expect(p.sahneler.map((x) => x.gorsel)).toEqual(['Eski yer', '', '']); expect(p.tarz.not).toBe('Eski tarz'); });
});

describe('sohbetin kurgusu', () => {
  const C = [{ metin: 'Şemsiyemi unuttum.', basMs: 0, sonMs: 1500 }, { metin: 'Yağmur başladı.', basMs: 1500, sonMs: 3000 }], beklenen = [{ no: 0, duzen: { kadraj: 'yakin', hareket: 'dusun', gecis: 'kesme', efekt: 'yok', vurgu: 'Şemsiyemi', yer: 'yan', tarif: '' } }, { no: 1, duzen: { kadraj: 'orta', hareket: 'anlat', gecis: 'kagit', efekt: 'ruzgar', vurgu: '', yer: 'tam', tarif: 'Islak bir durak' } }], satirlar = ['1. Kamera: yakın | Hareket: düşün | Geçiş: kesme | Vurgu: Şemsiyemi | Efekt: yok | Görsel: yok', '2. Kamera: orta | Hareket: anlat | Geçiş: kağıt | Vurgu: yok | Efekt: rüzgar | Görsel: Islak bir durak (tam)'];
  const json = JSON.stringify({ cumleler: [{ no: 1, kamera: 'yakin', hareket: 'dusun', gecis: 'kesme', vurgu: 'Şemsiyemi', efekt: 'yok', gorsel: null }, { no: 2, kamera: 'orta', hareket: 'anlat', gecis: 'kagit', vurgu: '', efekt: 'ruzgar', gorsel: { tarif: 'Islak bir durak', yer: 'tam' } }] }, null, 1);
  it.each([['istediğimiz biçim', satirlar.join('\n')], ['kalın ve altı altına', satirlar.map((x) => x.replace(/^(\d)\. /, '**$1.**\n- ').replace(/ \| /g, '\n- ').replace(/(\p{L}+):/gu, '**$1:**')).join('\n\n')], ['tablo', `| No | Kamera | Hareket | Geçiş | Vurgu | Efekt | Görsel |\n|---|---|---|---|---|---|---|\n| 1 | Yakın | Düşün | Kesme | Şemsiyemi | Yok | - |\n| 2 | Orta | Anlat | Kağıt | - | Rüzgar | Islak bir durak (tam) |`], ['JSON', json], ['Markdown kaçışlı JSON', kacisli(json)], ['sonunda virgül kalan JSON', json.replace(/\n(\s*)([}\]])/g, ',\n$1$2')]])('%s okunur', (_ad, m) => expect(kurguOku(m, 2)).toEqual(beklenen));
  it('yarım kalan cevapta tamam olan cümleler alınır, sorumuz tanınır', () => { expect(kurguOku(json.slice(0, json.lastIndexOf('gorsel')), 2)).toEqual(beklenen.slice(0, 1)); expect(kurguIstemi(C)).not.toContain('JSON'); expect(() => kurguOku(kurguIstemi(C), 2)).toThrow('ARS-407'); expect(kurguOku(`${kurguIstemi(C)}\n${satirlar.join('\n')}`, 2)).toEqual(beklenen); expect(() => kurguOku('Kurgun çok güzel olmuş.', 2)).toThrow('ARS-401'); });
});
