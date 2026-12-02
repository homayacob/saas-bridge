"use client";

import { motion, useReducedMotion } from "motion/react";
import { BookOpen, Captions, Check, Clapperboard, Film, Image as ImageIcon, LoaderCircle, Monitor, Package, RotateCw, ScanSearch, Smartphone, Store, TriangleExclamationPoint } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Caption, ChannelVideo, Kit, NodeState } from "@/lib/types";
import { cn } from "../format";
import { Section, Skeleton } from "../ui";

type NodeKey = keyof Kit["media"]["nodes"];

const NODES: { key: NodeKey; label: string; who: string; icon: ReactNode }[] = [
  { key: "product", label: "Ürün", who: "Gerçek fotoğraf", icon: <Package size={16} /> },
  { key: "story", label: "Hikâye", who: "Wiro", icon: <BookOpen size={16} /> },
  { key: "scene", label: "Sahne", who: "fal · görsel", icon: <ImageIcon size={16} /> },
  { key: "detail", label: "Detay", who: "Gerçek fotoğraf", icon: <ScanSearch size={16} /> },
  { key: "video", label: "Video", who: "fal · 6 sn", icon: <Film size={16} /> },
  { key: "captions", label: "Altyazı", who: "Wiro · WebVTT", icon: <Captions size={16} /> },
];

