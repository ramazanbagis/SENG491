# Vibra 08 • Alarm Lab

**Vibra08_MVP.html** dosyasını Safari veya Chrome ile açın. Sağ üstteki **Sunumu oynat** düğmesine basın. Yaklaşık bir dakikalık sunumun ardından ekranları kendiniz inceleyebilirsiniz. Tek dosya için kurulum gerekmez. **Deneyi sıfırla** başlangıç örneğini geri getirir.

## Hangi soruyu soruyoruz?

Bir makinede 8 alarm oluştu. Bu turda en çok 576 kB titreşim verisi aktarabiliyoruz. Bakım ekibinin istediği iki alarmı korursak toplam kaç kayıt seçebiliriz?

1. **Signal** ekranında B alarmına basın. Her alarm, tetikten 1 saniye önce başlayan 2 saniyelik bir kayda karşılık gelir. 24.000 ölçüm × 8 bayt = 192 kB. **Veriyi incele** ile sayılara ve CSV çıktısına ulaşabilirsiniz.
2. **Shared Storage** ekranında B ve C kayıtlarını izleyin. B, 2–4 saniyelerini kapsar. C, 2,5–4,5 saniyelerini kapsar. Ortak 1,5 saniyeyi tek kez saklayınca iki kayıt toplam 384 kB yerine 240 kB tutar. İki alarm da korunur. Sonra A ile C’yi seçip kesişme olmadığında ne değiştiğine bakın.
3. **RAG** ekranında YG-2 talebini okuyun. Bu kod deney için yazılmış bir örnek prosedürdür. **RAG Off** girdisinde kodun tanımı eksik. **RAG On** girdisinde yerel aramanın bulduğu tanım var. Kurala göre ilk alarm A (1 s) ve yük artışından (7,4 s) sonraki ilk alarm G (7,75 s) isteniyor. Doğru harfleri uygulama zaman tablosundan hesaplar ve değerlendirme için saklar. Qwen’e cevap anahtarı verilmez. **Talebi değiştir → Direct** ile aynı isteği açıkça yazın. Bu sefer belge ihtiyacı azalır.
4. **Comparison** ekranında önce **Records**, sonra **Target Hits** seçin. Hangi yöntemin kaç tam kayıt ve kaç hedef taşıdığını inceleyin. **kB / Record** bir tam kaydın ortalama maliyetidir. **Payload** seçilen toplam ölçüm boyutudur. Bir satıra tıklayarak hangi kayıtların seçildiğini görün. Bütçeyi 384 kB yapıp karşılaştırmayı tekrarlayın.
5. **Results** ekranında sonucu okuyun. **Sonuçları indir** ile deney tablosunu alın.

## Başlangıç örneğinde sonuç nasıl okunur?

| Yöntem | Seçilen alarmlar | Records | Target Hits | Payload |
| --- | --- | ---: | ---: | ---: |
| Separate FIFO | A B C | 3 | 1/2 | 576 kB |
| Shared FIFO | A B C D | 4 | 1/2 | 504 kB |
| Rule + Cost | A G F E | 4 | 2/2 | 552 kB |
| Max Records | B C D E F | 5 | 0/2 | 576 kB |
| Target First | A E F G | 4 | 2/2 | 552 kB |

FIFO kayıtları zaman sırasıyla alır ve ilk sığmayan kayıtta durur. Shared FIFO ortak ölçümleri tek kez sayar. Max Records tam kayıt sayısını en yüksek tutar. Target First doğru hedefleri önceden bilen bir referanstır. Bu değerler Qwen başarısını ölçmez.

Bu örnekte tüm 8 kaydın ortak saklanması 1.536 kB ölçüm verisini 1.032 kB’ye düşürür. %32,8 tasarrufun kaynağı ortak saklamadır. Aktarım sınırı ayrı bir hesaplamadır. 1 kB = 1.000 bayt. Hesaba yalnızca ölçüm baytları girer. ZIP boyutu, dosya üst bilgileri ve ağ trafiği ölçülmez. Uygulama aktarım listesini ve veri paketini hazırlar. Uzak makineye veri göndermez.

