# İleri ayarlar

Video yapmak için bu sayfaya ihtiyacın yok. Buradaki iki yol "Resmi getir" ekranındadır. O ekrana gelmek için "Kim konuşsun?" ekranında "Kendi karakterim"e, sonra "Elimde resim var"a bas. "Kolları ayrı çizilmiş resimlerim var" düğmesi ikisini de açar.

## Parçalara ayrılmış çizim

Karakterini bir çizim programında parçalara ayırdıysan her parçayı aynı ölçüde, saydam PNG olarak kaydet. Her parça tam çizimdeki yerinde dursun.

| Dosya adı | Parça | Gerekli mi |
|---|---|---|
| `body.png` | Gövde | Evet |
| `head.png` | Kafa ve gözler, ağızsız ve kaşsız | Evet |
| `mouth.png` | Açık ağız | Evet |
| `upperArmR.png`, `upperArmL.png` | Üst kollar | Hayır |
| `forearmR.png`, `forearmL.png` | Ön kollar ve eller | Hayır |
| `browR.png`, `browL.png` | Kaşlar | Hayır |

Kolları ayrı parça olarak verirsen konuşurken oynarlar, vermezsen sabit dururlar. Sağ ve sol, karakterin kendi sağı ve soludur. Program dosya adından parçayı tahmin eder, sen düzeltirsin.

## Gemini API (isteğe bağlı)

Program bölümlerin metnini ve çizimi resmî Gemini API ile de isteyebilir. Bilgiler 29.12.2026 tarihinde Google'ın sayfalarından alındı.

| İş | Model | Ücret |
|---|---|---|
| Bölümlerin metni | `gemini-3.8-flash` | Ücretsiz katman var. Ücretli katmanda 1 milyon token için 1,50 USD girdi ve 7,50 USD çıktı (1 Ocak 2027'den geçerli fiyat) |
| Karakter ve arka plan çizimi | `gemini-nano-banana-3` | Ücretsiz katman yok. 1K görsel başına yaklaşık 0,034 USD |

- Sohbet aboneliği API ücretini karşılamaz.
- Her istekten önce gidecek metin, model ve en yüksek ücret görünür. Sen onaylamadan istek gitmez, istek kendiliğinden yinelenmez.
- Anahtar yalnız çalışan programın belleğinde durur. Program kapanınca silinir.
- İstekler `store: false` ile gider. Ses kaydın ve resimlerin gönderilmez.
- Ücretsiz katmanda Google, gönderilen metni ürünlerini geliştirmek için kullanabilir.
- Üretilen görsellerde Google'ın görünmeyen SynthID işareti bulunur.
- Bu bağlantı yalnız sahte bir sunucuyla sınandı. Gerçek anahtarla henüz denenmedi.

Kaynaklar: [Interactions API](https://aistudio.google.com/docs/interactions-overview), [görsel üretimi](https://aistudio.google.com/docs/image-generation), [fiyatlar](https://aistudio.google.com/docs/pricing), [hata kodları](https://aistudio.google.com/docs/api-errors).
