/** Sohbetlere ve Gemini'ye giden metinler. İkisi de aynı kaynaktan yazılır. */
import { CIZGILER, PARCALAR, type ParcaAdi, type Proje, RENKLER, SINIR } from '../ortak.ts';

export const SOHBETLER = [{ ad: 'ChatGPT', adres: 'https://chatgpt.com/' }, { ad: 'Gemini', adres: 'https://gemini.google.com/app' }] as const;
const kisi = (p: Proje) => Object.entries({ 'Konuşan karakter': p.karakter.ad, 'Görünüşü': p.karakter.gorunus, 'Huyu': p.karakter.huy }).filter(([, x]) => x.trim()).map(([ad, x]) => `${ad}: ${x.trim()}`).join('\n');
const tarz = (p: Proje) => `${CIZGILER[p.tarz.cizgi]} mürekkep çizgisi, ${RENKLER[p.tarz.renk].toLocaleLowerCase('tr')} renkler${p.tarz.not ? `. ${p.tarz.not}` : ''}`;

const SENARYO_BASI = 'Kısa ve dikey bir video için üç sahnelik Türkçe metin yaz.', KURGU_BASI = 'Dikey bir videonun kurgusunu yap.', SENARYO_KURALI = 'Karakter doğrudan izleyiciyle konuşur.';
/** Cevap yerine bizim metnimiz yapıştırılınca tanınsın diye. */
export const BIZIM_SOZLER = [SENARYO_BASI, SENARYO_KURALI, KURGU_BASI, 'AGENTS.md dosyasını oku', 'Tek bir karakteri tam boy çiz.'];
/** Metinlerimizin son sözleri; altında bir şey varsa cevaptır. */
export const SABLON_SONLARI = ['Görsel: ...', '"visual":"..."}]}', 'Görsel: yok\n(böyle devam et)', '"gorsel":null}]}'];
const SAHNE_JSON = `Cevabın yalnız aşağıdaki biçimde JSON olsun. Başka bir şey yazma. "visual", "character" ve "style" alanlarının her biri en çok ${SINIR.metin} karakter, "narration" alanı en çok ${SINIR.anlati} karakter olsun.

{"character":"...","style":"...","scenes":[{"narration":"...","visual":"..."},{"narration":"...","visual":"..."},{"narration":"...","visual":"..."}]}`;
/** json: Gemini anahtarıyla istenen cevap; kişi onu okumaz. Sohbetten düz yazı istenir. */
export const senaryoIstemi = (p: Proje, json = false): string => `${SENARYO_BASI}

Konu: ${p.konu || 'Karakterin gündelik hayatından küçük ve eğlenceli bir an'}
${kisi(p)}${json ? `\nÇizim tarzı: ${tarz(p)}` : ''}

Kurallar:
- ${SENARYO_KURALI} Her sahnenin sözü 1 veya 2 kısa cümledir.
- Sahneler aynı küçük olayı sırayla anlatır. İlk sahne kimin ne yaşadığını tanıtır. Son sahne olayı bir söz veya tepkiyle kapatır, hikâye yarıda kesilmiş gibi bitmez.
- ${json ? '"visual" alanında' : 'Görsel satırında'} yalnız mekânı ve nesneleri tarif et. Karakteri program ayrıca ekler.
- ${json ? SAHNE_JSON : `Cevabı düz yazı olarak, tam bu biçimde ver. Başka bir şey ekleme.

Sahne 1
Söz: ...
Görsel: ...

Sahne 2
Söz: ...
Görsel: ...

Sahne 3
Söz: ...
Görsel: ...`}`;

/** Tarif kutusunda örnek olarak görünür; kullanıcı isterse düğmeyle kutuya koyar. */
export const ORNEK_TARIF = 'İşten yeni çıkmış orta yaşlı bir kedi. Kırışık beyaz gömlek, gevşetilmiş lacivert kravat, koyu pantolon.';
/** Çizim dili ile programın istediği duruş metnin içindedir; kullanıcı yalnız kahramanını anlatır. */
export const karakterIstemi = (p: Proje): string => `Tek bir karakteri tam boy çiz. Yalnız bir resim ver: tek karakter, tek duruş. Farklı açılar, karakter sayfası veya yan yana denemeler çizme.

Karakter: ${p.karakter.gorunus.trim()}

Çizim: Yetişkinler için yapılmış bir çizgi romandan çıkmış gibi. Kalınlığı değişen siyah fırça mürekkebi çizgi, kenarları baskıdan çıkmış gibi hafif pürüzlü. Dış çizgi her yerde kapalı, hiçbir yerde boşluk yok. Renkler düz, mat ve en fazla dört tane. Üzerinde ince baskı greni. Kumaş kıvrımlarında ve çene altında kısa mürekkep taramaları. Renk geçişi, parlama, 3B görünüm ve sevimli çocuk çizgi filmi havası yok.

Duruş: Tarifte başka türlü yazmıyorsa insan gibi iki ayağının üstünde, insan boyunda ve insan oranlarında, omuzları hafif düşük. Gözleri yarı kapalı, ağzı kapalı, yüzü ciddi. Komik görünmeye çalışmıyor.

Kollar: Doğal duruşunda, iki yanda rahat. Eller görünüyor.

Kadraj: Dikey resim. Karakter tam önden ve baştan ayağa görünüyor, dört kenarda boşluk var.

Zemin: Karakterde hiç bulunmayan canlı ve tek bir düz renk, örneğin parlak yeşil veya pembe. Beyaz, gri veya krem değil. Zeminde gölge, eşya ve yazı yok.`;

