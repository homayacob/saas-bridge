"use client";

import { safeUrl } from "@/lib/extract";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, LoaderCircle, Star } from "lucide-react";
import { useMemo, useState } from "react";
import type { Kit, Phase } from "@/lib/types";
import { Tilt } from "../tilt";
import { cn, formatTL, timeAgo } from "../format";
import { Badge, Skeleton } from "../ui";

const PHASES: { key: Phase; label: string; hint: string }[] = [
  { key: "collect", label: "Topla", hint: "Scrape.do" },
  { key: "analyse", label: "Analiz", hint: "Wiro" },
  { key: "content", label: "İçerik", hint: "Wiro + fal" },
  { key: "video", label: "Video", hint: "fal" },
];

function phaseState(kit: Kit, key: Phase): "done" | "running" | "idle" | "failed" {
  const order = PHASES.map((p) => p.key);
  const cur = order.indexOf(kit.phase);
  const idx = order.indexOf(key);
  if (key === "video") {
    const v = kit.media.video;
    if (v?.url || kit.media.nodes.video === "done") return "done";
    if (kit.media.nodes.video === "failed") return "failed";
    if (v || kit.media.nodes.video === "running") return "running";
    return kit.status === "running" && cur === idx ? "running" : "idle";
  }
  if (kit.status !== "running") return "done";
  if (idx < cur) return "done";
  if (idx === cur) return "running";
  return "idle";
}

export function ProgressStrip({ kit }: { kit: Kit }) {
  return (
    <ol className="grid grid-cols-4 gap-1.5" aria-label="Ajan ilerlemesi">
      {PHASES.map((p) => {
        const st = phaseState(kit, p.key);
        return (
          <li key={p.key} className="min-w-0">
            <div
              className={cn(
                "h-1.5 rounded-full transition-colors duration-300",
                st === "done" ? "bg-teal" : st === "running" ? "bg-navy-2" : st === "failed" ? "bg-brick" : "bg-line",
              )}
            />
            <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-ink">
              {st === "done" && <Check aria-hidden size={13} className="text-teal" />}
              {st === "running" && <LoaderCircle aria-hidden size={13} className="animate-spin text-navy-2 motion-reduce:animate-none" />}
              {p.label}
              <span className="sr-only">
                {st === "done" ? " tamamlandı" : st === "running" ? " sürüyor" : st === "failed" ? " başarısız" : " bekliyor"}
              </span>
            </p>
            <p className="truncate text-[11px] text-muted">{p.hint}</p>
          </li>
        );
      })}
    </ol>
  );
}

