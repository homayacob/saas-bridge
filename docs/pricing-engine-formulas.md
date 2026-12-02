# Cam kutu fiyat motoru: formül sayfası (Buildathon için v1, v2 yol haritası)

Amaç: Scrape.do ile toplanan canlı rakip verisini, kategori ekibinin görebileceği, ayarlayabileceği ve onaylayabileceği bir fiyat kararına çevirmek. Her sayı formülünü ve kaynağını gösterir. Teori: Finansal Piyasalar için Endüstriyel Organizasyon dersleri (Ders 2 Tekel, Ders 3 Statik Rekabet, Ders 4 Dinamik Rekabet) ve Pindyck & Rubinfeld 2. bölüm (esneklik). Bkz. `economics-sources-index.md`.

İki mod:
- Ekip modu: tüm ağırlıklar, eşikler ve varsayımlar görünür kaydırıcılardır.
- Otomatik pilot: aynı formüller varsayılan değerlerle; çıktı tek bir önerilen fiyat ve tek cümlelik gerekçedir.
- Her iki modda da onayı insan verir. Motor asla otomatik fiyat değiştirmez (bkz. Koruyucu kurallar).

## 0. Ürün başına girdiler

| Sembol | Anlamı | Kaynak |
|---|---|---|
| p0 | Mevcut fiyatımız (brüt, KDV dahil) | Girdi linki (schema.org Product) |
| p_i, s_i | Rakip i'nin fiyatı ve stok durumu (1/0) | Scrape.do, en az 2 kaynak |
| ship_i | Alıcıdan alınan kargo (ücretsizse 0) | Taranan sayfa |
| conf_i | Eşleşme güveni (GTIN = 1.0, model kodu + varyant = 0.8, yalnızca isim = 0.5) | Eşleştirme adımı |
| c | Birim maliyet, KDV hariç (isteğe bağlı) | Ekip girdisi |
| k | KDV hariç fiyat üzerinden kanal komisyonu (kendi sitesi için 0) | Ekip girdisi veya kanal varsayılanı |
| v | KDV oranı (varsayılan 0.20) | Varsayılan |
| m_min | Net gelir üzerinden asgari marj (varsayılan 0.10) | Ekip girdisi |
| eps | Firma düzeyinde talebin fiyat esnekliği (isteğe bağlı) | Kendi satış verisi veya kategori varsayılanı |

Etkin rakip fiyatı: e_i = p_i + ship_i. Kararda yalnızca conf_i >= 0.8 olan rakipler kullanılır; diğerleri soluk gösterilir.

## 1. Piyasadaki konum (betimleyici)
- Stoktaki küme S = { e_i : s_i = 1, conf_i >= 0.8 }.
- S'nin min, P25, medyan (P50), P75 ve max değerleri raporlanır.
- Konum endeksi: PI = (p0 - P50) / P50. "Stoktaki medyanın %x üstünde/altında" olarak gösterilir.
- En ucuz stoktaki rakibe fark: g = (p0 - min(S)) / min(S).

## 2. Bertrand kontrolü (aynı ürün)
Homojen ürünlerde ve fiyat rekabetinde alıcılar en düşük fiyata gider; fiyat kırma fiyatı marjinal maliyete doğru iter (Bertrand paradoksu). Farklı sitelerde aynı GTIN neredeyse homojendir.
- g > %3 ve farklılaşma avantajımız yoksa (bölüm 4) "fiyat baskısı" işareti konur.

## 3. Edgeworth kontrolü (kapasite kısıtı olarak stoksuzluk)
Kapasite kısıtları Bertrand sonucunu bozar; tedarik edemeyen rakip talebi çalamaz.
- Stokta olmayan rakipler S'den çıkarılır.
- Fırsat işareti: "Daha ucuz rakiplerden n tanesi stokta yok". Referans fiyat, listelenen en ucuz değil, stoktaki en ucuz fiyattır.

## 4. Farklılaşma primi
Ürün farklılaşması (dikey: kalite ve itibar; yatay: özellik ve kolaylık; mekânsal: teslimat hızı) satıcının p > MC tutmasını sağlar.
- delta = toplam_j ( w_j * a_j ), a_j ∈ {0,1}: ücretsiz kargo, daha hızlı teslimat, daha uzun garanti, daha yüksek satıcı puanı, taksit.
- Varsayılan ağırlıklar her biri %0,5–%1; delta en fazla %5. Ağırlıklar bir sezgiseldir ve arayüzde böyle etiketlenir; ekip ayarlar.

