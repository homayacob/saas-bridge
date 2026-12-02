"use client";

import { safeUrl } from "@/lib/extract";
import { ArrowDownRight, ArrowUpRight, ExternalLink, Lightbulb, Minus, Newspaper } from "lucide-react";
import type { Kit, NewsItem } from "@/lib/types";
import { cn } from "../format";
import { Section, Skeleton } from "../ui";

const IMPACT: Record<NewsItem["impact"], { label: string; cls: string; Icon: typeof Minus }> = {
  up: { label: "Fiyatı yukarı itebilir", cls: "border-brick/30 bg-brick/5 text-brick", Icon: ArrowUpRight },
  down: { label: "Fiyatı aşağı itebilir", cls: "border-teal/30 bg-teal/5 text-teal", Icon: ArrowDownRight },
  neutral: { label: "Nötr", cls: "border-line bg-page text-muted", Icon: Minus },
};

function fmtDate(d?: string) {
  if (!d) return "";
  const t = new Date(d);
  return Number.isNaN(+t) ? "" : t.toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });
}

export function NewsCard({ kit }: { kit: Kit }) {
  const n = kit.news;
  if (!n) {
    if (kit.status !== "running") return null;
    return (
      <Section id="haber" title="Haber sinyalleri" eyebrow="Güncel haberler · canlı" icon={<Newspaper size={22} />}>
        <div className="space-y-3">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-5/6" />
        </div>
      </Section>
    );
  }
  const relevant = n.items.filter((x) => x.impact !== "neutral");
  const neutral = n.items.filter((x) => x.impact === "neutral");
  return (
    <Section id="haber" title="Haber sinyalleri" eyebrow={`Güncel haberler · “${n.query}”`} icon={<Newspaper size={22} />}>
      <p className="rounded-xl border border-navy/10 bg-mist p-4 text-[15px] leading-snug text-navy">
        <span className="font-semibold">Fiyat bağlamı: </span>
        {n.takeaway}
      </p>
      {n.ideas && n.ideas.length > 0 && (
        <div className="mt-4 rounded-xl border border-brass/30 bg-brass/5 p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.1em] text-brass">
            <Lightbulb size={16} aria-hidden /> Haberden fikirler
          </h3>
          <ol className="mt-2 space-y-2">
            {n.ideas.map((idea, i) => (
              <li key={i} className="text-[15px] leading-snug text-ink">
                <span className="mr-2 rounded-full border border-line bg-white px-2 py-0.5 text-xs font-semibold text-navy-2">{idea.type}</span>
                <span className="font-semibold">{idea.title}:</span> {idea.action}
                {idea.newsUrl && (
                  <a href={safeUrl(idea.newsUrl)} target="_blank" rel="noreferrer" className="ml-1 inline-flex items-center gap-1 text-sm text-navy-2 underline-offset-2 hover:underline">
                    kaynak haber <ExternalLink size={12} aria-hidden />
                  </a>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
      {relevant.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {relevant.map((it, i) => {
            const imp = IMPACT[it.impact] ?? IMPACT.neutral;
            return (
              <li key={i} className="rounded-xl border border-line bg-page/60 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold", imp.cls)}>
                    <imp.Icon size={14} aria-hidden />
                    {imp.label}
                  </span>
                  <span className="text-xs text-muted">
                    {it.source}
                    {fmtDate(it.date) ? ` · ${fmtDate(it.date)}` : ""}
                  </span>
                </div>
                <p className="mt-2 text-[15px] font-semibold leading-snug text-ink">{it.summary}</p>
                <p className="mt-1 text-sm text-muted">{it.why}</p>
                <a
                  href={safeUrl(it.url)}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm text-navy-2 underline-offset-2 hover:underline"
                >
                  Haberi aç: {it.title.length > 80 ? it.title.slice(0, 80) + "…" : it.title}
                  <ExternalLink size={14} aria-hidden />
                </a>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted">Fiyatı etkileyecek güncel bir haber yok.</p>
      )}
      {neutral.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="min-h-11 cursor-pointer py-2 font-medium text-navy-2">Diğer haberler ({neutral.length})</summary>
          <ul className="mt-1 space-y-2">
            {neutral.map((it, i) => (
              <li key={i} className="rounded-lg border border-line bg-page/60 p-3">
                <p className="text-ink">{it.summary}</p>
                <a href={safeUrl(it.url)} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1 text-xs text-navy-2 underline-offset-2 hover:underline">
                  {it.source}
                  {fmtDate(it.date) ? ` · ${fmtDate(it.date)}` : ""} <ExternalLink size={12} aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="mt-4 text-xs text-muted">
        Haberler fiyat formülünü değiştirmez; önerinin yanında karar bağlamı olarak gösterilir. Son kararı ekip verir.
      </p>
    </Section>
  );
}