function vttTime(s: number) {
  const ms = Math.max(0, Math.round(s * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const sec = Math.floor((ms % 60000) / 1000);
  const rest = ms % 1000;
  const p = (n: number, l = 2) => String(n).padStart(l, "0");
  return `${p(h)}:${p(m)}:${p(sec)}.${p(rest, 3)}`;
}

export function buildVtt(captions: Caption[]) {
  return (
    "WEBVTT\n\n" +
    captions.map((c, i) => `${i + 1}\n${vttTime(c.start)} --> ${vttTime(c.end)}\n${c.text}\n`).join("\n")
  );
}

function StateIcon({ state }: { state: NodeState }) {
  if (state === "done") return <Check aria-hidden size={14} className="text-teal" />;
  if (state === "running") return <LoaderCircle aria-hidden size={14} className="animate-spin text-navy-2 motion-reduce:animate-none" />;
  if (state === "failed") return <TriangleExclamationPoint aria-hidden size={14} className="text-brick" />;
  return <span aria-hidden className="block h-2 w-2 rounded-full bg-line" />;
}

const STATE_TEXT: Record<NodeState, string> = { done: "tamamlandı", running: "çalışıyor", failed: "başarısız", idle: "bekliyor" };

/** Connector arrow that fills when the upstream node is done (inspired by Magic UI animated beam). */
function Arrow({ filled }: { filled: boolean }) {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden className="flex shrink-0 items-center justify-center py-1 md:px-1 md:py-0">
      {/* vertical on mobile */}
      <div className="relative h-8 w-1 overflow-hidden rounded-full bg-line md:hidden">
        <motion.div
          className="absolute inset-x-0 top-0 bg-navy-2"
          initial={false}
          animate={{ height: filled ? "100%" : "0%" }}
          transition={{ duration: reduce ? 0 : 0.4, ease: "easeOut" }}
        />
        {filled && !reduce && (
          <motion.span
            className="absolute inset-x-0 h-3 rounded-full bg-gradient-to-b from-transparent via-brass-light to-transparent"
            initial={{ top: "-40%" }}
            animate={{ top: "110%" }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
          />
        )}
      </div>
      {/* horizontal on desktop */}
      <div className="relative hidden h-1 w-8 overflow-hidden rounded-full bg-line md:block">
        <motion.div
          className="absolute inset-y-0 left-0 bg-navy-2"
          initial={false}
          animate={{ width: filled ? "100%" : "0%" }}
          transition={{ duration: reduce ? 0 : 0.4, ease: "easeOut" }}
        />
        {filled && !reduce && (
          <motion.span
            className="absolute inset-y-0 w-3 rounded-full bg-gradient-to-r from-transparent via-brass-light to-transparent"
            initial={{ left: "-40%" }}
            animate={{ left: "110%" }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
          />
        )}
      </div>
    </div>
  );
}

function NodeCard({ k, state, children }: { k: (typeof NODES)[number]; state: NodeState; children?: ReactNode }) {
  return (
    <article
      className={cn(
        "w-full min-w-0 rounded-2xl border bg-white p-3 transition-colors duration-300 md:w-[230px] md:shrink-0",
        state === "done" ? "border-navy-2/40" : state === "running" ? "border-navy-2" : state === "failed" ? "border-brick" : "border-line",
      )}
      aria-label={`${k.label}: ${STATE_TEXT[state]}`}
    >
      <header className="mb-2 flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
          <span aria-hidden className="text-navy-2">{k.icon}</span>
          {k.label}
        </p>
        <span className="flex items-center gap-1 text-[11px] text-muted">
          <StateIcon state={state} />
          {k.who}
        </span>
      </header>
      {children}
    </article>
  );
}

function Ring({ progress }: { progress: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden>
      <circle cx="32" cy="32" r={r} fill="none" stroke="#e2e8f0" strokeWidth="5" />
      <circle
        cx="32"
        cy="32"
        r={r}
        fill="none"
        stroke="#1e3a8a"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - progress)}
        transform="rotate(-90 32 32)"
        style={{ transition: "stroke-dashoffset 0.4s ease-out" }}
      />
    </svg>
  );
}

function useVideo(kit: Kit) {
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

// ── Channel (partner) video variants ─────────────────────────────────────────
const CHANNELS: { key: string; label: string; aspect: ChannelVideo["aspect"]; where: string; icon: ReactNode; frame: string }[] = [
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

function ChannelRow({ kit, vttUrl }: { kit: Kit; vttUrl: string | null }) {
  return (
    <div className="mt-6 border-t border-line pt-5">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brass">Satış kanalı başına</p>
          <h3 className="font-display text-xl text-navy">Kanal videoları</h3>
        </div>
        <p className="max-w-md text-xs text-muted">
          Aynı gerçek fotoğraftan, her kanalın formatında yeni sahne ve 6 sn video. İstediğiniz kanal için tek tıkla üretin.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {CHANNELS.map((c) => (
          <ChannelCard key={c.key} kit={kit} def={c} vttUrl={vttUrl} />
        ))}
      </div>
    </div>
  );
}

export function StoryCanvas({ kit }: { kit: Kit }) {
  const m = kit.media;
  const p = kit.product;
  const { job, state: video, elapsed } = useVideo(kit);
  const videoUrl = video.url ?? job?.url;

  const vttUrl = useMemo(() => {
    if (!m.captions?.length || typeof window === "undefined") return null;
    return URL.createObjectURL(new Blob([buildVtt(m.captions)], { type: "text/vtt" }));
  }, [m.captions]);
  useEffect(() => () => { if (vttUrl) URL.revokeObjectURL(vttUrl); }, [vttUrl]);

  const nodes = { ...m.nodes };
  if (videoUrl) nodes.video = "done";
  else if (video.status === "FAILED") nodes.video = "failed";
  else if (job) nodes.video = "running";

  const keys = NODES.map((n) => n.key);
  const progress = Math.min(0.95, elapsed / 150);

  const body: Record<NodeKey, ReactNode> = {
    product: p?.images?.[0] ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img referrerPolicy="no-referrer" src={p.images[0]} alt={`${p.name} – gerçek ürün fotoğrafı`} className="aspect-square w-full rounded-lg bg-white object-contain" />
    ) : (
      <Skeleton className="aspect-square w-full" />
    ),
    story: m.story?.length ? (
      <ol className="space-y-2 text-sm">
        {m.story.map((s, i) => (
          <li key={i}>
            <p className="font-semibold text-navy">
              {i + 1}. {s.title}
            </p>
            <p className="text-ink">{s.text}</p>
          </li>
        ))}
      </ol>
    ) : nodes.story === "running" ? (
      <Skeleton className="h-28 w-full" />
    ) : (
      <p className="text-sm text-muted">Hikâye bekleniyor.</p>
    ),
    scene: m.sceneUrl ? (
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img referrerPolicy="no-referrer" src={m.sceneUrl} alt={m.sceneAlt ?? "Ürünün kullanım sahnesi"} className="aspect-[4/5] w-full rounded-lg object-cover" />
        <figcaption className="mt-2 text-xs leading-snug text-muted">
          <span className="font-semibold text-ink">Alt metin: </span>
          {m.sceneAlt ?? "—"}
        </figcaption>
      </figure>
    ) : nodes.scene === "failed" ? (
      <p className="text-sm text-brick">Görsel üretilemedi.</p>
    ) : (
      <Skeleton className="aspect-[4/5] w-full" />
    ),
    detail: m.detailUrl ? (
      <figure>
        <div className="overflow-hidden rounded-lg bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img referrerPolicy="no-referrer"
            src={m.detailUrl}
            alt={m.detailIsReal ? `${p?.name ?? "Ürün"} – ikinci gerçek fotoğraf` : `${p?.name ?? "Ürün"} – gerçek fotoğraftan yakın plan`}
            className={cn("aspect-square w-full object-contain", !m.detailIsReal && "scale-[1.6]")}
          />
        </div>
        <figcaption className="mt-2 text-xs text-muted">
          {m.detailIsReal ? "Ürün sayfasındaki ikinci gerçek fotoğraf" : "Yakın plan · gerçek fotoğraftan (üretilmedi)"}
        </figcaption>
      </figure>
    ) : nodes.detail === "running" ? (
      <Skeleton className="aspect-square w-full" />
    ) : (
      <p className="text-sm text-muted">Detay bekleniyor.</p>
    ),
    video: videoUrl ? (
      <video
        controls
        playsInline
        preload="metadata"
        poster={m.sceneUrl}
        className="aspect-[4/5] w-full rounded-lg bg-navy object-cover"
        aria-label={`${p?.name ?? "Ürün"} tanıtım videosu, Türkçe altyazılı`}
      >
        <source src={videoUrl} type="video/mp4" />
        {vttUrl && <track kind="captions" srcLang="tr" label="Türkçe" src={vttUrl} default />}
      </video>
    ) : video.status === "FAILED" ? (
      <div className="text-sm">
        <p className="font-medium text-brick">Video üretilemedi.</p>
        {video.error && <p className="mt-1 text-xs text-muted">{video.error}</p>}
        <a href="" className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-navy-2 underline" onClick={(e) => { e.preventDefault(); location.reload(); }}>
          <RotateCw aria-hidden size={14} /> Tekrar dene
        </a>
      </div>
    ) : job ? (
      <div className="flex items-center gap-3" role="status">
        <Ring progress={progress} />
        <div className="text-sm">
          <p className="font-semibold text-navy">{video.status === "IN_PROGRESS" ? "Video işleniyor" : "Sırada"}</p>
          <p className="tnum text-muted">{elapsed} sn · genelde 1–3 dk</p>
        </div>
      </div>
    ) : (
      <p className="text-sm text-muted">Sahne görseli hazır olunca başlar.</p>
    ),
    captions: m.captions?.length ? (
      <ol className="space-y-1.5 text-sm">
        {m.captions.map((c, i) => (
          <li key={i} className="flex gap-2">
            <span className="tnum shrink-0 text-xs text-muted">
              {c.start.toFixed(1)}–{c.end.toFixed(1)} sn
            </span>
            <span className="text-ink">{c.text}</span>
          </li>
        ))}
        <li className="pt-1 text-xs text-muted">Altyazı ayrı bir iz olarak oynatıcıda gösterilir; videoya gömülmez.</li>
      </ol>
    ) : (
      <p className="text-sm text-muted">Altyazı bekleniyor.</p>
    ),
  };

  return (
    <Section
      id="hikaye"
      title="Hikâye tuvali"
      eyebrow="Gerçek fotoğraftan görsel ve video"
      icon={<Clapperboard size={22} />}
      action={
        kit.media.error ? (
          <span className="text-xs text-brick">{kit.media.error}</span>
        ) : null
      }
    >
      <div className="scrollbar-none md:-mx-2 md:overflow-x-auto md:px-2 md:pb-2">
        <div className="flex flex-col md:w-max md:flex-row md:items-start">
          {NODES.map((n, i) => (
            <div key={n.key} className="flex flex-col md:flex-row md:items-start">
              {i > 0 && (
                <div className="md:mt-24">
                  <Arrow filled={nodes[keys[i - 1]] === "done"} />
                </div>
              )}
              <NodeCard k={n} state={nodes[n.key]}>
                {body[n.key]}
              </NodeCard>
            </div>
          ))}
        </div>
      </div>
      <ChannelRow kit={kit} vttUrl={vttUrl} />
      <p className="mt-4 text-xs leading-relaxed text-muted">
        Ürün hiçbir karede değiştirilmez: sahne, gerçek fotoğrafın düzenlenmesiyle üretilir; video ve altyazı yalnızca doğrulanmış özellikleri anlatır. Yanıp sönen ışık kullanılmaz.
      </p>
    </Section>
  );
}
