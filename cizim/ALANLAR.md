# Karakter dosyasının alanları

Yalnız `ad`, `renk.ten` ve `bas.tip` zorunludur. Yazmadığın alanın varsayılanı vardır. Her bölüm `export const <bölüm> = ...` diye yazılır.

En yakın örneği kopyalayıp değiştir:
- `cizim/ornek/at/karakter.mjs`: uzun burun, yele, önlük, cepte kalem
- `cizim/ornek/sevket/karakter.mjs`: kısa burun (kedi), gömlek, kravat
- `cizim/ornek/deve/karakter.mjs`: uzun boyun, elle çizilmiş saç, yelek, şalvar
- Keçi: hazır dosyası yok, `bas` için `{ tip: 'kisa-burun', yanak: 'dar', sakal: 'uzun', killar: '#f4f0e6' }`, `boynuz` için `{ tip: 'keci' }` yaz. `kulak.tip` yazma, kulağı kendiliğinden yana sarkar.

## Bölümler

- `ad`: `'Şevket'`
- `stil`: `'murekkep'`, `'temiz'`, `'kalem'`, `'keceli'` veya `{ tarz, kontur, agirlik, titreme, doku, tuy, tarama, golge, murekkep }`
  - `kontur` 2-14 çizgi kalınlığı, `agirlik` 0-4 sağ alttaki kalınlaşma, `titreme` 0-14, `doku` 0-2 kâğıt dokusu, `tuy` 0-2, `tarama` 0-2, `golge` 0-1, `murekkep` çizgi rengi
- `renk`: `{ ten, tenG, tenA, tuyC, goz, gozAki, agiz, dil, dis, tirnak }`
  - `ten` derinin veya tüyün rengi, `tenG` gölgesi, `tenA` açığı, `tuyC` tüy çizgisi
- `oran`: `{ bas, boyun, boyunBoy, omuz, bel, etek, govde, kol, bacak, bacakEn, ayak }`. 1 olağan ölçüdür. Sınırlar: bas 0.75-1.3, boyun 0.6-1.4, boyunBoy 0.6-2.2, omuz 0.75-1.4, bel 0.7-1.5, etek 0.75-1.5, govde 0.75-1.2, kol 0.75-1.35, bacak 0.5-1.1, bacakEn 0.7-1.35, ayak 0.8-1.35.
  - `boyun` boynun eni, `boyunBoy` boyu, `kol` kolun kalınlığı, `bacak` bacağın boyu
  - Kâğıda sığmayan karakterin bacağı kendiliğinden kısalır.
- `bas`: `{ tip, deri, kafa, sakal, killar }` ve tipin kendi alanları. `deri`: `'tuylu'` veya `'duz'`. `kafa`: başın kenarını kendin çizmek istersen nokta listesi (insan ve kisa-burun).
  - `sakal` her baş tipinde vardır: yok, kisa, uzun, keci (yalnız çenede). `killar` sakal ve bıyık rengi. Sakalı elle çizme, ağzı kapatır.
  - `tip: 'insan'`: `yuz` oval, yuvarlak, koseli, sivri. `burun` normal, kucuk, buyuk, kemerli, yuvarlak. `burunRenk`. `sakal: 'kirli'` tıraşı uzamış yüzdür. `biyik` yok, ince, pala, gur. `cizgiler` 0-2 yaş çizgisi. `allik` renk.
  - `tip: 'kisa-burun'` (kedi, ayı): `yanak` tuylu, yuvarlak, dar. `burun` ucgen, iri, domuz. `burunRenk`. `agizCevre` renk. `biyik` yok, kedi, ince, pala, gur. `desen` yok, cizgili, benekli. `desenRenk`.
  - `tip: 'uzun-burun'` (at, köpek, tilki): `burunBoy` 0.5-1.15. `burun` delik, uc. `burunRenk` uçtaki burnun rengi. `burunAlt` burnun ucunun ve dudağın rengi. `sarkma` 0-1 sarkık dudak. `akit` alındaki şeridin rengi. `desen`, `desenRenk`.
  - `tip: 'uzun-boyun'` (deve, lama): `burunAlt`, `sarkma`, `desen`, `desenRenk`.
  - `tip: 'gaga'` (kuş): `gaga` sivri, kivrik, yassi. `gagaRenk`, `yanakRenk`, `desen`, `desenRenk`.
