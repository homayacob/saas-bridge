"use client";

import { useRef, type KeyboardEvent } from "react";
import { cn } from "../format";

export type TabKey = "pazar" | "ses" | "icerik" | "kaynak";

export const TABS: { key: TabKey; n?: string; label: string; short: string }[] = [
  { key: "pazar", n: "1", label: "Pazar & Fiyat", short: "Fiyat" },
  { key: "ses", n: "2", label: "Müşteri sesi", short: "Müşteri" },
  { key: "icerik", n: "3", label: "Satış içeriği", short: "İçerik" },
  { key: "kaynak", label: "Kaynaklar", short: "Kaynak" },
];

export const isTab = (s: string): s is TabKey => TABS.some((t) => t.key === s);

/** Accessible tab bar (arrow keys, Home/End), sticky under the kit header. */
export function TabBar({ active, onChange }: { active: TabKey; onChange: (k: TabKey) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = TABS.findIndex((t) => t.key === active);
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    else return;
    e.preventDefault();
    onChange(TABS[next].key);
    refs.current[next]?.focus();
  };
  return (
    <div className="sticky top-[57px] z-20 -mx-4 border-b border-line bg-page/95 px-4 backdrop-blur sm:top-[65px] sm:-mx-6 sm:px-6">
      <div role="tablist" aria-label="Kit bölümleri" onKeyDown={onKey} className="scrollbar-none flex gap-1 overflow-x-auto py-2">
        {TABS.map((t, i) => {
          const on = t.key === active;
          return (
            <button
              key={t.key}
              ref={(el) => {
                refs.current[i] = el;
              }}
              role="tab"
              id={`tab-${t.key}`}
              aria-selected={on}
              aria-controls={`panel-${t.key}`}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(t.key)}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors duration-200 sm:gap-2 sm:px-4",
                on ? "bg-navy text-white" : "text-navy-2 hover:bg-mist",
              )}
            >
              {t.n && (
                <span
                  aria-hidden
                  className={cn("flex h-5 w-5 items-center justify-center rounded-full text-[11px]", on ? "bg-brass-light text-navy" : "bg-mist text-navy")}
                >
                  {t.n}
                </span>
              )}
              <span className="sm:hidden">{t.short}</span>
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TabPanel({ k, active, lead, children }: { k: TabKey; active: TabKey; lead?: string; children: React.ReactNode }) {
  return (
    <div role="tabpanel" id={`panel-${k}`} aria-labelledby={`tab-${k}`} hidden={k !== active} tabIndex={0} className="space-y-6 outline-none sm:space-y-8">
      {lead && <p className="rounded-xl border border-line bg-white px-4 py-3 text-[15px] leading-relaxed text-ink">{lead}</p>}
      {children}
    </div>
  );
}
