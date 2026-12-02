"use client";

import { PenLine } from "lucide-react";
import type { Kit } from "@/lib/types";
import { CopyButton, Section, Skeleton, SourceChips } from "../ui";

function Block({ label, text, as = "p" }: { label: string; text: string; as?: "p" | "h3" }) {
  const Tag = as;
  return (
    <div className="rounded-xl border border-line bg-page/60 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brass">{label}</p>
        <CopyButton text={text} label={`${label} kopyala`} />
      </div>
      <Tag className={as === "h3" ? "font-display text-xl font-semibold leading-snug text-navy" : "text-[15px] leading-relaxed text-ink"}>{text}</Tag>
    </div>
  );
}

export function CopyCard({ kit }: { kit: Kit }) {
  const c = kit.copy;
  const sourceIds = Object.fromEntries(kit.sources.map((s) => [s.url, s.id]));
  return (
    <Section id="metin" title="Ürün sayfası metni" eyebrow="Müşteri sesine göre yazıldı" icon={<PenLine size={22} />}>
      {!c ? (
        kit.status === "running" ? (
          <div className="space-y-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : (
          <p className="text-sm text-muted">Metin üretilemedi.</p>
        )
      ) : (
        <div className="space-y-3">
          <Block label="Başlık" text={c.title} as="h3" />
          <Block label="Kısa açıklama" text={c.short} />
          <Block label="Sade dil" text={c.plain} />
          <div className="rounded-xl border border-line bg-page/60 p-4">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brass">En sık sorulan soru</p>
              <CopyButton text={`${c.faq.q}\n${c.faq.a}`} label="Soru ve cevabı kopyala" />
            </div>
            <p className="font-semibold text-navy">{c.faq.q}</p>
            <p className="mt-1 text-[15px] leading-relaxed text-ink">{c.faq.a}</p>
          </div>
          {c.sources?.length > 0 && (
            <div className="text-xs text-muted">
              Dayanak: <SourceChips urls={c.sources} sourceIds={sourceIds} />
            </div>
          )}
        </div>
      )}
    </Section>
  );
}
