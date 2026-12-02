import { BrainCircuit, PackageSearch, WandSparkles } from "lucide-react";
import { HomeClient } from "@/components/home-client";
import { SiteFooter } from "@/components/kit-view";
import { listKits } from "@/lib/store";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    icon: PackageSearch,
    title: "Topla",
    who: "Scrape.do",
    text: "Ürün sayfanız, fiyat karşılaştırma ve yorum sayfaları istek anında canlı taranır. Önceden kaydedilmiş veri yok.",
  },
  {
    icon: BrainCircuit,
    title: "Analiz et",
    who: "Wiro",
    text: "Wiro ajanı kaynakları seçer, fiyat ve stokları çıkarır, yorumları ve soruları özetler; her içgörü kaynağına bağlanır.",
  },
  {
    icon: WandSparkles,
    title: "Hazırla",
    who: "fal",
    text: "Gerçek ürün fotoğrafından kullanım sahnesi ve 6 saniyelik altyazılı video. Ürün hiçbir karede değiştirilmez.",
  },
];

export default async function Home() {
  const samples = await listKits(6);
  return (
    <>
      <HomeClient samples={samples}>
        <main>
          <section id="nasil" aria-labelledby="nasil-title" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brass">Nasıl çalışır</p>
            <h2 id="nasil-title" className="mt-2 font-display text-3xl font-semibold text-navy sm:text-4xl">
              Üç adım, her rakamın kaynağı görünür.
            </h2>
            <ol className="mt-8 grid gap-4 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-2xl border border-line bg-white p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy text-brass-light">
                      <s.icon aria-hidden size={22} />
                    </span>
                    <span className="tnum font-display text-3xl font-semibold text-line">0{i + 1}</span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-navy">
                    {s.title} <span className="text-sm font-medium text-muted">· {s.who}</span>
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{s.text}</p>
                </li>
              ))}
            </ol>
            <div className="mt-6 rounded-2xl border border-line bg-navy p-6 text-white sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brass-light">Cam kutu fiyat motoru</p>
              <p className="mt-2 max-w-3xl font-display text-xl leading-snug sm:text-2xl">
                Başkaları veri gösterir ya da içerik üretir. Biz kararı veririz ve arkasındaki formülü gösteririz.
              </p>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/80">
                Stoktaki rakipler, stoksuz rakipler (Edgeworth), fiyat baskısı (Bertrand), farklılaştırma primi ve maliyet tabanı. Ekip modu ile her varsayımı siz ayarlarsınız; öneriler insan onayıyla uygulanır.
              </p>
            </div>
          </section>

          {samples.length > 0 && (
            <section aria-labelledby="ornek-title" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
              <h2 id="ornek-title" className="font-display text-2xl font-semibold text-navy sm:text-3xl">
                Örnek kitler
              </h2>
              <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                {samples.map((s) => (
                  <li key={s.id}>
                    <a href={`/kit/${s.id}`} className="group block overflow-hidden rounded-2xl border border-line bg-white">
                      <div className="aspect-[4/5] bg-white">
                        {s.image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={s.image} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
                        )}
                      </div>
                      <div className="p-3 sm:p-4">
                        <p className="text-xs text-muted">{s.site}</p>
                        <p className="line-clamp-2 text-sm font-semibold text-navy sm:text-base">{s.name}</p>
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </main>
        <SiteFooter />
      </HomeClient>
    </>
  );
}
