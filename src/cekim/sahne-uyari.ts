/** Yazıldığı gibi olmayan işleri söyler: hangi çekimde, ne oldu, nasıl düzelir. Video yine çıkar. */
import { type Aksama, type Oyun } from './sahne-plan.ts';
import { BEN, type Olan } from './sahne-tur.ts';

/** İşin kurgu dosyasındaki adı: "kutu al", "elSalla", "komsu yuru". */
const isAdi = (o: Olan): string => `"${o.esya ? `${o.esya} ${o.nasil || 'yer'}` : [o.kim === BEN ? '' : o.kim, o.yap || o.duygu || (o.bak && `bak ${o.bak}`) || 'yer'].filter(Boolean).join(' ')}"`;
function biri({ no, is, gec, neden, once, ad: engel }: Aksama): string {
  const ad = isAdi(is), cekim = `${no + 1}. çekim: `, bas = cekim + ad;
  if (neden === 'dolu') return `${bas} olmadı, elinde "${engel}" var. Önce bıraktır: { "esya": "${engel}", "nasil": "birak" }`; if (neden === 'ezildi') return `${bas} görünmedi, hemen ardından ${once ? isAdi(once.is) : 'başka iş'} geliyor. İkisini ayrı sözlere yaz.`;
  if (neden === 'agir') return `${cekim}"${is.esya}" taşınmayacak kadar büyük, yerinde kaldı. "boy" değerini "orta" yap.`; if (neden === 'kondu') return `${bas} için "${engel}" önce yere kondu, elleri doluydu. "${engel} birak" işini bir söz önceye yaz.`;
  if (neden === 'yerden') return `${cekim}"${is.esya}" arkadan çıkmayacak kadar büyük, yerde belirdi ve oradan alındı. Önceki sözde "kay" ile getir, bu sözde "al" yaz.`;
  if (neden === 'yuksek') return `${cekim}"${engel}" oturmak için çok yüksek, karakter yere oturdu. "boy" değerini küçült veya daha alçak bir eşyaya oturt.`;
  if (neden === 'gelmedi') return `${cekim}"${engel}" sahnede yokken konuşuyor, sözü anlatan karakter söyledi. Önce onu getir: { "kim": "${engel}", "yap": "yuru", "yer": "sag" }`;
  if (neden === 'yuz') return `${cekim}"${is.esya}" ${engel === BEN ? 'karakterin' : `"${engel}" kişisinin`} yüzünü kapatıyor. "yer" ile uzağa koy veya "boy" değerini küçült.`; if (gec === null) return `${bas} olmadı.`;
  const sn = (gec / 1000).toFixed(1).replace('.', ','); return once ? `${bas} bu söze sığmadı, ${sn} sn sonra oluyor. O sırada ${isAdi(once.is)} sürüyor. ${once.no ? `${isAdi(once.is)} işini bir söz önceye al veya ` : ''}${ad} işini bir söz sonraya yaz.` : `${bas} bu söze sığmadı, ${sn} sn sonra oluyor. ${engel ? 'Büyük eşyayı kaldırmak yürüyüşün üstüne 1 sn sürer' : 'Karakter oraya yetişemiyor'}. İşi bir söz önceye al veya yerini karaktere yaklaştır.`;
}
export const sahneUyarilari = (o: Pick<Oyun, 'aksayan'> | null | undefined): string[] => (o?.aksayan.length ? ['Yazıldığı gibi olmayan işler, video yine çıkar:', ...o.aksayan.map((x) => `  ${biri(x)}`)] : []);
