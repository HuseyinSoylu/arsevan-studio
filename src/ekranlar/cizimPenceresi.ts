/** "Kolları ayrı çizilmiş resimlerim var": parçalara ayrılmış PNG katmanları ve Gemini anahtarıyla çizim. */
import { dosyaSec, dugme, h, katli, kimlik } from '../dom.ts';
import { ArsHata } from '../hatalar.ts';
import { eklemTahmin, eksikParcalar, parcaTahmin } from '../ice-al/katman.ts';
import { type AcikPng, doluBolge, pngAc } from '../ice-al/png.ts';
import { karakterIstemi, katmanIstemi } from '../ice-al/sohbet.ts';
import { type Katman, PARCALAR, type ParcaAdi } from '../ortak.ts';
import { type Baglam, duyuru, geriKoy } from './ortak.ts';
import { pencere } from './pencere.ts';
import { geminiKutusu, sohbetKutusu } from './yapayZeka.ts';

interface Satir { dosya: Blob; ad: string; png: AcikPng; parca: ParcaAdi | ''; kutu: ReturnType<typeof doluBolge>; x: number; y: number }
const adlar = (l: ParcaAdi[]) => l.map((p) => PARCALAR[p].ad.toLocaleLowerCase('tr')).join(', ');
/** tekResim: Gemini'den gelen resmi, kullanıcının seçtiği resimle aynı yola sokar. */
export function cizimPenceresi(b: Baglam, tekResim: (f: File) => Promise<void>, konunca: () => void, ad: () => string) {
  const { d } = b, bilgi = duyuru(), tablo = h('div', {}); let satirlar: Satir[] = [];
  pencere('Parçalı çizim yükle', (kapat) => {
    async function katmanAc(l: File[]) { satirlar = await Promise.all(l.slice(0, 20).map(async (f) => { const png = await pngAc(f).catch((h: unknown) => { throw h instanceof ArsHata ? new ArsHata(h.kod, `${f.name}. ${h.ayrinti}`) : h; }); return { dosya: f, ad: f.name, png, parca: parcaTahmin(f.name), kutu: doluBolge(png), x: 0.5, y: 0.5 }; }));
      const ilk = satirlar[0]!.png; if (satirlar.some((s) => s.png.en !== ilk.en || s.png.boy !== ilk.boy)) { satirlar = []; tablo.replaceChildren(); throw new ArsHata('ARS-405', 'Bütün parçalar aynı ölçüde olmalı. Çizim programında hepsini aynı sayfadan kaydet.'); } for (const s of satirlar) { if (s.parca && satirlar.some((x) => x !== s && x.parca === s.parca && satirlar.indexOf(x) < satirlar.indexOf(s))) s.parca = ''; tahmin(s); } ciz(); }
    const tahmin = (s: Satir) => { if (s.parca) Object.assign(s, eklemTahmin(s.parca, s.kutu)); };
    function kucuk(s: Satir): HTMLCanvasElement { const t = h('canvas', { width: 96, height: 96, 'aria-hidden': 'true' }), c = t.getContext('2d')!, z = 96 / Math.max(s.png.en, s.png.boy), en = s.png.en * z, boy = s.png.boy * z, x = (96 - en) / 2, y = (96 - boy) / 2; c.drawImage(s.png.resim, x, y, en, boy); if (s.parca) { c.fillStyle = '#e0a32e'; c.strokeStyle = '#1e1f26'; c.lineWidth = 2; c.beginPath(); c.arc(x + s.x * en, y + s.y * boy, 5, 0, 7); c.fill(); c.stroke(); } return t; }
    function ciz() {
      const e = eksikParcalar(satirlar.map((s) => s.parca));
      tablo.replaceChildren(h('h3', {}, 'Hangi resim hangi parça?'), h('ul', { sinif: 'katmanlar' }, ...satirlar.map((s) => {
        const id = kimlik('parca'), sec = h('select', { id, onchange: () => { const p = sec.value as ParcaAdi | ''; for (const x of satirlar) if (x !== s && p && x.parca === p) x.parca = ''; s.parca = p; tahmin(s); ciz(); document.getElementById(tablo.querySelectorAll('select')[satirlar.indexOf(s)]!.id)?.focus(); } }, h('option', { value: '' }, 'Kullanma'), ...(Object.keys(PARCALAR) as ParcaAdi[]).map((p) => h('option', { value: p, selected: p === s.parca }, PARCALAR[p].ad))); let resim = kucuk(s);
        const kaydir = (ad: string, k: 'x' | 'y') => { const kid = kimlik('eklem'), g = h('input', { id: kid, type: 'range', min: 0, max: 1, step: 0.005, oninput: () => { s[k] = Number(g.value); const y = kucuk(s); resim.replaceWith(y); resim = y; } }); g.value = String(s[k]); return h('div', { sinif: 'kaydir' }, h('label', { for: kid }, ad), g); };
        return h('li', {}, resim, h('div', {}, h('label', { for: id }, s.ad), sec, s.parca && h('details', {}, h('summary', {}, 'Nereden dönsün?'), h('p', { sinif: 'not' }, 'Sarı nokta, parçanın döndüğü yerdir.'), kaydir('Sağa sola', 'x'), kaydir('Yukarı aşağı', 'y'))));
      })), e.gerekli.length ? h('p', { sinif: 'uyari', role: 'status' }, `Eksik: ${adlar(e.gerekli)}. Bunlar olmadan karakterin konuşamaz.`) : h('p', { sinif: 'not', role: 'status' }, 'Gövde, kafa ve ağız hazır.'), e.istege.length ? h('p', { sinif: 'not' }, `Olmayan parçalar: ${adlar(e.istege)}. Karakterin bunlar olmadan da konuşur, yalnız o yerler hareket etmez.`) : '', e.gerekli.length ? '' : dugme('Karakterim yap', () => void koy().catch(bilgi.hata), 'orta'));
    }
    async function koy() { const eski = d.proje.cizim, katmanlar: Katman[] = []; for (const s of satirlar) if (s.parca) katmanlar.push({ parca: s.parca, dosya: d.cizimDosyasi(s.dosya), ad: s.ad, en: s.png.en, boy: s.png.boy, x: s.x, y: s.y }); await d.cizimKoy({ tur: 'katman', katmanlar }, ad()); if (d.cizimHatasi) throw d.cizimHatasi; if (eski.tur !== 'hazir') geriKoy(b, 'Yeni karakter kondu.', () => { void d.cizimKoy(eski).then(b.tazele); }, 'Öncekine dön'); konunca(); kapat(); }
    return [h('p', {}, 'Çizim programında ayırdığın parçalar varsa hepsini birlikte seç. Her parça aynı boyutta, saydam bir PNG olmalı ve tam çizimdeki yerinde durmalı.'), h('div', { sinif: 'sira' }, dosyaSec('Parçaları seç', '.png,image/png', (l) => { bilgi.yaz(null); katmanAc(l).catch(bilgi.hata); }, 'orta', true)), bilgi.yer, tablo,
      katli('Parçaları ChatGPT’ye çizdir', sohbetKutusu(katmanIstemi(d.proje))), geminiKutusu('karakter', () => karakterIstemi(d.proje), async (s) => { await tekResim(new File([s as Blob], 'Gemini çizimi')); kapat(); })];
  }, () => b.tazele());
}