## 5. Maliyet tabanı (yalnızca c verildiğinde)
Birim net gelir: net = p / (1 + v) * (1 - k). Kâr = net - c - ship_own. Net üzerinden marj = kâr / net.

  p_floor = (1 + v) * (c + ship_own) / ( (1 - k) * (1 - m_min) )

Basitleştirme: Türk pazaryerleri komisyonun kendisine de KDV uygular; v1 bunu yok sayar ve arayüzde belirtir.

## 6. Lerner marjı (yalnızca eps biliniyorsa) — v2
MR = P (1 + 1/eps). MR = MC ise (P - MC) / P = -1 / eps, dolayısıyla P* = MC * eps / (1 + eps), eps < -1 için geçerlidir.
- Satış verisi olmadan v1: eps, kategori varsayılanı olan isteğe bağlı bir kaydırıcıdır ve açıkça "varsayım" olarak işaretlenir.
- Uygulama notu: komisyon k > 0 iken §5 ile tutarlı brüt Lerner fiyatı (1 + v) * P* / (1 - k) olur.

## 7. Öneri (otomatik pilot)

  ref       = min(S)                              (stoktaki en ucuz, yüksek güvenli eşleşme)
  candidate = ref * (1 + delta)
  eps biliniyorsa: candidate = min(candidate, P*_gross), P*_gross = (1 + v) * P*
  final     = max( p_floor, min( candidate, P75(S) ) )

- p_floor > P75(S) ise fiyat yerine "mevcut maliyetle rekabetçi değil" işareti verilir.
- Cümle: "Önerilen fiyat {final} TL (şu ana göre {fark}). Stoktaki en ucuz rakip {ref} TL ({site}); {n} daha ucuz rakip stokta yok; %{m_min} marjdaki tabanınız {p_floor} TL." Her sayı kaynak sayfasına ve tarama zamanına bağlanır.

## 8. Koruyucu kurallar (Ders 4 ve Türk rekabet hukuku)
- Satıcılar arasında tekrarlanan fiyat eşleştirme örtülü anlaşmayı (tacit collusion) sürdürebilir.
- Rekabet Kurumu Trendyol soruşturmasını, otomatik fiyatlamanın satıcılar için isteğe bağlı kalması ve fiyat kurallarının belirli satıcıları hedefleyememesi taahhütleriyle kapattı (rekabet.gov.tr, 28 Kasım 2024).
- Bu nedenle: yalnızca öneri, insan onayı, "X satıcısının her zaman altına in" türünde kural yok, taban kendi maliyetimize dayalı, her karar gerekçesiyle kaydedilir.

## 9. Çözümlü örnek (gösterim amaçlı rakamlar, gerçek fiyat değildir) — birim testi
JBL Flip 6, kendi site (k = 0), v = 0.20, c = 3.300 TL, ship_own = 0, m_min = 0.10, p0 = 4.499 TL.
Rakipler: A 4.299 stokta; B 4.199 stokta yok; C 4.399 stokta; D 4.599 stokta. Hepsi GTIN eşleşmesi, ücretsiz kargo.
1. S = {4.299; 4.399; 4.599}. Medyan 4.399. PI = +%2,3. g = +%4,7. P75 = 4.499 (doğrusal enterpolasyon).
2. Bertrand işareti: g > %3, fiyat baskısı.
3. Edgeworth: B (4.199) stokta yok, bu yüzden ref = 4.299.
4. delta: 2 yıl garanti, delta = %2. candidate = 4.385.
5. p_floor = 1,2 * 3.300 / (1 * 0,9) = 4.400.
6. eps = -12 ise: P*_gross = 4.320 (yalnızca v2).
7. final = 4.400. Kontrol: net = 3.666,67; kâr = 366,67; marj = %10,0.

## 10. Kendi SaaS fiyatlandırmamız
Sürümleme menüsü (ikinci derece fiyat ayrımcılığı): takip edilen SKU sayısı ve yenileme sıklığına göre katmanlar, en üst katmanda API erişimi. Fiyatlar müşterilerle doğrulanana kadar hipotezdir.

## Kapsam
- v1 (bugün): bölüm 1–5 ve 7, isteğe bağlı eps kaydırıcısı, arayüzde koruyucu kural metni.
- v2: gerçek esneklikle bölüm 6; onaylanan fiyat değişikliklerinin sonuçlarından öğrenme, yalnızca gerçek geri bildirim verisi oluştuğunda.
