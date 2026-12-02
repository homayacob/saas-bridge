# Hazırız · Satış Kiti

Türkiye'deki orta ölçekli online perakendecilerin **kategori ekipleri** için B2B SaaS: bir ürün linkini dakikalar içinde kaynaklı bir **Satış Kiti**'ne ve şeffaf bir **fiyat kararına** çevirir.

Buildathon '26 · Case "Sinyalden Satışa" · Takım Hazırız.

## Nasıl çalışır
1. **Scrape.do** ürün sayfasını, Akakçe satıcı listesini ve yorum/soru-cevap sayfalarını her istekte canlı tarar.
2. **Wiro** (LLM gateway, 6 adım) ürün kimliğini çıkarır, hangi kaynakların taranacağına karar verir, satıcı tekliflerini ve müşteri sesini analiz eder, ürün sayfası metnini ve video hikâyesini yazar.
3. **Glass-box fiyat motoru** (`lib/pricing.ts`) formül sayfasının v1 bölümlerini (§1–5, §7) uygular: konum, Bertrand, Edgeworth, farklılaşma primi, maliyet tabanı, öneri. İnsan onayı olmadan fiyat değişmez.
4. **fal** gerçek ürün fotoğrafından kullanım sahnesi (nano-banana edit) ve 6 sn video (Seedance, sahne → detay) üretir. Altyazı ayrı bir WebVTT izi; alt metin her görselde.

Çıktı: herkese açık `/kit/[id]` paneli + tek tıkla PDF.

## Çalıştırma
```bash
npm install
cp .env.example .env.local   # anahtarları girin
npm run dev
npx vitest run               # fiyat motoru testleri (§9 örneği → 4.400 TL)
```

## Belgeler
`docs/` — case yönergesi, strateji kararları, fiyat formülleri, erişilebilir medya spesifikasyonu, ekonomi kaynakları.

## Kurallar
API anahtarları yalnızca sunucuda. Yorumcu adı/profil alınmaz (KVKK). Görsel ve video yalnızca gerçek fotoğraftan düzenlenir; ürün özellikleri değiştirilmez. Basit kullanım limiti: tarayıcı başına 10 dakikada 3 kit.
