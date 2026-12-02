"use client";

import { ArrowRight, RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Kit, NodeState } from "@/lib/types";
import { cn } from "../../format";
import { Skeleton } from "../../ui";
import { Ring } from "./shared";

// Main video polling — logic unchanged from the original story canvas.
export function useVideo(kit: Kit) {
  const job = kit.media.video;
  const [state, setState] = useState<{ status: string; url?: string; error?: string }>({
    status: job?.url ? "COMPLETED" : job?.status ?? "IDLE",
    url: job?.url,
    error: job?.error,
  });
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef<number>(0);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!job || job.url || state.url || state.status === "FAILED") return;
    let alive = true;
    startRef.current = Date.now() - elapsed * 1000;
    const tick = setInterval(() => alive && setElapsed(Math.round((Date.now() - startRef.current) / 1000)), 1000);
    const poll = async () => {
      try {
        const qs = new URLSearchParams({ model: job.model, id: job.requestId, kit: kit.id });
        const res = await fetch(`/api/media/status?${qs}`, { cache: "no-store" });
        if (!res.ok) return;
        const j = (await res.json()) as { status: string; url?: string; error?: string };
        if (alive) setState(j);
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
  }, [job?.requestId, job?.url, state.url, state.status === "FAILED", attempt]);

  return { job, state, elapsed, retry: () => { setState({ status: "IN_QUEUE" }); setAttempt((a) => a + 1); } };
}

/** Video cell body: frame flow (scene → detail), progress ring while rendering, then player with captions track. */
export function VideoBody({
  kit,
  video,
  job,
  elapsed,
  vttUrl,
}: {
  kit: Kit;
  video: { status: string; url?: string; error?: string };
  job: Kit["media"]["video"];
  elapsed: number;
  vttUrl: string | null;
}) {
  const m = kit.media;
  const p = kit.product;
  const videoUrl = video.url ?? job?.url;
  const progress = Math.min(0.95, elapsed / 150);

  const flow = (
    <div className="mb-3 flex items-center gap-2" aria-label="Video kare akışı">
      <figure className="w-1/2 min-w-0">
        {m.sceneUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img referrerPolicy="no-referrer" src={m.sceneUrl} alt={m.sceneAlt ?? "Kullanım sahnesi"} className="aspect-square w-full rounded-lg object-cover" />
        ) : (
          <Skeleton className="aspect-square w-full" />
        )}
        <figcaption className="mt-1 text-[11px] text-muted">Başlangıç · sahne (fal)</figcaption>
      </figure>
      <ArrowRight aria-hidden size={18} className="shrink-0 text-navy-2" />
      <figure className="w-1/2 min-w-0">
        {m.detailUrl ? (
          <div className="overflow-hidden rounded-lg bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              referrerPolicy="no-referrer"
              src={m.detailUrl}
              alt={m.detailIsReal ? `${p?.name ?? "Ürün"} – ikinci gerçek fotoğraf` : `${p?.name ?? "Ürün"} – gerçek fotoğraftan yakın plan`}
              className={cn("aspect-square w-full object-contain", !m.detailIsReal && "scale-[1.6]")}
            />
          </div>
        ) : (
          <Skeleton className="aspect-square w-full" />
        )}
        <figcaption className="mt-1 text-[11px] text-muted">{m.detailIsReal ? "Bitiş · gerçek fotoğraf" : "Bitiş · yakın plan (gerçek)"}</figcaption>
      </figure>
    </div>
  );

  let body;
  if (videoUrl) {
    body = (
      <video
        controls
        playsInline
        preload="metadata"
        poster={m.sceneUrl}
        className="mx-auto aspect-[4/5] w-full max-w-[340px] rounded-xl bg-navy object-cover"
        aria-label={`${p?.name ?? "Ürün"} tanıtım videosu, Türkçe altyazılı`}
      >
        <source src={videoUrl} type="video/mp4" />
        {vttUrl && <track kind="captions" srcLang="tr" label="Türkçe" src={vttUrl} default />}
      </video>
    );
  } else if (video.status === "FAILED") {
    body = (
      <div className="text-sm">
        <p className="font-medium text-brick">Video üretilemedi.</p>
        {video.error && <p className="mt-1 text-xs text-muted">{video.error}</p>}
        <a
          href=""
          className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-navy-2 underline"
          onClick={(e) => {
            e.preventDefault();
            location.reload();
          }}
        >
          <RotateCw aria-hidden size={14} /> Tekrar dene
        </a>
      </div>
    );
  } else if (job) {
    body = (
      <div className="flex items-center gap-3 rounded-xl border border-line bg-mist/60 p-3" role="status">
        <Ring progress={progress} />
        <div className="text-sm">
          <p className="font-semibold text-navy">{video.status === "IN_PROGRESS" ? "Video işleniyor" : "Sırada"}</p>
          <p className="tnum text-muted">{elapsed} sn · genelde 1–3 dk</p>
        </div>
      </div>
    );
  } else {
    body = <p className="text-sm text-muted">Sahne görseli hazır olunca başlar.</p>;
  }

  return (
    <>
      {!videoUrl && flow}
      {body}
    </>
  );
}

export function videoState(kit: Kit, video: { status: string; url?: string }, job: Kit["media"]["video"]): NodeState {
  if (video.url ?? job?.url) return "done";
  if (video.status === "FAILED") return "failed";
  if (job) return "running";
  return kit.media.nodes.video ?? "idle";
}

