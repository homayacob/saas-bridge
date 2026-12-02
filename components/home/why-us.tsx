import { Accessibility, Building2, Scale } from "lucide-react";

const CARDS = [
  {
    Icon: Scale,
    title: "Cam kutu fiyat motoru",
    text: "Mağazanıza tek bir önerilen fiyat verir ve formülünü gösterir: stoktaki rakipler, stokta olmayan ucuz rakipler (Edgeworth), farklılaşma priminiz ve maliyet tabanınız. Otomatik fiyat değişikliği yok; son kararı ekibiniz onaylar.",
  },
  {
    Icon: Accessibility,
    title: "Varsayılan olarak erişilebilir",
    text: "Her kitte görme engelliler için alt metin, işitme engelliler için ayrı altyazı izi, sade dil açıklaması ve yorumlardan çıkarılan erişilebilirlik sinyalleri (tek elle kullanım, okunaklı ekran…) hazır gelir. Sitenin kendisi de herkes için: sesli asistan sayfayı okur ve mikrofonla komut alır. Avrupa Erişilebilirlik Yasası’na hazırlık için de yardımcıdır.",
  },
  {
    Icon: Building2,
    title: "Kimin için?",
    text: "Türkiye’deki orta ölçekli online perakendecilerin kategori ekipleri (1.000–50.000 ürün). Analist ekibi olmadan, her ürün için kanıtlı fiyat kararı ve satışa hazır içerik isteyen ekipler.",
  },
];

/** Differentiators + target user, stated plainly on the home page. */
export function WhyUs() {
  return (
    <section aria-labelledby="neden-title" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass">Farkımız</p>
      <h2 id="neden-title" className="mt-2 font-display text-3xl text-navy sm:text-4xl">
        Neden Hoelia?
      </h2>
      <p className="mt-3 max-w-2xl text-muted">Diğer araçlar ya veri gösterir ya içerik üretir. Biz kararı veririz ve arkasındaki formülü, kaynağı ve erişilebilir içeriği birlikte sunarız.</p>
      <ul className="mt-8 grid gap-5 md:grid-cols-3">
        {CARDS.map(({ Icon, title, text }) => (
          <li key={title} className="rounded-2xl border border-line bg-white p-6 shadow-sm">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-navy text-brass-light">
              <Icon size={22} aria-hidden />
            </span>
            <h3 className="mt-4 font-display text-xl text-navy">{title}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-ink/80">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
