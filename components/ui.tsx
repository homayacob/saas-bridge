"use client";

import { safeUrl } from "@/lib/extract";
import { Check, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "./format";
export { cn, formatTL, formatPct, timeAgo, clockTime } from "./format";


export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton rounded-lg", className)} />;
}

export function Section({
  id,
  title,
  eyebrow,
  icon,
  children,
  className,
  dark,
  action,
}: {
  id?: string;
  title: string;
  eyebrow?: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
  dark?: boolean;
  action?: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      className={cn(
        "rounded-2xl border p-5 sm:p-7",
        dark ? "border-navy bg-navy text-white" : "border-line bg-card text-ink",
        className,
      )}
    >
      <header className="mb-5 flex items-start justify-between gap-3">
        <div>
          {eyebrow && (
            <p className={cn("mb-1 text-xs font-semibold uppercase tracking-[0.14em]", dark ? "text-brass-light" : "text-brass")}>
              {eyebrow}
            </p>
          )}
          <h2 id={id ? `${id}-title` : undefined} className="flex items-center gap-2 font-display text-2xl font-semibold sm:text-[1.7rem]">
            {icon && <span aria-hidden className={dark ? "text-brass-light" : "text-navy-2"}>{icon}</span>}
            {title}
          </h2>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: "neutral" | "teal" | "brick" | "brass" | "navy" | "ghost";
  children: ReactNode;
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-mist text-ink border-line",
    teal: "bg-teal/10 text-teal border-teal/30",
    brick: "bg-brick/10 text-brick border-brick/30",
    brass: "bg-brass/10 text-brass border-brass/30",
    navy: "bg-navy text-white border-navy",
    ghost: "bg-white/10 text-white border-white/25",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}

export function CopyButton({ text, label = "Kopyala" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          /* clipboard blocked */
        }
      }}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-sm font-medium text-navy-2 hover:bg-mist"
      aria-label={done ? "Kopyalandı" : label}
    >
      {done ? <Check aria-hidden size={16} className="text-teal" /> : <Copy aria-hidden size={16} />}
      <span aria-live="polite">{done ? "Kopyalandı" : label}</span>
    </button>
  );
}

export function SourceChips({ urls, sourceIds }: { urls: string[]; sourceIds?: Record<string, string> }) {
  if (!urls?.length) return null;
  return (
    <span className="mt-1.5 flex flex-wrap gap-1.5">
      {urls.map((u, i) => {
        let host = u;
        try {
          host = new URL(u).hostname.replace(/^www\./, "");
        } catch {}
        return (
          <a
            key={u + i}
            href={safeUrl(u)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-line bg-mist px-2 py-0.5 text-[11px] font-medium text-navy-2 hover:border-navy-2"
            title={u}
          >
            {sourceIds?.[u] ? `${sourceIds[u]} · ` : ""}
            {host}
          </a>
        );
      })}
    </span>
  );
}
