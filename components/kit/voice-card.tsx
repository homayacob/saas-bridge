"use client";

import { safeUrl } from "@/lib/extract";
import { CircleQuestionMark, DoorOpen, HandHeart, MessagesSquare, ThumbsDown, ThumbsUp } from "lucide-react";
import type { ReactNode } from "react";
import type { Insight, Kit } from "@/lib/types";
import { cn } from "../format";
import { Section, Skeleton, SourceChips } from "../ui";

function List({
  title,
  icon,
  items,
  tone,
  sourceIds,
  empty,
}: {
  title: string;
  icon: ReactNode;
  items: Insight[];
  tone: "teal" | "brick" | "navy";
  sourceIds: Record<string, string>;
  empty?: string;
}) {
  const color = tone === "teal" ? "text-teal" : tone === "brick" ? "text-brick" : "text-navy-2";
  return (
    <div>
      <h3 className={cn("mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.1em]", color)}>
        <span aria-hidden>{icon}</span>
        {title}
      </h3>
      {items.length ? (
        <ol className="space-y-2.5">
          {items.map((it, i) => (
            <li key={i} className="rounded-xl border border-line bg-page/60 p-3">
              <p className="text-[15px] leading-snug text-ink">
                <span className={cn("tnum mr-1.5 font-semibold", color)}>{i + 1}.</span>
                {it.text}
              </p>
              <SourceChips urls={it.sources} sourceIds={sourceIds} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted">{empty ?? "Kaynaklarda bu başlıkta bir sinyal bulunamadı."}</p>
      )}
    </div>
  );
}

export function VoiceCard({ kit }: { kit: Kit }) {
  const v = kit.voice;
  const sourceIds = Object.fromEntries(kit.sources.map((s) => [s.url, s.id]));
  if (!v) {
    if (kit.status === "running")
      return (
        <Section id="ses" title="Müşteri sesi" eyebrow="Yorumlar ve soru-cevap" icon={<MessagesSquare size={22} />}>
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-2/3" />
          </div>
        </Section>
      );
    return (
      <Section id="ses" title="Müşteri sesi" eyebrow="Yorumlar ve soru-cevap" icon={<MessagesSquare size={22} />}>
        <EmptyVoice kit={kit} />
      </Section>
    );
  }
  const total = v.praise.length + v.complaints.length + v.questions.length;
  return (
    <Section
      id="ses"
      title="Müşteri sesi"
      eyebrow={`Yorumlar ve soru-cevap${v.sampleSize ? ` · ${v.sampleSize.toLocaleString("tr-TR")} metin incelendi` : ""}`}
      icon={<MessagesSquare size={22} />}
    >
      {total === 0 ? (
        <EmptyVoice kit={kit} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <List title="En çok övülen" icon={<ThumbsUp size={16} />} items={v.praise.slice(0, 3)} tone="teal" sourceIds={sourceIds} />
          <List title="En çok şikâyet edilen" icon={<ThumbsDown size={16} />} items={v.complaints.slice(0, 3)} tone="brick" sourceIds={sourceIds} />
          <List title="Satın almadan önce sorulanlar" icon={<CircleQuestionMark size={16} />} items={v.questions} tone="navy" sourceIds={sourceIds} />
          <List title="Neden vazgeçiyorlar" icon={<DoorOpen size={16} />} items={v.giveUp} tone="brick" sourceIds={sourceIds} />
          <div className="lg:col-span-2">
            <List
              title="Erişilebilirlik sinyalleri"
              icon={<HandHeart size={16} />}
              items={v.accessibility}
              tone="navy"
              sourceIds={sourceIds}
              empty="Yorumcular erişilebilirlikle ilgili bir şey söylememiş. Yalnızca gerçekten söylenenleri gösteriyoruz."
            />
          </div>
        </div>
      )}
    </Section>
  );
}

function EmptyVoice({ kit }: { kit: Kit }) {
  return (
    <div>
      <p className="text-[15px] text-ink">Bu üründe yorum bulunamadı.</p>
      <p className="mt-1 text-sm text-muted">Kontrol ettiğimiz kaynaklar:</p>
      <ul className="mt-2 space-y-1 text-sm">
        {kit.sources.map((s) => (
          <li key={s.id}>
            <a href={safeUrl(s.url)} target="_blank" rel="noopener noreferrer" className="text-navy-2 underline underline-offset-2">
              {s.id} · {s.site} · {s.purpose}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
