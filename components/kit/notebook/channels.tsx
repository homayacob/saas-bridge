"use client";

import { Check, Film, LoaderCircle, Monitor, RotateCw, Smartphone, Store } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import type { ChannelVideo, Kit, NodeState } from "@/lib/types";
import { cn } from "../../format";
import { Ring, STATE_TEXT, StateIcon } from "./shared";

export const CHANNELS: { key: string; label: string; aspect: ChannelVideo["aspect"]; where: string; icon: ReactNode; frame: string }[] = [
  { key: "marketplace", label: "Pazaryeri ürün videosu", aspect: "1:1", where: "Trendyol, Hepsiburada, Amazon ürün galerisi", icon: <Store size={16} />, frame: "aspect-square max-w-[240px]" },
  { key: "reels", label: "Reels / TikTok", aspect: "9:16", where: "Instagram Reels, TikTok, YouTube Shorts", icon: <Smartphone size={16} />, frame: "aspect-[9/16] max-w-[140px]" },
  { key: "web", label: "Web / YouTube", aspect: "16:9", where: "Kendi siteniz, YouTube, e-posta", icon: <Monitor size={16} />, frame: "aspect-video max-w-full" },
];

function useChannel(kit: Kit, key: string) {
  const [cv, setCv] = useState<ChannelVideo | undefined>(kit.media.channels?.[key]);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const job = cv?.video;
  const running = cv?.state === "running" && !!job && !job.url;

  useEffect(() => {
    if (!running || !job) return;
    let alive = true;
    const started = Date.now();
    const tick = setInterval(() => alive && setElapsed(Math.round((Date.now() - started) / 1000)), 1000);
    const poll = async () => {
      try {
        const qs = new URLSearchParams({ model: job.model, id: job.requestId, kit: kit.id });
        const res = await fetch(`/api/media/status?${qs}`, { cache: "no-store" });
        if (!res.ok) return;
        const j = (await res.json()) as { status: string; url?: string; error?: string };
        if (!alive) return;
        if (j.status === "COMPLETED" && j.url) setCv((c) => c && { ...c, state: "done", video: { ...c.video!, status: j.status, url: j.url } });
        else if (j.status === "FAILED") setCv((c) => c && { ...c, state: "failed", error: j.error ?? "video üretilemedi" });
        else setCv((c) => c && c.video && { ...c, video: { ...c.video, status: j.status } });
      } catch {
        /* keep polling */
      }
    };
    poll();
    const iv = setInterval(poll, 4000);
    return () => {
      alive = false;
      clearInterval(iv);
      clearInterval(tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, job?.requestId]);

  async function start() {
    setPosting(true);
    setError(null);
    setElapsed(0);
    try {
      const res = await fetch("/api/media/channel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kitId: kit.id, channel: key }),
      });
      const j = (await res.json()) as ChannelVideo & { error?: string };
      if (!res.ok && !j.channel) throw new Error(j.error ?? `HTTP ${res.status}`);
      setCv(j);
      if (j.state === "failed") setError(j.error ?? "Video başlatılamadı");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPosting(false);
    }
  }
  return { cv, posting, error, elapsed, start };
}

function ChannelCard({ kit, def, vttUrl }: { kit: Kit; def: (typeof CHANNELS)[number]; vttUrl: string | null }) {
  const { cv, posting, error, elapsed, start } = useChannel(kit, def.key);
  const url = cv?.video?.url;
  const state: NodeState = posting ? "running" : cv?.state ?? "idle";
  const locked = kit.status === "running" || !kit.product?.images?.length;
  const progress = Math.min(0.95, elapsed / 120);

  let frame: ReactNode;
  if (url) {
    frame = (
      <video
        controls
        playsInline
        preload="metadata"
        poster={cv?.sceneUrl}
        className="h-full w-full rounded-lg bg-navy object-cover"
        aria-label={`${kit.product?.name ?? "Ürün"} · ${def.label} videosu (${def.aspect}), Türkçe altyazılı`}
      >
        <source src={url} type="video/mp4" />
        {vttUrl && <track kind="captions" srcLang="tr" label="Türkçe" src={vttUrl} default />}
      </video>
    );
  } else if (cv?.sceneUrl) {
    frame = (
      <div className="relative h-full w-full overflow-hidden rounded-lg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img referrerPolicy="no-referrer" src={cv.sceneUrl} alt={`${def.label} için kullanım sahnesi (${def.aspect})`} className="h-full w-full object-cover" />
        {state === "running" && (
          <div className="absolute inset-0 flex items-center justify-center bg-navy/55" role="status">
            <div className="flex flex-col items-center gap-1 text-white">
              <Ring progress={progress} />
              <p className="tnum text-xs">{elapsed} sn</p>
            </div>
          </div>
        )}
      </div>
    );
  } else {
    frame = (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-line bg-mist/60 text-muted">
        {posting ? <LoaderCircle aria-hidden size={20} className="animate-spin text-navy-2 motion-reduce:animate-none" /> : <span aria-hidden className="text-navy-2">{def.icon}</span>}
        <span className="tnum text-xs font-semibold">{def.aspect}</span>
      </div>
    );
  }

  return (
    <article
      className={cn(
        "flex min-w-0 flex-col rounded-2xl border bg-white p-3 transition-colors duration-300",
        state === "done" ? "border-navy-2/40" : state === "running" ? "border-navy-2" : state === "failed" ? "border-brick" : "border-line",
      )}
      aria-label={`${def.label}: ${STATE_TEXT[state]}`}
    >
      <header className="mb-1 flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
          <span aria-hidden className="text-navy-2">{def.icon}</span>
          {def.label}
        </p>
        <span className="flex items-center gap-1 text-[11px] text-muted">
          <StateIcon state={state} />
          <span className="tnum">{def.aspect}</span>
        </span>
      </header>
      <p className="mb-3 text-xs text-muted">{def.where}</p>
      <div className="flex h-[260px] items-center justify-center">
        <div className={cn("mx-auto w-full", def.frame, def.aspect === "16:9" && "max-h-full")}>{frame}</div>
      </div>
      <div className="mt-3">
        {url ? (
          <p className="flex items-center gap-1 text-xs text-teal">
            <Check aria-hidden size={14} /> Hazır · altyazı izi ekli
          </p>
        ) : state === "failed" || error ? (
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 truncate text-xs text-brick">{error ?? cv?.error ?? "Video üretilemedi"}</p>
            <button
              type="button"
              onClick={start}
              disabled={posting || locked}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-navy-2 px-3 text-sm font-semibold text-navy-2 transition hover:bg-mist disabled:opacity-50"
            >
              <RotateCw aria-hidden size={14} /> Tekrar dene
            </button>
          </div>
        ) : state === "running" ? (
          <p className="text-xs text-muted" role="status">
            {posting ? "Sahne bu kanal için hazırlanıyor (fal)…" : cv?.video?.status === "IN_PROGRESS" ? "Video işleniyor · genelde 1–2 dk" : "Sırada · genelde 1–2 dk"}
          </p>
        ) : (
          <button
            type="button"
            onClick={start}
            disabled={posting || locked}
            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-navy px-3 text-sm font-semibold text-white transition hover:bg-navy-2 disabled:opacity-50"
          >
            <Film aria-hidden size={16} /> {locked ? "Kit tamamlanınca açılır" : "Video üret"}
          </button>
        )}
      </div>
    </article>
  );
}

/** Per-partner (sales channel) video variants — behaviour unchanged from the original canvas. */
export function ChannelGrid({ kit, vttUrl }: { kit: Kit; vttUrl: string | null }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {CHANNELS.map((c) => (
        <ChannelCard key={c.key} kit={kit} def={c} vttUrl={vttUrl} />
      ))}
    </div>
  );
}