## Qwen ile gerçek bir karşılaştırma yapmak

Yerel arama, örnek kural metinlerinde prosedür kodunu ve sözcükleri eşleştirir. Tek dosya sürümünde iki model girdisini inceleyebilir ve **Yanıtı elle gir** ile elinizdeki JSON yanıtını kontrol edebilirsiniz. Canlı deneme için Python 3, Ollama ve yerel bir Qwen modeli gerekir. Model ağırlıkları pakete dahil değildir.

1. Ollama’yı açın. Terminalde `ollama pull qwen3:1.7b` çalıştırın. Daha küçük seçenek için `ollama pull qwen3:0.6b` kullanın. İlk indirme internet gerektirir.
2. ZIP’i çıkartın. Mac’te **Baslat.command** dosyasını açın. Alternatif olarak paketin klasöründe `python3 qwen.py` çalıştırın. Açılan yerel sayfayı kullanın.
3. **RAG → Qwen testini aç** yolunu izleyin. İndirdiğiniz modeli seçin. **İki koşulu çalıştır** ile aynı modele aynı veriyi önce prosedür metni olmadan, sonra bulunan kurallarla verin.
4. Qwen’in görevi alarmları öncelik sırasına dizmektir. Uygulama her harfin bir kez geçtiğini doğrular. Listedeki sırayla kapasiteye sığan tam kayıtları seçer. İki geçerli sonuç varsa **Target Hits** değerlerini karşılaştırın. Modelin bilgi eksikliği nedeniyle sıralama vermemesi geçerli bir 0/2 sonucu sayılmaz.
5. Aynı testi **Direct**, **YG-1** ve **SK-3** taleplerinde tekrarlayın. Her denemeyi dışa aktarın. Tek örnekten genel bir üstünlük sonucu çıkarmayın. Yerel sunucuyu kapatmak için Terminalde Ctrl+C kullanın.

## Veri ve testler

S542 sentetik bir örnektir. Alarm zamanları sabittir. **Dataset → ML · Impulse Signal** seçeneğinde Logistic Regression, 300 yapay örnekten öğrenerek titreşimdeki darbeleri bulur. **ML · Normal Signal** ile darbe içermeyen örneği deneyin. Bu örnekler saha performansını ölçmez.

- `Ornek_veri/S542_ham.csv` içinde 144.000 ölçüm, ölçüm numarası ve zaman yer alır.
- `Ornek_veri/S542_alarmlar.csv` içinde alarm zamanı ve kayıt sınırları yer alır. Başlangıç örneği dahil, son sınır hariçtir.
- `Ornek_veri/S542_sonuclar.csv` başlangıç karşılaştırmasını içerir.
- `src/` kaynak dosyalarıdır. Tek HTML’yi yeniden oluşturmak için `python3 build.py` çalıştırın.
- Geliştirici kontrolleri için güncel Node.js ile `node tests/test.js`, Python ile `python3 tests/bridge.py` çalıştırın. `node tests/ui.cjs` için jsdom gerekir. Arayüz ve bağlantı testleri örnek model yanıtları kullanır. CSV dosyalarını yenilemek için `node tests/export.js` çalıştırın.

## Model kurmadan önceliklendirme

Comparison ekranında Rule + Cost satırına tıklayın. YG-2 için önce A ve G seçilir. G ile ortak örnekleri olan F sadece 72 kB ekler. Sonrasında E için 96 kB daha gerekir. Toplam 552 kB olur. Onay düğmesi arşivi indirir. Dört hazır senaryo zaman kurallarıyla çalışır. Serbest metin için elle seçim veya isteğe bağlı model yolu kullanılabilir. Rule + Cost, değerlendirme etiketlerini okumaz. Bu örnekte Target First ile eşit sonuç vermesi her durumda en iyi sonucu vereceği anlamına gelmez.

Ek test için node tests/rule.js çalıştırın. Bu test iki sinyalde dört talep ve 65 farklı bütçeyi denetler.
