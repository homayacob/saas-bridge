"use client";

import { BookOpenText, Captions, Film, Images, NotebookPen, Scale, Store } from "lucide-react";
import { useEffect, useMemo } from "react";
import type { Kit, NodeState } from "@/lib/types";
import { cn } from "../format";
import { Section, Skeleton } from "../ui";
import { BeatsBody, beatsState } from "./notebook/beats";
import { ChannelGrid } from "./notebook/channels";
import { EvidenceBody } from "./notebook/evidence";
import { Beam, buildVtt, Cell } from "./notebook/shared";
import { useVideo, VideoBody, videoState } from "./notebook/video";

export { buildVtt } from "./notebook/shared";

/** Dot-grid "canvas" surface for the node notebook. */
const CANVAS_BG = {
  background:
    "radial-gradient(circle at 1px 1px, rgba(15,23,42,0.07) 1px, transparent 0) 0 0 / 20px 20px, linear-gradient(180deg, #faf8f4 0%, #f4f1ea 100%)",
};

function PhotosBody({ kit }: { kit: Kit }) {
  const p = kit.product;
  const imgs = p?.images?.slice(0, 5) ?? [];
  if (!imgs.length) {
    return kit.status === "running" ? <Skeleton className="aspect-[4/3] w-full" /> : <p className="text-sm text-brick">Ürün sayfasında fotoğraf bulunamadı.</p>;
  }
  return (
    <>
      <ul className="grid grid-cols-3 gap-2">
        {imgs.map((u, i) => (
          <li key={u + i} className={cn("relative overflow-hidden rounded-xl border border-line bg-white", i === 0 && "col-span-2 row-span-2")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img referrerPolicy="no-referrer" src={u} alt={`${p?.name ?? "Ürün"} – gerçek fotoğraf ${i + 1}`} className="aspect-square h-full w-full object-contain" />
            {i === 0 && (
              <span className="absolute left-1.5 top-1.5 whitespace-nowrap rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-navy shadow-sm">Gerçek fotoğraf</span>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">
        {p?.site} ürün sayfasından · {p?.images.length} gerçek fotoğraf · hiçbiri üretilmedi
      </p>
    </>
  );
}

function CaptionsBody({ kit }: { kit: Kit }) {
  const c = kit.media.captions;
  if (!c?.length) return kit.status === "running" ? <Skeleton className="h-24 w-full" /> : <p className="text-sm text-muted">Altyazı bulunmuyor.</p>;
  return (
    <>
      <ol className="space-y-2">
        {c.map((x, i) => (
          <li key={i} className="flex items-baseline gap-3 rounded-xl border border-line bg-page/60 px-3 py-2">
            <span className="tnum shrink-0 font-mono text-xs text-muted">
              {x.start.toFixed(1)}–{x.end.toFixed(1)} sn
            </span>
            <span className="text-[15px] text-ink">{x.text}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs leading-relaxed text-muted">
        Altyazı ayrı bir WebVTT izi olarak oynatıcıda gösterilir; videoya gömülmez. Sessiz izlemede ve işitme engelli kullanıcılar için video tek başına anlaşılır.
      </p>
    </>
  );
}

export function StoryCanvas({ kit }: { kit: Kit }) {
  const m = kit.media;
  const p = kit.product;
  const { job, state: video, elapsed } = useVideo(kit);

  const vttUrl = useMemo(() => {
    if (!m.captions?.length || typeof window === "undefined") return null;
    return URL.createObjectURL(new Blob([buildVtt(m.captions)], { type: "text/vtt" }));
  }, [m.captions]);
  useEffect(() => () => { if (vttUrl) URL.revokeObjectURL(vttUrl); }, [vttUrl]);

  const running = kit.status === "running";
  const s1: NodeState = p?.images?.length ? "done" : running ? "running" : "failed";
  const s2: NodeState = kit.voice || kit.offers.length || (p && !running) ? (running && (!kit.voice || !kit.news) ? "running" : "done") : running ? "running" : "idle";
  const s3: NodeState = beatsState(kit);
  const s4: NodeState = videoState(kit, video, job);
  const s5: NodeState = m.captions?.length ? "done" : running ? "running" : "idle";
  const ch = Object.values(m.channels ?? {});
  const s6: NodeState = ch.some((c) => c.state === "running") ? "running" : ch.some((c) => c.state === "done") ? "done" : "idle";

  return (
    <Section
      id="hikaye"
      title="Hikâye defteri"
      eyebrow="Görseller → kanıt → hikâye → video · tek yerde"
      icon={<NotebookPen size={22} />}
      action={kit.media.error ? <span className="text-xs text-brick">{kit.media.error}</span> : null}
    >
      <p className="-mt-2 mb-5 max-w-2xl text-sm text-muted">
        Her hücre bir öncekinin çıktısını kullanır: gerçek fotoğraflar ve kanıtlar, Wiro’nun yazdığı üç vuruşlu hikâyeye (Pathos · Logos · Ethos) dönüşür; fal her vuruş için görsel ve 6 sn video üretir.
      </p>

      <div className="rounded-2xl border border-line p-3 sm:p-5" style={CANVAS_BG}>
        {/* Row A: inputs */}
        <div className="flex flex-col lg:flex-row lg:items-stretch">
          <Cell n={1} title="Gerçek fotoğraflar" who="Scrape.do · ürün sayfası" icon={<Images size={18} />} state={s1} className="lg:w-[40%]">
            <PhotosBody kit={kit} />
          </Cell>
          <div className="lg:self-center">
            <Beam filled={s1 === "done"} />
          </div>
          <Cell n={2} title="Kanıtlar" who="Scrape.do + Wiro" icon={<Scale size={18} />} state={s2} className="lg:flex-1" hint="Hikâye yalnızca buradaki kaynaklı bilgileri kullanabilir.">
            <EvidenceBody kit={kit} />
          </Cell>
        </div>

        <Beam filled={s2 === "done"} dir="down" />

        {/* Row B: the story */}
        <Cell
          n={3}
          title="Hikâye · Pathos · Logos · Ethos"
          who="Wiro yazar · fal görselleştirir"
          icon={<BookOpenText size={18} />}
          state={s3}
          hint="Duygu, mantık ve güven: her vuruş kendi kanıtına ve gerçek fotoğraftan üretilmiş görseline bağlı."
        >
          <BeatsBody kit={kit} />
        </Cell>

        <Beam filled={s3 === "done"} dir="down" />

        {/* Row C: video + captions */}
        <div className="flex flex-col lg:flex-row lg:items-stretch">
          <Cell n={4} title="Video" who="fal · 6 sn" icon={<Film size={18} />} state={s4} className="lg:w-[45%]">
            <VideoBody kit={kit} video={video} job={job} elapsed={elapsed} vttUrl={vttUrl} />
          </Cell>
          <div className="lg:self-center">
            <Beam filled={s4 === "done" || s5 === "done"} />
          </div>
          <Cell n={5} title="Altyazı" who="Wiro · WebVTT izi" icon={<Captions size={18} />} state={s5} className="lg:flex-1">
            <CaptionsBody kit={kit} />
          </Cell>
        </div>

        <Beam filled={s4 === "done"} dir="down" />

        {/* Row D: per-partner channel videos */}
        <Cell
          n={6}
          title="Kanal videoları"
          who="fal · kanal başına"
          icon={<Store size={18} />}
          state={s6}
          hint="Aynı gerçek fotoğraftan, her satış kanalının formatında yeni sahne ve 6 sn video. İstediğiniz kanal için tek tıkla üretin."
        >
          <ChannelGrid kit={kit} vttUrl={vttUrl} />
        </Cell>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-muted">
        Ürün hiçbir karede değiştirilmez: sahneler gerçek fotoğrafın düzenlenmesiyle üretilir; hikâye, video ve altyazı yalnızca doğrulanmış özellikleri anlatır. Yanıp sönen ışık kullanılmaz.
      </p>
    </Section>
  );
}
