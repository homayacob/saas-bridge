# Buildathon '26 · Case ve Teslim Yönergesi

Kaynak: `Buildathon 26 Case Yönergesi · Takımlar.pdf` (SaaS Bridge). Resmi gereksinim listesi.

## 🧩 Case: Sinyalden Satışa
E-ticarette bir ürünü sattıran bilgi webe dağılmış durumda. Aynı ürün birçok sitede farklı fiyat ve stokla satılıyor. Müşteriler kararını yorumlarda ve soru cevaplarda veriyor. Ürün sayfalarının çoğu ise üreticinin standart metni ve stüdyo fotoğrafından ibaret.

**Görev:** Bir ürün linki alan, o ürünün webdeki fiyat, stok ve müşteri sinyallerini canlı toplayan ve bu içgörüyle satışa hazır içerik üreten bir AI ajanı.

Ajan üç soruya cevap vermeli:
1. Bu ürün piyasada nerede duruyor, fiyatı ve stoku başka sitelerde nasıl?
2. Müşteri bu üründe neyi önemsiyor, neden vazgeçiyor?
3. Bu içgörüyle ürün sayfası nasıl daha çok satar?

Kullanıcı: bir e-ticaret sitesinin kategori ekibi, pazaryerinde satış yapan bir KOBİ ya da kendi sitesinden satan bir marka. Ürünün kim için olduğu ve o kişinin neden para ödeyeceği net olmalı.

## 📤 Girdi ve çıktı
**Girdi:** Herkese açık bir ürün sayfası linki (pazaryeri, marka sitesi ya da e-ticaret sitesi). Ürün adıyla arama isteğe bağlı.

**Çıktı:** Linki açan herkesin görebileceği bir Satış Kiti dashboard'u ve tek tıkla indirilen PDF'i. İkisinde de:
- 📊 **Pazar kartı:** Farklı sitelerdeki fiyat ve stok, fiyat aralığı ve ürünün bu aralıktaki yeri.
- 🗣️ **Müşteri sesi:** En çok övülen 3 özellik, en çok şikâyet edilen 3 konu, satın almadan önce en çok sorulan sorular.
- 🔗 **Kaynak izi:** Her içgörünün geldiği sayfanın linki.
- ✍️ **Ürün sayfası metni:** Müşteri sesine göre yazılmış başlık, kısa açıklama ve en sık sorulan soruya cevap.
- 🖼️ **Ürün görseli:** Ürünün gerçek fotoğrafından üretilmiş en az 1 kullanım sahnesi.
- 🎬 **Ürün videosu:** 5–8 saniyelik video. PDF'te kapak görseli ve linkiyle gösterilir.
- 🔊 **Seslendirme:** İsteğe bağlı.

## ⚙️ Zorunlu teknoloji akışı
- 🤖 **Wiro yönetir:** Ürün linki Wiro ajanına gelir. Kaynak seçimi, veri çıkarma, analiz ve metin Wiro üzerinden çalışır (LLM, Agents ya da Workflows).
- 🕷️ **Scrape.do veriyi getirir:** En az 2 kaynaktan fiyat, stok ve yorum. Tarama istek anında yapılır, önceden kaydedilmiş veri kabul edilmez.
- 🎨 **fal içeriği üretir:** Ürün görseli ve video fal üzerinden.
- Sonucu etkilemeyen, göstermelik eklenmiş bir çağrı kullanılmış sayılmaz.

## 🎤 Canlı test
- Sahnede sizin seçmediğiniz bir ürün linkiyle test. Kayıtlı demo ya da önceden üretilmiş çıktı kabul edilmez.
- 15 üründen biri rastgele seçilir. Her takıma 3 dakika; aşan puan kaybeder.
- Video üretimini sunumun başında başlatın, ilerlemeyi ekranda gösterin.

