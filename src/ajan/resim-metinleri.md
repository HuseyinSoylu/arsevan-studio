# Resim aracına verilen metinler

Kişi "resim aracıyla çiz" deyince `sirada` komutu sıradaki metni buradan yazar. `GÖRÜNÜŞ` yerine karakterin klasöründeki `gorunus.txt` gelir, `...` yerlerini yardımcı doldurur.

## kapali.png
Referans: yok

> GÖRÜNÜŞ
> Tek kişi, belden yukarı, tam önden, yüzü büyük, kolları iki yanında, ağzı kapalı. Başının üstünde boşluk var, gövdesi resmin alt kenarına kadar iniyor.
> Elle çizilmiş yetişkin çizgi romanı: kalınlığı değişen siyah mürekkep çizgi, düz ve mat renkler, hafif kâğıt dokusu.
> Zemin düz parlak yeşil (#00FF00), gölge yok. Karakterde yeşil renk yok. Resimde yazı yok.

## boy.png
Referans: kapali.png

> Aynı karakterin tam boy resmini çiz: 1024x1536.
> Karakter: GÖRÜNÜŞ
> Duruş: önden, ayakta, iki ayağı yere düz basıyor, kolları iki yanda serbest, elleri açıkça görünüyor. Başın tepesinden ayaklarının altına kadar bütün gövde karede. Üstte ve altta biraz boşluk kalsın, hiçbir yeri kareden taşmasın.
> Yüz, saç, kulaklar, kıyafet, çizgi kalınlığı, kâğıt dokusu ve renkler kapali.png ile aynı kalsın. Baş gövdeye göre biraz büyük olabilir, çizgi film karakteri gibi.
> Zemin düz parlak yeşil (#00FF00). Yerde gölge, çizgi, yazı veya başka eşya olmasın. Karakterde yeşil renk olmasın.

## boy-yan.png
Referans: boy.png, kapali.png

> Referanslar: boy.png (tam boy, kıyafet ve oran), kapali.png (yüzün yakını). Aynı karakteri tam boy, hafif yana dönük çiz: 1024x1536.
> Dönüş: bütün vücut resmin SAĞINA doğru dörtte üç dönük (three-quarter view facing right). Burnu ve göğsü sağa bakıyor, iki gözü de görünüyor, ağzı kapalı. Ayak uçları da sağa bakıyor, ayakları yandan görünüyor. Dik duruyor, iki bacağı düz, ayakları birbirinden az ayrık. Kolları iki yanda düz sarkıyor, gövdeden az ayrık, elleri gevşek.
> Karakter: GÖRÜNÜŞ
> Boynu açıkça görünsün. Saç, yele, sakal ve atkı omuzlara değmesin.
> Baş ve gövde oranı, boy, renkler, çizgi kalınlığı ve kâğıt dokusu boy.png ile aynı kalsın. Başın tepesinden ayaklarının altına kadar hepsi karede, üstte ve altta biraz boşluk var.
> Zemin düz parlak yeşil (#00FF00). Yerde gölge, çizgi, yazı veya eşya yok.

## parca-1.png
Referans: boy-yan.png, govde-sablon.png

> Bu, kesme kâğıt kukla (cut-out puppet) için parça kağıdıdır. İki resmi de referans ver:
> - boy-yan.png: karakter. Çizgi kalınlığı, renkler, doku, kıyafet ve dönüş (sağa doğru dörtte üç) buradan alınır.
> - govde-sablon.png: parçaların kağıttaki yeri, duruşu ve boyu. Gri parçaların her birinin yerine karakterin aynı parçasını çiz. Yer, yön ve boy aynı kalsın.
> 1024x1536, üç ayrı parça:
> 1. Sol üst: gövde. Kısa boyun dibi, omuzlar, göğüs, karın ve üstündeki kıyafet. Belinde biter. Baş, kol ve bacak YOK. Kol deliği düz kumaşla kapalı, içinden kol görünmez.
> 2. Sol alt: yakın bacak. Belden ayağa tek bacak, dümdüz. Ayak yandan, burnu sağa bakıyor.
> 3. Onun sağında: öbür bacak, aynı şekilde dümdüz, ayağı yandan, burnu sağa bakıyor.
> Karakter: GÖRÜNÜŞ
> Kurallar: Diz bükülmez, bacaklar dik durur. Bacağın kalça ucu yuvarlak, eksiksiz ve kapalı çizgiyle biter, gövdenin altına girecek. Parçalar birbirine ve kenara değmez, aralarında yeşil boşluk var. Kağıdın geri kalanı boş.
> Zemin düz parlak yeşil (#00FF00). Gölge, yazı, sayı, ok, çerçeve yok. Gri renk kalmasın.

## parca-4.png
Referans: boy-yan.png, kol-sablon.png

> Bu, kesme kâğıt kukla için kol kağıdıdır. İki resmi de referans ver:
> - boy-yan.png: karakter. Çizgi kalınlığı, renkler, doku ve kolun kıyafeti buradan alınır.
> - kol-sablon.png: yedi kolun yeri, duruşu ve boyu. Her gri kolun yerine karakterin kolunu çiz. Yer, yön ve boy aynı kalsın. El karakterin elidir: toynak, pati veya eldivense yine öyle çiz ama başparmağın yanı ve elin duruşu şablondaki gibi olsun.
> 1024x1536, iki sıra. Üst sırada dört, alt sırada üç kol var. Sağ alt köşe boş kalır. Bütün kollar dümdüz aşağı sarkar.
> Üst sıra karakterin SAĞ koludur, dışarıdan görünür. Elin sırtı bize dönüktür, baş parmak sağdadır:
> 1. El gevşek, parmaklar hafif kıvrık.
> 2. El yandan. Avuç resmin sağına bakar, parmaklar bitişik ve ucu sağa kıvrık, bir şey sunar gibi. Baş parmak önde.
> 3. İşaret parmağı aşağı uzanır, öbür parmaklar kapalı. Uzanan parmak baş parmağın hemen yanındakidir, orta parmak değil.
> 4. El, soldan sağa uzanan yatay ve kalın bir boruyu arkasından kavrar. Boru elin arkasındadır. Elin sırtı ve dört parmağın üst boğumları önde görünür, parmak uçları borunun altından arkaya döner ve görünmez. Baş parmak borunun arkasındadır, görünmez.
> Alt sıra karakterin SOL koludur, içeriden görünür. Elin avucu bize dönüktür, baş parmak yine sağdadır, tırnak görünmez:
> 5. El gevşek, parmaklar hafif bize kıvrık.
> 6. Beş parmak açık ve ayrı, avuç bize dönük.
> 7. El yandan. Avuç resmin sağına bakar, parmaklar bitişik ve ucu sağa kıvrık. Serçe parmak önde, baş parmak arkada kalır.
> 4'teki boru zeminle tam aynı düz yeşildir. Çizgisi, gölgesi, parlaması yoktur; borunun kendisi hiç görünmez.
> Kurallar: Dirsek bükülmez. Dirseğin yeri kolun solundaki küçük çıkıntıyla bellidir. Omuz ucu yuvarlak, eksiksiz ve kapalı çizgiyle biter. Yedi kol aynı boyda, aynı kalınlıkta, aynı kıyafettedir. Kollar birbirine ve kenara değmez.
> Zemin düz parlak yeşil (#00FF00). Gölge, yazı, sayı, ok, çerçeve yok. Gri renk kalmasın. Karakterde yeşil renk olmasın.

## parca-2.png
Referans: bas-sablon.png

> bas-sablon.png dosyasını referans ver ve onu düzenle: aynı başın altı kopyası, iki sütun üç sıra, 1024x1536. Her kopyanın yeri, boyu, dönüşü, saçı, kulakları, burnu, boynu, çizgileri ve renkleri hiç değişmesin. Boynun alt kesiği aynı yerde kalsın, gövde ekleme. Yalnız şunlar değişsin:
> 1. Sol üst: "a" derken, çene aşağı inmiş, ağız geniş açık, alt dişler ve dil görünüyor.
> 2. Sağ üst: "e" derken, ağız yana geniş, az açık, üst dişler görünüyor.
> 3. Sol orta: "o" derken, dudaklar yuvarlak ve öne doğru, küçük yuvarlak açıklık.
> 4. Sağ orta: "f" derken, üst dişler alt dudağa değiyor, ağız neredeyse kapalı.
> 5. Sol alt: "s" derken, dudaklar çok az aralık, ince koyu bir çizgi.
> 6. Sağ alt: ağız kapalı, iki göz tamamen kapalı, kapaklar inmiş, kirpik çizgisi aşağı kavisli.
> İlk beş başta gözler ve kaşlar şablondaki gibi kalsın.
> Zemin düz parlak yeşil (#00FF00). Yazı, çerçeve, gölge yok. Başlar birbirine değmesin.

## parca-3.png
Referans: bas-sablon.png

> bas-sablon.png dosyasını referans ver ve onu düzenle: aynı başın altı kopyası, iki sütun üç sıra, 1024x1536. Her kopyanın yeri, boyu, dönüşü, saçı, burnu, boynu, çizgileri ve renkleri hiç değişmesin. Boynun alt kesiği aynı yerde kalsın, gövde ekleme. Yalnız yüz ifadesi değişsin, ifadeler çizgi filmdeki gibi açık ve abartılı olsun:
> 1. Sol üst: gülümsüyor. Ağız kapalı, köşeleri yukarı, yanaklar kalkmış, gözler sıcak.
> 2. Sağ üst: kahkaha atıyor. Ağız kocaman açık, dişler ve dil görünüyor, gözler sıkıca kapalı, yukarı kavisli iki çizgi.
> 3. Sol orta: çok şaşırmış. Gözler yusyuvarlak ve iri açık, kaşlar iyice yukarıda, ağız yuvarlak açık.
> 4. Sağ orta: kızgın. Kaşlar çatık ve aşağıda, gözler kısık, dudaklar sıkılı, burun delikleri açılmış.
> 5. Sol alt: üzgün. Kaşların iç ucu yukarıda, gözler iri ve ıslak, ağız köşeleri aşağıda.
> 6. Sağ alt: utangaç. Gözler yana ve aşağı bakıyor, küçük mahcup bir gülümseme, yanaklarda hafif kızarıklık.
> Zemin düz parlak yeşil (#00FF00). Yazı, çerçeve, gölge yok. Başlar birbirine değmesin.

## mekan.png
Referans: yok

> Dikey bir video için boş bir mekân çiz. Yalnız bir resim ver.
> Mekân: ...
> Çizim: Yetişkinler için yapılmış bir çizgi romandan çıkmış gibi. Kalınlığı değişen siyah fırça mürekkebi çizgi, kenarları baskıdan çıkmış gibi hafif pürüzlü. Renkler düz, mat ve en fazla dört tane. Üzerinde ince baskı greni. Gölgede kısa mürekkep taramaları. Renk geçişi, parlama ve 3B görünüm yok. Çizgiler ve renkler, öne gelecek karakterden daha sakin ve soluk.
> Düzen: Kamera tam karşıdan, göz hizasından bakıyor. Zemin resmin alt üçte birinde başlıyor. Resmin orta yarısı yukarıdan aşağıya boş ve sade, eşyalar yalnız iki kenarda. Karakter ortaya gelecek.
> Kadraj: Dikey, 1024x1536. İnsan, hayvan, karakter, yazı, tabela yazısı ve çerçeve kenarlığı yok.

## esya.png
Referans: boy-yan.png

> Referans: boy-yan.png. Yalnız çizgi kalınlığı, kâğıt dokusu ve renk dili buradan alınır, karakteri çizme.
> 1024x1536: kesme kâğıt kukla için dört ayrı eşya, iki sütun iki sıra. Eşyalar birbirine ve kenara değmez, hepsi dik durur, yandan görünür.
> 1. Sol üst: ...
> 2. Sağ üst: ...
> 3. Sol alt: ...
> 4. Sağ alt: ...
> Zemin düz parlak yeşil (#00FF00). Yazı, marka, gölge, buhar yok. Eşyalarda yeşil renk olmasın.

## yan.png
Referans: boy-yan.png

> Referans: boy-yan.png. Yalnız çizgi kalınlığı, kâğıt dokusu ve renk dili buradan alınır, o karakteri çizme.
> 1024x1536: iki ayrı yan karakter, iki sütun iki sıra. Dördü de tam boy, ayakta, resmin sağına doğru dörtte üç dönük. Birbirine ve kenara değmezler.
> 1. Sol üst: birinci kişi, sakin. ...
> 2. Sağ üst: aynı birinci kişi, aynı duruş, çok şaşırmış, elleri havada.
> 3. Sol alt: ikinci kişi, sakin. ...
> 4. Sağ alt: aynı ikinci kişi, aynı duruş, çok şaşırmış, elleri havada.
> Zemin düz parlak yeşil (#00FF00). Yazı, gölge, eşya yok. Karakterlerde yeşil renk olmasın.
