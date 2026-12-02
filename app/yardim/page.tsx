import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Yardım ve iletişim · Hoelia" };

const FAQ = [
  ["Hoelia ne yapar?", "Bir ürün linkinden canlı rakip fiyat ve stokları, müşteri yorumlarını ve güncel haberleri toplar; kanıtlı bir fiyat önerisi, haberden kampanya fikirleri, ürün sayfası metni, görseller ve altyazılı video hazırlar."],
  ["Nasıl başlarım?", "Ana sayfaya ürün linkini yapıştırıp “Satış Kitini Oluştur”a basın ya da örnek ürünlerden birini seçin. Kit yaklaşık bir dakikada hazırlanır. Kitlerinizi saklamak için ücretsiz hesap açın."],
  ["Fiyat önerisi otomatik mi uygulanır?", "Hayır. Hoelia yalnızca öneri verir ve formülünü gösterir; fiyat değişikliği her zaman ekibinizin onayıyla yapılır."],
  ["Haberden fikirler nedir?", "Ürün ve markayla ilgili güncel haberlerden çıkarılan, bu hafta uygulanabilir kampanya, fiyat zamanlaması veya içerik fikirleri. Her fikir dayandığı haberin linkiyle gelir."],
  ["Kişisel veri tutuyor musunuz?", "Hayır. Yorumcu adı ve profili alınmaz; hesaplar e-posta olmadan, kullanıcı adı ve şifreyle açılır (KVKK)."],
  ["Okumak istemiyorum, sesli kullanabilir miyim?", "Evet. Sağ alttaki “Sesli asistan” siteyi ve kit özetini Türkçe okur; mikrofonla “nasıl çalışır”, “özeti oku”, “fiyat” gibi komutlar verebilirsiniz."],
];

export default function YardimPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/" className="flex items-center gap-2 font-display text-xl font-semibold text-navy">
        <img src="/logo.jpg" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
        Hoelia
      </Link>
      <p className="mt-8 text-xs font-semibold uppercase tracking-[0.2em] text-brass">Destek</p>
      <h1 className="mt-2 font-display text-4xl text-navy">Yardım ve iletişim</h1>
      <div className="mt-8 space-y-3">
        {FAQ.map(([q, a]) => (
          <details key={q} className="rounded-xl border border-line bg-white p-4">
            <summary className="min-h-8 cursor-pointer font-semibold text-navy">{q}</summary>
            <p className="mt-2 text-[15px] leading-relaxed text-ink/85">{a}</p>
          </details>
        ))}
      </div>
      <section aria-labelledby="iletisim" className="mt-10 rounded-2xl bg-navy p-6 text-white">
        <h2 id="iletisim" className="font-display text-2xl">İletişim</h2>
        <p className="mt-2 text-white/85">Hoelia, Buildathon ’26’da Takım Hazırız tarafından geliştirildi. Ekip planı, demo veya iş birliği için bize ulaşın.</p>
        <a href="https://github.com/homayacob/saas-bridge" target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-brass px-5 font-semibold text-white hover:brightness-110">
          Proje sayfası ve iletişim
        </a>
      </section>
    </main>
  );
}