## 🛒 Test ürünleri (1 Aralık'ta derlendi)
1. Apple AirPods Pro (2. nesil) USB-C · Hepsiburada · https://www.hepsiburada.com/apple-airpods-pro-2-nesil-magsafe-sarj-kutusu-usb-c-mtjv3tu-a-pm-HBC00004XM0O7
2. Philips Premium Airfryer XXL HD9650/90 · Trendyol · https://www.trendyol.com/philips/premium-airfryer-xxl-rapid-air-teknolojisi-7-2-lt-1-4-kg-fat-removal-teknolojisi-hd9650-90-p-14262809
3. La Roche-Posay Anthelios UVMune 400 SPF50+ 50 ml · Trendyol · https://www.trendyol.com/la-roche-posay/anthelios-uvmune-400-invisible-fluid-tum-cilt-tipleri-icin-yuksek-koruma-spf50-yuz-gunes-kremi-50ml-p-5770567
4. LEGO Classic Büyük Boy Yaratıcı Yapım Kutusu 10698 · Toyzz Shop · https://www.toyzzshop.com/lego-classic-yaratici-yapim-kutusu-10698
5. Logitech MX Master 3S · Amazon.com.tr · https://www.amazon.com.tr/Logitech-Performans-Kablosuz-Ergonomik-Bluetooth/dp/B07W5JKHFZ
6. Arzum Okka Minio Türk Kahvesi Makinesi · Arzum · https://www.arzum.com.tr/minio-turk-kahmaksorgul-2peu
7. Royal Canin Sterilised 37 Kedi Maması 2 kg · Petlebi · https://www.petlebi.com/kedi-urunleri/royal-canin-sterilised-37-kisirlastirilmis-kedi-mamasi-2kg.html
8. Sony DualSense PS5 Oyun Kolu · MediaMarkt · https://www.mediamarkt.com.tr/tr/product/_sony-playstation-5-dualsense-controller-ios-kablolu-ve-kablosuz-oyun-kolu-beyaz-153347180.html
9. Stanley Classic Termos 1 L · Hepsiburada · https://www.hepsiburada.com/stanley-classic-termos-1-l-yesil-pm-HBC00006Q7YW3
10. Atomik Alışkanlıklar, James Clear · Kitapyurdu · https://www.kitapyurdu.com/kitap/atomik-aliskanliklar/540793.html
11. Xiaomi Mi Robot Vacuum S10T · Hepsiburada · https://www.hepsiburada.com/xiaomi-mi-robot-vacuum-s10t-8000pa-akilli-robot-supurge-pm-HBC000034F8D5
12. Domyos Yoga Matı 5 mm · Decathlon · https://www.decathlon.com.tr/p/yoga-mati-5-mm-kahverengi/_/R-p-360462
13. Oral-B Pro 3 3500 Şarjlı Diş Fırçası · Amazon.com.tr · https://www.amazon.com.tr/Oral-B-Pro3-3500-Edilebilir-F%C4%B1r%C3%A7as%C4%B1-Hediyeli/dp/B09DGPF71X
14. Tefal Titanyum 2X XL Force Tava 28 cm · Trendyol · https://www.trendyol.com/tefal/c38506-titanyum-2x-xl-force-tava-28-cm-p-102321755
15. JBL Flip 6 Bluetooth Hoparlör · Vatan Bilgisayar · https://www.vatanbilgisayar.com/jbl-flip6-bluetooth-hoparlor-siyah.html

## 🕗 Gün akışı
09:15 geliştirme · 15:30 yeni özellik yok, test · **16:30 kod donar, teslim tamam** · 17:00 canlı demolar · 18:50 jüri · 19:00 ödül.

## 📦 Teslim (16:30'a kadar Drive klasörüne, takım adıyla alt klasör)
- `BILGI.txt`: takım adı, canlı URL, repo linki, tek cümle (kimin için, hangi problem).
- Repo: GitHub linki + zip (özelse info@saasbridge.co'ya erişim).
- Veriler: Scrape.do örnek çıktıları ve Satış Kiti PDF'leri.
- Medya: fal ile üretilen görsel ve videolar.
- Sunum dosyası (varsa).

## 📏 Kurallar
- Çalışmayan, kişisel veri toplayan ya da yanıltıcı içerik üreten ürün değerlendirmeye alınmaz.
- Ürün herkese açık bir URL'de çalışmalı.
- Kişisel veri toplanmaz/saklanmaz; yorum sahibinin adı ve profili alınmaz (KVKK).
- API anahtarları sunucu tarafında; frontend'de anahtar yok. Basit bir kullanım limiti olmalı.
- Üretilen görsel ve video ürünün gerçek özelliklerini değiştiremez, üründe olmayan özelliği gösteremez.
- Hazır şablon, açık kaynak ve AI kodlama araçları serbest; ürün bugün geliştirilmiş olmalı (repo geçmişi kontrol edilir).

## 🏆 Jüri kriterleri (her biri 10 puan)
💡 Fikir · ⚙️ Teknik uygulama (canlı, uçtan uca, sponsorlar kendi rolünde) · 🎤 Sunum (3 dk) · 💰 Ticari potansiyel.

## 💡 İpuçları
- Pazaryerleri JS ve bot korumalı: Scrape.do JS render, anti-bot, geo-targeting.
- Ham HTML'i elle ayrıştırmayın: sadeleştirip Wiro LLM'e verin, yapılandırılmış veri çıkarın.
- Video işlerini asenkron başlatın, kısa klip, ilerlemeyi gösterin.