export function AgentLog({ kit }: { kit: Kit }) {
  const reduce = useReducedMotion();
  const lines = kit.log.slice(-7);
  if (!lines.length) return null;
  return (
    <div className="mt-4 rounded-xl border border-line bg-mist/60 p-3" aria-live="polite" aria-label="Ajan günlüğü">
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Ajan günlüğü</p>
      <ul className="space-y-1 font-mono text-[12px] leading-5">
        <AnimatePresence initial={false}>
          {lines.map((l) => (
            <motion.li
              key={`${l.t}-${l.msg}`}
              initial={reduce ? false : { opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className={cn("flex gap-2", l.level === "warn" ? "text-brick" : l.level === "ok" ? "text-teal" : "text-ink")}
            >
              <span className="tnum shrink-0 text-muted">{(l.t / 1000).toFixed(1)}s</span>
              <span className="min-w-0">{l.msg}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

export function Gallery({ images, name }: { images: string[]; name: string }) {
  const list = useMemo(() => Array.from(new Set(images.filter(Boolean))).slice(0, 8), [images]);
  const [active, setActive] = useState(0);
  if (!list.length) return <div className="aspect-square rounded-2xl bg-white" aria-hidden />;
  return (
    <div>
      <div
        className="scrollbar-none -mx-4 flex snap-x snap-mandatory overflow-x-auto sm:mx-0 sm:rounded-2xl"
        onScroll={(e) => {
          const el = e.currentTarget;
          setActive(Math.round(el.scrollLeft / el.clientWidth));
        }}
        aria-label="Ürün fotoğrafları"
        role="region"
        tabIndex={0}
      >
        {list.map((src, i) => (
          <div key={src} className="w-full shrink-0 snap-center bg-white p-6 sm:p-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img referrerPolicy="no-referrer"
              src={src}
              alt={i === 0 ? `${name} – gerçek ürün fotoğrafı` : `${name} – fotoğraf ${i + 1}`}
              className="mx-auto aspect-square w-full max-w-[520px] object-contain"
              loading={i === 0 ? "eager" : "lazy"}
            />
          </div>
        ))}
      </div>
      {list.length > 1 && (
        <div className="mt-3 flex justify-center gap-1.5" aria-hidden>
          {list.map((_, i) => (
            <span key={i} className={cn("h-1.5 rounded-full transition-all duration-300", i === active ? "w-5 bg-navy" : "w-1.5 bg-line")} />
          ))}
        </div>
      )}
    </div>
  );
}

export function ProductHero({ kit }: { kit: Kit }) {
  const p = kit.product;
  const inputSource = kit.sources[0];
  return (
    <section aria-labelledby="urun-title" className="grid gap-6 md:grid-cols-[1.05fr_1fr] md:items-start">
      <div className="md:sticky md:top-20">
        {p ? (
          <Tilt max={6}>
            <Gallery images={p.images} name={p.name} />
          </Tilt>
        ) : <Skeleton className="aspect-square w-full rounded-2xl" />}
      </div>
      <div className="min-w-0">
        {p ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass">{p.brand ?? p.site}</p>
            <h1 id="urun-title" className="mt-1 font-display text-3xl font-semibold leading-tight text-navy sm:text-4xl">
              {p.name}
            </h1>
            <div className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-2">
              <div>
                <p className="text-xs text-muted">Bizim fiyatımız · {p.site}</p>
                <p className="tnum font-display text-3xl font-semibold text-ink">{formatTL(p.price)}</p>
              </div>
              {p.inStock != null && <Badge tone={p.inStock ? "teal" : "brick"}>{p.inStock ? "Stokta" : "Stokta yok"}</Badge>}
              {p.rating != null && (
                <Badge tone="neutral">
                  <Star aria-hidden size={12} className="text-brass" /> {p.rating.toLocaleString("tr-TR")}
                  {p.reviewCount ? ` · ${p.reviewCount.toLocaleString("tr-TR")} değerlendirme` : ""}
                </Badge>
              )}
            </div>
            <p className="mt-2 text-xs text-muted">
              <a href={safeUrl(p.url)} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-2 hover:text-navy-2">
                Ürün sayfası
              </a>
              {inputSource?.fetchedAt ? ` · ${timeAgo(inputSource.fetchedAt)} tarandı` : ""}
              {p.gtin ? ` · GTIN ${p.gtin}` : ""}
            </p>
            {p.keyFeatures?.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Doğrulanmış özellikler">
                {p.keyFeatures.map((f) => (
                  <li key={f} className="rounded-md border border-line bg-white px-2 py-1 text-xs text-ink">
                    {f}
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <div className="space-y-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-9 w-4/5" />
            <Skeleton className="h-8 w-40" />
          </div>
        )}
        <div className="mt-6 rounded-2xl border border-line bg-white p-4">
          <ProgressStrip kit={kit} />
          {kit.status === "running" && <AgentLog kit={kit} />}
          {kit.status !== "running" && kit.log.length > 0 && (
            <details className="mt-3 text-sm">
              <summary className="min-h-11 cursor-pointer py-2 font-medium text-navy-2">Ajan günlüğünü göster</summary>
              <AgentLog kit={{ ...kit, log: kit.log.slice(-30) }} />
            </details>
          )}
        </div>
      </div>
    </section>
  );
}
