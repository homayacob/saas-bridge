"use client";

import { RecentTracker } from "./favorites";
import { PromoVideoCard, StoreLinksCard } from "./kit/promo-and-stores";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import type { Kit } from "@/lib/types";
import { AgentTheater } from "./kit/agent-theater";
import { AnswerCards } from "./kit/answer-cards";
import { contentAnswer, marketAnswer, voiceAnswer } from "./kit/answers";
import { CopyCard } from "./kit/copy-card";
import { KitHeader } from "./kit/kit-header";
import { isTab, TabBar, TabPanel, type TabKey } from "./kit/kit-tabs";
import { MarketCard } from "./kit/market-card";
import { NewsCard } from "./kit/news-card";
import { ProductSummary } from "./kit/product-summary";
import { SourcesCard } from "./kit/sources-card";
import { StoryCanvas } from "./kit/story-canvas";
import { VoiceCard } from "./kit/voice-card";
import { Reveal } from "./reveal";

function lead(a: { ready: boolean; headline: string; detail: string }, fallback: string) {
  return a.ready ? `${a.headline} — ${a.detail}` : fallback;
}

export function KitView({ kit, live = false }: { kit: Kit; live?: boolean }) {
  const [tab, setTab] = useState<TabKey>("pazar");
  const barRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  // Tab lives in the URL hash (#pazar, #ses, #icerik, #kaynak) so shared links open the right section.
  useEffect(() => {
    const apply = () => {
      const h = window.location.hash.replace("#", "");
      if (isTab(h)) setTab(h);
    };
    const t = setTimeout(apply, 0);
    window.addEventListener("hashchange", apply);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", apply);
    };
  }, []);

  const change = useCallback((k: TabKey) => {
    setTab(k);
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${k}`);
  }, []);

  const open = useCallback(
    (k: TabKey) => {
      change(k);
      barRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    },
    [change, reduce],
  );

  const okSources = kit.sources.filter((s) => s.status === "ok").length;

  return (
    <div className="pb-24 sm:pb-10">
      <KitHeader kit={kit} />
      <main className="mx-auto max-w-6xl space-y-5 px-4 pt-5 sm:space-y-6 sm:px-6 sm:pt-7">
        {kit.status === "error" && (
          <p role="alert" className="rounded-xl border border-brick bg-brick/10 p-4 text-sm text-brick">
            Kit tamamlanamadı{kit.error ? `: ${kit.error}` : "."} Toplanabilen veriler aşağıda.
          </p>
        )}
        <ProductSummary kit={kit} />
        {kit.product && <RecentTracker kit={{ id: kit.id, name: kit.product.name, image: kit.media.sceneUrl ?? kit.product.images[0], site: kit.product.site }} />}
        <AgentTheater kit={kit} live={live} />
        {kit.warnings?.length > 0 && (
          <ul className="space-y-1 rounded-xl border border-line bg-white p-4 text-sm text-muted" aria-label="Uyarılar">
            {kit.warnings.map((w, i) => (
              <li key={i}>• {w}</li>
            ))}
          </ul>
        )}
        <Reveal>
          <AnswerCards kit={kit} onOpen={open} />
        </Reveal>

        <div ref={barRef} className="scroll-mt-[57px] sm:scroll-mt-[65px]">
          <TabBar active={tab} onChange={change} />
        </div>

        <TabPanel k="pazar" active={tab} lead={lead(marketAnswer(kit), "Rakip fiyat ve stoklar toplanıyor…")}>
          <MarketCard kit={kit} />
          <StoreLinksCard kit={kit} />
          <NewsCard kit={kit} />
        </TabPanel>
        <TabPanel k="ses" active={tab} lead={lead(voiceAnswer(kit), "Yorumlar ve soru-cevaplar analiz ediliyor…")}>
          <VoiceCard kit={kit} />
        </TabPanel>
        <TabPanel k="icerik" active={tab} lead={lead(contentAnswer(kit), "Metin, görseller ve video hazırlanıyor…")}>
          <PromoVideoCard kit={kit} />
          <CopyCard kit={kit} />
          <StoryCanvas kit={kit} />
        </TabPanel>
        <TabPanel
          k="kaynak"
          active={tab}
          lead={`${okSources} canlı kaynak bu istek sırasında tarandı. Her içgörü aşağıdaki sayfalardan birine bağlıdır.`}
        >
          <SourcesCard kit={kit} />
        </TabPanel>
      </main>
      <SiteFooter />
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="mx-auto mt-12 max-w-6xl border-t border-line px-4 py-8 text-sm text-muted sm:px-6">
      <div className="mb-6 flex items-center gap-4 rounded-2xl border border-line bg-white p-4">
        <img src="/qr-hoelia.png" alt="Hoelia canlı sitesinin QR kodu" width={96} height={96} className="h-24 w-24 shrink-0 rounded-lg" />
        <div>
          <p className="font-display text-lg text-navy">Telefonla açın</p>
          <p className="text-sm text-muted">QR kodu okutun; Hoelia’yı kendi telefonunuzda canlı deneyin.</p>
        </div>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-display text-base font-semibold text-navy">Hoelia</span> · Kategori ekipleri için Satış Kiti · Takım Hazırız
        </p>
        <nav aria-label="Alt bağlantılar" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/formuller" className="underline underline-offset-2 hover:text-navy-2">Formüller</Link>
          <Link href="/yardim" className="underline underline-offset-2 hover:text-navy-2">Yardım ve iletişim</Link>
          <span>Fiyat önerileri insan onayıyla uygulanır</span>
        </nav>
      </div>
      <p className="mt-3 text-xs">
        KVKK: Yorum sahiplerinin adı ve profili toplanmaz, saklanmaz. API anahtarları yalnızca sunucuda tutulur.
      </p>
    </footer>
  );
}
