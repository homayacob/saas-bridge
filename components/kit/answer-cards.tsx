"use client";

import { ArrowRight, MessagesSquare, Scale, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import type { Kit } from "@/lib/types";
import { cn } from "../format";
import { Skeleton } from "../ui";
import { contentAnswer, marketAnswer, voiceAnswer, type Answer } from "./answers";
import type { TabKey } from "./kit-tabs";

function Card({
  n,
  question,
  answer,
  icon,
  tab,
  onOpen,
  dark,
}: {
  n: number;
  question: string;
  answer: Answer;
  icon: ReactNode;
  tab: TabKey;
  onOpen: (t: TabKey) => void;
  dark?: boolean;
}) {
  return (
    <li
      className={cn(
        "flex h-full flex-col rounded-2xl border p-4 sm:p-5",
        dark ? "navy-sheen border-navy text-white" : "border-line bg-white text-ink",
      )}
    >
      <p className={cn("flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em]", dark ? "text-brass-light" : "text-brass")}>
        <span
          aria-hidden
          className={cn("flex h-6 w-6 items-center justify-center rounded-full text-[12px]", dark ? "bg-brass-light text-navy" : "bg-navy text-white")}
        >
          {n}
        </span>
        <span aria-hidden className={dark ? "text-brass-light" : "text-navy-2"}>{icon}</span>
        Soru {n}
      </p>
      <h3 className={cn("mt-2 text-[15px] font-semibold leading-snug", dark ? "text-white" : "text-navy")}>{question}</h3>
      <div className="mt-3 flex-1" aria-live="polite">
        {answer.ready ? (
          <>
            <p className={cn("line-clamp-3 font-display text-lg font-semibold leading-snug", dark ? "text-brass-light" : "text-ink")}>
              {answer.headline}
            </p>
            <p className={cn("mt-1.5 line-clamp-3 text-sm leading-relaxed", dark ? "text-white/85" : "text-muted")}>{answer.detail}</p>
          </>
        ) : (
          <div className="space-y-2" aria-label="Hazırlanıyor">
            <Skeleton className={cn("h-6 w-4/5", dark && "opacity-25")} />
            <Skeleton className={cn("h-4 w-full", dark && "opacity-25")} />
            <p className={cn("text-xs", dark ? "text-white/70" : "text-muted")}>Ajan bu cevabı hazırlıyor…</p>
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => onOpen(tab)}
        className={cn(
          "mt-4 inline-flex min-h-11 items-center justify-center gap-1.5 self-start rounded-lg border px-3 text-sm font-semibold",
          dark ? "border-brass-light/60 text-brass-light hover:bg-white/10" : "border-line text-navy-2 hover:bg-mist",
        )}
      >
        Detayı gör <ArrowRight aria-hidden size={16} />
      </button>
    </li>
  );
}

/** "Özet": one card per case question, each with a plain answer and a link to its tab. */
export function AnswerCards({ kit, onOpen }: { kit: Kit; onOpen: (t: TabKey) => void }) {
  return (
    <section aria-labelledby="ozet-title">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="ozet-title" className="font-display text-2xl font-semibold text-navy">
          Özet · 3 sorunun cevabı
        </h2>
        <p className="text-sm text-muted">Her cevabın kanıtı ve kaynağı ilgili sekmede.</p>
      </div>
      <ol className="grid gap-3 md:grid-cols-3">
        <Card n={1} question="Ürün piyasada nerede duruyor?" answer={marketAnswer(kit)} icon={<Scale size={15} />} tab="pazar" onOpen={onOpen} dark />
        <Card n={2} question="Müşteri neyi önemsiyor, neden vazgeçiyor?" answer={voiceAnswer(kit)} icon={<MessagesSquare size={15} />} tab="ses" onOpen={onOpen} />
        <Card n={3} question="Ürün sayfası nasıl daha çok satar?" answer={contentAnswer(kit)} icon={<Sparkles size={15} />} tab="icerik" onOpen={onOpen} />
      </ol>
    </section>
  );
}
