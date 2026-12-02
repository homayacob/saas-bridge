# Hoelia · Satış Kiti

**Sinyalden satışa:** Bir ürün linkini, dakikalar içinde kanıtlı bir fiyat kararına ve satışa hazır içeriğe çeviren yapay zekâ ajanı.

Buildathon '26 · Case: "Sinyalden Satışa" · **Takım Hazırız**

🔗 **Canlı site:** https://scanning-percent-transportation-mistress.trycloudflare.com
📱 QR kod: `public/qr-hoelia.png`

---

## Kimin için?

Türkiye'deki **orta ölçekli online perakendecilerin kategori ekipleri** (1.000–50.000 ürün). Analist ekibi olmadan her ürün için kaynaklı bir fiyat kararı ve satışa hazır içerik isteyen ekipler. Kendi sitesi olmayan küçük satıcılar (KOBİ) da kişisel panelle kullanabilir.

## Üç soruya cevap

| Soru | Hoelia ne yapar? |
|---|---|
| Ürün piyasada nerede duruyor? | Rakip fiyat ve stokları canlı toplar; **cam kutu fiyat motoru** formülüyle tek bir önerilen fiyat verir (insan onayıyla). |
| Müşteri neyi önemsiyor, neden vazgeçiyor? | Yorumları ve soru-cevapları analiz eder: en çok övülen 3 özellik, en çok şikâyet edilen 3 konu, en sık sorulan sorular, erişilebilirlik sinyalleri — her biri kaynak linkiyle. |
| Ürün sayfası nasıl daha çok satar? | Başlık, kısa açıklama, sade dil metni, SSS cevabı; Pathos · Logos · Ethos hikâye defteri; gerçek fotoğraftan görseller ve altyazılı video. |

## Öne çıkanlar

- **Cam kutu fiyat motoru** (`lib/pricing.ts`): Konum, Bertrand, Edgeworth, farklılaşma primi, maliyet tabanı ve öneri. Formüller `docs/pricing-engine-formulas.md`, örnek hesap birim testiyle doğrulanır (4.400 TL).
- **Varsayılan olarak erişilebilir:** Görsellerde alt metin, videoda ayrı altyazı izi, sade dil açıklaması ve **sesli asistan** (sayfayı Türkçe okur, mikrofonla komut alır).
- **Haber sinyalleri ve haberden fikirler:** Güncel haberler fiyat bağlamına ve bu hafta uygulanabilir kampanya/içerik fikirlerine dönüşür.
- **Kanal videoları:** Pazaryeri (1:1), Reels/TikTok (9:16), Web (16:9).
- **Kişisel panel:** Kullanıcı adı + şifre ile hesap (e-posta yok), kitlerim, favoriler, son görüntülenenler, fiyat motoru ayarları.
- **Mağaza bağlantıları:** Ürünü Trendyol, Hepsiburada, MediaMarkt, Amazon TR, n11, Vatan, Teknosa ve Akakçe'de açar.
- **Tek tıkla PDF** ve herkese açık paylaşım linki.

## Teknoloji akışı (sponsorlar kendi rolünde)

| Rol | Sponsor | Ne yapar? |
|---|---|---|
| Yönetir | **Wiro** (LLM gateway) | Ürün kimliği, kaynak seçimi, teklif çıkarma, müşteri sesi, haber analizi, metin, hikâye — kit başına ~8 çağrı |
| Veri getirir | **Scrape.do** | Ürün sayfası, Akakçe satıcı listesi, yorum/soru-cevap sayfaları, Google News — her istekte canlı |
| İçerik üretir | **fal** | Gerçek fotoğraftan kullanım sahnesi ve hikâye görselleri, 6 sn video, kanal varyantları |

## Kurallar

- API anahtarları yalnızca sunucuda (`.env.local`), repoda yok.
- **KVKK:** Yorumcu adı/profili hiçbir yerde tutulmaz; ham örnek çıktılar da temizlenir.
- Görsel ve video yalnızca gerçek fotoğraftan düzenlenir; ürün özellikleri değiştirilmez.
- Basit kullanım limiti: tarayıcı başına 10 dakikada 3 kit, hesapla 10 kit.
- Fiyat önerileri hiçbir zaman otomatik uygulanmaz.

## Çalıştırma

```bash
npm install
cp .env.example .env.local   # SCRAPEDO_TOKEN, WIRO_API_KEY, WIRO_API_SECRET, FAL_KEY
npm run build && npm start   # http://localhost:3000
npx vitest run               # fiyat motoru testleri
```

## Klasörler

| Yol | İçerik |
|---|---|
| `app/` | Sayfalar (ana sayfa, kit, panel, giriş, yardım, formüller) ve API uçları |
| `components/` | Arayüz bileşenleri (kit sekmeleri, hikâye defteri, 3B sahne, sesli asistan) |
| `lib/agent.ts` | Ajan akışı (Scrape.do → Wiro → fal) |
| `lib/pricing.ts` | Cam kutu fiyat motoru + testleri |
| `docs/` | Case yönergesi, strateji kararları, fiyat formülleri, erişilebilirlik, ekonomi kaynakları, demo senaryosu |
| `scripts/` | Duman testi, 15 ürün toplu çalıştırma, teslim paketi |

## Ekip

**Takım Hazırız** — Buildathon '26 · Ürün: **Hoelia**