- `goz`: `{ tip, boy, kapak, iris, bebek, kirpik, torba }`
  - `tip` yuvarlak, badem, nokta. `kapak` 0 açık, 0.6 yarıdan çok kapalı. `bebek` yuvarlak, dikey. `kirpik` ve `torba` true veya false.
- `kas`: `{ tip, renk, egim }`. `tip` ince, normal, gur, yok. `egim` -1 çatık, 1 mahzun.
- `agiz`: `{ durus, dudak, kopek }`. `durus` -1 asık, 0 düz, 1 güler. `dudak` renk. `kopek` köpek dişi, true veya false.
- `kulak`: `{ tip, boy, egim, renk, ic }`. `tip` yok, insan, sivri, yuvarlak, uzun, at, yaprak, sarkik, puskul (baykuş tüyü), keci (yana sarkar). `egim` derecedir.
- `boynuz`: `{ tip, renk, boy, ikinci }`. `tip` yok, kisa, ince, kivrik (koç), dal (geyik), keci (geriye kıvrılır), manda (yana açılan kalın boynuz), gergedan (burnun üstünde tek boynuz, uzun-burun başa göre çizildi). `ikinci: true` gergedana arkada küçük ikinci boynuz ekler.
- `sac`: `{ tip, renk, bag }`. `tip` yok, kisa, dik, kel, topuz, kut, kivircik, atkuyrugu, yele, ibik, tepelik, basortu, ozel.
  - `ozel` saçı kendin çizersin: `{ tip: 'ozel', arka: [...], on: [...] }`. Örnek: `cizim/ornek/deve/karakter.mjs`
  - Saç çeneden aşağı inmez. Boyun açıkta kalır.
- `govde`: `{ tip, renk, yaka, ic, karin, cep, desen, desenRenk }`
  - `tip` gomlek, tisort, kazak, mont, hirka, yelek, ceket, yok. `ic` içteki kıyafetin rengi, yelekte `null` açık göğüstür. `karin` kıyafetsiz hayvanın karnının rengidir: `karin: '#e8d9bd'`. `true` yazılmaz.
  - `desen` duz, cizgili, cubuk, kareli, puantiye.
- `kol`: `{ tip, renk, manset, desen, desenRenk }`. `tip` uzun, kivrik, kisa, yok. `manset` duz, dugme, lastik.
- `bacak`: `{ tip, renk, utu, desen, desenRenk }`. `tip` pantolon, esofman, salvar, sort, yok.
- `ayak`: `{ tip, renk, taban }`. `tip` kundura, bot, spor, terlik, pati, toynak, kus.
- `aksesuar`: `[{ tip: 'kravat', renk: '#3b4468' }]`. `tip` kravat, papyon, atki, onluk, kusak, kolye, gozluk, sapka. Şapkanın `bicim` alanı vardır: kasket, bere, fotr, baret, asci.
- `ek`: kendi çizimlerin, `{ yuz: [...], govde: [...] }`. Yerler: basArka, boyun, yuz, basUst, govde, yaka, kol, kolTen, kolYakin, bacak. `yuz` ile çizdiğin başın içinde kalır, taşan yeri kesilir. Başın dışına taşan eşyayı `basUst` içine yaz.

## Araçlar

`import { sekil, leke, cizgi, serit, daire, tuy, acik, koyu } from '../../cizim/ortak.mjs';`

- `sekil(noktalar, renk, { golge, ic, kontur })`: çizgisi olan boyalı şekil. `golge` gölgenin noktaları, `ic` şeklin içinde kalan çizimler.
- `leke(noktalar, renk)`: çizgisiz boya.
- `cizgi(noktalar, kalin, renk)`: ucu incelen çizgi. Renk yazmazsan mürekkep rengidir.
- `serit(noktalar, kalin, renk)`: askı, kayış, dikiş.
- `daire(x, y, en, renk)`
- `tuy([sol, üst, sağ, alt], sayi, aci, renk)`: dağınık kısa çizgiler. Açı 0 aşağı, 90 sağa.
- `acik(renk, 0.3)`, `koyu(renk, 0.3)`

Nokta `[x, y]`, köşe `[x, y, 1]` yazılır.

## Dosyaya yazılmayanlar

Eller, yüz ifadeleri ve konuşma ağızları takımdan gelir. Kâğıtların düzenini de takım verir.
