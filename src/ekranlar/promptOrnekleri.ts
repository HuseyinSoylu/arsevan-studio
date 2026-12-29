import { h, kimlik } from '../dom.ts';
import { arkaPlanIstemi, karakterIstemi, katmanIstemi, senaryoIstemi } from '../ice-al/sohbet.ts';
import type { Baglam } from './ortak.ts';
import { sohbetKutusu } from './yapayZeka.ts';

const ornekler = {
  sevket: {
    ad: 'Şevket', gorunus: 'Orta yaşlı, gri tekir bir kedi. Kırışık krem gömlek, gevşek lacivert kravat ve lacivert pantolon giyiyor.',
    huy: 'Sabırlı ve yorgun. Aksilikleri ciddi bir yüzle anlatıyor.',
    konu: 'Şevket işe erken gitmek için saatini on dakika ileri alıyor. Saatin ileri olduğunu bildiği için yine geç kalıyor.',
    mekan: 'Akşam vakti bir oturma odası. Solda koltuk ve pencere, sağda ayaklı lamba var.',
  },
  at: {
    ad: 'Doru', gorunus: 'Kestane rengi bir at. Yelesi sarı ve dağınık. Mavi gömlek, kırmızı önlük ve gri pantolon giyiyor.',
    huy: 'İyi niyetli ve dalgın. İşini severek yapıyor, bir ayrıntıyı hep kaçırıyor.',
    konu: 'Doru dükkânı erkenden açıyor ve bütün gün müşteri bekliyor. Akşam kapıdaki “Kapalı” yazısını çevirmediğini görüyor.',
    mekan: 'Küçük bir dükkân. Solda raflar, sağda üstünde kasa duran bir tezgâh var.',
  },
};

/** Örnekleri denemek açık projenin karakterini veya sahnelerini değiştirmez. */
export function promptOrnekleri(b: Baglam): HTMLElement {
  const tipler = ['Karakter çizimi', 'Hareketli parçalar', 'Üç bölümlük metin', 'Arka plan'];
  const sec = (ad: string, liste: string[]) => {
    const id = kimlik('ornek');
    const menu = h('select', { id }, ...liste.map((metin) => h('option', {}, metin)));
    return { menu, alan: h('div', { sinif: 'alan' }, h('label', { for: id }, ad), menu) };
  };
  const kim = sec('Kiminle deneyelim?', ['Kendi karakterim', 'Memur kedi', 'Dükkâncı at']);
  const ne = sec('Ne hazırlayacaksın?', tipler);
  const sonuc = h('div');
  function yenile() {
    const p = structuredClone(b.d.proje);
    const ornek = Object.values(ornekler)[kim.menu.selectedIndex - 1];
    if (ornek) {
      const { ad, gorunus, huy, konu, mekan } = ornek;
      p.karakter = { ...p.karakter, ad, gorunus, huy };
      p.konu = konu;
      p.tarz.not = 'Yetişkinler için bir çizgi roman gibi, düz ve mat renklerle.';
      p.sahneler[0]!.gorsel = mekan;
    }
    const adim = ne.menu.selectedIndex;
    const [ipucu, metin] = ([
      ['ChatGPT’ye yapıştır. Çıkan resmi indir, sonra “Resmi indirdim”e bas.', karakterIstemi(p)],
      ['Önce karakterinin resmini ChatGPT’ye ekle. Çıkan parçaları “Resmi getir” ekranındaki “Kolları ayrı çizilmiş resimlerim var” ile yükle.', katmanIstemi(p) + '\nEklediğim çizimi esas al. Renkleri ve oranları değiştirme. Parçaları kırpma. Gövdeye başı veya kolları tekrar çizme.'],
      ['“Ne anlatsın?” ekranında “Önce ne diyeceğimi yazayım”a, sonra “Yapay zekâ yazsın”a bas. Cevabı oradaki kutuya yapıştır.', senaryoIstemi(p)],
      ['Çıkan resmi “Arkasında ne olsun?” ekranında “Kendi resmim” ile koy.', arkaPlanIstemi(p, 0)],
    ] as const)[adim]!;
    sonuc.replaceChildren(h('p', { sinif: 'not' }, ipucu), sohbetKutusu(metin));
  }
  const kutu = h('details', {}, h('summary', {}, 'Örnek metinler'), h('p', { sinif: 'not' }, 'Örneği seçip metni kopyala. Seçimin videonu değiştirmez.'), kim.alan, ne.alan, sonuc);
  kutu.addEventListener('toggle', () => {
    if (!kutu.open) return;
    if (!kim.menu.selectedIndex && !b.d.proje.karakter.ad.trim() && !b.d.proje.karakter.gorunus.trim()) kim.menu.selectedIndex = 1;
    yenile();
  });
  kim.menu.onchange = ne.menu.onchange = yenile;
  const guncelle = () => { if (kutu.open && !kim.menu.selectedIndex) yenile(); };
  b.d.addEventListener('degisti', guncelle);
  b.cikista(() => b.d.removeEventListener('degisti', guncelle));
  return kutu;
}
