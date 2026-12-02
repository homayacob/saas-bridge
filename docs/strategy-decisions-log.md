# Buildathon '26 (Takım Hazırız · ürün: Hoelia): strateji ve karar kaydı

Son güncelleme: 2 Aralık 2026. Takım Hazırız (takım 09/23). Case: "Sinyalden Satışa". Kod dondurma 16:30, canlı demo 17:00.

## 1. Kararlar

| # | Karar | Durum |
|---|---|---|
| D1 | İş modeli: B2B SaaS. B2C kapsam dışı; "satıcı adayı" pratikte küçük bir B2B satıcıdır | Karar verildi |
| D2 | Birincil kullanıcı: Türkiye'deki orta ölçekli online perakendecilerin kategori ekipleri (kendi sitesi, üçüncü taraf markalar, ~1 bin–50 bin SKU). Devler kendi çözümünü kurar | Karar verildi |
| D3 | Temel fark: cam kutu fiyat motoru (EO ve mikroekonomi formülleri, görünür ve ayarlanabilir; analisti olmayan ekipler için otomatik pilot) ve kanıt linkli müşteri sesi ile satış içeriği | Karar verildi |
| D4 | Medya zorunlu ama ana hikâye değil; "sanatsal" değil, doğru ve kaynaklı olmalı | Karar verildi |
| D5 | Varsayılan olarak erişilebilir medya (alt metin, altyazı, erişilebilirlik sinyalleri; seslendirme isteğe bağlı) ve sitede Türkçe sesli asistan. Bkz. `accessible-video-spec.md` | Uygulandı |
| D6 | Pekiştirmeli öğrenme, pazaryeri satıcıları, D2C markalar ve görünürlük (SEO) yalnızca yol haritasında, tek slayt | Karar verildi |

Not: Hazırlık kitapçığı "marka e-ticaret ekibi"ni ilk sıraya koyuyordu. Kategori ekiplerini seçtik çünkü 15 test linkinin tamamı perakendeci veya pazaryeri sayfası (15/15 doğal uyum, D2C için 2/15), Porter puanları bunu destekliyor ve jüri B2B'ye yakın. Çok kanallı marka personası 2. aşamada.

## 2. Neden kategori ekipleri
- 15 test linkinin hepsi perakendeci veya pazaryeri ürün sayfası; kategori ekibi tam da o sayfanın sahibi.
- Porter beş güç (toplam düşük olan daha iyi): kategori ekibi 15, D2C marka 18, pazaryeri satıcısı 23. Zayıf nokta: alıcı gücü.
- Jüri net yatırım getirisi olan B2B alıcıya yakın; tasarım ve hikâye de önemli.

## 3. Rakip haritası

| Grup | Oyuncular | Doldurduğumuz boşluk |
|---|---|---|
| Pazaryeri satıcı analitiği | SatışAnaliz, NeSatılır, AnalyzerPRO | Görünür fiyat mantığı, müşteri sesi analizi ve içerik yok |
| Yapay zekâlı mağaza kurucular | ikas, ideasoft | Canlı rakip fiyat motoru yok; olası ortak |
| Fiyatlandırma yazılımları | Prisync, Pricefx, Competera, Price2Spy | Yalnızca fiyat; müşteri sesi ve içerik yok; Türkiye orta segmentine yönelik değil |
| Satıcılar için yapay zekâ içerik | Onlinemanken, Denersen, Pazarop, KolayYükle, Sopyo | Piyasa kanıtı ve fiyatlandırma olmadan içerik |
| Genel yapay zekâ ve manuel iş | ChatGPT, ajanslar, Excel | Canlı veri ve kaynak yok |

Konumlandırma: "Diğerleri veri gösterir ya da içerik üretir. Biz kararı veririz ve arkasındaki formülü gösteririz."

## 4. Soru başına veri kaynakları

| İhtiyaç | Kaynaklar | Yöntem |
|---|---|---|
| Ürün kimliği | Girdi sayfasındaki schema.org Product (GTIN, model, marka, fiyat, stok, görsel) | Scrape.do; önce JSON-LD ayrıştırılır |
| Diğer satıcıların fiyat ve stoğu | Akakçe; Scrape.do ile Google araması; Amazon.com.tr için Scrape.do Amazon eklentisi; doğrudan mağaza sayfaları | Karşılaştırma veya arama ile bul, 2–3 mağaza sayfasını canlı doğrula |
| Övgüler ve şikâyetler | Trendyol, Hepsiburada, Amazon.com.tr ve uzman mağaza yorumları (Kitapyurdu, Decathlon, Petlebi) | Kaynakları birleştir; yorumcu adları LLM'den önce silinir (KVKK) |
| Satın alma öncesi sorular | Soru-cevap bölümleri (Trendyol "Satıcıya Sor", Hepsiburada "Soru-Cevap") | Zorunlu çıktı: en çok sorulan sorular |
| Güncel bağlam | Google Haberler (Scrape.do) | Wiro etkisini (yukarı/aşağı/nötr) ve uygulanabilir fikirleri çıkarır |
| Medya | Girdi sayfasındaki gerçek ürün fotoğrafı | fal görsel düzenleme (ürün değişmez), ardından görselden video |

## 5. Gereksinim kontrol listesi (hepsi çalışmalı)
Link girdisi ve isteğe bağlı ürün adı araması; Wiro yönetir (kaynak seçimi, veri çıkarma, analiz, metin, medya özeti); Scrape.do en az 2 kaynaktan canlı (fiyat, stok, yorum), önbellek yok; fal görseli (gerçek fotoğraftan en az 1 kullanım sahnesi) ve 5–8 sn video, asenkron ve ilerleme göstergeli; Pazar kartı (fiyatlar, stok, aralık, konum); Müşteri sesi (en çok övülen 3, en çok şikâyet edilen 3, en çok sorulanlar); Kaynak izi (her içgörü için link); Ürün sayfası metni (başlık, kısa açıklama, en sık sorulan soruya cevap); herkese açık panel ve tek tıkla PDF (video kapak görseli ve linkiyle); API anahtarları yalnızca sunucuda; basit kullanım limiti; kişisel veri yok; medyada uydurma özellik yok; repo bugün oluşturuldu; 16:30'a kadar Drive'a "Hazırız" klasörü (BILGI.txt, repo linki ve zip, Scrape.do örnek çıktıları, Satış Kiti PDF'leri, fal medyası).

## 6. Başlıca riskler

| Risk | Önlem |
|---|---|
| Yanlış ürün eşleşmesi (varyant, boyut, model) | GTIN veya model kodu eşleştirme, güven puanı, düşük güvenli eşleşmeler fiyatlamaya katılmaz |
| Bir site sahnede engeller veya zaman aşımına uğrar | 3–4 kaynak paralel, kaynak başına zaman aşımı, dürüst "kaynak yanıt vermedi" |
| Yavaş video | fal işi link gelir gelmez başlar; önce görsel gösterilir |
| Bazı ürünlerde 2'den az kaynak | Arama yedeği; kaç satıcı bulunduğu açıkça söylenir |
| Algoritmik fiyatlamanın örtülü anlaşma sayılması | Yalnızca öneri, insan onayı, satıcı hedefleyen kural yok, maliyete dayalı taban |
| Kapsam kayması | Yalnızca yol haritası slaytı |

## 7. Sunum cümlesi
"Türkiye'deki orta ölçekli online perakendecilerin kategori ekipleri için bir B2B SaaS'ız: Hoelia her ürün linkini dakikalar içinde kaynaklı bir Satış Kiti'ne ve şeffaf bir fiyat kararına çevirir."
