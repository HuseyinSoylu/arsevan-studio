# Hazır kahramanlar

Bu klasöre konan her kahraman ilk ekranda bir karta dönüşür. Kod değişmez. Program yeniden derlenince kart görünür.

```
kahramanlar/
  baykus/
    kahraman.json    { "ad": "Baykuş", "sira": 4 }
    set/
      kapali.png     ağzı kapalı ana resim, kart da bundan çıkar
      a.png e.png o.png f.png az.png
      goz.png        gözleri kapalı, göz kırpmak için
      yuz-gulen.png  yüz ifadesi
      saskin.png telefon.png
```

- `sira` kartın yeridir. En küçük sayı ilk karttır ve baştan seçilidir.
- `set` içinde `kapali` zorunludur. `a`, `e`, `o`, `f` ve `az` ağızdır. `goz` yoksa karakter göz kırpmaz. `yuz-` ile başlayan ad yüz ifadesidir. Başka her ad pozdur.
- Program `saskin` pozunu soruda, `telefon` ve `isaret` pozlarını ilgili sözde kendisi seçer. Başka bir poz, örneğin `termos`, adı konuşmada geçince gelir.
- Ağız resimlerinde yalnız ağız değişir. Kadraj, baş, eller ve çizgi aynı kalır. Uymayan resim kullanılmaz, öbürleri çalışır.
- Zemin düz yeşil veya saydam olur. Boy 1536 piksel iyi sonuç verir. PNG, JPG ve WebP olur.
- Klasör ve dosya adında yalnız küçük harf, rakam ve tire kullanılır.
- Program kolları bükmez. Kolun değişmesi için yeni poz çizilir.

## Kendisi yürüyen kahraman

`kukla` klasörü varsa kahraman parça kağıtlarından kurulur. Yürür, oturur, eşya tutar ve sahnede oynar.

```
kahramanlar/
  at/
    kahraman.json    { "ad": "Doru", "sira": 4 }
    kart.png         ilk ekrandaki kart; `node araclar/kart.mjs` üretir
    kukla/
      boy-yan.webp   yandan boy çizimi
      parca-1.webp   gövde, kol ve bacak parçaları
      parca-2.webp   ağızlar
      parca-3.webp   yüz ifadeleri
      parca-4.webp   el ve kol kağıdı
      kukla.json     başın yeri
```

- `boy-yan`, `parca-1` ve `kukla.json` zorunludur. Kağıtları `karakter-ciz` komutu üretir: `dosyalar/<ad>` klasöründe çıkanları buraya kopyala. Karakterin nasıl yazıldığı `CIZIM.md` dosyasındadır.
- Kağıt PNG veya kayıpsız WebP olur. Kayıplı WebP yeşil zeminin kenarını bozar.

## Tek resimli kahraman

`set` ve `kukla` klasörü yoksa `resim.png` kullanılır. Yalnız ağzı, başı ve nefesi oynar.

```json
{ "ad": "Baykuş", "sira": 4, "agiz": { "x": 0.5, "y": 0.2, "en": 0.08 } }
```

`agiz` ağzın ortası ve enidir. Sayılar resmin enine ve boyuna orandır, sol üst köşe 0'dır. Elle bulman gerekmez: programda "Kendi kahramanım" ile resmi yükle, ağzı seç, sonra taslağın `proje.json` dosyasındaki `agiz` alanını kopyala. Taslaklar `%LOCALAPPDATA%\ArsevanStudio\taslaklar` klasöründedir.
