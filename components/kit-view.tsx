"use client";

import Link from "next/link";
import type { Kit } from "@/lib/types";
import { CopyCard } from "./kit/copy-card";
import { KitHeader } from "./kit/kit-header";
import { MarketCard } from "./kit/market-card";
import { NewsCard } from "./kit/news-card";
import { ProductHero } from "./kit/product-hero";
import { SourcesCard } from "./kit/sources-card";
import { StoryCanvas } from "./kit/story-canvas";
import { VoiceCard } from "./kit/voice-card";
import { Reveal } from "./reveal";
import { AgentTheater } from "./kit/agent-theater";
import { Tilt } from "./tilt";

export function KitView({ kit, live = false }: { kit: Kit; live?: boolean }) {
  return (
    <div className="pb-24 sm:pb-10">
      <KitHeader kit={kit} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6 sm:space-y-8 sm:px-6 sm:pt-8">
        {kit.status === "error" && (
          <p role="alert" className="rounded-xl border border-brick bg-brick/10 p-4 text-sm text-brick">
            Kit tamamlanamadı{kit.error ? `: ${kit.error}` : "."} Toplanabilen veriler aşağıda.
          </p>
        )}
        <AgentTheater kit={kit} live={live} />
        {kit.warnings?.length > 0 && (
          <ul className="space-y-1 rounded-xl border border-line bg-white p-4 text-sm text-muted" aria-label="Uyarılar">
            {kit.warnings.map((w, i) => (
              <li key={i}>• {w}</li>
            ))}
          </ul>
        )}
        <Reveal>
          <ProductHero kit={kit} />
        </Reveal>
        <Reveal delay={live ? 0 : 0.05}>
          <Tilt max={3}>
            <MarketCard kit={kit} />
          </Tilt>
        </Reveal>
        <Reveal delay={live ? 0 : 0.08}>
          <NewsCard kit={kit} />
        </Reveal>
        <div className="grid gap-6 sm:gap-8 lg:grid-cols-2 lg:items-start">
          <Reveal delay={live ? 0 : 0.1}>
            <VoiceCard kit={kit} />
          </Reveal>
          <Reveal delay={live ? 0 : 0.15}>
            <CopyCard kit={kit} />
          </Reveal>
        </div>
        <Reveal delay={live ? 0 : 0.2}>
          <StoryCanvas kit={kit} />
        </Reveal>
        <Reveal delay={live ? 0 : 0.25}>
          <SourcesCard kit={kit} />
        </Reveal>
      </main>
      <SiteFooter />
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="mx-auto mt-12 max-w-6xl border-t border-line px-4 py-8 text-sm text-muted sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-display text-base font-semibold text-navy">Hazırız</span> · Kategori ekipleri için Satış Kiti
        </p>
        <nav aria-label="Alt bağlantılar" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/formuller" className="underline underline-offset-2 hover:text-navy-2">Formüller</Link>
          <span>Fiyat önerileri insan onayıyla uygulanır</span>
        </nav>
      </div>
      <p className="mt-3 text-xs">
        KVKK: Yorum sahiplerinin adı ve profili toplanmaz, saklanmaz. API anahtarları yalnızca sunucuda tutulur.
      </p>
    </footer>
  );
}
