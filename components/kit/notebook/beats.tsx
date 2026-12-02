"use client";

import { Heart, Scale, ShieldCheck, TriangleExclamationPoint } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import type { Appeal, Beat, Kit, NodeState } from "@/lib/types";
import { cn } from "../../format";
import { Skeleton, SourceChips } from "../../ui";

const APPEAL: Record<Appeal, { name: string; tr: string; desc: string; icon: ReactNode; badge: string; ring: string }> = {
  pathos: {
    name: "Pathos",
    tr: "Duygu",
    desc: "Müşterinin övdüğü gerçek kullanım anı",
    icon: <Heart size={14} />,
    badge: "bg-brass/10 text-brass border-brass/30",
    ring: "border-t-brass",
  },
  logos: {
    name: "Logos",
    tr: "Mantık",
    desc: "Fiyat konumu ve doğrulanmış özellikler",
    icon: <Scale size={14} />,
    badge: "bg-navy text-white border-navy",
    ring: "border-t-navy-2",
  },
  ethos: {
    name: "Ethos",
    tr: "Güven",
    desc: "Puan, yorum sayısı, garanti",
    icon: <ShieldCheck size={14} />,
    badge: "bg-teal/10 text-teal border-teal/30",
    ring: "border-t-teal",
  },
};

function BeatImage({ beat, productName }: { beat: Beat; productName: string }) {
  if (beat.state === "done" && beat.imageUrl) {
    return (
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          referrerPolicy="no-referrer"
          src={beat.imageUrl}
          alt={beat.alt ?? `${productName} – ${APPEAL[beat.appeal].tr} sahnesi`}
          className="aspect-[4/5] w-full rounded-xl bg-mist object-cover"
        />
        <figcaption className="mt-1.5 text-xs leading-snug text-muted">
          <span className="font-semibold text-ink">Alt metin: </span>
          {beat.alt ?? "—"}
        </figcaption>
      </figure>
    );
  }
  if (beat.state === "failed") {
    return (
      <div className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-brick/40 bg-brick/5 p-3 text-center text-sm text-brick">
        <TriangleExclamationPoint aria-hidden size={18} />
        Görsel üretilemedi
      </div>
    );
  }
  return (
    <div className="relative" role="status">
      <Skeleton className="aspect-[4/5] w-full rounded-xl" />
      <p className="absolute inset-x-0 bottom-3 text-center text-xs font-medium text-navy-2">fal üretiyor…</p>
    </div>
  );
}

function BeatCard({ beat, index, kit, sourceIds }: { beat: Beat; index: number; kit: Kit; sourceIds: Record<string, string> }) {
  const a = APPEAL[beat.appeal];
  return (
    <article className={cn("flex min-w-0 flex-col rounded-2xl border border-line border-t-4 bg-white p-3.5", a.ring)} aria-label={`${a.name} (${a.tr}) vuruşu`}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="tnum text-xs font-semibold text-muted" aria-hidden>
          {index + 1}
        </span>
        <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold", a.badge)}>
          <span aria-hidden>{a.icon}</span>
          {a.name} · {a.tr}
        </span>
      </div>
      <p className="mb-2 text-xs text-muted">{a.desc}</p>
      <BeatImage beat={beat} productName={kit.product?.name ?? "Ürün"} />
      <h4 className="mt-3 font-display text-lg font-semibold leading-snug text-navy">{beat.title}</h4>
      <p className="mt-1 text-[15px] leading-snug text-ink">{beat.text}</p>
      <p className="mt-2 text-sm leading-snug text-muted">
        <span className="font-semibold text-ink">Dayanak: </span>
        {beat.evidence}
      </p>
      <SourceChips urls={beat.sources} sourceIds={sourceIds} />
    </article>
  );
}

export function beatsState(kit: Kit): NodeState {
  const b = kit.media.beats;
  if (!b?.length) {
    if (kit.status === "running") return kit.media.nodes.story === "idle" ? "idle" : "running";
    return kit.media.story?.length || kit.media.sceneUrl ? "done" : kit.media.nodes.story;
  }
  if (b.some((x) => x.state === "running")) return "running";
  if (b.every((x) => x.state === "failed")) return "failed";
  return "done";
}

/** Cell 3 — Pathos · Logos · Ethos, each grounded in evidence, each with an image from the real photo. */
export function BeatsBody({ kit }: { kit: Kit }) {
  const m = kit.media;
  const sourceIds = useMemo(() => Object.fromEntries(kit.sources.map((s) => [s.url, s.id])), [kit.sources]);

  if (m.beats?.length) {
    return (
      <div className="grid gap-3 md:grid-cols-3">
        {m.beats.map((b, i) => (
          <BeatCard key={b.appeal} beat={b} index={i} kit={kit} sourceIds={sourceIds} />
        ))}
      </div>
    );
  }

  if (kit.status === "running") {
    return (
      <div className="grid gap-3 md:grid-cols-3" role="status" aria-label="Hikâye hazırlanıyor">
        {(["pathos", "logos", "ethos"] as Appeal[]).map((ap) => (
          <div key={ap} className={cn("rounded-2xl border border-line border-t-4 bg-white p-3.5", APPEAL[ap].ring)}>
            <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold", APPEAL[ap].badge)}>
              <span aria-hidden>{APPEAL[ap].icon}</span>
              {APPEAL[ap].name} · {APPEAL[ap].tr}
            </span>
            <p className="mt-2 text-xs text-muted">{APPEAL[ap].desc}</p>
            <Skeleton className="mt-2 aspect-[4/5] w-full rounded-xl" />
            <Skeleton className="mt-3 h-4 w-3/4" />
            <Skeleton className="mt-2 h-10 w-full" />
          </div>
        ))}
      </div>
    );
  }

  // Older kits (before the 3-beat story): show the 2-scene story and the scene image.
  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
      {m.story?.length ? (
        <ol className="space-y-3">
          {m.story.map((s, i) => (
            <li key={i} className="rounded-xl border border-line bg-page/60 p-3">
              <p className="font-semibold text-navy">
                {i + 1}. {s.title}
              </p>
              <p className="text-[15px] text-ink">{s.text}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted">Bu kitte hikâye bulunmuyor.</p>
      )}
      {m.sceneUrl ? (
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img referrerPolicy="no-referrer" src={m.sceneUrl} alt={m.sceneAlt ?? "Ürünün kullanım sahnesi"} className="aspect-[4/5] w-full rounded-xl object-cover" />
          <figcaption className="mt-1.5 text-xs leading-snug text-muted">
            <span className="font-semibold text-ink">Alt metin: </span>
            {m.sceneAlt ?? "—"}
          </figcaption>
        </figure>
      ) : m.nodes.scene === "failed" ? (
        <p className="text-sm text-brick">Görsel üretilemedi.</p>
      ) : null}
    </div>
  );
}