export const katmanIstemi = (p: Proje): string => `${karakterIstemi(p)}

Sonra aynı karakteri, zemini saydam olacak biçimde parçalarına ayır. Her parçayı ayrı bir saydam PNG olarak ver. Bütün PNG'ler aynı ölçüde olsun ve her parça tam çizimdeki yerinde dursun. Parçalar:
${(Object.keys(PARCALAR) as ParcaAdi[]).map((k) => `- ${k}.png: ${PARCALAR[k].ad}${k === 'head' ? ' (gözler var, ağız ve kaşlar yok)' : ''}`).join('\n')}
Sağ ve sol, karakterin kendi sağı ve soludur.`;

/** Çizim dili kahramanınkiyle aynıdır, böylece mekân kahramana uyar. */
export const arkaPlanIstemi = (p: Proje, sahne: number): string => `Dikey bir video için boş bir mekân çiz. Yalnız bir resim ver.

Mekân: ${p.sahneler[sahne]?.gorsel.trim() || 'Sade bir oda'}

Çizim: Yetişkinler için yapılmış bir çizgi romandan çıkmış gibi. Kalınlığı değişen siyah fırça mürekkebi çizgi, kenarları baskıdan çıkmış gibi hafif pürüzlü. Renkler düz, mat ve en fazla dört tane. Üzerinde ince baskı greni. Gölgede kısa mürekkep taramaları. Renk geçişi, parlama ve 3B görünüm yok. Çizgiler ve renkler, öne gelecek karakterden daha sakin ve soluk.

Düzen: Kamera tam karşıdan, göz hizasından bakıyor. Zemin resmin alt beşte birinde başlıyor. Resmin orta yarısı yukarıdan aşağıya boş ve sade, eşyalar yalnız iki kenarda. Karakter ortaya gelecek.

Kadraj: Dikey, 9:16. İnsan, hayvan, karakter, yazı, tabela yazısı ve çerçeve kenarlığı yok.`;

/** Cümleler ve seçilebilecek değerler. Sohbet yalnız bunların arasından seçer. */
export const kurguIstemi = (cumleler: readonly { metin: string; basMs: number; sonMs: number }[]): string => `${KURGU_BASI} Bir çizgi karakter izleyiciyle konuşuyor. Aşağıda söylediği cümleler ve süreleri var.

${cumleler.map((c, i) => `${i + 1}. (${((c.sonMs - c.basMs) / 1000).toFixed(1)} sn) ${c.metin}`).join('\n')}

Her cümle için seç:
- Kamera: uzak (boydan), orta (belden yukarı) veya yakın (yüze yakın). Aynı kamera üst üste üç cümlede gelmesin, her cümlede de değişmesin.
- Hareket: anlat, selam (el sallar), düşün (elini çenesine götürür) veya bekle (elleri yanda durur).
- Geçiş: kesme (düz), kağıt (sayfa çevrilir), mürekkep (mürekkep siler) veya kay (kamera hızla kayar). Çoğu cümlede kesme olsun, diğerlerini yalnız yer veya konu değişince kullan.
- Vurgu: cümlede geçen ve altyazıda renkli yazılacak bir veya iki kelime. Gerekmiyorsa yok yaz.
- Efekt: yok, tik, pat, zil, yay, sayfa, fırça veya rüzgar. Bütün videoda en çok üç cümlede yok dışında bir şey seç.
- Görsel: çoğu cümlede yok. Söylenen şeyi göstermek anlatıma gerçekten yardım ediyorsa çizilecek tek nesneyi veya anı bir cümleyle anlat. Karakterin yanında duracaksa sonuna (yan), ekranı kaplayacaksa (tam) yaz. Bütün videoda en çok üç görsel olsun.

Cümleleri değiştirme. Cevabı düz yazı olarak, her cümle için tek satırda, tam bu biçimde ver. Başka bir şey ekleme.

1. Kamera: orta | Hareket: anlat | Geçiş: kesme | Vurgu: yok | Efekt: yok | Görsel: yok
(böyle devam et)`;

/** Bir cümlede girecek görselin tarifi. Çizim dili kahramanınkiyle aynıdır. */
export const gorselIstemi = (tarif: string, yer: 'yan' | 'tam'): string => `Bir videoda gösterilecek tek bir resim çiz.

Resimde ne var: ${tarif.trim() || 'Anlatılan nesne'}

Çizim: Yetişkinler için yapılmış bir çizgi romandan çıkmış gibi. Kalınlığı değişen siyah fırça mürekkebi çizgi, kenarları baskıdan çıkmış gibi hafif pürüzlü. Renkler düz, mat ve en fazla dört tane. Üzerinde ince baskı greni. Gölgede kısa mürekkep taramaları. Renk geçişi, parlama ve 3B görünüm yok.

Kadraj: ${yer === 'tam' ? 'Dikey, 9:16. Önemli olan şey resmin üst yarısında dursun, alt üçte biri sade kalsın.' : 'Kare. Önemli olan şey ortada ve büyük dursun, telefonda küçük görününce de anlaşılsın.'} Yazı, imza ve çerçeve kenarlığı yok.`;
