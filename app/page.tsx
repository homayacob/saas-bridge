import { SavedKits } from "@/components/favorites";
import { Clapperboard, Image as ImageIcon, Link2, MessageSquareQuote, PenLine, Scale } from "lucide-react";
import { HowItWorks } from "@/components/home/how-it-works";
import { WhyUs } from "@/components/home/why-us";
import { KitPreview } from "@/components/home/kit-preview";
import { HomeClient } from "@/components/home-client";
import { SiteFooter } from "@/components/kit-view";
import { listKits } from "@/lib/store";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const OUTPUTS = [
  { icon: Scale, title: "Pazar kartı", text: "Rakip fiyat ve stokları, fiyat aralığınız ve şeffaf fiyat önerisi." },
  { icon: MessageSquareQuote, title: "Müşteri sesi", text: "En çok övülen, şikâyet edilen ve sorulanlar; erişilebilirlik sinyalleri." },
  { icon: PenLine, title: "Ürün sayfası metni", text: "Başlık, kısa açıklama, sade dil ve en sık sorulan soruya cevap." },
  { icon: ImageIcon, title: "Kullanım sahnesi", text: "Gerçek fotoğraftan, ürün değiştirilmeden; alt metniyle." },
  { icon: Clapperboard, title: "6 sn video", text: "Sahneden detaya geçiş, ayrı altyazı izi." },
  { icon: Link2, title: "Kaynak izi + PDF", text: "Her içgörünün linki; tek tıkla paylaşılabilir PDF." },
];

export default async function Home() {
  const [samples, user] = await Promise.all([listKits(6), getSessionUser()]);
  return (
    <>
      <HomeClient samples={samples} user={user ? { username: user.username } : null}>
        <main>
          <SavedKits />
          <WhyUs />
          <section id="icerik" aria-labelledby="icerik-title" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brass">Kitin içinde</p>
                <h2 id="icerik-title" className="mt-2 font-display text-3xl font-semibold text-navy sm:text-4xl">
                  Bir link, satışa hazır tek bir kit.
                </h2>
                <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted">
                  Kategori ekibinizin her ürün için saatlerce topladığı bilgiyi dakikalar içinde, kaynaklarıyla birlikte getirir. Paylaşılabilir panel ve tek tıkla PDF.
                </p>
                <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                  {OUTPUTS.map((o) => (
                    <li key={o.title} className="flex h-full gap-3 rounded-xl border border-line bg-white p-4 transition-shadow duration-300 hover:shadow-[0_14px_30px_-20px_rgba(15,23,42,0.35)]">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-mist text-navy-2">
                          <o.icon aria-hidden size={18} />
                        </span>
                        <span>
                          <span className="block text-sm font-semibold text-navy">{o.title}</span>
                          <span className="block text-[13px] leading-snug text-muted">{o.text}</span>
                        </span>
                    </li>
                  ))}
                </ul>
              </div>
              <KitPreview />
            </div>
          </section>

          <section id="nasil" aria-labelledby="nasil-title" className="border-y border-line bg-white/60">
            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brass">Nasıl çalışır</p>
              <h2 id="nasil-title" className="mt-2 font-display text-3xl font-semibold text-navy sm:text-4xl">
                Üç ajan istasyonu, her rakamın kaynağı görünür.
              </h2>
              <HowItWorks />
              <div className="navy-sheen mt-8 overflow-hidden rounded-2xl border border-navy p-6 text-white sm:p-10">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brass-light">Cam kutu fiyat motoru</p>
                <p className="mt-2 max-w-3xl font-display text-xl leading-snug sm:text-3xl">
                  Başkaları veri gösterir ya da içerik üretir. Biz kararı veririz ve arkasındaki formülü gösteririz.
                </p>
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/80">
                  Stoktaki rakipler, stoksuz rakipler (Edgeworth), fiyat baskısı (Bertrand), farklılaştırma primi ve maliyet tabanı. Ekip modu ile her varsayımı siz ayarlarsınız; öneriler insan onayıyla uygulanır.
                </p>
                <a href="/formuller" className="mt-5 inline-flex min-h-11 items-center rounded-lg border border-brass-light/50 px-4 text-sm font-semibold text-brass-light hover:bg-white/5">
                  Formülleri inceleyin
                </a>
              </div>
            </div>
          </section>

          {samples.length > 0 && (
            <section aria-labelledby="ornek-title" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
              <h2 id="ornek-title" className="font-display text-2xl font-semibold text-navy sm:text-3xl">
                Örnek kitler
              </h2>
              <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                {samples.map((s) => (
                  <li key={s.id}>
                    <a href={`/kit/${s.id}`} className="group block overflow-hidden rounded-2xl border border-line bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgba(15,23,42,0.45)]">
                      <div className="aspect-[4/5] bg-white">
                        {s.image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img referrerPolicy="no-referrer" src={s.image} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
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
